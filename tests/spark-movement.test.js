/*
 * MovementCheck — the Spark Character Growth battery
 * (Dec 30, 2026, Stage 2). Aaron's word: "all the sparks
 * should grow into their own characters. How they move
 * around etc."
 *
 * What stands pinned here:
 *  - The :temperament port reproduces the Java core's
 *    eight standing pins (four fixtures × boldness/gravity)
 *    — the machinery that speaks those pins is the
 *    machinery the movement's measured axes read from.
 *  - The :movement stream reproduces the Stage 1 paper's
 *    fixture classroom, vector for vector, and the
 *    classroom's distinctness counts.
 *  - A 300-seed sweep: every seed in range on all eight
 *    axes, no two seeds sharing a whole vector.
 *  - The measured axes are read from standing draws
 *    (hover from gravity, closeness from boldness), and
 *    no standing draw of any other stream moves.
 *  - The stage law: the stage modulates the playing and
 *    never re-draws; its readings are the Whole Record's,
 *    with Guardian granted by neither reading alone.
 *  - The Gate, by name: the same seed read twice gives
 *    the same character, axis for axis, and the account
 *    the seat speaks is the character it plays.
 *  - The seating: the presence seats the four measures
 *    and the manners on the walker; the stylesheet plays
 *    them; the hover cure's standings stand untouched.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

/* The fixture classroom — bench seeds, printed in the
 * house's own derivation papers (BornShapeCheck's standing
 * constants; SeatRulesCheck for Sisha). No keeper's seed
 * stands here. */
const KAMI = "spark1-9-233-0-16m87ch4";
const SISHA = "spark1-9-232-3-be3wwvis";
const SOLRAMI = "spark1-4-100-0-t35tling";
const SOOR = "spark1-2-100-5-aaaa1111";
const LUOR_FIXTURE = "spark1-8-223-5-lu0r223x";
const CLASSROOM = { Kami: KAMI, Sisha: SISHA, Solrami: SOLRAMI, Soor: SOOR, "Luor fixture": LUOR_FIXTURE };

/* ---- the :temperament pins ---- */

test("the temperament port reproduces the standing pins, all eight exact", () => {
  const pins = [
    [KAMI, 0, 4, "holds back", "grave"],
    [SOLRAMI, 0, 2, "holds back", "balanced"],
    [SOOR, 0, 0, "holds back", "light"],
    [LUOR_FIXTURE, 2, 3, "even-handed", "grave-leaning"]
  ];
  for (const [seed, boldness, gravity, bWord, gWord] of pins) {
    const t = Core.temperamentFor(seed);
    assert.equal(t.boldness, boldness, seed + " boldness");
    assert.equal(t.gravity, gravity, seed + " gravity");
    assert.equal(t.boldnessWord, bWord);
    assert.equal(t.gravityWord, gWord);
  }
  assert.equal(Core.temperamentFor("not-a-seed"), null);
  assert.equal(Core.temperamentFor(null), null);
});

/* ---- the classroom vectors ---- */

const VECTORS = {
  Kami: { bobPeriod: 4.06, bobDepth: 8.94, driftReach: 0.46, dodge: "dips-under", side: "right", settle: "glides-in", idle: "turns-slowly", approachFactor: 1.03 },
  Sisha: { bobPeriod: 5.14, bobDepth: 8.22, driftReach: 0.46, dodge: "dips-under", side: "right", settle: "small-hop", idle: "turns-slowly", approachFactor: 1.07 },
  Solrami: { bobPeriod: 4.36, bobDepth: 4.42, driftReach: 0.61, dodge: "slips-aside", side: "left", settle: "small-hop", idle: "still-watchful", approachFactor: 1.12 },
  Soor: { bobPeriod: 3.69, bobDepth: 4.97, driftReach: 0.29, dodge: "steps-back", side: "left", settle: "small-hop", idle: "small-loops", approachFactor: 0.99 },
  "Luor fixture": { bobPeriod: 3.67, bobDepth: 10.68, driftReach: 0.32, dodge: "steps-back", side: "left", settle: "drops-in", idle: "rests-low", approachFactor: 0.95 }
};
const AXES = ["bobPeriod", "bobDepth", "driftReach", "dodge", "side", "settle", "idle", "approachFactor"];

test("the classroom's movement vectors stand as struck in the design paper", () => {
  for (const [name, seed] of Object.entries(CLASSROOM)) {
    const mv = Core.movementFor(seed);
    for (const axis of AXES) assert.equal(mv[axis], VECTORS[name][axis], `${name} ${axis}`);
  }
});

test("distinctness on the eight drawn axes, at the classroom's own counts", () => {
  const vec = (seed) => AXES.map((a) => Core.movementFor(seed)[a]);
  const diff = (a, b) => vec(a).filter((v, i) => v !== vec(b)[i]).length;
  assert.equal(diff(KAMI, SOLRAMI), 8);
  assert.equal(diff(KAMI, SOOR), 8);
  assert.equal(diff(KAMI, LUOR_FIXTURE), 8);
  assert.equal(diff(SOLRAMI, LUOR_FIXTURE), 7);
  assert.equal(diff(SOOR, LUOR_FIXTURE), 6);
  assert.equal(diff(KAMI, SISHA), 4, "the closest pair in the classroom still differs on 4 of 8");
});

test("every axis stands inside its table's range, classroom and sweep alike", () => {
  const check = (mv) => {
    assert.ok(mv.bobPeriod >= 2.4 && mv.bobPeriod <= 5.2, "bob period " + mv.bobPeriod);
    assert.ok(mv.bobDepth >= 4 && mv.bobDepth <= 12, "bob depth " + mv.bobDepth);
    assert.ok(mv.driftReach >= 0.25 && mv.driftReach <= 1, "drift reach " + mv.driftReach);
    assert.ok(mv.approachFactor >= 0.8 && mv.approachFactor <= 1.3, "approach " + mv.approachFactor);
    assert.ok(["rises-over", "slips-aside", "dips-under", "steps-back"].includes(mv.dodge));
    assert.ok(["left", "right"].includes(mv.side));
    assert.ok(["drops-in", "spirals-down", "glides-in", "small-hop"].includes(mv.settle));
    assert.ok(["still-watchful", "slow-orbit", "small-loops", "rests-low", "turns-slowly"].includes(mv.idle));
  };
  for (const seed of Object.values(CLASSROOM)) check(Core.movementFor(seed));
  for (let i = 0; i < 300; i++) {
    const seed = Core.makeSeed({ moon: (i % 13) + 1, patternDay: (i % 364) + 1, kindIndex: i % 6, nonce: "sweep" + i.toString(36) + "x" });
    check(Core.movementFor(seed));
  }
});

test("the 300-seed sweep: no two seeds share a whole movement vector", () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const seed = Core.makeSeed({ moon: (i % 13) + 1, patternDay: (i % 364) + 1, kindIndex: i % 6, nonce: "sweep" + i.toString(36) + "x" });
    const mv = Core.movementFor(seed);
    seen.add(AXES.map((a) => mv[a]).join("|"));
  }
  assert.equal(seen.size, 300);
});

/* ---- the measured axes ---- */

test("the measured axes are read from the standing draws, never drawn twice", () => {
  /* Hover height from gravity: 8 + (4 − gravity) × 4.5. */
  assert.equal(Core.movementFor(KAMI).hoverHeight, 8, "gravity 4 rides 8, close to the ground");
  assert.equal(Core.movementFor(SOOR).hoverHeight, 26, "gravity 0 rides 26, clear");
  assert.equal(Core.movementFor(LUOR_FIXTURE).hoverHeight, 12.5, "gravity 3 rides 12.5");
  /* Approach closeness from boldness: (4 − boldness) / 4
   * of a body-width. */
  assert.equal(Core.movementFor(KAMI).approachCloseness, 1, "holds back: a full body-width");
  assert.equal(Core.movementFor(LUOR_FIXTURE).approachCloseness, 0.5, "even-handed: half");
  assert.equal(Core.movementFor(SISHA).approachCloseness, 0, "first through the door: none");
  /* Cruise from the :shape stream, as it has always stood. */
  const luor = Core.movementFor(LUOR_FIXTURE);
  assert.equal(luor.gait, "hop");
  assert.equal(luor.pace, 1.07);
});

test("no standing draw moves: the born shape and the visual character stand as struck", () => {
  /* Read from the core as it stood before this stream
   * existed — the :movement stream is its own, so these
   * values are the standing values, unchanged. */
  const kami = Core.generate(KAMI);
  assert.equal(kami.name, "Kami");
  assert.equal(kami.shape.gait, "drift");
  assert.equal(kami.shape.pace, 1.02);
  const luor = Core.generate(LUOR_FIXTURE);
  assert.equal(luor.name, "Am");
  assert.equal(luor.shape.gait, "hop");
  assert.equal(luor.shape.size, 0.97);
  const ch = Core.visualCharacterFor(KAMI);
  const again = Core.visualCharacterFor(KAMI);
  assert.deepEqual(ch, again);
});

/* ---- the stage law ---- */

test("the stage modulates the playing and never re-draws: the fixture at four stages", () => {
  const mv = Core.movementFor(LUOR_FIXTURE);
  const ember = Core.playedMovementFor(mv, "Ember");
  assert.deepEqual(
    { p: ember.bobPeriod, d: ember.bobDepth, r: ember.driftReach, h: ember.hoverHeight, e: ember.dodgeEase, hop: ember.startleHop },
    { p: 2.94, d: 7.48, r: 0.14, h: 8.5, e: 1, hop: true },
    "Ember: quicker, shallower, nearer its seat, lower, with the startle-hop"
  );
  const flame = Core.playedMovementFor(mv, "Flame");
  assert.deepEqual(
    { p: flame.bobPeriod, d: flame.bobDepth, r: flame.driftReach, h: flame.hoverHeight },
    { p: 3.67, d: 10.68, r: 0.26, h: 12.5 },
    "Flame: the drawn values at four-fifths of the field"
  );
  const radiant = Core.playedMovementFor(mv, "Radiant");
  assert.deepEqual(
    { p: radiant.bobPeriod, d: radiant.bobDepth, r: radiant.driftReach, h: radiant.hoverHeight },
    { p: 4.22, d: 11.75, r: 0.32, h: 16.5 },
    "Radiant: unhurried, the whole field, raised"
  );
  const guardian = Core.playedMovementFor(mv, "Guardian");
  assert.deepEqual(
    { p: guardian.bobPeriod, d: guardian.bobDepth, r: guardian.driftReach, h: guardian.hoverHeight, e: guardian.dodgeEase },
    { p: 4.04, d: 10.68, r: 0.32, h: 14.5, e: 0.85 },
    "Guardian: measured, the dodge eased to a step aside"
  );
  for (const played of [ember, flame, radiant, guardian]) {
    assert.equal(played.dodge, mv.dodge);
    assert.equal(played.side, mv.side);
    assert.equal(played.settle, mv.settle);
    assert.equal(played.idle, mv.idle);
    assert.equal(played.approachFactor, mv.approachFactor);
    assert.equal(played.boldness, mv.boldness);
    assert.equal(played.gravity, mv.gravity);
  }
  assert.equal(Core.playedMovementFor(mv, "NoSuchStage").stage, "Ember", "an unnamed stage reads as the born stage");
  assert.equal(Core.playedMovementFor(null, "Ember"), null);
});

test("the movement stage is read from the record, and Guardian by neither reading alone", () => {
  const code = Core.passportCodeFor({ seed: LUOR_FIXTURE, name: "Am" });
  const embers = (n) => Array.from({ length: n }, (_, i) => `w${100 + i}`).join(",");
  const flameWhole = Whole.parse(code + "#E:" + embers(6) + "#R:2", Core);
  const radiantWhole = Whole.parse(code + "#E:" + embers(24) + "#R:2", Core);
  const companion = Core.generate(LUOR_FIXTURE);
  const richLocal = { seed: LUOR_FIXTURE, daysSeen: Array.from({ length: 13 }, (_, i) => 223 + i), pagesSeen: [], practiceDays: [] };
  const poorLocal = { seed: LUOR_FIXTURE, daysSeen: [223], pagesSeen: [], practiceDays: [] };
  const at = (whole, record) =>
    Core.movementStageFor({ whole, seed: LUOR_FIXTURE, patternDayNow: 223, record, companion });
  assert.equal(at(null, richLocal), "Ember", "no Whole Record standing: the born stage, never a borrowed one");
  assert.equal(at(flameWhole, poorLocal), "Flame");
  assert.equal(at(radiantWhole, poorLocal), "Radiant", "the Whole Record at Radiant, the seat account low: Radiant stands");
  assert.equal(at(radiantWhole, null), "Radiant", "the Whole Record alone does not grant Guardian");
  assert.equal(at(radiantWhole, richLocal), "Guardian", "both readings at their height: Guardian");
  assert.equal(at(flameWhole, richLocal), "Flame", "the seat account alone never raises the movement past the record's growth");
  const damaged = { passportCode: code, embers: Array.from({ length: 30 }, () => ({})), cards: {}, honours: [], sealState: "damaged" };
  assert.equal(at(damaged, richLocal), "Ember", "a damaged record is refused whole — the born stage");
});

/* ---- the Gate, by name ---- */

test("Spark Update Gate — PASS: the record goes in, the same character comes out, every axis accounted for", () => {
  for (const seed of Object.values(CLASSROOM)) {
    const a = Core.movementFor(seed);
    const b = Core.movementFor(seed);
    assert.deepEqual(a, b, seed + ": the same seed reads the same character twice over");
    const account = Core.movementAccountFor(seed);
    assert.equal(account.steps.length, 9, "every axis and measured reading stands in the account");
    for (const axis of ["bobPeriod", "bobDepth", "driftReach", "approachFactor", "hoverHeight", "approachCloseness"]) {
      assert.ok(account.text.includes(String(a[axis])) || account.text.includes(a[axis].toFixed(2)), `${seed} account names its ${axis}`);
    }
    for (const word of [a.dodgeWord, a.settleWord, a.idleWord, a.boldnessWord, a.gravityWord, a.gait]) {
      assert.ok(account.text.includes(word), `${seed} account names "${word}"`);
    }
  }
  assert.notEqual(Core.movementAccountFor(KAMI).text, Core.movementAccountFor(SOLRAMI).text);
  assert.equal(Core.movementAccountFor("not-a-seed"), null);
});

/* ---- the seating ---- */

test("the seating stands in the presence, the stylesheet, and the roam", () => {
  const presence = fs.readFileSync(path.join(root, "docs/assets/js/spark-presence.js"), "utf8");
  const css = fs.readFileSync(path.join(root, "docs/assets/css/spark-companion.css"), "utf8");
  for (const prop of ["--spark-bob-period", "--spark-bob-depth", "--spark-hover", "--spark-drift"]) {
    assert.ok(presence.includes(`setProperty("${prop}"`), `the presence seats ${prop}`);
  }
  /* The keyframe measures are played by the stylesheet;
   * the drift is a roam measure, read by the roam from the
   * walker it walks. */
  for (const prop of ["--spark-bob-period", "--spark-bob-depth", "--spark-hover"]) {
    assert.ok(css.includes(`var(${prop}`), `the stylesheet plays ${prop}`);
  }
  assert.ok(presence.includes('getPropertyValue("--spark-drift")'), "the roam reads the drift from the walker");
  for (const attr of ["sparkMoveStage", "sparkMoveDodge", "sparkMoveSide", "sparkMoveSettle", "sparkMoveIdle", "sparkMoveApproach", "sparkMoveCloseness", "sparkMoveEase"]) {
    assert.ok(presence.includes(`dataset.${attr}`), `the presence seats ${attr}`);
  }
  for (const idle of ["still-watchful", "slow-orbit", "small-loops", "rests-low", "turns-slowly"]) {
    assert.ok(css.includes(`[data-spark-move-idle="${idle}"]`), `the stylesheet plays the ${idle} idle`);
  }
  for (const cls of ["is-settle-drop", "is-settle-spiral", "is-settle-glide"]) {
    assert.ok(css.includes(cls), `the stylesheet plays ${cls}`);
    assert.ok(presence.includes(cls), `the roam plays ${cls}`);
  }
  /* The split, named: the temper idle seats on the walker
   * only where no movement account stands. */
  assert.ok(presence.includes("if (!movement)"), "the temper idle's fallback stands");
  /* The hover cure's standings stand untouched: the seat
   * above the box and the roam's given standing. */
  assert.ok(presence.includes("seatFigureAboveSheet"), "the cure's seat stands");
  assert.ok(presence.includes("standAt(x, y)"), "the roam's standAt stands");
  assert.ok(css.includes("calc(68px * var(--spark-size, 1))"), "the cured measure stands");
});
