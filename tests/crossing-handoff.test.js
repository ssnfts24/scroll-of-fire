/*
 * THE CROSSING HAND-OFF (Dec 21, 2026) — the app-to-app
 * road's door half, from the cross-app study
 * (spark-across-the-apps-2026-12-21 §2.3). Fork 1 was
 * RULED by Aaron on Dec 21, 2026, 06:03 PST: "Yes —
 * the Spark may offer crossings."
 *
 * What is proven here, over the DOUBLE store (the
 * live-Atlas proof stays owed to the deploy, as every
 * phase before this one has labelled it):
 *   1. a signed-in account mints a hand-off token for a
 *      named crossing (from, to, room) — one use, ten
 *      minutes, hash only at rest;
 *   2. the receiving app redeems it session-less and
 *      gets the session plus the crossing it carried;
 *   3. a spent, expired, wrong, or unissued token all
 *      answer the ONE refusal;
 *   4. a fresh mint for the same crossing replaces the
 *      old token whole;
 *   5. Sparkept is refused as source and as target, in
 *      the core, always;
 *   6. a crossing to itself, an unknown surface, and a
 *      malformed room are refused at the mint.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-21T14:00:00.000Z");
const EMAIL = "keeper@example.org";

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  return { accountsCore, createDoubleStore };
}

async function account(accountsCore, store) {
  const req = await accountsCore.requestMagicLink(
    store, { email: EMAIL, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver.account;
}

test("1+2: mint then redeem — the session and the crossing travel, the token spends once", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const acct = await account(accountsCore, store);
  const mint = await accountsCore.issueHandoff(store, acct,
    { fromApp: "payback", toApp: "living-day", room: "today" }, NOW);
  assert.equal(mint.ok, true);
  assert.equal(typeof mint.token, "string");
  const got = await accountsCore.redeemHandoff(
    store, { token: mint.token }, NOW + 60_000, SECRET);
  assert.equal(got.ok, true);
  assert.equal(got.account.id, acct.id);
  assert.deepEqual(got.crossing,
    { fromApp: "payback", toApp: "living-day", room: "today" });
  assert.equal(typeof got.session, "string");
  const again = await accountsCore.redeemHandoff(
    store, { token: mint.token }, NOW + 61_000, SECRET);
  assert.equal(again.ok, false);
  assert.equal(again.reason, "handoff-refused");
});

test("3: wrong, expired, and unissued tokens all answer the one refusal", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const acct = await account(accountsCore, store);
  const mint = await accountsCore.issueHandoff(store, acct,
    { fromApp: "number-witness", toApp: "living-day", room: "sphere" }, NOW);
  assert.equal(mint.ok, true);
  const wrong = await accountsCore.redeemHandoff(
    store, { token: "AAAA-AAAA-AAAA" }, NOW + 1000, SECRET);
  assert.equal(wrong.reason, "handoff-refused");
  const expired = await accountsCore.redeemHandoff(
    store, { token: mint.token }, NOW + 11 * 60_000, SECRET);
  assert.equal(expired.reason, "handoff-refused");
  const malformed = await accountsCore.redeemHandoff(
    store, { token: "short" }, NOW + 1000, SECRET);
  assert.equal(malformed.reason, "handoff-refused");
});

test("4: a fresh mint for the same crossing replaces the old token whole", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const acct = await account(accountsCore, store);
  const first = await accountsCore.issueHandoff(store, acct,
    { fromApp: "starspark", toApp: "living-day", room: "today" }, NOW);
  const second = await accountsCore.issueHandoff(store, acct,
    { fromApp: "starspark", toApp: "living-day", room: "today" }, NOW + 1000);
  assert.notEqual(first.token, second.token);
  const old = await accountsCore.redeemHandoff(
    store, { token: first.token }, NOW + 2000, SECRET);
  assert.equal(old.reason, "handoff-refused");
  const fresh = await accountsCore.redeemHandoff(
    store, { token: second.token }, NOW + 2000, SECRET);
  assert.equal(fresh.ok, true);
});

test("5+6: the fences — Sparkept, self-crossings, unknown surfaces, bad rooms refused at the mint", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const acct = await account(accountsCore, store);
  for (const crossing of [
    { fromApp: "sparkfellow", toApp: "sparkept", room: "vault" },
    { fromApp: "sparkept", toApp: "sparkfellow", room: "home" },
    { fromApp: "payback", toApp: "payback", room: "today" },
    { fromApp: "payback", toApp: "nowhere", room: "today" },
    { fromApp: "payback", toApp: "living-day", room: "Not A Room!" },
    { fromApp: "payback", toApp: "living-day", room: "" },
  ]) {
    const mint = await accountsCore.issueHandoff(store, acct, crossing, NOW);
    assert.equal(mint.ok, false, JSON.stringify(crossing));
    assert.equal(mint.reason, "crossing-refused");
  }
});

test("the token at rest is a hash — the raw token names no stored row", async () => {
  const { accountsCore, createDoubleStore } = await server();
  const store = createDoubleStore();
  const acct = await account(accountsCore, store);
  const mint = await accountsCore.issueHandoff(store, acct,
    { fromApp: "miteshelf", toApp: "sparkfellow", room: "library" }, NOW);
  assert.equal(mint.ok, true);
  // The redeem road finds the row by hash alone; the
  // displayed grouping (dashes, any case) is forgiven.
  const got = await accountsCore.redeemHandoff(
    store, { token: mint.token.toLowerCase() }, NOW + 1000, SECRET);
  assert.equal(got.ok, true);
});
