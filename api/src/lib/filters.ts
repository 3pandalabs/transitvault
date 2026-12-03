import { and, eq, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { flightPosts, needs } from "../db/schema.js";
import { FLIGHT, normalizeFlightNumber } from "./legs.js";

// Board filters for GET /needs and GET /flights (api/ROUTES.md "Board filters").
// Every filter is optional; blank values are ignored so the web form can send
// its fields as-is.

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const airport = z.preprocess(blank, z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "IATA airport code").optional());
// A checkbox-style flag: only "1"/"true" turns it on; anything else is ignored.
const bool = z
  .enum(["1", "true"])
  .transform(() => true)
  .optional();

export const boardQuery = z.object({
  from: airport,
  to: airport,
  via: airport,
  date: z.preprocess(blank, z.string().date().optional()),
  flight: z.preprocess(
    blank,
    z
      .string()
      .trim()
      .max(10)
      .transform(normalizeFlightNumber)
      .refine((f) => FLIGHT.test(f), "flight number like AI101")
      .optional(),
  ),
  language: z.preprocess(blank, z.string().trim().max(40).optional()),
  // Assistance flags (needs board only). `blank` + the "1"/"true" preprocess
  // means the web form can send the raw checkbox value or leave it empty.
  wheelchair: z.preprocess(blank, bool),
  firstTimeFlyer: z.preprocess(blank, bool),
  companionGender: z.preprocess(blank, z.enum(["female", "male"]).optional()),
});

export type BoardQuery = z.infer<typeof boardQuery>;

type Table = typeof needs | typeof flightPosts;

export function boardFilters(t: Table, q: BoardQuery): SQL | undefined {
  return and(
    q.from ? eq(t.origin, q.from) : undefined,
    q.to ? eq(t.destination, q.to) : undefined,
    q.via ? sql`${t.layovers} @> array[${q.via}]::text[]` : undefined,
    // A flexible need (dateFlexDays > 0) matches any date in its window;
    // flight posts are on fixed dates (api/ROUTES.md "Board filters").
    q.date
      ? t === needs
        ? sql`${q.date}::date between ${t.travelDate} - ${needs.dateFlexDays} and ${t.travelDate} + ${needs.dateFlexDays}`
        : eq(t.travelDate, q.date)
      : undefined,
    q.flight ? sql`${t.flightNumbers} @> array[${q.flight}]::text[]` : undefined,
    q.language ? sql`exists (select 1 from unnest(${t.languages}) l where lower(l) = lower(${q.language}))` : undefined,
    // Assistance flags live only on needs; flight posts carry none, so these
    // are silently ignored there (like the date-flex branch above).
    t === needs && q.wheelchair ? eq(needs.wheelchair, true) : undefined,
    t === needs && q.firstTimeFlyer ? eq(needs.firstTimeFlyer, true) : undefined,
    t === needs && q.companionGender ? eq(needs.companionGender, q.companionGender) : undefined,
  );
}
