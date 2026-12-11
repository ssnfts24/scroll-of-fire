"use strict";

/**
 * The Instrument Face — one room for the Sitting and the Governed
 * Session (Aaron, Dec 5, 2026: no scrolling, an app experience,
 * a really good instrument, easy and never a chore).
 *
 * Covers: the room's modes per page; the Spark's offer rules (the
 * fitting moments only, one at a time, a waved-away offer rests,
 * a played game rests the offers); the sounding summary in plain
 * words; and the page wiring pins (the door and the stage stand on
 * both pages, the stage starts hidden, the mode bar carries each
 * page's modes and Leave, the face's scripts and stylesheet load).
 * The Sitting's mode stood on teach.html until Aaron removed the
 * Sitting from that page on Dec 9, 2026; its absence there is
 * pinned below beside the Session's standing presence.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

const Face = require(path.join(JS, "instrument-face.js"));
const teachHtml = fs.readFileSync(path.join(DOCS, "teach.html"), "utf8");
const freqHtml = fs.readFileSync(path.join(DOCS, "systems/frequencies.html"), "utf8");

/* ------------------------------ the modes ------------------------------ */

test("the room's modes are the Sphere, the work, and the Echo", () => {
  assert.deepEqual(Face.modesFor("teach").map(m => m.key), ["sphere", "work", "echo"]);
  assert.deepEqual(Face.modesFor("teach").map(m => m.label), ["Sphere", "Sitting", "Echo"]);
  assert.deepEqual(Face.modesFor("freq").map(m => m.label), ["Sphere", "Session", "Echo"]);
});

/* ------------------------------ the offers ------------------------------ */

const base = {
  sittingStepIndex: -1,
  sittingSealed: false,
  governedComplete: false,
  draftStanding: false,
  echoPlayedThisVisit: false
};

test("the Spark offers the Duet at the fitting moments", () => {
  assert.equal(Face.offersFor({ ...base, sittingStepIndex: 4 }, []), "after-memory");
  assert.equal(Face.offersFor({ ...base, sittingStepIndex: 3 }, []), null);
  assert.equal(Face.offersFor({ ...base, sittingSealed: true }, []), "after-seal");
  assert.equal(Face.offersFor({ ...base, governedComplete: true }, []), "after-witness");
  assert.equal(Face.offersFor({ ...base, draftStanding: true }, []), "on-return");
  assert.equal(Face.offersFor(base, []), null);
});

test("a seal outranks the Memory offer, and a waved offer rests", () => {
  const state = { ...base, sittingStepIndex: 5, sittingSealed: true };
  assert.equal(Face.offersFor(state, []), "after-seal");
  assert.equal(Face.offersFor(state, ["after-seal"]), "after-memory");
  assert.equal(Face.offersFor(state, ["after-seal", "after-memory"]), null);
});

test("once the game is played this visit, the offers rest", () => {
  assert.equal(Face.offersFor({ ...base, sittingSealed: true, echoPlayedThisVisit: true }, []), null);
});

/* ------------------------------ the sounding line ------------------------------ */

test("the sounding summary speaks plainly", () => {
  assert.equal(Face.soundingSummary([]), "Nothing sounds.");
  assert.equal(
    Face.soundingSummary([{ hz: 432, level: 64, gate: "full" }]),
    "Sounding: 432 Hz."
  );
  assert.equal(
    Face.soundingSummary([
      { hz: 432, level: 64, gate: "full" },
      { hz: 528, level: 32, gate: "reduced" },
      { hz: 285, level: 64, gate: "held" }
    ]),
    "Sounding: 432 Hz · 528 Hz at the reduced gate · 1 held at the gate."
  );
  assert.equal(
    Face.soundingSummary([{ hz: 285, level: 0, gate: "full" }]),
    "Nothing sounds."
  );
});

/* ------------------------------ the wiring ------------------------------ */

for (const [name, html] of [["teach.html", teachHtml], ["frequencies.html", freqHtml]]) {
  test(`${name} carries the door and the one-screen stage`, () => {
    assert.ok(html.includes('id="faceDoor"'));
    assert.ok(html.includes('id="faceOpenBtn"'));
    assert.ok(html.includes('id="faceStage"'));
    assert.ok(/id="faceStage"[^>]*hidden/.test(html), "the stage starts hidden: entering is the keeper's act");
    assert.ok(html.includes('id="faceViz"'));
    assert.ok(html.includes('id="faceWorkSlot"'));
    assert.ok(html.includes('data-face-mode="sphere"'));
    assert.ok(html.includes('data-face-mode="echo"'));
    assert.ok(html.includes("data-face-leave"));
    assert.ok(html.includes("assets/js/instrument-viz.js"));
    assert.ok(html.includes("assets/js/instrument-face.js"));
    assert.ok(html.includes("assets/css/instrument-face.css"));
  });
}

test("the work modes are named for each page's own work", () => {
  assert.ok(freqHtml.includes('data-face-mode="work" aria-pressed="false">Session<'));
  /* teach.html's work mode was the Sitting. Aaron removed the
     Sitting from teach.html on Dec 9, 2026 ("Remove this off the
     visualizations page"), so the room there stands on the Sphere
     and the Echo alone, with no work mode at all. */
  assert.ok(!teachHtml.includes('data-face-mode="work"'), "teach.html carries no work mode");
  assert.ok(!teachHtml.includes('id="msitPanel"'), "teach.html carries no Sitting panel");
});
