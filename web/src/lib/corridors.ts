// The flight corridors families use TransitVault for most, for the public
// route landing pages (/routes/<slug>) and the sitemap. Static, checked-in
// content only: the pages never call the API (needs are signed-in only).

export type Endpoint = {
  /** "India" */
  name: string;
  /** "Indian" — "… airports" */
  adjective: string;
  airports: { iata: string; city: string }[];
};

type Pair = {
  a: Endpoint;
  b: Endpoint;
  /** Airports people commonly connect through on this corridor. */
  layovers: { iata: string; city: string }[];
  /** Airlines families often book on this corridor. */
  airlines: string[];
};

export type Corridor = {
  slug: string;
  from: Endpoint;
  to: Endpoint;
  layovers: { iata: string; city: string }[];
  airlines: string[];
};

const INDIA: Endpoint = {
  name: "India",
  adjective: "Indian",
  airports: [
    { iata: "DEL", city: "Delhi" },
    { iata: "BOM", city: "Mumbai" },
    { iata: "BLR", city: "Bengaluru" },
    { iata: "HYD", city: "Hyderabad" },
    { iata: "MAA", city: "Chennai" },
    { iata: "AMD", city: "Ahmedabad" },
    { iata: "COK", city: "Kochi" },
    { iata: "ATQ", city: "Amritsar" },
    { iata: "CCU", city: "Kolkata" },
  ],
};

const USA: Endpoint = {
  name: "the USA",
  adjective: "US",
  airports: [
    { iata: "JFK", city: "New York" },
    { iata: "EWR", city: "Newark" },
    { iata: "ORD", city: "Chicago" },
    { iata: "SFO", city: "San Francisco" },
    { iata: "IAD", city: "Washington" },
    { iata: "DFW", city: "Dallas" },
    { iata: "IAH", city: "Houston" },
    { iata: "ATL", city: "Atlanta" },
    { iata: "SEA", city: "Seattle" },
    { iata: "BOS", city: "Boston" },
    { iata: "LAX", city: "Los Angeles" },
  ],
};

const CANADA: Endpoint = {
  name: "Canada",
  adjective: "Canadian",
  airports: [
    { iata: "YYZ", city: "Toronto" },
    { iata: "YVR", city: "Vancouver" },
    { iata: "YUL", city: "Montreal" },
    { iata: "YYC", city: "Calgary" },
  ],
};

const UK: Endpoint = {
  name: "the UK",
  adjective: "UK",
  airports: [
    { iata: "LHR", city: "London Heathrow" },
    { iata: "LGW", city: "London Gatwick" },
    { iata: "MAN", city: "Manchester" },
    { iata: "BHX", city: "Birmingham" },
  ],
};

const AUSTRALIA: Endpoint = {
  name: "Australia",
  adjective: "Australian",
  airports: [
    { iata: "SYD", city: "Sydney" },
    { iata: "MEL", city: "Melbourne" },
    { iata: "BNE", city: "Brisbane" },
    { iata: "PER", city: "Perth" },
  ],
};

const FRA = { iata: "FRA", city: "Frankfurt" };
const MUC = { iata: "MUC", city: "Munich" };
const LHR = { iata: "LHR", city: "London Heathrow" };
const CDG = { iata: "CDG", city: "Paris" };
const AMS = { iata: "AMS", city: "Amsterdam" };
const IST = { iata: "IST", city: "Istanbul" };
const DXB = { iata: "DXB", city: "Dubai" };
const AUH = { iata: "AUH", city: "Abu Dhabi" };
const DOH = { iata: "DOH", city: "Doha" };
const SIN = { iata: "SIN", city: "Singapore" };

const INDIA_USA: Pair = {
  a: INDIA,
  b: USA,
  layovers: [FRA, MUC, LHR, CDG, AMS, IST, DXB, AUH, DOH],
  airlines: ["Air India (non-stop)", "United", "American Airlines", "Lufthansa", "Emirates", "Qatar Airways", "Etihad", "British Airways", "Turkish Airlines"],
};
const INDIA_CANADA: Pair = {
  a: INDIA,
  b: CANADA,
  layovers: [LHR, FRA, AMS, IST, DXB, DOH],
  airlines: ["Air India (non-stop)", "Air Canada (non-stop)", "Emirates", "Qatar Airways", "British Airways", "Lufthansa", "KLM"],
};
const INDIA_UK: Pair = {
  a: INDIA,
  b: UK,
  layovers: [DXB, DOH, AUH, IST, FRA],
  airlines: ["Air India (non-stop)", "British Airways (non-stop)", "Virgin Atlantic (non-stop)", "Emirates", "Qatar Airways", "Etihad", "Lufthansa"],
};
const INDIA_AUSTRALIA: Pair = {
  a: INDIA,
  b: AUSTRALIA,
  layovers: [SIN, { iata: "KUL", city: "Kuala Lumpur" }, DXB, DOH],
  airlines: ["Air India (non-stop)", "Qantas (non-stop)", "Singapore Airlines", "Malaysia Airlines", "Emirates", "Qatar Airways"],
};

const PAIRS: Pair[] = [INDIA_USA, INDIA_CANADA, INDIA_UK, INDIA_AUSTRALIA];

const slugify = (name: string) => name.replace(/^the /, "").toLowerCase().replace(/\s+/g, "-");

/** Every corridor, both directions (e.g. `india-to-usa` and `usa-to-india`). */
export const CORRIDORS: Corridor[] = PAIRS.flatMap(({ a, b, layovers, airlines }) => [
  { slug: `${slugify(a.name)}-to-${slugify(b.name)}`, from: a, to: b, layovers, airlines },
  { slug: `${slugify(b.name)}-to-${slugify(a.name)}`, from: b, to: a, layovers, airlines },
]);

export const corridor = (slug: string) => CORRIDORS.find((c) => c.slug === slug);

/** "India to the USA" */
export const corridorLabel = (c: Corridor) => `${c.from.name} to ${c.to.name}`;

// ---------------------------------------------------------------------------
// City-pair pages (/routes/<city>-to-<city>, e.g. /routes/delhi-to-chicago).
// A curated set of the busiest routes families fly, so the pages are specific
// and useful, not thin auto-spun combinations. Each sits under a country
// corridor, inheriting its layovers and airlines.
// ---------------------------------------------------------------------------

type City = { iata: string; city: string };

export type CityRoute = {
  slug: string;
  from: City;
  to: City;
  /** The country corridor this city pair belongs to, for context + layovers. */
  parent: Corridor;
};

/** Curated top city pairs. `from` is always the India-side city (pair.a). */
const CITY_PAIRS: { from: City; to: City; pair: Pair }[] = [
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "ORD", city: "Chicago" }, pair: INDIA_USA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "JFK", city: "New York" }, pair: INDIA_USA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "SFO", city: "San Francisco" }, pair: INDIA_USA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "EWR", city: "Newark" }, pair: INDIA_USA },
  { from: { iata: "BOM", city: "Mumbai" }, to: { iata: "JFK", city: "New York" }, pair: INDIA_USA },
  { from: { iata: "BOM", city: "Mumbai" }, to: { iata: "EWR", city: "Newark" }, pair: INDIA_USA },
  { from: { iata: "BLR", city: "Bengaluru" }, to: { iata: "SFO", city: "San Francisco" }, pair: INDIA_USA },
  { from: { iata: "HYD", city: "Hyderabad" }, to: { iata: "ORD", city: "Chicago" }, pair: INDIA_USA },
  { from: { iata: "MAA", city: "Chennai" }, to: { iata: "ORD", city: "Chicago" }, pair: INDIA_USA },
  { from: { iata: "AMD", city: "Ahmedabad" }, to: { iata: "EWR", city: "Newark" }, pair: INDIA_USA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "YYZ", city: "Toronto" }, pair: INDIA_CANADA },
  { from: { iata: "BOM", city: "Mumbai" }, to: { iata: "YYZ", city: "Toronto" }, pair: INDIA_CANADA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "YVR", city: "Vancouver" }, pair: INDIA_CANADA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "LHR", city: "London" }, pair: INDIA_UK },
  { from: { iata: "BOM", city: "Mumbai" }, to: { iata: "LHR", city: "London" }, pair: INDIA_UK },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "SYD", city: "Sydney" }, pair: INDIA_AUSTRALIA },
  { from: { iata: "DEL", city: "Delhi" }, to: { iata: "MEL", city: "Melbourne" }, pair: INDIA_AUSTRALIA },
];

const corridorFor = (a: Endpoint, b: Endpoint) => corridor(`${slugify(a.name)}-to-${slugify(b.name)}`)!;

/** Every city pair, both directions (e.g. `delhi-to-chicago` and `chicago-to-delhi`). */
export const CITY_ROUTES: CityRoute[] = CITY_PAIRS.flatMap(({ from, to, pair }) => [
  { slug: `${slugify(from.city)}-to-${slugify(to.city)}`, from, to, parent: corridorFor(pair.a, pair.b) },
  { slug: `${slugify(to.city)}-to-${slugify(from.city)}`, from: to, to: from, parent: corridorFor(pair.b, pair.a) },
]);

export const cityRoute = (slug: string) => CITY_ROUTES.find((r) => r.slug === slug);

/** "Delhi to Chicago" */
export const cityRouteLabel = (r: CityRoute) => `${r.from.city} to ${r.to.city}`;
