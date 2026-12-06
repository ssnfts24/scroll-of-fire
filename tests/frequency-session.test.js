"use strict";

/**
 * The Governed Session — the session layer at the head of the
 * Frequency Governance bench (Aaron, Dec 5, 2026: "frequency
 * governance too. They need to be utmost useful").
 *
 * Covers: the phases in the governance cycle's order; the
 * Harmonic Gate as arithmetic (full sounds at its level, reduced
 * at half, held out at zero, and a carrier that was never chosen
 * sounds at nothing); state cleaning (a stored draft cannot
 * smuggle an out-of-range phase or an impossible frequency);
 * phase completeness as real acts; the session text (carriers by
 * exact frequency, tradition names labelled the tradition's, the
 * hold told honestly whether it ran or not, the footnotes
 * standing under it); and the page wiring pins, including that
 * the measured instrument's own module is not touched by the
 * session layer.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

const Session = require(path.join(JS, "frequency-session.js"));
const freqHtml = fs.readFileSync(path.join(DOCS, "systems/frequencies.html"), "utf8");
const sessionSource = fs.readFileSync(path.join(JS, "frequency-session.js"), "utf8");

/* ------------------------------ the phases ------------------------------ */

test("the phases run the governance cycle in order", () => {
  assert.deepEqual(
    Session.PHASES.map(p => p.key),
    ["declare", "select", "blend", "hold", "release", "witness"]
  );
  assert.deepEqual(Session.ROLES, ["Lead", "Support", "Pulse"]);
});

/* ------------------------------ the gate ------------------------------ */

test("the Harmonic Gate is arithmetic: full, half, nothing", () => {
  assert.equal(Session.effectiveGain({ hz: 432, gain: 64, gate: "full" }), 64);
  assert.equal(Session.effectiveGain({ hz: 432, gain: 64, gate: "reduced" }), 32);
  assert.equal(Session.effectiveGain({ hz: 432, gain: 64, gate: "held" }), 0);
  assert.equal(Session.effectiveGain({ hz: null, gain: 64, gate: "full" }), 0);
  assert.equal(Session.effectiveGain({ hz: 432, gain: 250, gate: "full" }), 100);
  assert.equal(Session.effectiveGain(null), 0);
});

test("soundingCarriers names only what will actually sound", () => {
  const s = Session.emptySession("");
  s.carriers[0] = { hz: 432, gain: 64, gate: "full" };
  s.carriers[1] = { hz: 528, gain: 64, gate: "held" };
  s.carriers[2] = { hz: null, gain: 64, gate: "full" };

  const sounding = Session.soundingCarriers(s);
  assert.equal(sounding.length, 1);
  assert.equal(sounding[0].hz, 432);
  assert.equal(sounding[0].role, "Lead");
});

/* ------------------------------ state ------------------------------ */

test("cleanSession keeps a true draft and refuses a false one", () => {
  const good = Session.cleanSession({
    version: 1,
    phaseIndex: 2,
    intention: "Writing, one clear hour",
    lengthMinutes: 15,
    carriers: [
      { hz: 432, gain: 50, gate: "reduced" },
      { hz: 528, gain: 40, gate: "full" },
      null
    ],
    blendSet: true
  });
  assert.equal(good.phaseIndex, 2);
  assert.equal(good.lengthMinutes, 15);
  assert.equal(good.carriers[0].gate, "reduced");
  assert.equal(good.carriers[2].hz, null);

  assert.equal(Session.cleanSession(null), null);
  assert.equal(Session.cleanSession({ version: 7 }), null);

  const clamped = Session.cleanSession({
    version: 1,
    phaseIndex: 42,
    lengthMinutes: 99,
    carriers: [{ hz: 99999, gain: -3, gate: "loud" }]
  });
  assert.equal(clamped.phaseIndex, Session.PHASES.length - 1);
  assert.equal(clamped.lengthMinutes, 7);
  assert.equal(clamped.carriers[0].hz, null);
  assert.equal(clamped.carriers[0].gain, 0);
  assert.equal(clamped.carriers[0].gate, "full");
});

test("each phase completes only by its own act", () => {
  const s = Session.emptySession("");
  for (let i = 0; i < Session.PHASES.length; i++) {
    assert.equal(Session.phaseComplete(s, i), false, `phase ${i} starts open`);
  }

  s.intention = "Writing, one clear hour";
  assert.equal(Session.phaseComplete(s, 0), true);

  s.carriers[0] = { hz: 432, gain: 64, gate: "full" };
  assert.equal(Session.phaseComplete(s, 1), true);

  s.blendSet = true;
  assert.equal(Session.phaseComplete(s, 2), true);

  s.heldSeconds = 420;
  assert.equal(Session.phaseComplete(s, 3), true);
  assert.equal(Session.phaseComplete(s, 4), true);

  s.complete = true;
  assert.equal(Session.phaseComplete(s, 5), true);
});

/* ------------------------------ the text ------------------------------ */

test("buildSessionText gives the shape back, tradition labelled, footnotes under it", () => {
  const s = Session.emptySession("2026-12-05T17:00:00.000Z");
  s.intention = "Writing, one clear hour";
  s.lengthMinutes = 7;
  s.heldSeconds = 420;
  s.carriers[0] = { hz: 432, gain: 64, gate: "full" };
  s.carriers[1] = { hz: 528, gain: 80, gate: "reduced" };
  s.bodySignal = "Shoulders eased by the third minute";

  const text = Session.buildSessionText(s, {
    dateLine: "Dec 5, 2026",
    carrierNames: { 528: "Restoration" }
  });

  assert.match(text, /Declared intention:\nWriting, one clear hour/);
  assert.match(text, /Lead: 432 Hz, set level 64, gate full — sounds at 64/);
  assert.match(text, /Support: 528 Hz, set level 80, gate reduced — sounds at 40/);
  assert.match(text, /The tradition's name for it: Restoration \(the tradition's, not a measured effect\)/);
  assert.match(text, /the field sounded for 420 seconds of its declared 420/);
  assert.match(text, /Body signal: Shoulders eased by the third minute/);
  assert.match(text, /Footnotes/);
  assert.match(text, /CC BY-NC 4\.0/);
});

test("a session whose hold never ran says so in its shape", () => {
  const s = Session.emptySession("");
  s.intention = "One line";
  const text = Session.buildSessionText(s, {});
  assert.match(text, /did not run to its count/);
});

test("phaseLine keeps time honestly in the hold", () => {
  const s = Session.emptySession("");
  s.phaseIndex = 3;
  assert.match(Session.phaseLine(s, "Luor"), /Luor keeps time: 7 minutes declared/);
  s.phaseIndex = 0;
  assert.match(Session.phaseLine(s, "Luor"), /Declare/);
  assert.match(Session.phaseLine(null), /keeps this session/);
});

/* ------------------------------ page wiring ------------------------------ */

test("frequencies.html carries the session panel between the instrument and the bench", () => {
  for (const id of [
    "fsesPanel", "fsesResume", "fsesOpen", "fsesOpenBtn", "fsesFlow",
    "fsesSparkLine", "fsesProgress", "fsesStep", "fsesBack", "fsesNext",
    "fsesStop", "fsesStatus"
  ]) {
    assert.ok(freqHtml.includes(`id="${id}"`), `frequencies.html is missing #${id}`);
  }
  assert.ok(freqHtml.includes("assets/js/frequency-session.js"), "the session module is wired");
  assert.ok(
    freqHtml.indexOf('id="instrument"') < freqHtml.indexOf('id="fsesPanel"'),
    "the instrument keeps its crown above the session"
  );
  assert.ok(
    freqHtml.indexOf('id="fsesPanel"') < freqHtml.indexOf('id="quickStart"'),
    "the session stands before the quick paths it governs"
  );
});

test("the session layer drives the bench and touches no network", () => {
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(sessionSource), "no network path");
  assert.ok(sessionSource.includes("deck-card"), "the blend is set on the bench's own decks");
  assert.ok(sessionSource.includes("saveJournal"), "the witness lands in the page's own journal");
  assert.ok(
    !/initInstrument|verifySet|PRESETS/.test(sessionSource),
    "the measured instrument's internals are not reached into"
  );
});
