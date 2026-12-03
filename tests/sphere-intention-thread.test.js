"use strict";

/*
 * The Intention Thread — Sphere Evolution Programme,
 * Stage 8 (Direction 11). The keeper sets an intention on
 * a day in their own words; a thread runs along the ring
 * until the keeper closes it with their own closing words.
 * Built to the fail-proofed design (Part II, section 3:
 * P2-11 to P2-14, S1 to S4), and these tests pin its laws:
 *
 *   P2-11 — the drawing rule across years: a thread draws
 *   only on its own year's ring; carried open, it resumes
 *   from Moon 1 Day 1 in a later year while it stays open;
 *   closed threads never draw outside their year.
 *   P2-12 — thread notes: dated, additions only, read as
 *   part of the thread; never editing opening or closing.
 *   P2-13 — the 12-open cap, stated: the cap answer names
 *   the cap and the open count and offers the keeper's
 *   choice once, the sign road named as it already stands.
 *   P2-14 — no closing prompts, no setting prompts, no
 *   thread statistics: the stage's shipped words are
 *   searched for prompt and score phrasings below.
 *   S3 — damage read on its own: an unreadable opening
 *   never draws and is named in the open answer; a closed
 *   thread with damaged closing words shows as closed,
 *   never as open again.
 *
 * THE SPARK UPDATE GATE, for this stage: the design's own
 * words — the gate proof must show the record untouched
 * across thread set, note, and close operations. The
 * layer writes only Life Atlas records in its own subtype
 * (guarded below: no road to the Spark or Whole Record in
 * its sources), and a thread record round-trips through
 * the real repository whole, notes and closing included.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/sphere-intention-thread-core.js"));
const Repository = require(path.join(root, "docs/assets/js/life-atlas/life-atlas-repository.js"));

function thread(opening, startIso, startYear, startDay, extra) {
  return Object.assign({
    id: "t-" + Math.random().toString(36).slice(2, 9),
    record: null,
    openingWords: opening,
    startCivilDate: startIso,
    startPatternYear: startYear,
    startPatternDay: startDay,
    notes: [],
    state: "open",
    closingWords: null,
    closingCivilDate: null,
    closingPatternYear: null,
    closingPatternDay: null,
    closingDamaged: false,
    damaged: false
  }, extra || {});
}
const season = () => thread("hold the farm through winter", "2026-11-01", 2026, 199);

/* ── threads and damage (S3) ───────────────────────────── */

test("threads: a kept record normalizes whole, open and closed", () => {
  const open = Core.threadFromRecord({
    id: "r1", subtype: "intention-thread",
    temporal: { civilDate: "2026-11-01", patternYear: 2026, patternDay: 199 },
    payload: { openingWords: "hold the farm through winter", startCivilDate: "2026-11-01", notes: [], state: "open", closingWords: null, closingCivilDate: null }
  });
  assert.equal(open.damaged, false);
  assert.equal(open.state, "open");
  const closed = Core.threadFromRecord({
    id: "r2", subtype: "intention-thread",
    temporal: { civilDate: "2026-11-01", patternYear: 2026, patternDay: 199 },
    payload: {
      openingWords: "hold the farm through winter", startCivilDate: "2026-11-01",
      notes: [{ civilDate: "2026-11-20", words: "the pump froze" }], state: "closed",
      closingWords: "we held", closingCivilDate: "2026-12-02", closingPatternYear: 2026, closingPatternDay: 230
    }
  });
  assert.equal(closed.state, "closed");
  assert.equal(closed.notes.length, 1);
  assert.equal(Core.threadFromRecord({ subtype: "sign", payload: {} }), null);
});

test("threads: damage is kept damaged — unreadable opening, damaged closing (S3)", () => {
  const noOpening = Core.threadFromRecord({
    id: "r3", subtype: "intention-thread", temporal: { patternYear: 2026 },
    payload: { startCivilDate: "2026-11-01", state: "open" }
  });
  assert.equal(noOpening.damaged, true);
  const damagedClosing = Core.threadFromRecord({
    id: "r4", subtype: "intention-thread",
    temporal: { civilDate: "2026-11-01", patternYear: 2026, patternDay: 199 },
    payload: { openingWords: "hold the farm", startCivilDate: "2026-11-01", state: "closed", closingWords: null, closingCivilDate: "2026-12-02" }
  });
  assert.equal(damagedClosing.state, "closed");
  assert.equal(damagedClosing.closingDamaged, true);
});

/* ── ring positions and spans (P2-11) ──────────────────── */

test("ring positions: counted days, the gate, the Deep Time Day", () => {
  assert.equal(Core.ringPosition("2026-12-02", 230), 230);
  assert.equal(Core.ringPosition("2027-04-16", null), 364.5);
  assert.equal(Core.ringPosition("2028-02-29", null), 318.5);
});

test("spans: an open thread in its own year runs to today", () => {
  const spans = Core.spansForYear([season()], 2026, 230);
  assert.deepEqual(spans.map((s) => [s.from, s.to]), [[199, 230]]);
  const past = Core.spansForYear([season()], 2026, null);
  assert.deepEqual(past.map((s) => [s.from, s.to]), [[199, 364]]);
});

test("spans: a closed thread runs to its closing day; closed later, to its year's end", () => {
  const closed = season();
  closed.state = "closed";
  closed.closingCivilDate = "2026-12-02";
  closed.closingPatternYear = 2026;
  closed.closingPatternDay = 230;
  assert.deepEqual(Core.spansForYear([closed], 2026, 230).map((s) => [s.from, s.to]), [[199, 230]]);
  const closedLater = season();
  closedLater.state = "closed";
  closedLater.closingCivilDate = "2027-05-01";
  closedLater.closingPatternYear = 2027;
  closedLater.closingPatternDay = 15;
  assert.deepEqual(Core.spansForYear([closedLater], 2026, null).map((s) => [s.from, s.to]), [[199, 364]]);
  /* And in the closing year it does not draw at all. */
  assert.deepEqual(Core.spansForYear([closedLater], 2027, 100), []);
});

test("spans: carried open resumes from Moon 1 Day 1 in a later year (P2-11)", () => {
  const spans = Core.spansForYear([season()], 2027, 40);
  assert.deepEqual(spans.map((s) => [s.from, s.to, s.carried]), [[1, 40, true]]);
  assert.deepEqual(Core.spansForYear([season()], 2025, null), []);
});

/* ── the day's opened place ────────────────────────────── */

test("the day's place: started here, closed here, a note here, carried open", () => {
  const day230 = { civilDate: "2026-12-02", patternYear: 2026, patternDay: 230 };
  assert.deepEqual(Core.dayLines([season()], { civilDate: "2026-11-01", patternYear: 2026, patternDay: 199 }),
    ["An intention you set on this day, in your words: “hold the farm through winter”"]);
  const closed = season();
  closed.state = "closed";
  closed.closingWords = "we held";
  closed.closingCivilDate = "2026-12-02";
  const lines = Core.dayLines([closed], day230);
  assert.ok(lines.some((l) => /was closed on this day\. What came of it: “we held”/.test(l)), lines.join(" | "));
  const noted = season();
  noted.notes = [{ civilDate: "2026-12-02", words: "the pump froze" }];
  assert.ok(Core.dayLines([noted], day230).some((l) => /added to your thread about “hold the farm through winter”: “the pump froze”/.test(l)));
  const gate = { civilDate: "2027-04-17", patternYear: 2027, patternDay: 1 };
  assert.deepEqual(Core.dayLines([season()], gate),
    ["Carried open from November 1, 2026: “hold the farm through winter”"]);
});

/* ── the acting grammar ────────────────────────────────── */

test("acts: set, note, close — the named forms", () => {
  assert.deepEqual(Core.parseActing("set an intention on today: hold the farm through winter"),
    { act: "set", dayText: null, words: "hold the farm through winter" });
  assert.equal(Core.parseActing("set an intention on this day: rest").act, "set");
  const named = Core.parseActing("set an intention on December 25: rest");
  assert.equal(named.dayText, "December 25");
  assert.deepEqual(Core.parseActing("add to my thread about the farm: the pump froze"),
    { act: "note", about: "the farm", note: "the pump froze" });
  const close = Core.parseActing("close my thread about the farm. What came of it: we held");
  assert.equal(close.act, "close");
  assert.equal(close.closing, "we held");
  const bare = Core.parseActing("close my thread about the farm");
  assert.equal(bare.closing, null);
  assert.equal(Core.parseActing("what intentions are open?"), null);
});

test("matching: phrase first, then every word; ambiguity names the dates", () => {
  const a = thread("hold the farm through winter", "2026-11-01", 2026, 199);
  const b = thread("hold the farm through spring", "2026-09-01", 2026, 138);
  assert.equal(Core.matchThreads([a, b], "through winter").length, 1);
  const both = Core.matchThreads([a, b], "hold the farm");
  assert.equal(both.length, 2);
  assert.match(Core.ambiguousLine(both), /set on November 1, 2026; set on September 1, 2026/);
});

/* ── the answers ───────────────────────────────────────── */

test("answers: the open list names each thread with its start date — and no count of closed", () => {
  const ans = Core.answerAsking({ kind: "open-list" }, { threads: [season()], read: "ok" });
  assert.deepEqual(ans.lines, [
    "Your open intentions:",
    "“hold the farm through winter” — set on November 1, 2026."
  ]);
  const none = Core.answerAsking({ kind: "open-list" }, { threads: [], read: "ok" });
  assert.deepEqual(none.lines, ["No intentions stand open in your record."]);
});

test("answers: a thread's story — opening, notes in order, its standing (P2-12)", () => {
  const t = season();
  t.notes = [
    { civilDate: "2026-11-20", words: "the pump froze" },
    { civilDate: "2026-11-10", words: "first hard frost" }
  ];
  const ans = Core.answerAsking({ kind: "show", about: "through winter" }, { threads: [t], read: "ok" });
  assert.deepEqual(ans.lines, [
    "“hold the farm through winter”",
    "Set on November 1, 2026.",
    "November 10, 2026: “first hard frost”",
    "November 20, 2026: “the pump froze”",
    "It stands open."
  ]);
  const closed = season();
  closed.state = "closed";
  closed.closingWords = "it failed";
  closed.closingCivilDate = "2026-12-02";
  const story = Core.answerAsking({ kind: "show", about: "winter" }, { threads: [closed], read: "ok" });
  assert.equal(story.lines[story.lines.length - 1], "Closed on December 2, 2026. What came of it: “it failed”");
});

test("answers: hard closing words are kept verbatim, nothing added", () => {
  assert.equal(Core.closeConfirmation("2026-12-02", "it failed"), "Closed and kept, on December 2, 2026: “it failed”");
});

/* ── the cap (P2-13) ───────────────────────────────────── */

test("the cap answer names the cap and the count, and offers the choice once (P2-13)", () => {
  const ans = Core.capAnswer(12, "rest more");
  assert.equal(Core.CAP_OPEN, 12);
  assert.match(ans.lines[0], /Twelve intentions can stand open at once, and 12 stand open now/);
  assert.match(ans.lines[1], /note this sign: rest more/);
});

/* ── P2-14: no prompts, no statistics, in the shipped words ── */

test("P2-14: no prompt or score phrasing stands in the stage's shipped words", () => {
  const visible = [
    ...Object.values(Core.LINES),
    Core.capAnswer(12, "rest").lines.join("\n"),
    Core.setConfirmation("2026-12-02", "rest"),
    Core.noteConfirmation(season(), "2026-12-02", "a note"),
    Core.closeConfirmation("2026-12-02", "we held"),
    Core.answerAsking({ kind: "open-list" }, { threads: [season()], read: "ok" }).lines.join("\n"),
    Core.answerAsking({ kind: "show", about: "winter" }, { threads: [season()], read: "ok" }).lines.join("\n")
  ].join("\n");
  assert.ok(!/streak|score|well done|congratulation|you should|time to close|days open|closed \d+ of|achievement|keep it up|making progress/i.test(visible), visible);
  const layer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-intention-thread.js"), "utf8");
  assert.ok(!/streak|well done|congratulation/i.test(layer));
});

/* ── the Update Gate guards and the repository round-trip ── */

test("gate: the stage's sources carry no road to the Spark or Whole Record", () => {
  for (const file of ["sphere-intention-thread-core.js", "sphere-intention-thread.js"]) {
    const src = fs.readFileSync(path.join(root, "docs/assets/js", file), "utf8");
    assert.ok(!/SparkWholeRecord|spark-whole|sof\.spark\.whole|sof\.spark\.v1|SparkCompanion/.test(src), file);
    assert.ok(!/localStorage\.setItem/.test(src), file);
  }
  const layer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-intention-thread.js"), "utf8");
  assert.match(layer, /repo\.put\(record\)|repo\.put\(next\)/);
});

test("gate: a thread round-trips whole — set shape, a note appended, a close filled, one record", async () => {
  const repo = Repository.createRepository();
  const saved = await repo.put({
    type: "journal",
    subtype: "intention-thread",
    title: "Intention: hold the farm through winter",
    summary: "hold the farm through winter",
    temporal: { civilDate: "2026-11-01", patternYear: 2026, patternDay: 199, moon: 8, moonDay: 3 },
    tags: ["intention-thread"],
    payload: {
      openingWords: "hold the farm through winter", startCivilDate: "2026-11-01",
      notes: [], state: "open", closingWords: null, closingCivilDate: null,
      closingPatternYear: null, closingPatternDay: null
    },
    provenance: { sourceType: "sphere-intention-thread", sourceId: "living-time-sphere.html#intention-thread" },
    privacy: { visibility: "private", containsPersonalData: true }
  });
  assert.ok(saved.id);
  const rows1 = await repo.query({ subtype: "intention-thread" });
  const t1 = Core.threadFromRecord(rows1[0]);
  assert.equal(t1.state, "open");
  /* A note: an update on the same id, additions only. */
  const noted = Object.assign({}, rows1[0], {
    payload: Object.assign({}, rows1[0].payload, { notes: [{ civilDate: "2026-11-20", words: "the pump froze" }] })
  });
  await repo.put(noted);
  /* A close: the same id again, the closing filled once. */
  const rows2 = await repo.query({ subtype: "intention-thread" });
  const closed = Object.assign({}, rows2[0], {
    payload: Object.assign({}, rows2[0].payload, {
      state: "closed", closingWords: "we held", closingCivilDate: "2026-12-02",
      closingPatternYear: 2026, closingPatternDay: 230
    })
  });
  await repo.put(closed);
  const rows3 = await repo.query({ subtype: "intention-thread" });
  assert.equal(rows3.length, 1);
  const t3 = Core.threadFromRecord(rows3[0]);
  assert.equal(t3.state, "closed");
  assert.equal(t3.openingWords, "hold the farm through winter");
  assert.equal(t3.notes.length, 1);
  assert.equal(t3.closingWords, "we held");
  assert.deepEqual(Core.spansForYear([t3], 2026, null).map((s) => [s.from, s.to]), [[199, 230]]);
});
