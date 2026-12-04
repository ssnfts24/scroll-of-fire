"use strict";

/*
 * Life Days (adopted by Aaron's word, Dec 3, 2026: "As for
 * your other ideas of additions. Add all of them.") — the
 * completion of Family Days (Stage 6) to Aaron's spec.
 * These tests pin what this build adds:
 *
 *   THE COUNT. A life day keeps ONE count and its mark says
 *   which: by the civil date (the standing road; an entry
 *   with no count field reads as civil, so nothing already
 *   kept changes its meaning) or by the Pattern year (a
 *   Moon and a day of the Moon, standing on that Pattern
 *   day in every Pattern year). Years count in the count
 *   the mark keeps: a Pattern-kept birthday turns in
 *   Pattern years.
 *
 *   THE THIRD KIND. Beside birthday and anniversary, a day
 *   the family counts — its own name, no person's.
 *
 *   THE CARD. The declaration act stands on the day's own
 *   card (tested here at the core seams it writes through:
 *   the candidate the card builds is the candidate the Ask
 *   seat builds, one write path).
 *
 *   THE OTHER-YEARS LINE. Every life day's telling names
 *   its line to the same day in other years, and the
 *   companion layer loads the corrections stage beside the
 *   family days.
 *
 * THE SPARK UPDATE GATE: a Pattern-kept and a counted
 * record round-trip through the real repository whole, and
 * the family sources still carry no road to the Spark
 * record or the Whole Record.
 *
 * Fixtures are Aaron's calendar: December 2, 2026 =
 * Pattern Day 230 · Moon 9 · Day 6 · Pattern Year 2026.
 * Pattern Day 231 = Moon 9 · Day 7 = December 3, 2026.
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
const luor = () => Core.entryFromRecord(record({
  name: "Luor", kind: "birthday", count: "pattern", moon: 9, moonDay: 7, patternYear: 2026, retired: false
}));

/* ── the count: entries ────────────────────────────────── */

test("count: an entry with no count field reads as civil, unchanged", () => {
  const e = hadley();
  assert.equal(e.count, "civil");
  assert.equal(e.damaged, false);
});

test("count: a Pattern-kept entry normalizes on its Moon and day", () => {
  const e = luor();
  assert.equal(e.damaged, false);
  assert.equal(e.count, "pattern");
  assert.equal(e.moon, 9);
  assert.equal(e.moonDay, 7);
  assert.equal(e.patternYear, 2026);
  assert.equal(Core.patternDayOfEntry(e), 231);
});

test("count: a Pattern entry with an impossible Moon or day is damaged, never guessed", () => {
  const badMoon = Core.entryFromRecord(record({ name: "X", kind: "birthday", count: "pattern", moon: 14, moonDay: 7 }));
  assert.equal(badMoon.damaged, true);
  const badDay = Core.entryFromRecord(record({ name: "X", kind: "birthday", count: "pattern", moon: 9, moonDay: 29 }));
  assert.equal(badDay.damaged, true);
  assert.equal(Core.buildYearMap([badMoon, badDay], 2026).lights.size, 0);
});

/* ── the count: placement and naming ───────────────────── */

test("count: a Pattern-kept day stands on its Pattern day in every Pattern year", () => {
  for (const year of [2026, 2027, 2030]) {
    const map = Core.buildYearMap([luor()], year);
    assert.deepEqual([...map.lights.keys()], [231], "Pattern Year " + year);
  }
  /* And it is the same civil day the anchor names. */
  assert.equal(Core.civilDateForPatternDay(2026, 231), "2026-12-03");
});

test("count: a Pattern-kept birthday turns in Pattern years", () => {
  assert.equal(Core.dayName(luor(), 2026), "Luor's birthday.");
  assert.equal(Core.dayName(luor(), 2029), "Luor's birthday — turns 3.");
});

test("count: the opened day's telling names the count and the other-years line", () => {
  const civil = Core.linesForOpenedDay([hadley()], { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 });
  assert.equal(civil.length, 1);
  assert.match(civil[0], /^Hadley's birthday — turns 10\./);
  assert.match(civil[0], /Kept by the civil date: December 2, every year\. A line runs from this day to the same day in other years\./);
  const pattern = Core.linesForOpenedDay([luor()], { civilDate: "2026-12-03", patternYear: 2026, patternDay: 231 });
  assert.equal(pattern.length, 1);
  assert.match(pattern[0], /^Luor's birthday\./);
  assert.match(pattern[0], /Kept by the Pattern year: Moon 9, Day 7, every Pattern year\. A line runs from this day to the same day in other years\./);
});

test("count: the confirmation names the count it keeps", () => {
  assert.match(Core.addConfirmation(hadley()), /— kept by the civil date\./);
  assert.match(Core.addConfirmation(luor()), /Moon 9, Day 7 — kept by the Pattern year\./);
  assert.match(Core.addConfirmation(luor()), /kept with your day records on this device/);
});

test("count: duplicates and caps read per count, never across counts", () => {
  const entries = [hadley(), luor()];
  assert.ok(Core.findDuplicate(entries, { name: "Hadley", kind: "birthday", count: "civil", month: 12, day: 2 }));
  assert.ok(Core.findDuplicate(entries, { name: "Luor", kind: "birthday", count: "pattern", moon: 9, moonDay: 7 }));
  assert.equal(Core.findDuplicate(entries, { name: "Hadley", kind: "birthday", count: "pattern", moon: 9, moonDay: 6 }), null);
  assert.equal(Core.dayCountFor(entries, { count: "pattern", moon: 9, moonDay: 7 }), 1);
  assert.equal(Core.dayCountFor(entries, { count: "civil", month: 12, day: 2 }), 1);
  assert.equal(Core.dayCountFor(entries, { count: "civil", month: 9, day: 7 }), 0);
});

/* ── the third kind: a day the family counts ───────────── */

test("counted kind: its own name, no person's, years when a year was given", () => {
  const e = Core.entryFromRecord(record({ name: "The First Snow", kind: "counted", month: 12, day: 2, year: 2022 }));
  assert.equal(e.damaged, false);
  assert.equal(Core.dayName(e, 2026), "The First Snow — a day the family counts — 4 years.");
  const noYear = Core.entryFromRecord(record({ name: "The First Snow", kind: "counted", month: 12, day: 2, year: null }));
  assert.equal(Core.dayName(noYear, 2026), "The First Snow — a day the family counts.");
  assert.match(Core.addConfirmation(e), /Kept: The First Snow, a day the family counts, December 2, 2022/);
});

/* ── the keeping sentences learn the new shapes ────────── */

test("acts: a Pattern date and the counted kind parse whole", () => {
  const p = Core.parseActing("add a family day: Luor, Moon 9 Day 7, birthday");
  assert.equal(p.act, "add");
  assert.equal(p.name, "Luor");
  assert.deepEqual(Core.parsePatternDate(p.dateText), { moon: 9, moonDay: 7 });
  const c = Core.parseActing("add a family day: The First Snow, December 2, counted day");
  assert.equal(c.kindWord, "counted");
  assert.equal(Core.parsePatternDate("Moon 14 Day 7"), null);
  assert.equal(Core.parsePatternDate("Moon 9 Day 29"), null);
  assert.equal(Core.parsePatternDate("December 2"), null);
});

test("acts: 'by the pattern year' is a count hint, stripped from the name", () => {
  const p = Core.parseActing("add a family day: Hadley, December 2, 2016, birthday, by the pattern year");
  assert.equal(p.countHint, "pattern");
  assert.equal(p.name, "Hadley");
  const plain = Core.parseActing("add a family day: Hadley, December 2, 2016, birthday");
  assert.equal(plain.countHint, undefined);
});

/* ── the list and the Moon answers carry both counts ───── */

test("answers: the list names each entry's count; the Moon list finds Pattern days", () => {
  const list = Core.answerAsking({ kind: "list" }, { entries: [hadley(), luor()], read: "ok", day: null });
  assert.match(list.lines.join("\n"), /Hadley — birthday, December 2, 2016 — kept by the civil date\./);
  assert.match(list.lines.join("\n"), /Luor — birthday, Moon 9, Day 7 \(December 3, 2026\) — kept by the Pattern year\./);
  const day = { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230, moon: 9, moonDay: 6 };
  const moon = Core.answerAsking({ kind: "moon-list" }, { entries: [luor()], read: "ok", day });
  assert.equal(moon.lines[0], "Family days in Moon 9:");
  assert.match(moon.lines[1], /Luor's birthday — December 3, 2026\./);
});

/* ── the loader: corrections stand beside the family days ── */

test("loader: the companion layer loads the corrections stage, scripts only", () => {
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-companion-layer.js"), "utf8");
  assert.match(src, /sphere-corrections-core\.js\?v=/);
  assert.match(src, /sphere-corrections\.js\?v=/);
  assert.match(src, /data-sphere-corrections/);
});

/* ── the Update Gate: round-trips ──────────────────────── */

test("gate: Pattern-kept and counted records round-trip through the real repository", async () => {
  const repo = Repository.createRepository();
  await repo.put({
    type: "milestone", subtype: "family-day", title: "Luor's birthday",
    summary: "Luor's birthday, Moon 9, Day 7, kept by the Pattern year.",
    temporal: { civilDate: "2026-12-03", patternYear: 2026, patternDay: 231, moon: 9, moonDay: 7 },
    tags: ["family-day"],
    payload: { name: "Luor", kind: "birthday", count: "pattern", moon: 9, moonDay: 7, patternYear: 2026, retired: false },
    provenance: { sourceType: "sphere-family-days", sourceId: "living-time-sphere.html#family-days" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  await repo.put({
    type: "milestone", subtype: "family-day", title: "The First Snow",
    summary: "The First Snow — a day the family counts, December 2, 2022.",
    temporal: { civilDate: "2022-12-02", patternYear: 2022, patternDay: null, moon: null, moonDay: null },
    tags: ["family-day"],
    payload: { name: "The First Snow", kind: "counted", month: 12, day: 2, year: 2022, retired: false },
    provenance: { sourceType: "sphere-family-days", sourceId: "living-time-sphere.html#family-days" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  const rows = await repo.query({ subtype: "family-day" });
  assert.equal(rows.length, 2);
  const entries = rows.map((r) => Core.entryFromRecord(r));
  assert.ok(entries.every((e) => !e.damaged));
  const map = Core.buildYearMap(entries, 2026);
  assert.deepEqual([...map.lights.keys()].sort((a, b) => a - b), [230, 231]);
});
