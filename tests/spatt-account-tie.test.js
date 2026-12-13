"use strict";
/*
 * The account tie and the account re-bind (Dec 12, 2026,
 * v10.25): a shop is tied to its keeper's Codex account,
 * proven by the shop's standing publish key, and a tied
 * shop's key is re-bound by that account alone — the
 * recovery road that asks for no house key. The wrapper
 * resolves a body's session through accounts-core and
 * hands the core ctx.account; these tests drive the real
 * core with resolved accounts, as the wrapper hands them.
 *
 * Pinned here:
 *  - a claim riding a session is born tied; a claim
 *    without one stands untied, its fields empty;
 *  - bind-account ties under the standing key, refuses
 *    under a wrong key, refuses a different account, and
 *    answers "already" to its own account;
 *  - rebind-account moves ONLY the key mark, is logged
 *    rebound-account by fingerprint only, refuses a
 *    stranger account, an untied shop, and no session;
 *  - after an account re-bind the new key publishes and
 *    the old key is refused in the gate's standing words;
 *  - status carries the tie's state;
 *  - the house-key re-bind stands untouched beside them.
 *
 * Spark Update Gate, named: no Spark record is read for
 * change, written, or moved by these roads or these
 * tests; the fixtures are invented shops, keys, and
 * accounts.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const OLD_KEY = "spatt-pub-fixture-key-old";
const NEW_KEY = "spatt-pub-fixture-key-new";
const AT = "2026-12-12T23:00:00.000Z";
const MARTA = { id: "acct-fixture-marta", email: "marta@example.test" };
const STRANGER = { id: "acct-fixture-stranger", email: "stranger@example.test" };
const asMarta = { at: AT, account: MARTA };
const asStranger = { at: AT, account: STRANGER };
const noAccount = { at: AT, account: null };
const HOUSE = { houseKeyOk: true, at: AT };

const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

async function claimedStore(ctx) {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, HOUSE);
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: OLD_KEY }, ctx || HOUSE);
  assert.equal(claim.json.ok, true, claim.json.words);
  return store;
}

const masked = (rec) => ({ ...rec, keyHash: "<key-mark>" });

test("a claim riding a session is born tied; a claim without one stands untied", async () => {
  const tied = await claimedStore(asMarta);
  const recTied = await tied.getJSON("shop:martas-pottery");
  assert.equal(recTied.accountId, MARTA.id);
  assert.equal(recTied.accountEmail, MARTA.email);
  assert.equal(recTied.accountBoundAt, AT);

  const plain = await claimedStore(HOUSE);
  const recPlain = await plain.getJSON("shop:martas-pottery");
  assert.equal(recPlain.accountId, null);
  assert.equal(recPlain.accountEmail, null);
  assert.equal(recPlain.accountBoundAt, null);
});

test("bind-account ties under the standing key, and only the tie fields move", async () => {
  const store = await claimedStore();
  const before = await store.getJSON("shop:martas-pottery");
  const r = await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: OLD_KEY }, asMarta);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "tied");
  const after = await store.getJSON("shop:martas-pottery");
  assert.equal(after.accountId, MARTA.id);
  assert.equal(after.accountEmail, MARTA.email);
  assert.equal(after.accountBoundAt, AT);
  const strip = (rec) => { const c = { ...rec }; delete c.accountId; delete c.accountEmail; delete c.accountBoundAt; return c; };
  assert.deepEqual(strip(after), strip(before), "nothing but the tie moved");
});

test("bind-account refuses a wrong key, no session, and a second account; its own account hears already", async () => {
  const store = await claimedStore();
  const wrong = await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: NEW_KEY }, asMarta);
  assert.equal(wrong.json.ok, false);
  assert.equal(wrong.json.code, "not-yours");
  assert.equal((await store.getJSON("shop:martas-pottery")).accountId, null, "a refused tie leaves the record untied");

  const anon = await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: OLD_KEY }, noAccount);
  assert.equal(anon.json.ok, false);
  assert.equal(anon.json.code, "no-account");

  await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: OLD_KEY }, asMarta);
  const again = await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: OLD_KEY }, asMarta);
  assert.equal(again.json.ok, true);
  assert.equal(again.json.code, "already");
  const stranger = await core.handleSpatt(store, "bind-account", { slug: "martas-pottery", key: OLD_KEY }, asStranger);
  assert.equal(stranger.json.ok, false);
  assert.equal(stranger.json.code, "tied-elsewhere");
  assert.equal((await store.getJSON("shop:martas-pottery")).accountId, MARTA.id, "the tie never moved");
});

test("rebind-account moves only the key mark, and the new key publishes while the old is refused", async () => {
  const store = await claimedStore(asMarta);
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: OLD_KEY }, asMarta);
  assert.equal(pub.json.ok, true, pub.json.words);
  const before = await store.getJSON("shop:martas-pottery");

  const r = await core.handleSpatt(store, "rebind-account", { slug: "martas-pottery", key: NEW_KEY }, asMarta);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "rebound");
  const after = await store.getJSON("shop:martas-pottery");
  assert.equal(after.keyHash, core.hashKey(NEW_KEY));
  assert.deepEqual(masked(after), masked(before), "nothing but the key mark moved");

  const log = await store.getJSON("log");
  const line = log.find((e) => e.kind === "rebound-account");
  assert.ok(line, "the re-bind stands in the log");
  assert.ok(line.detail.includes(core.hashKey(NEW_KEY).slice(0, 10)), "logged by the key's fingerprint");
  assert.ok(!JSON.stringify(log).includes(NEW_KEY), "the raw key never stands in the log");

  const pubNew = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: NEW_KEY }, asMarta);
  assert.equal(pubNew.json.ok, true, pubNew.json.words);
  const pubOld = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: OLD_KEY }, asMarta);
  assert.equal(pubOld.json.ok, false);
  assert.equal(pubOld.json.code, "not-yours");
});

test("rebind-account answers already for the standing key, and refuses a stranger, an untied shop, and no session", async () => {
  const tied = await claimedStore(asMarta);
  const already = await core.handleSpatt(tied, "rebind-account", { slug: "martas-pottery", key: OLD_KEY }, asMarta);
  assert.equal(already.json.ok, true);
  assert.equal(already.json.code, "already");
  const stranger = await core.handleSpatt(tied, "rebind-account", { slug: "martas-pottery", key: NEW_KEY }, asStranger);
  assert.equal(stranger.json.ok, false);
  assert.equal(stranger.json.code, "tied-elsewhere");
  const anon = await core.handleSpatt(tied, "rebind-account", { slug: "martas-pottery", key: NEW_KEY }, noAccount);
  assert.equal(anon.json.ok, false);
  assert.equal(anon.json.code, "no-account");
  assert.equal((await tied.getJSON("shop:martas-pottery")).keyHash, core.hashKey(OLD_KEY), "no refusal moved the mark");

  const untied = await claimedStore();
  const noTie = await core.handleSpatt(untied, "rebind-account", { slug: "martas-pottery", key: NEW_KEY }, asMarta);
  assert.equal(noTie.json.ok, false);
  assert.equal(noTie.json.code, "untied");
  assert.equal((await untied.getJSON("shop:martas-pottery")).keyHash, core.hashKey(OLD_KEY), "an untied shop cannot be re-bound by account");
});

test("status carries the tie's state, to the key that owns the shop", async () => {
  const store = await claimedStore(asMarta);
  const r = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: OLD_KEY }, asMarta);
  assert.equal(r.json.ok, true);
  assert.deepEqual(r.json.account, { bound: true, email: MARTA.email });

  const plain = await claimedStore();
  const r2 = await core.handleSpatt(plain, "status", { slug: "martas-pottery", key: OLD_KEY }, HOUSE);
  assert.deepEqual(r2.json.account, { bound: false, email: null });
});

test("the house-key re-bind stands untouched beside the account roads", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "rebind", { slug: "martas-pottery", key: NEW_KEY }, HOUSE);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "rebound");
  assert.equal((await store.getJSON("shop:martas-pottery")).keyHash, core.hashKey(NEW_KEY));
});
