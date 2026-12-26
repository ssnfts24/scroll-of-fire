"use strict";

// The pair-hide settle repair (Nov 30, 2026 — the named
// follow-up from the PR #434 fold-in record,
// your_files/pr434-foldin-2026-11-30.md).
//
// The fold-in of the labeling pass into PR #434 left exactly
// one red census cell: at 390×844 in the yearRotated state,
// Moon 8's marker stood 240px² under Moon 9's pill, reproduced
// 3/3 on the combined tree, while the labeling branch alone
// read zero in every state with byte-identical label code.
//
// The diagnosis (instrumented lab run; the record stands in
// your_files/sphere-pairhide-settle-2026-11-30.md): the guard
// ran, on settle frames and in motion, but judged the pair
// from stale geometry. The Nov 22, 2026 repair pass "Moon
// pills stand clear of the plates" runs near the end of the
// layout pass — AFTER the Moon tracking registrations — and
// when it shifts a pill clear of a plate it writes the pill's
// style and its placed rect, but the already-registered track
// entry kept the anchor offsets (cox/coy) of the pre-shift
// rect. Every later guard decision for that pill was made
// from its phantom seat: at the combined tree's resting
// angle the pass shifted Moon 9's pill one 12px step, the
// guard's anti-plate shift then set the pill down on Moon 8's
// marker in true geometry while the guard's own pair math
// read the pair as clear (oy −0.9), and the pair-hide —
// bounded to the track loop until the next layout pass —
// could never answer a pair it could not see.
//
// The repair is the least change that makes the pair-hide
// answer on settle frames: when the pill-protection pass
// moves a pill, it refreshes the registered track entry's
// anchor offsets from the moved rect — the same truth it
// already writes into the rect, the style and
// selectedTarget. With the guard's geometry true, the
// existing settle-frame full guard and its pair-hide judge
// the pair where the pill actually stands, and a marker
// never rests under a pill. No new pass; no geometry,
// camera, motion, selection or calendar change; no record
// code touched. The behavioural proof (the labeling census,
// zero in every cell at 360×800 / 390×844 / 412×915 across
// year, rotated, day-card-open and Moon states, with the
// rotated state at 390×844 green in three repeated runs)
// stands in your_files/sphere-pairhide-settle-2026-11-30.md.
//
// This suite fences the repair's shape in the source. It is
// the signature file of this follow-up's R1.7 guard
// declaration in tests/homepage-sphere.test.js.

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

const MANAGER = "docs/assets/js/sphere/living-time-sphere-label-manager.js";

test("the pill-protection pass refreshes the track entry's offsets when it moves a pill", () => {
  const code = read(MANAGER);
  const protectionHead = code.indexOf("Moon pills stand clear of the");
  assert.ok(protectionHead >= 0, "the pill-protection pass stands in the manager");
  const refreshX = code.indexOf(
    "placed.trackEntry.cox = (px + pw / 2) - placed.anchorX;",
    protectionHead
  );
  const refreshY = code.indexOf(
    "placed.trackEntry.coy = (py + ph / 2) - placed.anchorY;",
    protectionHead
  );
  assert.ok(refreshX > protectionHead, "a moved pill's track entry regains its true centre offset (x) from the moved rect");
  assert.ok(refreshY > protectionHead, "a moved pill's track entry regains its true centre offset (y) from the moved rect");
  assert.ok(
    code.includes("if (placed.trackEntry) {"),
    "the refresh answers only where this pass registered the pill"
  );
});

test("the pair-hide keeps its bounds: never the selected Moon's, never under an explicit always", () => {
  const code = read(MANAGER);
  assert.ok(code.includes("victim.guardHidden = true;"), "the pair-hide still hides the pair's lower-standing member");
  assert.ok(code.includes('if (victim && !victim.selected) {'), "the selected Moon's name never hides");
  assert.ok(
    code.includes('const keeperMode =\n                  globalThis.LivingTimeSphereOptions?.get?.()?.labelMode;'),
    "the pair-hide still reads the keeper's label mode"
  );
  assert.ok(code.includes('if (keeperMode !== "always") {'), "a keeper's explicit always still keeps every name");
});

test("the settle frame still runs the full unbudgeted guard", () => {
  const code = read(MANAGER);
  assert.ok(code.includes("const fullGuard = cameraSettled;"), "a settled camera runs the full guard before the loop may sleep");
  assert.ok(
    code.includes("if (cameraSettled && _guardCycleDone) {"),
    "the loop sleeps only when the settled state is the guard's own computed state"
  );
});

test("the protected stylesheet is byte-unchanged by this follow-up", () => {
  const bytes = fs.readFileSync(path.join(root, "docs/assets/css/living-time-sphere.css"));
  const hash = crypto.createHash("sha256").update(bytes).digest("hex");
  assert.equal(
    hash,
    "7629c4fa8b25dbd31a618d9673bb4ace820f11f580d7405cf0dd13954802c327",
    "living-time-sphere.css as it stands since the Label Discipline build's named declaration (Dec 3, 2026: the semantic labels' face made solid rgb(5, 12, 20), was rgba(5, 12, 20, .88) — a standing card is opaque, the ghosting Aaron named; the Day-Plus build's live-today card rules stand in the sheet beside it; it follows the Equation build's declaration (the ≤620px Moon-pill ellipsis cap removed, nothing else); any future change must update this hash under its own named declaration; the days-visibility build's named declaration (Dec 6, 2026) appends the wave and enter-fade rules at the sheet's end, no standing rule edited; the Site Successor's named declaration (Dec 25, 2026) adds the clarity §v touch law — the container and its three faces under touch-action: none after the 3D canvas's own rule, the 2D canvas face named for the first time; no standing rule edited"
  );
});
