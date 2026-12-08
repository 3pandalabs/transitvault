// Paid-help money rules (api/ROUTES.md "Paid help"). Pure: no env/db.
// All amounts are integer US cents.

export const FEE_CENTS = 1000; // $10 per trip, paid by the poster when they accept a helper

// TransitVault points: the thank-you currency, a display layer over the cents
// ledger (1 point = CENTS_PER_POINT). A helper earns POINTS_PER_HELP per trip;
// a poster redeems REDEEM_POINTS to make one trip free (REDEEM_POINTS = the fee).
export const REDEEM_POINTS = 20; // 20 points == one free trip
export const POINTS_PER_HELP = 5; // earned by the helper per confirmed trip
export const CENTS_PER_POINT = FEE_CENTS / REDEEM_POINTS; // 50¢
export const REWARD_CENTS = POINTS_PER_HELP * CENTS_PER_POINT; // $2.50 of credit (5 points)

export const CURRENCY = "usd";

/** Cents → whole points (1 point = CENTS_PER_POINT). */
export const toPoints = (cents: number) => Math.round(cents / CENTS_PER_POINT);

/**
 * Redemption is all-or-nothing: credit covers the whole fee only when the
 * balance reaches it (REDEEM_POINTS), otherwise the card pays it all. There is
 * no partial offset — points are only ever spent in full REDEEM_POINTS chunks.
 */
export function splitFee(balanceCents: number, feeCents = FEE_CENTS): { creditAppliedCents: number; cashCents: number } {
  const creditAppliedCents = balanceCents >= feeCents ? feeCents : 0;
  return { creditAppliedCents, cashCents: feeCents - creditAppliedCents };
}

export const dollars = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
