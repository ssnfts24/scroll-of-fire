"use strict";
/*
 * Sphere stage phone-fit — signature suite (Dec 3, 2026).
 *
 * Aaron's evidence: four screenshots of the LIVE Sphere page
 * from his tablet (Dec 3, 2026, 22:53–22:54 PST). His words:
 * "You can see what needs to be done. Also the ask and tour
 * button is covering other buttons." Five fixes, each pinned
 * here at the source-shape level and proven in a real page by
 * the build's renders (sphere-stage-fit-renders-2026-12-03):
 *   1. the Tour/Ask tray is seated INTO the bottom bar by the
 *      page layer — it never floats over the bar's doors;
 *   2. at phone width the mode control takes its own full row
 *      of the bar — no segment clipped, no labels run together;
 *   3. the Moon line stands in the stage's top margin (flow),
 *      never as a chip over the Sphere's face;
 *   4. the sky line's honest sentence names exactly what is
 *      missing (the live readings) and what still stands (the
 *      Sphere's own reckoned sky);
 *   5. the Equation plates' clamp re-measures a plate's true
 *      size when the stage's width changes and when the fonts
 *      land — a stale small cache no longer lets a plate be
 *      cut by the stage's edge.
 * This build writes no record; the suite's standing Whole
 * Record round-trip proofs are its Update Gate evidence.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const armillaryJs = read("docs/assets/js/sphere-armillary.js");
const armillaryCss = read("docs/assets/css/sphere-armillary.css");
const fullscreenCss = read("docs/assets/css/sphere-fullscreen.css");
const equationJs = read("docs/assets/js/sphere-equation-view.js");

test("stage-fit 1: the page layer seats the Spark's tray into the dock", () => {
  assert.ok(armillaryJs.includes("function adoptLaunchers()"), "the adoption stands in the page layer");
  assert.ok(armillaryJs.includes('dock.appendChild(tray)'), "the tray is moved into the rebuild dock");
  assert.ok(armillaryJs.includes('classList.add("spark-launchers-seated")'), "the seated mark is set for the sheets");
  assert.ok(armillaryJs.includes("adoptLaunchers();"), "the adoption runs at init");
  assert.ok(armillaryCss.includes(".sphere-rebuild-dock .spark-launcher-dock"), "the grid dress seats the tray as a bar row");
  assert.ok(fullscreenCss.includes(".sphere-rebuild-dock .spark-launcher-dock"), "the flex dress seats the tray in the bar");
});

test("stage-fit 2: at phone width the mode control takes its own row, labels whole", () => {
  assert.ok(fullscreenCss.includes("flex-wrap: wrap"), "the bar wraps instead of squeezing");
  assert.ok(/\.sphere-mode-controls \{\s*\n\s*flex: 1 1 100%;/.test(fullscreenCss), "the mode control takes a full row at phone width");
  assert.ok(fullscreenCss.includes("white-space: nowrap"), "segment labels never wrap or clip mid-word");
});

test("stage-fit 3: the Moon line stands in the stage's top margin, not on its face", () => {
  const block = fullscreenCss.match(/\.sphere-sky-phase-line \{[^}]*\}/);
  assert.ok(block, "the moon line's fullscreen dress stands");
  assert.ok(block[0].includes("position: static"), "the line is in flow, not an absolute chip");
  assert.ok(block[0].includes("order: -1"), "the line stands above the canvas wrap in the wrapper's column");
  assert.ok(!fullscreenCss.includes(".sphere-sky-phase-line.is-shifted"), "the step-below rule is gone — there is nothing to step around");
});

test("stage-fit 4: the sky line names what is missing and what still stands", () => {
  assert.ok(armillaryJs.includes("Live readings aren't reaching this page right now"), "the missing thing is named: the live readings");
  assert.ok(armillaryJs.includes("no temperature, Kp, or air numbers stand here"), "the missing readings are named one by one");
  assert.ok(armillaryJs.includes("The Sphere's own sky is reckoned on the page and stands as shown"), "what still stands is said");
  assert.ok(!armillaryJs.includes("Live sky data isn't available right now"), "the old whole-sky wording is gone");
});

test("stage-fit 5: the Equation plates' clamp measures the true box", () => {
  assert.ok(equationJs.includes("plate.wFor !== canvasRect.width"), "a plate's size is re-measured when the stage's width changes");
  assert.ok(equationJs.includes("document.fonts.ready"), "the size caches drop when the webfonts land");
  const sheet = read("docs/assets/css/sphere-equation-view.css");
  assert.ok(sheet.includes("max-width: 11.5rem"), "the plate's cap clears its widest nowrap title, so the box is the words' true box");
  assert.ok(!sheet.includes("max-width: 8.4rem"), "the old base cap — narrower than the titles it fenced — is gone");
  assert.ok(!sheet.includes("max-width: 8rem"), "the old phone cap — the one in force in Aaron's screenshots — is gone");
});
