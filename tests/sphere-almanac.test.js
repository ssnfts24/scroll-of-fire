"use strict";

/*
 * The Farm Almanac — Sphere Evolution Programme, Stage 7
 * (Direction 8). Homestead entries kept with the day in
 * the keeper's own words, surfaced beside the signs, and
 * answered across years. Built to the fail-proofed design
 * (Part II, section 2: P2-6 to P2-10, S1 to S4), and these
 * tests pin its laws:
 *
 *   P2-6 — backdated entries honestly marked: the
 *   written-on day rides the entry wherever it surfaces;
 *   the noting window and its refusals stand in the layer.
 *   P2-7 — no reminders, no due dates, no invented service
 *   intervals: the stage's keeper-facing words carry none.
 *   P2-8 — the bounded cross-year read: subtype only,
 *   newest first, "last" stops at the first match, lists
 *   follow the stated 50 rule — and the worst case is
 *   TIMED here: 5,000 entries, a "last serviced" answer
 *   must take under 2 seconds (the build's bench proof;
 *   the stage does not land over it).
 *   P2-9 — every surfaced fact carries its full date in
 *   words, including its year, anywhere but its own day.
 *   S3 — a damaged entry is named as unreadable on its
 *   day, never placed on a guessed day.
 *
 * THE SPARK UPDATE GATE, for this stage: the layer writes
 * only Life Atlas records in its own subtype through the
 * repository's put, and its sources carry no road to the
 * Spark record or the Whole Record at all (guarded below);
 * a record written in the layer's shape round-trips
 * through the real repository and back into an entry.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/sphere-almanac-core.js"));
const Answering = require(path.join(root, "docs/assets/js/sphere-answering-core.js"));
const Repository = require(path.join(root, "docs/assets/js/life-atlas/life-atlas-repository.js"));

function entry(words, civilDate, extra) {
  return Object.assign({
    id: "a-" + Math.random().toString(36).slice(2, 9),
    words, civilDate,
    patternYear: Number(civilDate.slice(0, 4)) - (civilDate.slice(5) < "04-17" ? 1 : 0),
    patternDay: null, moon: null,
    writtenOn: civilDate, backdated: false, created: civilDate + "T12:00:00.000Z", damaged: false
  }, extra || {});
}
const pumpOld = () => entry("the well pump was serviced", "2025-11-30", { patternYear: 2025 });
const pumpNew = () => entry("the well pump was serviced and the filter changed", "2026-12-01", { writtenOn: "2026-12-02", backdated: true });
const frost25 = () => entry("first frost", "2025-10-20", { patternYear: 2025 });
const frost26 = () => entry("first frost, light", "2026-10-18", { patternYear: 2026 });

/* ── entries and damage (S3) ───────────────────────────── */

test("entries: a kept record normalizes whole; backdating is derived", () => {
  const e = Core.entryFromRecord({
    id: "x1", subtype: "almanac",
    temporal: { civilDate: "2026-12-01", patternYear: 2026, patternDay: 229, moon: 9 },
    payload: { words: "the well pump was serviced", writtenOnCivilDate: "2026-12-02" }
  });
  assert.equal(e.damaged, false);
  assert.equal(e.backdated, true);
  const sameDay = Core.entryFromRecord({
    id: "x2", subtype: "almanac",
    temporal: { civilDate: "2026-12-01" },
    payload: { words: "first frost", writtenOnCivilDate: "2026-12-01" }
  });
  assert.equal(sameDay.backdated, false);
  const damaged = Core.entryFromRecord({ id: "x3", subtype: "almanac", temporal: {}, payload: {} });
  assert.equal(damaged.damaged, true);
  assert.equal(damaged.civilDate, null);
  assert.equal(Core.entryFromRecord({ subtype: "sign", payload: { words: "444" } }), null);
});

test("the day's place: words verbatim, written-on line, damage named (P2-6, S3)", () => {
  const damagedHere = { id: "d1", words: null, civilDate: "2026-12-01", damaged: true, writtenOn: null, backdated: false, created: "", patternYear: 2026, patternDay: 229, moon: 9 };
  const found = Core.dayLines([pumpNew(), damagedHere], "2026-12-01");
  assert.deepEqual(found.lines, ["the well pump was serviced and the filter changed (written on December 2, 2026)"]);
  assert.equal(found.damaged, 1);
  const plain = Core.dayLines([frost26()], "2026-10-18");
  assert.deepEqual(plain.lines, ["first frost, light"]);
});

/* ── the noting grammar ────────────────────────────────── */

test("noting: the almanac road, the named-day road, the marker road", () => {
  assert.deepEqual(Core.parseActing("note this for the almanac: twin lambs, one lived"),
    { act: "note", dayText: null, words: "twin lambs, one lived" });
  const named = Core.parseActing("note this for December 1: the well pump failed");
  assert.equal(named.act, "note");
  assert.equal(named.dayText, "December 1");
  assert.equal(named.words, "the well pump failed");
  assert.deepEqual(Core.parseActing("note this: first frost last night"),
    { act: "note", dayText: null, words: "first frost last night" });
  const unclear = Core.parseActing("note this: 444 again");
  assert.equal(unclear.act, "unclear-note");
  assert.equal(Core.parseActing("note this sign: 444"), null);
  assert.equal(Core.parseActing("what happened here?"), null);
});

test("named dates: the keeper's shapes, impossible dates refused", () => {
  assert.deepEqual(Core.parseNamedDate("December 1, 2026"), { month: 12, day: 1, year: 2026 });
  assert.deepEqual(Core.parseNamedDate("December 1"), { month: 12, day: 1, year: null });
  assert.equal(Core.parseNamedDate("February 29, 2025"), null);
  assert.deepEqual(Core.parseNamedDate("February 29"), { month: 2, day: 29, year: null });
});

/* ── the asking grammar and answers ────────────────────── */

test("askings: the five shapes parse, in the fenced order", () => {
  const last = Core.parseAsking("when was the well pump last serviced?");
  assert.equal(last.kind, "last");
  assert.deepEqual(last.query, ["well", "pump", "serviced"]);
  assert.equal(Core.parseAsking("when was first frost, each year?").kind, "each-year");
  assert.equal(Core.parseAsking("when was first frost last year?").kind, "last-year");
  const planted = Core.parseAsking("what did we plant in the upper bed this year?");
  assert.equal(planted.kind, "this-year");
  assert.deepEqual(planted.query, ["plant", "upper", "bed"]);
  assert.equal(Core.parseAsking("show me this Moon's almanac").kind, "moon");
  assert.equal(Core.parseAsking("what happened here?"), null);
});

test("answers: last serviced — newest match, full date, written-on cited (P2-8, P2-9)", () => {
  const ans = Core.answerAsking(Core.parseAsking("when was the well pump last serviced?"),
    { entries: [pumpOld(), pumpNew(), frost26()], read: "ok", day: null, standingYear: 2026 });
  assert.deepEqual(ans.lines, [
    "“the well pump was serviced and the filter changed”",
    "Kept on December 1, 2026. Written on December 2, 2026."
  ]);
});

test("answers: each year lists every match with its date (P2-9)", () => {
  const ans = Core.answerAsking(Core.parseAsking("when was first frost, each year?"),
    { entries: [frost25(), frost26(), pumpNew()], read: "ok", day: null, standingYear: 2026 });
  assert.equal(ans.lines[0], "Every one in your almanac:");
  assert.match(ans.lines[1], /^October 18, 2026: “first frost, light”$/);
  assert.match(ans.lines[2], /^October 20, 2025: “first frost”$/);
});

test("answers: last year reads the previous Pattern year only", () => {
  const ans = Core.answerAsking(Core.parseAsking("when was first frost last year?"),
    { entries: [frost25(), frost26()], read: "ok", day: null, standingYear: 2026 });
  assert.equal(ans.lines.length, 2);
  assert.match(ans.lines[1], /October 20, 2025/);
  const none = Core.answerAsking(Core.parseAsking("when was first frost last year?"),
    { entries: [frost26()], read: "ok", day: null, standingYear: 2026 });
  assert.deepEqual(none.lines, [Core.LINES.noMatchLastYear]);
});

test("answers: this year's plantings, on the keeper's own place words", () => {
  const bed = entry("planted kale in the upper bed", "2026-05-10", { patternYear: 2026 });
  const other = entry("planted kale in the lower bed", "2026-05-11", { patternYear: 2026 });
  const old = entry("planted kale in the upper bed", "2025-05-10", { patternYear: 2025 });
  const ans = Core.answerAsking(Core.parseAsking("what did we plant in the upper bed this year?"),
    { entries: [bed, other, old], read: "ok", day: null, standingYear: 2026 });
  assert.equal(ans.lines.length, 2);
  assert.match(ans.lines[1], /May 10, 2026: “planted kale in the upper bed”/);
});

test("answers: this Moon's almanac, in day order", () => {
  const a = entry("the well pump was serviced", "2026-12-01", { patternYear: 2026, moon: 9, patternDay: 229 });
  const b = entry("first frost, hard", "2026-11-28", { patternYear: 2026, moon: 9, patternDay: 226 });
  const c = entry("sold two hens", "2026-11-10", { patternYear: 2026, moon: 8, patternDay: 208 });
  const day = { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230, moon: 9 };
  const ans = Core.answerAsking({ kind: "moon" }, { entries: [a, b, c], read: "ok", day, standingYear: 2026 });
  assert.equal(ans.lines[0], "This Moon's almanac:");
  assert.match(ans.lines[1], /^November 28, 2026/);
  assert.match(ans.lines[2], /^December 1, 2026/);
});

test("answers: the empty record and the no-match refusal are plain (never a farming tip)", () => {
  const empty = Core.answerAsking(Core.parseAsking("when was the well pump last serviced?"),
    { entries: [], read: "ok", day: null, standingYear: 2026 });
  assert.deepEqual(empty.lines, ["No almanac entries stand in your record yet."]);
  const none = Core.answerAsking(Core.parseAsking("when was the tractor last serviced?"),
    { entries: [pumpNew()], read: "ok", day: null, standingYear: 2026 });
  assert.deepEqual(none.lines, ["Your almanac holds nothing about that."]);
  const failed = Core.answerAsking(Core.parseAsking("when was the well pump last serviced?"),
    { entries: [], read: "failed", day: null, standingYear: 2026 });
  assert.equal(failed.state, "unreadable");
});

test("answers: the stated 50 rule — count named, most recent 50, the rest by year (P2-8)", () => {
  const many = [];
  for (let i = 0; i < 55; i++) {
    const year = 2016 + Math.floor(i / 6);
    const month = String((i % 12) + 1).padStart(2, "0");
    many.push(entry("first frost", `${year}-${month}-15`, { patternYear: year }));
  }
  const ans = Core.answerAsking(Core.parseAsking("when was first frost, each year?"),
    { entries: many, read: "ok", day: null, standingYear: 2026 });
  assert.equal(ans.lines.length, 52); /* header + 50 + the rest line */
  assert.match(ans.lines[51], /most recent 50 of 55/);
  assert.match(ans.lines[51], /ask by year/);
});

/* ── P2-8's timing proof: the worst case, 5,000 entries ── */

test("P2-8 timing: a 'last serviced' answer over 5,000 entries takes under 2 seconds", () => {
  const many = [];
  for (let i = 0; i < 5000; i++) {
    const year = 2016 + (i % 10);
    const month = String((i % 12) + 1).padStart(2, "0");
    const day = String((i % 27) + 1).padStart(2, "0");
    const words = i === 4999 ? "the well pump was serviced" : "entry " + i + " about beds and hay and fences";
    many.push(entry(words, `${year}-${month}-${day}`, { patternYear: year }));
  }
  const started = Date.now();
  const ans = Core.answerAsking(Core.parseAsking("when was the well pump last serviced?"),
    { entries: many, read: "ok", day: null, standingYear: 2026 });
  const elapsed = Date.now() - started;
  assert.match(ans.lines[1], /^Kept on /);
  assert.ok(elapsed < 2000, "last-serviced scan took " + elapsed + "ms over 5,000 entries");
});

/* ── P2-7: no reminder or interval wording ─────────────── */

test("P2-7: no reminder, due-date, or interval wording stands in the stage", () => {
  const visible = [
    Core.LINES.cannotTell, Core.LINES.tooOld, Core.LINES.futureDay,
    Core.LINES.unclearDay, Core.LINES.noRoad, Core.LINES.empty,
    Core.LINES.noMatch, Core.LINES.noMatchLastYear, Core.LINES.moonEmpty,
    Core.LINES.unreadable, Core.LINES.keptWhere,
    Core.keptConfirmation("2026-12-01", "the well pump was serviced", true, "2026-12-02")
  ].join("\n");
  assert.ok(!/remind|due|overdue|should be serviced|time to service|schedule/i.test(visible), visible);
});

/* ── the day answer's group (the answering core, additive) ── */

test("the day answer carries the almanac group beside the signs, capped like every kind", () => {
  const day = { civilDate: "2026-12-01", patternYear: 2026, patternDay: 229, moon: 9, moonDay: 5 };
  const input = {
    day, witnessed: "unknown", signs: [], notes: [],
    reads: { signs: "ok", notes: "ok" }, signsOnDevice: 0,
    repeatIndex: null, openItems: [], showAll: false,
    almanac: ["the well pump was serviced and the filter changed (written on December 2, 2026)"]
  };
  const ans = Answering.answerForDay(input);
  const at = ans.lines.indexOf("Almanac on this day:");
  assert.ok(at > -1, ans.lines.join(" | "));
  assert.equal(ans.lines[at + 1], "the well pump was serviced and the filter changed (written on December 2, 2026)");
  const bare = Answering.answerForDay(Object.assign({}, input, { almanac: undefined }));
  assert.ok(!bare.lines.includes("Almanac on this day:"));
});

/* ── the Update Gate guards and the repository round-trip ── */

test("gate: the stage's sources carry no road to the Spark or Whole Record", () => {
  for (const file of ["sphere-almanac-core.js", "sphere-almanac.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", file), "utf8");
    assert.ok(!/SparkWholeRecord|spark-whole|sof\.spark\.whole|sof\.spark\.v1|SparkCompanion/.test(src), file);
    assert.ok(!/localStorage\.setItem/.test(src), file);
  }
  const layer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-almanac.js"), "utf8");
  assert.match(layer, /repo\.put\(record\)/);
  assert.match(layer, /subtype: SUBTYPE|subtype: "almanac"/);
});

test("gate: an almanac record round-trips through the real repository", async () => {
  const repo = Repository.createRepository();
  const saved = await repo.put({
    type: "event",
    subtype: "almanac",
    title: "Almanac: the well pump was serviced",
    summary: "the well pump was serviced",
    temporal: { civilDate: "2026-12-01", patternYear: 2026, patternDay: 229, moon: 9, moonDay: 5 },
    tags: ["almanac"],
    payload: { words: "the well pump was serviced", writtenOnCivilDate: "2026-12-02" },
    provenance: { sourceType: "sphere-almanac", sourceId: "living-time-sphere.html#almanac" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  assert.ok(saved.id);
  const rows = await repo.query({ subtype: "almanac" });
  assert.equal(rows.length, 1);
  const e = Core.entryFromRecord(rows[0]);
  assert.equal(e.damaged, false);
  assert.equal(e.words, "the well pump was serviced");
  assert.equal(e.backdated, true);
});
