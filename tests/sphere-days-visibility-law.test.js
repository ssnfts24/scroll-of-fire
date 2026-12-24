"use strict";

/*
 * The days-visibility law (Dec 6, 2026) — the Sphere programme's
 * pins. The pure law lives in living-time-sphere-semantic-zoom.js
 * (six countries, the stride rule, the opacity ramp, the
 * Approach window, approach growth, the wave); the wiring lives
 * in the camera, the renderer, the label manager, the sky layer
 * and the Hearth. These tests pin the law's numbers and the
 * wiring's presence, in the house manner.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function loadZoom() {
  const context = { globalThis: null };
  context.globalThis = context;
  vm.createContext(context);
  vm.runInContext(
    read("docs/assets/js/sphere/living-time-sphere-semantic-zoom.js"),
    context
  );
  return context.LivingTimeSphereSemanticZoom;
}

const Z = loadZoom();
const PHONE = 390; // mobile offset 0.24: farMin 3.01, mediumMin 2.11, nearMin 1.38
const DESKTOP = 1280; // offset 0: farMin 3.25, mediumMin 2.35, nearMin 1.62

test("the six countries stand at their lines, phone and desktop", () => {
  assert.equal(Z.resolveCountry({ distance: 9.8, screenWidth: PHONE }), "deep-far");
  assert.equal(Z.resolveCountry({ distance: 5.5, screenWidth: PHONE }), "deep-far");
  assert.equal(Z.resolveCountry({ distance: 4.6, screenWidth: PHONE }), "years");
  assert.equal(Z.resolveCountry({ distance: 3.03, screenWidth: PHONE }), "years");
  assert.equal(Z.resolveCountry({ distance: 2.85, screenWidth: PHONE }), "working");
  assert.equal(Z.resolveCountry({ distance: 2.13, screenWidth: PHONE }), "working");
  assert.equal(Z.resolveCountry({ distance: 1.7, screenWidth: PHONE }), "approach");
  assert.equal(Z.resolveCountry({ distance: 1.40, screenWidth: PHONE }), "approach");
  assert.equal(Z.resolveCountry({ distance: 1.1, screenWidth: PHONE }), "close");
  assert.equal(Z.resolveCountry({ distance: 0.97, screenWidth: PHONE }), "close");
  assert.equal(Z.resolveCountry({ distance: 0.6, screenWidth: PHONE }), "threshold");
  assert.equal(Z.resolveCountry({ distance: 3.09, screenWidth: DESKTOP }), "working");
  assert.equal(Z.resolveCountry({ distance: Number.NaN, screenWidth: PHONE }), "working");
});

test("F1: the old phone boot distance stood in Years; the capped boot stands in Working", () => {
  // The measured defect: the full-instrument fit booted a phone
  // at ≈3.66 — the far band, day numbers hidden.
  assert.equal(Z.resolveCountry({ distance: 3.66, screenWidth: PHONE }), "years");
  // The R9 cap: the Working line minus the margin (3.01 − 0.16).
  assert.equal(Z.resolveCountry({ distance: 2.85, screenWidth: PHONE }), "working");
});

test("the stride rule: one wheel glide crosses at most one country line and rests on it", () => {
  // Outward from Working: the glide that would have leapt to
  // 4.5 rests on the Years line at 3.01.
  assert.ok(Math.abs(Z.clampTravelDestination({ from: 2.85, to: 4.5, screenWidth: PHONE }) - 3.01) < 1e-9);
  // Landed on the line, the next glide may travel on.
  assert.equal(Z.clampTravelDestination({ from: 3.02, to: 4.5, screenWidth: PHONE }), 4.5);
  // A glide crossing no line is untouched.
  assert.equal(Z.clampTravelDestination({ from: 2.85, to: 2.95, screenWidth: PHONE }), 2.95);
  // Inward from Working toward Close rests on the Approach line.
  assert.ok(Math.abs(Z.clampTravelDestination({ from: 2.85, to: 1.0, screenWidth: PHONE }) - 2.11) < 1e-9);
  assert.ok(Math.abs(Z.clampTravelDestination({ from: 2.10, to: 1.0, screenWidth: PHONE }) - 1.38) < 1e-9);
  // No travel, no clamp.
  assert.equal(Z.clampTravelDestination({ from: 2.85, to: 2.85, screenWidth: PHONE }), 2.85);
});

test("R1: the day-node opacity is a ramp through the bands' own anchors", () => {
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 6.0, screenWidth: PHONE }), 0.22));
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 3.01, screenWidth: PHONE }), 0.22));
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 2.11, screenWidth: PHONE }), 0.5));
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 1.38, screenWidth: PHONE }), 0.72));
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 0.95, screenWidth: PHONE }), 0.9));
  assert.ok(near(Z.dayNodeOpacityAt({ distance: 0.4, screenWidth: PHONE }), 0.9));
  // Continuous and monotonic on the way in: no step anywhere.
  let prev = -Infinity;
  for (let d = 4.6; d >= 0.9; d -= 0.05) {
    const v = Z.dayNodeOpacityAt({ distance: d, screenWidth: PHONE });
    assert.ok(v >= prev - 1e-9, `opacity fell at ${d}`);
    assert.ok(v >= 0.22 && v <= 0.9, `opacity out of range at ${d}`);
    prev = v;
  }
});

test("disclosure is monotonic: the near band widens the window instead of narrowing to the selected day", () => {
  assert.equal(Z.resolveVisibility({ baseLayers: {}, band: "near" }).dayLabelMode, "window");
  assert.equal(Z.resolveVisibility({ baseLayers: {}, band: "medium" }).dayLabelMode, "key");
  assert.equal(Z.dayLabelWindowAt({ distance: 2.11, screenWidth: PHONE }), 3);
  assert.equal(Z.dayLabelWindowAt({ distance: 1.38, screenWidth: PHONE }), 13);
  assert.equal(Z.dayLabelWindowAt({ distance: 1.745, screenWidth: PHONE }), 8);
  let prev = 0;
  for (let d = 2.11; d >= 1.38; d -= 0.03) {
    const w = Z.dayLabelWindowAt({ distance: d, screenWidth: PHONE });
    assert.ok(w >= prev, `window narrowed at ${d}`);
    prev = w;
  }
  assert.equal(prev, 13);
});

test("§8.4: approach growth runs ≈0.9× at the Working line to ≈1.1× at the Close line", () => {
  assert.equal(Z.approachScaleAt({ distance: 3.0, screenWidth: DESKTOP }), 0.9);
  assert.equal(Z.approachScaleAt({ distance: 2.35, screenWidth: DESKTOP }), 0.9);
  assert.equal(Z.approachScaleAt({ distance: 0.95, screenWidth: DESKTOP }), 1.1);
  assert.equal(Z.approachScaleAt({ distance: 0.5, screenWidth: DESKTOP }), 1.1);
  const mid = Z.approachScaleAt({ distance: 1.65, screenWidth: DESKTOP });
  assert.ok(mid > 0.99 && mid < 1.01, `mid ramp off centre: ${mid}`);
});

test("§8: the wave runs only in the countries that draw days, and rests for an open day", () => {
  assert.equal(Z.waveRunsInCountry("working"), true);
  assert.equal(Z.waveRunsInCountry("approach"), true);
  assert.equal(Z.waveRunsInCountry("close"), true);
  assert.equal(Z.waveRunsInCountry("threshold"), false);
  assert.equal(Z.waveRunsInCountry("threshold", { inside: true }), true);
  assert.equal(Z.waveRunsInCountry("years"), false);
  assert.equal(Z.waveRunsInCountry("deep-far"), false);
  assert.equal(Z.waveRunsInCountry("working", { dayOpen: true }), false);
  assert.equal(Z.waveRunsInCountry(null), false);
});

test("§8: one crest travels the ring — phase is the seat's share of the circuit", () => {
  assert.equal(Z.WAVE.PERIOD_MS, 30000);
  assert.equal(Z.WAVE.SEATS, 364);
  assert.ok(Math.abs(Z.waveDelayMsForSeat(0)) < 1e-9);
  assert.ok(Math.abs(Z.waveDelayMsForSeat(91) + 7500) < 1e-6);
  assert.ok(Math.abs(Z.waveDelayMsForSeat(182) + 15000) < 1e-6);
  // At t=0 seat 0 is at the trough and the opposite seat at the crest.
  assert.equal(Z.waveOffsetAt({ seatIndex: 0, elapsedMs: 0 }), 0);
  assert.ok(Math.abs(Z.waveOffsetAt({ seatIndex: 182, elapsedMs: 0 }) - 6) < 1e-6);
  // A quarter circuit later seat 0 is halfway up its 6 px rise.
  assert.ok(Math.abs(Z.waveOffsetAt({ seatIndex: 0, elapsedMs: 7500 }) - 3) < 1e-6);
  // The rise scales with the stage: ≈12 px on an 800 px stage.
  assert.ok(Math.abs(Z.waveOffsetAt({ seatIndex: 182, elapsedMs: 0, stagePx: 800 }) - (6 * 800 / 390)) < 1e-6);
});

test("R2: the legibility floor rests a numeral under ~13 px", () => {
  assert.equal(Z.NUMERAL_FLOOR_PX, 13);
  assert.equal(Z.numeralRests(12.9), true);
  assert.equal(Z.numeralRests(13), false);
  assert.equal(Z.numeralRests(20), false);
});

test("wiring: the camera caps the boot in Working country and strides the wheel by the law", () => {
  const src = read("docs/assets/js/sphere/living-time-sphere-camera.js");
  assert.match(src, /_workingFitCap/);
  assert.match(src, /mode === "years" \? MAX_ZOOM : _workingFitCap\(\)/);
  assert.match(src, /clampTravelDestination/);
});

test("wiring: the renderer ramps the day-node field per frame and enriches the semantic state", () => {
  const src = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
  assert.match(src, /dayNodeOpacityAt/);
  assert.match(src, /dayLabelWindow:/);
  assert.match(src, /approachScale:/);
  assert.match(src, /"window"/);
});

test("wiring: §8.5 — the click capture floors at 22 px of stage", () => {
  const src = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
  assert.match(src, /capturePx = 22/);
  assert.match(src, /captureTolerance/);
});

test("wiring: the label manager gates by the window, seats the wave, and fades entries", () => {
  const src = read("docs/assets/js/sphere/living-time-sphere-label-manager.js");
  assert.match(src, /dayLabelWindow = null/);
  assert.match(src, /"window"/);
  assert.match(src, /sof-day-wave/);
  assert.match(src, /waveDelayMsForSeat/);
  assert.match(src, /sof-label-enter/);
  assert.match(src, /data-wave-travel|waveTravel/);
  assert.match(src, /approachFactor/);
});

test("wiring: the stylesheet carries the wave and the enter fade, stilled under reduced motion", () => {
  const css = read("docs/assets/css/living-time-sphere.css");
  assert.match(css, /@keyframes sof-day-wave/);
  assert.match(css, /@keyframes sof-label-enter/);
  assert.match(css, /\[data-wave-travel="1"\] \.sof-day-wave/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("wiring: 'window' is a state the state and URL modules round-trip", () => {
  assert.match(read("docs/assets/js/sphere/living-time-sphere-state.js"), /"window"/);
  assert.match(read("docs/assets/js/sphere/living-time-sphere-url-state.js"), /"window"/);
  const svg = read("docs/assets/js/sphere/living-time-sphere-renderer-svg.js");
  assert.match(svg, /dayLabelMode === "window"/);
});

test("Build 2: the sky layer speaks no second Moon — the rival fallbacks are closed", () => {
  const src = read("docs/assets/js/sphere-sky-layer.js");
  assert.ok(!src.includes("engine.moonPhase(moment)"), "dome still falls back to the moment's phase");
  assert.ok(!src.includes(": sky.phase"), "moon line still falls back to the noon phase");
  assert.match(src, /phase unavailable/);
});

test("Build 3: the kept-record marks are tappable and explain themselves", () => {
  const src = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
  assert.match(src, /recordGemMarker/);
  assert.match(src, /trailLightMarker/);
  assert.match(src, /A teal gem: a day that carries a plan in your own record\./);
  assert.match(src, /A warm light: a day you have actually stood on\./);
});

test("Build 5 (the Hearth line): true seed faces and a stated purpose at the Hearth", () => {
  const src = read("docs/assets/js/sphere-hearth-centre.js");
  assert.match(src, /buildTrueFace/);
  assert.match(src, /renderSVG\(companion, \{ stage: stage \|\| 0, wrap: 0, birth, dress \}\)/,
    "the true face is drawn with its widened birth profile handed in (Dec 7, 2026) — the call's shape grew by the dress at the Living Site strike, Dec 23, 2026: Aaron's phone showed the dress missing on this portrait, and the dress now rides the same call, derived by the core's one gate from the whole the centre parsed; the birth profile stands handed in as it always did");
  assert.match(src, /hearth-true-face/);
  assert.ok(!src.includes("eyeW"), "the primitive eye still stands on a Hearth figure");
  const api = (() => {
    const context = { globalThis: null };
    context.globalThis = context;
    vm.createContext(context);
    vm.runInContext(src, context);
    return context.SphereHearthCentre;
  })();
  assert.equal(typeof api.KEEPER_SPARK_JOB, "string");
  assert.match(api.KEEPER_SPARK_JOB, /keeper of the day/);
  assert.match(src, /KEEPER_SPARK_JOB\} Moon/);
});
