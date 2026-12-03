import { AlertTriangle, Video, Building2, Wallet, Flag } from "lucide-react";
import type { Metadata } from "next";
import { A, LegalPage, Mail, Section, UL } from "@/components/LegalPage";

// Public, indexable safety playbook (/safety). Trust is the whole product:
// this page sets expectations before two strangers meet to help an elderly
// traveller. Linked from the footer, support, FAQ and the reach-out flow.

export const metadata: Metadata = {
  title: "Staying safe on TransitVault — meeting a travel companion",
  description:
    "How to stay safe finding a travel companion for an elderly parent flying alone: video-call before the trip, meet inside the terminal, keep documents and money private, and report anyone who asks for them.",
  alternates: { canonical: "/safety" },
};

export default function SafetyPage() {
  return (
    <LegalPage
      title="Staying safe"
      intro={
        <>
          <p>
            TransitVault helps families find a fellow traveller to keep an elderly parent company — a friendly face at the
            gate, a hand through a layover. Helpers are ordinary travellers, <strong>not a hired or vetted service</strong>,
            and TransitVault doesn&apos;t run background checks or track flights. That makes a few simple habits worth
            following, the same ones you&apos;d use meeting anyone new. They take a few minutes and make all the difference.
          </p>
        </>
      }
    >
      <div role="note" className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <AlertTriangle className="size-5 shrink-0" />
        <p>
          <strong>Urgent problem at the airport?</strong> Contact the airline, airport staff or local emergency services
          first. TransitVault can&apos;t track flights or step in during a trip.
        </p>
      </div>

      <Section id="before" title="Before travel day">
        <UL>
          <li>
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <Video className="size-4 text-accent" /> Have a video call first.
            </span>{" "}
            A short video chat with the companion, a week or so before the trip, tells you far more than any profile. Introduce
            the traveller if you can, and agree where and when you&apos;ll meet.
          </li>
          <li>
            <strong>Keep it inside TransitVault to start.</strong> Chat on the platform first. Share a phone number only once
            you&apos;re comfortable — your number and email are never shown to other members until you give them out yourself.
          </li>
          <li>
            <strong>Agree the plan in writing.</strong> Which terminal, which meeting point (a check-in desk or the airline
            lounge), and a backup way to reach each other if a flight changes.
          </li>
          <li>
            <strong>Book the airline&apos;s own assistance too.</strong> For anyone who needs a wheelchair or extra help, ask
            the airline for their free special-assistance / meet-and-assist service at least 48 hours ahead. A companion is
            company and an extra pair of hands — not a replacement for airport staff.
          </li>
        </UL>
      </Section>

      <Section id="at-the-airport" title="At the airport">
        <UL>
          <li>
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <Building2 className="size-4 text-accent" /> Meet in a public, staffed area.
            </span>{" "}
            The check-in desk, transfer desk or arrivals hall — never a car park, a hotel or anywhere outside the terminal.
          </li>
          <li>
            <strong>Give the traveller what they need on paper.</strong> The companion&apos;s name and number, the itinerary,
            the destination address and your phone number, printed and kept in their hand luggage — not only on a phone that
            can run flat.
          </li>
          <li>
            <strong>Stay reachable on the day.</strong> Agree to a quick message when they meet, after security, and on
            landing.
          </li>
        </UL>
      </Section>

      <Section id="money-documents" title="Money and documents — the hard rules">
        <UL>
          <li>
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <Wallet className="size-4 text-accent" /> Never send money.
            </span>{" "}
            No one on TransitVault should ask the traveller or the family to send money, gift cards, or pay a &ldquo;fee&rdquo;
            to help. If someone does, stop and report them.
          </li>
          <li>
            <strong>Never share passport numbers, booking references or bank details</strong> with a companion. They don&apos;t
            need them to keep someone company.
          </li>
          <li>
            <strong>Never carry anything for anyone.</strong> The traveller should only ever carry their own bags, packed by
            them.
          </li>
          <li>
            <strong>Be wary of anything that moves off TransitVault fast.</strong> Pressure to switch to another app, pay
            outside the platform, or &ldquo;help with a small transfer&rdquo; are classic scam signs.
          </li>
        </UL>
      </Section>

      <Section id="report" title="If something feels wrong">
        <p>
          Trust your instinct. You never have to go ahead with a companion you&apos;re not sure about — there&apos;s no
          obligation, and you can keep looking.
        </p>
        <UL>
          <li>
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <Flag className="size-4 text-accent" /> Report and block.
            </span>{" "}
            Open the post or your conversation and tap <strong>Report</strong> (pick a reason), and <strong>Block</strong> to
            stop someone seeing your posts or messaging you. A post reported by several people is hidden while we review it.
          </li>
          <li>
            For anything serious, also use the{" "}
            <A href="/contact">contact form</A> with the topic &ldquo;Safety report&rdquo;, or email <Mail />. If anyone is in
            danger, contact the airline, airport security or local emergency services first.
          </li>
        </UL>
        <p>
          More on how posting, matching and helpers work is in the <A href="/faq">FAQ</A>.
        </p>
      </Section>
    </LegalPage>
  );
}
