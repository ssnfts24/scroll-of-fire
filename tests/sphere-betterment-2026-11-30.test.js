"use strict";

/*
 * The Sphere betterment batch (Nov 30, 2026) — four of the six
 * betterments Aaron adopted with "Do all of that" (the Hearth
 * heart is its own PR; layered years its own build). This file
 * is the change set's signature: it pins the shape of all four
 * items and, just as hard, the things that must not move. The
 * PR stops at open, fully proven, for Aaron's tap.
 *
 *   1. The feel pass. The deferred-tools loader's fetches warm
 *      at schedule time (prefetch only — no order changes,
 *      nothing runs early), and the two fixed sleeps between
 *      phases become settle waits (a short floor, then only
 *      while the page is busy, capped at the old durations).
 *      Execution order, the phase lists, and the first-frame
 *      gate stand exactly as they stood.
 *   2. Signs on their days. A read-only companion layer
 *      (sphere-sign-markers.js) reads the signs log from the
 *      record the Calendar reads (Life Atlas records named
 *      signs) and from the plain mirror in the SignsLog shape
 *      the design names; it writes nothing, seeds nothing, and
 *      stands a marker only where a real entry stands. Loaded
 *      by the companion layer in the grid markers' own pattern.
 *   3. The two docks seated. The mode group and the quick-nav
 *      stand in one stage dock under the stage (the rebuild
 *      shell's seat rule, completed); the app shell adopts the
 *      seat (no quick-nav relocation; the whole dock adopted
 *      into the Day sheet in app mode); the armillary sweep
 *      spares the dock by class. The #429 signature suite
 *      (sphere-web-batch-2026-11-30.test.js) carries the seat
 *      pins with the stop's reason recorded; this file pins
 *      the app shell's half of the joint change.
 *   4. One sound family. The Spark inhabitant's hum motif is
 *      rendered in the keeper's Spark's seed sound family
 *      (SparkCompanion.soundFor), by the same rules the Sphere
 *      Spark's living voice renders by; with no record
 *      standing it keeps the house recipe. The day-open tone
 *      already stood in the family and is unchanged; no new
 *      tone is invented anywhere in this batch.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};
const page = read("docs/living-time-sphere.html");
const pageAssembled = readPageWithInline("docs/living-time-sphere.html");
const appShell = read("docs/assets/js/sphere/living-time-sphere-app-shell.js");
const signs = read("docs/assets/js/sphere-sign-markers.js");
const signsCss = read("docs/assets/css/sphere-sign-markers.css");
const companionLayer = read("docs/assets/js/sphere-companion-layer.js");
const inhabitant = read("docs/assets/js/sphere-spark-inhabitant.js");

// ── Item 1: the feel pass ─────────────────────────────────────

test("betterment item 1: the loader warms every phase's fetches at schedule time", () => {
  assert.match(pageAssembled, /function warmFetches\(list\) \{/);
  assert.match(pageAssembled, /link\.rel = "prefetch";/);
  assert.match(pageAssembled, /warmFetches\(\[\.\.\.phaseOne, \.\.\.phaseTwo, \.\.\.phaseThree\]\);/);
});

test("betterment item 1: warming runs nothing and keeps the execution order", () => {
  const warmBlock = pageAssembled.slice(page.indexOf("function warmFetches"), page.indexOf("// Feel pass (same batch): a settle wait"));
  assert.ok(!warmBlock.includes('createElement("script")'), "warming creates no script");
  assert.ok(!warmBlock.includes("appendChild(script)"), "warming executes nothing");
  // The phases still load serially, in order, behind the gate.
  assert.match(pageAssembled, /await loadScripts\(phaseOne\);[\s\S]*await loadScripts\(phaseTwo\);[\s\S]*await loadScripts\(phaseThree\);/);
});

test("betterment item 1: the fixed sleeps are settle waits, capped at the old durations", () => {
  assert.match(pageAssembled, /async function waitForSettle\(cap\) \{/);
  assert.match(pageAssembled, /await waitForSettle\(900\);/);
  assert.match(pageAssembled, /await waitForSettle\(1100\);/);
  assert.ok(!pageAssembled.includes("await new Promise(resolve => setTimeout(resolve, 900));"), "the 900ms sleep is gone");
  assert.ok(!pageAssembled.includes("await new Promise(resolve => setTimeout(resolve, 1100));"), "the 1100ms sleep is gone");
});

// ── Item 2: signs on their days ───────────────────────────────

test("betterment item 2: the signs layer reads the record the Calendar reads, and the named mirror shape", () => {
  assert.match(signs, /global\.CodexLifeAtlasRuntime/);
  assert.match(signs, /repo\.query\(\{ subtype: "sign" \}\)/);
  assert.match(signs, /repo\.query\(\{ tag: "sign" \}\)/);
  assert.match(signs, /var MIRROR_KEY = "sof\.signs\.v1";/);
});

test("betterment item 2: the signs layer writes nothing and seeds nothing", () => {
  assert.ok(!signs.includes("localStorage.setItem"), "no storage writes");
  assert.ok(!signs.includes("repo.put") && !signs.includes("repository.put"), "no record writes");
  assert.ok(!signs.includes('"444"') && !signs.includes("'444'"), "no invented first entry — the log ships empty here too");
  assert.match(signs, /if \(!words\) return null;/, "a sign with no words is no sign (the log's own rule)");
});

test("betterment item 2: a marker stands only behind a real entry", () => {
  assert.match(signs, /function faceSigns\(\) \{/);
  assert.match(signs, /model\.byDay\.forEach/, "markers are built from the model's entries only");
  assert.match(signs, /sphere-sign-room/, "the day room block stands");
  assert.match(signsCss, /\.sphere-sign-marks \{/);
});

test("betterment item 2: the companion layer loads the signs layer in the grid markers' pattern", () => {
  assert.match(companionLayer, /data-sphere-sign-markers/);
  assert.match(companionLayer, /assets\/js\/sphere-sign-markers\.js\?v=20261130-1/);
  assert.match(companionLayer, /assets\/css\/sphere-sign-markers\.css\?v=20261130-1/);
});

// ── Item 3: the app shell's half of the joint seat change ─────

test("betterment item 3: the app shell no longer relocates the quick-nav", () => {
  assert.ok(!appShell.includes('relocate(document.querySelector(".sphere-canvas-wrap .sphere-quick-nav"), toolsBox);'),
    "the canvas-wrap relocation is gone — it would restore the piece out of its seat");
});

test("betterment item 3: the app shell adopts the whole stage dock in app mode and restores it", () => {
  assert.match(appShell, /function adoptStageDock\(\) \{/);
  assert.match(appShell, /relocate\(stageDock, toolsBox\);/);
  assert.match(appShell, /adoptStageDock\(\);\n    window\.scrollTo\(0, 0\);/);
  assert.match(appShell, /stageDockAdopted = false;/);
});

// ── Item 4: one sound family ──────────────────────────────────

test("betterment item 4: the hum motif resolves the Spark's seed sound family", () => {
  assert.match(inhabitant, /function humSound\(\) \{/);
  assert.match(inhabitant, /root\.SparkCompanion\.soundFor\(companion\)/);
  assert.match(inhabitant, /const Sound = humSound\(\);/);
});

test("betterment item 4: the motif renders by the voice's own family rules", () => {
  assert.match(inhabitant, /osc\.type = Sound\?\.family === "pluck" \? "triangle" : "sine";/);
  assert.match(inhabitant, /const dur = 0\.5 \* decay;/);
  assert.match(inhabitant, /if \(Sound\?\.family === "hum" \|\| Sound\?\.family === "bell"\) \{/);
  assert.match(inhabitant, /if \(Sound\?\.vibratoDepth && dur > 0\.25\) \{/);
  // The house recipe stands as the no-record fallback: the
  // peak, attack and spacing are untouched.
  assert.match(inhabitant, /gain\.gain\.linearRampToValueAtTime\(0\.12, t \+ 0\.03\);/);
  assert.match(inhabitant, /const t = ctx\.currentTime \+ 0\.03 \+ i \* 0\.42;/);
});

test("betterment: the changed assets carry the batch version mark", () => {
  assert.ok(page.includes("sb=20261130-betterment"), "the batch mark rides the changed assets' loads");
  assert.match(companionLayer, /sphere-spark-inhabitant\.js\?v=20261126-8&sb=20261130-betterment/);
});
