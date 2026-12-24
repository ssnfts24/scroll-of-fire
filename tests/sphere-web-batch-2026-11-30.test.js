"use strict";

/*
 * The batched web Sphere PR (Nov 30, 2026) — three named items,
 * taken under Aaron's Nov 30, 2026 delegation ("Keep working on
 * everything until it's done. Make any decisions needed") and the
 * Nov 25, 2026 R1.7 improvement release. This file is the change
 * set's signature: it pins the shape of all three items and, just
 * as hard, the things that must not move. The PR stops at open,
 * fully proven, as a named protected release — the guard
 * declaration in tests/homepage-sphere.test.js is added at
 * landing, on Aaron's tap, as its receipt (the standing pattern).
 *
 *   1. The hidden-plate fix. The calendar-face stylesheet rule
 *      (living-time-sphere.css, B7.15) sets display:grid
 *      !important on every day plate, silently defeating every
 *      plain inline display:none the label manager writes —
 *      "hidden" plates kept rendering frozen (proven on the web
 *      by computed-style census: after drags, 52 of 64 plates
 *      carried the hide intent and all 52 still stood). The fix
 *      is contained to the rule's immediate call sites: the
 *      label manager's hide/show writes route through _hideEl /
 *      _showEl, which carry the important priority — the app
 *      copy's proven Phase 3.3 fix, ported exactly. The
 *      stylesheet rule itself is unchanged.
 *   2. The Phase 3.1 label cadence, landed on the site. While
 *      the camera moves, the correction passes (nearest-
 *      neighbour shrink + pill guard, with the natural-width
 *      measurements inside them) run every third frame; settle
 *      frames run the full unbudgeted guard exactly as before.
 *      Phase 3.2's advances and Phase 3.3's strict discipline
 *      and settle demotion are NOT in this change set, and these
 *      tests pin their absence.
 *   3. The shell seat rule. One collection rule in the rebuild
 *      shell seats the four pieces PR #423 stopped on — the
 *      title band above the stage, the mode dock and the
 *      "Go to" dock in one stage dock under the stage, and the
 *      Day Desk's room first in the sidebar — in the stage
 *      column the armillary frame leaves standing; the
 *      armillary sweep spares the two new column seats by
 *      class, on the dw-door-row precedent (Nov 27, 2026).
 *      In THIS change set the band and the desk landed and the
 *      two docks' move stopped on measured evidence (see the
 *      item-3 tests as they stood); the Sphere betterment
 *      batch (Nov 30, 2026, Aaron's "Do all of that") completed
 *      the rule as the joint change with the app shell the
 *      stop named, and the item-3 tests below now pin the
 *      completed seats, with the reason recorded there.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const labels = read("docs/assets/js/sphere/living-time-sphere-label-manager.js");
const rebuild = read("docs/assets/js/sphere-rebuild.js");
const armillary = read("docs/assets/js/sphere-armillary.js");
const rebuildCss = read("docs/assets/css/sphere-rebuild.css");
const sphereCss = read("docs/assets/css/living-time-sphere.css");
const page = read("docs/living-time-sphere.html");

// ── Item 1: the hidden-plate fix ────────────────────────────────

test("batch item 1: hide/show carries the important priority", () => {
  assert.match(labels, /function _hideEl\(el\) \{\s*if \(el\) el\.style\.setProperty\("display", "none", "important"\);\s*\}/);
  assert.match(labels, /function _showEl\(el\) \{\s*if \(el\) el\.style\.removeProperty\("display"\);\s*\}/);
});

test("batch item 1: no plain inline display write remains in the label manager", () => {
  const writes = labels.match(/\.style\.display\s*=[^=]/g) || [];
  assert.deepEqual(writes, [], `plain display writes remain: ${writes.length}`);
  // The reads are untouched — the inline value is still "none".
  assert.ok(labels.includes('entry.el.style.display === "none"'), "the display reads stand");
});

test("batch item 1: the calendar-face stylesheet rule itself is unchanged", () => {
  const rule = /\.sphere-semantic-label\[data-semantic-kind="pattern-day-number"\]\[data-calendar-face="true"\] \{\n  pointer-events: auto !important;\n  cursor: pointer;\n  touch-action: manipulation;\n  z-index: 8;\n  min-width: 1\.15rem !important;\n  min-height: 1\.15rem !important;\n  display: grid !important;/;
  assert.match(sphereCss, rule, "the B7.15 rule stands exactly as it stood");
});

// ── Item 2: the Phase 3.1 label cadence ─────────────────────────

test("batch item 2: the cadence gates both correction passes together", () => {
  assert.match(labels, /let _motionGuardTick = 0;/);
  // Reconciled in the open, Dec 23, 2026 (Aaron's word):
  // the Sphere Cure's Fault 3 (commit 06503adfab, Dec 19,
  // 2026, struck under his Dec 18 protected-release word)
  // made the motion cadence governor-scaled — every sixth
  // frame unscaled, stretched by the quality governor's
  // label-loop scale while a device struggles (0.5 →
  // every twelfth frame, 0.25 → every twenty-fourth, cap
  // 24) — so the fixed every-third pin is now the cure's
  // shape: the interval is derived, not a bare 3. Settle
  // frames still run the full unbudgeted guard, exactly
  // as the settle-truth pin below holds.
  assert.match(labels, /LivingTimeSphereQualityGovernor\s*\?\.\s*labelLoopScale\s*\?\.\s*\(\)/);
  assert.match(labels, /const _guardInterval = \(\s*Number\.isFinite\(_labelLoopScale\)\s*&& _labelLoopScale > 0\s*&& _labelLoopScale < 1\s*\)\s*\? Math\.min\(24, Math\.round\(6 \/ _labelLoopScale\)\)\s*: 6;/);
  assert.match(labels, /const guardRuns = fullGuard \|\| \(_motionGuardTick\+\+ % _guardInterval === 0\);/);
  assert.match(labels, /if \(guardRuns\) \{\n        for \(const entry of plateEntries\)/);
  assert.match(labels, /if \(guardRuns && pillEntries\.length && plateEntries\.length\) \{/);
});

test("batch item 2: the cadence hold branch keeps held shifts, cycle open", () => {
  assert.match(labels, /\} else if \(guardRuns\) \{/);
  assert.match(labels, /pill\.dx = \(pill\.dx \|\| 0\) \+ \(pill\.guardShiftX \|\| 0\);/);
  assert.match(labels, /pill\.dy = \(pill\.dy \|\| 0\) \+ \(pill\.guardShiftY \|\| 0\);/);
});

test("batch item 2: settle truth is untouched — the site's own fullGuard keying stands", () => {
  assert.match(labels, /const fullGuard = cameraSettled;/);
  assert.ok(!labels.includes("cameraStill"), "Phase 3.2's settle re-keying was not ported");
});

test("batch item 2: the later app advances are NOT in this change set", () => {
  assert.ok(!labels.includes("moonPillPresentation"), "Phase 3.2 Moon label scheme not ported");
  assert.ok(!labels.includes("demoted"), "Phase 3.3 settle demotion not ported");
  assert.ok(!labels.includes("lpLabelScheme"), "Phase 3.2 label-scheme mark not ported");
  assert.ok(!labels.includes("const disciplineActive = true;"), "Phase 3.2 discipline-in-every-band not ported");
  assert.match(labels, /if \(distance >= 2\) return weekAnchor;/, "the standing discipline text stands");
});

// ── Item 3: the shell seat rule ─────────────────────────────────

test("batch item 3: the rebuild shell seats the title band above the stage", () => {
  assert.match(rebuild, /titleBand\.className = "sphere-title-band";/);
  assert.match(rebuild, /main\.insertBefore\(titleBand, wrapper\);/);
  assert.match(rebuild, /if \(heroTitle\) titleBand\.appendChild\(heroTitle\);/);
});

test("batch item 3: the mode dock and the Go to dock stand in the stage dock (betterment completion)", () => {
  // The measured stop stood here first (PR #429): a collected
  // dock in sheet dress measured 765px and the stage fell to
  // zero, and the seats were load-bearing for the app shell.
  // The Sphere betterment batch (Nov 30, 2026) completed the
  // move as the joint change the stop named — the two pieces
  // in dock dress in one slim stage dock under the stage, the
  // app shell adopting the seat (no quick-nav relocation; the
  // whole dock adopted into the Day sheet in app mode) — so
  // this pin now holds the NEW seats, and the stop's reason
  // stands recorded in sphere-rebuild.js at the seat rule.
  assert.match(rebuild, /stageDock\.className = "sphere-stage-dock";/);
  assert.match(rebuild, /if \(modeControls\) modeSeat\.appendChild\(modeControls\);/);
  assert.match(rebuild, /if \(modeSummary\) modeSeat\.appendChild\(modeSummary\);/);
  assert.match(rebuild, /if \(quickNav\) stageDock\.appendChild\(quickNav\);/);
  assert.match(rebuild, /if \(stageDock\.children\.length\) caption\.before\(stageDock\);/);
  assert.match(rebuildCss, /\.sphere-stage-dock \{/);
});

test("batch item 3: the nav room's collection stands, minus the quick-nav's new seat", () => {
  const navRoomBlock = rebuild.slice(rebuild.indexOf("sphere-rebuild-nav-room"), rebuild.indexOf("takeCoordinateRoot"));
  for (const sel of [".sphere-year-navigator", ".sphere-location-season-strip", ".sphere-view-tools", ".sphere-everyday-toolbar", ".sphere-schedule-navigator", ".sphere-data-safety", ".sphere-environment-bridge", ".sphere-camera-controls"]) {
    assert.ok(navRoomBlock.includes(`"${sel}"`), `nav room still collects ${sel}`);
  }
  assert.ok(!navRoomBlock.includes(`".sphere-quick-nav"`), "the quick-nav stands in the stage dock now, not the nav room");
});

test("batch item 3: the Day Desk's room takes the first seat in the sidebar", () => {
  assert.match(rebuild, /#sphere-day-desk-heading", sidebar\)\?\.closest\("\.sphere-sidebar-section"\)/);
  assert.match(rebuild, /sidebar\.insertBefore\(deskRoom, sidebar\.firstChild\);/);
});

test("batch item 3: the armillary sweep spares the title band's seat and the stage dock's", () => {
  assert.ok(armillary.includes('el.classList.contains("sphere-title-band")'), "the band is spared");
  assert.ok(armillary.includes('el.classList.contains("sphere-stage-dock")'), "the stage dock is spared (betterment completion)");
});

test("batch item 3: the band is dressed in the rebuild sheet, and rests in the app shell", () => {
  assert.match(rebuildCss, /\.sphere-title-band \{/);
  assert.match(rebuildCss, /body\.sphere-app \.sphere-title-band \{\n  display: none;\n\}/);
});

test("batch: the changed assets carry the batch version mark on the page", () => {
  assert.ok(page.includes("sphere-rebuild.css?v=20261130-1-webbatch"), "rebuild css version");
  assert.ok(page.includes("sphere-rebuild.js?v=20261130-1-webbatch"), "rebuild js version");
  assert.ok(page.includes("wb=20261130-webbatch"), "the batch mark rides the manager and armillary loads");
});
