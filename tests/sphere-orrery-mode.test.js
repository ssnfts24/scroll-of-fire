"use strict";

/*
 * Orrery Mode for the Living Sphere (Dec 2, 2026; reworked
 * the same day on Aaron's verdict).
 *
 * The first build was a second instrument: a flat canvas
 * panel that hid the Sphere. Aaron ruled the mode must be
 * the actual Sphere with its view changed. These pins hold
 * the rework to that shape:
 *
 *   (a) the fixtures hold through the repo's own engine, and
 *       the module resolves every Pattern position through
 *       SOFTemporalCursor, carrying no conversion of its own
 *       and committing no picks at all (picks are the
 *       Sphere's own interaction now);
 *   (b) the view is a named camera state: entering saves the
 *       keeper's standing camera state whole and turns the
 *       eye to the instrument's own straight-down limit,
 *       exiting restores the saved state whole, and the
 *       shipped roads (a deliberate setMode, a centre entry)
 *       end the view from inside the camera;
 *   (c) the field is a true sphere-torus: streamlines
 *       confined to the envelope sphere, poles on the axis,
 *       no twist at the equator so a planet stands at its
 *       true longitude, the vortex twist peaking at the
 *       poles;
 *   (d) planet positions come from the protected positions
 *       layer, called, never edited, and the framing says
 *       what the prototype says: cycles compared, not to
 *       scale, a showing geometry and not a claim about
 *       physical fields;
 *   (e) the footprint stays a companion layer's: the same
 *       two late-load lines in the page, a stylesheet that
 *       never hides or reframes the instrument, and a module
 *       that writes nothing anywhere (its one record touch
 *       is the read-only Spark palette road the Hearth also
 *       walks, fenced by the read-only pin in this suite);
 *   (f) visible copy holds the wording standard: no em
 *       dashes, no en dashes.
 *
 * The fix round (Dec 2, 2026, 12:38 PST, Aaron's phone
 * test of the rework) adds its own pins inside (e) and
 * the budget suite: the field stands in the standard
 * view at presence strength with the carriers rested,
 * and the framing card is cut to a line seated with the
 * toggle. Both changes are Aaron's word superseding the
 * rework's mode-off purity and its card; the pins record
 * the new shape, not the old.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");

const MODULE = "docs/assets/js/sphere-orrery-mode.js";
const SHEET = "docs/assets/css/sphere-orrery-mode.css";
const PAGE = "docs/living-time-sphere.html";
const CAMERA = "docs/assets/js/sphere/living-time-sphere-camera.js";

const engineScripts = [
  "docs/assets/js/calendar/pattern-calendar-version.js",
  "docs/assets/js/calendar/pattern-calendar-data.js",
  "docs/assets/js/calendar/pattern-calendar-format.js",
  "docs/assets/js/calendar/pattern-calendar-boundary.js",
  "docs/assets/js/calendar/pattern-calendar.js"
];

function loadEngine() {
  const context = { Date, Intl, URL, URLSearchParams, console };
  context.globalThis = context;
  context.window = context;
  engineScripts.forEach((script) => vm.runInNewContext(read(script), context));
  return context.PatternCalendar;
}

const api = require(path.join(root, MODULE));

test("orrery mode: Aaron's fixtures hold through the repo's own engine", () => {
  const PC = loadEngine();
  const at = (y, m, d) =>
    PC.fromCivilDate({ date: new Date(Date.UTC(y, m - 1, d, 12, 0, 0)), timeZone: "UTC", boundaryMode: "midnight" });

  const july = at(2026, 7, 17);
  assert.equal(july.dayOfPatternYear, 92);
  assert.equal(july.moon, 4);
  assert.equal(july.day, 8);

  const sept = at(2026, 9, 15);
  assert.equal(sept.dayOfPatternYear, 152);
  assert.equal(sept.moon, 6);
  assert.equal(sept.day, 12);

  const dec = at(2026, 12, 2);
  assert.equal(dec.dayOfPatternYear, 230);
  assert.equal(dec.moon, 9);
  assert.equal(dec.day, 6);

  const doot = at(2027, 4, 16);
  assert.equal(doot.dayOfPatternYear, null, "the Day Out of Time is never numbered");
  assert.equal(doot.isDayOutOfTime, true);
  assert.equal(doot.isDeepTimeDay, false);

  const deep = at(2028, 4, 16);
  assert.equal(deep.isDeepTimeDay, true, "the Deep Time Day appears in the leap span");
});

test("orrery mode: the module walks the canonical road and writes nothing", () => {
  const src = read(MODULE);
  assert.ok(src.includes("SOFTemporalCursor"), "the cursor is the module's only clock");
  assert.ok(src.includes("resolvePosition"), "positions resolve through the cursor gateway");
  assert.ok(src.includes("addChangeListener"), "the mode follows the cursor's own change road");
  assert.ok(!src.includes("setDate"), "the module commits no picks: picking is the Sphere's own interaction");
  assert.ok(!src.includes("fromCivilDate"), "the module never converts a date itself");
  assert.ok(!src.includes("convertEffectiveDate"), "the module carries no engine arithmetic");
  assert.ok(!src.includes(".setItem("), "the module writes no storage");
  assert.ok(!src.includes("sessionStorage"), "the module touches no session storage");
  assert.ok(!src.includes("indexedDB"), "the module opens no record store");
  assert.ok(!src.includes("document.cookie"), "the module sets no cookies");
});

test("orrery mode: the field is a true sphere-torus, confined and untwisted at the equator", () => {
  const { loopPoint, loopArcPoints, streamlinePoints, ENVELOPE, TWIST } = api;
  assert.equal(ENVELOPE, 1.8);
  assert.ok(TWIST > 0 && TWIST < 1, "a gentle vortex twist, named in one place");

  // Poles stand on the axis at the envelope's reach.
  const top = loopPoint(1.4, 0, 0.7);
  assert.ok(Math.abs(top.x) < 1e-9 && Math.abs(top.z) < 1e-9 && Math.abs(top.y - ENVELOPE) < 1e-9, "theta 0 is the top pole");
  const bottom = loopPoint(1.4, Math.PI, 0.7);
  assert.ok(Math.abs(bottom.x) < 1e-9 && Math.abs(bottom.z) < 1e-9 && Math.abs(bottom.y + ENVELOPE) < 1e-9, "theta PI is the bottom pole");

  // No point of any loop leaves the envelope sphere.
  for (const reach of [0.62, 1.24, 1.56, 1.75, ENVELOPE]) {
    for (const p of loopArcPoints(reach, 1.234, 60)) {
      const d = Math.sqrt(p.x * p.x + p.y * p.y + p.z * p.z);
      assert.ok(d <= ENVELOPE + 1e-9, "loop point inside the envelope: " + d);
    }
  }

  // At the equator the twist is zero: the point stands at
  // the loop's own azimuth, at the loop's reach. This is
  // what lets a planet stand at its true longitude.
  const az = 2.1;
  const eq = loopPoint(1.56, Math.PI / 2, az);
  assert.ok(Math.abs(eq.y) < 1e-9, "the equator crossing stands in the plane");
  assert.ok(Math.abs(eq.x - Math.sin(az) * 1.56) < 1e-9, "equator x at the pure azimuth");
  assert.ok(Math.abs(eq.z + Math.cos(az) * 1.56) < 1e-9, "equator z at the pure azimuth");

  // The twist peaks at the poles: a loop near the top pole
  // has turned away from its meridian plane.
  const nearPole = loopPoint(1.2, 0.35, 0);
  const untwisted = { x: 1.2 * Math.sin(0.35) * Math.sin(0), z: -1.2 * Math.sin(0.35) * Math.cos(0) };
  assert.ok(Math.abs(nearPole.x - untwisted.x) > 0.01, "the vortex swirl is real near the pole");

  // A streamline is born at the Hearth, leaves by the top
  // pole, and returns to the Hearth.
  const pathPts = streamlinePoints(1.4, 0.9);
  assert.deepEqual([pathPts[0].x, pathPts[0].y, pathPts[0].z], [0, 0, 0], "born at the centre");
  assert.deepEqual([pathPts[pathPts.length - 1].x, pathPts[pathPts.length - 1].y, pathPts[pathPts.length - 1].z], [0, 0, 0], "returns to the centre");
  const poleIdx = pathPts.findIndex((p) => Math.abs(p.y - ENVELOPE) < 1e-9);
  assert.ok(poleIdx > 0, "the streamline passes through the top pole");
});

test("orrery mode: echo years stand at the golden angle along the flow", () => {
  const { GOLDEN_ANGLE, echoAzimuth } = api;
  assert.ok(Math.abs(GOLDEN_ANGLE - (137.5 * Math.PI) / 180) < 1e-12, "Aaron's stated golden angle: 137.5 degrees");
  const dayAz = 1.1;
  const azs = [1, 2, 3, 4].map((k) => echoAzimuth(dayAz, k));
  for (let i = 1; i < azs.length; i++) {
    assert.ok(Math.abs((azs[i] - azs[i - 1]) - GOLDEN_ANGLE) < 1e-12, "each echo year turns one golden angle from the year before it");
  }
  // No year ever sits directly behind another: no two echo
  // azimuths agree around the circle, checked across the
  // first forty steps of the spiral this placement seeds.
  const seen = new Set();
  for (let k = 1; k <= 40; k++) {
    const turned = ((echoAzimuth(0, k) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const key = Math.round(turned * 1e6);
    assert.ok(!seen.has(key), "step " + k + " repeats an earlier azimuth");
    seen.add(key);
  }
  const src = read(MODULE);
  assert.ok(src.includes("echoAzimuth"), "the placement law is one named road in the module");
  assert.ok(src.includes("137.5"), "the golden angle is stated in the module, not buried in a formula");
});

test("orrery mode: the camera's Orrery view saves and restores the keeper's state whole", () => {
  const camPath = require.resolve(path.join(root, CAMERA));
  delete require.cache[camPath];
  require(camPath);
  const cam = globalThis.LivingTimeSphereCamera;
  assert.equal(typeof cam.enterOrrery, "function");
  assert.equal(typeof cam.exitOrrery, "function");
  assert.equal(typeof cam.isOrreryActive, "function");

  const lookAts = [];
  const THREEStub = {
    PerspectiveCamera: class {
      constructor(fov, aspect) {
        this.fov = fov;
        this.aspect = aspect;
        this.position = { set() {} };
      }
      lookAt(x, y, z) { lookAts.push([x, y, z]); }
      updateProjectionMatrix() {}
    },
    Vector3: class {
      constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
      set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    }
  };
  cam.create(THREEStub, 1100, 1000);
  cam.setState({ dist: 3.1, phi: 0.9, theta: 1.234, targetX: 0.1, targetY: 0.02, targetZ: -0.05 });
  const before = cam.getState();

  assert.equal(cam.enterOrrery(1000), true, "the view is entered by the keeper's act");
  assert.equal(cam.isOrreryActive(), true);
  assert.equal(cam.enterOrrery(1100), false, "entering twice is refused");
  cam.tick(1000 + 1300);
  const standing = cam.getState();
  assert.ok(Math.abs(standing.phi - 1.5) < 1e-6, "the eye stands at the instrument's own straight-down limit");
  assert.ok(Math.abs(standing.theta - before.theta) < 1e-9, "the keeper's turning is kept");
  assert.ok(standing.dist >= before.dist && standing.dist <= 8, "the stance frames the field, inside the shipped zoom law");
  assert.deepEqual(lookAts[lookAts.length - 1], [0, 0, 0], "the eye rests on the centre");

  // A resize while the view stands never tightens the frame.
  const distAtStance = standing.dist;
  cam.resize(412, 892);
  assert.ok(cam.getState().dist >= distAtStance, "a portrait resize stands back to the field's fit, never in");

  assert.equal(cam.exitOrrery(5000), true);
  cam.tick(5000 + 1300);
  const restored = cam.getState();
  assert.ok(Math.abs(restored.dist - before.dist) < 1e-6, "distance restored whole");
  assert.ok(Math.abs(restored.phi - before.phi) < 1e-6, "phi restored whole");
  assert.ok(Math.abs(restored.theta - before.theta) < 1e-6, "theta restored whole");
  assert.deepEqual(lookAts[lookAts.length - 1], [0.1, 0.02, -0.05], "the target is restored whole");
  assert.equal(cam.exitOrrery(7000), false, "leaving twice is refused");

  // The shipped roads end the view from inside the camera.
  assert.equal(cam.enterOrrery(9000), true);
  cam.tick(9000 + 1300);
  cam.setMode("today", 12000);
  assert.equal(cam.isOrreryActive(), false, "a deliberate setMode ends the view");
  assert.equal(cam.enterOrrery(14000), true);
  cam.tick(14000 + 1300);
  cam.enterCentre(17000, false);
  assert.equal(cam.isOrreryActive(), false, "entering the centre ends the view");
  assert.equal(cam.isCentreActive(), true);
  cam.exitCentre(20000);
});

test("orrery mode: planet positions come from the protected positions layer", () => {
  const src = read(MODULE);
  assert.ok(src.includes("LivingTimePlanetaryPositions"), "the existing positions layer is called");
  assert.ok(src.includes("setLayerStates"), "the shared planetary rail is stood down through the renderer's own road");
  assert.ok(src.includes("cycles compared, not to scale"), "the bands carry the poster's own wording");
  assert.ok(src.includes("not a claim about physical fields"), "the field is labelled a showing geometry, honestly");
  // Earth by period motion is the only longitude the layer
  // computes itself, and it says so.
  assert.ok(src.includes("no geocentric"), "Earth's road is named in the module's own header");
});

test("orrery mode: a companion layer's footprint, and the instrument is never hidden", () => {
  assert.ok(fs.existsSync(path.join(root, MODULE)), "the module exists");
  assert.ok(fs.existsSync(path.join(root, SHEET)), "the stylesheet exists");
  const page = read(PAGE);
  assert.ok(
    page.includes('<script data-sphere-late data-src="assets/js/sphere-orrery-mode.js?v=20261202-1"></script>'),
    "the page late-loads the module with the other companion layers"
  );
  assert.ok(
    page.includes('<link data-sphere-late-css data-href="assets/css/sphere-orrery-mode.css?v=20261202-1">'),
    "the page late-loads the stylesheet with the other room sheets"
  );
  const sheet = read(SHEET);
  assert.ok(!sheet.includes(".sphere-canvas-wrap"), "the rework never steps the instrument aside");
  assert.ok(!sheet.includes("display: none") || sheet.includes("[hidden]"), "nothing of the Sphere's is hidden by this sheet");
  // The fix round's phone compaction dresses the stage
  // DOCK (the control row under the stage), never the
  // stage itself, and it stands only inside the phone
  // media query.
  assert.ok(sheet.includes("@media (max-width: 640px)"), "the phone compaction is width-scoped");
  assert.ok(sheet.indexOf(".sphere-stage-dock") > sheet.indexOf("@media (max-width: 640px)"), "the dock's dress is compacted only at phone width");
  const src = read(MODULE);
  assert.ok(!src.includes("createElement(\"canvas\")") && !src.includes("createElement('canvas')"), "no second instrument is drawn");
  assert.ok(!src.includes("sphere-orrery-panel"), "the flat panel is gone");
  assert.ok(!src.includes("sphere-stage-wrap"), "the page layer anchors only on classes the page actually carries");
  const pageSrc = read(PAGE);
  assert.ok(pageSrc.includes('class="sphere-mode-controls"'), "the page anchor the layer reads exists in the page itself");
  // The fix round (Aaron, Dec 2, 2026, 12:38 PST): the
  // screen-filling explanation card is cut to a line that
  // sits with the toggle in the mode group.
  assert.ok(src.includes("sphere-orrery-line"), "the framing stands as a line, not a card");
  assert.ok(!src.includes("sphere-orrery-caption-title"), "the card and its heading are gone");
  assert.ok(!src.includes("data-orrery-leave"), "the card's second leave button is gone; the toggle is the one road out");
  assert.ok(src.includes("controls.appendChild(caption)"), "the line seats in the mode group, with the toggle");
  assert.ok(src.includes("The Sphere, seen from above inside its field"), "the line answers what the keeper is looking at");
});

test("orrery mode: sound stands off by default; the one record touch is read-only", () => {
  const src = read(MODULE);
  assert.ok(src.includes("sound: false"), "sound starts off");
  assert.ok(src.includes("Sound: off"), "the toggle says so");
  assert.ok(src.includes("readStored"), "the Spark tint reads through the Hearth's own public road");
  assert.ok(!src.includes("saveStored") && !src.includes("serialize("), "the record is never written");
  assert.ok(src.includes("SparkWholeRecord"), "the tint road is named, so the Gate test can fence it exactly");
});

test("orrery mode: the visibility budget is a ladder, and the boot watch has no short fuse", () => {
  const src = read(MODULE);
  // The ladder, pinned at the materials themselves: the
  // same-day loop is the field's only full-strength element;
  // the ambient field is its quietest line; the carriers
  // stand between, at presence strength.
  assert.ok(src.includes("color: GOLD, transparent: true, opacity: 1.0"), "the touched day's line stands at full strength");
  assert.ok(src.includes("color: FIELD_BASE, transparent: true, opacity: 0.20"), "the ambient field stands quietest");
  assert.ok(src.includes("color: band.color, transparent: true, opacity: 0.45"), "planet loops stand at presence strength");
  assert.ok(src.includes("opacity: 0.22"), "echo loops stand faint, as context");
  assert.ok(src.includes("VISIBILITY BUDGET"), "the budget is written where the field is built");
  // The fix round's rung (Aaron, Dec 2, 2026, 12:38 PST:
  // "Why can't the torus always be visible?"): the field
  // stands in the standard view at the doctrine's presence
  // fraction of its full strength, set by one walk of the
  // strength registry; the carriers rest there, so the
  // planets are never drawn twice.
  assert.ok(src.includes("PRESENCE = 0.35"), "the standard view's rung is the doctrine's presence third");
  assert.ok(src.includes("applyStrengths"), "one walk sets the rung for both states");
  assert.ok(!src.includes("group.visible = state.on"), "the field no longer stands only while the view stands");
  assert.ok(src.includes("parts.planetLoops[band.id].visible = false"), "in the standard view the bands stand down; the renderer's rail draws the planets");
  // The boot watch stands until the shell lands: no 20
  // second cutoff may strand the mode without its toggle on
  // a slow device.
  assert.ok(!src.includes("}, 20000)"), "the boot observer carries no short fuse");
  assert.ok(src.includes("noteMounted"), "the mount road itself enables the toggle");
});

test("orrery mode: visible copy holds the wording standard", () => {
  const src = read(MODULE);
  const sheet = read(SHEET);
  assert.ok(!src.includes("—") && !src.includes("–"), "no em or en dashes in the module");
  assert.ok(!sheet.includes("—") && !sheet.includes("–"), "no em or en dashes in the stylesheet");
  assert.ok(src.includes("Day Out of Time"), "the intercalary day is named in plain words");
  assert.ok(src.includes("seen from above inside its field"), "the framing line names the view in plain words");
});
