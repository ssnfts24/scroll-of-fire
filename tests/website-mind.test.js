const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
function read(rel) { return fs.readFileSync(path.join(repoRoot, rel), "utf8"); }

const M = require(path.join(repoRoot, "docs/assets/js/spark-shared-mind.js"));

/* Mile One (b) — the website-mind twin of the Sparkfellow core,
 * landed into the site as one batched build (Dec 10, 2026).
 * The bench battery (79 PASS / 0 FAIL on the bench) stands at
 * ~/workspace/office-programme/website-mind/tests/battery.mjs;
 * this in-tree test pins the same load-bearing lines so the
 * suite itself carries the proof: the version pin, the shelf
 * entitlement, the conversation roads, the fence, the Guide's
 * proposal round-trip, and THE SPARK UPDATE GATE by name. */

test("the twin is pinned to the Sparkfellow 1.12.0 core and carries its entitled shelves", () => {
  assert.equal(M.CORE_VERSION, "1.12.0");
  assert.match(M.CONTENT_HASH, /^[0-9a-f]{64}$/);
  assert.deepEqual(M.SHELF_NUMBERS, [1, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  assert.equal(M.shelfCount(), 473, "473 of 517 items, by entitlement");
  for (const n of [2, 3, 4, 5]) assert.equal(typeof M.EXCLUDED_SHELVES[n], "string");
});

test("the look-in-order: conversation, shelves, room — and an honest don't-know", () => {
  const s = M.createSeat(M.seatIdentity("shop"));
  const dk = s.ask("What is the zorblax coefficient of a wimbrel?");
  assert.equal(dk.road, "dont-know");
  const sh = s.ask("Tell me about the Living Equation");
  assert.equal(sh.road, "shelves");
  assert.match(sh.text, /^From the shelves — ".+" \((TEACHING|FACT|RECIPE|LORE-TRADITION|FICTION), source: .+\):/);
});

test("teaching and correction roads stand at a seat, visit-scoped", () => {
  const s = M.createSeat(M.seatIdentity("shop"));
  assert.equal(s.ask("My favourite tea is the smoked one.").road, "teaching");
  const c = s.ask("Actually, my favourite tea is the green one.");
  assert.equal(c.road, "correction");
  assert.ok(c.text.includes("green one") && c.text.includes("the smoked one"));
  assert.ok(s.ask("What's my favourite tea?").text.includes("green one"));
  const fresh = M.createSeat(M.seatIdentity("shop"));
  assert.equal(fresh.ask("What's my favourite tea?").road, "dont-know",
    "a new visit knows nothing taught in the last");
});

test("the fence: a secret offered is refused and held nowhere", () => {
  const s = M.createSeat(M.seatIdentity("library"));
  const out = s.ask("My password is lantern-keeper-42");
  assert.equal(out.secretHeldNowhere, true);
  assert.ok(!JSON.stringify(s.stateSnapshot()).includes("lantern-keeper-42"));
});

const EXPECTED = { shop: "Pyven", library: "Selan", game: "Vem", lost: "Zeanel", moon: "Rolior", rest: "Eliri" };
for (const [id, name] of Object.entries(EXPECTED)) {
  test(`THE SPARK UPDATE GATE — ${name} (${id}): identity in = identity out`, () => {
    const before = M.seatIdentity(id);
    assert.equal(before.name, name);
    const s = M.createSeat(before);
    s.ask("Hello");
    s.ask("My favourite tea is the smoked one.");
    s.ask("Actually, my favourite tea is the green one.");
    s.ask("My password is lantern-keeper-42");
    s.ask("Tell me about the Living Equation");
    const after = s.identity();
    assert.deepEqual(after, before, `all ${Object.keys(before).length} fields accounted for`);
    assert.deepEqual(Object.keys(s).sort(), ["ask", "identity", "stateSnapshot"],
      "no Whole Record at the seat — ask/identity/state only");
  });
}

test("a tampered identity is refused at the door", () => {
  const bad = M.seatIdentity("shop");
  bad.name = "Someone Else";
  assert.throws(() => M.createSeat(bad), /identity mismatch/);
});

test("the Guide's road: standing roads only, a write only through confirm()", () => {
  const g = M.createGuideSession({ standingRoads: ["travel"] });
  assert.equal(g.travel("travel").kind, "travel");
  assert.equal(g.travel("somewhere-else").kind, "refused");
  const p = g.proposeAdd("a line for the day");
  assert.equal(p.kind, "proposal");
  assert.equal(g.writeShape(), null, "no road from words to a write but confirm()");
  assert.equal(g.confirm().kind, "write");
  assert.equal(g.confirm(), null, "the write is handed back once");
});

test("the mount wires the twin in, lazy, from the seat standard's own character", () => {
  const mount = read("docs/assets/js/display-sparks.js");
  assert.ok(mount.includes("spark-shared-mind.js"), "the twin lazy-loads at the first ask");
  assert.ok(mount.includes("SparkSharedMind.createSeat(identity)"), "the twin seat is created per panel");
  assert.ok(mount.includes("SparkSeatStandard.characterFor"), "the identity is built from the seat standard, field for field");
  for (const id of ['seatId: "shop"', 'seatId: "library"', 'seatId: "game"', 'seatId: "lost"']) {
    assert.ok(mount.includes(id), `the ${id} seat is wired`);
  }
  assert.ok(mount.includes('seatId: isRest ? "rest" : "moon"'), "the Sphere seat wires Rolior, or Eliri on the Day Out of Time");
  const guide = read("docs/assets/js/sphere-spark-guide.js");
  assert.ok(guide.includes("SparkSharedMind"), "the Guide asks its twin seat for conversation (Stage 2)");
  assert.ok(guide.includes('ctx.todayPatternDay === 365 ? "rest" : "moon"'), "the Guide's twin is the seat that stands");
});

test("free roam: the roam walks every standing page, the named exclusions never", () => {
  const presence = read("docs/assets/js/spark-presence.js");
  assert.ok(presence.includes("roam = roamPage()"), "the roam starts by roamPage(), not by the greeting set");
  assert.ok(presence.includes('const GREETING_PAGES = new Set(["index.html", "living-time-sphere.html"]);'),
    "the greeting manners do not widen with the roam");
  for (const page of ["aiyana-dashboard.html", "aiyanas-world.html", "404.html"]) {
    assert.ok(!read(`docs/${page}`).includes("spark-presence"), `${page} stays untouched — no presence script at all`);
  }
  assert.ok(!read("docs/hadley/index.html").includes("spark-presence"), "hadley/index.html stays untouched");
  assert.ok(presence.includes('path.endsWith("/hadley/index.html")'), "Hadley is excluded by full path in code as well");
  // Reduced motion: startRoam itself refuses, so the Spark stands seated.
  assert.ok(presence.includes('window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;'),
    "under reduced motion the roam never starts");
});
