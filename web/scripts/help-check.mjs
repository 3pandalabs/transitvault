// node scripts/help-check.mjs: the panda helper picks the right answer, typos
// included, and admits when it has none.
import assert from "node:assert";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const src = new URL("../src/", import.meta.url);
registerHooks({
  resolve(spec, ctx, next) {
    if (!spec.startsWith("@/")) return next(spec, ctx);
    const url = new URL(spec.slice(2) + ".ts", src);
    return next(existsSync(fileURLToPath(url)) ? url.href : spec, ctx);
  },
});
const { matchTopics } = await import("../src/lib/help/match.ts");
const { TOPICS, STARTERS, helpTopics, helpStarters } = await import("../src/lib/help/topics.ts");

const CASES = {
  "how does transitvault work": "start",
  "how do I post a trip": "post",
  "i want to help someone": "help",
  "can I post my own flight": "flight",
  "what help can I ask for": "assistance",
  "how does paid help work": "paid",
  "when am I charged": "paid",
  "how do helper points work": "points",
  "how do I message them": "messages",
  "will they see my phone number": "privacy",
  "is it safe": "safety",
  "can I repost the return trip": "return",
  "how will I get notified": "alerts",
  "cancel my trip": "cancel",
  "is transitvault free": "cost",
  "i forgot my pasword": "login",
  "delete my account": "delete",
  "how do I contact you": "contact",
  "what is the weather in paris": null,
  "asdf qwer": null,
  "": null,
};
let bad = 0;
for (const [q, want] of Object.entries(CASES)) {
  const got = matchTopics(q, TOPICS)[0]?.id ?? null;
  if (got !== want) {
    bad++;
    console.error(`"${q}": wanted ${want}, got ${got}`);
  }
}
assert.equal(new Set(TOPICS.map((t) => t.id)).size, TOPICS.length);
for (const id of STARTERS) assert(TOPICS.some((t) => t.id === id), id);
for (const t of TOPICS) assert.equal(matchTopics(t.q, TOPICS)[0]?.id, t.id, `its own question: ${t.q}`);
// Payments off (Android app, India): no answer mentions money, and cost questions still get one.
const free = helpTopics(false);
for (const t of free) assert(!/\$|\bpaid\b|\bpoints?\b|\bcard\b|charged/i.test(`${t.q} ${t.a}`), `money in a free answer: ${t.id}`);
for (const id of helpStarters(false)) assert(free.some((t) => t.id === id), id);
for (const q of ["is transitvault free", "how does paid help work", "when am I charged"]) assert.equal(matchTopics(q, free)[0]?.id, "cost", q);
assert.equal(helpTopics(true), TOPICS);
assert.equal(bad, 0);
console.log(`ok: ${Object.keys(CASES).length} questions, ${TOPICS.length} topics`);
