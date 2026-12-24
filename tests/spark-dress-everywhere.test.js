"use strict";

/**
 * The dress, the same everywhere (the Living Site strike,
 * Dec 23, 2026).
 *
 * Aaron's phone, Dec 23, 09:02: Luor's dress is not the same
 * everywhere, and does not show everything attached on every
 * page. PR #632 wired the dress onto the surfaces it touched;
 * the strike's audit found eight further drawings of the
 * keeper's own Spark that handed the figure NO dress at all.
 * Each now derives the dress by the core's one gate
 * (SparkCompanion.dressFor — the same derivation the wired
 * surfaces use, proven behaviourally in spark-dress.test.js)
 * from the Whole Record the surface itself reads:
 *
 *   - the Sphere's orbit art and talk art (sphere-spark.js),
 *     by dressFromStored: the stored record parsed whole,
 *     the gate refusing any record that is not the figure's
 *     own;
 *   - the Hearth centre's true-face portrait
 *     (sphere-hearth-centre.js), from the seal-checked whole
 *     the centre itself parsed — the gate's seed rule keeps
 *     the sample cast undressed, as they were;
 *   - the passport door's preview (spark-passport.js) and
 *     the app bridge's preview (spark-app-bridge.js): a
 *     passport alone carries identity only, so the preview
 *     dresses from the stored record only when the gate
 *     matches it to the passport's own seed;
 *   - the field walk's standing figure (visual-field-walk.js)
 *     and the film watch (spark-living.js), from the record
 *     each already holds;
 *   - the card album's likeness (codex-card-album.js) and
 *     the match table's witness (codex-card-match.js), from
 *     the whole each already reads.
 *
 * These pins hold the wiring in place, in the words the
 * files themselves use; the derivation is one, and it is
 * the core's.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("the Sphere's orbit and talk art dress from the stored record", () => {
  const src = read("docs/assets/js/sphere-spark.js");
  assert.match(src, /function dressFromStored\(record\)/);
  assert.match(src, /Core\.dressFor\(\{ whole, seed: record \? record\.seed : null \}\)/);
  assert.equal((src.match(/dress: dressFromStored\(record\)/g) || []).length, 2,
    "both the orbit art and the talk art carry the dress");
});

test("the Hearth centre's true face dresses from the whole it parsed", () => {
  const src = read("docs/assets/js/sphere-hearth-centre.js");
  assert.match(src, /dress = Core\.dressFor\(\{ whole: state\.wholeRecord, seed: companion\.seed \}\)/);
  assert.match(src, /Core\.renderSVG\(companion, \{ stage: stage \|\| 0, wrap: 0, birth, dress \}\)/);
});

test("the centre's goods catalogue rides the packed road", () => {
  const src = read("docs/assets/js/sphere-hearth-centre.js");
  assert.match(src, /loadScript\(root, "assets\/js\/packed-data\.js", "packed-data"\)/);
  assert.match(src, /root\.CodexPackedData\.fetch\("assets\/data\/spark-goods\.json"\)/);
});

test("the passport and bridge previews dress only from a matching stored record", () => {
  for (const rel of ["docs/assets/js/spark-passport.js", "docs/assets/js/spark-app-bridge.js"]) {
    const src = read(rel);
    assert.match(src, /previewDress = Core\.dressFor\(\{ whole, seed: parsed\.seed \}\)/, rel);
    assert.match(src, /dress: previewDress/, rel);
  }
});

test("the field walk and the film watch dress the figure they draw", () => {
  const walk = read("docs/assets/js/visual-field-walk.js");
  assert.match(walk, /figDress = Core\.dressFor\(\{ whole, seed: record\.seed \}\)/);
  assert.match(walk, /dress: figDress,/);
  const living = read("docs/assets/js/spark-living.js");
  assert.match(living, /dress = Core\.dressFor\(\{ whole, seed: record\.seed \}\)/);
});

test("the card album and the match table dress their likenesses", () => {
  const album = read("docs/assets/js/codex-card-album.js");
  assert.match(album, /window\.SparkCompanion\.dressFor\(\{ whole: whole, seed: record\.seed \}\)/);
  assert.match(album, /if \(dr\) opts\.dress = dr;/);
  const match = read("docs/assets/js/codex-card-match.js");
  assert.match(match, /window\.SparkCompanion\.dressFor\(\{ whole: typeof whole !== "undefined" \? whole : null, seed: companionRecord\.seed \}\)/);
});

/* The One Massive Update's website strike (Dec 24, 2026)
 * closed the audit's last two bare drawings of the keeper's
 * own Spark: the goods shelf's stage figure, whose own
 * comment claimed the dressed look while handing the figure
 * no dress, and the intro at the door — one of the flat,
 * bare surfaces the dress kit's site entry named. Both now
 * derive by the same one gate, from the whole each already
 * reads. Every other renderSVG drawing of record was
 * re-audited for this strike: the remaining dress-less
 * drawings are other Sparks (the school ten, the teachers,
 * the sample cast, companions' own Sparks, the Birthday
 * host) or a Spark with no record yet (the meeting's ember
 * and encounter) — the gate has nothing of the keeper's to
 * derive there, and they stand as they were. */
test("the goods stage and the intro at the door dress the keeper's figure", () => {
  const goods = read("docs/assets/js/spark-goods.js");
  assert.match(goods, /if \(Core\.dressFor\) dress = Core\.dressFor\(\{ whole: whole, seed: keeper\.record\.seed \}\)/);
  assert.match(goods, /birth: birthOf\(keeper\.companion\), dress: dress/);
  const intro = read("docs/assets/js/spark-intro.js");
  assert.match(intro, /function storedDress\(record\)/);
  assert.match(intro, /return Core\.dressFor\(\{ whole, seed: record \? record\.seed : null \}\)/);
  assert.match(intro, /dress: storedDress\(record\),/);
});

test("the story's widest reader rides the packed road", () => {
  const src = read("docs/assets/js/story-layer.js");
  assert.match(src, /function packedFetch\(url\)/);
  assert.match(src, /const response = await packedFetch\(storyUrl\(\)\);/);
});

test("the farm and story datasets stand in the packed store, or are named plain", () => {
  const gen = read("scripts/build-packed-data.mjs");
  assert.match(gen, /\{"name": "farm-garden-teaching", "dict": "guides"\}/);
  assert.match(gen, /\{"name": "farm-western-wa", "list": "locations"\}/);
  assert.match(gen, /\{"name": "codex-story", "list": "chapters"\}/);
  const client = read("docs/assets/js/packed-data.js");
  assert.match(client, /"farm-garden-teaching": 1/);
  assert.match(client, /"codex-story": 1/);
  const manifest = JSON.parse(read("docs/assets/data-packed/manifest.json"));
  for (const name of ["farm-garden-teaching", "codex-story"]) {
    const s = manifest.surfaces[name];
    assert.ok(s, `${name} is struck in the packed store`);
    assert.ok(s.packed < s.plain, `${name} packed (${s.packed}) beats plain (${s.plain})`);
  }
  /* farm-western-wa measured the other way — its packed
   * store (69,149 B) does not beat its plain file
   * (64,960 B) — so the machinery names it plainOnly and
   * it rides plain: the measured-loss exception, recorded
   * with its numbers, exactly as the packing law provides. */
  const plain = (manifest.plainOnly || []).find((s) => s.name === "farm-western-wa");
  assert.ok(plain, "farm-western-wa is named plainOnly with its measured numbers");
  assert.ok(plain.packed > plain.plain);
});
