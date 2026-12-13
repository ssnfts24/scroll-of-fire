"use strict";

/**
 * The Sitting — the led session built for teach.html
 * (Aaron, Dec 5, 2026: the manifestation page gets a massive
 * upgrade; "utmost useful"). Removed from teach.html by Aaron's
 * word on Dec 9, 2026; the module and these tests stand whole,
 * its carriage on the page does not (see the removal pin at the
 * foot of this file). The sitting walks the Living
 * Equation's five factors as five working steps, the Spark leads,
 * and the seal rides the standing Life Atlas road.
 *
 * Covers: the five steps in the Equation's order; state cleaning
 * (a stored draft can never smuggle in a sealed flag or an
 * out-of-range step); step completeness as real acts; the breath
 * timing; the witness note composed in the open (only what the
 * keeper wrote); the download text (the keeper's words first, the
 * footnotes standing under it, open steps named open, never filled
 * in); and the page wiring pins.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

const Sitting = require(path.join(JS, "manifest-sitting.js"));
const teachHtml = fs.readFileSync(path.join(DOCS, "teach.html"), "utf8");
const sittingSource = fs.readFileSync(path.join(JS, "manifest-sitting.js"), "utf8");

/* ------------------------------ the steps ------------------------------ */

test("the five steps are the Living Equation's five factors, in order", () => {
  assert.deepEqual(
    Sitting.STEPS.map(s => s.factor),
    ["Energy", "Information", "Intention", "Memory", "Flow"]
  );
  assert.equal(Sitting.SEAL_INDEX, 5);
});

test("lengths carry their breath counts", () => {
  assert.equal(Sitting.breathsTarget({ length: "short" }), 6);
  assert.equal(Sitting.breathsTarget({ length: "full" }), 12);
  assert.equal(Sitting.breathsTarget({ length: "open" }), 9);
  assert.equal(Sitting.breathsTarget({ length: "bogus" }), 12);
  assert.equal(Sitting.breathsTarget(null), 12);
});

/* ------------------------------ state ------------------------------ */

test("cleanState keeps a true draft and refuses a false one", () => {
  const good = Sitting.cleanState({
    version: 1,
    startedAt: "2026-12-05T17:00:00.000Z",
    stepIndex: 3,
    length: "short",
    breathsDone: 4,
    intention: "Finish the greenhouse roof",
    known: "The frame stands",
    anchor: "The bent nail by the door",
    sealed: false
  });
  assert.equal(good.stepIndex, 3);
  assert.equal(good.intention, "Finish the greenhouse roof");
  assert.equal(good.sealed, false);

  assert.equal(Sitting.cleanState(null), null);
  assert.equal(Sitting.cleanState({ version: 99 }), null);
  assert.equal(Sitting.cleanState("a string"), null);

  const clamped = Sitting.cleanState({ version: 1, stepIndex: 99, breathsDone: -4 });
  assert.equal(clamped.stepIndex, Sitting.SEAL_INDEX);
  assert.equal(clamped.breathsDone, 0);
});

test("each step completes only by its own act", () => {
  const s = Sitting.emptySitting("2026-12-05T17:00:00.000Z");
  for (let i = 0; i < 5; i++) assert.equal(Sitting.stepComplete(s, i), false);

  s.breathsDone = Sitting.breathsTarget(s);
  assert.equal(Sitting.stepComplete(s, 0), true);

  s.known = "The frame stands";
  assert.equal(Sitting.stepComplete(s, 1), true);

  s.intention = "Finish the greenhouse roof";
  assert.equal(Sitting.stepComplete(s, 2), true);
  assert.equal(Sitting.canSeal(s), true);

  s.anchor = "The bent nail by the door";
  assert.equal(Sitting.stepComplete(s, 3), true);

  s.firstStep = "Measure the south beam";
  assert.equal(Sitting.stepComplete(s, 4), true);
});

test("canSeal asks only for the intention: an honest sitting may leave steps open", () => {
  const s = Sitting.emptySitting("");
  assert.equal(Sitting.canSeal(s), false);
  s.intention = "One line";
  assert.equal(Sitting.canSeal(s), true);
  assert.equal(Sitting.canSeal(null), false);
});

/* ------------------------------ breath ------------------------------ */

test("breathPhaseAt walks in, hold, out, and counts whole breaths", () => {
  const p = Sitting.BREATH_PATTERN; // 4 + 2 + 6 = 12s
  assert.deepEqual(Sitting.breathPhaseAt(0, p), { phase: "in", progress: 0, breathsCompleted: 0 });
  assert.equal(Sitting.breathPhaseAt(2, p).phase, "in");
  assert.equal(Sitting.breathPhaseAt(5, p).phase, "hold");
  assert.equal(Sitting.breathPhaseAt(9, p).phase, "out");
  assert.equal(Sitting.breathPhaseAt(12, p).breathsCompleted, 1);
  assert.equal(Sitting.breathPhaseAt(25, p).breathsCompleted, 2);
  assert.equal(Sitting.breathPhaseAt(-3, p).breathsCompleted, 0);
});

/* ------------------------------ the note and the text ------------------------------ */

test("buildWitnessNote composes only what the keeper wrote", () => {
  const s = Sitting.emptySitting("");
  assert.equal(Sitting.buildWitnessNote(s), "");

  s.anchor = "The bent nail by the door";
  s.firstStep = "Measure the south beam";
  s.firstStepWhen = "tomorrow morning";
  s.witnessNote = "Shoulders dropped at the third breath.";

  const note = Sitting.buildWitnessNote(s);
  assert.match(note, /Anchor: The bent nail by the door\./);
  assert.match(note, /First step: Measure the south beam \(tomorrow morning\)\./);
  assert.match(note, /Shoulders dropped at the third breath\./);
  assert.ok(note.length <= 2000);
});

test("buildSittingText gives the sitting back, footnotes standing under it", () => {
  const s = Sitting.emptySitting("2026-12-05T17:00:00.000Z");
  s.intention = "Finish the greenhouse roof";
  s.breathsDone = 12;
  s.known = "The frame stands";

  const text = Sitting.buildSittingText(s, {
    dateLine: "Dec 5, 2026",
    coordinateLabel: "Moon 9 · Day 9 — Pattern Day 233",
    sealed: true
  });

  assert.match(text, /Your intention, in your words:\nFinish the greenhouse roof/);
  assert.match(text, /Reality = \(Energy × Information × Intention × Memory × Flow\)\^Consciousness/);
  assert.match(text, /Breaths followed: 12 of 12/);
  assert.match(text, /What is not known: \(left open\)/);
  assert.match(text, /sealed into your Life Atlas/);
  assert.match(text, /Footnotes/);
  assert.match(text, /CC BY-NC 4\.0/);
  assert.match(text, /claims no effect and proves\s*nothing/);
});

test("an unsealed sitting's text says so, plainly", () => {
  const s = Sitting.emptySitting("");
  s.intention = "One line";
  const text = Sitting.buildSittingText(s, { sealed: false });
  assert.match(text, /was not sealed/);
});

test("stepLine names the factor and the act, and the seal at the end", () => {
  const s = Sitting.emptySitting("");
  assert.match(Sitting.stepLine(s, "Luor"), /Luor leads: Energy — gather/);
  s.stepIndex = Sitting.SEAL_INDEX;
  assert.match(Sitting.stepLine(s, "Luor"), /witnessed into your record/);
  assert.match(Sitting.stepLine(null), /here to lead the sitting/);
});

/* ------------------------------ page wiring ------------------------------ */

test("teach.html no longer carries the Sitting (Aaron, Dec 9, 2026)", () => {
  /* Aaron's word, Dec 9, 2026: "Remove this off the visualizations
     page" — the Sitting's seat on teach.html (the Remnant Visual
     Exercise page) is removed: no panel, no controls, no module
     load. The module itself stands untouched in the tree, proven
     by every test in this file; only its carriage on the page is
     gone, and this pin keeps it gone until Aaron's word seats it
     again. */
  for (const id of [
    "msitPanel", "msitResume", "msitDoor", "msitIntention", "msitLength",
    "msitBegin", "msitFlow", "msitSparkLine", "msitProgress", "msitStep",
    "msitBack", "msitNext", "msitStop", "msitStatus"
  ]) {
    assert.ok(!teachHtml.includes(`id="${id}"`), `teach.html carries #${id} again`);
  }
  assert.ok(
    !teachHtml.includes("assets/js/manifest-sitting.js"),
    "the sitting module is not wired on teach.html"
  );
});

test("the sitting touches no network and no record format", () => {
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(sittingSource), "no network path");
  assert.ok(
    sittingSource.includes("sealSessionFromConsole"),
    "the seal rides the standing manifest-practice road"
  );
  assert.ok(
    !/buildSessionRecord|RECORD_SUBTYPE/.test(sittingSource),
    "the record shape is not rebuilt or redefined here"
  );
});
