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
  assert.match(says, /line-height: 1.58/);
  assert.match(says, /text-shadow/, "over the pool of shadow");
});

test("the treatment's values are the roam's values — one dress, not two", () => {
  const roam = ruleBody(INTRO, ".spark-roam-speech");
  const roamText = ruleBody(INTRO, ".spark-roam-text");
  const roamWho = ruleBody(INTRO, ".spark-roam-who");
  assert.match(roam, /color: #f4f1e8/);
  assert.match(roamWho, /color: #f3c97a/);
  assert.match(roamText, /line-height: 1.58/);
  assert.match(roamText, /font-weight: 500/);
});

test("the Companions page loads the shared sheet, and its spoken lines wear the treatment", () => {
  assert.match(read("companions.html"), /spark-speech\.css/, "Companions carries the speech sheet");
  const line = ruleBody(COMPANION, ".spark-speech");
  assert.ok(line, "the in-page speech line stands");
  assert.ok(!/font-style: italic/.test(line), "no longer a dim italic aside");
  assert.match(line, /font-style: normal/);
  assert.match(line, /line-height: 1.58/);
  assert.match(line, /text-shadow/, "the words stand over the shadow pool");
});

test("the account page's walkthrough speaks in the same treatment", () => {
  assert.match(read("account.html"), /spark-speech\.css/);
  assert.match(read("account.html"), /class="spark-says"/);
});
