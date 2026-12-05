"use strict";
/*
 * The group Sphere marks layer (Dec 5, 2026 — the group
 * Sphere design's stage 2, a named protected release under
 * the R1.7 guard declaration of the same name in
 * tests/homepage-sphere.test.js).
 *
 * Aaron's direction (Dec 4, 2026): schedule once in the
 * Discord house and the mark stands on the group's Sphere.
 * The bot pushes a three-field feed (Pattern day index,
 * topic, setter's colour, plus the file's written time) to
 * the receiving function; this page, in Discord mode only,
 * reads it back and stands the marks inside the scene
 * through the extension host.
 *
 * The laws pinned here:
 *  - the reckoning is the standing one: the module's core
 *    answers the bot's own fixtures, day index for day index;
 *  - a mark's one line carries the topic and the day in both
 *    reckonings, and nothing else;
 *  - a day's seat comes from the calendar's own angle law;
 *  - a feed past an hour is stale, and stale, down, and empty
 *    each speak exactly one plain line, with no em dash;
 *  - the receiving function refuses any file that is not
 *    exactly the three-field feed, whole;
 *  - the layer exists only in Discord mode: the bridge loads
 *    it, the module checks the mode itself, and the open web
 *    never fetches the feed.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const core = require("../docs/assets/js/sphere-discord-marks.js");
const bridge = read("docs/assets/js/sphere-discord-activity.js");
const modeSheet = read("docs/assets/css/sphere-discord-mode.css");
const marksModule = read("docs/assets/js/sphere-discord-marks.js");

test("the reckoning answers the standing fixtures", () => {
  // (day index from the anchor, pattern day, moon, moon day, kind)
  const fixtures = [
    [0, 1, 1, 1, "day"],        // Apr 17, 2026: Moon 1 Day 1
    [91, 92, 4, 8, "day"],      // Jul 17, 2026
    [151, 152, 6, 12, "day"],   // Sep 15, 2026
    [231, 232, 9, 8, "day"],    // Dec 4, 2026
    [252, 253, 10, 1, "day"],   // Dec 25, 2026
    [364, null, null, null, "out_of_time"], // Apr 16, 2027
    [365, 1, 1, 1, "day"]       // Apr 17, 2027: Pattern Year 2
  ];
  for (const [index, pd, moon, moonDay, kind] of fixtures) {
    const info = core.reckon(index);
    assert.equal(info.kind, kind, `index ${index} kind`);
    assert.equal(info.patternDay, pd, `index ${index} day`);
    assert.equal(info.moon, moon, `index ${index} moon`);
    assert.equal(info.moonDay, moonDay, `index ${index} moon day`);
  }
  assert.equal(core.reckon(231).civilISO, "2026-12-04");
  assert.equal(core.reckon(231).modelYear, 2026);
  assert.equal(core.reckon(365).patternYear, 2);
  assert.equal(core.reckon(365).modelYear, 2027);
});

test("the one line carries the topic and both reckonings", () => {
  const line = core.tellingFor({ day: 238, topic: "Fence work", color: "#FF8A5C" });
  assert.equal(
    line,
    "Fence work · Pattern Day 239, Moon 9 Day 15 · Friday, December 11, 2026"
  );
  const rest = core.tellingFor({ day: 364, topic: "Year turning", color: "#FF8A5C" });
  assert.match(rest, /the Day Out of Time/);
  assert.match(rest, /April 16, 2027/);
});

test("a day's seat follows the calendar's own angle law", () => {
  const seat = core.seatFor(238, 0.7);
  const angle = ((239 - 0.5) / 364) * 360;
  const rad = ((angle - 90) * Math.PI) / 180;
  assert.ok(Math.abs(seat.x - 0.7 * Math.cos(rad)) < 1e-9);
  assert.ok(Math.abs(seat.z - 0.7 * Math.sin(rad)) < 1e-9);
  assert.equal(seat.kind, "day");
  const gate = core.seatFor(364, 0.7);
  assert.equal(gate.kind, "out_of_time");
  assert.ok(Math.abs(gate.radius - 0.7 * 1.07) < 1e-9);
});

test("fresh, stale, empty: the feed's standing and its one line", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const fresh = { writtenAt: "2026-12-05T11:30:00Z", marks: [] };
  const stale = { writtenAt: "2026-12-05T10:59:00Z", marks: [] };
  assert.equal(core.feedState(fresh, now).state, "fresh");
  assert.equal(core.feedState(stale, now).state, "stale");
  assert.equal(core.feedState(null, now).state, "empty");
  assert.equal(core.feedState({ writtenAt: null, marks: [] }, now).state, "empty");
  assert.equal(core.noteFor("fresh", 0), null);
  const down = core.noteFor("down", null);
  const staleLine = core.noteFor("stale", 2 * 3600000 + 1);
  const empty = core.noteFor("empty", null);
  assert.equal(down, "The house's marks are not reaching this Sphere right now.");
  assert.match(staleLine, /gone stale, so they are not shown/);
  assert.match(staleLine, /2 hours ago/);
  assert.equal(empty, "No house marks have been written yet.");
  for (const line of [down, staleLine, empty]) {
    assert.ok(!line.includes("—"), "no em dash in the plain lines");
  }
});

test("marks stand only on their own model year, slotted by day", () => {
  const feed = {
    writtenAt: "2026-12-05T11:30:00Z",
    marks: [
      { day: 238, topic: "Fence work", color: "#FF8A5C" },
      { day: 238, topic: "Supper", color: "#5CC8FF" },
      { day: 400, topic: "Next year", color: "#5CC8FF" }
    ]
  };
  const shown = core.marksForModelYear(feed, 2026);
  assert.equal(shown.length, 2);
  assert.deepEqual(shown.map((e) => e.slot), [0, 1]);
  assert.equal(core.marksForModelYear(feed, 2027).length, 1);
  assert.equal(core.marksForModelYear(null, 2026).length, 0);
});

test("the layer is Discord mode only, bridge loaded, host seated", () => {
  assert.match(bridge, /sphere-discord-marks\.js/);
  assert.match(bridge, /sphereDiscordMarks/);
  assert.match(marksModule, /sof-discord-mode/);
  assert.match(marksModule, /LivingTimeSphereExtensionHost/);
  assert.match(marksModule, /discord-house-marks/);
  assert.match(modeSheet, /\.sof-house-marks-note/);
  // The open web's page never names the module: only the
  // bridge (itself gated) loads it.
  const page = read("docs/living-time-sphere.html");
  assert.ok(!page.includes("sphere-discord-marks.js"));
});

test("the receiving function refuses anything but the feed", async () => {
  const fn = await import(
    path.join(ROOT, "netlify/functions/sphere-marks.mjs"));
  const good = fn.cleanFeed({
    writtenAt: "2026-12-05T11:30:00Z",
    marks: [{ day: 238, topic: "Fence work", color: "#FF8A5C" }]
  });
  assert.ok(good);
  assert.equal(good.marks.length, 1);
  // A fourth field anywhere refuses the whole file: who set
  // it can never cross by accident.
  assert.equal(fn.cleanFeed({
    writtenAt: "2026-12-05T11:30:00Z",
    marks: [{ day: 238, topic: "Fence work", color: "#FF8A5C", who: "x" }]
  }), null);
  assert.equal(fn.cleanFeed({
    writtenAt: "2026-12-05T11:30:00Z",
    marks: [{ day: 238, topic: "Fence work", color: "gold" }]
  }), null);
  assert.equal(fn.cleanFeed({ marks: [] }), null);
  assert.equal(fn.cleanFeed({
    writtenAt: "2026-12-05T11:30:00Z",
    marks: [{ day: 1.5, topic: "Half a day", color: "#FF8A5C" }]
  }), null);
});
