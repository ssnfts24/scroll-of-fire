"use strict";

// The day card, made small (Aaron, Nov 30, 2026, 13:47 PST, over
// his screenshot of the PR #434 preview on his Galaxy A16 —
// Moon 9 · Day 4 · Pattern Day 228 standing inside the day):
// "I just don't like this label and how it sits there. Should
// be something small that pops up somewhere else. Not blocking
// the sphere."
//
// The label is the day-world chip: a 248×136 panel across the
// Sphere's upper-left — 29.3% of the stage's height at
// 390×844, 33.7% at 360×800, 25.4% at 412×915 (measured in the
// lab, A16 profile, the day entered exactly as in his frame).
//
// The remake, on his direction:
// - Seat: the stage's bottom edge, just above the dock — the
//   chip's offset parent is the instrument shell, whose box is
//   the stage's box in the full page and the app view alike,
//   so a bottom seat on the chip is the stage's own bottom
//   edge. The face and the centre stay clear; the top strip
//   (and its reserved Play-pill lane) is retired.
// - Resting form: one compact row set — the day's name in one
//   line, the ‹ › steppers, "Back to the year", and the expand
//   caret. At phone widths the depth word folds into the
//   expand so the day's name is never clipped; above 560px the
//   current depth word stands beside the name.
// - One tap on the card (or its caret) opens the fuller text:
//   the whole breadcrumb, the standing line, the folded year
//   line (the one passenger the slim resting card cannot seat
//   within its size budget — it lives in the expand, stated
//   once, its dismiss control riding along), and the day
//   room's door — which rides the day-zoom module's own
//   scrollIntoView road to #sphere-day-zoom-panel. Everything
//   the old panel reached is still reached.
// - Size: the resting card measured 64px at 390×844 — 13.8%
//   of the stage's height, against the old panel's 29.3% —
//   and it never covers the centre or the Hearth at 360, 390,
//   or 412, at rest or expanded (the expand is height-capped
//   and grows upward from the bottom seat only).
//
// Protection: every file this pass touches (the adapter's JS
// and CSS, the companion layer's cache stamps) lives OUTSIDE
// the R1.7 guard's protected set, so no guard declaration is
// needed; the protected stylesheet stands byte-unchanged,
// pinned below by the same hash the labeling suite pins. The
// labelling law's blocked ground follows the card on its own:
// the label manager reads the chip's live rect, wherever it
// sits — verified by the census re-run in the pass paper
// (your_files/day-card-small-2026-11-30.md).

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const adapterCss = read("docs/assets/css/sphere-day-world-adapter.css");
const adapterJs = read("docs/assets/js/sphere-day-world-adapter.js");
const companion = read("docs/assets/js/sphere-companion-layer.js");

test("the seat: the card stands at the stage's bottom edge, and no top seat remains", () => {
  assert.match(adapterCss, /\.dw-chip \{\s*position: absolute;\s*\/\* The seat \(Nov 30, 2026\)[\s\S]*?bottom: max\(0\.6rem, env\(safe-area-inset-bottom\)\);/,
    "the card seats on the stage's bottom edge");
  assert.doesNotMatch(adapterCss, /\.dw-chip \{\s*position: absolute;\s*top:/,
    "the old top-left seat is gone");
  assert.doesNotMatch(adapterCss, /top: calc\(0\.5rem \+ 40px \+ 0\.75rem\)/,
    "the reserved Play-pill lane is retired with the seat");
});

test("the resting form: name, steppers, back — the fuller text waits for the tap", () => {
  assert.match(adapterCss, /\.dw-chip:not\(\[data-dw-expanded="true"\]\) \.dw-chip-line \{\s*display: none;/,
    "the standing line does not stand at rest");
  assert.match(adapterCss, /\.dw-chip:not\(\[data-dw-expanded="true"\]\) \.dw-chip-crumb-step:not\(\.dw-chip-crumb-now\) \{\s*display: none;/,
    "the crumb shrinks to the current depth word at rest");
  assert.match(adapterCss, /\.dw-chip-door-row \{\s*display: none;/,
    "the day room's door waits in the expand");
  assert.match(adapterCss, /@media \(max-width: 560px\) \{[\s\S]*?\.dw-chip:not\(\[data-dw-expanded="true"\]\) \.dw-chip-crumb \{\s*display: none;/,
    "at phone widths the depth word folds into the expand — the day's name is never clipped");
});

test("the expand: capped, column-grown from the bottom seat, the line set free to wrap", () => {
  assert.match(adapterCss, /\.dw-chip\[data-dw-expanded="true"\] \.dw-chip-main \{\s*max-height: 10rem;\s*overflow-y: auto;/,
    "the expand is height-capped so it can never reach the centre");
  assert.match(adapterCss, /\.dw-chip\[data-dw-expanded="true"\] \.dw-chip-line \{\s*white-space: normal;/,
    "the fuller text stands whole, not ellipsized");
  assert.match(adapterCss, /\.dw-chip\[data-dw-expanded="true"\] \.dw-chip-door-row \{\s*display: block;/,
    "the door stands in the expand");
});

test("the Hearth's ground: the phone width reserves the stage's bottom-right corner", () => {
  assert.match(adapterCss, /max-width: min\(15\.5rem, calc\(100% - 7\.5rem\)\);/,
    "the card's width leaves the Hearth button's corner clear");
});

test("the folded year line lives in the expand — the one passenger named", () => {
  assert.match(adapterCss, /\.dw-chip:not\(\[data-dw-expanded="true"\]\) \.dw-chip-year \{\s*display: none;/,
    "the year line does not stand at rest — the resting card's budget cannot seat it");
  assert.match(adapterJs, /chip\.append\(chipMain, chipNav, chipYear\);/,
    "the year line is a direct child of the card, shown when the fuller text opens");
});

test("the tap: the card opens its fuller text, and the door rides the day room's own road", () => {
  assert.match(adapterJs, /chip\.dataset\.dwExpanded = "false";/,
    "the card is born at rest");
  assert.match(adapterJs, /function setChipExpanded\(open\) \{/,
    "the expand is one named state");
  assert.match(adapterJs, /dom\.chip\.dataset\.dwExpanded = state\.chipExpanded \? "true" : "false";/,
    "the state stands on the card for the sheet to read");
  assert.match(adapterJs, /chipMain\.addEventListener\("click", \(event\) => \{\s*if \(event\.target\.closest\("button"\)\) return;\s*setChipExpanded\(!state\.chipExpanded\);/,
    "a tap on the card's face toggles the expand; its buttons keep their own work");
  assert.match(adapterJs, /chipExpand\.setAttribute\("aria-expanded", state\.chipExpanded \? "true" : "false"\);/,
    "the caret speaks its state");
  assert.match(adapterJs, /document\.getElementById\("sphere-day-zoom-panel"\)\?\.scrollIntoView\?\.\(/,
    "the door reaches the day room by the module's own scrollIntoView road");
  assert.match(adapterJs, /if \(state\.chipExpanded\) setChipExpanded\(false\);/,
    "each standing starts at rest — the fuller text never greets the keeper already open");
});

test("all function kept: the writers of the card's words are untouched", () => {
  assert.match(adapterJs, /dom\.chipTitle\.textContent = dayTitle\(state\.view, state\.selection\)/,
    "the day's name still comes from the cursor-fed state alone");
  // Reconciled in the open, Dec 23, 2026 (Aaron's word):
  // the Sphere Cure's Fault 8 (commit 06503adfab, Dec 19,
  // 2026, struck under his Dec 18 protected-release word)
  // seated the keeper's Spark on the day's plinth and made
  // the label totem's words the chip's line — the chip now
  // writes totemLineFor, which IS standingLineFor under the
  // totem's name ("the totem line is the standing line —
  // one voice for the day, never two"). The writer beneath
  // the road is the same writer this pin always held; both
  // halves of the road are pinned now.
  assert.match(adapterJs, /dom\.chipLine\.textContent = totemLineFor\(stage, state\.view \|\| state\.selection, state\.items\.length\)/,
    "the standing line still comes from the stage, by the totem's road");
  assert.match(adapterJs, /function totemLineFor\(stage, view, itemCount\) \{\s*return standingLineFor\(stage, view, itemCount\);/,
    "the totem's line is the standing line — the same writer, one voice");
  assert.match(adapterJs, /backToYear\(\) \{/,
    "back to the year still stands");
  assert.match(adapterCss, /\.sphere-instrument-shell:has\(\.dw-chip\[data-dw-stage="immersive"\]\)/,
    "the label-card retirements still key on the card's stage attribute");
});

test("the stamps: the companion layer carries the remake's cache stamps", () => {
  assert.match(companion, /sphere-day-world-adapter\.css\?v=20261130-daycardsmall/);
  /* JS stamp re-pinned Dec 3, 2026 (Correction Honoured):
   * the adapter's remove and postpone writes gained their
   * correction marks, so its JS loader stamp moved to
   * v=20261203-corrections; the CSS stamp stands. */
  assert.match(companion, /sphere-day-world-adapter\.js\?v=20261203-corrections/);
});

test("the protected stylesheet stands byte-unchanged", () => {
  const bytes = fs.readFileSync(path.join(root, "docs/assets/css/living-time-sphere.css"));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(hash, "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
    "living-time-sphere.css as it stands since the Label Discipline build's named declaration (Dec 3, 2026: the semantic labels' face made solid rgb(5, 12, 20), was rgba(5, 12, 20, .88) — a standing card is opaque, the ghosting Aaron named; the Day-Plus build's live-today card rules stand in the sheet beside it; it follows the Equation build's declaration (the ≤620px Moon-pill ellipsis cap removed, nothing else); any future change must update this hash under its own named declaration; the days-visibility build's named declaration (Dec 6, 2026) appends the wave and enter-fade rules at the sheet's end, no standing rule edited; the Site Successor's named declaration (Dec 25, 2026) adds the clarity §v touch law — the container and its three faces under touch-action: none after the 3D canvas's own rule, the 2D canvas face named for the first time; no standing rule edited");
});
