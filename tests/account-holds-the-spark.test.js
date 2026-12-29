/*
 * The account holds the Spark (Dec 1, 2026) — the defect
 * fix for the failed record-362 phone proof.
 *
 * Aaron, on his Galaxy A16: he could not find any way to
 * put the bought item on; signing out and back in lost
 * the bought item; and his Spark was lost too, because
 * he had brought it in by passport. His ruling: "The
 * account needs to be updated with the spark you already
 * have. Or update when you get a new spark with your
 * passport. Or update automatically when items are
 * bought etc."
 *
 * What is proven here, end to end over the DOUBLE
 * accounts store and the stall's memory order store
 * (the live-Atlas/Blobs proofs stay owed to the deploy,
 * as every phase before this one has labelled them):
 *
 *  - THE SPARK UPDATE GATE over the account store: the
 *    richest standing Whole Record fixture (sealed)
 *    goes into the account's seat and comes out
 *    BYTE-IDENTICAL, every carried thing accounted for.
 *  - THE SAFETY STAGE: account B reads account A's seat
 *    and gets nothing; a forged account id in the save
 *    body is ignored (the seat is the verified
 *    session's); a signed-out read is refused; a
 *    damaged sealed record is refused whole at the save
 *    door and at the purchase merge; one account never
 *    silently trades one Spark for another.
 *  - The sign-out/sign-in cycle: sign-out drops the
 *    session keys only (the device record untouched,
 *    byte for byte), the stored record survives, and a
 *    fresh session reads it back identical.
 *  - The client dealer: an empty device is RESTORED
 *    from the account (identity seated from the stored
 *    passport, everything carried applied); an account
 *    holding nothing takes the Spark that already
 *    stands; a damaged stored copy is refused whole; a
 *    different Spark on the device is never merged
 *    over.
 *  - Purchases update automatically: the purchase
 *    merge lands a bought good in the stored record,
 *    additions-only, the honester origin standing.
 *  - THE RECOVERY: an order in the exact Dec 1 shape
 *    (passport-stamped, accountId "") is invisible to
 *    my-orders the old way and VISIBLE once the
 *    account's stored-passport road is walked — and
 *    invisible to every other account either way.
 *  - Account end deletes the stored Spark record with
 *    the rest of the door's copy.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

/* The richest standing fixture — the same sealed rich
 * record the Whole Record suite pins (tests/
 * spark-whole-record.test.js), produced by the game's
 * own Java: wardrobe, six goods, dress, four cards
 * (the First Card first), three honours, the seed-born
 * voice, and a preserved section this build does not
 * know. */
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

/* A second Spark, for account B: another seed, another
 * passport, a small sealed record of its own. */
const B_SEED = "spark1-1-1-0-00000000";
const B_CODE = Core.passportCodeFor({ seed: B_SEED });
const B_RECORD_TEXT = Whole.compose(Whole.withSeal({
  passportCode: B_CODE,
  wardrobe: {}, goods: { "the-seed-pouch": "gifted" }, dress: {},
  cards: {}, honours: [], team: [],
  voice: null, voiceProfile: null, versionMark: "2",
  preserved: [], seal: null, sealState: "legacy",
}, Core), Core);

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-01T20:00:00.000Z");

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const engine = recordCore.loadSparkEngine();
  /* The adapter mirrors the production one in
   * netlify/functions/accounts.mjs, whole: validate,
   * union, and the opening the seat stores by. */
  const adapter = {
    validate: (text) => recordCore.validateSparkRecordText(engine, text),
    union: (standing, incoming) => recordCore.unionSparkRecordTexts(engine, standing, incoming),
    open: (text) => recordCore.openRecordText(text),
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

/* ---------------- THE UPDATE GATE over the account store ------------ */

test("UPDATE GATE: a full Whole Record goes into the account store and comes out byte-identical", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  const saved = await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING, adapter, NOW);
  assert.equal(saved.ok, true);
  assert.equal(saved.passport, SELOR_CODE);

  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.ok, true);
  assert.equal(readBack.record, SEALED_RICH_STRING,
    "the stored record is the record that went in, byte for byte");

  /* Every carried thing accounted for. */
  const rec = Whole.parse(readBack.record, Core);
  assert.equal(rec.sealState, "verified");
  assert.deepEqual(rec.wardrobe, { hat: "moon-circlet", glow: "candle-glow" });
  assert.deepEqual(rec.goods, {
    "the-wayfarers-lantern": "purchased",
    "the-seed-pouch": "gifted",
    "the-astrolabe-charm": "earned",
    "the-north-bead": "earned",
    "the-long-ribbon": "purchased",
    "episode-hums---the-first-shelf": "earned",
  });
  assert.deepEqual(rec.dress, {
    carried: "the-wayfarers-lantern", trail: "the-long-ribbon",
  });
  assert.equal(Whole.firstCardId(rec), "first-card", "the First Card stands first");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.deepEqual(rec.honours, ["ember-cap", "star-crown", "river-wrap"]);
  assert.equal(rec.voice, SELOR_VOICE);
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"],
    "the unknown section is preserved verbatim");
});

/* ------------------------- THE SAFETY STAGE ------------------------- */

test("SAFETY: account B requests account A's record and gets nothing", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const a = await signedIn(accountsCore, store, "keeper-a@example.org");
  const b = await signedIn(accountsCore, store, "keeper-b@example.org");

  await accountsCore.saveSparkRecord(store, a.id, SEALED_RICH_STRING, adapter, NOW);

  const bReads = await accountsCore.readSparkRecord(store, b.id);
  assert.equal(bReads.ok, true);
  assert.equal(bReads.record, null,
    "B's seat is B's alone: A's record is never served to B");

  /* B saving B's own record never touches A's seat. */
  const bSaved = await accountsCore.saveSparkRecord(
    store, b.id, B_RECORD_TEXT, adapter, NOW);
  assert.equal(bSaved.ok, true);
  const aReads = await accountsCore.readSparkRecord(store, a.id);
  assert.equal(aReads.record, SEALED_RICH_STRING);
  const bOwn = await accountsCore.readSparkRecord(store, b.id);
  assert.equal(bOwn.record, B_RECORD_TEXT);
});

test("SAFETY: the function takes the account from the verified session only — a forged id in the body is ignored", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  const handler = (await import("../netlify/functions/accounts.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }));

  const regA = await (await post({
    action: "register", email: "handler-a@example.org",
    password: "a-test-password-123", adultConfirmed: true,
  })).json();
  const regB = await (await post({
    action: "register", email: "handler-b@example.org",
    password: "a-test-password-123", adultConfirmed: true,
  })).json();
  assert.equal(regA.ok, true);
  assert.equal(regB.ok, true);

  const saveA = await (await post({
    action: "spark-save", session: regA.session, record: SEALED_RICH_STRING,
  })).json();
  assert.equal(saveA.ok, true);

  /* B asks for a record: B gets B's (empty) seat, never A's. */
  const getB = await (await post({
    action: "spark-get", session: regB.session,
  })).json();
  assert.deepEqual(getB, { ok: true, record: null });

  /* B tries to write over A's seat by naming A's account
   * id in the body: the body is not a road — the write
   * lands in B's own seat, and A's record is untouched. */
  const forge = await (await post({
    action: "spark-save", session: regB.session,
    accountId: regA.accountId, record: B_RECORD_TEXT,
  })).json();
  assert.equal(forge.ok, true);
  const getA = await (await post({
    action: "spark-get", session: regA.session,
  })).json();
  assert.equal(getA.record, SEALED_RICH_STRING,
    "A's stored record is exactly what A saved");
  const getB2 = await (await post({
    action: "spark-get", session: regB.session,
  })).json();
  assert.equal(getB2.record, B_RECORD_TEXT,
    "the forged write landed in the writer's own seat");

  /* Signed out, the seat is never served at all. */
  const anon = await post({ action: "spark-get" });
  assert.equal(anon.status, 401);
  assert.deepEqual(await anon.json(), { ok: false, reason: "session" });

  /* The door's public note speaks the new law. */
  const get = await handler(new Request(
    "https://codexofreality.org/.netlify/functions/accounts"));
  const state = await get.json();
  assert.equal(state.store, "double");
  assert.ok(!/never holds your Spark/.test(state.note),
    "the old law's line is gone from the door's note");
});

test("SAFETY: a damaged sealed record is refused whole at the save door, and nothing is stored", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");

  const damaged = SEALED_RICH_STRING.replace("first-card", "first-carb");
  const refused = await accountsCore.saveSparkRecord(
    store, account.id, damaged, adapter, NOW);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "spark-record-damaged");
  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.record, null, "a refused record leaves no partial copy");

  /* Shape fences: no passport, and past the cap. */
  const noPassport = await accountsCore.saveSparkRecord(
    store, account.id, "#G:the-seed-pouch=purchased", adapter, NOW);
  assert.equal(noPassport.ok, false);
  assert.equal(noPassport.reason, "spark-record-no-passport");
  const tooLarge = await accountsCore.saveSparkRecord(
    store, account.id, SEALED_RICH_STRING + "x".repeat(300 * 1024), adapter, NOW);
  assert.equal(tooLarge.ok, false);
  assert.equal(tooLarge.reason, "spark-record-too-large");
});

/* ---------------- THE DOOR CURE (Dec 29, 2026) ----------------
 * A record that has outgrown the old measure: its plain
 * form stands past the 64 KiB the cap once judged the
 * OPENED record by, so every sync was refused whole
 * (spark-record-too-large) though nothing was wrong with
 * the record. The cure, proven here end to end:
 *  - the door judges the TRAVELLING form, and the travel
 *    cap stands raised (256 KiB of travelling form);
 *  - the record travels packed, at a fraction of its
 *    plain size, and is accepted;
 *  - the seat stores the PLAIN record it opens to, byte
 *    for byte — never the envelope;
 *  - the Spark Update Gate over the store still holds:
 *    what went in comes out identical. */
test("THE DOOR CURE: a record past the old measure travels packed, is accepted, and is stored plain and whole", async () => {
  const { accountsCore, createDoubleStore, recordCore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-grown@example.org");
  const Packed = require(path.join(root, "docs/assets/js/spark-packed-record.js"));

  /* The rich fixture, grown an honest Ember ledger: the
   * same event shapes the record's own grammar speaks,
   * struck through the engine's own compose + seal. */
  const rich = Whole.parse(SEALED_RICH_STRING, Core);
  const events = [];
  for (let i = 0; i < 6000; i++) {
    events.push("s" + (i % 365) + "-v1x" + (1000 + i) + ":" + (1 + (i % 900)));
  }
  rich.embers = events;
  const grown = Whole.compose(Whole.withSeal(rich, Core), Core);
  assert.ok(grown.length > 64 * 1024,
    "the grown record stands past the old 64 KiB measure (" + grown.length + " chars)");

  const packed = Packed.packRecord(grown);
  assert.ok(packed.startsWith("SPK2-"), "the travelling form is the packed form");
  assert.ok(packed.length < grown.length,
    "the packed form travels smaller (" + packed.length + " < " + grown.length + ")");

  const saved = await accountsCore.saveSparkRecord(
    store, account.id, packed, adapter, NOW);
  assert.equal(saved.ok, true, "the packed journey is accepted: " + JSON.stringify(saved));
  assert.equal(saved.passport, SELOR_CODE);

  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.record, grown,
    "the seat holds the plain record, byte for byte — never the envelope");
});

test("SAFETY: one account never silently trades one Spark for another", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");
  await accountsCore.saveSparkRecord(store, account.id, SEALED_RICH_STRING, adapter, NOW);
  const other = await accountsCore.saveSparkRecord(
    store, account.id, B_RECORD_TEXT, adapter, NOW);
  assert.equal(other.ok, false);
  assert.equal(other.reason, "spark-record-other-spark");
  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.record, SEALED_RICH_STRING,
    "the standing Spark's record is untouched by the refused trade");
});

/* ------------------- sign-out / sign-in cycle ----------------------- */

test("sign-out drops the session only — the device record and the stored record both stand; a fresh sign-in reads the Spark back identical", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");
  await accountsCore.saveSparkRecord(store, account.id, SEALED_RICH_STRING, adapter, NOW);

  /* The client, in a vm over a fake window standing
   * with a Spark on it (the suite's standing pattern
   * for page scripts). */
  const vm = require("node:vm");
  const backing = new Map([
    ["sof.account.session.v1", "session-double"],
    ["sof.account.email.v1", "keeper-a@example.org"],
    ["sof.account.id.v1", account.id],
    ["sof.spark.v1", JSON.stringify({ seed: SELOR_SEED })],
    ["sof.spark.whole.v1", SEALED_RICH_STRING],
    ["sof.spark.goods.v1", "[]"],
  ]);
  const fakeStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };
  const sandbox = {
    console, setTimeout, clearTimeout, Promise, JSON, Date, Math,
    localStorage: fakeStorage,
    fetch: () => Promise.reject(new Error("no door in the proof")),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(read("docs/assets/js/spark-account.js"), sandbox, {
    filename: "spark-account.js",
  });
  sandbox.SparkAccount.signOut();
  assert.equal(backing.has("sof.account.session.v1"), false, "the session is gone");
  assert.equal(backing.has("sof.account.email.v1"), false);
  assert.equal(backing.has("sof.account.id.v1"), false);
  assert.equal(backing.get("sof.spark.whole.v1"), SEALED_RICH_STRING,
    "sign-out never touches the device's Spark record");
  assert.equal(backing.get("sof.spark.v1"), JSON.stringify({ seed: SELOR_SEED }),
    "sign-out never touches the Spark's identity seat");

  /* The stored record survives sign-out (it is not
   * session state), and a FRESH sign-in — a new session
   * for the same account — reads it back identical. */
  const again = await signedIn(accountsCore, store, "keeper-a@example.org");
  assert.equal(again.id, account.id);
  const readBack = await accountsCore.readSparkRecord(store, again.id);
  assert.equal(readBack.record, SEALED_RICH_STRING);
});

/* --------------------- purchases update the account ------------------ */

test("purchase merge: a bought good joins the stored record, additions-only, the honester origin standing", async () => {
  const { recordCore, engine } = await server();

  const merged = recordCore.mergePurchasedGoods(engine, SEALED_RICH_STRING, {
    passport: SELOR_CODE, goods: ["the-whistle-call"],
  });
  assert.equal(merged.ok, true);
  const rec = Whole.parse(merged.text, Core);
  assert.equal(rec.sealState, "verified", "the merged record stands sealed");
  assert.equal(rec.goods["the-whistle-call"], "purchased", "the bought good is on the record");
  assert.equal(rec.goods["the-seed-pouch"], "gifted");
  assert.equal(rec.goods["the-astrolabe-charm"], "earned");
  assert.equal(Object.keys(rec.goods).length, 7, "nothing carried was taken back");
  assert.equal(Object.keys(rec.cards).length, 4);
  assert.deepEqual(rec.preserved, ["#X:a-future-section=with-stuff"],
    "the unknown section survives the merge verbatim");

  /* Buying a good the Spark already holds under an
   * honester origin never demotes it: gifted stands
   * over purchased (the engine's standing rank law,
   * earned > gifted > purchased). */
  const again = recordCore.mergePurchasedGoods(engine, SEALED_RICH_STRING, {
    passport: SELOR_CODE, goods: ["the-seed-pouch"],
  });
  assert.equal(again.ok, true);
  assert.equal(Whole.parse(again.text, Core).goods["the-seed-pouch"], "gifted",
    "a purchase never rewrites how a carried good came");
});

test("purchase merge: the stall road lands the good in the buyer's stored record at purchase time", async () => {
  const { accountsCore, createDoubleStore, recordCore, engine, adapter } =
    await server();
  const store = createDoubleStore();
  const a = await signedIn(accountsCore, store, "keeper-a@example.org");
  await accountsCore.saveSparkRecord(store, a.id, SEALED_RICH_STRING, adapter, NOW);

  const order = {
    item: "the-whistle-call", name: "The Whistle Call",
    items: [{ id: "the-whistle-call", name: "The Whistle Call" }],
    passport: SELOR_CODE, accountId: a.id,
    how: "stripe-checkout", rail: "stripe-card",
    receivedAt: "2026-12-01T21:00:00.000Z",
    sessionId: "cs_test_purchase_merge", amountTotalCents: 700, currency: "usd",
  };
  const landed = await recordCore.mergePurchaseIntoStoredRecord(engine, store, order);
  assert.equal(landed.ok, true);
  const held = await store.getSparkRecord(a.id);
  assert.equal(Whole.parse(held.text, Core).goods["the-whistle-call"], "purchased");

  /* An account with NO stored record yet: the purchase
   * seeds one from the order's own passport, so the
   * item is on the account before the keeper next
   * brings their Spark. */
  const c = await signedIn(accountsCore, store, "keeper-c@example.org");
  const seeded = await recordCore.mergePurchaseIntoStoredRecord(engine, store, {
    ...order, accountId: c.id, sessionId: "cs_test_purchase_seed",
  });
  assert.equal(seeded.ok, true);
  const seedHeld = await store.getSparkRecord(c.id);
  const seedRec = Whole.parse(seedHeld.text, Core);
  assert.equal(seedRec.passportCode, SELOR_CODE);
  assert.equal(seedRec.goods["the-whistle-call"], "purchased");
  assert.equal(seedRec.sealState, "verified");

  /* A guest order (no account, no seat) is a plain
   * no-op: nothing is written anywhere. */
  const guest = await recordCore.mergePurchaseIntoStoredRecord(engine, store, {
    ...order, accountId: "", passport: B_CODE, sessionId: "cs_test_guest",
  });
  assert.equal(guest.ok, false);
  assert.equal(guest.reason, "no-account");

  /* A DAMAGED stored record is refused whole by the
   * merge: the stored text stands untouched. */
  const d = await signedIn(accountsCore, store, "keeper-d@example.org");
  const damaged = SEALED_RICH_STRING.replace("first-card", "first-carb");
  await store.putSparkRecord({
    accountId: d.id, passport: SELOR_CODE, text: damaged, updatedAt: NOW,
  });
  const refused = await recordCore.mergePurchaseIntoStoredRecord(engine, store, {
    ...order, accountId: d.id, sessionId: "cs_test_damaged_merge",
  });
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "spark-record-damaged");
  assert.equal((await store.getSparkRecord(d.id)).text, damaged,
    "the damaged record was not laundered into a fresh seal");
});

/* ------------------------------ RECOVERY ----------------------------- */

test("RECOVERY: the Dec 1 order shape — passport-stamped, no account stamp — re-attaches through the account's stored Spark", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const stallCore = await import("../netlify/functions/lib/stall-core.mjs");
  const accounts = createDoubleStore();
  const a = await signedIn(accountsCore, accounts, "keeper-a@example.org");
  const b = await signedIn(accountsCore, accounts, "keeper-b@example.org");
  await accountsCore.saveSparkRecord(accounts, a.id, SEALED_RICH_STRING, adapter, NOW);
  await accountsCore.saveSparkRecord(accounts, b.id, B_RECORD_TEXT, adapter, NOW);

  /* The order as the stall's webhook wrote it on
   * Dec 1, before account-stamping existed: the good,
   * the Spark's passport, accountId "" — nothing else
   * of Aaron's is in this fixture, and no payment
   * detail beyond what the order book itself keeps. */
  const orders = new stallCore.MemoryOrderStore();
  const recorded = await stallCore.recordOrder(orders, {
    item: "the-seed-pouch", name: "The Seed Pouch",
    items: [{ id: "the-seed-pouch", name: "The Seed Pouch" }],
    passport: SELOR_CODE, accountId: "",
    how: "stripe-checkout", rail: "stripe-card",
    receivedAt: "2026-12-01T19:03:00.000Z",
    sessionId: "cs_test_dec1_shape", amountTotalCents: 200, currency: "usd",
  });
  assert.equal(recorded.ok, true);

  /* The old failure, reproduced: signed in, presenting
   * no device passport (the device record is gone),
   * the order does not show. */
  const oldWay = await stallCore.readMyOrders(orders, {
    accountId: a.id, passport: "",
  });
  assert.equal(oldWay.ok, true);
  assert.equal(oldWay.orders.length, 0,
    "without the stored-passport road, the Dec 1 order stays invisible — the defect as Aaron met it");

  /* The heal: the function resolves the passport of
   * the record the account holds, and the order
   * re-attaches to the account that holds that Spark. */
  const heldSeat = await accounts.getSparkRecord(a.id);
  const healed = await stallCore.readMyOrders(orders, {
    accountId: a.id, passport: "", storedPassport: heldSeat.passport,
  });
  assert.equal(healed.orders.length, 1);
  assert.deepEqual(healed.orders[0].items,
    [{ id: "the-seed-pouch", name: "The Seed Pouch" }]);
  assert.equal(healed.orders[0].sessionId, "cs_test_dec1_shape");

  /* And never to another account: B's stored passport
   * is a different Spark's, and the order stays B's
   * invisible. */
  const bSeat = await accounts.getSparkRecord(b.id);
  const forB = await stallCore.readMyOrders(orders, {
    accountId: b.id, passport: "", storedPassport: bSeat.passport,
  });
  assert.equal(forB.orders.length, 0);
});

/* ------------------------- account end ------------------------------- */

test("account end deletes the stored Spark record with the rest of the door's copy", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-a@example.org");
  await accountsCore.saveSparkRecord(store, account.id, SEALED_RICH_STRING, adapter, NOW);
  const ended = await accountsCore.endAccount(store, account);
  assert.equal(ended.ok, true);
  assert.equal(await store.getSparkRecord(account.id), null,
    "ending the account deletes the Spark record it held — the consequence the account page now names in plain words");
  const readBack = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(readBack.record, null);
});

/* --------------------- the client dealer ----------------------------- */

/* The dealer (docs/assets/js/spark-account-record.js)
 * is a UMD whose root is globalThis: the seat below
 * stands the page's world on the globals — a fake
 * storage, a fake door — and drives the REAL module. */
function dealerSeat({ stored, localSeed, localShelf }) {
  const backing = new Map();
  if (localSeed) backing.set("sof.spark.v1", JSON.stringify({ seed: localSeed }));
  if (localShelf) backing.set("sof.spark.goods.v1", JSON.stringify(localShelf));
  const fakeStorage = {
    getItem: (k) => (backing.has(k) ? backing.get(k) : null),
    setItem: (k, v) => backing.set(k, String(v)),
    removeItem: (k) => backing.delete(k),
  };
  const calls = [];
  let savedText = null;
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
    DOOR: "/.netlify/functions/accounts",
  };
  globalThis.fetch = (url, init) => {
    const body = JSON.parse(init.body);
    calls.push(body);
    if (body.action === "spark-get") {
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ ok: true, record: stored }),
      });
    }
    if (body.action === "spark-save") {
      savedText = body.record;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ ok: true, passport: SELOR_CODE }),
      });
    }
    return Promise.resolve({
      ok: false, json: () => Promise.resolve({ ok: false }),
    });
  };
  const dealer = require(path.join(
    root, "docs/assets/js/spark-account-record.js"));
  return {
    dealer, backing, calls,
    getSaved: () => savedText,
    restore() {
      for (const [k, v] of Object.entries(savedGlobals)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    },
  };
}

test("dealer: an empty device is restored from the account — the Spark is simply there after sign-in", async () => {
  const seat = dealerSeat({ stored: SEALED_RICH_STRING, localSeed: null });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(result.restored, true);
    assert.equal(seat.dealer.state().status, "restored");
    /* Identity seated from the stored record's own
     * passport — the same Spark, seed for seed. */
    const seated = JSON.parse(seat.backing.get("sof.spark.v1"));
    assert.equal(seated.seed, SELOR_SEED);
    /* Everything carried came with it. */
    const wholeText = seat.backing.get("sof.spark.whole.v1");
    const rec = Whole.parse(wholeText, Core);
    assert.equal(rec.passportCode, SELOR_CODE);
    assert.equal(rec.goods["the-wayfarers-lantern"], "purchased");
    assert.equal(rec.goods["the-astrolabe-charm"], "earned");
    assert.equal(Object.keys(rec.cards).length, 4);
    const shelf = JSON.parse(seat.backing.get("sof.spark.goods.v1"));
    assert.ok(shelf.some((e) => (e.itemId || e.id) === "the-wayfarers-lantern"),
      "the restored goods stand on the device shelf too");
  } finally {
    seat.restore();
  }
});

test("dealer: an account holding nothing takes the Spark that already stands — updated with the spark you already have", async () => {
  const seat = dealerSeat({
    stored: null,
    localSeed: SELOR_SEED,
    localShelf: [{
      itemId: "the-whistle-call", obtained: "purchased",
      edition: "", issuedMoon: null, issuedPatternDay: null,
      obtainedPatternDay: 229, fromWhom: "The Spark Stall — Stripe checkout",
      chainHash: "abc1234",
    }],
  });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, true);
    assert.equal(seat.dealer.state().status, "saved");
    const saveCall = seat.calls.find((c) => c.action === "spark-save");
    assert.ok(saveCall, "the local record was offered to the account");
    const rec = Whole.parse(saveCall.record, Core);
    assert.equal(rec.passportCode, SELOR_CODE);
    assert.equal(rec.goods["the-whistle-call"], "purchased",
      "the bought good rides the record the account now holds");
    assert.equal(rec.sealState, "verified");
  } finally {
    seat.restore();
  }
});

test("dealer: a damaged stored copy is refused whole — nothing is seated, nothing is applied", async () => {
  const damaged = SEALED_RICH_STRING.replace("first-card", "first-carb");
  const seat = dealerSeat({ stored: damaged, localSeed: null });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, false);
    assert.equal(seat.dealer.state().status, "damaged-refused");
    assert.equal(seat.backing.has("sof.spark.v1"), false,
      "no Spark was seated from a damaged copy");
    assert.equal(seat.backing.has("sof.spark.whole.v1"), false,
      "nothing of the damaged copy was applied");
  } finally {
    seat.restore();
  }
});

test("dealer: a different Spark on this device is never merged over — nothing is touched", async () => {
  const seat = dealerSeat({ stored: SEALED_RICH_STRING, localSeed: B_SEED });
  try {
    const result = await seat.dealer.syncNow();
    assert.equal(result.ok, false);
    assert.equal(seat.dealer.state().status, "different-spark");
    assert.equal(JSON.parse(seat.backing.get("sof.spark.v1")).seed, B_SEED,
      "the device's own Spark stands untouched");
    assert.equal(seat.backing.has("sof.spark.whole.v1"), false);
    assert.equal(seat.calls.some((c) => c.action === "spark-save"), false,
      "nothing was saved over the account's Spark either");
  } finally {
    seat.restore();
  }
});

/* ------------------------- the page shape ---------------------------- */

test("the shelf stands in the Your Spark room, and the Carrying room points to it", () => {
  const html = read("docs/companions.html");
  const sparkPanel = html.indexOf('data-room-panel="spark"');
  const stallPanel = html.indexOf('data-room-panel="stall"');
  const carryingPanel = html.indexOf('data-room-panel="carrying"');
  const shelfSeat = html.indexOf('id="what-you-have"');
  assert.ok(sparkPanel > -1 && stallPanel > sparkPanel && carryingPanel > stallPanel);
  assert.ok(shelfSeat > sparkPanel && shelfSeat < stallPanel,
    "What you have stands in the default room, right under the Spark");
  const carrying = html.slice(carryingPanel, html.indexOf('data-room-panel="about"'));
  assert.ok(!carrying.includes('id="what-you-have"'),
    "the shelf no longer hides in the Carrying room");
  assert.ok(carrying.includes("stands in the\n          Your Spark room")
      || /Your Spark room, right under your Spark/.test(carrying),
    "the Carrying room points the keeper to the shelf's new seat");
  // Re-pinned Dec 3, 2026 (hearth-life build): the dealer's
  // restore return now leaves the Hearth its welcome mark, so
  // its cache stamp moves to 20261203-1.
  assert.ok(html.includes("spark-account-record.js?v=20261211-1"),
    "the account-record dealer stands on the Companions page");
});

test("the account page names the Spark consequence of ending the account, and loads the dealer", () => {
  const html = read("docs/account.html");
  assert.ok(html.includes("the copy of your Spark's record your account holds"),
    "ending the account names the stored Spark record before it runs (Safety §5)");
  assert.ok(html.includes('id="spark-account-record-note"'),
    "the dealer's plain-words note has a seat on the account page");
  assert.ok(html.includes("spark-account-record.js?v=20261211-1"));
  assert.ok(!html.includes("The account never holds who your Spark is"),
    "the old law's copy is gone from the account page");
});

test("the function's bundle carries the record engine's files", () => {
  const toml = read("netlify.toml");
  assert.ok(toml.includes('"docs/assets/js/spark-companion.js"'));
  assert.ok(toml.includes('"docs/assets/js/spark-whole-record.js"'));
});
