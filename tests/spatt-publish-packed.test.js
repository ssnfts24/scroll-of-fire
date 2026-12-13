"use strict";
/*
 * The packed publish road (Dec 12, 2026, v10.25; Aaron's
 * word: "Use our new language to fix this").
 *
 * The app packs the shop page in the tiny-mark packed form
 * before sending. The gate verifies the pack's stamp,
 * rebuilds the dictionary and re-derives its stamp, checks
 * the store's CRC, unpacks, and runs the standing wholeness
 * check on the UNPACKED page — the cap included. The served
 * page stays the plain page, byte for byte.
 *
 * Pinned here:
 *  - a pack made by the format's own Python road unpacks
 *    here to the exact store text (fixture of record);
 *  - this road's pack of the same text is byte for byte
 *    the Python road's pack;
 *  - pack/unpack round trips over page shapes: plain, with
 *    blank lines, with unicode, ending in a newline or not
 *    — zero mismatches;
 *  - a corrupted pack, a wrong stamp, and a truncated pack
 *    are each refused whole by the publish road, and
 *    nothing stands afterwards;
 *  - a packed publish stands, and the serve road answers
 *    the plain page byte for byte;
 *  - the cap still refuses a truly over-cap UNPACKED page
 *    that arrived packed;
 *  - the plain publish road stands unregressed beside it.
 *
 * Spark Update Gate, named: no Spark record is read for
 * change, written, or moved by these roads or these
 * tests; the fixtures are invented shops, keys, and pages.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");
const tm = await import("../netlify/functions/lib/tinymark-pack.mjs");

const KEY = "spatt-pub-fixture-key-pack";
const AT = "2026-12-12T23:30:00.000Z";
const HOUSE = { houseKeyOk: true, at: AT };
const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body><h1>Marta's Pottery</h1><p>Clay goods, made by hand.</p></body></html>";

async function claimedStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, HOUSE);
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, HOUSE);
  assert.equal(claim.json.ok, true, claim.json.words);
  return store;
}

test("a pack made by the Python road unpacks to the exact store text", () => {
  const py = new Uint8Array(fs.readFileSync(new URL("./fixtures/tinymark-python-pack.bin", import.meta.url)));
  const want = fs.readFileSync(new URL("./fixtures/tinymark-python-pack.txt", import.meta.url), "utf8");
  const un = tm.unpackStore(py);
  assert.equal(un.stamp, "aab97673");
  assert.equal(un.text, want);
});

test("this road's pack of the same text is the Python road's pack, byte for byte", () => {
  const py = new Uint8Array(fs.readFileSync(new URL("./fixtures/tinymark-python-pack.bin", import.meta.url)));
  const want = fs.readFileSync(new URL("./fixtures/tinymark-python-pack.txt", import.meta.url), "utf8");
  const js = tm.packStoreText(want);
  assert.equal(Buffer.from(js).equals(Buffer.from(py)), true);
});

test("pack and unpack round trips over page shapes, zero mismatches", () => {
  const shapes = [
    PAGE,
    PAGE + "\n",
    "<!doctype html><html><body><p>First block.</p>\n\n<p>Second block stands apart.</p></body></html>",
    "<!doctype html><html><body><p>Café — naïve, a keeper's own words, ☕ and all.</p></body></html>",
    "<!doctype html><html><body><img src=\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==\"></body></html>",
  ];
  for (const html of shapes) {
    const back = tm.unpackPublishPack(tm.packPublishPage(html));
    assert.equal(back.ok, true);
    assert.equal(back.html, html);
  }
});

test("a packed publish stands, and its page stands and serves exactly as a plain publish's does", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, htmlPacked: tm.packPublishPage(PAGE) }, { at: AT });
  assert.equal(r.json.ok, true, r.json.words);
  /* the standing page is the plain page, byte for byte */
  assert.equal(await store.getText("page:martas-pottery"), PAGE);
  /* and the serve road (which dresses a standing page in
   * the shop's frame, as it does for every publish) answers
   * for the packed publish exactly what it answers for a
   * plain one of the same page */
  const store2 = await claimedStore();
  const r2 = await core.handleSpatt(store2, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, html: PAGE }, { at: AT });
  assert.equal(r2.json.ok, true, r2.json.words);
  const served = await core.serveShop(store, "martas-pottery", { base: "" });
  const served2 = await core.serveShop(store2, "martas-pottery", { base: "" });
  assert.equal(served.status, 200);
  assert.equal(served.html, served2.html);
});

test("a corrupted pack is refused whole and nothing stands", async () => {
  const store = await claimedStore();
  const env = tm.packPublishPage(PAGE);
  const at = 200;
  const tampered = { ...env, data: env.data.slice(0, at) + (env.data[at] === "A" ? "B" : "A") + env.data.slice(at + 1) };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, htmlPacked: tampered }, { at: AT });
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "packed");
  assert.equal(await store.getText("page:martas-pottery"), null);
});

test("a wrong stamp and a truncated pack are each refused whole", async () => {
  const store = await claimedStore();
  const env = tm.packPublishPage(PAGE);
  const wrongStamp = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, htmlPacked: { ...env, stamp: "deadbeef" } }, { at: AT });
  assert.equal(wrongStamp.json.ok, false);
  assert.equal(wrongStamp.json.code, "packed");
  const truncated = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, htmlPacked: { ...env, data: env.data.slice(0, env.data.length - 400) } }, { at: AT });
  assert.equal(truncated.json.ok, false);
  assert.equal(truncated.json.code, "packed");
  assert.equal(await store.getText("page:martas-pottery"), null);
});

test("the cap still refuses a truly over-cap unpacked page that arrived packed", async () => {
  const store = await claimedStore();
  const big = "<!doctype html><html><body>" + "<p>clay</p>".repeat(240000) + "</body></html>";
  assert.ok(big.length > 2500000);
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, htmlPacked: tm.packPublishPage(big) }, { at: AT });
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "page");
  assert.equal(await store.getText("page:martas-pottery"), null);
});

test("the plain publish road stands unregressed beside the packed one", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", key: KEY, fields: CLEAN, html: PAGE }, { at: AT });
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(await store.getText("page:martas-pottery"), PAGE);
});
