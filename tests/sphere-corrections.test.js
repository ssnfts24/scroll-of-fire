"use strict";

/*
 * Correction Honoured (adopted by Aaron's word, Dec 3,
 * 2026: "As for your other ideas of additions. Add all of
 * them."). These tests pin its laws:
 *
 *   - A correction is an act on the day, told in honoured
 *     words beside the witnessed line — never as a stain:
 *     no wording in the telling shames, faults, or ranks
 *     the day.
 *   - A correction stands only on the day it names, by
 *     equality on its kept fields; it is never placed on a
 *     guessed day.
 *   - A damaged correction is never told.
 *   - In the day's answer, correction lines stand
 *     immediately after the witnessed line; a day carrying
 *     a correction is not "nothing kept"; and the witness
 *     upgrade the layer makes (a correction witnesses its
 *     day) never lowers a closed day — the answering core
 *     keeps closed above witnessed, and these tests pin
 *     that the correction lines change neither the closed
 *     line nor its place.
 *
 * THE SPARK UPDATE GATE, for this stage: the corrections
 * sources carry no write road to the Spark record or the
 * Whole Record (guarded below by source), and a correction
 * record written in the layer's shape round-trips through
 * the real repository and back into an entry. The one
 * witness call the layer makes is CodexMemory.recordWitness
 * — the standing witness road, a store of its own, the same
 * call the standing completion write makes.
 *
 * Fixtures are Aaron's calendar: December 2, 2026 =
 * Pattern Day 230 · Moon 9 · Day 6 · Pattern Year 2026.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/sphere-corrections-core.js"));
const Answering = require(path.join(root, "docs/assets/js/sphere-answering-core.js"));
const Repository = require(path.join(root, "docs/assets/js/life-atlas/life-atlas-repository.js"));

const DAY_230 = {
  civilDate: "2026-12-02", patternYear: 2026, patternDay: 230,
  moon: 9, moonDay: 6, moonName: "Return Path",
  isDayOutOfTime: false, intercalary: false
};

function record(payload, extra) {
  return Object.assign({
    id: "cor-" + Math.random().toString(36).slice(2, 9),
    type: "milestone",
    subtype: "day-correction",
    title: "Corrected",
    payload
  }, extra || {});
}

const moved = () => Core.entryFromRecord(record({
  act: "moved", title: "Water the goats", civilDate: "2026-12-02",
  patternYear: 2026, patternDay: 230, toCivilDate: "2026-12-04"
}));
const removed = () => Core.entryFromRecord(record({
  act: "removed", title: "Fix the gate", civilDate: "2026-12-02",
  patternYear: 2026, patternDay: 230, toCivilDate: null
}));

/* ── entries: normalization and damage ─────────────────── */

test("entries: a kept correction normalizes whole", () => {
  const e = moved();
  assert.equal(e.damaged, false);
  assert.equal(e.act, "moved");
  assert.equal(e.title, "Water the goats");
  assert.equal(Core.standsOn(e, DAY_230), true);
  assert.equal(Core.standsOn(e, Object.assign({}, DAY_230, { civilDate: "2026-12-03" })), false);
});

test("entries: damaged shapes are kept damaged, never told", () => {
  const noAct = Core.entryFromRecord(record({ title: "X", civilDate: "2026-12-02" }));
  assert.equal(noAct.damaged, true);
  const noTitle = Core.entryFromRecord(record({ act: "removed", civilDate: "2026-12-02" }));
  assert.equal(noTitle.damaged, true);
  const noDay = Core.entryFromRecord(record({ act: "removed", title: "X" }));
  assert.equal(noDay.damaged, true);
  const movedNoTarget = Core.entryFromRecord(record({ act: "moved", title: "X", civilDate: "2026-12-02" }));
  assert.equal(movedNoTarget.damaged, true);
  assert.deepEqual(Core.linesForDay([noAct, noTitle, noDay, movedNoTarget], DAY_230), []);
  const notCorrection = Core.entryFromRecord({ subtype: "sign", payload: { words: "444" } });
  assert.equal(notCorrection, null);
});

/* ── the telling: honoured words, beside witnessed ─────── */

test("telling: moved and removed, in honoured words", () => {
  assert.equal(Core.lineFor(moved()),
    "Corrected on this day: “Water the goats” was moved to December 4, 2026. The day stands witnessed by the correction.");
  assert.equal(Core.lineFor(removed()),
    "Corrected on this day: “Fix the gate” was taken off this day. The day stands witnessed by the correction.");
  const words = Core.entryFromRecord(record({
    act: "words", title: "Feed rounds", civilDate: "2026-12-02", patternYear: 2026, patternDay: 230
  }));
  assert.equal(Core.lineFor(words),
    "Corrected on this day: the words of “Feed rounds” were changed. The day stands witnessed by the correction.");
});

test("telling: no stain language stands anywhere in the stage's words", () => {
  const visible = [Core.lineFor(moved()), Core.lineFor(removed())].join("\n");
  assert.ok(!/mistake|error|wrong|fault|failed|broken|stain|penalt/i.test(visible), visible);
});

/* ── the day's answer: corrections beside the witness line ── */

function dayInput(overrides) {
  return Object.assign({
    day: DAY_230,
    witnessed: "witnessed",
    signs: [], notes: [], almanac: [],
    reads: { signs: "ok", notes: "ok" },
    signsOnDevice: 0,
    repeatIndex: null,
    openItems: [],
    showAll: false,
    corrections: Core.linesForDay([moved(), removed()], DAY_230)
  }, overrides || {});
}

test("answer: correction lines stand immediately after the witnessed line", () => {
  const answer = Answering.answerForDay(dayInput());
  assert.equal(answer.lines[0], "This day stands witnessed in your record.");
  assert.match(answer.lines[1], /^Corrected on this day: “Water the goats” was moved/);
  assert.match(answer.lines[2], /^Corrected on this day: “Fix the gate” was taken off/);
  assert.equal(answer.spoken[0], answer.lines[0]);
  assert.equal(answer.spoken[1], answer.lines[1]);
});

test("answer: a day holding only a correction is not 'nothing kept'", () => {
  const answer = Answering.answerForDay(dayInput({ corrections: Core.linesForDay([removed()], DAY_230) }));
  assert.ok(!answer.lines.some((l) => l === "Nothing is kept for this day."), answer.lines.join("\n"));
  assert.notEqual(answer.state, "empty");
});

test("answer: a closed day keeps its line and its place, corrections beside it", () => {
  const answer = Answering.answerForDay(dayInput({ witnessed: "closed" }));
  assert.equal(answer.lines[0], "This day was closed with your Spark.");
  assert.match(answer.lines[1], /^Corrected on this day:/);
});

/* ── the Update Gate guards and the repository round-trip ── */

test("gate: the stage's sources carry no write road to the Spark or Whole Record", () => {
  for (const file of ["sphere-corrections-core.js", "sphere-corrections.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", file), "utf8");
    assert.ok(!/SparkWholeRecord|spark-whole|sof\.spark\.whole|sof\.spark\.v1/.test(src), file);
    assert.ok(!/localStorage\.setItem/.test(src), file);
  }
  const layer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-corrections.js"), "utf8");
  assert.match(layer, /repo\.put\(record\)/);
  assert.match(layer, /subtype: SUBTYPE|subtype: "day-correction"/);
  /* The one witness call is the standing road, named. */
  assert.match(layer, /CodexMemory/);
  assert.match(layer, /recordWitness/);
});

test("gate: a correction record round-trips through the real repository", async () => {
  const repo = Repository.createRepository();
  const saved = await repo.put({
    type: "milestone",
    subtype: "day-correction",
    title: "Corrected: Water the goats",
    summary: "A correction stood on this day: Water the goats.",
    temporal: { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230, moon: 9, moonDay: 6 },
    tags: ["day-correction"],
    payload: {
      act: "moved", title: "Water the goats", civilDate: "2026-12-02",
      patternYear: 2026, patternDay: 230, toCivilDate: "2026-12-04",
      at: "2026-12-02T12:00:00.000Z"
    },
    provenance: { sourceType: "sphere-corrections", sourceId: "living-time-sphere.html#corrections" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  assert.ok(saved.id);
  const rows = await repo.query({ subtype: "day-correction" });
  assert.equal(rows.length, 1);
  const entry = Core.entryFromRecord(rows[0]);
  assert.equal(entry.damaged, false);
  assert.deepEqual(Core.linesForDay([entry], DAY_230), [
    "Corrected on this day: “Water the goats” was moved to December 4, 2026. The day stands witnessed by the correction."
  ]);
});
