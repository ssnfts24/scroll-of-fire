"use strict";

/*
 * Node tests for the Sphere quality governor's cadence fix, as
 * landed on the site Nov 29, 2026 (online Sphere performance
 * pass) — ported with the fix from the app-carried copy's test
 * (Living Day FULL REDO Phase 1, tests/app_redo_governor.test.js
 * in the Living Phone repo), retargeted at the site's own file.
 *
 * The governor is fed frame INTERVALS by a loop that caps its
 * own cadence on purpose (50 / 33.3 / 16.7 ms by preset, 33.3
 * ms during interaction), and must not mistake the cap for
 * poor performance. Before the fix, the site's governor judged
 * the raw interval against fixed thresholds: a healthy 30 fps
 * stream shed to the bottom detail tier within seconds and the
 * restore line (15 ms) sat below the fastest cadence the loop
 * ever allows (16.7 ms), so a shed tier could never be earned
 * back — the Sphere's detail quietly degraded and stayed
 * degraded. These tests pin the corrected behaviour.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const Governor = require(path.join(
  __dirname, "..", "docs", "assets", "js", "sphere",
  "living-time-sphere-quality-governor.js"));

let seed = 42;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648)
  / 2147483648;
const steady = (ms, n) => Array.from({ length: n }, () => ms);
const jitter = (mean, cv, n) => Array.from(
  { length: n }, () => Math.max(4, mean * (1 + (rnd() * 2 - 1) * cv)));

function feed(g, stream) {
  let moves = 0;
  for (const ms of stream) if (g.sampleFrame(ms).changed) moves += 1;
  return moves;
}

test("a healthy stream at the 30 fps cap never sheds", () => {
  const g = Governor.createGovernor();
  assert.equal(feed(g, steady(33.3, 900)), 0);
  assert.equal(g.tier(), 0);
  assert.equal(Math.round(g.state().cadenceMs), 33);
});

test("a healthy stream at the 20 fps cap never sheds", () => {
  const g = Governor.createGovernor();
  assert.equal(feed(g, steady(50, 600)), 0);
  assert.equal(g.tier(), 0);
  assert.equal(Math.round(g.state().cadenceMs), 50);
});

test("a healthy 60 fps stream never sheds", () => {
  const g = Governor.createGovernor();
  assert.equal(feed(g, steady(16.7, 900)), 0);
  assert.equal(g.tier(), 0);
});

test("jittered overload on a 60 Hz stream still sheds", () => {
  const g = Governor.createGovernor();
  feed(g, jitter(40, 0.35, 750));
  assert.ok(g.tier() >= 2, "tier sheds under real overload");
});

test("jittered overload on top of the 30 fps cap still sheds", () => {
  const g = Governor.createGovernor();
  feed(g, steady(33.3, 90));
  feed(g, jitter(60, 0.3, 500));
  assert.ok(g.tier() >= 2, "tier sheds under overload above the cap");
});

test("a shed tier is earned back when the stream recovers", () => {
  const g = Governor.createGovernor();
  feed(g, jitter(45, 0.3, 400));
  assert.ok(g.tier() >= 1, "burst shed at least one tier");
  feed(g, steady(16.7, 1800));
  assert.equal(g.tier(), 0, "perfect frames restore the tier");
});

test("an interaction-cap episode leaves no permanent tier", () => {
  const g = Governor.createGovernor();
  feed(g, steady(16.7, 300));
  feed(g, steady(33.3, 90));
  feed(g, steady(16.7, 900));
  assert.equal(g.tier(), 0);
  assert.equal(Math.round(g.state().cadenceMs), 17);
});
