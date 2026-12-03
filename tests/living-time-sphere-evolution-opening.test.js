"use strict";

/*
 * How It Grew — the retired Evolution Opening's staged form
 * (Sphere Evolution Programme, Part D, Dec 2, 2026).
 *
 * The film is RETIRED: Aaron's named defect was an opening
 * that advances on timers, cannot be skipped, and holds the
 * keeper until the next segment comes. What stands now:
 *   - no autoplay path remains — no film stages, no film
 *     timers, no auto-open rule, no replay door planted in
 *     the guide bar, and the module does nothing on load;
 *   - the staged, keeper-paced form remains as the walk's
 *     optional "How It Grew" segment content, opened only
 *     from a keeper act through openStaged();
 *   - its old seen flag is never written again;
 *   - the companion layer no longer loads it on a visit —
 *     only lazily, when the segment is asked for by name;
 *   - the pure core (flat calendar grid, the first Sphere's
 *     portrait, the spiral formulas, the one swell) stands
 *     unchanged, and the demonstration still casts no Spark
 *     of its own.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const opening = require(path.join(root, "docs/assets/js/sphere-evolution-opening.js"));
const source = fs.readFileSync(path.join(root, "docs/assets/js/sphere-evolution-opening.js"), "utf8");
const companionLayer = fs.readFileSync(path.join(root, "docs/assets/js/sphere-companion-layer.js"), "utf8");
const openingCss = fs.readFileSync(path.join(root, "docs/assets/css/sphere-evolution-opening.css"), "utf8");

test("no autoplay path remains: no film, no timers, no auto-open, no door", () => {
  assert.equal(opening.FILM_STAGES, undefined, "the film's stages are gone");
  assert.equal(opening.FILM_TOTAL_MS, undefined, "the film's clock is gone");
  assert.equal(opening.shouldAutoOpen, undefined, "the auto-open rule is gone");
  assert.equal(opening.shouldPlayFilm, undefined, "the film is never played");
  assert.doesNotMatch(source, /startFilm|advanceFilm|endFilm|filmTimers/);
  assert.doesNotMatch(source, /plantReplayDoor|data-evo-door/);
  assert.doesNotMatch(source, /openOpening\("auto"\)|openOpening\("door"\)/);
  assert.doesNotMatch(source, /function boot\(\)/);
  assert.doesNotMatch(source, /addEventListener\("DOMContentLoaded", boot\)/);
});

test("the seen flag stops being written", () => {
  assert.doesNotMatch(source, /storeSet\(SEEN_KEY/);
  assert.doesNotMatch(source, /setItem\(SEEN_KEY|setItem\("sof\.sphere\.evolutionOpening/);
  assert.doesNotMatch(source, /markSeenOnceRendered/);
});

test("the staged history still stands, keeper-paced, opened only by a keeper act", () => {
  assert.deepEqual(opening.STAGES.map((s) => s.id),
    ["calendars", "first-sphere", "sphere-now", "spark"]);
  assert.match(source, /function openStaged\(\)/);
  assert.match(source, /open: \(\) => openStaged\(\)/);
  assert.match(source, /function step\(dir\)/);
  assert.match(source, /data-evo="back"/);
  assert.match(source, /data-evo="next"/);
  assert.doesNotMatch(openingCss, /\.is-film/);
  assert.doesNotMatch(openingCss, /\.evo-skip/);
  assert.match(openingCss, /\.evo-close/);
});

test("the companion layer loads the history only lazily, when asked for by name", () => {
  assert.match(companionLayer, /window\.__sofLoadSphereHistory/);
  assert.doesNotMatch(companionLayer, /__sofEvolutionOpeningArrival/);
  const loaderAt = companionLayer.indexOf("__sofLoadSphereHistory");
  const scriptAt = companionLayer.indexOf("sphere-evolution-opening.js?v=20261202-staged");
  assert.ok(scriptAt > loaderAt, "the staged script loads inside the lazy loader, nowhere else");
});

test("the Spark's beat is narration, and the keeper's own Spark attends through the presence layer", () => {
  assert.match(opening.SPARK_LINE_OWN, /Your Spark rides this Sphere with you/);
  assert.match(opening.SPARK_LINE_NONE, /rides this Sphere with its keeper/);
  assert.match(source, /hasSparkRecord\(\) \? SPARK_LINE_OWN : SPARK_LINE_NONE/);
  assert.match(source, /SparkIntro/);
  assert.match(source, /intro\.attend\(\)/);
  assert.match(source, /intro\.dismissAttend\(\)/);
  assert.doesNotMatch(source, /Core\.generate|Core\.renderSVG|makeSeed/);
  assert.doesNotMatch(source, /setItem\(Core\.STORAGE_KEY/);
});

test("the calendar grid is 13 moons of 28 days from the real names", () => {
  const names = Array.from({ length: 13 }, (_, i) => `Name ${i + 1}`);
  const grid = opening.buildCalendarGrid({ moonNames: names, today: null });
  assert.equal(grid.length, 13);
  assert.equal(grid.reduce((n, m) => n + m.days.length, 0), 364);
  assert.equal(grid[0].name, "Name 1");
  assert.equal(grid[12].moon, 13);
  assert.ok(grid.every((m) => !m.isTodayMoon));
});

test("today's cell is flagged exactly once, on the house fixture", () => {
  // House fixture: 2026-07-17 = Moon 4 Day 8, Pattern Day 92.
  const grid = opening.buildCalendarGrid({ moonNames: null, today: { moon: 4, day: 8 } });
  const flagged = grid.flatMap((m) => m.days).filter((d) => d.isToday);
  assert.equal(flagged.length, 1);
  assert.equal(grid[3].isTodayMoon, true);
  assert.equal(grid[3].days[7].isToday, true);
  assert.equal(grid[3].name, "Moon 4", "names fall back to numbers, never invented");
});

test("pattern angles follow the first build's convention", () => {
  assert.equal(opening.patternAngleForDayOfYear(1), 0);
  assert.equal(opening.patternAngleForDayOfYear(92), 90); // (91 / 364) * 360
  assert.equal(opening.patternAngleForDayOfYear(364), 359.010989);
});

test("the spiral formulas are the first build's own", () => {
  const range = { start: 2014, end: 2026 };
  assert.equal(opening.spiralRadiusForYear(2014, range), 0);
  assert.equal(opening.spiralRadiusForYear(2026, range), 1);
  assert.equal(opening.spiralAngleForYear(2014, range), 0);
  assert.equal(opening.spiralAngleForYear(2026, range), 692.307692);
});

test("the first Sphere portrait draws thirteen numbered wedges", () => {
  const svg = opening.buildFirstSphereSVG({ todayMoon: 8 });
  assert.match(svg, /<svg/);
  assert.equal((svg.match(/<title>Moon \d+<\/title>/g) || []).length, 13);
  assert.equal((svg.match(/<text/g) || []).length, 13);
  assert.match(svg, /rgba\(220,160,80,0\.25\)/);
  assert.match(svg, /Year Gate \(Moon 1, Day 1\)/);
});

test("the one swell stands, under the sound rule — armed only by a keeper's step", () => {
  const swell = opening.buildCinematicSwell();
  assert.equal(swell.midi, opening.SWELL_ROOT_MIDI);
  assert.equal(swell.freq, opening.freqFor(opening.SWELL_ROOT_MIDI));
  assert.match(source, /function step\(dir\) \{\s*if \(!overlay\) return;[\s\S]{0,220}armSound\(\);/);
});
