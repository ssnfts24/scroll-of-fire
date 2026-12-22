/*
 * THE RECORD CANONICAL CURE (Dec 18, 2026) — the site side.
 *
 * The live seating round proved a real defect: a copy of a
 * Whole Record composed by THIS site's own road (its #E
 * section in the canonical interleaved order, its seal
 * standing over its stored body) was refused whole by
 * Sparkfellow's Gate as "damaged", because the app's port
 * composed the Ember ledger in a different order. The cure
 * stands on one distinction, proven here:
 *
 *  - a record whose seal fails over the canonical recompose
 *    but STANDS over the text exactly as stored is FOREIGN
 *    (whole, written in another surface's order) — it is
 *    read, it unions, and the write that follows composes
 *    it canonically, which is the heal;
 *  - a record whose seal stands over neither is DAMAGED
 *    and is refused whole, in the words it has always had.
 *
 * The pinned vectors are real cross-port outputs, shared
 * with the app's RecordCanonicalCheck: BASE/SEAL/SITE_TEXT
 * were composed and sealed by this site's own engine;
 * OLD_TEXT is what Sparkfellow 1.28.4 itself composed from
 * the same carried set (grouped deep embers, sealed over
 * that body — whole, but in the app's old deviant order).
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

const PASSPORT = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const BASE =
  PASSPORT +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#E:y2026:120,c100,g100a,p100a,s100-abcd1234:5,w100,v6-1,v6-1d,v6-2,v6-2o,v6-2p,v7-1,v7-1d,k12a,t25,m1,fwayfarers-notes" +
  "#T:lantern-friend@6" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";
const SEAL = "c2482ceb7a4195ed6235b4545da4ed86f907d9f0d0ec83c3e397cafbfe92ab98";
/* The account store's shape: the seal appended at the tail
 * (the accounts core's own stored form). */
const SITE_TEXT = BASE + "#S:" + SEAL;
/* The engines' compose shape: the seal after the passport. */
const APP_TEXT = PASSPORT + "#S:" + SEAL + BASE.slice(PASSPORT.length);
/* Sparkfellow 1.28.4's own compose of the same carried set. */
const OLD_TEXT =
  PASSPORT +
  "#S:7c70c20f0c76a10fd5522786df1297aa29767c990e4bb411c8f84b54004a68fe" +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#E:m1,k12a,t25,c100,g100a,p100a,s100-abcd1234:5,w100,y2026:120,v6-1,v6-2,v7-1,fwayfarers-notes,v6-1d,v6-2o,v6-2p,v7-1d" +
  "#T:lantern-friend@6" +
  "#V:v1.95.95.34.5.6.7.6" +
  "#R:2";
const DAMAGED_TEXT = SITE_TEXT.replace("moon-circlet", "moon-circletx");

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}

/* ---------------- the cross-port vector ---------------- */

test("the site composes the pinned base, and both seal seats verify", () => {
  const rec = Whole.parse(SITE_TEXT, Core);
  assert.equal(rec.sealState, "verified");
  assert.equal(Whole.baseText(rec, Core), BASE,
    "the composed base is byte-identical to the pinned canonical base");
  assert.equal(rec.seal, SEAL, "the seal over that base is the pinned seal");
  const appShaped = Whole.parse(APP_TEXT, Core);
  assert.equal(appShaped.sealState, "verified",
    "the app-shaped text (seal after the passport) verifies here too");
  assert.equal(Whole.baseText(appShaped, Core), BASE);
});

test("sealStandsOverStoredBody tells a foreign shape from damage", () => {
  assert.equal(Whole.sealStandsOverStoredBody(SITE_TEXT), true);
  assert.equal(Whole.sealStandsOverStoredBody(APP_TEXT), true);
  assert.equal(Whole.sealStandsOverStoredBody(OLD_TEXT), true,
    "1.28.4's text is whole: its seal stands over its stored body");
  assert.equal(Whole.sealStandsOverStoredBody(DAMAGED_TEXT), false,
    "a changed letter with the old seal stands over nothing");
  const old = Whole.parse(OLD_TEXT, Core);
  assert.equal(old.sealState, "damaged",
    "over THIS surface's recompose, 1.28.4's order does not verify");
  assert.equal(old.sealOverStored, true,
    "…and the parse names it foreign, not damaged");
  const damaged = Whole.parse(DAMAGED_TEXT, Core);
  assert.equal(damaged.sealState, "damaged");
  assert.equal(damaged.sealOverStored, false);
});

/* ---------------- the receiving road's words ---------------- */

test("previewIncoming offers a foreign copy and refuses a damaged one", () => {
  const foreign = Whole.previewIncoming(memoryStorage(), Core, OLD_TEXT);
  assert.equal(foreign.readable, true, "a foreign copy is offered");
  assert.equal(foreign.foreign, true);
  assert.ok(!/damaged/i.test(foreign.summary),
    "the words never call a whole copy damaged: " + foreign.summary);
  assert.ok(/another surface's order/.test(foreign.summary),
    "the words name the true shape: " + foreign.summary);

  const damaged = Whole.previewIncoming(memoryStorage(), Core, DAMAGED_TEXT);
  assert.equal(damaged.readable, false, "a damaged copy is refused whole");
  assert.equal(damaged.summary, "This copy is damaged — nothing was brought in.");
});

/* ---------------- the server doors ---------------- */

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const engine = recordCore.loadSparkEngine();
  const adapter = {
    validate: (text) => recordCore.validateSparkRecordText(engine, text),
    union: (a, b) => recordCore.unionSparkRecordTexts(engine, a, b),
  };
  return { accountsCore, createDoubleStore, recordCore, engine, adapter };
}

const SECRET = "test-session-secret-not-a-credential";
const NOW = Date.parse("2026-12-18T20:00:00.000Z");

async function signedIn(accountsCore, store, email) {
  const req = await accountsCore.requestMagicLink(
    store, { email, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await accountsCore.verifyMagicLink(
    store, { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver.account;
}

test("the save door holds a foreign record and still refuses damage", async () => {
  const { recordCore, engine } = await server();
  const foreign = recordCore.validateSparkRecordText(engine, OLD_TEXT);
  assert.equal(foreign.ok, true, "a foreign record may be held");
  assert.equal(foreign.sealState, "foreign");
  const damaged = recordCore.validateSparkRecordText(engine, DAMAGED_TEXT);
  assert.equal(damaged.ok, false);
  assert.equal(damaged.reason, "spark-record-damaged");
});

test("a union with a foreign side heals it into canonical compose", async () => {
  const { recordCore, engine } = await server();
  const healed = recordCore.unionSparkRecordTexts(engine, SITE_TEXT, OLD_TEXT);
  assert.equal(healed.ok, true);
  const rec = Whole.parse(healed.text, Core);
  assert.equal(rec.sealState, "verified",
    "the union's result verifies under the canonical compose");
  assert.ok(rec.embers.includes("v6-1d") && rec.embers.includes("v7-1d"),
    "the deep movements stand in the healed record");
  assert.equal(
    rec.embers.indexOf("v6-1d"), rec.embers.indexOf("v6-1") + 1,
    "…interleaved beside their plain twins, the canonical order");
  const refused = recordCore.unionSparkRecordTexts(engine, SITE_TEXT, DAMAGED_TEXT);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, "spark-record-damaged");
});

/* The merge cure at the door (Dec 21, 2026): the union's
 * answer carries the reckoning — contested slots named by
 * item id — and the union's text keeps the standing item
 * worn with the displaced item carried, never dropped. */
test("the door's union reports contested slots by item id, and its text drops nothing", async () => {
  const { recordCore, engine } = await server();
  const standing = PASSPORT + "#W:hat=star-crown#D:wrap=the-hearth-wrap#R:2";
  const incoming = PASSPORT + "#W:hat=moon-circlet#D:wrap=the-storm-wrap#R:2";
  const union = recordCore.unionSparkRecordTexts(engine, standing, incoming);
  assert.equal(union.ok, true);
  /* The engine answers from its vm realm — compare by value. */
  assert.deepEqual(JSON.parse(JSON.stringify(union.report.contested)), [
    { section: "wardrobe", slot: "hat", kept: "star-crown", carried: "moon-circlet" },
    { section: "dress", slot: "wrap", kept: "the-hearth-wrap", carried: "the-storm-wrap" }
  ], "the report names what the union did, item by item");
  const rec = Whole.parse(union.text, Core);
  assert.equal(rec.wardrobe.hat, "star-crown", "the standing piece stays worn");
  assert.equal(rec.dress.wrap, "the-hearth-wrap", "the standing wrap stays dressed");
  assert.equal(rec.unknownGoods["moon-circlet"], "earned", "the displaced piece is carried");
  assert.equal(rec.goods["the-storm-wrap"], "earned", "the displaced wrap is carried");
});

/* ------------- the disposition of a displaced copy ------------- */

test("DISPOSITION: a displaced record rests whole and returns by its passport", async () => {
  const { accountsCore, createDoubleStore, adapter } = await server();
  const store = createDoubleStore();
  const account = await signedIn(accountsCore, store, "keeper-cure@example.org");

  /* Spark A (Selor, the fixture) saved into the empty seat:
   * stored verbatim — the byte-identical road untouched. */
  const saved = await accountsCore.saveSparkRecord(
    store, account.id, SITE_TEXT, adapter, NOW);
  assert.equal(saved.ok, true);
  const before = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(before.record, SITE_TEXT);

  /* Spark B seats by the door's own deliberate act. */
  const B_SEED = "spark1-3-87-2-cure0001";
  const B_CODE = Core.passportCodeFor({ seed: B_SEED });
  const B_TEXT = Whole.compose(Whole.withSeal({
    passportCode: B_CODE,
    wardrobe: {}, goods: { "the-seed-pouch": "gifted" }, dress: {},
    cards: {}, honours: [], team: [], embers: ["w100"],
    voice: null, voiceProfile: null, versionMark: "2",
    preserved: [], seal: null, sealState: "legacy",
  }, Core), Core);
  const seated = await accountsCore.seatSparkRecord(
    store, account.id, B_TEXT, adapter, NOW + 2000);
  assert.equal(seated.ok, true);
  assert.equal(seated.displaced, PASSPORT,
    "the seating names the Spark it displaced");

  /* A's copy rests whole under its own passport —
   * byte-identical, nothing of it lost or rewritten. */
  const resting = await store.getRestingSparkRecord(account.id, PASSPORT);
  assert.ok(resting, "the displaced record stands in the resting seat");
  assert.equal(resting.text, SITE_TEXT,
    "the resting copy is the displaced record, byte for byte");

  /* B governs now. */
  const governing = await accountsCore.readSparkRecord(store, account.id);
  assert.equal(Whole.parse(governing.record, Core).passportCode, B_CODE);

  /* A's passport brings A back: the resting copy unions
   * home, and B now rests whole in its turn. */
  const back = await accountsCore.seatSparkRecord(
    store, account.id, SITE_TEXT, adapter, NOW + 3000);
  assert.equal(back.ok, true);
  assert.equal(back.displaced, B_CODE);
  const home = await accountsCore.readSparkRecord(store, account.id);
  const homeRec = Whole.parse(home.record, Core);
  assert.equal(homeRec.passportCode, PASSPORT);
  assert.equal(homeRec.sealState, "verified");
  assert.ok(homeRec.embers.includes("v6-1d"),
    "everything A carried came home with it");
  const bResting = await store.getRestingSparkRecord(account.id, B_CODE);
  assert.ok(bResting && bResting.text.includes("the-seed-pouch"),
    "B rests whole in its turn — preserved, never deleted");
});
