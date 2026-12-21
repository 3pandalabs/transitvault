# Google Play listing: TransitVault

Package `com.threepandalabs.transitvault` · Developer: 3PandaLabs LLC (organization account) · Category: **Travel & Local** · Free · No ads · No in-app purchases · Countries: **United States and India**.

**The app takes no payments.** Paid help ($10 per trip) exists only on the website, for accounts outside India. It is hidden in the Android app with no button or link to it (`isInAndroidApp`), and India accounts never see it anywhere (`api/ROUTES.md` "Markets"). Keep every listing text and screenshot free of prices, and never mention paying on the website.

## App name (30)
TransitVault by 3PandaLabs

## Short description (80)
Parent flying alone? Find someone on the same flight to keep them company.

## Full description (4000)
Is your mom or dad flying alone, maybe through a connection they've never done before?

TransitVault is a simple board for families. Post the trip: who is travelling, the languages they speak, the help they'd like, and every flight with its times, direct or connecting. Someone who is on the same flight sees it and reaches out. You talk privately in the app and agree on how they'll help: a friendly face at the gate, help finding the connecting flight, or just a chat on board.

HOW IT WORKS
• Post a trip: flights, connections and layovers, languages, and the help needed.
• Browse the board: filter by from, to, via, date, flight number and language.
• Flying soon? Post your own flights. TransitVault emails you when a parent is on the same flight, and tells families when a fellow traveller matches.
• Private conversations: one chat per trip and helper. Phone numbers and emails are never shown; people share what they want, when they want.
• Share the trip on WhatsApp with a public preview that hides personal details.
• Travel-day checklist, plus links to official airport meet-and-assist services you can book directly.
• Say thank you afterwards with a note.

FREE TO USE
Posting a trip, browsing the board, reaching out and messaging are free.

SAFE BY DESIGN
• Only signed-in members can see the board.
• Report or block anyone. Posts reported by three people are hidden.
• Delete your account any time from your profile.

Helpers are fellow travellers lending a hand, not hired escorts. TransitVault doesn't operate any assistance service.

Made by 3PandaLabs.

## English (India) listing, en-IN

Add under Store presence → Main store listing → Manage translations → English (India). App name, graphics and screenshots are the same as the default listing.

**Short description (80)**

Mum or Dad flying alone? Find someone on the same flight to keep them company.

**Full description (4000)**

Are your parents flying abroad to see you, maybe with a connection they've never done before?

TransitVault is a simple board for families. Post the trip: who is travelling, the languages they speak, the help they'd like, and every flight with its times, direct or connecting. Someone on the same flight sees it and reaches out. You chat privately in the app and agree on how they'll help: a friendly face at the gate, help finding the connecting flight, or just company on board.

HOW IT WORKS
• Post a trip: flights, connections and layovers, languages, and the help needed.
• Browse the board: filter by from, to, via, date, flight number and language, such as Hindi, Tamil, Telugu, Punjabi or Gujarati.
• Flying soon? Post your own flights. TransitVault emails you when a parent is on the same flight, and tells families when a fellow traveller matches.
• Private conversations: one chat per trip and helper. Phone numbers and emails are never shown; people share what they want, when they want.
• Share the trip on WhatsApp with a public preview that hides personal details.
• Travel-day checklist, plus links to official airport meet-and-assist services.
• Say thank you afterwards with a note.

FREE IN INDIA
Everything in TransitVault is free for accounts in India.

SAFE BY DESIGN
• Only signed-in members can see the board.
• Report or block anyone. Posts reported by three people are hidden.
• Delete your account any time from your profile.

Helpers are fellow travellers lending a hand, not hired escorts. TransitVault doesn't operate any assistance service.

Made by 3PandaLabs.

## Contact
- Email: transitvault@3pandalabs.com (the From address of all app mail; the site itself shows support@3pandalabs.com)
- Website: https://transitvault.3pandalabs.com
- Privacy policy: https://transitvault.3pandalabs.com/privacy
- Terms: https://transitvault.3pandalabs.com/terms
- Account deletion URL: https://transitvault.3pandalabs.com/support (public; explains Profile → Delete account, which is `/profile/delete` when signed in, and the contact form for people who can't sign in)

## Graphics (infra/play-store/)
- `graphics/play-icon-512.png`: Play Store app icon (512×512, opaque): "TransitVault" wordmark in #3b82f6 (a lighter tint of the app accent #1d4ed8, which is too dark on black) with "by 3PandaLabs" beneath, on #0a0a0a. Upload this one. (`graphics/icon-512.png` is the shield icon `npm run graphics` renders for the PWA/launcher.)
- `graphics/feature-graphic.png`: 1024×500
- `screenshots/framed/*.png`: phone screenshots, 1080×1920 (upload these). Raw captures are in `screenshots/raw/`.

## App content answers
- **Ads:** No.
- **App access:** Everything past the home page needs sign-in. Use the reviewer account already entered in Play Console, or create one on the live site with a US number and enter it under "App access" → "All or some functionality is restricted". Sign-up is email + password only (no Google/phone sign-in).
- **Target audience:** 18+ (not designed for children).
- **Content rating (IARC):** Social/communication app: users can interact and exchange messages (yes); shares user location (no; airports and flights are typed in, no GPS); digital purchases (no); AI-generated content (no). Expected rating: Everyone / PEGI 3 with "Users Interact".
- **News app:** No. **Government app:** No. **Financial features:** None. **Health:** No.
- **Data safety:**
  - Collected, all **required** unless noted: Name (account), Email address (account), Phone number (account; never shown to other members), User IDs, Messages → "Other in-app messages" (conversations, thank-you notes), Other user-generated content (trip and "I'm flying" posts: traveller label, age (optional), languages, help needed (optional, may mention e.g. a wheelchair), notes (optional), flight numbers, airports, times), Purchase history (optional: a US account that used paid help on the website has a fee and points record; the app itself takes no payments).
  - Purpose: App functionality, Account management, Developer communications (alert and reminder emails), Fraud prevention, security and compliance (reports, blocks, server logs).
  - Shared with third parties: No. Cloudflare, Hetzner, Stripe and Gmail act as service providers, which Play doesn't count as sharing.
  - Encrypted in transit: Yes. Users can request deletion: Yes (in-app Profile → Delete account + URL above). Account creation: username (email) + password, made in the app.
  - No location, contacts, photos, audio, or device identifiers. No analytics SDK, no crash SDK.
- **Permissions in the AAB:** none user-facing (verified with `aapt2 dump permissions` on build 1.0.0 (1) `com.threepandalabs.transitvault`: only the library's internal non-exported receiver permission; Chrome does the networking, notifications are off).
