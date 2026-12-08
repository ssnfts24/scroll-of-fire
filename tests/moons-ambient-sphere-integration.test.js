const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "docs/moons.html"), "utf8");

/* The Dec 6, 2026 redo retired the ambient Sphere card from the
   13 Moons page whole: the page teaches the year, and the Sphere is
   reached by its door, standing on its own page as the one
   instrument. These pins hold the retirement: no Sphere stack of
   any kind is parsed or mounted on the Moons page. The earlier
   pins (one canonical ambient mount, selection synchronization,
   boundary preservation through the card) described machinery that
   no longer stands here; the Sphere page's own tests hold the
   instrument itself. */

test("Moons carries no ambient Sphere mount (retired by the redo)", () => {
  const matches = HTML.match(/runtimeProfile:\s*"ambient"/g) || [];
  assert.equal(matches.length, 0, "no ambient mount stands on the page");
  assert.doesNotMatch(HTML, /moons-sphere-today-card/);
  assert.doesNotMatch(HTML, /moons-sphere-today-preview/);
  assert.doesNotMatch(HTML, /living-time-sphere\.css/);
});

test("Moons parses no Sphere stack at all", () => {
  assert.doesNotMatch(HTML, /assets\/js\/sphere\//);
  assert.doesNotMatch(HTML, /LivingTimeSphere/);
  assert.doesNotMatch(HTML, /function initTodaySphereCard\(\)/);
});

test("retired compact Sphere is absent from Moons Today panel", () => {
  assert.doesNotMatch(
    HTML,
    /id="sphereCompactCard"/
  );

  assert.doesNotMatch(
    HTML,
    /id="sphere-compact-preview"/
  );

  assert.doesNotMatch(
    HTML,
    /function initCompactSphere\(\)/
  );

  assert.doesNotMatch(
    HTML,
    /LivingTimeSphereRendererSvg\.renderInto/
  );
});

test("the Sphere is reached by its door, standing at today", () => {
  assert.match(HTML, /href="living-time-sphere\.html\?marker=today"/);
});
