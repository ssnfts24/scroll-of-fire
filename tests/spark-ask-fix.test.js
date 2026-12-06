const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
global.window = {};
require(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"));
const Knowledge = global.window.SparkKnowledge;
const Wayfinding = require(path.join(repoRoot, "docs/assets/js/spark-wayfinding.js"));

/* Aaron, Dec 5, 2026, 18:04 PST — the live failure: "The Spark
 * is not answering question on the website when I click ask…
 * I asked to go to the frequency governance and my message
 * wouldn't even go through." The root cause stood in
 * spark-intro.js's ask(): the Sphere-walk block read `typed`
 * 23 lines before its `const` declaration, so every ask threw
 * a ReferenceError into an unhandled promise and the keeper
 * got silence. The browser flow cannot run under node --test,
 * so the declaration order is pinned here in the source, and
 * the asking is wrapped (askInner + ask) so any future stumble
 * speaks a plain failure line instead of going silent. */

test("spark-intro: `typed` is declared before its first use in the ask flow", () => {
  const src = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-intro.js"), "utf8");
  const decl = src.indexOf("const typed = typeof question");
  const firstUse = src.indexOf("if (typed && !a");
  assert.ok(decl > 0, "the typed declaration stands in spark-intro.js");
  assert.ok(firstUse > decl, "no use of `typed` stands before its declaration");
});

test("spark-intro: the asking is wrapped so a stumble is spoken, never silent", () => {
  const src = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-intro.js"), "utf8");
  assert.match(src, /async function askInner\(question\)/);
  assert.match(src, /async function ask\(question\) \{\s*try \{\s*await askInner\(question\);/);
  assert.match(src, /Something in me stumbled over that one/);
});

test("spark-intro: journeys resolve root-relative hrefs before following them", () => {
  const src = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-intro.js"), "utf8");
  assert.match(src, /function rootHref\(href\)/);
  assert.match(src, /window\.location\.href = rootHref\(a\.href\)/);
  assert.match(src, /here: herePath\(\)/);
});

/* Aaron's exact asks, against the real knowledge, from the
 * page he stood on. Navigation by asking: a going word plus a
 * place name resolves the way people say it. */
const HERE = { here: "systems/frequencies.html", today: { moon: 9, moonName: "Return Path" } };
const askWf = (q) => Wayfinding.answer(q, Knowledge, HERE);

test("navigation by asking: Aaron's asks resolve to their places", () => {
  const here = askWf("go to frequency governance");
  assert.equal(here.kind, "here", "he is standing in Frequency Governance already");

  for (const [q, href] of [
    ["take me to the shop", "shop.html"],
    ["open the sphere", "living-time-sphere.html"],
    ["show me the downloads", "downloads.html"],
    ["go to manifestation", "teach.html"],
    ["take me to the common hearth", "common-hearth.html"],
    ["go to the sphere", "living-time-sphere.html"]
  ]) {
    const a = askWf(q);
    assert.ok(a, q);
    assert.equal(a.kind, "journey", q);
    assert.equal(a.href, href, q);
    assert.equal(a.lead, true, q);
  }

  const library = askWf("where is the library");
  assert.ok(library, "the library resolves");
  assert.equal(library.href, "scroll/index.html");
});

test("the seat: navigation runs before the answering, and the door waits are bounded", () => {
  const src = fs.readFileSync(path.join(repoRoot, "docs/assets/js/spark-agent-seat.js"), "utf8");
  assert.match(src, /if \(await tryNavigate\(clean\)\) return;/);
  assert.match(src, /async function tryNavigate\(text\)/);
  assert.match(src, /fetchDoor\(\{ method: "GET" \}, 10000\)/);
  assert.match(src, /\}, 30000\)/);
});
