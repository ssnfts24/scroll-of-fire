#!/usr/bin/env node
/*
 * apply-footer-directory.mjs — give every top-level page the front
 * door's footer (the Site Organization strike, Dec 26, 2026).
 *
 * The levelling law: the best page sets the floor. The front door
 * (docs/index.html) carries the house's fullest foot furniture —
 * the six-column footer directory (Today · Explore · Build ·
 * Artifacts · The Apps · About) over the © line and the Connect
 * row — while the rest of the site carried the old flat 13-link
 * footer, a bare © line, or no footer at all. This script levels
 * every top-level page in docs/ to the front door's shape:
 *
 *   1. the canonical stamp is read out of docs/index.html at run
 *      time — the front door stays the single source, so a future
 *      change to its footer flows by re-running this script;
 *   2. a page's standing page-footer (the last <footer> block at
 *      or after its </main>, whatever its class) is replaced by
 *      the stamp; a page with no such footer gains the stamp
 *      before its trailing scripts at the end of <body>;
 *   3. doors homed before the fold: the old footers' only links
 *      the directory lacked — the Scroll (./scroll/) and the
 *      Library (./downloads.html) — were added to the front
 *      door's Explore column first, in this same strike, so no
 *      standing door is lost by the levelling. Every other old
 *      footer link is a target the directory already carries
 *      (some under an anchor or ./ variant) or stands in the
 *      page's own body.
 *
 * Exclusions, named:
 *   - docs/living-time-sphere.html — R1.7-protected; never edited.
 *   - docs/aiyanas-world.html — Aiyana's design authority; her
 *     page's furniture is hers and Aaron's to rule.
 *   - docs/404.html, docs/offline.html — utility pages; their
 *     minimal furniture is their honesty.
 *   - docs/caravan.html — a meta-refresh redirect stub.
 * Subdirectory pages are not struck here: the Scroll library and
 * Scripture reader are generator-owned, and the wing pages
 * (theory/, systems/) stand under their own nav law; their
 * furniture is censused in the strike paper, not levelled blind.
 *
 * The script is idempotent: a page whose footer already equals
 * the stamp is reported level and left byte-identical.
 *
 * Usage: node scripts/apply-footer-directory.mjs [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");
const dryRun = process.argv.includes("--dry-run");

const EXCLUDED = new Set([
  "living-time-sphere.html",
  "aiyanas-world.html",
  "404.html",
  "offline.html",
  "caravan.html",
  // The Birthday Spark page (Dec 2, 2026): an unlisted utility
  // page whose build law is dash-free public wording
  // (tests/birthday-spark.test.js) — the front door's directory
  // carries Aaron's standing em dashes in its closing lines, so
  // the stamp does not land there. Excluded Dec 26, 2026, when
  // the strike's first run carried the dashes onto it and the
  // pin caught them.
  "birthday.html",
]);

const indexHtml = fs.readFileSync(path.join(docsDir, "index.html"), "utf8");
const stampMatch = indexHtml.match(/<footer class="site-footer">[\s\S]*?<\/footer>/);
if (!stampMatch) throw new Error("the front door carries no site-footer stamp to level by");
const STAMP = stampMatch[0];

/* Footer blocks are found by index scanning, never by a
 * whole-file lazy regex: on the tree's largest pages (guide.html
 * runs 2.7 MB) a backtracking match over the body is a hang, not
 * a scan. Every step below is a linear indexOf walk. */
function footerBlocks(html) {
  const blocks = [];
  let from = 0;
  for (;;) {
    const open = html.indexOf("<footer", from);
    if (open === -1) break;
    const close = html.indexOf("</footer>", open);
    if (close === -1) break;
    const end = close + "</footer>".length;
    blocks.push({ index: open, text: html.slice(open, end) });
    from = end;
  }
  return blocks;
}

/* The insertion point for a gained footer: before </body>,
 * stepped back over the trailing run of whole <script> blocks
 * and comments so the stamp stands with the content, not after
 * the machinery. */
function insertionPoint(html, bodyEnd) {
  let at = bodyEnd;
  const backOverSpace = () => { while (at > 0 && /\s/.test(html[at - 1])) at--; };
  backOverSpace();
  for (;;) {
    if (html.slice(Math.max(0, at - 9), at) === "</script>") {
      const open = html.lastIndexOf("<script", at);
      if (open === -1) break;
      at = open; backOverSpace(); continue;
    }
    if (html.slice(Math.max(0, at - 3), at) === "-->") {
      const open = html.lastIndexOf("<!--", at);
      if (open === -1) break;
      at = open; backOverSpace(); continue;
    }
    break;
  }
  return at;
}

let changed = 0, level = 0, examined = 0;
const report = [];

for (const name of fs.readdirSync(docsDir).filter(f => f.endsWith(".html")).sort()) {
  if (EXCLUDED.has(name)) { report.push([name, "excluded"]); continue; }
  const file = path.join(docsDir, name);
  const html = fs.readFileSync(file, "utf8");
  examined++;
  if (name === "index.html") { report.push([name, "the floor itself"]); level++; continue; }

  const mainEnd = html.lastIndexOf("</main>");
  const blocks = footerBlocks(html);
  const standing = blocks.filter(b => b.index > mainEnd).pop()
    || (mainEnd === -1 ? blocks.pop() : null);

  let next;
  if (standing) {
    if (standing.text === STAMP) { report.push([name, "already level"]); level++; continue; }
    next = html.slice(0, standing.index) + STAMP + html.slice(standing.index + standing.text.length);
    report.push([name, "footer replaced"]);
  } else {
    // No page-footer: the stamp goes in before the trailing
    // script run at the end of <body> (or before </body> itself).
    const bodyEnd = html.lastIndexOf("</body>");
    if (bodyEnd === -1) { report.push([name, "NO </body> — skipped, named"]); continue; }
    const at = insertionPoint(html, bodyEnd);
    next = html.slice(0, at) + "\n  " + STAMP + "\n" + html.slice(at);
    report.push([name, "footer gained"]);
  }
  changed++;
  if (!dryRun) fs.writeFileSync(file, next);
}

for (const [name, how] of report) console.log(name.padEnd(58), how);
console.log(`\n${dryRun ? "[dry-run] " : ""}${changed} pages changed; ${level} already at the floor; ${examined} examined (top level).`);
