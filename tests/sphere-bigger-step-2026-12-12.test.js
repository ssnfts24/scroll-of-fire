"use strict";
/*
 * The bigger step — signature pins (Dec 12, 2026).
 *
 * Aaron's word, answering the Hearth round's report (which
 * named these two moves and held them for his word):
 * "Do whatever is best." This change set declares itself by
 * carrying this file, and its declared protected set in
 * tests/homepage-sphere.test.js names exactly the two
 * protected paths it touches:
 *
 *  - docs/assets/js/sphere/living-time-sphere-materials.js —
 *    ONE constant: globeHeight 0.115 → 0.17, the taller pin.
 *    The renderer derives the pin, the collar, and the globe
 *    from that constant alone, so the Hearth's fire ring
 *    (thirteen flames, 0.085 tall, on the plate) stands in
 *    the open band beneath the lifted globe and the centre
 *    reads as one hearth: fire below, the world-ball above
 *    it, nothing hidden.
 *  - docs/living-time-sphere.html — tag sequencing only:
 *    the crossings reckoning and the layered years move from
 *    the boot set to the page's own late set, in their
 *    original order, so the far-view weight arrives after
 *    the first frame and the centre stands dressed first.
 *    No content, control, or module is removed. The
 *    Equation view is the named exception and stays at
 *    boot: its five solids are part of the centre's
 *    standing dress (Aaron, Dec 3, 2026 — the Equation and
 *    the Hearth always visible, never toggled off), so
 *    deferring it would undress the first frame it is this
 *    pass's whole purpose to dress.
 *
 * The pins below hold the new shape:
 *  - the globe rides at the taller pin, and the open band
 *    beneath it is at least a full flame tall (the same
 *    arithmetic the fire guard re-derives in
 *    tests/sphere-hearth-centre.test.js);
 *  - the mount still derives pin, collar, and globe from
 *    the one constant;
 *  - crossings and layered years ride the late set, in
 *    order, and no longer execute with the boot set;
 *  - the Equation view's boot tag stands unchanged;
 *  - the late loader still stands.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};
const page = read("docs/living-time-sphere.html");
const pageAssembled = readPageWithInline("docs/living-time-sphere.html");
const materials = read("docs/assets/js/sphere/living-time-sphere-materials.js");
const hearth = read("docs/assets/js/sphere-hearth-centre.js");
const renderer = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");

test("bigger step: the globe rides the taller pin, a full flame of open air beneath it", () => {
  const radius = Number(/globeRadius:\s*([0-9.]+)/.exec(materials)[1]);
  const height = Number(/globeHeight:\s*([0-9.]+)/.exec(materials)[1]);
  // Reconciled in the open, Dec 23, 2026 (Aaron's word):
  // the Sphere Cure's Fault 1 (commit 06503adfab, Dec 19,
  // 2026, struck under his Dec 18 protected-release word)
  // raised the one constant again — globeHeight 0.17 →
  // 0.185 — so the lifted globe clears the flame ring's
  // reach in projection at low cameras as well as in the
  // open band below it. The band arithmetic is untouched
  // by the raise: 0.185 − 0.08 = 0.105 still stands a
  // full flame tall and more, so the assertion below
  // stands exactly as it stood.
  assert.equal(height, 0.185, "the taller pin stands in the materials, at the cure's raise");
  const cone = /new THREE\.ConeGeometry\(([0-9.]+), ([0-9.]+), 5\)/.exec(hearth);
  assert.ok(cone, "the flame cone stands in the hearth source");
  assert.ok(height - radius >= Number(cone[2]),
    "the open band beneath the globe is at least a full flame tall");
});

test("bigger step: the mount derives pin, collar, and globe from the one constant", () => {
  assert.match(renderer, /A\.globeHeight - A\.globeRadius/,
    "the pin's length derives from globeHeight");
  assert.equal((renderer.match(/position\.y = A\.globeHeight/g) || []).length, 2,
    "the collar and the globe both stand at globeHeight");
});

test("bigger step: crossings and layered years ride the late set, in order", () => {
  const lateTags = [
    ...page.matchAll(/<script data-sphere-late data-src="([^"]+)"><\/script>/g),
  ].map((m) => m[1].split("?")[0]);
  const crossingsAt = lateTags.indexOf("assets/js/sphere-crossings.js");
  const layeredAt = lateTags.indexOf("assets/js/sphere-layered-years.js");
  assert.ok(crossingsAt > -1, "the crossings reckoning stands in the late set");
  assert.ok(layeredAt > crossingsAt, "the layered years ride after the crossings, as ever");
  for (const file of ["assets/js/sphere-crossings.js", "assets/js/sphere-layered-years.js"]) {
    assert.ok(
      !new RegExp(`<script defer src="${file.replace(/\//g, "\\/")}`).test(page),
      `${file} no longer executes with the boot set`
    );
  }
});

test("bigger step: the Equation view stays at boot — the centre's standing dress", () => {
  assert.ok(
    page.includes('<script defer src="assets/js/sphere-equation-view.js?v=20261203-1&iv=20261203-1&sf=20261203-1"></script>'),
    "the Equation view's boot tag stands unchanged (Aaron, Dec 3, 2026: the Equation always visible)"
  );
});

test("bigger step: the late loader still stands at the end of the body", () => {
  assert.ok(pageAssembled.includes('script[data-sphere-late][data-src]'));
  assert.ok(pageAssembled.includes("__sphereLateLoaded"));
});
