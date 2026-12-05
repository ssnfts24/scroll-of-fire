"use strict";

/*
 * Sphere labels + visibility overhaul (Dec 4, 2026 — Aaron,
 * over his tablet screenshots of v56: "Need to work on labels
 * and how they are viewed. After a while all those labels were
 * not showing. The days need to get bigger as you get closer
 * and arrange better as well as the moon days. Really go over
 * the details of the Sphere and make sure everything is viewed
 * from every single way. Make everything make sense.").
 *
 * The laws this build settles, pinned here:
 *  - ONE SHARED GROUND. Geometry plates and Equation plates
 *    yield to each other in both directions and to the stage's
 *    own controls (the Play bar, the Hearth doors, the
 *    day-world chip). No explainer stands on a control or on
 *    another explainer.
 *  - STATED STEP-DOWNS. Explainer plates rest in the Years
 *    view and while the camera is travelling — by rule, in
 *    the open — and their words stand in the panels below the
 *    stage, whose lines/factors now stand at phone width too.
 *  - THE CAP, NOT THE CROWD. At most 3 geometry plates stand
 *    at phone width, 5 on wide stages, nearest the stage's
 *    centre first — the slot-starvation vanishing (a full day
 *    disclosure took every geometry plate down together,
 *    silently) cannot recur by construction.
 *  - DAYS SHED BY COUNT, NEVER BY SIZE. A day plate whose
 *    pitch cap would render it under 10px steps down for the
 *    pass instead of shrinking; the per-frame track fades it
 *    under the same floor. The selected and pinned days never
 *    shed. The swell constants and the pitch-cap fraction are
 *    untouched — the floor measures the rendered size.
 *  - THE MOON NUMBERS GROW. The Moon identity numbers carry
 *    a depth term, scale = clamp(2.25 / distance, 0.6, 2.0),
 *    over their constant base size.
 *  - THE SELECTED DAY CARD TAKES A SEAT. Its corners are
 *    tried first (top-left first), the ring-side spots after;
 *    its leader still points to its day.
 *  - THE CHIP LEAVES THE DOOR'S SEAT. The day-world chip's
 *    width stops 10.5rem short of the stage's right edge.
 *
 * Behavioural proof (before/after probes at 375px and 960px,
 * censuses at arrival, after idle, in every view, and at the
 * named zoom stops) lives in the build's checkpoint:
 * your_files/sphere-labels-visibility-checkpoint-2026-12-04.md
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const geometryJs = read("docs/assets/js/sphere-geometry.js");
const equationJs = read("docs/assets/js/sphere-equation-view.js");
const managerJs = read("docs/assets/js/sphere/living-time-sphere-label-manager.js");
const rendererJs = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
const adapterCss = read("docs/assets/css/sphere-day-world-adapter.css");
const geometryCss = read("docs/assets/css/sphere-geometry.css");
const equationCss = read("docs/assets/css/sphere-equation-view.css");

test("one shared ground: the geometry pass blocks on the controls", () => {
  assert.match(geometryJs, /blockedGround\(document\.querySelector\("\.sphere-play-bar"\)\)/);
  assert.match(geometryJs, /blockedGround\(document\.getElementById\("hearth-centre-enter"\)\)/);
  assert.match(geometryJs, /blockedGround\(document\.getElementById\("hearth-centre-leave"\)\)/);
  assert.match(geometryJs, /blockedGround\(document\.querySelector\("\.dw-chip"\)\)/);
});

test("one shared ground: the geometry pass yields to the Moon identity discs", () => {
  assert.match(geometryJs, /querySelectorAll\("\.sphere-moon-label"\)\) \{\s*blockedGround\(el\);/);
});

test("one shared ground: the equation pass yields to geometry plates and the controls", () => {
  assert.match(equationJs, /\.geometry-plate, #hearth-centre-enter, #hearth-centre-leave, \.dw-chip/);
});

test("stated step-downs: both explainer passes rest in Years view and during travel", () => {
  for (const src of [geometryJs, equationJs]) {
    assert.match(src, /#sphere-mode-years/);
    assert.match(src, /LivingTimeSphereCamera\?\.isAnimating\?\.\(\)/);
  }
});

test("the cap, not the crowd: geometry plates cap at 3 phone / 5 wide, nearest centre first", () => {
  assert.match(geometryJs, /const PLATE_CAP_PHONE = 3;/);
  assert.match(geometryJs, /const PLATE_CAP_WIDE = 5;/);
  // SUPERSEDED in its ordering by the proximity law (Dec 5,
  // 2026): the cap is now filled nearest-first BY APPROACH
  // (the keeper's distance to each form) — pinned in
  // tests/sphere-labels-proximity.test.js. The cap itself,
  // and this build's promise that the crowd never decides,
  // stand unchanged.
  assert.match(geometryJs, /standingCount >= plateCap/);
});

test("the corner seats: a capped plate tries the stage's corners before it rests", () => {
  // WITHDRAWN by the proximity law (Dec 5, 2026): a plate
  // exiled to a corner is not visibly tied to its form, so
  // both passes now seat only within reach of the anchor.
  // The withdrawal itself is pinned in
  // tests/sphere-labels-proximity.test.js.
  assert.ok(!geometryJs.includes("[rect.width - w - 4, rect.height - h - 4]"),
    "the geometry pass offers no corner seats");
  assert.ok(!equationJs.includes("{ x: minX, y: minY },"),
    "the equation pass offers no corner seats");
});

test("the panels carry the words at phone width", () => {
  const geoPhone = geometryCss.slice(geometryCss.indexOf("@media (max-width: 700px)"));
  assert.ok(!/\.sphere-geometry-lines\s*\{\s*display:\s*none/.test(geoPhone),
    "the geometry panel's lines stand on a phone");
  const eqPhone = equationCss.slice(equationCss.indexOf("@media (max-width: 700px)"));
  assert.ok(!/\.sphere-equation-factors\s*\{\s*display:\s*none/.test(eqPhone),
    "the equation panel's factor list stands on a phone");
  assert.ok(!/\.sphere-equation-note,\s*\.sphere-equation-factors/.test(eqPhone),
    "the factors are not folded away with the note");
});

test("days shed by count, never by size: the render floor stands in the pass and the track", () => {
  assert.match(managerJs, /const PLATE_RENDER_FLOOR_PX = 10;/);
  assert.match(managerJs, /candidate\._plateShed =/);
  assert.match(managerJs, /if \(candidate\._plateShed\) \{\s*_hideEl\(el\);/);
  assert.match(managerJs, /entry\.floorFade = liveDia < PLATE_RENDER_FLOOR_PX \? 0 : 1;/);
  assert.match(managerJs, /Math\.min\(entry\.guardFade \?\? 1, entry\.floorFade \?\? 1\)/);
  // The selected and pinned days never shed.
  assert.match(managerJs, /!target\.selected\s*&& !target\.pinned/);
  assert.match(managerJs, /!entry\.selected && !entry\.pinned && entry\.discPx > 0/);
});

test("the pinned measures are untouched: swell constants and the pitch-cap fraction stand", () => {
  assert.match(managerJs, /const PLATE_PITCH_CAP_FRACTION = 0\.8;/);
  assert.match(managerJs, /const SWELL_START_DISTANCE = 3\.05;/);
  assert.match(managerJs, /const SWELL_KNEE_DISTANCE = 1\.95;/);
  assert.match(managerJs, /const SWELL_FULL_DISTANCE = 1\.05;/);
  assert.match(managerJs, /const SWELL_KNEE_FACTOR = 1\.22;/);
  assert.match(managerJs, /const SWELL_FULL_FACTOR = 1\.5;/);
});

test("the Moon identity numbers grow with approach", () => {
  assert.match(rendererJs, /Math\.min\(2\.0, Math\.max\(0\.6, 2\.25 \/ camDist\)\)/);
  assert.match(rendererJs, /moonNumbers\.material\.uniforms\.uPointSize\.value/);
});

test("the Selected Day card takes a seat: corners first for the selected-day card only", () => {
  assert.match(managerJs, /target\.id === "selected-day"\s*\? \[\.\.\.cornerAttempts, outwardAttempt, \.\.\.anchorSideAttempts\]\s*: \[outwardAttempt, \.\.\.cornerAttempts, \.\.\.anchorSideAttempts\]/);
});

test("the chip leaves the leave-button's seat clear", () => {
  assert.match(adapterCss, /max-width: min\(30rem, max\(0px, calc\(100% - 0\.6rem - 10\.5rem\)\)\);/);
});

test("Discord mode: the weather line wraps inside the frame, clear of the tile's corner", () => {
  const discordCss = read("docs/assets/css/sphere-discord-mode.css");
  assert.match(discordCss, /html\.sof-discord-mode \.sphere-weather-legend \{[^}]*max-width: 100%;[^}]*padding-right: 34%;[^}]*overflow-wrap: break-word;/);
  assert.match(discordCss, /html\.sof-discord-mode\.living-time-sphere-page \.sphere-play-bar \{[^}]*left: 0\.5rem;[^}]*right: auto;/);
});

test("Discord mode: the top-right region is reserved ground in both passes", () => {
  assert.match(geometryJs, /rect\.width \* 0\.62/);
  assert.match(geometryJs, /rect\.height \* 0\.3/);
  assert.match(equationJs, /canvasRect\.width \* 0\.62/);
  assert.match(equationJs, /canvasRect\.height \* 0\.3/);
});

test("Discord mode: neither plate pass offers the top-right corner seat", () => {
  // SUBSUMED by the proximity law (Dec 5, 2026): with the
  // corner seats withdrawn whole, no corner — the tile's
  // included — is offered in any mode; the reserved region
  // itself still stands as ground in both passes (pinned
  // above). The geometry pass still reads the mode for that
  // region.
  assert.match(geometryJs, /classList\.contains\(\s*"sof-discord-mode",?\s*\)/);
  assert.ok(!geometryJs.includes("discordMode && i === 1"),
    "no corner-seat filtering remains in the geometry pass: there are no corner seats");
  assert.ok(!equationJs.includes("discordMode && i === 1"),
    "no corner-seat filtering remains in the equation pass: there are no corner seats");
});
