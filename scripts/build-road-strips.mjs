#!/usr/bin/env node
/*
 * Strike the road strips into the subject pages from the site
 * map's road (docs/data/site-map.json).
 *
 * The Road (docs/lineup.html) shows the whole family in the
 * register's order. Each subject page carries a strip at its head
 * and its foot saying where it stands on that road: its place,
 * the stop before and the stop after with links, and its ties in
 * the tie map's words. The strips are generated from the one
 * source so the road cannot drift from the register silently.
 *
 * The source is the SITE MAP (the Living Site strike, Dec 23,
 * 2026): the strips used to read their own copy of the stops
 * (docs/data/road-stops.json); now the stops reach this script
 * through the one map every consumer reads, and road-stops.json
 * stands upstream of the map alone (edit it, run
 * npm run site:map, then npm run road:strips, and the pages
 * follow). `--check` compares the pages against a fresh strike
 * without writing. tests/road-strips.test.js holds the suite
 * check.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = path.join(root, "docs", "data", "site-map.json");

const HEAD_OPEN = "<!-- road-strip:head (generated from docs/data/site-map.json by scripts/build-road-strips.mjs; do not edit by hand) -->";
const HEAD_CLOSE = "<!-- /road-strip:head -->";
const FOOT_OPEN = "<!-- road-strip:foot (generated from docs/data/site-map.json by scripts/build-road-strips.mjs; do not edit by hand) -->";
const FOOT_CLOSE = "<!-- /road-strip:foot -->";

export function loadRoad() {
  const map = JSON.parse(fs.readFileSync(SOURCE, "utf8"));
  const road = map.road || {};
  return {
    roadName: road.name,
    roadPage: road.page,
    description: road.description,
    stops: road.stops || []
  };
}

function rel(fromPage, toPage) {
  const fromDir = path.posix.dirname(fromPage);
  return path.posix.relative(fromDir === "." ? "" : fromDir, toPage) || toPage;
}

function linkList(fromPage, items) {
  return items
    .map((item) => `<a href="${rel(fromPage, item.page)}">${item.name}</a>`)
    .join(", ");
}

export function stripHtml(road, index, kind) {
  const stops = road.stops;
  const stop = stops[index];
  const total = stops.length;
  const place = index + 1;
  const prev = index > 0 ? stops[index - 1] : null;
  const next = index < total - 1 ? stops[index + 1] : null;
  const roadHref = rel(stop.page, road.roadPage);
  const parts = [];
  parts.push(
    `Stop ${place} of ${total} on <a href="${roadHref}">${road.roadName}</a>: <strong>${stop.name}</strong>.`
  );
  if (prev) parts.push(`Before it: <a href="${rel(stop.page, prev.page)}">${prev.name}</a>.`);
  else parts.push(`It opens the road.`);
  if (next) parts.push(`After it: <a href="${rel(stop.page, next.page)}">${next.name}</a>.`);
  else parts.push(`It closes the road's family; the papers stand beyond it.`);
  /* The head strip is the one-line place card (the Striking
   * Appearance wiring, Dec 24, 2026): stop, name, neighbours —
   * nothing more stands between the door and the page's own
   * headline. The whole telling (the tie line and every tie)
   * stands once, at the foot. */
  if (kind === "head") {
    return `<aside class="road-strip" data-road-strip="head" aria-label="Where this stop stands on the Road"><p>${parts.join(" ")}</p></aside>`;
  }
  let ties = `Ties: ${stop.tieLine}`;
  const groups = [];
  if (stop.dependsOn.length) groups.push(`Depends on ${linkList(stop.page, stop.dependsOn)}`);
  if (stop.dependedOnBy.length) groups.push(`depended on by ${linkList(stop.page, stop.dependedOnBy)}`);
  if (stop.sharesGround.length) groups.push(`shares ground with ${linkList(stop.page, stop.sharesGround)}`);
  if (groups.length) ties += ` ${groups.join("; ")}.`;
  const label = "The Road, from this stop";
  return `<aside class="road-strip" data-road-strip="${kind}" aria-label="${label}"><p>${parts.join(" ")} ${ties}</p></aside>`;
}

export function strike(html, road, index) {
  const head = `${HEAD_OPEN}\n  ${stripHtml(road, index, "head")}\n  ${HEAD_CLOSE}`;
  const foot = `${FOOT_OPEN}\n  ${stripHtml(road, index, "foot")}\n  ${FOOT_CLOSE}`;
  let out = html;
  /* The block match tolerates the source named in the header:
   * the strips' source moved once (road-stops.json → the site
   * map, Dec 23, 2026), and a strike must REPLACE the standing
   * block whichever source its header names — the first strike
   * after the move duplicated every strip because the old
   * header no longer matched. The close marker never changes,
   * and the written header always names the current source. */
  const headRe = new RegExp(
    `<!-- road-strip:head \\(generated from [\\s\\S]*? by scripts/build-road-strips\\.mjs; do not edit by hand\\) -->[\\s\\S]*?${escapeRe(HEAD_CLOSE)}`);
  const footRe = new RegExp(
    `<!-- road-strip:foot \\(generated from [\\s\\S]*? by scripts/build-road-strips\\.mjs; do not edit by hand\\) -->[\\s\\S]*?${escapeRe(FOOT_CLOSE)}`);
  if (headRe.test(out)) out = out.replace(headRe, head);
  else out = out.replace(/(<main[^>]*>)/, `$1\n  ${head}`);
  if (footRe.test(out)) out = out.replace(footRe, foot);
  else out = out.replace(/<\/main>/, `  ${foot}\n</main>`);
  return out;
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function main() {
  const check = process.argv.includes("--check");
  const road = loadRoad();
  let bad = 0;
  road.stops.forEach((stop, i) => {
    const file = path.join(root, "docs", stop.page);
    const html = fs.readFileSync(file, "utf8");
    const struck = strike(html, road, i);
    if (struck !== html) {
      bad += 1;
      if (check) console.error(`road strip out of date: docs/${stop.page}`);
      else {
        fs.writeFileSync(file, struck);
        console.log(`struck road strip: docs/${stop.page}`);
      }
    }
  });
  if (check && bad) {
    console.error(`${bad} page(s) disagree with docs/data/site-map.json; run npm run site:map && npm run road:strips`);
    process.exit(1);
  }
  console.log(check ? "road strips agree with docs/data/site-map.json" : "road strips struck");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
