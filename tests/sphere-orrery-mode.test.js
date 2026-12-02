"use strict";

/*
 * Orrery Mode for the Living Sphere (Dec 2, 2026).
 *
 * Aaron's word on the Orrery line's held list ("Go ahead and
 * touch any protected files") opened the full build. These
 * pins hold it to its shape:
 *
 *   (a) it stands on the one canonical clock: Aaron's
 *       fixtures reproduce through the repo's own
 *       PatternCalendar engine, and the module itself
 *       resolves every Pattern position through
 *       SOFTemporalCursor.resolvePosition and commits picks
 *       through SOFTemporalCursor.setDate, carrying no
 *       conversion of its own;
 *   (b) it is a companion layer, not an engine change: two
 *       new files, and exactly two late-load lines in the
 *       Sphere page;
 *   (c) planet positions come from the protected companion
 *       layer that already computes them
 *       (LivingTimePlanetaryPositions), and the rings say
 *       what the prototype says: cycles compared, not to
 *       scale;
 *   (d) the sound flourish stands off by default, and the
 *       module touches no record surface at all: no storage,
 *       no Whole Record, nothing carried is read or written;
 *   (e) visible copy holds the wording standard: no em
 *       dashes, no en dashes.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

const MODULE = "docs/assets/js/sphere-orrery-mode.js";
const SHEET = "docs/assets/css/sphere-orrery-mode.css";
const PAGE = "docs/living-time-sphere.html";

const engineScripts = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js"
];

function loadEngine() {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  engineScripts.forEach((script) => vm.runInNewContext(read(script), context));
  return context.PatternCalendar;
}

test("orrery mode: Aaron's fixtures hold through the repo's own engine", () => {
  const PC = loadEngine();
  const at = (y, m, d) =>
    PC.fromCivilDate({ date: new Date(Date.UTC(y, m - 1, d, 12, 0, 0)), timeZone: "UTC", boundaryMode: "midnight" });

  const july = at(2026, 7, 17);
  assert.equal(july.dayOfPatternYear, 92);
  assert.equal(july.moon, 4);
  assert.equal(july.day, 8);

  const sept = at(2026, 9, 15);
  assert.equal(sept.dayOfPatternYear, 152);
  assert.equal(sept.moon, 6);
  assert.equal(sept.day, 12);

  const dec = at(2026, 12, 2);
  assert.equal(dec.dayOfPatternYear, 230);
  assert.equal(dec.moon, 9);
  assert.equal(dec.day, 6);

  const doot = at(2027, 4, 16);
  assert.equal(doot.dayOfPatternYear, null, "the Day Out of Time is never numbered");
  assert.equal(doot.isDayOutOfTime, true);
  assert.equal(doot.isDeepTimeDay, false);

  const deep = at(2028, 4, 16);
  assert.equal(deep.isDeepTimeDay, true, "the Deep Time Day appears in the leap span");
});

test("orrery mode: the module walks the canonical road and no other", () => {
  const src = read(MODULE);
  assert.ok(src.includes("SOFTemporalCursor"), "the cursor is the module's only clock");
  assert.ok(src.includes("resolvePosition"), "positions resolve through the cursor gateway");
  assert.ok(src.includes("setDate"), "picks commit through the cursor");
  assert.ok(src.includes("sof:temporal-cursor-change"), "the mode follows the page's selection");
  assert.ok(src.includes("PatternCalendarData"), "Moon data is read live from the calendar data");
  assert.ok(!src.includes("fromCivilDate"), "the module never converts a date itself");
  assert.ok(!src.includes("convertEffectiveDate"), "the module carries no engine arithmetic");
});

test("orrery mode: planet positions come from the protected positions layer", () => {
  const src = read(MODULE);
  assert.ok(src.includes("LivingTimePlanetaryPositions"), "the existing positions layer is met first");
  assert.ok(src.includes("calculatePlanet"), "planet angles come from that layer's own computation");
  assert.ok(src.includes("Cycles compared, not to scale"), "the rings carry the poster's own wording");
});

test("orrery mode: a companion layer's footprint, two late lines in the page", () => {
  assert.ok(fs.existsSync(path.join(root, MODULE)), "the module exists");
  assert.ok(fs.existsSync(path.join(root, SHEET)), "the stylesheet exists");
  const page = read(PAGE);
  assert.ok(
    page.includes('<script data-sphere-late data-src="assets/js/sphere-orrery-mode.js?v=20261202-1"></script>'),
    "the page late-loads the module with the other companion layers"
  );
  assert.ok(
    page.includes('<link data-sphere-late-css data-href="assets/css/sphere-orrery-mode.css?v=20261202-1">'),
    "the page late-loads the stylesheet with the other room sheets"
  );
  const sheet = read(SHEET);
  const src = read(MODULE);
  assert.ok(sheet.includes("html.sphere-orrery-on .sphere-canvas-wrap"), "mode on steps the instrument wrap aside");
  assert.ok(sheet.includes("html.sphere-orrery-on .sphere-stage-dock"), "mode on steps the floating stage dock aside, so the ring takes its own taps");
  assert.ok(src.includes("Back to the Sphere"), "the panel carries its own way home while the dock stands aside");
});

test("orrery mode: sound stands off by default and no record surface is touched", () => {
  const src = read(MODULE);
  assert.ok(src.includes("sound: false"), "sound starts off");
  assert.ok(src.includes("Sound: off"), "the toggle says so");
  assert.ok(!src.includes("localStorage"), "the module writes no storage");
  assert.ok(!src.includes("sessionStorage"), "the module writes no storage");
  assert.ok(!src.includes("WholeRecord"), "the module reads and writes no Spark record");
  assert.ok(!src.includes("indexedDB"), "the module opens no record store");
});

test("orrery mode: visible copy holds the wording standard", () => {
  const src = read(MODULE);
  const sheet = read(SHEET);
  assert.ok(!src.includes("—") && !src.includes("–"), "no em or en dashes in the module");
  assert.ok(!sheet.includes("—") && !sheet.includes("–"), "no em or en dashes in the stylesheet");
  assert.ok(src.includes("Day Out of Time"), "the intercalary day is named in plain words");
  assert.ok(src.includes("Tap any day to open it"), "the prototype's own invitation stands");
});
