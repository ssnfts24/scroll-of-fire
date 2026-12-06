"use strict";

/**
 * The display Sparks (Aaron, Dec 5, 2026: "And do all of these").
 * Six of the site's OWN Sparks, each with one job: the Shop Spark
 * keeping the shop, the Library Spark on the downloads shelf,
 * the Game Spark at the downloads door, the Moon Spark and the
 * Day Out of Time Spark at their Sphere seats, and the Lost
 * Spark at the broken gate.
 *
 * The cast law these tests hold: the new code reads no Spark
 * record, writes no storage, and frames every appearance as the
 * site's own cast. The deal fixtures pin the game's shared
 * World of the Day exactly as GateDaily speaks it.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/display-sparks-core.js"));

function readDoc(name) {
  return fs.readFileSync(path.join(root, "docs", name), "utf8");
}

/* ------------------------------------------------ the deal */

test("the World of the Day deal: Dec 5, 2026 deals The Star Road", () => {
  // Dec 5, 2026 = Pattern Day 233 of Year 1 = days 232 since the epoch.
  const days = Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 233, isDayOutOfTime: false });
  assert.equal(days, 232);
  assert.equal(Core.worldPositionForDays(days), 51);
  assert.equal(Core.worldNameForDays(days), "The Star Road");
});

test("the deal turns the whole spoken road once, the hidden world never dealt", () => {
  const seen = new Set();
  for (let d = 0; d < Core.SPOKEN; d++) {
    const pos = Core.worldPositionForDays(d);
    assert.notEqual(pos, Core.HIDDEN_POSITION, "hidden world dealt at days " + d);
    assert.ok(pos >= 0 && pos < Core.WORLDS.length);
    seen.add(pos);
  }
  assert.equal(seen.size, Core.SPOKEN);
  // Determinism: same day, same world.
  assert.equal(Core.worldNameForDays(1000), Core.worldNameForDays(1000));
});

test("days compose across years and the Day Out of Time closes its year", () => {
  assert.equal(Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 1 }), 0);
  assert.equal(Core.daysFromSummary({ patternYear: 1, isDayOutOfTime: true }), 364);
  assert.equal(Core.daysFromSummary({ patternYear: 2, dayOfPatternYear: 1 }), 365);
  assert.equal(Core.daysFromSummary(null), null);
  assert.equal(Core.daysFromSummary({ patternYear: 1, dayOfPatternYear: 400 }), null);
});

/* ------------------------------------------------ the shop */

test("the catalogue is read from shop.html's own JSON-LD, prices live", () => {
  const html = readDoc("shop.html");
  const texts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.ok(texts.length >= 1);
  const goods = Core.catalogueFromJsonLdTexts(texts);
  assert.ok(goods.length >= 20, "expected the whole catalogue, got " + goods.length);
  const band = goods.find(g => g.name === "Tensor Band");
  assert.ok(band, "Tensor Band stands in the catalogue");
  assert.equal(Core.priceLine(band), "$44.44");
  const mug = goods.find(g => g.name === "The Resonance Mug");
  assert.equal(Core.priceLine(mug), "$18.00");
  const steps = goods.find(g => g.name === "The Five Steps — Tee & Hoodie");
  assert.equal(Core.priceLine(steps), "$28.00 to $48.00");
  for (const g of goods) assert.ok(g.url.startsWith("http"), g.name + " carries its road");
});

test("the featured shelf rotates by the Pattern Day and stands deterministic", () => {
  const goods = Core.catalogueFromJsonLdTexts(
    [...readDoc("shop.html").matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]));
  const a = Core.featuredForDay(goods, 233).map(g => g.name);
  const b = Core.featuredForDay(goods, 233).map(g => g.name);
  const c = Core.featuredForDay(goods, 234).map(g => g.name);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.equal(a.length, 3);
});

test("the fit-answer meets the goods' own words", () => {
  const goods = [
    { name: "Tensor Band", price: 44.44, low: null, high: null, description: "Hand-forged copper wrist band.", url: "https://example.invalid/band" },
    { name: "The Pattern Calendar", price: 9.99, low: null, high: null, description: "Thirteen Moons for paper.", url: "https://example.invalid/cal" }
  ];
  assert.equal(Core.fitAnswer(goods, "a person who loves copper and wears a band")[0].name, "Tensor Band");
  assert.equal(Core.fitAnswer(goods, "someone learning the calendar of thirteen moons")[0].name, "The Pattern Calendar");
  assert.deepEqual(Core.fitAnswer(goods, "zzzqqq"), []);
});

/* ------------------------------------------- the Sphere seats */

test("the Moon Spark appears only on the authority's own naming", () => {
  assert.equal(Core.moonSeat({ name: "New Moon", illuminationPercent: 0.4 }).kind, "new");
  assert.equal(Core.moonSeat({ name: "Full Moon", illuminationPercent: 99.8 }).kind, "full");
  assert.equal(Core.moonSeat({ name: "Waxing Crescent", illuminationPercent: 12 }), null);
  assert.equal(Core.moonSeat(null), null);
});

test("the Day Out of Time Spark appears only on the rest day", () => {
  assert.equal(Core.restDaySeat({ isDayOutOfTime: true }).kind, "rest");
  assert.equal(Core.restDaySeat({ isDayOutOfTime: false }), null);
  assert.equal(Core.restDaySeat(null), null);
});

/* ------------------------------------------------ the pages */

const PAGES = [
  ["shop.html", "display-shop-spark"],
  ["downloads.html", "display-library-spark"],
  ["app.html", "display-game-spark"],
  ["living-time-sphere.html", "display-sphere-seat"],
  ["404.html", "display-lost-spark"]
];

for (const [page, mount] of PAGES) {
  test(page + " carries its Spark's seat and the shared roads", () => {
    const html = readDoc(page);
    assert.ok(html.includes('id="' + mount + '"'), page + " carries #" + mount);
    assert.ok(html.includes("display-sparks-core.js"), page + " loads the core");
    assert.ok(html.includes("display-sparks.js"), page + " loads the mounts");
    assert.ok(html.includes("display-sparks.css"), page + " loads the panels' dress");
  });
}

test("the cast law: no record read, no storage written, the framing stands in the code", () => {
  for (const f of ["display-sparks-core.js", "display-sparks.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", f), "utf8");
    assert.ok(!/sof\.spark/.test(src), f + " never touches a Spark record key");
    assert.ok(!/localStorage|sessionStorage/.test(src), f + " writes no storage");
    assert.ok(!/indexedDB/.test(src), f + " opens no database");
  }
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.ok(mount.includes("site's own Sparks"), "the cast framing line stands in the mount");
  assert.ok(mount.includes("Not your Spark"), "the framing says plainly whose it is not");
});

test("the day reads at local midnight, the site's own road", () => {
  const mount = fs.readFileSync(path.join(root, "docs/assets/js/display-sparks.js"), "utf8");
  assert.match(mount, /boundaryMode: "midnight"/);
  assert.match(mount, /resolvedOptions\(\)\.timeZone/);
});

test("nothing refused stands in the build: no wheels, no currency, no decay", () => {
  for (const f of ["display-sparks-core.js", "display-sparks.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", f), "utf8").toLowerCase();
    for (const banned of ["spin the wheel", "buy ember", "hunger", "sick", "neopet"]) {
      assert.ok(!src.includes(banned), f + " carries nothing of '" + banned + "'");
    }
  }
});
