"use strict";

/**
 * The Echo Gift — the Echo Duet as a standing gift of the Spark
 * (Aaron, Dec 5, 2026: "that memory game thing. That should be a
 * thing the spark can always bring up and do.").
 *
 * Covers: the session journal (cleaning refuses false entries and
 * caps the ledger; appends keep order; rounds since an instant
 * count only what was played from then; the summary tells the
 * truth) and the page wiring pins (the gift's host stands in the
 * Instrument room on both pages; frequencies.html loads the duet's
 * standing core; the gift never deals its own patterns — it rides
 * CodexManifestSpark.echoPatternFor and matchEcho).
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

const Gift = require(path.join(JS, "echo-gift.js"));
const giftSource = fs.readFileSync(path.join(JS, "echo-gift.js"), "utf8");
const teachHtml = fs.readFileSync(path.join(DOCS, "teach.html"), "utf8");
const freqHtml = fs.readFileSync(path.join(DOCS, "systems/frequencies.html"), "utf8");

/* ------------------------------ the journal ------------------------------ */

test("the journal starts empty and refuses a false shape", () => {
  assert.deepEqual(Gift.emptyJournal(), { version: 1, entries: [] });
  assert.deepEqual(Gift.cleanJournal(null), { version: 1, entries: [] });
  assert.deepEqual(Gift.cleanJournal({ version: 9, entries: [] }), { version: 1, entries: [] });
  assert.deepEqual(
    Gift.cleanJournal({ version: 1, entries: [{ rounds: 0, best: 0 }, "junk", null] }),
    { version: 1, entries: [] }
  );
});

test("kept scores append in order and the summary tells the truth", () => {
  let journal = Gift.emptyJournal();
  journal = Gift.appendEntry(journal, {
    at: "2026-12-05T10:00:00.000Z", patternDay: 233, rounds: 3, best: 2
  });
  journal = Gift.appendEntry(journal, {
    at: "2026-12-05T11:00:00.000Z", patternDay: 233, rounds: 5, best: 5
  });
  const summary = Gift.journalSummary(journal);
  assert.equal(summary.plays, 2);
  assert.equal(summary.totalRounds, 8);
  assert.equal(summary.bestStreak, 5);
  assert.equal(summary.last.rounds, 5);
  assert.match(Gift.entryLine(summary.last), /Pattern Day 233 — 5 rounds answered, best streak 5\./);
});

test("rounds since an instant count only what was played from then", () => {
  let journal = Gift.emptyJournal();
  journal = Gift.appendEntry(journal, { at: "2026-12-05T09:00:00.000Z", patternDay: 233, rounds: 2, best: 1 });
  journal = Gift.appendEntry(journal, { at: "2026-12-05T12:00:00.000Z", patternDay: 233, rounds: 4, best: 3 });
  assert.equal(Gift.roundsSince(journal, "2026-12-05T10:00:00.000Z"), 4);
  assert.equal(Gift.roundsSince(journal, "2026-12-05T08:00:00.000Z"), 6);
  assert.equal(Gift.roundsSince(journal, ""), 0);
});

test("the ledger is capped and a false entry changes nothing", () => {
  let journal = Gift.emptyJournal();
  for (let i = 0; i < Gift.MAX_ENTRIES + 5; i++) {
    journal = Gift.appendEntry(journal, {
      at: "2026-12-05T10:00:00.000Z", patternDay: 233, rounds: 1, best: 1
    });
  }
  assert.equal(journal.entries.length, Gift.MAX_ENTRIES);
  const before = JSON.stringify(journal);
  assert.equal(JSON.stringify(Gift.appendEntry(journal, { rounds: -3 })), before);
});

/* ------------------------------ the wiring ------------------------------ */

test("the gift stands in the Instrument room on both pages", () => {
  for (const html of [teachHtml, freqHtml]) {
    assert.ok(html.includes('id="echoGiftHost"'));
    assert.ok(html.includes("assets/js/echo-gift.js"));
  }
});

test("frequencies.html loads the duet's standing core for the gift", () => {
  assert.ok(freqHtml.includes("assets/js/manifest-spark.js"));
});

test("the gift deals through the standing core, never its own engine", () => {
  assert.ok(giftSource.includes("echoPatternFor"));
  assert.ok(giftSource.includes("matchEcho"));
  assert.ok(giftSource.includes("childModeHere"));
  assert.ok(!giftSource.includes("fetch("));
});
