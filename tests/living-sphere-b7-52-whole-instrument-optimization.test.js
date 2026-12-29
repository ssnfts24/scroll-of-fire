const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};


test('B7.52 lazy-builds environment and seasonal geometry only when data exists', () => {
  const src = read('docs/assets/js/sphere/living-time-sphere-renderer-3d.js');
  const env = src.slice(src.indexOf('function _applyEnvironmentState()'), src.indexOf('const _environmentController'));
  assert.ok(env.indexOf('const hasData') < env.indexOf('_buildEnvironmentLayerObjects()'));
  assert.match(env, /if \(!hasData\) \{[\s\S]*environmentGroup[\s\S]*return;/);
  const seasonStart = src.indexOf('function _updateLocationSeasonRing');
  const seasons = src.slice(seasonStart, src.indexOf('// B7.27', seasonStart));
  assert.ok(seasons.indexOf('const hasLocation') < seasons.indexOf('_buildLocationSeasonRing()'));
});

test('B7.52 progressive visual hydration keeps historical and connection builds off first paint', () => {
  const src = read('docs/assets/js/sphere/living-time-sphere-renderer-3d.js');
  assert.match(src, /function _scheduleDeferredVisualHydration\(/);
  assert.match(src, /_progressiveVisualsReady \|\| _viewMode === "years"/);
  assert.match(src, /_progressiveVisualsReady && !_connectionDiagnostics\.length/);
  assert.match(src, /if \(_cameraGestureActive\) \{[\s\S]*_scheduleDeferredVisualHydration/);
  assert.match(src, /_scheduleDeferredVisualHydration\(\);[\s\S]*_scheduleDeferredExtensionHydration\(\);/);
});

test('B7.52 caches repeated solar, Today-line and active-Moon geometry', () => {
  const src = read('docs/assets/js/sphere/living-time-sphere-renderer-3d.js');
  assert.match(src, /_lastSolarProgressGeometryKey/);
  assert.match(src, /_lastTodayLineGeometryKey/);
  assert.match(src, /_lastActiveMoonGeometryKey/);
  assert.match(src, /solarProgressKey/);
  assert.match(src, /todayLineKey/);
  assert.match(src, /activeMoonGeometryKey/);
});

test('B7.52/B7.53 phone renderer preserves gesture bounds while restoring settled clarity', () => {
  const src = read('docs/assets/js/sphere/living-time-sphere-renderer-3d.js');
  assert.match(src, /MOBILE_SETTLED_DPR_CAP = 1\.25/);
  assert.match(src, /MOBILE_GESTURE_DPR_CAP = 1\.00/);
  assert.match(src, /MOBILE_GESTURE_DPR_LOWPOWER = 0\.72/);
  assert.match(src, /const antialias = mobileFastPath \? !lowPowerRenderer : quality\.antialias !== false/);
  assert.match(src, /powerPreference = lowPowerRenderer \? "low-power" : "high-performance"/);
  assert.match(src, /const mobileCap = _isTouchOptimizedSurface\(\) \? MOBILE_SETTLED_DPR_CAP : Infinity/);
});

test('B7.52/B7.55 avoids a guaranteed measurement RAF and preloads dynamic Three.js', () => {
  const src = read('docs/assets/js/sphere/living-time-sphere-renderer-3d.js');
  const sphere = read('docs/living-time-sphere.html');

  assert.match(
    src,
    /let rect = container\.getBoundingClientRect\(\);[\s\S]*if \(!\(Number\(rect\.width\) > 0/
  );

  assert.match(
    sphere,
    /rel="modulepreload" href="assets\/vendor\/three\/three\.module\.min\.js" fetchpriority="high"/
  );

  assert.match(
    sphere,
    /rel="preload" href="assets\/js\/sphere\/living-time-sphere-renderer-3d\.js\?v=20260819-b752(?:1|2|3)?(?:&[A-Za-z0-9_-]+=[^"& ]+)*"/
  );
});

test('B7.52 label overlay is instrument-local and cannot spill into camera controls', () => {
  const sphere = read('docs/living-time-sphere.html');
  const css = read('docs/assets/css/living-time-sphere.css');
  const shell = sphere.indexOf('class="sphere-instrument-shell"');
  const labels = sphere.indexOf('id="sphere-moon-labels"');
  const corners = sphere.indexOf('class="sphere-instrument-corners"');
  const shellClose = sphere.indexOf('<!-- Camera controls', shell);
  assert.ok(shell >= 0 && labels > shell && labels < corners && corners < shellClose);
  assert.match(sphere, /B7\.52 INSTRUMENT-LOCAL LABEL OVERLAY/);
  assert.match(css, /\.sphere-instrument-shell > \.sphere-moon-labels/);
  assert.match(css, /contain: layout paint style/);
});

test('B7.52 standalone deferred tools yield around active camera input', () => {
  const sphere = readPageWithInline('docs/living-time-sphere.html');
  assert.match(sphere, /B7\.52 CORE-FIRST BOOT/);
  assert.match(sphere, /const phaseOne = \[/);
  assert.match(sphere, /const phaseTwo = \[/);
  assert.match(sphere, /const phaseThree = \[/);
  assert.match(sphere, /isInputPending/);
  assert.match(sphere, /waitForQuiet/);
  assert.match(sphere, /scheduler\?\.yield/);
});

test('B7.52 Moons page parses no Sphere stack at all (Dec 6, 2026 redo)', () => {
  /* The redo retired the SVG ambient card whole: the page parses
     neither the WebGL stack (the old pin's forbidden list) nor the
     SVG ambient stack it once required. */
  const moons = read('docs/moons.html');
  for (const forbidden of [
    'living-time-sphere-renderer-3d.js', 'living-time-sphere-camera.js',
    'living-time-sphere-animation.js', 'living-time-sphere-effects.js',
    'living-time-sphere-label-manager.js', 'living-time-sphere-temporal-strata.js',
    'life-atlas-record-sphere-extension.js',
    'living-time-sphere-model.js', 'living-time-sphere-layout.js',
    'living-time-sphere-renderer-svg.js', 'living-time-sphere-live-data.js',
    'living-time-sphere-mount.js', 'living-time-sphere-today.js'
  ]) assert.doesNotMatch(moons, new RegExp(forbidden.replaceAll('.', '\\.')));
});

test('B7.52 coarse-pointer CSS removes expensive blur and defers below-fold panel paint', () => {
  const css = read('docs/assets/css/living-time-sphere.css');
  assert.match(css, /B7\.52 WHOLE-INSTRUMENT PERFORMANCE \+ CONTAINMENT/);
  assert.match(css, /@media \(pointer: coarse\), \(max-width: 720px\)/);
  assert.match(css, /backdrop-filter: none !important/);
  assert.match(css, /content-visibility: auto/);
  assert.match(css, /contain-intrinsic-size: auto 240px/);
});


test('B7.52 keeps environment, workbench and atlas tooling off the first interactive paint; cursor and everyday bindings land in phase one', () => {
  const sphere = readPageWithInline('docs/living-time-sphere.html');
  const phaseThreeStart = sphere.indexOf('const phaseThree = [');
  const phaseThreeEnd = sphere.indexOf('];', phaseThreeStart);
  const phaseThree = sphere.slice(phaseThreeStart, phaseThreeEnd);
  for (const token of [
    'environment-state.js', 'open-meteo-adapter.js', 'location-command.js',
    'calendar-data-safety.js',
    'living-time-calendar-workbench.js'
  ]) assert.match(phaseThree, new RegExp(token.replaceAll('.', '\\.')));
  // Protected repair (Aaron's word, Nov 22, 2026): the canonical cursor
  // (engine + controller) and the everyday toolbar bindings are the
  // sphere's own first-screen controls, not below-the-instrument tools.
  // In phase three they stayed dead until the whole idle queue drained —
  // the Today button inert, the Day World door disabled. They landed
  // in phase one under that repair.
  // Load-in fix (Dec 6, 2026): phase one still starts only after the
  // first frame plus an idle queue, so the header stood at "Aligning
  // Living Time…" for the whole visible load and the cursor's boot
  // reconciliation landed mid-viewing. The cursor pair now loads in
  // its own lane at DOMContentLoaded (loadCursorLane) — earlier than
  // phase one, first paint untouched — and this pins the pair THERE
  // so they cannot drift back into any phase. The everyday toolbar
  // bindings stay pinned in phase one, as the repair placed them.
  const phaseOneStart = sphere.indexOf('const phaseOne = [');
  const phaseOneEnd = sphere.indexOf('];', phaseOneStart);
  const phaseOne = sphere.slice(phaseOneStart, phaseOneEnd);
  assert.match(phaseOne, /living-time-sphere-everyday\.js/);
  for (const token of [
    'temporal-coordinate-engine.js', 'temporal-cursor-controller.js'
  ]) assert.doesNotMatch(phaseOne, new RegExp(token.replaceAll('.', '\\.')));
  const laneStart = sphere.indexOf('const cursorLaneSrcs = [');
  const laneEnd = sphere.indexOf('];', laneStart);
  const cursorLane = sphere.slice(laneStart, laneEnd);
  for (const token of [
    'temporal-coordinate-engine.js', 'temporal-cursor-controller.js'
  ]) assert.match(cursorLane, new RegExp(token.replaceAll('.', '\\.')));
  assert.match(sphere, /document\.addEventListener\("DOMContentLoaded", loadCursorLane/);
  const fixedScripts = sphere.slice(phaseThreeEnd, sphere.indexOf('</head>'));
  assert.doesNotMatch(fixedScripts, /<script defer src="assets\/js\/environment\/environment-state\.js/);
  assert.doesNotMatch(fixedScripts, /<script defer src="assets\/js\/sphere\/living-time-calendar-workbench\.js/);
  assert.match(sphere, /SofLocationCommand\?\.mountAll/);
  assert.match(sphere, /LivingTimeCalendarWorkbench\?\.init/);
});

test('B7.52 UI avoids hidden alternate-view DOM churn and first-paint planner I-O', () => {
  const ui = read('docs/assets/js/sphere/living-time-sphere-ui.js');
  assert.match(ui, /if \(!model \|\| \(!tableMode && !textMode\)\) return/);
  assert.match(ui, /_pendingScheduleNavigatorModel/);
  assert.match(ui, /do not race an IndexedDB planner query against the first WebGL/);
  assert.match(ui, /requestIdleCallback\(hydrateScheduleNavigator/);
  assert.match(ui, /const startInitialRender = \(\) =>/);
  assert.match(ui, /if \(Number\(initialRect\.width\) >= 180/);
});

test('B7.52 Sphere startup requests no Google Analytics in any environment', () => {
  // The B7.52 guard once kept local development from spending
  // startup network work on analytics while production still
  // loaded the tracker. Aaron's no-trackers ruling (Nov 23, 2026)
  // removed the loader entirely — he opened this protected page
  // for exactly that change — so the stronger truth is pinned
  // here: no analytics request exists on this page for any host.
  const sphere = read('docs/living-time-sphere.html');
  assert.doesNotMatch(sphere, /googletagmanager\.com/);
  assert.doesNotMatch(sphere, /G-2TBMEK502C/);
  assert.doesNotMatch(sphere, /gtag/);
});

test('B7.52 cache identity reaches CSS, renderer and service worker', () => {
  const sphere = read('docs/living-time-sphere.html');
  const moons = read('docs/moons.html');
  const sw = read('docs/service-worker.js');
  const version = read('docs/assets/js/moons-version.js');
  assert.match(sphere, /living-time-sphere\.css\?v=20260819-b752/);
  /* Dec 6, 2026 redo: Moons carries no Sphere CSS identity — the
     page is not a Sphere surface; the identity lives on the Sphere
     page and in the service worker. */
  assert.doesNotMatch(moons, /living-time-sphere\.css/);
  assert.match(sphere, /living-time-sphere-renderer-3d\.js\?v=20260819-b752(?:1|2|3)?/);
  assert.match(sphere, /living-time-sphere-ui\.js\?v=20260819-b752/);
  assert.match(sw, /moons-version\.js\?v=20260819-b752/);
  assert.match(version, /APP_VERSION = "2026\.(?:08\.19\.52|08\.20\.(?:53|54|55|56|57|58))"/);
});
