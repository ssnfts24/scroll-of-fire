"use strict";

/*
 * The centre-disc cure — Dec 29, 2026, on Aaron's protected
 * release, in his words: "Release it — cure the centre disc."
 *
 * The defect (the Dec 28 multi-device sweep, D-03): on the
 * Living Time Sphere page, the hub plate's inscription — the
 * instrument's own readout, MOON · DAY / PATTERN DAY … OF
 * 364 / the day's telling — read upside down on the plate's
 * far half, half hidden behind the central globe. The seat:
 * every standing camera preset stands at theta = π (the −Z
 * side, living-time-sphere-camera.js MODE_POSITIONS), while
 * the inscription was drawn to be read from the +Z side —
 * canvas lower half, unrotated — which the plate's standing
 * mapping (CanvasTexture flipY, CircleGeometry UVs, the
 * plate's rotation.x = −π/2) lays on the far half, turned
 * half a circle away from the reader.
 *
 * The cure is ONE turn inside ONE function:
 * _drawArmillaryHubPlate draws under a half-turn of its own
 * canvas (save / translate / rotate(π) / translate, restored
 * after). The parchment and rings are centred and read
 * identically; the inscription alone changes place and turn.
 * No geometry, camera, motion, or other label moved — this
 * suite proves the turn by measurement: it runs the real
 * function against a recording 2D context and reads where
 * every line lands.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const RENDERER = fs.readFileSync(
  path.join(ROOT, "docs/assets/js/sphere/living-time-sphere-renderer-3d.js"),
  "utf8"
);

function extract(src, name) {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, `${name} stands in the renderer`);
  let depth = 0;
  let i = src.indexOf("{", at);
  const start = i;
  for (; i < src.length; i += 1) {
    if (src[i] === "{") depth += 1;
    else if (src[i] === "}") {
      depth -= 1;
      if (depth === 0) return src.slice(at, i + 1);
    }
  }
  throw new Error(`unbalanced braces in ${name}`);
}

function runPlate() {
  const ops = [];
  let m = [1, 0, 0, 1, 0, 0];
  const stack = [];
  const mul = (n) => {
    const [a, b, c, d, e, f] = m;
    const [A, B, C, D, E, F] = n;
    m = [
      a * A + c * B, b * A + d * B,
      a * C + c * D, b * C + d * D,
      a * E + c * F + e, b * E + d * F + f,
    ];
  };
  const pt = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const ctx = {
    fillStyle: "", strokeStyle: "", lineWidth: 0, font: "",
    textAlign: "", textBaseline: "",
    save() { stack.push(m.slice()); },
    restore() { m = stack.pop(); },
    translate(x, y) { mul([1, 0, 0, 1, x, y]); },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); mul([c, s, -s, c, 0, 0]); },
    clearRect(...a) { ops.push(["clearRect", ...a]); },
    createRadialGradient(...a) { ops.push(["grad", ...a]); return { addColorStop() {} }; },
    beginPath() {},
    arc(x, y, r) { const [X, Y] = pt(x, y); ops.push(["arc", X, Y, r]); },
    fill() {}, stroke() {},
    fillText(text, x, y) {
      const [X, Y] = pt(x, y);
      ops.push(["text", text, X, Y, Math.atan2(m[1], m[0])]);
    },
  };
  const canvas = { width: 512, height: 512 };
  const store = { ctx, canvas, texture: null, key: null };
  const sandbox = {
    _objects: { armillaryHub: store },
    _model: {
      selectedPatternPosition: { moon: 8, day: 22, dayOfPatternYear: 218 },
      todayPatternPosition: { moon: 8, day: 22, dayOfPatternYear: 218 },
    },
    MOON_IDENTITIES: Array.from({ length: 13 }, (_, i) => ({ name: `Moon${i + 1}` })),
    _armillaryScriptStateKey: () => "k",
  };
  globalThis.PatternCalendarData = {
    dayArchetypes: Array.from({ length: 28 }, () => ["Name", "The day's own telling"]),
  };
  globalThis.__sofHubPlans = { count: 2, key: "today" };
  try {
    const code = `${extract(RENDERER, "_armillaryHubThirdLine")}\n`
      + `${extract(RENDERER, "_drawArmillaryHubPlate")}\n_drawArmillaryHubPlate();`;
    new Function(...Object.keys(sandbox), code)(...Object.values(sandbox));
  } finally {
    delete globalThis.PatternCalendarData;
    delete globalThis.__sofHubPlans;
  }
  return ops;
}

const S = 512;

test("centre-disc cure: the release is named in the file, beside the cure", () => {
  assert.ok(RENDERER.includes("The centre-disc cure (Dec 29, 2026"),
    "the cure carries its named declaration");
  assert.ok(RENDERER.includes("Release it — cure the centre disc"),
    "Aaron's words stand in the declaration");
});

test("centre-disc cure: the plate's geometry stands untouched", () => {
  assert.ok(RENDERER.includes("new THREE.CircleGeometry(0.19, 48)"),
    "the plate's disc is the same disc");
  assert.ok(RENDERER.includes("plate.rotation.x = -Math.PI / 2;"),
    "the plate's own orientation is unmoved — the turn lives in the drawing, not the mesh");
  assert.ok(RENDERER.includes('plate.name = "armillaryHubPlate";'),
    "the plate stands under its name");
});

test("centre-disc cure: the parchment reads identically — centred art, unmoved", () => {
  const ops = runPlate();
  const arcs = ops.filter((o) => o[0] === "arc");
  assert.equal(arcs.length, 3, "the plate's three rings are drawn");
  for (const [, x, y] of arcs) {
    assert.ok(Math.abs(x - S / 2) < 1e-9 && Math.abs(y - S / 2) < 1e-9,
      "every ring stays centred — a half-turn about the centre cannot move them");
  }
  const radii = arcs.map((o) => o[3]).sort((a, b) => a - b);
  assert.deepEqual(radii, [S * 0.4, S * 0.475, S * 0.495].sort((a, b) => a - b),
    "the rings keep their radii");
});

test("centre-disc cure: every inscription line stands at its half-turn place, turned half a circle", () => {
  const ops = runPlate();
  const texts = ops.filter((o) => o[0] === "text");
  assert.equal(texts.length, 4, "all four lines stand: coordinate, Pattern Day, telling, kept plans");
  // The lines were drawn at canvas y = S·0.60 / 0.71 / 0.815 / 0.90.
  // Under the cure each lands at S − that: the plate's other half,
  // at the same distances from the centre, rotated π in canvas
  // space — which the standing mapping lays upright on the
  // camera's (−Z, theta = π) half of the disc.
  const drawn = [S * 0.60, S * 0.71, S * 0.815, S * 0.90];
  texts.forEach(([, , x, y, rot], i) => {
    assert.ok(Math.abs(x - S / 2) < 1e-9, `line ${i + 1} stays centred across the plate`);
    assert.ok(Math.abs(y - (S - drawn[i])) < 1e-9,
      `line ${i + 1} stands at its half-turn place (${S - drawn[i]}), not its drawn place (${drawn[i]})`);
    assert.ok(Math.abs(Math.abs(rot) - Math.PI) < 1e-9,
      `line ${i + 1} is turned half a circle in canvas space`);
  });
  assert.match(texts[0][1], /^MOON 8 · DAY 22$/, "the coordinate line is the shown day's");
  assert.match(texts[1][1], /^PATTERN DAY 218 OF 364$/, "the Pattern Day line is the shown day's");
});

test("centre-disc cure: the transform is restored — nothing after the plate inherits the turn", () => {
  const fn = extract(RENDERER, "_drawArmillaryHubPlate");
  const saves = (fn.match(/ctx\.save\(\)/g) || []).length;
  const restores = (fn.match(/ctx\.restore\(\)/g) || []).length;
  assert.equal(saves, 1, "one save, at the plate's own drawing");
  assert.equal(restores, 1, "one restore, before the plate's key is struck");
  assert.ok(fn.indexOf("ctx.restore();") < fn.indexOf("store.key ="),
    "the restore lands before the draw closes");
});
