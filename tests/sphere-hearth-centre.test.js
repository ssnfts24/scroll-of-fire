"use strict";

/**
 * The Hearth at the Centre of the Sphere (Nov 29, 2026).
 *
 * Two laws under test:
 *
 * 1. P1 (Aaron's approval, Nov 29, 2026): the protected camera
 *    gains a centre mode for the Hearth visit. OUTSIDE centre
 *    mode the camera behaves exactly as shipped — the resize
 *    fit stand-back and the drift fit-floor ease both stand.
 *    INSIDE centre mode (entered only by the keeper's act) those
 *    two behaviours are suspended so a keeper can dwell at the
 *    heart; leaving restores the prior camera state whole.
 *
 * 2. The record-truth law for the centre extension: what stands
 *    at the centre is exactly what the keeper's records hold —
 *    the Spark (or none), the witnessed days of the shown year
 *    as embers (gilded where the record marks them strongly),
 *    the cards in Whole Record order with the First Card first,
 *    the honours, the goods — and the extension writes nothing.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

/* ── Camera harness ─────────────────────────────────────────── */

function loadCamera() {
  const context = {
    console,
    performance: { now: () => Date.now() },
    navigator: {},
    location: { href: "https://codexofreality.org/living-time-sphere.html" },
  };
  context.globalThis = context;
  context.window = context;
  vm.createContext(context);
  vm.runInContext(
    read("docs/assets/js/sphere/living-time-sphere-camera.js"),
    context,
    { filename: "living-time-sphere-camera.js" }
  );
  const cam = context.LivingTimeSphereCamera;
  assert.ok(cam, "camera module loads");

  const lookAts = [];
  class FakePerspectiveCamera {
    constructor(fov, aspect, near, far) {
      this.fov = fov; this.aspect = aspect; this.near = near; this.far = far;
      this.position = { set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.matrix = { elements: new Array(16).fill(0) };
    }
    lookAt(x, y, z) { lookAts.push([x, y, z]); }
    updateProjectionMatrix() {}
  }
  // Portrait stage (a phone): aspect 0.8, fit distance ≈ 3.07.
  cam.create({ PerspectiveCamera: FakePerspectiveCamera }, 800, 1000);
  return { cam, lookAts };
}

test("P1: outside centre mode, a resize still stands the camera back to the fit", () => {
  const { cam } = loadCamera();
  cam.setState({ dist: 0.8, phi: 0.42, theta: 1.0 });
  cam.resize(800, 1000);
  const s = cam.getState();
  assert.ok(s.dist > 3.0, `shipped stand-back raises dist to the fit (got ${s.dist})`);
});

test("P1: outside centre mode, idle drift still eases the camera out to the fit", () => {
  const { cam } = loadCamera();
  cam.setState({ dist: 0.8, phi: 0.42, theta: 1.0 });
  const t0 = Date.now();
  cam.startDrift(t0);
  for (let i = 1; i <= 40; i++) cam.tick(t0 + i * 100);
  const s = cam.getState();
  assert.ok(s.dist > 0.9, `shipped drift fit-floor eases dist outward (got ${s.dist})`);
});

test("P1: enterCentre flies inside the shipped clamps, target at the origin", () => {
  const { cam, lookAts } = loadCamera();
  cam.setState({ dist: 2.8, phi: 0.7, theta: 1.0 });
  const entered = cam.enterCentre(Date.now(), false);
  assert.equal(entered, true);
  assert.equal(cam.isCentreActive(), true);
  const s = cam.getState();
  assert.ok(s.dist >= cam.MIN_ZOOM, "centre distance respects MIN_ZOOM");
  assert.equal(s.dist, 0.8);
  assert.deepEqual(lookAts[lookAts.length - 1], [0, 0, 0], "the eye rests on the origin — the heart");
  assert.equal(s.driftEnabled, false, "drift is stopped at the centre");
  assert.equal(cam.enterCentre(Date.now(), false), false, "a second entry is refused");
});

test("P1: at the centre, neither a resize nor drift stands the keeper back", () => {
  const { cam } = loadCamera();
  cam.setState({ dist: 2.8, phi: 0.7, theta: 1.0 });
  cam.enterCentre(Date.now(), false);
  cam.resize(800, 1000);
  assert.equal(cam.getState().dist, 0.8, "resize does not stand a dwelling keeper back");
  const t0 = Date.now();
  cam.startDrift(t0); // the page's idle system may resume drift; the floor stays suspended
  for (let i = 1; i <= 40; i++) cam.tick(t0 + i * 100);
  assert.equal(cam.getState().dist, 0.8, "drift does not ease a dwelling keeper out");
});

test("P1: exitCentre restores the prior camera state whole", () => {
  const { cam } = loadCamera();
  const t0 = Date.now();
  // The prior state stands beyond the fit distance, so the
  // shipped drift floor (which would lawfully ease a closer
  // camera back out) does not move it during the proof.
  cam.setState({ dist: 3.5, phi: 0.9, theta: 1.1 });
  cam.startDrift(t0);
  cam.enterCentre(t0, false);
  assert.equal(cam.exitCentre(t0 + 10), true);
  // Fly the restore transition to its end in small steps.
  for (let i = 1; i <= 80; i++) cam.tick(t0 + 10 + i * 16);
  const s = cam.getState();
  assert.ok(Math.abs(s.dist - 3.5) < 0.01, `dist restored (got ${s.dist})`);
  assert.ok(Math.abs(s.phi - 0.9) < 0.01, `phi restored (got ${s.phi})`);
  assert.ok(Math.abs(s.theta - 1.1) < 0.05, `theta restored (got ${s.theta})`);
  assert.equal(s.driftEnabled, true, "drift restored as it stood");
  assert.equal(cam.isCentreActive(), false);
  assert.equal(cam.exitCentre(Date.now()), false, "a second exit is refused");
});

test("P1: choosing another view (setMode) ends centre mode and restores shipped behaviour", () => {
  const { cam } = loadCamera();
  cam.setState({ dist: 2.8, phi: 0.7, theta: 1.0 });
  cam.enterCentre(Date.now(), false);
  cam.setMode("today", Date.now(), false);
  assert.equal(cam.isCentreActive(), false, "a deliberate new view ends centre");
  cam.setState({ dist: 0.8, phi: 0.42, theta: 1.0 });
  cam.resize(800, 1000);
  assert.ok(cam.getState().dist > 3.0, "the shipped stand-back stands again");
});
