# Email deliverability (pre-launch)

TransitVault is entirely email-driven (match alerts, nudges, the day-before
helper reminder, password resets, the contact relay). If the sender isn't
authenticated, those land in spam and the product silently does nothing. Check
this before opening signups to the public.

## How it sends

Production sends over **Gmail SMTP** (`SMTP_HOST=smtp.gmail.com`, `SMTP_USER` +
`SMTP_PASS` app password — `api/src/lib/mailer.ts`). The `From` is
`EMAIL_FROM_ADDRESS` (`transitvault@3pandalabs.com`) and password-reset mail is
`passwordreset@3pandalabs.com`. **Gmail silently rewrites `From` back to
`SMTP_USER` unless that address is a verified "Send mail as" alias on the
SMTP_USER account** — so first confirm both aliases are verified on that Gmail/
Workspace account, or mail won't even come from the TransitVault address.

## Current DNS (3pandalabs.com), observed

- **SPF:** `v=spf1 include:_spf.mx.cloudflare.net ~all` — authorizes Cloudflare
  Email **Routing** (inbound) only. It does **not** include Google
  (`_spf.google.com`) for Gmail-sent mail, nor Brevo.
- **DMARC:** `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` — exists at
  `p=none` (monitor only). Having a DMARC record satisfies the Gmail/Yahoo
  bulk-sender requirement; `p=none` is fine to launch with.
- **DKIM:** Brevo selectors are published (`brevo1._domainkey`,
  `brevo2._domainkey` → `*.dkim.brevo.com`). There is **no Google DKIM**
  selector — so Gmail-sent mail from `@3pandalabs.com` has no aligned DKIM.

## The gap

The sending path (Gmail SMTP) and the DNS auth (Cloudflare routing SPF + Brevo
DKIM) don't line up. For DMARC to pass on Gmail-sent mail you need **either**
aligned SPF **or** aligned DKIM for `3pandalabs.com`:

- **SPF:** add `include:_spf.google.com` to the SPF record, **and**
- **DKIM:** turn on DKIM for the domain in Google Workspace (Apps → Gmail →
  Authenticate email) and publish the `google._domainkey.3pandalabs.com` TXT it
  gives you.

(If you'd rather send through Brevo — whose DKIM is already published — point
`SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` at Brevo's SMTP relay and add
`include:spf.brevo.com` to SPF. Then the existing Brevo DKIM aligns. Pick one
path; don't half-configure both.)

## Verify before launch

1. Confirm the two `@3pandalabs.com` aliases are verified "Send mail as" on the
   SMTP_USER account.
2. Trigger a real send (sign up a test account, or a password reset) to a
   **Gmail** and an **Outlook** address.
3. Open the message → "Show original" (Gmail) and confirm **SPF=pass,
   DKIM=pass, DMARC=pass**, and that it's in the inbox, not spam.
4. Or send to a mail-tester.com address and aim for 9–10/10.

Once this passes, consider moving DMARC to `p=quarantine` later (not required
for launch).
