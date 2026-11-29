"use strict";

/**
 * The companions rooms (Aaron, Nov 28, 2026): "That page needs
 * to be made way better. It's too long. Too much scrolling. Too
 * much reading. Needs to be more active."
 *
 * The law under test: the page's sections stand in six rooms,
 * one open at a time — and NOTHING the page held is lost. Every
 * section keeps its id and its insides; the panels hide only
 * under the rooms-on class the switcher sets when it runs, so
 * with no script the whole long page stands as it always did;
 * and the home section's move (to stand after the stall, so
 * the Carrying room — passport, Whole Record, travel — is one
 * unbroken run) relocates the section whole.
 */

const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "docs/companions.html"), "utf8");
const glue = fs.readFileSync(path.join(root, "docs/assets/js/spark-companions-page.js"), "utf8");
const css = fs.readFileSync(path.join(root, "docs/assets/css/spark-home-world.css"), "utf8");

const ROOMS = ["watch", "spark", "stall", "home", "carrying", "about"];
const PANEL_SECTIONS = {
  watch: ["spark-demo"],
  spark: ["spark-meet", "spark-companion"],
  stall: ["spark-stall"],
  home: ["spark-home"],
  carrying: ["spark-passport", "spark-whole", "spark-travel"],
  about: []
};

function panelBody(name) {
  const open = `<div data-room-panel="${name}" role="tabpanel">`;
  const start = html.indexOf(open);
  assert.ok(start >= 0, `the ${name} panel stands in the page`);
  const rest = html.slice(start + open.length);
  const next = rest.indexOf('<div data-room-panel=');
  return next >= 0 ? rest.slice(0, next) : rest;
}

test("the room bar stands with six rooms, in order", () => {
  assert.ok(html.includes('id="comp-rooms"'), "the room bar stands");
  const tabs = [...html.matchAll(/data-room-tab="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(tabs, ROOMS, "six room tabs, in the page's order");
});

test("every section stands in its room — nothing the page held is lost", () => {
  for (const [room, ids] of Object.entries(PANEL_SECTIONS)) {
    const body = panelBody(room);
    for (const id of ids) {
      assert.ok(body.includes(`<section id="${id}"`), `#${id} stands in the ${room} room`);
    }
  }
  assert.ok(panelBody("about").includes("How a Spark works"), "the closing prose stands in the About room");
  assert.ok(panelBody("about").includes("Aiyana"), "Aiyana's World door stands in the About room");
  const order = ["spark-demo", "spark-meet", "spark-companion", "spark-stall",
    "spark-home", "spark-passport", "spark-whole", "spark-travel"];
  const positions = order.map((id) => html.indexOf(`<section id="${id}"`));
  assert.ok(positions.every((p) => p >= 0), "every section still stands in the page");
  assert.deepEqual([...positions].sort((a, b) => a - b), positions,
    "the sections stand in their order — the home after the stall, the Carrying run unbroken");
});

test("no panel is hidden in the static page — hiding is the switcher's, and only under rooms-on", () => {
  for (const room of ROOMS) {
    assert.ok(!html.includes(`<div data-room-panel="${room}" role="tabpanel" hidden`),
      `the ${room} panel carries no hidden attribute of its own`);
  }
  assert.ok(css.includes("#main.rooms-on [data-room-panel][hidden]"),
    "the stylesheet hides a closed panel only under rooms-on");
  assert.ok(css.includes("#comp-rooms {\n  display: none;"),
    "the bar itself waits for the switcher — no script, no bar, the whole long page");
});

test("the switcher: rooms-on gating, hash routing, and the link interceptor", () => {
  assert.ok(glue.includes('main.classList.add("rooms-on")'), "the switcher arms the rooms on <main>");
  assert.ok(glue.includes("roomOf[startHash]"), "a landing hash naming a section opens its room");
  assert.ok(glue.includes("history.replaceState"), "a room tap leaves the room's first section in the hash");
  assert.ok(glue.includes('closest(\'a[href^="#"]\')'), "a tap on a link into a closed room opens the room");
  assert.ok(glue.includes('openRoom(startHash && roomOf[startHash] ? roomOf[startHash] : "spark")'),
    "the page opens on Your Spark when no hash names a room");
});
