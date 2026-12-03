"use strict";

/*
 * The Equation view (Dec 2, 2026, the Sphere mobile pass — Step 6
 * of Aaron's build order: "adding details and the other geometry
 * and or whatever was planned next"). The programme's next
 * geometry after the sky stage: the five Platonic solids as the
 * Living Equation's five factors around the Consciousness core.
 *
 * These tests pin: the factor table (the Equation's written
 * order, five distinct solids, a plain job line for each), the
 * seat math (five seats, 72 degrees apart, the first at the Year
 * Gate direction, all on one crown), the settled Equation text,
 * and the Visibility Doctrine in the module's own source: off by
 * default, targets only while summoned, drawn through the
 * extension host, and loaded by one named defer script beside
 * the Hearth centre's.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");
const modulePath = path.join(ROOT, "docs/assets/js/sphere-equation-view.js");
const source = fs.readFileSync(modulePath, "utf8");
const html = fs.readFileSync(path.join(ROOT, "docs/living-time-sphere.html"), "utf8");

const sandbox = { module: { exports: {} }, console };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(source, sandbox, { filename: modulePath });
const core = sandbox.module.exports;

test("equation view: the five factors stand in the Equation's written order", () => {
  assert.equal(
    core.FACTORS.map((f) => f.name).join(","),
    "Energy,Information,Intention,Memory,Flow"
  );
  assert.equal(
    core.EQUATION_TEXT,
    "Reality = (Energy × Information × Intention × Memory × Flow)^Consciousness",
    "the settled root form (Aaron, Nov 28, 2026), word for word"
  );
});

test("equation view: five distinct Platonic solids, one per factor", () => {
  const solids = core.FACTORS.map((f) => f.solid);
  assert.equal(solids.join(","), "Tetrahedron,Cube,Octahedron,Dodecahedron,Icosahedron");
  assert.equal(new Set(solids).size, 5);
  assert.equal(new Set(core.FACTORS.map((f) => f.color)).size, 5, "five factor colours, distinct");
});

test("equation view: every factor carries its plain job line (clarity §5)", () => {
  for (const f of core.FACTORS) {
    assert.ok(typeof f.job === "string" && f.job.length > 8, `${f.name} carries a job line`);
    assert.ok(!f.job.includes("—"), "plain words, no em dash");
  }
  assert.equal(core.CORE.name, "Consciousness");
  assert.match(core.CORE.job, /power the five are raised to/);
});

test("equation view: the seats form one crown — 72° apart, first at the Year Gate", () => {
  const seats = core.FACTORS.map((_, i) => core.seatFor(i));
  assert.equal(seats.length, 5);
  seats.forEach((seat, i) => {
    assert.equal(seat.angleDeg, i * 72);
    assert.equal(seat.y, core.CROWN_HEIGHT, "one crown height for all five");
    const r = Math.hypot(seat.x, seat.z);
    assert.ok(Math.abs(r - core.CROWN_RADIUS) < 1e-9, `seat ${i} on the crown radius`);
  });
  // Angle 0 by the scene's angle law stands at (0, -r): the top,
  // the Year Gate's own direction.
  assert.ok(Math.abs(seats[0].x) < 1e-9 && Math.abs(seats[0].z + core.CROWN_RADIUS) < 1e-9);
});

test("equation view: off by default, and its targets stand only while summoned", () => {
  assert.equal(core.isOn(), false, "the view starts off (Visibility Doctrine)");
  assert.equal(core.extension.semanticTargets().length, 0, "no targets while it rests");
  core.setOn(true);
  const targets = core.extension.semanticTargets();
  assert.equal(targets.length, 6, "five factors and the core");
  assert.equal(targets[5].id, "equation-consciousness");
  for (const t of targets) {
    assert.ok(t.label && t.detail, `${t.id} is labelled with its job`);
    assert.ok(Number.isFinite(t.worldX) && Number.isFinite(t.worldZ), `${t.id} has a seat`);
  }
  core.setOn(false);
  assert.equal(core.extension.semanticTargets().length, 0, "put away, it leaves no label standing");
});

test("equation view: it draws through the extension host and registers once", () => {
  assert.match(source, /globalThis\.LivingTimeSphereExtensionHost\?\.register\?\.\(extension\)/);
  assert.equal(core.EXTENSION_ID, "equation-view");
  assert.match(source, /group\.visible = state\.on/, "mode-off purity: hidden while it rests");
});

test("equation view: the panel rests compact at the caption's foot", () => {
  // The factor list opens only while the view stands; the resting
  // panel is a door, not a billboard (the Nov 27 fit law: the
  // caption yields before the stage does).
  assert.match(source, /data-equation-factors hidden/);
  assert.match(source, /state\.factorList\.hidden = !state\.on/);
  assert.match(source, /caption\.appendChild\(section\)/, "it stands at the caption's foot, below the standing lines");
});

test("equation view: one named defer script loads it, beside the Hearth centre's", () => {
  assert.ok(
    html.includes('<script defer src="assets/js/sphere-equation-view.js?v=20261202-1"></script>'),
    "the declared script tag stands in the page"
  );
  assert.ok(
    html.includes('<link rel="stylesheet" href="assets/css/sphere-equation-view.css?v=20261202-1">'),
    "its panel sheet stands in the page"
  );
});
