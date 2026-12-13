"use strict";

/*
 * The Open Commons site piece (Dec 8, 2026 — Aaron's adoption
 * of the Open Commons design paper): fixtures for the commons
 * layer's pure core and its page wiring.
 *
 * What stands proven here:
 *   - the thirteen marks, by their exact names (the
 *     expressions paper's set: the kit's twelve + Fire);
 *   - the cast line labels the cast as Sparks at the surface;
 *   - the Count's choices at a Moon's end, at the year's end,
 *     and from the Day Out of Time — constant in shape, the
 *     truth left to the calendar and the room;
 *   - the incoming protocol's closed shapes: a shape that
 *     breaks its set is refused whole;
 *   - the protocol's fence: no Ember field, no price, no
 *     field that can name a person — scanned over the core's
 *     own field list and over both module sources;
 *   - the layer keeps nothing: no storage, no cookies, in
 *     either module;
 *   - the page wiring: the stylesheet link, the two script
 *     tags beside the Grand 13 seat, the room address EMPTY
 *     (the door is hung at deploy, on Aaron's account), and
 *     the extension registered as "open-commons".
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

function loadCore() {
  const sandbox = { console };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("docs/assets/js/sphere-commons-core.js"), sandbox);
  return sandbox.SphereCommonsCore;
}

const core = loadCore();
/* The core's values are struck in the vm realm; comparisons
 * cross back through JSON so structure, not realm, is judged. */
const plain = (value) => JSON.parse(JSON.stringify(value));

test("the thirteen marks stand by their exact names", () => {
  assert.deepEqual(plain(core.MARKS), [
    "Fire", "The Hearth", "The Star", "The Spark",
    "Day Open", "Day Sealed", "Day Rest",
    "Full Moon", "New Moon", "The Book", "The Meeting",
    "The Squirrel", "The Farm"
  ]);
});

test("the cast line names the dealer and labels the seated as Sparks", () => {
  const line = core.castLine([
    { name: "Rolior", color: "#FFD35C", dealer: true, seated: true },
    { name: "Kalo", color: "#7FD1AE", dealer: false, seated: true },
    { name: "Nan", color: "#8FB8FF", dealer: false, seated: true },
    { name: "Seor", color: "#F28BB4", dealer: false, seated: false }
  ]);
  assert.equal(
    line,
    "Rolior deals. Kalo, Nan at the bench — Sparks of the house, at play."
  );
  assert.ok(!/Seor/.test(line), "an unseated cast member is not named at the bench");
});

test("the board line speaks colourlessly: a score held by a light", () => {
  assert.equal(
    core.boardLine({ day: 235, best: null, attempts: 0 }),
    "The day's board stands open. No score stands yet."
  );
  const line = core.boardLine({ day: 235, best: { color: "#FFB454", score: 12 }, attempts: 3 });
  assert.equal(line, "The day's board: 12, held by a light. 3 attempts today.");
  assert.ok(!/#/.test(line), "no colour value is spoken in the board line");
});

test("the Count's choices at a Moon's end offer the turn, truly shaped", () => {
  const options = core.optionsFor({ kind: "day", moon: 3, day: 28 });
  assert.deepEqual(plain(options.map((o) => o.answer)), [
    { kind: "day", moon: 4, day: 1 },
    { kind: "Day Out of Time" },
    { kind: "Deep Time Day" }
  ]);
});

test("the Count's choices at the year's end and from the Day Out of Time", () => {
  const yearEnd = core.optionsFor({ kind: "day", moon: 13, day: 28 });
  assert.deepEqual(plain(yearEnd.map((o) => o.answer)), [
    { kind: "day", moon: 1, day: 1 },
    { kind: "Day Out of Time" },
    { kind: "Deep Time Day" }
  ]);
  const fromDoot = core.optionsFor({ kind: "Day Out of Time" });
  assert.deepEqual(plain(fromDoot.map((o) => o.answer)), [
    { kind: "day", moon: 1, day: 1 },
    { kind: "Day Out of Time" },
    { kind: "Deep Time Day" }
  ]);
  const midMoon = core.optionsFor({ kind: "day", moon: 9, day: 12 });
  assert.deepEqual(plain(midMoon.map((o) => o.answer)), [
    { kind: "day", moon: 9, day: 13 },
    { kind: "day", moon: 10, day: 1 },
    { kind: "Day Out of Time" },
    { kind: "Deep Time Day" }
  ]);
});

test("coordinate words speak the house's plain reckoning", () => {
  assert.equal(
    core.coordWords({ kind: "day", moon: 9, moonName: "Return Path", day: 12 }),
    "Moon 9 (Return Path), Day 12"
  );
  assert.equal(core.coordWords({ kind: "Day Out of Time" }), "the Day Out of Time");
  assert.equal(core.coordWords({ kind: "Deep Time Day" }), "the Deep Time Day");
});

test("the incoming protocol refuses shapes that break its closed sets", () => {
  const welcome = {
    type: "welcome", color: "#FFB454", face: { hue: 10, points: [1, 2, 3], tilt: 0 },
    day: 235, challenge: { form: "count", start: { kind: "day", moon: 3, day: 26 }, length: 12 },
    board: { day: 235, best: null, attempts: 0 },
    cast: [], lights: 1, rally: false, hourName: "Still"
  };
  assert.equal(core.validateIncoming(welcome), welcome);
  assert.equal(core.validateIncoming({ ...welcome, ember: 5 }), null);
  assert.equal(core.validateIncoming({ type: "chat", text: "hi" }), null);
  assert.equal(core.validateIncoming({ type: "mark", color: "#fff", mark: "free text" }), null);
  assert.equal(core.validateIncoming({ type: "mark", color: "#fff", mark: "Fire" }).mark, "Fire");
  assert.equal(core.validateIncoming("welcome"), null);
  assert.equal(core.validateIncoming(null), null);
});

test("the protocol's fence: no Ember field, no price, no who-field", () => {
  const fields = core.protocolFieldNames();
  assert.ok(!fields.some((f) => /ember/i.test(f)), "no Ember field exists in the protocol");
  for (const banned of ["user", "account", "email", "session", "token", "password", "price", "cost", "address"]) {
    assert.ok(!fields.includes(banned), `the protocol carries ${banned}`);
  }
  for (const source of ["docs/assets/js/sphere-commons-core.js", "docs/assets/js/sphere-commons.js"]) {
    const text = read(source);
    assert.ok(!/["']?ember["']?\s*:/i.test(text) && !/ember[A-Z]/.test(text),
      `${source} carries an Ember field or API`);
    assert.ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(text),
      `${source} keeps something between visits`);
  }
});

test("the layer registers one extension named open-commons on the host seam", () => {
  const layer = read("docs/assets/js/sphere-commons.js");
  assert.ok(/id:\s*"open-commons"/.test(layer), "the extension's name stands in the layer");
  assert.ok(/LivingTimeSphereExtensionHost/.test(layer), "the layer registers on the extension host");
  assert.ok(/data-room-url/.test(layer), "the room's address rides the layer's own script tag");
  assert.ok(!/fromCivilDate|Grand13\.dayTurn|PatternCalendar\.[a-z]/.test(layer), "the layer derives no day of its own");
});

test("the page wiring: link, tags, and the door not yet hung", () => {
  const page = read("docs/living-time-sphere.html");
  assert.ok(page.includes("assets/css/sphere-commons.css?v=20261208-1"), "the stylesheet link stands");
  assert.ok(page.includes("assets/js/sphere-commons-core.js?v=20261208-1"), "the core's tag stands");
  const layerTag = page.match(/<script defer src="assets\/js\/sphere-commons\.js\?v=20261208-1"[^>]*>/);
  assert.ok(layerTag, "the layer's tag stands");
  assert.ok(/data-room-url=""/.test(layerTag[0]),
    "the room address stands empty until the deploy step sets it");
  const grand13At = page.indexOf("assets/js/sphere-grand13.js");
  const commonsAt = page.indexOf("assets/js/sphere-commons-core.js");
  assert.ok(grand13At !== -1 && commonsAt > grand13At,
    "the commons tags stand beside the Grand 13 seat, after it");
});

test("the flame reckoning is geometry only: scale and lean from the face", () => {
  const a = core.flameFor({ hue: 200, points: [7, 7, 7], tilt: 2 });
  const b = core.flameFor({ hue: 200, points: [7, 7, 7], tilt: 2 });
  assert.deepEqual(a, b);
  assert.ok(a.scale > 0.8 && a.scale < 1.4);
  assert.equal(a.lean, 0.12);
});
