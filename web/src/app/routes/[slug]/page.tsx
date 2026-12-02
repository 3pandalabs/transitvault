import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { A, LegalPage, Section, UL } from "@/components/LegalPage";
import { buttonVariants } from "@/components/ui/button";
import { CORRIDORS, corridor, corridorLabel } from "@/lib/corridors";

// Public, indexable route landing pages (/routes/<slug>), rendered from
// lib/corridors.ts. Families search for "travel companion India to USA";
// these pages are how they find TransitVault. No API calls: needs are private.
//
// No generateStaticParams/dynamicParams: this Worker has no OpenNext
// incremental cache, so build-time prerenders aren't servable and
// `dynamicParams = false` made every corridor a 404 in production. Rendering
// on demand is cheap (static data); unknown slugs still 404 via notFound().

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = corridor((await params).slug);
  if (!c) return {};
  return {
    title: `Travel companion ${corridorLabel(c)} — elderly parents flying alone`,
    description: `Find a travel companion for an elderly parent flying ${corridorLabel(c)}. Post the flight free on TransitVault and people on the same flight can offer to help with layovers, forms and company.`,
    alternates: { canonical: `/routes/${c.slug}` },
  };
}

const airportList = (airports: { iata: string; city: string }[]) => airports.map((a) => `${a.city} (${a.iata})`).join(", ");

export default async function RoutePage({ params }: { params: Promise<{ slug: string }> }) {
  const c = corridor((await params).slug);
  if (!c) notFound();
  return (
    <LegalPage
      title={`Travel companion from ${corridorLabel(c)}`}
      intro={
        <>
          <p>
            Is your mother or father flying {corridorLabel(c)} alone? On TransitVault, you post their flight — free — and
            people travelling on the same flight or route can offer to keep them company: a friendly face at the gate, help
            through a connection, someone who speaks their language.
          </p>
          <p className="flex flex-wrap gap-2">
            <Link href="/signup?next=%2Fneeds%2Fnew" className={buttonVariants({ size: "lg" })}>
              Post your parent&apos;s flight
            </Link>
            <Link href="/signup?next=%2Fflights%2Fnew" className={buttonVariants({ size: "lg", variant: "outline" })}>
              I&apos;m flying this route and can help
            </Link>
          </p>
        </>
      }
    >
      <Section id="how" title="How it works">
        <UL>
          <li>
            <strong>Post the trip.</strong> Who is travelling (&ldquo;My mother&rdquo;, no full name needed), the languages
            they speak, the flights, and what help they need. If the ticket isn&apos;t booked yet, post with flexible dates
            — you&apos;ll match people flying the same route up to a few days either side.
          </li>
          <li>
            <strong>People on the flight reach out.</strong> Travellers who posted &ldquo;I&apos;m flying&rdquo; on a
            matching flight get an email, and anyone on the board can message you privately. Phone numbers and emails are
            never shown publicly.
          </li>
          <li>
            <strong>You choose who to trust.</strong> Chat first, share contact details only when you&apos;re comfortable,
            and thank them afterwards. Helpers are fellow travellers, not a hired service.
          </li>
        </UL>
      </Section>

      <Section id="airports" title={`Airports on the ${corridorLabel(c)} route`}>
        <p>
          <strong>Flying from:</strong> {airportList(c.from.airports)}.
        </p>
        <p>
          <strong>Flying to:</strong> {airportList(c.to.airports)}.
        </p>
        <p>
          <strong>Common connections:</strong> {airportList(c.layovers)}. The layover is where most travellers need a hand
          — finding the next gate, transit security, or just somewhere to sit. A companion on the same itinerary makes all
          the difference there.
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
