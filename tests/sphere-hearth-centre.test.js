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

/* The storage law, as amended in words by the hearth-life
 * build (Dec 3, 2026, under the named declaration in the
 * module's own header): the extension writes NO RECORD and
 * calls no writer; its ONE storage write is the room's own
 * courtesy store — the days the fire has already spoken, at
 * its named key. The four pins that once read "no setItem
 * anywhere" now read through this helper: any other storage
 * write in the file fails every one of them. */
function assertRoomWritesNoRecord(src, message) {
  const writes = src.match(/\.setItem\s*\([^;]*/g) || [];
  assert.equal(writes.length, 1, `${message} — exactly one courtesy write stands in the extension`);
  assert.ok(/setItem\(REMEMBERED_KEY/.test(writes[0]),
    `${message} — the one write is the remembered-days courtesy store`);
}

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
  assertRoomWritesNoRecord(src, "no storage writes beyond the room's courtesy store");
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

/* ── The room (Aaron's correction, Nov 29, 2026, 15:13 PST) ──
 * The centre is a real 3D room: stations around a floor, every
 * Spark at work, the crew from the record's roster (#T:)
 * re-grown by cradles pinned to the roster build's shared
 * fixtures. Entry by button, doorway, window, and address —
 * and, since Aaron ruled the zoom question (Nov 29, 2026,
 * 17:41 PST: zoom-to-day out, tap opens the day), by zoom:
 * zoom-in's only destination is the centre, armed behind
 * its named switch. The panel of door-cards is gone. */

test("room: the cradle port re-grows the roster build's shared fixtures, draw for draw", () => {
  const voice = (v) => `v1.${v.ratePct}.${v.pacePct}.${v.warmth}.${v.callSteps.join(".")}`;
  const ember = centre.deriveMate("spark1-8-217-1-iuebk69z", { role: "ember", world: 25 });
  assert.equal(ember.name, "Coris");
  assert.equal(ember.form, "teardrop");
  assert.deepEqual(ember.bodyHsl, [42, 80, 56]);
  assert.deepEqual(ember.glowHsl, [42, 88, 70]);
  assert.deepEqual(ember.accentHsl, [68, 74, 68]);
  assert.equal(ember.temperament, "patient");
  assert.equal(voice(ember.voice), "v1.114.107.32.5.5.8.8");
  assert.equal(ember.touchRadius, 30);
  assert.equal(ember.trailScale, 1.19);
  const keeper = centre.deriveMate("spark1-8-217-1-iuebk69z", { role: "keeper", world: 42 });
  assert.equal(keeper.name, "Rudoek");
  assert.equal(keeper.form, "cairn");
  assert.deepEqual(keeper.bodyHsl, [24, 38, 44]);
  assert.deepEqual(keeper.glowHsl, [40, 85, 64]);
  assert.deepEqual(keeper.accentHsl, [89, 49, 48]);
  assert.equal(keeper.temperament, "sure");
  assert.equal(voice(keeper.voice), "v1.85.98.66.5.8.10.12");
  assert.equal(keeper.touchRadius, 30);
  assert.equal(keeper.trailScale, 1.16);
  const ember2 = centre.deriveMate("spark1-1-1-0-00000000", { role: "ember", world: 25 });
  assert.equal(ember2.name, "Emel");
  assert.equal(ember2.form, "shard");
  assert.equal(ember2.temperament, "bright");
  assert.equal(voice(ember2.voice), "v1.90.105.41.5.6.7.6");
  assert.equal(ember2.touchRadius, 30);
  assert.equal(ember2.trailScale, 0.9);
  const keeper2 = centre.deriveMate("spark1-1-1-0-00000000", { role: "keeper", world: 42 });
  assert.equal(keeper2.name, "Almaorn");
  assert.equal(keeper2.form, "boulder");
  assert.equal(keeper2.temperament, "vast");
  assert.equal(voice(keeper2.voice), "v1.84.99.12.7.9.11.9");
  assert.equal(keeper2.touchRadius, 38);
  assert.equal(keeper2.trailScale, 1.05);
  // No seed, no cradle, no figure — derivation refuses plainly.
  assert.equal(centre.deriveMate(null, { role: "ember", world: 25 }), null);
  assert.equal(centre.deriveMate("spark1-8-217-1-iuebk69z", { role: "scout", world: 9 }), null);
});

test("room: the roster is read from the record text, leniently, first standing kept", () => {
  const text = "SPK1-8-217-1-IUEBK69Z-SELOR-8I#W:dawn-wrap#T:ember@25,keeper@42#V:v1.90.90.50.2.4.4.4#R:2";
  assert.equal(centre.teamSectionText(text), "ember@25,keeper@42");
  assert.equal(centre.teamSectionText("SPK1-X#W:a#R:2"), "");
  assert.equal(centre.teamSectionText(null), "");
  assert.deepEqual(centre.parseTeam("ember@25,keeper@42"),
    [{ role: "ember", world: 25 }, { role: "keeper", world: 42 }]);
  assert.deepEqual(centre.parseTeam("ember@25,ember@26,bad,scout@x,@9,keeper@0"),
    [{ role: "ember", world: 25 }], "malformed drops; a repeated role keeps its first standing");
  assert.deepEqual(centre.parseTeam(""), []);
});

test("room: crew lines and stations are assigned from the role, in plain words", () => {
  assert.equal(centre.mateTitle("ember"), "the Ember");
  assert.equal(centre.mateTitle("keeper"), "the Hearth-Keeper");
  assert.equal(centre.matePlace("ember", 25), "The Ember Kept");
  assert.equal(centre.matePlace("keeper", 42), "The Shoulder");
  assert.equal(centre.matePlace("ember", 30), null);
  assert.equal(centre.stationForRole("ember"), "fire");
  assert.equal(centre.stationForRole("keeper"), "keeper-round");
  assert.equal(centre.stationForRole("ferrier"), "years");
  assert.match(centre.crewLine({ role: "ember", world: 25 }, "spark1-8-217-1-iuebk69z"),
    /Coris — the Ember · won at The Ember Kept \(world 25\), earned by waking/);
  assert.match(centre.crewLine({ role: "ferrier", world: 17 }, "spark1-8-217-1-iuebk69z"),
    /A friend of the road · ferrier, won at world 17, earned by waking/);
});

test("room: contents carry the crew, the road, today's practice, and the Moons", () => {
  const moons = [
    { name: "Seed Flame", element: "Fire", practice: "Start clean." },
    { name: "Root Waters", element: "Water", practice: "Cleanse memory." },
  ];
  const room = centre.roomContentsFor({
    sparkRecord: { seed: "spark1-8-217-1-iuebk69z", daysSeen: [227], practiceDays: [227] },
    wholeRecord: { cards: { "first-card": "earned" }, goods: {}, honours: [] },
    team: [{ role: "keeper", world: 42 }, { role: "ember", world: 25 }, { role: "ferrier", world: 17 }],
    seed: "spark1-8-217-1-iuebk69z",
    moonsData: moons,
    todayMoon: 2, shownMoon: 1, todayPatternDay: 227,
  });
  assert.equal(room.crew.length, 3);
  const ember = room.crew.find((c) => c.role === "ember");
  assert.equal(ember.mate.name, "Coris");
  assert.equal(ember.station, "fire");
  const keeper = room.crew.find((c) => c.role === "keeper");
  assert.equal(keeper.mate.name, "Rudoek");
  assert.equal(keeper.station, "keeper-round");
  const ferrier = room.crew.find((c) => c.role === "ferrier");
  assert.equal(ferrier.mate, null, "a role with no cradle is carried whole and never drawn");
  assert.equal(ferrier.station, "years");
  assert.deepEqual([...room.roadWorlds], [17, 25, 42], "the road the record knows, in order");
  assert.equal(room.practiceToday, true);
  assert.equal(room.todayMoon.name, "Root Waters");
  assert.equal(room.shownMoon.element, "Fire");
  const notStood = centre.roomContentsFor({
    sparkRecord: { seed: "s", daysSeen: [], practiceDays: [] },
    wholeRecord: null, todayPatternDay: 227,
  });
  assert.equal(notStood.practiceToday, false);
  const noRecord = centre.roomContentsFor({ sparkRecord: null, wholeRecord: null, todayPatternDay: 227 });
  assert.equal(noRecord.practiceToday, null);
  assert.deepEqual([...noRecord.crew], []);
});

test("room: source pins — the panel is gone, zoom entry is armed, the room stands in the scene", () => {
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(!/hearth-centre-place|buildPlace|refreshPlaceTruth/.test(src),
    "the docked panel of door-cards does not ship as the Hearth's face");
  assert.ok(/const ZOOM_ENTRY_ENABLED = true;/.test(src),
    "zoom-to-centre entry is armed behind its named switch (Aaron's ruling, Nov 29 2026, 17:41 PST)");
  assert.ok(/if \(ZOOM_ENTRY_ENABLED\) \{[\s\S]{0,400}enterCentreView/.test(src),
    "the zoom arming stands behind the switch and enters the centre view");
  assert.ok(/camDist > 1\.5\) state\.zoomArmed = true/.test(src),
    "the visit arms only after the keeper has stood at a normal distance");
  assert.ok(/state\.zoomArmed && camDist <= 0\.95/.test(src),
    "the entry fires only inside the centre distance — a deliberate zoom-in to the heart");
  assert.ok(/hearth-centre-room/.test(src), "the room stands in the scene");
  assertRoomWritesNoRecord(src, "the room still writes no record");
  const css = fs.readFileSync(path.join(root, "docs/assets/css/sphere-hearth-centre.css"), "utf8");
  assert.ok(!/hearth-centre-place|hearth-centre-doors/.test(css), "the panel's styles are gone with it");
});

/* ── Zoom entry, armed (Aaron's ruling, Nov 29, 2026, 17:41 PST) ──
 * Zoom-to-day is out; zoom-in's only destination is the centre.
 * These proofs drive the extension's REAL render path (in a vm,
 * against the REAL camera module) with a permissive stub THREE:
 * the scene's shapes are not under test here — the arming rule
 * and the entry/exit are. The rule, as built: the visit arms
 * once the keeper has stood at a normal distance (dist > 1.5)
 * and fires only when they fly inside the centre distance
 * (dist <= 0.95). A drag never moves dist; pinch travel that
 * stops short of the heart never reaches the threshold; a
 * camera that starts close and was never armed cannot trip it. */

function makeStub() {
  // A permissive stand-in for THREE objects. Scene-graph
  // behaviour is REAL where the module's loops depend on it:
  // children is a true array and add/remove truly move members
  // (the module drains groups with while (children.length)).
  // Everything else absorbs any call or property.
  const target = function () {};
  target.children = [];
  target.add = (...kids) => { target.children.push(...kids); };
  target.remove = (...kids) => {
    for (const kid of kids) {
      const i = target.children.indexOf(kid);
      if (i >= 0) target.children.splice(i, 1);
    }
  };
  const stub = new Proxy(target, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k in t) return t[k];
      return stub;
    },
    set(t, k, v) { try { t[k] = v; } catch { /* fn read-only props (name, length) */ } return true; },
    apply() { return makeStub(); },
    construct() { return makeStub(); },
  });
  return stub;
}

function loadCentreRoom() {
  const stub = makeStub();
  const context = {
    console,
    performance: { now: () => Date.now() },
    navigator: {},
    location: { href: "https://codexofreality.org/living-time-sphere.html" },
    URL,
    history: { replaceState() {} },
    setTimeout: () => 1, // the standing-eye settle is not under test
    clearTimeout: () => {},
    fetch: async () => ({ ok: false }),
    document: {
      createElement: (tag) => (tag === "canvas"
        ? { width: 300, height: 150, getContext: () => stub, toDataURL: () => "" }
        : stub),
      querySelector: () => ({}), // loadScript's "already aboard" answer
      getElementById: () => null,
      documentElement: { classList: { toggle() {} } },
      head: { appendChild() {} },
      body: { appendChild() {} },
    },
  };
  context.globalThis = context;
  context.window = context;
  context.module = { exports: {} };
  vm.createContext(context);
  vm.runInContext(
    read("docs/assets/js/sphere/living-time-sphere-camera.js"),
    context,
    { filename: "living-time-sphere-camera.js" }
  );
  const cam = context.LivingTimeSphereCamera;
  assert.ok(cam, "camera module loads");
  class FakePerspectiveCamera {
    constructor(fov, aspect, near, far) {
      this.fov = fov; this.aspect = aspect; this.near = near; this.far = far;
      this.position = { set(x, y, z) { this.x = x; this.y = y; this.z = z; } };
      this.matrix = { elements: new Array(16).fill(0) };
    }
    lookAt() {}
    updateProjectionMatrix() {}
  }
  cam.create({ PerspectiveCamera: FakePerspectiveCamera }, 800, 1000);
  vm.runInContext(
    read("docs/assets/js/sphere-hearth-centre.js"),
    context,
    { filename: "sphere-hearth-centre.js" }
  );
  const api = context.module.exports;
  assert.ok(api && api.extension, "centre module loads with its extension");
  const host = {
    THREE: stub,
    scene: stub,
    cameraState: { dist: 3.5 },
    reducedMotion: false,
    motionMode: "full",
    quality: { breathing: true },
    requestRender() {},
  };
  return { api, cam, host, context };
}

test("zoom: entry fires on a deliberate zoom-in, and Exit restores the outside camera whole", async () => {
  const { api, cam, host, context } = loadCentreRoom();
  cam.setState({ dist: 3.5, phi: 0.9, theta: 1.1 });
  await api.extension.mount(host);
  const render = (dist) => {
    host.cameraState = { dist };
    api.extension.render(host, Date.now());
  };
  render(3.5); // standing at a normal distance — the visit arms
  assert.equal(api.diagnostics().centreActive, false, "standing back does not enter");
  render(3.5); // a drag: theta/phi move, dist never does — nothing fires
  assert.equal(api.diagnostics().centreActive, false, "a drag cannot fire the entry");
  render(1.2); // pinch travel, stopping short of the heart
  assert.equal(api.diagnostics().centreActive, false, "travel short of the centre does not enter");
  // The deliberate zoom-in: the keeper flies inside the centre
  // distance. The camera's own state is what the host reports.
  cam.setState({ dist: 0.9, phi: 0.9, theta: 1.1 });
  render(0.9);
  assert.equal(api.diagnostics().centreActive, true, "zoom entry fires inside the centre distance");
  assert.equal(cam.isCentreActive(), true, "the camera stands in centre mode");
  const t0 = Date.now();
  for (let i = 1; i <= 80; i++) cam.tick(t0 + i * 16);
  assert.equal(cam.getState().dist, 0.8, "the entry flight lands at the centre distance");
  // Exit — the same leave the corner control calls.
  api.leaveCentreView(context);
  assert.equal(api.diagnostics().centreActive, false);
  assert.equal(cam.isCentreActive(), false);
  const t1 = Date.now();
  for (let i = 1; i <= 80; i++) cam.tick(t1 + i * 16);
  const s = cam.getState();
  assert.ok(Math.abs(s.dist - 0.9) < 0.01, `dist restored whole (got ${s.dist})`);
  assert.ok(Math.abs(s.phi - 0.9) < 0.01, `phi restored whole (got ${s.phi})`);
  assert.ok(Math.abs(s.theta - 1.1) < 0.05, `theta restored whole (got ${s.theta})`);
});

test("zoom: a camera that was never armed cannot trip the entry", async () => {
  const { api, cam, host } = loadCentreRoom();
  cam.setState({ dist: 0.9, phi: 0.9, theta: 1.1 });
  await api.extension.mount(host);
  // The page stands already close (never beyond the arming
  // distance on this visit): rendering inside the centre
  // distance must NOT enter — the arm comes first, by design.
  host.cameraState = { dist: 0.9 };
  api.extension.render(host, Date.now());
  assert.equal(api.diagnostics().centreActive, false, "unarmed proximity does not enter");
  host.cameraState = { dist: 1.2 };
  api.extension.render(host, Date.now());
  host.cameraState = { dist: 0.9 };
  api.extension.render(host, Date.now());
  assert.equal(api.diagnostics().centreActive, false, "travel that never stood back never arms");
  // Stand back once, and the same zoom-in now enters.
  host.cameraState = { dist: 3.5 };
  api.extension.render(host, Date.now());
  host.cameraState = { dist: 0.9 };
  api.extension.render(host, Date.now());
  assert.equal(api.diagnostics().centreActive, true, "armed by standing back, the zoom-in enters");
});

/* ── The sample cast at work (Aaron's rulings, Nov 29, 2026,
 * 17:42 + 17:45 PST) ─────────────────────────────────────────
 * "My Spark plus the sample cast at work" — and the sample
 * crew is the STARTER crew: the game crew replaces it post by
 * post, or is added alongside, as you play. The cast is the
 * standing six of PR #413, grown by the stall's own road; the
 * rule is: record crew holds its stations, the cast fills the
 * posts that remain. */

const CAST_FIXTURE = [
  { name: "Kalo", kind: "fire" },
  { name: "Nan", kind: "water" },
  { name: "Seor", kind: "shadow" },
  { name: "Galiri", kind: "earth" },
  { name: "Raan", kind: "light" },
];

function loadCompanionCore() {
  const context = {
    console,
    performance: { now: () => Date.now() },
    navigator: {},
    location: { href: "https://codexofreality.org/living-time-sphere.html" },
    setTimeout,
    clearTimeout,
  };
  context.globalThis = context;
  context.window = context;
  vm.createContext(context);
  vm.runInContext(
    read("docs/assets/js/spark-companion.js"),
    context,
    { filename: "spark-companion.js" }
  );
  return context.SparkCompanion;
}

test("cast: the room's cast is the stall's cast — the five fixed seeds, grown the same road (Siram off, Dec 7, 2026)", () => {
  const Core = loadCompanionCore();
  assert.ok(Core && Core.generate && Core.makeSeed, "companion core loads");
  const cast = centre.sampleCastFor(Core);
  assert.deepEqual(
    cast.map((m) => [m.name, m.kind]),
    [
      ["Kalo", "fire"],
      ["Nan", "water"],
      ["Seor", "shadow"],
      ["Galiri", "earth"],
      ["Raan", "light"],
    ],
    "five samples, one per standing kind, the same names the stall grows from the same seeds — kind indices unmoved"
  );
  assert.deepEqual([...centre.sampleCastFor(null)], [], "no core, no cast — never invented");
  assert.deepEqual([...centre.sampleCastFor({})], [], "a core without generate grows no cast");
});

test("cast: an empty record — the full cast at work alone, no borrowed Spark", () => {
  const room = centre.roomContentsFor({
    sparkRecord: null, wholeRecord: null, cast: CAST_FIXTURE,
  });
  assert.equal(room.hasSpark, false, "no record, no keeper's Spark — the cast never borrows the seat");
  assert.deepEqual([...room.crew], [], "no record crew stands");
  assert.equal(room.cast.length, 5, "the full cast at work — five since Siram came off");
  assert.deepEqual(
    room.cast.map((c) => c.post),
    ["fire", "lectern", "years", "planters", "practice"],
    "the posts fill in their order; the porthole and the day desk stand empty until a crew member takes them"
  );
  assert.equal(room.cast.find((c) => c.post === "fire").name, "Kalo",
    "the Fire sample tends the fire while no Ember stands");
  assert.equal(room.cast.find((c) => c.post === "planters").name, "Galiri",
    "the Earth sample tends the planters");
});

test("cast: the replacement rule — the game crew takes its posts back, post by post", () => {
  const seed = "spark1-8-217-1-iuebk69z";
  const withEmber = centre.roomContentsFor({
    sparkRecord: { seed, daysSeen: [] },
    wholeRecord: { cards: {}, goods: {}, honours: [] },
    team: [{ role: "ember", world: 25 }],
    seed,
    cast: CAST_FIXTURE,
  });
  const ember = withEmber.crew.find((c) => c.role === "ember");
  assert.equal(ember.station, "fire", "the Ember holds the fire");
  assert.ok(!withEmber.cast.some((c) => c.post === "fire"),
    "NO sample stands at the fire while the Ember holds it");
  assert.equal(withEmber.cast.length, 5,
    "the stepped-back hand takes the next empty post — the porthole gains its keeper, and the day desk stands empty");
  assert.equal(withEmber.cast.find((c) => c.post === "porthole").name, "Raan",
    "the Light sample keeps the porthole once the fire is the Ember's");
  assert.ok(!withEmber.cast.some((c) => c.post === "day-desk"),
    "the day desk stands empty until a keeper's crew member takes it — closed plainly");

  const fullCrew = centre.roomContentsFor({
    sparkRecord: { seed, daysSeen: [] },
    wholeRecord: { cards: {}, goods: {}, honours: [] },
    team: [
      { role: "ember", world: 25 },
      { role: "keeper", world: 42 },
      { role: "ferrier", world: 17 },
    ],
    seed,
    cast: CAST_FIXTURE,
  });
  assert.deepEqual(
    fullCrew.cast.map((c) => c.post),
    ["planters", "practice", "porthole", "day-desk"],
    "the crew's three stations are theirs; the cast holds only the room's remaining work"
  );
  assert.ok(fullCrew.cast.length < withEmber.cast.length,
    "the cast at work shrinks as the record crew grows — replaced as you play");
});

test("cast: framing — samples are named as samples, never as crew, never as the keeper's Spark", () => {
  const room = centre.roomContentsFor({
    sparkRecord: null, wholeRecord: null, cast: CAST_FIXTURE,
  });
  for (const member of room.cast) {
    assert.match(member.line, /— a sample Spark of \w+, of the sample cast, at work at /,
      "every cast line frames its member plainly as a sample at work");
    assert.ok(!/earned by waking/.test(member.line),
      "a sample never borrows the crew's earned framing");
  }
  for (const post of ["fire", "lectern", "years"]) {
    assert.match(room.cast.find((c) => c.post === post).line, /standing in until the keeper's own crew takes the post/,
      "at a crew post, the line says the sample is standing in");
  }
  const crewNames = new Set(room.crew.map((c) => c.role));
  for (const member of room.cast) {
    assert.ok(!crewNames.has(member.name), "a cast member never stands among the record crew");
  }
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(/g\.name = "hearth-room-cast"/.test(src),
    "cast figures stand under their own name in the scene");
  assert.ok(/function buildSpark[\s\S]{0,200}state\.companion/.test(src),
    "the keeper's Spark's figure is built from the record's companion alone");
  assertRoomWritesNoRecord(src, "the room still writes no record — the cast is never recorded");
});

/* ── The heart always there (Aaron's direction, Nov 30, 2026) ──
 * "Make the hearth always there. And add in some animations.
 * The the hearth is running the sphere." The heart burns
 * partly in the keeper's Spark's own colours; today's gold
 * thread stands on the plate in the year being lived; a lit
 * rim rides the rim in every state; embers rise slowly above
 * the flame, seed-grown; and under the shed and in the still
 * mode the heart sheds its animation first — never its
 * presence. */

test("heart: with no Spark the tint is the centre's standing mix, unchanged", () => {
  const moon = 0x3f8fd2; // Water
  const t = centre.heartTintFor({ moonTint: moon, sparkGlow: null, sparkBody: null });
  assert.equal(t.flame, centre.mixHex(moon, centre.COLORS.centerGlow, 0.3),
    "flame: the standing Moon mix stands");
  assert.equal(t.bed, centre.mixHex(moon, centre.COLORS.centerGlow, 0.45),
    "bed: the standing Moon mix stands");
  const bare = centre.heartTintFor({});
  assert.equal(bare.flame, centre.COLORS.centerGlow, "no Moon known — the held light stands");
  assert.equal(bare.bed, centre.COLORS.centerGlow);
});

test("heart: the Spark's own colours reach the flame and the bed", () => {
  const moon = centre.COLORS.centerGlow; // neutral Moon: any shift is the Spark's alone
  const glow = 0x53a8ea;
  const body = 0xe8762c;
  const plain = centre.heartTintFor({ moonTint: moon, sparkGlow: null, sparkBody: null });
  const lit = centre.heartTintFor({ moonTint: moon, sparkGlow: glow, sparkBody: body });
  assert.equal(lit.flame, centre.mixHex(plain.flame, glow, 0.35),
    "the flame takes the palette's glow at the named share");
  assert.equal(lit.bed, centre.mixHex(plain.bed, body, 0.25),
    "the bed takes the palette's body at the named share");
  assert.notEqual(lit.flame, plain.flame, "the flame is not the neutral flame");
  assert.notEqual(lit.bed, plain.bed, "the bed is not the neutral bed");
  // Partly, never wholly: the heart's colours stay between
  // the held light and the Spark's colours.
  const mid = centre.heartTintFor({ moonTint: moon, sparkGlow: glow, sparkBody: null });
  assert.equal(mid.bed, plain.bed, "glow alone never touches the bed");
});

test("heart: today's gold thread stands in the year being lived, at today's angle", () => {
  const t = centre.goldThreadFor({ shownYear: 2, todayYear: 2, todayPatternDay: 92 });
  assert.ok(t, "the thread stands");
  assert.equal(t.patternDay, 92);
  assert.equal(t.angle, (92 / 364) * Math.PI * 2,
    "today's angle is the banked embers' own convention");
  const other = centre.goldThreadFor({ shownYear: 1, todayYear: 2, todayPatternDay: 92 });
  assert.equal(other, null, "another year: no thread — today is not in that year");
  assert.equal(centre.goldThreadFor({ shownYear: 2, todayYear: 2, todayPatternDay: 0 }), null);
  assert.equal(centre.goldThreadFor({ shownYear: 2, todayYear: 2, todayPatternDay: 365 }), null);
  assert.equal(centre.goldThreadFor({ shownYear: 2, todayYear: 2, todayPatternDay: null }), null);
  const unknown = centre.goldThreadFor({ shownYear: null, todayYear: null, todayPatternDay: 227 });
  assert.ok(unknown, "years unknown — the thread stands on the day alone");
});

test("heart: the rising embers are seed-grown — same seed, same embers", () => {
  const a = centre.risingEmbersFor("SPK1-test-seed");
  const b = centre.risingEmbersFor("SPK1-test-seed");
  assert.deepEqual(a, b, "the same seed grows the same embers on every load");
  assert.equal(a.length, centre.RISING_EMBER_COUNT);
  assert.equal(a.length, 18);
  const c = centre.risingEmbersFor("SPK1-another-seed");
  assert.notDeepEqual(a, c, "another keeper's seed grows another sky");
  const visitor = centre.risingEmbersFor(null);
  assert.equal(visitor.length, 18, "no record — the hearth's own embers still rise");
  for (const m of a) {
    assert.ok(m.angle >= 0 && m.angle < Math.PI * 2, "angle in range");
    assert.ok(m.radius >= 0.088 && m.radius <= 0.108, "radius around the fire ring (Dec 12, 2026: the motes climb beside the globe, never inside it)");
    assert.ok(m.phase >= 0 && m.phase < 1, "phase in range");
    assert.ok(m.speed >= 0.05 && m.speed <= 0.1, "a slow climb");
  }
  assert.ok(a.some((m) => m.gold) && a.some((m) => !m.gold), "some burn gold, most burn ember");
});

test("heart: source pins — the rim, the thread, and the presence law", () => {
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(/hearth-centre-lit-rim/.test(src), "the lit rim stands under its own name");
  assert.ok(/hearth-centre-gold-thread/.test(src), "the gold thread stands under its own name");
  assert.ok(!/litRim\.visible\s*=/.test(src), "nothing ever turns the lit rim off");
  assert.ok(!/goldThread\.visible\s*=\s*false/.test(src),
    "the thread is never hidden outright — it yields only to the room standing");
  assert.ok(!/parts\.embers\.material\.opacity = shed/.test(src),
    "the shed no longer dims the heart's embers");
  assert.ok(!/flame\.material\.opacity = shed/.test(src),
    "the shed no longer dims the heart's flame");
  assert.ok(/const heartStill = reduced \|\| shed;/.test(src),
    "still mode and shed together hold the heart's animation");
  assert.ok(/shownYear: shown\.patternYear \|\| shown\.selectedYear/.test(src),
    "the record-facing year is the shown Pattern year, not the civil year");
  assert.equal((src.match(/new THREE\.Points\(/g) || []).length, 1,
    "still one point draw — the rising embers fold into the banked embers' draw");
  assertRoomWritesNoRecord(src, "the heart still writes no record");
  assert.ok(!/PointLight/.test(src), "still zero added dynamic lights");
});

test("heart: the fire stands outside the globe — the Dec 12, 2026 repair pin", () => {
  // Aaron, Dec 12, 2026: "The hearth is not properly showing...
  // The hearth should always just stay visible." The fire used
  // to burn at the pin (radius 0.024) directly under the centre
  // globe (radius 0.08, materials), hidden by it from every
  // camera. These pins hold the repair: every standing piece
  // of the fire — the flames' ring, the bed, the rising motes'
  // climb — stands at or outside the globe's own radius, read
  // from the materials file itself so the two can never drift
  // back under the globe silently.
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  const mat = fs.readFileSync(path.join(root, "docs/assets/js/sphere/living-time-sphere-materials.js"), "utf8");
  const globe = /globeRadius:\s*([0-9.]+)/.exec(mat);
  assert.ok(globe, "the globe's radius stands in the materials");
  const globeRadius = Number(globe[1]);
  const flameRing = /Math\.sin\(angle\) \* ([0-9.]+), PLATE_Y \+ 0\.044, -Math\.cos\(angle\) \* \1/.exec(src);
  assert.ok(flameRing, "the flames stand in their ring at the raised base");
  assert.ok(Number(flameRing[1]) > globeRadius,
    "the flame ring stands outside the globe's radius");
  const bed = /new THREE\.RingGeometry\(([0-9.]+), ([0-9.]+), 40\)/.exec(src);
  assert.ok(bed, "the ember bed is the annulus under the flames");
  assert.ok(Number(bed[1]) >= globeRadius,
    "no part of the bed hides under the globe");
  for (const m of centre.risingEmbersFor("SPK1-test-seed")) {
    assert.ok(m.radius > globeRadius,
      "every rising mote climbs outside the globe");
  }
  assert.ok(/const flameCount = 13;/.test(src),
    "thirteen flames stand in the ring, one for each Moon");
  // The taller pin (Dec 12, 2026, the bigger step): the guard
  // is re-derived against the pin's height, not only the
  // globe's radius. The globe rides at globeHeight; its
  // underside stands globeHeight − globeRadius above the
  // plate. That open band must be at least a full flame tall
  // — the cone's own height, read from the hearth source —
  // so the whole flame stands in the open beneath the ball,
  // ringing the pin, and none of it is hidden behind the
  // globe's curve. Lower the pin back and this pin fails:
  // at the old 0.115 the band was 0.035 against a 0.085
  // flame, which is the buried fire Aaron photographed.
  const height = /globeHeight:\s*([0-9.]+)/.exec(mat);
  assert.ok(height, "the globe's height stands in the materials");
  const globeHeight = Number(height[1]);
  const cone = /new THREE\.ConeGeometry\(([0-9.]+), ([0-9.]+), 5\)/.exec(src);
  assert.ok(cone, "the flame cone stands in the hearth source");
  const flameHeight = Number(cone[2]);
  assert.ok(globeHeight - globeRadius >= flameHeight,
    "the open band beneath the lifted globe is at least a full flame tall");
});

/* ── The Hearth's life (Dec 3, 2026): the rota, the welcome,
 * the remembering. Each drawn from record truth alone. ────── */

function fakeStore(seedData = {}) {
  const map = new Map(Object.entries(seedData));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    has: (k) => map.has(k),
  };
}

test("life: an entry is feeding work only when its title speaks of feeding", () => {
  assert.equal(centre.isFeedingEntry({ title: "Feed the goats", status: "planned" }), true);
  assert.equal(centre.isFeedingEntry({ title: "Morning feeding", status: "planned" }), true);
  assert.equal(centre.isFeedingEntry({ title: "feed", status: "planned" }), true);
  assert.equal(centre.isFeedingEntry({ title: "Feedback session", status: "planned" }), false);
  assert.equal(centre.isFeedingEntry({ title: "Water the garden", status: "planned" }), false);
  assert.equal(centre.isFeedingEntry({ title: "Feed the goats", status: "cancelled" }), false);
  assert.equal(centre.isFeedingEntry(null), false);
});

test("life: the rota is read from the one timeline — today plainly, the week by day", () => {
  const entries = [
    { title: "Feed the chickens", civilDate: "2026-12-03", time: null, status: "planned" },
    { title: "Feed the goats", civilDate: "2026-12-03", time: "07:00", status: "planned" },
    { title: "Feed the goats", civilDate: "2026-12-04", time: "07:00", status: "planned" },
    { title: "Feed the goats", civilDate: "2026-12-11", time: "07:00", status: "planned" },
    { title: "Feed the goats", civilDate: "2026-12-05", time: "07:00", status: "cancelled" },
    { title: "Close the day", civilDate: "2026-12-03", time: "19:00", status: "planned" },
  ];
  const rota = centre.feedingRotaFor(entries, "2026-12-03");
  assert.ok(rota, "the rota stands");
  assert.equal(rota.week.length, 7, "the week is seven days from today");
  assert.equal(rota.week[0].label, "Thursday, December 3");
  assert.deepEqual(rota.today.map((e) => e.title), ["Feed the chickens", "Feed the goats"],
    "today's feeding, in the timeline's own order");
  assert.equal(rota.weekCount, 3, "the day outside the week and the cancelled entry do not stand");
  assert.equal(rota.daysWith, 2);
  assert.equal(centre.feedingTodayLine(rota),
    "Today's feeding: Feed the chickens; Feed the goats — 07:00.");
  const lines = centre.feedingWeekLines(rota);
  assert.equal(lines[0], "The feeding rota, this week:");
  assert.ok(lines.some((l) => l.startsWith("Thursday, December 3 — Feed the chickens; Feed the goats — 07:00")));
  assert.ok(lines.some((l) => l.startsWith("Friday, December 4 — Feed the goats")));
  assert.equal(centre.feedingRotaFor(null, "2026-12-03"), null, "no read — no rota");
  assert.equal(centre.feedingRotaFor(entries, "not-a-date"), null);
});

test("life: an empty rota says so plainly, at the desk and in the log", () => {
  const rota = centre.feedingRotaFor([], "2026-12-03");
  assert.equal(centre.feedingTodayLine(rota), "No feeding stands written for today.");
  assert.deepEqual(centre.feedingWeekLines(rota),
    ["The feeding rota stands empty this week — nothing written."]);
  const room = centre.roomContentsFor({ sparkRecord: null, wholeRecord: null, rota });
  assert.equal(room.rota, rota, "the room's contents carry the read rota");
  const unread = centre.roomContentsFor({ sparkRecord: null, wholeRecord: null });
  assert.equal(unread.rota, null, "unread is null, never an invented empty");
});

test("life: the arrival mark is taken only by the Spark it names, and spent once", () => {
  const store = fakeStore({
    [centre.ARRIVAL_KEY]: JSON.stringify({ seed: "seed-a", name: "Luor", via: "passport" }),
  });
  const mark = centre.takeArrivalMark(store, "seed-a");
  assert.deepEqual(mark, { name: "Luor", via: "passport" });
  assert.equal(store.has(centre.ARRIVAL_KEY), false, "the take removes the mark");
  assert.equal(centre.takeArrivalMark(store, "seed-a"), null, "spent — it does not greet twice");

  const foreign = fakeStore({
    [centre.ARRIVAL_KEY]: JSON.stringify({ seed: "seed-b", name: "Other", via: "passport" }),
  });
  assert.equal(centre.takeArrivalMark(foreign, "seed-a"), null,
    "a mark naming another Spark greets no one here");
  assert.equal(foreign.has(centre.ARRIVAL_KEY), false, "the stale mark is cleared silently");

  const corrupt = fakeStore({ [centre.ARRIVAL_KEY]: "{not json" });
  assert.equal(centre.takeArrivalMark(corrupt, "seed-a"), null);
  assert.equal(centre.takeArrivalMark(null, "seed-a"), null);
});

test("life: the welcome is spoken in plain words, by the road the Spark came in on", () => {
  assert.equal(centre.welcomeLineFor({ name: "Luor", via: "passport" }),
    "Welcomed home at the fire: Luor came in by passport, whole, with everything it carries — the fire burns in its colours.");
  assert.match(centre.welcomeLineFor({ name: "Luor", via: "account" }), /was seated here from your account/);
  assert.match(centre.welcomeLineFor({}), /^Welcomed home at the fire: Your Spark /);
});

test("life: spoken days are kept by seed, and a day once spoken is not spoken again", () => {
  const store = fakeStore();
  assert.deepEqual(centre.spokenDaysFor(store, "seed-a"), []);
  assert.equal(centre.markDaySpoken(store, "seed-a", 92), true);
  assert.equal(centre.markDaySpoken(store, "seed-a", 92), true, "marking twice keeps one mark");
  assert.deepEqual(centre.spokenDaysFor(store, "seed-a"), [92]);
  assert.deepEqual(centre.spokenDaysFor(store, "seed-b"), [], "another Spark's spoken days are its own");
  assert.equal(centre.markDaySpoken(store, "seed-a", 0), false, "no such Pattern day");
  assert.equal(centre.markDaySpoken(null, "seed-a", 92), false);
});

test("life: the remembering picks a witnessed day — never today, never one already spoken", () => {
  const moons = [{ name: "Seed Flame" }, { name: "Root Waters" }, { name: "Breath Gate" }, { name: "Stone Witness" }];
  const record = { seed: "seed-a", daysSeen: [10, 92, 200], practiceDays: [92] };
  const base = {
    record, genesisPd: 92, todayPatternDay: 231, moonsData: moons,
    seedText: "seed-a", todayCivil: "2026-12-03",
  };
  const pick = centre.rememberingPickFor({ ...base, spokenDays: [] });
  assert.ok([10, 92, 200].includes(pick.patternDay), "the pick is a witnessed day of the record");
  const again = centre.rememberingPickFor({ ...base, spokenDays: [] });
  assert.equal(again.patternDay, pick.patternDay, "the seeded choice is reproducible, not dressed as chance");
  const last = centre.rememberingPickFor({ ...base, spokenDays: [10, 200] });
  assert.equal(last.patternDay, 92);
  assert.equal(last.moon, 4, "Pattern Day 92 stands in Moon 4");
  assert.equal(last.moonDay, 8, "Pattern Day 92 is Day 8 of its Moon");
  assert.equal(last.moonName, "Stone Witness");
  assert.equal(last.practice, true, "a practice day is marked from the record");
  assert.equal(last.birth, true, "the birth day is marked from the record");
  assert.equal(centre.rememberingPickFor({ ...base, spokenDays: [10, 92, 200] }), null,
    "every day spoken — the fire says nothing");
  assert.equal(centre.rememberingPickFor({
    ...base, record: { seed: "s", daysSeen: [231], practiceDays: [] }, spokenDays: [],
  }), null, "today alone witnessed — today is never the remembering");
  assert.equal(centre.rememberingPickFor({ ...base, record: null, spokenDays: [] }), null,
    "no record — the fire says nothing");
});

test("life: the remembering's line names the day with what stands on it, from the record alone", () => {
  const pick = { patternDay: 92, moon: 4, moonDay: 8, moonName: "Stone Witness", practice: true, birth: false };
  const line = centre.rememberingLineFor(pick, ["Feed the goats"]);
  assert.match(line, /^The fire remembers: Pattern Day 92 — Moon 4 · Stone Witness, Day 8 — stands witnessed in your keeping\./);
  assert.match(line, /Its ember burns gold — a practice day\./);
  assert.match(line, /Standing on it: Feed the goats\./);
  const bare = centre.rememberingLineFor({ ...pick, practice: false }, []);
  assert.ok(!/Standing on it/.test(bare), "nothing standing — nothing claimed");
  assert.equal(centre.rememberingLineFor(null, []), null);
});

test("life: source pins — the rota reads the one planner, the welcome rides the seating roads", () => {
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(/CodexLivingPlanner/.test(src) && /SparkScheduleCore/.test(src),
    "the rota is read through the planner and the schedule core — the door's own doors");
  assert.ok(/sof:spark-seated/.test(src), "the live seating word is heard");
  assert.ok(/hearth-centre-voice/.test(src), "the fire speaks through its own quiet element");
  const passport = fs.readFileSync(path.join(root, "docs/assets/js/spark-passport.js"), "utf8");
  assert.ok(/sof\.hearth\.arrival\.v1/.test(passport) && /sof:spark-seated/.test(passport),
    "the passport door's move-in leaves the mark and speaks the word");
  const dealer = fs.readFileSync(path.join(root, "docs/assets/js/spark-account-record.js"), "utf8");
  assert.ok(/sof\.hearth\.arrival\.v1/.test(dealer) && /sof:spark-seated/.test(dealer),
    "the account dealer's restore leaves the mark and speaks the word");
  const css = fs.readFileSync(path.join(root, "docs/assets/css/sphere-hearth-centre.css"), "utf8");
  assert.ok(/\.hearth-centre-voice/.test(css), "the voice element is dressed in the room's own sheet");
});

test("plate watch: source pins — the company stands on the plate, life sheds last, the Hearth hour tends the fire", () => {
  // Dec 15, 2026 (Aaron: the sparks in the Hearth "don't
  // stand around" — and from the phone they could not be
  // seen at all, parented under a room that stands only
  // during a visit). The cure's pins:
  const src = fs.readFileSync(path.join(root, "docs/assets/js/sphere-hearth-centre.js"), "utf8");
  assert.ok(/plateCrewGroup: null/.test(src),
    "the plate watch has its own standing group in the state");
  assert.ok(/hearth-centre-plate-watch/.test(src),
    "the plate watch stands under its own name");
  assert.ok(/function placeCrewGroup\(\)/.test(src),
    "the one crew group is placed by the room's standing");
  assert.ok(/state\.roomStanding \? state\.roomGroup : state\.plateCrewGroup/.test(src),
    "the crew stands in the room when it stands, on the plate when it does not");
  assert.ok(/state\.group\.add\(state\.plateCrewGroup\)/.test(src),
    "the plate watch hangs on the plate's own group, not the room's");
  assert.ok(/placeCrewGroup\(\);\n    placeCrewGroup|placeCrewGroup\(\);/.test(src)
    && (src.match(/placeCrewGroup\(\)/g) || []).length >= 3,
    "the placement is kept at build and at every room-standing change");
  assert.ok(!/glowSprite\.visible = !shed/.test(src),
    "the figures' glow no longer goes with the dressing shed — life sheds last");
  assert.ok(/Life sheds last/.test(src),
    "the shed order is named in the render: dressing, glow, motion");
  assert.ok(/function hearthHourStands\(\)/.test(src)
    && /Grand13\.dayTurn/.test(src) && /hourName === "Hearth"/.test(src),
    "the Hearth hour is read from Grand13, the one authority");
  assert.ok(/const tendFire = .*isFirePost\(part\) && hearthHourStands\(\)/.test(src),
    "at the Hearth hour the fire-post company's round stands at the fire");
  assert.ok(/!state\.roomStanding && state\.crewGroup\) targets\.push\(state\.crewGroup\)/.test(src),
    "a figure on the plate answers a tap with its own line");
  assertRoomWritesNoRecord(src, "the plate watch still writes no record");
});
