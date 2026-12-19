"use strict";

/*
 * Sphere labels, second law: proximity and portrayal (Dec 5,
 * 2026 — Aaron, over his phone screenshot of the Sphere in
 * Discord: "The labels need to show when I get closer to
 * where they are from and it needs to be more understood and
 * made visible what they are portraying. Make them all make
 * sense. And I think details are what matters here.").
 *
 * The laws this build settles, pinned here:
 *  - PROXIMITY. A geometry or Equation plate stands only
 *    when the keeper is close enough to the thing it names
 *    for that thing to actually be read: the camera's
 *    distance inside the form's reveal band, the camera
 *    within revealDist of the form's anchor, and the form's
 *    own projected size over its floor. If the form is too
 *    small to read, its label waits, whatever the cap
 *    allows. The Stars are the one far-band form.
 *  - NEAREST FIRST. The geometry cap is filled in approach
 *    order (the keeper's distance to each form), not by
 *    spread from the stage's centre.
 *  - PORTRAYAL. A plate seats only within 190px of its
 *    form's anchor; the corner seats the overhaul added are
 *    withdrawn in both passes — a plate exiled to a corner
 *    is not visibly tied to its thing.
 *  - SENSE. Eight explainer texts rewritten to plain sense
 *    (the audit's old -> new list, in the build's
 *    checkpoint); both source tables carry them, so plates,
 *    panels and semantic details speak the new words at
 *    once.
 *  - DETAILS. Bare day numerals are word-obstacles in both
 *    passes: they may share a plate's corner, never its
 *    words. The Return Path chip (.sphere-moon-pill) stands
 *    in the Equation pass's obstacle selector, where it was
 *    missing. The weather/framing line fits whole at phone
 *    width in every mode, its anchor line standing under
 *    the standing line.
 *  - UNREPEALED. The stated step-downs (Years view, travel,
 *    the Hearth visit, the deep inside), the shared ground,
 *    plates-over-discs 0, the swell constants and the 0.8
 *    pitch fraction — pinned by the overhaul's suite, still
 *    standing.
 *
 * Behavioural proof (the proximity series at 375px and
 * 960px: far / mid / near in Today, one Orrery stop, a
 * Discord-mode stop) lives in the build's checkpoint:
 * your_files/sphere-labels-proximity-checkpoint-2026-12-05.md
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const core = require(path.join(ROOT, "docs/assets/js/sphere-geometry.js"));

const geometryJs = read("docs/assets/js/sphere-geometry.js");
const equationJs = read("docs/assets/js/sphere-equation-view.js");
const weatherCss = read("docs/assets/css/sphere-weather.css");

test("sense audit: the eight rewritten texts stand in the two tables", () => {
  const byId = Object.fromEntries(core.FORMS.map((f) => [f.id, f]));
  assert.equal(byId.cage.job, "the Sphere's own skeleton; you cross its bars on the way inside");
  assert.equal(byId.planets.job, "one ring for each planet's orbit, tilted at its true angle; the planets ride their own roads");
  assert.equal(byId["sun-road"].job, "the flat road the sun and the planets travel");
  assert.equal(
    core.planetRoadLine(core.PLANETS[0]).job,
    "the road Mercury rides, tilted 7.0° to the sun's road",
  );
  // The texts that already made plain sense stand untouched.
  assert.equal(byId["moon-road"].job, "tilted 5.1° to the sun's road; the Moon rides it");
  assert.equal(byId.equator.job, "the Earth's own flat, tilted 23.4°; the tilt is what makes the seasons");
  assert.equal(byId.horizon.job, "the flat of the land; what stands above it is in the sky");
  assert.equal(byId.stars.job, "the bright stars at their real places");
  // The stars panel line lost its catalog jargon.
  // Detailing re-pin (Dec 6, 2026): plain words first — the
  // brightness is said in words a visitor already knows, and
  // the magnitude stands after it, explained by them.
  assert.match(geometryJs, /of them stand here, every one bright enough to see with the naked eye on a clear night \(magnitude 2\.9 or brighter\)/);
  assert.ok(!geometryJs.includes("epoch 2016.5), <span"), "the panel line carries no epoch jargon");
  // The Equation's three.
  assert.match(equationJs, /job: "the aim you set for the rest"/);
  assert.match(equationJs, /job: "how everything moves"/);
  assert.match(equationJs, /job: "the power the five factors are raised to"/);
  // And the old wordings are gone from the tables.
  for (const old of [
    "its bars are the door between outside and in",
    "each planet's orbit, tilted true",
    "the flat the sun and the planets travel",
    "what you aim it at",
    "the power the five are raised to",
  ]) {
    assert.ok(!geometryJs.includes(old) && !equationJs.includes(old), `old wording gone: ${old}`);
  }
});

test("proximity: the reveal table stands as designed", () => {
  const r = core.PLATE_REVEAL;
  assert.equal(r.cage.maxDist, 3.2);
  assert.equal(r.cage.minRadiusPx, 90);
  for (const id of ["planets", "moon-road", "sun-road", "equator"]) {
    assert.equal(r[id].maxDist, 3.4, id);
    assert.equal(r[id].revealDist, 2.4, id);
    assert.equal(r[id].minExtentPx, 120, id);
  }
  assert.equal(r.horizon.maxDist, 3.4);
  assert.equal(r.horizon.revealDist, 2.6);
  assert.equal(r.horizon.minExtentPx, 140);
  // The Stars are the one far-band form.
  assert.equal(r.stars.minDist, 3.4);
  assert.equal(r.stars.maxDist, undefined);
});

test("proximity: a ring's extent falls as it turns edge-on", () => {
  const faceOn = [];
  const edgeOn = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    faceOn.push({ x: 100 * Math.cos(a), y: 100 * Math.sin(a) });
    edgeOn.push({ x: 100 * Math.cos(a), y: 2 * Math.sin(a) });
  }
  assert.ok(Math.abs(core.ringExtentPx(faceOn) - 200) < 1, "face-on reads its diameter");
  assert.ok(core.ringExtentPx(edgeOn) < 30, "edge-on collapses: the ring cannot be read");
  assert.equal(core.ringExtentPx([]), 0);
});

test("portrayal: the tie is a gap of at most 190px from the anchor", () => {
  assert.equal(core.PLATE_TIE_PX, 190);
  const box = { x: 100, y: 100, w: 50, h: 30 };
  assert.equal(core.boxGapPx(120, 110, box), 0, "a point inside the box has no gap");
  assert.equal(core.boxGapPx(100 + 50 + 190, 110, box), 190, "the tie's edge itself");
  assert.ok(core.boxGapPx(100 + 50 + 191, 110, box) > 190, "one pixel past the tie is past it");
  // Both passes seat through the tie, and neither offers a corner.
  assert.match(geometryJs, /boxGapPx\(px, py, box\) > PLATE_TIE_PX/);
  assert.match(equationJs, /const PLATE_TIE_PX = 190;/);
  assert.match(equationJs, /tieClear\(anchor, c\.x, c\.y, plate\.w, plate\.h\)/);
});

test("proximity: the cap fills nearest-first by approach, not by spread", () => {
  assert.match(geometryJs, /seats\.sort\(\(a, b\) => a\.distToCam - b\.distToCam\)/);
  assert.ok(!geometryJs.includes("a.spread - b.spread"), "the centre-spread order is gone");
});

test("proximity: the Equation's band and solid floor stand", () => {
  // Sphere cure (Dec 18, 2026 — Fault 5): the reveal band was
  // widened on Aaron's protected-release word, so the crown's
  // names stand at resting distance and through near: the
  // band's far edge 3.2 -> 4.6 and the solid floor 14 -> 10.
  // The gate's shape — a band edge and a solid floor, both
  // enforced — stands exactly as pinned before.
  assert.match(equationJs, /const PLATE_MAX_DIST = 4\.6;/);
  assert.match(equationJs, /const PLATE_MIN_SOLID_PX = 10;/);
  assert.match(equationJs, /dist > PLATE_MAX_DIST/);
  assert.match(equationJs, /solidPx < PLATE_MIN_SOLID_PX/);
});

test("details: numerals are word-obstacles in both passes", () => {
  // Geometry: dot-form numerals are swept into the words ground.
  assert.match(geometryJs, /wordGround\(el\)/);
  assert.match(geometryJs, /\.sphere-semantic-label\.is-dot/);
  assert.match(geometryJs, /plateBoxClear\(wb, wordBlocked\)/);
  // Equation: numerals leave the exemption and join the words ground.
  assert.match(equationJs, /wordObstacles\.push\(box\)/);
  assert.match(equationJs, /wx < o\.x \+ o\.w && wx \+ words\.w > o\.x/);
  assert.ok(
    !equationJs.includes('if (kind === "pattern-day-number" || kind === "intercalary-day-number") continue;'),
    "the blanket numeral exemption is gone",
  );
});

test("details: the Return Path chip stands in the Equation pass's ground", () => {
  assert.match(equationJs, /\.sphere-sky-phase-line, \.sphere-moon-pill, \.sphere-play-bar/);
  // And it already stood in the geometry pass's ground.
  assert.match(geometryJs, /blockedGround\(document\.querySelector\("\.sphere-moon-pill"\)\)/);
});

test("details: the weather line fits whole at phone width in every mode", () => {
  const phone = weatherCss.slice(weatherCss.indexOf("@media (max-width: 700px)"));
  assert.match(phone, /\.sphere-weather-legend \{\s*max-width: 100%;\s*box-sizing: border-box;\s*overflow-wrap: break-word;/);
  assert.match(phone, /\.sphere-weather-anchor \{\s*display: block;/);
});
