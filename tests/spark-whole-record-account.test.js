/*
 * The Whole Record, carried by the account — the site
 * build's pins (Account-Carried Travel, design §5.1;
 * account-carried-travel-design-2026-11-28).
 *
 * What is proven here, against the door's own DOUBLE
 * store (the live-Atlas round stays owed until a keeper
 * signs in for real — the mailer is Aaron's final
 * switch, and no pin here needs it):
 *
 *   (a) THE THROUGH-THE-DOOR UPDATE GATE: a rich Whole
 *       Record — all three origins, the First Card, a
 *       card the game cannot name, honours, the voice,
 *       an unknown #X: section — dealt, sealed, pushed,
 *       pulled, opened, and merged into an empty record
 *       comes out BYTE-IDENTICAL; merged into a record
 *       already holding a subset it equals the standing
 *       additions-only merge of the two, byte for byte.
 *   (b) A foreign Spark's lines are refused whole: a
 *       different-seed device cannot even open them, and
 *       a same-seed record under another passport is
 *       refused by name — and in both cases the local
 *       record does not change by a single character.
 *   (c) Opt-in OFF (or signed out) means ZERO door
 *       calls across a full push/pull/sync/purchase
 *       cycle — counted, not assumed.
 *   (d) The §3.6 sentence: sign-out and account end
 *       leave the device record's hash untouched, three
 *       hashes alike; account end leaves the double
 *       holding nothing.
 *   (e) The stall's road: a purchased good written on
 *       this device is carried up in the same flow, and
 *       it arrives still wearing its origin, purchased.
 *
 * The sealed envelope's one correction to the paper
 * (the nonce rides in the envelope, because a
 * plaintext-derived nonce cannot be recomputed before
 * decrypting) is pinned too: envelopes are
 * deterministic — the same line under the same account
 * seals to the same lineId — and a tampered envelope
 * fails the door's lineId check like any forged line.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Core = require("../docs/assets/js/spark-companion.js");
const Whole = require("../docs/assets/js/spark-whole-record.js");
globalThis.SparkWholeRecord = Whole;
const Dealer = require("../docs/assets/js/spark-whole-record-account.js");

import {
  canonical,
  endAccount,
  lineIdFor,
  makeLine,
  pullLines,
  pushLines,
  requestMagicLink,
  verifyMagicLink,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-11-28T18:00:00.000Z");

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6";
const WHOLE_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2" +
  "#X:fieldmark=kept-whole";
const SUBSET_STRING =
  SELOR_CODE +
  "#G:the-kind-scarf=earned" +
  "#C:first-card=earned" +
  "#V:" + SELOR_VOICE +
  "#R:2";
/* The rich record under its seal (the checksum fix,
 * Nov 29, 2026): the seal value is the SHA-256 of
 * WHOLE_STRING, computed independently of the code under
 * test (system sha256sum over the base text) and pinned
 * here as a literal. A write door seals what it writes,
 * so this is the form a record takes after any push,
 * pull-merge or refresh on an updated surface. */
const SEALED_WHOLE_STRING = WHOLE_STRING.replace(
  SELOR_CODE,
  SELOR_CODE + "#S:07e10fe5046c914fc7a5f20899cf2bc3a53e04e25ffe21b7950e87a9a90cc8b7");

/* ---------------------- fixtures ---------------------- */

function fakeStorage(sparkRecord, recordText) {
  const map = new Map();
  if (sparkRecord) map.set(Core.STORAGE_KEY, JSON.stringify(sparkRecord));
  if (recordText) map.set(Whole.RECORD_KEY, recordText);
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function selorSparkRecord() {
  return Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-28" });
}

/* A door client over the double, in the exact shape the
 * carrier consumes — the browser's client is SparkAccount
 * wrapped to this same shape. Counts every call. */
async function makeClient(store, email = "keeper@example.org") {
  const req = await requestMagicLink(store, { email, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await verifyMagicLink(store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  const state = { session: ver.session, carry: true, calls: { push: 0, pull: 0 } };
  const client = {
    session: () => state.session,
    accountId: () => ver.account.id,
    carry: () => state.carry,
    push: (lines) => { state.calls.push++; return pushLines(store, ver.account.id, lines); },
    pull: () => { state.calls.pull++; return pullLines(store, ver.account.id); },
  };
  return { client, state, account: ver.account };
}

function carrierFor(storage, client) {
  return Dealer.createCarrier({ Whole, Core, storage, account: client });
}

/* ---------------- (a) the through-the-door gate ---------------- */

test("UPDATE GATE THROUGH THE DOOR: a rich record round-trips byte-identically", async () => {
  const store = createDoubleStore();
  const { client } = await makeClient(store);

  /* Device A holds the rich record and carries it up. */
  const storageA = fakeStorage(selorSparkRecord(), WHOLE_STRING);
  const pushed = await carrierFor(storageA, client).pushCurrent();
  assert.equal(pushed.ok, true, JSON.stringify(pushed));
  assert.equal(pushed.refused.length, 0);

  /* The door holds only sealed lines: no address, no
   * value of the record can be read from what it holds. */
  const raw = await pullLines(store, client.accountId());
  assert.ok(raw.lines.length > 0);
  for (const line of raw.lines) {
    assert.match(line.address, /^s1:/);
    assert.equal(line.value.sealed, "v1");
  }

  /* Device B — the same Spark, an empty Whole Record —
   * pulls, and what stands there is the record whole. */
  const storageB = fakeStorage(selorSparkRecord(), null);
  const pulled = await carrierFor(storageB, client).pullAndMerge();
  assert.equal(pulled.ok, true, JSON.stringify(pulled));
  assert.equal(pulled.changed, true);
  assert.equal(storageB.getItem(Whole.RECORD_KEY), SEALED_WHOLE_STRING,
    "a Whole Record goes in, the identical Whole Record comes out — through the server, " +
    "sealed at the write door, its base byte-identical and its seal the pinned literal");
});

test("UPDATE GATE THROUGH THE DOOR: merging into a subset holder equals the standing merge", async () => {
  const store = createDoubleStore();
  const { client } = await makeClient(store);
  const storageA = fakeStorage(selorSparkRecord(), WHOLE_STRING);
  await carrierFor(storageA, client).pushCurrent();

  const storageB = fakeStorage(selorSparkRecord(), SUBSET_STRING);
  const standing = Whole.refreshStored(storageB, Core);
  const expected = Whole.compose(
    Whole.mergedWith(standing, Whole.parse(WHOLE_STRING, Core)), Core);
  const pulled = await carrierFor(storageB, client).pullAndMerge();
  assert.equal(pulled.ok, true, JSON.stringify(pulled));
  assert.equal(storageB.getItem(Whole.RECORD_KEY), expected);
  /* and the subset's own earning was never un-said */
  const rec = Whole.parse(storageB.getItem(Whole.RECORD_KEY), Core);
  assert.equal(rec.goods["the-kind-scarf"], "earned");
});

test("sealed envelopes are deterministic, and the door cannot read them", async () => {
  const store = createDoubleStore();
  const { client, account } = await makeClient(store);
  const key = await Dealer.deriveKey(SELOR_SEED, account.id);
  const dealt = Dealer.dealRecord(Whole.parse(WHOLE_STRING, Core), Core, Whole);
  const sealAll = async (at) => {
    const lines = [];
    for (const d of dealt) lines.push(await Dealer.sealLine(key, account.id, d.address, d.value, at));
    return lines;
  };
  const a = await sealAll("2026-11-28T18:00:00.000Z");
  const b = await sealAll("2026-11-28T19:00:00.000Z");
  assert.deepEqual(a.map((l) => l.lineId), b.map((l) => l.lineId),
    "the same line under the same account seals to the same content address");
  for (const line of a) {
    assert.match(line.address, /^s1:[0-9a-f]{24}$/, "the door sees an opaque address");
    assert.equal(line.value.sealed, "v1");
    const flat = canonical(line.value);
    assert.ok(!flat.includes("moon-circlet") && !flat.includes("first-card"),
      "nothing of the record can be read from the sealed value");
  }
  /* a tampered envelope fails the door's own check */
  const tampered = { ...a[0], value: { ...a[0].value, ct: a[0].value.ct.slice(0, -2) + "AA" } };
  const res = await pushLines(store, account.id, [tampered]);
  assert.equal(res.refused.length, 1);
  assert.equal(res.refused[0].reason, "line-id-mismatch");
});

/* ---------------- (b) foreign records refused ---------------- */

test("a different Spark's lines are refused whole and change nothing", async () => {
  const store = createDoubleStore();
  const { client } = await makeClient(store);

  /* The account carries Selor's record… */
  const storageA = fakeStorage(selorSparkRecord(), WHOLE_STRING);
  await carrierFor(storageA, client).pushCurrent();

  /* …and a device holding a DIFFERENT Spark pulls. Its
   * key is another seed's: the lines do not even open,
   * and its own record is untouched, character for
   * character. */
  const otherSeed = "spark1-1-1-0-00000000";
  const otherRecord = Core.newRecord({ seed: otherSeed, name: "", civilDate: "2026-11-28" });
  const storageB = fakeStorage(otherRecord, null);
  Whole.refreshStored(storageB, Core);
  const before = storageB.getItem(Whole.RECORD_KEY);
  const pulled = await carrierFor(storageB, client).pullAndMerge();
  assert.equal(pulled.ok, false);
  assert.equal(storageB.getItem(Whole.RECORD_KEY), before);
});

test("a same-seed record under another passport is refused by name", async () => {
  const store = createDoubleStore();
  const { client, account } = await makeClient(store);
  const key = await Dealer.deriveKey(SELOR_SEED, account.id);

  /* Lines dealt from a record whose passport names the
   * same seed under a different name — they open (the
   * key is the seed's), and the identity check refuses
   * them whole. */
  const foreign = {
    ...Whole.parse(WHOLE_STRING, Core),
    passportCode: Core.passportCodeFor({ seed: SELOR_SEED, name: "NotSelor" }),
  };
  const dealt = Dealer.dealRecord(foreign, Core, Whole);
  const lines = [];
  for (const d of dealt) lines.push(await Dealer.sealLine(key, account.id, d.address, d.value));
  const pushed = await pushLines(store, account.id, lines);
  assert.equal(pushed.refused.length, 0);

  const storageB = fakeStorage(selorSparkRecord(), SUBSET_STRING);
  const before = Whole.compose(Whole.refreshStored(storageB, Core), Core);
  const pulled = await carrierFor(storageB, client).pullAndMerge();
  assert.equal(pulled.ok, false);
  assert.equal(pulled.reason, "foreign-record");
  assert.equal(storageB.getItem(Whole.RECORD_KEY), before);
});

/* ---------------- (c) opt-in off: zero door calls ---------------- */

test("carry off — or signed out — means zero door calls in a full cycle", async () => {
  const store = createDoubleStore();
  const { client, state } = await makeClient(store);
  const storage = fakeStorage(selorSparkRecord(), WHOLE_STRING);
  const carrier = carrierFor(storage, client);

  state.carry = false;
  assert.equal((await carrier.pushCurrent()).ok, false);
  assert.equal((await carrier.pullAndMerge()).ok, false);
  assert.equal((await carrier.syncNow()).ok, false);
  assert.equal(await carrier.pushAfterPurchase(), false);
  assert.deepEqual(state.calls, { push: 0, pull: 0 }, "not one door call while the keeper has not said yes");

  state.carry = true;
  state.session = null;
  assert.equal((await carrier.pushCurrent()).ok, false);
  assert.equal((await carrier.pullAndMerge()).ok, false);
  assert.equal(await carrier.pushAfterPurchase(), false);
  assert.deepEqual(state.calls, { push: 0, pull: 0 }, "not one door call while signed out");
});

/* ---------------- (d) the §3.6 sentence ---------------- */

test("sign-out and account end leave the device record byte-identical", async () => {
  const store = createDoubleStore();
  const { client, state, account } = await makeClient(store);
  const storage = fakeStorage(selorSparkRecord(), WHOLE_STRING);
  const carrier = carrierFor(storage, client);
  await carrier.pushCurrent();

  const hash = () => Dealer.sha256Hex(storage.getItem(Whole.RECORD_KEY) || "");
  const h1 = await hash();

  /* Sign out: the session drops, nothing else. */
  state.session = null;
  const h2 = await hash();
  assert.equal(h2, h1, "sign-out touched nothing on this device");

  /* End the account: the door's copy is deleted whole —
   * and the record on the device is still untouched. */
  const ended = await endAccount(store, account);
  assert.equal(ended.ok, true);
  const counts = await store.countAll();
  assert.deepEqual(counts, { accounts: 0, magicTokens: 0, lines: 0 },
    "the double holds nothing of the account");
  const h3 = await hash();
  assert.equal(h3, h1, "account end touched nothing on this device");
  /* The record standing is the sealed form: the push at
   * the head of this test was a write, and a legacy record
   * gains its seal at its next write (the checksum fix). */
  assert.equal(storage.getItem(Whole.RECORD_KEY), SEALED_WHOLE_STRING);
});

/* ---------------- (e) the stall's road ---------------- */

test("a purchased good is carried up in the purchase flow, origin intact", async () => {
  const store = createDoubleStore();
  const { client, account } = await makeClient(store);
  const storage = fakeStorage(selorSparkRecord(), null);
  /* the stall's return-page write: the good lands on the
   * shelf, marked purchased (spark-stall-checkout.js's
   * own shape) */
  storage.setItem(Whole.GOODS_SHELF_KEY, JSON.stringify([
    { itemId: "the-kind-scarf", obtained: "purchased", via: "the-stall" },
  ]));
  const carrier = carrierFor(storage, client);
  assert.equal(await carrier.pushAfterPurchase(), true);

  /* What the door holds opens to the good, still
   * wearing its origin word. */
  const held = await pullLines(store, account.id);
  assert.ok(held.lines.length > 0);
  const key = await Dealer.deriveKey(SELOR_SEED, account.id);
  const opened = [];
  for (const line of held.lines) {
    const plain = await Dealer.openLine(key, line);
    assert.ok(plain, "every held line opens under the keeper's key");
    opened.push(plain);
  }
  const rebuilt = Dealer.recordFromLines(opened, Whole);
  assert.equal(rebuilt.ok, true);
  assert.equal(rebuilt.rec.goods["the-kind-scarf"], "purchased",
    "bought never imitates earned, on any road");
});
