"use strict";

/* UTC day reads closed (Dec 2, 2026) — the last bare day calls the
   Nov 27, 2026 cross-surface correlation audit named (F2/F3) and the
   ones its "and more" pointed at. The day reads by LOCAL MIDNIGHT
   everywhere (Aaron's Nov 26, 2026 ruling): every "today" read passes
   the device zone via Intl and boundaryMode "midnight" to
   PatternCalendar.fromCivilDate, the canonical road PR #402 pinned.
   A bare call defaults its zone to UTC and names tomorrow every
   evening. These pins keep the closed files closed. */
process.env.TZ = "America/Los_Angeles";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

const BARE_PATTERNS = [
  "fromCivilDate({ date: new Date() })",
  "fromCivilDate(new Date())",
  "tellForDate(new Date())"
];

/* Files whose today reads were bare and are now zoned. */
const ZONED_FILES = [
  "docs/assets/js/aiyana-dashboard.js",
  "docs/assets/js/frequency-governance.js",
  "docs/assets/js/spark-agent-seat.js",
  "docs/assets/js/spark-keeper-mind.js",
  "docs/assets/js/world-engine.js",
  "docs/assets/js/companions-owned-shelf.js",
  "docs/assets/js/spark-stall-checkout.js",
  "docs/assets/js/sphere-day-world-adapter.js",
  "docs/assets/js/witness-mark.js"
];

test("no bare today call remains in the files this sweep closed", () => {
  for (const file of ZONED_FILES) {
    const src = read(file);
    for (const pattern of BARE_PATTERNS) {
      assert.ok(!src.includes(pattern), `${file}: no bare today call (${pattern})`);
    }
    assert.ok(
      src.includes('boundaryMode: "midnight"'),
      `${file}: the midnight boundary rides its today read`
    );
  }
});

test("no bare today call remains anywhere in the site's js", () => {
  const dir = path.join(root, "docs/assets/js");
  const offenders = [];
  const walk = current => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js")) {
        const src = fs.readFileSync(full, "utf8");
        for (const pattern of BARE_PATTERNS) {
          if (src.includes(pattern)) offenders.push(`${path.relative(root, full)} :: ${pattern}`);
        }
      }
    }
  };
  walk(dir);
  assert.deepEqual(offenders, []);
});

test("the UTC-slice today reads are closed", () => {
  const authority = read("docs/assets/js/environment/environment-authority.js");
  assert.ok(
    !authority.includes("const today = new Date().toISOString().slice(0, 10);"),
    "environment-authority: today is the device's civil day, not the UTC slice"
  );
  const play = read("docs/assets/js/sphere-play.js");
  assert.ok(
    !play.includes("return new Date().toISOString().slice(0, 10);"),
    "sphere-play: the quest stamp fallback reads the local civil date"
  );
  const hidden = read("docs/assets/js/hidden-layer.js");
  assert.ok(
    !hidden.includes("conv ? conv.civilDate : new Date().toISOString().slice(0, 10)"),
    "hidden-layer: the boot fallback reads the local civil date"
  );
});

test("the fixed call shape names the local day at the audit's screenshot instant", () => {
  const context = { Intl, Date, console, setTimeout, clearTimeout };
  context.globalThis = context;
  context.window = context;
  [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js"
  ].forEach(script => vm.runInNewContext(read(script), context));

  /* Fri Nov 27, 2026, 21:07 in Los Angeles — the audit's instant.
     Local day: Pattern Day 225, Moon 9 Day 1. The bare (UTC) call
     named 226; the fixed shape names 225. */
  const instant = new Date("2026-11-27T21:07:00");
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  assert.equal(timeZone, "America/Los_Angeles");
  const fixed = context.PatternCalendar.fromCivilDate({
    date: instant,
    timeZone,
    boundaryMode: "midnight"
  });
  assert.equal(fixed.dayOfPatternYear, 225);
  assert.equal(fixed.moon, 9);
  assert.equal(fixed.day, 1);
  const bare = context.PatternCalendar.fromCivilDate({ date: instant });
  assert.equal(bare.dayOfPatternYear, 226, "the bare call still defaults to UTC — the contrast this sweep closed");
});
