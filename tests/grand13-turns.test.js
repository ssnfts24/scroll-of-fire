"use strict";

/*
 * The Grand 13 site piece (Build 5, Dec 8, 2026): fixtures for
 * the site's Elder Turn grouping and Day Turn division,
 * mirroring the app bench's 16 fixtures
 * (~/workspace/grand-13-bench/grand13-fixtures.mjs) and adapted
 * to the Sunset Standard AS THE SITE RUNS IT.
 *
 * The bench derives sunsets astronomically (CodexSkyEngine);
 * the site's one authority, PatternCalendar, resolves its
 * Turning by the sunset CLOCK (default 18:00 local, or the
 * sunsetTime a surface supplies — tests/sunset-standard.test.js
 * pins this). The site module derives from that boundary, so
 * the adaptations from the bench are, by name:
 *   (a) bench fixture 3 (Dec 7 noon, real sunsets -> hour 11)
 *       is hour 10 under the 18:00 clock: span Dec 6 18:00 ->
 *       Dec 7 18:00, elapsed 18h, floor(18*13/24)+1 = 10.
 *   (b) bench fixture 4 (Dec 7 00:30 -> hour 5) is hour 4:
 *       elapsed 6.5h from Dec 6 18:00, floor(6.5*13/24)+1 = 4.
 *   (c) bench fixture 10 (spring-forward span ~24h under real
 *       sunsets) is a span of exactly 23h under the clock: the
 *       02:00 clock change stands inside the boundary span.
 *   (d) Aaron's anchor (bench fixture 2) holds exactly when
 *       the surface supplies the farm's sunset clock, 16:19.
 * Every other bench fixture carries over unchanged in shape:
 * the Turning opens hour 1, daylight readings agree, the Year
 * Gate, the Elder Turn boundary PY 13 -> 14, the Day Out of
 * Time and the Deep Time Day outside every turn's count, the
 * backward arithmetic with no seam, and the personal reading.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

function buildWorld() {
  const ctx = {
    console, Math, JSON, Object, Array, Number, String, Boolean,
    RegExp, Error, TypeError, Map, Set, Promise, Symbol, Intl, Date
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
    "pattern-calendar.js",
    "grand13-turns.js"
  ]) {
    vm.runInContext(read(dir + f), ctx, { filename: f });
  }
  return ctx;
}

const world = buildWorld();
const G = world.Grand13;
const TZ = "America/Los_Angeles";
const near = (a, b) => Math.abs(a - b) < 1e-9;

/* 1 — the Turning itself opens the new day at hour 1 */
test("1. at the sunset-clock instant, the new day stands in Day Turn hour 1", () => {
  const t = G.dayTurn({ date: new Date("2026-12-08T02:00:00Z"), timeZone: TZ });
  assert.equal(t.hour, 1);
  assert.ok(near(t.fraction, 0));
  assert.equal(t.effectiveDate, "2026-12-08");
  assert.equal(t.hourName, "Still");
});

/* 2 — Aaron's anchor fixture, with the farm's sunset clock supplied */
test("2. Aaron's anchor: Dec 7 2026 17:49 PST, sunset 16:19 -> PD 236, Moon 9 Day 12, hour 1", () => {
  const g = G.grand13({
    date: new Date("2026-12-08T01:49:00Z"), timeZone: TZ, sunsetTime: "16:19"
  });
  assert.equal(g.summary.dayOfPatternYear, 236);
  assert.equal(g.summary.moon, 9);
  assert.equal(g.summary.day, 12);
  assert.equal(g.dayTurn.hour, 1);
  assert.deepEqual(Array.from(g.grand13.triple), [1, 9, 1]);
  assert.equal(g.grand13.hourOfElderTurn, 3056); // 235 full days x 13 + hour 1
  assert.equal(g.elderTurn.elderTurn, 1);
  assert.equal(g.elderTurn.yearWithinTurn, 1);
});

/* 2b — the same instant under the shipped 18:00 clock has not yet turned */
test("2b. the same evening under the shipped 18:00 clock stands on PD 235, hour 13", () => {
  const g = G.grand13({ date: new Date("2026-12-08T01:49:00Z"), timeZone: TZ });
  assert.equal(g.summary.dayOfPatternYear, 235);
  assert.equal(g.dayTurn.hour, 13); // 23h49m into the span: floor(23.816*13/24)+1 = 13
  assert.equal(g.dayTurn.hourName, "Sealing");
});

/* 3 — adaptation (a): noon under the clock */
test("3. Dec 7 2026 noon PST: PD 235, Moon 9 Day 11, hour 10 (bench hour 11, adapted)", () => {
  const g = G.grand13({ date: new Date("2026-12-07T20:00:00Z"), timeZone: TZ });
  assert.equal(g.summary.dayOfPatternYear, 235);
  assert.equal(g.summary.moon, 9);
  assert.equal(g.summary.day, 11);
  assert.equal(g.dayTurn.hour, 10);
  assert.equal(g.dayTurn.hourName, "High");
  assert.equal(g.grand13.hourOfElderTurn, 3052); // (235-1) x 13 + 10
});

/* 4 — adaptation (b): after midnight the old day still stands */
test("4. Dec 7 2026 00:30 PST: still PD 235's day, hour 4 (bench hour 5, adapted)", () => {
  const t = G.dayTurn({ date: new Date("2026-12-07T08:30:00Z"), timeZone: TZ });
  assert.equal(t.effectiveDate, "2026-12-07");
  assert.equal(t.hour, 4);
  assert.equal(t.hourName, "Quiet");
});

/* 5 — daylight readings agree with the standing fixtures */
test("5. Dec 5 2026 noon PST: PD 233, Moon 9 Day 9 (daylight agrees)", () => {
  const g = G.grand13({ date: new Date("2026-12-05T20:00:00Z"), timeZone: TZ });
  assert.equal(g.summary.dayOfPatternYear, 233);
  assert.equal(g.summary.moon, 9);
  assert.equal(g.summary.day, 9);
});

/* 6 — Moon 1 Day 1 opens the Lunar Turn in Elder Turn 1, year 1 */
test("6. Moon 1 Day 1 opens the Lunar Turn, Elder Turn 1 year 1", () => {
  const g = G.grand13({ date: new Date("2026-04-17T19:00:00Z"), timeZone: TZ });
  assert.equal(g.lunarTurn.moon, 1);
  assert.equal(g.lunarTurn.moonName, "Seed Flame");
  assert.equal(g.summary.dayOfPatternYear, 1);
  assert.equal(g.elderTurn.elderTurn, 1);
  assert.equal(g.elderTurn.yearWithinTurn, 1);
});

/* 7 — the Year Gate anchor: PD 1 is born at the Turning opening Apr 17 */
test("7. the Year Gate: before the Turning the Day Out of Time stands; at it, PD 1 hour 1", () => {
  const before = G.grand13({ date: new Date("2026-04-16T19:00:00Z"), timeZone: TZ });
  assert.equal(before.summary.isDayOutOfTime, true);
  assert.equal(before.standsOutsideCount, true);
  assert.equal(before.summary.patternYear, 0);
  assert.equal(before.grand13, null);
  const born = G.grand13({ date: new Date("2026-04-17T02:00:00Z"), timeZone: TZ });
  assert.equal(born.summary.dayOfPatternYear, 1);
  assert.equal(born.summary.patternYear, 1);
  assert.equal(born.dayTurn.hour, 1);
  assert.equal(born.lunarTurn.moon, 1);
});

/* 8 — the Elder Turn boundary PY 13 -> 14, crossed at the Turning */
test("8. Elder Turn boundary: PY 13 closes Turn 1; PY 14 stands in Turn 2 from its Turning", () => {
  const y13 = G.grand13({ date: new Date("2038-04-17T19:00:00Z"), timeZone: TZ });
  assert.equal(y13.summary.patternYear, 13);
  assert.equal(y13.elderTurn.elderTurn, 1);
  assert.equal(y13.elderTurn.yearWithinTurn, 13);
  const evening = G.grand13({ date: new Date("2039-04-17T04:00:00Z"), timeZone: TZ });
  assert.equal(evening.summary.patternYear, 14);
  assert.equal(evening.summary.dayOfPatternYear, 1);
  assert.equal(evening.elderTurn.elderTurn, 2);
  assert.equal(evening.elderTurn.yearWithinTurn, 1);
  assert.equal(evening.dayTurn.hour, 2); // 3h into the span: floor(3*13/24)+1 = 2
  assert.equal(evening.dayTurn.hourName, "Lamp");
  const daylight = G.grand13({ date: new Date("2039-04-17T19:00:00Z"), timeZone: TZ });
  assert.equal(daylight.summary.patternYear, 14);
  assert.equal(daylight.elderTurn.elderTurn, 2);
});

/* 9 — the Day Out of Time stands outside every turn's count */
test("9. Day Out of Time: no Moon, no Grand 13 position, outside the count; its evening is PY 2", () => {
  const g = G.grand13({ date: new Date("2027-04-16T19:00:00Z"), timeZone: TZ });
  assert.equal(g.summary.isDayOutOfTime, true);
  assert.equal(g.lunarTurn, null);
  assert.equal(g.grand13, null);
  assert.equal(g.standsOutsideCount, true);
  assert.equal(g.outsideKind, "Day Out of Time");
  assert.ok(g.dayTurn.hour >= 1 && g.dayTurn.hour <= 13,
    "its span still divides into a Day Turn, as every day's does");
  const evening = G.grand13({ date: new Date("2027-04-17T04:00:00Z"), timeZone: TZ });
  assert.equal(evening.summary.patternYear, 2);
  assert.equal(evening.elderTurn.yearWithinTurn, 2);
  assert.equal(evening.lunarTurn.moon, 1);
  assert.equal(evening.summary.dayOfPatternYear, 1);
});

/* 10 — the Deep Time Day stands outside every turn's count */
test("10. Deep Time Day: outside the count, named; Pattern Year 3 follows whole", () => {
  const g = G.grand13({ date: new Date("2028-04-16T19:00:00Z"), timeZone: TZ });
  assert.equal(g.summary.isDeepTimeDay, true);
  assert.equal(g.lunarTurn, null);
  assert.equal(g.grand13, null);
  assert.equal(g.outsideKind, "Deep Time Day");
  const next = G.grand13({ date: new Date("2028-04-17T19:00:00Z"), timeZone: TZ });
  assert.equal(next.summary.patternYear, 3);
  assert.equal(next.elderTurn.yearWithinTurn, 3);
});

/* 11 — adaptation (c): the spring-forward span is exactly 23h, divided by 13 */
test("11. spring-forward: the boundary span is 23h and still divides into 13 equal hours", () => {
  const t = G.dayTurn({ date: new Date("2026-03-08T18:00:00Z"), timeZone: TZ });
  assert.equal(t.dayLengthMs, 23 * 3600 * 1000);
  assert.ok(near(t.hourLengthMs * 13, t.dayLengthMs));
  assert.equal(t.effectiveDate, "2026-03-08");
  assert.equal(t.dayStart.getTime(), Date.UTC(2026, 2, 8, 2, 0, 0)); // Mar 7 18:00 PST
  assert.equal(t.dayEnd.getTime(), Date.UTC(2026, 2, 9, 1, 0, 0)); // Mar 8 18:00 PDT
  assert.equal(t.hour, 10); // 16h elapsed: floor(16/(23/13))+1 = 10
});

/* 12 — the fall-back span is 25h, divided by 13 */
test("12. fall-back: the boundary span is 25h and still divides into 13 equal hours", () => {
  const t = G.dayTurn({ date: new Date("2026-11-01T20:00:00Z"), timeZone: TZ });
  assert.equal(t.dayLengthMs, 25 * 3600 * 1000);
  assert.ok(near(t.hourLengthMs * 13, t.dayLengthMs));
  assert.equal(t.effectiveDate, "2026-11-01");
});

/* 13 — an ordinary span is 24h */
test("13. an ordinary day: the boundary span is 24h", () => {
  const t = G.dayTurn({ date: new Date("2026-12-07T20:00:00Z"), timeZone: TZ });
  assert.equal(t.dayLengthMs, 24 * 3600 * 1000);
});

/* 14 — the Elder Turn arithmetic runs backward with no seam */
test("14. Pattern Year 0 is year 13 of Elder Turn 0; Year -12 is its year 1", () => {
  const e0 = G.elderTurnForYear(0);
  assert.equal(e0.elderTurn, 0);
  assert.equal(e0.yearWithinTurn, 13);
  const eNeg = G.elderTurnForYear(-12);
  assert.equal(eNeg.elderTurn, 0);
  assert.equal(eNeg.yearWithinTurn, 1);
});

/* 15 — a personal Elder Turn is a reading over the same arithmetic */
test("15. personal reading: birth PY 1, now PY 27 -> personal turn 3, year 1", () => {
  const p = G.personalElderTurn(1, 27);
  assert.equal(p.personalTurn, 3);
  assert.equal(p.yearWithinTurn, 1);
  assert.equal(p.readingOnly, true);
});

/* 16 — the ruled names and the short forms stand as ruled */
test("16. hour names in sunset order, band label and day-card short form as ruled", () => {
  assert.deepEqual(Array.from(G.hourNames), [
    "Still", "Lamp", "Hearth", "Quiet", "Dreaming",
    "First Stirring", "Grey", "Dawn", "Rising", "High",
    "Full", "Golden", "Sealing"
  ]);
  assert.equal(G.elderTurnBandLabel(1), "Elder Turn 1 · years 1–13 of the count");
  assert.equal(G.elderTurnBandLabel(13), "Elder Turn 1 · years 1–13 of the count");
  assert.equal(G.elderTurnBandLabel(14), "Elder Turn 2 · years 14–26 of the count");
  assert.equal(G.dayTurnShortForm(5), "Day Turn · hour 5 of 13");
  assert.equal(G.hourName(3), "Hearth");
  assert.equal(G.constants.grandShape, 2197);
});
