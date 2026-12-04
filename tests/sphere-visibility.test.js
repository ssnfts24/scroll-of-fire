"use strict";

/* Sphere Visibility declaration (Dec 4, 2026 — Aaron's orders,
 * from his screenshots of the live page on his phone: "Fix
 * this all. Even if you have to scroll down a little bit.
 * It's of things that are not visible. Go over every single
 * thing involved with the sphere." And, watching it load:
 * "It looks like it is loading like different pages or
 * things along with the Sphere so things like the daily
 * planner is popping up. Then the Sphere. Then another
 * thing. Then it loads the page you see.")
 *
 * The audit (~/workspace/your_files/
 * sphere-visibility-fix-checkpoint-2026-12-04.md) measured
 * the sealed page: the caption's explanation deck stood
 * 244px above the stage at 412×892 and 780px at 960×1280;
 * the Sphere canvas stood 259px (29% of the screen) and
 * 223px (17%); the weather legend stood 152px of paragraph
 * above it; the menu's Go to field cut its own placeholder
 * mid-date; the Spark's tray could float over the menu's
 * Sky section; and a cold load re-composed the page seven
 * times, the Living Planner standing in the viewport on
 * the way. This file pins the fixes:
 *
 *  1. The caption stands in a sidebar room ("The framing"),
 *     never in the surface column; the first screen is the
 *     title band, the Moon line, the legend's one line, and
 *     the stage.
 *  2. The weather legend's standing text is one line; the
 *     whole story of the marks stands behind its door.
 *  3. The Go to field's placeholder fits whole; the civil
 *     date sample rides the status line under it.
 *  4. The Spark's tray rests while the menu or the rooms
 *     stand open.
 *  5. The page arrives as one settled view: the boot settle
 *     block holds every seat at its final size and paints
 *     only the stage until sphere-fullscreen.js sets the
 *     settled mark (frame stood + Moon line written +
 *     legend seated, with a ceiling and an interaction
 *     release).
 *  6. The frame's height carries a vh fallback ahead of
 *     dvh, so a browser without dvh support still gets the
 *     one-screen frame instead of a scrolling page.
 *
 * No geometry, rendering, camera, motion, selection, or
 * label rule moves; no Spark record code is touched. The
 * one deliberate re-pin outside this file: the weather
 * wiring test's asset stamps (sphere-weather.test.js),
 * moved with the legend build.
 */

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const read = (rel) => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");

test("the caption takes a room in the sidebar, headed 'The framing'", () => {
  const rebuild = read("docs/assets/js/sphere-rebuild.js");
  assert.ok(rebuild.includes('caption.classList.add("sphere-sidebar-section")'),
    "the caption becomes a sidebar section");
  assert.ok(rebuild.includes('framingHeading.textContent = "The framing"'),
    "the room is named in plain words");
  assert.ok(rebuild.includes("navRoom.after(caption)"),
    "the room seats after the Navigate-the-year room");
});

test("the fullscreen pass reads the caption document-wide (its sky line's home)", () => {
  const fs_ = read("docs/assets/js/sphere-fullscreen.js");
  assert.ok(fs_.includes('caption: document.querySelector(".sphere-rebuild-caption")'),
    "the caption is found wherever it stands");
  assert.ok(!fs_.includes(':scope > .sphere-rebuild-caption'),
    "the old column-scoped read is gone");
});

test("the caption's room dress stands in the rebuild sheet, and the More door rests inside it", () => {
  const css = read("docs/assets/css/sphere-rebuild.css");
  assert.ok(css.includes(".sphere-sidebar .sphere-rebuild-caption"),
    "the room dress is scoped to the sidebar seat");
  assert.ok(css.includes(".sphere-sidebar .sphere-rebuild-caption .sphere-all-tools"),
    "the More door's rest is named with the room");
  assert.ok(css.includes(".sphere-rebuild-nav-room .sphere-cam-btn"),
    "the camera buttons keep their whole labels in the nav room");
});

test("the legend stands in one line; the whole story stands behind its door", () => {
  const layer = read("docs/assets/js/sphere-weather.js");
  assert.ok(layer.includes("function legendStanding(state, payload)"),
    "the standing line has its own builder");
  assert.ok(layer.includes('"Weather marks, forecast only · " + PROVIDER + "."'),
    "the standing line names the marks and their source");
  assert.ok(layer.includes('legendTextEl.textContent = legendStanding(state, payload)'),
    "the standing seat renders the line, not the story");
  assert.ok(layer.includes('legendFullEl.textContent = legendMain(state, payload)'),
    "the story keeps every word, behind the door");
  assert.ok(layer.includes("A blue drop means rain is likely that day"),
    "the story's words are whole");
  assert.ok(layer.includes('"What the marks mean"'),
    "the door is named in plain words");
  const css = read("docs/assets/css/sphere-weather.css");
  assert.ok(css.includes(".sphere-weather-legend-door"), "the door is dressed");
  assert.ok(css.includes(".sphere-weather-legend-full"), "the story's seat is dressed");
});

test("the Go to field shows its whole placeholder; the civil-date sample rides the status line", () => {
  const page = read("docs/living-time-sphere.html");
  assert.ok(page.includes('placeholder="Moon 5 Day 23 · Day 135"'),
    "the placeholder is short enough to stand whole");
  assert.ok(!page.includes("2027-04-14…"),
    "the cut mid-date placeholder is gone");
  assert.ok(page.includes("A civil date works too, like 2027-04-14."),
    "the status line carries the full sample, wrapped whole");
});

test("the Spark's tray rests while the menu or the rooms stand open", () => {
  const css = read("docs/assets/css/sphere-fullscreen.css");
  assert.ok(css.includes("html.sphere-menu-open .spark-launcher-dock"),
    "the tray rests under the menu");
  assert.ok(css.includes("html.armillary-rooms-open .spark-launcher-dock"),
    "the tray rests under the rooms");
  assert.ok(/html\.sphere-menu-open \.spark-launcher-dock,\s*html\.armillary-rooms-open \.spark-launcher-dock \{\s*visibility: hidden;/.test(css),
    "the rest is visibility, the house pattern");
});

test("the boot settle block holds the surface at the stage until the settled mark", () => {
  const page = read("docs/living-time-sphere.html");
  assert.ok(page.includes('<style id="sphere-boot-settle">'), "the settle block stands in the page");
  const block = page.slice(page.indexOf('<style id="sphere-boot-settle">'), page.indexOf("</style>", page.indexOf('<style id="sphere-boot-settle">')));
  assert.ok(block.includes("html:not(.sphere-settled) body:not(.sphere-app) main.sphere-page > :not(.sphere-wrapper)"),
    "every main child but the stage's wrapper waits unpainted");
  assert.ok(block.includes(".living-planner-shell"),
    "the Living Planner never pops up: it is named in the hold");
  assert.ok(block.includes(".sphere-wrapper > :not(.sphere-canvas-wrap)"),
    "inside the wrapper only the canvas wrap paints");
  assert.ok(block.includes(".spark-launcher-dock"), "the tray waits too");
  assert.ok(block.includes("margin-top: 27px !important") && block.includes("margin-bottom: 131px !important"),
    "the phone reservations: the title band's seat and the bottom bar's seat");
  assert.ok(block.includes("margin-top: 117px !important") && block.includes("height: calc(100dvh - 27px - 117px - 131px) !important"),
    "the canvas stands in its measured settled box from the first frame (phone)");
  assert.ok(block.includes("margin-top: 118px !important") && block.includes("height: calc(100dvh - 33px - 118px - 69px) !important"),
    "the same, at tablet width");
});

test("the settled mark waits for the whole frame, with its releases", () => {
  const fs_ = read("docs/assets/js/sphere-fullscreen.js");
  assert.ok(fs_.includes('classList.add("sphere-settled")'), "the mark is set here");
  assert.ok(fs_.includes('rootEl.classList.contains("sphere-fullscreen")'), "the frame must stand");
  assert.ok(fs_.includes('document.querySelector(".sphere-weather-legend")'), "the legend must be seated");
  assert.ok(fs_.includes('"sof:sphere-deferred-tools-ready"'), "the deferred-tools release stands");
  assert.ok(fs_.includes("Date.now() - startedAt > 30000"), "the ceiling stands");
  assert.ok(fs_.includes('addEventListener("pointerdown", settle'), "the keeper's touch releases at once");
  assert.ok(!fs_.includes('classList.contains("sphere-app")) { settle(); return; }'),
    "no early settle on the app class: it stands transiently mid-boot");
});

test("the frame's height carries the vh fallback ahead of dvh", () => {
  const css = read("docs/assets/css/sphere-armillary.css");
  const bodyRule = css.slice(css.indexOf("html.living-time-sphere-page body {"), css.indexOf("}", css.indexOf("html.living-time-sphere-page body {")));
  assert.ok(bodyRule.includes("height: 100vh;\n  height: 100dvh;"), "the body's height falls back");
  const mainRule = css.slice(css.indexOf("main.sphere-page {"), css.indexOf("}", css.indexOf("main.sphere-page {")));
  assert.ok(mainRule.includes("height: 100vh;\n  height: 100dvh;"), "the frame's height falls back");
});
