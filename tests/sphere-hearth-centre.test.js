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

/* ── The centre extension: record truth ────────────────────── */

const centre = require("../docs/assets/js/sphere-hearth-centre.js");

test("centre: colour parsing keeps the companion palette true (the #413 lesson)", () => {
  assert.equal(centre.colorHexFor("hsl(206 78% 62%)"), 0x53a8ea);
  assert.equal(centre.colorHexFor("#e8a34c"), 0xe8a34c);
  assert.equal(centre.colorHexFor("nonsense", 0x123456), 0x123456);
});

test("centre: no record — the room holds no Spark and the ember bed is bare", () => {
  const room = centre.roomContentsFor({ sparkRecord: null, wholeRecord: null });
  assert.equal(room.hasSpark, false);
  assert.equal(room.embers.count, 0);
  assert.equal(room.embers.bare, true);
  assert.equal(room.embers.reason, "no-record");
  assert.equal(room.firstCardId, null);
  assert.deepEqual([...room.cards], []);
  assert.deepEqual([...room.honours], []);
  assert.deepEqual([...room.goods], []);
});

test("centre: embers are the shown year's witnessed days; another year stands bare", () => {
  const record = { seed: "x", daysSeen: [300, 5, 5, 92, 999, -1, 92], practiceDays: [92] };
  const room = centre.roomContentsFor({
    sparkRecord: record, wholeRecord: null, genesisPd: 5, shownYear: 2, recordYear: 2,
  });
  assert.deepEqual([...room.embers.days], [5, 92, 300], "valid, de-duplicated, in day order");
  assert.deepEqual([...room.embers.gilded], [5, 92], "practice days and the birth day burn gold");
  const other = centre.roomContentsFor({
    sparkRecord: record, wholeRecord: null, genesisPd: 5, shownYear: 1, recordYear: 2,
  });
  assert.equal(other.embers.count, 0);
  assert.equal(other.embers.reason, "other-year");
});

test("centre: the room is the Whole Record — First Card first, origins kept", () => {
  const whole = {
    cards: { "first-card": "earned", "moon-card": "earned" },
    goods: { "the-wayfarers-lantern": "purchased", "ember-stone": "earned" },
    honours: ["ember-cap", "hearth-glow"],
    wardrobe: { "dawn-wrap": "gifted" },
  };
  const room = centre.roomContentsFor({ sparkRecord: { seed: "x", daysSeen: [] }, wholeRecord: whole });
  assert.equal(room.firstCardId, "first-card", "Whole Record order: the First Card first");
  assert.deepEqual([...room.cards], ["first-card", "moon-card"]);
  assert.deepEqual(room.goods.map((g) => `${g.id}:${g.origin}`),
    ["the-wayfarers-lantern:purchased", "ember-stone:earned"]);
  assert.deepEqual([...room.honours], ["ember-cap", "hearth-glow"]);
  assert.deepEqual([...room.wardrobe], ["dawn-wrap"]);
});

test("centre: the Moon tint follows the shown Moon's element", () => {
  const moons = [{ element: "Fire" }, { element: "Water" }];
  assert.equal(centre.moonElementFor(2, moons), "Water");
  assert.notEqual(centre.moonTintHex(1, moons), centre.moonTintHex(2, moons));
  assert.equal(centre.moonTintHex(9, moons), centre.COLORS.centerGlow, "unknown Moon — the held light stands");
});

test("centre: source pins — the extension writes nothing and the shell carries it once", () => {
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(!/\.setItem\s*\(/.test(src), "no storage writes");
  assert.ok(!/recordVisit|writeStored|writeHome/.test(src), "no record writers are called");
  assert.ok(!/PointLight/.test(src), "zero added dynamic lights");
  assert.ok(/new THREE\.Points\(/.test(src), "embers are one point draw");
  const shell = fs.readFileSync(path.join(root, "docs/living-time-sphere.html"), "utf8");
  assert.equal(shell.split("sphere-hearth-centre.js").length - 1, 1,
    "P3: exactly one added shell line loads the centre module");
  assert.ok(/hearth-centre-active \[data-inhabitant-driven="1"\]/.test(
    fs.readFileSync(path.join(root, "docs/assets/css/sphere-hearth-centre.css"), "utf8")),
    "the page-layer Spark yields while the keeper stands at the centre");
});

test("centre: the ship's log speaks the record in plain words, and only the record", () => {
  const empty = centre.shipsLogFor({ sparkRecord: null, wholeRecord: null });
  assert.equal(empty.length, 1);
  assert.match(empty[0], /waiting for its keeper/);
  const lines = centre.shipsLogFor({
    sparkRecord: { seed: "x", daysSeen: [1, 2, 3], practiceDays: [2], bornCivil: "2026-11-25" },
    wholeRecord: { cards: { "first-card": "earned", "moon-card": "earned" }, honours: ["ember-cap"], goods: { a: "earned" } },
    sparkName: "Luor",
  });
  assert.match(lines[0], /Luor stands aboard/);
  assert.match(lines[1], /3 days witnessed — 3 embers banked/);
  assert.ok(lines.some((l) => /First Card first/.test(l)));
  assert.ok(lines.some((l) => /ember-cap/i.test(l) || /Ember Cap/.test(l)));
});

test("centre: a SEALED Whole Record (PR #414's #S:) reads whole at the centre", () => {
  const Whole = require("../docs/assets/js/spark-whole-record.js");
  const Core = require("../docs/assets/js/spark-companion.js");
  const rich = {
    wardrobe: { hat: "moon-circlet" },
    goods: { "the-wayfarers-lantern": "purchased", "the-astrolabe-charm": "earned" },
    dress: {},
    cards: { "first-card": "earned", "word-or": "earned" },
    honours: ["ember-cap", "star-crown"],
    voice: null,
    preserved: [],
  };
  const sealedText = Whole.compose(Whole.withSeal(rich, Core), Core);
  assert.ok(sealedText.includes("#S:"), "the write door seals the record");
  const parsed = Whole.parse(sealedText, Core);
  assert.equal(parsed.sealState, "verified");
  const room = centre.roomContentsFor({
    sparkRecord: { seed: "x", daysSeen: [92] }, wholeRecord: parsed,
  });
  assert.equal(room.firstCardId, "first-card");
  assert.deepEqual([...room.honours], ["ember-cap", "star-crown"]);
  assert.deepEqual(room.goods.map((g) => `${g.id}:${g.origin}`),
    ["the-wayfarers-lantern:purchased", "the-astrolabe-charm:earned"]);
  // A damaged sealed record is refused by the record module
  // itself; the centre never sees a partial room from it —
  // parse marks it damaged and the record's doors refuse it.
  const damaged = Whole.parse(sealedText.replace("first-card", "first-carb"), Core);
  assert.equal(damaged.sealState, "damaged");
});
