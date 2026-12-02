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

const PAIRS: Pair[] = [
  {
    a: INDIA,
    b: USA,
    layovers: [FRA, MUC, LHR, CDG, AMS, IST, DXB, AUH, DOH],
    airlines: ["Air India (non-stop)", "United", "American Airlines", "Lufthansa", "Emirates", "Qatar Airways", "Etihad", "British Airways", "Turkish Airlines"],
  },
  {
    a: INDIA,
    b: CANADA,
    layovers: [LHR, FRA, AMS, IST, DXB, DOH],
    airlines: ["Air India (non-stop)", "Air Canada (non-stop)", "Emirates", "Qatar Airways", "British Airways", "Lufthansa", "KLM"],
  },
  {
    a: INDIA,
    b: UK,
    layovers: [DXB, DOH, AUH, IST, FRA],
    airlines: ["Air India (non-stop)", "British Airways (non-stop)", "Virgin Atlantic (non-stop)", "Emirates", "Qatar Airways", "Etihad", "Lufthansa"],
  },
  {
    a: INDIA,
    b: AUSTRALIA,
    layovers: [SIN, { iata: "KUL", city: "Kuala Lumpur" }, DXB, DOH],
    airlines: ["Air India (non-stop)", "Qantas (non-stop)", "Singapore Airlines", "Malaysia Airlines", "Emirates", "Qatar Airways"],
  },
];

const slugify = (name: string) => name.replace(/^the /, "").toLowerCase().replace(/\s+/g, "-");

/** Every corridor, both directions (e.g. `india-to-usa` and `usa-to-india`). */
export const CORRIDORS: Corridor[] = PAIRS.flatMap(({ a, b, layovers, airlines }) => [
  { slug: `${slugify(a.name)}-to-${slugify(b.name)}`, from: a, to: b, layovers, airlines },
  { slug: `${slugify(b.name)}-to-${slugify(a.name)}`, from: b, to: a, layovers, airlines },
]);

export const corridor = (slug: string) => CORRIDORS.find((c) => c.slug === slug);

/** "India to the USA" */
export const corridorLabel = (c: Corridor) => `${c.from.name} to ${c.to.name}`;
