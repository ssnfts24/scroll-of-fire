const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
global.window = {};
require(path.join(repoRoot, "docs/assets/js/spark-knowledge.js"));
const Knowledge = global.window.SparkKnowledge;
const Wayfinding = require(path.join(repoRoot, "docs/assets/js/spark-wayfinding.js"));

const HERE = { here: "index.html", today: { moon: 9, moonName: "Return Path" } };
const ask = (q, ctx) => Wayfinding.answer(q, Knowledge, ctx || HERE);

/* Aaron, Nov 30, 2026, 10:49 PST — the named failure: "Like
 * I asked where I find Aiyanas room and it couldn't really
 * help me." These are that question, in its shapes. */

test("the Aiyana question: every shape finds Aiyana's World", () => {
  for (const q of [
    "Where do I find Aiyana's room?",
    "Aiyana's page",
    "where is Aiyana's World",
    "Where is Aiyana's room?",
    "find Aiyana's room",
    "where is Aiyana"
  ]) {
    const a = ask(q);
    assert.ok(a, q);
    assert.equal(a.href, "aiyanas-world.html", q);
    assert.match(a.text, /Aiyana's World/, q);
    assert.match(a.text, /designed by her/, q);
  }
});

test("the Aiyana question: 'take me' and 'show me' are led, not just offered", () => {
  for (const q of ["take me to Aiyana's room", "show me Aiyana's room", "bring me to Aiyana's page"]) {
    const a = ask(q);
    assert.equal(a.kind, "journey", q);
    assert.equal(a.lead, true, q);
    assert.equal(a.href, "aiyanas-world.html", q);
    assert.match(a.arriveLine, /This is Aiyana's World/, q);
  }
  const offered = ask("Where do I find Aiyana's room?");
  assert.equal(offered.kind, "place");
  assert.equal(offered.lead, false);
  assert.equal(offered.label, "Take me there");
});

test("the plain names people say reach their places", () => {
  const cases = [
    ["where is the shop", "shop.html"],
    ["where is the store", "shop.html"],
    ["where is the Stall", "shop.html"],
    ["where is the fire", "companions.html"],
    ["take me to the Hearth", "companions.html"],
    ["where is my Spark", "companions.html"],
    ["how do I sign in", "account.html"],
    ["take me to my account", "account.html"],
    ["where is my circle", "your-circle.html"],
    ["take me to the Sphere", "living-time-sphere.html"],
    ["where is the Garden", "garden.html"],
    ["show me the card album", "card-album.html"],
    ["where is the calendar", "moons.html"],
    ["take me home", "index.html"]
  ];
  for (const [q, href] of cases) {
    const a = ask(q, { here: "witness.html", today: null });
    assert.ok(a, q);
    assert.equal(a.href, href, q);
  }
});

test("the Story Door is answered at its doorstep, never led inside", () => {
  const a = ask("where is the story door");
  assert.equal(a.kind, "place");
  assert.equal(a.lead, false);
  assert.equal(a.href, "aiyanas-world.html", "the offered road is her public World, not her door");
  assert.match(a.text, /kept for her/);
});

test("a place you are standing in answers as here", () => {
  const a = ask("take me to the sphere", { here: "living-time-sphere.html", today: null });
  assert.equal(a.kind, "here");
  assert.match(a.text, /standing in it/);
});

test("availability honesty: the game, the book, and the app are told as they stand", () => {
  const game = ask("what is the game");
  assert.equal(game.kind, "topic");
  assert.match(game.text, /not out yet/);
  /* The honesty stands in the words — the game is not out
   * yet — and the road now stands too (Move 4, Dec 18,
   * 2026): the game's own page is public and tells where
   * the game stands, and a newcomer asking after the game
   * is pointed at it rather than left with no direction. */
  assert.equal(game.href, "wake-the-world.html", "the road leads to the game's own public page, which tells where it stands");
  const book = ask("tell me about Aaron's Laws");
  assert.match(book.text, /not on sale yet/);
  assert.equal(book.href, null);
  const app = ask("what is the app");
  assert.match(app.text, /not released yet/);
  const prices = ask("what does the tensor band cost");
  assert.match(prices.text, /\$44\.44/);
  assert.match(prices.text, /\$2, \$7, and \$19/);
});

test("the topics answer what things are, in plain words", () => {
  assert.match(ask("what is the circle").text, /one shared day/);
  assert.match(ask("what is a spark").text, /never sold/);
  assert.match(ask("what is the whole record").text, /sealed record/);
  assert.match(ask("what is living time").text, /13 Moons of 28 days/);
  assert.match(ask("what is the equation").text, /Consciousness/);
});

test("a named Moon is answered, with where it lives", () => {
  const nine = Knowledge.moons.find((m) => m.n === 9);
  const a = ask("what is moon 9");
  assert.match(a.text, new RegExp(`Moon 9 is the ${nine.name} moon`));
  assert.match(a.text, /It is the Moon we stand in today/);
  assert.equal(a.href, "moons.html");
});

test("what's new comes from the growth record's own head, with dates", () => {
  const a = ask("what's new");
  assert.equal(a.kind, "topic");
  assert.ok(a.text.includes(Knowledge.newest[0].title), "the newest entry is named");
  assert.ok(a.text.includes(Knowledge.newest[0].date), "with its date");
  assert.ok(a.text.includes(Knowledge.newest[2].title), "the head three stand in the answer");
  assert.ok(a.text.includes(String(Knowledge.growthCount)), "the count is the record's own");
  assert.ok(a.more.includes(Knowledge.newest[3].title), "the next entries wait behind Tell me more");
});

test("stage 4 topics: the settle names the app, carrying keeps its law, the practice is Spark-led", () => {
  const settle = ask("what is the evening settle");
  assert.equal(settle.kind, "topic");
  assert.match(settle.text, /Its full home is Spark\. Living Day/);
  assert.equal(settle.href, null, "no road is offered to a place that is not a page");
  const carry = ask("what is carry word");
  assert.match(carry.text, /A Spark carries; it does not converse/);
  assert.equal(carry.href, "your-circle.html");
  const practice = ask("tell me about the manifest practice");
  assert.match(practice.text, /Your Spark leads the sitting there/);
  assert.equal(practice.href, "teach.html");
});

test("an unknown place is answered as not known, with the nearest doors offered", () => {
  const a = ask("where is the lighthouse of forgotten bells");
  assert.equal(a.kind, "unknown-place");
  assert.match(a.text, /I don't know a place by that name here/);
  const paths = new Set(Knowledge.places.map((p) => p.path));
  for (const road of a.roads) assert.ok(paths.has(road.href), "every offered road is a real place");
  const gibberish = ask("take me to the zanzibar quux emporium");
  assert.equal(gibberish.kind, "unknown-place", "gibberish is never led anywhere");
});

test("the keeper's own questions are left to the record core (null)", () => {
  for (const q of [
    "what cards do I hold",
    "what day is it",
    "what is this room",
    "what should I do next",
    "what have I witnessed",
    "what have we found together"
  ]) {
    assert.equal(ask(q), null, q);
  }
  /* A where-shaped keeper question may draw the honest
   * not-known here — the Ask's composition prefers the
   * record core's grounded answer whenever it has one
   * (spark-intro.js), so this shape never reaches the
   * keeper as a shrug. */
  assert.equal(ask("where haven't I been in a while").kind, "unknown-place");
});

test("no fabrication: every road the core can offer stands in the knowledge", () => {
  const paths = new Set(Knowledge.places.map((p) => p.path));
  const probes = [
    "where is the shop", "take me to Aiyana's room", "what is the circle",
    "what is the app", "what's new", "what is moon 3", "where is the equinox",
    "show me the films", "where is the whitepaper", "take me to the lab"
  ];
  for (const q of probes) {
    const a = ask(q);
    if (a && a.href) assert.ok(paths.has(a.href) || a.href === "index.html", `${q} -> ${a.href}`);
    if (a && a.roads) for (const r of a.roads) assert.ok(paths.has(r.href), `${q} -> ${r.href}`);
  }
});

test("the knowledge itself: aliases are claimed by one place each", () => {
  const claimed = new Map();
  for (const place of Knowledge.places) {
    for (const alias of place.aliases || []) {
      const key = Wayfinding.normalize(alias);
      assert.ok(
        !claimed.has(key) || claimed.get(key) === place.path,
        `alias "${alias}" claimed by ${claimed.get(key)} and ${place.path}`
      );
      claimed.set(key, place.path);
    }
  }
});

test("the knowledge itself: every place is a real page on disk", () => {
  assert.ok(Knowledge.places.length >= 70, "the registry's destinations are all here");
  for (const place of Knowledge.places) {
    assert.ok(fs.existsSync(path.join(repoRoot, "docs", place.path)), place.path);
    assert.ok(place.name && place.about, `${place.path} carries a name and a telling`);
  }
  const aiyana = Knowledge.places.find((p) => p.path === "aiyanas-world.html");
  assert.ok(aiyana && aiyana.aliases.includes("aiyana's room"), "Aiyana's room is a name the Spark knows");
});
