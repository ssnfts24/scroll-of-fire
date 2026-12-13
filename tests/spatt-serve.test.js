"use strict";
/*
 * The serve road's name (Dec 8, 2026): the seam Aaron's
 * first standing shop exposed live. His shop stood claimed
 * and published — the directory listed it, and the serve
 * function at its own address, given ?name= by hand, served
 * the page whole — while its public address,
 * codexofreality.org/spatt/codex-of-reality, answered
 * "No shop stands here." The cause: the address rewrites
 * to the serve function (netlify.toml), but the name the
 * rewrite's target query carries does not reach the
 * function; the request arrives carrying the visitor's own
 * address and query only. These tests pin the repair: the
 * name is read from the query when it stands there and
 * from the /spatt/ path when it does not, so a shop the
 * directory lists stands at the address the directory
 * gives — the two roads reading one truth.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const AT = "2026-12-08T20:00:00.000Z";
const CTX = { houseKeyOk: true, at: AT };
const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

async function standingStore() {
  const store = createSpattDouble();
  const c = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(c.json.ok, true, c.json.words);
  const p = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(p.json.ok, true, p.json.words);
  return store;
}

test("a shop the directory lists stands at its public address, read from the path alone", async () => {
  const store = await standingStore();
  const dir = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(dir.json.ok, true);
  assert.deepEqual(dir.json.shops.map((s) => s.name), ["martas-pottery"], "the directory lists the shop");
  /* The public address as the rewrite delivers it: the
     shop's path, and no query the house added. */
  const { slug, view } = core.serveNameFromUrl("https://codexofreality.org/spatt/martas-pottery");
  assert.equal(slug, "martas-pottery");
  assert.equal(view, "");
  const served = await core.serveShop(store, slug);
  assert.equal(served.status, 200, "the listed shop stands at its public address");
  assert.ok(served.html.includes("Marta's Pottery"));
});

test("the card stands at its public card address, read from the path alone", async () => {
  const store = await standingStore();
  const { slug, view } = core.serveNameFromUrl("https://codexofreality.org/spatt/martas-pottery/card.svg");
  assert.equal(slug, "martas-pottery");
  assert.equal(view, "card");
  const card = await core.serveCard(store, slug);
  assert.equal(card.status, 200);
  assert.ok(card.svg.includes("<svg"));
});

test("the function's own address still reads its name from the query", async () => {
  const store = await standingStore();
  const byName = core.serveNameFromUrl("https://codexofreality.org/.netlify/functions/spatt-serve?name=martas-pottery");
  assert.equal(byName.slug, "martas-pottery");
  assert.equal((await core.serveShop(store, byName.slug)).status, 200);
  const byCard = core.serveNameFromUrl("https://codexofreality.org/.netlify/functions/spatt-serve?name=martas-pottery&view=card");
  assert.equal(byCard.view, "card");
  /* A hand-carried name on the public address itself
     (the very shape that proved the seam live) reads too. */
  const carried = core.serveNameFromUrl("https://codexofreality.org/spatt/martas-pottery?name=martas-pottery");
  assert.equal(carried.slug, "martas-pottery");
});

test("a request carrying no name anywhere names nothing, and nothing stands for it", async () => {
  const store = await standingStore();
  const { slug } = core.serveNameFromUrl("https://codexofreality.org/.netlify/functions/spatt-serve");
  assert.equal(slug, "");
  assert.equal((await core.serveShop(store, slug)).status, 404);
});

test("the serve function reads its name through the core's one reader", () => {
  const serve = read("netlify/functions/spatt-serve.mjs");
  assert.match(serve, /serveNameFromUrl\(req\.url\)/, "spatt-serve takes its name from serveNameFromUrl");
  assert.match(serve, /serveNameFromUrl/, "spatt-serve imports the core's reader");
});
