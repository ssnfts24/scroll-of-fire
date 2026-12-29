"use strict";
/*
 * Online Sphere performance pass — signature pins (Nov 29, 2026).
 *
 * Aaron's direction (Nov 29, 2026, 13:15 PST): the online Sphere
 * "needs to be made better… too many things maybe loading around
 * or before it… whatever noise is causing it to lag needs to be
 * reduced." The measured baseline (see the pass report,
 * your_files/sphere-online-perf-report-2026-11-29.md): 155
 * requests / 5,060,660 bytes landed before the first WebGL frame —
 * 92% of everything the page ever fetches — including ≈448 KB of
 * Spark overlay executing before DOMContentLoaded and the page's
 * only parser-blocking script.
 *
 * This file is the pass's signature for the R1.7 guard in
 * homepage-sphere.test.js: the change set declares itself by
 * carrying this test, and its declared protected set names
 * exactly the three protected paths it touches — the Sphere page
 * (tag sequencing only: five Spark-family tags join the page's
 * own late set, in their original order; no content, control,
 * or module is removed), the quality governor (the cadence
 * fix ported back from the app-carried copy, Nov 29, 2026),
 * and the Sphere stylesheet (item H: one appended phone-width
 * hero-compaction block, nothing edited in place).
 *
 * The pins below hold the new boot shape:
 *  - the five Spark-family modules ride the late set, in order;
 *  - no parser-blocking script stands in the page's head;
 *  - the two boot exceptions stay at boot: the companion layer
 *    (it sets the midnight day-boundary reading before the
 *    instrument mounts — Aaron, Nov 26, 2026) and the schedule
 *    core;
 *  - the late loader itself is still standing.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const page = fs.readFileSync(
  path.join(root, "docs/living-time-sphere.html"),
  "utf8"
);
// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const pageAssembled = page.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
  (tag, src) => `<script src="${src}"></script><script>\n${fs.readFileSync(path.join(root, "docs", src), "utf8")}\n</script>`);


const FAMILY = [
  "assets/js/spark-companion.js",
  "assets/js/spark-3d.js",
  "assets/js/spark-presence.js",
  "assets/js/sphere-spark.js",
  "assets/js/spark-app-bridge.js",
];

test("online-perf: the Spark family rides the late set, in order", () => {
  const lateTags = [
    ...page.matchAll(/<script data-sphere-late data-src="([^"]+)"><\/script>/g),
  ].map((m) => m[1].split("?")[0]);
  let last = -1;
  for (const file of FAMILY) {
    const at = lateTags.indexOf(file);
    assert.ok(at > last, `${file} stands in the late set, in family order`);
    last = at;
    assert.ok(
      !new RegExp(`<script defer src="${file.replace(/\//g, "\\/")}`).test(page),
      `${file} no longer executes before DOMContentLoaded`
    );
  }
});

test("online-perf: no parser-blocking script stands in the head beyond the named boot set", () => {
  const head = page.slice(0, page.indexOf("</head>"));
  const blocking = [...head.matchAll(/<script(?![^>]*\bdefer\b)[^>]*\ssrc="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((src) => !src.startsWith("data:"));
  // The named boot set (Dec 28, 2026): the base-href setter, the
  // app-mode boot mark, the Discord gate, and the phase loader.
  // These four must run before first paint; until the CSP cure
  // they stood inline, invisible to this regex. The cure moved
  // them verbatim into external files — same boot order, same
  // blocking, now named. Any further blocking head script fails.
  assert.deepEqual(blocking, [
    "assets/js/inline/269f210fa9884b75.js",
    "assets/js/inline/18b885c4a72e8727.js",
    "assets/js/inline/db87a00c20ad6df4.js",
    "assets/js/inline/db743154b0655d96.js",
  ]);
});

test("online-perf: the midnight layer and the schedule core stay at boot", () => {
  assert.ok(
    /<script defer src="assets\/js\/sphere-companion-layer\.js/.test(page),
    "the companion layer still evaluates before the instrument mounts"
  );
  assert.ok(
    /<script defer src="assets\/js\/spark-schedule-core\.js/.test(page),
    "the schedule core still loads with the boot set"
  );
});

test("online-perf: the late loader still stands at the end of the body", () => {
  assert.ok(pageAssembled.includes('script[data-sphere-late][data-src]'));
  assert.ok(pageAssembled.includes("__sphereLateLoaded"));
});

test("online-perf: item H — the zoom furniture stands lighter at phone width (the chip's face made opaque by the Label Discipline law, Dec 3, 2026)", () => {
  const adapter = fs.readFileSync(
    path.join(root, "docs/assets/css/sphere-day-world-adapter.css"),
    "utf8"
  );
  assert.ok(adapter.includes("The Uncovered Sphere law"),
    "the adapter sheet carries the law's own section");
  assert.ok(adapter.includes("background: rgb(12, 8, 5)"),
    "the orientation chip stands opaque at phone width — the Label Discipline build (Dec 3, 2026) superseded this pin's translucent face (rgba(12, 8, 5, 0.62)): a standing card is opaque, the ghosting Aaron named; the furniture's lighter footprint below stands unmoved");
  assert.ok(adapter.includes("max-height: 26dvh"),
    "the inspector's cap drops from 38dvh to 26dvh at phone width");
  const sheet = fs.readFileSync(
    path.join(root, "docs/assets/css/living-time-sphere.css"),
    "utf8"
  );
  assert.ok(sheet.includes("hero compaction (Nov 29, 2026)"),
    "the hero compaction block stands in the Sphere stylesheet");
});
