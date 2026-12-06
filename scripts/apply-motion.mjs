#!/usr/bin/env node
/*
 * apply-motion.mjs — the site's one quiet motion language, on
 * every page.
 *
 * Aaron's word (Dec 5, 2026): "subtle animations all across this
 * site... nice and design and stylized it the best you can."
 *
 * The motion layer itself already exists and is not this script's
 * to invent: assets/css/animations.css (the Shared Motion System —
 * reveals, pulses, the quiet interaction floor) and
 * assets/js/motion.js (IntersectionObserver reveal, breath canvas,
 * view transitions). What was missing was reach: most pages never
 * loaded them. For each hand-maintained page under docs/, this
 * script ensures two lines are present exactly once:
 *   1. the animations.css link, seated among the core sheets
 *      (after components.css where a page carries it, else after
 *      navigation.css / codex.css, else last in the head) — the
 *      seat the front door gives it;
 *   2. the motion.js deferred script, last in the head.
 * A page that already carries either line keeps its seat; the
 * line's own address is canonicalized — current stamp, true
 * depth prefix — and nothing else on the page is rewritten.
 *
 * Exclusions, following the living-nav / spark-presence /
 * site-mobile discipline (one owner per page):
 *   - docs/living-time-sphere.html — R1.7-protected; never
 *     edited. The instrument and its page stand exactly as they
 *     were; its chrome taking up the shared easing is a named
 *     release's call, not a stamper's.
 *   - docs/404.html, docs/offline.html — utility pages.
 *   - Redirect stubs (caravan, start, witness-world, the folded
 *     Remnant Whitepaper, the four folded theory doorways) —
 *     nothing renders there to move.
 *   - docs/account.html — a utility page (Gate G), as with the
 *     mobile floor.
 *   - docs/scroll/ and docs/scripture/ — generator-owned pages.
 *     Their generators own their heads.
 *
 * Idempotent: anything already present is left exactly as it is.
 *
 * Usage: node scripts/apply-motion.mjs [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");
const dryRun = process.argv.includes("--dry-run");

const EXCLUDED_FILES = new Set([
  "living-time-sphere.html",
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
  "account.html",
]);
const EXCLUDED_DIRS = new Set(["scroll", "scripture"]);

const STAMP = "20261205-motion1";
const CSS_TAG =
  `<link rel="stylesheet" href="assets/css/animations.css?v=${STAMP}">`;
const JS_TAG =
  `<script defer src="assets/js/motion.js?v=${STAMP}"></script>`;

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

  /* Depths below docs/ need ../ prefixes, the way the nav does. */
  const depth = rel.split("/").length - 1;
  const prefix = depth > 0 ? "../".repeat(depth) : "";
  const cssTag = CSS_TAG.replace('href="assets/', `href="${prefix}assets/`);
  const jsTag = JS_TAG.replace('src="assets/', `src="${prefix}assets/`);

  /* The layer's own two addresses are canonicalized in place:
   * an older stamp, a bare link, or a depth-missing prefix on an
   * existing tag becomes the one stamped, depth-true address.
   * Nothing else on the page is rewritten. */
  html = html.replace(
    /href="[^"]*assets\/css\/animations\.css(?:\?v=[0-9A-Za-z-]+)?"/g,
    `href="${prefix}assets/css/animations.css?v=${STAMP}"`);
  html = html.replace(
    /src="[^"]*assets\/js\/motion\.js(?:\?v=[0-9A-Za-z-]+)?"/g,
    `src="${prefix}assets/js/motion.js?v=${STAMP}"`);

  if (!html.includes("</head>")) {
    console.warn(`${rel}: no </head>, skipped`);
    skipped++;
    continue;
  }

  if (!html.includes("animations.css")) {
    /* Seat the sheet among the core sheets, where the front door
     * seats it: after components.css, else after navigation.css,
     * else after codex.css, else last in the head. */
    const seatAfter = (marker) => {
      const i = html.indexOf(marker);
      if (i === -1) return false;
      const end = html.indexOf("\n", i);
      if (end === -1) return false;
      html = html.slice(0, end + 1) + `  ${cssTag}\n` + html.slice(end + 1);
      return true;
    };
    if (!seatAfter("components.css") &&
        !seatAfter("navigation.css") &&
        !seatAfter("codex.css")) {
      html = html.replace("</head>", `  ${cssTag}\n</head>`);
    }
  }
  if (!html.includes("motion.js")) {
    html = html.replace("</head>", `  ${jsTag}\n</head>`);
  }

  if (html !== before) {
    changed++;
    if (!dryRun) fs.writeFileSync(file, html);
    console.log(`${rel}: motion layer added`);
  } else {
    already++;
  }
}

console.log(
  `site motion: ${changed} changed, ${already} already present, ${skipped} skipped${dryRun ? " (dry run)" : ""}`
);
