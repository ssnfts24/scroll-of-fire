"use strict";

/*
 * The Genesis Oracle Grand 13 addition (Build 5, Dec 8, 2026).
 * The reading gains the Grand 13 positions: the birth year's
 * Elder Turn and year-within-turn, the keeper's current Elder
 * Turn position, and ONLY where a birth time is given, the Day
 * Turn hour of birth with its ruled name. Existing fixtures
 * stay exact (Mar 9 1988 -> PD 328, Moon 12 Day 20, Tone 3,
 * 963 Hz) and the no-name-asking law stands: a reading composed
 * with no name carries the Grand 13 positions all the same.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const SCRIPTS = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js",
  "docs/assets/js/calendar/grand13-turns.js",
  "docs/assets/js/oracle/oracle-version.js",
  "docs/assets/js/oracle/oracle-data.js",
  "docs/assets/js/oracle/oracle-name-code.js",
  "docs/assets/js/oracle/oracle-aspects.js",
  "docs/assets/js/oracle/oracle-signature.js",
  "docs/assets/js/oracle/oracle-reading.js",
  "docs/assets/js/oracle/oracle-compatibility.js",
  "docs/assets/js/oracle/oracle-engine.js"
];

function makeContext() {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  SCRIPTS.forEach((s) => vm.runInNewContext(read(s), context));
  return context;
}

test("Mar 9 1988 fixtures stay exact, and the Grand 13 positions ride the reading", () => {
  const context = makeContext();
  const result = context.GenesisOracleEngine.run({
    name: "", birthDate: "1988-03-09", birthTime: "", timeZone: "UTC",
    boundaryMode: "midnight", sunsetTime: "18:00",
    currentDate: "2026-12-06T19:00:00.000Z"
  });
  assert.equal(result.patternPosition.dayOfPatternYear, 328);
  assert.equal(result.patternPosition.moonNumber, 12);
  assert.equal(result.patternPosition.dayInMoon, 20);
  assert.equal(result.coreSignature.tone, 3);
  assert.equal(result.coreSignature.carrier.hz, 963);
  // The Pattern year holding Mar 9, 1988 began at the Year
  // Gate of Apr 17, 1987: Pattern Year -38 in the calendar's
  // own count. Elder Turn floor((-38-1)/13)+1 = -2, year 1.
  assert.equal(result.grand13.birth.patternYear, -38);
  assert.equal(result.grand13.birth.elderTurn, -2);
  assert.equal(result.grand13.birth.yearWithinTurn, 1);
  assert.equal(result.grand13.birth.bandLabel, "Elder Turn -2 · years -38–-26 of the count");
  assert.equal(result.grand13.current.patternYear, 1);
  assert.equal(result.grand13.current.elderTurn, 1);
  assert.equal(result.grand13.current.yearWithinTurn, 1);
  assert.equal(result.grand13.birthDayTurn, null,
    "no birth time given: no Day Turn hour of birth is derived");
});

test("a birth time given: the Day Turn hour of birth stands with its ruled name", () => {
  const context = makeContext();
  const result = context.GenesisOracleEngine.run({
    name: "", birthDate: "1988-03-09", birthTime: "15:00", timeZone: "UTC",
    boundaryMode: "midnight", sunsetTime: "18:00",
    currentDate: "2026-12-06T19:00:00.000Z"
  });
  // Midnight boundary: the span is the civil day, 24h; 15:00 is
  // floor(15/(24/13))+1 = hour 9, whose ruled name is Rising.
  assert.equal(result.grand13.birthDayTurn.hour, 9);
  assert.equal(result.grand13.birthDayTurn.hourName, "Rising");
  assert.equal(result.grand13.birthDayTurn.shortForm, "Day Turn · hour 9 of 13");
});

test("a birth time under the sunset standard: the hour turns at the Turning", () => {
  const context = makeContext();
  const result = context.GenesisOracleEngine.run({
    name: "", birthDate: "1988-03-09", birthTime: "19:00", timeZone: "UTC",
    boundaryMode: "sunset", sunsetTime: "18:00",
    currentDate: "2026-12-06T19:00:00.000Z"
  });
  // 19:00 is past the 18:00 Turning: the birth stands in the
  // day born that evening, 1 hour into its span: hour 1, Still.
  assert.equal(result.grand13.birthDayTurn.hour, 1);
  assert.equal(result.grand13.birthDayTurn.hourName, "Still");
});

test("the Sphere Grand 13 seat: band grouping is the Elder Turn arithmetic", () => {
  const seat = require(path.join(root, "docs/assets/js/sphere-grand13.js"));
  const band1 = seat.bandFor(1);
  assert.equal(band1.elderTurn, 1);
  assert.equal(band1.label, "Elder Turn 1 · years 1–13 of the count");
  assert.deepEqual(band1.years, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  const band13 = seat.bandFor(13);
  assert.equal(band13.elderTurn, 1);
  assert.equal(band13.yearWithinTurn, 13);
  const band14 = seat.bandFor(14);
  assert.equal(band14.elderTurn, 2);
  assert.equal(band14.label, "Elder Turn 2 · years 14–26 of the count");
  assert.equal(band14.years[0], 14);
  assert.equal(band14.years[12], 26);
});

test("the Sphere page carries the Grand 13 seats and the §6 section rides on the Moons page", () => {
  const html = read("docs/living-time-sphere.html");
  assert.ok(html.includes("calendar/grand13-turns.js"), "the derivation layer loads on the Sphere page");
  assert.ok(html.includes("sphere-grand13.js"), "the seat module loads on the Sphere page");
  assert.ok(html.includes("sphere-grand13.css"), "the seat stylesheet loads on the Sphere page");
  /* §6 was held out of PR #530 pending Aaron's exact-text approval.
     Aaron approved the §6 redraft as drafted on Dec 8, 2026, 17:21 PST;
     the section now rides on the calendar/13 Moons page in the approved
     words, and this pin guards the approved text standing there. */
  const moons = read("docs/moons.html");
  assert.ok(moons.includes("The Grand 13"),
    "§6 approved (Aaron, Dec 8, 2026, 17:21 PST): the Grand 13 section stands on the calendar/13 Moons page");
  assert.ok(moons.includes("The Pattern calendar keeps one count at three sizes, and the same count climbs past them."),
    "§6 approved text: the section opens with the approved line");
  assert.ok(moons.includes("Thirteen Ages make the <strong>Deep Turn</strong>, 28,561 years"),
    "§6 approved text: the ladder climbs to the Deep Turn in the approved words");
});
