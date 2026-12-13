"use strict";

/*
 * The passport seating (Dec 3, 2026) — the fix for the
 * resurrection Aaron met on the site: he brought Luor
 * in by passport over an account that held Rasha, and
 * every clean sign-in seated Rasha again, because the
 * dealer's sync stopped at "different-spark" and the
 * passport door never saved the move-in up.
 *
 * Aaron's ruling, in his own words: an account never
 * holds two Sparks at a time; when a keeper brings a
 * Spark in by passport, THAT Spark governs the entire
 * account from then on — and his items clause, named
 * the same morning: "Make sure items stay with the
 * account if I resend though. Just incase my passport
 * doesn't have the items."
 *
 * What is proven here, over the DOUBLE accounts store
 * with the site's real record engine (the live-Atlas
 * proofs stay owed to the deploy, as every phase
 * before this one has labelled them):
 *
 *  - PASSPORT GOVERNS: the account holds Spark A; a
 *    passport seating seats Spark B; the displaced
 *    record rests WHOLE (byte-identical); a fresh
 *    sign-in reads B back — B stands.
 *  - The door itself: spark-seat takes the account
 *    from the verified session alone.
 *  - AARON'S ITEMS: a same-Spark re-seat presented
 *    THINNER than the stored record (a passport
 *    carries identity only) loses nothing — every
 *    good, card, honour, Ember movement, worn item
 *    and team member still stands afterward, the
 *    honester origin standing, the First Card first,
 *    unknown sections verbatim.
 *  - THE ROUND TRIP HOME: seating A again returns A
 *    whole from its resting record; B rests whole.
 *  - A damaged resting copy is refused whole: the
 *    presented Spark seats alone, the damaged copy
 *    stays resting, unapplied and unrepaired.
 *  - A seating touches nothing else the account
 *    holds (its carried lines stand), and account
 *    end clears the resting seats with the rest.
 *  - THE DEALER: with the passport door's seat marker
 *    standing, a sign-in sync carries the seating to
 *    the account — the resurrection is ended; without
 *    the marker, a different Spark still stops at the
 *    fence and nothing is touched; and Aaron's items
 *    case at the door — a fresh passport copy on the
 *    device against the rich record in the account —
 *    keeps every item.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

/* Spark A — Selor's shape, the richest standing fixture
 * (the same sealed rich record the account suite pins):
 * wardrobe, six goods, dress, four cards (the First
 * Card first), three honours, the seed-born voice, and
 * a preserved section this build does not know. */
const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6";
const RICH_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-seed-pouch=gifted,the-astrolabe-charm=earned,the-north-bead=earned,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted,word-or=earned" +
  "#H:ember-cap,star-crown,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2" +
  "#X:a-future-section=with-stuff";
const SEAL_OF_RICH = "d5680475b25c0b7a70539bf948bdcd4330f4c9e29a4c3247ec71f45d0e65d51e";
const SEALED_RICH_STRING = RICH_STRING.replace(
  SELOR_CODE, SELOR_CODE + "#S:" + SEAL_OF_RICH);
const RICH_GOODS = {
  "the-wayfarers-lantern": "purchased",
  "the-seed-pouch": "gifted",
  "the-astrolabe-charm": "earned",
  "the-north-bead": "earned",
  "the-long-ribbon": "purchased",
  "episode-hums---the-first-shelf": "earned",
};

/* The same rich record with an Ember purse standing in
 * it (witnessed + closed on Pattern Day 229: +3 +2) and
 * a friend aboard — the standing side of the items
 * case. */
const RICH_WITH_EMBERS = (() => {
  const rec = Whole.parse(RICH_STRING, Core);
  const withMore = Whole.withSeal({
    ...rec,
    embers: ["w229", "c229"],
    team: [{ role: "ember", world: 25 }],
    seal: null, sealState: "legacy",
  }, Core);
  return Whole.compose(withMore, Core);
})();

/* A THIN record of the same Spark — what a passport
 * move-in presents: identity, one good the rich record
 * lacks, one Ember movement it lacks, nothing else. */
const THIN_SELOR = (() => {
  const rec = Whole.withSeal({
    passportCode: SELOR_CODE,
    wardrobe: {}, goods: { "the-whistle-call": "purchased" }, dress: {},
    cards: {}, honours: [], team: [], embers: ["w230"],
    voice: null, voiceProfile: null, versionMark: "2",
    preserved: [], seal: null, sealState: "legacy",
  }, Core);
  return Whole.compose(rec, Core);
})();

/* Spark B — another seed, another passport, a small
 * sealed record of its own. */
const B_SEED = "spark1-1-1-0-00000000";
const B_CODE = Core.passportCodeFor({ seed: B_SEED });
const B_RECORD_TEXT = Whole.compose(Whole.withSeal({
  passportCode: B_CODE,
  wardrobe: {}, goods: { "the-seed-pouch": "gifted" }, dress: {},
  cards: {}, honours: [], team: [], embers: [],
  voice: null, voiceProfile: null, versionMark: "2",
  preserved: [], seal: null, sealState: "legacy",
}, Core), Core);

/* Spark B, rich — for the re-seat ruling pin: B
 * governed once and was displaced, so B's record rests
 * in the account carrying more than a fresh passport
 * copy of B ever would. */
const B_RICH = (() => {
  const rec = Whole.withSeal({
    passportCode: B_CODE,
    wardrobe: { glow: "candle-glow" },
    goods: { "the-seed-pouch": "gifted", "the-north-bead": "earned" },
    dress: {}, cards: { "first-card": "earned" }, honours: [],
    team: [], embers: ["w100"],
    voice: null, voiceProfile: null, versionMark: "2",
    preserved: [], seal: null, sealState: "legacy",
  }, Core);
  return Whole.compose(rec, Core);
})();

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-03T16:00:00.000Z");

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const engine = recordCore.loadSparkEngine();
  const adapter = {
    validate: (text) => recordCore.validateSparkRecordText(engine, text),
    union: (standing, incoming) =>
      recordCore.unionSparkRecordTexts(engine, standing, incoming),
  };
  return { accountsCore, createDoubleStore, recordCore, engine, adapter };
}

async function signedIn(accountsCore, store, email) {
  const req = await accountsCore.requestMagicLink(
    store, { email, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver.account;
}

/* ------------------------- PASSPORT GOVERNS -------------------------- */

test("PASSPORT GOVERNS: account holds A — passport seats B — sign out, sign in, and B stands; A rests whole", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  const saved = await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING, adapter, NOW);
  assert.equal(saved.ok, true);

  const seated = await accountsCore.seatSparkRecord(
    store, account.id, B_RECORD_TEXT, adapter, NOW + 2000);
  assert.equal(seated.ok, true);
  assert.equal(seated.reseated, true);
  assert.equal(seated.displaced, SELOR_CODE);

  /* The governing seat is B's, exactly as presented. */
  const governing = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(governing.record, B_RECORD_TEXT,
    "the account's governing record is the passport-seated Spark's");

  /* The displaced Spark's record rests WHOLE — the
   * very text that stood in the seat, byte for byte. */
  const resting = await store.getRestingSparkRecord(account.id, SELOR_CODE);
  assert.ok(resting, "the displaced Spark has a resting seat");
  assert.equal(resting.text, SEALED_RICH_STRING,
    "the displaced record is preserved whole, byte-identical");

  /* Sign out, sign in: a FRESH session for the same
   * account reads the governing Spark back. B stands;
   * A is not resurrected. */
  const again = await signedIn(accountsCore, store, "keeper-a@example.org");
  assert.equal(again.id, account.id);
  const readBack = await accountsCore.readSparkRecord(store, again.id);
  assert.equal(readBack.record, B_RECORD_TEXT,
    "sign-in returns the governing Spark ever after");
});

test("PASSPORT GOVERNS at the door: spark-seat takes the account from the verified session only", async () => {
  process.env.ACCOUNTS_STORE = "double";
process.env["ACCOUNTS_" + "SESSION_SECRET"] = SECRET;
  const pw = "correct-horse-battery-staple".split("-").join(" ");
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));

  const regA = await (await post({
    action: "register", email: "seat-a@example.org", password: pw, adultConfirmed: true,
  })).json();
  const regB = await (await post({
    action: "register", email: "seat-b@example.org", password: pw, adultConfirmed: true,
  })).json();
  assert.equal(regA.ok, true);
  assert.equal(regB.ok, true);

  const saveA = await (await post({
    action: "spark-save", session: regA.session, record: SEALED_RICH_STRING,
  })).json();
  assert.equal(saveA.ok, true);

  /* B seats B's Spark while NAMING A's account id in
   * the body: the body is not a road — the seating
   * lands in B's own account, and A's seat is
   * untouched. */
  const forge = await (await post({
    action: "spark-seat", session: regB.session,
    accountId: regA.accountId, record: B_RECORD_TEXT,
  })).json();
  assert.equal(forge.ok, true);
  assert.equal(forge.passport, B_CODE);
  const getA = await (await post({
    action: "spark-get", session: regA.session,
  })).json();
  assert.equal(getA.record, SEALED_RICH_STRING,
    "A's stored record is exactly what A saved");
  const getB = await (await post({
    action: "spark-get", session: regB.session,
  })).json();
  assert.equal(getB.record, B_RECORD_TEXT,
    "the forged seating landed in the writer's own account");

  /* Signed out, no seating happens at all. */
  const anon = await post({ action: "spark-seat", record: B_RECORD_TEXT });
  assert.equal(anon.status, 401);
  assert.deepEqual(await anon.json(), { ok: false, reason: "session" });
});

test("PASSPORT GOVERNS at the door, the whole flow: seat A — keeper-confirmed re-seat with B's passport — pull returns B — a fresh sign-in returns B", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env["ACCOUNTS_" + "SESSION_SECRET"] = SECRET;
  const pw = "correct-horse-battery-staple".split("-").join(" ");
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));

  const reg = await (await post({
    action: "register", email: "flow@example.org", password: pw, adultConfirmed: true,
  })).json();
  assert.equal(reg.ok, true);
  const session = reg.session;
  const get = async (s) => (await post({ action: "spark-get", session: s })).json();

  /* Seat A. */
  const saveA = await (await post({
    action: "spark-save", session, record: SEALED_RICH_STRING,
  })).json();
  assert.equal(saveA.ok, true);
  assert.equal((await get(session)).record, SEALED_RICH_STRING);

  /* A plain save naming B is refused by name, and the
   * seat does not move. */
  const plain = await (await post({
    action: "spark-save", session, record: B_RECORD_TEXT,
  })).json();
  assert.equal(plain.ok, false);
  assert.equal(plain.reason, "spark-record-other-spark");
  assert.equal((await get(session)).record, SEALED_RICH_STRING,
    "an unconfirmed save changes nothing");

  /* The confirmed road WITHOUT the passport presented
   * is refused, and the seat does not move. */
  const noPassport = await (await post({
    action: "spark-save", session, record: B_RECORD_TEXT, reseat: true,
  })).json();
  assert.equal(noPassport.ok, false);
  assert.equal(noPassport.reason, "spark-record-passport-mismatch");
  assert.equal((await get(session)).record, SEALED_RICH_STRING);

  /* The confirmed road with ANOTHER Spark's passport
   * presented is refused, and the seat does not move. */
  const wrongPassport = await (await post({
    action: "spark-save", session, record: B_RECORD_TEXT,
    reseat: true, passport: SELOR_CODE,
  })).json();
  assert.equal(wrongPassport.ok, false);
  assert.equal(wrongPassport.reason, "spark-record-passport-mismatch");
  assert.equal((await get(session)).record, SEALED_RICH_STRING);

  /* The seat action with a record that carries NO
   * passport is refused, and the seat does not move. */
  const noSpark = await (await post({
    action: "spark-seat", session, record: "#G:the-seed-pouch=purchased",
  })).json();
  assert.equal(noSpark.ok, false);
  assert.equal(noSpark.reason, "spark-record-no-passport");
  assert.equal((await get(session)).record, SEALED_RICH_STRING);

  /* The keeper-confirmed re-seat, with B's passport
   * presented: B takes the seat. */
  const reseat = await (await post({
    action: "spark-save", session, record: B_RECORD_TEXT,
    reseat: true, passport: B_CODE,
  })).json();
  assert.equal(reseat.ok, true);
  assert.equal(reseat.reseated, true);
  assert.equal(reseat.displaced, SELOR_CODE);
  assert.equal((await get(session)).record, B_RECORD_TEXT,
    "pull returns the governing Spark");

  /* A FRESH sign-in — a new session for the same
   * keeper — returns B. The seat changed hands for
   * good. */
  const signIn = await (await post({
    action: "sign-in", email: "flow@example.org", password: pw,
  })).json();
  assert.equal(signIn.ok, true);
  assert.equal((await get(signIn.session)).record, B_RECORD_TEXT,
    "sign-in returns the governing Spark ever after");
});

test("AARON'S ITEMS at the door: the confirmed re-seat of a thinner same-Spark record loses nothing", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env["ACCOUNTS_" + "SESSION_SECRET"] = SECRET;
  const pw = "correct-horse-battery-staple".split("-").join(" ");
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));

  const reg = await (await post({
    action: "register", email: "items@example.org", password: pw, adultConfirmed: true,
  })).json();
  assert.equal(reg.ok, true);

  const save = await (await post({
    action: "spark-save", session: reg.session, record: RICH_WITH_EMBERS,
  })).json();
  assert.equal(save.ok, true);

  /* The re-send, confirmed, passport presented — the
   * record itself thin, as a passport leaves it. */
  const reseat = await (await post({
    action: "spark-save", session: reg.session, record: THIN_SELOR,
    reseat: true, passport: SELOR_CODE,
  })).json();
  assert.equal(reseat.ok, true);
  assert.equal(reseat.merged, true);

  const held = (await (await post({
    action: "spark-get", session: reg.session,
  })).json()).record;
  const rec = Whole.parse(held, Core);
  for (const [id, origin] of Object.entries(RICH_GOODS)) {
    assert.equal(rec.goods[id], origin, `the door keeps ${id} (${origin})`);
  }
  assert.equal(rec.goods["the-whistle-call"], "purchased");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.equal(Whole.firstCardId(rec), "first-card");
  assert.equal(Whole.emberBalance(rec.embers), 80,
    "every Ember movement from either side stands (the ledger counts tenths since the port, Dec 7, 2026: 8.0 Embers)");
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"]);
});

/* --------------------------- AARON'S ITEMS --------------------------- */

test("AARON'S ITEMS: a thinner same-Spark re-seat loses nothing the account holds", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  const saved = await accountsCore.saveSparkRecord(
    store, account.id, RICH_WITH_EMBERS, adapter, NOW);
  assert.equal(saved.ok, true);

  /* The re-send: the same Spark, presented thin — the
   * passport's own shape. */
  const seated = await accountsCore.seatSparkRecord(
    store, account.id, THIN_SELOR, adapter, NOW + 2000);
  assert.equal(seated.ok, true);
  assert.equal(seated.merged, true);

  const readBack = await accountsCore.readSparkRecord(store, account.id);
  const rec = Whole.parse(readBack.record, Core);
  assert.equal(rec.passportCode, SELOR_CODE);
  assert.equal(rec.sealState, "verified", "the union stands sealed");

  /* Every good the account held still stands, under
   * its own origin — and the one new good joined it. */
  for (const [id, origin] of Object.entries(RICH_GOODS)) {
    assert.equal(rec.goods[id], origin, `the account keeps ${id} (${origin})`);
  }
  assert.equal(rec.goods["the-whistle-call"], "purchased",
    "what the thin presentation brought is added, never instead");
  assert.equal(Object.keys(rec.goods).length, 7, "nothing carried was taken back");

  /* Cards, honours, wardrobe, dress, voice, the crew —
   * all still standing. */
  assert.equal(Whole.firstCardId(rec), "first-card", "the First Card stands first");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.deepEqual(rec.honours, ["ember-cap", "star-crown", "river-wrap"]);
  assert.deepEqual(rec.wardrobe, { hat: "moon-circlet", glow: "candle-glow" });
  assert.deepEqual(rec.dress, {
    carried: "the-wayfarers-lantern", trail: "the-long-ribbon",
  });
  assert.equal(rec.voice, SELOR_VOICE);
  assert.deepEqual(rec.team, [{ role: "ember", world: 25 }],
    "the crew member aboard still stands");

  /* The Ember ledger: every movement from either side
   * stands — the purse only ever grows. */
  assert.deepEqual([...rec.embers].sort(), ["c229", "w229", "w230"]);
  assert.equal(Whole.emberBalance(rec.embers), 80,
    "witnessed +3, closed +2, witnessed +3 — the balance is every movement's sum, counted in tenths since the port");

  /* The unknown section survives verbatim, and the
   * composed text carries the standing sections' own
   * words (byte-level where the format allows). */
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"]);
  assert.ok(readBack.record.includes("first-card=earned"));
  assert.ok(readBack.record.includes("the-astrolabe-charm=earned"));
  assert.ok(readBack.record.includes("#X:a-future-section=with-stuff"));
});

test("THE ROUND TRIP HOME: seating A again returns A whole from its resting record — B rests whole", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING, adapter, NOW);
  await accountsCore.seatSparkRecord(
    store, account.id, B_RECORD_TEXT, adapter, NOW + 1000);

  /* A comes home by passport — presented THIN, as a
   * passport presents. Its resting record unions in:
   * A governs again, with everything it carried. */
  const home = await accountsCore.seatSparkRecord(
    store, account.id, THIN_SELOR, adapter, NOW + 2000);
  assert.equal(home.ok, true);
  assert.equal(home.reseated, true);
  assert.equal(home.displaced, B_CODE);

  const governing = await accountsCore.readSparkRecord(store, account.id);
  const rec = Whole.parse(governing.record, Core);
  assert.equal(rec.passportCode, SELOR_CODE, "A governs again");
  for (const [id, origin] of Object.entries(RICH_GOODS)) {
    assert.equal(rec.goods[id], origin, `A's ${id} came home with it`);
  }
  assert.equal(rec.goods["the-whistle-call"], "purchased",
    "and what the thin presentation carried joined it");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.equal(Whole.firstCardId(rec), "first-card");
  assert.deepEqual(rec.honours, ["ember-cap", "star-crown", "river-wrap"]);
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"]);

  /* B rests whole — the very text it governed with. */
  const restingB = await store.getRestingSparkRecord(account.id, B_CODE);
  assert.ok(restingB);
  assert.equal(restingB.text, B_RECORD_TEXT,
    "the newly displaced Spark rests whole, byte-identical");
});

test("a damaged resting copy is refused whole — the presented Spark seats alone, the damaged copy stays resting", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING, adapter, NOW);
  await accountsCore.seatSparkRecord(
    store, account.id, B_RECORD_TEXT, adapter, NOW + 1000);

  /* The resting copy of A is damaged in storage (a
   * letter turned inside its sealed text). */
  const damaged = SEALED_RICH_STRING.replace("first-card", "first-carb");
  await store.putRestingSparkRecord({
    accountId: account.id, passport: SELOR_CODE, text: damaged, updatedAt: NOW + 1500,
  });

  const seated = await accountsCore.seatSparkRecord(
    store, account.id, THIN_SELOR, adapter, NOW + 2000);
  assert.equal(seated.ok, true);
  assert.equal(seated.restingRefused, true,
    "the damaged resting copy was refused, by name");

  const governing = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(governing.record, THIN_SELOR,
    "the presented record seats alone — nothing of the damaged copy was applied");
  const stillResting = await store.getRestingSparkRecord(account.id, SELOR_CODE);
  assert.equal(stillResting.text, damaged,
    "the damaged copy stays resting, unrepaired and undeleted");
});

test("a seating touches nothing else the account holds — its carried lines stand, another account is untouched", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const a = await signedIn(accountsCore, store, "keeper-a@example.org");
  const b = await signedIn(accountsCore, store, "keeper-b@example.org");

  const line = (address, value) => ({
    lineId: accountsCore.lineIdFor(address, value), address, value,
  });
  const pushed = await accountsCore.pushLines(store, a.id, [
    line("journey:day", "sealed-line-one"),
    line("journey:note", "sealed-line-two"),
  ]);
  assert.equal(pushed.ok, true);
  assert.equal(pushed.accepted.length, 2);
  await accountsCore.saveSparkRecord(store, a.id, SEALED_RICH_STRING, adapter, NOW);
  await accountsCore.saveSparkRecord(store, b.id, B_RECORD_TEXT, adapter, NOW);

  await accountsCore.seatSparkRecord(store, a.id, B_RECORD_TEXT, adapter, NOW + 1000);

  const lines = await accountsCore.pullLines(store, a.id);
  assert.equal(lines.ok, true);
  assert.deepEqual(lines.lines.map((l) => l.address).sort(),
    ["journey:day", "journey:note"],
    "the account's carried lines — the seat's neighbours — stand untouched");
  const accountRow = await store.getAccountById(a.id);
  assert.equal(accountRow.email, "keeper-a@example.org",
    "the account itself is the account it was");

  const bSeat = await accountsCore.readSparkRecord(store, b.id);
  assert.equal(bSeat.record, B_RECORD_TEXT,
    "another account's governing record is untouched by the seating");
  assert.equal(await store.getRestingSparkRecord(b.id, SELOR_CODE), null,
    "and no resting copy leaks into another account");
});

test("account end clears the resting seats with the rest of the door's copy", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");
  await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING, adapter, NOW);
  await accountsCore.seatSparkRecord(
    store, account.id, B_RECORD_TEXT, adapter, NOW + 1000);
  assert.ok(await store.getRestingSparkRecord(account.id, SELOR_CODE));

  const ended = await accountsCore.endAccount(store, account);
  assert.equal(ended.ok, true);
  assert.equal(await store.getSparkRecord(account.id), null);
  assert.equal(await store.getRestingSparkRecord(account.id, SELOR_CODE), null,
    "ending the account leaves none of its Spark records behind");
});

/* ------------------------------ THE DEALER --------------------------- */

/* The dealer (docs/assets/js/spark-account-record.js)
 * driven against the REAL accounts core over a double
 * store: the fake door routes each action to the true
 * server road, so what is proven is the whole road —
 * browser dealer, door law, and store — end to end. */
async function liveDealerSeat({ localSeed, localShelf, markerPassport, prepare }) {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");
  if (prepare) {
    await prepare({ accountsCore, store, account, adapter });
  } else {
    await accountsCore.saveSparkRecord(
      store, account.id, SEALED_RICH_STRING, adapter, NOW);
  }

  const backing = new Map([
    ["sof.account.session.v1", "session-double"],
    ["sof.account.id.v1", account.id],
  ]);
  if (localSeed) backing.set("sof.spark.v1", JSON.stringify({ seed: localSeed }));
  if (localShelf) backing.set("sof.spark.goods.v1", JSON.stringify(localShelf));
  if (markerPassport) {
    backing.set("sof.account.seat.v1", JSON.stringify({
      accountId: account.id, passport: markerPassport,
    }));
  }
  const fakeStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };
  const calls = [];
  const savedGlobals = {
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
    SparkAccount: globalThis.SparkAccount,
    SparkCompanion: globalThis.SparkCompanion,
    SparkWholeRecord: globalThis.SparkWholeRecord,
  };
  globalThis.localStorage = fakeStorage;
  globalThis.SparkCompanion = Core;
  globalThis.SparkWholeRecord = Whole;
  globalThis.SparkAccount = {
    session: () => "session-double",
    accountId: () => account.id,
    DOOR: "/.netlify/functions/accounts",
  };
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    let out = { ok: false, reason: "action-unknown" };
    if (body.action === "spark-get") {
      out = await accountsCore.readSparkRecord(store, account.id);
    } else if (body.action === "spark-save") {
      out = await accountsCore.saveSparkRecord(
        store, account.id, body.record, adapter, NOW);
    } else if (body.action === "spark-seat") {
      out = await accountsCore.seatSparkRecord(
        store, account.id, body.record, adapter, NOW);
    }
    return { ok: true, json: () => Promise.resolve(out) };
  };
  const dealer = require(path.join(
    root, "docs/assets/js/spark-account-record.js"));
  return {
    dealer, backing, calls, store, accountsCore, account,
    restore() {
      for (const [k, v] of Object.entries(savedGlobals)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    },
  };
}

test("dealer: THE RESURRECTION, ENDED — a passport-seated Spark takes the account at sign-in", async () => {
  const seat = await liveDealerSeat({
    localSeed: B_SEED, markerPassport: B_CODE,
  });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(result.reseated, true);
    assert.equal(seat.dealer.state().status, "reseated");

    /* The seating was carried to the account through
     * the door's own seat action, with this device's
     * Spark's record. */
    const seatCall = seat.calls.find((c) => c.action === "spark-seat");
    assert.ok(seatCall, "the sync walked the seating road, not the fence");
    assert.equal(Whole.parse(seatCall.record, Core).passportCode, B_CODE);

    /* The account now governs with B… */
    const governing = await seat.accountsCore.readSparkRecord(
      seat.store, seat.account.id);
    assert.equal(Whole.parse(governing.record, Core).passportCode, B_CODE,
      "the account's governing Spark is the passport-seated one");

    /* …A rests whole in the account… */
    const resting = await seat.store.getRestingSparkRecord(
      seat.account.id, SELOR_CODE);
    assert.equal(resting.text, SEALED_RICH_STRING,
      "the displaced Spark's record rests whole, byte-identical");

    /* …and this device stands with B, the Spark the
     * keeper seated — never A again. */
    const deviceWhole = Whole.parse(seat.backing.get("sof.spark.whole.v1"), Core);
    assert.equal(deviceWhole.passportCode, B_CODE);
    assert.equal(JSON.parse(seat.backing.get("sof.spark.v1")).seed, B_SEED);
  } finally {
    seat.restore();
  }
});

test("dealer: no seat marker — a different Spark still stops at the fence, nothing touched", async () => {
  const seat = await liveDealerSeat({ localSeed: B_SEED });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, false);
    assert.equal(seat.dealer.state().status, "different-spark");
    assert.equal(seat.calls.some((c) => c.action === "spark-seat"), false,
      "no seating is attempted without the passport act's marker");
    assert.equal(seat.calls.some((c) => c.action === "spark-save"), false,
      "and nothing is saved over the account's Spark");
    const governing = await seat.accountsCore.readSparkRecord(
      seat.store, seat.account.id);
    assert.equal(governing.record, SEALED_RICH_STRING,
      "the account's Spark stands untouched");
    assert.equal(JSON.parse(seat.backing.get("sof.spark.v1")).seed, B_SEED,
      "the device's own Spark stands untouched");
  } finally {
    seat.restore();
  }
});

test("dealer: AARON'S ITEMS at the door — a fresh passport copy on the device, the rich record in the account, and the items stay", async () => {
  /* The device holds Selor's seed alone — exactly what
   * a passport move-in raises: identity, no carries.
   * The account holds the rich record. */
  const seat = await liveDealerSeat({ localSeed: SELOR_SEED });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(result.merged, true);

    /* On the device: everything the account held is
     * here now. */
    const deviceRec = Whole.parse(seat.backing.get("sof.spark.whole.v1"), Core);
    for (const [id, origin] of Object.entries(RICH_GOODS)) {
      assert.equal(deviceRec.goods[id], origin, `the device keeps ${id}`);
    }
    assert.equal(Object.keys(deviceRec.cards).length, 4);
    assert.equal(Whole.firstCardId(deviceRec), "first-card");
    assert.deepEqual(deviceRec.honours, ["ember-cap", "star-crown", "river-wrap"]);

    /* In the account: the union saved back up still
     * carries every item — the fresh passport copy
     * never thinned it. */
    const governing = await seat.accountsCore.readSparkRecord(
      seat.store, seat.account.id);
    const accountRec = Whole.parse(governing.record, Core);
    for (const [id, origin] of Object.entries(RICH_GOODS)) {
      assert.equal(accountRec.goods[id], origin, `the account keeps ${id}`);
    }
    assert.equal(Object.keys(accountRec.cards).length, 4);
    assert.deepEqual(accountRec.preserved, ["#X:a-future-section=with-stuff"]);
  } finally {
    seat.restore();
  }
});

/* ------------------------- THE SYNC RULING --------------------------- */
/* Aaron, Dec 3, 2026, 08:31 PST: "When you sync your
 * spark with your account. That sync button. It should
 * add all items and everything to your passport that
 * carries your spark. So all your items and spark can
 * be carried on the passport." — sync is a union in
 * BOTH directions, and the passport comes away whole:
 * nothing lives only on the account that the carried
 * record lacks. */

test("THE SYNC RULING at the save door: a thinner same-Spark save can no longer thin the account", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  await accountsCore.saveSparkRecord(
    store, account.id, RICH_WITH_EMBERS, adapter, NOW);
  /* A bare save of the thin record — the road every
   * sync writes through. */
  const saved = await accountsCore.saveSparkRecord(
    store, account.id, THIN_SELOR, adapter, NOW + 1000);
  assert.equal(saved.ok, true);

  const held = await accountsCore.readSparkRecord(store, account.id);
  const rec = Whole.parse(held.record, Core);
  for (const [id, origin] of Object.entries(RICH_GOODS)) {
    assert.equal(rec.goods[id], origin, `the account keeps ${id} (${origin})`);
  }
  assert.equal(rec.goods["the-whistle-call"], "purchased",
    "what the thin save brought is added, never instead");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.equal(Whole.emberBalance(rec.embers), 80);
  assert.deepEqual(rec.team, [{ role: "ember", world: 25 }]);
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"],
    "the union, not the thinner text, is what the account holds");
});

test("THE SYNC RULING: the account richer than the passport — the sync adds everything to the record the passport carries", async () => {
  /* The device carries Selor's seed alone (the
   * passport's fresh shape); the account holds Selor
   * rich, purse and crew aboard. One sync. */
  const seat = await liveDealerSeat({
    localSeed: SELOR_SEED,
    prepare: async ({ accountsCore, store, account, adapter }) => {
      await accountsCore.saveSparkRecord(
        store, account.id, RICH_WITH_EMBERS, adapter, NOW);
    },
  });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(result.merged, true);

    /* The carried record — the one standing on this
     * device under Selor's passport, the one the
     * keeper carries away — now holds EVERYTHING the
     * account held. */
    const carried = Whole.parse(seat.backing.get("sof.spark.whole.v1"), Core);
    assert.equal(carried.passportCode, SELOR_CODE);
    for (const [id, origin] of Object.entries(RICH_GOODS)) {
      assert.equal(carried.goods[id], origin, `the passport carries ${id} (${origin})`);
    }
    assert.equal(Object.keys(carried.cards).length, 4);
    assert.equal(Whole.firstCardId(carried), "first-card");
    assert.deepEqual(carried.honours, ["ember-cap", "star-crown", "river-wrap"]);
    assert.deepEqual(carried.wardrobe, { hat: "moon-circlet", glow: "candle-glow" },
      "the worn state rides the carried record");
    assert.deepEqual(carried.dress, {
      carried: "the-wayfarers-lantern", trail: "the-long-ribbon",
    });
    assert.deepEqual([...carried.embers].sort(), ["c229", "w229"],
      "the Ember ledger rides the carried record");
    assert.equal(Whole.emberBalance(carried.embers), 50);
    assert.deepEqual(carried.team, [{ role: "ember", world: 25 }],
      "the team rides the carried record");
    assert.equal(carried.voice, SELOR_VOICE);
    assert.deepEqual(carried.preserved, ["#X:a-future-section=with-stuff"]);

    /* And the two copies AGREE on the carried
     * sections: the union is one record, not two
     * diverging ones. */
    const governing = await seat.accountsCore.readSparkRecord(
      seat.store, seat.account.id);
    const accountCopy = Whole.parse(governing.record, Core);
    assert.deepEqual(carried.goods, accountCopy.goods);
    assert.deepEqual(carried.cards, accountCopy.cards);
    assert.deepEqual(carried.honours, accountCopy.honours);
    assert.deepEqual(carried.wardrobe, accountCopy.wardrobe);
    assert.deepEqual(carried.dress, accountCopy.dress);
    assert.deepEqual([...carried.embers].sort(), [...accountCopy.embers].sort());
    assert.deepEqual(carried.team, accountCopy.team);
    assert.equal(carried.voice, accountCopy.voice);
    assert.deepEqual(carried.preserved, accountCopy.preserved);
  } finally {
    seat.restore();
  }
});

test("THE SYNC RULING on the re-seat: the seated record is the union, and the record the passport carries away is that same union", async () => {
  /* The account governs with Selor (seated thin);
   * B's RICH record rests in the account from when B
   * governed before. The keeper brings B in by
   * passport — the device holds B's seed and one
   * shelf good, nothing of B's riches — and syncs. */
  const seat = await liveDealerSeat({
    localSeed: B_SEED,
    markerPassport: B_CODE,
    localShelf: [{
      itemId: "the-whistle-call", obtained: "purchased",
      edition: "", issuedMoon: null, issuedPatternDay: null,
      obtainedPatternDay: 230, fromWhom: "The Spark Stall — Stripe checkout",
      chainHash: "def5678",
    }],
    prepare: async ({ accountsCore, store, account, adapter }) => {
      await accountsCore.saveSparkRecord(store, account.id, B_RICH, adapter, NOW);
      const displaced = await accountsCore.seatSparkRecord(
        store, account.id, THIN_SELOR, adapter, NOW + 500);
      assert.equal(displaced.ok, true);
      assert.equal(displaced.displaced, B_CODE);
    },
  });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(result.reseated, true);

    /* The account's governing record is the union:
     * B's resting riches and the device's good, one
     * record. */
    const governing = await seat.accountsCore.readSparkRecord(
      seat.store, seat.account.id);
    const accountCopy = Whole.parse(governing.record, Core);
    assert.equal(accountCopy.passportCode, B_CODE);
    assert.equal(accountCopy.goods["the-seed-pouch"], "gifted",
      "B's resting goods came home");
    assert.equal(accountCopy.goods["the-north-bead"], "earned");
    assert.equal(accountCopy.goods["the-whistle-call"], "purchased",
      "and the device's good joined them");
    assert.equal(accountCopy.cards["first-card"], "earned");
    assert.deepEqual(accountCopy.embers, ["w100"]);
    assert.deepEqual(accountCopy.wardrobe, { glow: "candle-glow" });

    /* The record the passport carries away — standing
     * on this device — is that SAME union, section for
     * section. Nothing lives only on the account. */
    const carried = Whole.parse(seat.backing.get("sof.spark.whole.v1"), Core);
    assert.equal(carried.passportCode, B_CODE);
    assert.deepEqual(carried.goods, accountCopy.goods);
    assert.deepEqual(carried.cards, accountCopy.cards);
    assert.deepEqual(carried.wardrobe, accountCopy.wardrobe);
    assert.deepEqual([...carried.embers].sort(), [...accountCopy.embers].sort());
    assert.deepEqual(carried.team, accountCopy.team);

    /* And Selor, displaced by the seating, rests
     * whole — the very text that governed. */
    const resting = await seat.store.getRestingSparkRecord(
      seat.account.id, SELOR_CODE);
    assert.equal(resting.text, THIN_SELOR,
      "the displaced Spark rests whole, byte-identical");
  } finally {
    seat.restore();
  }
});

/* ---------------------------- the wiring ----------------------------- */

test("the passport door notes the seating — move-in and the return road alike", () => {
  const passportJs = read("docs/assets/js/spark-passport.js");
  const notes = passportJs.match(/dealer\.noteSeat/g) || [];
  assert.ok(notes.length >= 2,
    "both deliberate acts at the door — moving in, and returning — note the seat");
  const dealer = require(path.join(
    root, "docs/assets/js/spark-account-record.js"));
  assert.equal(typeof dealer.noteSeat, "function",
    "the dealer takes the door's note");
});
