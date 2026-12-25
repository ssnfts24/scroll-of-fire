"use strict";

/*
 * The House Dress Turn — Amendment 1 as the site's standing
 * derivation (the One Massive Update — the website strike,
 * Dec 24, 2026).
 *
 * The House Dress Kit's Amendment 1 (THE TURN MADE VISIBLE)
 * measured the old turn as a keeper sees it and found it
 * wanting: the Moon swung the dress hue 4.8° end to end, the
 * day's depth could not tell its own ends apart, the hour's
 * light had no place, and the Turning was silent. These
 * tests pin the amendment's raised numbers as the site's
 * derivation, in the amendment's own table and formulas —
 * the numeric form of its keeper test: from the light alone,
 * a person can say which Moon, which part of the Moon, and
 * which part of the day a face stands in.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const repoRoot = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(repoRoot, rel), "utf8");

function loadModule(rel) {
  const context = vm.createContext({ console, module: { exports: {} }, exports: {} });
  context.globalThis = context;
  vm.runInContext(read(rel), context, { filename: path.basename(rel) });
  return context.module.exports;
}

const Turn = loadModule("docs/assets/js/house-dress-turn.js");

test("the Moon: thirteen named lights on the amendment's 66-degree arc", () => {
  assert.equal(Turn.MOON_LIGHTS.length, 13);
  const names = ["Ember", "Copper", "Rust Gold", "Amber", "Honey Gold", "Pale Gold",
    "True Gold", "Straw Gold", "Meadow Gold", "Lemon Gold", "Pale Spring", "Spring Gold", "High Spring"];
  for (let m = 1; m <= 13; m += 1) {
    const light = Turn.moonLight(m);
    assert.equal(light.name, names[m - 1], `Moon ${m}`);
    assert.ok(Math.abs(light.moonHue - (13 + (m - 1) * 5.5)) < 1e-9, `Moon ${m} hue on the arc`);
  }
  /* The arc a keeper can read: Ember's dress hue to High
   * Spring's spans the amendment's swing (23.5° → 73.0°),
   * where the superseded derivation swung 4.8°. */
  assert.equal(Turn.moonLight(1).dressHue, 23.5);
  assert.equal(Turn.moonLight(7).dressHue, 48.2);
  assert.equal(Turn.moonLight(13).dressHue, 73.0);
  assert.equal(Turn.moonLight(1).wash, "#CA7137");
  assert.equal(Turn.moonLight(7).wash, "#CEB347");
  assert.equal(Turn.moonLight(13).wash, "#AACA37");
  assert.equal(Turn.moonLight(0), null);
  assert.equal(Turn.moonLight(14), null);
  assert.equal(Turn.moonLight("outside"), null, "the Day Out of Time turns nothing — the layer stamps nothing there");
});

test("the day: depth rises steady, and its ends never read alike", () => {
  assert.equal(Turn.dayDepth(1), 0);
  assert.equal(Turn.dayDepth(14), 1);
  assert.ok(Math.abs(Turn.dayDepth(28) - 0.28) < 1e-9, "Day 28 ends at 0.28, never back at Day 1's 0");
  assert.ok(Turn.dayDepth(28) > Turn.dayDepth(1), "the Moon sets fuller than it rose");
  let prev = -1;
  for (let d = 1; d <= 14; d += 1) { assert.ok(Turn.dayDepth(d) > prev); prev = Turn.dayDepth(d); }
  for (let d = 15; d <= 28; d += 1) { assert.ok(Turn.dayDepth(d) < prev); prev = Turn.dayDepth(d); }
  assert.equal(Turn.washAlpha(0), 0.06);
  assert.equal(Turn.washAlpha(1), 0.32);
  assert.equal(Turn.rimStrength(0), 0.75);
  assert.equal(Turn.rimStrength(1), 1.25);
  assert.equal(Turn.dayDepth(29), null);
});

test("the hour: the rim's colour runs truly cool to bright gold", () => {
  assert.equal(Turn.rimColorAt(1), "rgb(126, 140, 168)", "the Deep's cold end is blue slate #7E8CA8, not slate-gold");
  assert.equal(Turn.rimColorAt(13), "rgb(232, 179, 58)", "the Full hour stands at bright gold #E8B33A");
});

test("the hour: the glow has a place, and the place travels", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(Turn.glowPlaceAt(8))), { x: 0.78, y: 0.2 }, "Morning: east and high");
  assert.deepEqual(JSON.parse(JSON.stringify(Turn.glowPlaceAt(13))), { x: 0.5, y: 0.06 }, "Midday: overhead");
  assert.deepEqual(JSON.parse(JSON.stringify(Turn.glowPlaceAt(18))), { x: 0.2, y: 0.3 }, "the Turning: west and sinking");
  assert.deepEqual(JSON.parse(JSON.stringify(Turn.glowPlaceAt(0))), { x: 0.5, y: 0.92 }, "the Deep: low and withdrawn");
  const west = Turn.glowPlaceAt(17);
  const east = Turn.glowPlaceAt(9);
  assert.ok(west.x < east.x, "the light walks east to west across the day");
});

test("the Turning: the swell gathers at the cross's midpoint, then settles", () => {
  const mid = Turn.swellAt(60, "day");
  assert.ok(Math.abs(mid.s - 1) < 1e-9, "the day cross peaks at its midpoint");
  assert.equal(mid.rimAlphaBoost, 0.25);
  assert.equal(mid.rimWarmthBoost, 0.5);
  assert.equal(mid.glowBoost, 0.3);
  assert.equal(Turn.swellAt(0, "day").s, 0);
  assert.ok(Math.abs(Turn.swellAt(120, "day").s) < 1e-9, "and settles back to nothing at the cross's end");
  assert.equal(Turn.swellAt(121, "day"), null, "outside the cross, no swell");
  const moonMid = Turn.swellAt(150, "moon");
  assert.ok(Math.abs(moonMid.s - 0.5) < 1e-9, "the Moon's cross carries the swell at half strength");
  assert.equal(Turn.swellAt(301, "moon"), null);
});

test("the standing composes whole — and refuses what the calendar did not give", () => {
  const s = Turn.standingFor({ moon: 7, day: 14, hourFloat: 13 });
  assert.equal(s.light.name, "True Gold");
  assert.equal(s.depth, 1);
  assert.equal(s.washAlpha, 0.32);
  assert.equal(s.rimColor, "rgb(232, 179, 58)");
  const turned = Turn.standingFor({ moon: 1, day: 1, hourFloat: 18, secondsSinceCross: 60, crossKind: "day" });
  assert.ok(turned.rimStrength > Turn.rimStrength(0), "mid-cross, the rim stands at the brightest of the day");
  assert.equal(Turn.standingFor({ moon: "outside", day: 1, hourFloat: 12 }), null);
  assert.equal(Turn.standingFor({ moon: 3, day: 29, hourFloat: 12 }), null);
  assert.equal(Turn.standingFor({}), null);
});

test("wiring: the Moon theme loads the turn, and its wash reads the turn's variables", () => {
  const theme = read("docs/assets/js/living-moon-theme.js");
  assert.match(theme, /house-dress-turn\.js/, "the theme requests the dress-turn layer from its own address");
  const css = read("docs/assets/css/living-moon-theme.css");
  for (const v of ["--hdt-wash", "--hdt-wash-alpha", "--hdt-lift", "--hdt-rim-strength", "--hdt-rim-color", "--hdt-glow-x", "--hdt-glow-y", "--hdt-glow-boost"]) {
    assert.ok(css.includes(`var(${v}`), `${v} is read by the wash, with its standing value as fallback`);
  }
  assert.match(css, /var\(--lmt-accent\) 25%, var\(--hdt-wash\) 75%/,
    "the Moon leans the accent at three-quarters; the surface's tint keeps the quarter");
});

test("fences: the turn fetches nothing, stores nothing, and touches no identity gold", () => {
  const src = read("docs/assets/js/house-dress-turn.js");
  assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage/.test(src),
    "no network, no storage, no tracking — presentation only");
  assert.ok(!src.includes("#C9A227") || src.indexOf("#C9A227") < src.indexOf("/* ------------------- browser layer"),
    "the family gold of identity is named only in the header's law, never stamped as a value");
});
