"use strict";

/**
 * The Companions Hearth — the redo (Dec 3, 2026).
 *
 * The law under test: the room on the Companions page IS the
 * Hearth — the inside of the Sphere — and it is furnished by
 * the Sphere room's OWN reading (sphere-hearth-centre.js's
 * roomContentsFor and its kin), folded into the home world's
 * model, never re-derived here. The reading is lazy-loaded:
 * the page's weight law leaves no room for the Sphere room's
 * module to ride in statically, and the Sphere page's own
 * reading is the single source either way.
 *
 * The Spark Update Gate line rides this file: a Whole Record
 * goes in and comes out identical, and the room built from it
 * carries everything the record carries — goods with their
 * origins, the cards with the First Card first, the honours.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

/* The canonical calendar, loaded in the site's own order. */
require(path.join(JS, "calendar/pattern-calendar-version.js"));
require(path.join(JS, "calendar/pattern-calendar-data.js"));
require(path.join(JS, "calendar/pattern-calendar-format.js"));
require(path.join(JS, "calendar/pattern-calendar-boundary.js"));
require(path.join(JS, "calendar/pattern-calendar.js"));

const Core = require(path.join(JS, "spark-companion.js"));
const Whole = require(path.join(JS, "spark-whole-record.js"));
const Centre = require(path.join(JS, "sphere-hearth-centre.js"));
const World = require(path.join(JS, "spark-home-world.js"));

const read = rel => fs.readFileSync(path.join(DOCS, rel), "utf8");
const plain = (v) => JSON.parse(JSON.stringify(v));

const SEED = Core.makeSeed({ moon: 8, patternDay: 217, kindIndex: 1, nonce: "ab12cd34" });
const TODAY = { moon: 8, day: 22, dayOfPatternYear: 218, patternYear: 2, moonName: "Deep Mirror", isDayOutOfTime: false, isDeepTimeDay: false };

function richWholeRecord() {
  return {
    wardrobe: { hat: "moon-circlet" },
    goods: { "the-wayfarers-lantern": "purchased", "the-astrolabe-charm": "earned" },
    dress: {},
    cards: { "first-card": "earned", "word-or": "earned" },
    honours: ["ember-cap", "star-crown"],
    voice: null,
    preserved: []
  };
}

/* A hearth reading built the way the page builds it: the
 * Sphere room's own functions, over a sealed record parsed
 * whole. */
function hearthReading() {
  const sealedText = Whole.compose(Whole.withSeal(richWholeRecord(), Core), Core);
  const wholeRecord = Whole.parse(sealedText, Core);
  const sparkRecord = { seed: SEED, daysSeen: [217, 218], practiceDays: [218], bornCivil: "2026-11-19" };
  const companion = Core.generate(SEED);
  const contents = Centre.roomContentsFor({
    sparkRecord,
    wholeRecord,
    genesisPd: 217,
    todayPatternDay: TODAY.dayOfPatternYear
  });
  return {
    contents,
    log: Centre.shipsLogFor({ sparkRecord, wholeRecord, sparkName: "Luor" }),
    tint: Centre.heartTintFor({
      moonTint: Centre.moonTintHex(TODAY.moon, globalThis.PatternCalendarData.moons),
      sparkGlow: World.colorHexFor(companion.palette.glow, Centre.COLORS.centerGlow),
      sparkBody: World.colorHexFor(companion.palette.body, Centre.COLORS.centerGlow)
    }),
    thread: Centre.goldThreadFor({
      shownYear: TODAY.patternYear,
      todayYear: TODAY.patternYear,
      todayPatternDay: TODAY.dayOfPatternYear
    }),
    rising: Centre.risingEmbersFor(SEED)
  };
}

function model(overrides = {}) {
  const record = Core.newRecord({ seed: SEED, name: "", civilDate: "2026-11-19" });
  const companion = Core.generate(SEED);
  return World.buildModel({
    sparkRecord: record,
    companion,
    stage: Core.stageOf(record, companion),
    displayName: Core.displayName(record, companion),
    atlasRecords: [],
    gardenFold: null,
    trailFinds: {},
    chapters: [],
    today: TODAY,
    hour: 15,
    ...overrides
  });
}

/* ------------------------- the host page ------------------------- */

test("the host page carries the account door, one plain step from the fire", () => {
  const html = read("companions.html");
  const section = html.slice(html.indexOf('id="spark-home"'), html.indexOf('id="spark-travel"'));
  assert.ok(section.includes('id="spark-home-account-door"'), "the account door stands inside the Hearth section");
  assert.ok(section.includes('id="spark-home-account-line"'));
  assert.ok(section.includes('id="spark-home-account-go"'), "the step itself stands in the room");
  assert.ok(section.includes('href="account.html"'), "the step goes to the account page");
});

test("the page does NOT carry the Sphere room's module statically — the weight law", () => {
  const html = read("companions.html");
  assert.ok(!html.includes("sphere-hearth-centre.js"),
    "the room reading is lazy-loaded by the home world, never a static script on this page");
  const src = read("assets/js/spark-home-world.js");
  assert.ok(src.includes("sphere-hearth-centre.js"), "the home world names the module it lazy-loads");
  assert.ok(src.includes("loadScript"), "the lazy load rides the module's own loader pattern");
});

/* --------------------------- the fold ---------------------------- */

test("the model folds the Sphere room's own reading, whole", () => {
  const m = model({ hearth: hearthReading() });
  assert.ok(m.room, "the room stands in the model");
  assert.equal(m.room.hasSpark, true);
  assert.deepEqual(plain(m.room.embers.days), [217, 218], "the witnessed days bank as embers");
  assert.ok(m.room.embers.gilded.includes(217), "the birth day burns gold");
  assert.ok(m.room.embers.gilded.includes(218), "the practice day burns gold");
  assert.equal(m.room.firstCardId, "first-card", "the First Card stands first");
  assert.deepEqual(plain(m.room.honours), ["ember-cap", "star-crown"]);
  assert.deepEqual(plain(m.room.goods), [
    { id: "the-wayfarers-lantern", origin: "purchased" },
    { id: "the-astrolabe-charm", origin: "earned" }
  ], "the goods stand with their origins");
  assert.ok(m.room.log.length >= 2, "the room's log is carried in plain words");
  assert.ok(m.room.log[0].includes("stands aboard"), "the log is the Sphere room's own log");
  assert.ok(m.room.tint && Number.isInteger(m.room.tint.flame), "the heart tint reaches the model");
  assert.deepEqual(plain(m.room.thread), { patternDay: 218, angle: (218 / 364) * Math.PI * 2 },
    "today's gold thread stands at today's angle");
  assert.equal(m.room.rising.length, 18, "the rising embers are the room's own growing");
  assert.ok(m.lines.room && m.lines.embers && m.lines.log, "the room speaks its lines");
});

test("with no hearth reading, the room fold is honestly empty", () => {
  const m = model();
  assert.equal(m.room, null);
  assert.equal(m.lines.room, null);
  assert.equal(m.lines.embers, null);
  assert.equal(m.lines.log, null);
});

test("a record refused whole furnishes no cards, honours, or crew", () => {
  /* The damaged-seal refusal itself is the record module's law
   * (PR #414): parse marks it damaged and the doors refuse it,
   * so the page's gathering hands the fold a null wholeRecord —
   * and a null wholeRecord's room carries nothing of the
   * record's furnishing. */
  const sealedText = Whole.compose(Whole.withSeal(richWholeRecord(), Core), Core);
  const damaged = Whole.parse(sealedText.replace("first-card", "first-carb"), Core);
  assert.equal(damaged.sealState, "damaged");
  const contents = Centre.roomContentsFor({
    sparkRecord: { seed: SEED, daysSeen: [217], practiceDays: [] },
    wholeRecord: null,
    todayPatternDay: TODAY.dayOfPatternYear
  });
  const m = model({ hearth: { contents, log: [], tint: null, thread: null, rising: [] } });
  assert.deepEqual(plain(m.room.cards), [], "no cards stand from a refused record");
  assert.deepEqual(plain(m.room.honours), [], "no honours stand from a refused record");
  assert.deepEqual(plain(m.room.crew), [], "no crew stands from a refused record");
});

/* ------------------- the Spark Update Gate line ------------------- */

test("the Whole Record round-trips identical, and the room carries it whole", () => {
  const sealedText = Whole.compose(Whole.withSeal(richWholeRecord(), Core), Core);
  const parsed = Whole.parse(sealedText, Core);
  assert.equal(parsed.sealState, "verified");
  const recomposed = Whole.compose(parsed, Core);
  assert.equal(recomposed, sealedText, "the record comes out exactly as it went in");
  const room = Centre.roomContentsFor({
    sparkRecord: { seed: SEED, daysSeen: [217, 218], practiceDays: [218] },
    wholeRecord: parsed,
    todayPatternDay: TODAY.dayOfPatternYear
  });
  const m = model({ hearth: { contents: room, log: [], tint: null, thread: null, rising: [] } });
  assert.equal(m.room.cards.length, 2, "every card the record carries stands in the room");
  assert.equal(m.room.firstCardId, "first-card");
  assert.equal(m.room.goods.length, 2, "every good the record carries stands in the room");
  assert.equal(m.room.honours.length, 2, "every honour the record carries stands in the room");
});

/* ------------------------- the scene ------------------------- */

test("the scene stands as the Sphere's inside: the round room and its stations", () => {
  const src = read("assets/js/spark-home-world.js");
  assert.ok(src.includes("stationPos = (angle, r)"), "the stations stand by the room's own convention");
  assert.ok(src.includes("PLATE_R"), "the hub plate stands at the centre");
  assert.ok(src.includes("the porthole"), "the window is the Sphere's porthole now");
  assert.ok(src.includes("The day desk"), "the notice board is the day desk now");
  assert.ok(src.includes("risingPts"), "the rising embers climb in the tick");
  assert.ok(src.includes("the lectern"), "the lectern holds the record's cards");
  assert.ok(!/back wall/.test(src), "no wall of the old rectangular room is spoken of");
});
