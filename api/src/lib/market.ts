// Which market an account is in (users.market), and what that market allows
// (api/ROUTES.md "Markets"). Pure, so it's unit-tested.
//
// India is FREE ONLY (2026-12-21): an IN account never sees or pays the
// paid-help fee, and earns no points (every trip is already free for them).

export type Market = "US" | "IN";

/** An Indian mobile number written with its country code (+91 or 91, then 10 digits from 6-9). */
export const isIndianPhone = (phone: string): boolean => /^\+?91[6-9]\d{9}$/.test(phone);

/** Cloudflare's CF-IPCountry header as a market. Only India maps to IN; the rest, XX, T1 and missing are US. */
export function marketFromCountry(header: string | string[] | undefined): Market {
  const raw = Array.isArray(header) ? header[0] : header;
  return raw?.trim().toUpperCase() === "IN" ? "IN" : "US";
}

/** A new account's market: India if either the phone number or the connection is Indian. */
export const signupMarket = (phone: string, country: string | string[] | undefined): Market =>
  isIndianPhone(phone) ? "IN" : marketFromCountry(country);

/** Markets where nothing paid is shown or charged. */
export const freeOnly = (market: string | null | undefined): boolean => market === "IN";
