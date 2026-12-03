import { and, between, eq, isNull, lt, notExists, sql } from "drizzle-orm";
import type { FastifyBaseLogger } from "fastify";
import { db } from "../db/index.js";
import { conversations, needs, users } from "../db/schema.js";
import { env } from "../env.js";
import { assistMailBlock } from "./assist.js";
import { departureSchedule, noHelperEmailDue, travelerPhrase } from "./landing.js";
import { sendMail, simpleMail } from "./mailer.js";
import { blockedWith } from "./social.js";

// The two poster nudges (api/ROUTES.md "Nudges"). Hourly, in the API process:
// plain idempotent DB sweeps, like BorrowVault's worker sweeps. A conditional
// update claims each need before mailing, so each email goes out once even if
// two sweeps overlap, and a need gets at most one of the two.

const SWEEP_MS = 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

const noConversations = notExists(db.select({ one: sql`1` }).from(conversations).where(eq(conversations.needId, needs.id)));

/** "Did you find a companion?" the day after travel, unless the "sorry" email already went out. */
export async function nudgeStaleNeeds(log: FastifyBaseLogger): Promise<number> {
  const claimed = await db
    .update(needs)
    .set({ nudgedAt: new Date() })
    .where(
      and(eq(needs.status, "open"), isNull(needs.nudgedAt), isNull(needs.noHelperEmailedAt), lt(needs.travelDate, sql`current_date`)),
    )
    .returning();
  if (!claimed.length) return 0;
  const mails = [];
  for (const n of claimed) {
    const [u] = await db.select({ email: users.email }).from(users).where(and(eq(users.id, n.userId), isNull(users.deletedAt))).limit(1);
    if (!u) continue;
    mails.push(
      simpleMail(
        u.email,
        `Did ${n.travelerLabel.toLowerCase()} find a companion? (${n.origin} → ${n.destination})`,
        `Your TransitVault post for ${n.travelerLabel} (${n.flightNumbers.join(", ")}, ${n.travelDate}) is still open. If someone helped, mark it as found and say thank you; otherwise close it so it leaves the board.`,
        `/needs/${n.id}`,
      ),
    );
  }
  await sendMail(mails, (m) => log.info(m));
  return claimed.length;
}

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/**
 * "Sorry, no one offered to help": ~6 h before the first departure, for an
 * open, visible need nobody reached out about. The exact timing is the pure
 * `noHelperEmailDue` (lib/landing.ts); the query only narrows to travel dates
 * around today. Status is left as it is.
 */
export async function emailNoHelperNeeds(log: FastifyBaseLogger, now = new Date()): Promise<number> {
  const open = and(eq(needs.status, "open"), isNull(needs.hiddenAt), isNull(needs.noHelperEmailedAt), isNull(needs.nudgedAt), noConversations);
  const candidates = await db
    .select({ id: needs.id, legs: needs.legs, createdAt: needs.createdAt })
    .from(needs)
    .where(and(open, between(needs.travelDate, isoDate(now.getTime() - 2 * DAY_MS), isoDate(now.getTime() + 2 * DAY_MS))))
    .limit(500);
  const mails = [];
  for (const c of candidates) {
    if (!noHelperEmailDue(c.legs, c.createdAt, now)) continue;
    // Claim it; re-checks "nobody reached out" in case someone just did.
    const [n] = await db
      .update(needs)
      .set({ noHelperEmailedAt: new Date() })
      .where(and(eq(needs.id, c.id), open))
      .returning();
    if (!n) continue;
    const [u] = await db.select({ email: users.email }).from(users).where(and(eq(users.id, n.userId), isNull(users.deletedAt))).limit(1);
    if (!u) continue;
    mails.push(noHelperMail(u.email, n));
  }
  await sendMail(mails, (m) => log.info(m));
  return mails.length;
}

export function noHelperMail(
  to: string,
  n: Pick<typeof needs.$inferSelect, "id" | "travelerLabel" | "origin" | "destination" | "layovers" | "flightNumbers" | "travelDate">,
) {
  const who = travelerPhrase(n.travelerLabel);
  return simpleMail(
    to,
    `Sorry, no one offered to help on ${n.origin} → ${n.destination}`,
    `We're sorry: no one on ${who}'s flights (${n.flightNumbers.join(", ")}, ${n.origin} → ${n.destination}, ${n.travelDate}) offered to help this time. ` +
      `Two things that make flying alone easier: ask the airline for wheelchair or meet-and-assist service (it's free on most airlines; book it with the airline at least 48 hours ahead), ` +
      `and keep a copy of the itinerary and a phone number to call written down in ${who}'s bag. ` +
      `Safe travels. When there's a next trip, post it again on TransitVault and share the link early.`,
    `/needs/new`,
    assistMailBlock(n, n.id, env.PUBLIC_API_URL),
  );
}

/**
 * "You offered to help <traveller> — the trip is coming up": to the helper on
 * each conversation, once, in the last 24 h before the first leg departs
 * (api/ROUTES.md "Nudges"). It prevents silent no-shows. The query narrows to
 * travel dates around today; `departureSchedule` (lib/landing.ts) gives the
 * precise window. A conditional claim on `helper_reminder_at` sends it once.
 */
export async function remindHelpers(log: FastifyBaseLogger, now = new Date()): Promise<number> {
  const rows = await db
    .select({
      convId: conversations.id,
      helperId: conversations.helperId,
      helperEmail: users.email,
      posterId: needs.userId,
      travelerLabel: needs.travelerLabel,
      origin: needs.origin,
      destination: needs.destination,
      flightNumbers: needs.flightNumbers,
      travelDate: needs.travelDate,
      legs: needs.legs,
    })
    .from(conversations)
    .innerJoin(needs, eq(needs.id, conversations.needId))
    .innerJoin(users, eq(users.id, conversations.helperId))
    .where(
      and(
        eq(needs.status, "open"),
        isNull(needs.hiddenAt),
        isNull(conversations.helperReminderAt),
        isNull(users.deletedAt),
        between(needs.travelDate, isoDate(now.getTime() - 2 * DAY_MS), isoDate(now.getTime() + 2 * DAY_MS)),
      ),
    )
    .limit(500);
  const mails = [];
  for (const r of rows) {
    const untilDeparture = departureSchedule(r.legs).departsAt.getTime() - now.getTime();
    if (untilDeparture <= 0 || untilDeparture > DAY_MS) continue;
    // Either party may have blocked the other since reaching out.
    if ((await blockedWith(r.posterId)).has(r.helperId)) continue;
    // Claim it; the conditional makes the reminder go out once.
    const [claimed] = await db
      .update(conversations)
      .set({ helperReminderAt: new Date() })
      .where(and(eq(conversations.id, r.convId), isNull(conversations.helperReminderAt)))
      .returning({ id: conversations.id });
    if (!claimed) continue;
    const who = r.travelerLabel.charAt(0).toLowerCase() + r.travelerLabel.slice(1);
    mails.push(
      simpleMail(
        r.helperEmail,
        `Reminder: you offered to help on ${r.origin} → ${r.destination}`,
        `The trip is coming up. You offered to help ${who} (${r.flightNumbers.join(", ")}, ${r.origin} → ${r.destination}, ${r.travelDate}). ` +
          `Open the conversation to confirm where and when you'll meet — a quick message means a lot to a family trusting you with someone flying alone. ` +
          `Thank you, and safe travels.`,
        `/messages/${r.convId}`,
      ),
    );
  }
  await sendMail(mails, (m) => log.info(m));
  return mails.length;
}

export async function sweepNudges(log: FastifyBaseLogger): Promise<{ noHelper: number; nudged: number; helperReminders: number }> {
  // "Sorry" first, so a need never gets both in one sweep.
  const noHelper = await emailNoHelperNeeds(log);
  const nudged = await nudgeStaleNeeds(log);
  const helperReminders = await remindHelpers(log);
  return { noHelper, nudged, helperReminders };
}

export function startNudges(log: FastifyBaseLogger): void {
  const tick = () => {
    void sweepNudges(log)
      .then((c) => {
        if (c.noHelper || c.nudged || c.helperReminders) log.info(c, "nudge sweep");
      })
      .catch((err) => log.warn({ err }, "nudge sweep failed"));
  };
  setTimeout(tick, 60_000).unref();
  setInterval(tick, SWEEP_MS).unref();
}
