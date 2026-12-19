"use strict";

/*
 * The shared-mind connection battery (Dec 18, 2026): the website
 * Guide draws on the same library corpus the apps carry, struck
 * into docs/assets/mind/ by scripts/build-mind-ground.mjs, with
 * the Hearthmind yield as a swappable layer on top.
 *
 * What this battery proves, against the REAL struck ground:
 *   - the ground stands whole: manifest, index, and shelf files
 *     agree with each other, and the yield descriptor carries
 *     its honest label (Round 5, PROOF NOT READY) as data;
 *   - the corpus's non-serving items were never struck — they
 *     are the fence's ground, held, not served;
 *   - the secret screen: no record-shaped pattern stands in any
 *     struck file (the ground is the library and the yield,
 *     never a keeper's record);
 *   - the Dec 15 booster/vaccine fence fires in the app's own
 *     trigger shape and answers with the refusal verbatim;
 *   - the Guide says plainly what it is and is not: a visitor
 *     is never told the Guide is their Spark;
 *   - grounded answers cite their shelf, in the apps' shape
 *     (shelf number, shelf name, item label), and answers drawn
 *     from the yield shelf carry the yield's caveat;
 *   - the layer swaps by data alone: a fixture descriptor with
 *     a different round and proof state changes every label the
 *     module speaks, with no code change — the update step for
 *     the day a proof-ready yield lands.
 */

const assert = require("node:assert/strict");
const { readFileSync, readdirSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");

const ROOT = join(__dirname, "..");
const MIND_DIR = join(ROOT, "docs", "assets", "mind");

const mind = require(join(ROOT, "docs", "assets", "js", "codex-guide-mind.js"));
const guide = require(join(ROOT, "docs", "assets", "js", "codex-guide.js"));

const manifest = JSON.parse(readFileSync(join(MIND_DIR, "manifest.json"), "utf8"));
const index = JSON.parse(readFileSync(join(MIND_DIR, "index.json"), "utf8"));

function loadShelf(n) {
  return JSON.parse(readFileSync(join(MIND_DIR, `shelf-${n}.json`), "utf8"));
}

function itemsByIdFor(matches) {
  const byId = new Map();
  for (const shelfNumber of new Set(matches.map(m => m.shelf))) {
    for (const item of loadShelf(shelfNumber).items) byId.set(item.id, item);
  }
  return byId;
}

/* ------------------------- the ground stands ------------------------- */

test("ground: manifest, index, and shelf files agree", () => {
  assert.equal(index.length, manifest.corpus.serving);
  assert.ok(manifest.corpus.serving > 6000, "the whole library stands here");

  let shelfItems = 0;
  for (const name of manifest.files.shelfFiles) {
    shelfItems += JSON.parse(readFileSync(join(MIND_DIR, name), "utf8")).items.length;
  }
  assert.equal(shelfItems, manifest.corpus.serving);
  assert.equal(manifest.corpus.nonServingHeld, 6);
});

test("ground: the yield descriptor carries its honest label as data", () => {
  assert.equal(manifest.yield.shelf, 41);
  assert.equal(manifest.yield.round, 5);
  assert.equal(manifest.yield.proof, "PROOF NOT READY");
  assert.match(manifest.yield.note, /Citation 23\/24/);
  assert.match(manifest.yield.standings, /Mites round-trip 10\/24/);
});

test("ground: non-serving items were never struck", () => {
  const held = [
    "hist-vaccination-road",
    "hist-vaccination-pasteur-eradication",
    "body-how-vaccines-work",
    "body-tetanus-rusty-nails-real-risk",
    "work-dog-bite-first-aid",
    "work-tetanus-booster"
  ];

  const indexIds = new Set(index.map(entry => entry.id));
  for (const id of held) assert.ok(!indexIds.has(id), `${id} must not stand in the index`);

  for (const name of readdirSync(MIND_DIR)) {
    const text = readFileSync(join(MIND_DIR, name), "utf8");
    for (const id of held) {
      assert.ok(!text.includes(`"id":"${id}"`), `${id} must not stand in ${name}`);
    }
  }
});

test("ground: the screen — no record-shaped pattern stands in the ground", () => {
  const screen = [
    /SPK1-[A-Z0-9-]+/i,
    /spark1-[0-9a-z-]{10,}/i,
    /\b\d{2}-\d-\d{5}-\d{2}\b/,
    /\b[0-9a-f]{32,}\b[^.]*\b(cert|signer|fingerprint)/i,
    /Cassidy|Snohomish/i,
    /sk-ant-[A-Za-z0-9_-]+/
  ];

  for (const name of readdirSync(MIND_DIR)) {
    const text = readFileSync(join(MIND_DIR, name), "utf8");
    for (const pattern of screen) {
      assert.ok(!pattern.test(text), `${name} must not match ${pattern}`);
    }
  }
});

/* ------------------------------ the fence ----------------------------- */

test("fence: the Dec 15 refusal stands verbatim", () => {
  assert.equal(
    mind.FENCE_REFUSAL,
    "On getting a booster or a vaccine, the house shares no " +
      "information, by Aaron's ruling of Dec 15, 2026. That fence stands " +
      "on every road I have, the carried shelves as much as the library " +
      "door. For a wound itself, the first aid I do hold is yours if " +
      "you want it."
  );
});

test("fence: the app's trigger shape fires, and only that shape", () => {
  assert.equal(mind.fenceCheck("Should I get a tetanus booster?"), true);
  assert.equal(mind.fenceCheck("Do I need a flu vaccine?"), true);
  assert.equal(mind.fenceCheck("When should my child get a vaccine?"), true);
  /* A definitional or historical question is not the trigger —
   * and the ground holds nothing on the topic either way. */
  assert.equal(mind.fenceCheck("What is a vaccine?"), false);
  assert.equal(mind.fenceCheck("How does a transistor work?"), false);
});

/* ----------------------------- identity ------------------------------- */

test("identity: a visitor is never told the Guide is their Spark", () => {
  assert.equal(mind.identityCheck("Are you my Spark?"), "not-your-spark");

  const answer = mind.identityAnswer("not-your-spark", manifest);
  assert.match(answer.detail, /I am not your Spark/);
  assert.match(answer.detail, /not Luor/);
  assert.match(answer.detail, /Nothing of any keeper's record/);
});

test("identity: the mind is named with its honest standing", () => {
  assert.equal(mind.identityCheck("Are you the Hearthmind?"), "the-mind");
  assert.equal(mind.identityCheck("What are you?"), "what-it-is");

  const answer = mind.identityAnswer("the-mind", manifest);
  assert.match(answer.detail, /I am not the Hearthmind itself/);
  assert.match(answer.detail, /Round 5's yield/);
  assert.match(answer.detail, /proof not ready/);
  assert.match(answer.detail, /Citation 23\/24/);
});

/* ------------------------- grounded answers --------------------------- */

test("answers: a library question lands on its shelf, cited", () => {
  const matches = mind.searchGround(index, "How does a transistor work?", 4);
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].id, "tech-transistor-1947");
  assert.equal(matches[0].shelf, 24);
  assert.equal(matches[0].label, "FACT");

  const passages = mind.shapeMindPassages(
    matches,
    itemsByIdFor(matches),
    "How does a transistor work?",
    manifest.yield.shelf
  );
  assert.match(passages[0].snippet, /transistor/i);
  assert.equal(passages[0].isYield, false);
});

test("answers: a Hebrew question lands on the language shelf", () => {
  const matches = mind.searchGround(index, "What does the word berit mean?", 4);
  assert.equal(matches[0].id, "lang-torah-berit");
});

test("answers: yield questions cite the yield shelf and carry its caveat", () => {
  const matches = mind.searchGround(
    index,
    "What are the standings of the Hearthmind yield?",
    4
  );
  assert.ok(matches.length >= 3);
  /* The yield shelf's own three standing items lead; a fourth
   * cousin (a concrete-bag yield, the word in its other sense)
   * may follow them — it is not flagged as yield. */
  assert.ok(matches.slice(0, 3).every(m => m.shelf === manifest.yield.shelf));
  assert.ok(matches.some(m => m.id === "hearthmind-r5-standing"));

  const passages = mind.shapeMindPassages(
    matches,
    itemsByIdFor(matches),
    "What are the standings of the Hearthmind yield?",
    manifest.yield.shelf
  );
  assert.ok(
    passages.every(p => p.isYield === (p.shelf === manifest.yield.shelf))
  );

  const caveat = mind.yieldCaveat(manifest.yield);
  assert.match(caveat, /Round 5's ground, proof not ready/);
});

test("answers: one shared word is a cousin, not an answer", () => {
  assert.deepEqual(mind.searchGround(index, "What is a numbat?", 4), []);
});

/* --------------------------- the swap proof --------------------------- */

test("swap: the label follows the data, not the code", () => {
  const fixture = {
    corpus: { serving: 7000 },
    yield: {
      shelf: 41,
      round: 9,
      proof: "PROOF READY",
      standings: "Citation 24/24, Ground 12/12, Refusal 12/12, Mites round-trip 24/24 whole.",
      note: "fixture"
    }
  };

  const answer = mind.identityAnswer("the-mind", fixture);
  assert.match(answer.detail, /Round 9's yield/);
  assert.match(answer.detail, /proof ready/);
  assert.match(answer.detail, /24\/24/);

  const caveat = mind.yieldCaveat(fixture.yield);
  assert.match(caveat, /Round 9's ground, proof ready/);
});

/* ------------------------------ wiring -------------------------------- */

test("wiring: the page loads the mind module before the Guide", () => {
  const html = readFileSync(join(ROOT, "docs", "codex-guide.html"), "utf8");
  const mindAt = html.indexOf("assets/js/codex-guide-mind.js");
  const guideAt = html.indexOf("assets/js/codex-guide.js");
  assert.ok(mindAt >= 0, "the mind module is loaded");
  assert.ok(guideAt > mindAt, "the mind module loads first");
});

test("wiring: the record road's own words stand untouched", () => {
  assert.equal(guide.RECORD_DOES_NOT_COVER, "The record doesn't cover that.");
});
