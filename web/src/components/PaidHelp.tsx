"use client";

import { Ban, BadgeCheck, CreditCard, Gift, HandHeart, Info, ThumbsDown, ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import { acceptHelper, answerOutcome, errorMessage, getConversation, getCredits, getPaymentsConfig, payFee, setRewardDeclined, withdrawOffer } from "@/lib/api";
import { dateTime } from "@/lib/format";
import { isInAndroidApp, isIndiaDevice, useAction, useAsync } from "@/lib/hooks";
import { useSignedIn } from "@/lib/session";
import type { Conversation, Credits, PaymentsConfig } from "@/lib/types";
import { ErrorText, LoadError, Loading, Panel, PanelTitle } from "./common";
import { Button } from "./ui/button";

// Paid help (api/ROUTES.md "Paid help"). Everything here renders nothing when
// the API has payments off, so the free board looks exactly as before.

export const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
/** Cents → whole TransitVault points (balance is stored in cents; 1 point = centsPerPoint). */
export const points = (cents: number, centsPerPoint: number) => Math.round(cents / centsPerPoint);

export function usePaymentsConfig(): PaymentsConfig | undefined {
  const signedIn = useSignedIn();
  const config = useAsync(getPaymentsConfig, `payments-config:${signedIn}`).data;
  // Paid help is web-only. Inside the Android app, force payments off so the
  // whole Stripe flow (accept-and-pay, pricing card, credit, FAQ) stays hidden
  // and in-app purchases don't run through Google Play billing. Every paid
  // surface derives its visibility from `enabled`, so this is the single gate.
  // India is free only (api/ROUTES.md "Markets"): the API answers for the
  // account or the visitor's country, and a signed-out device on India time
  // counts as India too.
  if (config && (isInAndroidApp() || (!signedIn && isIndiaDevice()))) return { ...config, enabled: false };
  return config;
}

/** Stands in for a pay button where payments are off (no link: Google Play rules). */
function PayOnWebsite() {
  return <p className="mt-2 text-sm text-fg-muted">Payments aren&apos;t available in the app. Sign in on our website from any browser.</p>;
}

/** The one-line "what this is and isn't" copy, shown wherever money is mentioned. */
export function HelperTerms({ className }: { className?: string }) {
  return (
    <p className={className ?? "flex gap-1.5 text-xs text-fg-muted"}>
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>
        Helpers are fellow travellers lending a hand, thanked with TransitVault points. They are not hired escorts or a
        service, and TransitVault doesn&apos;t provide assistance services. You&apos;re only charged if you confirm your helper
        showed up — nothing upfront, and nothing if they don&apos;t show.
      </span>
    </p>
  );
}

/** Helper's "I'm helping for free" checkbox (reach-out form). */
export function FreeHelpCheckbox({ config, checked, onChange }: { config: PaymentsConfig; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-0.5 size-4 accent-[var(--accent)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        I&apos;m helping for free.{" "}
        <span className="text-fg-muted">
          Otherwise, if the family accepts you, you get {config.pointsPerHelp} TransitVault points after the trip ({config.redeemPoints} points = a free trip for your own family).
        </span>
      </span>
    </label>
  );
}

export function PaidHelpPanel({ conversation: c, onChange, paid }: { conversation: Conversation; onChange: (c: Conversation) => void; paid: string | null }) {
  const config = usePaymentsConfig();
  if (!config) return null;
  if (!config.enabled && !c.acceptance) return null;
  return c.role === "poster" ? <PosterPanel c={c} config={config} onChange={onChange} paid={paid} /> : <HelperPanel c={c} config={config} onChange={onChange} />;
}

function PosterPanel({ c, config, onChange, paid }: { c: Conversation; config: PaymentsConfig; onChange: (c: Conversation) => void; paid: string | null }) {
  const a = c.acceptance;
  const who = c.otherParty.firstName;

  // Back from Stripe: the webhook may land a moment after the redirect.
  const waiting = paid === "1" && a?.status === "pending_payment";
  useEffect(() => {
    if (!waiting) return;
    const t = setTimeout(() => void getConversation(c.id).then(onChange, () => undefined), 3000);
    return () => clearTimeout(t);
  }, [waiting, c, onChange]);

  if (!a) {
    if (c.needHasHelper || c.need.status === "closed" || c.blocked || c.otherParty.deleted || !config.enabled) return null;
    return <AcceptPanel c={c} config={config} onChange={onChange} />;
  }

  if (a.status === "pending_payment") {
    if (!config.enabled) {
      return (
        <Panel>
          <PanelTitle>Confirm {who} as your helper</PanelTitle>
          <PayOnWebsite />
        </Panel>
      );
    }
    return (
      <Panel>
        <PanelTitle>Confirm {who} as your helper</PanelTitle>
        {waiting ? (
          <Loading label="Card saved, confirming…" />
        ) : (
          <>
            <p className="text-sm text-fg-muted">
              {paid === "0" ? "That was cancelled. " : ""}Add a card to confirm {who}. You won&apos;t be charged now — only{" "}
              {money(a.feeCents)} (less any TransitVault credit) if you later confirm they showed up. The page expires after 30 minutes.
            </p>
            {a.checkoutUrl ? (
              <a href={a.checkoutUrl} className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-fg hover:opacity-90">
                <CreditCard className="size-4" /> Add card to confirm
              </a>
            ) : null}
          </>
        )}
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelTitle>
        <span className="inline-flex items-center gap-2">
          <BadgeCheck className="size-5 text-emerald-600" /> {who} is your confirmed helper
        </span>
      </PanelTitle>
      {!a.outcome ? (
        <p className="text-sm text-fg-muted">
          {a.cashCents
            ? `Your card is saved. You'll be charged ${money(a.feeCents)} only if you confirm ${who} helped — nothing now, and nothing if they don't show.`
            : a.creditAppliedCents === 0
              ? "This trip is free: nothing will be charged."
              : `This trip is free — you redeemed ${config.redeemPoints} points. They're spent only if you confirm ${who} helped, and kept if they don't show.`}
          {a.canAnswer ? "" : " After the flight lands we'll email you to ask whether they helped."}
        </p>
      ) : null}
      {a.outcome === "helped" ? (
        a.paymentOutstanding ? (
          <div className="space-y-2">
            <p className="text-sm text-fg">
              You confirmed {who} helped, but we couldn&apos;t charge your saved card for the {money(a.cashCents ?? a.feeCents)} fee.
            </p>
            {config.enabled ? <PayFeeButton c={c} /> : <PayOnWebsite />}
          </div>
        ) : (
          <p className="mt-3 text-sm text-emerald-800">
            You confirmed {who} helped.{" "}
            {a.cashCents ? `We charged ${money(a.cashCents)} to your card.` : a.creditAppliedCents === 0 ? "Nothing was charged." : `Your ${config.redeemPoints} points covered this trip — free.`}{" "}
            Thank you!
          </p>
        )
      ) : a.outcome === "no_show" ? (
        <p className="mt-3 text-sm text-fg">You told us {who} didn&apos;t show, so you were not charged.</p>
      ) : a.canAnswer ? (
        <OutcomeQuestion c={c} onChange={onChange} />
      ) : null}
    </Panel>
  );
}

function AcceptPanel({ c, config, onChange }: { c: Conversation; config: PaymentsConfig; onChange: (c: Conversation) => void }) {
  const act = useAction();
  const credits = useAsync(getCredits, "credits");
  const who = c.otherParty.firstName;
  const balance = credits.data?.balanceCents ?? 0;
  const pts = points(balance, config.centsPerPoint);
  const canRedeem = balance >= config.feeCents;
  const toGo = Math.max(0, config.redeemPoints - pts);

  function accept(redeem: boolean) {
    void act.run(async () => {
      const r = await acceptHelper(c.id, redeem);
      if (r.checkoutUrl) window.location.href = r.checkoutUrl;
      else onChange(r.conversation);
    }, errorMessage);
  }

  return (
    <Panel>
      <PanelTitle>Accept {who} as your helper?</PanelTitle>
      <p className="text-sm text-fg-muted">
        Agreed on the plan? Confirm {who} for this trip. It&apos;s {money(config.feeCents)} per trip, charged only if you later
        confirm they showed up — nothing now, and nothing if they don&apos;t show; posting and messaging stay free.
      </p>
      {credits.loading ? null : (
        <p className="mt-2 text-sm text-fg-muted">
          {canRedeem
            ? `You have ${pts} points — redeem ${config.redeemPoints} to make this trip free.`
            : `You have ${pts} ${pts === 1 ? "point" : "points"}. ${toGo} more earns a free trip (${config.redeemPoints} points).`}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {canRedeem ? (
          <Button onClick={() => accept(true)} disabled={act.busy || credits.loading}>
            <Gift /> {act.busy ? "Starting…" : `Redeem ${config.redeemPoints} points — free trip`}
          </Button>
        ) : null}
        <Button variant={canRedeem ? "outline" : undefined} onClick={() => accept(false)} disabled={act.busy || credits.loading}>
          <HandHeart /> {act.busy ? "Starting…" : `Accept and add a card (${money(config.feeCents)})`}
        </Button>
      </div>
      <ErrorText>{act.error}</ErrorText>
      <HelperTerms className="mt-3 flex gap-1.5 text-xs text-fg-muted" />
    </Panel>
  );
}

/** Poster recovery: mint a fresh checkout for a fee the saved card couldn't take, then redirect. */
function PayFeeButton({ c }: { c: Conversation }) {
  const act = useAction();
  const cash = c.acceptance?.cashCents ?? c.acceptance?.feeCents ?? 0;
  const pay = () =>
    void act.run(async () => {
      const r = await payFee(c.id);
      if (r.checkoutUrl) window.location.href = r.checkoutUrl;
    }, errorMessage);
  return (
    <div>
      <Button onClick={pay} disabled={act.busy}>
        <CreditCard /> {act.busy ? "Starting…" : `Pay ${money(cash)}`}
      </Button>
      <ErrorText>{act.error}</ErrorText>
    </div>
  );
}

function OutcomeQuestion({ c, onChange }: { c: Conversation; onChange: (c: Conversation) => void }) {
  const act = useAction();
  const [confirmNo, setConfirmNo] = useState(false);
  const who = c.otherParty.firstName;
  const answer = (helped: boolean) => void act.run(async () => onChange(await answerOutcome(c.id, helped)), errorMessage);
  return (
    <div className="mt-3 space-y-3">
      <p className="font-medium">Did {who} help as agreed?</p>
      {confirmNo ? (
        <div className="space-y-2 rounded-xl bg-bg-subtle p-3 text-sm">
          <p>
            You won&apos;t be charged anything, and {who} gets no thank-you credit. If something felt unsafe, report them from the conversation.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" onClick={() => answer(false)} disabled={act.busy}>
              <ThumbsDown /> Yes, {who} didn&apos;t show
            </Button>
            <Button variant="ghost" onClick={() => setConfirmNo(false)} disabled={act.busy}>
              Back
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => answer(true)} disabled={act.busy}>
            <ThumbsUp /> Yes, {who} helped
          </Button>
          <Button variant="outline" onClick={() => setConfirmNo(true)} disabled={act.busy}>
            <ThumbsDown /> No, they didn&apos;t show
          </Button>
        </div>
      )}
      <p className="text-xs text-fg-muted">
        Confirming &ldquo;yes&rdquo;{" "}
        {c.acceptance?.cashCents === 0
          ? c.acceptance.creditAppliedCents === 0 ? "charges nothing" : "spends the 20 points you redeemed"
          : `charges your saved card the ${money(c.acceptance?.feeCents ?? 1000)} fee`}
        . No answer within 48 hours of our email counts as &ldquo;yes&rdquo;.
      </p>
      <ErrorText>{act.error}</ErrorText>
    </div>
  );
}

/** Helper's "I can no longer help": cancels the offer, notifies the family. */
function WithdrawControl({ c, onChange }: { c: Conversation; onChange: (c: Conversation) => void }) {
  const act = useAction();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const who = c.otherParty.firstName;
  const submit = () => void act.run(async () => onChange(await withdrawOffer(c.id, reason.trim() || undefined)), errorMessage);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-3 inline-flex items-center gap-1.5 text-xs text-fg-muted underline-offset-2 hover:underline">
        <Ban className="size-3.5" /> I can no longer help
      </button>
    );
  }
  return (
    <div className="mt-3 space-y-2 rounded-xl bg-bg-subtle p-3 text-sm">
      <p>Let {who}&apos;s family know you can&apos;t help after all. Their post re-opens so others can offer, and nothing is charged.</p>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="Reason (optional) — e.g. my flight changed"
        className="w-full rounded-lg border border-line bg-bg p-2 text-sm"
      />
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" onClick={submit} disabled={act.busy}>
          <Ban /> {act.busy ? "Withdrawing…" : "Withdraw my offer"}
        </Button>
        <Button variant="ghost" onClick={() => setOpen(false)} disabled={act.busy}>
          Keep helping
        </Button>
      </div>
      <ErrorText>{act.error}</ErrorText>
    </div>
  );
}

function HelperPanel({ c, config, onChange }: { c: Conversation; config: PaymentsConfig; onChange: (c: Conversation) => void }) {
  const act = useAction();
  const a = c.acceptance;
  const who = c.otherParty.firstName;
  const locked = Boolean(a?.outcome || a?.rewardReleasedAt);
  const canWithdraw = !a?.outcome && !c.otherParty.deleted;
  const toggle = (declined: boolean) => void act.run(async () => onChange(await setRewardDeclined(c.id, declined)), errorMessage);

  // Payments off (Android app, India): the helper's status and withdraw, no points talk.
  if (!config.enabled) {
    if (a?.status !== "confirmed") return null;
    return (
      <Panel>
        <PanelTitle>
          <span className="inline-flex items-center gap-2">
            <BadgeCheck className="size-5 text-emerald-600" /> You&apos;re the helper for this trip
          </span>
        </PanelTitle>
        <p className="text-sm text-fg-muted">
          {a.outcome === "helped"
            ? `${who}'s family confirmed you helped. Thank you!`
            : a.outcome === "no_show"
              ? `${who}'s family told us the meet-up didn't happen.`
              : `${who} accepted you as the helper${a.landsAt ? ` (lands around ${dateTime(a.landsAt)})` : ""}.`}
        </p>
        {canWithdraw ? <WithdrawControl c={c} onChange={onChange} /> : null}
      </Panel>
    );
  }

  return (
    <Panel>
      <PanelTitle>
        <span className="inline-flex items-center gap-2">
          <Gift className="size-5 text-accent" /> Thank-you points
        </span>
      </PanelTitle>
      {a?.status === "confirmed" ? (
        <p className="mb-3 text-sm">
          <BadgeCheck className="mr-1 inline size-4 text-emerald-600" />
          {who} accepted you as the helper for this trip
          {a.landsAt ? ` (lands around ${dateTime(a.landsAt)})` : ""}.
        </p>
      ) : null}
      {a?.outcome === "helped" ? (
        <p className="text-sm text-emerald-800">
          {a.rewardCreditedCents ? `${who}'s family confirmed you helped: ${points(a.rewardCreditedCents, config.centsPerPoint)} TransitVault points are in your account.` : `${who}'s family confirmed you helped. Thank you for helping for free!`}
        </p>
      ) : a?.outcome === "no_show" ? (
        <p className="text-sm text-fg">{who}&apos;s family told us the meet-up didn&apos;t happen, so no credit was issued.</p>
      ) : (
        <>
          <p className="text-sm text-fg-muted">
            {c.rewardDeclined
              ? "You're helping for free: no points will be issued."
              : `If ${who} accepts you and confirms you helped, you get ${config.pointsPerHelp} TransitVault points. Reach ${config.redeemPoints} points and your own family's next trip is free. They aren't cash.`}
          </p>
          {!locked ? (
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-[var(--accent)]"
                checked={c.rewardDeclined}
                disabled={act.busy}
                onChange={(e) => toggle(e.target.checked)}
              />
              I&apos;m helping for free
            </label>
          ) : null}
        </>
      )}
      <ErrorText>{act.error}</ErrorText>
      {canWithdraw ? <WithdrawControl c={c} onChange={onChange} /> : null}
      <HelperTerms className="mt-3 flex gap-1.5 text-xs text-fg-muted" />
    </Panel>
  );
}

const REASON: Record<Credits["entries"][number]["reason"], string> = {
  helper_reward: "Thank-you for helping",
  fee_applied: "Redeemed for a free trip",
  fee_restored: "Unused fee returned",
  no_show_refund: "Refund: helper didn't show",
  card_refund: "Refunded to your card instead",
  account_deleted: "Forfeited: account deleted",
};

/** Profile: the TransitVault points balance and its history. */
export function CreditPanel() {
  const config = usePaymentsConfig();
  const credits = useAsync(getCredits, "credits");
  if (!config?.enabled) return null;
  const pts = points(credits.data?.balanceCents ?? 0, config.centsPerPoint);
  const toGo = Math.max(0, config.redeemPoints - pts);
  return (
    <Panel>
      <PanelTitle>TransitVault points</PanelTitle>
      {credits.error ? (
        <LoadError error={credits.error} onRetry={credits.reload} />
      ) : !credits.data ? (
        <Loading />
      ) : (
        <>
          <p className="text-2xl font-semibold">
            {pts} {pts === 1 ? "point" : "points"}
          </p>
          <p className="mt-1 text-sm text-fg-muted">
            {toGo === 0
              ? `Redeem ${config.redeemPoints} points to make your next trip free.`
              : `${toGo} more ${toGo === 1 ? "point" : "points"} unlock a free trip (${config.redeemPoints} points).`}{" "}
            Points aren&apos;t cash and can&apos;t be withdrawn.
          </p>
          {credits.data.entries.length ? (
            <ul className="mt-3 divide-y divide-line text-sm">
              {credits.data.entries.map((e) => {
                const p = points(Math.abs(e.amountCents), config.centsPerPoint);
                return (
                  <li key={e.id} className="flex justify-between gap-3 py-2">
                    <span>
                      {REASON[e.reason]} <span className="text-fg-muted">· {dateTime(e.createdAt)}</span>
                    </span>
                    <span className={e.amountCents > 0 ? "text-emerald-700" : "text-fg-muted"}>
                      {e.amountCents > 0 ? "+" : "−"}
                      {p} {p === 1 ? "pt" : "pts"}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </>
      )}
    </Panel>
  );
}

