import type { Metadata } from "next";
import { A, EFFECTIVE_DATE, LegalPage, Mail, Section, UL } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What TransitVault collects, why, who processes it, how long we keep it, and how to delete your account.",
  alternates: { canonical: "/privacy" },
};

const TOC = [
  { id: "who", title: "Who we are" },
  { id: "collect", title: "What we collect" },
  { id: "why", title: "Why we use it" },
  { id: "shown", title: "What other members see" },
  { id: "processors", title: "Who processes it for us" },
  { id: "retention", title: "How long we keep it" },
  { id: "rights", title: "Your choices and rights" },
  { id: "storage", title: "Cookies and local storage" },
  { id: "children", title: "Children" },
  { id: "security", title: "Security" },
  { id: "india", title: "Users in India" },
  { id: "changes", title: "Changes" },
  { id: "contact", title: "Contact" },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated={EFFECTIVE_DATE}
      toc={TOC}
      intro={
        <p>
          TransitVault is a board where families post a trip for a parent or relative flying alone, and fellow travellers on
          the same flight can offer to keep them company. This policy explains, in plain English, what information we
          handle to make that work.
        </p>
      }
    >
      <Section id="who" title="1. Who we are">
        <p>
          TransitVault is run by <strong>3PandaLabs LLC</strong>, a New Jersey (USA) limited liability company
          (&ldquo;3PandaLabs&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). We decide how your information is used. Contact us at{" "}
          <Mail />.
        </p>
      </Section>

      <Section id="collect" title="2. What we collect">
        <UL>
          <li>
            <strong>Your account:</strong> name, email address, phone number, and your password (stored only as a one-way
            hash; we can&apos;t read it). Your match-alert setting, and whether your account is in India (worked out from
            your phone number&apos;s country code and the country you signed up from).
          </li>
          <li>
            <strong>Trips you post:</strong> the traveller&apos;s label (e.g. &ldquo;My mother&rdquo;), age if you give it,
            languages they speak, the help they need and any notes, any assistance flags you tick (whether they use a
            wheelchair, are a first-time flyer, or prefer a companion of a particular gender), and the flights (flight
            numbers, airports, times). For an &ldquo;I&apos;m flying&rdquo; post: your flights, languages and note.
          </li>
          <li>
            <strong>Messages</strong> you send in conversations, and thank-you notes.
          </li>
          <li>
            <strong>Safety records:</strong> reports you make or that are made about your posts or account, and who you
            have blocked.
          </li>
          <li>
            <strong>Payment records</strong> (only if you use paid help): the fee, how much was paid by card and how much
            with credit, your TransitVault credit ledger, and Stripe&apos;s reference numbers.{" "}
            <strong>Card details are entered on Stripe&apos;s page and handled by Stripe; we never see or store them.</strong>
          </li>
          <li>
            <strong>Contact form messages:</strong> your name, email, topic and message, which reach us as an email.
          </li>
          <li>
            <strong>Basic server logs:</strong> the page or API path requested, time, response code and IP address, kept
            to run the service and stop abuse. We don&apos;t log query strings, and we don&apos;t use third-party analytics
            or advertising trackers.
          </li>
          <li>
            <strong>Visit counts, in total only:</strong> we count visits to this site ourselves &mdash; the day, the
            section of the site, the kind of place the visit came from (for example Facebook, WhatsApp, or a site that
            links to us), the country and the type of device. We don&apos;t store your IP address, your browser details
            or anything that identifies you, and we keep no record of any one visitor.
          </li>
        </UL>
        <p>
          Please don&apos;t post the traveller&apos;s full name, booking references or passport details. TransitVault never
          asks for them.
        </p>
      </Section>

      <Section id="why" title="3. Why we use it">
        <UL>
          <li>To run your account and sign you in.</li>
          <li>To show trips on the board, match needs with &ldquo;I&apos;m flying&rdquo; posts, and open conversations.</li>
          <li>
            To send service emails: someone reached out, a match alert (you can turn these off), reminders about your own
            posts, paid-help confirmations and the &ldquo;did they help?&rdquo; question, and password resets.
          </li>
          <li>To take paid-help payments and keep the credit ledger and records we need for tax and accounting.</li>
          <li>To keep the community safe: handle reports, hide reported posts, enforce blocks and our Terms.</li>
          <li>To answer you when you contact us.</li>
        </UL>
        <p>We don&apos;t sell your information, and we don&apos;t use it for advertising.</p>
      </Section>

      <Section id="shown" title="4. What other members see">
        <p>
          Trips are visible only to signed-in members. Other members see your <strong>first name</strong>, how many
          families have thanked you, and the trip details you post, including any assistance flags you ticked. A shared preview
          link (<code>/n/…</code>) shows only the traveller label, route, date, flights and languages, never age, notes,
          assistance details, assistance flags or your name.
        </p>
        <p>
          <strong>Your phone number and email address are never shown to other members.</strong> If you want to swap
          numbers with someone, you share them yourself in a conversation. Conversations are visible only to the two people
          in them.
        </p>
      </Section>

      <Section id="processors" title="5. Who processes it for us">
        <p>We use a small number of service providers, only to run TransitVault:</p>
        <UL>
          <li>
            <strong>Cloudflare</strong> (USA): hosts the website, DNS and network protection, and stores our nightly
            database backups (Cloudflare R2).
          </li>
          <li>
            <strong>Hetzner Online</strong> (data centre in Germany): runs our API server and database, where your account,
            posts and messages are stored.
          </li>
          <li>
            <strong>Stripe</strong> (USA): processes card payments for paid help, under its own privacy policy.
          </li>
          <li>
            <strong>Google</strong> (Gmail): sends our service emails, so it handles the recipient address and the email
            content.
          </li>
        </UL>
        <p>
          Your information may therefore be processed in the United States, Germany and wherever these providers operate.
          We may also disclose information if the law requires it, or to protect someone&apos;s safety.
        </p>
      </Section>

      <Section id="retention" title="6. How long we keep it">
        <UL>
          <li>
            <strong>Account data</strong>: until you delete your account.
          </li>
          <li>
            <strong>When you delete your account</strong>, your name, email, phone and password are removed straight away,
            your open posts are closed, and you&apos;re signed out everywhere. Messages you sent stay in the other
            person&apos;s conversation (shown as from &ldquo;Deleted user&rdquo;), because they are part of their history
            too.
          </li>
          <li>
            <strong>Backups</strong>: nightly database backups are kept for up to <strong>30 days</strong>, so deleted data
            disappears from them within that time.
          </li>
          <li>
            <strong>Payment and credit records</strong> are kept even after you delete your account, as tax and accounting
            rules require, but in de-identified form: they are linked only to the anonymised &ldquo;Deleted user&rdquo;
            record, not to your name or email. Stripe keeps its own records of card payments.
          </li>
          <li>
            <strong>Contact form emails</strong> stay in our support mailbox as long as needed to deal with your request.
          </li>
        </UL>
      </Section>

      <Section id="rights" title="7. Your choices and rights">
        <UL>
          <li>
            <strong>See and correct</strong> your name and phone in <A href="/profile">Profile</A>, and edit or close your
            posts any time.
          </li>
          <li>
            <strong>Turn off match alerts</strong> in Profile.
          </li>
          <li>
            <strong>Delete your account</strong> yourself: Profile → <A href="/profile/delete">Delete account</A>.
          </li>
          <li>
            <strong>Ask us</strong> for a copy of your information, or anything else about your privacy, via{" "}
            <A href="/contact">the contact form</A> or <Mail />. We&apos;ll reply within 30 days. Depending on where you
            live, you may also have the right to complain to your local data-protection authority.
          </li>
        </UL>
      </Section>

      <Section id="storage" title="8. Cookies and local storage">
        <p>
          TransitVault sets <strong>no cookies</strong> and uses no third-party analytics or advertising trackers. We keep
          our own visit totals (described above), which set no cookies and store nothing that identifies you. When you sign
          in, the app keeps two sign-in tokens in your browser&apos;s local storage so you stay signed in; signing out (or
          deleting your account) removes them. Stripe&apos;s checkout page, if you use it, is run by Stripe and sets its own
          cookies.
        </p>
      </Section>

      <Section id="children" title="9. Children">
        <p>
          Account holders must be <strong>18 or older</strong>. TransitVault is not meant for children. Details about the
          traveller are entered by an adult family member, who is responsible for having the traveller&apos;s agreement to
          share them. If you believe a child has created an account, contact us
          and we&apos;ll delete it.
        </p>
      </Section>

      <Section id="security" title="10. Security">
        <p>
          Connections are encrypted (HTTPS), passwords are hashed, and access to the database is limited to the service
          itself. No system is perfectly secure, so please don&apos;t share more about the traveller than a helper needs.
        </p>
      </Section>

      <Section id="india" title="11. Users in India">
        <p>
          This section applies to people in India, under the Digital Personal Data Protection Act, 2023 (the &ldquo;DPDP
          Act&rdquo;). 3PandaLabs LLC is the Data Fiduciary for the information described in this policy.
        </p>
        <UL>
          <li>
            <strong>Consent.</strong> We handle your information on the basis of the consent you give when you create an
            account and post, for the purposes in section 3. You can withdraw it at any time by deleting your account or
            writing to us. Withdrawing doesn&apos;t affect what was done before, and we can&apos;t provide the service
            without it.
          </li>
          <li>
            <strong>Someone else&apos;s trip.</strong> When you post for a parent or relative, you confirm they agree to
            you sharing their trip details.
          </li>
          <li>
            <strong>Your rights.</strong> You can ask for a summary of the information we hold about you and who we shared
            it with, have it corrected, completed, updated or erased, and nominate someone to use these rights if you die or
            can&apos;t act yourself. Use Profile, or write to us.
          </li>
          <li>
            <strong>Grievance Officer.</strong> Grievance Officer, 3PandaLabs LLC, <Mail />. We acknowledge complaints
            within 24 hours and aim to resolve them within 15 days. If you&apos;re not satisfied, you can complain to the
            Data Protection Board of India.
          </li>
          <li>
            <strong>Where it&apos;s processed.</strong> Your information is stored in Germany and handled by the providers
            in section 5, including in the United States. We transfer it outside India only as the DPDP Act allows.
          </li>
          <li>
            <strong>No payments.</strong> Accounts in India are free. We never ask them for card, bank or UPI details, and
            Stripe doesn&apos;t handle their information.
          </li>
        </UL>
      </Section>

      <Section id="changes" title="12. Changes">
        <p>
          If we change this policy we&apos;ll update the date at the top, and for significant changes we&apos;ll tell
          members by email or in the app before they take effect.
        </p>
      </Section>

      <Section id="contact" title="13. Contact">
        <p>
          3PandaLabs LLC, New Jersey, USA · <Mail /> · <A href="/contact">Contact form</A>
        </p>
      </Section>
    </LegalPage>
  );
}
