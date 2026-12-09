"use strict";
/*
 * The Sphere Symbol Set (Dec 6, 2026 — Aaron approved symbol
 * sheet v3: "That's good. Use those."). The design paper is
 * sphere-symbols-design-2026-12-06.md; its §11.5 v3 glyphs are
 * the approved art, its §2 the interaction law, its §6 the
 * games as redesigned.
 *
 * This file is the build's R2 signature: the one protected
 * path it touches — the Sphere page, by two late tags, a
 * comment, and the sphere-play.js version bump — is declared
 * in the R1.7 guard test in tests/homepage-sphere.test.js
 * under this build's name. Everything else lives outside the
 * protected directories: the new module and sheet, and the
 * games' redesign inside sphere-play.js.
 *
 * The fences these tests hold:
 *   - the 21 built marks stand in the module, copied from
 *     §11.5; the two PROPOSED marks (The Same Day, The Moon's
 *     Return) do not — Aaron has not ruled on them;
 *   - the Solid Seat Rule: dark seat and light seat grounds
 *     stand in the sheet, fully opaque;
 *   - the games as redesigned: the hunt's face and distance,
 *     Echo's second chance and growth line, the turning's
 *     first-hour gate with the one-minute race and the
 *     "slipped past" line struck, the quest mark's hooks;
 *   - no Ember for stage games (the approved Ember table does
 *     not name them);
 *   - one logic path: the symbols press the standing
 *     controls' own buttons; the module runs no timer and no
 *     frame loop — zero script work at rest.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const page = read("docs/living-time-sphere.html");
const symbols = read("docs/assets/js/sphere-symbols.js");
const sheet = read("docs/assets/css/sphere-symbols.css");
const play = read("docs/assets/js/sphere-play.js");

test("the Sphere page carries the symbol tags on the late roads, after live Play", () => {
  const liveAt = page.indexOf("assets/js/sphere-live-play.js?v=20261206-1");
  const symAt = page.indexOf("assets/js/sphere-symbols.js?v=20261209-1");
  assert.ok(liveAt > -1, "the live-play tag stands");
  assert.ok(symAt > liveAt, "the symbols tag stands after live Play, whose cluster it dresses");
  assert.ok(page.includes("assets/css/sphere-symbols.css?v=20261209-1"), "the symbols sheet rides the late-css road");
  assert.ok(page.includes("assets/js/sphere-play.js?v=20261206-2"), "the games asset this build touches carries its bump");
});

test("the 21 built v3 marks stand in the module, from §11.5 exactly", () => {
  // One distinctive fragment per built glyph.
  const fragments = {
    play: "M20.5 3.8 L32.5 9.3 L20.5 14.8 Z",
    pause: "M16.9 36 V20.6 a2.4 2.4 0 0 1 4.8 0 V36 Z",
    slow: "M4.7 33 A6.8 5 0 0 1 18.3 33 Z",
    steady: "M19.9 24.3 A6.8 5 0 0 1 28.1 24.3",
    fast: "M30 10.5 A10.5 10.5 0 0 1 42.5 9",
    games: "M21.4 38 V22.2 a2.7 2.7 0 0 1 5.4 0 V38 Z",
    find: "M34.3 7.2 V9.2 M39.9 9.9 L38.5 11.3",
    echo: "M13.5 19 L31.5 10 L31.5 14.8 L13.5 23.8 Z",
    turning: "M37.6 8.2 L31.8 7.7 L34.6 13.2 Z",
    hearth: "M16.5 35.8 L30.5 31.8 M31.5 35.8 L17.5 31.8",
    today: "M12.8 32.8 A14.5 14.5 0 0 1 35.5 13.8",
    year: "M34.9 13.4 L30.4 18.6",
    schedule: "M30 30.3 V36.7 M26.8 33.5 H33.2",
    moon: "M31 10.5 A14.5 14.5 0 1 0 31 37.5 A18 14.5 0 1 1 31 10.5 Z",
    moonRoad: "M7 29.5 L41 13.8 M9.2 34.4 L43.2 18.7",
    planetsRoads: "M24 15.2 V17.8 M24 30.2 V32.8",
    quest: "M24.8 33.5 L23.2 41.5 L26.8 38.8 L30.2 41.8 L29.4 33.8",
    close: "M17 17 L31 31 M31 17 L17 31",
    film: "M20.4 35.2 A12.3 12.3 0 0 1 16.8 14.3",
    passage: "M10 29.5 A15.3 15.3 0 0 1 24 14.2",
    pattern: "cx=\"24.0\" cy=\"10.5\" r=\"2.7\" fill=\"#93b45e\""
  };
  for (const [name, fragment] of Object.entries(fragments)) {
    assert.ok(symbols.includes(fragment), `the ${name} glyph stands in the module, copied from §11.5`);
  }
  // The house colors ride with the art (§11.1).
  for (const hex of ["#e2703a", "#f0ab2e", "#a9c6e8", "#4fae9f", "#93b45e", "#cb5a41", "#17100a"]) {
    assert.ok(symbols.includes(hex), `the house color ${hex} stands in the art`);
  }
});

test("the two proposed marks are NOT built — Aaron has not ruled on them", () => {
  assert.ok(!symbols.includes("cx=\"17.5\" cy=\"25\" r=\"10.5\""), "Proposal A (The Same Day) is absent");
  assert.ok(!symbols.includes("translate(23 24) scale(1.05)"), "Proposal B (The Moon's Return) is absent");
});

test("the Solid Seat Rule stands in the sheet: opaque dark and light grounds", () => {
  assert.ok(sheet.includes("background: #17100a"), "the dark seat ground stands");
  assert.ok(sheet.includes("background: #f3e7d3"), "the light seat ground stands (play speaks light)");
  assert.ok(sheet.includes("color: #241708"), "the light seat's dark words stand");
  assert.ok(sheet.includes("width: 44px") && sheet.includes("height: 44px"), "the 44 px seat stands");
  assert.ok(sheet.includes("border-radius: 50%"), "the seat is round");
  // The chosen state inverts, and Stream deepens on filled seats (§11.1).
  assert.ok(sheet.includes("background: #d8a45b"), "the filled gold seat stands");
  assert.ok(sheet.includes("#2f7a6e"), "Stream deepens on the filled seat");
});

test("the interaction law stands in the module: flash, pop, card", () => {
  assert.ok(symbols.includes("1600"), "the name flash stands its 1.6 seconds (§2.1)");
  assert.ok(symbols.includes("data-sym-pop"), "the options pop stands (§2.2)");
  assert.ok(symbols.includes("data-sym-card"), "the description card stands (§2.3)");
  assert.ok(symbols.includes("The Sphere, in motion"), "the film mark flashes its name (§3.13)");
  assert.ok(symbols.includes("youtube-nocookie.com/embed/5L-Wd7YRPJw"), "the film panel opens the demo film's YouTube embed (the Dec 9, 2026 swap)");
  assert.ok(page.includes("youtube-nocookie.com/embed/5L-Wd7YRPJw"), "the film's foot seat on the page carries the same embed");
  assert.ok(!symbols.includes("sphere-demo.mp4") && !page.includes("sphere-demo.mp4"), "the local web encode stands in neither seat");
});

test("one logic path: the symbols press the standing controls' own buttons", () => {
  assert.ok(symbols.includes("[data-live-play-toggle]"), "Play is the live-Play cluster's own toggle");
  assert.ok(symbols.includes(".sphere-semantic-label-schedule"), "the Day Page presses the label's own + Schedule button");
  assert.ok(symbols.includes("[data-play-bar-catch]"), "the gate presses the stage's own catch door");
  assert.ok(symbols.includes(".sphere-sky-phase-line"), "the Moon's flash reads the one lunar authority's standing line");
  assert.ok(!/setInterval|requestAnimationFrame/.test(symbols), "the module runs no timer and no frame loop — zero script work at rest");
});

test("Find the day, redesigned (§6.2): a face, a glimpse, distance, a witnessed close", () => {
  assert.ok(play.includes("dayArchetypes") && play.includes("PatternCalendarData"), "the day's face is read from the calendar's own tables");
  assert.ok(play.includes("You saw its Moon flash once. Find it again."), "the glimpse is named as a glimpse");
  assert.ok(play.includes("ahead of you") && play.includes("behind you"), "the standing line speaks distance in the year's own terms");
  assert.ok(play.includes("witnessed") && play.includes("foundFrom"), "the found day is witnessed, with the day it was found from");
});

test("Echo, redesigned (§6.3): stones, a teaching miss, growth said aloud, the holding named", () => {
  assert.ok(play.includes("sphere-sym-stone") || symbols.includes("sphere-sym-stone-mark"), "the note-stones stand");
  assert.ok(play.includes("Hear the motif as far as there, then try from that note."), "a miss replays only as far as the miss, with one retry from it");
  assert.ok(play.includes("My voice has grown — the motif has a new note."), "growth is said aloud");
  assert.ok(play.includes("You held all"), "the close names the holding, not a score");
  assert.ok(play.includes("motif whole once more"), "a second miss ends kindly with the motif played whole");
});

test("Catch the turning, redesigned (§6.4): the race and the failure line are struck", () => {
  assert.ok(!play.includes("slipped past uncaught"), "the old failure line is struck");
  assert.ok(!play.includes("You have a minute"), "the one-minute race is struck");
  assert.ok(!play.includes("catchDeadline"), "no catch deadline stands in the game");
  assert.ok(play.includes("first hour"), "the gate stands open for the new light's first hour");
  assert.ok(play.includes("You witnessed the turning into"), "the close speaks the witnessing in the day's own terms");
  assert.ok(play.includes("The watch lives on this page while it stands open"), "arming is honest about its bounds");
  assert.ok(play.includes("nothing is taken"), "an unwitnessed turning takes nothing — no failure state");
});

test("the quest frame's one change (§6.5): the mark's hooks and the question spoken once", () => {
  assert.ok(play.includes("dataset.questRiding"), "the bar carries the riding mark while a quest rides");
  assert.ok(play.includes("dataset.questQuestion"), "the bar carries the riding question");
  assert.ok(play.includes("The question: ${activeQuest.question}"), "the question speaks once from the light seat as its game starts");
});

test("no Ember for stage games — the approved table does not name them", () => {
  assert.ok(!/ember/i.test(play), "sphere-play.js names no Ember");
  assert.ok(!/ember/i.test(symbols), "the symbol module names no Ember");
});

test("the record roads are untouched: same play log, same answer cards (Spark Update Gate)", () => {
  assert.ok(play.includes('logPlay?.("hunt"') && play.includes('logPlay("echo"') && play.includes('logPlay?.("turning"'), "the games write the same play log as before");
  assert.ok(play.includes("PQ.buildAnswerCardRecord"), "the quest's answer card is built by the same frame as before");
  assert.ok(!/localStorage\.setItem\(PQ/.test(symbols) && !symbols.includes("logPlay"), "the symbol module writes no record of its own");
});
