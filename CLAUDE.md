# TransitVault: repo conventions

A needs board for elderly parents flying alone. A family member posts the trip (who is travelling, languages, help needed, flights with times, connecting or direct). Someone on a matching flight reaches out, which opens a private conversation. The ninth 3PandaLabs app.

How it works: `infra/architecture.md`. API contract: `api/ROUTES.md`. **Change the contract first, then the code.** Provisioning: `infra/README.md`.

## Keep it simple (Anil, 2026-11-10)

TransitVault is deliberately small: **no document or boarding-pass uploads, no verification, no live tracking, no roles.** (The one admin surface — the `/admin` stats page + `GET /admin/stats`, added 2026-12-04 — is a thin **email allowlist** `ADMIN_EMAILS`, not a role system; it only reads aggregate counts.) Don't add any of these, or a new vendor/tool, without Anil asking. The one exception Anil asked for (2026-11-11) is **paid help**: $10 per trip, a 5-point reward to the helper (points are a display layer over the cents ledger, 1 pt = 50¢; 20 points = a free trip, redeemed explicitly at accept) (`api/ROUTES.md` "Paid help"). Charge-on-success (approved 2026-12-04): **no money moves until a trip is confirmed helped** — accepting a helper saves a card via Stripe Checkout `setup` mode (nothing charged), the card is charged off-session only when the poster confirms the helper showed up, and a helper can withdraw (`POST /conversations/:id/withdraw`) before then. Nothing is charged on no-show or withdrawal, so there's no refund path (the old `fee_restored`/`no_show_refund`/`card_refund` credit reasons and the ops card-refund route are retired). A failed on-success charge emails the poster a one-click Stripe pay link. It's off unless `PAYMENTS_ENABLED` + Stripe keys are set, and must keep failing soft to the free flow. Alerts and nudges are email only (SMTP); WhatsApp is a share link (`wa.me`), not an API. Built so far: needs board, public share preview (`/n/:id`), "I'm flying" posts with two-way matching and email alerts, thank-you notes, report/block, the stale-need nudge, the travel-day "sorry, no one offered to help" email, board filters (from/to/via/date/flight/language), the public help/legal pages (`/faq`, `/support`, `/contact`, `/privacy`, `/terms`; operator 3PandaLabs LLC, New Jersey law, `support@3pandalabs.com`), the contact form (`POST /contact` → `OPS_EMAIL`), self-service account deletion, and "Book official airport assistance" links (a checked-in list of airport-run paid meet-and-assist services, clicks logged via `/go/assist/:iata` for future referral deals; TransitVault never operates these services).

## Naming

**TransitVault** everywhere, with no copy/identifier split. Every identifier is lowercase `transitvault`: repo, database, `transitvault_app` role, `transitvault-backups` R2 bucket (DB dumps only), Coolify resource `transitvault-api`, and the `/metrics` app key.

Hostnames, **all under one first label** (Cloudflare's per-app cert depends on it):
`transitvault.3pandalabs.com` (web) · `api.transitvault.3pandalabs.com` (proxied) · `api-internal.transitvault.3pandalabs.com` (DNS-only).

## Layout

`api/` (Fastify 5 + Drizzle + Zod + JWT) · `web/` (Next.js 16 on Cloudflare Workers) · `android/` · `infra/`. There's no React Native `app/`: the web app is mobile-first and installable as a PWA, and `android/` is a Bubblewrap **Trusted Web Activity** wrapping it for Google Play (`com.threepandalabs.transitvault`; build, signing and listing in `infra/play-store/README.md`). Web deploys update the Android app instantly. Keep `web/src/app/manifest.ts`, `android/twa-manifest.json` and the fingerprints in `web/src/app/.well-known/assetlinks.json/route.ts` in step. There's no Temporal worker either: the only timers are hourly in-process DB sweeps (nudges, paid help).

## Invariants

- Signed-in only, except the share preview `GET /public/needs/:id`, which returns only the label, route, date, flights and languages of an open, visible need (no age, notes, assistance or poster) and is `noindex`.
- Posts reported by 3 different people are hidden (`hidden_at`) from boards, previews, matches and alerts. Blocked pairs never see each other's posts and can't message each other.
- Match alerts go out at most once per (need, flight post) pair (`match_alerts`); each nudge at most once per need (`nudged_at`, `no_helper_emailed_at`), and a need gets at most one of the two.
- The API never returns another user's phone or email. People share contact details in conversations themselves.
- One conversation per (need, helper). Conversations: 404 for non-parties. Closed needs: owner only.
- Leg times are airport-local wall-clock encoded with `Z` (`api/src/lib/legs.ts`). Never convert them by timezone. The single exception is `lib/landing.ts`, which estimates the real landing instant (paid-help "did they help?" email) and the real departure instant (travel-day "no helper" email) and never writes either back to legs. The route columns are always derived from `legs`, never sent by the client.
- Account deletion anonymises the user row (`deleted_at`, a placeholder `@transitvault.invalid` email) instead of deleting it, closes their posts and zeroes their credit (`account_deleted`). It's refused while a paid-help acceptance they're part of is unresolved. Every email sender must skip `deleted_at` users (`sendMail` also drops the placeholder domain). Copy about fees, credit, refunds or what data is kept must stay in step across `api/ROUTES.md`, `/terms`, `/privacy` and `/faq`.
- New-user alert (2026-11-26): every `POST /auth/signup` that creates a row fires one "TransitVault New user" email (app, email, name, UTC time, user id) to `NEW_USER_ALERT_EMAIL` (default `3pandas@3pandalabs.com`, `off` disables) via `lib/newUserAlert.ts`, through the normal `sendMail` from `EMAIL_FROM_ADDRESS`. Fire-and-forget: never awaited, never fails a sign-up. A 409 conflict sends nothing; scenario test users run with it `off`. Any new place that creates a user row must decide whether it alerts.
- **India is free only** (2026-12-21; `api/ROUTES.md` "Markets"): `users.market` is `IN` for a +91 phone or an Indian connection at signup. The API refuses `accept`/`pay-fee` and gives no points; the web derives every paid surface, the panda helper included, from `usePaymentsConfig().enabled`, which is also off inside the Android app. Never show a price, points or a pay button without checking it.
- Paid help: one live acceptance per need; credit is a ledger (`credit_entries`, balance = sum) with each reason at most once per acceptance; every money step is an idempotent conditional update; the Stripe webhook verifies its signature on the raw body.

## Conventions copied from the org checklist (knowledge_base/launching-a-new-app.md)

- Migrations are idempotent and run at container start. Drizzle emits a bare `CREATE TYPE`, so wrap new enums in `DO $$ … EXCEPTION WHEN duplicate_object …`. Don't set `MIGRATION_DATABASE_URL`.
- `GET /metrics` uses the shared envelope. `METRICS_TOKEN` is optional (503 when unset).
- `web/.env.production` is committed with the `NEXT_PUBLIC_*` values. Use `next build --webpack`. No `proxy.ts`/middleware.
- `robots.ts` + `sitemap.ts`; `noindex` on every signed-in route.
- `node:22-alpine` Dockerfile. Coolify env vars are runtime-only.

## Git flow

Never commit directly to `main`: branch → PR → merge, committing as `3pandalabs-admin`. The conditional gitconfig keys on the `3pandalabs` remote URL. Stage files explicitly and never run `git add -A`.
