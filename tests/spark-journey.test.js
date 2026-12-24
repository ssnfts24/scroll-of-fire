const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");
const intro = read("docs/assets/js/spark-intro.js");
const presence = read("docs/assets/js/spark-presence.js");

/* The summoned journey, end to end at the source level:
 * the Ask consults the wayfinding, leads when asked to
 * lead, and leaves an arrival word; the seat on the far
 * side reads it once and speaks it from its seat. The
 * in-browser proof rides the build's deliverable. */

test("the Ask loads the wayfinding lazily and consults it for typed questions", () => {
  assert.match(intro, /spark-knowledge\.js\?v=20261130-1/);
  assert.match(intro, /spark-wayfinding\.js\?v=20261130-2/, "the v2 wayfinding carries its own stamp (moved from -1 when the core grew follow-ups and offers)");
  assert.match(intro, /window\.SparkWayfinding\.answer\(question, window\.SparkKnowledge/);
  assert.match(intro, /here: herePath\(\)/, "the wayfinding is told where the keeper stands — by the root-relative path the knowledge names places by (Dec 5, 2026: pageKey()'s bare filename never matched a foldered place, so a keeper standing in a folder was told they stood nowhere)");
  assert.match(intro, /today: world\.today/, "and what today is, from the canonical cursor");
});

test("the Ask leads a journey the keeper's words asked for, and leaves the arrival word", () => {
  assert.match(intro, /if \(a\.lead && a\.href\)/);
  /* Re-pinned in the open (Dec 24, 2026, the Guiding
   * strike): the note carries the place only — the call
   * takes the href alone, and the landing line is composed
   * on the far side. The pin's reason stands in
   * spark-guiding.js's header and in
   * tests/spark-guiding.test.js, which pins the new shape. */
  assert.match(intro, /leaveArrival\(a\.href\);/);
  assert.match(intro, /const ARRIVAL_KEY = "sof\.spark\.arrival\.v1"/);
  const leaveIdx = intro.indexOf("leaveArrival(a.href);");
  const navIdx = intro.indexOf("window.location.href = rootHref(a.href)", leaveIdx);
  assert.ok(leaveIdx > -1 && navIdx > leaveIdx, "the word is left before the road is taken");
});

test("offered roads leave their arrival word too", () => {
  assert.match(intro, /leaveArrival\(road\.href\);/);
});

test("the seat reads the arrival word once, for its own page, while it is fresh", () => {
  assert.match(presence, /const ARRIVAL_KEY = "sof\.spark\.arrival\.v1"/);
  assert.match(presence, /window\.sessionStorage\.removeItem\(ARRIVAL_KEY\)/, "spent on reading");
  /* The page and freshness checks themselves moved into
   * the guiding core at the same strike (Dec 24, 2026):
   * the seat delegates the check whole — pinned here by
   * the delegation, and in the core by spark-guiding's
   * own battery. */
  assert.match(presence, /SparkGuiding\.landingLineFor\(/, "the check and the composing are the receiving core's");
  const guiding = read("docs/assets/js/spark-guiding.js");
  assert.match(guiding, /note\.page !== herePage/, "only the page it was left for");
  assert.match(guiding, /now - note\.at > FRESH_MS/, "stale words rest");
});

test("the arrival word stands first in the seat's conversation, once", () => {
  const start = presence.indexOf("function startConvo");
  const journey = presence.indexOf("if (journeyLine && !journeyShown)", start);
  const question = presence.indexOf("const askedDay", start);
  assert.ok(journey > start && question > journey, "the journey's word precedes the daily question");
});

test("the journey's opening stands after the greeting gate, and stays silent", () => {
  const gate = presence.indexOf('if ((arrival || growthLine) && !menuPopped()) {');
  const journey = presence.indexOf("if (journeyLine && !menuPopped()) {", gate);
  assert.ok(gate > -1 && journey > gate, "the journey block follows the greeting gate");
  const block = presence.slice(journey, journey + 1400);
  assert.ok(!/chirp|tapSound|speak\(/.test(block), "no tone and no voice on appearing — the word was spoken at departure");
});

test("the Ask reads the Whole Record but never writes it (the Update Gate stands)", () => {
  assert.match(intro, /spark-whole-record\.js\?v=20261127-1/);
  assert.match(intro, /spark-observations\.js\?v=20261130-1/);
  assert.match(intro, /WR\.readStored\(window\.localStorage\)/);
  assert.ok(!/writeStored|applyIncoming|mergedWith|\.compose\(/.test(intro), "no record-writing call stands in the Ask");
});

test("the Hearth window's figure wears what its seat wears (Stage 5)", () => {
  const hearth = read("docs/assets/js/hearth-window.js");
  assert.match(hearth, /revealed: Core\.revealsFor\(\{ record, companion \}\)\.revealed/);
  assert.match(hearth, /wrap: Core\.wrapFor\(record\)/);
});

test("Aiyana's page keeps her fence: no second Spark is stamped there", () => {
  const page = read("docs/aiyanas-world.html");
  assert.ok(!page.includes("spark-presence.js"), "the roaming presence never stands in her world");
  const stamp = read("scripts/apply-spark-presence.mjs");
  assert.ok(stamp.includes('"aiyanas-world.html"'), "the stamp still excludes her page by name");
});
