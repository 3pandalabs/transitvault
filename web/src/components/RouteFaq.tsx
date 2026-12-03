import { Section } from "@/components/LegalPage";

// FAQ block for the public route pages (/routes, /routes/<slug>): a visible
// Q&A section plus matching FAQPage JSON-LD, so Google can show the questions
// as rich results. Static content; `label` is the route, e.g. "India to the
// USA" or "Delhi to Chicago".

function faqs(label: string): { q: string; a: string }[] {
  return [
    {
      q: `How do I find a travel companion for an elderly parent flying ${label}?`,
      a: `Post your parent's flight on TransitVault — it's free. People travelling the same flight or route can offer to keep them company through the airport, the layover and the journey. You choose who to trust, and share contact details only when you're comfortable.`,
    },
    {
      q: `Is TransitVault free to use?`,
      a: `Yes. Posting a trip and matching with someone travelling the same route is free.`,
    },
    {
      q: `Is it safe to find a companion this way?`,
      a: `You stay in control. Chat on TransitVault first; phone numbers and email addresses stay private until you decide to share them, and you should never send money or passport details to anyone. Helpers are fellow travellers lending a hand, not a hired service.`,
    },
    {
      q: `What help can a companion give on the ${label} route?`,
      a: `A friendly face at the gate, help finding the next gate during a layover, someone who speaks the traveller's language, and company on a long flight. For wheelchair or medical needs, also book the airline's free special-assistance service at least 48 hours before the flight.`,
    },
  ];
}

export function RouteFaq({ label }: { label: string }) {
  const items = faqs(label);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Section id="faq" title="Frequently asked questions">
        <dl className="space-y-4">
          {items.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold text-fg">{f.q}</dt>
              <dd className="mt-1">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </>
  );
}
