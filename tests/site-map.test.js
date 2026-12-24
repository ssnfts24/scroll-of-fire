"use strict";

/**
 * The one site map (the Living Site strike, Dec 23, 2026).
 *
 * Aaron's prescription from his phone: strong mapping and
 * intelligence within the site — ONE site-map source of truth
 * read by navigation, panels, and Luor's guidance. Before this
 * strike the house's maps stood in pieces: the page registry
 * knew the pages, road-stops.json knew the Road, the Spark's
 * knowledge built from the registry, the road strips from the
 * stops, and the travel bar's current-room marking was
 * hard-coded page by page.
 *
 * scripts/build-site-map.mjs now joins the standing sources
 * into docs/data/site-map.json, fenced by its --check like
 * every house generator, and this file proves:
 *   - the standing map is exactly what the generator strikes
 *     from its sources (the --check);
 *   - every Road stop's page stands in the map's pages, and
 *     the stop joins its page carrying its before/after ties;
 *   - the map's rooms are the travel bar's rooms, read off
 *     the homepage's own markup, so a room cannot drift;
 *   - the three readers read the map: the travel bar takes
 *     the current room's marking from it at runtime, the road
 *     strips are struck from its road, and the Spark's
 *     knowledge of places is built from its pages.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const MAP = JSON.parse(read("docs/data/site-map.json"));

test("the standing map is what the generator strikes (--check)", () => {
  execFileSync(process.execPath, ["scripts/build-site-map.mjs", "--check"], {
    cwd: ROOT,
    stdio: "pipe",
  });
});

test("the map carries every registered page and every Road stop joins its page", () => {
  const registry = JSON.parse(read("docs/assets/data/page-registry.json"));
  assert.equal(MAP.pages.length, registry.pages.length, "one map page per registered page");
  const byPath = new Map(MAP.pages.map((p) => [p.path, p]));
  MAP.road.stops.forEach((stop, i) => {
    const page = byPath.get(stop.page);
    assert.ok(page, `road stop ${stop.id} joins a page in the map`);
    assert.ok(page.road, "the page carries its stop");
    assert.equal(page.road.id, stop.id);
    assert.equal(page.road.stop, i + 1, "the page knows its stop's number");
    const before = i > 0 ? MAP.road.stops[i - 1] : null;
    const after = i < MAP.road.stops.length - 1 ? MAP.road.stops[i + 1] : null;
    assert.equal(page.road.before && page.road.before.page, before && before.page);
    assert.equal(page.road.after && page.road.after.page, after && after.page);
  });
  const joined = MAP.pages.filter((p) => p.road);
  assert.equal(joined.length, MAP.road.stops.length, "every stop joined exactly one page");
});

test("the map's rooms are the travel bar's rooms, read off the homepage markup", () => {
  const index = read("docs/index.html");
  const nav = index.match(/data-living-nav-links>([\s\S]*?)<\/ul>/);
  assert.ok(nav, "the homepage carries the travel bar's room list");
  const rooms = [...nav[1].matchAll(/<li><a href="([^"]+)"[^>]*>([^<]+)<\/a><\/li>/g)]
    .map((m) => ({ href: m[1], label: m[2] }));
  assert.deepEqual(
    MAP.rooms.map((r) => ({ href: r.href, label: r.label })),
    rooms,
    "map rooms == travel bar rooms, in order"
  );
});

test("the readers read the map: navigation, road strips, the Spark's knowledge", () => {
  const nav = read("docs/assets/js/living-nav.js");
  assert.match(nav, /data\/site-map\.json/, "the travel bar fetches the one map");
  assert.match(nav, /markCurrentRoomFromMap/, "and takes the current room's marking from it");
  const strips = read("scripts/build-road-strips.mjs");
  assert.match(strips, /docs", "data", "site-map\.json"|data\/site-map\.json/, "the road strips strike from the map");
  assert.match(strips, /map\.road/, "from the map's road");
  const knowledge = read("scripts/build-spark-knowledge.mjs");
  assert.match(knowledge, /site-map\.json/, "the Spark's knowledge of places builds from the map");
  const built = read("docs/assets/js/spark-knowledge.js");
  assert.match(built, /"generatedFrom": "site-map\.json/, "the built knowledge names the map as its source");
});
