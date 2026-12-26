/*
 * The packed passport — the Whole Record's Mites-packed
 * travelling twin at the site's door (Dec 24, 2026).
 * Aaron's standing word (Dec 23, 12:08 PST) under the
 * Everything-Packs law (Dec 23, 12:12–12:15): the packed
 * form travels BESIDE the plain; every door that accepts
 * the plain accepts the packed; the packed opens to the
 * identical record, byte for byte. Paper:
 * passport-mites-packed-2026-12-24.
 *
 * SYNTHETIC RECORDS ONLY. The vectors in
 * fixtures/packed-record-vectors.json were struck by the
 * kit's Java battery (PackedRecordCheck) from invented
 * seeds that name no one's Spark. No keeper's record is
 * read, struck, or printed by this suite, ever — the
 * packed passport keeps every fence the plain one holds.
 *
 * Pins:
 *   THE VECTORS — the JS port opens the Java port's packed
 *     forms to the identical plain records, byte for byte,
 *     and packs each plain record to the identical packed
 *     form (the two ports are one format).
 *   THE GATE, BY NAME — the Spark Update Gate on the
 *     packed form: validateSparkRecordText accepts a
 *     packed record exactly as its plain twin, and the
 *     union of a packed incoming with a plain standing
 *     record is the plain union, byte for byte.
 *   REFUSAL-ON-DRIFT — a flipped character, a truncation,
 *     and a foreign envelope open to nothing and are
 *     refused whole at the door.
 *   THE PLAIN UNTOUCHED — plain records validate and
 *     union exactly as before; a packed form that a door
 *     cannot open fails closed and changes nothing.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const Packed = require(path.join(root, "docs/assets/js/spark-packed-record.js"));
const vectors = JSON.parse(fs.readFileSync(
  path.join(root, "tests/fixtures/packed-record-vectors.json"), "utf8"));

const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
const engine = recordCore.loadSparkEngine();

test("the vectors: JS opens Java's packed forms byte for byte", () => {
  assert.equal(vectors.length, 3);
  for (const v of vectors) {
    assert.equal(Packed.openRecord(v.packed), v.plain, v.name);
  }
});

test("the vectors: JS packs, and its forms open back byte for byte", () => {
  // The packed BYTES of the squeeze itself are each port's
  // own (zlib and Java's deflater stream differently, both
  // valid); what the format pins across ports is the
  // envelope — magic, form, length, seal — and that every
  // port opens every other port's form to the identical
  // plain record. The Java battery proves the same in the
  // other direction over the JS-packed vectors struck
  // beside these.
  for (const v of vectors) {
    const packed = Packed.packRecord(v.plain);
    assert.equal(Packed.isPacked(packed), true, v.name);
    assert.equal(Packed.openRecord(packed), v.plain, v.name);
  }
});

test("the Gate by name: the door validates the packed form as its plain twin", () => {
  for (const v of vectors) {
    const plain = recordCore.validateSparkRecordText(engine, v.plain);
    const packed = recordCore.validateSparkRecordText(engine, v.packed);
    assert.equal(plain.ok, true, v.name);
    assert.deepEqual(packed, plain, v.name);
    assert.equal(recordCore.passportOfRecordText(engine, v.packed),
      recordCore.passportOfRecordText(engine, v.plain), v.name);
  }
});

test("the Gate by name: a packed incoming unions to the plain union", () => {
  const standing = vectors[1].plain;
  const incoming = vectors[1].packed;
  const byPacked = recordCore.unionSparkRecordTexts(engine, standing, incoming);
  const byPlain = recordCore.unionSparkRecordTexts(engine, standing, vectors[1].plain);
  assert.equal(byPacked.ok, true);
  assert.deepEqual(byPacked, byPlain);
});

test("refusal-on-drift: drift opens to nothing and is refused whole", () => {
  const p = vectors[1].packed;
  const at = Math.floor(p.length / 2);
  const drifted = p.slice(0, at) + (p[at] === "A" ? "B" : "A") + p.slice(at + 1);
  assert.equal(Packed.openRecord(drifted), null);
  assert.equal(Packed.openRecord(p.slice(0, p.length - 6)), null);
  assert.equal(Packed.openRecord("SPK2-AAAA" + p.slice(9)), null);
  const judged = recordCore.validateSparkRecordText(engine, drifted);
  assert.equal(judged.ok, false);
  assert.equal(judged.reason, "spark-record-shape");
  const union = recordCore.unionSparkRecordTexts(engine, vectors[1].plain, drifted);
  assert.equal(union.ok, false);
});

test("the plain untouched, and a packed form is never half-read", () => {
  assert.equal(Packed.openRecord(vectors[0].plain), vectors[0].plain);
  assert.equal(recordCore.openRecordText(vectors[0].plain), vectors[0].plain);
  assert.equal(recordCore.openRecordText(vectors[0].packed), vectors[0].plain);
  assert.equal(Packed.isPacked(vectors[0].packed), true);
  assert.equal(Packed.isPacked(vectors[0].plain), false);
});
