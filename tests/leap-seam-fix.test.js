"use strict";

/**
 * The leap seam fix (Dec 6, 2026 — Aaron's word: "We need to fix
 * that though").
 *
 * The seam, logged Nov 20, 2026 and standing since: at the leap
 * Deep Time Day (2028-04-16) PatternCalendar counts the day
 * outside the count, while the coordinate engine's own
 * decomposition — the fixed 365-day cycle it falls back to when
 * PatternCalendar is not loaded — counted it as Pattern Day 1
 * of the next cycle, read the true Pattern Day 1 as Pattern
 * Day 2, and let every later cycle boundary creep a day
 * earlier for each leap day absorbed. The Nov 20 closing had
 * taught the engine to take the decomposition from
 * PatternCalendar when the calendar is present; the fixed cycle
 * survived underneath as the fallback. This change set makes
 * the fallback leap-true: it walks the same anniversary
 * windows PatternCalendar counts by (365 days, or 366 when a
 * February 29 falls inside; counted days 1–364, then the Day
 * Out of Time outside, then — in a 366-day window only — the
 * Deep Time Day outside), so the engine agrees with the
 * canonical calendar on every day in both paths.
 *
 * These tests pin that agreement day by day over the leap
 * spans, not on samples: the 2027–2028 and 2031–2032 leap
 * windows, the 2099–2100 century window (2100 is not a leap
 * year, so no Deep Time Day stands in it), a plain window, and
 * a pre-epoch window. The canonical path's outputs are pinned
 * against PatternCalendar itself, so the fix is also the proof
 * that no counted day moved.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const CALENDAR_DIR = "docs/assets/js/calendar";

function loadStack({ withCalendar }) {
  class CustomEvent {
    constructor(type, options = {}) {
      this.type = type;
      this.detail = options.detail;
    }
  }

  const listeners = {};

  const context = {
    console,
    Date,
    Intl,
    CustomEvent,
    URLSearchParams,
    queueMicrotask,
    location: { search: "" },
    addEventListener(type, callback) {
      (listeners[type] ??= []).push(callback);
    },
    removeEventListener() {},
    dispatchEvent(event) {
      for (const callback of listeners[event.type] || []) {
        callback(event);
      }
      return true;
    }
  };

  context.window = context;
  context.globalThis = context;

  vm.createContext(context);

  const files = [
    "pattern-calendar-version.js",
    "pattern-calendar-data.js",
    "pattern-calendar-format.js",
    "pattern-calendar-boundary.js",
    ...(withCalendar ? ["pattern-calendar.js"] : []),
    "temporal-coordinate-engine.js"
  ];

  for (const file of files) {
    vm.runInContext(
      fs.readFileSync(path.resolve(__dirname, "..", CALENDAR_DIR, file), "utf8"),
      context,
      { filename: file }
    );
  }

  return context;
}

const canonical = loadStack({ withCalendar: true });
const fallback = loadStack({ withCalendar: false });

assert.ok(canonical.PatternCalendar, "canonical stack carries PatternCalendar");
assert.equal(
  fallback.PatternCalendar,
  undefined,
  "fallback stack must not carry PatternCalendar — that absence is the point"
);

function iso(y, m, d) {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function eachDay(startISO, endISO, fn) {
  let [y, m, d] = startISO.split("-").map(Number);
  for (;;) {
    const cur = iso(y, m, d);
    fn(cur, y, m, d);
    if (cur === endISO) break;
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    y = next.getUTCFullYear();
    m = next.getUTCMonth() + 1;
    d = next.getUTCDate();
  }
}

function canonicalPosition(civil) {
  const r = canonical.PatternCalendar.fromCivilDate({
    date: civil,
    timeZone: "UTC",
    boundaryMode: "midnight"
  });
  return {
    patternDay: r.dayOfPatternYear,
    moon: r.moon,
    moonDay: r.day,
    isDayOutOfTime: r.isDayOutOfTime,
    isDeepTimeDay: r.isDeepTimeDay
  };
}

function enginePosition(engine, y, m, d) {
  const r = engine.remnant13MoonsFromDate(new Date(y, m - 1, d, 12, 0, 0, 0));
  return {
    patternDay: r.patternDay,
    moon: r.moon,
    moonDay: r.moonDay,
    isDayOutOfTime: r.isDayOutOfTime,
    isDeepTimeDay: r.isDeepTimeDay
  };
}

const SPANS = [
  ["2027-04-15", "2028-04-19"], // the leap window of Pattern Year 2 (Feb 29, 2028 inside)
  ["2031-04-15", "2032-04-19"], // the leap window of Pattern Year 6 (Feb 29, 2032 inside)
  ["2099-04-15", "2100-04-19"], // the century window: 2100 is not a leap year
  ["2026-04-15", "2027-04-19"], // a plain window
  ["1901-04-15", "1902-04-19"] // a pre-epoch window
];

test("leap seam: the engine without the calendar agrees with PatternCalendar on every day of the spans", () => {
  const engine = fallback.SOFTemporalCoordinate;
  let days = 0;

  for (const [start, end] of SPANS) {
    eachDay(start, end, (civil, y, m, d) => {
      days += 1;
      assert.deepEqual(
        enginePosition(engine, y, m, d),
        canonicalPosition(civil),
        civil
      );
    });
  }

  assert.ok(days > 1800, `the battery walks whole spans, not samples (${days} days)`);
});

test("leap seam: the engine with the calendar agrees on the same spans, so no counted day moved", () => {
  const engine = canonical.SOFTemporalCoordinate;
  let days = 0;

  for (const [start, end] of SPANS) {
    eachDay(start, end, (civil, y, m, d) => {
      days += 1;
      assert.deepEqual(
        enginePosition(engine, y, m, d),
        canonicalPosition(civil),
        civil
      );
    });
  }

  assert.ok(days > 1800, `the battery walks whole spans, not samples (${days} days)`);
});

test("leap seam: April 15–17, 2028 read the same in both engine paths", () => {
  for (const stack of [canonical, fallback]) {
    const engine = stack.SOFTemporalCoordinate;

    const last = engine.remnant13MoonsFromDate(new Date(2028, 3, 14, 12));
    assert.equal(last.patternDay, 364);
    assert.equal(last.moon, 13);
    assert.equal(last.moonDay, 28);

    const gate = engine.remnant13MoonsFromDate(new Date(2028, 3, 15, 12));
    assert.equal(gate.patternDay, null, "the Day Out of Time has no Pattern Day");
    assert.equal(gate.isDayOutOfTime, true);
    assert.equal(gate.isDeepTimeDay, false);
    assert.equal(gate.patternYear, 2027, "the outside days belong to the closing cycle");

    const deep = engine.remnant13MoonsFromDate(new Date(2028, 3, 16, 12));
    assert.equal(deep.patternDay, null, "the Deep Time Day has no Pattern Day");
    assert.equal(deep.moon, null);
    assert.equal(deep.moonDay, null);
    assert.equal(deep.isDayOutOfTime, false);
    assert.equal(deep.isDeepTimeDay, true);
    assert.equal(deep.patternYear, 2027, "the Deep Time Day closes the leap cycle; it does not open the next");
    assert.equal(deep.labels.compact, "Deep Time Day");
    assert.equal(deep.dayWithinCycle, 366, "the seam position one past the Day Out of Time's 365");

    const first = engine.remnant13MoonsFromDate(new Date(2028, 3, 17, 12));
    assert.equal(first.patternDay, 1, "Pattern Day 1 stands on April 17, not April 16");
    assert.equal(first.moon, 1);
    assert.equal(first.moonDay, 1);
    assert.equal(first.patternYear, 2028);
  }
});

test("leap seam: 2100 holds no Deep Time Day in either path", () => {
  for (const stack of [canonical, fallback]) {
    const engine = stack.SOFTemporalCoordinate;
    eachDay("2099-04-17", "2100-04-17", (civil, y, m, d) => {
      const r = engine.remnant13MoonsFromDate(new Date(y, m - 1, d, 12));
      assert.equal(r.isDeepTimeDay, false, civil);
    });

    const gate2100 = engine.remnant13MoonsFromDate(new Date(2100, 3, 16, 12));
    assert.equal(gate2100.patternDay, null);
    assert.equal(gate2100.isDayOutOfTime, true, "2100-04-16 is the Day Out of Time, the only outside day that year");
    assert.equal(gate2100.isDeepTimeDay, false);
  }
});

test("leap seam: the standing fixtures read the same through the fallback", () => {
  const engine = fallback.SOFTemporalCoordinate;
  const fixtures = [
    [2026, 7, 17, 4, 8, 92], // Jul 17, 2026 = Moon 4 · Day 8 · Pattern Day 92
    [2026, 9, 15, 6, 12, 152], // Sep 15, 2026 = Pattern Day 152 · Moon 6 · Day 12
    [2026, 12, 6, 9, 10, 234] // Dec 6, 2026 = Pattern Day 234 · Moon 9 · Day 10
  ];

  for (const [y, m, d, moon, moonDay, patternDay] of fixtures) {
    const r = engine.remnant13MoonsFromDate(new Date(y, m - 1, d, 12));
    assert.equal(r.patternDay, patternDay, `${y}-${m}-${d}`);
    assert.equal(r.moon, moon, `${y}-${m}-${d}`);
    assert.equal(r.moonDay, moonDay, `${y}-${m}-${d}`);
  }
});
