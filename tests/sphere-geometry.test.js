/* The Sphere's working geometry (Dec 3, 2026 — Aaron: "more
 * geometry around the Sphere... But with real functions"; "Add
 * all of them"). The signature suite for the build: it pins the
 * cage's agreement with the hearth room's own numbers, the
 * planets' roads against Schlyter's elements (the same table
 * the planetary positions module computes from), the Moon's
 * road against the sky engine's elements, the equator's
 * crossings and height, the stars against the real catalog,
 * and the page's two loader lines. The fence declaration for
 * the page lives in tests/homepage-sphere.test.js under this
 * suite's name. */
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const core = require(path.join(ROOT, "docs/assets/js/sphere-geometry.js"));
const moduleSource = fs.readFileSync(
  path.join(ROOT, "docs/assets/js/sphere-geometry.js"),
  "utf8",
);
const hearthSource = fs.readFileSync(
  path.join(ROOT, "docs/assets/js/sphere-hearth-centre.js"),
  "utf8",
);
const positionsSource = fs.readFileSync(
  path.join(
    ROOT,
    "docs/assets/js/sphere/living-time-sphere-planetary-positions.js",
  ),
  "utf8",
);
const pageSource = fs.readFileSync(
  path.join(ROOT, "docs/living-time-sphere.html"),
  "utf8",
);

function loadCatalog() {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(
    fs.readFileSync(
      path.join(ROOT, "docs/assets/js/astronomy/bright-stars.js"),
      "utf8",
    ),
    sandbox,
  );
  return sandbox.CodexBrightStars.stars;
}

const DAY = new Date("2026-12-03T00:00:00Z");
const RAIL = core.railRadius(0.7);

test("the forms stand with their jobs in one line each", () => {
  assert.deepEqual(
    core.FORMS.map((form) => form.id),
    ["cage", "planets", "moon-road", "sun-road", "equator", "horizon", "stars"],
  );
  for (const form of core.FORMS) {
    assert.ok(form.name.length > 0, `${form.id} is named`);
    assert.ok(form.job.length > 0, `${form.id} carries its job`);
    assert.ok(!form.job.includes("\n"), `${form.id} job is one line`);
    assert.ok(!form.job.includes("—"), `${form.id} job carries no em dash`);
  }
  assert.equal(core.FORMS[0].name, "The Cage");
  assert.equal(core.FORMS[4].name, "The Equator");
});

test("the cage is the hearth room's own skeleton, completed", () => {
  assert.equal(core.CAGE_RADIUS, 0.585);
  assert.equal(core.CAGE_TUBE, 0.0035);
  assert.equal(core.CAGE_MERIDIANS, 10);
  // The room still stands on the same numbers: the agreement
  // is two-sided, and this test speaks if either side moves.
  assert.match(hearthSource, /TorusGeometry\(0\.585, 0\.0035, 6, 40, Math\.PI\)/);
  assert.match(hearthSource, /\[\[0\.502, 0\.30\], \[0\.334, 0\.48\]\]/);
  // The room's two latitude rings are the cage's, identically.
  assert.ok(Math.abs(core.cageLatitudeRadius(0.3) - 0.502) < 0.001);
  assert.ok(Math.abs(core.cageLatitudeRadius(0.48) - 0.334) < 0.001);
  // The cage's five latitudes: the room's two, the equator, and
  // the two mirrored below, each on the same sphere.
  assert.deepEqual(core.CAGE_LATITUDE_Y, [0.48, 0.3, 0, -0.3, -0.48]);
  for (const y of core.CAGE_LATITUDE_Y) {
    const r = core.cageLatitudeRadius(y);
    assert.ok(Math.abs(r * r + y * y - 0.585 * 0.585) < 1e-9);
  }
  assert.equal(core.cageLatitudeRadius(0), 0.585);
  // Ten meridian planes, the room's own spacing.
  assert.equal(core.cageMeridianAngle(0), 0);
  assert.ok(Math.abs(core.cageMeridianAngle(5) - Math.PI / 2) < 1e-12);
  assert.ok(Math.abs(core.cageMeridianAngle(10) - Math.PI) < 1e-12);
});

test("the roads stand at the renderer's own rail radius", () => {
  // patternRing 0.70 in the materials module; the rail factor
  // is the renderer's own expression, read and never re-derived.
  assert.equal(core.RAIL_FACTOR, 1.66);
  assert.ok(Math.abs(RAIL - 1.162) < 1e-9);
  assert.ok(Math.abs(core.railRadius(1) - 1.66) < 1e-9);
});

test("the planet elements are Schlyter's, the positions module's own table", () => {
  assert.deepEqual(
    core.PLANETS.map((planet) => planet.id),
    ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"],
  );
  // Every element value matches the positions module's own
  // table, parsed from its source: the roads and the published
  // data share one set of numbers.
  for (const planet of core.PLANETS) {
    const block = new RegExp(
      `${planet.id}:\\{N:([\\d.]+)([+-][\\d.e-]+)\\*d,i:([\\d.]+)([+-][\\d.e-]+)\\*d`,
    ).exec(positionsSource);
    assert.ok(block, `${planet.id} block stands in the positions module`);
    const [, nodeBase, nodeRate, inclBase, inclRate] = block.map(Number);
    assert.equal(nodeBase, planet.nodeBase, `${planet.id} node base`);
    assert.equal(nodeRate, planet.nodeRate, `${planet.id} node rate`);
    assert.equal(inclBase, planet.inclBase, `${planet.id} incl base`);
    assert.equal(inclRate, planet.inclRate, `${planet.id} incl rate`);
  }
});

test("a planet's road crosses the sun's road at its node and crests at its tilt", () => {
  for (const planet of core.PLANETS) {
    const elements = core.planetElements(planet, DAY);
    assert.equal(
      core.planeLatitudeDeg(elements.nodeDeg, elements.nodeDeg, elements.inclDeg),
      0,
      `${planet.id} crosses at its node`,
    );
    assert.ok(
      Math.abs(
        core.planeLatitudeDeg(
          elements.nodeDeg + 90,
          elements.nodeDeg,
          elements.inclDeg,
        ) - elements.inclDeg,
      ) < 1e-9,
      `${planet.id} crests at its inclination`,
    );
    assert.ok(
      Math.abs(
        core.planeLatitudeDeg(
          elements.nodeDeg + 270,
          elements.nodeDeg,
          elements.inclDeg,
        ) + elements.inclDeg,
      ) < 1e-9,
      `${planet.id} dips at its inclination`,
    );
  }
  // Mars at the probe day, pinned: node 49.7650, tilt 1.84952.
  const mars = core.planetElements(core.PLANETS[2], DAY);
  assert.ok(Math.abs(mars.nodeDeg - 49.765) < 0.001);
  assert.ok(Math.abs(mars.inclDeg - 1.84952) < 0.0001);
});

test("a marker's seat lies on its own road, on the rail sphere", () => {
  for (const planet of core.PLANETS) {
    const elements = core.planetElements(planet, DAY);
    for (const longitude of [0, 57, 123.4, 200, 359]) {
      const seat = core.markerSeat(
        longitude,
        elements.nodeDeg,
        elements.inclDeg,
        RAIL,
      );
      const radius = Math.hypot(seat.x, seat.y, seat.z);
      assert.ok(Math.abs(radius - RAIL) < 1e-9, `${planet.id} seat on the rail`);
      const latitude =
        Math.asin(seat.y / RAIL) * (180 / Math.PI);
      assert.ok(
        Math.abs(
          latitude -
            core.planeLatitudeDeg(longitude, elements.nodeDeg, elements.inclDeg),
        ) < 1e-9,
        `${planet.id} seat at its true latitude`,
      );
    }
  }
  // The ring itself closes on the same law: 120 points, each on
  // the rail sphere.
  const elements = core.planetElements(core.PLANETS[4], DAY);
  const points = core.ringPoints(elements.nodeDeg, elements.inclDeg, RAIL);
  assert.equal(points.length, 120);
  for (const point of points) {
    assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - RAIL) < 1e-9);
  }
});

test("the Moon's road follows the sky engine's own elements", () => {
  assert.equal(core.MOON_INCL_DEG, 5.1454);
  assert.equal(core.MOON_NODE_BASE, 125.1228);
  assert.equal(core.MOON_NODE_RATE, -0.0529538083);
  // Pinned at the probe day from the engine's own formula.
  assert.ok(Math.abs(core.moonNodeDeg(DAY) - 324.375) < 0.001);
  // The road crests at the Moon's tilt, like every road.
  const node = core.moonNodeDeg(DAY);
  assert.ok(
    Math.abs(core.planeLatitudeDeg(node + 90, node, core.MOON_INCL_DEG) - 5.1454) <
      1e-9,
  );
});

test("the equator crosses the sun's road at the gates and crests at the solstices", () => {
  // At the gate directions (rim angles 90 and 270) the rim
  // stands in the sun's road plane exactly.
  for (const angle of [90, 270]) {
    const point = core.equatorRimPoint(angle, RAIL);
    assert.ok(Math.abs(point.y) < 1e-9, `crossing at ${angle}`);
    assert.ok(Math.abs(Math.hypot(point.x, point.z) - RAIL) < 1e-9);
  }
  // At the solstice directions the rim stands a full tilt away.
  const top = core.equatorRimPoint(0, RAIL);
  assert.ok(Math.abs(top.y - RAIL * Math.sin(core.EQUATOR_TILT_DEG * (Math.PI / 180))) < 1e-9);
  const bottom = core.equatorRimPoint(180, RAIL);
  assert.ok(Math.abs(bottom.y + top.y) < 1e-9);
  assert.equal(core.EQUATOR_TILT_DEG, 23.44);
});

test("the stars stand at their real places from the real catalog", () => {
  const rows = loadCatalog();
  assert.equal(rows.length, 510);
  const bright = core.brightStars(rows);
  assert.equal(bright.length, 155);
  assert.equal(core.STAR_MAG_LIMIT, 2.9);
  assert.equal(core.STAR_RADIUS, 4.6);
  // Sirius, the brightest: HR 2491, RA 101.47, Dec -16.7389 in
  // the catalog; its ecliptic place is longitude 104.3,
  // latitude -39.6, the star's true place in the Sphere's frame.
  const sirius = rows.find((row) => String(row[4]).includes("alpha CMa"));
  assert.ok(sirius, "Sirius stands in the catalog");
  const ecliptic = core.equatorialToEcliptic(sirius[1], sirius[2]);
  assert.ok(Math.abs(ecliptic.longitudeDeg - 104.311) < 0.05);
  assert.ok(Math.abs(ecliptic.latitudeDeg + 39.61) < 0.05);
  const point = core.starPoint(sirius);
  assert.ok(Math.abs(Math.hypot(point.x, point.y, point.z) - core.STAR_RADIUS) < 1e-9);
  // Every carried star stands on the star sphere.
  for (const row of bright) {
    const p = core.starPoint(row);
    assert.ok(Math.abs(Math.hypot(p.x, p.y, p.z) - core.STAR_RADIUS) < 1e-6);
  }
});

test("the horizon stands at the room's floor, widened past the rail", () => {
  assert.equal(core.HORIZON_Y, 0.0006);
  assert.equal(core.HORIZON_FACTOR, 1.15);
  assert.match(hearthSource, /ROOM_FLOOR_Y = 0\.0012/);
  assert.ok(core.HORIZON_Y < 0.0012, "a hair below the room's floor");
});

test("the page carries the module's two loader lines, stamped", () => {
  assert.match(
    pageSource,
    /<link rel="stylesheet" href="assets\/css\/sphere-geometry\.css\?v=20261203-1">/,
  );
  assert.match(
    pageSource,
    /<script defer src="assets\/js\/sphere-geometry\.js\?v=20261203-1"><\/script>/,
  );
});

test("the module's standing laws are written in its own source", () => {
  assert.match(moduleSource, /stand always, at presence/);
  assert.match(moduleSource, /one cage, never two/);
  assert.match(moduleSource, /Whole Record goes in and comes out/);
  assert.match(moduleSource, /hearth-centre-active/);
  // The roads read the rail from the materials module, and the
  // markers are seated, never re-derived.
  assert.match(moduleSource, /LivingTimeSphereM/);
  assert.match(moduleSource, /planetary-ecliptic-layer/);
});

test("the module boots: the wrapper's boot call has a boot to call", () => {
  // The browser wrapper ends with api.boot(); if boot is not
  // exported the whole script dies at load and nothing stands.
  assert.equal(typeof core.boot, "function");
  assert.equal(typeof core.extension.mount, "function");
  assert.equal(typeof core.extension.render, "function");
  assert.equal(core.extension.id, "sphere-geometry");
});

test("the plate search tries the doorstep first, then widening rings", () => {
  const candidates = core.plateCandidates(200, 200, 110, 34);
  assert.equal(candidates.length, 30);
  // The place beside the form is tried first.
  assert.deepEqual(candidates[0], [210, 200 - 34 - 8]);
  assert.deepEqual(candidates[1], [210, 210]);
  // The rings widen: the farthest candidates sit farther from
  // the anchor than the nearest ring's.
  const dist = ([x, y]) => Math.hypot(x + 55 - 200, y + 17 - 200);
  assert.ok(dist(candidates[29]) > dist(candidates[6]));
  // The yield law: a box overlapping a blocked box never
  // stands; a clear box does.
  const blocked = [{ x: 100, y: 100, w: 50, h: 30 }];
  assert.equal(core.plateBoxClear({ x: 110, y: 110, w: 40, h: 20 }, blocked), false);
  assert.equal(core.plateBoxClear({ x: 200, y: 200, w: 40, h: 20 }, blocked), true);
  assert.equal(core.plateBoxClear({ x: 0, y: 0, w: 40, h: 20 }, []), true);
  // The guard that once silenced every plate (a camera has no
  // project method; vectors do) must never return.
  assert.ok(!moduleSource.includes("camera.project"));
});

test("each planet's road line names its tilt", () => {
  const mercury = core.planetRoadLine(core.PLANETS[0]);
  assert.equal(mercury.name, "Mercury's road");
  assert.equal(mercury.job, "the road Mercury rides, tilted 7.0° to the sun's road");
  const neptune = core.planetRoadLine(core.PLANETS[6]);
  assert.equal(neptune.job, "the road Neptune rides, tilted 1.8° to the sun's road");
});
