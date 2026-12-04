"use strict";

/*
 * The Sky over the farm — Sphere Evolution Programme, Stage 3
 * (Aaron, Dec 2, 2026), built to the sky paper on its Fork B:
 * Orrery Mode's rework has not landed on main, so the stage
 * stands as a proven prototype — the Moon piece only, no
 * planet work, no conditional touch.
 *
 * These tests pin the paper's proofs:
 *
 *   RE-PINNED Dec 3, 2026 under the ONE LUNAR AUTHORITY
 *   ruling: the Sphere read the Moon three ways at once, and
 *   Aaron ordered one reckoning. The fixtures below are now
 *   worked out with the authority (the sky engine's computed
 *   phase, via CodexLunarAuthority) at each day's local
 *   midnight (America/Los_Angeles). They were the synodic
 *   count's numbers (lunar-at-equinox.js) until today; the
 *   count's names happened to agree on these days, its
 *   percents and ages did not (Dec 2: the count said 47.1%
 *   at age 22.4; the computed sky says 39.4% at 23.2).
 *   Section 7.3 — past and future honesty (the layer shows
 *   exactly what the authority returns, for 1900 and 2100
 *   alike); the lit side drawn from the same numbers (waxing
 *   lit on the right, waning on the left, pinned in the
 *   path's sweep geometry); missing machinery shows nothing.
 *   Section 7.4 — the cost shape: one authority call per
 *   reading, counted; the layer makes no storage writes and
 *   no cursor writes (source-guarded).
 *   The asking — the stage's capability is reachable by
 *   asking, through the Stage 1 Ask seat (the answering
 *   layer's consult stands in source).
 *
 * THE SPARK UPDATE GATE, for this stage (paper Section 10):
 * the layer reads no Spark record, writes no Spark record,
 * adds no field, and stores nothing — the gate is stated in
 * those terms in the stage record, and the no-writes guards
 * below are its standing proof in the suite.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
require(path.join(root, "docs/assets/js/astronomy/sky-engine.js"));
require(path.join(root, "docs/assets/js/astronomy/lunar-authority.js"));
const Authority = globalThis.CodexLunarAuthority;
require(path.join(root, "docs/assets/js/sphere-sky-phase.js"));
const Sky = globalThis.SphereSkyPhase;

/* Local midnight in America/Los_Angeles as an instant:
 * PDT is UTC-7 (April to October), PST is UTC-8 (December). */
const LA_MIDNIGHT = {
  jul17: new Date(Date.UTC(2026, 6, 17, 7, 0)),
  sep15: new Date(Date.UTC(2026, 8, 15, 7, 0)),
  dec02: new Date(Date.UTC(2026, 11, 2, 8, 0)),
  apr17: new Date(Date.UTC(2026, 3, 17, 7, 0)),
  doot: new Date(Date.UTC(2027, 3, 16, 7, 0))
};

test("fixtures: the three programme days at local midnight (paper 7.2, authority re-pin)", () => {
  const jul = Sky.phaseReading(LA_MIDNIGHT.jul17);
  assert.equal(jul.phaseName, "Waxing Crescent");
  assert.equal(jul.illuminationPercent, 11.7);
  assert.equal(Number(jul.ageDays.toFixed(1)), 3.3);
  assert.equal(jul.waxing, true);

  const sep = Sky.phaseReading(LA_MIDNIGHT.sep15);
  assert.equal(sep.phaseName, "Waxing Crescent");
  assert.equal(sep.illuminationPercent, 18.4);
  assert.equal(Number(sep.ageDays.toFixed(1)), 4.2);

  const dec = Sky.phaseReading(LA_MIDNIGHT.dec02);
  assert.equal(dec.phaseName, "Last Quarter");
  assert.equal(dec.illuminationPercent, 39.4);
  assert.equal(Number(dec.ageDays.toFixed(1)), 23.2);
  assert.equal(dec.waxing, false);
});

test("fixtures: Pattern Day 1 reads New Moon at local midnight (paper 7.2)", () => {
  const first = Sky.phaseReading(LA_MIDNIGHT.apr17);
  assert.equal(first.phaseName, "New Moon",
    "the NAME matches the poster exactly, as the paper requires");
  assert.equal(first.illuminationPercent, 0);
});

test("the Day Out of Time has a true phase for its civil date, and no number is invented", () => {
  const doot = Sky.phaseReading(LA_MIDNIGHT.doot);
  assert.equal(doot.phaseName, "Waxing Gibbous");
  const lines = Sky.readingLines(doot, { isDayOutOfTime: true });
  assert.ok(lines.includes("This day stands outside the count. The sky still turns over it."));
  assert.ok(!lines.some((l) => /\b365\b/.test(l)), "the count 365 appears nowhere");
});

test("past and future honesty: the layer shows exactly what the authority returns", () => {
  for (const instant of [new Date(Date.UTC(1900, 0, 15, 8, 0)), new Date(Date.UTC(2100, 5, 30, 7, 0))]) {
    const viaLayer = Sky.phaseReading(instant);
    const direct = Authority.forInstant(instant);
    assert.equal(viaLayer.phaseName, direct.name);
    assert.equal(viaLayer.illuminationPercent, direct.illuminationPercent);
    assert.equal(viaLayer.ageDays, direct.ageDays);
  }
});

test("the reading's lines, in the paper's order, for Dec 2, 2026", () => {
  const dec = Sky.phaseReading(LA_MIDNIGHT.dec02);
  assert.equal(Sky.skyLine(dec), "Moon: Last Quarter, 39% lit.");
  assert.deepEqual(Sky.readingLines(dec), [
    "Last Quarter.",
    "39% of the Moon is lit.",
    "The lit part is shrinking.",
    "The Moon is 23.2 days into its cycle.",
    "New Moon in about 6 days.",
    "Worked out on this device from the computed sky: the Moon's true place against the Sun at the day's local midnight. The one reckoning every panel on this page reads.",
    "The lit side is drawn as it is seen from here, in the northern view: lit on the right while the Moon grows, on the left while it shrinks."
  ]);
  const jul = Sky.phaseReading(LA_MIDNIGHT.jul17);
  const julLines = Sky.readingLines(jul);
  assert.equal(julLines[2], "The lit part is growing.");
  assert.equal(julLines[4], "First Quarter in about 4 days.");
});

test("the next turn's arithmetic, spoken with about", () => {
  assert.deepEqual(Sky.nextTurn(2.5).name, "First Quarter");
  assert.ok(Math.abs(Sky.nextTurn(2.5).inDays - 4.88) < 0.01);
  assert.equal(Sky.nextTurn(22.4).name, "New Moon");
  const quarter = 29.530588853 / 4;
  assert.equal(Sky.nextTurn(quarter).name, "Full Moon",
    "standing exactly on a quarter point, the NEXT turn is the following one");
  const almostQuarter = Sky.readingLines({
    phaseName: "Waxing Crescent", illuminationPercent: 48, ageDays: 7.3,
    cyclePosition: 0.247, waxing: true
  });
  assert.equal(almostQuarter[4], "First Quarter is today.",
    "a turn falling inside the picked day is spoken as today, never as about 0 days");
});

test("the lit shape: waxing lit on the right, waning on the left, in sweep geometry", () => {
  /* SVG sweep 1 travels clockwise (through the right in a
   * y-down view); sweep 0 travels through the left. The
   * outer arc's sweep therefore names the lit side. */
  const waxingCrescent = Sky.litPathD(0.069, true, 13);
  assert.match(waxingCrescent, /A 13 13 0 0 1 0 13/, "waxing: the outer arc travels the right");
  assert.match(waxingCrescent, /A 11\.21 13 0 0 0 0 -13/, "the terminator is the day's own ellipse, back on the crescent's side");
  const waning = Sky.litPathD(0.471, false, 13);
  assert.match(waning, /A 13 13 0 0 0 0 13/, "waning: the outer arc travels the left");
  assert.match(waning, /A 0\.75 13 0 0 1 0 -13/);
  const gibbous = Sky.litPathD(0.739, true, 13);
  assert.match(gibbous, /A 13 13 0 0 1 0 13/);
  assert.match(gibbous, /A 6\.21 13 0 0 1 0 -13/, "gibbous: the terminator bulges the other way");
  assert.equal(Sky.litPathD(0, true, 13), "", "a new moon draws no lit part — an empty ring, not a missing picture");
  assert.match(Sky.litPathD(1, false, 13), /A 13 13 0 1 1 0 13/, "a full moon is the whole disc");
  assert.match(Sky.litPathD(0.5, true, 13), /L 0 -13/, "at the quarter the terminator is the straight diameter");
});

test("cost shape: exactly one authority call per reading, counted", () => {
  const before = Sky.buildCalls();
  Sky.phaseReading(LA_MIDNIGHT.dec02);
  assert.equal(Sky.buildCalls(), before + 1);
});

test("missing machinery: the layer shows nothing and says nothing", () => {
  const source = fs.readFileSync(path.join(root, "docs/assets/js/sphere-sky-phase.js"), "utf8");
  const sandbox = { console };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  assert.equal(sandbox.SphereSkyPhase.phaseReading(new Date()), null);
  assert.equal(sandbox.SphereSkyPhase.ask("What phase is the Moon?"), null,
    "with no machinery the asking is not answered from air");
});

test("the asking: the Moon's phase, answered from the same reading", () => {
  assert.deepEqual(Sky.parseSkyAsking("What phase is the Moon?"), { kind: "moon" });
  assert.deepEqual(Sky.parseSkyAsking("What is the Moon doing tonight?"), { kind: "moon" });
  assert.equal(Sky.parseSkyAsking("What happened this Moon?"), null,
    "the record's Moon asking stays the answering core's, not the sky's");
  assert.equal(Sky.parseSkyAsking("How many embers are banked?"), null);
});

test("the layer writes nothing, in source", () => {
  const source = fs.readFileSync(path.join(root, "docs/assets/js/sphere-sky-phase.js"), "utf8");
  assert.ok(!/\.setItem\s*\(/.test(source), "no storage writes");
  assert.ok(!/setDate\s*\(/.test(source.replace(/getDate/g, "")), "no cursor writes — the layer never moves the picked day");
  assert.ok(source.includes("CodexLunarAuthority"), "the phase comes from the ONE lunar authority");
  assert.ok(!/LunarAtEquinox\.buildLayer|Lunar\.buildLayer/.test(source),
    "the synodic count no longer speaks here — one reckoning, so every panel agrees (Dec 3, 2026 ruling)");
  assert.ok(!/fetch\s*\(|XMLHttpRequest/.test(source), "no network, ever");
  const loader = fs.readFileSync(path.join(root, "docs/assets/js/sphere-companion-layer.js"), "utf8");
  assert.ok(loader.includes("sphere-sky-phase.js"));
  assert.ok(loader.includes("sphere-sky-phase.css"));
  assert.ok(loader.includes("data-sphere-sky-phase"));
  const answering = fs.readFileSync(path.join(root, "docs/assets/js/sphere-answering.js"), "utf8");
  assert.ok(answering.includes("SphereSkyPhase"),
    "the Ask seat consults the sky layer — the capability is reachable by asking");
  const page = fs.readFileSync(path.join(root, "docs/living-time-sphere.html"), "utf8");
  assert.ok(page.includes("astronomy/sky-engine.js"),
    "the page loads the sky engine with the page (Dec 3, 2026)");
  assert.ok(page.includes("astronomy/lunar-authority.js"),
    "the page loads the ONE lunar authority with the page (Dec 3, 2026)");
});
