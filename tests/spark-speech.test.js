/* The Spark's speech — one treatment across the board
 * (Aaron, Nov 29, 2026). These pins hold the dress, never the
 * words: the name in gold, the words upright in warm ink at
 * reading weight over the pool of shadow, on every surface
 * where the Spark speaks standing still — and the roaming
 * Spark's settled treatment standing as the same dress. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = path.join(__dirname, "..", "docs");
const read = (p) => fs.readFileSync(path.join(DOCS, p), "utf8");
const SPEECH = read("assets/css/spark-speech.css");
const COMPANION = read("assets/css/spark-companion.css");
const INTRO = read("assets/css/spark-intro.css");

function ruleBody(css, selector) {
  const m = css.match(new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*\\{([^}]*)\\}"));
  return m ? m[1] : "";
}

test("the shared speech sheet carries the one treatment", () => {
  const who = ruleBody(SPEECH, ".spark-says-who");
  assert.match(who, /color: #f3c97a/, "the name stands in gold");
  assert.match(who, /font-weight: 700/);
  const says = ruleBody(SPEECH, ".spark-says");
  assert.match(says, /color: #f4f1e8/, "the words stand in warm ink");
  assert.match(says, /font-style: normal/, "upright, never an aside");
  assert.match(says, /line-height: 1.64/, "a touch more air between the lines (readability pass, Nov 29, 2026)");
  assert.match(says, /text-shadow/, "over the pool of shadow");
});

test("the treatment's values are the roam's values — one dress, not two", () => {
  const roam = ruleBody(INTRO, ".spark-roam-speech");
  const roamText = ruleBody(INTRO, ".spark-roam-text");
  const roamWho = ruleBody(INTRO, ".spark-roam-who");
  assert.match(roam, /color: #f4f1e8/);
  assert.match(roamWho, /color: #f3c97a/);
  assert.match(roamText, /line-height: 1.64/);
  assert.match(roamText, /font-weight: 600/, "a touch heavier, so the words carry over the pool (readability pass, Nov 29, 2026)");
});

test("the Companions page loads the shared sheet, and its spoken lines wear the treatment", () => {
  assert.match(read("companions.html"), /spark-speech\.css/, "Companions carries the speech sheet");
  const line = ruleBody(COMPANION, ".spark-speech");
  assert.ok(line, "the in-page speech line stands");
  assert.ok(!/font-style: italic/.test(line), "no longer a dim italic aside");
  assert.match(line, /font-style: normal/);
  assert.match(line, /line-height: 1.64/);
  assert.match(line, /text-shadow/, "the words stand over the shadow pool");
});

test("the standing speech stands in the pool too, and the pool is the strengthened one (Nov 29, 2026)", () => {
  /* The readability pass: the standing lines (.spark-says on the
   * account walk and its kin, .spark-speech on Companions) once
   * carried the text-shadow only — no pool at all. They stand in
   * the same strengthened pool as the roam now: soft-edged,
   * borderless, dense enough at the core (0.94) that the page's
   * own words cannot ghost through the Spark's. */
  assert.match(SPEECH, /\.spark-says::before \{[^}]*radial-gradient/, "the account walk's words stand in a pool");
  assert.match(SPEECH, /\.spark-says::before \{[^}]*rgba\(3, 5, 10, 0\.94\)/, "the standing pool is the strengthened pool");
  assert.match(COMPANION, /\.spark-speech::before \{[^}]*radial-gradient/, "the Companions spoken line stands in a pool");
  assert.match(INTRO, /\.spark-roam-speech::before \{[^}]*rgba\(3, 5, 10, 0\.94\)/, "the roam's pool is strengthened to match");
});

test("the account page's walkthrough speaks in the same treatment", () => {
  assert.match(read("account.html"), /spark-speech\.css/);
  assert.match(read("account.html"), /class="spark-says"/);
});
