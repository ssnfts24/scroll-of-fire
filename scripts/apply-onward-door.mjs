#!/usr/bin/env node
/*
 * apply-onward-door.mjs — every public page ends at a door, never a wall.
 *
 * The viral line (the One Massive Update, Part Four §3a, Dec 24, 2026 —
 * the Follow Pack's law carried onto the site's faces): a visitor who
 * reaches the bottom of any public page is carried onward — to a film,
 * to the apps' showing, to the tester door — as the page's purpose
 * directs. This stamp places one standing onward door before </body>
 * on every hand-maintained page under docs/, exactly once, with the
 * door that IS the page itself left out of its own block.
 *
 * Idempotent: a page already carrying data-onward-door is left alone.
 * Edit the stamp, not the pages.
 *
 * Exclusions, named:
 *   - docs/living-time-sphere.html — R1.7-protected; never edited.
 *   - docs/aiyanas-world.html, docs/aiyana-dashboard.html — Aiyana's
 *     world is hers; no site furniture is stamped there.
 *   - docs/404.html, docs/offline.html — utility pages; each already
 *     ends at its own door (home / retry) by design.
 *   - docs/caravan.html — meta-refresh redirect stub.
 *   - docs/sphere-example.html, docs/sphere-phone-prototype.html —
 *     bench prototypes, not public faces.
 *   - docs/assets/ — data and archive assets, not pages.
 *   - docs/scroll/, docs/scripture/ — generator-owned; the Scripture
 *     pages already end at chapter doors (prev/next) by design, and
 *     the Scroll reader at its own roads. The generators are the road
 *     if the door is ever wanted there.
 *   - Pages without </body> are fragments, not pages.
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const DOCS = new URL("../docs/", import.meta.url).pathname;

const EXCLUDED_FILES = new Set([
  "living-time-sphere.html",
  "aiyanas-world.html",
  "aiyana-dashboard.html",
  "404.html",
  "offline.html",
  "caravan.html",
  "sphere-example.html",
  "sphere-phone-prototype.html",
]);
const EXCLUDED_DIRS = ["assets", "scroll", "scripture"];

const DOORS = [
  { page: "episodes.html", label: "Watch the films", line: "The Episode Library — the work, filmed." },
  { page: "app.html", label: "Meet the apps", line: "Every app shown, each with its road." },
  { page: "sparkept.html", label: "Become a tester", line: "Sparkept and Living Day are in testers' hands — the door stands open." },
];

function doorBlock(prefix, selfPage) {
  const items = DOORS.filter((d) => d.page !== selfPage)
    .map((d) => `      <li><a href="${prefix}${d.page}"><strong>${d.label}</strong><span>${d.line}</span></a></li>`)
    .join("\n");
  return `
  <!-- ONWARD DOOR (the viral line, Dec 24, 2026): every public page ends at a door, never a wall. Stamped by scripts/apply-onward-door.mjs — edit the stamp, not the pages. -->
  <nav class="onward-door" data-onward-door aria-label="Where next">
    <style>
      .onward-door{max-width:1100px;margin:2.5rem auto 0;padding:1.25rem 1rem 1.5rem;border-top:1px solid rgba(201,162,39,.35);font-family:inherit}
      .onward-door-lede{margin:0 0 .9rem;font-size:1.05rem}
      .onward-door ul{list-style:none;margin:0;padding:0;display:grid;gap:.6rem;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
      .onward-door a{display:block;padding:.85rem 1rem;border:1px solid rgba(201,162,39,.45);border-radius:12px;text-decoration:none;color:inherit;background:rgba(201,162,39,.06)}
      .onward-door a strong{display:block;font-size:1rem}
      .onward-door a span{display:block;margin-top:.25rem;font-size:.9rem;opacity:.85;line-height:1.45}
    </style>
    <p class="onward-door-lede">This page ends at a door, not a wall. Where next?</p>
    <ul>
${items}
    </ul>
  </nav>
`;
}

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (name.endsWith(".html")) yield full;
  }
}

let stamped = 0, present = 0, skipped = 0;
for (const file of walk(DOCS)) {
  const rel = relative(DOCS, file).split(sep).join("/");
  if (EXCLUDED_FILES.has(rel) || EXCLUDED_DIRS.some((d) => rel === d || rel.startsWith(d + "/"))) { skipped++; continue; }
  const html = readFileSync(file, "utf8");
  if (html.includes("data-onward-door")) { present++; continue; }
  if (!html.includes("</body>")) { skipped++; continue; }
  const depth = rel.split("/").length - 1;
  const prefix = depth === 0 ? "./" : "../".repeat(depth);
  const selfPage = rel.split("/").pop();
  writeFileSync(file, html.replace("</body>", doorBlock(prefix, selfPage) + "</body>"));
  stamped++;
}
console.log(`onward door: stamped ${stamped}, already present ${present}, excluded/fragment ${skipped}`);
