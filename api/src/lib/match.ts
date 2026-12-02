// Need ↔ "I'm flying" post matching (api/ROUTES.md "Match rule"). Pure and
// unit-tested; routes do a coarse SQL pre-filter and then call this.

export type Routed = { travelDate: string; flightNumbers: string[]; origin: string; destination: string };

/** The widest `dateFlexDays` a need may have (also the SQL pre-filter window). */
export const MAX_DATE_FLEX = 3;

const DAY = 86_400_000;
const dayDiff = (a: string, b: string) => Math.abs(Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY;

function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * Why the need and the flight post match, or null if they don't. Only the
 * need's dates can be flexible: a flight post is a booked trip.
 */
export function matchReason(need: Routed & { dateFlexDays: number }, flight: Routed): string | null {
  const shared = need.flightNumbers.filter((f) => flight.flightNumbers.includes(f));
  if (shared.length && dayDiff(need.travelDate, flight.travelDate) <= 1) {
    return `Same flight${shared.length > 1 ? "s" : ""} ${shared.join(", ")}`;
  }
  if (need.origin === flight.origin && need.destination === flight.destination) {
    const diff = dayDiff(need.travelDate, flight.travelDate);
    const route = `Same route ${need.origin} → ${need.destination} on ${shortDate(flight.travelDate)}`;
    if (diff === 0) return route;
    if (diff <= need.dateFlexDays) return `${route} (dates flexible ±${need.dateFlexDays} day${need.dateFlexDays > 1 ? "s" : ""})`;
  }
  return null;
}
