"use strict";

/**
 * The packed data road (Dec 18, 2026): the site's large data
 * files also stand in packed tiny-mark form
 * (docs/assets/data-packed/<name>.tmk, struck by
 * scripts/build-packed-data.mjs), and the client
 * (docs/assets/js/packed-data.js) tries the packed road first
 * and falls back to the plain file on any refusal.
 *
 * The proofs:
 *   - every struck surface's packed store unpacks through the
 *     JS decode road and reconstructs EXACTLY the plain file's
 *     JSON value (byte-exactness: a prose field rides a stream
 *     only when it already stands in canonical form; everything
 *     else rides a data block whole);
 *   - every struck surface is smaller than its plain file, and
 *     the manifest's hashes match the standing files;
 *   - a tampered packed store is refused whole (the store's
 *     own stamp/CRC discipline), which is what sends the
 *     client to the plain road.
 */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const TinyMark = require(path.join(ROOT, "docs/assets/js/tinymark.js"));
const PackedData = require(path.join(ROOT, "docs/assets/js/packed-data.js"));

const sha = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(fs.readFileSync(
  path.join(ROOT, "docs/assets/data-packed/manifest.json"), "utf8"));

test("the packed manifest stands with the office stamp", () => {
  assert.equal(manifest.format, "site-data-tmpk-1");
  assert.ok(manifest.stamp, "a dictionary stamp is named");
  const names = Object.keys(manifest.surfaces);
  assert.ok(names.length >= 4, `at least four surfaces struck, got ${names.length}`);
});

for (const [name, entry] of Object.entries(manifest.surfaces)) {
  test(`${name}: packed reconstructs the plain file exactly, and smaller`, () => {
    const packed = fs.readFileSync(path.join(ROOT, "docs/assets/data-packed", `${name}.tmk`));
    const plain = fs.readFileSync(path.join(ROOT, "docs/assets/data", `${name}.json`));
    assert.equal(sha(packed), entry.packedSha256, "packed hash matches the manifest");
    assert.equal(sha(plain), entry.plainSha256, "plain hash matches the manifest");
    assert.equal(packed.length, entry.packed);
    assert.equal(plain.length, entry.plain);
    assert.ok(packed.length < plain.length, "the packed form earns its road");
    const store = TinyMark.decodeStore(packed);
    assert.equal(store.stamp, manifest.stamp, "the store carries the manifest stamp");
    const value = PackedData.reconstruct(store.items, name);
    assert.equal(JSON.stringify(value), JSON.stringify(JSON.parse(plain.toString("utf8"))),
      "reconstruction is the plain file's value, field for field");
  });
}

test("a tampered packed store is refused whole", () => {
  const name = Object.keys(manifest.surfaces)[0];
  const packed = fs.readFileSync(path.join(ROOT, "docs/assets/data-packed", `${name}.tmk`));
  const tampered = Buffer.from(packed);
  tampered[tampered.length - 3] = tampered[tampered.length - 3] ^ 0xff;
  assert.throws(() => TinyMark.decodeStore(tampered), "the store refuses on tamper");
});

test("the client only attempts the struck surfaces", () => {
  for (const name of Object.keys(manifest.surfaces)) {
    assert.ok(PackedData.SURFACES[name], `${name} is attempted`);
  }
  assert.ok(!PackedData.SURFACES["spark-shelves"], "the shelves are not this road's");
  assert.ok(!PackedData.SURFACES["page-registry"], "the registry is build-time ground, not this road's");
});

test("the client road: packed first, plain on any refusal", async () => {
  /* The browser road, exercised with the standing decode road
   * pre-set (the on-demand script load is the browser's part)
   * and a fetch stub standing in for the network: the packed
   * URL serves the store, or refuses, and the plain URL serves
   * the canonical file. */
  const name = "documentation-hub";
  const plainUrl = `https://example.test/assets/data/${name}.json`;
  const packedBytes = fs.readFileSync(path.join(ROOT, "docs/assets/data-packed", `${name}.tmk`));
  const plainText = fs.readFileSync(path.join(ROOT, "docs/assets/data", `${name}.json`), "utf8");
  const realFetch = globalThis.fetch;
  globalThis.window = globalThis;
  globalThis.TinyMark = TinyMark;
  try {
    globalThis.fetch = async (url) => {
      if (String(url).endsWith(".tmk")) {
        return new Response(packedBytes, { status: 200 });
      }
      return new Response(plainText, { status: 200 });
    };
    const viaPacked = await PackedData.fetch(plainUrl);
    assert.ok(viaPacked.ok);
    assert.equal(JSON.stringify(await viaPacked.json()), JSON.stringify(JSON.parse(plainText)),
      "the packed road returns the plain file's value");

    globalThis.fetch = async (url) => {
      if (String(url).endsWith(".tmk")) return new Response("no", { status: 404 });
      return new Response(plainText, { status: 200 });
    };
    const viaFallback = await PackedData.fetch(plainUrl);
    assert.ok(viaFallback.ok);
    assert.equal(JSON.stringify(await viaFallback.json()), JSON.stringify(JSON.parse(plainText)),
      "a refused packed road falls back to the plain file, whole");
  } finally {
    globalThis.fetch = realFetch;
    delete globalThis.window;
    delete globalThis.TinyMark;
  }
});
