"use strict";

/**
 * Their Home — the Spark's 3D world on the companions page
 * (Aaron, Nov 20, 2026).
 *
 * The law under test: everything standing in the world is there
 * because a real record on the device put it there. The shelf is
 * the hidden layer's keepsake records and nothing else; the
 * garden ring is the Pattern Garden's own fold; the path counts
 * the Spark record's own days; the road marker counts the
 * trail's found chapters against the spine; the home's form is
 * the Spark's own stage, from the same stageOf the companion
 * card uses — this module never re-derives a Spark. And where a
 * record is empty, the world says so plainly instead of dressing
 * the slot.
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
const Hidden = require(path.join(JS, "hidden-layer.js"));
const Garden = require(path.join(JS, "pattern-garden.js"));
const Schema = require(path.join(JS, "life-atlas/life-atlas-schema.js"));
const World = require(path.join(JS, "spark-home-world.js"));

const read = rel => fs.readFileSync(path.join(DOCS, rel), "utf8");
const plain = (v) => JSON.parse(JSON.stringify(v));

const SEED = Core.makeSeed({ moon: 8, patternDay: 217, kindIndex: 1, nonce: "ab12cd34" });

function sparkRecordWithDays(days) {
  let record = Core.newRecord({ seed: SEED, name: "", civilDate: "2026-11-19" });
  for (const d of days) record = Core.recordVisit(record, { patternDay: d, page: "index.html" });
  return record;
}

function temporalOn(civilDate, extra = {}) {
  return {
    instant: `${civilDate}T12:00:00.000Z`,
    start: `${civilDate}T12:00:00.000Z`,
    end: null,
    timezone: "UTC",
    boundaryMode: "midnight",
    civilDate,
    patternYear: 2026,
    moon: null,
    moonDay: null,
    patternDay: null,
    week: null,
    weekGate: null,
    outsideDay: false,
    ...extra
  };
}

function keepsakeRecord(kind, name, detail) {
  return Schema.createLifeRecord(
    Hidden.buildKeepsakeRecord(
      { kind, name, detail, where: "garden", source: "find" },
      temporalOn("2026-11-10")
    )
  );
}

const TODAY = { moon: 8, day: 22, dayOfPatternYear: 218, patternYear: 2, moonName: "Deep Mirror", isDayOutOfTime: false, isDeepTimeDay: false };

function model(overrides = {}) {
  const record = sparkRecordWithDays([210, 212, 215]);
  const companion = Core.generate(record.seed);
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

/* ------------------------------ the sky ------------------------------ */

test("the sky's phase comes from the visitor's own hour", () => {
  assert.equal(World.phaseForHour(3), "night");
  assert.equal(World.phaseForHour(6), "dawn");
  assert.equal(World.phaseForHour(12), "day");
  assert.equal(World.phaseForHour(18.5), "dusk");
  assert.equal(World.phaseForHour(22), "night");
});

test("the season is the counted year in quarters from the Year Gate", () => {
  assert.equal(World.seasonForPatternDay(1), "spring");
  assert.equal(World.seasonForPatternDay(92), "summer");
  assert.equal(World.seasonForPatternDay(218), "autumn", "Nov 20, 2026 — Pattern Day 218 — is the year's autumn");
  assert.equal(World.seasonForPatternDay(300), "winter");
  assert.equal(World.seasonForPatternDay(null), "winter", "the Day Out of Time stands at the year's end");
});

/* --------------------------- the Spark itself --------------------------- */

test("the world's Spark is the keeper's own: same seed, same name, same stage", () => {
  const record = sparkRecordWithDays([210, 212, 215]);
  const companion = Core.generate(record.seed);
  const m = model({ sparkRecord: record, companion });
  assert.equal(m.spark.name, Core.displayName(record, companion));
  assert.equal(m.spark.kindName, companion.kindName);
  assert.equal(m.spark.stageIndex, Core.stageOf(record, companion).index);
  assert.equal(m.spark.stageName, Core.stageOf(record, companion).name);
  assert.equal(m.spark.bornMoon, 8);
  assert.equal(m.spark.bornPatternDay, 217);
});

test("the home grows with the Spark's own stage ladder", () => {
  /* Stage 0 — a brand-new Spark: a hearth. */
  const young = sparkRecordWithDays([]);
  const youngCompanion = Core.generate(young.seed);
  const m0 = model({ sparkRecord: young, companion: youngCompanion, stage: Core.stageOf(young, youngCompanion) });
  assert.equal(m0.spark.stageIndex, 0);
  assert.equal(m0.home.form, "hearth");

  /* A faithful record climbs the same ladder stageOf climbs. */
  let grown = Core.newRecord({ seed: SEED, name: "", civilDate: "2026-04-17" });
  for (let d = 1; d <= 30; d++) grown = Core.recordVisit(grown, { patternDay: d, page: `p${d}.html` });
  for (let d = 1; d <= 10; d++) grown = Core.recordPractice(grown, { patternDay: d });
  const grownCompanion = Core.generate(grown.seed);
  const grownStage = Core.stageOf(grown, grownCompanion);
  const m2 = model({ sparkRecord: grown, companion: grownCompanion, stage: grownStage });
  assert.equal(m2.home.stageIndex, grownStage.index);
  assert.equal(m2.home.form, grownStage.index === 2 ? "hall" : grownStage.index === 1 ? "cottage" : "hearth");
});

test("no Spark yet: an undecorated young world, honestly empty", () => {
  const m = World.buildModel({ today: TODAY, hour: 10 });
  assert.equal(m.spark, null);
  assert.equal(m.home.form, "plot");
  assert.equal(m.path.keptDays, 0);
  assert.match(m.lines.home, /undecorated/);
  assert.match(m.lines.shelf, /Your finds will rest here/);
  assert.match(m.lines.path, /no stones yet/i);
  assert.match(m.lines.story, /no chapters walked yet/i);
});

/* ------------------------------ the shelf ------------------------------ */

test("the shelf holds exactly the hidden layer's keepsake records, with their answer cards", () => {
  const leaf = keepsakeRecord("pressed-leaf", "A pressed leaf", "A leaf kept from the Garden, holding the day it grew in.");
  const word = keepsakeRecord("word", "The word Witness", "Witness: a dated record of an observation.");
  const notAKeepsake = Schema.createLifeRecord({
    type: "event",
    subtype: "practice-session",
    title: "A practice session",
    summary: "Not a keepsake.",
    temporal: temporalOn("2026-11-01")
  });
  const gardenKeepsake = Schema.createLifeRecord(
    Garden.buildKeepsakeRecord(
      { moon: 4, anchorYear: 2026, cropId: "kale", cropName: "Kale", plantingId: "x", witnessedDays: 8 },
      temporalOn("2026-08-07")
    )
  );
  const m = model({ atlasRecords: [leaf, word, notAKeepsake, gardenKeepsake] });
  assert.equal(m.keepsakeTotal, 2, "only subtype hidden-keepsake stands on the shelf — garden keepsakes rest by the door instead");
  assert.deepEqual(m.keepsakes.map(k => k.kind).sort(), ["pressed-leaf", "word"]);
  const leafModel = m.keepsakes.find(k => k.kind === "pressed-leaf");
  assert.equal(leafModel.title, leaf.title);
  assert.equal(leafModel.summary, leaf.summary, "the answer card travels with the keepsake, whole");
});

/* ------------------------------ the garden ------------------------------ */

test("the garden ring is the garden's own fold: plantings grow where records say, bare beds stay bare", () => {
  const planting = Schema.createLifeRecord(
    Garden.buildPlantRecord(
      { moon: 4, anchorYear: 2026, cropId: "kale", cropName: "Kale", method: "sow", plantedCivilDate: "2026-07-10" },
      temporalOn("2026-07-10", { moon: 4 })
    )
  );
  const kept = ["2026-07-10", "2026-07-12", "2026-07-15", "2026-07-20", "2026-07-25", "2026-08-01"];
  const fold = Garden.foldGarden({
    records: [planting],
    keptDates: kept,
    today: { civilDate: "2026-07-20", patternYear: 2026, moon: 4, outsideDay: false },
    moonNames: []
  });
  const m = model({ gardenFold: fold });
  assert.equal(m.garden.readable, true);
  assert.equal(m.garden.beds.length, 13);
  assert.equal(m.garden.plantedBeds, 1);
  const bed4 = m.garden.beds[3];
  assert.equal(bed4.plantings.length, 1);
  assert.equal(bed4.plantings[0].cropName, "Kale");
  assert.equal(bed4.plantings[0].witnessedDays, 6, "the world's count is the fold's count — witnessed days inside the Moon");
  assert.equal(m.garden.beds[0].plantings.length, 0, "a bed with no planting record grows nothing");
});

test("an unreadable garden says so, and invents nothing", () => {
  const m = model({ gardenFold: null });
  assert.equal(m.garden.readable, false);
  assert.equal(m.garden.plantedBeds, 0);
  assert.match(m.lines.garden, /could not be read here/);
});

/* ------------------------------- the path ------------------------------- */

test("the path counts the Spark record's own kept days — no more, no fewer", () => {
  const m = model();
  assert.equal(m.path.keptDays, 3);
  assert.match(m.lines.path, /3 stones/);
  const none = World.buildModel({ today: TODAY, hour: 9 });
  assert.equal(none.path.keptDays, 0);
});

/* ------------------------------- the road ------------------------------- */

test("the road marker counts chapters the trail found AND the spine tells", () => {
  const chapters = [
    { id: "the-gate-at-first-light", n: 1, title: "The Gate at First Light" },
    { id: "a-friend-for-the-road", n: 2, title: "A Friend for the Road" },
    { id: "the-wheel", n: 3, title: "The Wheel" }
  ];
  const finds = {
    "the-gate-at-first-light": { patternDay: 200 },
    "a-friend-for-the-road": { patternDay: 205 },
    "a-chapter-not-in-the-spine": { patternDay: 206 }
  };
  const m = model({ trailFinds: finds, chapters });
  assert.equal(m.story.foundCount, 2, "a find the spine does not tell is not counted");
  assert.equal(m.story.furthest, 2);
  assert.equal(m.story.totalChapters, 3);
});

/* --------------------------- the page itself --------------------------- */

test("the companions page carries the Hearth: the stage, the readout, the words", () => {
  const html = read("companions.html");
  assert.ok(html.includes('id="spark-home"'), "the section stands on the page");
  assert.ok(html.includes('id="spark-home-stage"'), "the 3D stage has a home");
  assert.ok(html.includes('id="spark-home-readout"'), "taps speak somewhere plain");
  assert.ok(html.includes('id="spark-home-list"'), "the world in words is on the page");
  assert.ok(html.includes("spark-home-world.js"), "the world module is loaded");
  assert.ok(html.includes("spark-home-world.css"), "the world's styles are loaded");
  assert.ok(html.includes("The Hearth"), "the room carries Aaron's settled name — the Hearth, across the board (Nov 29, 2026)");
  /* the page's existing doors all keep working */
  assert.ok(html.includes('id="spark-meet"'), "the meeting still stands");
  assert.ok(html.includes('id="spark-companion"'), "the companion card still stands");
  assert.ok(html.includes('id="spark-travel"'), "their record still travels");
});

test("the world module's one sanctioned write: the carried line, and nothing else", () => {
  const src = read("assets/js/spark-home-world.js");
  /* Slice 5 amends slice 4's no-write fence by the design's own
   * word (§1.4): the first fetch of a keepsake writes ONE line
   * on the keepsake's own Atlas record, through the repository's
   * put. That is the module's only repository write — pinned by
   * count, so no second write can slip in unnamed. The carry's
   * life lines go through the inhabitant's writer door, never
   * through this module's own hand. */
  const puts = src.match(/\.put\(/g) || [];
  assert.equal(puts.length, 1, "exactly one repository write stands in the module: the carried line's");
  assert.ok(src.includes("carriedLineForRecord"), "the one write is the carried line's grammar");
  assert.ok(!/localStorage\.setItem/.test(src), "the world never writes the Spark's record or any other");
  assert.ok(!/localStorage\.removeItem/.test(src), "the world removes nothing");
  assert.ok(!/XMLHttpRequest|sendBeacon/.test(src), "nothing leaves the device through the world");
});

test("the Spark is never 'she' in the world's words", () => {
  const src = read("assets/js/spark-home-world.js");
  assert.ok(!/\bshe\b|\bher\b|\bhers\b/i.test(src), "pronoun rule: the Spark is its name, 'the Spark', or 'it'");
  const html = read("companions.html");
  const section = html.slice(html.indexOf('id="spark-home"'), html.indexOf('id="spark-travel"'));
  assert.ok(!/\bshe\b|\bher\b/i.test(section), "the section's own copy keeps the rule too");
});

/* --------------------- the Spark speaks at home --------------------- */

test("the Spark's speech at home is carried whole: the day's remark and its reactions", () => {
  const record = sparkRecordWithDays([210, 212, 215]);
  const companion = Core.generate(record.seed);
  const remark = Core.livingDayRemarkFor({ record, companion, today: TODAY, hour: 15 });
  assert.ok(remark.line.includes("Moon 8"), "the day remark speaks from the canonical cursor's own coordinate");
  const m = model({
    sparkRecord: record,
    companion,
    sparkSpeech: {
      dayLine: remark.line,
      reactions: [Core.convoLineFor({ companion, beat: "pet" }), Core.convoLineFor({ companion, beat: "poke" })]
    }
  });
  assert.equal(m.sparkSpeech.dayLine, remark.line, "the day line stands in the model, untampered");
  assert.equal(m.sparkSpeech.reactions.length, 2, "its reactions stand beside it");
  assert.ok(m.sparkSpeech.reactions.every((line) => typeof line === "string" && line.length > 0));
});

test("speech is filtered to honest strings, and a Spark-less world is silent", () => {
  const m = model({ sparkSpeech: { dayLine: 42, reactions: ["Here.", "", null, 7] } });
  assert.equal(m.sparkSpeech.dayLine, null, "a day line that is not words does not stand");
  assert.deepEqual(m.sparkSpeech.reactions, ["Here."], "only true lines are carried");
  const empty = World.buildModel({ today: TODAY, hour: 10, sparkSpeech: { dayLine: "Hello.", reactions: ["Here."] } });
  assert.equal(empty.sparkSpeech, null, "no Spark, no speech — the world does not invent a voice");
});

test("the home page offers the passport door inside the Hearth", () => {
  const html = read("companions.html");
  const section = html.slice(html.indexOf('id="spark-home"'), html.indexOf('id="spark-travel"'));
  assert.ok(section.includes('id="spark-home-passport-input"'), "the door's field stands in the Hearth");
  assert.ok(section.includes('id="spark-home-passport-go"'), "the door's button stands in the Hearth");
  assert.ok(section.includes("Tap your Spark itself and it answers"),
    "the hint tells the keeper the Spark answers a tap, and what it says first");
});

/* ── Slice 4: the home answers the journey ───────────────────
 * The road so far, the gilded stones, the fetch's standing —
 * all read from the inhabitant's derivations, passed in as the
 * journey; the model names only what the record holds. */

const RICH_JOURNEY = {
  stageName: "Bearer",
  moonsKept: 8,
  landsWalked: 6,
  routes: [{ days: [222, 223, 225], learned: true }, { days: [10, 38], learned: false }],
  tricksLearned: ["Bow", "Ripple-Bow", "Fetch the Token"],
  daysClosedTogether: 4,
  hums: [{
    episodeId: "through-the-day-door", title: "Through the Day Door", token: "the Day Door",
    land: "the Observatory", moonName: "Breath Gate",
    rootHz: 174, scale: "Freygish", motifHz: [261, 348, 522], patternDay: 224
  }],
  fetchStands: true,
  lanternStands: true,
  markedDays: [
    { pd: 210, kinds: ["kept"] },
    { pd: 215, kinds: ["token", "kept"] },
    { pd: 66, kinds: ["genesis", "practice"] }
  ]
};

test("a journey the record cannot name degrades to absence, never invention", () => {
  assert.equal(World.journeyFromInput(null), null);
  assert.equal(World.journeyFromInput("a road"), null);
  const partial = World.journeyFromInput({
    moonsKept: "three",
    hums: [{ episodeId: "ep-x" }, { episodeId: "ep-y", motifHz: [440] }],
    markedDays: [{ pd: 400, kinds: ["kept"] }, { pd: 10, kinds: ["witnessed"] }]
  });
  assert.equal(partial.moonsKept, 0, "a Moon count that is not a number is no Moon at all");
  assert.equal(partial.hums.length, 1, "a hum without its motif is no hum");
  assert.deepEqual(plain(partial.markedDays), [{ pd: 10, kinds: ["witnessed"] }], "a day outside the year marks nothing");
});

test("a rich journey fills the road line with the record's own numbers — and only them", () => {
  const m = model({ journey: RICH_JOURNEY });
  assert.match(m.lines.road, /stands Bearer/);
  assert.match(m.lines.road, /8 Moons kept/);
  assert.match(m.lines.road, /6 lands walked/);
  assert.match(m.lines.road, /2 routes shown, 1 of them .*'s own/);
  assert.match(m.lines.road, /3 tricks learned/);
  assert.match(m.lines.road, /4 days closed together/);
  assert.match(m.lines.road, /1 hum learned/);
  assert.equal(m.lines.fetch, null, "when the fetch stands learned, the book carries it — no teaching line");
  assert.deepEqual(plain(m.path.stoneDays), [210, 212, 215], "each stone keeps its day, in the record's own order");
  assert.match(m.lines.path, /1 of them is gilded/,
    "only Pattern Day 215 carries a strong mark (a token's homecoming) among the kept days — a merely kept day's stone stays plain");
  assert.match(m.lines.path, /beyond the keeping itself/);
  assert.equal(m.journey.hums.length, 1);
  assert.equal(m.journey.hums[0].token, "the Day Door");
});

test("a thin journey is honestly spare: the road says so, and the fetch is named but not offered", () => {
  const m = model({ journey: { stageName: "Spark", moonsKept: 0, landsWalked: 0, routes: [], tricksLearned: [], daysClosedTogether: 0, hums: [], fetchStands: false, lanternStands: false, markedDays: [] } });
  assert.match(m.lines.road, /just setting out/);
  assert.match(m.lines.fetch, /not yet learned\. At Bearer/);
  assert.doesNotMatch(m.lines.path, /gilded/, "no marked days, no gilding");
});

test("no journey folds, the road says so — the home does not guess", () => {
  const m = model({});
  assert.equal(m.journey, null);
  assert.match(m.lines.road, /could not be read here/);
  assert.equal(m.lines.fetch, null);
});

test("the story corner's tokens carry their hums, from the watch records", () => {
  const m = model({
    storyWatches: {
      tokens: [
        {
          episodeId: "through-the-day-door",
          line: "Through the Day Door — of the Observatory, under Breath Gate, the Day Door",
          token: "the Day Door", moonName: "Breath Gate",
          hum: { rootHz: 174, scale: "Freygish", motifHz: [261, 348, 522] },
          skill: { n: 1, name: "Read the day", state: "met" },
          watchedOn: "Pattern Day 224", metAgainYears: []
        },
        { episodeId: "ep-bare", line: "A bare watch", token: "a stone", moonName: "", hum: null, skill: null, watchedOn: "Pattern Day 100", metAgainYears: [] }
      ]
    }
  });
  assert.equal(m.storyCorner.tokens[0].hum.motifHz.length, 3);
  assert.equal(m.storyCorner.tokens[1].hum, null, "a token without a hum carries none");
});

/* --------------------- slice 5: the home's temper --------------------- */

test("slice 5 — the home's temper counts what stands in it: spare, settled, full", () => {
  assert.deepEqual(plain(World.homeFullnessFor({})), { score: 0, tier: "spare" });
  assert.deepEqual(plain(World.homeFullnessFor({ keepsakes: 2, tokens: 1, plantedBeds: 1 })), { score: 4, tier: "settled" });
  assert.deepEqual(plain(World.homeFullnessFor({ keepsakes: 3, tokens: 2, plantedBeds: 1 })), { score: 6, tier: "full" });
  const spare = model();
  assert.equal(spare.fullness.tier, "spare");
  assert.match(spare.lines.temper, /spare/);
  assert.match(spare.lines.temper, /small round near the hearth/);
  const full = model({
    atlasRecords: [keepsakeRecord("pressed-leaf", "A", "a"), keepsakeRecord("smooth-stone", "B", "b"), keepsakeRecord("word", "C", "c")],
    storyWatches: { tokens: [
      { episodeId: "ep-1", line: "One", token: "Token One", watchedOn: "2026-11-20" },
      { episodeId: "ep-2", line: "Two", token: "Token Two", watchedOn: "2026-11-21" },
      { episodeId: "ep-3", line: "Three", token: "Token Three", watchedOn: "2026-11-22" }
    ] }
  });
  assert.equal(full.fullness.tier, "full");
  assert.match(full.lines.temper, /full/);
  assert.match(full.lines.temper, /ranges the whole ground/);
});

/* --------------------- slice 5: the carried line --------------------- */

test("slice 5 — a keepsake's carried line passes through to the readout's naming", () => {
  const kept = keepsakeRecord("pressed-leaf", "Leaf", "kept flat");
  const carried = { ...kept, payload: { ...kept.payload, carriedLines: [{ text: "carried to you, 2026-11-24", civilDate: "2026-11-24", patternDay: 222 }] } };
  const plain1 = World.keepsakesFromRecords([kept]);
  assert.equal(plain1[0].carried, null, "no line on the record, no naming");
  const withLine = World.keepsakesFromRecords([carried]);
  assert.equal(withLine[0].carried, "carried to you, 2026-11-24");
  const m = model({ atlasRecords: [carried] });
  assert.equal(m.keepsakes[0].carried, "carried to you, 2026-11-24");
  const corner = World.storyCornerFromFold({ tokens: [
    { episodeId: "ep-1", line: "One", token: "Token One", watchedOn: "2026-11-20", recordId: "watch-1", carried: "carried to you, 2026-11-24" }
  ] });
  assert.equal(corner.tokens[0].recordId, "watch-1", "a token carries its watch record's id for the write path");
  assert.equal(corner.tokens[0].carried, "carried to you, 2026-11-24");
});

/* --------------------- slice 5: the carrying --------------------- */

test("slice 5 — a standing carry is normalized into the journey and named in the words", () => {
  const journey = World.journeyFromInput({
    stageName: "Bearer",
    fetchStands: true,
    carrying: { ref: "keepsake:atlas-9", title: "The Smooth Stone", civilDate: "2026-11-24" }
  });
  assert.deepEqual(plain(journey.carrying), { ref: "keepsake:atlas-9", title: "The Smooth Stone", civilDate: "2026-11-24" });
  assert.equal(World.journeyFromInput({ fetchStands: true }).carrying, null);
  assert.equal(World.journeyFromInput({ carrying: { title: "No ref" } }).carrying, null, "a carry without its ref is no carry");
  const m = model({ journey: { stageName: "Bearer", fetchStands: true, carrying: { ref: "keepsake:atlas-9", title: "The Smooth Stone", civilDate: "2026-11-24" } } });
  assert.match(m.lines.carry, /carrying The Smooth Stone/);
  assert.match(m.lines.carry, /Take it back/);
  const none = model({ journey: { stageName: "Bearer", fetchStands: true } });
  assert.equal(none.lines.carry, null, "no carry standing, no carrying line");
});

/* --------------------- the Hearth (Nov 25, 2026) ---------------------
 * Aaron's word on the live call: the Spark's residency becomes an
 * actual 3D home — goods from the shops appear there, everything
 * the Spark has appears there, and the residency gets a proposed
 * name. The name is a proposal (Aaron settles it); the goods seam
 * is keyed by category so the catalogue plugs in without rework;
 * a preview is shown, never bought; a bought good keeps its
 * marks; the doors are the site's real pages. */

test("the Hearth: one name across the board — the record's name frames the page and names its fire (Aaron, Nov 29, 2026)", () => {
  /* The model's hearth name stands — it names the fire kept
   * at the home's centre, and the model's own lines speak
   * from inside the room. The page's frame now wears the
   * same name (Aaron, Nov 29, 2026: the Hearth across the
   * board): the Whole Record rendered as a place, the game's
   * home shape, with nothing sold inside it. */
  assert.equal(World.HOME_NAME, "The Hearth");
  const m = model();
  assert.equal(m.homeName, "The Hearth");
  assert.match(m.lines.home, /The Hearth/);
  const html = read("companions.html");
  const section = html.slice(html.indexOf('id="spark-home"'), html.indexOf('id="spark-travel"'));
  assert.ok(section.includes("The Hearth — where your Spark lives"), "the surface wears the record's own name, as the game's home does");
  assert.ok(section.includes("Nothing is sold inside the home"), "the home is a home, not a shop");
  assert.ok(section.includes('id="spark-home-doors"'), "the doors stand in the section");
});

test("the Hearth: goods arrive by category, each with its slot — the catalogue's seam", () => {
  assert.equal(World.goodsCategoryFor("worn"), "worn");
  assert.equal(World.goodsCategoryFor("trail"), "aura-trail", "aliases fold into the family's own key");
  assert.equal(World.goodsCategoryFor("theme"), "home-theme");
  assert.equal(World.goodsCategoryFor("not-a-family"), null, "an unknown category is no slot");
  const bench = World.goodFromInput({ name: "The Keeper's Bench", shelf: "world", band: "Keeper · $7" });
  assert.equal(bench.category, "home-furnishing", "the stall list's world shelf stands in the room as furnishing");
  const scarf = World.goodFromInput({ name: "The Kind Scarf", shelf: "spark" });
  assert.equal(scarf.category, "worn", "the stall list's Spark shelf rides on the Spark");
  assert.equal(World.goodFromInput({ name: "A mystery" }), null, "no category and no shelf: the home guesses nothing");
  assert.equal(World.goodFromInput({ category: "worn" }), null, "no name: no good");
});

test("the Hearth: owned goods stand in the room with their marks; previews never pretend", () => {
  const m = model({
    goods: [
      { id: "kind-scarf", name: "The Kind Scarf", category: "worn", status: "owned" },
      { id: "sevenfold-trail", name: "The Sevenfold Trail", category: "aura-trail", status: "earned" },
      { id: "clearing-lamp", name: "The Clearing Lamp", category: "home-furnishing", status: "preview", band: "Keeper · $7" }
    ]
  });
  assert.equal(m.goods.owned.length, 2);
  assert.equal(m.goods.owned[0].purchased, true, "an owned good is a purchased good unless its entry says otherwise");
  assert.equal(m.goods.owned[1].purchased, false, "an earned good is never dressed as bought");
  assert.equal(m.goods.catalogue.length, 1);
  assert.equal(m.goods.catalogue[0].status, "preview");
  assert.match(m.lines.goods, /The Kind Scarf/);
  assert.match(m.lines.goods, /purchased/);
  assert.match(m.lines.catalogue, /visiting The Hearth/);
  assert.match(m.lines.catalogue, /shown, not bought/);
  assert.match(m.lines.catalogue, /till is dark/);
});

test("the Hearth: a home with no goods says so, and goods never inflate the temper", () => {
  const bare = model();
  assert.match(bare.lines.goods, /No shop goods stand in The Hearth yet/);
  const withGoods = model({
    goods: [
      { name: "A", category: "worn", status: "owned" },
      { name: "B", category: "carried", status: "owned" },
      { name: "C", category: "home-furnishing", status: "owned" },
      { name: "D", category: "home-theme", status: "owned" },
      { name: "E", category: "keepsake-shelf", status: "owned" },
      { name: "F", category: "voice-sound", status: "owned" }
    ]
  });
  assert.equal(withGoods.fullness.tier, bare.fullness.tier,
    "the temper counts the record's lived things — shelf, story corner, garden — never the shop");
});

test("the Hearth: guest hums are kept only with a motif, and named at their plate", () => {
  const hums = World.guestHumsFromInput([
    { from: "Nori", motifHz: [261, 348, 522] },
    { from: "A hum with no motif" },
    { motifHz: [440] },
    "not a hum"
  ]);
  assert.equal(hums.length, 2);
  assert.equal(hums[0].from, "Nori");
  assert.equal(hums[1].from, "a visiting Spark", "an unnamed greeting is kept humbly, never invented a name");
  const m = model({ guestHums: [{ from: "Nori", motifHz: [261, 348] }] });
  assert.match(m.lines.guestHums, /Guest hums kept here/);
  const none = model();
  assert.match(none.lines.guestHums, /none kept yet/);
});

test("the Hearth: the doors are the site's real pages", () => {
  const hrefs = World.DOORS.map(d => d.href);
  for (const page of ["living-time-sphere.html", "index.html", "garden.html", "episodes.html", "shop.html", "downloads.html"]) {
    assert.ok(hrefs.includes(page), `a door stands for ${page}`);
    assert.ok(fs.existsSync(path.join(DOCS, page)), `${page} is a real page on the site`);
  }
  const m = model();
  assert.match(m.lines.doors, /the site's real pages/);
  assert.match(m.lines.doors, /walks you to the door/);
});

test("the Hearth: the flame wrap is carried as the core's data, never re-derived", () => {
  const wrap = { count: 9, breath: 4.2, opacity: 0.9, licks: [{ angle: 0.5, height: 12, width: 4, color: "accent" }, { angle: 1.2, height: 9, width: 5, color: "sideways" }] };
  const m = model({ flameWrap: wrap });
  assert.equal(m.spark.wrap.count, 2, "the wrap stands as handed in — its licks, counted");
  assert.equal(m.spark.wrap.licks[0].color, "accent");
  assert.equal(m.spark.wrap.licks[1].color, "glow", "a lick colour that is not the family's falls back to glow");
  const bare = model({ flameWrap: null });
  assert.equal(bare.spark.wrap, null, "a keeper who lifted the wrap off hands in nothing, and the Spark stands as born");
  const noSpark = World.buildModel({ today: TODAY, hour: 10, flameWrap: wrap });
  assert.equal(noSpark.spark, null, "no Spark, no wrap — the ember wears nothing");
});

test("the Hearth: the scene is a room — hearth, window sky, doors, resident round, frame budget", () => {
  const src = read("assets/js/spark-home-world.js");
  assert.ok(src.includes("home-fire"), "the hearth's fire stands in the scene");
  assert.ok(src.includes("windowGroup"), "the round window stands in the room");
  assert.ok(src.includes("doorPositions"), "the doors stand in the room, at named places");
  assert.ok(src.includes("residentModeAt"), "the Spark resides: rest, roam, play");
  assert.ok(src.includes("REST_AT") && src.includes("PLAY_AT"), "a resting place and a play place stand in the room");
  assert.ok(src.includes("previewGood"), "catalogue goods can be tried in the room");
  assert.ok(src.includes("brassTag"), "a purchased good carries its brass tag in the scene");
  assert.ok(src.includes("flame-wrap"), "the flame wrap stands in the 3D body");
  assert.ok(src.includes("30 fps"), "the frame budget is stated in the scene's own words");
  assert.ok(!src.includes("CircleGeometry(17, 40)"), "the old outdoor ground is gone — this is a room now");
});

test("colour: the palette's space-separated hsl parses to the colour itself — never white (the white-glow fix, Nov 29, 2026)", () => {
  /* Phase A proof: the companion core speaks its palette as
   * "hsl(206 78% 62%)"; the vendored THREE r167 reads that
   * string as #ffffff and the comma form as #53a8ea — so the
   * Spark stood in its home as a featureless white glow while
   * every readout named it truly. colorHexFor parses the hsl
   * in the pure half; these pins hold the exact hex THREE
   * itself produces for the comma form. */
  assert.equal(World.colorHexFor("hsl(206 78% 62%)", 0), 0x53a8ea, "the space form parses to the true colour");
  assert.equal(World.colorHexFor("hsl(206, 78%, 62%)", 0), 0x53a8ea, "the comma form parses the same");
  assert.equal(World.colorHexFor("hsl(270 72% 65%)", 0), 0xa665e6, "an accent parses true");
  assert.equal(World.colorHexFor("#e8a34c", 0), 0xe8a34c, "a hex string passes through");
  assert.equal(World.colorHexFor(0xd8a03c, 0), 0xd8a03c, "a hex number passes through");
  assert.equal(World.colorHexFor("not a colour", 0xd8a03c), 0xd8a03c, "the unreadable takes the fallback");
  assert.equal(World.colorHexFor(null, 0xd8a03c), 0xd8a03c, "nothing takes the fallback");
  const src = read("assets/js/spark-home-world.js");
  assert.ok(!/new THREE\.Color\(pal\./.test(src), "no raw palette string reaches THREE.Color in the Spark's build");
  assert.ok(!/new THREE\.Color\(model\.spark\.palette/.test(src), "the goods' kind tint parses through colorHexFor too");
  assert.ok(!/new THREE\.Color\(bannerColor\)/.test(src), "the banner parses through colorHexFor too");
});

/* ---------------- the living home pieces (record 365) ----------------
 * The goods worth pass deepened four Heirloom home pieces' copy
 * into behaviours; the behaviours are built, and their decisions
 * live in the pure half, pinned here: the Hearth Ring's flame,
 * the Resting Hammock's quiet-hours rest, the Stepping Bridge's
 * crossing, the Vine Pergola's shade and blossom. */

test("living pieces: exactly the four flagged Heirlooms are living, and all four stand in the catalogue as home pieces", () => {
  assert.deepEqual([...World.LIVING_HOME_IDS].sort(), [
    "the-hearth-ring", "the-resting-hammock", "the-stepping-bridge", "the-vine-pergola"
  ]);
  for (const id of World.LIVING_HOME_IDS) assert.ok(World.isLivingHomeGood(id), id);
  assert.ok(!World.isLivingHomeGood("the-keepers-bench"), "an ordinary furnishing is not a living piece");
  assert.ok(!World.isLivingHomeGood(""), "no id, no behaviour");
  const data = JSON.parse(fs.readFileSync(path.join(DOCS, "assets/data/spark-goods.json"), "utf8"));
  for (const id of World.LIVING_HOME_IDS) {
    const item = data.items.find((i) => i.id === id);
    assert.ok(item, id + " is in the catalogue");
    assert.equal(item.category, "home", id + " is a home piece");
  }
});

test("living pieces: the Hearth Ring's flame brightens near, banks away, and rises at day-open", () => {
  assert.equal(World.hearthRingFlame({ distance: 1, phase: "day" }).level, 1, "beside the Spark, fully risen");
  const far = World.hearthRingFlame({ distance: 9, phase: "day" });
  assert.ok(far.level < 0.35 && far.ember, "away from the Spark, banked to embers");
  const dawn = World.hearthRingFlame({ distance: 9, phase: "dawn" });
  assert.ok(dawn.level >= 0.85, "at day-open the flame rises whether the Spark stands near or not");
  const mid = World.hearthRingFlame({ distance: 4.6, phase: "night" });
  assert.ok(mid.level > far.level && mid.level < 1, "between, the level follows the distance");
});

test("living pieces: the hammock is rested in at the quiet hours only, and its sway slows as the Spark settles", () => {
  assert.ok(World.hammockRestAt({ phase: "night", mode: "rest" }), "night + rest: the hammock is used");
  assert.ok(!World.hammockRestAt({ phase: "day", mode: "rest" }), "by day the rest is taken on the rug");
  assert.ok(!World.hammockRestAt({ phase: "night", mode: "roam" }), "a roaming Spark is not resting");
  assert.equal(World.hammockSway({ settledSeconds: 0 }), 1, "freshly settled: full sway");
  assert.ok(World.hammockSway({ settledSeconds: 7 }) < 0.6, "half-settled: the sway has eased");
  assert.equal(World.hammockSway({ settledSeconds: 60 }), 0.12, "long settled: near-still, never frozen at zero");
});

test("living pieces: the pergola's shade tracks the light, and its blossom stands only in the keeper's own Moon", () => {
  const day = World.pergolaState({ phase: "day", todayMoon: 3, birthMoon: 8 });
  const night = World.pergolaState({ phase: "night", todayMoon: 3, birthMoon: 8 });
  assert.ok(day.shade > night.shade, "the shade is strongest under the day's light");
  assert.ok(World.pergolaState({ phase: "dusk", todayMoon: 3, birthMoon: 8 }).lean
    > World.pergolaState({ phase: "dawn", todayMoon: 3, birthMoon: 8 }).lean,
    "the shadow leans from dawn to dusk");
  assert.ok(World.pergolaState({ phase: "day", todayMoon: 8, birthMoon: 8 }).blossom,
    "today's Moon is the birth Moon: blossom");
  assert.ok(!day.blossom, "another Moon: no blossom");
  assert.ok(!World.pergolaState({ phase: "day", todayMoon: null, birthMoon: 8 }).blossom,
    "an unknown Moon claims no blossom");
});

test("living pieces: a crossing is an edge — one ring per crossing, never a stream", () => {
  const point = { x: 0, z: 0 };
  assert.ok(World.crossingAt({ prev: { x: 3, z: 0 }, now: { x: 0.5, z: 0 }, point, radius: 0.95 }),
    "stepping in is a crossing");
  assert.ok(!World.crossingAt({ prev: { x: 0.5, z: 0 }, now: { x: 0.2, z: 0 }, point, radius: 0.95 }),
    "moving about inside is not another crossing");
  assert.ok(!World.crossingAt({ prev: { x: 0.5, z: 0 }, now: { x: 3, z: 0 }, point, radius: 0.95 }),
    "stepping out is not a crossing");
  assert.ok(!World.crossingAt({ prev: null, now: { x: 0.2, z: 0 }, point, radius: 0.95 }),
    "no previous step, no crossing — a first frame never rings");
});

test("living pieces: the scene carries the behaviours — bespoke shapes, the bridge on the round, the bell, and the measuring hook", () => {
  const src = fs.readFileSync(path.join(JS, "spark-home-world.js"), "utf8");
  assert.ok(src.includes("buildLivingPiece"), "the four pieces get their own shapes");
  assert.ok(src.includes("updateLivingPieces"), "the tick animates the pieces from the pure decisions");
  assert.ok(src.includes("wanderSpec.cx + Math.cos(ba) * wanderSpec.rx"),
    "the bridge stands on the Spark's wander ellipse, so its walks cross it");
  assert.ok(src.includes("soundMotifHz([1318.5])"),
    "a crossing rings one soft rail-bell note through the room's own sound discipline");
  assert.ok(src.includes("livingState()"), "the scene reports the pieces' state for measuring");
  assert.ok(src.includes('getObjectByName("ring-flame")'), "the ring's flame is a named, movable part");
  assert.ok(src.includes('getObjectByName("pergola-blossom")'), "the pergola's blossom is a named, shown part");
});
