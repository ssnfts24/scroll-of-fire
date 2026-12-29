"use strict";

/*
 * Homepage Live Sphere — the actual Living Time Sphere in the homepage
 * hero (Aaron's direction, Nov 17, 2026): just the sphere, easy
 * controls, the site's own calendar path for today, static-art fallback,
 * and zero edits to the R1.7 protected files.
 *
 * The module under test contains no calendar math: today's coordinate
 * comes from PatternCalendar.fromCivilDate (the same call the entry
 * overlay makes) and every position from the Observatory's own
 * LivingTimeSphereCalendarGeometry, loaded read-only. These tests load
 * the real modules into a VM and prove that wiring, including Aaron's
 * anchor fixtures.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const HTML = read("docs/index.html");
const CSS = read("docs/assets/css/homepage-sphere.css");
const JS = read("docs/assets/js/homepage-sphere.js");

function htmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

test("homepage sphere assets exist", () => {
  assert.ok(fs.existsSync(path.join(root, "docs/assets/js/homepage-sphere.js")));
  assert.ok(fs.existsSync(path.join(root, "docs/assets/css/homepage-sphere.css")));
});

test("homepage sphere assets are referenced only by Start Here, where the hero stands", () => {
  /* Front-page redesign (Dec 8, 2026), M1: the hero — and its
   * Sphere stage — stands on Start Here now; the assets follow
   * the stage, and no other page borrows them. */
  const referencing = htmlFiles(path.join(root, "docs"))
    .filter((file) => fs.readFileSync(file, "utf8").includes("homepage-sphere"))
    .map((file) => path.relative(root, file));
  assert.deepEqual(referencing, ["docs/start.html"]);
});

test("Start Here loads the assets after PatternCalendar and the calendar geometry", () => {
  const start = fs.readFileSync(path.join(root, "docs/start.html"), "utf8");
  assert.match(start, /<link rel="stylesheet" href="assets\/css\/homepage-sphere\.css\?v=[^"]+">/);
  assert.match(start, /<script defer src="assets\/js\/homepage-sphere\.js\?v=[^"]+"><\/script>/);
  const calendarAt = start.indexOf("assets/js/calendar/pattern-calendar.js");
  const geometryAt = start.indexOf("assets/js/sphere/living-time-sphere-calendar-geometry.js");
  const heroAt = start.indexOf("assets/js/homepage-sphere.js");
  assert.ok(calendarAt > -1 && heroAt > calendarAt, "homepage-sphere.js must load after pattern-calendar.js");
  assert.ok(geometryAt > -1 && heroAt > geometryAt, "homepage-sphere.js must load after the calendar geometry module");
});

test("hero carries the sphere stage, the static fallback art, and only the easy controls", () => {
  const start = fs.readFileSync(path.join(root, "docs/start.html"), "utf8");
  assert.match(start, /data-homepage-sphere/);
  assert.match(start, /data-hs-stage/);
  assert.match(start, /role="img"/);
  assert.match(start, /data-hs-fallback/);
  assert.ok(
    start.includes("assets/img/home/hero/home-codex-living-system-exact-13-final.webp"),
    "the existing static hero art remains as the fallback"
  );
  assert.match(start, /data-hs-toggle[^>]*>Pause rotation</);
  assert.match(start, /data-hs-today[^>]*>Today</);
  assert.match(start, /href="\.\/living-time-sphere\.html">Enter the Observatory</);
});

test("the guided hero survives: witness line and hero links intact", () => {
  const start = fs.readFileSync(path.join(root, "docs/start.html"), "utf8");
  assert.match(start, /data-living-witness/);
  assert.match(start, /<p class="living-witness-line is-active" data-source="docs\/start\.html">The Scroll does not begin with belief\.<\/p>/);
  for (const href of ["#first-visit", "./moons.html", "./ledger.html", "./covenant-caravan.html", "./shop.html"]) {
    assert.ok(start.includes(`href="${href}"`), `hero link ${href} must survive`);
  }
});

test("fallbacks are structural: reduced motion, WebGL probe, protected three.js vendored import", () => {
  assert.match(JS, /prefers-reduced-motion: reduce/);
  assert.match(JS, /getContext\("webgl2"\)/);
  assert.match(JS, /assets\/vendor\/three\/three\.module\.min\.js/);
  assert.match(JS, /IntersectionObserver/);
  assert.match(JS, /visibilitychange/);
  assert.match(CSS, /prefers-reduced-motion: reduce/);
  assert.match(CSS, /min-height: 44px/, "controls keep large tap targets");
  // The module drives visibility with the hidden attribute; the site's
  // display rules (hero img display:block, .hs-btn inline-flex) would
  // otherwise override it and leak the fallback art / dead controls.
  assert.match(CSS, /\[data-homepage-sphere\] \[hidden\] \{\s*display: none !important;/);
});

test("the opening view is the Observatory's settled view on phone widths too", () => {
  // The shared camera module trims its "today" distance to 1.9 on
  // phone-width viewports, cropping the disc in the hero frame. The
  // hero therefore hears the mount's renderer reports and, once the
  // 3D renderer is live, eases the camera to the settled framing —
  // distance 2.25, phi 0.78 — the same framing the Today button
  // restores. A first 3D attempt that fell back to the flat SVG face
  // (the page's 3D renderer is a singleton; a slow phone can also
  // time the init out) is retried as the hero re-enters view.
  assert.match(JS, /onRendererChange: onHeroRendererChange/);
  assert.match(JS, /const SETTLED_DISTANCE = 2\.25/);
  assert.match(JS, /const SETTLED_PHI = 0\.78/);
  assert.match(JS, /moveTo\(\{\s*dist: SETTLED_DISTANCE,\s*phi: SETTLED_PHI,/);
  assert.match(JS, /mountHandle\.activate\(\)/);
  assert.match(JS, /const stackPromise = loadSphereStack\(\)/);
});

test("the module carries no calendar math of its own", () => {
  assert.doesNotMatch(JS, /EPOCH_YEAR|epochForYear|Date\.UTC\(2026, 3, 17/);
  assert.match(JS, /PatternCalendar/);
  assert.match(JS, /fromCivilDate/);
  assert.match(JS, /LivingTimeSphereCalendarGeometry/);
  assert.match(JS, /calendarCell/);
});

// ── Behavioural core, against the real calendar + geometry modules ──

function loadCore() {
  const sandbox = {
    console,
    document: { querySelector: () => null },
    window: null
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  const files = [
    "docs/assets/js/calendar/pattern-calendar-version.js",
    "docs/assets/js/calendar/pattern-calendar-data.js",
    "docs/assets/js/calendar/pattern-calendar-format.js",
    "docs/assets/js/calendar/pattern-calendar-boundary.js",
    "docs/assets/js/calendar/pattern-calendar.js",
    "docs/assets/js/sphere/living-time-sphere-calendar-geometry.js",
    "docs/assets/js/homepage-sphere.js"
  ];
  for (const rel of files) {
    vm.runInContext(read(rel), sandbox, { filename: rel });
  }
  return sandbox;
}

test("today resolves through PatternCalendar — Aaron's fixtures hold", () => {
  const sandbox = loadCore();
  const core = sandbox.HomepageSphereCore;
  const calendar = sandbox.PatternCalendar;
  assert.ok(core && calendar, "core and PatternCalendar must load");

  const nov17 = core.resolveToday(calendar, new Date("2026-11-17T20:00:00Z"), "America/Los_Angeles");
  assert.equal(nov17.moon, 8);
  assert.equal(nov17.day, 19);
  assert.equal(nov17.dayOfPatternYear, 215);
  assert.equal(core.coordinateText(nov17), "Moon 8 · Day 19 · Pattern Day 215");

  const jul17 = core.resolveToday(calendar, new Date("2026-07-17T19:00:00Z"), "America/Los_Angeles");
  assert.equal(jul17.moon, 4);
  assert.equal(jul17.day, 8);
  assert.equal(jul17.dayOfPatternYear, 92);

  const sep15 = core.resolveToday(calendar, new Date("2026-09-15T19:00:00Z"), "America/Los_Angeles");
  assert.equal(sep15.moon, 6);
  assert.equal(sep15.day, 12);
  assert.equal(sep15.dayOfPatternYear, 152);
});

test("the model is the Observatory's geometry: 364 days, 13 Moons, today in place", () => {
  const sandbox = loadCore();
  const core = sandbox.HomepageSphereCore;
  const geometry = sandbox.LivingTimeSphereCalendarGeometry;
  const summary = core.resolveToday(
    sandbox.PatternCalendar,
    new Date("2026-11-17T20:00:00Z"),
    "America/Los_Angeles"
  );
  const model = core.buildModel(geometry, summary);
  assert.equal(model.days.length, 364);
  assert.equal(model.moons.length, 13);

  // Every day sits exactly where calendarCell puts it, at the
  // Observatory's pattern-ring radius — recomputed independently here.
  for (const d of model.days) {
    const cell = geometry.calendarCell(d.day);
    const radius = 0.7 * cell.radialFactor;
    const rad = ((cell.angle - 90) * Math.PI) / 180;
    assert.ok(Math.abs(d.x - radius * Math.cos(rad)) < 1e-9, `day ${d.day} x`);
    assert.ok(Math.abs(d.z - radius * Math.sin(rad)) < 1e-9, `day ${d.day} z`);
    assert.equal(d.moon, cell.moon);
    assert.equal(d.moonDay, cell.moonDay);
  }

  // Moons ride the identity lane at their sector centres.
  for (const m of model.moons) {
    const address = geometry.moonAddress(m.moon);
    const radius = 0.7 * 0.8;
    const rad = ((address.centerAngle - 90) * Math.PI) / 180;
    assert.ok(Math.abs(m.x - radius * Math.cos(rad)) < 1e-9, `moon ${m.moon} x`);
    assert.ok(Math.abs(m.z - radius * Math.sin(rad)) < 1e-9, `moon ${m.moon} z`);
  }

  assert.equal(model.today.day, 215);
  assert.equal(model.today.moon, 8);
  assert.equal(model.today.moonDay, 19);
  const todayCell = model.days[214];
  assert.equal(model.today.x, todayCell.x);
  assert.equal(model.today.z, todayCell.z);
  assert.ok(model.gate, "the Year Gate seam is present");
});

test("facingRotationY brings a day's position to face the camera (+Z)", () => {
  const sandbox = loadCore();
  const core = sandbox.HomepageSphereCore;
  const geometry = sandbox.LivingTimeSphereCalendarGeometry;
  const model = core.buildModel(geometry, { insideCountedYear: true, dayOfPatternYear: 215, moon: 8, day: 19, patternYear: 2026 });
  const r = core.facingRotationY(model.today.angle);
  const cos = Math.cos(r);
  const sin = Math.sin(r);
  // THREE rotation about Y: x' = x·cosR + z·sinR, z' = −x·sinR + z·cosR.
  const x2 = model.today.x * cos + model.today.z * sin;
  const z2 = -model.today.x * sin + model.today.z * cos;
  assert.ok(Math.abs(x2) < 1e-9, `today should centre on the view axis, got x=${x2}`);
  assert.ok(z2 > 0, "today should sit on the camera side of the sphere");
});

test("marker sizes mirror the Observatory's post-fix slim halo", () => {
  const sandbox = loadCore();
  const c = sandbox.HomepageSphereCore.constants;
  assert.equal(c.TODAY_RADIUS, 0.038);
  assert.equal(c.TODAY_HALO, 0.0513);
  assert.ok(c.TODAY_HALO <= c.TODAY_RADIUS * 1.35, "halo stays under the ringed-planet cap");
  assert.equal(c.MOON_COLORS.length, 13);
});

// ── R1.7 protection ─────────────────────────────────────────────────

test("no R1.7 protected file is touched by this branch", () => {
  const protectedPaths = new Set();
  for (const entry of fs.readdirSync(path.join(root, "docs/assets/js/sphere"))) {
    protectedPaths.add(`docs/assets/js/sphere/${entry}`);
  }
  for (const entry of fs.readdirSync(path.join(root, "docs/assets/js/calendar"))) {
    protectedPaths.add(`docs/assets/js/calendar/${entry}`);
  }
  for (const extra of ["docs/living-time-sphere.html", "docs/service-worker.js", "docs/assets/js/moons-version.js"]) {
    protectedPaths.add(extra);
  }

  const git = (args) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n").filter(Boolean);
  const changed = new Set();
  // The branch was built stacked on PR #95 and refreshed onto main when
  // the stack landed; diff against the first base ref that exists.
  for (const base of ["origin/main", "origin/feature/living-nav-activity"]) {
    try {
      for (const f of git(["diff", "--name-only", `${base}...HEAD`])) changed.add(f);
      break;
    } catch {
      /* ref unavailable in this checkout: try the next base */
    }
  }
  try {
    for (const line of git(["status", "--porcelain"])) changed.add(line.slice(3));
  } catch {
    /* no git available: nothing further can be inspected */
  }
  /*
   * R2 rework declaration (Aaron's direction, Nov 17–18, 2026: the
   * sphere "still needs massive work — give me an entire upgraded
   * working or reworking of it"). The R1.7 manifest's rule is not
   * "never touch" — it is that every protected file a change touches
   * is named and regression-verified. On main, and on any branch that
   * does not declare itself below, the original rule stands: no
   * protected file may change. The R2 branch declares exactly this
   * set; a protected file outside it still fails this test loudly.
   *
   * Combined landing extension (Nov 19, 2026): this branch carries
   * the whole landing wave in one change set, so the declared set
   * also names the day-zoom module (the Sphere day view, PR #140).
   * The sphere page entry covers both the R2 rework and the Sphere
   * deepening's additions (PR #159: two stylesheet links and four
   * script tags on that page, its overlay module living outside the
   * protected directories), and the service-worker entry also
   * covers the equinox tables' precache update (PR #127). Every
   * other protected path still fails this test on sight.
   */
  const r2DeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-label-placement.js",
    "docs/assets/js/sphere/living-time-sphere-quality-governor.js",
    "docs/assets/js/sphere/living-time-sphere-options.js",
    "docs/assets/js/sphere/living-time-sphere-day-zoom.js",
    "docs/assets/css/living-time-sphere.css",
    "docs/living-time-sphere.html",
    "docs/service-worker.js"
  ]);
  /*
   * The change set declares itself as the R2 rework by carrying the
   * rework's signature file (the options module). Branch names are
   * not used: CI checks pull requests out in a detached HEAD, where
   * no branch name exists. A change set without that file gets the
   * original rule, untouched.
   */
  const carriesR2Rework = changed.has(
    "docs/assets/js/sphere/living-time-sphere-options.js"
  );
  /*
   * Day World declaration (Sphere R3 Wave 1, Nov 19, 2026 — Aaron
   * approved the R3 finishing plan with the Day World first). This
   * change set declares itself the same way, by carrying its
   * signature file (the Day World overlay module), and its declared
   * set names exactly one protected path: the Sphere page, changed
   * by links and tags only — one stylesheet link and three script
   * tags in the neighbourhood PR #159 opened, the module itself
   * living outside the protected directories. Every other protected
   * path still fails this test loudly.
   */
  const dayWorldDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesDayWorld = changed.has(
    "docs/assets/js/sphere-day-world.js"
  );
  /*
   * Deep Time declaration (Sphere R3 Wave 2, Nov 19, 2026 — Aaron
   * approved the R3 finishing plan; Wave 1, the Day World, set this
   * declaration pattern). This change set declares itself the same
   * way, by carrying its signature file (the Deep Time overlay
   * module), and its declared set names exactly one protected path:
   * the Sphere page, changed by links and tags only — one
   * stylesheet link and two script tags in the neighbourhood
   * PR #159 opened, the module itself living outside the protected
   * directories. Every other protected path still fails this test
   * loudly.
   */
  const deepTimeDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesDeepTime = changed.has(
    "docs/assets/js/sphere-deep-time.js"
  );
  /*
   * Ambient face declaration (Sphere R3 Wave 3, Nov 20, 2026 — Aaron
   * waived the options round: "Go with what you're closest to — what
   * you're going with in the videos"). This change set declares
   * itself the same way, by carrying its signature file (the Ambient
   * overlay module), and its declared set names exactly one
   * protected path: the Sphere page, changed by links and tags only
   * — one stylesheet link and one script tag in the neighbourhood
   * PR #159 opened, the module itself living outside the protected
   * directories. Every other protected path still fails this test
   * loudly.
   */
  const ambientDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesAmbient = changed.has(
    "docs/assets/js/sphere-ambient.js"
  );
  /*
   * Sphere Page Rebuild declaration (Nov 20, 2026 — Aaron's orders
   * that night, in sequence: "The sphere as a app needs to be
   * redone. Get rid of it and rework that page"; "Make that sphere
   * work perfect. However you need to"; and the appearance fence
   * LIFTED — "The sphere needs to actually physically change. Like
   * animated it and make it awesome looking like everything else" —
   * with the TRUTH fence standing: the canonical pipeline and
   * PatternCalendar math untouched, selection exact, fixtures
   * proven). This change set declares itself by carrying its
   * signature file (the rebuild shell module, which lives outside
   * the protected directories), and its declared set names exactly
   * the protected paths the rebuild touches, each flagged in the
   * PR in capital terms with regression proof:
   *   - the page (new shell tags, the record-helpers load-order
   *     fix, F9's copy moves, the pronoun comment resolved);
   *   - the renderer (the always-interactive touch fix and the
   *     year-progress arc on the Pattern ring);
   *   - the materials (the warm palette, colours and opacity only);
   *   - the label manager (F3's collision rule for floating cards);
   *   - the camera (F6's mobile framing);
   *   - the options (F5: fit is the default Moon-label mode);
   *   - the UI module (the quick-jump civil-date year fix).
   *   - the temporal coordinate engine (the one-clock seam: its
   *     13-Moons adapter now takes its cycle decomposition from
   *     PatternCalendar, so the leap Deep Time Day reads outside
   *     the count in the published coordinate too).
   * Every other protected path still fails this test loudly.
   */
  const rebuildDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-materials.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-camera.js",
    "docs/assets/js/sphere/living-time-sphere-options.js",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/calendar/temporal-coordinate-engine.js"
  ]);
  const carriesRebuild = changed.has(
    "docs/assets/js/sphere-rebuild.js"
  );
  /*
   * Armillary face declaration (Nov 20, 2026 — Aaron's verdict on
   * the rebuild: "the sphere itself didn't get any design edits it
   * seems", and his word to start the redesign of the Sphere's
   * FACE, under the appearance fence he lifted the night before,
   * with the TRUTH fence standing). This change set declares
   * itself by carrying its signature file (the portrait-handoff
   * module, which lives outside the protected directories), and
   * its declared set names exactly the protected paths the face
   * touches, each flagged in the PR with regression proof:
   *   - the page (the warm portrait still and its two tags);
   *   - the materials (the armillary palette and dimensions —
   *     colours and sizes only, no calendar data);
   *   - the renderer (the dressing build and sync: wooden band,
   *     script rim, cage rings, gearwork, centre globe, Moon
   *     medallions, the room backdrop and warm lights — geometry
   *     dressing only; the picking model, the marker lists, and
   *     every calendar reading are untouched, proven by the
   *     fixtures and the selection A/B in the PR);
   *   - the UI module (the first-load fix only: SVG class names
   *     read truly, and a covered-only surface verdict gets a
   *     settle re-check instead of a teardown).
   * PatternCalendar and the rest of the canonical pipeline are
   * byte-untouched. Every other protected path still fails this
   * test loudly.
   */
  const armillaryDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-materials.js",
    "docs/assets/js/sphere/living-time-sphere-ui.js"
  ]);
  const carriesArmillary = changed.has(
    "docs/assets/js/sphere-armillary.js"
  );
  /*
   * Sphere day-legibility declaration (Nov 22, 2026 — Aaron's
   * phone report and work order: the question card half off his
   * screen, day numbers too small to read or tap, a check under a
   * scheduled day, games that explain themselves). This change
   * set declares itself by carrying its signature file (the
   * Sphere page's Spark layer, which lives outside the protected
   * directories), and its declared set names exactly the three
   * protected paths it touches, each presentation/binding only,
   * each flagged in the PR with regression proof:
   *   - the page (cache-version bumps on five asset tags only);
   *   - the observatory workspace (the question shell is portaled
   *     to <body> while shown and restored when hidden — the fix
   *     for the card the transformed sheet carried off-screen);
   *   - the Life Atlas record extension (the schedule summary
   *     card + leader line now stand for the selected day only;
   *     the day's glyph mark carries the rest).
   * No geometry, camera, motion, selection model, or calendar
   * math changes. Every other protected path still fails this
   * test loudly.
   */
  const spherefixDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-observatory-workspace.js",
    "docs/assets/js/sphere/life-atlas-record-sphere-extension.js"
  ]);
  const carriesSpherefix = changed.has(
    "docs/assets/js/sphere-spark.js"
  );
  /*
   * Tracker-removal declaration (Nov 23, 2026 — Aaron opened the
   * Sphere page for this one change in plain words: "Open the
   * Sphere page for the tracker removal"). This change set declares
   * itself by carrying its signature file (the no-trackers guard
   * test, which lives outside the protected directories), and its
   * declared set names exactly one protected path: the Sphere page,
   * changed by the removal of its hand-rolled Google Analytics
   * loader only — the 16-line <script> block that stood first in
   * its <head>, nothing else on the page. Every other protected
   * path still fails this test loudly.
   */
  const trackerRemovalDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesTrackerRemoval = changed.has(
    "tests/no-google-analytics.test.js"
  );
  /*
   * Pattern Quests declaration (Nov 23, 2026 — Aaron's go-ahead
   * on the play redesign's build order: the garden completed and
   * the quest frame's rung 1 built over the Sphere's three
   * games). This change set declares itself by carrying its
   * signature file (the quest-frame module, which lives outside
   * the protected directories), and its declared set names
   * exactly one protected path: the Sphere page, changed by
   * links and tags only — one script tag for the quest frame,
   * set between the record helpers and the play room in the
   * neighbourhood PR #159 opened, and cache-version bumps on
   * the play room's script tag and the play stylesheet link.
   * The quest module, the play room, and both garden files live
   * outside the protected directories; no geometry, rendering,
   * camera, motion, selection, label, or calendar file is
   * touched. Every other protected path still fails this test
   * loudly.
   */
  const questsDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesQuests = changed.has(
    "docs/assets/js/pattern-quests.js"
  );
  /*
   * Sphere deep-fix declaration (Nov 22, 2026 — Aaron's direct
   * order from his phone: facing Moon 13 dead centre, none of its
   * day numbers appeared; "it needs to move and work perfect and
   * professionally"; zooming into a day should open that day's
   * world). This change set declares itself by carrying its
   * signature file (the armillary stylesheet, outside the protected
   * directories, which carries the zoom-stage styling), and its
   * declared set names exactly the protected paths it touches,
   * each flagged in the PR with regression proof:
   *   - the label manager (the faced Moon is exempt from the
   *     context-quieting screen-X aperture, reads at full strength
   *     in the Moon View band, and discloses its whole 4×7 face at
   *     Year View; one per-candidate allocation hoisted out of the
   *     per-pass loop — no label text, no calendar reading, and no
   *     disclosure-window changes);
   *   - the camera (a release glide from the drag's own velocity
   *     and eased wheel zoom — motion feel only; drag, pinch, pan,
   *     transitions, and drift semantics otherwise unchanged);
   *   - the day-zoom module (the staged zoom reveal named for the
   *     Living Sphere Evolution directive — Day Approach, Living
   *     Day, Immersive Day — reading the same one planner record;
   *     the module is extended, not replaced);
   *   - the renderer (ONE measurement corrected: the calendar
   *     disclosure sampled each Moon's "midpoint" from a
   *     column-1 day, which returns the sector's start angle —
   *     half a sector from the centre of the grid the keeper
   *     sees — so a centred Moon could be disclosed as its
   *     neighbour; it now measures the sector-centre angle from
   *     the sector's first and last days. No geometry, picking,
   *     or calendar data changes; the disclosure's window,
   *     half-window, and key are otherwise untouched);
   *   - the page (cache-version bumps on the changed assets only).
   * The calendar truth core (SOFTemporalCursor → PatternCalendar →
   * Canonical Living State) is byte-untouched, proven by the
   * canonical fixtures. Every other protected path still fails
   * this test loudly.
   */
  const deepfixDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-camera.js",
    "docs/assets/js/sphere/living-time-sphere-day-zoom.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js"
  ]);
  const carriesDeepfix = changed.has(
    "docs/assets/css/sphere-armillary.css"
  );
  /*
   * Protected-three declaration (Nov 23, 2026 — Aaron opened the
   * protected Sphere files in plain words for exactly three named
   * fixes from his live phone report: "Open the protected Sphere
   * files for these three fixes"). This change set declares itself
   * by carrying its signature file (the protected-three pin test,
   * which lives outside the protected directories), and its
   * declared set names exactly the protected paths it touches:
   *   - the calendar geometry (calendarDisplayCell's presentation
   *     lane defaults only — week 1 a little further out, the week
   *     step wider, so the faced Moon's wedge spreads at the
   *     opening distance; calendarCell and every canonical reading
   *     untouched);
   *   - the renderer (the same two CALENDAR_RAIL presentation
   *     constants, and the label projection cadence keyed to
   *     camera movement instead of a flat 500 ms gate outside
   *     gestures, so the wording stops trailing the Sphere);
   *   - the label manager (the faced Moon's continuous swell with
   *     camera distance — Aaron's calibration: the numbers expand
   *     steadily as you approach, full at the day's entry —
   *     composing under the existing pitch cap; the fit rules and
   *     the selected Moon's name protection untouched);
   *   - the page (cache-version bumps on the three changed assets
   *     only).
   * The canonical angle/selection math does not move. Every other
   * protected path still fails this test loudly.
   */
  const protectedThreeDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-calendar-geometry.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js"
  ]);
  const carriesProtectedThree = changed.has(
    "tests/sphere-protected-three-fixes.test.js"
  );
  /*
   * Sphere details declaration (Nov 23, 2026 — Aaron, reviewing
   * the visual sweep's held items: "might as well give me the
   * Sphere details all together. To review all at once in one
   * PR"). This change set declares itself by carrying its
   * signature file (the details pin test, which lives outside
   * the protected directories), and its declared set names
   * exactly the protected paths it touches:
   *   - the renderer (the rim name tags gain a per-frame
   *     keep-whole clamp in screen space, so a tag whose marker
   *     nears the stage's edge stays whole inside the stage —
   *     the anchors, geometry, lanes, and the label cadence do
   *     not move; and the hub plate's third line now carries
   *     the faced day's own archetype text instead of its bare
   *     name, whose Day 25 word "Name" read as template
   *     residue);
   *   - the temporal strata (the year targets' detail line
   *     drops the instrument's internal name "temporal
   *     membrane" for plain words: the same day in that year);
   *   - the page (cache-version bumps on the two changed
   *     assets only).
   * The day spread, the swell ramp, the label cadence, the
   * canonical calendar math, and picking do not move. Every
   * other protected path still fails this test loudly.
   */
  const detailsDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-temporal-strata.js"
  ]);
  const carriesDetails = changed.has(
    "tests/sphere-details-fixes.test.js"
  );
  /*
   * Gate D app-mode declaration (Nov 23, 2026 — PREPARED at
   * Gate D of the Spark. Living Day app rework and held for
   * Aaron's own word before it merges; design v3 §3.2 move 8 /
   * §14 call 4: the Sphere page renders its own true app mode,
   * retiring the framing stylesheet the app shell injects).
   * This change set declares itself by carrying its signature
   * file (the app-mode module, which lives outside the
   * protected directories and is inert without the app-mode
   * flag), and its declared set names exactly one protected
   * path: the Sphere page, changed by exactly three insertions
   * — a small boot script early in the head that sets the
   * sof-app-mode class before first paint in app context only,
   * one stylesheet link after the app stylesheet, and one
   * defer script tag beside the app-shell tag. The app-mode
   * stylesheet and module live outside the protected
   * directories; no geometry, rendering, camera, motion,
   * selection, label, or calendar file is touched, and the
   * page's behaviour on the open web is unchanged (the boot
   * script sets nothing without the app flag). Every other
   * protected path still fails this test loudly.
   */
  const appModeDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesAppMode = changed.has(
    "docs/assets/js/sphere-app-mode.js"
  );
  /*
   * Discord Activity declaration (Dec 4, 2026 — Aaron's
   * ruling, in his own words: "Go straight to the full Sphere
   * activity"; the Sphere stands inside the Discord server
   * "Codex of Reality — The Hearth" as an embedded Activity,
   * launched from its voice rooms). The same family as the
   * Gate D app-mode release above. This change set declares
   * itself by carrying its signature file (the Activity
   * bridge, which lives outside the protected directories and
   * is inert without Discord's launch params), and its
   * declared set names exactly one protected path: the Sphere
   * page, changed by exactly two insertions — a small gate
   * script in the head, beside the app gate, that sets the
   * sof-discord-mode class before first paint only when
   * Discord's launch params (frame_id, instance_id, platform)
   * are present, and one defer script tag beside the app-mode
   * tag. The bridge and its mode stylesheet live outside the
   * protected directories (the sheet is woken by the bridge,
   * not linked from the page); the framing headers that let
   * Discord frame the page ride netlify.toml, also outside
   * the protected paths. No geometry, rendering, camera,
   * motion, selection, label, or calendar file is touched,
   * and the page's behaviour on the open web is unchanged
   * (the gate sets nothing without the launch params). The
   * build's own suite is tests/sphere-discord-activity.test.js.
   * Every other protected path still fails this test loudly.
   */
  const discordActivityDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesDiscordActivity = changed.has(
    "docs/assets/js/sphere-discord-activity.js"
  );
  /*
   * Grand 13 declaration (Dec 8, 2026 — Build 5, Aaron's
   * Grand 13 ruling of Dec 7, 2026: "Build it all in anywhere
   * applicable"). This change set declares itself by carrying
   * its signature test (tests/grand13-turns.test.js, which
   * lives outside the protected directories and pins the
   * Elder Turn grouping and the Sunset-Standard Day Turn
   * division), and its declared set names exactly the two
   * protected paths it touches:
   *   - docs/assets/js/calendar/grand13-turns.js — a NEW file:
   *     a pure derivation layer over PatternCalendar (the one
   *     authority). It edits no existing calendar file; the
   *     authority's arithmetic is untouched.
   *   - docs/living-time-sphere.html — changed by exactly
   *     three insertions: one stylesheet link, the derivation
   *     layer's script tag beside pattern-calendar.js, and
   *     the seat module's script tag beside the app-mode tag.
   * The seats themselves (sphere-grand13.js, sphere-grand13
   * .css) live outside the protected directories. No geometry,
   * rendering, camera, motion, selection, or label file is
   * touched, and every pre-existing seat on the page is
   * byte-identical. Every other protected path still fails
   * this test loudly.
   */
  const grand13DeclaredProtected = new Set([
    "docs/assets/js/calendar/grand13-turns.js",
    "docs/living-time-sphere.html"
  ]);
  const carriesGrand13 = changed.has(
    "tests/grand13-turns.test.js"
  );
  /*
   * Open Commons declaration (Dec 8, 2026 — Aaron's adoption
   * of the Open Commons design paper: "Adopt the paper and
   * ideas. We will set up the server."). This change set
   * declares itself by carrying its signature test
   * (tests/open-commons.test.js, which lives outside the
   * protected directories and pins the commons core: the
   * thirteen marks, the cast labelled as Sparks, the Count's
   * choices, the closed protocol and its fence), and its
   * declared set names exactly one protected path:
   *   - docs/living-time-sphere.html — changed by exactly
   *     three insertions: one stylesheet link in the head
   *     beside the Grand 13 seat's, and two script tags
   *     beside sphere-grand13.js (the commons core and the
   *     layer), the layer's room address standing empty
   *     until the deploy step on Aaron's own Cloudflare
   *     account sets it.
   * The layer itself (sphere-commons.js, sphere-commons
   * -core.js, sphere-commons.css) lives outside the
   * protected directories, registers one extension-host
   * stage ("open-commons") in the marks layer's manner, and
   * touches no geometry, rendering, camera, motion,
   * selection, or label file. Every other protected path
   * still fails this test loudly.
   */
  const openCommonsDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesOpenCommons = changed.has(
    "tests/open-commons.test.js"
  );
  /*
   * Mobile stage declaration (Nov 24, 2026 — Aaron's named
   * release of this one piece, Dashboard #57, in his own
   * words: "Release the Sphere stage piece"; the same family
   * as the Gate D app-mode release above, PR #277). This
   * change set declares itself by carrying its signature file
   * (the mobile stage pin test, which lives outside the
   * protected directories), and its declared set names exactly
   * the protected paths it touches:
   *   - the sphere stylesheet (one phone-width block at its
   *     end: under html.sof-mobile-mode — the mark the app-mode
   *     module sets only when it acquired the mode itself on a
   *     phone browser, never in the app — the canvas wrap is
   *     floored at 80dvh, so the instrument shell and the
   *     container, its absolute fills, stand at the app
   *     framing's standard instead of the measured 0.286
   *     share of the usable height);
   *   - the page (the cache-version bump on that one
   *     stylesheet's link, nothing else).
   * No geometry, rendering, camera, motion, selection, label,
   * or calendar file is touched, and the desktop framing and
   * the app framing are unchanged. Every other protected path
   * still fails this test loudly.
   */
  const mobileStageDeclaredProtected = new Set([
    "docs/assets/css/living-time-sphere.css",
    "docs/living-time-sphere.html"
  ]);
  const carriesMobileStage = changed.has(
    "tests/sphere-mobile-stage.test.js"
  );
  /*
   * App bridge declaration (Nov 24, 2026 — Aaron's sentence:
   * "the site should also ask permission to direct if there is
   * a app to bring your spark, calendar etc to the website").
   * This change set declares itself by carrying its signature
   * file (the bridge module, which lives outside the protected
   * directories), and its declared set names exactly one
   * protected path: the Sphere page, changed by tags and a
   * mount only — one stylesheet link, one script tag, and the
   * bridge's empty mount div in the neighbourhood PR #159
   * opened. The bridge module and its stylesheet live outside
   * the protected directories; no geometry, rendering, camera,
   * motion, selection, label, or calendar file is touched, and
   * the invitation the module renders is permission-first: it
   * fetches nothing and moves nothing before the keeper's yes.
   * Every other protected path still fails this test loudly.
   */
  const appBridgeDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesAppBridge = changed.has(
    "docs/assets/js/spark-app-bridge.js"
  );
  /*
   * Protected performance declaration (Nov 24, 2026 — Aaron's
   * named release, in his own words: "Release the protected
   * Sphere fixes"). The release opens the protected set for
   * exactly the four fixes prepared in the performance audit
   * (sphere-performance-audit-2026-11-24.md and its protected
   * candidates paper) — caching and memoization only, behaviour
   * identical — and nothing else. This change set declares
   * itself by carrying its signature file (the protected-perf
   * pin test, which lives outside the protected directories),
   * and its declared set names exactly the protected paths the
   * four fixes touch:
   *   - the renderer (the semantic screen width cached against
   *     the container + viewport, ResizeObserver-invalidated,
   *     instead of a layout flush per camera sync; and the
   *     renderer's own semantic-target build memoized on the
   *     model object plus a fingerprint of every input it
   *     reads — extension targets still appended fresh, record
   *     changes still drop the memo);
   *   - the Sphere UI (element inspections cached per node in
   *     a WeakMap for a short 200 ms window and reset wholesale
   *     on scroll/resize; values computed by the original
   *     inspection body; still-loading media never cached; no
   *     mutation observer — the PR3 guard stands);
   *   - the temporal cursor controller (only the Intl timezone
   *     fallback memoized; the observatory value still read
   *     live on every call; the memo drops when the keeper
   *     returns to the tab);
   *   - the calendar geometry (builds memoized on their
   *     complete input sets and returned frozen — values
   *     verified identical to the original module over the
   *     full input table);
   *   - the label manager (the pill guard serves a bounded
   *     slice per frame — selected pill first, then nearest
   *     the selection — and one full unbudgeted pass runs
   *     when the camera settles, so the settled state is
   *     exactly the state the unbudgeted guard computes; a
   *     plate's Moon number is parsed once per entry).
   * No geometry values, rendering, camera, motion, selection,
   * or label content changes. Every other protected path still
   * fails this test loudly.
   */
  const protectedPerfDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/calendar/temporal-cursor-controller.js",
    "docs/assets/js/sphere/living-time-sphere-calendar-geometry.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js"
  ]);
  const carriesProtectedPerf = changed.has(
    "tests/sphere-protected-perf-fixes.test.js"
  );
  /*
   * PWA identity declaration (Nov 25, 2026 — ULS-001-R1 P2,
   * under Aaron's "Start all" order). The consolidation retires
   * the three installation cards for one (DUPLICATION_REGISTER
   * D-02); its only protected touch is one <head> line in the
   * Sphere page — the manifest link now names the one card,
   * docs/manifest.webmanifest. The change set declares itself
   * by carrying its signature file (tests/pwa-identity-release
   * .test.js, which lives outside the protected directories and
   * pins the consolidation's shape). No geometry, rendering,
   * camera, motion, selection, label, or calendar file is
   * touched. Every other protected path still fails this test
   * loudly.
   */
  const pwaIdentityDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesPwaIdentity = changed.has(
    "tests/pwa-identity-release.test.js"
  );
  /*
   * R1.7 improvement-release declaration (Nov 25, 2026 — Aaron
   * widened the Sphere performance pass into a full R1.7
   * improvement release in his own words: "Yes, widen the
   * current pass into a full R1.7 improvement release"). The
   * release opens the protected set for exactly the five
   * behaviour-preserving performance changes of PR #344 —
   * caching and memoization only — and nothing else. This
   * change set declares itself by carrying its signature file
   * (the improvement-release pin test, which lives outside
   * the protected directories), and its declared set names
   * exactly the two protected paths the five changes touch:
   *   - the label manager (the stage geometry cached and
   *     ResizeObserver-invalidated instead of re-read per
   *     pass; the root rem read once per pass; the track
   *     loop's natural widths served under the label size
   *     cache's own key discipline);
   *   - the renderer (the protected rects cached with their
   *     invalidation, and the semantic resolve memoized on
   *     its pure inputs).
   * No geometry values, rendering, camera, motion, selection,
   * or label content changes. Every other protected path
   * still fails this test loudly.
   */
  const improvementReleaseDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js"
  ]);
  const carriesImprovementRelease = changed.has(
    "tests/sphere-improvement-release.test.js"
  );
  /*
   * Sphere lag pass declaration (Nov 26, 2026 — Aaron's phone
   * reports, in his words: "On the web and the app. The sphere
   * is still really laggy", and that night, on the pass-1
   * preview: "The sphere is still lagging. I think it can
   * perform way better. Go over it really good... optimize it
   * entirely"). Under the Nov 25 R1.7 improvement release,
   * this change set declares itself by carrying its signature
   * file (the lag-pass pin test, which lives outside the
   * protected directories), and its declared set names exactly
   * the three protected paths the two passes touch:
   *   - the UI module (pass 1: one diagnostics snapshot
   *     inspects each node at most once per collection, and
   *     the snapshot embedded in getSphereDiagnostics()
   *     refreshes on a 30 s cadence anchored at completion —
   *     the one named behaviour change, debug surface only);
   *   - the renderer (pass 1: the semantic-width cache drops
   *     only when the width moves; pass 2: the ResizeObserver
   *     writes a moved width into the cache instead of leaving
   *     the refill to the render path, and the armillary
   *     name-tag pass reuses two scratch vectors);
   *   - the label manager (pass 2: the label size cache key
   *     is a content digest instead of a full innerHTML
   *     serialization; the semantic card refresh remembers
   *     its child elements and skips writes whose value
   *     already stands; the per-frame tracking guard refills
   *     scratch buffers instead of allocating its working
   *     sets every frame. Pass 3, Nov 27, 2026 — Aaron again:
   *     "Go through it all and see what can be done to
   *     improve the Sphere's performance": the built digest
   *     is memoized per element and dropped when the
   *     element's content actually changes — a
   *     MutationObserver over the label container covering
   *     the digest's exact inputs, plus the semantic
   *     refresh invalidating its own card, the one writer
   *     an observer cannot see in time — and the track
   *     frame's plate nearest-neighbour search compares
   *     squared distances, taking the one square root per
   *     entry the ratio consumes).
   * Every value served is the value the original code
   * computed; no geometry, rendering, camera, motion,
   * selection, or label content changes. Every other
   * protected path still fails this test loudly.
   */
  const lagPassDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js"
  ]);
  const carriesLagPass = changed.has(
    "tests/sphere-lag-pass.test.js"
  );
  /*
   * Hearth Centre declaration (Nov 29, 2026 — Aaron directed
   * the Hearth inside the actual Sphere that afternoon, then
   * approved the two protected seams in plain words: P1, the
   * centre camera mode — "Yeah I want everything I need"
   * (14:10 PST) — and P3, the page shell's one script line,
   * permitted as part of the same approval). This change set
   * declares itself by carrying its signature test
   * (tests/sphere-hearth-centre.test.js), and its declared set
   * names exactly the two protected paths touched:
   *   - the camera (P1: an additive centre state only —
   *     enterCentre/exitCentre/isCentreActive; behaviour
   *     outside centre mode is the shipped behaviour, proven
   *     in the signature test: the resize stand-back and the
   *     drift fit-floor ease both stand, and the shipped drift
   *     line stands verbatim in the source);
   *   - the page (P3: exactly one added script tag for the
   *     centre module, which lives outside the protected
   *     directories; the signature test pins the count at one).
   * Every other protected path still fails this test loudly.
   */
  const hearthCentreDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-camera.js",
    "docs/living-time-sphere.html"
  ]);
  const carriesHearthCentre = changed.has(
    "tests/sphere-hearth-centre.test.js"
  );
  /*
   * Online Sphere performance pass declaration (Nov 29, 2026 —
   * Aaron: the online Sphere "needs to be made better… too many
   * things maybe loading around or before it… whatever noise is
   * causing it to lag needs to be reduced", and its details
   * improved at the same time). Under the Nov 25, 2026 R1.7
   * improvement release, this change set declares itself by
   * carrying its signature file (the pass's pin test, which
   * lives outside the protected directories), and its declared
   * set names exactly the three protected paths it touches:
   *   - the Sphere page (boot sequencing only, measured: 155
   *     requests / 5,060,660 bytes landed before the first WebGL
   *     frame at baseline. Five Spark-family tags — companion
   *     core, the 3D figure, presence, the Sphere Spark, the app
   *     bridge; ≈448 KB of overlay — join the page's own late
   *     set in their original order and load after the first
   *     frame; nothing the page holds is removed, and the move
   *     also ends spark-3d's stand as the page's only
   *     parser-blocking script. The companion layer and the
   *     schedule core stay at boot, named in the page itself);
   *   - the quality governor (the cadence fix ported back from
   *     the app-carried copy proven in the Living Day redo
   *     Phase 1, Nov 29, 2026: the governor judged raw frame
   *     intervals against fixed thresholds, mistook the
   *     animation loop's intentional frame-rate cap for
   *     overload, shed to the bottom detail tier within
   *     seconds, and could never restore — the restore line
   *     sat below the fastest cadence the loop allows. The
   *     port judges each stream against its own adopted
   *     cadence; the detail the presets intend is the detail
   *     the Sphere keeps. No geometry, rendering, camera,
   *     motion, selection, or label content changes);
   *   - the Sphere stylesheet (item H, added the same day —
   *     Aaron's Uncovered Sphere law: "Nothing should ever
   *     cover the sphere except lightly and if it makes
   *     sense", and the text above the stage must not eat the
   *     stage's height at phone size. One appended block only:
   *     at ≤560px the hero stands compact — same words, same
   *     sigil, same chips, roughly half the height. Layout
   *     only; no rule the sheet already carries is edited, and
   *     wider screens are untouched. The zoom furniture itself
   *     is lightened in the adapter's own unprotected sheet).
   * Every other protected path still fails this test loudly.
   */
  const onlinePerfDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-quality-governor.js",
    "docs/assets/css/living-time-sphere.css"
  ]);
  const carriesOnlinePerf = changed.has(
    "tests/sphere-online-perf.test.js"
  );
  /*
   * Zoom ruling declaration (Nov 29, 2026 — Aaron's zoom ruling,
   * confirmed in his own word at 17:41 PST: zoom-to-day comes out
   * of the web Sphere; drag turns, pinch travels, tap opens the
   * day; zoom-in's only destination is the centre. The behaviour
   * self-starts inside the day-zoom module and has no page-level
   * switch, so the ruling's one minimal edit stands inside that
   * module: the watcher and the data-zoom-stage signal stay (the
   * label manager reads them), the in-stage day card is no longer
   * created, and the immersive door-press is removed. Taken under
   * the Nov 25, 2026 R1.7 improvement release. The edit stood as
   * this branch's one named red until Aaron accepted it by name
   * and ordered the landing in his own words on Nov 29, 2026,
   * 20:10 PST: "Land #423 as it stands" — this declaration is
   * that landing's receipt, added at landing, not during the
   * build). This change set declares itself by carrying its
   * signature file (the browser harness whose scenario J pins
   * the new zoom behaviour, outside the protected directories),
   * and its declared set names exactly one protected path: the
   * day-zoom module. Every other protected path still fails
   * this test loudly.
   *
   * Extension (Nov 29, 2026 — the landing's second receipt):
   * the same change set also carries the Sphere page itself,
   * docs/living-time-sphere.html, whose edits are this build's
   * own sanctioned surface under the reorganization Aaron
   * directed on Nov 29, 2026 (~16:53 PST): the page's DOM
   * order, the doors section, the load-timing attributes, and
   * the Day Desk move (the six day fields standing at the head
   * of the Selected day room under their live heading). No
   * instrument module stands in the page's edit. The build's
   * first guard run named only the day-zoom module (the
   * guard's first-failure throw); the page's red stood behind
   * it, and the first landing stopped on it rather than
   * stretch the call it held. Aaron then named the page too,
   * in his own words on Nov 29, 2026, 20:18 PST: "Name the
   * page too — land it" — this extension is that call's
   * receipt. The declared set below therefore names exactly
   * two protected paths: the day-zoom module and the Sphere
   * page. Every other protected path still fails this test
   * loudly.
   */
  const zoomRulingDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-day-zoom.js",
    "docs/living-time-sphere.html"
  ]);
  const carriesZoomRuling = changed.has(
    "tests/browser/sphere-focus-interactions.mjs"
  );
  /*
   * Layered Years declaration (Nov 30, 2026 — Aaron's direction
   * of Nov 29, 2026, 15:25 PST, gated by his word of Nov 30,
   * 2026, 07:58 PST: "Do all of that." The whole-year view opens
   * into years as full designs on concentric shells: horizontal
   * scroll moves the focused year, pinch adds and removes the
   * standing pair, and the same-day corridor and the equinox
   * thread run through the standing shells). This change set
   * declares itself by carrying its signature file (the layered
   * years extension module, which lives outside the protected
   * directories and reaches the scene only through the extension
   * host, calling the one design's geometry per year and the
   * strata radius law — never forking either), and its declared
   * set names exactly one protected path: the Sphere page,
   * changed by exactly two insertions — one defer script tag
   * beside the temporal-strata tag, and one control block inside
   * the standing temporal-strata panel. No geometry, rendering,
   * camera, motion, selection, label, or calendar file is
   * touched; with the layers closed (one year standing) the
   * module draws nothing and the single-year Sphere is exactly
   * as shipped. Every other protected path still fails this
   * test loudly.
   */
  const layeredYearsDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesLayeredYears = changed.has(
    "docs/assets/js/sphere-layered-years.js"
  );
  /*
   * Sphere betterment batch declaration (Nov 30, 2026 —
   * Aaron, 07:58 PST: "Do all of that", adopting the six-item
   * Sphere betterment list Witness put to him; this batch
   * carries four of the six — the feel pass, signs on their
   * days, the two docks seated, one sound family — under the
   * Nov 25, 2026 R1.7 improvement release, every change named
   * and measured before/after). This change set declares
   * itself by carrying its signature suite
   * (tests/sphere-betterment-2026-11-30.test.js, outside the
   * protected directories), and its declared set names
   * exactly the two protected paths it touches:
   *   - the Sphere page (Item 1: the phased deferred-tools
   *     loader only — fetch-warming at schedule time, and the
   *     two fixed inter-phase sleeps become settle waits
   *     capped at the old durations; execution order, phase
   *     lists and the first-frame gate untouched. Item 3:
   *     four cache-version attributes carrying the batch
   *     mark. No instrument module stands in the page's
   *     edit);
   *   - the app shell (Item 3, the joint change PR #429's
   *     stop named and this batch's brief directs: the
   *     shell's quick-nav relocation is removed — the piece's
   *     seat is the stage dock now — and on entering the app
   *     the shell adopts the whole stage dock into the Day
   *     sheet's tools box, restoring it verbatim on exit.
   *     No sizing, camera, geometry, selection, or label
   *     behaviour changes).
   * Every other protected path still fails this test loudly.
   */
  const bettermentDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-app-shell.js"
  ]);
  const carriesBetterment = changed.has(
    "tests/sphere-betterment-2026-11-30.test.js"
  );
  /*
   * Equinox Made Better declaration (Nov 30, 2026 — Aaron's
   * delegation of Nov 30, 2026, 09:19 PST: "Do what's best with
   * the equinox. You can make the way better."). The equinox stops
   * living on a copied table: a sibling module computes all four
   * crossings of the year — both equinoxes and both solstices —
   * astronomically, for any year, and the layered years module
   * threads each crossing's true Pattern coordinate through the
   * standing shells and names a crossing day in plain words in the
   * day room. This change set declares itself by carrying its
   * signature file (the crossings module, which lives outside the
   * protected directories and reaches the scene only through the
   * layered years extension — never forking geometry, rendering,
   * camera, motion, selection, label, or calendar code), and its
   * declared set names exactly one protected path: the Sphere
   * page, changed by exactly two insertions — one defer script tag
   * beside the layered years tag (whose cache stamp moves with the
   * follow-on), and one hidden line in the Selected day room under
   * the Day Desk grid. The 14 table records stay in place as the
   * validation set. Every other protected path still fails this
   * test loudly.
   */
  const equinoxBetterDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesEquinoxBetter = changed.has(
    "docs/assets/js/sphere-crossings.js"
  );
  /*
   * Observatory verdict declaration (Nov 30, 2026 — Aaron, over
   * his screenshot of the section: "This needs to be changed.
   * Rethought or redone entirely. Or just taken out if proven
   * not useful."). The evidence: the Archive console duplicated
   * the day room's work on the Sphere page, while its one
   * irreplaceable kernel is the visitor's own saved records and
   * the road out of them. The console section comes off the
   * page; the Local Archive's tools (count, Export, Import —
   * their existing ids) fold into the Selected day room, small,
   * under the desk's archive door. This change set declares
   * itself by carrying its signature suite
   * (tests/sphere-observatory-verdict-2026-11-30.test.js,
   * outside the protected directories), and its declared set
   * names exactly the two protected paths it touches:
   *   - the Sphere page (the console section removed; the
   *     day-room archive block added; the desk door's scroll
   *     target repointed to it; three small style rules);
   *   - the observatory workspace module (two small changes:
   *     init wakes on the day-room block instead of the
   *     console, and the record count is set before the record
   *     list's early return so it stays true with no list
   *     standing. The store keys, the records engine and the
   *     Day Desk readings are untouched; nothing a visitor
   *     saved is deleted or moved).
   * Every other protected path still fails this test loudly.
   */
  const observatoryVerdictDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-observatory-workspace.js"
  ]);
  const carriesObservatoryVerdict = changed.has(
    "tests/sphere-observatory-verdict-2026-11-30.test.js"
  );
  /*
   * Sphere labeling declaration (Nov 30, 2026 — Aaron, 11:31 PST,
   * over his screenshot of the live Sphere page on his Galaxy
   * A16 after PR #433 landed, the stage itself standing whole:
   * "Something needs to be done with this labeling"). His shot
   * showed Moon name pills crowding the top arc nine at once,
   * colliding, half-hidden behind the open day card, Moon 8
   * clipped to "loon 8" at the card's edge; the passage text
   * truncated behind the pills; the day plates smeared into an
   * overlapping stack along the lower arc, running under the
   * "See the whole Sphere" button. The pass carries out his
   * settled scheme (number markers 1–13 at the whole-year view;
   * name pills only for the selected Moon and today's Moon;
   * inside a Moon or a day, only that view's own labels stand)
   * and a collision law for every Sphere label: no label ever
   * overlaps another label, the day card, or a control; when
   * space is short a label steps down — full pill → number
   * marker → small dot → hidden — and a label behind the open
   * day card hides, never peeking from its edges. This change
   * set declares itself by carrying its signature suite
   * (tests/sphere-labeling-2026-11-30.test.js, outside the
   * protected directories), and its declared set names exactly
   * the two protected paths it touches:
   *   - the label manager (the day card's and the Hearth
   *     buttons' rects join the blocked ground the pass
   *     respects, and the card's rect rides into the track
   *     loop; Moon labels gain per-pass forms with a step-down
   *     placement ladder, retiring the observatory force-place
   *     that stacked every Moon name overlaps and all; the fit
   *     governance arbitrates every pass in fit mode; a
   *     post-placement card law hides whatever still stands on
   *     the card's ground; with a day entered, only the entered
   *     view's Moon labels stand and the context discipline
   *     thins the ring to week anchors at every band; a rail
   *     plate whose anchor ground is covered or cut by the
   *     stage's edge hides for the pass; a floating card whose
   *     last-resort ground is the day card's hides instead of
   *     truncating under it. No geometry, rendering, camera,
   *     motion, selection, or calendar code changes; no record
   *     code is touched);
   *   - the Sphere page (three cache-stamp attributes only:
   *     the label manager, the armillary script, and the
   *     armillary sheet each gain the labeling stamp).
   * The protected stylesheet (docs/assets/css/
   * living-time-sphere.css) is byte-unchanged — the signature
   * suite pins its hash. The stepped forms are dressed in the
   * unprotected sphere-armillary.css, and sphere-armillary.js
   * (outside the protected directories) learns to respect the
   * form the manager records on each label span. Every other
   * protected path still fails this test loudly.
   */
  const labelingDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js"
  ]);
  const carriesLabeling = changed.has(
    "tests/sphere-labeling-2026-11-30.test.js"
  );
  /*
   * Pair-hide settle declaration (Nov 30, 2026 — the named
   * follow-up from the PR #434 fold-in record). The fold-in
   * of the labeling pass left one red census cell: at
   * 390×844 in the rotated state, Moon 8's marker stood
   * 240px² under Moon 9's pill at rest, reproduced 3/3 on
   * the combined tree, while the labeling branch alone read
   * zero with byte-identical label code. The diagnosis: the
   * Nov 22, 2026 "Moon pills stand clear of the plates" pass
   * runs after the Moon tracking registrations, and when it
   * shifts a pill it left the registered track entry's
   * anchor offsets (cox/coy) at the pre-shift rect — so the
   * in-motion guard and its pair-hide judged the pill from
   * its phantom seat, and on settle frames the pair read as
   * clear (oy −0.9) while the pill truly stood on the
   * marker. This change set declares itself by carrying its
   * signature suite
   * (tests/sphere-pairhide-settle-2026-11-30.test.js,
   * outside the protected directories), and its declared
   * set names exactly the one protected path it touches:
   *   - the label manager (the pill-protection pass now
   *     refreshes the moved pill's track entry offsets from
   *     the moved rect, so the settle frame's full guard and
   *     pair-hide judge every pair where the labels actually
   *     stand. No new pass; no geometry, rendering, camera,
   *     motion, selection, or calendar code changes; no
   *     record code is touched).
   * The protected stylesheet (docs/assets/css/
   * living-time-sphere.css) is byte-unchanged — the
   * signature suite pins its hash. Every other protected
   * path still fails this test loudly.
   */
  const pairHideSettleDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-label-manager.js"
  ]);
  const carriesPairHideSettle = changed.has(
    "tests/sphere-pairhide-settle-2026-11-30.test.js"
  );
  /*
   * Sphere polish declaration (Nov 30, 2026 — Aaron, 18:24 PST:
   * "Making the sphere look somehow it should to vividly and
   * visually show all the details. Even holographic like
   * displays. Let's do that for the moon labels. Polish up the
   * sphere and everything that relates to it."). One light
   * language across the instrument: the Moon labels become
   * holographic plates (deep glass, a spectral sheen seated
   * per label by its bearing around the Sphere, a luminous
   * edge), the number markers light-points in a holographic
   * ring, the dots pure light-points, today's Moon marked
   * from the canonical coordinate with a gold under-edge; the
   * day faces, the layered-year shells and threads, the
   * Hearth's held light, the small day card, the play bar and
   * the app dock polished in the same language. This change
   * set declares itself by carrying its signature suite
   * (tests/sphere-polish-2026-11-30.test.js, outside the
   * protected directories), and its declared set names exactly
   * the one protected path it touches:
   *   - the Sphere page (one defer script tag for the holo
   *     labels module, which lives outside the protected
   *     directories, and cache-stamp attributes on four asset
   *     tags — the armillary sheet, the app sheet, the layered
   *     years module, the Hearth centre module; the labeling
   *     stamps stand untouched).
   * Everything else lives outside the protected directories:
   * the dressing in sphere-armillary.css,
   * sphere-day-world-adapter.css, sphere-hearth-centre.css
   * and living-time-sphere-app.css; the light's behaviour in
   * sphere-holo-labels.js; the shells' strength in
   * sphere-layered-years.js; the Hearth's halo and breath
   * floors in sphere-hearth-centre.js; the adapter sheet's
   * cache stamp in sphere-companion-layer.js. The label
   * manager is untouched — the labeling law stands as landed,
   * and the census reads zero in all 12 cells on this tree.
   * The protected stylesheet (docs/assets/css/
   * living-time-sphere.css) is byte-unchanged — the signature
   * suite pins its hash. No geometry, rendering, camera,
   * motion, selection, label placement, or calendar code
   * changes; no record code is touched. Every other protected
   * path still fails this test loudly.
   */
  const spherePolishDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSpherePolish = changed.has(
    "tests/sphere-polish-2026-11-30.test.js"
  );
  /*
   * Site-Living Round declaration (Nov 30, 2026 — Aaron,
   * 20:07 PST: "Do whatever is best for this site to always
   * stay living… the whole site needs to be want to be
   * used"). The round builds the checked paper's owed list.
   * Its Sphere piece is a fold, not a mechanism: inside the
   * renderer fallback warning, the closed "Technical
   * Details" fold is renamed and consolidated as one closed
   * fold named "Workbench", holding the technical detail
   * list, Clear Sphere Cache, Verify Render Surface, and
   * the verify output — the diagnostics' one named home.
   * Retry 3D and Continue with SVG do not move: the warning
   * that holds them is hidden unless 3D has failed, and the
   * pair are that moment's recovery (Retry hides the
   * warning and re-attempts 3D; Continue minimizes it and
   * switches to SVG), not standing controls. This change
   * set declares itself by carrying its signature suite
   * (tests/site-living-round-2026-11-30.test.js, outside
   * the protected directories), and its declared set names
   * exactly the one protected path it touches:
   *   - the Sphere page (the fallback warning's fold:
   *     its summary words and its class/id naming only).
   * The protected stylesheet (docs/assets/css/
   * living-time-sphere.css) is byte-unchanged — the
   * signature suite pins its hash. No geometry, rendering,
   * camera, motion, selection, label, or calendar code
   * changes; no record code is touched. Every other
   * protected path still fails this test loudly.
   */
  const siteLivingDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSiteLiving = changed.has(
    "tests/site-living-round-2026-11-30.test.js"
  );
  /*
   * Sphere Tour Fix declaration (Sphere Evolution Programme,
   * Part D, Dec 2, 2026 — Aaron's fence go-ahead, Dec 2, 2026,
   * 10:45 PST: "Give the fence go-ahead, start Stage 1"; the
   * Part D design names these fences and crosses them as
   * named). The Sphere page held three introductions; two
   * retire, and the Spark's one walk teaches the room by
   * moving the Sphere. This change set declares itself by
   * carrying its signature suite (tests/sphere-walk.test.js,
   * outside the protected directories), and its declared set
   * names exactly the three protected paths it touches:
   *   - the Sphere UI module (_wireIntro and INTRO_STEPS
   *     removed with their call — the guided intro card
   *     retires; no geometry, rendering, camera, motion,
   *     selection, label, or calendar code changes);
   *   - the animation module (the intro dismissal trio
   *     removed, and the stale lts-intro-dismissed key
   *     cleared once on load; no animation behaviour changes);
   *   - the Sphere page (the aside#sphere-intro block and
   *     the #sphere-intro-replay button removed; nothing
   *     else on the page).
   * The temporal pipeline, the day-zoom module, the Sphere
   * stylesheet, and the camera module are byte-untouched.
   * Every other protected path still fails this test loudly.
   */
  const sphereTourFixDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/sphere/living-time-sphere-animation.js"
  ]);
  const carriesSphereTourFix = changed.has(
    "tests/sphere-walk.test.js"
  );
  /*
   * Sphere Mobile Pass declaration (Dec 2, 2026 — Aaron's build
   * order from his review of the PR #449 preview on his phone,
   * 20:14 PST: the Sphere "is a little slow when moving around;
   * check to make sure there is nothing else that is dragging
   * it down"). This change set declares itself by carrying its
   * signature suite (tests/sphere-equation-view.test.js, outside
   * the protected directories), and its declared set names
   * exactly one protected path it touches:
   *   - the calendar boundary module (an Intl.DateTimeFormat
   *     cache: formatters are constructed once per timezone
   *     instead of on every boundary resolution. Output is
   *     identical — the same parts for the same instant and
   *     zone, pinned by the calendar suites; no calendar math,
   *     geometry, rendering, camera, motion, selection, or
   *     label code changes).
   * The pass's other protected touches (the Sphere page's one
   * script line, the label manager's swell widening, the
   * renderer's label job lines) are covered by declarations
   * already standing above, as this test's own pass over those
   * files shows; the protected stylesheet is byte-untouched —
   * the pass's numeral floor stands in the armillary sheet.
   * Every other protected path still fails this test loudly.
   */
  const mobilePassDeclaredProtected = new Set([
    "docs/assets/js/calendar/pattern-calendar-boundary.js"
  ]);
  const carriesMobilePass = changed.has(
    "tests/sphere-equation-view.test.js"
  );
  /*
   * Orrery Mode declaration (Dec 2, 2026 — Aaron's word on the
   * Orrery line's held list, 10:03 PST: "Go ahead and touch
   * any protected files"; reworked the same day on his
   * verdict). The first build was a companion layer only and
   * Aaron rejected its shape on his phone: "Can't it be the
   * actual sphere but like how it's viewed changes?" The
   * rework makes the mode a view of the one instrument — the
   * camera turns to the from-above stance and a sphere-torus
   * field is drawn in the Sphere's own scene — so its
   * declared set names exactly two protected paths: the
   * Sphere page, changed by links and tags only (one late
   * stylesheet link and one late script tag in the
   * neighbourhood the R3 waves opened), and the camera,
   * which gains a named Orrery view on the P1 centre pattern
   * (enterOrrery / exitOrrery save and restore the keeper's
   * standing state whole; setMode and centre entry end it;
   * the resize stand-back and the drift fit-floor read the
   * field's fit while the view stands) — every other line of
   * the camera byte-identical, and the manifest's regression
   * fixtures re-proven on the reworked tree. No other
   * engine, geometry, renderer, label, state, model, or
   * temporal-authority file changes: the mode reads time
   * only through SOFTemporalCursor, and planet positions
   * come from the protected positions layer it names,
   * unedited. Every other protected path still fails this
   * test loudly.
   */
  const orreryModeDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-camera.js"
  ]);
  const carriesOrreryMode = changed.has(
    "docs/assets/js/sphere-orrery-mode.js"
  );
  /*
   * Sphere Equation Always declaration (Dec 3, 2026 — Aaron, from
   * his nine screenshots of the PR #449 preview: "The equation
   * and the hearth should always be made visible. Not click able
   * on and off… How can all of this geometry inter connect? We
   * also can expand further out as needed… See the screenshots
   * and determine everything that needs fixing up"). The audit
   * (checkpoint: sphere-equation-always-checkpoint-2026-12-03)
   * names twelve findings; the fixes cross the fence at exactly
   * four protected paths, each measured before/after by the
   * build's probe (412×892, the screenshots' own stops):
   *   - the camera module (one constant: MAX_ZOOM 8.0 → 10.0,
   *     Aaron's "expand further out"; no motion, selection, or
   *     geometry code changes);
   *   - the label manager (the far band only: the faced Moon
   *     keeps the week skeleton its neighbours keep — the
   *     Dec 3 narrowing of the Nov 22 disclosure, the full face
   *     unchanged at medium band and closer; the sky-phase Moon
   *     disc's live rect joins the blocked ground; a pinned
   *     card's dismissal clears only when its own words change,
   *     Aaron's Dec 2 keeper's-act rule; a stage-edge clamp on
   *     the Moon pills' anchor ride. No calendar code changes);
   *   - the temporal strata module (shell presence discipline:
   *     the vertical-plane rings belong to the window's boundary
   *     years and every fifth year from the reference; every
   *     year keeps its in-plane ring; minor opacity 0.14 →
   *     0.10. Picking is mathematical and untouched);
   *   - the Sphere page (cache stamps for the touched modules
   *     and the stylesheet's eq token; the Equation panel's
   *     comment corrected — the view stands always. Nothing
   *     else on the page).
   * The protected stylesheet's one change (the ≤620px Moon-pill
   * ellipsis cap removed, so a name is never cut) is declared
   * here too and re-pinned by hash in the five suites that pin
   * it, under this same declaration. The build's other files
   * (the Equation view, the Hearth centre, the sky-phase disc,
   * the companion layer, and the two room sheets) live outside
   * the protected directories. The day-zoom module and the
   * lunar reckonings are byte-untouched. This change set
   * declares itself by carrying its signature suite
   * (tests/sphere-equation-view.test.js, outside the protected
   * directories). Every other protected path still fails this
   * test loudly.
   */
  const equationAlwaysDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-camera.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-temporal-strata.js",
    "docs/assets/css/living-time-sphere.css",
    "docs/living-time-sphere.html"
  ]);
  const carriesEquationAlways = changed.has(
    "tests/sphere-equation-view.test.js"
  );
  /*
   * Camera Union declaration (Dec 3, 2026 — Aaron's word, 21:59
   * PST: "Resolve the camera union, prove both, resume the
   * landing"). The inside view (PR #456) and Orrery Mode
   * (PR #448, landed) both rewrote the same three places in the
   * camera: the resize fit, the drift fit-floor, and the export
   * list. The union keeps both, with one stated precedence:
   * dwelling stands above framing — centre mode or the inside
   * reads as NO fit floor and is never stood back by a resize,
   * above the Orrery's field fit, which stands above the plain
   * fit; the export list carries both builds' sets whole
   * (isInside / travelState and enterOrrery / exitOrrery /
   * isOrreryActive). No other camera line changes: both
   * builds' probe evidence was re-measured whole on the
   * resolved tree (the inside view's two turns and hook stand;
   * the Orrery's fit and field at its stop). This declaration
   * is carried by the same signature suite as the Equation
   * Always declaration above, the Sphere line's standing
   * carrier on this branch. Every other protected path still
   * fails this test loudly.
   */
  const cameraUnionDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-camera.js"
  ]);
  const carriesCameraUnion = changed.has(
    "tests/sphere-equation-view.test.js"
  );
  /*
   * Sphere Working Geometry declaration (Dec 3, 2026 — Aaron:
   * "I feel like there should be more geometry around the
   * Sphere... But with real functions", and of the five forms
   * proposed — the full armillary cage, the planets' paths as
   * true tilted rings, the Moon's own tilted path, the three
   * great planes, the stars at their real places: "As for your
   * other ideas of additions. Add all of them."). The build is
   * a companion module in the Equation view's shape
   * (docs/assets/js/sphere-geometry.js + its stylesheet, both
   * outside the protected directories): it draws through the
   * extension host only, reads the numbers the Sphere already
   * keeps (the hearth room's cage numbers, Schlyter's elements
   * from the planetary positions module, the sky engine's Moon
   * elements and bright star catalog, the renderer's own rail
   * radius), and edits no protected module. Its one crossing of
   * the fence is the Sphere page itself: two loader lines (the
   * module's stylesheet and script, stamped ?v=20261203-1) and
   * their comment. Nothing else on the page. This change set
   * declares itself by carrying its signature suite
   * (tests/sphere-geometry.test.js, outside the protected
   * directories). Every other protected path still fails this
   * test loudly.
   */
  const sphereGeometryDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSphereGeometry = changed.has(
    "tests/sphere-geometry.test.js"
  );
  /*
   * One Lunar Authority declaration (Dec 3, 2026 — Aaron's
   * full-force order; the defect was mapped the same day: the
   * Sphere read the Moon three ways at once — the sky line
   * "Waning Crescent, 25% lit", Day Details "Last Quarter ·
   * 35%", the stage banner "Last Quarter, 37% lit"). The
   * ruling: ONE reckoning — the sky engine's computed phase
   * at the day's local midnight, served by the new
   * CodexLunarAuthority module — reads in every panel. The
   * declared set names exactly the protected paths this
   * build touches, each a lunar-reader rewiring and nothing
   * else:
   *   - the page (two script tags: the sky engine and the
   *     authority load with the page, not lazily);
   *   - the UI module (Day Details' phase reads the
   *     authority instead of the calendar's mean-age cosine);
   *   - the live data (the lunar cascade — CodexState,
   *     SOFCalendar, the ledger's equinox layer — replaced
   *     by the authority alone);
   *   - the Today panel (today's Moon from the authority,
   *     not the year's equinox layer);
   *   - the model (the lunar marker's words reckoned by the
   *     authority at the record's equinox instant, its angle
   *     untouched; the today model carries its timezone);
   *   - the accessibility text (the day in words: the marker
   *     line reckoned at the equinox instant by the
   *     authority, and today's own Moon line added).
   * The build's other files (the authority and sky engine
   * modules, the armillary, the sky-phase layer, the sky
   * dome, the companion layer) live outside the protected
   * directories. The ledger's own record data and the
   * calendar core are byte-untouched. This change set
   * declares itself by carrying its signature suite
   * (tests/lunar-authority.test.js, outside the protected
   * directories). Every other protected path still fails
   * this test loudly.
   */
  const oneMoonDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/sphere/living-time-sphere-live-data.js",
    "docs/assets/js/sphere/living-time-sphere-today.js",
    "docs/assets/js/sphere/living-time-sphere-model.js",
    "docs/assets/js/sphere/living-time-sphere-accessibility.js"
  ]);
  const carriesOneMoon = changed.has(
    "tests/lunar-authority.test.js"
  );
  /*
   * The Tap declaration (Dec 3, 2026 — the Universal Spark
   * paper's four tap interactions, adopted by Aaron at 09:00
   * PST; declaration added at this build's landing, Dec 3,
   * 2026, in the fence's own convention, because the build
   * shipped without one and its page crossing otherwise
   * stands uncovered). The tap is a companion module
   * (docs/assets/js/sphere-spark-tap.js + its stylesheet,
   * outside the protected directories) riding the standing
   * roads — goToday, openDayWorld, CodexMemory.recordWitness,
   * openSchedule — and writing through no other. Its one
   * crossing of the fence is the Sphere page itself: two late
   * loader tags (its stylesheet and script) and their
   * comment, beside the Sphere Spark's own late tag. Nothing
   * else on the page. This change set declares itself by
   * carrying its signature suite
   * (tests/sphere-spark-tap.test.js, outside the protected
   * directories). Every other protected path still fails
   * this test loudly.
   */
  const tapDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesTap = changed.has(
    "tests/sphere-spark-tap.test.js"
  );
  /*
   * Midnight default declaration (Dec 3, 2026 — Aaron's
   * standing ruling, Nov 26, 2026, live Nov 27: the whole
   * site reads the day from local midnight, everywhere. The
   * Dec 3, 2026 verification proved the ruling had never
   * landed at the defaults: "sunset" — a fixed 18:00 local
   * clock — was still the default at four layers). This
   * change set declares itself by carrying its signature
   * test (tests/midnight-default.test.js, which lives
   * outside the protected directories), and its declared
   * set names exactly the three protected paths it touches,
   * one default word in each:
   *   - the temporal cursor controller (getBoundary()'s
   *     fallback 'sunset' -> 'midnight'; SOFObservatoryState
   *     is never assigned anywhere, so the fallback is the
   *     operative default — an explicit boundary choice
   *     still stands);
   *   - the temporal coordinate UI (its own label feed's
   *     fallback 'sunset' -> 'midnight', so no coordinate
   *     is stamped 'sunset' while its day math is midnight;
   *     the coordinate engine records the word as a label
   *     only and is itself untouched);
   *   - the sphere model (buildTodayModel's fallback
   *     boundaryMode || "sunset" -> "midnight"; an explicit
   *     boundaryMode still stands).
   * No geometry, rendering, camera, motion, or selection
   * changes; the only label change is the boundary word
   * itself, which is this build's whole subject. The Moons
   * page's frozen config (part (d) of the verification) is
   * Aaron's separate call and is not touched. Every other
   * protected path still fails this test loudly.
   */
  const midnightDefaultDeclaredProtected = new Set([
    "docs/assets/js/calendar/temporal-cursor-controller.js",
    "docs/assets/js/calendar/temporal-coordinate-ui.js",
    "docs/assets/js/sphere/living-time-sphere-model.js"
  ]);
  const carriesMidnightDefault = changed.has(
    "tests/midnight-default.test.js"
  );
  /*
   * Sphere Day-Plus declaration (Dec 3, 2026 — Aaron: "After you
   * click on a day I notice that there's no real button to add
   * for scheduling anymore. So there's gotta be a little plus in
   * the schedule on the label that pops up"). The build's probe
   * (412×892) measured the defect exactly: the B7.58 "+ Schedule"
   * button stood hidden in every label, because its visibility
   * rule names a target id ("selected-day") no producer emits —
   * the renderer's own-targets list lost its selection cards in
   * B7.29 — and the live-today card matched no term either. The
   * fixes cross the fence at exactly three protected paths:
   *   - the renderer (one target restored in the landmarks list:
   *     the selected day's own card, from the selected-day
   *     marker, the one card B7.58 was built for; the helper
   *     returns null while that marker is hidden, which is
   *     exactly when the selected day is today, so no duplicate
   *     stands; and the live-today target gains
   *     selected: selectedMatchesToday. No geometry, rendering,
   *     camera, motion, or calendar code changes);
   *   - the label manager (the B7.58 visibility rule and the
   *     button's click guard gain one term — kind "pattern-day"
   *     with selected — so today's card carries the button when
   *     today is the selected day. The button, its text, its
   *     cursor-authority date road, and its planner road are
   *     untouched);
   *   - the Sphere page (cache stamps for the touched modules
   *     and the stylesheet: &dp=20261203-1. Nothing else).
   * The protected stylesheet's change (the live-today card joins
   * the B7.61 live-button exceptions, so its + Schedule is a real
   * button) is declared here too and re-pinned by hash in the
   * five suites that pin it, under this same declaration. The
   * build's finishing probe found one more layer, on the
   * unprotected armillary sheet: its frame rule stood every
   * card's + Schedule down with display: none !important, so
   * the unhidden button still never showed. That rule is now
   * scoped — the stand-down holds for every card except the
   * day's own two (selected-day, live-today) — and the page
   * stamps that sheet with the build's stamp too. The
   * day-zoom module is byte-untouched. This change set declares
   * itself by carrying its signature suite
   * (tests/sphere-day-plus.test.js, outside the protected
   * directories). Every other protected path still fails this
   * test loudly.
   */
  const dayPlusDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/living-time-sphere.html"
  ]);
  const carriesDayPlus = changed.has(
    "tests/sphere-day-plus.test.js"
  );
  /*
   * Stage Phone-Fit declaration (Dec 3, 2026 — Aaron's tablet
   * screenshots of the live page, 22:53–22:54 PST: "You can see
   * what needs to be done. Also the ask and tour button is
   * covering other buttons."). Five fixes, all in the page
   * layer and the companion sheets (sphere-armillary.js/css,
   * sphere-fullscreen.css, sphere-equation-view.js — each
   * outside the protected directories): the Tour/Ask tray is
   * seated into the bottom bar instead of floating over the
   * Pattern tab; at phone width the bar's mode control takes
   * its own full row so no segment clips; the Moon line stands
   * in the stage's top margin instead of on the Sphere's face;
   * the sky line's honest sentence names what is missing; the
   * Equation plates' clamp re-measures true plate sizes. The
   * one protected path this change set touches is the page
   * itself, and only in five cache-stamp attributes (the
   * armillary script and sheet, the fullscreen sheet, the
   * equation view script and sheet). No geometry, rendering, camera,
   * motion, selection, label, or calendar code changes; no
   * record code is touched. This change set declares itself by
   * carrying its signature suite
   * (tests/sphere-stage-phone-fit.test.js, outside the
   * protected directories). Every other protected path still
   * fails this test loudly.
   */
  const stageFitDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesStageFit = changed.has(
    "tests/sphere-stage-phone-fit.test.js"
  );
  /*
   * Label Discipline declaration (Dec 3, 2026 — Aaron's verdict
   * over his own screenshots of the Sphere's day zoom: "There
   * is confliction in the labeling and how the labeling acts
   * is not very good"). One law for every label on the stage:
   * exactly one day card stands at a time and cards are opaque;
   * chips, markers, and the rim name tags yield rather than
   * overlap; the script band quiets at the day stop. In the
   * renderer this touches presentation only — the name-tag
   * yield in the keep-whole pass (a tag whose screen box would
   * overlap a higher tag's rests for that frame; no anchor,
   * geometry, or label content moves) and the script band's
   * light inside the day boundary (opacity and emissive only;
   * its texture and inscription are untouched). In the sphere
   * stylesheet it is one line: the semantic label's face made
   * opaque. The build's other files live outside the protected
   * directories (the Day World adapter and its sheet, carrying
   * the one-card seat and the chip's opaque face). The
   * declaration is carried by the build's own suite,
   * tests/sphere-label-discipline.test.js. Every other
   * protected path still fails this test loudly.
   */
  const labelDisciplineDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/css/living-time-sphere.css"
  ]);
  const carriesLabelDiscipline = changed.has(
    "tests/sphere-label-discipline.test.js"
  );
  /*
   * Labels + Visibility Overhaul declaration (Dec 4, 2026 —
   * Aaron's direction over his tablet screenshots of v56:
   * "Need to work on labels and how they are viewed. After a
   * while all those labels were not showing. The days need to
   * get bigger as you get closer and arrange better as well as
   * the moon days. Really go over the details of the Sphere...
   * Make everything make sense."). Under the R1.7 improvement
   * release, this change set touches exactly two protected
   * paths, presentation only:
   *   - the label manager (day plates shed by count, never by
   *     size: a plate whose pitch cap would render it under
   *     10px steps down for the pass, and the per-frame track
   *     fades it under the same floor; the Selected Day card
   *     tries the stage's corners before its ring ground. No
   *     anchor, pitch, swell constant, cap fraction, gate, or
   *     selection changes — the swell constants and the 0.8
   *     pitch law are pinned untouched by the build's suite);
   *   - the renderer (the Moon identity numbers' point size
   *     gains a depth term, scale = clamp(2.25 / distance,
   *     0.6, 2.0); no seat, anchor, disclosure, geometry, or
   *     picking changes).
   * The build's other files live outside the protected
   * directories (the geometry and Equation plate passes and
   * their sheets, the Day World adapter's sheet). The
   * declaration is carried by the build's own suite,
   * tests/sphere-labels-overhaul.test.js. Every other
   * protected path still fails this test loudly.
   */
  const labelsOverhaulDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js"
  ]);
  const carriesLabelsOverhaul = changed.has(
    "tests/sphere-labels-overhaul.test.js"
  );
  /*
   * Group Sphere marks declaration (Dec 5, 2026 — Aaron's
   * direction, Dec 4, 2026, 18:49 PST: when people schedule
   * in the Discord house, the meeting stands on the group's
   * shared Sphere by the same act; ruled with the design's
   * three decisions the same evening, and ordered built
   * Dec 5, 2026: "Work on all that"). The group Sphere
   * design names this stage a protected release of the same
   * kind the Circle's Stage 4 carries, landed as its own
   * named release on a batched landing. This change set
   * declares itself by carrying its signature file
   * (tests/sphere-group-sphere-marks.test.js), and its
   * declared set is EMPTY, stated in the open: the release
   * touches no protected path at all. The marks stand in
   * the scene through the extension host, the sanctioned
   * seam the Hearth itself uses, from a new module outside
   * the protected directories
   * (docs/assets/js/sphere-discord-marks.js), loaded only in
   * Discord mode by the Activity bridge (also outside the
   * protected directories), seated by the mode sheet (also
   * outside), and fed by a Netlify function outside the
   * site tree. No geometry, rendering, camera, motion,
   * selection, label, or calendar file is touched, and the
   * page's behaviour on the open web is unchanged (the
   * module is never loaded there). The empty set is the
   * boundary: if a future change under this name reaches
   * for a protected path, this test fails it loudly until
   * the path is named here on purpose.
   */
  const groupSphereMarksDeclaredProtected = new Set([]);
  const carriesGroupSphereMarks = changed.has(
    "tests/sphere-group-sphere-marks.test.js"
  );
  /*
   * Display Sparks seat declaration (Dec 5, 2026 — Aaron adopted
   * the site's six display Sparks whole, the Moon Spark and the
   * Day Out of Time Spark standing on the Sphere page). The
   * release declares itself by carrying its signature file
   * (tests/display-sparks.test.js, outside the protected
   * directories). Its declared set names exactly one protected
   * path, docs/living-time-sphere.html, and the touch is exactly:
   * one stylesheet link, one empty seat section after the hero
   * description (a page chip OUTSIDE the instrument), and two
   * script tags at the end of the body. The seat fills only on
   * the new moon, the full moon, and the Day Out of Time, by the
   * one calendar and lunar authorities, and removes itself on
   * every other day. No geometry, rendering, camera, motion,
   * selection, label, or calendar file is touched, and the
   * instrument's behaviour is unchanged. Every other protected
   * path still fails this test loudly.
   */
  const displaySparksDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesDisplaySparks = changed.has(
    "tests/display-sparks.test.js"
  );
  /*
   * Sphere share-meta declaration (Dec 5, 2026 — Aaron granted
   * the Sphere page's share stack as one of two small named
   * releases at 23:22 PST: head-only share metadata, the title
   * separator brought to the house middle dot and the full
   * og/twitter stack seated after the canonical, the share
   * image at the Sphere master. The metadata branch prepared
   * the change the same night and this test refused it for
   * want of a declaration; at 23:49 PST Aaron ruled: "Declare
   * it under the R2 mechanism."). This change set declares
   * itself by carrying its signature file
   * (tests/sphere-share-meta.test.js, outside the protected
   * directories), and its declared set names exactly one
   * protected path: the Sphere page, changed in its head
   * only — the title separator and fifteen share-meta lines
   * after the canonical link; the canonical and theme-color
   * already stand and stay untouched, and the page's body is
   * byte-identical. No geometry, rendering, camera, motion,
   * selection, label, calendar, service-worker, or version
   * file is touched, and the instrument's behaviour is
   * unchanged. Every other protected path still fails this
   * test loudly.
   */
  const sphereShareMetaDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSphereShareMeta = changed.has(
    "tests/sphere-share-meta.test.js"
  );
  /*
   * Sphere load-in declaration (Dec 6, 2026 — Aaron, Dec 5, 2026:
   * the Sphere "needs to load in highly professional and
   * wonderfully. It's a bit glitch loading in", and "the moon
   * numbers need fixing also"). The release declares itself by
   * carrying its signature file (tests/sphere-load-in-2026-12-06
   * .test.js, outside the protected directories). Its declared
   * set names exactly three protected paths, and the touches are
   * exactly: in the page — one inline entrance style block (the
   * stage pieces' first-paint seats and the pre-settle overlay
   * hold, values identical to their late sheets), the canonical
   * cursor pair moved from the deferred phase queue into a
   * DOMContentLoaded lane in the page's own boot script, and
   * cache stamps; in the renderer — updateSelectedState now runs
   * the same state-key-guarded armillary dressing sync
   * updateScene always ran, so the hub plate and script band read
   * the shown day (a label/state sync; no geometry); in the app
   * shell — the header's coordinate reader reads the Pattern
   * position from the canonical coordinate's remnant13Moons, plus
   * a one-time read of an already-standing cursor. No geometry,
   * rendering, camera, motion, selection, or label behaviour is
   * changed; the instrument's settled appearance is identical.
   * Every other protected path still fails this test loudly.
   */
  const loadInDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-app-shell.js"
  ]);
  const carriesLoadIn = changed.has(
    "tests/sphere-load-in-2026-12-06.test.js"
  );
  /*
   * Sphere demo seat declaration (Dec 5, 2026 — Aaron, on
   * watching the professional Sphere demo: "That is good. Use
   * it."; and the same night, when the placement stopped at
   * this test's line and the routes were put to him: "Declare
   * it under the R2 mechanism."). This change set declares
   * itself by carrying its signature file
   * (tests/sphere-demo-seat.test.js, outside the protected
   * directories), and its declared set names exactly one
   * protected path: the Sphere page, changed by page furniture
   * only — one compact section at the foot of the page's main,
   * below the instrument: a heading, one line naming the film,
   * and the player. The player stood first as the local film
   * with its poster and preload="none", in the site's standing
   * film pattern; since Dec 9, 2026 (Aaron: "the YouTube
   * replacing the videos… as the YouTube videos come out, we
   * will update the videos") the seat carries the film's
   * YouTube embed in the same place and size, loading lazy,
   * and the web encode has left the tree. The poster stands
   * in docs/assets/media/, outside the protected
   * directories. No geometry, rendering, camera, motion,
   * selection, label, calendar, service-worker, or version
   * file is touched, and the instrument's behaviour is
   * unchanged. Every other protected path still fails this
   * test loudly.
   */
  const sphereDemoSeatDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSphereDemoSeat = changed.has(
    "tests/sphere-demo-seat.test.js"
  );
  /*
   * Live Play declaration (Dec 6, 2026 — Aaron, from the live
   * page: "The play either needs to be heavily rethought. Or
   * have a real life play button so it moves around." —
   * "Build the live Play" — "Make it a good one." The same
   * night: "Give it more subtle animations" for the Spark,
   * and the year-travel items: "The year switch on the sphere
   * is not working how I expected. And it only has 2026 2027
   * 2028." — "And rotating the sphere left and right didn't
   * change years."). The release declares itself by carrying
   * its signature file (tests/sphere-live-play.test.js,
   * outside the protected directories). Its declared set
   * names exactly two protected paths and the touches are
   * exactly: on docs/living-time-sphere.html — one script
   * tag and one stylesheet link riding the late roads, plus
   * version bumps on the assets this build touches; and in
   * docs/assets/js/sphere/living-time-sphere-ui.js — the
   * year-navigator wiring only: the switch's list read live
   * from the measured years with the standing year joined to
   * it, and the one livingtime:selectionchange emission at
   * the end of a year switch, the same word the day road
   * speaks, so the event-driven panels follow a year switch
   * as they follow a day; and in
   * docs/assets/js/sphere/living-time-sphere-model.js — one
   * guard in buildYearModel: a year with no measured equinox
   * record builds its model from the empty record the
   * function's own fallbacks already keep, instead of
   * throwing the model and the render away.
   * The live play itself is a new module and sheet
   * outside the protected directories that press the Temporal
   * Lens's own Play and set its own speed select — no second
   * engine, no geometry, rendering, camera, motion, selection,
   * label, or calendar logic touched. Every other protected
   * path still fails this test loudly.
   */
  const livePlayDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/sphere/living-time-sphere-model.js"
  ]);
  const carriesLivePlay = changed.has(
    "tests/sphere-live-play.test.js"
  );
  /*
   * Sphere detailing declaration (Dec 6, 2026 — Aaron's
   * order: "Work on the detailing also so more of it makes
   * sense", re-confirmed the same morning: "Work on all of
   * that"). Wording only, under Aaron's standing clarity law
   * (Dec 2, 2026: every form labelled with its job, every
   * measurement carrying its what/how/why, plain words
   * first). The declared set names exactly the protected
   * paths this pass touches, each a wording change and
   * nothing else:
   *   - the accessibility text (the day in words: the
   *     equinox-moment Moon line names its moment instead of
   *     reading as a second, contradicting Moon for the day;
   *     the Passage line names the Passage and rounds its
   *     hours and days honestly; the Pattern angle and the
   *     Passage and spiral lines carry their one-clause
   *     measure — clockwise from the top, depth 0 at the
   *     centre to 1 at the rim);
   *   - the UI module (the measured-year span in four
   *     standing texts is read from the ledger's own list —
   *     the navigator's source — instead of a hardcoded
   *     "2014–2026" that stood a year behind the record;
   *     two "What am I seeing?" lines plained);
   *   - the Today panel (the same span fix in its spiral
   *     summary line);
   *   - the temporal strata (the reference year's card
   *     detail no longer echoes its own label: "the day you
   *     are standing on"; every other year keeps its
   *     sentence);
   *   - the page (cache-stamp bumps on the two stamped
   *     touched assets only: the UI module and the temporal
   *     strata).
   * The pass's other files (the armillary readout, the
   * geometry panel, the Spark companion introductions) live
   * outside the protected directories. No geometry,
   * rendering, camera, motion, selection, label-seating, or
   * calendar code changes; the load-in and live-Play builds'
   * behaviour is untouched; no Spark record is read or
   * written. This change set declares itself by carrying its
   * signature suite (tests/sphere-detailing.test.js, outside
   * the protected directories). Every other protected path
   * still fails this test loudly.
   */
  const detailingDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-accessibility.js",
    "docs/assets/js/sphere/living-time-sphere-ui.js",
    "docs/assets/js/sphere/living-time-sphere-today.js",
    "docs/assets/js/sphere/living-time-sphere-temporal-strata.js"
  ]);
  const carriesDetailing = changed.has(
    "tests/sphere-detailing.test.js"
  );
  /*
   * Sphere symbol set declaration (Dec 6, 2026 — Aaron approved
   * symbol sheet v3: "That's good. Use those."). This change
   * set declares itself by carrying its signature file
   * (tests/sphere-symbols.test.js, outside the protected
   * directories), and its declared set names exactly one
   * protected path: the Sphere page, changed by page furniture
   * only — one script tag and one stylesheet link riding the
   * late roads, a comment naming the build, and the version
   * bump on sphere-play.js, an asset this build touches. The
   * symbol module, its sheet, and the games' redesign
   * (sphere-play.js: the hunt's face and distance lines,
   * Echo's stones and second chance, the turning's gate and
   * first-hour window) all live outside the protected
   * directories. No geometry, rendering, camera, motion,
   * selection, label, calendar, service-worker, or version
   * file is touched, and the instrument's behaviour is
   * unchanged — the symbols press the standing controls' own
   * buttons, one logic path throughout. Every other protected
   * path still fails this test loudly.
   */
  const sphereSymbolsDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesSphereSymbols = changed.has(
    "tests/sphere-symbols.test.js"
  );
  /*
   * Days-visibility declaration (Dec 6, 2026 — Aaron:
   * "Commission both Sphere builds"; "Do all the building we
   * talked about. Anything you can take charge of to make
   * this sphere way better."). The Sphere programme: the
   * days-visibility law (the six countries, the stride rule,
   * the opacity ramp, the Approach window, approach growth,
   * the wave), the last rival Moon fallbacks closed, the
   * kept-record marks made tappable, and true seed faces at
   * the Hearth. This change set declares itself by carrying
   * its signature suite (tests/sphere-days-visibility-law
   * .test.js, outside the protected directories), and its
   * declared set names exactly the protected paths it
   * touches, each touch named:
   *   - the semantic-zoom module (the law itself, as pure
   *     functions of distance; the near band's dayLabelMode
   *     becomes "window" — disclosure widening monotonically);
   *   - the camera (the boot's fit contribution capped at
   *     the Working line for every mode but Years, so a phone
   *     opens on drawn days; the wheel destination clamped
   *     by the stride rule);
   *   - the renderer (the semantic state enriched with the
   *     country, window and approach scale; the day-node
   *     field's opacity ramped per frame between the bands'
   *     own anchors; the tap capture floored at 22 px; the
   *     kept-record gems and trail lights pickable, each
   *     explaining itself in one line);
   *   - the label manager (the Approach window gate in the
   *     rail rule, key days exempt; the wave seated on the
   *     plates' CSS translate road with per-seat delays and
   *     a travel pause; entering labels fading in; the
   *     approach factor composed into plate scale and the
   *     tracked baseScale alike);
   *   - the SVG renderer (the still honours the window);
   *   - the state and URL-state modules ("window" accepted
   *     so the effective mode round-trips; never a stored
   *     preference);
   *   - the stylesheet (the wave and enter-fade keyframes
   *     and their reduced-motion stilling, appended at the
   *     sheet's end; no standing rule edited — the sheet's
   *     byte pins are re-declared with this build's hash in
   *     the five pinning suites).
   * The programme's other files (the layered years' Deep
   * Far growth, the sky layer's closed fallbacks, the
   * Hearth's true faces and stated purposes) live outside
   * the protected directories. The R1.7 regression manifest
   * (tests/sphere-improvement-release.test.js) stands green
   * on this tree. Every other protected path still fails
   * this test loudly.
   */
  const daysVisibilityDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-semantic-zoom.js",
    "docs/assets/js/sphere/living-time-sphere-camera.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js",
    "docs/assets/js/sphere/living-time-sphere-label-manager.js",
    "docs/assets/js/sphere/living-time-sphere-renderer-svg.js",
    "docs/assets/js/sphere/living-time-sphere-state.js",
    "docs/assets/js/sphere/living-time-sphere-url-state.js",
    "docs/assets/css/living-time-sphere.css"
  ]);
  const carriesDaysVisibility = changed.has(
    "tests/sphere-days-visibility-law.test.js"
  );
  /*
   * Leap seam declaration (Dec 6, 2026 — Aaron's word: "We
   * need to fix that though"). The seam logged Nov 20, 2026:
   * the coordinate engine's fallback decomposition — the
   * fixed 365-day cycle it used when PatternCalendar is not
   * loaded — counted the leap Deep Time Day (2028-04-16) as
   * Pattern Day 1 of the next cycle, where PatternCalendar
   * holds it outside the count. The Nov 20 closing had closed
   * the seam only on the canonical path. This change set
   * declares itself by carrying its signature test
   * (tests/leap-seam-fix.test.js, which walks the leap spans
   * day by day in both engine paths), and its declared set
   * names exactly one protected path: the coordinate engine,
   * whose fallback now walks the same anniversary windows
   * PatternCalendar counts by. No geometry, rendering,
   * camera, motion, selection, or label file is touched, and
   * the canonical path's outputs are byte-identical before
   * and after (proven in the change set's battery). Every
   * other protected path still fails this test loudly.
   */
  const leapSeamDeclaredProtected = new Set([
    "docs/assets/js/calendar/temporal-coordinate-engine.js"
  ]);
  const carriesLeapSeam = changed.has(
    "tests/leap-seam-fix.test.js"
  );
  /*
   * Sunset standard declaration (Dec 7, 2026 — Aaron's
   * ruling, 18:04 PST: "Make sunset the standard everywhere").
   * The Pattern Day, its Moon day, and the Day Turn's 13
   * hours all turn at sunset; the Nov 26, 2026 midnight
   * reading this branch supersedes stood as the site's law
   * until this word. This change set declares itself by
   * carrying its signature test (tests/sunset-standard
   * .test.js, which lives outside the protected directories
   * and re-pins the fixtures under the standard), and its
   * declared set names exactly the five protected paths it
   * touches — in each, the temporal derivation only: one
   * default boundary word (or its normalization fallback),
   * nothing else:
   *   - pattern-calendar.js (the authority's own default
   *     boundaryMode "midnight" -> "sunset", and an unlisted
   *     mode now normalizes to "sunset" instead of
   *     "midnight"; the boundary arithmetic is untouched);
   *   - temporal-cursor-controller.js (getBoundary()'s
   *     fallback 'midnight' -> 'sunset'; an explicit boundary
   *     choice still stands);
   *   - temporal-coordinate-engine.js (the coordinate's
   *     recorded boundary word defaults to 'sunset'; the
   *     engine's decomposition arithmetic is untouched);
   *   - temporal-coordinate-ui.js (its label feed's fallback
   *     'midnight' -> 'sunset', so no coordinate is stamped
   *     'midnight' while its day math is sunset);
   *   - living-time-sphere-model.js (buildTodayModel's
   *     fallback boundaryMode || "midnight" -> "sunset"; an
   *     explicit boundaryMode still stands).
   * No geometry, rendering, camera, motion, selection, or
   * label file is touched; the only label change is the
   * boundary word itself, which is this build's whole
   * subject. Every other protected path still fails this
   * test loudly.
   */
  const sunsetStandardDeclaredProtected = new Set([
    "docs/assets/js/calendar/pattern-calendar.js",
    "docs/assets/js/calendar/temporal-cursor-controller.js",
    "docs/assets/js/calendar/temporal-coordinate-engine.js",
    "docs/assets/js/calendar/temporal-coordinate-ui.js",
    "docs/assets/js/sphere/living-time-sphere-model.js"
  ]);
  const carriesSunsetStandard = changed.has(
    "tests/sunset-standard.test.js"
  );
  /*
   * The bigger step declaration (Dec 12, 2026 — Aaron,
   * answering the Hearth round's report, which named these
   * two moves and held them for his word: "Do whatever is
   * best."). This change set declares itself by carrying its
   * signature file
   * (tests/sphere-bigger-step-2026-12-12.test.js, outside
   * the protected directories), and its declared set names
   * exactly two protected paths: the materials (ONE
   * constant — globeHeight 0.115 → 0.17, the taller pin, so
   * the Hearth's fire stands in the open band beneath the
   * lifted globe; the pin, the collar, and the globe all
   * derive from that constant) and the Sphere page (tag
   * sequencing only: the crossings reckoning and the
   * layered years move from the boot set to the page's own
   * late set, in their original order, so the far-view
   * weight lands after the first frame; the Equation view
   * stays at boot as the centre's standing dress). No
   * renderer, camera, motion, selection, label, calendar,
   * service-worker, or version file is touched. Every
   * other protected path still fails this test loudly.
   */
  const biggerStepDeclaredProtected = new Set([
    "docs/assets/js/sphere/living-time-sphere-materials.js",
    "docs/living-time-sphere.html"
  ]);
  const carriesBiggerStep = changed.has(
    "tests/sphere-bigger-step-2026-12-12.test.js"
  );
  /*
   * The Digital Pass landing declaration (Dec 12, 2026 —
   * Aaron's word, given with the stop in view: "Let's merge
   * all else we need to."). This change set declares itself
   * by carrying its signature file
   * (tests/digital-pass-site-aura.test.js, outside the
   * protected directories), and its declared set names
   * exactly one protected path: the Sphere page — and on
   * that page exactly two lines, the cache marks on the
   * display-sparks.css link (?v=20261205-1 → ?v=20261209-1)
   * and the sphere-spark.css late link (?v=20261124-2 →
   * ?v=20261209-1), so the Digital Pass round's refreshed
   * seat-light styles reach returning visitors. No geometry,
   * rendering, camera, motion, selection, label, calendar,
   * service-worker, or version file is touched. Every other
   * protected path still fails this test loudly.
   */
  const digitalPassDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesDigitalPass = changed.has(
    "tests/digital-pass-site-aura.test.js"
  );
  /*
   * Winter Ranger rim-seat declaration (Dec 23, 2026 — Aaron's
   * word on the voice call: "Yeah, do the Ranger rim seat").
   * This change set declares itself by carrying its signature
   * file (the Dino seats glue, docs/assets/js/dino-seats.js,
   * which lives outside the protected directories), and its
   * declared set names exactly one protected path: the Sphere
   * page, changed by frame additions only — one stylesheet
   * link and two defer script tags for the Dino seed road,
   * and one ambient seat span at the sphere wrapper. The
   * Ranger is drawn on the page's frame, keeping watch along
   * the canvas wrap's rim; nothing inside the canvas wrap is
   * touched, and no geometry, rendering, camera, motion,
   * selection, label, calendar, service-worker, or version
   * file moves. The page's own byte pin is re-struck in the
   * open in the first-law battery, declared beside the pin.
   * Every other protected path still fails this test loudly.
   */
  const rangerRimDeclaredProtected = new Set([
    "docs/living-time-sphere.html"
  ]);
  const carriesRangerRim = changed.has(
    "docs/assets/js/dino-seats.js"
  );
  /*
   * Web loop-cure + CSP extraction declaration (Dec 28, 2026 —
   * Aaron's named word in the main chat: "Go ahead in the
   * scroll-of-fire tree despite the flag — web Sphere copy too",
   * the same word that released the Living Day v63.45 Sphere loop
   * cure earlier that night). This change set declares itself by
   * carrying its signature file (the Sphere page's boot/phase
   * loader, extracted from the page's inline scripts to
   * docs/assets/js/inline/ under the house CSP road — it lives
   * outside the protected directories), and its declared set
   * names exactly the two protected paths it touches, each
   * flagged in the PR in capital terms with regression proof:
   *   - the animation module (the loop cure only, struck in the
   *     v63.45 discipline: the catch counts the frame error,
   *     reports it, still fires the error callback, and
   *     reschedules; only 30 consecutive failures stop the loop;
   *     a successful frame resets the count. Control handling
   *     only — no geometry, camera, motion, or label line
   *     moves. Proven by fault injection over the real file:
   *     one error → alive; 30 in a row → stopped; 29 + success
   *     + 29 → alive; the pre-cure file fails as diagnosed);
   *   - the page (its nine inline scripts extracted verbatim to
   *     external files and one inline onclick moved to its own
   *     file, so the page's own CSP stops refusing its scripts;
   *     tags and load order otherwise as they stood).
   * PatternCalendar and the rest of the canonical pipeline are
   * byte-untouched. Every other protected path still fails this
   * test loudly.
   */
  const loopCureDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-animation.js"
  ]);
  const carriesLoopCure = changed.has(
    "docs/assets/js/inline/db743154b0655d96.js"
  );
  /*
   * Centre-disc cure declaration (Dec 29, 2026 — Aaron's
   * protected release, tapped in the main chat in his words:
   * "Release it — cure the centre disc"). This change set
   * declares itself by carrying its signature file (its own
   * measurement suite, tests/sphere-centre-disc-cure-2026-12-29
   * .test.js, which lives outside the protected directories),
   * and its declared set names exactly the two protected paths
   * it touches:
   *   - the 3D renderer (ONE turn inside ONE function:
   *     _drawArmillaryHubPlate draws the hub plate's
   *     inscription turned half a circle in its own canvas —
   *     save / translate / rotate(π) / translate, restored
   *     after — so the words stand on the standing camera's
   *     half of the plate, upright, instead of the far half,
   *     upside down behind the globe: the Dec 28 sweep's
   *     D-03. The parchment and rings are centred and read
   *     identically; no geometry, camera, motion, or other
   *     label line moves. Proven by measurement over the real
   *     function in the signature suite: every line lands at
   *     its half-turn place, turned π, the rings unmoved);
   *   - the page (exactly two lines: the cache mark
   *     &cd=20261229-1 appended to the renderer-3d preload and
   *     script tags, the standing seam, so the cured renderer
   *     reaches returning visitors).
   * The renderer's byte pin is re-struck in the open in the
   * first-law battery, declared beside the pin; the same
   * sitting seals PR #650's two un-pinned moves (the
   * animation module and this page's CSP extraction) under
   * their own declarations beside their pins. Every other
   * protected path still fails this test loudly.
   */
  const centreDiscDeclaredProtected = new Set([
    "docs/living-time-sphere.html",
    "docs/assets/js/sphere/living-time-sphere-renderer-3d.js"
  ]);
  const carriesCentreDisc = changed.has(
    "tests/sphere-centre-disc-cure-2026-12-29.test.js"
  );
  for (const file of changed) {
    if (!protectedPaths.has(file)) continue;
    assert.ok(
      (carriesR2Rework && r2DeclaredProtected.has(file)) ||
        (carriesDayWorld && dayWorldDeclaredProtected.has(file)) ||
        (carriesDeepTime && deepTimeDeclaredProtected.has(file)) ||
        (carriesAmbient && ambientDeclaredProtected.has(file)) ||
        (carriesRebuild && rebuildDeclaredProtected.has(file)) ||
        (carriesArmillary && armillaryDeclaredProtected.has(file)) ||
        (carriesSpherefix && spherefixDeclaredProtected.has(file)) ||
        (carriesTrackerRemoval && trackerRemovalDeclaredProtected.has(file)) ||
        (carriesQuests && questsDeclaredProtected.has(file)) ||
        (carriesDeepfix && deepfixDeclaredProtected.has(file)) ||
        (carriesProtectedThree && protectedThreeDeclaredProtected.has(file)) ||
        (carriesDetails && detailsDeclaredProtected.has(file)) ||
        (carriesAppMode && appModeDeclaredProtected.has(file)) ||
        (carriesMobileStage && mobileStageDeclaredProtected.has(file)) ||
        (carriesAppBridge && appBridgeDeclaredProtected.has(file)) ||
        (carriesProtectedPerf && protectedPerfDeclaredProtected.has(file)) ||
        (carriesPwaIdentity && pwaIdentityDeclaredProtected.has(file)) ||
        (carriesImprovementRelease && improvementReleaseDeclaredProtected.has(file)) ||
        (carriesLagPass && lagPassDeclaredProtected.has(file)) ||
        (carriesHearthCentre && hearthCentreDeclaredProtected.has(file)) ||
        (carriesOnlinePerf && onlinePerfDeclaredProtected.has(file)) ||
        (carriesZoomRuling && zoomRulingDeclaredProtected.has(file)) ||
        (carriesLayeredYears && layeredYearsDeclaredProtected.has(file)) ||
        (carriesBetterment && bettermentDeclaredProtected.has(file)) ||
        (carriesEquinoxBetter && equinoxBetterDeclaredProtected.has(file)) ||
        (carriesObservatoryVerdict && observatoryVerdictDeclaredProtected.has(file)) ||
        (carriesLabeling && labelingDeclaredProtected.has(file)) ||
        (carriesPairHideSettle && pairHideSettleDeclaredProtected.has(file)) ||
        (carriesSpherePolish && spherePolishDeclaredProtected.has(file)) ||
        (carriesSiteLiving && siteLivingDeclaredProtected.has(file)) ||
        (carriesSphereTourFix && sphereTourFixDeclaredProtected.has(file)) ||
        (carriesMobilePass && mobilePassDeclaredProtected.has(file)) ||
        (carriesOrreryMode && orreryModeDeclaredProtected.has(file)) ||
        (carriesEquationAlways && equationAlwaysDeclaredProtected.has(file)) ||
        (carriesCameraUnion && cameraUnionDeclaredProtected.has(file)) ||
        (carriesSphereGeometry && sphereGeometryDeclaredProtected.has(file)) ||
        (carriesOneMoon && oneMoonDeclaredProtected.has(file)) ||
        (carriesTap && tapDeclaredProtected.has(file)) ||
        (carriesMidnightDefault && midnightDefaultDeclaredProtected.has(file)) ||
        (carriesDayPlus && dayPlusDeclaredProtected.has(file)) ||
        (carriesStageFit && stageFitDeclaredProtected.has(file)) ||
        (carriesLabelDiscipline && labelDisciplineDeclaredProtected.has(file)) ||
        (carriesLabelsOverhaul && labelsOverhaulDeclaredProtected.has(file)) ||
        (carriesDisplaySparks && displaySparksDeclaredProtected.has(file)) ||
        (carriesSphereShareMeta && sphereShareMetaDeclaredProtected.has(file)) ||
        (carriesLoadIn && loadInDeclaredProtected.has(file)) ||
        (carriesSphereDemoSeat && sphereDemoSeatDeclaredProtected.has(file)) ||
        (carriesLivePlay && livePlayDeclaredProtected.has(file)) ||
        (carriesDetailing && detailingDeclaredProtected.has(file)) ||
        (carriesSphereSymbols && sphereSymbolsDeclaredProtected.has(file)) ||
        (carriesGroupSphereMarks && groupSphereMarksDeclaredProtected.has(file)) ||
        (carriesDaysVisibility && daysVisibilityDeclaredProtected.has(file)) ||
        (carriesLeapSeam && leapSeamDeclaredProtected.has(file)) ||
        (carriesSunsetStandard && sunsetStandardDeclaredProtected.has(file)) ||
        (carriesDiscordActivity && discordActivityDeclaredProtected.has(file)) ||
        (carriesGrand13 && grand13DeclaredProtected.has(file)) ||
        (carriesOpenCommons && openCommonsDeclaredProtected.has(file)) ||
        (carriesBiggerStep && biggerStepDeclaredProtected.has(file)) ||
        (carriesDigitalPass && digitalPassDeclaredProtected.has(file)) ||
        (carriesRangerRim && rangerRimDeclaredProtected.has(file)) ||
        (carriesLoopCure && loopCureDeclaredProtected.has(file)) ||
        (carriesCentreDisc && centreDiscDeclaredProtected.has(file)),
      `R1.7 protected file changed: ${file}`
    );
  }
});
