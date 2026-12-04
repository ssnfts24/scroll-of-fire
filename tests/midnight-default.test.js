"use strict";

/*
 * Midnight default declaration (Dec 3, 2026 — Aaron's standing
 * ruling, Nov 26, 2026, live Nov 27: "the whole site reads the
 * day from local midnight, everywhere"). The Dec 3, 2026
 * verification against origin/main proved the ruling had never
 * landed at the defaults: "sunset" (a fixed 18:00 local clock)
 * was still the default at four layers. This change set flips
 * the three unambiguous defaults — parts (a)–(c) of the
 * verification — and nothing else:
 *
 *   (a) calendar-cor.js DEFAULT_CONFIG.dayBoundary
 *       "sunset" -> "midnight" (fallbackSunset "18:00" stands
 *       for those who choose sunset explicitly). This cures
 *       the homepage / CodexState / share-day road.
 *   (b) temporal-cursor-controller.js getBoundary()'s
 *       fallback 'sunset' -> 'midnight' (SOFObservatoryState
 *       is never assigned anywhere, so the fallback is the
 *       operative default), plus the label feed in
 *       temporal-coordinate-ui.js whose own fallback could
 *       still stamp 'sunset' on a coordinate whose day math
 *       is midnight. This cures day-notes.js and
 *       hearth-window.js through the cursor, untouched.
 *   (c) astronomy-version.js DEFAULT_BOUNDARY_MODE
 *       "sunset" -> "midnight", with the alignment stack
 *       following: alignment-ledger-data.js's getRecord
 *       fallback, alignment-ui.js's initial state, and
 *       living-time-sphere-model.js buildTodayModel's
 *       fallback. Explicit visitor choices through the UI
 *       and URL keep working exactly as before.
 *
 * Part (d) — the Moons page's frozen config and moons.js's
 * CONFIG default — is Aaron's separate call and is NOT
 * touched by this change set.
 *
 * Before / after at the pinned instant (Dec 3, 2026, 19:00 in
 * America/Los_Angeles, no config supplied): the homepage road
 * read Pattern Day 232 (tomorrow) before, and reads Pattern
 * Day 231 (today) after; the cursor's boundary word and its
 * coordinate label read 'sunset' before and 'midnight' after.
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

/* ---- (a) the homepage road: calendar-cor -> CodexState ---- */

test("(a) homepage road at 19:00 local: the default reads today's Pattern day, not tomorrow's", () => {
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
  assert.equal(out.boundary, "midnight", "the shipped default is midnight (Aaron's ruling)");
  assert.equal(out.fallbackSunset, "18:00", "the sunset clock stands for those who choose sunset");
  assert.equal(out.iso, "2026-12-03", "at 19:00 the effective date is still today");
  assert.equal(out.dayIndex, 230, "Pattern Day 231 (zero-based 230) — Dec 3's own day");
  assert.equal(out.moon, 9);
  assert.equal(out.moonDay, 7);
});

test("(a) an explicit sunset config still turns the day at 18:00 — the choice is preserved", () => {
  const world = buildWorld(EVENING, { SOF_MOONS_CONFIG: { dayBoundary: "sunset", fallbackSunset: "18:00" } });
  vm.runInContext(read("docs/assets/js/calendar-cor.js"), world, { filename: "calendar-cor.js" });
  const iso = vm.runInContext(`window.SOFCalendar.todayISO("America/Los_Angeles")`, world);
  assert.equal(iso, "2026-12-04", "a supplied sunset boundary still rolls the day forward at 18:00");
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

test("(b) the cursor's boundary word, its coordinate label, and its day math all read midnight", () => {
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
  assert.equal(out.stateBoundary, "midnight", "getBoundary()'s fallback is the operative default: midnight");
  assert.equal(out.coordinateLabel, "midnight", "the label the engine records matches the day math");
  assert.equal(out.patternDay, 231, "at 19:00 the cursor stands on today, Pattern Day 231");
});

test("(b) an explicit sunset boundary through the cursor still rolls forward — the choice is preserved", () => {
  const world = buildCursorWorld();
  const day = vm.runInContext(
    `window.SOFTemporalCursor.resolvePosition(new Date(), { timeZone: "America/Los_Angeles", boundaryMode: "sunset" }).dayOfPatternYear`,
    world
  );
  assert.equal(day, 232, "an explicit sunset choice still turns the day at 18:00");
});

test("(b) the coordinate UI's own label feed defaults to midnight", () => {
  const world = buildWorld(EVENING);
  vm.runInContext(read("docs/assets/js/calendar/temporal-coordinate-engine.js"), world, { filename: "engine" });
  const fn = extractFunction(read("docs/assets/js/calendar/temporal-coordinate-ui.js"), "buildCoordinate");
  const label = vm.runInContext(`(${fn})(new Date(Date.UTC(2026, 11, 3, 12))).boundary`, world);
  assert.equal(label, "midnight", "no coordinate is stamped 'sunset' while its day math is midnight");
});

/* ---- (c) the astronomy / alignment defaults ---- */

test("(c) the astronomy default boundary mode is midnight", () => {
  const world = buildWorld(EVENING);
  vm.runInContext(read("docs/assets/js/astronomy/astronomy-version.js"), world, { filename: "astronomy-version.js" });
  const mode = vm.runInContext(`globalThis.AstronomyVersion.defaultBoundaryMode`, world);
  assert.equal(mode, "midnight");
});

test("(c) the alignment stack's own fallbacks read midnight at the named sites", () => {
  const data = read("docs/assets/js/alignment/alignment-ledger-data.js");
  assert.ok(data.includes('boundaryMode || "midnight"'), "AlignmentLedgerData.getRecord falls back to midnight");
  const ui = read("docs/assets/js/alignment/alignment-ui.js");
  assert.ok(ui.includes('boundaryMode: "midnight"'), "the Alignment page's initial state is midnight (URL state still overrides)");
  const model = read("docs/assets/js/sphere/living-time-sphere-model.js");
  assert.ok(model.includes('boundaryMode || "midnight"'), "buildTodayModel falls back to midnight");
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
