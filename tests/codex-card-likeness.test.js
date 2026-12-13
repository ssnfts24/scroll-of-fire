"use strict";

/*
 * The likeness pass (§10 of card-game-mechanics-best-2026-12-01,
 * Dec 1, 2026 — Aaron: "a likeness pass on the first cards you
 * get that's unique to the spark").
 *
 * These tests pin the pass's promises:
 *   - the likeness is the keeper's own Spark drawn by the site's
 *     renderer widened by its birth profile: the same seed draws
 *     the same face on every call, a different seed draws a
 *     visibly different one, and the birth profile is truly in
 *     the drawing (its stance and glow shape ride on the svg);
 *   - the seat is the album's first cards only: the First Card at
 *     full seat, and the first card found in each family in the
 *     corner — wired through the collection's own find order;
 *   - the pass is read-only: the album's store calls are exactly
 *     the standing reader set plus the one standing pin the album
 *     has always made; the likeness adds no write;
 *   - no Spark, no likeness: the drawn orb face remains the
 *     fallback in the source, and the likeness element is built
 *     only from a drawn companion.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const repoRoot = path.resolve(__dirname, "..");
const Core = require(path.join(repoRoot, "docs/assets/js/spark-companion.js"));
const Birth = require(path.join(repoRoot, "docs/assets/js/spark-birth.js"));

function read(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

// The sample keeper of the card-show renders (NOTE.md): Noanth,
// Moon 5 · Living Word, Pattern Day 152, Light kind.
const SAMPLE_SEED = "spark1-5-152-5-show2026";
const OTHER_SEED = "spark1-8-217-1-iuebk69z"; // Selor's seed — a real, different Spark

function likeness(seed) {
  const comp = Core.generate(seed);
  return Core.renderSVG(comp, { birth: Birth.birthFor(seed, Core) });
}

test("likeness: the same seed draws the same face, every call", () => {
  assert.equal(likeness(SAMPLE_SEED), likeness(SAMPLE_SEED));
  const comp = Core.generate(SAMPLE_SEED);
  assert.equal(comp.name, "Noanth", "the sample keeper of the renders");
});

test("likeness: a different seed draws a visibly different Spark", () => {
  assert.notEqual(likeness(SAMPLE_SEED), likeness(OTHER_SEED));
  const a = Birth.birthFor(SAMPLE_SEED, Core);
  const b = Birth.birthFor(OTHER_SEED, Core);
  assert.notDeepEqual(
    [a.bearing.stance, a.harmony.glowShape, a.harmony.accent2],
    [b.bearing.stance, b.harmony.glowShape, b.harmony.accent2],
    "the birth profiles themselves differ");
});

test("likeness: the birth profile is truly in the drawing", () => {
  const comp = Core.generate(SAMPLE_SEED);
  const widened = Core.renderSVG(comp, { birth: Birth.birthFor(SAMPLE_SEED, Core) });
  assert.match(widened, /data-spark-stance=/, "the stance rides on the drawing");
  assert.match(widened, /data-spark-glowshape=/, "the glow shape rides on the drawing");
  assert.notEqual(widened, Core.renderSVG(comp), "the widened face is not the unwidened face");
});

test("likeness: the album seats it on the first cards only, from the record's own order", () => {
  const album = read("docs/assets/js/codex-card-album.js");
  assert.match(album, /firstFoundBySet\[card\.set\] === card\.id/, "family cards: the first found in the set, no other");
  assert.match(album, /tcard__likeness--corner/, "the family seat is the corner");
  assert.match(album, /tcard__likeness--centre/, "the First Card's seat is the centre");
  assert.match(album, /SparkBirth\.birthFor\(seed/, "the birth profile derives from the seed");
  /* Re-pinned Dec 13, 2026, in the open: the old pin held the
   * likeness to a bare birth-only drawing — the still portrait
   * Aaron photographed and named as the defect. The likeness
   * now draws through livingOpts: the same seed and birth
   * profile, plus the keeper record's own stage, reveals and
   * wrap where the record stands, and the holder carries the
   * living motion. The birth profile still rides, as below. */
  assert.match(album, /renderSVG\(comp, livingOpts\(comp, brth, record\)\)/, "the likeness is the renderer drawing with the living options");
  assert.match(album, /stageOf\(record, comp\)/, "the record's own stage rides on the likeness");
  assert.match(album, /wrapFor\(record\)/, "the record's flame wrap rides on the likeness");
  assert.match(album, /tcard__likeness-art is-living/, "the likeness holder carries the living motion");
  const cardsCss = read("docs/assets/css/codex-cards.css");
  assert.match(cardsCss, /tcard-likeness-breathe/, "the likeness breathes in its seat");
  assert.match(cardsCss, /prefers-reduced-motion: reduce\) \{\n  \.tcard__likeness-art\.is-living svg \{ animation: none; \}/, "reduced motion rests the likeness");
  assert.match(album, /Cards\.firstCardArtSVG\(fc\)/, "the drawn orb face stands as the fallback");
  const page = read("docs/card-album.html");
  assert.match(page, /spark-birth\.js/, "the album page loads the birth module");
});

test("likeness: the pass writes nothing — the album's store calls are the standing set", () => {
  const album = read("docs/assets/js/codex-card-album.js");
  const calls = [...album.matchAll(/store\.([a-zA-Z]+)\(/g)].map((m) => m[1]);
  const unique = [...new Set(calls)].sort();
  assert.deepEqual(unique, ["copiesFor", "copyFor", "heldCopies", "pinFirstSeed", "pinnedFirstSeed", "tombstones"],
    "readers plus the one standing pin; the likeness added no write");
});
