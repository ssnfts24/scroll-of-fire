"use strict";

/*
 * Sphere label discipline (Dec 3, 2026 — Aaron's verdict over
 * his own screenshots of the Sphere's day zoom: "There is
 * confliction in the labeling and how the labeling acts is not
 * very good").
 *
 * One law for every label on the stage, pinned here:
 *  - ONE CARD SEAT. Exactly one day card stands at a time:
 *    while the Day World chip stands at a day stage, the label
 *    manager's selected-day card folds by the adapter's fold
 *    road; while the day inspector stands, the chip folds.
 *    Opening one dismisses the other, by the same act, on
 *    every road in.
 *  - CARDS ARE OPAQUE. The chip's face, the inspector's face,
 *    and the semantic labels' face are solid — nothing reads
 *    through a standing card (the old faces ran 0.62–0.97
 *    alpha, which is what ghosted in Aaron's shots).
 *  - THE YIELD. The rim name tags never overlap: in the
 *    renderer's keep-whole pass, a tag whose screen box would
 *    overlap a higher tag's box rests for that frame, in the
 *    stated order, and returns when the view separates them.
 *  - THE RING QUIETS AT THE DAY STOP. Inside the day boundary
 *    the script band dims to a quiet strength; outside, full.
 *
 * Behavioural proof (renders + censuses at 412×892 and tablet
 * width, walking Aaron's tap sequence) lives in the build's
 * checkpoint; these pins hold the laws in the source.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const adapterJs = read("docs/assets/js/sphere-day-world-adapter.js");
const adapterCss = read("docs/assets/css/sphere-day-world-adapter.css");
const sphereCss = read("docs/assets/css/living-time-sphere.css");
const rendererJs = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");

test("cards are opaque: the day chip's face is solid at every width", () => {
  const chipRules = (adapterCss.match(/\.dw-chip\s*\{[^}]*\}/g) || [])
    .filter((rule) => /background:/.test(rule));
  assert.ok(chipRules.length >= 2, "the chip's faces stand (base + phone width)");
  for (const rule of chipRules) {
    assert.match(rule, /background:\s*rgb\(12, 8, 5\)/, "the chip face is solid");
    assert.doesNotMatch(rule, /background:\s*rgba\(12, 8, 5, 0\./, "no translucent chip face");
  }
  assert.doesNotMatch(adapterCss, /\.dw-chip\s*\{[^}]*background:\s*rgba\(12, 8, 5, 0\./,
    "no chip rule anywhere keeps a translucent face");
});

test("cards are opaque: the inspector and the semantic labels are solid", () => {
  assert.doesNotMatch(adapterCss, /background:\s*rgba\(16, 11, 6, 0\./,
    "no translucent inspector face");
  const labelRule = sphereCss.match(/\.sphere-semantic-label\s*\{[^}]*\}/);
  assert.ok(labelRule, "the semantic label rule stands");
  assert.match(labelRule[0], /background:\s*rgb\(5, 12, 20\)/, "the label face is solid");
  assert.doesNotMatch(labelRule[0], /background:\s*rgba\(5, 12, 20, \./);
});

test("one card seat: the fold composes the strata rule and the selected-day rule", () => {
  assert.match(adapterJs, /function writeFoldStyle\(dom\)/);
  assert.match(adapterJs, /state\.foldedStrata/);
  assert.match(adapterJs, /state\.foldSelectedDayCard/);
  assert.match(adapterJs,
    /\.sphere-semantic-label\[data-semantic-id="selected-day"\]\{display:none!important\}/);
  assert.match(adapterJs,
    /\.sphere-semantic-label\[data-semantic-id="strata-year-\$\{state\.foldedStrata\.year\}"\]\{display:none!important\}/);
  // The seat is taken inside foldDayPresentation, which every
  // road into the standing chip runs through updateChip.
  const fold = adapterJs.match(/function foldDayPresentation\(dom\) \{[\s\S]*?\n  \}/);
  assert.ok(fold, "foldDayPresentation stands");
  assert.match(fold[0], /state\.foldSelectedDayCard = true/);
  // The strata fold's own releases never drop the seat rule.
  assert.match(adapterJs, /function clearStrataOnly\(dom\)/);
});

test("one card seat: the inspector folds the chip, and closing restores it", () => {
  assert.match(adapterJs, /function showInspector\(dom\)/);
  const openers = adapterJs.match(/showInspector\(dom\);/g) || [];
  // Sphere cure (Dec 18, 2026 — Fault 8): the count rose 3 -> 5
  // because the day world gained openers the cure seated there —
  // the keeper's Spark (openSparkInspector) and the merged
  // view's read-only record road — and every one of them still
  // goes through the one seat, which is the law this pin keeps.
  assert.equal(openers.length, 5, "every inspector opener goes through the seat");
  const closer = adapterJs.match(/function closeInspector\(\) \{[\s\S]*?\n  \}/);
  assert.ok(closer, "closeInspector stands");
  assert.match(closer[0], /state\.chipFoldedForInspector/);
  assert.match(closer[0], /updateChip\(\)/);
  // A chip update while the inspector stands never re-seats it.
  assert.match(adapterJs, /state\.inspector\.mode !== "closed"/);
});

test("the yield: the rim name tags rest rather than overlap, in the stated order", () => {
  const order = rendererJs.match(/ARMILLARY_TAG_YIELD_ORDER = Object\.freeze\(\[([\s\S]*?)\]\)/);
  assert.ok(order, "the yield order stands");
  assert.deepEqual(
    [...order[1].matchAll(/"([a-zA-Z]+)"/g)].map((m) => m[1]),
    ["yearGate", "passage", "equinox", "decemberSolstice", "juneSolstice", "septemberEquinox"]
  );
  // Rested only on overlap, re-raised at the head of every pass.
  assert.match(rendererJs, /armillaryYieldRested = true/);
  assert.match(rendererJs, /armillaryYieldRested\) \{\s*\n\s*sprite\.userData\.armillaryYieldRested = false;\s*\n\s*sprite\.visible = true;/);
  assert.match(rendererJs, /entry\.sprite\.visible = false/);
});

test("the ring quiets at the day stop: the script band dims inside the day boundary", () => {
  assert.match(rendererJs, /ARMILLARY_SCRIPT_QUIET_DIST = 2\.35/);
  const quiet = rendererJs.match(/function _applyArmillaryScriptBandQuiet\(\) \{[\s\S]*?\n  \}/);
  assert.ok(quiet, "the band quiet stands");
  assert.match(quiet[0], /m\.opacity = 0\.32/);
  assert.match(quiet[0], /m\.emissiveIntensity = 0\.08/);
  assert.match(quiet[0], /m\.emissiveIntensity = 0\.42/);
  // It rides the frame path beside the keep-whole pass.
  assert.match(rendererJs, /_keepArmillaryNameTagsWhole\(\);\s*\n\s*_applyArmillaryScriptBandQuiet\(\);/);
});
