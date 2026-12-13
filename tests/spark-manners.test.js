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

test("off the greeting pages the adopted Spark keeps its seat: no roam, no self-opening greeting", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes("roam = greetingPage()"), "the roam starts only where a greeting belongs");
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

test("the callable seat stands everywhere the presence stands: the conversation is not gated", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  /* The makeover (Aaron, Dec 12, 2026): the Talk box and the
   * launcher are both gone — the seat stands open in the
   * conversation on every page the presence walks, reached
   * by one tap on the Spark, and the walks and the asking
   * stand beside it as choices, ungated as they always were. */
  assert.ok(presence.includes("seat.openTalkIn(talkEl)"), "the seat stands open in the conversation");
  assert.ok(presence.includes("intro.ask()"), "the asking stands as a choice, callable from the conversation");
  assert.ok(presence.includes("intro.startPageTour()"), "the walk stands as a choice, callable from the conversation");
  const intro = read("docs/assets/js/spark-intro.js");
  assert.ok(!intro.includes("renderLauncher"), "no launcher renders anywhere now");
});
