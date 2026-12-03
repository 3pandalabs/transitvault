import type { Metadata } from "next";
import { A, LegalPage, Mail, Section, UL } from "@/components/LegalPage";

// Public, indexable affiliate disclosure (/affiliate-disclosure). TransitVault is
// free; some of the travel products and services it recommends are reached through
// affiliate links (we're a publisher on CJ Affiliate and Awin). Required disclosure,
// and a promise that commissions never touch the free companion-matching flow.
// Linked from the footer, alongside /privacy and /terms.

export const metadata: Metadata = {
  title: "Affiliate Disclosure — TransitVault",
  description:
    "Some travel links on TransitVault are affiliate links — when you buy through them we may earn a commission at no extra cost to you. It never affects the free service of finding a companion.",
  alternates: { canonical: "/affiliate-disclosure" },
};

export default function AffiliateDisclosurePage() {
  return (
    <LegalPage
      title="Affiliate Disclosure"
      updated="3 December 2026"
      intro={
        <>
          <p>
            TransitVault is free — posting a flight, browsing the board, and reaching out to a companion never cost
            anything. One of the ways we help keep it that way is by pointing families to travel products and services
            that fit the journey, such as travel insurance, airport assistance, and in-flight comfort and connectivity
            essentials. Some of those links are affiliate links.
          </p>
        </>
      }
    >
      <Section id="what" title="What an affiliate link is">
        <p>
          When TransitVault recommends a travel product or service — for instance travel insurance for an elderly
          parent, or an airport meet-and-assist service — some of those links are affiliate links. If you click one and
          buy something from that retailer, the retailer pays us a small commission.
        </p>
        <UL>
          <li>
            <strong>It never costs you more.</strong> You pay exactly the price the retailer shows; the commission comes
            out of their side, not yours.
          </li>
          <li>
            <strong>It never changes the free service.</strong> Finding a companion, posting a trip, and messaging are
            free and always will be. Affiliate links play no part in who gets matched or what a helper offers.
          </li>
          <li>
            <strong>We only point to things that fit the journey.</strong> Recommendations are picked for relevance to
            the trip, not by whoever pays the most, and we never let a commission steer safety advice.
          </li>
        </UL>
      </Section>
      <Section id="partners" title="Who we partner with">
        <p>
          We take part in affiliate programmes run by retailers and affiliate networks (such as CJ Affiliate and Awin)
          on behalf of brands in travel insurance, airport parking and transfers, airport assistance, and travel
          essentials. The exact partners change over time.
        </p>
      </Section>
      <Section id="privacy" title="What they learn about you">
        <p>
          Clicking an affiliate link takes you to the retailer&apos;s own site, where their privacy policy applies. The
          network sets a cookie in your browser so the retailer knows the visit came from TransitVault; we don&apos;t
          send them your name, your email, or anything about your trip or the traveller. See our{" "}
          <A href="/privacy">Privacy Policy</A> for how TransitVault itself handles your data.
        </p>
      </Section>
      <Section id="contact" title="Questions">
        <p>
          Ask us anything about this at <Mail />.
        </p>
      </Section>
    </LegalPage>
  );
}
