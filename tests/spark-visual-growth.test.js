/*
 * The visual growth — the site half of the Spark Visual
 * Standard (§5), pinned. The figure's stage on the site is
 * derived from the Whole Record alone, with the standard's
 * own numbers — the same measure Sparkfellow's SparkVisual
 * carries (G = E + 2·C + 3·H + 4·M; Ember < 6, Flame 6–23,
 * Radiant ≥ 24) — so a Spark stands at the same stage on the
 * site as in the apps. Earned only: goods and dress never
 * count. No record, another Spark's record, or a damaged
 * record gives the born growth — the honest Ember stage.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z"; // born Pattern Day 217
const BORN = Core.visualGrowthFor({ whole: null, seed: SELOR_SEED, patternDayNow: 217 });

test("no record at all gives the born growth", () => {
  assert.equal(BORN.stage, 0);
  assert.equal(BORN.stageName, "Ember");
  assert.equal(BORN.recordStands, false);
  assert.equal(BORN.score, 0);
  assert.equal(BORN.liftStrength, 0.8);
  assert.equal(BORN.ringArcs, 3);
});

test("the game's own pinned record reads Flame on its birth day", () => {
  const whole = Whole.parse(
    SELOR_CODE +
      "#W:hat=moon-circlet;glow=candle-glow" +
      "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
      "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
      "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
      "#H:ember-cap,river-wrap" +
      "#R:2",
    Core
  );
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 });
  assert.equal(g.recordStands, true);
  assert.equal(g.emberEntries, 0);
  assert.equal(g.cardsHeld, 3);
  assert.equal(g.honours, 2);
  assert.equal(g.moonsLived, 0);
  assert.equal(g.score, 0 + 2 * 3 + 3 * 2 + 0);
  assert.equal(g.stage, 1);
  assert.equal(g.stageName, "Flame");
});

test("ember entries count one for one, and the deepening follows the standard's numbers", () => {
  const whole = Whole.parse(SELOR_CODE + "#E:w100,w101,c102,p103a#R:2", Core);
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 + 56 });
  assert.equal(g.emberEntries, 4);
  assert.equal(g.moonsLived, 2);
  assert.equal(g.score, 4 + 4 * 2);
  const g40 = Math.min(1, g.score / 40);
  assert.equal(g.glowBonus, 0.1 * g40);
  assert.equal(g.liftStrength, 0.8 + 0.5 * g40);
  assert.equal(g.haloBonus, Math.floor(4 * Math.min(1, g.score / 32)));
  assert.equal(g.tempoSettle, 0.35 * g40);
  assert.equal(g.roamBonus, 0.12 * g40);
  assert.equal(g.ringArcs, 3 + g.stage);
});

test("a record rich in purchases and empty of living stands at Ember — bought never imitates earned", () => {
  const whole = Whole.parse(
    SELOR_CODE +
      "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased" +
      "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
      "#R:2",
    Core
  );
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 });
  assert.equal(g.recordStands, true);
  assert.equal(g.score, 0);
  assert.equal(g.stage, 0);
  assert.equal(g.stageName, "Ember");
});

test("the stage thresholds are the standard's: 6 and 24", () => {
  const at = (embers) => {
    const whole = Whole.parse(
      SELOR_CODE + "#E:" + Array.from({ length: embers }, (_, i) => `w${100 + i}`).join(",") + "#R:2",
      Core
    );
    return Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 });
  };
  assert.equal(at(5).stage, 0);
  assert.equal(at(6).stage, 1);
  assert.equal(at(23).stage, 1);
  assert.equal(at(24).stage, 2);
  assert.equal(at(24).stageName, "Radiant");
  assert.equal(at(24).ringArcs, 5);
});

test("another Spark's record gives the born growth, never its stage", () => {
  const otherSeed = Core.makeSeed({ moon: 8, patternDay: 216, kindIndex: 1, nonce: "zz98yy76" });
  const otherCode = Core.passportCodeFor({ seed: otherSeed, name: "" });
  const whole = Whole.parse(otherCode + "#H:ember-cap,river-wrap#R:2", Core);
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 });
  assert.equal(g.recordStands, false);
  assert.equal(g.stage, 0);
  assert.equal(g.score, 0);
});

test("a damaged record is refused whole — the born growth, not its riches", () => {
  const whole = {
    passportCode: SELOR_CODE,
    embers: Array.from({ length: 30 }, (_, i) => ({ raw: `w${i}` })),
    cards: { "first-card": "earned" },
    honours: ["ember-cap"],
    sealState: "damaged"
  };
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 300 });
  assert.equal(g.recordStands, false);
  assert.equal(g.score, 0);
  assert.equal(g.stage, 0);
});

test("moons lived wrap around the counted year", () => {
  const whole = Whole.parse(SELOR_CODE + "#R:2", Core);
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 10 });
  // 10 − 217 wraps: 157 days = 5 whole moons.
  assert.equal(g.moonsLived, 5);
  assert.equal(g.score, 20);
});

test("the same record on the same day gives the same growth, twice over", () => {
  const whole = Whole.parse(SELOR_CODE + "#E:w100,c101#H:ember-cap#R:2", Core);
  const a = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 273 });
  const b = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 273 });
  assert.deepEqual(a, b);
});

test("the born portrait is untouched: renderSVG at the born stage is the standing drawing", () => {
  const companion = Core.generate(SELOR_SEED);
  const svg = Core.renderSVG(companion, { stage: BORN.stage });
  assert.ok(svg.includes("<svg"), "the canonical figure still draws");
});

/* ---- the :visual character and the settled tempo ----
 * The behavioural half of the unification (Dec 21, 2026,
 * Aaron's correction: "He should act the same everywhere").
 * The site's figures used to breathe, blink and twinkle at
 * one fixed rate for every Spark; Sparkfellow's stage lives
 * at the seed's own tempo, settled by growth. These tests pin
 * the site's port of that derivation — the same ":visual"
 * stream, draw order and ranges as core/SparkVisual.character
 * (its hash and mulberry are the site's own, ported there), so
 * the numbers below are the app's numbers for these seeds. */

test("the visual character derives from the seed's :visual stream, in the standard's ranges", () => {
  const ch = Core.visualCharacterFor(SELOR_SEED);
  assert.ok(ch.tempoFactor >= 0.82 && ch.tempoFactor <= 1.22);
  assert.ok(ch.twinklePeriodMs >= 2600 && ch.twinklePeriodMs <= 4400);
  assert.ok(ch.auraSpread >= 0.85 && ch.auraSpread <= 1.30);
  assert.ok(ch.ringSweep === -1 || ch.ringSweep === 1);
  assert.ok(ch.haloCount >= 0 && ch.haloCount <= 5);
  assert.ok(ch.depthWarmthDeg >= -12 && ch.depthWarmthDeg <= 12);
  assert.equal(ch.motes.length, 9);
  assert.equal(ch.motes[2].accent, true, "every third mote wears the accent");
  assert.equal(ch.motes[0].accent, false);
});

test("the character is deterministic and differs between beings", () => {
  const a = Core.visualCharacterFor(SELOR_SEED);
  const b = Core.visualCharacterFor(SELOR_SEED);
  assert.deepEqual(a, b);
  const kami = Core.visualCharacterFor("spark1-9-233-0-16m87ch4");
  assert.notEqual(kami.tempoFactor, a.tempoFactor);
  assert.notEqual(kami.twinklePeriodMs, a.twinklePeriodMs);
});

test("the fixture values stand as struck (the Sparkfellow port's own seeds)", () => {
  const ch = Core.visualCharacterFor(SELOR_SEED);
  assert.ok(Math.abs(ch.tempoFactor - 1.015934) < 1e-6, "tempo " + ch.tempoFactor);
  assert.ok(Math.abs(ch.twinklePeriodMs - 3611.955) < 1e-3, "twinkle " + ch.twinklePeriodMs);
  assert.ok(Math.abs(ch.auraSpread - 1.188472) < 1e-6, "aura " + ch.auraSpread);
  assert.equal(ch.ringSweep, -1);
  assert.equal(ch.haloCount, 4);
  assert.ok(Math.abs(ch.depthWarmthDeg - -1.468458) < 1e-6, "warmth " + ch.depthWarmthDeg);
});

test("the settled tempo pulls the seed's tempo toward 1.00 by the growth's settle", () => {
  const ch = Core.visualCharacterFor(SELOR_SEED); // tempo 1.015934
  assert.equal(Core.settledTempoFor(null, null), 1);
  assert.ok(Math.abs(Core.settledTempoFor(ch, null) - ch.tempoFactor) < 1e-12);
  assert.ok(Math.abs(Core.settledTempoFor(ch, BORN) - ch.tempoFactor) < 1e-12, "born growth settles nothing");
  const settled = Core.settledTempoFor(ch, { tempoSettle: 0.35 });
  assert.ok(Math.abs(settled - 1.010357) < 1e-6, "settled " + settled);
  assert.ok(settled < ch.tempoFactor && settled > 1, "settled moves toward 1.00, never past it");
  const kami = Core.visualCharacterFor("spark1-9-233-0-16m87ch4"); // tempo 0.954067, below 1
  const kamiSettled = Core.settledTempoFor(kami, { tempoSettle: 0.35 });
  assert.ok(kamiSettled > kami.tempoFactor && kamiSettled < 1, "a slow tempo settles up toward 1.00");
});

test("cross-surface parity, struck by running Sparkfellow's own core (Dec 21, 2026)", () => {
  /* The values below were printed by core/SparkVisual itself
   * (Sparkfellow 1.28.17's tree, run on the bench JDK) for
   * these same fixtures — not copied from the standard's
   * prose. The site's port reads them identically. */
  const whole = Whole.parse(
    SELOR_CODE +
      "#W:hat=moon-circlet;glow=candle-glow" +
      "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
      "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
      "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
      "#H:ember-cap,river-wrap" +
      "#R:2",
    Core
  );
  const g = Core.visualGrowthFor({ whole, seed: SELOR_SEED, patternDayNow: 217 });
  assert.equal(g.score, 12);
  assert.equal(g.stage, 1);
  assert.ok(Math.abs(g.glowBonus - 0.03) < 1e-9, "glow " + g.glowBonus);
  assert.ok(Math.abs(g.liftStrength - 0.95) < 1e-9, "lift " + g.liftStrength);
  assert.equal(g.haloBonus, 1);
  assert.equal(g.ringArcs, 4);
  assert.ok(Math.abs(g.tempoSettle - 0.105) < 1e-9, "settle " + g.tempoSettle);
  assert.ok(Math.abs(g.roamBonus - 0.036) < 1e-9, "roam " + g.roamBonus);
  const ch = Core.visualCharacterFor(SELOR_SEED);
  assert.ok(Math.abs(ch.motes[0].angle - 0.324106) < 1e-6);
  assert.ok(Math.abs(ch.motes[0].radius - 1.573617) < 1e-6);
  assert.ok(Math.abs(ch.motes[0].size - 0.068196) < 1e-6);
  assert.ok(Math.abs(ch.motes[0].phase - 0.398729) < 1e-6);
  /* SparkVisual.settledTempo(character, that growth) = 1.014261 */
  assert.ok(Math.abs(Core.settledTempoFor(ch, g) - 1.014261) < 1e-6,
    "settled tempo " + Core.settledTempoFor(ch, g));
});
