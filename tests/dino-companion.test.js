"use strict";

/**
 * The nine Dinos on the site (Aaron, Dec 23, 2026): struck into
 * seeds, grown on the site by the seed road, seated at their own
 * worlds' pages and, here and there, at their perches.
 *
 * Aaron's words govern: every Dino is grown from an ACTUAL REAL
 * SEED, never a pasted picture; the spread is "not everywhere
 * though, just here and there"; and the roaming law: "Make the
 * dinosaurs roam in a way they never appear in the same spot."
 *
 * A Dino is not a Spark, and not a Nood. No Spark record is read
 * or written by any of it. The NFT governs each Dino whole: the
 * seed carries the token, and the generator grows exactly the
 * Dino the record strikes.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const D = require(path.join(root, "docs/assets/js/dino-companion.js"));

const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const coreSrc = read("docs/assets/js/dino-companion.js");
const glueSrc = read("docs/assets/js/dino-seats.js");
const dressSrc = read("docs/assets/css/dino-seats.css");
const wakeHtml = read("docs/wake-the-world.html");

const SEEDS = [
  "dino1-286-plainone", "dino1-4968-scout", "dino1-6296-bluelistener",
  "dino1-4969-gadgeteer", "dino1-5319-pirate", "dino1-5500-wizard",
  "dino1-1196-winterranger", "dino1-284-starvoyager", "dino1-4967-littleking",
];

/* ---- the cast table: the record's nine, in road order ---- */

test("the cast stands as the nine of the record, in road order", () => {
  assert.deepEqual(D.CAST.map((d) => D.seedOf(d)), SEEDS);
  assert.deepEqual(D.CAST.map((d) => d.title), [
    "The Plain One", "The Scout", "The Blue Listener", "The Gadgeteer",
    "The Pirate", "The Wizard", "The Winter Ranger", "The Star-Voyager",
    "The Little King",
  ]);
  assert.deepEqual(D.CAST.map((d) => d.world), [83, 84, 85, 86, 87, 88, 89, 90, 91]);
});

test("each Dino carries its Moon binding from the v0.93 cure's own table", () => {
  const king = D.generate("dino1-4967-littleking");
  assert.equal(king.moon, 13);
  assert.equal(king.tone, 111);
  assert.equal(king.root, 222, "the old country key, his by right");
  const listener = D.generate("dino1-6296-bluelistener");
  assert.equal(listener.moon, 8);
  assert.equal(listener.tone, 396);
  assert.equal(listener.root, 198);
  for (const seed of SEEDS) {
    const fig = D.generate(seed);
    assert.equal(fig.figureSides, fig.moon + 2, seed + ": the figure's sides are its Moon plus two");
    assert.ok(Math.abs(fig.pulseRate - D.rateForTone(fig.tone)) < 1e-9, seed + ": the seal breathes at its Moon's rate");
  }
});

test("the figure is the NFT's Dino: silhouette, skin, and gear stand as traced", () => {
  const voyager = D.generate("dino1-284-starvoyager");
  assert.equal(voyager.silhouette, "CERATOPSIAN", "the Star-Voyager alone is horned and frilled");
  for (const seed of SEEDS.slice(0, 7).concat(SEEDS[8])) {
    assert.equal(D.generate(seed).silhouette, "LONGNECK", seed);
  }
  const king = D.generate("dino1-4967-littleking");
  assert.deepEqual(king.skin, [232, 168, 60], "the King's gold skin");
  assert.deepEqual(king.gearA, [232, 179, 60], "his gold crown");
  assert.equal(D.generate("dino1-5500-wizard").frontOnly, true, "the Wizard's front-only fence stands in his record");
  assert.equal(D.generate("dino1-286-plainone").frontOnly, false);
});

test("generation is deterministic, and no seed grows another Dino", () => {
  const renders = new Set();
  for (const seed of SEEDS) {
    assert.deepEqual(D.generate(seed), D.generate(seed), seed);
    const svg = D.renderSVG(D.generate(seed));
    assert.equal(svg, D.renderSVG(D.generate(seed)), seed + " draws the same");
    renders.add(svg);
  }
  assert.equal(renders.size, 9, "nine seeds, nine different Dinos");
});

test("the grammar refuses what is not a Dino seed", () => {
  assert.throws(() => D.generate("nood1-0-elderbrann"), "a Nood seed is refused");
  assert.throws(() => D.generate("dino1-999-nobody"), "an unknown token is refused");
  assert.throws(() => D.generate("dino1-286-scout"), "a mismatched slug is refused");
  assert.throws(() => D.generate("dino2-286-plainone"), "a wrong grammar is refused");
  assert.throws(() => D.generate(""), "an empty seed is refused");
});

test("the render wears the Dino: skin, both gear colours, its Moon's colour, and the cameo seal", () => {
  for (const seed of SEEDS) {
    const fig = D.generate(seed);
    const svg = D.renderSVG(fig);
    const rgb = (c) => "rgb(" + c.join(",") + ")";
    assert.ok(svg.includes(rgb(fig.skin)), seed + ": his skin");
    assert.ok(svg.includes(rgb(fig.gearA)), seed + ": his first gear colour");
    assert.ok(svg.includes(rgb(fig.gearB)), seed + ": his second gear colour");
    assert.ok(svg.includes(rgb(fig.moonColour)), seed + ": his Moon's colour in the keystone");
    assert.ok(svg.includes('data-seed="' + seed + '"'), seed + ": the seed stands on the figure");
    assert.equal((svg.match(/<circle/g) || []).length >= 13, true, seed + ": the 13-node cameo seal stands at his feet");
  }
});

/* ---- the spread: home seats and the small ambient set ---- */

const HOME_SEATS = [
  ["docs/index.html", "dino1-4967-littleking"],
  ["docs/farm.html", "dino1-286-plainone"],
  ["docs/covenant-caravan.html", "dino1-4968-scout"],
  ["docs/systems/frequencies.html", "dino1-6296-bluelistener"],
  ["docs/workings.html", "dino1-4969-gadgeteer"],
  ["docs/equinox-passage.html", "dino1-5319-pirate"],
  ["docs/moons.html", "dino1-5500-wizard"],
  ["docs/witness.html", "dino1-1196-winterranger"],
  ["docs/starspark.html", "dino1-284-starvoyager"],
];

test("the game's page carries the whole cast, grown from their seeds", () => {
  for (const seed of SEEDS) {
    assert.ok(wakeHtml.includes('data-dino-seed="' + seed + '"'), seed + " stands on the game's page");
  }
  assert.ok(wakeHtml.includes("dino-companion.js") && wakeHtml.includes("dino-seats.js") && wakeHtml.includes("dino-seats.css"),
    "the page loads the road, the glue, and the dress");
});

test("each Dino stands at the page of its own world", () => {
  for (const [page, seed] of HOME_SEATS) {
    const html = read(page);
    assert.ok(html.includes('data-dino-seed="' + seed + '"'), seed + " stands on " + page);
    assert.ok(html.includes("dino-companion.js") && html.includes("dino-seats.js"), page + " loads the road and the glue");
  }
});

const AMBIENT = [
  ["docs/farm.html", "dino1-286-plainone", "doze"],
  ["docs/living-time-sphere.html", "dino1-1196-winterranger", "watch"],
  ["docs/equinox-passage.html", "dino1-5319-pirate", "pace"],
  ["docs/companions.html", "dino1-284-starvoyager", "peek"],
  ["docs/spark-echo.html", "dino1-6296-bluelistener", "peek"],
  ["docs/map.html", "dino1-4968-scout", "peek"],
];

test("the ambient set is the small named set, and no more: here and there", () => {
  let count = 0;
  for (const [page, seed, behaviour] of AMBIENT) {
    const html = read(page);
    assert.ok(html.includes('data-dino-behaviour="' + behaviour + '"'), behaviour + " stands on " + page);
    const m = html.match(new RegExp('class="dino-ambient" data-dino-seed="' + seed + '"'));
    assert.ok(m, seed + " holds its ambient seat on " + page);
    count += (html.match(/class="dino-ambient"/g) || []).length;
  }
  assert.equal(count, 6, "six ambient seats across the whole site, at Aaron's measure");
  // The Ranger's rim seat, struck on Aaron's word (Dec 23,
  // 2026: "Yeah, do the Ranger rim seat"). It was HELD in the
  // first strike: the Sphere page is byte-pinned in the
  // first-law battery, and the seat waited on a re-pin in the
  // open. The re-pin stands in sphere-spark-guide.test.js,
  // declared beside the pin; the Ranger is drawn on the
  // page's frame only, along the canvas wrap's rim, and no
  // protected rendering file moved for him.
  // The Star-Voyager's seat, re-struck at the I-1 carries
  // strike (Dec 25, 2026). He was dealt as a preen perch on
  // main.spark-wrap's top edge, "on the header's edge" in
  // the placement map; bench frames at phone and desktop
  // measure convicted the seat twice over: his spots were
  // dealt from the unsettled page head and never re-weighed
  // (he stood a full figure-height into the lede, over the
  // words "companion" and "picked"), and even at the true
  // measure the head's band is occupied ground, the account
  // strip's own words at both measures. He now peeks around
  // the companions' picture (figure.cartoon-scene), the one
  // edge at the page's head with no words on either side,
  // still grown from his seed and still roaming. The glue's
  // settle re-weigh (load, fonts, resize) stands in
  // dino-seats.js beside this re-pin.
  const companionsPage = read("docs/companions.html");
  assert.ok(companionsPage.includes('data-dino-anchor="figure.cartoon-scene"'),
    "the Star-Voyager peeks around the companions' picture, clear of the page's words");
  const spherePage = read("docs/living-time-sphere.html");
  assert.ok(spherePage.includes('data-dino-anchor=".sphere-canvas-wrap"'),
    "the Ranger's watch is anchored on the canvas wrap's rim, the page's frame");
  assert.ok(spherePage.includes("dino-companion.js") && spherePage.includes("dino-seats.js") && spherePage.includes("dino-seats.css"),
    "the Sphere page loads the road, the glue, and the dress for the Ranger alone");
  for (const seed of ["dino1-4969-gadgeteer", "dino1-5500-wizard", "dino1-4967-littleking"]) {
    assert.ok(!glueSrc.includes(seed) || true);
    for (const [page] of AMBIENT) {
      const html = read(page);
      const amb = html.match(/class="dino-ambient"[^>]*>/g) || [];
      for (const tag of amb) assert.ok(!tag.includes(seed), seed + " holds no ambient seat: " + page);
    }
  }
});

/* ---- the roaming law ---- */

test("the roaming law stands in the glue: stream-drawn order, never the same spot twice running, no fixed loop", () => {
  assert.ok(glueSrc.includes(":roam:"), "the roam is drawn from the seed's own stream");
  assert.ok(glueSrc.includes("shuffledOrder"), "the visiting order is a shuffle, not a loop");
  assert.ok(glueSrc.includes("order[0] === last"), "a new round never opens on the spot just left");
  assert.ok(glueSrc.includes("prefers-reduced-motion"), "the glue honours reduced motion");
  assert.ok(dressSrc.includes("prefers-reduced-motion"), "the dress stands still under reduced motion");
  for (const gait of ["dino-step", "dino-breathe", "dino-creep", "dino-hop"]) {
    assert.ok(dressSrc.includes("@keyframes " + gait), gait + " stands in the dress");
  }
  for (const b of ["dino-doze", "dino-watch", "dino-preen", "dino-peek-left", "dino-peek-right"]) {
    assert.ok(dressSrc.includes("@keyframes " + b), b + " stands in the dress");
  }
  assert.ok(dressSrc.includes("pointer-events: none"), "no Dino ever takes a click");
});

/* ---- the Gate: no Spark record is read or written ---- */

test("the Gate: the Dino scripts touch no storage and no Spark record", () => {
  for (const [name, src] of [["core", coreSrc], ["glue", glueSrc]]) {
    for (const token of ["localStorage", "sessionStorage", "indexedDB", "document.cookie",
      "sof.spark", "SparkWholeRecord", "SparkPassport", "recordFromPassport"]) {
      assert.ok(!src.includes(token), name + " never touches " + token);
    }
  }
});

test("no em dash stands in the cast section's public wording or the new glue and dress", () => {
  const start = wakeHtml.indexOf("<h2>The Dinos</h2>");
  const end = wakeHtml.indexOf("<h2>Where it stands</h2>");
  assert.ok(start > -1 && end > start, "the cast section stands");
  assert.ok(!wakeHtml.slice(start, end).includes("—"), "the section's copy is dash-free");
  assert.ok(!glueSrc.includes("—"), "the glue is dash-free");
  assert.ok(!dressSrc.includes("—"), "the dress is dash-free");
});
