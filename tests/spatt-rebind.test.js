"use strict";
/*
 * The keeper re-bind (Dec 12, 2026, Aaron's word on his
 * refused press): the gate learns a shop's NEW publish key
 * only from Aaron's hand, under the house key. Pinned here,
 * against the gate's real core and its store double:
 *  - the right house key re-binds, and the new key then
 *    publishes;
 *  - a wrong or absent house key refuses plainly, and the
 *    record does not move;
 *  - the re-bind touches the record's key mark ONLY —
 *    standing, keeping, page, name and history stand as
 *    they stood;
 *  - after a re-bind the old key no longer publishes, and
 *    the refusal speaks the gate's standing words;
 *  - no other road opens: a stranger's claim under a third
 *    key is still refused as taken, and a re-bind naming
 *    no shop or no key answers plainly.
 *
 * Spark Update Gate, named: no Spark record is read for
 * change, written, or moved by this road or these tests;
 * the fixtures are invented shops and invented keys.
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

const OLD_KEY = "spatt-pub-fixture-key-old";
const NEW_KEY = "spatt-pub-fixture-key-new";
const THIRD_KEY = "spatt-pub-fixture-key-third";
const AT = "2026-12-12T21:30:00.000Z";
const HOUSE = { houseKeyOk: true, at: AT };
const NOHOUSE = { houseKeyOk: false, at: AT };

const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

async function standingStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, HOUSE);
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: OLD_KEY }, HOUSE);
  assert.equal(claim.json.ok, true, claim.json.words);
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: OLD_KEY }, HOUSE);
  assert.equal(pub.json.ok, true, pub.json.words);
  return store;
}

const masked = (rec) => ({ ...rec, keyHash: "<key-mark>" });

test("the right house key re-binds, and only the key mark moves", async () => {
  const store = await standingStore();
  const before = await store.getJSON("shop:martas-pottery");
  assert.equal(before.keyHash, core.hashKey(OLD_KEY));

  const r = await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "rebound");

  const after = await store.getJSON("shop:martas-pottery");
  assert.equal(after.keyHash, core.hashKey(NEW_KEY), "the record's key mark is the new key's hash");
  assert.deepEqual(masked(after), masked(before), "nothing else in the record moved");
});

test("after a re-bind the new key publishes and the old key is refused in the gate's own words", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);

  const oldPub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: OLD_KEY }, HOUSE);
  assert.equal(oldPub.status, 403);
  assert.equal(oldPub.json.ok, false);
  assert.equal(oldPub.json.words, "That publish key does not belong to the shop at this name. Nothing was published.");

  const oldStatus = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: OLD_KEY }, HOUSE);
  assert.equal(oldStatus.status, 403);

  const newPub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: NEW_KEY }, HOUSE);
  assert.equal(newPub.json.ok, true, newPub.json.words);
});

test("a wrong or absent house key refuses plainly and the record does not move", async () => {
  const store = await standingStore();
  const r = await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, NOHOUSE);
  assert.equal(r.status, 401);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "house-key");
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keyHash, core.hashKey(OLD_KEY), "the old key still stands");
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: OLD_KEY }, NOHOUSE);
  assert.equal(pub.json.ok, true, pub.json.words);
});

test("a re-bind naming no key, or no standing shop, answers plainly and changes nothing", async () => {
  const store = await standingStore();
  const noKey = await core.handleSpatt(store, "rebind", { slug: "martas-pottery" }, HOUSE);
  assert.equal(noKey.status, 400);
  assert.equal(noKey.json.ok, false);
  assert.equal(noKey.json.code, "no-key");

  const noShop = await core.handleSpatt(store, "rebind", { slug: "no-such-shop", key: NEW_KEY }, HOUSE);
  assert.equal(noShop.json.ok, false);
  assert.equal(noShop.json.words, "No shop stands under that name.");

  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keyHash, core.hashKey(OLD_KEY));
});

test("a re-bind to the key already standing answers already, and the log carries the re-bind that moved", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);
  const again = await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);
  assert.equal(again.json.ok, true);
  assert.equal(again.json.code, "already");

  const log = await core.handleSpatt(store, "log", {}, HOUSE);
  const lines = log.json.log.filter((l) => l.kind === "rebound" && l.slug === "martas-pottery");
  assert.equal(lines.length, 1, "exactly one re-bind stands in the log");
  assert.ok(lines[0].detail.includes(core.hashKey(NEW_KEY).slice(0, 10)), "the log names the new key's fingerprint, never the key");
  assert.ok(!JSON.stringify(log.json.log).includes(NEW_KEY), "the raw key never stands in the log");
});

test("no road opens for a stranger: a claim under a third key is still refused as taken", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: THIRD_KEY }, HOUSE);
  assert.equal(claim.json.ok, false);
  assert.equal(claim.json.code, "taken");
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keyHash, core.hashKey(NEW_KEY), "the stranger's claim moved nothing");
});

test("the wrapper answers the re-bind only under the house key", () => {
  const wrapper = read("netlify/functions/spatt-host.mjs");
  assert.match(wrapper, /\["log", "keeper-unpublish", "release", "founding-add", "founding-list", "rebind"\]/,
    "rebind stands in the wrapper's house-key action list");
  assert.ok(wrapper.includes('req.headers.get("x-spatt-house-key")'), "the house key is read from its header");
});
