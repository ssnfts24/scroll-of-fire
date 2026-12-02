/*
 * Layered Years — Stage 1 prototype (Nov 30, 2026).
 *
 * Aaron's direction (Nov 29, 2026, 15:25 PST): the whole-year view
 * opens into years as full designs on concentric shells; his gate
 * word for this stage (Nov 30, 2026, 07:58 PST): "Do all of that."
 * Design: your_files/sphere-layered-years-design-2026-11-29.md §9.
 *
 * These tests pin the module's pure logic: the standing window, the
 * strata radius law carried over exactly, the shell band derived
 * from the one design's lanes, the equinox thread's source rule
 * (computed records only — no record, no point), the year plate's
 * wording, and the gesture decisions. The module itself lives
 * outside the R1.7 protected directories and touches the scene
 * only through the extension host.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const api = require(path.join(root, "docs/assets/js/sphere-layered-years.js"));
const strata = require(path.join(root, "docs/assets/js/sphere/living-time-sphere-temporal-strata.js"));
require(path.join(root, "docs/assets/js/sphere/living-time-sphere-calendar-geometry.js"));
const geometry = globalThis.LivingTimeSphereCalendarGeometry;

test("layered years module exposes its identity", () => {
  assert.match(api.VERSION, /^layered-years\/0\.2\.0-equinox-made-better/);
  assert.equal(api.REFERENCE_RADIUS, strata.REFERENCE_RADIUS);
  assert.equal(api.state.enabled, true);
  assert.equal(api.state.standing, 3);
});

test("supported years fall back to the study range the records span", () => {
  // No AlignmentLedgerData in this test process: the fallback is the
  // study-range edges, civil 2014–2027 — the same span the bundled
  // equinox records cover (14 consecutive records, read at build).
  const years = api.supportedYears();
  assert.equal(years[0], 2014);
  assert.equal(years[years.length - 1], 2027);
  assert.equal(years.length, 14);
});

test("the standing window is the focus and its existing neighbours", () => {
  const supported = api.supportedYears();
  const mid = api.layerWindow(2026, supported);
  assert.deepEqual([...mid.years], [2025, 2026, 2027]);
  assert.deepEqual([...mid.neighbours], [2025, 2027]);
  // At the record's edges fewer stand — the stack never re-centres.
  assert.deepEqual([...api.layerWindow(2014, supported).years], [2014, 2015]);
  assert.deepEqual([...api.layerWindow(2027, supported).years], [2026, 2027]);
  // A focus outside the records clamps to the nearest recorded year.
  assert.equal(api.clampFocus(1990, supported), 2014);
  assert.equal(api.clampFocus(2990, supported), 2027);
});

test("layer radii are the strata radius law over the layered window", () => {
  const supported = api.supportedYears();
  for (const focus of [2014, 2019, 2026, 2027]) {
    const win = api.layerWindow(focus, supported);
    const strataWindow = { start: win.start, end: win.end, reference: focus, count: win.count, years: win.years };
    for (const depth of [0.12, 0.22, 0.36]) {
      for (const year of win.years) {
        assert.equal(
          api.layerRadius(year, win, depth),
          strata.radiusForYear(year, strataWindow, depth),
          `radius parity focus=${focus} year=${year} depth=${depth}`
        );
      }
    }
  }
  const win = api.layerWindow(2026, supported);
  assert.equal(api.layerRadius(2026, win, 0.22), 1.24);
  assert.ok(api.layerRadius(2025, win, 0.22) < 1.24, "past years step inward");
  assert.ok(api.layerRadius(2027, win, 0.22) > 1.24, "future years step outward");
});

test("the shell band derives from the one design's week lanes", () => {
  // Week 1 sits at the band's inner edge, week 4 at its outer edge,
  // and the lanes rise with the week — read from the geometry
  // module itself, never from copied constants.
  const w1 = api.laneFactor(1, geometry); // Moon 1, day 1 (week 1)
  const w2 = api.laneFactor(8, geometry); // week 2
  const w4 = api.laneFactor(22, geometry); // week 4
  assert.ok(Math.abs(w1 - 0.972) < 1e-9);
  assert.ok(Math.abs(w4 - 1.028) < 1e-9);
  assert.ok(w1 < w2 && w2 < w4);
  // Without the geometry the shell falls back to the plain ring.
  assert.equal(api.laneFactor(100, null), 1);
});

test("shell day points keep the canonical angle of the design", () => {
  for (const day of [1, 92, 187, 364]) {
    const p = api.dayPoint(day, api.REFERENCE_RADIUS, geometry);
    const s = strata.pointAtPatternAngle(day, api.REFERENCE_RADIUS, 0.012);
    // Same direction from the centre; only the radius carries the lane.
    const cross = Math.abs(p.x * s.z - p.z * s.x);
    assert.ok(cross < 1e-9, `day ${day} stays on its canonical ray`);
    const r = Math.hypot(p.x, p.z);
    assert.ok(r >= api.REFERENCE_RADIUS * 0.972 - 1e-9 && r <= api.REFERENCE_RADIUS * 1.028 + 1e-9);
  }
});

test("the equinox thread is drawn only from computed records", () => {
  const supported = api.supportedYears();
  const win = api.layerWindow(2026, supported);
  const stub = (year) => ({ equinox: { patternPosition: { dayOfPatternYear: 180 + (year - 2025) } } });
  const p = api.equinoxPoint(2026, win, 0.22, stub);
  assert.equal(p.day, 181);
  const r = Math.hypot(p.x, p.z);
  assert.ok(Math.abs(r - (api.REFERENCE_RADIUS + 0.012)) < 1e-9, "the focus year's point rides the reference radius");
  // No record — no point, and no thread is faked.
  assert.equal(api.equinoxPoint(2026, win, 0.22, () => null), null);
  assert.equal(api.equinoxPoint(2026, win, 0.22, () => ({})), null);
  assert.equal(api.equinoxDayForRecord({ patternPosition: { dayOfPatternYear: 187 } }), 187);
  assert.equal(api.equinoxDayForRecord({ equinox: { patternPosition: { dayOfPatternYear: 0 } } }), null);
  assert.equal(api.equinoxDayForRecord(null), null);
});

test("the year plate names the focus both ways the record keeps it", () => {
  const supported = api.supportedYears();
  assert.equal(api.patternYearCount(2026), 1);
  assert.equal(api.patternYearWording(2026), "Pattern year 1");
  assert.equal(api.patternYearWording(2025), "1 year before Pattern year 1");
  assert.equal(api.patternYearWording(2014), "12 years before Pattern year 1");
  assert.equal(
    api.plateDetail(api.layerWindow(2026, supported)),
    "Pattern year 1 · 3 years standing · 2025–2027"
  );
  assert.equal(
    api.plateDetail(api.layerWindow(2014, supported)),
    "12 years before Pattern year 1 · 2 years standing · 2014–2015"
  );
});

test("scroll left moves the year up; scroll right moves it down", () => {
  assert.equal(api.wheelStepDirection(-120), 1);
  assert.equal(api.wheelStepDirection(120), -1);
  assert.equal(api.wheelStepDirection(-39), 0);
  assert.equal(api.wheelStepDirection(0), 0);
});

test("pinch opens and closes the standing pair, once per gesture", () => {
  assert.equal(api.pinchDecision(100, 118, 1), "open");
  assert.equal(api.pinchDecision(100, 85, 3), "close");
  assert.equal(api.pinchDecision(100, 118, 3), null, "already open — no second opening");
  assert.equal(api.pinchDecision(100, 85, 1), null, "already closed — the road to the centre is the camera's");
  assert.equal(api.pinchDecision(100, 100, 1), null);
  assert.equal(api.pinchDecision(0, 100, 1), null);
});

test("pinch route hands the gesture to the camera once the years have had their say (Dec 1, 2026)", () => {
  // The years still act first, at the same thresholds as ever.
  assert.equal(api.pinchRoute(100, 118, 1), "open");
  assert.equal(api.pinchRoute(100, 85, 3), "close");
  // Where no act can come of the gesture, the route is the camera's —
  // the nulls above, named: a spread at standing 3, a close at
  // standing 1. Before this route existed the bindings swallowed
  // those gestures whole and pinch-in from the far view went
  // nowhere (Aaron's tablet: "I'm unable to zoom all the way in").
  assert.equal(api.pinchRoute(100, 118, 3), "camera", "already open — the spread travels on to the centre");
  assert.equal(api.pinchRoute(100, 85, 1), "camera", "already closed — the close travels on out");
  assert.equal(api.pinchRoute(100, 240, 3), "camera", "a full spread from the far view reaches the camera");
  // Undecided gestures stay the years' a little longer.
  assert.equal(api.pinchRoute(100, 100, 1), null);
  assert.equal(api.pinchRoute(100, 110, 3), null, "a small spread has decided nothing yet");
  assert.equal(api.pinchRoute(100, 92, 1), null, "a small close has decided nothing yet");
  assert.equal(api.pinchRoute(0, 100, 1), null);
});

test("the low tier sheds Moon plates first, then thins days to anchors", () => {
  assert.deepEqual({ ...api.shedForTier("low") }, { arcs: false, anchorDays: true });
  assert.deepEqual({ ...api.shedForTier("high") }, { arcs: true, anchorDays: false });
  assert.deepEqual({ ...api.shedForTier("medium") }, { arcs: true, anchorDays: false });
  // Week anchors: moon days 1, 8, 15, 22 of every Moon.
  for (const d of [1, 8, 15, 22, 29, 36, 358]) assert.equal(api.isAnchorDay(d), true, `day ${d}`);
  for (const d of [2, 7, 9, 28, 364]) assert.equal(api.isAnchorDay(d), false, `day ${d}`);
});

test("witnessed days are validated the way the record's readers validate them", () => {
  assert.deepEqual(api.validDays([3, 1, 3, 0, 365, 2.5, "9", 364]), [1, 3, 364]);
  assert.deepEqual(api.validDays(null), []);
  assert.deepEqual(api.validDays(undefined), []);
});

test("the still mode honours the keeper's and the system's ask", () => {
  assert.equal(api.stillMode({ reducedMotion: true }), true);
  assert.equal(api.stillMode({ motionMode: "still" }), true);
  assert.equal(api.stillMode({ motionMode: "full" }), false);
  assert.equal(api.stillMode({}), false);
  assert.equal(api.stillMode(null), false);
});

test("the page carries the module beside the strata and its panel in the strata panel", () => {
  const html = fs.readFileSync(path.join(root, "docs/living-time-sphere.html"), "utf8");
  const strataTag = html.indexOf("living-time-sphere-temporal-strata.js");
  const layeredTag = html.indexOf("assets/js/sphere-layered-years.js?v=20261130-equinox1");
  assert.ok(strataTag > -1 && layeredTag > strataTag, "the layered module loads after the strata module");
  for (const id of ["sphere-layered-enabled", "sphere-layered-standing", "sphere-layered-prev", "sphere-layered-next", "sphere-layered-status"]) {
    assert.ok(html.includes(`id="${id}"`), `panel control #${id} stands in the page`);
  }
  const panelAt = html.indexOf('id="sphere-layered-years-panel"');
  const strataPanelAt = html.indexOf('id="sphere-strata-detail"');
  const inspectorAt = html.indexOf('id="sphere-strata-year-inspector"');
  assert.ok(strataPanelAt > -1 && panelAt > strataPanelAt && inspectorAt > panelAt, "the panel sits inside the strata panel, before the year inspector");
});

test("the R1.7 guard carries the layered years declaration", () => {
  const guard = fs.readFileSync(path.join(root, "tests/homepage-sphere.test.js"), "utf8");
  assert.ok(guard.includes("layeredYearsDeclaredProtected"), "the declared set stands in the guard");
  assert.ok(guard.includes('changed.has(\n    "docs/assets/js/sphere-layered-years.js"\n  )'), "the declaration keys on the module outside the protected directories");
});
