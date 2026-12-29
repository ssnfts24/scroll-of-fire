#!/usr/bin/env node
// THE SITE MAP — one source of truth for where everything is.
//
// Struck by the Living Site strike (Dec 23, 2026), on Aaron's
// prescription from his phone: strong mapping and intelligence
// within the site, one map that navigation, the panels, and the
// Spark's guidance all read — so the three can never drift into
// three different sites again.
//
// Before this file the house kept its maps in pieces: the page
// registry knew the pages, road-stops.json knew the Road, the
// Spark's knowledge was built from the registry, the road strips
// from the stops, and the travel bar's rooms stood hard-coded in
// every page's markup, each free to wander. This generator joins
// the standing sources into ONE map and the consumers read the
// map:
//
//   navigation  — living-nav.js reads the map at runtime and
//                 takes the current room's marking from it (the
//                 hard-coded is-current in markup is only the
//                 no-JS standing, corrected by the map when it
//                 answers);
//   panels      — scripts/build-road-strips.mjs strikes the
//                 road strips from the map's road, not from a
//                 private copy of the stops;
//   guidance    — scripts/build-spark-knowledge.mjs builds the
//                 Spark's knowledge of places from the map's
//                 pages, not from the registry directly.
//
// The map itself is GENERATED from the standing sources (the
// page registry, the road stops) — never hand-maintained — and
// this script's --check mode is the fence: a source that moves
// without the map being re-struck fails the build loudly.
//
// Usage: node scripts/build-site-map.mjs [--check]
// Output: docs/data/site-map.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const docs = path.join(root, "docs");
const REGISTRY = path.join(docs, "assets", "data", "page-registry.json");
const ROAD = path.join(docs, "data", "road-stops.json");
const OUTPUT = path.join(docs, "data", "site-map.json");
const check = process.argv.slice(2).includes("--check");

/* The travel bar's rooms, in the bar's own order. The bar stands
 * in every living page's markup; this list is the map's copy of
 * the same truth, and tests/site-map.test.js pins the two
 * together so neither can drift alone. The account door stands
 * at the bar's head, outside the room list, as it does in the
 * markup. */
const ROOMS = [
  { href: "index.html", label: "Home" },
  { href: "living-time-sphere.html", label: "Sphere" },
  { href: "companions.html", label: "Companions" },
  { href: "moons.html", label: "13 Moons" },
  { href: "downloads.html", label: "Library" },
  { href: "shop.html", label: "Shop" },
  { href: "tour.html", label: "Tour" },
  { href: "witness.html", label: "Witness" }
];

function build() {
  const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
  const roadData = JSON.parse(fs.readFileSync(ROAD, "utf8"));
  const stops = Array.isArray(roadData.stops) ? roadData.stops : [];

  const stopByPage = new Map();
  stops.forEach((stop, i) => {
    if (stop && stop.page) stopByPage.set(stop.page, { stop, index: i });
  });

  const pages = (registry.pages || []).map((page) => {
    const hit = stopByPage.get(page.path);
    const out = { ...page };
    if (hit) {
      const { stop, index } = hit;
      const before = index > 0 ? stops[index - 1] : null;
      const after = index < stops.length - 1 ? stops[index + 1] : null;
      out.road = {
        stop: index + 1,
        of: stops.length,
        id: stop.id || null,
        name: stop.name || null,
        line: stop.tieLine || null,
        before: before ? { page: before.page, name: before.name } : null,
        after: after ? { page: after.page, name: after.name } : null,
        dependsOn: stop.dependsOn || [],
        dependedOnBy: stop.dependedOnBy || [],
        sharesGround: stop.sharesGround || []
      };
    } else {
      out.road = null;
    }
    return out;
  });

  return {
    schemaVersion: 1,
    generatedFrom: "page-registry.json + road-stops.json (scripts/build-site-map.mjs)",
    description:
      "The site's one map: every page the registry knows, the Road's stops joined onto their pages, and the travel bar's rooms. " +
      "Read by navigation (living-nav.js), the road-strip panels (scripts/build-road-strips.mjs), and the Spark's guidance " +
      "(scripts/build-spark-knowledge.mjs). Generated, never hand-edited: re-strike with npm run site:map.",
    rooms: ROOMS,
    road: {
      name: roadData.roadName || "The Road",
      page: roadData.roadPage || "lineup.html",
      description: roadData.description || "",
      stops
    },
    pages
  };
}

const struck = JSON.stringify(build(), null, 2) + "\n";

if (check) {
  const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
  if (current !== struck) {
    console.error("site-map.json disagrees with its sources; run npm run site:map");
    process.exit(1);
  }
  console.log("site map agrees with the page registry and the road");
} else {
  fs.writeFileSync(OUTPUT, struck);
  console.log("site map struck: docs/data/site-map.json");
}
