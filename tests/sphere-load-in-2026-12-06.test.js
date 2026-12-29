/* Sphere load-in fix (Dec 6, 2026 — Aaron, Dec 5: the Sphere
 * "needs to load in highly professional and wonderfully. It's a
 * bit glitch loading in", and "the moon numbers need fixing
 * also"). Pins the named load-sequence and label/state fixes:
 * the cursor lane, the settled portrait handoff, the plate's
 * sync on lightweight day changes, the settle mark's cursor
 * condition, and the first-paint seats in the entrance block.
 * Presentation and state plumbing only — no geometry, rendering,
 * camera, motion, selection, or label behaviour is touched. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (rel) => fs.readFileSync(path.join(__dirname, "..", rel), "utf8");
// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};


test("the hub plate follows the shown day on the lightweight path", () => {
  const renderer = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
  const start = renderer.indexOf("function updateSelectedState(");
  assert.ok(start >= 0, "updateSelectedState stands in the renderer");
  const body = renderer.slice(start, start + 6000);
  assert.match(body, /_syncArmillaryDressing\(\);/,
    "the lightweight selected-state path syncs the armillary dressing (plate + script band)");
  const sceneStart = renderer.indexOf("function updateScene(");
  assert.ok(sceneStart >= 0, "updateScene stands in the renderer");
  assert.match(renderer.slice(sceneStart, sceneStart + 9000), /_syncArmillaryDressing\(\);/,
    "the full-build path keeps its sync");
});

test("the portrait hands off only once the page has settled", () => {
  const armillary = read("docs/assets/js/sphere-armillary.js");
  const start = armillary.indexOf("function portraitHandoff()");
  assert.ok(start >= 0, "portraitHandoff stands in the armillary layer");
  const body = armillary.slice(start, start + 4000);
  assert.match(body, /classList\.contains\("sphere-settled"\)/,
    "the reveal waits for the settled mark, not the first frame");
  assert.match(body, /frameStood/,
    "a real frame (or the SVG) must still stand beneath the portrait");
  assert.match(body, /classList\.add\("is-managed"\)/,
    "the script marks the portrait managed, standing the CSS failsafe down");
  assert.match(body, /addEventListener\("pointerdown", reveal/,
    "the keeper's first touch releases the portrait at once");
  assert.match(body, /HARD_CAP_MS/,
    "the hard cap release stands");
});

test("the settled mark waits for the temporal cursor", () => {
  const fs_ = read("docs/assets/js/sphere-fullscreen.js");
  assert.match(fs_, /cursorPublished/,
    "the settle probe carries the cursor condition");
  assert.match(fs_, /typeof window\.SOFTemporalCursor !== "undefined"/,
    "the cursor controller's standing global counts as published (it publishes synchronously at execution)");
  assert.match(fs_, /frameStood && moonWritten && legendSeated && cursorPublished/,
    "all four conditions gate the mark together");
});

test("the entrance block seats the stage pieces from the first paint", () => {
  const page = read("docs/living-time-sphere.html");
  assert.ok(page.includes('<style id="sphere-boot-entrance">'), "the entrance block stands in the page");
  const block = page.slice(page.indexOf('<style id="sphere-boot-entrance">'), page.indexOf("</style>", page.indexOf('<style id="sphere-boot-entrance">')));
  assert.match(block, /\.sphere-portrait \{[^}]*position: absolute;/,
    "the portrait stands seated (absolute, inset 0) before its late sheet lands");
  assert.match(block, /\.sphere-luxury-loader \{[^}]*position: absolute;/,
    "the loader is out of flow, so its departure shifts nothing");
  assert.match(block, /\.hearth-centre-controls \{[^}]*position: absolute;/,
    "the Hearth controls appear in their seat whenever the module plants them");
  assert.match(block, /html:not\(\.sphere-settled\) \.sphere-moon-labels/,
    "the Moon label layer waits invisible in its seat until the settled mark");
  assert.match(block, /html:not\(\.sphere-settled\) \.hearth-centre-controls \{ opacity: 0; \}/,
    "the Hearth controls wait with the labels");
  assert.match(block, /sphere-portrait-failsafe/,
    "the portrait can never trap the page if every script dies");
  assert.match(block, /sphere-overlay-failsafe/,
    "the overlays appear regardless at the failsafe mark");
  assert.match(block, /prefers-reduced-motion: reduce/,
    "reduced motion gets the plain reveal");
});

test("the app header reads the Pattern position from the canonical coordinate", () => {
  const shell = read("docs/assets/js/sphere/living-time-sphere-app-shell.js");
  assert.match(shell, /c\.remnant13Moons \|\| c\.adapters\?\.remnant13Moons/,
    "formatCoordinate reads the position from remnant13Moons, where the cursor publishes it");
  assert.match(shell, /remnant\.moonDay \?\? remnant\.day/,
    "the day within the Moon comes from the same canonical place");
  assert.match(shell, /remnant\.patternDay \?\? remnant\.dayOfPatternYear/,
    "the Pattern day comes from the same canonical place");
  assert.match(shell, /SOFTemporalCursor\?\.getCoordinate\?\.\(\)/,
    "a cursor already standing when the shell builds is read once, so the header never waits on a future change");
});

test("the sky line is one element, adopted and re-seated, never twinned", () => {
  const sky = read("docs/assets/js/sphere-sky-phase.js");
  const start = sky.indexOf("function ensureLine()");
  assert.ok(start >= 0, "ensureLine stands in the sky layer");
  const body = sky.slice(start, start + 1600);
  assert.match(body, /document\.querySelector\("\.sphere-sky-phase-line"\)/,
    "a standing line is adopted before any new one is minted");
  assert.match(body, /if \(lineEl\.previousElementSibling !== w\) w\.after\(lineEl\);/,
    "the adopted line is moved home, not replaced");
});

test("the cursor rides its own lane from DOMContentLoaded", () => {
  const page = readPageWithInline("docs/living-time-sphere.html");
  assert.match(page, /const cursorLaneSrcs = \[/, "the lane stands in the boot script");
  const lane = page.slice(page.indexOf("const cursorLaneSrcs = ["), page.indexOf("];", page.indexOf("const cursorLaneSrcs = [")));
  assert.ok(lane.indexOf("temporal-coordinate-engine.js") >= 0 &&
    lane.indexOf("temporal-coordinate-engine.js") < lane.indexOf("temporal-cursor-controller.js"),
    "the engine loads ahead of the controller in the lane");
  assert.match(page, /function loadCursorLane\(\)/, "the lane loader stands");
  assert.match(page, /addEventListener\("DOMContentLoaded", loadCursorLane, \{ once: true \}\)/,
    "the lane starts at DOMContentLoaded, after every defer listener is registered");
});
