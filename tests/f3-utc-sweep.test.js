"use strict";

/* F3 bare-UTC sweep (Dec 1, 2026) — the day reads by LOCAL MIDNIGHT
   everywhere (Aaron's Nov 26, 2026 ruling). These tests pin the three
   true day-boundary reads the sweep fixed, at local-midnight edges in
   a non-UTC zone, and re-pin the canonical calendar fixtures the
   sweep was forbidden to break. The whole file runs in
   America/Los_Angeles so local and UTC days genuinely differ. */
process.env.TZ = "America/Los_Angeles";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

const CALENDAR_SCRIPTS = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js"
];

function baseContext(extra = {}) {
  const context = {
    Intl,
    Date,
    console,
    setTimeout,
    clearTimeout,
    ...extra
  };
  context.globalThis = context;
  context.window = context;
  return context;
}

test("canonical fixtures reproduce exactly after the sweep", () => {
  const context = baseContext();
  CALENDAR_SCRIPTS.forEach(script => vm.runInNewContext(read(script), context));
  const fixtures = [
    ["2026-07-17", 4, 8, 92],
    ["2026-09-15", 6, 12, 152],
    ["2026-11-30", 9, 4, 228],
    ["2026-12-25", 10, 1, 253]
  ];
  /* A date string denotes the engine's UTC-noon pure date; zones far
     ahead of UTC read that instant as their next civil day, so the
     fixture zones stay within the string convention's reach. */
  for (const zone of ["America/Los_Angeles", "UTC", "America/New_York"]) {
    for (const [date, moon, day, patternDay] of fixtures) {
      const mapped = context.PatternCalendar.fromCivilDate({
        date,
        timeZone: zone,
        boundaryMode: "midnight"
      });
      assert.equal(mapped.moon, moon, `${date} in ${zone}: moon`);
      assert.equal(mapped.day, day, `${date} in ${zone}: day`);
      assert.equal(mapped.dayOfPatternYear, patternDay, `${date} in ${zone}: pattern day`);
    }
  }
});

/* A timed evening plan: 19:00 on Jan 5, 2027 in Los Angeles is stored
   as the instant 2027-01-06T03:00:00Z. Its day is Jan 5 — by UTC slice
   it read Jan 6, one day late. */
const EVENING_PLAN_START = "2027-01-06T03:00:00.000Z";

function eveningPlanRecord() {
  return {
    id: "plan-f3-evening",
    type: "event",
    subtype: "event",
    title: "Evening plan",
    summary: "",
    tags: ["living-planner", "event"],
    temporal: {
      timezone: "America/Los_Angeles",
      boundaryMode: "midnight",
      civilDate: "2026-12-20",
      patternYear: 2026,
      moon: 9,
      moonDay: 1,
      patternDay: 200,
      week: 29,
      outsideDay: false
    },
    payload: {
      planner: { version: "1.1.0", category: "event", symbol: "◆", intention: "" },
      schedule: {
        version: "1.0.0",
        kind: "event",
        status: "planned",
        priority: "normal",
        allDay: false,
        timezone: "America/Los_Angeles",
        start: EVENING_PLAN_START,
        end: null,
        startDate: null,
        endDate: null,
        durationMinutes: null,
        recurrence: { frequency: "none", interval: 1, byWeekday: [], byMonthDay: [], count: null, until: null, rawRRule: null },
        reminders: [],
        attendees: [],
        availability: "busy",
        locationId: null,
        locationLabel: null,
        completedAt: null
      }
    },
    provenance: { source: "living-planner" }
  };
}

function loadPlannerContext(record) {
  const puts = [];
  const repo = {
    query: async () => [record],
    all: async () => [record],
    get: async id => (id === record.id ? record : null),
    put: async next => { puts.push(next); return next; },
    remove: async () => true
  };
  const context = baseContext({
    CodexLifeAtlasRepository: { createPersistentRepository: () => repo },
    LivingTimeSphereLiveData: {
      getSnapshot: () => ({ timeZone: "America/Los_Angeles", boundaryMode: "midnight", pattern: {} })
    }
  });
  [
    ...CALENDAR_SCRIPTS,
    "docs/assets/js/life-atlas/life-atlas-schema.js",
    "docs/assets/js/life-atlas/life-atlas-scheduling.js",
    "docs/assets/js/life-atlas/life-atlas-planner.js"
  ].forEach(script => vm.runInNewContext(read(script), context));
  return { context, repo, puts };
}

test("planner repair reads a timed plan's day in its own timezone, not by UTC slice", async () => {
  const { context } = loadPlannerContext(eveningPlanRecord());
  const plans = await context.CodexLivingPlanner.plansForYear(2026);
  assert.equal(plans.length, 1);
  /* Jan 5, 2027 in Los Angeles: Moon 10, Day 12, Pattern Day 264.
     The UTC slice would have repaired it onto Jan 6 (Pattern Day 265). */
  assert.equal(plans[0].temporal.civilDate, "2027-01-05");
  assert.equal(plans[0].temporal.patternDay, 264);
  assert.equal(plans[0].temporal.moon, 10);
  assert.equal(plans[0].temporal.moonDay, 12);
});

test("planner edit prefill keeps an evening plan on its local day", async () => {
  const { context, puts } = loadPlannerContext(eveningPlanRecord());
  const saved = await context.CodexLivingPlanner.updatePlan("plan-f3-evening", {});
  assert.equal(saved.id, "plan-f3-evening");
  /* No date/time given: the prefill must reuse the plan's own local
     day and wall time — Jan 5 at 19:00 Los Angeles, which is the very
     instant the plan already held. Before the fix the prefilled date
     was the UTC day (Jan 6) and saving moved the plan a day late. */
  assert.equal(saved.temporal.civilDate, "2027-01-05");
  assert.equal(saved.payload.schedule.start, EVENING_PLAN_START);
  assert.ok(puts.length >= 1);
});

test("equinox passage default year is the visitor's local year", () => {
  /* Pin "now" to 2027-01-01T02:00Z: still Dec 31, 2026 in Los Angeles.
     By UTC the year had already flipped to 2027. */
  const PIN = Date.UTC(2027, 0, 1, 2, 0, 0);
  class FakeDate extends Date {
    constructor(...args) { super(...(args.length ? args : [PIN])); }
    static now() { return PIN; }
  }
  const storage = new Map();
  const context = baseContext({
    Date: FakeDate,
    URL,
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, String(value)); }
    }
  });
  context.location = new URL("https://codexofreality.org/equinox-passage.html");
  context.document = {
    readyState: "complete",
    body: {},
    getElementById() { return null; },
    addEventListener() {},
    dispatchEvent() {}
  };
  context.CustomEvent = function CustomEvent(type, init) { return { type, detail: init?.detail }; };
  [
    ...CALENDAR_SCRIPTS,
    "docs/assets/js/astronomy/astronomy-version.js",
    "docs/assets/js/astronomy/astronomy-sources.js",
    "docs/assets/js/astronomy/timezone-tools.js",
    "docs/assets/js/astronomy/equinox-reference-data.js",
    "docs/assets/js/astronomy/lunar-at-equinox.js",
    "docs/assets/js/astronomy/equinox-engine.js",
    "docs/assets/js/equinox/equinox-passage-format.js",
    "docs/assets/js/equinox/equinox-passage-engine.js",
    "docs/assets/js/equinox/equinox-passage-data.js",
    "docs/assets/js/equinox/equinox-passage-export.js",
    "docs/assets/js/equinox/equinox-passage-storage.js",
    "docs/assets/js/equinox/equinox-passage-visualization-data.js",
    "docs/assets/js/share/remnant-share-url.js",
    "docs/assets/js/equinox/equinox-passage-ui.js"
  ].forEach(script => vm.runInNewContext(read(script), context));

  const parsed = context.ScrollOfFireEquinoxPassage.parseUrlState(
    "https://codexofreality.org/equinox-passage.html"
  );
  assert.equal(parsed.selectedYear, 2026);
});
