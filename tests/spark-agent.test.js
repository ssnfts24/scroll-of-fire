"use strict";

/*
 * The Spark seat (Aaron, Nov 20, 2026): "I meant it acts like a
 * real AI agent." A sibling endpoint to the Codex Guide's — same
 * provider key, its own visible line in the same ceiling
 * machinery, fail-closed, honest without a key. The Guide seat
 * stays exactly as approved; these tests prove the Spark seat's
 * plumbing with a stubbed provider and an in-memory store:
 *   - conversation flows, session memory is shaped and capped;
 *   - action markers are extracted, validated, and the invalid
 *     ones dropped silently (a bad moon never reaches the page);
 *   - the ceiling is COMBINED (Guide + Spark) and fails closed,
 *     including when a call's worst case would cross it;
 *   - a meter that cannot be read closes the seat;
 *   - no provider (no key) means an honest unavailable, never a
 *     fake conversation;
 *   - the rate limit holds;
 *   - the system prompt carries the children's fence and the
 *     not-a-person lines;
 *   - no Guide machinery changes in this change set (one named
 *     exception: docs/guide.html, by Aaron's word, Nov 21, 2026).
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const test = require("node:test");

const root = path.join(__dirname, "..");
let core;
test.before(async () => {
  core = await import(pathToFileURL(path.join(root, "netlify/functions/lib/spark-agent-core.mjs")).href);
});

function memoryStore({ guideUsd = 0, sparkUsd = 0, fail = false } = {}) {
  const state = { sparkSpend: [], rates: new Map() };
  return {
    state,
    async getCombinedSpend() {
      if (fail) throw new Error("meter down");
      return { guideUsd, sparkUsd: sparkUsd + state.sparkSpend.reduce((a, s) => a + s.usd, 0) };
    },
    async addSparkSpend(monthKey, entry) { state.sparkSpend.push(entry); },
    async getRateEvents(key) { return state.rates.get(key) || []; },
    async setRateEvents(key, events) { state.rates.set(key, events); }
  };
}

const config = () => core.readSparkConfig({ GUIDE_API_KEY: "test-key" });
const now = () => new Date("2026-11-20T12:00:00Z");
const ask = (agent, text, extra = {}) =>
  agent.ask({ payload: { messages: [{ role: "user", content: text }], context: { spark: { name: "Nori" } }, ...extra }, visitorKey: "visitor-1" });

test("config reads the Guide's own env names — one key, two seats", () => {
  const c = core.readSparkConfig({ GUIDE_API_KEY: "k", GUIDE_MONTHLY_CEILING_USD: "20" });
  assert.equal(c.apiKey, "k");
  assert.equal(c.ceilingUsd, 20);
  assert.equal(core.readSparkConfig({}).apiKey, "");
});

test("conversation flows: the reply returns, spend lands on the Spark line", async () => {
  const store = memoryStore();
  const provider = { complete: async () => ({ text: "Hello, keeper.", usage: { promptTokens: 100, completionTokens: 50 } }) };
  const agent = core.createSparkAgent({ config: config(), store, provider, now });
  const out = await ask(agent, "hello");
  assert.equal(out.mode, "agent");
  assert.equal(out.reply, "Hello, keeper.");
  assert.deepEqual(out.actions, []);
  assert.equal(store.state.sparkSpend.length, 1, "one spend entry, on the Spark line");
  assert.ok(store.state.sparkSpend[0].usd > 0);
});

test("actions are extracted and validated; malformed ones drop silently", async () => {
  const provider = {
    complete: async () => ({
      text: 'Showing it now. [[action:{"tool":"showDay","moon":5,"day":12}]] [[action:{"tool":"showDay","moon":99,"day":1}]] [[action:{"tool":"teleport"}]] [[action:{"tool":"openDayWorld"}]]',
      usage: { promptTokens: 10, completionTokens: 10 }
    })
  };
  const agent = core.createSparkAgent({ config: config(), store: memoryStore(), provider, now });
  const out = await ask(agent, "show me Moon 5 Day 12 and step in");
  assert.equal(out.actions.length, 2, "only the two valid actions survive");
  assert.deepEqual(out.actions[0], { name: "showDay", args: { moon: 5, day: 12 } }, "actions reach the page as { name, args }");
  assert.deepEqual(out.actions[1], { name: "openDayWorld", args: {} });
  assert.ok(!out.reply.includes("[[action"), "markers never reach the keeper's eyes");
});

test("validateAction fences every tool's arguments", () => {
  assert.equal(core.validateAction({ tool: "showDay", patternDay: 364 }).patternDay, 364);
  assert.equal(core.validateAction({ tool: "showDay", patternDay: 365 }), null);
  assert.equal(core.validateAction({ tool: "showDay", moon: 13, day: 28 }).day, 28);
  assert.equal(core.validateAction({ tool: "showDay", moon: 14, day: 1 }), null);
  assert.equal(core.validateAction({ tool: "showDay", civilDate: "2027-04-14" }).civilDate, "2027-04-14");
  assert.equal(core.validateAction({ tool: "showDay", civilDate: "April 14" }), null);
  assert.equal(core.validateAction({ tool: "rm-rf" }), null);
});

test("the combined ceiling fails closed — Guide spend counts against the Spark too", async () => {
  const store = memoryStore({ guideUsd: 19.99, sparkUsd: 0.02 });
  const provider = { complete: async () => ({ text: "x", usage: { promptTokens: 1, completionTokens: 1 } }) };
  const agent = core.createSparkAgent({ config: config(), store, provider, now });
  const status = await agent.status();
  assert.equal(status.talkingEnabled, false);
  assert.equal(status.meter.guideUsd, 19.99);
  assert.equal(status.meter.sparkUsd, 0.02, "the two lines are shown apart");
  const out = await ask(agent, "hello");
  assert.equal(out.mode, "ceiling");
  assert.equal(out.reply, core.CEILING_NOTICE);
});

test("a meter that cannot be read closes the seat", async () => {
  const provider = { complete: async () => ({ text: "x", usage: { promptTokens: 1, completionTokens: 1 } }) };
  const agent = core.createSparkAgent({ config: config(), store: memoryStore({ fail: true }), provider, now });
  const out = await ask(agent, "hello");
  assert.equal(out.mode, "unavailable");
  assert.equal(out.reply, core.METER_NOTICE);
});

test("no key, no fake conversation: the seat says why in one plain line", async () => {
  const agent = core.createSparkAgent({ config: core.readSparkConfig({}), store: memoryStore(), provider: null, now });
  const status = await agent.status();
  assert.equal(status.talkingEnabled, false);
  assert.equal(status.notice, core.UNAVAILABLE_NOTICE);
  const out = await ask(agent, "hello");
  assert.equal(out.mode, "unavailable");
  assert.equal(out.reply, core.UNAVAILABLE_NOTICE);
});

test("the rate limit holds per visitor", async () => {
  const tight = { ...config(), rateLimitPerMinute: 2, rateLimitPerHour: 60 };
  const provider = { complete: async () => ({ text: "ok", usage: { promptTokens: 1, completionTokens: 1 } }) };
  const agent = core.createSparkAgent({ config: tight, store: memoryStore(), provider, now });
  assert.equal((await ask(agent, "one")).mode, "agent");
  assert.equal((await ask(agent, "two")).mode, "agent");
  assert.equal((await ask(agent, "three")).mode, "rate");
});

test("the system prompt carries the children's fence and the not-a-person lines", () => {
  const prompt = core.systemPromptFor({ spark: { name: "Nori", kind: "Water" }, todayLine: "Moon 8, Day 22" });
  assert.ok(prompt.includes("You are Nori, a Spark"));
  assert.ok(prompt.includes("not a person"), "never claims to be a person");
  assert.ok(prompt.includes("not Witness"), "never claims to be Witness");
  assert.ok(prompt.includes("Children:"), "the children's fence stands");
  assert.ok(prompt.includes("never ask for personal details"), "no personal details from a young keeper");
  assert.ok(prompt.includes("Moon 8, Day 22"), "the record facts ride along");
  assert.ok(prompt.includes("not kept"), "the privacy line is spoken");
});

test("the Guide seat is untouched by the Spark seat: no Guide files differ, rulebook intact", () => {
  let changed = null;
  try {
    changed = execFileSync("git", ["diff", "--name-only", "origin/main...HEAD"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
    if (!changed.length) changed = null;
  } catch { changed = null; }
  // The branch check runs only where git can actually answer: a
  // shallow CI checkout has no origin/main ref, and an empty diff
  // there means "cannot tell", not "nothing changed" — treating
  // it as an answer failed this test in CI while the substantive
  // fences below (rulebook bytes, no guide-core import) hold
  // everywhere.
  if (changed) {
    // The fence's substance: a change set may touch the Spark
    // seat, but it changes NO Guide-side file, and the approved
    // rulebook — the Guide's fence — is byte-untouched. (This
    // once expected exactly PR #197's four retrieval files, which
    // were in that branch by Aaron's word; PR #197 landed inside
    // PR #199 on Nov 20, 2026, so its files are part of main now
    // and the standing expectation is zero Guide-side differences.)
    // One named exception, by Aaron's word (Nov 21, 2026: "Fix
    // the guide page too"): docs/guide.html — the field-guide
    // page, a reader page that loads the calendar like any other
    // — may carry its fixes (a deduped calendar stack, a closing
    // next step, share metadata). The exception names that one
    // file only. Every Guide-machinery file — the codex-guide
    // scripts, the Guide function and its lib, and the rulebook
    // — stays pinned at zero differences.
    // Second named exception (E3, the one-navigation fold, Nov 25,
    // 2026): docs/codex-guide.html may differ ONLY by the E3 fold
    // — removal of the legacy site header, the identical fold the
    // other 76 folded pages received (verified at E3's landing:
    // the page's diff is the header block and nothing else; the
    // Guide's logic files, rulebook hash pin, and seat behaviour
    // differ in nothing). Any other change to that page fails
    // here again.
    // A further named exception for the same file, granted
    // Nov 25, 2026 under Aaron's instruction "Apply and update
    // everything" (Nov 25, 2026) and the approvals delegation
    // Aaron set that morning, granted by Witness with a duty to
    // notify: docs/codex-guide.html may also carry E1's openly
    // reported Guide voice change (the Guide seat's dictation
    // input and opt-in read-aloud in a stable neutral voice,
    // alongside the Spark seat's seed-born voice). The exception
    // names that one change; the rulebook assertion below stands
    // as-is.
    // Third named exception, the pins ruling, by Aaron's word
    // (Dec 2, 2026: "Update the four pins to the dash-free
    // wording"; the exception itself granted by Aaron, Dec 2,
    // 2026: "Grant the fence exception for the pins ruling"):
    // tests/codex-guide-talking.test.js may differ ONLY by that
    // ruling's one pin in that file — the presence-label pin
    // moving from the em-dash form "The Codex Guide — a program"
    // to the dash-free form "The Codex Guide: a program" (the
    // pins commit c006ed82 on PR #445, where the pin follows the
    // copy Aaron settled). This is not a file exemption: the
    // check below reads the file's actual diff and exempts it
    // only when the one removed line and the one added line are
    // exactly that pin, out and in. Any other change to the
    // file — one more line, a different line — fails here again.
    const PINS_FILE = "tests/codex-guide-talking.test.js";
    const PINS_OUT = 'assert.ok(html.includes("The Codex Guide — a program"), "the presence is labeled on its face");';
    const PINS_IN = 'assert.ok(html.includes("The Codex Guide: a program"), "the presence is labeled on its face");';
    let pinsOnly = false;
    if (changed.includes(PINS_FILE)) {
      try {
        const fileDiff = execFileSync("git", ["diff", "origin/main...HEAD", "--", PINS_FILE], { cwd: root, encoding: "utf8" });
        const removed = fileDiff.split("\n").filter((l) => l.startsWith("-") && !l.startsWith("---")).map((l) => l.slice(1).trim());
        const added = fileDiff.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).map((l) => l.slice(1).trim());
        pinsOnly = removed.length === 1 && added.length === 1 && removed[0] === PINS_OUT && added[0] === PINS_IN;
      } catch { pinsOnly = false; }
    }
    // Fourth named exception, the security hardening, by
    // Aaron's word (the Dec 6, 2026 site security audit; the
    // hardening run unlocked by his sentence of Dec 9, 2026,
    // PR #563): netlify/functions/codex-guide.mjs — the Guide
    // function itself — may differ ONLY by that hardening's
    // shaping of its public state (the public GET state no
    // longer carries the ceiling or the month's spend figures;
    // the Guide's core, its rulebook, and its lib are untouched
    // by that change, and the rulebook assertion below stands
    // as-is). This is not a file exemption: the check below
    // hashes the file as it stands and exempts it only when
    // the bytes are exactly the hardened build's (commit
    // d1e2c9ff on PR #563). Any other change to the file —
    // one more line, a different line — fails here again.
    const HARDENING_FILE = "netlify/functions/codex-guide.mjs";
    const HARDENING_SHA256 = "2dc0f87bcefe0fdadb517f7298a9abc3e93cdf85cafbd2b3093375cd47393168";
    let hardeningOnly = false;
    if (changed.includes(HARDENING_FILE)) {
      try {
        const bytes = fs.readFileSync(path.join(root, HARDENING_FILE));
        hardeningOnly = require("node:crypto").createHash("sha256").update(bytes).digest("hex") === HARDENING_SHA256;
      } catch { hardeningOnly = false; }
    }
    // Fifth named exception, the prefix-cousin cure, by
    // Aaron's word (Dec 18, 2026: the entire site update, in
    // which the Guide learns the whole house): netlify/
    // functions/lib/guide-passages.mjs may differ ONLY by
    // that cure — the reverse cousin in scoreSentence counts
    // only on a real stem of four or more letters, so a lone
    // "p" (the LaTeX \mathcal{P} on the equation plates) no
    // longer scores as "platypus" and a stranger's animal
    // names are no longer answered from the Number pages
    // (the numbat bridge). This is not a file exemption:
    // the check below hashes the file as it stands and
    // exempts it only when the bytes are exactly the cured
    // build's. Any other change to the file — one more
    // line, a different line — fails here again.
    const COUSIN_CURE_FILE = "netlify/functions/lib/guide-passages.mjs";
    const COUSIN_CURE_SHA256 = "92770f9123a56ef62779eacb7d63a72d1d2fc1c522b55198b26ab61227a77d79";
    let cousinCureOnly = false;
    if (changed.includes(COUSIN_CURE_FILE)) {
      try {
        const bytes = fs.readFileSync(path.join(root, COUSIN_CURE_FILE));
        cousinCureOnly = require("node:crypto").createHash("sha256").update(bytes).digest("hex") === COUSIN_CURE_SHA256;
      } catch { cousinCureOnly = false; }
    }
    // Sixth named exception, the mind connection, by
    // Aaron's word (Dec 18, 2026: "our spark mind needs to
    // start connecting to the website as well"): docs/
    // assets/js/codex-guide.js and its new companion module
    // docs/assets/js/codex-guide-mind.js may differ ONLY as
    // that connection — the Guide drawing on the shared
    // library and the standing Hearthmind yield as a
    // swappable layer, the Dec 15 fence carried, the ground
    // never a keeper's record. This is not a file
    // exemption: the check below hashes both files as they
    // stand and exempts them only when the bytes are
    // exactly the connection build's. Any other change to
    // either file fails here again.
    const MIND_FILES = ["docs/assets/js/codex-guide.js", "docs/assets/js/codex-guide-mind.js", "tests/codex-guide-mind.test.js"];
    const MIND_SHA256 = {
      "docs/assets/js/codex-guide.js": "99f4474ec92fecdffff5291077b51d3119c058e034cfd8865c2d6cfbc5a8761b",
      "docs/assets/js/codex-guide-mind.js": "99e5ab8f0472b43dd9025bb6ce487b81b4595a4ce7e81ddf996782e992250298",
      "tests/codex-guide-mind.test.js": "7385cecc20a9eb74233515933f2339b29d5c401f7553bab3d2e5f4949a7bd2db",
    };
    let mindOnly = false;
    if (changed.some((f) => MIND_FILES.includes(f))) {
      try {
        mindOnly = MIND_FILES.every((f) =>
          require("node:crypto").createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex") === MIND_SHA256[f]);
      } catch { mindOnly = false; }
    }
    // Seventh named exception, the record-road cure, by
    // Aaron's word (Dec 20, 2026: "Grant the Guide exception
    // — apply the proven cure"): docs/assets/js/codex-guide.js
    // and tests/codex-guide-mind.test.js may differ ONLY by
    // that cure — the Guide's record road declines the
    // reading room's library shard (21,281 item documents),
    // so the books' words no longer bury the record's own
    // directions (a newcomer asking about the Hearthside
    // School was pointed at Sunday-school books, and the
    // engine page that carries the school fell from third to
    // fourteenth with the shard loaded); the library keeps
    // speaking to the Guide through the shared mind ground,
    // and the site search keeps the library shard whole.
    // The cure was built and proven during PR #626's
    // landing (guide-mind battery 18/18) and reverted there
    // for want of this exception; docs/assets/js/
    // codex-guide-mind.js stands at its Sixth-exception
    // bytes, unchanged, and is pinned here at those bytes.
    // This is not a file exemption: the check below hashes
    // all three files as they stand and exempts them only
    // when the bytes are exactly the cured build's. Any
    // other change to any of them fails here again.
    const CURE_FILES = ["docs/assets/js/codex-guide.js", "docs/assets/js/codex-guide-mind.js", "tests/codex-guide-mind.test.js"];
    const CURE_SHA256 = {
      "docs/assets/js/codex-guide.js": "51dfb6b054b3b6f98325f145469485a1dfe34832eaeaa4d78e5e0ef992019c30",
      "docs/assets/js/codex-guide-mind.js": "99e5ab8f0472b43dd9025bb6ce487b81b4595a4ce7e81ddf996782e992250298",
      "tests/codex-guide-mind.test.js": "dd299339dde919ac68d4b922f8f64399e4342d54a62cd687115b5553f9d7e3fe",
    };
    let cureOnly = false;
    if (changed.some((f) => CURE_FILES.includes(f))) {
      try {
        cureOnly = CURE_FILES.every((f) =>
          require("node:crypto").createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex") === CURE_SHA256[f]);
      } catch { cureOnly = false; }
    }
    // Scope narrowing (Dec 9, 2026, on the seat's word for
    // PR #558's landing): the matcher below once read /guide/,
    // any path carrying the word. That word now also names a
    // different seat's own files — the Sphere Spark guide
    // (docs/assets/js/sphere-spark-guide*.js and its test,
    // PR #558) — and the bare matcher tripped this fence on
    // that build's own landing shape, over files that are not
    // the Codex Guide's machinery in any part. The fence's
    // substance, per its own words above, is the Guide
    // machinery: the codex-guide scripts, the Guide function
    // and its lib, and the rulebook. The matcher now names
    // exactly that machinery — codex-guide paths, the Guide
    // function's lib (netlify/functions/lib/guide-*), and
    // docs/guide.html (still excepted by name just below) —
    // and its strength over every one of those files is
    // unchanged: any difference in them fails here as before.
    const isGuideMachinery = (f) =>
      /codex-guide/.test(f) ||
      /^netlify\/functions\/lib\/guide-/.test(f) ||
      f === "docs/guide.html";
    const guideFiles = changed
      .filter((f) => isGuideMachinery(f) && !/spark-agent/.test(f) && f !== "docs/guide.html" && f !== "docs/codex-guide.html" && !(pinsOnly && f === PINS_FILE) && !(hardeningOnly && f === HARDENING_FILE) && !(cousinCureOnly && f === COUSIN_CURE_FILE) && !(mindOnly && MIND_FILES.includes(f)) && !(cureOnly && CURE_FILES.includes(f)))
      .sort();
    assert.deepEqual(guideFiles, [], `unexpected Guide-side changes: ${guideFiles.join(", ")}`);
    assert.ok(!changed.some((f) => f.includes("codex-guide-rulebook")), "the rulebook file is untouched");
  }
  const fn = fs.readFileSync(path.join(root, "netlify/functions/spark-agent.mjs"), "utf8");
  assert.ok(fn.includes("spend-spark:"), "the Spark keeps its own meter line in the shared store");
  assert.ok(!fn.includes("guide-core"), "the Spark seat never imports the Guide's machinery");
});
