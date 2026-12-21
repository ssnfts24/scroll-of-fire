#!/usr/bin/env node
/*
 * apply-spark-presence.mjs — let an adopted Spark follow its person.
 *
 * For each hand-maintained content page under docs/, this script
 * ensures two things are present exactly once, in the <head>:
 *   1. the Spark stylesheet (assets/css/spark-companion.css);
 *   2. the Spark core + presence scripts (spark-companion.js, then
 *      spark-presence.js), deferred.
 *
 * It also stamps the Spark agent seat (spark-agent-seat.css +
 * spark-agent-seat.js, Nov 20, 2026): the same talking seat the
 * Sphere carries, for every page the Spark travels to — local
 * on-device answers everywhere, the talking door metered on its
 * own line, fail-closed. The Sphere's page is excluded (it has
 * its own seat); Companions is excluded (the Spark's home has
 * its own panel).
 *
 * And the Spark-Turned Dress (spark-turned-dress.css +
 * spark-turned-dress.js, Dec 19, 2026): the sheet after the
 * companion sheet, the module after the presence, so wherever
 * the Spark stands the surfaces it touches can wear its
 * character — and where no Spark is seated the module stamps
 * nothing and the plain dress stands. The account page and
 * Companions are excluded from this script whole (above), so
 * their dress tags are carried by hand in their own heads.
 *
 * For a visitor who has adopted a Spark on that device, the
 * presence draws it in the corner and walks it with them. For a
 * visitor who has not, the presence carries the meeting to them:
 * the Spark pops up once, introduces itself, and — if they say
 * "Not now" — waits as a small ember at the page's edge.
 *
 * Exclusions, following the living-nav discipline:
 *   - docs/living-time-sphere.html — R1.7-protected; never edited.
 *   - docs/404.html, docs/offline.html — utility pages.
 *   - docs/caravan.html — meta-refresh redirect stub.
 *   - docs/companions.html — the Spark's home; it loads the core and
 *     its own page glue instead of the corner presence.
 *   - docs/scroll/ and docs/scripture/ — generator-owned pages. Their
 *     generators (scripts/build-scroll-library.mjs and
 *     scripts/r2_02_pages.py) emit the presence themselves, so this
 *     script stays out: one owner per page, and a rebuild keeps the
 *     Spark travelling with its keeper there too.
 *
 * Idempotent: anything already present is left exactly as it is.
 *
 * Usage: node scripts/apply-spark-presence.mjs [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");
const dryRun = process.argv.includes("--dry-run");

const EXCLUDED_FILES = new Set([
  "living-time-sphere.html",
  /* The Sphere's example and phone-prototype pages: they stand
   * in the R1.7 protected set the branch's seal enumerates, so
   * this script never edits them (the same standing as the
   * Sphere page itself). Their standing stamps stay as they
   * are; the Turned Dress does not stand on them. Named here
   * Dec 19, 2026, when the dress's first run reached them and
   * was reverted whole. */
  "sphere-example.html",
  "sphere-phone-prototype.html",
  /* The Farm Board: a family tool, not a Codex surface — its
   * own tests pin that the page carries no nav, no living
   * layer, and no Spark figure (tests/farm-page.test.js). It
   * stood unstamped at HEAD; the dress's first run stamped it
   * whole and was reverted (Dec 19, 2026). Named here so no
   * run reaches it again. */
  "farm.html",
  /* Hadley's birthday gift page: a utility page in the house's
   * standing exclusion sets (tests/story-layer.test.js names
   * it beside Aiyana's dashboard), never stamped. The dress's
   * first run reached it and was reverted whole, as the farm's
   * was. */
  "hadley/index.html",
  "404.html",
  "offline.html",
  "caravan.html",
  "theory/ethics.html",
  "theory/glossary.html",
  "theory/witness.html",
  "theory/frequency-governance.html",
  "start.html",
  "witness-world.html",
  "scroll-of-fire-codex-of-reality-remnant-whitepaper.html",
  "companions.html",
  /* The Guide's own pages: they carry the Codex Guide's seat,
   * and the two seats stay separate — the Spark seat does not
   * stand in the Guide's house (the Guide-seat fence test in
   * tests/spark-agent.test.js guards the Guide's files). */
  "guide.html",
  "codex-guide.html",
  /* Aiyana's surface: her page carries HER Spark under its own
   * build and its own guard (the Story Door build) — the site's
   * stamp never stands a second Spark in her world. */
  "aiyanas-world.html",
  "aiyana-dashboard.html",
  /* A fragment, not a page: the downloads archive is fetched and
   * inlined into downloads.html by the catalog builder (the page
   * registry classifies it "fragment"). The Spark stands on
   * downloads.html itself. */
  "assets/data/downloads-archive.html",
  /* The account page: the Spark stands there through the account
   * walk (spark-account-walk.js) — Spark-first machinery that
   * names the standing Spark and speaks beside the form. The
   * roaming presence would stand a second figure beside the
   * walk, and its first-arrival meeting would compete with the
   * walk's consent-first offer. Named exception, Nov 29, 2026
   * (site-wide Spark pass) — see
   * your_files/site-wide-spark-2026-11-29.md. */
  "account.html"
]);
const EXCLUDED_DIRS = new Set(["scroll", "scripture"]);

/* The stamps move with the Spark's code as the site carries it:
 * JS and CSS carry separate stamps (Nov 29, 2026 — the constants
 * had fallen behind the pages, and a run would have downgraded
 * the site's Spark instead of refreshing it). */
const STAMP = "20261126-8";
const CSS_STAMP = "20261126-5";
const CSS_TAG =
  `<link rel="stylesheet" href="assets/css/spark-companion.css?v=${CSS_STAMP}">`;
/* The relations extract (Q-05) rides between the core and the
 * presence: data shipped in the bundle, loaded by tag, never
 * fetched. Its stamp is its own — the extract changes when the
 * record does, not when the Spark's code does. */
const RELATIONS_STAMP = "20261122-1";
const RELATIONS_TAG =
  `<script defer src="assets/js/spark-relations.js?v=${RELATIONS_STAMP}"></script>`;
const SCRIPT_TAGS =
  `<script defer src="assets/js/spark-companion.js?v=${STAMP}"></script>\n` +
  `  ${RELATIONS_TAG}\n` +
  `  <script defer src="assets/js/spark-presence.js?v=${STAMP}"></script>`;
const SEAT_STAMP = "20261120-2";
const SEAT_CSS_TAG =
  `<link rel="stylesheet" href="assets/css/spark-agent-seat.css?v=${SEAT_STAMP}">`;
const SEAT_SCRIPT_TAG =
  `<script defer src="assets/js/spark-agent-seat.js?v=${SEAT_STAMP}"></script>`;
/* The Turned Dress's stamps are its own, the way the relations
 * extract's are: the dress changes when the derivation or the
 * sheet does, not when the Spark's code does. */
const DRESS_STAMP = "20261219-1";
const DRESS_CSS_STAMP = "20261219-1";
const DRESS_CSS_TAG =
  `<link rel="stylesheet" href="assets/css/spark-turned-dress.css?v=${DRESS_CSS_STAMP}">`;
const DRESS_SCRIPT_TAG =
  `<script defer src="assets/js/spark-turned-dress.js?v=${DRESS_STAMP}"></script>`;

function walk(dir, prefix = "") {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!prefix && EXCLUDED_DIRS.has(entry.name)) continue;
      out.push(...walk(path.join(dir, entry.name), rel));
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      out.push(rel);
    }
  }
  return out;
}

let changed = 0;
let already = 0;
let skipped = 0;

for (const rel of walk(docsDir).sort()) {
  if (EXCLUDED_FILES.has(rel)) {
    skipped++;
    continue;
  }
  const file = path.join(docsDir, rel);
  let html = fs.readFileSync(file, "utf8");
  const before = html;
  /* Whether the Spark's presence already stood on this page
   * before this run: the Turned Dress follows the standing
   * presence only — it is never the reason a page gains the
   * Spark. A page this run stamps fresh takes the dress on a
   * later run, once its presence stands. */
  const hadPresence = html.includes("spark-presence.js");

  /* Depths below docs/ need ../ prefixes, the way the nav does. */
  const depth = rel.split("/").length - 1;
  const prefix = depth > 0 ? "../".repeat(depth) : "";
  const cssTag = CSS_TAG.replace('href="assets/', `href="${prefix}assets/`);
  const scriptTags = SCRIPT_TAGS.replaceAll('src="assets/', `src="${prefix}assets/`);
  const relationsTag = RELATIONS_TAG.replace('src="assets/', `src="${prefix}assets/`);
  const seatCssTag = SEAT_CSS_TAG.replace('href="assets/', `href="${prefix}assets/`);
  const seatScriptTag = SEAT_SCRIPT_TAG.replace('src="assets/', `src="${prefix}assets/`);
  const dressCssTag = DRESS_CSS_TAG.replace('href="assets/', `href="${prefix}assets/`);
  const dressScriptTag = DRESS_SCRIPT_TAG.replace('src="assets/', `src="${prefix}assets/`);

  /* The cache stamp moves with the Spark's code: an older stamp
   * on an existing tag is brought up to the current one, so a
   * returning visitor's browser does not keep yesterday's Spark. */
  html = html
    .replace(/spark-companion\.css\?v=[0-9A-Za-z-]+/g, `spark-companion.css?v=${CSS_STAMP}`)
    .replace(/spark-companion\.js\?v=[0-9A-Za-z-]+/g, `spark-companion.js?v=${STAMP}`)
    .replace(/spark-presence\.js\?v=[0-9A-Za-z-]+/g, `spark-presence.js?v=${STAMP}`)
    .replace(/spark-relations\.js\?v=[0-9A-Za-z-]+/g, `spark-relations.js?v=${RELATIONS_STAMP}`)
    .replace(/spark-agent-seat\.css\?v=[0-9A-Za-z-]+/g, `spark-agent-seat.css?v=${SEAT_STAMP}`)
    .replace(/spark-agent-seat\.js\?v=[0-9A-Za-z-]+/g, `spark-agent-seat.js?v=${SEAT_STAMP}`)
    .replace(/spark-turned-dress\.css\?v=[0-9A-Za-z-]+/g, `spark-turned-dress.css?v=${DRESS_CSS_STAMP}`)
    .replace(/spark-turned-dress\.js\?v=[0-9A-Za-z-]+/g, `spark-turned-dress.js?v=${DRESS_STAMP}`);

  if (!html.includes("spark-companion.css")) {
    if (!html.includes("</head>")) {
      console.warn(`${rel}: no </head>, skipped`);
      skipped++;
      continue;
    }
    html = html.replace("</head>", `  ${cssTag}\n</head>`);
  }
  if (!html.includes("spark-presence.js")) {
    /* A page may already carry the core on its own line (the
     * card album loads it ahead of its own glue): then only the
     * relations extract and the presence join it — the core is
     * never stamped twice. */
    const presenceTag =
      `<script defer src="${prefix}assets/js/spark-presence.js?v=${STAMP}"></script>`;
    const tags = html.includes("spark-companion.js")
      ? `${relationsTag}\n  ${presenceTag}`
      : scriptTags;
    html = html.replace("</head>", `  ${tags}\n</head>`);
  } else if (!html.includes("spark-relations.js")) {
    /* The presence already stands here: the extract takes its
     * place in the same line, immediately before it. */
    html = html.replace(
      /([ \t]*)<script defer src="[^"]*spark-presence\.js\?v=[0-9A-Za-z-]+"><\/script>/,
      (whole, indent) => `${indent}${relationsTag}\n${whole}`
    );
  }
  if (!html.includes("spark-agent-seat.css")) {
    html = html.replace("</head>", `  ${seatCssTag}\n</head>`);
  }
  if (!html.includes("spark-agent-seat.js")) {
    html = html.replace("</head>", `  ${seatScriptTag}\n</head>`);
  }
  /* The Turned Dress: the sheet takes its place immediately
   * after the companion sheet, and the module immediately
   * after the presence — the dress reads a Spark the presence
   * has seated, and its sheet answers after the companion's.
   * Only where the presence already stood (hadPresence,
   * above): the dress dresses Spark-bearing surfaces, and a
   * surface the Spark does not stand on is not one. */
  if (hadPresence && !html.includes("spark-turned-dress.css")) {
    const companionSheet =
      /([ \t]*)<link rel="stylesheet" href="[^"]*spark-companion\.css\?v=[0-9A-Za-z-]+">/;
    if (companionSheet.test(html)) {
      html = html.replace(companionSheet,
        (whole, indent) => `${whole}\n${indent}${dressCssTag}`);
    } else {
      html = html.replace("</head>", `  ${dressCssTag}\n</head>`);
    }
  }
  if (hadPresence && !html.includes("spark-turned-dress.js")) {
    const presenceScript =
      /([ \t]*)<script defer src="[^"]*spark-presence\.js\?v=[0-9A-Za-z-]+"><\/script>/;
    if (presenceScript.test(html)) {
      html = html.replace(presenceScript,
        (whole, indent) => `${whole}\n${indent}${dressScriptTag}`);
    } else {
      html = html.replace("</head>", `  ${dressScriptTag}\n</head>`);
    }
  }

  if (html !== before) {
    changed++;
    if (!dryRun) fs.writeFileSync(file, html);
    console.log(`${rel}: presence added`);
  } else {
    already++;
  }
}

console.log(
  `spark presence: ${changed} changed, ${already} already present, ${skipped} skipped${dryRun ? " (dry run)" : ""}`
);
