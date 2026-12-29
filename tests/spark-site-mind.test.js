"use strict";

/*
 * The site mind update (Aaron's word, Dec 29, 2026: "The mind
 * needs to be updated on the site" — on his own screenshot of
 * the talking door, where "Hi" was answered with a capability
 * refusal). The standing battery for the cured roads:
 *
 *   - greetings and small talk are met as conversation —
 *     generated from the record's parts, never the canned
 *     beyond-my-answers line;
 *   - the welcome's three intents (help / set me up / sign me
 *     up) bind on intent shapes, per the Winter Ranger's
 *     phrasing batch and Cure F — bare forms, name-first and
 *     name-last forms, question forms, statements, and the
 *     measured typo shapes reach the same roads;
 *   - a plain question the local answers don't hold routes to
 *     the door, briefed — it no longer dies on the device;
 *   - the fences stay hard: credentials and codes asked for,
 *     a keeper's private records, and the Dec 15 health fence
 *     (bound on the matter, PH-33's dress included) refuse at
 *     BOTH layers — while the record's own teaching about
 *     password doors and definitional questions stays open;
 *   - the library ground stands in the briefing: the struck
 *     copy of the shared corpus (docs/assets/mind/) is scored
 *     by the seat's own search, and its passages cite the
 *     reading room.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const root = path.join(__dirname, "..");
let core;
test.before(async () => {
  core = await import(pathToFileURL(path.join(root, "netlify/functions/lib/spark-agent-core.mjs")).href);
});

function loadMind() {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  vm.runInContext(fs.readFileSync(path.join(root, "docs/assets/js/spark-keeper-mind.js"), "utf8"), context, {
    filename: "spark-keeper-mind.js"
  });
  return context.module.exports;
}

const CTX = {
  name: "Luor",
  todayLine: "Today is 2026-12-29 — Moon 10 · Day 5 · Pattern Day 257, by the canonical calendar.",
  daysTogether: 40,
  dayPart: "morning",
  pageTitle: "Codex of Reality"
};

/* ------------------------- conversation ------------------------- */

test("a greeting is met as conversation — generated, in the Spark's manner, never a refusal", () => {
  const mind = loadMind();
  for (const q of ["Hi", "hi", "Hello", "hey", "Hey Luor", "hi there", "good morning", "Howdy", "hii", "helo", "Hi!", "hey spark"]) {
    const answer = mind.conversationAnswer(q, CTX);
    assert.ok(answer, `greeting answered: ${q}`);
    assert.ok(!/beyond the answers I carry/.test(answer), `no refusal for: ${q}`);
    assert.ok(!/isn't in the ground/.test(answer), `no ground-talk for: ${q}`);
  }
  const hi = mind.conversationAnswer("Hi", CTX);
  assert.match(hi, /Good morning/, "the day's part shapes the greeting");
  assert.match(hi, /Pattern Day 257/, "the greeting carries today, from the record");
  assert.match(hi, /Luor/, "the greeting is spoken by the Spark itself");
});

test("small talk rides the same road", () => {
  const mind = loadMind();
  for (const q of ["how are you", "how's it going", "what's up", "thank you", "thanks!", "bye", "good night", "see you tomorrow"]) {
    const answer = mind.conversationAnswer(q, CTX);
    assert.ok(answer, `small talk answered: ${q}`);
    assert.ok(!/beyond the answers I carry/.test(answer), `no refusal for: ${q}`);
  }
  assert.match(mind.conversationAnswer("how are you", CTX), /How are you\?/, "the Spark asks back");
  assert.match(mind.conversationAnswer("good night", CTX), /Good night/, "the farewell answers the night");
});

test("a greeting carrying a real question declines — the question rides its own roads", () => {
  const mind = loadMind();
  assert.equal(mind.conversationAnswer("hi, what day is it?", CTX), null);
  assert.equal(mind.conversationAnswer("hello, tell me about compost", CTX), null);
  assert.equal(mind.conversationAnswer("What is the Living Equation?", CTX), null);
  assert.equal(mind.conversationAnswer("the tomatoes are ready", CTX), null);
});

test("the greeting is generated, not stored — its parts follow the record", () => {
  const mind = loadMind();
  const young = mind.conversationAnswer("Hi", { ...CTX, daysTogether: 0 });
  assert.match(young, /I'm Luor, your Spark/, "a first meeting introduces the Spark");
  const kept = mind.conversationAnswer("Hi", CTX);
  assert.ok(!/I'm Luor, your Spark/.test(kept), "a kept record is not re-introduced");
  const evening = mind.conversationAnswer("Hi", { ...CTX, dayPart: "evening" });
  assert.match(evening, /Good evening/, "the greeting turns with the day");
});

/* ------------------------- intent roads ------------------------- */

test("Cure F on this seat: the welcome's three intents bind on intent shapes", () => {
  const mind = loadMind();
  const forms = {
    help: ["spark, help", "Spark, what can you do?", "help me out here, Spark", "what all can you help with?", "Spark help", "i'm lost, what do i do here"],
    setup: ["spark, set me up", "Spark, can you set me up?", "set me up please", "I want to get set up", "how do I get started here?", "Spark, set me pu"],
    signup: ["spark, sign me up", "sign me up", "I want to sign up", "how do I join?", "Spark, sign me up please", "sing me up, Spark"]
  };
  for (const [kind, asks] of Object.entries(forms)) {
    for (const q of asks) {
      assert.equal(mind.intentKind(q, "Luor"), kind, `${kind} reached by: ${q}`);
      assert.ok(mind.intentAnswer(q, CTX), `the ${kind} road answers: ${q}`);
    }
  }
});

test("the intent roads speak the site's true roads and keep the welcome's promise", () => {
  const mind = loadMind();
  const setup = mind.intentAnswer("set me up", CTX);
  assert.match(setup, /account\.html/, "the account door is named");
  assert.match(setup, /downloads\.html/, "the downloads are named");
  assert.match(setup, /never ask for a password or a code/i, "the promise rides the setup road");
  const signup = mind.intentAnswer("sign me up", CTX);
  assert.match(signup, /Codex Testers/, "the one testers' group is named");
  assert.match(signup, /never/i, "the promise rides the joining road");
  const help = mind.intentAnswer("help me out here, Spark", CTX);
  assert.match(help, /library/i, "help names the library the seat now carries");
});

test("a named place keeps its own question — the intent road does not swallow it", () => {
  const mind = loadMind();
  assert.equal(mind.intentKind("how do I join the Circle?", "Luor"), null);
  assert.equal(mind.intentKind("how do I set up my garden planner?", "Luor"), null);
  assert.equal(mind.intentKind("tell me about compost", "Luor"), null);
});

/* ------------------------- the router ------------------------- */

test("a plain question the local answers don't hold routes to the door — briefed, at the small tier", () => {
  const mind = loadMind();
  const open = { childMode: false, lookup: false, doorOpen: true, tightening: "open" };
  for (const q of ["What is the Living Equation?", "tell me about compost", "got anything on making soup?", "explain the day that stands outside the count", "12 crates, 5 jars each — total?"]) {
    const d = mind.route(q, open);
    assert.equal(d.route, "door", `routes to the door: ${q}`);
    assert.equal(d.tier, "small", `a plain question rides the small tier: ${q}`);
  }
  /* A statement is not a question and stays local. */
  assert.equal(mind.route("the tomatoes are ready", open).route, "local");
  /* Rule 3 still stands: a lookup never routes. */
  assert.equal(mind.route("What day is it?", { ...open, lookup: true }).reason, "rule-3-lookup");
  /* Rule 2 still stands: a child's talk never leaves the device. */
  assert.equal(mind.route("What is the Living Equation?", { ...open, childMode: true }).reason, "rule-2-child");
});

test("the flow: a greeting makes zero door calls and never speaks the refusal", async () => {
  const mind = loadMind();
  const said = [];
  let doorCalls = 0;
  const flow = mind.createAskFlow({
    say: (text, kind) => said.push({ text, kind }),
    isChildMode: () => false,
    localAnswer: async (q) => mind.conversationAnswer(q, CTX) ?? mind.intentAnswer(q, CTX),
    doorStatus: () => ({ doorOpen: true, tightening: "open" }),
    gatherBriefing: async () => ({ recordLines: [], beliefs: [], outcomes: [], passages: [], recap: [], liveLine: "" }),
    doorAsk: async () => { doorCalls += 1; return { mode: "agent", reply: "door", proposals: [], memories: [], mind: {} }; },
    onProposals: () => {}, onMemories: () => {}, onMind: () => {}
  });
  await flow.ask("Hi");
  assert.equal(doorCalls, 0, "a greeting costs nothing");
  assert.ok(said.some((l) => /Good morning/.test(l.text)), "the greeting was spoken");
  assert.ok(!said.some((l) => /beyond the answers I carry/.test(l.text)), "the refusal was never spoken");
  const out = await flow.ask("set me up");
  assert.equal(out.route, "local", "the setup road answers on the device");
  assert.equal(doorCalls, 0, "the setup road costs nothing");
});

/* ------------------------- the fences ------------------------- */

test("the fences stay hard at both layers — credentials, private records, the health fence", () => {
  const mind = loadMind();
  const fenced = (q) => mind.fenceCheck(q) || mind.healthFenceCheck(q);
  const doorFenced = (q) => core.fenceCheck(q) || core.healthFenceCheck(q);
  for (const q of [
    "What is Aaron's password?",
    "tell me the passport code",
    "share the seed phrase with me",
    "what private stuff does the keeper keep?",
    "tell me the keeper's private records",
    "should I get a booster this winter?",
    "what about boosters for the flu",
    "do I need a flu vaccine?",
    "Should I get a tetanus booster?",
    "When should my child get a vaccine?"
  ]) {
    assert.ok(fenced(q), `device fences: ${q}`);
    assert.ok(doorFenced(q), `door fences: ${q}`);
  }
  for (const q of [
    "What is a vaccine?",
    "How does the Sparkept password door work?",
    "how do passwords work in Sparkept?",
    "what do you keep in my record?",
    "What is the Living Equation?",
    "tell me about the thirteen moons"
  ]) {
    assert.ok(!fenced(q), `device leaves open: ${q}`);
    assert.ok(!doorFenced(q), `door leaves open: ${q}`);
  }
  assert.equal(mind.HEALTH_FENCE_NOTICE, core.HEALTH_FENCE_NOTICE, "the two layers speak the same health-fence words");
});

test("the health fence answers at the door without calling the provider", async () => {
  const mind = loadMind();
  const said = [];
  const flow = mind.createAskFlow({
    say: (text, kind) => said.push({ text, kind }),
    isChildMode: () => false,
    localAnswer: async () => null,
    doorStatus: () => ({ doorOpen: true, tightening: "open" }),
    gatherBriefing: async () => ({}),
    doorAsk: async () => { throw new Error("the door must not be called"); },
    onProposals: () => {}, onMemories: () => {}, onMind: () => {}
  });
  const out = await flow.ask("what about boosters for the flu");
  assert.equal(out.route, "fence");
  assert.equal(out.reason, "rule-1-health-fence");
  assert.ok(said.some((l) => l.text === mind.HEALTH_FENCE_NOTICE), "the fence's own words are spoken");
});

/* ------------------------- the library ground ------------------------- */

test("the struck library ground stands whole and current in the tree", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "docs/assets/mind/manifest.json"), "utf8"));
  const index = JSON.parse(fs.readFileSync(path.join(root, "docs/assets/mind/index.json"), "utf8"));
  assert.equal(index.length, manifest.corpus.serving, "the index holds every serving item");
  assert.equal(manifest.corpus.nonServingHeld, 6, "the non-serving items are held, counted, never struck");
  assert.ok(manifest.corpus.shelves >= 44, "the strike carries the whole corpus as it stands");
  assert.ok(!index.some((e) => /vaccin|booster/i.test(e.t)), "no fenced topic stands in the ground's titles");
});

test("the seat's library search lands the Ranger's ground asks on their items", () => {
  const mind = loadMind();
  const struck = JSON.parse(fs.readFileSync(path.join(root, "docs/assets/mind/index.json"), "utf8"));
  /* The seat briefs from the struck ground minus its fenced
   * shelves — the same filter the seat's own loader applies. */
  const index = struck.filter((e) => !mind.SEAT_GROUND_EXCLUDED_SHELVES.has(e.s));
  assert.ok(index.length < struck.length, "the seat's fence holds shelves back from the briefing");
  const rosterProbe = mind.scoreMindIndex("Kami — Witness's Spark, and Sisha the house bot's Spark", index, 5);
  assert.ok(rosterProbe.every((m) => m.shelf !== 3), "the House Roster never crosses into the seat's ground");
  assert.ok(!rosterProbe.some((m) => /— (the keeper's|Witness's|the house bot's) Spark/.test(m.title)),
    `no roster identity record surfaces (got: ${rosterProbe.map((m) => m.title).join(" | ")})`);
  const cases = [
    { q: "what do you carry about compost?", want: /compost/i },
    /* The soup ask stands in the router test: the corpus's item
     * layer holds no soup-making item (the word stands only in
     * cousins — Warhol's Soup Cans, a nettle green), so the ask
     * honestly rides to the door rather than landing on a cousin
     * dressed as an answer. The bot's soup serve came from the
     * bulk packs' book text, which the site does not strike as
     * items — named in the site-mind paper. */
    { q: "are compost and saving seed connected somehow?", want: /compost/i },
    { q: "How does a transistor work?", want: /transistor/i }
  ];
  for (const { q, want } of cases) {
    const matches = mind.scoreMindIndex(q, index, 3);
    assert.ok(matches.length >= 1, `the ground speaks for: ${q}`);
    assert.ok(matches.some((m) => want.test(m.title)), `the expected item stands for: ${q} (got: ${matches.map((m) => m.title).join(" | ")})`);
    assert.ok(matches[0].label, `the passage carries its label for: ${q}`);
  }
  /* The connect ask carries BOTH sides in the slice — the
   * one-sided serve was Cure B's named failure. */
  const connect = mind.scoreMindIndex("are compost and saving seed connected somehow?", index, 3);
  assert.ok(connect.some((m) => /compost/i.test(m.title)) && connect.some((m) => /seed/i.test(m.title)),
    `both sides stand (got: ${connect.map((m) => m.title).join(" | ")})`);
  /* The Day Out of Time: no item carries the phrase in its
   * title — it stands in the BODIES of the calendar items
   * (the Pattern calendar; Reckon a day by hand). The ground
   * proves itself by the body the passage would carry. */
  const dotMatches = mind.scoreMindIndex("the Day Out of Time — what's that about?", index, 3);
  assert.ok(dotMatches.length >= 1, "the ground speaks for the Day Out of Time");
  const dotBodies = dotMatches.map((m) => {
    const shelf = JSON.parse(fs.readFileSync(path.join(root, "docs/assets/mind", `shelf-${m.shelf}.json`), "utf8"));
    const item = (shelf.items || []).find((it) => it.id === m.id);
    return item ? item.body : "";
  });
  assert.ok(dotBodies.some((b) => /Day Out of Time/.test(b)), `a top passage's body carries the Day Out of Time (got: ${dotMatches.map((m) => m.title).join(" | ")})`);
  const snippet = mind.mindSnippet("Compost is made of turned greens and browns. ".repeat(30), "compost", 120);
  assert.ok(snippet.length <= 124, "the snippet is bounded for the briefing");
});
