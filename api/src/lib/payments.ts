import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, inArray, isNull, lt, lte, ne, sql } from "drizzle-orm";
import type { FastifyBaseLogger } from "fastify";
import { db, type DbOrTx } from "../db/index.js";
import { conversations, creditEntries, helperAcceptances, needs, users } from "../db/schema.js";
import { env } from "../env.js";
import { conflict, forbidden, notFound, unavailable } from "./errors.js";
import { CURRENCY, dollars, FEE_CENTS, POINTS_PER_HELP, REDEEM_POINTS, REWARD_CENTS, toPoints } from "./fees.js";
import { FEEDBACK_WINDOW_MS, landingSchedule } from "./landing.js";
import { assistMailBlock } from "./assist.js";
import { freeOnly } from "./market.js";
import { choiceMail, sendMail, simpleMail, type Mail } from "./mailer.js";
import { firstName } from "./posts.js";
import { isBlocked } from "./social.js";
import { chargeOffSession, createCheckoutSession, createSetupSession, getSetupIntent, type StripeConfig, type StripeEvent } from "./stripe.js";

// Paid help (api/ROUTES.md "Paid help"). CHARGE ON SUCCESS: no money moves until
// a trip is confirmed helped.
//
//   accept (poster) ──► pending_payment ──(setup webhook: card saved, or credit covers it)──► confirmed
//         │                    └──(setup session expired / abandoned)──► cancelled (nothing to refund)
//         └──(helper withdraws, before resolution)──► cancelled, need re-opens, poster emailed
//   A poster with REDEEM_POINTS (20) points can redeem them at accept for a free
//   trip: confirmed cardless, the points settled only on success (charge-on-success
//   for credit too). Without redeeming, the card is saved and the $10 is charged.
//   last leg lands + 4 h ──► email poster "Did <helper> help?" (Yes / No)
//         Yes, or no answer in 48 h ──► settle the fee: a redemption spends the 20
//                points, otherwise the saved card is charged $10 off-session. The
//                helper gets 5 points (unless they declined). Charge failed ──► email a
//                one-click Stripe pay link; `chargeError` stays set until it's paid.
//         No ──► NOTHING is charged and NO points are spent, no helper reward, +1 strike.
//
// Everything is idempotent conditional updates, so the hourly sweep, webhook
// retries and double clicks can overlap safely. Every email is fail-soft.

export type Acceptance = typeof helperAcceptances.$inferSelect;

const MINUTE = 60_000;
/** Stripe's minimum Checkout expiry. A pending acceptance can't be paid after this. */
const CHECKOUT_TTL_MS = 30 * MINUTE;
/** Pending acceptances older than this are cancelled (missed `expired` webhook). */
const PENDING_STALE_MS = 2 * 60 * MINUTE;
const SWEEP_MS = 60 * MINUTE;

const stripeCfg = (): StripeConfig | null =>
  env.STRIPE_SECRET_KEY ? { secretKey: env.STRIPE_SECRET_KEY, apiBase: env.STRIPE_API_BASE } : null;

export function paymentsConfig() {
  return {
    enabled: env.PAYMENTS_ENABLED,
    feeCents: FEE_CENTS,
    rewardCents: REWARD_CENTS,
    currency: CURRENCY,
    pointsPerHelp: POINTS_PER_HELP,
    redeemPoints: REDEEM_POINTS,
    centsPerPoint: FEE_CENTS / REDEEM_POINTS,
  };
}

export function logPaymentsMode(log: FastifyBaseLogger) {
  if (env.PAYMENTS_ENABLED) log.info("paid help: ON");
  else if (env.PAYMENTS_FLAG_SET) log.warn("paid help: PAYMENTS_ENABLED is set but STRIPE_SECRET_KEY/STRIPE_WEBHOOK_SECRET are missing, so it stays OFF");
}

/** The account's market (users.market). */
export async function userMarket(userId: string): Promise<string> {
  const [u] = await db.select({ market: users.market }).from(users).where(eq(users.id, userId)).limit(1);
  return u?.market ?? "US";
}

// ---- credit ----------------------------------------------------------------

export async function creditBalance(userId: string, q: DbOrTx = db): Promise<number> {
  const [r] = await q
    .select({ n: sql<number>`coalesce(sum(${creditEntries.amountCents}), 0)::int` })
    .from(creditEntries)
    .where(eq(creditEntries.userId, userId));
  return r?.n ?? 0;
}

export async function creditSummary(userId: string) {
  const entries = await db
    .select()
    .from(creditEntries)
    .where(eq(creditEntries.userId, userId))
    .orderBy(desc(creditEntries.createdAt))
    .limit(50);
  return {
    balanceCents: await creditBalance(userId),
    entries: entries.map((e) => ({ id: e.id, amountCents: e.amountCents, reason: e.reason, needId: e.needId, createdAt: e.createdAt })),
  };
}

// ---- views -----------------------------------------------------------------

export function acceptanceView(a: Acceptance, viewerId: string, rewardDeclined: boolean, rewardCreditedCents: number) {
  const isPoster = a.posterId === viewerId;
  // The poster still owes the card part when success charged nothing yet:
  // either the card setup is open (pending), or the off-session charge failed
  // and a recovery pay link is outstanding.
  const paymentOutstanding = isPoster && a.cashCents > 0 && !a.chargedAt && (a.status === "pending_payment" || (a.status === "confirmed" && a.outcome === "helped"));
  return {
    id: a.id,
    status: a.status,
    feeCents: a.feeCents,
    // The poster's payment is theirs to see; the helper sees the reward side.
    creditAppliedCents: isPoster ? a.creditAppliedCents : null,
    cashCents: isPoster ? a.cashCents : null,
    // Only the resumable setup link (30-min window). The recovery pay link is minted on demand via payFee.
    checkoutUrl: isPoster && a.status === "pending_payment" ? a.checkoutUrl : null,
    confirmedAt: a.confirmedAt,
    landsAt: a.landsAt,
    feedbackDueAt: a.feedbackDueAt,
    canAnswer: isPoster && a.status === "confirmed" && !a.outcome && a.feedbackDueAt !== null && a.feedbackDueAt.getTime() <= Date.now(),
    outcome: a.outcome,
    outcomeAt: a.outcomeAt,
    rewardDeclined,
    rewardReleasedAt: a.rewardReleasedAt,
    rewardCreditedCents,
    chargedAt: isPoster ? a.chargedAt : null,
    paymentOutstanding,
    refundedAt: isPoster ? a.refundedAt : null,
  };
}

export type AcceptanceView = ReturnType<typeof acceptanceView>;

/** Live (pending/confirmed) acceptances for these needs, keyed by need id. */
export async function liveAcceptances(needIds: string[]): Promise<Map<string, Acceptance>> {
  if (!needIds.length) return new Map();
  const rows = await db
    .select()
    .from(helperAcceptances)
    .where(and(inArray(helperAcceptances.needId, [...new Set(needIds)]), ne(helperAcceptances.status, "cancelled")));
  return new Map(rows.map((a) => [a.needId, a]));
}

export async function rewardCredited(acceptanceIds: string[]): Promise<Map<string, number>> {
  if (!acceptanceIds.length) return new Map();
  const rows = await db
    .select({ id: creditEntries.acceptanceId, n: creditEntries.amountCents })
    .from(creditEntries)
    .where(and(inArray(creditEntries.acceptanceId, acceptanceIds), eq(creditEntries.reason, "helper_reward")));
  return new Map(rows.map((r) => [r.id!, r.n]));
}

// ---- accept ----------------------------------------------------------------

async function insertCredit(q: DbOrTx, v: typeof creditEntries.$inferInsert) {
  if (!v.amountCents) return;
  await q.insert(creditEntries).values(v).onConflictDoNothing();
}

/**
 * pending_payment → cancelled (abandoned/expired card setup). Nothing to refund:
 * charge-on-success means no money moved. Idempotent.
 */
async function cancelPending(q: DbOrTx, a: Acceptance): Promise<boolean> {
  const [done] = await q
    .update(helperAcceptances)
    .set({ status: "cancelled", cancelledBy: "system", cancelledAt: new Date(), updatedAt: new Date() })
    .where(and(eq(helperAcceptances.id, a.id), eq(helperAcceptances.status, "pending_payment")))
    .returning({ id: helperAcceptances.id });
  return Boolean(done);
}

/**
 * The poster accepts the helper of this conversation. Returns the Stripe
 * Checkout URL to send them to, or null when their credit covered the fee
 * and the helper is already confirmed.
 */
export async function acceptHelper(o: { conversationId: string; posterId: string; redeem?: boolean; log: FastifyBaseLogger }): Promise<{ checkoutUrl: string | null }> {
  if (!env.PAYMENTS_ENABLED) throw conflict("payments_disabled");
  const [row] = await db
    .select({ c: conversations, n: needs, email: users.email, market: users.market })
    .from(conversations)
    .innerJoin(needs, eq(needs.id, conversations.needId))
    .innerJoin(users, eq(users.id, needs.userId))
    .where(eq(conversations.id, o.conversationId))
    .limit(1);
  if (!row || row.n.userId !== o.posterId) throw notFound();
  if (freeOnly(row.market)) throw conflict("payments_disabled"); // India is free only
  if (row.n.status === "closed") throw conflict("need_not_open");
  if (await isBlocked(row.n.userId, row.c.helperId)) throw forbidden("blocked");

  const now = Date.now();
  const result = await db.transaction(async (tx) => {
    // Serialises this poster's credit spending and their accepts.
    await tx.execute(sql`select id from users where id = ${o.posterId} for update`);
    // Account deletion locks the user row for update; this share lock makes it
    // wait for (or be seen by) a deletion of the helper (api/ROUTES.md "Account deletion").
    const h = await tx.execute(sql`select deleted_at from users where id = ${row.c.helperId} for share`);
    if ((h.rows[0] as { deleted_at: Date | null } | undefined)?.deleted_at) throw conflict("other_party_deleted");
    const [existing] = await tx
      .select()
      .from(helperAcceptances)
      .where(and(eq(helperAcceptances.needId, row.n.id), ne(helperAcceptances.status, "cancelled")))
      .limit(1);
    if (existing) {
      if (existing.status === "confirmed") throw conflict("helper_already_confirmed");
      const age = now - existing.createdAt.getTime();
      if (age < CHECKOUT_TTL_MS + MINUTE) {
        // Setup still open: same helper → resume the same page; another → wait.
        if (existing.conversationId === row.c.id && existing.checkoutUrl) return { acceptance: existing, resumed: true, coversWithCredit: false };
        throw conflict("acceptance_pending");
      }
      await cancelPending(tx, existing);
    }
    // Redemption is explicit and all-or-nothing: only when the poster asks AND
    // has REDEEM_POINTS available do we cover the whole fee from credit. Points
    // committed to other live (unsettled) redemptions are reserved, so the same
    // 20 points can't be redeemed twice. Nothing is deducted here — the points
    // are spent only on success (charge-on-success for credit too).
    let redeeming = false;
    if (o.redeem) {
      const balance = await creditBalance(o.posterId, tx);
      const [{ committed }] = await tx
        .select({ committed: sql<number>`coalesce(sum(${helperAcceptances.feeCents}), 0)::int` })
        .from(helperAcceptances)
        .where(
          and(
            eq(helperAcceptances.posterId, o.posterId),
            ne(helperAcceptances.status, "cancelled"),
            isNull(helperAcceptances.outcome),
            gt(helperAcceptances.creditAppliedCents, 0),
          ),
        );
      redeeming = balance - committed >= FEE_CENTS;
      if (!redeeming) throw conflict("insufficient_points");
    }
    // A redemption locks a full credit split (cash 0); otherwise it's all card.
    const creditAppliedCents = redeeming ? FEE_CENTS : 0;
    const [a] = await tx
      .insert(helperAcceptances)
      .values({
        needId: row.n.id,
        conversationId: row.c.id,
        posterId: o.posterId,
        helperId: row.c.helperId,
        feeCents: FEE_CENTS,
        creditAppliedCents,
        cashCents: FEE_CENTS - creditAppliedCents,
      })
      .returning();
    return { acceptance: a, resumed: false, redeeming };
  });

  const a = result.acceptance;
  if (result.resumed) return { checkoutUrl: a.checkoutUrl };
  if (result.redeeming) {
    // Points cover it: confirm with no card (the points are spent on success).
    await confirmAcceptance(a.id, null, o.log);
    return { checkoutUrl: null };
  }

  const cfg = stripeCfg();
  try {
    if (!cfg) throw new Error("stripe not configured");
    const back = `${env.WEB_ORIGIN}/messages/${row.c.id}`;
    const session = await createSetupSession(cfg, {
      acceptanceId: a.id,
      currency: CURRENCY,
      customerEmail: row.email,
      successUrl: `${back}?paid=1`,
      cancelUrl: `${back}?paid=0`,
      expiresAt: new Date(now + CHECKOUT_TTL_MS),
    });
    if (!session.url) throw new Error("setup session has no url");
    await db
      .update(helperAcceptances)
      .set({ stripeSessionId: session.id, checkoutUrl: session.url, updatedAt: new Date() })
      .where(eq(helperAcceptances.id, a.id));
    return { checkoutUrl: session.url };
  } catch (err) {
    o.log.error({ err }, "stripe setup session failed");
    await db.transaction((tx) => cancelPending(tx, a));
    throw unavailable("payment_unavailable");
  }
}

// ---- confirm (paid or fully covered by credit) ----------------------------

async function people(a: Acceptance) {
  const [[poster], [helper], [n]] = await Promise.all([
    db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, a.posterId)).limit(1),
    db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, a.helperId)).limit(1),
    db.select().from(needs).where(eq(needs.id, a.needId)).limit(1),
  ]);
  return { poster, helper, n };
}

function mailSoft(mails: Mail[], log: FastifyBaseLogger) {
  void sendMail(mails, (m) => log.info(m)).catch((err) => log.warn({ err }, "paid-help mail failed"));
}

/**
 * pending_payment → confirmed; the need becomes `found`. The card (if any) is
 * saved for the on-success charge; NOTHING is charged here. Idempotent: false if
 * it wasn't pending. `card` is null when the poster's credit covers the full fee.
 */
export async function confirmAcceptance(
  id: string,
  card: { customerId: string; paymentMethodId: string } | null,
  log: FastifyBaseLogger,
): Promise<boolean> {
  const [a0] = await db.select().from(helperAcceptances).where(eq(helperAcceptances.id, id)).limit(1);
  if (!a0) return false;
  const [n] = await db.select().from(needs).where(eq(needs.id, a0.needId)).limit(1);
  const { landsAt, feedbackDueAt } = landingSchedule(n.legs);
  const now = new Date();
  const confirmed = await db.transaction(async (tx) => {
    const [a] = await tx
      .update(helperAcceptances)
      .set({
        status: "confirmed",
        confirmedAt: now,
        stripeCustomerId: card?.customerId ?? null,
        stripePaymentMethodId: card?.paymentMethodId ?? null,
        landsAt,
        feedbackDueAt,
        updatedAt: now,
      })
      .where(and(eq(helperAcceptances.id, id), eq(helperAcceptances.status, "pending_payment")))
      .returning();
    if (!a) return null;
    await tx.update(needs).set({ status: "found", updatedAt: now }).where(eq(needs.id, a.needId));
    return a;
  });
  if (!confirmed) return false;

  const { poster, helper } = await people(confirmed);
  const [conv] = await db.select({ declined: conversations.rewardDeclined }).from(conversations).where(eq(conversations.id, confirmed.conversationId)).limit(1);
  const trip = `${n.travelerLabel.toLowerCase()} on ${n.origin} → ${n.destination} (${n.flightNumbers.join(", ")}, ${n.travelDate})`;
  const charge = card
    ? `Your card is saved — you'll be charged ${dollars(confirmed.feeCents)} only if you confirm they helped.`
    : `You redeemed ${REDEEM_POINTS} TransitVault points, so this trip is free — nothing will be charged.`;
  mailSoft(
    [
      simpleMail(
        poster.email,
        `${firstName(helper.name)} is confirmed as the helper for ${n.origin} → ${n.destination}`,
        `${firstName(helper.name)} is confirmed as the helper for ${trip}. ${charge} You're not charged now, and nothing is charged if they don't show.`,
        `/messages/${confirmed.conversationId}`,
        assistMailBlock(n, n.id, env.PUBLIC_API_URL),
      ),
      simpleMail(
        helper.email,
        `${firstName(poster.name)} accepted your help on ${n.origin} → ${n.destination}`,
        `${firstName(poster.name)} accepted you as the helper for ${trip}. ${
          conv?.declined
            ? "You chose to help for free, so no points will be issued."
            : `Once the trip is done you'll get ${POINTS_PER_HELP} TransitVault points as a thank-you (${REDEEM_POINTS} points = a free trip for your own family).`
        } You're a fellow traveller lending a hand, not a hired escort.`,
        `/messages/${confirmed.conversationId}`,
      ),
    ],
    log,
  );
  return true;
}

// ---- Stripe webhook --------------------------------------------------------

async function acceptanceForSession(obj: StripeEvent["data"]["object"]): Promise<Acceptance | undefined> {
  const id = obj.metadata?.acceptance_id ?? obj.client_reference_id ?? null;
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const [a] = await db.select().from(helperAcceptances).where(eq(helperAcceptances.id, id)).limit(1);
    if (a) return a;
  }
  const [a] = await db.select().from(helperAcceptances).where(eq(helperAcceptances.stripeSessionId, obj.id)).limit(1);
  return a;
}

/** Handles one verified event. Unknown events and replays are no-ops. */
export async function handleStripeEvent(event: StripeEvent, log: FastifyBaseLogger): Promise<string> {
  const obj = event.data?.object;
  if (!obj) return "ignored";
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const a = await acceptanceForSession(obj);
    if (!a) {
      log.warn({ session: obj.id }, "stripe: completed session for an unknown acceptance");
      return "unknown";
    }
    // Setup mode: a card was saved. Store it and confirm the acceptance.
    if (obj.mode === "setup") {
      if (a.status !== "pending_payment") return "noop";
      const cfg = stripeCfg();
      let customerId = obj.customer ?? null;
      let paymentMethodId: string | null = null;
      if (cfg && obj.setup_intent) {
        try {
          const si = await getSetupIntent(cfg, obj.setup_intent);
          customerId = customerId ?? si.customer;
          paymentMethodId = si.payment_method;
        } catch (err) {
          log.error({ err, acceptance: a.id }, "stripe: could not read setup intent");
        }
      }
      if (!customerId || !paymentMethodId) {
        log.warn({ acceptance: a.id }, "stripe: setup completed without a usable card");
        return "no_card";
      }
      return (await confirmAcceptance(a.id, { customerId, paymentMethodId }, log)) ? "confirmed" : "noop";
    }
    // Payment mode: a recovery pay link for a failed on-success charge.
    if (obj.payment_status !== "paid" && obj.payment_status !== "no_payment_required") return "not_paid";
    return (await markCharged(a.id, obj.payment_intent ?? null)) ? "charged" : "noop";
  }
  if (event.type === "checkout.session.expired") {
    const a = await acceptanceForSession(obj);
    if (a?.status === "pending_payment") return (await db.transaction((tx) => cancelPending(tx, a))) ? "cancelled" : "noop";
    return "noop";
  }
  return "ignored";
}

// ---- outcome ("did they help?") --------------------------------------------

export type Outcome = "helped" | "no_show";

/** Records the poster's answer (or the 48 h default). Once only: null if already answered. */
export async function resolveOutcome(id: string, outcome: Outcome, source: "poster" | "timeout", log: FastifyBaseLogger): Promise<Acceptance | null> {
  const now = new Date();
  const res = await db.transaction(async (tx) => {
    const [cur] = await tx
      .update(helperAcceptances)
      .set({ outcome, outcomeSource: source, outcomeAt: now, rewardReleasedAt: outcome === "helped" ? now : null, updatedAt: now })
      .where(and(eq(helperAcceptances.id, id), eq(helperAcceptances.status, "confirmed"), isNull(helperAcceptances.outcome)))
      .returning();
    if (!cur) return null;
    const a = cur;
    let credited = 0;
    if (outcome === "helped") {
      // Success: settle the split locked at accept. A redemption spends the
      // reserved points now (nothing was deducted before); otherwise the saved
      // card is charged for the cash part after this commits. Points are only
      // ever spent on success, so a no-show/withdraw never touches them.
      if (cur.creditAppliedCents > 0) {
        await tx.execute(sql`select id from users where id = ${cur.posterId} for update`);
        await insertCredit(tx, { userId: cur.posterId, amountCents: -cur.creditAppliedCents, reason: "fee_applied", needId: cur.needId, acceptanceId: cur.id });
      }
      const [c] = await tx.select({ declined: conversations.rewardDeclined }).from(conversations).where(eq(conversations.id, a.conversationId)).limit(1);
      if (!c?.declined) {
        await insertCredit(tx, { userId: a.helperId, amountCents: REWARD_CENTS, reason: "helper_reward", needId: a.needId, acceptanceId: a.id });
        credited = REWARD_CENTS;
      }
    } else {
      // No-show: no money ever moved, so there is nothing to refund. Just a strike.
      await tx.update(users).set({ strikeCount: sql`${users.strikeCount} + 1` }).where(eq(users.id, a.helperId));
    }
    return { a, credited };
  });
  if (!res) return null;
  const { a, credited } = res;

  const { poster, helper, n } = await people(a);
  const trip = `${n.origin} → ${n.destination} on ${n.travelDate}`;
  if (outcome === "helped") {
    // Charge the saved card for the cash part (if any). Fail → recovery pay link.
    await collectFee(a, poster.email, n, log);
    mailSoft(
      [
        simpleMail(
          helper.email,
          credited ? `You earned ${toPoints(credited)} TransitVault points` : `Thank you for helping on ${trip}`,
          credited
            ? `${firstName(poster.name)}'s family confirmed you helped on ${trip}. ${toPoints(credited)} TransitVault points are now in your account — reach ${REDEEM_POINTS} points and your own family's next trip is free.`
            : `${firstName(poster.name)}'s family confirmed you helped on ${trip}. You chose to help for free. Thank you!`,
          `/profile`,
        ),
      ],
      log,
    );
  } else {
    mailSoft(
      [
        simpleMail(
          poster.email,
          `Sorry ${firstName(helper.name)} didn't show on ${trip}`,
          `Thanks for telling us. You were not charged — nothing is ever charged when a helper doesn't show. If something felt unsafe, report them from the conversation.`,
          `/messages/${a.conversationId}`,
        ),
      ],
      log,
    );
  }
  return a;
}

// ---- charge on success -----------------------------------------------------

/** Marks the fee collected (off-session charge, or a paid recovery link). Idempotent. */
async function markCharged(id: string, paymentIntentId: string | null): Promise<boolean> {
  const [done] = await db
    .update(helperAcceptances)
    .set({ chargedAt: new Date(), stripePaymentIntentId: paymentIntentId, chargeError: null, checkoutUrl: null, updatedAt: new Date() })
    .where(and(eq(helperAcceptances.id, id), isNull(helperAcceptances.chargedAt)))
    .returning({ id: helperAcceptances.id });
  return Boolean(done);
}

/**
 * Settles the card part of a confirmed-helped fee. Charges the saved card
 * off-session; on any failure (no card, decline, auth needed) it records the
 * error and emails the poster a one-click Stripe pay link to recover it. Never
 * throws: the help already happened, so a billing hiccup must not fail the flow.
 */
async function collectFee(a: Acceptance, posterEmail: string, n: typeof needs.$inferSelect, log: FastifyBaseLogger): Promise<void> {
  if (a.cashCents <= 0 || a.chargedAt) return; // credit covered it, or already paid
  if (freeOnly(await userMarket(a.posterId))) {
    // Accepted before the account moved to a free-only market: waive the fee.
    await db.update(helperAcceptances).set({ feeCents: a.creditAppliedCents, cashCents: 0, updatedAt: new Date() }).where(eq(helperAcceptances.id, a.id));
    return;
  }
  const cfg = stripeCfg();
  if (cfg && a.stripeCustomerId && a.stripePaymentMethodId) {
    try {
      const pi = await chargeOffSession(cfg, {
        acceptanceId: a.id,
        customerId: a.stripeCustomerId,
        paymentMethodId: a.stripePaymentMethodId,
        amountCents: a.cashCents,
        currency: CURRENCY,
      });
      if (await markCharged(a.id, pi.id)) {
        mailSoft(
          [
            simpleMail(
              posterEmail,
              `You were charged ${dollars(a.cashCents)} for your TransitVault helper`,
              `Thanks for confirming your helper on ${n.origin} → ${n.destination} (${n.travelDate}). We charged ${dollars(a.cashCents)} to your saved card.`,
              `/messages/${a.conversationId}`,
            ),
          ],
          log,
        );
      }
      return;
    } catch (err) {
      log.warn({ err, acceptance: a.id }, "off-session charge failed; sending recovery link");
      await db.update(helperAcceptances).set({ chargeError: String(err).slice(0, 500), updatedAt: new Date() }).where(eq(helperAcceptances.id, a.id));
    }
  } else {
    await db.update(helperAcceptances).set({ chargeError: "no saved card", updatedAt: new Date() }).where(eq(helperAcceptances.id, a.id));
  }
  // The pay link is minted on demand (payFee) so it's never a stale Checkout
  // session (they expire in 24 h); here we just point the poster at the app.
  mailSoft(
    [
      simpleMail(
        posterEmail,
        `Please pay your ${dollars(a.cashCents)} TransitVault helper fee`,
        `Your helper on ${n.origin} → ${n.destination} (${n.travelDate}) was confirmed, but we couldn't charge your saved card for the ${dollars(a.cashCents)} fee. Open TransitVault to pay it securely.`,
        `/messages/${a.conversationId}`,
      ),
    ],
    log,
  );
}

/**
 * Poster pays a fee the saved card couldn't (api/ROUTES.md "Paid help"). Mints a
 * fresh Stripe Checkout (payment mode) for the cash part and returns its URL;
 * the webhook marks it charged. On demand, so the link is never expired.
 */
export async function payFee(o: { conversationId: string; posterId: string; log: FastifyBaseLogger }): Promise<{ checkoutUrl: string | null }> {
  if (!env.PAYMENTS_ENABLED || freeOnly(await userMarket(o.posterId))) throw conflict("payments_disabled");
  const [a] = await db
    .select()
    .from(helperAcceptances)
    .where(and(eq(helperAcceptances.conversationId, o.conversationId), eq(helperAcceptances.posterId, o.posterId)))
    .orderBy(desc(helperAcceptances.createdAt))
    .limit(1);
  if (!a) throw notFound();
  if (a.chargedAt || a.cashCents <= 0 || a.outcome !== "helped") throw conflict("nothing_to_pay");
  const cfg = stripeCfg();
  if (!cfg) throw unavailable("payments_not_configured");
  const [n] = await db.select().from(needs).where(eq(needs.id, a.needId)).limit(1);
  const [poster] = await db.select({ email: users.email }).from(users).where(eq(users.id, a.posterId)).limit(1);
  const back = `${env.WEB_ORIGIN}/messages/${a.conversationId}`;
  const session = await createCheckoutSession(cfg, {
    acceptanceId: a.id,
    amountCents: a.cashCents,
    currency: CURRENCY,
    productName: `TransitVault helper fee: ${n.origin} → ${n.destination}, ${n.travelDate}`,
    customerEmail: poster.email,
    successUrl: `${back}?paid=1`,
    cancelUrl: `${back}?paid=0`,
    expiresAt: new Date(Date.now() + 23 * 60 * MINUTE),
  });
  if (!session.url) throw unavailable("payment_unavailable");
  await db.update(helperAcceptances).set({ stripeSessionId: session.id, checkoutUrl: session.url, updatedAt: new Date() }).where(eq(helperAcceptances.id, a.id));
  return { checkoutUrl: session.url };
}

// ---- helper withdraws ------------------------------------------------------

/**
 * A helper pulls out before the trip is resolved (api/ROUTES.md "Paid help").
 * Cancels this helper's acceptance (if any), re-opens the need, and emails the
 * poster. Nothing is charged or refunded — charge-on-success means no money
 * moved. Throws conflict `not_cancellable` once the trip has an outcome.
 */
export async function withdrawOffer(o: { conversationId: string; needId: string; helperId: string; reason?: string | null; log: FastifyBaseLogger }): Promise<void> {
  const now = new Date();
  const cancelled = await db.transaction(async (tx) => {
    const [a] = await tx
      .select()
      .from(helperAcceptances)
      .where(and(eq(helperAcceptances.needId, o.needId), eq(helperAcceptances.conversationId, o.conversationId), ne(helperAcceptances.status, "cancelled")))
      .limit(1);
    if (!a) return false; // this helper has no live acceptance — withdraw is just a notice
    if (a.outcome) throw conflict("not_cancellable");
    const [done] = await tx
      .update(helperAcceptances)
      .set({ status: "cancelled", cancelledBy: "helper", cancelReason: o.reason ?? null, cancelledAt: now, updatedAt: now })
      .where(and(eq(helperAcceptances.id, a.id), isNull(helperAcceptances.outcome), ne(helperAcceptances.status, "cancelled")))
      .returning({ id: helperAcceptances.id });
    if (!done) throw conflict("not_cancellable");
    // Re-open the need this acceptance had marked `found`, so others can offer.
    await tx.update(needs).set({ status: "open", updatedAt: now }).where(and(eq(needs.id, o.needId), eq(needs.status, "found")));
    return true;
  });

  const [[need], [helper]] = await Promise.all([
    db.select().from(needs).where(eq(needs.id, o.needId)).limit(1),
    db.select({ name: users.name }).from(users).where(eq(users.id, o.helperId)).limit(1),
  ]);
  if (!need) return;
  const [poster] = await db.select({ email: users.email }).from(users).where(and(eq(users.id, need.userId), isNull(users.deletedAt))).limit(1);
  if (!poster) return;
  const who = firstName(helper?.name ?? "A helper");
  const reasonLine = o.reason ? ` They said: "${o.reason}"` : "";
  mailSoft(
    [
      simpleMail(
        poster.email,
        `${who} can no longer help with ${need.origin} → ${need.destination} on ${need.travelDate}`,
        `${who} had to withdraw their offer to help ${need.travelerLabel.toLowerCase()} on ${need.origin} → ${need.destination} (${need.flightNumbers.join(", ")}, ${need.travelDate}).${reasonLine} ${
          cancelled
            ? "Your card was not charged. Your post is open again, so other travellers can offer to help."
            : "Your post is still open, so other travellers can offer to help."
        }`,
        `/messages/${o.conversationId}`,
      ),
    ],
    o.log,
  );
}

// ---- feedback links (signed, single-use) -----------------------------------

const hashSecret = (s: string) => createHash("sha256").update(s).digest("hex");

/** `<acceptanceId>.<secret>` → the acceptance it unlocks, if still unanswered. */
export async function acceptanceForToken(token: string): Promise<Acceptance> {
  const i = token.indexOf(".");
  const id = i > 0 ? token.slice(0, i) : "";
  const secret = i > 0 ? token.slice(i + 1) : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !secret) throw notFound("invalid_or_expired_token");
  const [a] = await db.select().from(helperAcceptances).where(eq(helperAcceptances.id, id)).limit(1);
  const want = Buffer.from(a?.feedbackTokenHash ?? "");
  const got = Buffer.from(hashSecret(secret));
  if (!a || a.status !== "confirmed" || want.length !== got.length || !timingSafeEqual(want, got)) throw notFound("invalid_or_expired_token");
  return a;
}

export async function feedbackView(a: Acceptance) {
  const { helper, n } = await people(a);
  return {
    helperFirstName: firstName(helper.name),
    travelerLabel: n.travelerLabel,
    origin: n.origin,
    destination: n.destination,
    travelDate: n.travelDate,
    outcome: a.outcome,
    conversationId: a.conversationId,
  };
}

async function sendFeedbackAsk(a: Acceptance, log: FastifyBaseLogger): Promise<boolean> {
  const secret = randomBytes(24).toString("hex");
  const [claimed] = await db
    .update(helperAcceptances)
    .set({ feedbackSentAt: new Date(), feedbackTokenHash: hashSecret(secret), updatedAt: new Date() })
    .where(and(eq(helperAcceptances.id, a.id), isNull(helperAcceptances.feedbackSentAt), isNull(helperAcceptances.outcome)))
    .returning({ id: helperAcceptances.id });
  if (!claimed) return false;
  const { poster, helper, n } = await people(a);
  const token = `${a.id}.${secret}`;
  const url = (answer: string) => `${env.WEB_ORIGIN}/feedback?token=${encodeURIComponent(token)}&answer=${answer}`;
  const who = firstName(helper.name);
  await sendMail(
    [
      choiceMail(
        poster.email,
        `Did ${who} help ${n.travelerLabel.toLowerCase()}? (${n.origin} → ${n.destination})`,
        `${n.travelerLabel}'s flight ${n.flightNumbers.join(", ")} should have landed. Did ${who} help as agreed? If they didn't show, you won't be charged. If we don't hear from you within 48 hours, we'll assume all went well.`,
        [
          { label: `Yes, ${who} helped`, url: url("yes") },
          { label: `No, ${who} didn't show`, url: url("no") },
        ],
        "Each link works once. You can also answer from the conversation on TransitVault.",
      ),
    ],
    (m) => log.info(m),
  );
  return true;
}

// ---- hourly sweep ------------------------------------------------------------

export async function sweepPaidHelp(log: FastifyBaseLogger) {
  const now = Date.now();
  const counts = { cancelled: 0, asked: 0, timedOut: 0 };

  const stale = await db
    .select()
    .from(helperAcceptances)
    .where(and(eq(helperAcceptances.status, "pending_payment"), lt(helperAcceptances.createdAt, new Date(now - PENDING_STALE_MS))));
  for (const a of stale) if (await db.transaction((tx) => cancelPending(tx, a))) counts.cancelled++;

  const due = await db
    .select()
    .from(helperAcceptances)
    .where(
      and(
        eq(helperAcceptances.status, "confirmed"),
        isNull(helperAcceptances.outcome),
        isNull(helperAcceptances.feedbackSentAt),
        lte(helperAcceptances.feedbackDueAt, new Date(now)),
      ),
    )
    .limit(200);
  for (const a of due) if (await sendFeedbackAsk(a, log)) counts.asked++;

  const silent = await db
    .select({ id: helperAcceptances.id })
    .from(helperAcceptances)
    .where(
      and(
        eq(helperAcceptances.status, "confirmed"),
        isNull(helperAcceptances.outcome),
        lte(helperAcceptances.feedbackSentAt, new Date(now - FEEDBACK_WINDOW_MS)),
      ),
    )
    .limit(200);
  for (const a of silent) if (await resolveOutcome(a.id, "helped", "timeout", log)) counts.timedOut++;

  return counts;
}

export function startPaidHelpSweep(log: FastifyBaseLogger): void {
  const tick = () => {
    void sweepPaidHelp(log)
      .then((c) => {
        if (c.cancelled || c.asked || c.timedOut) log.info(c, "paid-help sweep");
      })
      .catch((err) => log.warn({ err }, "paid-help sweep failed"));
  };
  setTimeout(tick, 90_000).unref();
  setInterval(tick, SWEEP_MS).unref();
}
