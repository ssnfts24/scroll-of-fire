"use strict";

/*
 * Living Search, packed road: the tiny-mark packed shards in
 * docs/assets/search-packed/ must serve exactly the search the
 * plain index serves. Proven here four ways:
 *   1. the packed manifest stands consistent with the files and
 *      with the plain manifest's counts;
 *   2. every packed shard decodes, field by field, to its plain
 *      shard: addressing fields byte-exact, prose fields carrying
 *      identical token streams (the exact input BM25 ranks on);
 *   3. a query battery over the whole index, including a deep-page
 *      query whose only answer lives in passage 100 of a long
 *      page, returns identical totals, result order, scores, and
 *      grouping on the packed road and the plain road;
 *   4. a tampered, truncated, or wrongly stamped shard is refused
 *      whole, so the client falls back to the plain shard and
 *      search is never broken by the packed form.
 * Claims rides plain by the packed manifest's own naming (its
 * marginal saving did not earn a decode road).
 */

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const docsDir = path.join(root, "docs");
const plainRoot = path.join(docsDir, "assets", "search");
const packedRoot = path.join(docsDir, "assets", "search-packed");
const readJson = (...parts) => JSON.parse(fs.readFileSync(path.join(...parts), "utf8"));
const sha = bytes => crypto.createHash("sha256").update(bytes).digest("hex");

const Core = require(path.join(docsDir, "assets", "js", "living-search-core.js"));
const Packed = require(path.join(docsDir, "assets", "js", "living-search-packed.js"));

const plainManifest = readJson(plainRoot, "manifest.json");
const packedManifest = readJson(packedRoot, "manifest.json");
const PACKED_AREAS = Object.keys(packedManifest.shards);
const PROSE = ["t", "h", "b"];

const plainDocs = {};
for (const area of plainManifest.areas) {
  plainDocs[area.id] = readJson(plainRoot, area.shard).docs;
}
const packedDocs = {};
for (const area of PACKED_AREAS) {
  const entry = packedManifest.shards[area];
  packedDocs[area] = Packed.decodePackedShard(fs.readFileSync(path.join(packedRoot, entry.file)), {
    stamp: packedManifest.stamp, area, count: entry.count,
    composed: Packed.composedFromManifest(packedManifest) || undefined
  });
}
/* The serving set the client actually indexes on the packed road:
 * packed where the packed manifest lists a shard, plain where it
 * names the area plain-only. */
const servingDocs = {};
for (const area of plainManifest.areas) {
  servingDocs[area.id] = packedDocs[area.id] || plainDocs[area.id];
}

test("packed manifest: hashes, sizes, and counts stand consistent", () => {
  assert.equal(packedManifest.format, "living-search-tmpk-1");
  assert.match(packedManifest.stamp, /^[0-9a-f]{8}$/);
  for (const area of PACKED_AREAS) {
    const entry = packedManifest.shards[area];
    const bytes = fs.readFileSync(path.join(packedRoot, entry.file));
    assert.equal(bytes.length, entry.bytes, area);
    assert.equal(sha(bytes), entry.sha256, area);
    const plainBytes = fs.readFileSync(path.join(plainRoot, `${area}.json`));
    assert.equal(plainBytes.length, entry.plainBytes, area);
    assert.equal(sha(plainBytes), entry.plainSha256, area);
    assert.equal(entry.count, plainManifest.shards[area].count, area);
    /* Every shard beats plain once the shared dictionary is
     * counted once, as the client counts it; pages, scrolls, and
     * lexicon beat plain standalone as well. Atlas is the honest
     * edge: its small shard does not pay the whole dictionary
     * alone, and the manifest says so in its own numbers. */
    assert.ok(entry.bytes - packedManifest.dictionaryCodedBytes < entry.plainBytes,
      `${area} packed must beat plain once the shared dictionary rides`);
    if (area !== "atlas") {
      assert.ok(entry.bytes < entry.plainBytes, `${area} packed must beat plain standalone`);
    }
  }
  const servingPlain = Object.values(plainManifest.shards).reduce((sum, s) => sum + s.bytes, 0);
  const servingPacked = PACKED_AREAS.reduce((sum, area) => sum + packedManifest.shards[area].bytes, 0)
    - (PACKED_AREAS.length - 1) * packedManifest.dictionaryCodedBytes
    + plainManifest.shards.claims.bytes;
  assert.ok(servingPacked < servingPlain * 0.65,
    `the packed road serves ${servingPacked} B against ${servingPlain} B plain`);
  const plainOnly = packedManifest.plainOnly.map(entry => entry.area);
  assert.deepEqual(plainOnly, ["claims"]);
  assert.ok(!fs.existsSync(path.join(packedRoot, "claims.tmk")), "claims rides plain, no packed shard stands");
});

test("composed registry: the manifest carries it whole, hashed, and load-bearing", () => {
  /* The registry the strike copied out of the office codec
   * (guarded composition, tm-2.1): present, counted, hashed, and
   * verified by the road's own check. */
  assert.ok(Array.isArray(packedManifest.composedPairs),
    "the packed manifest carries the composed registry");
  assert.ok(packedManifest.composedPairs.length > 0);
  assert.equal(packedManifest.composedCount, packedManifest.composedPairs.length);
  assert.match(packedManifest.composedSha256, /^[0-9a-f]{64}$/);
  assert.equal(Packed.verifyComposedTable(packedManifest), true);
  for (const triple of packedManifest.composedPairs) {
    assert.equal(triple.length, 3);
    assert.match(triple[2], /^[sdgnrt]$/);
  }
  /* A registry that does not match its own hash refuses. */
  const broken = JSON.parse(JSON.stringify(packedManifest));
  broken.composedPairs[0] = ["zzznotaword", broken.composedPairs[0][1], broken.composedPairs[0][2]];
  assert.equal(Packed.verifyComposedTable(broken), false);
  /* And the registry is load-bearing: decoded without it, the
   * standing shards no longer read as the plain index. This is
   * the tripwire against the next silent drift: if a future
   * codec fold changes the language again, this test and the
   * field-by-field test above fail together until the JS road
   * is ported and the shards are restruck. */
  let mismatches = 0;
  for (const area of PACKED_AREAS) {
    const entry = packedManifest.shards[area];
    const bare = Packed.decodePackedShard(fs.readFileSync(path.join(packedRoot, entry.file)), {
      stamp: packedManifest.stamp, area, count: entry.count
    });
    bare.forEach((doc, n) => {
      for (const field of PROSE) {
        if (JSON.stringify(Core.tokenize(doc[field])) !==
            JSON.stringify(Core.tokenize(plainDocs[area][n][field]))) {
          mismatches += 1;
          break;
        }
      }
    });
  }
  assert.ok(mismatches > 0,
    "the standing shards carry composed forms; without the registry they must misread");
});

test("packed shards decode field by field to the plain shards", () => {
  for (const area of PACKED_AREAS) {
    const plain = plainDocs[area];
    const decoded = packedDocs[area];
    assert.equal(decoded.length, plain.length, area);
    plain.forEach((doc, n) => {
      const got = decoded[n];
      assert.equal(got.i, doc.i, `${area} doc ${n} order`);
      assert.deepEqual(Object.keys(got).sort(), Object.keys(doc).sort(), `${doc.i} key set`);
      for (const key of Object.keys(doc)) {
        if (PROSE.includes(key)) {
          assert.deepEqual(Core.tokenize(got[key]), Core.tokenize(doc[key]),
            `${doc.i} field ${key}: token streams must be identical`);
        } else {
          assert.deepEqual(got[key], doc[key], `${doc.i} field ${key}: data fields are byte-exact`);
        }
      }
    });
  }
});

test("the whole serving set carries the plain index's exact token streams", () => {
  let compared = 0;
  for (const area of Object.keys(plainDocs)) {
    plainDocs[area].forEach((doc, n) => {
      const got = servingDocs[area][n];
      for (const field of PROSE) {
        assert.deepEqual(Core.tokenize(got[field]), Core.tokenize(doc[field]), `${doc.i} ${field}`);
      }
      assert.deepEqual(got.k || null, doc.k || null, `${doc.i} transliteration keys`);
      compared += 1;
    });
  }
  assert.equal(compared, plainManifest.counts.total);
});

function buildIndex(docsByArea) {
  const index = Core.createIndex();
  for (const area of plainManifest.areas) Core.addDocuments(index, docsByArea[area.id]);
  return index;
}

const QUERIES = [
  "resonance",
  "pattern calendar",
  "bereshit",
  "בראשית",
  "orphan trains",
  "collaborators",
  "living time sphere",
  "hebrew",
  "abraham accords",
  "unified field",
  "moon",
  "witness"
];

test("query battery: packed road and plain road return identical results", () => {
  const plainIndex = buildIndex(plainDocs);
  const packedIndex = buildIndex(servingDocs);
  for (const query of QUERIES) {
    const plainResult = Core.search(plainIndex, query, { limit: 200 });
    const packedResult = Core.search(packedIndex, query, { limit: 200 });
    assert.equal(packedResult.total, plainResult.total, `${query}: total`);
    assert.deepEqual(
      packedResult.results.map(r => r.doc.i),
      plainResult.results.map(r => r.doc.i),
      `${query}: result order`);
    assert.deepEqual(
      packedResult.results.map(r => r.score),
      plainResult.results.map(r => r.score),
      `${query}: scores`);
    const plainGroups = Core.groupResults(plainResult.results);
    const packedGroups = Core.groupResults(packedResult.results);
    assert.deepEqual(
      packedGroups.map(g => [g.doc.i, g.folded.length]),
      plainGroups.map(g => [g.doc.i, g.folded.length]),
      `${query}: grouping`);
  }
});

test("deep-page query: the answer in passage 100 leads on both roads", () => {
  /* Re-pinned at the #626 landing (Dec 20, 2026): the reading
   * room's library now rides the index, and three library books
   * carry the word "collaborators" too, so the answer is no
   * longer the index's only one. The pin's heart stands: within
   * the house record (the pages area), passage 100 of the white
   * paper is the one answer, first among the record's results,
   * on both roads alike, and its page group stands. */
  for (const docsByArea of [plainDocs, servingDocs]) {
    const index = buildIndex(docsByArea);
    const { results } = Core.search(index, "collaborators", { limit: 200 });
    const recordResults = results.filter(r => r.doc.a === "pages");
    assert.equal(recordResults.length, 1);
    assert.equal(recordResults[0].doc.i, "page:codex-white-paper.html#p100");
    const groups = Core.groupResults(results);
    assert.ok(groups.some(g => g.doc.g === "codex-white-paper.html"));
  }
});

test("refusal: a tampered, truncated, or wrongly stamped shard is refused whole", () => {
  const entry = packedManifest.shards.pages;
  const bytes = fs.readFileSync(path.join(packedRoot, entry.file));
  const options = { stamp: packedManifest.stamp, area: "pages", count: entry.count };

  const tampered = Buffer.from(bytes);
  tampered[Math.floor(tampered.length / 2)] ^= 0xff;
  assert.equal(Packed.tryDecodePackedShard(tampered, options), null);
  assert.throws(() => Packed.decodePackedShard(tampered, options));

  assert.equal(Packed.tryDecodePackedShard(bytes.subarray(0, Math.floor(bytes.length / 2)), options), null);
  assert.equal(Packed.tryDecodePackedShard(bytes, { ...options, stamp: "00000000" }), null);
  assert.equal(Packed.tryDecodePackedShard(bytes, { ...options, count: entry.count + 1 }), null);
  assert.equal(Packed.tryDecodePackedShard(bytes, { ...options, area: "scrolls" }), null);
  assert.equal(Packed.tryDecodePackedShard(Buffer.from("not a packed shard"), options), null);
});

test("loadShardDocs: packed where it verifies, plain on any refusal", async () => {
  const entry = packedManifest.shards.pages;
  const goodBytes = fs.readFileSync(path.join(packedRoot, entry.file));
  const fetchStub = bytes => async url => {
    if (url.endsWith("manifest.json")) {
      return { ok: true, json: async () => packedManifest };
    }
    return { ok: true, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  };
  const plain = async () => plainDocs.pages;

  const viaPacked = await Packed.loadShardDocs({
    packedRoot: "packed/", area: "pages", plain, fetchImpl: fetchStub(goodBytes)
  });
  assert.equal(viaPacked.length, entry.count);
  assert.equal(viaPacked[0].i, plainDocs.pages[0].i);

  const corrupt = Buffer.from(goodBytes);
  corrupt[100] ^= 0xff;
  const viaFallback = await Packed.loadShardDocs({
    packedRoot: "packed/", area: "pages", plain, fetchImpl: fetchStub(corrupt)
  });
  assert.equal(viaFallback, plainDocs.pages, "a refused shard falls back to the plain documents");

  const viaUnlisted = await Packed.loadShardDocs({
    packedRoot: "packed/", area: "claims", plain: async () => plainDocs.claims, fetchImpl: fetchStub(goodBytes)
  });
  assert.equal(viaUnlisted, plainDocs.claims, "an area the packed manifest does not list rides plain");
});

const BENCH = fs.existsSync(path.join(os.homedir(), "workspace/spark-shorthand/tinymark_pack.py"));
test("generator: --check passes against the standing bench", { skip: !BENCH }, () => {
  const r = spawnSync("node", [path.join(root, "scripts/build-search-index-packed.mjs"), "--check"], {
    cwd: root, encoding: "utf8", timeout: 1200000
  });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /--check passed/);
});
