"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

const HTML = read("docs/index.html");
const CSS = read("docs/assets/css/living-entry.css");
const JS = read("docs/assets/js/home-telling.js");

test("the day's telling stands in the day band — the page's only telling", () => {
  /* Front-page redesign (Dec 8, 2026): today is told once on the
   * door, in the day band (the redesign paper §3.2). The activity
   * panel's telling retired with the panel (M10/M14). */
  assert.match(HTML, /data-ambient-telling/);
  assert.match(HTML, /data-ambient-practice/);
  assert.ok(!HTML.includes('id="living-activity"'), "the activity panel left the homepage");
  assert.ok(!HTML.includes("data-home-telling"), "the second telling is gone");
});

test("home-telling.js loads after the canonical calendar and data", () => {
  assert.match(HTML, /<script defer src="assets\/js\/home-telling\.js\?v=[^"]+"><\/script>/);
  const dataAt = HTML.indexOf("assets/js/calendar/pattern-calendar-data.js");
  const calendarAt = HTML.indexOf("assets/js/calendar/pattern-calendar.js");
  const tellingAt = HTML.indexOf("assets/js/home-telling.js");
  assert.ok(dataAt > -1 && calendarAt > dataAt, "calendar stack loads in order");
  assert.ok(tellingAt > calendarAt, "home-telling.js must load after PatternCalendar");
});

test("the telling is computed from the canonical calendar only", () => {
  assert.match(JS, /PatternCalendar/);
  assert.match(JS, /fromCivilDate/);
  assert.match(JS, /PatternCalendarData/);
  assert.match(JS, /boundaryMode: "sunset"/,
    "same boundary mode as the coordinate line above the panel");
});

test("fixture: the calendar computes the 2026-11-18 telling; the static copy stays date-neutral", () => {
  const files = [
    "pattern-calendar-version.js",
    "pattern-calendar-data.js",
    "pattern-calendar-format.js",
    "pattern-calendar-boundary.js",
    "pattern-calendar.js"
  ];
  for (const file of files) {
    (0, eval)(read("docs/assets/js/calendar/" + file));
  }
  const calendar = globalThis.PatternCalendar;
  const data = globalThis.PatternCalendarData;
  const mapped = calendar.fromCivilDate({
    date: "2026-11-18",
    timeZone: "America/Los_Angeles",
    boundaryMode: "midnight"
  });
  assert.equal(mapped.moon, 8);
  assert.equal(mapped.day, 20);
  assert.equal(mapped.dayOfPatternYear, 216);
  // The static day band must NOT seal the computed day: a sealed
  // day in static HTML is false on every other day (Aaron's rule).
  const bandAt = HTML.indexOf('id="ambient-door"');
  const block = HTML.slice(bandAt, HTML.indexOf('id="bring-your-spark"'));
  assert.ok(!block.includes("Pattern Day 216 of 364"), "static band must not seal a specific day");
  assert.match(block, /read live by the calendar engine/);
});

test("the tidy: duplicated door-card sections are gone, their lines re-homed", () => {
  assert.ok(!HTML.includes('id="what-title"'), "What You Can Do Here cards removed");
  assert.ok(!HTML.includes('id="core-title"'), "Main Systems card grid removed");
  assert.ok(!HTML.includes('aria-label="Signal summary"'), "signal strip removed");
  // Sentences the day's teaching rotation draws from stand
  // verbatim in their subjects' rooms (front-page redesign:
  // the Moons embassy lines on moons.html, M6; the Registry
  // line at the Shop, M7).
  const moons = read("docs/moons.html");
  for (const line of [
    "Track rhythm through the Remnant 13 Moons calendar, moon phase, symbolic day reading, and seasonal witness practice.",
    "The daily rhythm engine: moon, element, witness, calendar, mirror, and return."
  ]) {
    assert.ok(moons.includes(line), "teaching line must survive in its room: " + line);
  }
  const shop = read("docs/shop.html");
  assert.ok(shop.includes("Explore handcrafted copper, stone, glass, and Living Technology pieces entered into the Artifact Registry."),
    "the Registry teaching line stands at the Shop");
});

test("telling styles breathe only when motion is welcome", () => {
  assert.match(CSS, /\.le-act-telling\s*\{/);
  assert.match(CSS, /@media \(prefers-reduced-motion: no-preference\) \{\s*\.le-act-telling \{ animation: le-telling-breathe/);
});
