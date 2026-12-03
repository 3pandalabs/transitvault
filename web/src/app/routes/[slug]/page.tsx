import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { A, LegalPage, Section, UL } from "@/components/LegalPage";
import { RouteFaq } from "@/components/RouteFaq";
import { buttonVariants } from "@/components/ui/button";
import { CITY_ROUTES, CORRIDORS, type CityRoute, type Corridor, cityRoute, cityRouteLabel, corridor, corridorLabel } from "@/lib/corridors";

// Public, indexable route landing pages (/routes/<slug>), rendered from
// lib/corridors.ts: country corridors (india-to-usa) and curated city pairs
// (delhi-to-chicago). Families search for "travel companion India to USA";
// these pages are how they find TransitVault. No API calls: needs are private.
//
// No generateStaticParams/dynamicParams: this Worker has no OpenNext
// incremental cache, so build-time prerenders aren't servable and
// `dynamicParams = false` made every corridor a 404 in production. Rendering
// on demand is cheap (static data); unknown slugs still 404 via notFound().

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const c = corridor(slug);
  if (c) {
    return {
      title: `Travel companion ${corridorLabel(c)} — elderly parents flying alone`,
      description: `Find a travel companion for an elderly parent flying ${corridorLabel(c)}. Post the flight free on TransitVault and people on the same flight can offer to help with layovers, forms and company.`,
      alternates: { canonical: `/routes/${c.slug}` },
    };
  }
  const r = cityRoute(slug);
  if (r) {
    return {
      title: `Travel companion ${cityRouteLabel(r)} — elderly parents flying alone`,
      description: `Flying a parent from ${r.from.city} to ${r.to.city} alone? Post the flight free on TransitVault and people on the same ${cityRouteLabel(r)} flight can offer to help through the layover, with forms and for company.`,
      alternates: { canonical: `/routes/${r.slug}` },
    };
  }
  return {};
}

const airportList = (airports: { iata: string; city: string }[]) => airports.map((a) => `${a.city} (${a.iata})`).join(", ");

function CtaButtons() {
  return (
    <p className="flex flex-wrap gap-2">
      <Link href="/signup?next=%2Fneeds%2Fnew" className={buttonVariants({ size: "lg" })}>
        Post your parent&apos;s flight
      </Link>
      <Link href="/signup?next=%2Fflights%2Fnew" className={buttonVariants({ size: "lg", variant: "outline" })}>
        I&apos;m flying this route and can help
      </Link>
    </p>
  );
}

function HowItWorks() {
  return (
    <Section id="how" title="How it works">
      <UL>
        <li>
          <strong>Post the trip.</strong> Who is travelling (&ldquo;My mother&rdquo;, no full name needed), the languages
          they speak, the flights, and what help they need. If the ticket isn&apos;t booked yet, post with flexible dates —
          you&apos;ll match people flying the same route up to a few days either side.
        </li>
        <li>
          <strong>People on the flight reach out.</strong> Travellers who posted &ldquo;I&apos;m flying&rdquo; on a matching
          flight get an email, and anyone on the board can message you privately. Phone numbers and emails are never shown
          publicly.
        </li>
        <li>
          <strong>You choose who to trust.</strong> Chat first, share contact details only when you&apos;re comfortable, and
          thank them afterwards. Helpers are fellow travellers, not a hired service.
        </li>
      </UL>
    </Section>
  );
}

function Tips() {
  return (
    <Section id="tips" title="Tips for a parent flying alone">
      <UL>
        <li>Prefer a single airline itinerary with a layover of 3 hours or more, ideally at the airline&apos;s own hub.</li>
        <li>Book the airline&apos;s free special assistance at least 48 hours ahead, and reconfirm at check-in.</li>
        <li>Put a printed itinerary, your phone number and the destination address in their hand luggage.</li>
        <li>Post the trip on TransitVault as soon as the flights are known — more time means more matches.</li>
        <li>Never send money or passport details to anyone you meet online, on TransitVault or anywhere else.</li>
      </UL>
      <p>
        More questions? See the <A href="/faq">FAQ</A>.
      </p>
    </Section>
  );
}

export default async function RoutePage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug;
  const c = corridor(slug);
  if (c) return <CorridorPage c={c} />;
  const r = cityRoute(slug);
  if (r) return <CityPage r={r} />;
  notFound();
}

function CorridorPage({ c }: { c: Corridor }) {
  const label = corridorLabel(c);
  const cities = CITY_ROUTES.filter((r) => r.parent.slug === c.slug);
  return (
    <LegalPage
      title={`Travel companion from ${label}`}
      intro={
        <>
          <p>
            Is your mother or father flying {label} alone? On TransitVault, you post their flight — free — and people
            travelling on the same flight or route can offer to keep them company: a friendly face at the gate, help through
            a connection, someone who speaks their language.
          </p>
          <CtaButtons />
        </>
      }
    >
      <HowItWorks />

      <Section id="airports" title={`Airports on the ${label} route`}>
        <p>
          <strong>Flying from:</strong> {airportList(c.from.airports)}.
        </p>
        <p>
          <strong>Flying to:</strong> {airportList(c.to.airports)}.
        </p>
        <p>
          <strong>Common connections:</strong> {airportList(c.layovers)}. The layover is where most travellers need a hand —
          finding the next gate, transit security, or just somewhere to sit. A companion on the same itinerary makes all the
          difference there.
        </p>
      </Section>

      <Section id="airlines" title="Airlines families often book">
        <p>{c.airlines.join(" · ")}</p>
        <p>
          Whichever airline you book, ask them for their <strong>free wheelchair / special-assistance service at least 48
          hours before the flight</strong> — it covers check-in to the aircraft seat, and at many airports the arrival too.
          TransitVault also shows official paid meet-and-assist services for the airports on your route when you post.
        </p>
      </Section>

      {cities.length ? (
        <Section id="cities" title="Popular city pairs on this route">
          <p>
            {cities.map((r, i) => (
              <span key={r.slug}>
                {i > 0 ? " · " : ""}
                <A href={`/routes/${r.slug}`}>{cityRouteLabel(r)}</A>
              </span>
            ))}
          </p>
        </Section>
      ) : null}

      <Tips />

      <RouteFaq label={label} />

      <Section id="other-routes" title="Other routes">
        <p>
          {CORRIDORS.filter((o) => o.slug !== c.slug).map((o, i) => (
            <span key={o.slug}>
              {i > 0 ? " · " : ""}
              <A href={`/routes/${o.slug}`}>{corridorLabel(o)}</A>
            </span>
          ))}
        </p>
      </Section>
    </LegalPage>
  );
}

function CityPage({ r }: { r: CityRoute }) {
  const label = cityRouteLabel(r);
  const parent = r.parent;
  const siblings = CITY_ROUTES.filter((o) => o.parent.slug === parent.slug && o.slug !== r.slug).slice(0, 8);
  return (
    <LegalPage
      title={`Travel companion from ${label}`}
      intro={
        <>
          <p>
            Is your mother or father flying from {r.from.city} ({r.from.iata}) to {r.to.city} ({r.to.iata}) alone? On
            TransitVault, you post their flight — free — and people travelling the same {label} route can offer to keep them
            company: a friendly face at the gate, help through the connection, someone who speaks their language.
          </p>
          <CtaButtons />
        </>
      }
    >
      <HowItWorks />

      <Section id="route" title={`Flying ${r.from.city} to ${r.to.city}`}>
        <p>
          Most {label} itineraries connect once. <strong>Common connections:</strong> {airportList(parent.layovers)}. The
          layover is where a parent flying alone most needs a hand — finding the next gate, clearing transit security, or
          just somewhere to sit. A companion on the same flight makes all the difference.
        </p>
        <p>
          <strong>Airlines families often book on this route:</strong> {parent.airlines.join(" · ")}. Whichever you book, ask
          the airline for their free wheelchair / special-assistance service at least 48 hours before the flight.
        </p>
      </Section>

      <Tips />

      <RouteFaq label={label} />

      <Section id="other-routes" title="Other routes">
        <p>
          <A href={`/routes/${parent.slug}`}>All {corridorLabel(parent)} routes</A>
          {siblings.map((o) => (
            <span key={o.slug}>
              {" · "}
              <A href={`/routes/${o.slug}`}>{cityRouteLabel(o)}</A>
            </span>
          ))}
        </p>
      </Section>
    </LegalPage>
  );
}
