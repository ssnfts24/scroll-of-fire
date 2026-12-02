"use strict";

/*
 * The Sphere remembers the Oracle (Dec 1, 2026 rework): the
 * kept readings layer on the Sphere's face and in its day room.
 *
 * The layer is a sibling of the sign markers, under their law:
 * read-only, its own element inside the canvas wrap, places
 * read from the day labels' published geometry, the loop
 * asleep when the page is hidden, off-screen, or frozen, and
 * no protected file touched. These tests pin the data level:
 * the layer loads in a bare sandbox without throwing when the
 * Sphere's stage is absent (it rests absent, like the Genesis
 * layer), it reads the readings log's own mirror key, it never
 * writes storage, and the companion layer loads it by the same
 * road as the sign markers.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

test("the companion layer loads the oracle markers by the sign markers' road", () => {
  const companion = read("docs/assets/js/sphere-companion-layer.js");
  assert.match(companion, /data-sphere-oracle-markers/);
  assert.match(companion, /assets\/js\/sphere-oracle-markers\.js\?v=20261201-1/);
  assert.match(companion, /assets\/css\/sphere-oracle-markers\.css\?v=20261201-1/);
});

test("the layer reads the readings log mirror and the Life Atlas oracle-reading road, and writes nothing", () => {
  const src = read("docs/assets/js/sphere-oracle-markers.js");
  assert.match(src, /sof\.oracle-readings\.v1/);
  assert.match(src, /subtype: "oracle-reading"/);
  assert.match(src, /tag: "oracle-reading"/);
  assert.ok(!/localStorage\.setItem|localStorage\.removeItem/.test(src), "read-only: the layer never writes storage");
  assert.match(src, /✦/, "the marker glyph is the silver star, not the signs' gold diamond");
  const css = read("docs/assets/css/sphere-oracle-markers.css");
  assert.match(css, /sphere-oracle-mark/);
  assert.match(css, /#cfd6ea/, "moon silver, distinct from the signs' gold");
});

test("the layer rests absent without the Sphere stage: it boots quietly in a bare sandbox", () => {
  const store = new Map();
  const sandbox = {
    console,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    document: {
      readyState: "complete",
      hidden: false,
      documentElement: { classList: { contains: () => false } },
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {}
    },
    addEventListener: () => {},
    requestAnimationFrame: () => {}
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  assert.doesNotThrow(() => {
    vm.runInContext(read("docs/assets/js/sphere-oracle-markers.js"), sandbox, { filename: "sphere-oracle-markers.js" });
  });
});

test("the day room and face speak of readings kept, in plain words", () => {
  const src = read("docs/assets/js/sphere-oracle-markers.js");
  assert.match(src, /Oracle reading kept on this day/);
  assert.match(src, /An Oracle reading kept on this day/);
  assert.match(src, /Intention: /);
});
