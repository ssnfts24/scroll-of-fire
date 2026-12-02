"use strict";

/*
 * The Answering Sphere (Sphere Evolution Programme, Stage 1;
 * Aaron, Dec 2, 2026: "Work on all of this", the fence
 * go-ahead in his own words the same day).
 *
 * The Sphere answers for a day from the keeper's real record
 * only: signs, day notes, the witness mark, repeats as
 * counts and dates. Built to the fail-proofed design (Part I
 * pass, P1-1 to P1-6), and these tests pin its laws:
 *
 *   P1-1 — the core converts nothing: no sunset, no
 *   fromCivilDate, no boundary mode stands in its source,
 *   and the day it names is the descriptor it was handed,
 *   verbatim. The calendar fixtures pin the one piece of
 *   date maths the core does carry (naming a Pattern day's
 *   civil date from the year's April 17 anchor).
 *   P1-2 — the answer's shape and cap: five per kind, the
 *   rest counted; repeats name five dates, the rest counted;
 *   the spoken form is the witnessed line and the counts.
 *   P1-3 — empty, damaged, and unreadable are three
 *   distinct spoken truths, word for word.
 *   P1-5 — repeats are exact words only; a shared word is
 *   labelled as a shared word, never merged.
 *   P1-6 — signs carry the "kept on this device" line; a
 *   device holding no signs says so as the device's fact.
 *
 * Fixtures are Aaron's calendar: July 17, 2026 = Moon 4 ·
 * Day 8 · Pattern Day 92; September 15, 2026 = Pattern Day
 * 152 · Moon 6 · Day 12; December 2, 2026 = Pattern Day 230
 * · Moon 9 · Day 6. The PD 227 "444" entry is his first sign
 * (Nov 29, 2026).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Core = require("../docs/assets/js/sphere-answering-core.js");

const DAY_230 = {
  civilDate: "2026-12-02", patternYear: 2026, patternDay: 230,
  moon: 9, moonDay: 6, moonName: "Return Path",
  isDayOutOfTime: false, intercalary: false
};

function sign(words, patternDay, civilDate, extra) {
  return Core.normalizeSign(Object.assign({
    words, patternDay, civilDate,
    patternYear: 2026,
    moon: Math.floor((patternDay - 1) / 28) + 1,
    moonDay: ((patternDay - 1) % 28) + 1,
    at: civilDate + "T12:00:00.000Z"
  }, extra || {}));
}

function baseInput(overrides) {
  return Object.assign({
    day: DAY_230,
    witnessed: "witnessed",
    signs: [],
    notes: [],
    reads: { signs: "ok", notes: "ok" },
    signsOnDevice: 0,
    repeatIndex: null,
    openItems: [],
    showAll: false
  }, overrides || {});
}

/* ── the fixtures, and the one piece of date maths ─────── */

test("fixtures: a Pattern day's civil date from the year's anchor", () => {
  assert.equal(Core.civilDateForPatternDay(2026, 92), "2026-07-17");
  assert.equal(Core.civilDateForPatternDay(2026, 152), "2026-09-15");
  assert.equal(Core.civilDateForPatternDay(2026, 230), "2026-12-02");
  assert.equal(Core.civilDateForPatternDay(2026, 1), "2026-04-17");
  assert.equal(Core.civilDateForPatternDay(2026, 365), null);
});

test("the day line names the descriptor verbatim", () => {
  const line = Core.dayLine(DAY_230);
  assert.match(line, /Moon 9 · Day 6 · Pattern Day 230 · Pattern Year 2026/);
  assert.match(line, /December 2, 2026/);
});

/* ── P1-1: the midnight fence ──────────────────────────── */

test("P1-1: no sunset, no conversion, no boundary mode in the core or the layer", () => {
  const stripComments = (src) => src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  const coreSrc = stripComments(fs.readFileSync(path.join(__dirname, "../docs/assets/js/sphere-answering-core.js"), "utf8"));
  const layerSrc = stripComments(fs.readFileSync(path.join(__dirname, "../docs/assets/js/sphere-answering.js"), "utf8"));
  for (const src of [coreSrc, layerSrc]) {
    assert.ok(!/sunset/i.test(src), "no sunset road");
    assert.ok(!src.includes("fromCivilDate"), "no civil conversion");
    assert.ok(!src.includes("boundaryMode"), "no boundary mode");
    assert.ok(!src.includes("conversionForInstant"), "never the day-notes fallback");
  }
});

test("P1-1: the answer names the handed day, whatever the clock would say", () => {
  /* A device clock near the old sunset boundary (02:30 on
   * Dec 2) would name Dec 1 under a sunset read. The core
   * takes no instant at all: handed the published state for
   * PD 230, it names PD 230. */
  const answer = Core.answerForDay(baseInput({ signs: [sign("444", 230, "2026-12-02")] , signsOnDevice: 1 }));
  assert.equal(answer.state, "ok");
  assert.ok(answer.lines.some((l) => l.includes("“444”")));
});

/* ── P1-2: shape, cap, spoken form ─────────────────────── */

test("P1-2: the answer's shape — witnessed, words by kind, local line", () => {
  const answer = Core.answerForDay(baseInput({
    signs: [sign("444", 230, "2026-12-02")],
    notes: [{ words: "The gate was open.", civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 }],
    signsOnDevice: 1
  }));
  assert.equal(answer.lines[0], "This day stands witnessed in your record.");
  assert.ok(answer.lines.includes("Signs on this day:"));
  assert.ok(answer.lines.some((l) => l.startsWith("“444”")));
  assert.ok(answer.lines.includes("Notes on this day:"));
  assert.ok(answer.lines.some((l) => l.startsWith("“The gate was open.”")));
  assert.equal(answer.lines[answer.lines.length - 1], "Signs are kept on this device.");
});

test("P1-2: five per kind, the rest counted, all of them on asking", () => {
  const signs = [];
  for (let i = 1; i <= 7; i++) signs.push(sign("sign " + i, 230, "2026-12-02"));
  const capped = Core.answerForDay(baseInput({ signs, signsOnDevice: 7 }));
  assert.equal(capped.capped, true);
  assert.ok(capped.lines.some((l) => l.startsWith("and 2 more signs on this day")));
  assert.equal(capped.lines.filter((l) => l.startsWith("“sign ")).length, 5);
  const all = Core.answerForDay(baseInput({ signs, signsOnDevice: 7, showAll: true }));
  assert.equal(all.lines.filter((l) => l.startsWith("“sign ")).length, 7);
  assert.ok(!all.lines.some((l) => l.includes("more signs on this day")));
});

test("P1-2: the spoken form is short — witnessed line and counts, not the recital", () => {
  const signs = [sign("444", 227, "2026-11-29"), sign("444", 230, "2026-12-02"), sign("a long kept note of a sign", 230, "2026-12-02")];
  const index = Core.buildRepeatIndex(signs);
  const answer = Core.answerForDay(baseInput({
    signs: signs.filter((s) => s.patternDay === 230),
    signsOnDevice: 3,
    repeatIndex: index
  }));
  assert.ok(answer.spoken[0].startsWith("This day stands witnessed"));
  assert.ok(answer.spoken.some((l) => l.includes("stands on 2 days")));
  assert.ok(!answer.spoken.some((l) => l.includes("a long kept note")));
  assert.equal(answer.spoken[answer.spoken.length - 1], "The rest is on the screen.");
  assert.deepEqual(Core.spokenFull(answer), answer.lines);
});

test("P1-2: repeats name five dates and count the rest", () => {
  const signs = [];
  for (let d = 0; d < 8; d++) {
    const pd = 100 + d * 10;
    signs.push(sign("777", pd, Core.civilDateForPatternDay(2026, pd)));
  }
  signs.push(sign("777", 230, "2026-12-02"));
  const index = Core.buildRepeatIndex(signs);
  const answer = Core.answerForDay(baseInput({
    signs: signs.filter((s) => s.patternDay === 230),
    signsOnDevice: 9,
    repeatIndex: index
  }));
  const line = answer.lines.find((l) => l.includes("stands on 9 days"));
  assert.ok(line, "the repeat line stands");
  assert.ok(line.includes("and on 3 other days"));
});

/* ── P1-3: three distinct truths ───────────────────────── */

test("P1-3: empty, read whole, says exactly that and nothing else", () => {
  const answer = Core.answerForDay(baseInput({ witnessed: "unmarked" }));
  assert.equal(answer.state, "empty");
  assert.ok(answer.lines.includes("Nothing is kept for this day."));
  assert.ok(!answer.lines.some((l) => l.includes("could not be read")));
});

test("P1-3: unreadable whole says it could not be read, never that nothing is kept", () => {
  const answer = Core.answerForDay(baseInput({ reads: { signs: "failed", notes: "failed" } }));
  assert.equal(answer.state, "unreadable");
  assert.deepEqual(answer.lines, ["This day's record could not be read on this device. I am not saying nothing is kept there."]);
});

test("P1-3: a partial read answers with what could be read, and says so", () => {
  const answer = Core.answerForDay(baseInput({
    signs: [sign("444", 230, "2026-12-02")],
    signsOnDevice: 1,
    reads: { signs: "ok", notes: "partial" }
  }));
  assert.equal(answer.state, "partial");
  assert.ok(answer.lines.some((l) => l.startsWith("“444”")));
  assert.ok(answer.lines.includes("Part of this day's record could not be read on this device. Nothing was changed."));
  assert.ok(!answer.lines.includes("Nothing is kept for this day."));
});

/* ── P1-5: exact words, labelled near matches ──────────── */

test("P1-5: repeats are exact words only — 444 and 444! never merge", () => {
  const signs = [sign("444", 227, "2026-11-29"), sign("444!", 230, "2026-12-02"), sign("444", 230, "2026-12-02")];
  const index = Core.buildRepeatIndex(signs);
  const others = Core.repeatsOf("444", index, "p2026:230");
  assert.equal(others.length, 1);
  assert.equal(others[0].patternDay, 227);
  const rep = Core.answerRepeats({ day: DAY_230, signs: [sign("444", 230, "2026-12-02")], repeatIndex: index });
  assert.ok(rep.lines.some((l) => l.includes("also stands on") && l.includes("November 29, 2026")));
});

test("P1-5: a shared word is labelled a shared word, never a repeat", () => {
  const signs = [sign("the gate was open", 227, "2026-11-29"), sign("the gate held", 230, "2026-12-02")];
  const answer = Core.answerSharedWord({ words: "the gate was open", signs });
  assert.ok(answer.lines[0].includes("Signs sharing a word"));
  assert.ok(answer.lines[0].includes("not the same sign"));
  assert.ok(answer.lines.some((l) => l.includes("“the gate held”")));
});

/* ── P1-6: local-only honesty ──────────────────────────── */

test("P1-6: a device holding no signs names the device, not the day", () => {
  const answer = Core.answerForDay(baseInput({ signsOnDevice: 0 }));
  assert.ok(answer.lines.includes("No signs for this day are kept on this device."));
  assert.ok(!answer.lines.includes("Signs are kept on this device."));
});

/* ── the askings (P1-4) ────────────────────────────────── */

test("P1-4: the whole asking set parses, and other slices' sentences do not", () => {
  assert.deepEqual(Core.parseAsking("What happened here?"), { kind: "day" });
  assert.deepEqual(Core.parseAsking("what happened on December 2, 2026?"), { kind: "day-named", civilDate: "2026-12-02" });
  assert.deepEqual(Core.parseAsking("What happened on 2026-12-02"), { kind: "day-named", civilDate: "2026-12-02" });
  assert.deepEqual(Core.parseAsking("What happened on this day last year?"), { kind: "same-day", yearsBack: 1 });
  assert.deepEqual(Core.parseAsking("what happened on this day 5 years back?"), { kind: "same-day", yearsBack: 5 });
  assert.deepEqual(Core.parseAsking("What happened this Moon?"), { kind: "moon" });
  assert.deepEqual(Core.parseAsking("Has this happened before?"), { kind: "repeats" });
  assert.deepEqual(Core.parseAsking("When else did 444 happen?"), { kind: "repeats-words", words: "444" });
  assert.deepEqual(Core.parseAsking("Show me all of them"), { kind: "show-all" });
  assert.deepEqual(Core.parseAsking("Read it all"), { kind: "read-all" });
  assert.equal(Core.parseAsking("note this sign: 333"), null);
  assert.equal(Core.parseAsking("delete that sign"), null);
  assert.equal(Core.parseAsking(""), null);
  assert.equal(Core.parseCivilDate("February 30, 2026"), null);
});

/* ── the Moon roll-up and the Day Out of Time ──────────── */

test("the Moon roll-up counts kinds and names their days, no summary", () => {
  const answer = Core.answerForMoon({
    moonLabel: "Moon 9 · Return Path",
    signDays: [227, 230], signCount: 3, noteDays: [230], notesRead: "ok"
  });
  assert.ok(answer.lines.some((l) => l.startsWith("Signs stand on 2 days (3 kept)")));
  assert.ok(answer.lines.some((l) => l.startsWith("Notes stand on 1 day")));
  const empty = Core.answerForMoon({ moonLabel: "Moon 9", signDays: [], signCount: 0, noteDays: [], notesRead: "ok" });
  assert.ok(empty.lines.includes("Nothing is kept for this Moon yet."));
});

test("the Day Out of Time is answerable by its civil date and never numbered", () => {
  const dot = {
    civilDate: "2027-04-16", patternYear: 2026, patternDay: null,
    moon: null, moonDay: null, moonName: null, isDayOutOfTime: true, intercalary: true
  };
  assert.match(Core.dayLine(dot), /the Day Out of Time \(April 16, 2027\)/);
  assert.ok(!Core.dayLine(dot).includes("Pattern Day"));
  const answer = Core.answerForDay(baseInput({
    day: dot,
    signs: [Core.normalizeSign({ words: "11:11", civilDate: "2027-04-16", intercalary: true })],
    signsOnDevice: 1
  }));
  assert.ok(answer.lines.some((l) => l.startsWith("“11:11”")));
});

/* ── the layer's own fences ────────────────────────────── */

test("the layer is read-only and the companion layer loads it", () => {
  const layerSrc = fs.readFileSync(path.join(__dirname, "../docs/assets/js/sphere-answering.js"), "utf8");
  assert.ok(!layerSrc.includes(".put("), "no repository writes");
  assert.ok(!layerSrc.includes("setItem"), "no storage writes");
  assert.ok(!layerSrc.includes("removeItem"), "no storage erasures");
  const hostSrc = fs.readFileSync(path.join(__dirname, "../docs/assets/js/sphere-companion-layer.js"), "utf8");
  assert.ok(hostSrc.includes("sphere-answering-core.js"), "the core is loaded");
  assert.ok(hostSrc.includes("sphere-answering.js"), "the layer is loaded");
  assert.ok(hostSrc.includes("sphere-answering.css"), "the dress is loaded");
});
