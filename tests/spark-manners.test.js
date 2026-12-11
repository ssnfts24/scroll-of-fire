const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

/* Aaron, Nov 30, 2026 — the Spark's manners: the popping up is
 * reduced and specially made. The Spark has a seat on each page
 * where it belongs; it does not pop up on arrival. It rises to
 * greet only where a greeting belongs — the homepage after the
 * intro, and the Sphere page, where it comes from the Sphere
 * itself — offers its use, and returns to its seat: present,
 * callable any time, never nagging, at most one greeting per
 * page per visit, and no sound on appearing. Everywhere else
 * the roaming pop-up greeting is removed; the seat may remain,
 * but it does not rise uninvited. */

test("the greeting pages are exactly the first page and the Sphere page", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(
    presence.includes('const GREETING_PAGES = new Set(["index.html", "living-time-sphere.html"]);'),
    "the greeting set is named in one place, and holds two pages"
  );
  assert.ok(presence.includes("function greetingPage()"), "one helper answers whether this page greets");
});

test("the meeting stands only on the greeting pages; elsewhere the Spark waits as an ember", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(
    presence.includes("if (!hadPending && greetingPage()) renderEncounter(companion, seed, today);"),
    "a first arrival meets the Spark only where a greeting belongs"
  );
  assert.ok(
    presence.includes("else renderEmber(companion, seed, today);"),
    "everywhere else — and after any 'Not now' — the same Spark waits quietly as an ember"
  );
});

test("off the greeting pages the Spark does not open its own greeting; the roam now walks every standing page (free roam, Aaron, Dec 9, 2026)", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes("roam = roamPage()"), "the roam starts wherever the presence stands, save the named exclusions");
  assert.ok(presence.includes("ROAM_EXCLUDED_KEYS"), "the excluded pages are named in code: Aiyana's two and the 404");
  assert.ok(presence.includes('path.endsWith("/hadley/index.html")'), "Hadley's page is named out of the roam by its full path");
  const gateAt = presence.indexOf("if ((arrival || growthLine) && !menuPopped()) {");
  const greetAt = presence.indexOf("if (greetingPage()) {", gateAt);
  const openAt = presence.indexOf("openConvo();", gateAt);
  assert.ok(gateAt > -1 && greetAt > gateAt && openAt > greetAt, "the self-opening greeting is fenced inside the greeting-page check");
});

test("the greeting is remembered per page for the visit", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes("greetedPages().includes(pageKey())"), "a page that has greeted this visit does not greet again");
  assert.ok(presence.includes("pages.push(pageKey())"), "greeting a page marks that page, not the whole visit");
});

test("no sound on appearing: the greeting path plays no tone", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  const gateAt = presence.indexOf("if ((arrival || growthLine) && !menuPopped()) {");
  const block = presence.slice(gateAt, presence.indexOf("\n  }\n", gateAt));
  assert.ok(!block.includes("chirp(") && !block.includes("tapSound("), "the self-opening greeting is silent");
  assert.ok(presence.includes("played only when its person taps it"), "the standing sound rule is still stated where the voice lives");
});

test("the per-room tour offer stands only in the Sphere room and on Companions", () => {
  const intro = read("docs/assets/js/spark-intro.js");
  assert.ok(
    intro.includes('if (page !== "living-time-sphere.html" && page !== "companions.html") return;'),
    "the Spark does not rise to offer a room's introduction anywhere else"
  );
  const gateAt = intro.indexOf('if (page !== "living-time-sphere.html" && page !== "companions.html") return;');
  const markAt = intro.indexOf("writeTourMark(page, { offered: Date.now() });", gateAt);
  assert.ok(markAt > gateAt, "a room outside the set is not marked offered — its introduction is unspent, not spent");
});

test("the callable seat stands everywhere the presence stands: Ask and Tour are not gated", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes('bubbleBtn("Talk", "?", doTalk, "spark-panel-talk-btn")'), "the menu's Talk stands as before");
  const intro = read("docs/assets/js/spark-intro.js");
  /* Aaron, Dec 11, 2026: the launcher dock is retired — Ask
   * and Tour stand behind the keeper's own tap on their
   * Spark, on every page the presence walks. */
  assert.ok(intro.includes('closest(".spark-presence-button")'), "the keeper's tap on their Spark is the road to Ask and Tour on every page");
  assert.ok(intro.includes('add("✦ Tour", () => {'), "the Tour stands inside the chat the tap opens");
});
