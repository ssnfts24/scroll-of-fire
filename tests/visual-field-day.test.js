"use strict";

/**
 * Visual Field — the Living Seed (Slice One of the Visual Field's
 * next level, Aaron, Dec 9, 2026: "Take what I had already built
 * to the next levels. Like way past what it is now. Think big.")
 *
 * Covers: the day's field spec read through the standing
 * authorities (PatternCalendar at the sunset boundary, Grand13's
 * Day Turn, PatternCalendarData's Moon table); the deterministic
 * day seed (the same day opens the same field everywhere; the
 * next day opens a different one); the Moon tone/name tables
 * pinned against the canonical data file and Aaron's standing
 * table; the Day Out of Time standing honestly outside the count
 * (no Moon, no tone, the turning seed); and the seal's dayField
 * block (manifest-practice) — cleaned, bounded, and honest about
 * whether the sealed seed was the day's own.
 *
 * The sunset convention: the web instruments read the calendar's
 * conventional sunset (18:00), the identical call the seal path
 * and the Sphere's Grand 13 band make, so the chip, the seal, and
 * the record's own temporal stamp can never disagree on this
 * page. The phone's real-sunset reading is the Living Day app's
 * own road and is not this surface's to move.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const DOCS = path.resolve(__dirname, "../docs");
const JS = path.join(DOCS, "assets/js");

/* The real authorities, loaded in the site's own order. */
require(path.join(JS, "calendar/pattern-calendar-version.js"));
require(path.join(JS, "calendar/pattern-calendar-data.js"));
require(path.join(JS, "calendar/pattern-calendar-format.js"));
require(path.join(JS, "calendar/pattern-calendar-boundary.js"));
require(path.join(JS, "calendar/pattern-calendar.js"));
require(path.join(JS, "calendar/grand13-turns.js"));

const Day = require(path.join(JS, "visual-field-day.js"));
const Practice = require(path.join(JS, "manifest-practice.js"));

const AUTHORITIES = {
  calendar: globalThis.PatternCalendar,
  grand13: globalThis.Grand13,
  data: globalThis.PatternCalendarData,
  timeZone: "America/Los_Angeles"
};

/* Aaron's own fixture, from his Dec 9 screenshots and the
   standing record: Wed Dec 9, 2026 daylight is Pattern Day 237,
   Moon 9 Day 13, the Return Path, whose tone is 285 Hz. */
const SCREENSHOT_INSTANT = new Date("2026-12-09T21:11:00.000Z"); // 13:11 PST

test("the day's spec reads Aaron's fixture whole", () => {
  const spec = Day.specForInstant({ ...AUTHORITIES, instant: SCREENSHOT_INSTANT });
  assert.ok(spec, "spec stands");
  assert.equal(spec.insideCountedYear, true);
  assert.equal(spec.patternDay, 237);
  assert.equal(spec.moon, 9);
  assert.equal(spec.moonDay, 13);
  assert.equal(spec.moonName, "Return Path");
  assert.equal(spec.toneHz, 285);
  assert.equal(spec.seedOrigin, "day");
  assert.ok(spec.dayTurnHour >= 1 && spec.dayTurnHour <= 13, "a Day Turn hour stands");
  assert.equal(typeof spec.dayTurnHourName, "string");
});

test("the same day opens the same field, everywhere, every time", () => {
  const a = Day.specForInstant({ ...AUTHORITIES, instant: SCREENSHOT_INSTANT });
  const b = Day.specForInstant({
    ...AUTHORITIES,
    instant: new Date("2026-12-09T17:00:00.000Z") // 09:00 PST, same Pattern day
  });
  assert.equal(a.seed, b.seed);
  assert.ok(a.seed >= 0 && a.seed < 10000, "seed in the engine's range");

  const next = Day.specForInstant({
    ...AUTHORITIES,
    instant: new Date("2026-12-10T21:11:00.000Z")
  });
  assert.equal(next.patternDay, 238);
  assert.notEqual(next.seed, a.seed, "the next day opens a different field");
});

test("the Moon tables match the canonical data and Aaron's standing table", () => {
  assert.deepEqual(
    [...Day.MOON_TONES],
    [144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111]
  );
  const data = globalThis.PatternCalendarData;
  assert.deepEqual([...Day.MOON_NAMES], data.moons.map(m => m.name));
  for (let moon = 1; moon <= 13; moon += 1) {
    assert.equal(Day.moonTone(moon, data), Day.MOON_TONES[moon - 1], `Moon ${moon} tone`);
    assert.equal(Day.moonName(moon, data), Day.MOON_NAMES[moon - 1], `Moon ${moon} name`);
    /* The fallback tables agree when no data stands. */
    assert.equal(Day.moonTone(moon, null), Day.MOON_TONES[moon - 1]);
    assert.equal(Day.moonName(moon, null), Day.MOON_NAMES[moon - 1]);
  }
  assert.equal(Day.moonTone(0), null);
  assert.equal(Day.moonTone(14), null);
  assert.equal(Day.moonName("x"), null);
});

test("the Day Out of Time stands outside the count, honestly", () => {
  /* Apr 16, 2027 is the Day Out of Time of the 2026 Pattern year
     (verified against the calendar itself in this suite's probe:
     PD 364 = Apr 15, the year turns Apr 17). */
  const spec = Day.specForInstant({
    ...AUTHORITIES,
    instant: new Date("2027-04-16T20:00:00.000Z")
  });
  assert.ok(spec, "spec stands");
  assert.equal(spec.isDayOutOfTime, true);
  assert.equal(spec.insideCountedYear, false);
  assert.equal(spec.patternDay, null);
  assert.equal(spec.moon, null);
  assert.equal(spec.toneHz, null, "no Moon, no tone — nothing invented");
  assert.equal(spec.seedOrigin, "turning");
  assert.ok(spec.seed >= 0 && spec.seed < 10000);
  assert.match(Day.chipText(spec), /Day Out of Time/);
});

test("without the calendar there is no spec — never an invented one", () => {
  assert.equal(Day.specForInstant({ instant: SCREENSHOT_INSTANT }), null);
  assert.equal(Day.specForInstant({ calendar: {}, instant: SCREENSHOT_INSTANT }), null);
  assert.equal(Day.daySeedFor(null), null);
  assert.equal(Day.daySeedFor({ anchorYear: 2026, patternDay: 999, moon: 9, moonDay: 13 }), null);
  assert.equal(Day.chipText(null), "Day: —");
});

test("the chip names the coordinate in full", () => {
  const spec = Day.specForInstant({ ...AUTHORITIES, instant: SCREENSHOT_INSTANT });
  const chip = Day.chipText(spec);
  assert.match(chip, /Moon 9 · Return Path/);
  assert.match(chip, /Day 13/);
  assert.match(chip, /Pattern Day 237/);
  assert.match(chip, /285 Hz/);
  assert.match(chip, /Day Turn hour \d+ · \w+/);
});

test("the seal's dayField block is cleaned, bounded, and honest", () => {
  const spec = Day.specForInstant({ ...AUTHORITIES, instant: SCREENSHOT_INSTANT });

  const dayBlock = Practice.buildDayFieldBlock({ ...spec, seedIsDaySeed: true });
  assert.equal(dayBlock.seedOrigin, "day");
  assert.equal(dayBlock.patternDay, 237);
  assert.equal(dayBlock.moon, 9);
  assert.equal(dayBlock.moonDay, 13);
  assert.equal(dayBlock.moonName, "Return Path");
  assert.equal(dayBlock.toneHz, 285);
  assert.equal(dayBlock.anchorYear, 2026);

  const wandered = Practice.buildDayFieldBlock({ ...spec, seedIsDaySeed: false });
  assert.equal(wandered.seedOrigin, "keeper", "a wandered seed is named the keeper's");

  const record = Practice.buildSessionRecord({
    intention: "test the day field",
    seed: spec.seed,
    dayField: { ...spec, seedIsDaySeed: true }
  });
  assert.equal(record.payload.manifestPractice.dayField.seedOrigin, "day");
  assert.equal(record.payload.manifestPractice.dayField.toneHz, 285);
  assert.equal(record.payload.manifestPractice.seed, spec.seed);

  const bare = Practice.buildSessionRecord({ intention: "no day field" });
  assert.equal(bare.payload.manifestPractice.dayField, null, "absent stays absent");

  const dirty = Practice.buildDayFieldBlock({
    seedIsDaySeed: true,
    seedOrigin: "day",
    patternDay: "237",
    moon: 99,
    toneHz: -5,
    moonName: 42
  });
  assert.equal(dirty.patternDay, 237, "numeric strings clean to numbers");
  assert.equal(dirty.moon, 13, "out-of-range clamps to the table's edge, never invents a Moon");
  assert.equal(dirty.toneHz, 20, "tone clamps into the carrier's own range");
  assert.equal(dirty.moonName, "42", "names pass through the house's one cleaner, as every field does");
  const unnamed = Practice.buildDayFieldBlock({ seedIsDaySeed: false, moonName: "   " });
  assert.equal(unnamed.moonName, null, "a blank name stays null");
});

test("teach.html carries the Living Seed wiring", () => {
  const pageHtml = fs.readFileSync(path.join(DOCS, "teach.html"), "utf8");
  // CSP cure (Dec 25, 2026): the page's own script moved to an external file under
  // assets/js/inline/; read it with the page.
  const html = pageHtml + "\n" + [...pageHtml.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => fs.readFileSync(path.join(DOCS, "assets/js/inline", m[1]), "utf8")).join("\n");
  assert.match(html, /id="hudDay"/, "the Day chip stands in the HUD");
  assert.match(html, /id="todayBtn"/, "the Today control stands beside Seed");
  assert.match(html, /visual-field-day\.js\?v=20261209-vfd1/, "the module is loaded, stamped");
  assert.match(html, /grand13-turns\.js/, "the Day Turn authority is loaded");
  assert.match(html, /__sofVisualFieldDay/, "the seal path's getter stands");
  assert.match(html, /applyDayField/, "the day is applied on open");
});
