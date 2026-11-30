"use strict";

/*
 * Sphere R2 rework (preview, Nov 18, 2026) — the switchable options
 * Aaron judges in the preview PR:
 *
 *   - Moon-name placement: "always" (the B7.55/B7.57 persistent-
 *     identity doctrine) vs "fit" (priority + collision resolution).
 *   - The adaptive-quality governor (Living Strata Phase F): sheds
 *     cloud density, then pixel ratio, then floating labels and
 *     effects, and restores with hysteresis.
 *   - The options store: doctrine-true defaults, device-local
 *     persistence, governor sync.
 *   - Wiring: the label manager and renderer consult the new modules
 *     only behind their switches, so default behaviour is untouched.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const placement = require(
  "../docs/assets/js/sphere/living-time-sphere-label-placement.js"
);
const governorModule = require(
  "../docs/assets/js/sphere/living-time-sphere-quality-governor.js"
);
// The options module reads the governor singleton from globalThis.
globalThis.LivingTimeSphereQualityGovernor = governorModule;
require("../docs/assets/js/sphere/living-time-sphere-options.js");
const options = globalThis.LivingTimeSphereOptions;

const BOUNDS = { minX: 0, minY: 0, maxX: 390, maxY: 844 };

function stackedItems() {
  // Three names projected onto nearly the same spot — the phone-size
  // cluster Aaron reported.
  return [
    { id: 8, priority: 100, selected: true, rect: { x: 150, y: 400, w: 90, h: 20 } },
    { id: 7, priority: 40, selected: false, rect: { x: 155, y: 405, w: 80, h: 20 } },
    { id: 9, priority: 30, selected: false, rect: { x: 148, y: 398, w: 85, h: 20 } }
  ];
}

function visibleOverlapPairs(results) {
  const visible = results.filter(r => r.visible);
  let pairs = 0;
  for (let i = 0; i < visible.length; i += 1) {
    for (let j = i + 1; j < visible.length; j += 1) {
      if (placement.overlapArea(visible[i].rect, visible[j].rect) >= 4) {
        pairs += 1;
      }
    }
  }
  return pairs;
}

/* ── Label placement ──────────────────────────────────────────── */

test("r2 placement: collision index finds and clears overlaps", () => {
  const index = placement.createCollisionIndex(48);
  const a = { x: 10, y: 10, w: 50, h: 20 };
  assert.equal(index.test(a), false);
  index.insert(a);
  assert.equal(index.test({ x: 30, y: 15, w: 50, h: 20 }), true);
  assert.equal(index.test({ x: 300, y: 300, w: 50, h: 20 }), false);
  index.clear();
  assert.equal(index.test(a), false);
});

test("r2 placement: always mode keeps every name (the doctrine)", () => {
  const items = stackedItems();
  const { results, stats } = placement.resolveMoonLabelOverlaps(
    items,
    { mode: "always", bounds: BOUNDS }
  );
  assert.equal(stats.visible, 3);
  assert.equal(stats.hidden, 0);
  assert.equal(stats.moved, 0);
  // The stacking is measured and reported, not hidden away.
  assert.ok(stats.overlapPairs >= 2);
  assert.ok(results.every(r => r.visible));
});

test("r2 placement: fit mode resolves the stack with no visible overlaps", () => {
  const items = stackedItems();
  const { results, stats } = placement.resolveMoonLabelOverlaps(
    items,
    { mode: "fit", bounds: BOUNDS }
  );
  assert.equal(visibleOverlapPairs(results), 0);
  assert.ok(stats.moved + stats.hidden >= 2);
});

test("r2 placement: fit mode never hides the selected Moon", () => {
  // A stage so crowded nothing can move: 13 names on one spot, tiny
  // bounds — the selected one must still be standing.
  const items = [];
  for (let moon = 1; moon <= 13; moon += 1) {
    items.push({
      id: moon,
      priority: moon === 5 ? 100 : 10,
      selected: moon === 5,
      rect: { x: 40, y: 40, w: 90, h: 20 }
    });
  }
  const { results } = placement.resolveMoonLabelOverlaps(items, {
    mode: "fit",
    bounds: { minX: 0, minY: 0, maxX: 120, maxY: 80 }
  });
  const selected = results.find(r => r.id === 5);
  assert.equal(selected.visible, true);
});

test("r2 placement: fit mode keeps rects inside the stage bounds", () => {
  const items = [
    { id: 1, priority: 90, selected: true, rect: { x: 370, y: 830, w: 90, h: 20 } },
    { id: 2, priority: 10, selected: false, rect: { x: 375, y: 832, w: 90, h: 20 } }
  ];
  const { results } = placement.resolveMoonLabelOverlaps(items, {
    mode: "fit",
    bounds: BOUNDS
  });
  for (const r of results) {
    if (!r.visible) continue;
    assert.ok(r.rect.x >= BOUNDS.minX && r.rect.y >= BOUNDS.minY);
    assert.ok(r.rect.x + r.rect.w <= BOUNDS.maxX);
    assert.ok(r.rect.y + r.rect.h <= BOUNDS.maxY);
  }
});

test("r2 placement: higher priority keeps its projected spot", () => {
  const items = stackedItems();
  const { results } = placement.resolveMoonLabelOverlaps(items, {
    mode: "fit",
    bounds: BOUNDS
  });
  const selected = results.find(r => r.id === 8);
  assert.equal(selected.visible, true);
  assert.equal(selected.moved, false);
  assert.equal(selected.rect.x, 150);
  assert.equal(selected.rect.y, 400);
});

/* ── Quality governor ─────────────────────────────────────────── */

test("r2 governor: tiers shed in order — clouds, pixel ratio, labels/effects", () => {
  const tiers = governorModule.TIERS;
  assert.equal(tiers.length, 4);
  for (let i = 1; i < tiers.length; i += 1) {
    assert.ok(tiers[i].cloudCap <= tiers[i - 1].cloudCap);
    assert.ok(tiers[i].dprScale <= tiers[i - 1].dprScale);
    assert.ok(tiers[i].semanticScale <= tiers[i - 1].semanticScale);
  }
  assert.equal(tiers[0].cloudCap, 3);
  assert.equal(tiers[3].effects, false);
  assert.ok(tiers[3].semanticScale < 1);
  assert.ok(tiers[1].semanticScale === 1 && tiers[2].semanticScale === 1);
});

/*
 * Reconciled Nov 29, 2026 (online Sphere performance pass,
 * item (c)): the governor now judges each frame's EXCESS over
 * the stream's own adopted cadence, ported from the app-carried
 * copy proven in the Living Day redo. A uniform slow stream is
 * an intentional cap (the loop caps at 50 / 33.3 / 16.7 ms by
 * preset), not overload — the three tests below were rewritten
 * to that contract: caps hold their tier, genuine overload
 * (jitter sustained above cadence) sheds stepwise, recovery
 * still needs consecutive good windows. The cadence contract
 * itself is pinned in tests/sphere-governor-cadence.test.js.
 */
let govSeed = 42;
const govRnd = () => (govSeed = (govSeed * 1103515245 + 12345)
  % 2147483648) / 2147483648;
const govJitter = (mean, cv, n) => Array.from(
  { length: n }, () => Math.max(4, mean * (1 + (govRnd() * 2 - 1) * cv)));
const govSteady = (ms, n) => Array.from({ length: n }, () => ms);

test("r2 governor: sustained slow frames shed tiers stepwise", () => {
  // A metronomic 30 ms stream is the 30 fps cap: adopted as the
  // cadence, it sheds nothing (the defect this pass fixed).
  const capped = governorModule.createGovernor();
  for (const ms of govSteady(33.3, 300)) capped.sampleFrame(ms);
  assert.equal(capped.tier(), 0);
  // Genuine overload — jitter sustained above the 60 Hz cadence —
  // sheds stepwise to the floor and never past it.
  const gov = governorModule.createGovernor();
  const seen = new Set([0]);
  for (const ms of govJitter(40, 0.35, 1600)) {
    const s = gov.sampleFrame(ms);
    if (s.changed) seen.add(gov.tier());
  }
  assert.equal(gov.tier(), 3); // reaches the floor under overload
  assert.ok(seen.has(1) && seen.has(2), "sheds stepwise, not in one jump");
});

test("r2 governor: windows close on frame time, not frame count", () => {
  // At 100ms per frame (a struggling device), only 15 frames fill a
  // 1500ms window — the governor must still step in promptly.
  const gov = governorModule.createGovernor();
  for (let i = 0; i < 15; i += 1) gov.sampleFrame(100);
  assert.equal(gov.tier(), 1);
});

test("r2 governor: recovery needs consecutive good windows (hysteresis)", () => {
  const gov = governorModule.createGovernor();
  for (const ms of govJitter(40, 0.35, 750)) gov.sampleFrame(ms);
  assert.ok(gov.tier() >= 2);
  const shedTier = gov.tier();
  // A short run of perfect frames does not restore anything:
  // restore takes consecutive good windows, one tier at a time.
  for (const ms of govSteady(16.7, 100)) gov.sampleFrame(ms);
  assert.equal(gov.tier(), shedTier);
  // A sustained recovery earns every tier back.
  for (const ms of govSteady(16.7, 1800)) gov.sampleFrame(ms);
  assert.equal(gov.tier(), 0);
});

test("r2 governor: changed flag fires only on the transition sample", () => {
  const gov = governorModule.createGovernor();
  let changes = 0;
  for (const ms of govJitter(40, 0.35, 750)) {
    if (gov.sampleFrame(ms).changed) changes += 1;
  }
  assert.ok(gov.tier() >= 2);
  assert.equal(changes, gov.tier()); // one flag per tier step, no repeats
});

test("r2 governor: disabled singleton reports full quality", () => {
  governorModule.setEnabled(false);
  try {
    assert.equal(governorModule.tier(), 0);
    assert.equal(governorModule.cloudCap(), 3);
    assert.equal(governorModule.dprScale(), 1);
    assert.equal(governorModule.semanticScale(), 1);
    assert.equal(governorModule.effectsEnabled(), true);
  } finally {
    governorModule.setEnabled(true);
  }
});

/* ── Options store ────────────────────────────────────────────── */

test("r2 options: defaults are the doctrine-true behaviour", () => {
  // Sphere page rebuild (Nov 20, 2026, audit F5): the default Moon
  // label mode is now "fit" — thirteen stacked names were the
  // friction; a keeper's stored "always" still stands (see the
  // rebuild suite). The other defaults are unchanged.
  assert.deepEqual({ ...options.DEFAULTS }, {
    labelMode: "fit",
    zoomFeel: "current",
    skyIntensity: "full",
    governor: true
  });
  const current = options.get();
  assert.equal(current.labelMode, "fit");
  assert.equal(current.zoomFeel, "current");
  assert.equal(current.skyIntensity, "full");
  assert.equal(current.governor, true);
});

test("r2 options: set normalizes, notifies once, and syncs the governor", () => {
  let calls = 0;
  const off = options.onChange(() => { calls += 1; });
  try {
    options.set({ labelMode: "always" });
    assert.equal(options.get().labelMode, "always", "a keeper's explicit always still stands (rebuild, F5)");
    assert.equal(calls, 1);
    options.set({ labelMode: "nonsense" });
    assert.equal(options.get().labelMode, "fit", "an unreadable value falls back to the default, now fit (rebuild, F5)");
    options.set({ governor: false });
    assert.equal(governorModule.isEnabled(), false);
    options.set({ governor: true });
    assert.equal(governorModule.isEnabled(), true);
  } finally {
    off();
    options.set({ ...options.DEFAULTS });
  }
});

/* ── Wiring (default behaviour untouched) ─────────────────────── */

test("r2 wiring: label manager runs fit behind the switch — widened by the labeling law (Nov 30, 2026)", () => {
  const source = read("docs/assets/js/sphere/living-time-sphere-label-manager.js");
  // The switch governed as landed (Nov 23, 2026): fit ran when the
  // keeper chose it — or by default at stage widths of 320px or
  // less unless the keeper explicitly chose "always". Aaron's
  // labeling law (Nov 30, 2026, 11:31 PST — "Something needs to be
  // done with this labeling") widens the rule: the collision law
  // is not a preference a stage width can switch off, so fit now
  // governs every pass unless the keeper explicitly chose
  // "always". The signature suite for that pass is
  // tests/sphere-labeling-2026-11-30.test.js.
  assert.match(source, /const fitGoverns = keeperLabelMode !== "always";/);
  assert.match(source, /resolveMoonLabelOverlaps/);
  // The observatory force-place branch the R2 landing left
  // untouched is retired by the same law: a colliding Moon label
  // now steps down (pill → marker → dot) or hides instead of
  // being forced onto covered ground.
  assert.doesNotMatch(source, /runtimeProfile === "observatory"/);
  assert.match(source, /\["pill", "marker", "dot"\]/);
});

test("r2 wiring: renderer consults the governor and the sky switch", () => {
  const source = read("docs/assets/js/sphere/living-time-sphere-renderer-3d.js");
  assert.match(source, /LivingTimeSphereQualityGovernor/);
  assert.match(source, /_applyGovernorTier/);
  assert.match(source, /_skyIntensityScale/);
  // The historic cloud-only governor still runs when R2 is off.
  assert.match(source, /_cloudGovernorFrames >= 90/);
});

test("r2 wiring: page loads the modules and hosts the options panel", () => {
  const html = read("docs/living-time-sphere.html");
  assert.match(html, /living-time-sphere-label-placement\.js/);
  assert.match(html, /living-time-sphere-quality-governor\.js/);
  assert.match(html, /living-time-sphere-options\.js/);
  assert.match(html, /id="sphere-r2-options"/);
  const sw = read("docs/service-worker.js");
  assert.match(sw, /living-time-sphere-label-placement\.js/);
  assert.match(sw, /living-time-sphere-quality-governor\.js/);
  assert.match(sw, /living-time-sphere-options\.js/);
});
