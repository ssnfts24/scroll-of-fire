"use strict";
/*
 * The Discord Activity Sphere's standing that survives
 * (Dec 5, 2026 — Aaron's report: "When I exit out the discord
 * screen the sphere goes away"). Discord ends an Activity
 * session when its host leaves the voice channel or the app;
 * that lifecycle is the platform's. What is ours: a relaunch
 * opened the Sphere at its defaults, and nothing showed a
 * face while the surface was paused. These tests hold the
 * fix to its contract:
 *   - the standing keeper loads only in Discord mode, woken
 *     by the bridge the same way the mode sheet is;
 *   - it drives the instrument ONLY through the page's own
 *     public surfaces and controls (the UI's getState /
 *     selectDay, the camera's getState / setState, the mode
 *     buttons, the temporal Play button) — no renderer,
 *     model, geometry, or state internals are touched;
 *   - it keeps exactly one storage key, on the Activity's
 *     own origin, and validates what it reads back;
 *   - the still face lives in the mode's own sheet, gated
 *     on the mode class like every other rule there.
 * No protected file is changed by this build: the Sphere
 * page, its geometry, rendering, camera, motion, selection,
 * label, and calendar files are all untouched; the bridge
 * and the mode sheet live outside the protected directories.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const bridge = read("docs/assets/js/sphere-discord-activity.js");
const keeper = read("docs/assets/js/sphere-discord-persistence.js");
const modeSheet = read("docs/assets/css/sphere-discord-mode.css");

test("the bridge loads the standing keeper only in Discord mode", () => {
  // The mode check stands ahead of the injection: off
  // Discord the bridge has already returned.
  const gateAt = bridge.indexOf("if (!inDiscord) return;");
  const keeperAt = bridge.indexOf("dataset.sphereDiscordPersistence");
  assert.ok(gateAt > -1 && keeperAt > gateAt);
  // Resolved from the bridge's own address, like the SDK.
  assert.match(keeper, /sof-discord-mode/);
  assert.match(bridge, /new URL\(\s*"sphere-discord-persistence\.js",\s*document\.currentScript\.src\s*\)/);
});

test("the keeper itself refuses to run outside Discord mode", () => {
  assert.match(
    keeper,
    /if \(!root\.classList\.contains\("sof-discord-mode"\)\) return;/
  );
});

test("the keeper drives only the page's public surfaces", () => {
  for (const road of [
    "LivingTimeSphereUi",
    "getState",
    "selectDay",
    "LivingTimeSphereCamera",
    "setState",
    "sphere-mode-",
    "sphere-temporal-play",
  ]) {
    assert.match(keeper, new RegExp(road), `missing public road: ${road}`);
  }
  // No instrument internals: no renderer, no model, no
  // state factory, no cursor writes, no camera privates.
  for (const forbidden of [
    "LivingTimeSphereRenderer3d",
    "LivingTimeSphereModel",
    "LivingTimeSphereState",
    "createState",
    "mergeState",
    "_requestSelectedDayUpdate",
    "_stopTemporalPlayback",
    "_toggleTemporalPlayback",
  ]) {
    assert.doesNotMatch(keeper, new RegExp(forbidden), `touches internals: ${forbidden}`);
  }
});

test("the standing lives under exactly one storage key", () => {
  assert.match(keeper, /sof\.sphere\.discord\.standing\.v1/);
  const writes = keeper.match(/localStorage\.setItem/g) || [];
  const reads = keeper.match(/localStorage\.getItem/g) || [];
  assert.equal(writes.length, 1);
  assert.equal(reads.length, 1);
  // What comes back is validated before it is applied.
  assert.match(keeper, /validateStanding/);
});

test("the restore is bounded and recorded on the page", () => {
  assert.match(keeper, /WAIT_LIMIT_MS/);
  assert.match(keeper, /discordStanding/);
  // The public handle lets the harness and the keeper see
  // what the module holds, without reaching inside it.
  assert.match(keeper, /window\.SphereDiscordPersistence/);
});

test("the still face is seated in the mode sheet, gated on the mode", () => {
  assert.match(modeSheet, /html\.sof-discord-mode \.sof-discord-stillface/);
  assert.match(modeSheet, /pointer-events: none/);
  // The face listens for the pause, it never reaches into
  // the context: listening only, no preventDefault anywhere
  // in the keeper.
  assert.match(keeper, /webglcontextlost/);
  assert.doesNotMatch(keeper, /preventDefault/);
});
