import type { HelpTopic } from "@/lib/help/match";

// What the panda helper can answer. Plain text we wrote; keep it true when a
// screen moves, a fee changes or a rule changes. Check with:
// node scripts/help-check.mjs

const BOARD = { label: "Needs board", href: "/needs" };
const POSTNEED = { label: "Post a trip", href: "/needs/new" };
const POSTFLIGHT = { label: "I'm flying", href: "/flights/new" };
const MESSAGES = { label: "Messages", href: "/messages" };
const SUPPORT = { label: "Help & support", href: "/support" };

/** Answers that never mention money, for the Android app and India (api/ROUTES.md "Markets"). */
const FREE_ANSWERS: Record<string, string> = {
  cancel: "A family can close a trip any time. A helper who offered can withdraw before the trip, from the conversation.",
  cost: "Yes. Posting a trip, browsing, reaching out and messaging are all free.",
  delete: "Open your Profile and choose Delete account. It closes your posts and removes your details. If a trip with a confirmed helper is still in progress, it has to finish first.",
};
const PAID_ONLY = new Set(["paid", "points"]);

export const TOPICS: HelpTopic[] = [
  {
    id: "start",
    q: "How does TransitVault work?",
    a: "A parent flying alone? A family member posts the trip — who's travelling, the flights, connections and the help they'd like. Someone travelling on a matching flight sees it and reaches out, which opens a private conversation so they can keep your parent company along the way.",
    keys: ["how transitvault work", "get started", "begin", "how use", "overview"],
    links: [BOARD],
  },
  {
    id: "post",
    q: "How do I post a trip?",
    a: "Open Post a trip, add who's travelling, their languages, the help they'd like and each flight with its times and connections. It goes on the needs board, and anyone on a matching flight can offer to help.",
    keys: ["post trip", "post need", "add trip", "create need", "list trip", "post flight detail", "add need", "post"],
    links: [POSTNEED],
  },
  {
    id: "help",
    q: "How do I offer to help someone?",
    a: "Browse the needs board, open a trip that matches a flight you're on, and reach out. That opens a private conversation with the family so you can agree how you'll help.",
    keys: ["offer help", "help someone", "volunteer", "reach out", "i want to help", "assist traveller", "be a helper", "help"],
    links: [BOARD],
  },
  {
    id: "flight",
    q: "Can I post my own flight?",
    a: "Yes. Use I'm flying to post the flight you're on. We match it against open trips both ways and email you when a family on your flight could use a hand.",
    keys: ["post my flight", "im flying", "i am flying", "my flight", "add my flight", "flying myself", "register flight"],
    links: [POSTFLIGHT],
  },
  {
    id: "assistance",
    q: "What kind of help can I ask for?",
    a: "Company through the airport and the flight: help at check-in, getting to the gate, through a connection, and a friendly face on board. You can flag things like a wheelchair, a first-time flyer, or a preference for a companion's gender. TransitVault doesn't offer official airport assistance itself, but we link you to airports that do.",
    keys: ["what help", "kind of help", "assistance", "wheelchair", "first time flyer", "companion", "what can i ask", "special assistance", "mobility"],
    links: [BOARD],
  },
  {
    id: "paid",
    q: "How does paid help work?",
    a: "Paid help is optional: $10 for a trip. Nothing is charged when you accept a helper — we only save a card. The $10 is charged after the trip, and only once you confirm the helper was actually there. If they don't show, or the helper withdraws, you're charged nothing.",
    keys: ["paid help", "pay helper", "charge on success", "when am i charged", "save card", "ten dollars", "reward helper", "paid trip"],
    links: [MESSAGES],
  },
  {
    id: "points",
    q: "How do helper points work?",
    a: "A helper earns 5 points for a paid trip they complete. Points are just a friendly tally — 20 points is a free trip, which a family can choose to use when they accept a helper.",
    keys: ["points", "reward points", "free trip", "redeem points", "helper reward", "earn points", "point"],
  },
  {
    id: "messages",
    q: "How do I message the other person?",
    a: "Once someone reaches out about a trip, use Messages to agree the details. Keep it in TransitVault — it's where everything about that trip stays.",
    keys: ["message", "messages", "chat", "contact them", "talk to", "reach family", "reach helper", "conversation"],
    links: [MESSAGES],
  },
  {
    id: "privacy",
    q: "Will the other person see my phone or email?",
    a: "No. TransitVault never shows your phone number or email to anyone. If you want to share contact details, you do that yourself inside the conversation.",
    keys: ["phone number", "see my email", "share contact", "my details", "contact details", "privacy", "personal info"],
    links: [MESSAGES],
  },
  {
    id: "safety",
    q: "Is it safe?",
    a: "TransitVault is deliberately simple and keeps you in control: your contact details stay private until you share them, every conversation stays on record, and you can report or block anyone. A trip reported by a few different people is hidden. Please read our safety page before meeting a helper.",
    keys: ["safe", "safety", "trust", "is it safe", "scam", "stranger", "report block", "secure"],
    links: [{ label: "Safety", href: "/safety" }],
  },
  {
    id: "return",
    q: "Can I repost the return trip?",
    a: "Yes. When a trip is done you can repost it for the return journey in a tap, so you don't have to type the flights again.",
    keys: ["return trip", "repost", "back trip", "round trip", "return journey", "coming back", "repost trip"],
    links: [{ label: "My trips", href: "/my-needs" }],
  },
  {
    id: "alerts",
    q: "How will I know when there's a match?",
    a: "By email. We email the family when someone offers to help, and we email travellers when a family on their flight could use a hand. There's no app notification to watch.",
    keys: ["notify", "notification", "alert", "email me", "how know match", "get notified", "when matched"],
  },
  {
    id: "cancel",
    q: "How do I cancel or withdraw?",
    a: "A family can close a trip any time. A helper who offered can withdraw before the trip — and with paid help, withdrawing or a no-show means no one is charged.",
    keys: ["cancel", "withdraw", "pull out", "cancel trip", "close trip", "back out", "cancel help"],
    links: [MESSAGES],
  },
  {
    id: "cost",
    q: "Is TransitVault free?",
    a: "Posting a trip and offering to help are free. The only optional cost is paid help — $10 for a trip — and even that is charged only after the trip is confirmed done.",
    keys: ["free", "cost", "price", "does it cost", "is it free", "how much", "expensive", "fees"],
  },
  {
    id: "login",
    q: "I can't sign in",
    a: "Use Forgot password and we'll email you a link to choose a new one. It works once and expires after a short while.",
    keys: ["password", "login", "log in", "sign in", "signin", "forgot", "reset password", "cant sign", "locked out"],
    links: [{ label: "Forgot password", href: "/forgot-password" }, { label: "Sign in", href: "/login" }],
  },
  {
    id: "delete",
    q: "How do I delete my account?",
    a: "Open your Profile and choose Delete account. It closes your posts and removes your details. You can't delete while a paid-help trip you're part of is still open.",
    keys: ["delete account", "close account", "remove account", "delete data", "delete my account", "deactivate"],
    links: [{ label: "Delete account", href: "/profile/delete" }, { label: "Profile", href: "/profile" }],
  },
  {
    id: "contact",
    q: "How do I reach your team?",
    a: "Use the Contact page to send us a message, or read the FAQ and support pages. We reply by email.",
    keys: ["contact", "reach team", "support", "email you", "get in touch", "customer service", "contact us", "faq"],
    links: [{ label: "Contact us", href: "/contact" }, SUPPORT],
  },
];

/** Offered before anything is typed. */
export const STARTERS = ["start", "post", "help", "paid", "safety"];

/** The topics to answer from: everything when paid help is on, the money-free set when it's off. */
export function helpTopics(paid: boolean): HelpTopic[] {
  if (paid) return TOPICS;
  return TOPICS.filter((t) => !PAID_ONLY.has(t.id)).map((t) => {
    // A question about paying still gets an answer: it's free.
    if (t.id === "cost") return { ...t, a: FREE_ANSWERS.cost!, keys: [...t.keys, "paid help", "pay helper", "charge", "charged"] };
    return FREE_ANSWERS[t.id] ? { ...t, a: FREE_ANSWERS[t.id]! } : t;
  });
}

export const helpStarters = (paid: boolean): string[] => (paid ? STARTERS : STARTERS.map((id) => (id === "paid" ? "cost" : id)));
