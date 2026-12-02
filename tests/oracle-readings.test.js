"use strict";

/*
 * The Oracle's memory (Dec 1, 2026 rework): the kept readings
 * log, the Fivefold Reading, the Spark's readings territory,
 * and the Update Gate line.
 *
 * Aaron: "The Spark should remember it, so the Sphere should
 * remember it too." Pinned here:
 *   - the log is additions only, in shape: it exposes no erase,
 *     edit, or clear road at all;
 *   - a kept reading carries the day's real Pattern coordinate
 *     (Aaron's fixtures: Jul 17, 2026 is Moon 4, Day 8, Pattern
 *     Day 92; Jul 19, 2026 is Pattern Day 94);
 *   - the Fivefold factors are computed from real inputs, and a
 *     factor with no real input says so instead of filling in;
 *   - recurrences are counted observations, never verdicts;
 *   - THE UPDATE GATE LINE: a fixture Whole Record round-trips
 *     byte-identically with a full readings log standing beside
 *     it, and a keeper with no readings has nothing written.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const Readings = require(path.join(root, "docs/assets/js/oracle/oracle-readings.js"));
const Fivefold = require(path.join(root, "docs/assets/js/oracle/oracle-fivefold.js"));
const Observations = require(path.join(root, "docs/assets/js/spark-observations.js"));
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map
  };
}

/* The engine, loaded the way the determinism suite loads it. */
const engineScripts = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js",
  "docs/assets/js/oracle/oracle-version.js",
  "docs/assets/js/oracle/oracle-data.js",
  "docs/assets/js/oracle/oracle-name-code.js",
  "docs/assets/js/oracle/oracle-aspects.js",
  "docs/assets/js/oracle/oracle-signature.js",
  "docs/assets/js/oracle/oracle-reading.js",
  "docs/assets/js/oracle/oracle-compatibility.js",
  "docs/assets/js/oracle/oracle-storage.js",
  "docs/assets/js/oracle/oracle-engine.js"
];

function engineRun(overrides = {}) {
  const context = { Date, Intl, URL, URLSearchParams };
  context.globalThis = context;
  context.window = context;
  engineScripts.forEach((s) => vm.runInNewContext(read(s), context));
  return context.GenesisOracleEngine.run({
    name: "Aaron-Paul O'Neil",
    birthDate: "2026-07-17",
    birthTime: "07:12",
    timeZone: "UTC",
    boundaryMode: "midnight",
    sunsetTime: "18:00",
    currentDate: "2026-07-19T12:00:00Z",
    ...overrides
  });
}

/* ── the log's shape ──────────────────────────────────────── */

test("the readings log exposes no erase, edit, or clear road", () => {
  for (const name of ["erase", "delete", "remove", "clear", "edit", "update", "setLog", "writeLog"]) {
    assert.equal(typeof Readings[name], "undefined", `no ${name} road exists`);
  }
  const src = read("docs/assets/js/oracle/oracle-readings.js");
  assert.ok(!/removeItem/.test(src), "the module never removes storage");
});

test("a reading with no headline is no reading; a Day Out of Time reading still stands", () => {
  assert.equal(Readings.normalizeEntry({ headline: "  " }), null);
  assert.equal(Readings.normalizeEntry(null), null);
  const outside = Readings.normalizeEntry({
    headline: "Daily Mirror · a day outside the count",
    civilDate: "2027-04-16",
    patternYear: 1,
    patternDay: null,
    moon: null,
    moonDay: null,
    intercalary: true
  });
  assert.ok(outside);
  assert.equal(outside.intercalary, true);
  assert.equal(outside.patternDay, null);
});

test("keeping appends, additions only: what stands is never rewritten", () => {
  const storage = fakeStorage();
  const a = Readings.appendReading(storage, { headline: "First", civilDate: "2026-07-19", patternDay: 94, patternYear: 1 });
  const before = storage.getItem(Readings.LOG_KEY);
  const b = Readings.appendReading(storage, { headline: "Second", civilDate: "2026-07-20", patternDay: 95, patternYear: 1 });
  const log = Readings.readLog(storage);
  assert.equal(log.length, 2);
  assert.equal(log[0].headline, "First");
  assert.equal(log[1].headline, "Second");
  assert.ok(a && b);
  assert.ok(storage.getItem(Readings.LOG_KEY).startsWith(before.slice(0, -1)), "the first entry's bytes stand untouched at the head of the log");
});

/* ── entries built from the engine's own output ───────────── */

test("a kept mirror reading carries today's real coordinate (Pattern Day 94)", () => {
  const result = engineRun();
  const entry = Readings.buildEntry({ result, kind: "mirror", intention: "Keep it simple.", now: new Date("2026-07-19T15:00:00Z") });
  assert.ok(entry);
  assert.equal(entry.kind, "mirror");
  assert.equal(entry.moon, 4);
  assert.equal(entry.moonDay, 10);
  assert.equal(entry.patternDay, 94);
  assert.equal(entry.patternYear, 1);
  assert.equal(entry.civilDate, "2026-07-19");
  assert.equal(entry.intention, "Keep it simple.");
  assert.equal(entry.birthMoon, 4);
  assert.equal(entry.birthDay, 8);
});

test("a kept birth reading carries the birth coordinate (Aaron's fixture: Moon 4, Day 8, Pattern Day 92)", () => {
  const result = engineRun();
  const entry = Readings.buildEntry({ result, kind: "birth", intention: "", now: new Date("2026-07-19T15:00:00Z") });
  assert.ok(entry);
  assert.equal(entry.kind, "birth");
  assert.equal(entry.moon, 4);
  assert.equal(entry.moonDay, 8);
  assert.equal(entry.patternDay, 92);
  assert.equal(entry.intention, null);
});

/* ── recurrences and the same day in other years ──────────── */

test("recurrences are counted observations; a single standing is never dressed as one", () => {
  const entries = [
    Readings.normalizeEntry({ headline: "A", kind: "mirror", toneToday: 7, moon: 4, moonDay: 10, patternDay: 94, patternYear: 1 }),
    Readings.normalizeEntry({ headline: "B", kind: "mirror", toneToday: 7, moon: 4, moonDay: 11, patternDay: 95, patternYear: 1 }),
    Readings.normalizeEntry({ headline: "C", kind: "mirror", toneToday: 3, moon: 5, moonDay: 1, patternDay: 94, patternYear: 2 })
  ];
  const rec = Readings.recurrences(entries);
  const tone = rec.find((r) => r.kind === "tone");
  assert.ok(tone && tone.count === 2);
  assert.match(tone.text, /Tone 7 has stood in 2 of your kept readings/);
  const pd = rec.find((r) => r.kind === "pattern-day");
  assert.ok(pd && /2 different years/.test(pd.text));
  assert.deepEqual(Readings.recurrences([entries[0]]), []);
  const other = Readings.sameDayOtherYears(entries, entries[0]);
  assert.equal(other.length, 0, "same Moon and day, same year is not an other year");
  const cross = Readings.normalizeEntry({ headline: "D", kind: "mirror", moon: 4, moonDay: 10, patternDay: 94, patternYear: 2 });
  assert.equal(Readings.sameDayOtherYears([...entries, cross], entries[0]).length, 1);
});

/* ── the Fivefold Reading ─────────────────────────────────── */

test("fivefold: every factor is grounded, and Memory counts the keeper's own record", () => {
  const result = engineRun();
  const signs = [{ words: "444", moon: 4, moonDay: 10, patternYear: 0, patternDay: 94 }];
  const readings = [
    Readings.normalizeEntry({ headline: "Earlier", kind: "mirror", moon: 4, moonDay: 10, patternDay: 94, patternYear: 0, toneToday: 5 })
  ];
  const five = Fivefold.compose({ result, readings, signs, intention: "Build the bench.", telling: "The day's own telling." });
  assert.equal(five.factors.length, 5);
  const byId = Object.fromEntries(five.factors.map((f) => [f.id, f]));
  assert.match(byId.energy.line, /Tone \d+/);
  assert.match(byId.information.line, /Moon 4/);
  assert.match(byId.information.line, /Pattern Day 94/);
  assert.equal(byId.information.depth, "The day's own telling.");
  assert.match(byId.intention.line, /Build the bench\./);
  assert.match(byId.memory.line, /kept 1 reading/);
  assert.match(byId.memory.line, /1 sign stands on this same Moon and day/);
  assert.match(byId.memory.line, /1 earlier reading stands on this same Moon and day/);
  assert.match(byId.flow.line, /2 days forward around the ring/);
});

test("fivefold: no intention and an empty record are said plainly, never filled in", () => {
  const result = engineRun();
  const five = Fivefold.compose({ result, readings: [], signs: [], intention: "", telling: "" });
  const byId = Object.fromEntries(five.factors.map((f) => [f.id, f]));
  assert.match(byId.intention.line, /No intention is named/);
  assert.match(byId.memory.line, /Your record is young/);
  for (const f of five.factors) assert.ok(f.line.length > 20, `${f.id} speaks in full sentences`);
});

/* ── the Spark remembers ──────────────────────────────────── */

test("the Spark answers about kept readings from the lens, and honestly when there are none", () => {
  const empty = Observations.answer("what readings have I kept?", { signs: [], readings: [], sealedDays: [] });
  assert.ok(empty && empty.kind === "readings");
  assert.match(empty.text, /No Oracle readings stand/);
  const lens = {
    signs: [],
    sealedDays: [],
    readings: [
      { headline: "Daily Mirror · Deep Mirror · Day 10 · Tone 5", kind: "mirror", moon: 4, moonDay: 10, moonName: "Deep Mirror", patternDay: 94, patternYear: 1, toneToday: 5, intercalary: false },
      { headline: "Daily Mirror · Stone Witness · Day 3 · Tone 5", kind: "mirror", moon: 5, moonDay: 3, moonName: null, patternDay: 115, patternYear: 1, toneToday: 5, intercalary: false }
    ]
  };
  const ans = Observations.answer("what readings have I kept?", lens);
  assert.ok(ans && ans.kind === "readings");
  assert.match(ans.text, /Daily Mirror · Deep Mirror/);
  assert.match(ans.text, /Tone 5 has stood in 2 of them/);
  assert.match(ans.text, /observation, not a verdict/);
});

/* ── the Update Gate line ─────────────────────────────────── */

const SELOR_WHOLE =
  "SPK1-8-217-1-IUEBK69Z-SELOR-8I" +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";

test("UPDATE GATE: a Whole Record round-trips byte-identically with a full readings log standing beside it", () => {
  const storage = fakeStorage();
  storage.setItem("sof.spark.whole.v1", SELOR_WHOLE);
  for (let i = 0; i < 5; i++) {
    Readings.appendReading(storage, {
      headline: `Kept ${i}`, kind: "mirror", civilDate: "2026-07-19",
      patternYear: 1, patternDay: 94, moon: 4, moonDay: 10, toneToday: 5
    });
  }
  assert.equal(Readings.readLog(storage).length, 5);
  assert.equal(storage.getItem("sof.spark.whole.v1"), SELOR_WHOLE, "the passport string is untouched by the log");
  assert.equal(Whole.compose(Whole.parse(SELOR_WHOLE, Core), Core), SELOR_WHOLE, "the Whole Record comes out identical");
});

test("a keeper with no readings has nothing written: no log key stands until a reading is kept", () => {
  const storage = fakeStorage();
  assert.deepEqual(Readings.readLog(storage), []);
  assert.equal(storage.getItem(Readings.LOG_KEY), null);
  assert.equal(Readings.summarize([]).count, 0);
});

/* ── the page wiring ──────────────────────────────────────── */

test("the Oracle page loads the memory modules and carries the keeping seats", () => {
  const html = read("docs/genesis-oracle.html");
  assert.match(html, /oracle-readings\.js/);
  assert.match(html, /oracle-fivefold\.js/);
  assert.match(html, /id="fivefoldReading"/);
  assert.match(html, /id="oracleIntention"/);
  assert.match(html, /id="keepMirrorReading"/);
  assert.match(html, /id="keepBirthReading"/);
  assert.match(html, /id="keptReadings"/);
  const page = read("docs/assets/js/genesis-oracle.js");
  assert.match(page, /GenesisOracleReadings/);
  assert.match(page, /GenesisOracleFivefold/);
});
