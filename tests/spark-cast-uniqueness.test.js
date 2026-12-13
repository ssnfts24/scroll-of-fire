/*
 * The seat cast's visible uniqueness (Aaron, Dec 11, 2026:
 * "All the sparks should have the digital uniqueness aspect
 * and upgrade the uniqueness. There should be a bunch of
 * different types of sparks" — no two may read as recolours
 * of one another).
 *
 * Measured distinct counts across the six seats (distinct
 * values out of 6), BEFORE the distinction pass (raw
 * generate()/birthFor()) -> AFTER (characterFor()):
 *
 *   field              list size   before -> after
 *   form                    6         3    ->  6
 *   crest                   5         3    ->  5 (list max)
 *   eye                     3         3    ->  3 (list max)
 *   markings.style          5         4    ->  5 (list max)
 *   details.pattern         4         2    ->  4 (list max)
 *   details.crestStyle      6         4    ->  6
 *   details.trail           4         3    ->  4 (list max)
 *   shape.gait              3         3    ->  3 (list max)
 *   glowShape               4         3    ->  4 (list max)
 *   stance                  4         3    ->  4 (list max)
 *   finish                  3         3    ->  3 (list max)
 *
 * So every field reaches the maximum its standing list
 * allows: 6 of 6 where the list has >= 6 values, otherwise
 * the list size. Identity fields (name, kind, temperament,
 * trait, epithet, quirk, expression, energy, palette/hue,
 * seed) are pinned to their pre-upgrade baseline below and
 * must not move.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));
const Standard = require(path.join(root, "docs/assets/js/spark-seat-standard.js"));

/* Pre-upgrade identity baseline, measured from characterFor()
 * before the distinction pass stood. */
const IDENTITY = {
  shop:    { name: "Pyven",  kind: "fire",   kindName: "Fire",   temperament: "bold",    trait: "hums at low hours",     expression: "open",  energy: "even",         quirk: "remembers the birthdays of stones", epithet: "the Low-Lantern Listener" },
  library: { name: "Selan",  kind: "water",  kindName: "Water",  temperament: "gentle",  trait: "keeps good notes",      expression: "open",  energy: "even",         quirk: "leaves light in corners",           epithet: "the Long-Echo Witness" },
  game:    { name: "Vem",    kind: "shadow", kindName: "Shadow", temperament: "quiet",   trait: "likes high shelves",    expression: "merry", energy: "slow-burning", quirk: "warms cold hands",                  epithet: "the First-Rain Mender" },
  lost:    { name: "Zeanel", kind: "air",    kindName: "Air",    temperament: "curious", trait: "collects small stones", expression: "calm",  energy: "even",         quirk: "follows the keeper's shadow",       epithet: "the Star Witness" },
  moon:    { name: "Rolior", kind: "earth",  kindName: "Earth",  temperament: "steady",  trait: "keeps good notes",      expression: "merry", energy: "quick",        quirk: "leaves light in corners",           epithet: "the Ember Listener" },
  rest:    { name: "Eliri",  kind: "light",  kindName: "Light",  temperament: "bright",  trait: "counts the moons",      expression: "merry", energy: "slow-burning", quirk: "guards the doorway kindly",         epithet: "the Ember Kindler" }
};

const FIELDS = [
  { id: "form",           list: () => Core.FORMS,          get: (c) => c.companion.form },
  { id: "crest",          list: () => Core.CRESTS,         get: (c) => c.companion.crest },
  { id: "eye",            list: () => Core.EYES,           get: (c) => c.companion.eye },
  { id: "markings.style", list: () => Core.MARKINGS,       get: (c) => c.companion.markings.style },
  { id: "details.pattern", list: () => Core.PATTERN_STYLES, get: (c) => c.companion.details.pattern },
  { id: "details.crestStyle", list: () => Core.CREST_STYLES, get: (c) => c.companion.details.crestStyle },
  { id: "details.trail",  list: () => Core.TRAIL_STYLES,   get: (c) => c.companion.details.trail },
  { id: "shape.gait",     list: () => Core.GAITS,          get: (c) => c.companion.shape.gait },
  { id: "glowShape",      list: () => Birth.GLOW_SHAPES,   get: (c) => c.glowShape },
  { id: "stance",         list: () => Birth.STANCES,       get: (c) => c.stance },
  { id: "finish",         list: () => Birth.FINISHES,      get: (c) => c.finish }
];

function cast() {
  return Standard.SEAT_IDS.map((id) => Standard.characterFor(id, Core, Birth));
}

function rawCast() {
  return Standard.SEAT_IDS.map((id) => {
    const seed = Standard.seatDef(id).seed;
    const companion = Core.generate(seed);
    const profile = Birth.birthFor(seed, Core);
    return { companion, glowShape: profile.harmony.glowShape, stance: profile.bearing.stance, finish: profile.finish };
  });
}

function distinctCount(chars, field) {
  return new Set(chars.map((c) => field.get(c))).size;
}

test("cast uniqueness: every visible field is as distinct as its standing list allows", () => {
  const chars = cast();
  const before = rawCast();
  const lines = [];
  for (const field of FIELDS) {
    const maxPossible = Math.min(Standard.SEAT_IDS.length, field.list().length);
    const after = distinctCount(chars, field);
    lines.push(`${field.id}: ${distinctCount(before, field)} -> ${after} (max ${maxPossible})`);
    assert.equal(after, maxPossible, `${field.id} reaches its maximum distinct count`);
    for (const c of chars) {
      assert.ok(field.list().includes(field.get(c)), `${c.seat}'s ${field.id} stays inside its standing list`);
    }
  }
  console.log("distinctness (before -> after):\n" + lines.join("\n"));
  /* The two fields whose lists hold six values stand fully apart. */
  assert.equal(distinctCount(chars, FIELDS[0]), 6, "six seats, six forms");
  assert.equal(distinctCount(chars, FIELDS[5]), 6, "six seats, six crest styles");
});

test("cast uniqueness: identity fields equal the pre-upgrade baseline", () => {
  for (const c of cast()) {
    const want = IDENTITY[c.seat];
    assert.ok(want, `${c.seat} is a known seat`);
    for (const key of ["name", "kind", "kindName", "temperament", "trait", "expression", "energy", "quirk", "epithet"]) {
      assert.equal(c[key], want[key], `${c.seat}'s ${key} does not move`);
    }
    assert.equal(c.seed, Standard.seatDef(c.seat).seed, `${c.seat}'s seed does not move`);
    /* Palette and hue ride the seed alone and are never adjusted. */
    const raw = Core.generate(c.seed);
    assert.deepEqual(c.companion.palette, raw.palette, `${c.seat}'s palette does not move`);
    assert.equal(c.companion.hue, raw.hue, `${c.seat}'s hue does not move`);
    assert.equal(c.valueKey, Birth.birthFor(c.seed, Core).harmony.valueKey, `${c.seat}'s valueKey does not move`);
  }
});

test("cast uniqueness: adjusted values agree everywhere a consumer reads them", () => {
  for (const c of cast()) {
    assert.equal(c.profile.harmony.glowShape, c.glowShape, `${c.seat}: profile glowShape agrees`);
    assert.equal(c.profile.bearing.stance, c.stance, `${c.seat}: profile stance agrees`);
    assert.equal(c.profile.finish, c.finish, `${c.seat}: profile finish agrees`);
    const svg = Core.renderSVG(c.companion, { stage: 0, birth: c.profile });
    assert.ok(svg.includes(`data-spark-form="${c.companion.form}"`), `${c.seat}: drawn form agrees`);
    assert.ok(svg.includes(`data-spark-gait="${c.companion.shape.gait}"`), `${c.seat}: drawn gait agrees`);
    assert.ok(svg.includes(`data-spark-glowshape="${c.glowShape}"`), `${c.seat}: drawn glow shape agrees`);
    assert.ok(svg.includes(`data-spark-stance="${c.stance}"`), `${c.seat}: drawn stance agrees`);
    assert.ok(svg.includes(`data-spark-finish="${c.finish}"`), `${c.seat}: drawn finish agrees`);
  }
});

test("cast uniqueness: the pass never mutates the core's own derivation", () => {
  const before = rawCast().map((c) => JSON.stringify(c.companion));
  cast();
  const after = rawCast().map((c) => JSON.stringify(c.companion));
  assert.deepEqual(after, before, "generate() still grows the raw seed-born companions");
});

test("cast uniqueness: deterministic — two full casts are deep-equal", () => {
  assert.deepEqual(cast(), cast());
});

test("cast uniqueness: closed roads still yield null", () => {
  assert.equal(Standard.characterFor("nowhere", Core, Birth), null);
  assert.equal(Standard.characterFor("shop", {}, Birth), null);
  assert.equal(Standard.characterFor("shop", { generate: () => null }, Birth), null);
});
