"use strict";

/**
 * Instrument Viz — the Sphere as the heart of the Instrument room
 * (Aaron, Dec 5, 2026: the visualization brought in with the
 * Sphere, and made ten times better).
 *
 * Covers: the ring model against the calendar's own fixtures (364
 * days, 13 Moons of 28, anchors, Moon edges); the five factor
 * forms in the Living Equation's order; the carrier wave model
 * (speed and fineness map the true frequency; the gate is legible
 * in light; a held carrier does not sound); the quality governor's
 * steps; today through the site's own calendar path (PatternCalendar
 * at the midnight boundary — the identical call the homepage hero
 * makes); and the R1.7 line: this module never references the
 * protected instrument's mount.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

const vm = require("node:vm");

const Viz = require(path.join(JS, "instrument-viz.js"));
const vizSource = fs.readFileSync(path.join(JS, "instrument-viz.js"), "utf8");

/* PatternCalendar is a browser-global stack (version, data,
   format, boundary, calendar) — loaded the way the house's own
   homepage-sphere tests load it. */
function loadCalendar() {
  const sandbox = { console };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const rel of [
    "calendar/pattern-calendar-version.js",
    "calendar/pattern-calendar-data.js",
    "calendar/pattern-calendar-format.js",
    "calendar/pattern-calendar-boundary.js",
    "calendar/pattern-calendar.js"
  ]) {
    vm.runInContext(fs.readFileSync(path.join(JS, rel), "utf8"), sandbox, { filename: rel });
  }
  return sandbox.PatternCalendar;
}

/* ------------------------------ the ring ------------------------------ */

test("the ring model is the calendar's own arithmetic: 364 days, 13 Moons of 28", () => {
  const model = Viz.buildRingModel();
  assert.equal(model.days.length, 364);
  assert.equal(model.moons.length, 13);
  assert.deepEqual(model.days[0], {
    day: 1, moon: 1, moonDay: 1,
    angle: 0, anchor: true, moonEdge: true
  });
  // The standing fixtures: Pattern Day 233 is Moon 9 Day 9.
  const d233 = model.days[232];
  assert.equal(d233.moon, 9);
  assert.equal(d233.moonDay, 9);
  // Pattern Day 236 is Moon 9 Day 12; Day 253 opens Moon 10.
  assert.equal(model.days[235].moonDay, 12);
  assert.equal(model.days[252].moon, 10);
  assert.equal(model.days[252].moonDay, 1);
  assert.equal(model.days[363].moon, 13);
  assert.equal(model.days[363].moonDay, 28);
  assert.equal(model.moons[8].firstDay, 225);
  assert.equal(model.moons[8].lastDay, 252);
});

test("day angles run clockwise from the top, one year around", () => {
  assert.equal(Viz.dayAngle(1), 0);
  assert.ok(Math.abs(Viz.dayAngle(92) - Math.PI / 2) < 0.01); // a quarter year
  assert.ok(Viz.dayAngle(364) < Math.PI * 2);
  assert.ok(Viz.dayAngle(364) > Math.PI * 1.99);
});

/* ------------------------------ the factors ------------------------------ */

test("the five factor forms are the Living Equation's factors, in order", () => {
  const forms = Viz.factorForms();
  assert.deepEqual(forms.map(f => f.factor), ["Energy", "Information", "Intention", "Memory", "Flow"]);
  assert.equal(new Set(forms.map(f => f.color)).size, 5);
  assert.equal(forms[0].angle, 0);
  assert.ok(Math.abs(forms[1].angle - (Math.PI * 2) / 5) < 1e-9);
});

/* ------------------------------ the waves ------------------------------ */

test("a carrier's wave maps its true frequency: higher runs faster and finer", () => {
  const low = Viz.carrierWave({ hz: 144, level: 80, gate: "full" });
  const high = Viz.carrierWave({ hz: 852, level: 80, gate: "full" });
  assert.ok(high.lobes > low.lobes);
  assert.ok(high.speed > low.speed);
  assert.equal(low.sounding, true);
});

test("the gate is legible in light: full bright, reduced half, held silent", () => {
  const full = Viz.carrierWave({ hz: 432, level: 64, gate: "full" });
  const reduced = Viz.carrierWave({ hz: 432, level: 64, gate: "reduced" });
  const held = Viz.carrierWave({ hz: 432, level: 64, gate: "held" });
  assert.ok(reduced.alpha < full.alpha);
  assert.ok(Math.abs(reduced.alpha - full.alpha * (0.45 / 0.85)) < 1e-9);
  assert.equal(held.sounding, false);
  assert.equal(held.alpha, 0);
  assert.equal(Viz.carrierWave({ hz: 432, level: 0, gate: "full" }).sounding, false);
  assert.equal(Viz.carrierWave({ hz: null, level: 64, gate: "full" }), null);
});

test("wave points stay near the base radius and move with time", () => {
  const wave = Viz.carrierWave({ hz: 432, level: 100, gate: "full" });
  const r0 = Viz.wavePoint(wave, 1.1, 0, 100);
  const r1 = Viz.wavePoint(wave, 1.1, 0.7, 100);
  assert.ok(Math.abs(r0 - 100) < 3);
  assert.notEqual(r0, r1);
  assert.equal(Viz.wavePoint(null, 1.1, 0, 100), 100);
});

/* ------------------------------ the governor ------------------------------ */

test("the quality governor steps down under load and back up when there is room", () => {
  assert.equal(Viz.nextQuality(30, 2), 1);
  assert.equal(Viz.nextQuality(30, 0), 0);
  assert.equal(Viz.nextQuality(8, 0), 1);
  assert.equal(Viz.nextQuality(8, 2), 2);
  assert.equal(Viz.nextQuality(18, 1), 1);
  assert.deepEqual(Viz.QUALITY_STAGES.map(s => s.name), ["light", "medium", "full"]);
  assert.ok(Viz.QUALITY_STAGES[0].wavePoints < Viz.QUALITY_STAGES[2].wavePoints);
});

/* ------------------------------ today, truly ------------------------------ */

test("today resolves through the site's own calendar path at midnight", () => {
  const PatternCalendar = loadCalendar();
  assert.ok(PatternCalendar, "the calendar stack must load");
  // Dec 5, 2026 in Aaron's timezone is Pattern Day 233, Moon 9 Day 9.
  const today = Viz.todayFromCalendar(
    PatternCalendar,
    new Date("2026-12-05T12:00:00-08:00"),
    "America/Los_Angeles"
  );
  assert.equal(today.patternDay, 233);
  assert.equal(today.moon, 9);
  assert.equal(today.moonDay, 9);
  assert.equal(Viz.coordinateText(today), "Moon 9 · Day 9 · Pattern Day 233");
  assert.equal(Viz.todayFromCalendar(null), null);
});

/* ------------------------------ the R1.7 line ------------------------------ */

test("the viz is the experience's own rendering: it never seats the protected instrument", () => {
  assert.ok(!vizSource.includes("LivingTimeSphere.mount"));
  assert.ok(!vizSource.includes("living-time-sphere"));
  assert.ok(vizSource.includes("PatternCalendar"));
});
