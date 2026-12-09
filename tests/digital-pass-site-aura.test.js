"use strict";

/**
 * The Digital Pass, site slice (Dec 9, 2026) — the seat-by-seat
 * audit's pins. Aaron's direction: the website's Spark is the
 * measure, and every seat on the website itself must render
 * that being at that quality. The audit found the being whole
 * at every seat — the canonical renderSVG output carries the
 * glowfield, the flame wrap, the finish and the lit eye
 * everywhere it stands — but the CSS silhouette aura (the
 * Light Pass's L2: the two warm drop-shadow layers the
 * presence art carries in spark-companion.css) stood only on
 * the presence and encounter art. The display seats, the shop
 * stage, the Sphere's speaking figure, the big figure on the
 * companions page, and the SPATT gate's face all rendered the
 * being WITHOUT its shed light. These pins hold the aura at
 * the standard values on every one of those containers, and
 * hold the being itself in every seat's render.
 *
 * The standard declaration, exactly as the presence art
 * carries it:
 *   drop-shadow(0 0 6px rgba(255, 226, 160, 0.45))
 *   drop-shadow(0 0 16px rgba(240, 190, 90, 0.28))
 * The gate's frame CSS is minified, so its pin reads the same
 * two layers in compact form.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

const NEAR = "drop-shadow(0 0 6px rgba(255, 226, 160, 0.45))";
const FAR = "drop-shadow(0 0 16px rgba(240, 190, 90, 0.28))";

function rulesFor(css, selector) {
  const rules = [];
  let at = css.indexOf(selector);
  assert.ok(at >= 0, "selector stands: " + selector);
  while (at >= 0) {
    const open = css.indexOf("{", at);
    const close = css.indexOf("}", open);
    rules.push(css.slice(open, close));
    at = css.indexOf(selector, close);
  }
  return rules;
}

function carriesAura(css, selector) {
  const rules = rulesFor(css, selector);
  assert.ok(
    rules.some((rule) => rule.includes(NEAR) && rule.includes(FAR)),
    selector + " carries the aura's two layers"
  );
}

test("the measure itself stands: the presence art carries the aura", () => {
  const css = read("docs/assets/css/spark-companion.css");
  carriesAura(css, ".spark-presence-art svg,\n.spark-encounter-art svg");
});

test("the display seats carry the aura: .ds-orb (Pyven, Selan, Vem, Zeanel, Rolior, Eliri)", () => {
  const css = read("docs/assets/css/display-sparks.css");
  carriesAura(css, ".ds-orb svg");
});

test("the shop stage carries the aura: .shop-spark-art", () => {
  const css = read("docs/assets/css/shop.css");
  carriesAura(css, ".shop-spark-art svg");
});

test("the Sphere's speaking figure carries the aura: .sphere-spark-talk-art", () => {
  const css = read("docs/assets/css/sphere-spark.css");
  carriesAura(css, ".sphere-spark-talk-art svg");
});

test("the big and preview figures carry the aura", () => {
  const css = read("docs/assets/css/spark-companion.css");
  carriesAura(css, ".spark-big-art svg");
  carriesAura(css, ".spark-preview-art svg");
});

test("the SPATT gate's face carries the aura, in the frame's compact dress", () => {
  const core = read("netlify/functions/lib/spatt-host-core.mjs");
  const at = core.indexOf("#gateOrb .gate-face svg");
  assert.ok(at >= 0, "the gate face rule stands");
  const rule = core.slice(at, core.indexOf("}", at));
  assert.ok(rule.includes("drop-shadow(0 0 6px rgba(255,226,160,.45))"), "gate face carries the near layer");
  assert.ok(rule.includes("drop-shadow(0 0 16px rgba(240,190,90,.28))"), "gate face carries the far layer");
});

test("every display seat's character renders the whole being", () => {
  const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
  const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));
  const Std = require(path.join(root, "docs/assets/js/spark-seat-standard.js"));
  for (const seatId of ["shop", "library", "game", "lost", "moon", "rest"]) {
    const ch = Std.characterFor(seatId, Core, Birth);
    assert.ok(ch && ch.companion, seatId + " derives its character");
    const svg = Core.renderSVG(ch.companion, { stage: 0, birth: Birth.birthFor(ch.seed, Core) });
    assert.ok(svg.includes("radialGradient"), seatId + " (" + ch.name + ") stands in its glowfield");
    assert.ok(svg.includes("spark-flame"), seatId + " (" + ch.name + ") wears the flame wrap");
    assert.ok(svg.includes("data-spark-finish"), seatId + " (" + ch.name + ") wears its finish");
    assert.ok(svg.includes("spark-eye"), seatId + " (" + ch.name + ") carries the lit eye");
  }
});

test("the fixture renders the whole being, as the presence road draws it", () => {
  const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
  const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));
  const seed = "spark1-8-223-5-lu0r223x";
  const companion = Core.generate(seed);
  const record = Core.newRecord({ seed, name: "", civilDate: "2026-11-26" });
  const svg = Core.renderSVG(companion, {
    stage: 0,
    wrap: Core.wrapFor(record),
    birth: Birth.birthFor(seed, Core),
  });
  assert.ok(svg.includes("radialGradient"), "glowfield stands");
  assert.ok(svg.includes("spark-flame"), "flame wrap stands");
  assert.ok(svg.includes("data-spark-finish"), "finish stands");
  assert.ok(svg.includes("spark-eye"), "the lit eye stands");
});
