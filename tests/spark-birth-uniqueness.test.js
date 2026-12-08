/*
 * Spark birth uniqueness — the widened birth space (Dec 1, 2026).
 *
 * Aaron's word: "Need more uniqueness to the sparks that are
 * born." The audit (spark-birth-uniqueness-2026-12-01, harness:
 * scripts/spark-birth-audit.mjs) measured the old space: the
 * full identity was already unique, but the newborn face lived
 * in 540 glance buckets and ~600 seed-names per kind.
 *
 * The widening (Birth.birthFor, docs/assets/js/spark-birth.js)
 * draws every new dimension from its own new side streams, so
 * generate() does not move — and
 * the Spark Update Gate stands at the head of this file: the
 * corpus fixtures below were captured from the tree BEFORE the
 * widening (tests/fixtures/spark-birth-fixtures.json) and every
 * one must regenerate byte-identical after it — the generated
 * identity, the drawn face with no birth profile handed in,
 * the seed-born voice, the passport, and a composed Whole
 * Record, round-tripped whole. Selor's seed stands among them:
 * a real Spark, retired from presentation, whose record and
 * face this build must never move.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));
const FIXTURES = JSON.parse(
  fs.readFileSync(path.join(root, "tests/fixtures/spark-birth-fixtures.json"), "utf8")
);

/* ---- the Update Gate: existing Sparks regenerate identical ---- */

for (const [label, fx] of Object.entries(FIXTURES)) {
  test(`Update Gate — ${label} (${fx.seed}) regenerates byte-identical`, () => {
    const c = Core.generate(fx.seed);
    assert.equal(JSON.stringify(c), fx.generateJson, "generate() moved");
    assert.equal(Core.renderSVG(c), fx.svg, "the un-widened drawing moved");
    assert.equal(Whole.voiceEncode(Whole.voiceForSeed(fx.seed, Core)), fx.voiceEncoded, "the voice moved");
    assert.equal(Core.passportCodeFor({ seed: fx.seed, name: "" }), fx.passport, "the passport moved");
    /* The Whole Record round trip: what goes in comes out
     * identical, every carried thing accounted for. */
    const parsed = Whole.parse(fx.wholeRecord, Core);
    assert.equal(Whole.compose(parsed, Core), fx.wholeRecord, "the Whole Record did not round-trip whole");
  });
}

test("the widening adds no field to generate()'s return", () => {
  const before = JSON.parse(FIXTURES.selor.generateJson);
  const now = Core.generate(FIXTURES.selor.seed);
  assert.deepEqual(Object.keys(now), Object.keys(before));
  assert.deepEqual(Object.keys(now.shape), Object.keys(before.shape));
  assert.deepEqual(Object.keys(now.details), Object.keys(before.details));
});

test("the birth module's mirrored arithmetic matches the core's own", () => {
  for (const s of ["spark1-8-217-1-iuebk69z", "spark1-1-1-0-00000000", "anything at all"]) {
    assert.equal(Birth.hashString(s), Core.hashString(s));
    const a = Birth.mulberry32(Birth.hashString(s + ":bearing"));
    const b = Core.mulberry32(Core.hashString(s + ":bearing"));
    assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
  }
  /* And with no core handed in, the module finds the core
   * itself — the same profile either way. */
  assert.deepEqual(Birth.birthFor(FIXTURES.selor.seed), Birth.birthFor(FIXTURES.selor.seed, Core));
});

/* ---- the birth profile itself ---- */

test("birthFor is pure, and refuses a doubtful seed whole", () => {
  const seed = FIXTURES.selor.seed;
  assert.deepEqual(Birth.birthFor(seed, Core), Birth.birthFor(seed, Core));
  assert.deepEqual(Birth.birthFor(Core.generate(seed)), Birth.birthFor(seed, Core), "a companion speaks its seed");
  assert.equal(Birth.birthFor("not-a-seed", Core), null);
  assert.equal(Birth.birthFor(null, Core), null);
  assert.equal(Birth.birthFor({}, Core), null);
});

test("birthFor stays inside its stated ranges, for every corpus seed", () => {
  for (const fx of Object.values(FIXTURES)) {
    const b = Birth.birthFor(fx.seed, Core);
    assert.ok(b.bearing.width >= 0.86 && b.bearing.width <= 1.14);
    assert.ok(b.bearing.height >= 0.86 && b.bearing.height <= 1.14);
    assert.ok(b.bearing.eyeSize >= 0.85 && b.bearing.eyeSize <= 1.2);
    assert.ok(b.bearing.eyeGap >= 0.9 && b.bearing.eyeGap <= 1.1);
    assert.ok(Birth.STANCES.includes(b.bearing.stance));
    assert.ok(Birth.HARMONIES.includes(b.harmony.rule));
    assert.ok(b.harmony.valueShift >= -8 && b.harmony.valueShift <= 8);
    assert.ok(b.casting.voiceIndex >= 0 && b.casting.voiceIndex < Birth.CAST_VOICES);
    assert.ok(b.casting.voiceBlend >= 0 && b.casting.voiceBlend < Birth.CAST_VOICES);
    assert.notEqual(b.casting.voiceBlend, b.casting.voiceIndex, "a blend with itself is no blend");
    assert.ok(b.casting.blendWeight >= 0.15 && b.casting.blendWeight <= 0.45);
    assert.ok(b.casting.voiceTrim >= 0.92 && b.casting.voiceTrim <= 1.08);
    assert.match(b.epithet, /^the .+ .+$/);
    assert.ok(Birth.birthLineFor(b).length > 0);
  }
});

test("the second accent obeys its harmony's rule from the body hue", () => {
  for (const fx of Object.values(FIXTURES)) {
    const c = Core.generate(fx.seed);
    const b = Birth.birthFor(fx.seed, Core);
    const d = (b.harmony.accent2Hue - c.hue + 360) % 360;
    if (b.harmony.rule === "analogous") assert.ok(d >= 62 && d <= 88, `analogous ${d}`);
    if (b.harmony.rule === "split") assert.ok(d >= 150 && d <= 180, `split ${d}`);
    if (b.harmony.rule === "triad") assert.ok(d >= 110 && d <= 130, `triad ${d}`);
    if (b.harmony.rule === "duet") assert.ok(d >= 168 && d <= 192, `duet ${d}`);
  }
});

/* ---- the renderer hook: opt-in, and only opt-in ---- */

test("renderSVG draws the widened bearing only when the profile is handed in", () => {
  const c = Core.generate(FIXTURES.testa.seed);
  const plain = Core.renderSVG(c);
  assert.ok(!plain.includes("data-spark-stance"), "no birth, no bearing drawn");
  const widened = Core.renderSVG(c, { birth: Birth.birthFor(c.seed, Core) });
  assert.notEqual(widened, plain);
  assert.ok(widened.includes(`data-spark-stance="${Birth.birthFor(c.seed, Core).bearing.stance}"`));
  const crowned = Core.renderSVG(c, { stage: 2, birth: Birth.birthFor(c.seed, Core) });
  assert.ok(crowned.includes(Birth.birthFor(c.seed, Core).harmony.accent2), "the crown wears the second accent");
});

/* ---- the measured proofs over a large seed sample ---- */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
function sampler() {
  const samp = mulberry32(0xc0de5);
  return () => {
    const moon = 1 + Math.floor(samp() * 13);
    const day = 1 + Math.floor(samp() * 365);
    const kind = Math.floor(samp() * 6);
    let nonce = "";
    for (let i = 0; i < 8; i++) nonce += ALPHABET[Math.floor(samp() * 36)];
    return Core.makeSeed({ moon, patternDay: day, kindIndex: kind, nonce });
  };
}
const sharers = (keys) => {
  const m = new Map();
  for (const k of keys) m.set(k, (m.get(k) || 0) + 1);
  let n = 0;
  for (const v of m.values()) if (v > 1) n += v;
  return n;
};

test("10,000 sampled births: no two share a born-visible face once the birth profile stands", () => {
  const next = sampler();
  const bornOld = [], bornNew = [], glanceOld = new Set(), glanceNew = new Set();
  const nameEpithet = new Map();
  for (let i = 0; i < 10000; i++) {
    const seed = next();
    const c = Core.generate(seed);
    const b = Birth.birthFor(seed, Core);
    const born = [c.kind, c.form, c.markings.style, c.markings.count, c.eye, c.details.eyeVariant, c.shape.glow];
    bornOld.push(born.join("|"));
    bornNew.push([...born, b.bearing.stance, b.harmony.glowShape, b.harmony.rule, b.bearing.markingReach,
      b.temper.expression, Math.round(b.bearing.width * 20), Math.round(b.bearing.height * 20)].join("|"));
    glanceOld.add([c.kind, c.form, c.markings.style, c.eye].join("|"));
    glanceNew.add([c.kind, c.form, c.markings.style, c.eye, b.bearing.stance, b.harmony.glowShape].join("|"));
    if (!nameEpithet.has(c.kind)) nameEpithet.set(c.kind, []);
    nameEpithet.get(c.kind).push(c.name + " " + b.epithet);
  }
  assert.ok(sharers(bornOld) > 1000, "the old space really was crowded (the audit's finding)");
  assert.equal(sharers(bornNew), 0, "the widened born-visible face never repeats in the sample");
  assert.ok(glanceNew.size > 8 * glanceOld.size, "the glance space widened by an order of magnitude");
  for (const [kind, arr] of nameEpithet) {
    const distinct = new Set(arr).size;
    assert.ok(distinct / arr.length > 0.9, `${kind}: name+epithet distinct ${distinct}/${arr.length}`);
  }
});

test("one changed character in the seed grows a visibly different Spark", () => {
  const dimsOf = (seed) => {
    const c = Core.generate(seed);
    const b = Birth.birthFor(seed, Core);
    return [c.kind, c.form, c.markings.style, c.markings.count, c.eye, c.crest, c.trait, c.hue,
      c.shape.glow, c.shape.gait, c.details.crestStyle, c.details.ears, c.details.trail, c.details.cheeks,
      c.details.pattern, c.details.eyeVariant, c.name,
      b.bearing.width, b.bearing.height, b.bearing.stance, b.bearing.eyeSize, b.bearing.eyeGap, b.bearing.markingReach,
      b.harmony.rule, b.harmony.accent2Hue, b.harmony.valueKey, b.harmony.valueShift, b.harmony.glowShape,
      b.temper.expression, b.temper.energy, b.temper.idleMotion, b.quirk, b.habit,
      b.casting.voiceIndex, b.casting.voiceBlend, b.casting.blendWeight, b.casting.voiceTrim,
      b.growth.path, b.growth.seasonLean, b.epithet];
  };
  const next = sampler();
  const bases = [...Object.values(FIXTURES).map((f) => f.seed)];
  for (let i = 0; i < 20; i++) bases.push(next());
  for (const seed of bases) {
    const base = dimsOf(seed);
    const parts = seed.split("-");
    const nonce = parts[4];
    for (let pos = 0; pos < nonce.length; pos++) {
      const alt = ALPHABET[(ALPHABET.indexOf(nonce[pos]) + 7) % 36];
      const flipped = [...parts.slice(0, 4), nonce.slice(0, pos) + alt + nonce.slice(pos + 1)].join("-");
      const d = dimsOf(flipped);
      let changed = 0;
      for (let i = 0; i < base.length; i++) if (String(base[i]) !== String(d[i])) changed++;
      assert.ok(changed >= 15, `${seed} pos ${pos}: only ${changed} dimensions changed`);
      assert.notDeepEqual(Birth.birthFor(flipped, Core), Birth.birthFor(seed, Core));
    }
  }
});

/* ---- the :finish dimension (Dec 7, 2026) ----
 * Ruled in the Dec 5 design paper (Part 6, decision 2) and
 * implemented in the site Sparks build: bright / matte /
 * misted, from its own :finish side stream, in this module's
 * exact discipline — nothing existing redrawn, the default
 * render byte-identical (the fixture battery above already
 * pins that), the finish drawn only when a profile is
 * handed in. */

test(":finish — FINISHES stands exported, and every corpus birth carries one", () => {
  assert.deepEqual(Birth.FINISHES, ["bright", "matte", "misted"]);
  for (const fx of Object.values(FIXTURES)) {
    const b = Birth.birthFor(fx.seed, Core);
    assert.ok(Birth.FINISHES.includes(b.finish), `${fx.seed}: finish ${b.finish} is one of the three`);
  }
});

test(":finish — deterministic per seed, and the birth line speaks it", () => {
  for (const fx of Object.values(FIXTURES)) {
    const a = Birth.birthFor(fx.seed, Core);
    const b = Birth.birthFor(fx.seed, Core);
    assert.equal(a.finish, b.finish, "the same seed settles the same finish");
    assert.ok(Birth.birthLineFor(a).includes(`finish is ${a.finish}`), "the birth line gains the finish clause");
  }
});

test(":finish — drawn only when a birth profile is handed in", () => {
  const c = Core.generate(FIXTURES.testa.seed);
  const plain = Core.renderSVG(c);
  assert.ok(!plain.includes("data-spark-finish"), "no profile, no finish drawn");
  const b = Birth.birthFor(c.seed, Core);
  const widened = Core.renderSVG(c, { birth: b });
  assert.ok(widened.includes(`data-spark-finish="${b.finish}"`), "the profile's finish is drawn and named");
  assert.notEqual(widened, plain);
});

test(":finish — all three finishes appear across a sample of births", () => {
  const next = sampler();
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(Birth.birthFor(next(), Core).finish);
  assert.deepEqual([...seen].sort(), ["bright", "matte", "misted"], "the sample wears all three finishes");
});
