"use strict";

/*
 * Family Days — Sphere Evolution Programme, Stage 6
 * (Direction 10; Aaron, Dec 2, 2026: "Let's work on all
 * these"). Family birthdays and anniversaries stand lit on
 * the ring, named in the day's opened place, answered and
 * kept through the Ask seat. Built to the fail-proofed
 * design (Part II, section 1: P2-1 to P2-5, and S1 to S4),
 * and these tests pin its laws:
 *
 *   P2-1 — no unasked surfacing: the stage's own words
 *   contain no reminder, announcement, or advance-notice
 *   shape; the only ahead-looking line is P2-2's, and it
 *   exists only as an opened day's line.
 *   P2-2 — the near-day line: within seven days before a
 *   family day, inside the opened day only.
 *   P2-3 — the add confirmation names where the entry is
 *   kept, in plain words.
 *   P2-4 — Feb 29 lit on Feb 28 in short years and named
 *   as kept there, the true date still shown; retired
 *   entries stop standing but stay readable; a duplicate
 *   add is refused and the standing entry kept.
 *   P2-5 — the caps: 6 on one day, 500 standing.
 *   S3 — a damaged entry is never drawn and never placed
 *   on a guessed day; it is named only in the readability
 *   answer, by the name text that can be read.
 *   The age rule — "turns N" only from a birth year the
 *   keeper gave as a full birth date.
 *
 * THE SPARK UPDATE GATE, for this stage: the layer writes
 * only Life Atlas records in its own subtype through the
 * repository's put, and its sources carry no road to the
 * Spark record or the Whole Record at all (guarded below);
 * a record written in the layer's shape round-trips
 * through the real repository and back into an entry.
 *
 * Fixtures are Aaron's calendar: July 17, 2026 = Moon 4 ·
 * Day 8 · Pattern Day 92; September 15, 2026 = Pattern Day
 * 152 · Moon 6 · Day 12; December 2, 2026 = Pattern Day 230
 * · Moon 9 · Day 6. Hadley's day is the design's proven
 * first instance: December 2, born 2016, turns 10 on
 * December 2, 2026.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/sphere-family-days-core.js"));
const Repository = require(path.join(root, "docs/assets/js/life-atlas/life-atlas-repository.js"));

function record(payload, extra) {
  return Object.assign({
    id: "fam-" + Math.random().toString(36).slice(2, 9),
    type: "milestone",
    subtype: "family-day",
    title: "A family day",
    payload
  }, extra || {});
}
const hadley = () => Core.entryFromRecord(record({ name: "Hadley", kind: "birthday", month: 12, day: 2, year: 2016, retired: false }));

/* ── the Pattern mapping, fixtures ─────────────────────── */

test("fixtures: the anchor mapping names the standing days", () => {
  assert.deepEqual(Core.placeInPatternYear(2026, "2026-07-17"), { kind: "counted", patternDay: 92 });
  assert.deepEqual(Core.placeInPatternYear(2026, "2026-09-15"), { kind: "counted", patternDay: 152 });
  assert.deepEqual(Core.placeInPatternYear(2026, "2026-12-02"), { kind: "counted", patternDay: 230 });
  assert.equal(Core.civilDateForPatternDay(2026, 230), "2026-12-02");
  assert.equal(Core.civilDateForPatternDay(2026, 92), "2026-07-17");
});

test("fixtures: the leap span — Feb 29 stands outside the count", () => {
  assert.deepEqual(Core.placeInPatternYear(2027, "2028-02-28"), { kind: "counted", patternDay: 318 });
  assert.deepEqual(Core.placeInPatternYear(2027, "2028-02-29"), { kind: "deep" });
  assert.deepEqual(Core.placeInPatternYear(2027, "2028-03-01"), { kind: "counted", patternDay: 319 });
  assert.deepEqual(Core.placeInPatternYear(2027, "2028-04-15"), { kind: "counted", patternDay: 364 });
  assert.deepEqual(Core.placeInPatternYear(2027, "2028-04-16"), { kind: "oot" });
  assert.equal(Core.civilDateForPatternDay(2027, 318), "2028-02-28");
  assert.equal(Core.civilDateForPatternDay(2027, 319), "2028-03-01");
  assert.equal(Core.civilDateForPatternDay(2027, 364), "2028-04-15");
  assert.equal(Core.placeInPatternYear(2026, "2025-12-02"), null);
});

/* ── entries: normalization and damage (S3) ────────────── */

test("entries: a kept entry normalizes whole; Hadley turns 10", () => {
  const e = hadley();
  assert.equal(e.damaged, false);
  assert.equal(e.name, "Hadley");
  assert.equal(Core.dayName(e, 2026), "Hadley's birthday — turns 10.");
});

test("entries: a month and day alone earns no age, ever", () => {
  const e = Core.entryFromRecord(record({ name: "Nan", kind: "birthday", month: 5, day: 4, year: null }));
  assert.equal(e.damaged, false);
  assert.equal(Core.dayName(e, 2026), "Nan's birthday.");
  const a = Core.entryFromRecord(record({ name: "Mum and Dad", kind: "anniversary", month: 6, day: 1, year: 2020 }));
  assert.equal(Core.dayName(a, 2026), "Mum and Dad's anniversary — 6 years.");
});

test("entries: damaged shapes are kept damaged, never guessed", () => {
  const noName = Core.entryFromRecord(record({ kind: "birthday", month: 12, day: 2, year: 2016 }));
  assert.equal(noName.damaged, true);
  assert.equal(noName.nameText, null);
  const badDate = Core.entryFromRecord(record({ name: "Feb", kind: "birthday", month: 2, day: 29, year: 2025 }));
  assert.equal(badDate.damaged, true);
  assert.equal(badDate.nameText, "Feb");
  const leapOk = Core.entryFromRecord(record({ name: "Leap", kind: "birthday", month: 2, day: 29, year: 2028 }));
  assert.equal(leapOk.damaged, false);
  const noYearLeap = Core.entryFromRecord(record({ name: "Leap", kind: "birthday", month: 2, day: 29, year: null }));
  assert.equal(noYearLeap.damaged, false);
  const notFamily = Core.entryFromRecord({ subtype: "sign", payload: { words: "444" } });
  assert.equal(notFamily, null);
});

/* ── Feb 29 (P2-4) ─────────────────────────────────────── */

test("feb 29: kept on Feb 28 in short years, true date shown", () => {
  const e = Core.entryFromRecord(record({ name: "Leap", kind: "birthday", month: 2, day: 29, year: 2028 }));
  const short = Core.occurrenceInYear(e, 2027);
  assert.equal(short.civilDate, "2027-02-28");
  assert.equal(short.keptOnFeb28, true);
  const leap = Core.occurrenceInYear(e, 2028);
  assert.equal(leap.civilDate, "2028-02-29");
  assert.equal(leap.keptOnFeb28, false);
  const lines = Core.linesForOpenedDay([e], { civilDate: "2027-02-28", patternYear: 2026, patternDay: 318 });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Kept on February 28 this year; the true date is February 29\./);
});

test("feb 29: in a leap year it stands on the Deep Time Day, named there", () => {
  const e = Core.entryFromRecord(record({ name: "Leap", kind: "birthday", month: 2, day: 29, year: 2028 }));
  const lines = Core.linesForOpenedDay([e], { civilDate: "2028-02-29", patternYear: 2027, patternDay: null });
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Deep Time Day, outside the count\./);
  const map = Core.buildYearMap([e], 2027);
  assert.equal(map.lights.size, 0);
  assert.equal(map.unnumbered.length, 1);
  assert.equal(map.unnumbered[0].place, "deep");
});

/* ── the year's map and the opened day ─────────────────── */

test("the map: Hadley's light stands on Pattern Day 230 of 2026", () => {
  const map = Core.buildYearMap([hadley()], 2026);
  assert.deepEqual([...map.lights.keys()], [230]);
  assert.equal(map.lights.get(230)[0].name, "Hadley");
  const lines = Core.linesForOpenedDay([hadley()], { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 });
  /* Re-pinned Dec 3, 2026 (Life Days): the telling now
   * carries the count sentence and the other-years line,
   * as Aaron's adopted spec requires — the mark states
   * which count it keeps. */
  assert.deepEqual(lines, ["Hadley's birthday — turns 10. Kept by the civil date: December 2, every year. A line runs from this day to the same day in other years."]);
});

test("the map: a Day Out of Time family day stands unnumbered", () => {
  const e = Core.entryFromRecord(record({ name: "Gate", kind: "anniversary", month: 4, day: 16, year: null }));
  const map = Core.buildYearMap([e], 2026);
  assert.equal(map.lights.size, 0);
  assert.equal(map.unnumbered[0].place, "oot");
  const lines = Core.linesForOpenedDay([e], { civilDate: "2027-04-16", patternYear: 2026, patternDay: null, isDayOutOfTime: true });
  assert.match(lines[0], /Day Out of Time, outside the count\./);
});

test("two family days on one day: one light, both named", () => {
  const twin = Core.entryFromRecord(record({ name: "Ivy", kind: "birthday", month: 12, day: 2, year: 2018 }));
  const map = Core.buildYearMap([hadley(), twin], 2026);
  assert.equal(map.lights.get(230).length, 2);
  const lines = Core.linesForOpenedDay([hadley(), twin], { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 });
  assert.equal(lines.length, 2);
});

test("retired entries neither light nor name as standing (P2-4)", () => {
  const e = Core.entryFromRecord(record({ name: "Hadley", kind: "birthday", month: 12, day: 2, year: 2016, retired: true }));
  assert.equal(Core.buildYearMap([e], 2026).lights.size, 0);
  assert.deepEqual(Core.linesForOpenedDay([e], { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 }), []);
  const list = Core.answerAsking({ kind: "list" }, { entries: [e], read: "ok", day: null });
  assert.match(list.lines[1], /\(retired\)\./);
});

/* ── the near-day line (P2-2) ──────────────────────────── */

test("near-day: inside seven days, inside the opened day only", () => {
  const day = { civilDate: "2026-11-29", patternYear: 2026, patternDay: 227 };
  const lines = Core.nearLines([hadley()], day);
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Hadley's birthday — turns 10 is on December 2, 2026, 3 days from this day\./);
  assert.deepEqual(Core.nearLines([hadley()], { civilDate: "2026-11-20", patternYear: 2026, patternDay: 218 }), []);
  assert.deepEqual(Core.nearLines([hadley()], { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 }), []);
});

/* ── dates and acts ────────────────────────────────────── */

test("named dates: the keeper's shapes, and impossible dates refused", () => {
  assert.deepEqual(Core.parseNamedDate("December 2, 2016"), { month: 12, day: 2, year: 2016 });
  assert.deepEqual(Core.parseNamedDate("December 2"), { month: 12, day: 2, year: null });
  assert.deepEqual(Core.parseNamedDate("2016-12-02"), { month: 12, day: 2, year: 2016 });
  assert.deepEqual(Core.parseNamedDate("February 29"), { month: 2, day: 29, year: null });
  assert.equal(Core.parseNamedDate("February 29, 2025"), null);
  assert.equal(Core.parseNamedDate("February 30, 2028"), null);
  assert.equal(Core.parseNamedDate("next Friday"), null);
});

test("acts: the add keeps the name's own letters", () => {
  const parsed = Core.parseActing("add a family day: Hadley, December 2, 2016, birthday");
  assert.equal(parsed.act, "add");
  assert.equal(parsed.name, "Hadley");
  assert.equal(parsed.kindWord, "birthday");
  assert.deepEqual(Core.parseNamedDate(parsed.dateText), { month: 12, day: 2, year: 2016 });
  const noKind = Core.parseActing("add a family day: Hadley, December 2, 2016");
  assert.equal(noKind.kindWord, null);
});

test("acts: change, rename, retire, bring back", () => {
  assert.deepEqual(Core.parseActing("change Hadley's family day to December 3, 2016"),
    { act: "change-date", name: "Hadley", dateText: "December 3, 2016" });
  assert.deepEqual(Core.parseActing("rename Hadley to Hadley Rose on their family day"),
    { act: "rename", from: "Hadley", to: "Hadley Rose" });
  assert.deepEqual(Core.parseActing("retire Hadley's family day"), { act: "retire", name: "Hadley" });
  assert.deepEqual(Core.parseActing("bring back Hadley's family day"), { act: "restore", name: "Hadley" });
  assert.equal(Core.parseActing("what happened here?"), null);
});

/* ── caps and duplicates (P2-4, P2-5) ──────────────────── */

test("caps and duplicates read from the standing entries", () => {
  const entries = [hadley()];
  assert.ok(Core.findDuplicate(entries, { name: "hadley", kind: "birthday", month: 12, day: 2 }));
  assert.equal(Core.findDuplicate(entries, { name: "Hadley", kind: "anniversary", month: 12, day: 2 }), null);
  assert.equal(Core.dayCount(entries, 12, 2), 1);
  assert.equal(Core.CAP_PER_DAY, 6);
  assert.equal(Core.CAP_STANDING, 500);
});

/* ── the answers ───────────────────────────────────────── */

test("answers: whose day, this Moon's days, the list, readability", () => {
  const day = { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230, moon: 9, moonDay: 6 };
  const whose = Core.answerAsking({ kind: "whose-day" }, { entries: [hadley()], read: "ok", day });
  /* Re-pinned Dec 3, 2026 (Life Days): same count-sentence
   * reason as the map test above. */
  assert.deepEqual(whose.lines, ["Hadley's birthday — turns 10. Kept by the civil date: December 2, every year. A line runs from this day to the same day in other years."]);
  const moon = Core.answerAsking({ kind: "moon-list" }, { entries: [hadley()], read: "ok", day });
  assert.equal(moon.lines[0], "Family days in Moon 9:");
  assert.match(moon.lines[1], /December 2, 2026/);
  const empty = Core.answerAsking({ kind: "whose-day" }, { entries: [], read: "ok", day });
  assert.deepEqual(empty.lines, ["No family day stands on this day in your record."]);
  const failed = Core.answerAsking({ kind: "list" }, { entries: [], read: "failed", day });
  assert.equal(failed.state, "unreadable");
});

test("answers: a damaged entry is named only in the readability answer (S3)", () => {
  const damaged = Core.entryFromRecord(record({ name: "Feb", kind: "birthday", month: 2, day: 29, year: 2025 }));
  const nameless = Core.entryFromRecord(record({ kind: "birthday", month: 2, day: 29, year: 2025 }));
  const read = Core.answerAsking({ kind: "readable" }, { entries: [damaged, nameless], read: "partial", day: null });
  assert.match(read.lines[0], /kept under the name “Feb”, cannot be read whole/);
  assert.match(read.lines[1], /cannot be read at all, not even its name/);
  const whose = Core.answerAsking({ kind: "whose-day" },
    { entries: [damaged], read: "partial", day: { civilDate: "2027-02-28", patternYear: 2026, patternDay: 318 } });
  assert.equal(whose.lines[0], "No family day stands on this day in your record.");
});

/* ── P2-1: no unasked surfacing, in the stage's own words ── */

test("P2-1: no reminder or announcement wording stands in the stage", () => {
  /* The wording the keeper can ever see lives in the
   * core's answers and lines; search those shapes. (The
   * word "reminder" appears in the sources only inside
   * the law's own statement, never in a keeper-facing
   * line.) */
  const visible = [
    Core.LINES.addUnclear, Core.LINES.duplicate, Core.LINES.dayFull,
    Core.LINES.recordFull, Core.LINES.keptWhere, Core.LINES.notFound,
    Core.LINES.ambiguous, Core.LINES.noRoad, Core.addConfirmation(hadley())
  ].join("\n");
  assert.ok(!/remind|don't forget|coming up|heads up/i.test(visible), visible);
});

/* ── the Update Gate guards and the repository round-trip ── */

test("gate: the stage's sources carry no road to the Spark or Whole Record", () => {
  for (const file of ["sphere-family-days-core.js", "sphere-family-days.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", file), "utf8");
    assert.ok(!/SparkWholeRecord|spark-whole|sof\.spark\.whole|sof\.spark\.v1|SparkCompanion/.test(src), file);
    assert.ok(!/localStorage\.setItem/.test(src), file);
  }
  const layer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-family-days.js"), "utf8");
  assert.match(layer, /repo\.put\(record\)|repo\.put\(next\.record\)/);
  assert.match(layer, /subtype: SUBTYPE|subtype: "family-day"/);
});

test("gate: a family record round-trips through the real repository", async () => {
  const repo = Repository.createRepository();
  const saved = await repo.put({
    type: "milestone",
    subtype: "family-day",
    title: "Hadley's birthday",
    summary: "Hadley's birthday, December 2, 2016.",
    temporal: { civilDate: "2016-12-02", patternYear: 2016, patternDay: null, moon: null, moonDay: null },
    tags: ["family-day"],
    payload: { name: "Hadley", kind: "birthday", month: 12, day: 2, year: 2016, retired: false },
    provenance: { sourceType: "sphere-family-days", sourceId: "living-time-sphere.html#family-days" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  assert.ok(saved.id);
  const rows = await repo.query({ subtype: "family-day" });
  assert.equal(rows.length, 1);
  const entry = Core.entryFromRecord(rows[0]);
  assert.equal(entry.damaged, false);
  assert.equal(entry.name, "Hadley");
  /* An update on the same id (retire) keeps one record. */
  await repo.put(Object.assign({}, rows[0], { payload: Object.assign({}, rows[0].payload, { retired: true }) }));
  const after = await repo.query({ subtype: "family-day" });
  assert.equal(after.length, 1);
  assert.equal(Core.entryFromRecord(after[0]).retired, true);
});
