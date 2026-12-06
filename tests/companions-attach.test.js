/*
 * The Companions equip act (Dec 5, 2026) — Aaron's report:
 * his Spark was not where its item was, and the owned
 * shelf's card said the item was attached with no clear
 * way to attach or detach it. Until this build, the Whole
 * Record's dressing (#D — the actual equip state for site
 * goods) had no writer on the site at all: the shelf's
 * "On your Spark" was printed for every good standing on
 * the device, worn or not, and the home figure drew no
 * goods.
 *
 * These proofs drive the REAL functions at node level:
 * the record module's equip act (channelOf / withDress),
 * the shelf core's lineage write, and the record's own
 * storage road (refreshStored / writeStored) over a fake
 * storage — the same sequence the page's buttons run.
 *
 * THE SPARK UPDATE GATE, by name: a rich Whole Record
 * goes in; an equip change is made; the record comes out
 * identical apart from the dressing itself; the change
 * is undone; the record comes out BYTE-IDENTICAL to what
 * went in, seal included. Every carried thing accounted
 * for, origins preserved verbatim.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const Shelf = require(path.join(root, "docs/assets/js/spark-goods-shelf-core.js"));

const catalogue = JSON.parse(read("docs/assets/data/spark-goods.json"));
const byId = {};
catalogue.items.forEach((it) => { byId[it.id] = it; });

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6";
/* The game's pinned Whole Record (IdentityHarness), the
 * same string spark-whole-record.test.js pins: wardrobe,
 * goods with origins, a standing dressing, cards, honours,
 * the seed-born voice. */
const WHOLE_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2";

const CLASP = "the-cloak-clasp-of-the-road";
const LANTERN = "the-wayfarers-lantern";
const SCARF = "the-kind-scarf";

function fakeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

/* ------------------------- channels ------------------------- */

test("channelOf: the dressing's channels, and only those", () => {
  assert.equal(Whole.channelOf(LANTERN), "carried");
  assert.equal(Whole.channelOf(CLASP), "worn");
  assert.equal(Whole.channelOf("the-long-ribbon"), "trail");
  assert.equal(Whole.channelOf("the-hearth-wrap"), "wrap");
  assert.equal(Whole.channelOf("observatory-night"), "theme");
  assert.equal(Whole.channelOf("the-arrival-bell"), "sound");
  assert.equal(Whole.channelOf("your-spark-in-stickers"), null,
    "a sticker sheet is held out, never worn — no channel");
  assert.equal(Whole.channelOf("the-keepers-bench"), null,
    "a home piece stands at home — no channel");
  assert.equal(Whole.channelOf("moon-circlet"), null,
    "a game wardrobe id is #W's business, not the dressing's");
  assert.equal(Whole.channelOf("no-such-good"), null);
});

/* --------------------- THE UPDATE GATE ---------------------- */

test("UPDATE GATE (equip): the record comes out identical apart from the dressing", () => {
  const recIn = Whole.parse(WHOLE_STRING, Core);
  const attached = Whole.withDress(recIn, CLASP, true);
  assert.equal(attached.dress.worn, CLASP, "the clasp stands in the worn channel");
  assert.equal(attached.dress.carried, LANTERN, "the standing dressing is untouched");
  assert.equal(attached.dress.trail, "the-long-ribbon");

  const sealedText = Whole.compose(Whole.withSeal(attached, Core), Core);
  const recOut = Whole.parse(sealedText, Core);
  assert.equal(recOut.sealState, "verified", "the resealed record verifies");

  /* Every carried thing accounted for, apart from #D. */
  assert.equal(recOut.passportCode, recIn.passportCode);
  assert.deepEqual(recOut.wardrobe, recIn.wardrobe);
  assert.deepEqual(recOut.goods, recIn.goods, "goods and origins preserved verbatim");
  assert.deepEqual(recOut.cards, recIn.cards);
  assert.deepEqual(recOut.honours, recIn.honours);
  assert.deepEqual(recOut.team, recIn.team);
  assert.deepEqual(recOut.embers, recIn.embers);
  assert.equal(recOut.voice, recIn.voice);
  assert.equal(recOut.versionMark, recIn.versionMark);
  assert.deepEqual(recOut.preserved, recIn.preserved);
});

test("UPDATE GATE (equip): attach then detach returns the record byte-identical, seal included", () => {
  const recIn = Whole.parse(WHOLE_STRING, Core);
  const before = Whole.compose(Whole.withSeal(recIn, Core), Core);
  const attached = Whole.withDress(recIn, CLASP, true);
  const detached = Whole.withDress(attached, CLASP, false);
  const after = Whole.compose(Whole.withSeal(detached, Core), Core);
  assert.equal(after, before,
    "putting a good on and taking it off leaves the record exactly as it stood");
  assert.equal(Whole.baseText(detached, Core), Whole.baseText(recIn, Core));
});

test("equip: one good per channel — the standing good steps down to the shelf", () => {
  const recIn = Whole.parse(WHOLE_STRING, Core);
  const withScarf = Whole.withDress(recIn, SCARF, true);
  assert.equal(withScarf.dress.worn, SCARF);
  const withClasp = Whole.withDress(withScarf, CLASP, true);
  assert.equal(withClasp.dress.worn, CLASP);
  assert.ok(!Object.values(withClasp.dress).includes(SCARF),
    "the scarf is carried still, just not worn — detach is not un-owning");
  assert.equal(withClasp.goods[LANTERN], "purchased", "the goods never move");
});

test("equip: taking off clears only its own channel, and only when it stands there", () => {
  const recIn = Whole.parse(WHOLE_STRING, Core);
  const noLantern = Whole.withDress(recIn, LANTERN, false);
  assert.deepEqual(noLantern.dress, { trail: "the-long-ribbon" });
  const noClasp = Whole.withDress(recIn, CLASP, false);
  assert.deepEqual(noClasp.dress, recIn.dress,
    "taking off a good that is not worn changes nothing");
});

test("equip: goods with no channel cannot be put on, and the act is a no-op", () => {
  const recIn = Whole.parse(WHOLE_STRING, Core);
  assert.deepEqual(Whole.withDress(recIn, "your-spark-in-stickers", true).dress, recIn.dress);
  assert.deepEqual(Whole.withDress(recIn, "the-keepers-bench", true).dress, recIn.dress);
  assert.equal(Whole.withDress(null, CLASP, true), null);
});

/* --------------- Aaron's road, end to end ------------------ */

test("the page's road: shelf write home, equip, account refresh, detach — the record whole throughout", () => {
  const storage = fakeStorage();
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  storage.setItem(Core.STORAGE_KEY, JSON.stringify(sparkRecord));

  /* The good comes home first — the shelf core's lineage
   * write, the same one the stall's return flow uses. */
  const entry = Shelf.attachGood(storage, CLASP, byId[CLASP],
    { sessionId: "cs_test" }, { moon: 9, patternDay: 233 });
  assert.ok(entry && entry.obtained === "purchased", "the clasp stands on the device shelf");

  /* The record assembles through its own road, and the
   * text that stands before the equip act is remembered. */
  const standing = Whole.refreshStored(storage, Core);
  assert.equal(standing.goods[CLASP], "purchased");
  assert.deepEqual(standing.dress, {});
  const textBefore = Whole.readStored(storage);

  /* Put on — the exact sequence the card's button runs. */
  const rec = Whole.refreshStored(storage, Core);
  Whole.writeStored(storage,
    Whole.compose(Whole.withSeal(Whole.withDress(rec, CLASP, true), Core), Core));
  const worn = Whole.parse(Whole.readStored(storage), Core);
  assert.equal(worn.dress.worn, CLASP, "the record now wears the clasp");
  assert.equal(worn.goods[CLASP], "purchased", "its origin never moved");
  assert.equal(worn.sealState, "verified");

  /* The account save reads through refreshStored — the
   * wearing must survive that road, or it is not saved. */
  const refreshed = Whole.refreshStored(storage, Core);
  assert.equal(refreshed.dress.worn, CLASP, "the refresh road keeps the wearing");

  /* Take off — and the stored record is byte-identical
   * to what stood before the equip act. */
  const rec2 = Whole.refreshStored(storage, Core);
  Whole.writeStored(storage,
    Whole.compose(Whole.withSeal(Whole.withDress(rec2, CLASP, false), Core), Core));
  assert.equal(Whole.readStored(storage), textBefore,
    "after detach, the stored record is exactly what stood before attach");
});

/* --------------------- the page wiring ---------------------- */

test("wiring: the shelf offers one clear control per state, in plain words", () => {
  const shelf = read("docs/assets/js/companions-owned-shelf.js");
  assert.match(shelf, /data-put-on/, "the put-on control stands");
  assert.match(shelf, /data-take-off/, "the take-off control stands");
  assert.match(shelf, />Take it off</, "detach is named in plain words");
  assert.match(shelf, /Yours — not on your Spark/, "the unworn state says so");
  assert.match(shelf, /On your Spark/, "the worn state keeps its settled words");
  assert.match(shelf, /Whole\.withDress/, "the equip write goes through the record's own act");
  assert.match(shelf, /sof:spark-dress-changed/, "the shelf announces the change to the figure");
});

test("wiring: the home figure dresses from the record, through the one stage road", () => {
  const page = read("docs/assets/js/spark-companions-page.js");
  assert.match(page, /paintDressedArt/, "the dressed figure has its painter");
  assert.match(page, /SparkStallStage/, "it dresses through the stall stage's road, no second road");
  assert.match(page, /sof:spark-dress-changed/, "it answers the shelf's announcement");
  const goods = read("docs/assets/js/spark-goods.js");
  assert.match(goods, /whenReady/, "the stage offers its catalogue road");
  assert.match(goods, /itemsByIds/, "and its rows by id");
  assert.match(goods, /stage opens on the record's truth/,
    "the stall stage opens wearing what the record says");
});
