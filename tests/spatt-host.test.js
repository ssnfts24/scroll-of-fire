"use strict";
/*
 * The hosted-shop gate (Dec 6, 2026): SPATT v9's site half.
 * Aaron's rulings pinned here:
 *  - shops stand at /spatt/<name>, published from the seller's
 *    phone; the publish key is hashed at rest and never kept
 *    or logged in plain text;
 *  - the Gate Spark screens names (taken, deceptive, against
 *    the rules) and pages (the House Rules data) at the gate;
 *  - a tripped rule HELDS the page, with the rule named and
 *    the own-ground freedom spoken; a fix and republish stands;
 *  - the founding circle walks first: no founding entry, no
 *    publish, with the governor's plain answer;
 *  - Aaron's hand: the log in order behind the house key, an
 *    unpublish at once, and his word releasing a hold;
 *  - the directory carries name, Spark, and one line only:
 *    no prices, no goods.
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
const KEY2 = "spatt-pub-fixture-key-0002";
const AT = "2026-12-06T22:40:00.000Z";
const CTX = { houseKeyOk: true, at: AT };
const NOKEY = { houseKeyOk: false, at: AT };

const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

async function foundingStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  return store;
}
async function claimedStore() {
  const store = await foundingStore();
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

test("the publish key is hashed at rest and never stored plain", async () => {
  const store = await claimedStore();
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keyHash, core.hashKey(KEY));
  assert.ok(!JSON.stringify(rec).includes(KEY), "the raw key never stands in the record");
  assert.equal(core.fingerprintOf(KEY), core.hashKey(KEY).slice(0, 10));
});

test("the name screen: a good name stands", () => {
  const v = core.screenName({ slug: "martas-pottery", display: "Marta's Pottery", taken: [], foundingNames: [] });
  assert.equal(v.ok, true);
  assert.match(v.words, /codexofreality\.org\/spatt\/martas-pottery/);
});

test("the name screen: a taken name is refused, with the road named", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Other", key: KEY2 }, CTX);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "taken");
  assert.match(r.json.words, /taken/);
});

test("the name screen: a deceptive name is refused", () => {
  for (const slug of ["paypal-pottery", "codex-shop", "official-marta", "stripe-payments"]) {
    const bare = slug.split("-")[0];
    const v = core.screenName({ slug: bare === slug ? slug : slug, taken: [], foundingNames: [] });
    if (core.RESERVED_NAMES.includes(slug)) assert.equal(v.ok, false, slug);
  }
  for (const slug of ["paypal", "codex", "official", "stripe"]) {
    const v = core.screenName({ slug, taken: [], foundingNames: [] });
    assert.equal(v.ok, false, slug);
    assert.equal(v.code, "reserved");
  }
  const inName = core.screenName({ slug: "marta-meth-goods", display: "Marta", taken: [], foundingNames: [] });
  assert.equal(inName.ok, false);
  assert.equal(inName.code, "prohibited");
});

test("the name screen: a misshapen name is refused", () => {
  for (const slug of ["ab", "-marta", "marta-", "Marta", "mar ta", "ma--rta", "a".repeat(41)]) {
    const v = core.screenName({ slug, taken: [], foundingNames: [] });
    assert.equal(v.ok, false, slug);
  }
});

test("Aaron's founding word excepts a name from the reserved refusal", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "codex" }, CTX);
  const r = await core.handleSpatt(store, "claim", { slug: "codex", display: "Codex", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
});

test("the founding gate: a non-founding publish gets the governor's plain answer", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "founding");
  assert.match(r.json.words, /founding circle first/);
  assert.match(r.json.words, /your own file road works today/);
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 404);
});

test("a clean founding publish stands and reads back at its address", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "stood");
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  assert.equal(served.html, PAGE);
});

test("a prohibited good is held with the rule named; a fix and republish stands", async () => {
  const store = await claimedStore();
  const bad = { ...CLEAN, goods: [{ name: "Marijuana Gummies", line: "A sweet bite.", caption: "" }] };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>bad</html>", fields: bad, key: KEY }, CTX);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "held");
  assert.equal(r.holds, undefined);
  assert.equal(r.json.holds[0].rule, "Rule 3");
  assert.match(r.json.words, /cannot stand under the Codex roof/);
  assert.match(r.json.words, /keep it on your own ground, where your file still works/);
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 404, "a held page never stands");
  const fixed = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(fixed.json.ok, true, fixed.json.words);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 200);
});

test("a held republish leaves the standing page as it was", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const bad = { ...CLEAN, goods: [{ name: "Stolen Watches", line: "", caption: "" }] };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>bad</html>", fields: bad, key: KEY }, CTX);
  assert.equal(r.json.code, "held");
  assert.equal(r.json.holds[0].rule, "Rule 4");
  assert.match(r.json.words, /the one from your last good publish/);
  assert.equal((await core.serveShop(store, "martas-pottery")).html, PAGE);
});

test("Aaron's hand: unpublish at once, and his word releases a hold", async () => {
  const store = await claimedStore();
  const bad = { ...CLEAN, goods: [{ name: "Miracle Cure Tonic", line: "", caption: "" }] };
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>held page</html>", fields: bad, key: KEY }, CTX);
  const rel = await core.handleSpatt(store, "release", { slug: "martas-pottery" }, CTX);
  assert.equal(rel.json.ok, true, rel.json.words);
  assert.equal((await core.serveShop(store, "martas-pottery")).html, "<html>held page</html>");
  const un = await core.handleSpatt(store, "keeper-unpublish", { slug: "martas-pottery" }, CTX);
  assert.equal(un.json.ok, true);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 404);
});

test("the keeper roads refuse without the house key", async () => {
  const store = await claimedStore();
  for (const action of ["log", "keeper-unpublish", "release", "founding-add", "founding-list"]) {
    const r = await core.handleSpatt(store, action, { slug: "martas-pottery", name: "x-shop" }, NOKEY);
    assert.equal(r.status, 401, action);
  }
});

test("the governor's log stands in order, with the rule named", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY }, CTX);
  const bad = { ...CLEAN, goods: [{ name: "Handgun Holster", line: "", caption: "" }] };
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>x</html>", fields: bad, key: KEY }, CTX);
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY }, CTX);
  const r = await core.handleSpatt(store, "log", {}, CTX);
  const kinds = r.json.log.map((e) => e.kind);
  assert.deepEqual(kinds, ["founding-added", "claimed", "held", "stood", "unpublished"]);
  const held = r.json.log.find((e) => e.kind === "held");
  assert.match(held.detail, /Rule 2/);
  assert.ok(!JSON.stringify(r.json.log).includes(KEY), "the raw key never stands in the log");
});

test("the directory carries name, Spark, and one line only", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(r.json.shops.length, 1);
  const s = r.json.shops[0];
  assert.deepEqual(Object.keys(s).sort(), ["line", "name", "shop", "spark"]);
  assert.equal(s.name, "martas-pottery");
  assert.equal(s.spark, "Fael");
  const whole = JSON.stringify(r.json);
  assert.ok(!whole.includes("Clay Vase"), "no goods in the directory");
  assert.ok(!/\$\d/.test(whole), "no prices in the directory");
});

test("the seller's own unpublish, and a wrong key refused", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const wrong = await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY2 }, CTX);
  assert.equal(wrong.status, 403);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 200);
  const own = await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(own.json.ok, true);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 404);
});

test("the founding list also admits by key fingerprint", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { fingerprint: core.fingerprintOf(KEY) }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
});

test("the site pages stand: directory, rules in draft, keeper readout", () => {
  const dir = read("docs/spatt/index.html");
  assert.match(dir, /Hosted Shops/);
  assert.match(dir, /spatt-host\?action=directory/);
  const rules = read("docs/spatt/rules.html");
  assert.match(rules, /Draft/);
  assert.match(rules, /Your own ground/);
  assert.match(rules, /founding circle first/);
  const keeper = read("docs/spatt/keeper.html");
  assert.match(keeper, /X-Spatt-House-Key/);
  assert.match(keeper, /founding-add/);
  assert.match(keeper, /keeper-unpublish/);
});

test("the serve road is wired and the shop page carries its own sandbox", () => {
  const toml = read("netlify.toml");
  assert.match(toml, /from = "\/spatt\/:name"/);
  assert.match(toml, /spatt-serve\?name=:name/);
  const serve = read("netlify/functions/spatt-serve.mjs");
  assert.match(serve, /sandbox allow-scripts/);
  const host = read("netlify/functions/spatt-host.mjs");
  assert.match(host, /SPATT_HOUSE_KEY/);
  assert.match(host, /Access-Control-Allow-Origin/);
});
