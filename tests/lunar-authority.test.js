"use strict";

/*
 * The ONE lunar authority (Dec 3, 2026).
 *
 * Aaron's defect: the Sphere read the Moon three ways at once
 * (sky line "Waning Crescent, 25% lit", Day Details "Last
 * Quarter · 35%", stage banner "Last Quarter, 37% lit" — one
 * Moon, one screen, three numbers). The ruling: one reckoning
 * serves every panel — the sky engine's computed phase at the
 * day's local midnight.
 *
 * These tests pin:
 *   - the disagreement day itself: Dec 3, 2026 in
 *     America/Los_Angeles reads Waning Crescent, 29.4% lit —
 *     and every road into the authority (forDay, forCivil,
 *     forInstant at the midnight instant) returns that same
 *     reading, field for field;
 *   - the midnight walk: local midnight is found correctly
 *     across zones and across a daylight-saving turn;
 *   - the derived fields are the reckoning's own (age and
 *     cycle position come from the elongation, never from a
 *     second count);
 *   - no engine, no reading: the authority returns null
 *     rather than fall back to a rival reckoning;
 *   - a civil date that does not exist is no date at all.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const vm = require("node:vm");
const fs = require("node:fs");

const root = path.join(__dirname, "..");
require(path.join(root, "docs/assets/js/astronomy/sky-engine.js"));
require(path.join(root, "docs/assets/js/astronomy/lunar-authority.js"));
const Authority = globalThis.CodexLunarAuthority;

test("the disagreement day reads one Moon, by every road", () => {
  const byDay = Authority.forDay("2026-12-03", "America/Los_Angeles");
  assert.equal(byDay.name, "Waning Crescent");
  assert.equal(byDay.illuminationPercent, 29.4);
  assert.equal(byDay.waxing, false);
  assert.equal(byDay.instant, "2026-12-03T08:00:00.000Z");

  const byCivil = Authority.forCivil({ year: 2026, month: 12, day: 3 }, "America/Los_Angeles");
  assert.deepEqual(byCivil, byDay);

  const byInstant = Authority.forInstant(new Date(Date.UTC(2026, 11, 3, 8, 0, 0)));
  assert.deepEqual(byInstant, byDay);
});

test("the midnight walk finds local midnight across zones and the spring turn", () => {
  assert.equal(
    Authority.midnightInstant({ year: 2026, month: 12, day: 3 }, "America/Los_Angeles").toISOString(),
    "2026-12-03T08:00:00.000Z", "PST is UTC-8");
  assert.equal(
    Authority.midnightInstant({ year: 2026, month: 7, day: 17 }, "America/Los_Angeles").toISOString(),
    "2026-07-17T07:00:00.000Z", "PDT is UTC-7");
  assert.equal(
    Authority.midnightInstant({ year: 2026, month: 3, day: 8 }, "America/Los_Angeles").toISOString(),
    "2026-03-08T08:00:00.000Z", "midnight on the spring-forward day is still PST");
  assert.equal(
    Authority.midnightInstant({ year: 2026, month: 12, day: 3 }, "Australia/Sydney").toISOString(),
    "2026-12-02T13:00:00.000Z", "AEDT is UTC+11");
  assert.equal(
    Authority.midnightInstant({ year: 2026, month: 12, day: 3 }, "UTC").toISOString(),
    "2026-12-03T00:00:00.000Z");
});

test("age and cycle position are derived from the reckoning's own elongation", () => {
  const reading = Authority.forDay("2026-12-03", "America/Los_Angeles");
  assert.ok(Math.abs(reading.cyclePosition - reading.elongation / 360) < 1e-6);
  assert.ok(Math.abs(reading.ageDays - (reading.elongation / 360) * Authority.SYNODIC_MONTH) < 1e-5);
  assert.equal(reading.source, "computed-sky");
});

test("no engine, no reading — never a rival fallback", () => {
  const source = fs.readFileSync(path.join(root, "docs/assets/js/astronomy/lunar-authority.js"), "utf8");
  const sandbox = { console, Intl };
  sandbox.self = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(source, sandbox);
  assert.equal(sandbox.CodexLunarAuthority.forDay("2026-12-03", "America/Los_Angeles"), null);
  assert.equal(sandbox.CodexLunarAuthority.forInstant(new Date()), null);
});

test("a civil date that does not exist is no date at all", () => {
  assert.equal(Authority.forDay("2026-13-40", "UTC"), null);
  assert.equal(Authority.forDay("2026-02-30", "UTC"), null);
  assert.equal(Authority.forDay("not-a-date", "UTC"), null);
  assert.equal(Authority.forDay(null, "UTC"), null);
});
