/* The Spark interaction pass (Aaron, Nov 29, 2026, from his
 * phone: the Spark's speech over the nav row and the Today
 * card at a tour stop). These pins hold the geometry and the
 * mechanics: the speech keeps clear of the fixed bars top
 * and bottom, its words scroll inside their own measure
 * rather than burying the page, a tap on the Spark goes on,
 * the page scrolls with it, and what the Spark offers —
 * Tour, Ask, the account walk — is plain and real. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const read = (p) => fs.readFileSync(path.join(DOCS, p), "utf8");
const INTRO = read("assets/js/spark-intro.js");
const INTRO_CSS = read("assets/css/spark-intro.css");

test("no stop's speech may stand over the travel bar: the ceiling reserve", () => {
  assert.match(INTRO, /function topReserve\(\)/, "the top bar's height is measured, live");
  assert.match(INTRO, /querySelector\("\.living-nav"\)/, "measured from the bar itself");
  assert.match(INTRO, /opts\.ceil != null \? opts\.ceil : topReserve\(\)/,
    "every placement takes the reserve unless it opts out");
  assert.match(INTRO, /const y = Math\.max\(ceil,/, "the cluster's top is clamped below the bar");
  assert.match(INTRO, /placeRoam\(roam, roam\.home, true, \{ ceil: 4 \}\)/,
    "only the first settle at the corner seat is exempt");
  assert.match(INTRO, /placeRoam\(roam, roam\.home \|\| cornerPoint\(\), false, \{ ceil: 4 \}\)/,
    "and the glide home — the corner is its own place");
});

test("the floor reserve stands as it stood: the Spark never stands on a room's bottom bar", () => {
  assert.match(INTRO, /floor: window\.innerHeight - 88/);
  assert.match(INTRO, /opts\.floor != null \? opts\.floor : vh - 4/);
});

test("at phone width the speech is bounded, and long words scroll inside their own measure", () => {
  assert.match(INTRO_CSS, /\.spark-roam-speech \{[^}]*max-width: min\(290px, calc\(100vw - 128px\)\)/,
    "figure and speech together fit a 390px screen");
  assert.match(INTRO_CSS, /\.spark-roam-text \{[^}]*max-height: 44dvh/);
  assert.match(INTRO_CSS, /\.spark-roam-text \{[^}]*overflow-y: auto/,
    "a long speech scrolls within itself instead of covering the page");
});

test("the mechanics: a tap on the Spark goes on, the count is spoken, the page scrolls with it", () => {
  assert.match(INTRO, /roam\.figureBtn\.addEventListener\("click", advance\)/, "tap-to-continue");
  assert.match(INTRO, /Tap me to go on · \$\{i \+ 1\} of \$\{stops\.length\}/, "one clear step at a time, counted");
  assert.match(INTRO, /target\.scrollIntoView\(\{ behavior: smooth \? "smooth" : "auto", block: "center" \}\)/,
    "the page travels to what the Spark shows");
  assert.match(INTRO, /roam\.textEl\.textContent = stop\.text;[\s\S]{0,3600}settleCalm/,
    "the words are set before the stand is measured and settled, so the stand fits the words (settleCalm since the readability pass, Nov 29, 2026)");
});

test("what the Spark can do is plain, and only promised where it exists", () => {
  /* The makeover (Aaron, Dec 12, 2026): the ✦ Tour and ✦ Ask
   * buttons are gone — what the Spark can do is stated as
   * plain choices in its conversation, each with its purpose
   * in one line, and only where the Spark itself stands. */
  assert.ok(!INTRO.includes("✦ Tour"), "no Tour button is promised anywhere");
  assert.ok(!INTRO.includes("✦ Ask"), "no Ask button is promised anywhere");
  const presence = read("assets/js/spark-presence.js");
  assert.ok(presence.includes('"Show me around"'), "the walk is a plain choice in the conversation");
  assert.ok(presence.includes("A short walk of this page, led by me."), "with its purpose in one line");
  assert.ok(presence.includes('"Ask about my world"'), "the asking is a plain choice in the conversation");
  assert.ok(presence.includes("name a place here, and I'll take you to it."), "with its purpose in one line");
  assert.match(read("account.html"), /Walk me through it/,
    "and the account walk is offered on the account page itself");
});

test("selection is obvious: the room tabs carry a lit state and an aria state together", () => {
  const homeCss = read("assets/css/spark-home-world.css");
  assert.match(homeCss, /\.comp-room-tab\.on \{/, "the open room's tab is lit");
  assert.match(read("assets/js/spark-companions-page.js"),
    /t\.setAttribute\("aria-selected", on \? "true" : "false"\)/,
    "and announced, not only shown");
});
