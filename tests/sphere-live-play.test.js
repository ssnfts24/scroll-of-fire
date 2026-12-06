"use strict";
/*
 * Live Play on the Sphere (Dec 6, 2026 — Aaron, from the live
 * page: "The play either needs to be heavily rethought. Or have
 * a real life play button so it moves around." — "Build the
 * live Play" — "Make it a good one." The same night: "Give it
 * more subtle animations" for the Spark, and the year-travel
 * items: "The year switch on the sphere is not working how I
 * expected. And it only has 2026 2027 2028." — "And rotating
 * the sphere left and right didn't change years.")
 *
 * Three pieces, one build, each held to the one-authority law:
 *   1. The stage's live-play cluster presses the Temporal
 *      Lens's own Play and sets its own speed select — no
 *      second engine, no timer, no date math in the module.
 *   2. The Spark's subtle life lives in the build's own sheet,
 *      on properties no script drives, and stands still under
 *      reduced motion.
 *   3. Year travel: the navigator's list is the measured
 *      years, read live from the ledger (the span the
 *      instrument can fully stand on — probed Dec 6, 2026:
 *      beyond it the canonical cursor road carries the
 *      standing year back, so a wider span is a release of
 *      its own, named in the checkpoint); a year switch
 *      speaks livingtime:selectionchange so the event-driven
 *      panels follow; and a sideways drag on the instrument
 *      in the far band turns the years through the page's
 *      own navigator.
 *
 * The three protected paths this build touches — the Sphere
 * page (two tags and version bumps only), the Sphere UI
 * module (the year-navigator wiring only), and the Sphere
 * model (one guarded ledger read in buildYearModel) — are
 * declared in the R1.7 guard test in
 * tests/homepage-sphere.test.js under this build's name, and
 * this file is that declaration's signature.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const page = read("docs/living-time-sphere.html");
const livePlay = read("docs/assets/js/sphere-live-play.js");
const liveSheet = read("docs/assets/css/sphere-live-play.css");
const play = read("docs/assets/js/sphere-play.js");
const ui = read("docs/assets/js/sphere/living-time-sphere-ui.js");
const layered = require(path.join(root, "docs/assets/js/sphere-layered-years.js"));

test("the Sphere page carries the live-play tags beside the games tag", () => {
  const gamesAt = page.indexOf("assets/js/sphere-play.js?v=20261206-2");
  const liveAt = page.indexOf("assets/js/sphere-live-play.js?v=20261206-1");
  assert.ok(gamesAt > -1, "the games tag carries this build's version bump");
  assert.ok(liveAt > gamesAt, "the live-play tag stands after the games tag, so the bar stands before the cluster");
  assert.ok(page.includes("assets/css/sphere-live-play.css?v=20261206-1"), "the live-play sheet rides the late-css road");
});

test("one engine: the cluster presses the lens's own controls and keeps no clock", () => {
  assert.ok(livePlay.includes('document.getElementById("sphere-temporal-play")'), "the stage Play presses the lens's Play");
  assert.ok(livePlay.includes('document.getElementById("sphere-temporal-speed")'), "the speed steps set the lens's own select");
  assert.ok(livePlay.includes("lensPlay.click()"), "one logic path — a press, not a parallel engine");
  assert.ok(!livePlay.includes("stepWithinScope"), "no stepping logic of its own");
  assert.ok(!/dayOfPatternYear\s*[+-]/.test(livePlay), "no Pattern-day math of its own");
  assert.ok(!livePlay.includes("PatternCalendar."), "no calendar calls of its own (the header names the pipeline it serves, and calls none of it)");
  assert.ok(!livePlay.includes("setInterval"), "no interval clock of its own");
});

test("the seat: the cluster stands first in the play bar, and the games keep their seat as Games", () => {
  assert.ok(livePlay.includes('bar.insertBefore(cluster, bar.firstChild)'), "first row of the play bar");
  assert.ok(play.includes('aria-controls="sphere-play-bar-choices">Games</button>'), "the games toggle is labelled for what it opens");
  assert.ok(play.includes("the Games button on the Sphere itself starts any of them"), "the games room points at the Games button");
  assert.ok(liveSheet.includes(".sphere-play-bar.sphere-live-play-on .sphere-play-bar-toggle"), "while time flows the games furniture clears off the instrument");
});

test("the Spark's subtle life: drift, glow, sway and glance — and stillness under reduced motion", () => {
  assert.ok(liveSheet.includes("@keyframes sphere-live-drift"), "the hover drift stands");
  assert.ok(liveSheet.includes("@keyframes sphere-live-glow"), "the breathing glow stands");
  assert.ok(liveSheet.includes("@keyframes sphere-live-sway"), "the flow's sway stands");
  assert.ok(liveSheet.includes(".sphere-spark-attend .sphere-spark-art"), "the glance has its seat");
  assert.ok(livePlay.includes("sphere-spark-attend"), "the module sets the glance on the day-step events");
  const reduced = liveSheet.slice(liveSheet.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(reduced.includes("animation: none !important"), "under reduced motion the Spark stands still");
  assert.ok(livePlay.includes('window.matchMedia("(prefers-reduced-motion: reduce)")'), "the glance never happens under reduced motion");
});

test("year travel: the switch's list is the measured years, read live, with the standing year joined", () => {
  assert.ok(ui.includes("AlignmentLedgerData?.listSupportedYears"), "the list is read from the measured record, so it grows when the record grows");
  assert.ok(ui.includes("Number(_state.year)"), "the standing year joins the list, so the switch never refuses the year already stood on");
  const wiring = ui.slice(ui.indexOf("const applyYear"));
  assert.ok(wiring.slice(0, 4000).includes("normalizedYears.includes(y)"), "the switch still refuses what the reckoning cannot name");
});

test("a year switch speaks the selection's word, so the event-driven panels follow", () => {
  const applyYear = ui.slice(ui.indexOf("const applyYear"), ui.indexOf("const stepYear"));
  assert.ok(applyYear.includes('_emitCalendarWorkbenchEvent("livingtime:selectionchange"'), "applyYear emits the same event the day road emits");
  assert.ok(applyYear.includes("buildCurrentModel()"), "the event rides the canonical model, not a copy");
});

test("a travelled year with no measured record still builds its model", () => {
  const model = read("docs/assets/js/sphere/living-time-sphere-model.js");
  const build = model.slice(model.indexOf("function buildYearModel"), model.indexOf("function buildYearModel") + 1600);
  assert.ok(build.includes("AlignmentLedgerData.getRecord"), "the measured record is still the first road");
  assert.ok(build.includes("record = {};"), "an out-of-table year falls back to the empty record the function's fallbacks keep");
  assert.ok(build.includes("} catch (_) {"), "the ledger's throw is caught at the model's own door, nowhere else");
});

test("the shells focus across the measured years, the span the instrument can stand on", () => {
  assert.ok(layered.supportedYears().includes(2014), "the ledger's supported years still read from the ledger");
  assert.ok(layered.supportedYears().includes(2027), "the measured span's far edge stands in the list");
  const win = layered.layerWindow(2027, layered.supportedYears());
  assert.deepEqual([...win.years], [2026, 2027], "at the measured edge the window stands focus-anchored, as shipped");
});

function layeredSrc() {
  return read("docs/assets/js/sphere-layered-years.js");
}

test("the drag road: sideways travel in the far band steps the years, the wheel's sign law", () => {
  assert.deepEqual(layered.dragYearsFor(-150), { years: 2, rest: -6 }, "drag left 150px: two years up, 6px left over");
  assert.deepEqual(layered.dragYearsFor(150), { years: -2, rest: 6 }, "drag right 150px: two years down");
  assert.deepEqual(layered.dragYearsFor(-30), { years: 0, rest: -30 }, "a short drag steps nothing yet");
  const src = layeredSrc();
  assert.ok(src.includes("gesture.dragClaimed"), "the claim is a named state");
  assert.ok(src.includes('currentBand(container) === "far"'), "the road lives in the far band only");
  assert.ok(src.includes("stepYear(Math.sign(steps))"), "the years turn through the page's own navigator, so the day is carried");
});
