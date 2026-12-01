"use strict";

/*
 * The acting Spark, Slice 1 (Aaron, Nov 30, 2026, 23:10 PST:
 * "I should be able to talk to it. And it should be able to
 * add stuff to the sphere. The calendar. And basically do
 * anything from any screen.").
 *
 * The Spark gains hands — additions only — through the
 * record's standing write paths:
 *   - a sign by sentence lands in the sign log's mirror
 *     (sof.signs.v1, the SignsLog shape), stamped with
 *     today's Pattern coordinate by the canonical calendar
 *     at local midnight through the standing temporal
 *     stamp — and the Sphere's own sign layer, run whole,
 *     stands its mark and shows its words in the day room;
 *   - a day note by sentence lands through the day-notes
 *     path (the panel's own builder, the Life Atlas
 *     repository) and the day's read finds it;
 *   - erase verbs are refused in words, ambiguity asks
 *     instead of writing, and no record means no pretended
 *     keeping.
 *
 * Fixtures are Aaron's: Nov 30, 2026 = Moon 9 · Day 4 ·
 * Pattern Day 228; the PD 227 "444" entry is his first sign
 * (Nov 29, 2026), seeded here as the standing entry a new
 * sign must join without disturbing.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");
const read = (rel) => fs.readFileSync(path.join(DOCS, rel), "utf8");

/* The real canonical converter, loaded in the site's own order. */
require(path.join(JS, "calendar/pattern-calendar-version.js"));
require(path.join(JS, "calendar/pattern-calendar-data.js"));
require(path.join(JS, "calendar/pattern-calendar-format.js"));
require(path.join(JS, "calendar/pattern-calendar-boundary.js"));
require(path.join(JS, "calendar/pattern-calendar.js"));

const RecordHelpers = require(path.join(JS, "life-atlas/record-helpers.js"));
const Repository = require(path.join(JS, "life-atlas/life-atlas-repository.js"));
const DayNotes = require(path.join(JS, "day-notes.js"));
const Acting = require(path.join(JS, "spark-acting.js"));
const Observations = require(path.join(JS, "spark-observations.js"));

const ENV = {
  calendar: globalThis.PatternCalendar,
  timeZone: "UTC",
  boundaryMode: "midnight"
};
const NOW = new Date("2026-11-30T20:00:00Z");

function conversionFor(isoDate) {
  return DayNotes.conversionForInstant(new Date(`${isoDate}T12:00:00Z`), ENV);
}

function fakeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map
  };
}

const FIRST_SIGN = {
  id: "sign-first",
  civilDate: "2026-11-29",
  patternYear: 2026,
  patternDay: 227,
  moon: 9,
  moonDay: 3,
  moonName: "Return Path",
  intercalary: false,
  words: "444",
  at: "2026-11-29T12:00:00.000Z"
};

/* The acting environment for today (Nov 30, 2026), wired to
 * the real standing roads: the mirror in fake storage, the
 * note road through the panel's own builder into a real
 * in-memory Life Atlas repository. */
function makeEnv({ storage, repository, hasRecord = true, isoDate = "2026-11-30" } = {}) {
  const conversion = conversionFor(isoDate);
  const stamp = RecordHelpers.temporalFromConversion(conversion);
  return {
    hasRecord,
    todayStamp: () => ({
      stamp,
      moonName: conversion.moonName || null,
      intercalary: !!(conversion.isDayOutOfTime || conversion.isDeepTimeDay)
    }),
    storage,
    now: NOW,
    saveNote: async (text) => {
      const record = DayNotes.buildNoteRecord({
        text,
        conversion,
        instant: NOW
      });
      if (!record) return false;
      await repository.put(record);
      return true;
    }
  };
}

/* ── intent: the accepted patterns, and the unclaimed rest ── */

test("acting intent: the sign patterns, verbatim", () => {
  assert.deepEqual(Acting.intentOf("note this sign: 333"), { kind: "sign", words: "333" });
  assert.deepEqual(Acting.intentOf("log a synchronicity — a hawk over the field"),
    { kind: "sign", words: "a hawk over the field" });
  assert.deepEqual(Acting.intentOf("record the coincidence: the same song, twice"),
    { kind: "sign", words: "the same song, twice" });
  assert.deepEqual(Acting.intentOf("note a sign, 444"), { kind: "sign", words: "444" });
  assert.deepEqual(Acting.intentOf("please note this sign: 333"), { kind: "sign", words: "333" });
  assert.deepEqual(Acting.intentOf("mark this sign — “the lights went out twice”"),
    { kind: "sign", words: "the lights went out twice" });
});

test("acting intent: the note patterns, verbatim", () => {
  assert.deepEqual(Acting.intentOf("add to today: the gate was open"),
    { kind: "note", text: "the gate was open" });
  assert.deepEqual(Acting.intentOf("note for today: called Irene about the goats"),
    { kind: "note", text: "called Irene about the goats" });
  assert.deepEqual(Acting.intentOf("add a note: first frost on the field"),
    { kind: "note", text: "first frost on the field" });
  assert.deepEqual(Acting.intentOf("note down: the well pump cycled at dawn"),
    { kind: "note", text: "the well pump cycled at dawn" });
});

test("acting intent: questions and other sentences are not claimed", () => {
  assert.equal(Acting.intentOf("what signs have I seen"), null);
  assert.equal(Acting.intentOf("have I seen 444 again"), null);
  assert.equal(Acting.intentOf("where is the sphere"), null);
  assert.equal(Acting.intentOf("note this"), null);
  assert.equal(Acting.intentOf("what should I note today"), null);
  assert.equal(Acting.intentOf(""), null);
});

test("acting intent: a negation is not an instruction to write", () => {
  assert.equal(Acting.intentOf("don't note this sign: 333"), null);
  assert.equal(Acting.intentOf("never log a sign like that"), null);
});

/* ── the sign write, and every reader seeing it ───────────── */

test("acting sign: the write lands in the mirror, in the SignsLog shape, stamped with today", async () => {
  const storage = fakeStorage({ [Acting.MIRROR_KEY]: JSON.stringify([FIRST_SIGN]) });
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });

  const a = await Acting.act("note this sign: 33363", env);
  assert.equal(a.kind, "acting-sign");
  assert.equal(a.wrote, "sign");
  assert.match(a.text, /Noted on Moon 9, Day 4 — Pattern Day 228/);
  assert.match(a.text, /“33363”/);

  const list = JSON.parse(storage.getItem(Acting.MIRROR_KEY));
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], FIRST_SIGN, "the standing entry is preserved whole");
  const entry = list[1];
  assert.deepEqual(
    Object.keys(entry).sort(),
    ["at", "civilDate", "id", "intercalary", "moon", "moonDay", "moonName", "patternDay", "patternYear", "words"]
  );
  assert.equal(entry.words, "33363");
  assert.equal(entry.civilDate, "2026-11-30");
  assert.equal(entry.patternYear, 2026);
  assert.equal(entry.patternDay, 228);
  assert.equal(entry.moon, 9);
  assert.equal(entry.moonDay, 4);
  assert.equal(entry.moonName, conversionFor("2026-11-30").moonName);
  assert.equal(entry.intercalary, false);
  assert.equal(entry.at, NOW.toISOString());
});

/* The Sphere's own sign layer, run whole in a stubbed page:
 * the mark stands on the written day, and the day room
 * shows the sign's words. */
function runMarkers(storage, coordinate) {
  class FakeEl {
    constructor(tag) {
      this.tagName = tag;
      this.children = [];
      this.style = {};
      this.dataset = {};
      this.className = "";
      this.hidden = false;
      this.isConnected = true;
      this._text = "";
      this.parentElement = null;
      this._closest = null;
    }
    setAttribute() {}
    getAttribute() { return null; }
    appendChild(child) { child.parentElement = this; this.children.push(child); return child; }
    remove() {}
    closest() { return this._closest; }
    set textContent(v) { this._text = String(v); if (v === "") this.children = []; }
    get textContent() { return this._text + this.children.map((c) => c.textContent).join(""); }
  }
  const wrap = new FakeEl("div");
  const heading = new FakeEl("p");
  const section = new FakeEl("section");
  heading._closest = section;
  const documentStub = {
    readyState: "complete",
    hidden: false,
    documentElement: { classList: { contains: () => false } },
    querySelector: (sel) => (sel === ".sphere-canvas-wrap" ? wrap : null),
    querySelectorAll: () => [],
    getElementById: (id) => (id === "sphere-day-desk-heading" ? heading : null),
    createElement: (tag) => new FakeEl(tag),
    addEventListener: () => {}
  };
  const context = {
    console,
    localStorage: storage,
    document: documentStub,
    SOFCurrentTemporalCoordinate: coordinate,
    requestAnimationFrame: () => {},
    addEventListener: () => {},
    MutationObserver: class { observe() {} disconnect() {} }
  };
  context.window = context;
  vm.createContext(context);
  vm.runInContext(read("assets/js/sphere-sign-markers.js"), context, { filename: "sphere-sign-markers.js" });
  return { wrap, section };
}

test("acting sign: the Sphere's sign read sees the Spark's write — mark and day room", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });
  await Acting.act("note this sign: 33363", env);

  const coordinate = {
    remnant13Moons: { patternYear: 2026, patternDay: 228, moon: 9, moonDay: 4 },
    civilDate: "2026-11-30",
    gregorian: { isoDate: "2026-11-30" }
  };
  const { wrap, section } = runMarkers(storage, coordinate);

  const layer = wrap.children.find((el) => el.className === "sphere-sign-marks");
  assert.ok(layer, "the sign layer stands in the canvas wrap");
  const marks = layer.children.filter((el) => el.className === "sphere-sign-mark");
  assert.equal(marks.length, 1);
  assert.equal(marks[0].dataset.patternDay, "228");

  const room = section.children.find((el) => el.className === "sphere-sign-room");
  assert.ok(room, "the day room block stands");
  assert.equal(room.hidden, false);
  assert.match(room.textContent, /33363/);
  assert.match(room.textContent, /A sign noted on this day/);
});

test("acting sign: the Spark reads its own write back through the observations lens", async () => {
  const storage = fakeStorage({ [Acting.MIRROR_KEY]: JSON.stringify([FIRST_SIGN]) });
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });
  await Acting.act("note this sign: 33363", env);

  /* The lens build, exactly as spark-intro's buildLens reads
   * the mirror: words a string, patternDay a number. */
  const rawSigns = JSON.parse(storage.getItem(Acting.MIRROR_KEY) || "[]");
  const signs = rawSigns.filter((s) => s && typeof s.words === "string" && typeof s.patternDay === "number");
  const lens = {
    today: { moon: 9, moonName: "Return Path", day: 4, dayOfPatternYear: 228 },
    sealedDays: [227, 228],
    signs,
    carries: null,
    crew: { lines: [], samples: [] },
    self: { name: "Luor", kindName: "Light", stageName: "Kindled", metText: null }
  };
  const a = Observations.answer("what signs have I seen", lens);
  assert.equal(a.kind, "signs");
  assert.match(a.text, /“33363” — Moon 9 \(Return Path\), Day 4 — Pattern Day 228/);
});

test("acting sign: the Day Out of Time is stamped as itself, with no Pattern Day", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository, isoDate: "2026-04-16" });
  const a = await Acting.act("note this sign: the year turned in silence", env);
  assert.equal(a.kind, "acting-sign");
  assert.match(a.text, /Noted on the Day Out of Time/);
  const list = JSON.parse(storage.getItem(Acting.MIRROR_KEY));
  assert.equal(list[0].intercalary, true);
  assert.equal(list[0].patternDay, null);
  assert.equal(list[0].civilDate, "2026-04-16");
});

/* ── the note write, through the panel's own path ─────────── */

test("acting note: the write lands through the day-notes path and the day's read finds it", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });

  const a = await Acting.act("add to today: the gate was open at dawn", env);
  assert.equal(a.kind, "acting-note");
  assert.equal(a.wrote, "note");
  assert.match(a.text, /Written on Moon 9, Day 4 — Pattern Day 228/);

  const conversion = conversionFor("2026-11-30");
  const found = await DayNotes.recordsForDay(repository, conversion);
  assert.equal(found.length, 1);
  assert.equal(DayNotes.kindLabel(found[0]), "Day note");
  assert.equal(found[0].summary, "the gate was open at dawn");
  assert.equal(found[0].temporal.patternDay, 228);
});

test("acting note: a second note appends — the first stands untouched", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });

  await Acting.act("add to today: first line of the day", env);
  await Acting.act("note for today: second line, later", env);

  const found = await DayNotes.recordsForDay(repository, conversionFor("2026-11-30"));
  assert.equal(found.length, 2);
  const summaries = found.map((r) => r.summary).sort();
  assert.deepEqual(summaries, ["first line of the day", "second line, later"]);
});

/* ── the shape laws ───────────────────────────────────────── */

test("acting shape: erase verbs are refused in words, and nothing is erased", async () => {
  const storage = fakeStorage({ [Acting.MIRROR_KEY]: JSON.stringify([FIRST_SIGN]) });
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });
  await Acting.act("add to today: a note that stands", env);

  for (const sentence of ["delete that sign", "erase my notes", "clear the sign log", "remove that entry"]) {
    const a = await Acting.act(sentence, env);
    assert.equal(a.kind, "acting-refusal", sentence);
    assert.match(a.text, /I can add, but I won't erase — that's yours to do in the day room\./);
    assert.equal(a.wrote, null);
  }
  assert.deepEqual(JSON.parse(storage.getItem(Acting.MIRROR_KEY)), [FIRST_SIGN]);
  const found = await DayNotes.recordsForDay(repository, conversionFor("2026-11-30"));
  assert.equal(found.length, 1, "the note still stands");
});

test("acting shape: ambiguity asks one short question and writes nothing", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });

  const a1 = await Acting.act("note this sign", env);
  assert.equal(a1.kind, "acting-ask");
  assert.match(a1.text, /Tell me the sign itself/);
  const a2 = await Acting.act("note a sign for me", env);
  assert.equal(a2.kind, "acting-ask");
  const a3 = await Acting.act("add to today", env);
  assert.equal(a3.kind, "acting-ask");
  assert.match(a3.text, /Say the note itself/);

  assert.equal(storage.getItem(Acting.MIRROR_KEY), null, "no sign was written");
  const found = await DayNotes.recordsForDay(repository, conversionFor("2026-11-30"));
  assert.equal(found.length, 0, "no note was written");
});

test("acting shape: no record — nothing pretends to save for a sample cast", async () => {
  const storage = fakeStorage();
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository, hasRecord: false });

  const a = await Acting.act("note this sign: 333", env);
  assert.equal(a.kind, "acting-no-record");
  assert.match(a.text, /no record of yours on this device/);
  assert.match(a.text, /sample cast/);
  assert.equal(a.wrote, null);
  assert.equal(storage.getItem(Acting.MIRROR_KEY), null);
});

test("acting shape: a mirror that cannot be read is never overwritten", async () => {
  const storage = fakeStorage({ [Acting.MIRROR_KEY]: "not json {" });
  const repository = Repository.createRepository();
  const env = makeEnv({ storage, repository });

  const a = await Acting.act("note this sign: 333", env);
  assert.equal(a.kind, "acting-failed");
  assert.equal(a.wrote, null);
  assert.equal(storage.getItem(Acting.MIRROR_KEY), "not json {", "the corrupt mirror stands untouched");
});

test("acting shape: an unreachable note road writes nothing and says so", async () => {
  const storage = fakeStorage();
  const env = {
    hasRecord: true,
    todayStamp: () => null,
    storage,
    saveNote: async () => false,
    now: NOW
  };
  const a = await Acting.act("add to today: anything", env);
  assert.equal(a.kind, "acting-failed");
  assert.match(a.text, /nothing was saved/);
});

/* ── the wiring: the intro claims, the core only adds ─────── */

test("acting wiring: spark-intro claims typed sentences through the acting core", () => {
  const intro = read("assets/js/spark-intro.js");
  assert.match(intro, /spark-acting\.js\?v=20261130-1/);
  assert.match(intro, /window\.SparkActing\.act\(question, actingEnv\(\)\)/);
  assert.match(intro, /a\.wrote === "sign"/, "a landed sign sounds the mirror's change notice");
  assert.match(intro, /new StorageEvent\("storage", \{ key: window\.SparkActing\.MIRROR_KEY \}\)/);
  assert.match(intro, /DN\.buildNoteRecord/, "the note is built by the panel's own builder");
  assert.match(intro, /notifyRecordsChanged\(\{ source: "spark-acting"/);
  /* The claim stands before the answering cores, and they
   * are guarded by its answer. */
  const claimAt = intro.indexOf("SparkActing.act(question");
  const wfAt = intro.indexOf("SparkWayfinding.answer(question");
  assert.ok(claimAt > -1 && wfAt > claimAt, "the acting claim precedes the wayfinding");
});

test("acting wiring: the core holds no erase road at all", () => {
  const core = read("assets/js/spark-acting.js");
  assert.ok(!core.includes("removeItem"), "no storage removal");
  assert.ok(!core.includes(".splice("), "no list surgery");
  assert.ok(!core.includes("repository.put") && !core.includes(".put("), "notes go through the caller's panel road only");
  assert.ok(!core.includes("delete "), "no delete operator");
});

test("acting wiring: Aiyana's fence — her page and guide carry none of this", () => {
  const page = read("aiyanas-world.html");
  assert.ok(!page.includes("spark-acting"), "her page does not load the acting core");
  const guide = read("assets/js/aiyana-guide.js");
  assert.ok(!guide.includes("SparkActing"), "her guide does not carry it");
});
