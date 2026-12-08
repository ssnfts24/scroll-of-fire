"use strict";

/*
 * Sunset standard declaration (Dec 7, 2026 — Aaron's ruling,
 * 18:04 PST: "Make sunset the standard everywhere"). The Pattern
 * Day, its Moon day, and the Day Turn's 13 hours all turn at
 * sunset: the day born at the most recent sunset carries the
 * coming daylight's number, and Pattern Day 1 of the year is
 * born at the sunset opening April 17's daylight. This
 * supersedes the Nov 26, 2026 ruling ("the whole site reads the
 * day from local midnight, everywhere"), whose defaults were
 * landed Dec 3, 2026 and pinned by the midnight-default test
 * this file replaces.
 *
 * The change set flips the defaults to sunset at every layer
 * the Dec 3 set named — (a) calendar-cor.js, (b) the temporal
 * cursor and its coordinate labels, (c) the astronomy /
 * alignment / Sphere-model fallbacks — and at the two layers
 * Dec 3 left standing: (d) the authority's own default in
 * pattern-calendar.js, and (e) the Moons page's own default in
 * moons.js (part (d) of the Dec 3 verification, then Aaron's
 * separate call; his "everywhere" now covers it). The current-
 * day call sites that pinned "midnight" outright (the Sphere's
 * today reads, the Spark seats, the homepage and day-card
 * today lines) read sunset now, and the ones that fed the
 * authority a civil-date string for "today" hand it the
 * instant instead, so the boundary can actually turn.
 * Explicit midnight choices — a supplied config, a URL
 * reading, an engine option — keep working exactly as before;
 * the standard is the default, not a fence.
 *
 * Before / after at the pinned instant (Dec 3, 2026, 19:00 in
 * America/Los_Angeles, no config supplied): the homepage road
 * read Pattern Day 231 (today) before, and reads Pattern
 * Day 232 (the day born at that evening's Turning) after; the
 * cursor's boundary word and its coordinate label read
 * 'midnight' before and 'sunset' after. Aaron's own fixture
 * stands below: Dec 7, 2026, 17:49 PST at the farm (sunset
 * 16:19) is Pattern Day 236, Moon 9 Day 12 — while the same
 * evening's daylight read Pattern Day 235, Moon 9 Day 11.
 * Daylight readings keep their numbers under the standard:
 * July 17, 2026 in daylight is still Moon 4 Day 8, Pattern
 * Day 92, and Sept 15, 2026 in daylight is still Pattern
 * Day 152, Moon 6 Day 12.
 *
 * These tests run the REAL shipped files under the pinned
 * clock, the sphere-chip-midnight.test.js way.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

const ZONE = "America/Los_Angeles";
const EVENING = Date.UTC(2026, 11, 4, 3, 0, 0); // Dec 3, 2026 19:00 in Los Angeles

function buildWorld(pinnedMs, extra) {
  const RealDate = Date;
  class PinnedDate extends RealDate {
    constructor(...args) { super(...(args.length ? args : [pinnedMs])); }
    static now() { return pinnedMs; }
  }
  const RealDTF = Intl.DateTimeFormat;
  function PinnedDTF(locales, options) {
    const opts = { ...(options || {}) };
    if (!opts.timeZone) opts.timeZone = ZONE;
    return new RealDTF(locales, opts);
  }
  PinnedDTF.supportedLocalesOf = RealDTF.supportedLocalesOf;
  const intl = { ...Intl, DateTimeFormat: PinnedDTF };
  class PinnedCustomEvent {
    constructor(type, init) { this.type = type; this.detail = init && init.detail; }
  }
  const ctx = {
    console, Math, JSON, Object, Array, Number, String, Boolean,
    RegExp, Error, TypeError, Map, Set, Promise, Symbol,
    URLSearchParams,
    Date: PinnedDate,
    Intl: intl,
    CustomEvent: PinnedCustomEvent,
    dispatchEvent() { return true; },
    addEventListener() {},
    removeEventListener() {},
    document: { addEventListener() {} },
    location: { search: "", href: "https://codexofreality.org/" },
    ...(extra || {})
  };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  const dir = "docs/assets/js/calendar/";
  for (const f of [
    "pattern-calendar-version.js",
    "pattern-calendar-data.js",
    "pattern-calendar-format.js",
    "pattern-calendar-boundary.js",
    "pattern-calendar.js"
  ]) {
    vm.runInContext(read(dir + f), ctx, { filename: f });
  }
  return ctx;
}

function extractFunction(src, name) {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `${name} exists`);
  const open = src.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) return src.slice(start, i + 1);
    }
  }
  throw new Error(`unbalanced braces in ${name}`);
}

/* ---- (d) the authority's own default ---- */

test("(d) the bare authority call at 19:00 local reads the day born at the Turning", () => {
  const world = buildWorld(EVENING);
  const out = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(), timeZone: "America/Los_Angeles" })`,
    world
  );
  assert.equal(out.dayOfPatternYear, 232, "no mode named: the sunset standard answers, Pattern Day 232");
  assert.equal(out.boundaryMode, "sunset");
  assert.equal(out.afterBoundary, true);
});

test("(d) an explicit midnight choice at the authority still reads the civil day — the choice is preserved", () => {
  const world = buildWorld(EVENING);
  const out = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(), timeZone: "America/Los_Angeles", boundaryMode: "midnight" })`,
    world
  );
  assert.equal(out.dayOfPatternYear, 231, "an explicit midnight reading still stands on Dec 3's own day");
});

/* ---- Aaron's fixture, and the daylight fixtures re-cut ---- */

test("Aaron's fixture: Dec 7, 2026, 17:49 PST (farm sunset 16:19) is Pattern Day 236, Moon 9 Day 12", () => {
  const world = buildWorld(EVENING);
  const out = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 11, 8, 1, 49)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "16:19" })`,
    world
  );
  assert.equal(out.dayOfPatternYear, 236);
  assert.equal(out.moon, 9);
  assert.equal(out.day, 12);
});

test("the same evening under the shipped 18:00 clock has not yet turned — the clock a surface supplies is the boundary it gets", () => {
  const world = buildWorld(EVENING);
  const out = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 11, 8, 1, 49)), timeZone: "America/Los_Angeles", boundaryMode: "sunset" })`,
    world
  );
  assert.equal(out.dayOfPatternYear, 235, "17:49 is before the 18:00 fallback clock: Pattern Day 235 stands");
  assert.equal(out.moon, 9);
  assert.equal(out.day, 11);
});

test("daylight readings keep their numbers: July 17, 2026 is Moon 4 Day 8, Pattern Day 92; its evening carries 93", () => {
  const world = buildWorld(EVENING);
  const day = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 6, 17, 19, 0)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "20:10" })`,
    world
  );
  assert.equal(day.dayOfPatternYear, 92);
  assert.equal(day.moon, 4);
  assert.equal(day.day, 8);
  const evening = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 6, 18, 4, 30)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "20:10" })`,
    world
  );
  assert.equal(evening.dayOfPatternYear, 93, "after that day's sunset the next day is born: Pattern Day 93");
  assert.equal(evening.moon, 4);
  assert.equal(evening.day, 9);
});

test("daylight readings keep their numbers: Sept 15, 2026 is Pattern Day 152, Moon 6 Day 12", () => {
  const world = buildWorld(EVENING);
  const out = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 8, 15, 19, 0)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "19:30" })`,
    world
  );
  assert.equal(out.dayOfPatternYear, 152);
  assert.equal(out.moon, 6);
  assert.equal(out.day, 12);
});

test("Pattern Day 1 is born at the sunset opening April 17's daylight", () => {
  const world = buildWorld(EVENING);
  const born = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 3, 17, 2, 0)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "18:00" })`,
    world
  );
  assert.equal(born.patternYear, 1);
  assert.equal(born.dayOfPatternYear, 1, "April 16, 19:00 — after the Turning, Pattern Day 1 already stands");
  assert.equal(born.moon, 1);
  assert.equal(born.day, 1);
  const before = vm.runInContext(
    `PatternCalendar.fromCivilDate({ date: new Date(Date.UTC(2026, 3, 16, 19, 0)), timeZone: "America/Los_Angeles", boundaryMode: "sunset", sunsetTime: "18:00" })`,
    world
  );
  assert.equal(before.isDayOutOfTime, true, "April 16 in daylight is still the Day Out of Time");
});

/* ---- (a) the homepage road: calendar-cor -> CodexState ---- */

test("(a) homepage road at 19:00 local: the default reads the day born at the Turning, not the civil day", () => {
  const world = buildWorld(EVENING);
  vm.runInContext(read("docs/assets/js/calendar-cor.js"), world, { filename: "calendar-cor.js" });
  const out = vm.runInContext(`(() => {
    const cal = window.SOFCalendar;
    const moon = cal.get13Moon();
    return {
      boundary: cal.CONFIG.dayBoundary,
      fallbackSunset: cal.CONFIG.fallbackSunset,
      iso: cal.todayISO("America/Los_Angeles"),
      dayIndex: moon.dayIndex,
      moon: moon.moon,
      moonDay: moon.day
    };
  })()`, world);
  assert.equal(out.boundary, "sunset", "the shipped default is sunset (Aaron's ruling)");
  assert.equal(out.fallbackSunset, "18:00", "the sunset clock stands as the shipped fallback");
  assert.equal(out.iso, "2026-12-04", "at 19:00 the effective date is the coming daylight");
  assert.equal(out.dayIndex, 231, "Pattern Day 232 (zero-based 231) — the day born at the Turning");
  assert.equal(out.moon, 9);
  assert.equal(out.moonDay, 8);
});

test("(a) an explicit midnight config still reads the civil day — the choice is preserved", () => {
  const world = buildWorld(EVENING, { SOF_MOONS_CONFIG: { dayBoundary: "midnight" } });
  vm.runInContext(read("docs/assets/js/calendar-cor.js"), world, { filename: "calendar-cor.js" });
  const iso = vm.runInContext(`window.SOFCalendar.todayISO("America/Los_Angeles")`, world);
  assert.equal(iso, "2026-12-03", "a supplied midnight boundary still stands on the civil day");
});

/* ---- (b) the cursor road and its labels ---- */

function buildCursorWorld() {
  const world = buildWorld(EVENING);
  const dir = "docs/assets/js/calendar/";
  for (const f of ["temporal-coordinate-engine.js", "temporal-cursor-controller.js"]) {
    vm.runInContext(read(dir + f), world, { filename: f });
  }
  return world;
}

test("(b) the cursor's boundary word, its coordinate label, and its day math all read sunset", () => {
  const world = buildCursorWorld();
  const out = vm.runInContext(`(() => {
    const cursor = window.SOFTemporalCursor;
    cursor.setDate(new Date());
    const pos = cursor.resolvePosition(new Date(), { timeZone: "America/Los_Angeles" });
    return {
      stateBoundary: cursor.getState().boundary,
      coordinateLabel: cursor.getCoordinate().boundary,
      patternDay: pos.dayOfPatternYear
    };
  })()`, world);
  assert.equal(out.stateBoundary, "sunset", "getBoundary()'s fallback is the operative default: sunset");
  assert.equal(out.coordinateLabel, "sunset", "the label the engine records matches the day math");
  assert.equal(out.patternDay, 232, "at 19:00 the cursor stands on the day born at the Turning, Pattern Day 232");
});

test("(b) an explicit midnight boundary through the cursor still reads the civil day — the choice is preserved", () => {
  const world = buildCursorWorld();
  const day = vm.runInContext(
    `window.SOFTemporalCursor.resolvePosition(new Date(), { timeZone: "America/Los_Angeles", boundaryMode: "midnight" }).dayOfPatternYear`,
    world
  );
  assert.equal(day, 231, "an explicit midnight choice still stands on Dec 3's own day");
});

test("(b) the coordinate UI's own label feed defaults to sunset", () => {
  const world = buildWorld(EVENING);
  vm.runInContext(read("docs/assets/js/calendar/temporal-coordinate-engine.js"), world, { filename: "engine" });
  const fn = extractFunction(read("docs/assets/js/calendar/temporal-coordinate-ui.js"), "buildCoordinate");
  const label = vm.runInContext(`(${fn})(new Date(Date.UTC(2026, 11, 3, 12))).boundary`, world);
  assert.equal(label, "sunset", "no coordinate is stamped 'midnight' while its day math is sunset");
});

/* ---- (c) the astronomy / alignment defaults ---- */

test("(c) the astronomy default boundary mode is sunset", () => {
  const world = buildWorld(EVENING);
  vm.runInContext(read("docs/assets/js/astronomy/astronomy-version.js"), world, { filename: "astronomy-version.js" });
  const mode = vm.runInContext(`globalThis.AstronomyVersion.defaultBoundaryMode`, world);
  assert.equal(mode, "sunset");
});

test("(c) the alignment stack's own fallbacks read sunset at the named sites", () => {
  const data = read("docs/assets/js/alignment/alignment-ledger-data.js");
  assert.ok(data.includes('boundaryMode || "sunset"'), "AlignmentLedgerData.getRecord falls back to sunset");
  const ui = read("docs/assets/js/alignment/alignment-ui.js");
  assert.ok(ui.includes('boundaryMode: "sunset"'), "the Alignment page's initial state is sunset (URL state still overrides)");
  const model = read("docs/assets/js/sphere/living-time-sphere-model.js");
  assert.ok(model.includes('boundaryMode || "sunset"'), "buildTodayModel falls back to sunset");
});

/* ---- (e) the Moons page's own default (Dec 3's part (d)) ---- */

test("(e) the Moons page's own shipped default is sunset", () => {
  const moons = read("docs/assets/js/moons.js");
  assert.ok(moons.includes('dayBoundary: "sunset"'), "moons.js DEFAULT_CONFIG carries the sunset standard (visitor choices still override)");
  const cor = read("docs/assets/js/calendar-cor.js");
  assert.ok(cor.includes('dayBoundary: "sunset"'), "calendar-cor.js DEFAULT_CONFIG carries the sunset standard");
});

/* ---- copy: the astrology layer states the truth ---- */

test("astrology copy no longer states a sunset turnover as this layer's rule", () => {
  const src = read("docs/assets/js/astrology.js");
  assert.ok(!src.includes("including sunset turnover"), "the panel line's old claim is gone");
  assert.ok(!src.includes("When Sunset Boundary advances the calendar"), "the header's old claim is gone");
  assert.ok(
    src.includes("Reflection follows the effective Remnant date the Moons layer supplies."),
    "the panel line states the truth: this layer follows the Moons layer's effective date"
  );
});
