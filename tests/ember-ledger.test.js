/*
 * The Ember ledger — Build 1 proofs (Dec 1, 2026).
 *
 * Aaron's adopted design (ember-economy-design-2026-11-29):
 * the purse is a set of EVENTS inside the Whole Record's
 * "#E:" section, never a stored number. The balance is the
 * computed sum; a merge is set union on event identity, so
 * the same act can never be paid twice; the seal covers the
 * section, so a flipped Ember digit fails verification and
 * a damaged record is refused whole before any balance is
 * read; debt is a computed, visible state — goods already
 * delivered are never taken back, and new spends are
 * refused while the purse stands negative.
 *
 * THE SPARK UPDATE GATE, with the ledger aboard: a rich
 * Whole Record carrying "#E:" events goes in and comes out
 * byte-identical on the site port.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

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
  "#R:2";

function makeStorage(seedRecord) {
  const map = new Map();
  if (seedRecord) map.set(Core.STORAGE_KEY, JSON.stringify(seedRecord));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
}
const selorSparkRecord = () =>
  Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-09-23" });

/* ------------------------- the grammar ------------------------- */

test("the event grammar reads exactly the paper's kinds, amounts implied", () => {
  /* Amounts are counted in TENTHS (Dec 7, 2026 — the
   * port taught the game's count): every standing kind
   * keeps its whole-Ember worth, so w92's 3 Embers read
   * as 30 tenths, exactly as the game's port reads them. */
  const cases = [
    ["w92", 30], ["c92", 20], ["p92a", 30], ["p92b", 30],
    ["g92a", 10], ["g92b", 10], ["g92c", 10],
    ["v25-3", 30], ["v25-3d", 10], ["s92-ab12cd:18", -180],
    ["y1:412", 4120],
    /* the road kinds, the game's own mints (Dec 7, 2026):
     * the tenths seal and its suffixes, a country
     * arrived and its Great Waking, a giant, the comet,
     * a field guide page */
    ["v25-2", 5], ["v25-2d", 2], ["v25-2p", 2], ["v25-2o", 3],
    ["v25-1", 30], ["v25-1d", 10],
    ["k3a", 2], ["k3g", 10], ["t25", 2], ["m1", 2], ["fkind-sleeper", 1],
  ];
  for (const [raw, amount] of cases) {
    const ev = Whole.parseEmberEvent(raw);
    assert.ok(ev, raw);
    assert.equal(ev.amount, amount, raw);
  }
  for (const junk of ["w0", "w365", "p92c", "g92d", "s92-x:5", "s92-ab12cd:0",
      "w-3", "x92", "w92x", "y:12", "v25", "",
      /* the road kinds' own refusals, mirrored from the
       * game's grammar: a place-1 seal takes no p/o, a
       * country takes only a/g, the comet is m1 alone,
       * a guide page must stand in its shape */
      "v25-1p", "v25-1o", "v25-2x", "k3x", "m2", "f", "fKind-Sleeper"]) {
    assert.equal(Whole.parseEmberEvent(junk), null, JSON.stringify(junk));
  }
});

test("compose sorts canonically: by day, then kind, then key", () => {
  const messy = "g92b,w92,s92-ab12cd:18,c92,p92a,g92a,v25-3,w5,y1:412,v25-3d,p92b";
  assert.equal(
    Whole.encodeEmbers(messy.split(",")),
    "y1:412,w5,c92,g92a,g92b,p92a,p92b,s92-ab12cd:18,w92,v25-3,v25-3d");
  /* the road kinds stand after the v events, in the
   * game's own order: k, then t, then m, then f */
  assert.equal(
    Whole.encodeEmbers("fmarks,t25,k1g,m1,k1a,v25-2".split(",")),
    "v25-2,k1a,k1g,t25,m1,fmarks");
});

test("the balance is the computed sum; a spend subtracts; debt is computed", () => {
  assert.equal(Whole.emberBalance(["w5", "c5", "p5a", "g5a", "g5b"]),
    (3 + 2 + 3 + 1 + 1) * 10, "the standing kinds at tenths: 10.0 in all");
  assert.equal(Whole.emberBalance(["w5", "s5-ab12cd:18"]), -150, "debt is a computed state");
  assert.equal(Whole.emberBalance([]), 0);
});

test("the year fold supersedes day-keyed events on read, never counts twice", () => {
  /* The anchor holds the year's net (spends included); the
   * folded year's day events are still carried, uncounted. */
  assert.equal(Whole.emberBalance(["y1:50", "w5", "c5", "s5-ab12cd:10"]), 500);
  /* Game events are world-keyed, not day-keyed: they count
   * alongside the anchor — the road kinds with the v's. */
  assert.equal(Whole.emberBalance(["y1:50", "v25-3"]), 530);
  assert.equal(Whole.emberBalance(["y1:50", "k1g", "t47", "m1", "fmarks", "w5"]), 515,
    "the road kinds count beside the anchor; the folded day does not");
  assert.equal(Whole.emberBalance(["w5"]), 30, "no anchor, no supersede");
});

/* --------------------- THE UPDATE GATE ----------------------- */

test("UPDATE GATE: a rich record carrying #E: goes in and comes out byte-identical", () => {
  const base = Whole.parse(WHOLE_STRING, Core);
  const rich = Whole.withSeal({
    ...base,
    embers: ["w92", "c92", "p92a", "g92a", "v25-3", "s93-zz99yy:18"],
  }, Core);
  const text = Whole.compose(rich, Core);
  assert.ok(text.includes("#E:c92,g92a,p92a,w92,s93-zz99yy:18,v25-3"), text);
  const back = Whole.parse(text, Core);
  assert.equal(back.sealState, "verified", "the seal covers the ledger");
  assert.deepEqual(back.embers,
    ["c92", "g92a", "p92a", "w92", "s93-zz99yy:18", "v25-3"],
    "the ledger stands in canonical order");
  assert.equal(Whole.compose(back, Core), text,
    "a Whole Record carrying #E: goes in, the identical record comes out");
  /* every carried thing still accounted for */
  assert.equal(back.passportCode, SELOR_CODE);
  assert.equal(Whole.firstCardId(back), "first-card");
  assert.equal(Object.keys(back.goods).length, 3);
  assert.deepEqual(back.honours, ["ember-cap", "river-wrap"]);
  assert.equal(back.voice, SELOR_VOICE);
});

test("UPDATE GATE: a record carrying the game's road mints round-trips whole (Dec 7, 2026)", () => {
  /* The break this closes: before the port learned the
   * road kinds, a record synced from the game carrying
   * them lost them here — parseEmbers dropped them like
   * junk, and the next compose wrote a poorer record.
   * The same event set the game's EmberHarness pins. */
  const base = Whole.parse(WHOLE_STRING, Core);
  const rich = Whole.withSeal({
    ...base,
    embers: ["w92", "v25-2", "v25-2d", "v25-2p", "k1a", "k1g", "t47", "m1", "fkind-sleeper"],
  }, Core);
  const text = Whole.compose(rich, Core);
  const back = Whole.parse(text, Core);
  assert.equal(back.sealState, "verified");
  assert.deepEqual(back.embers, rich.embers,
    "every road event stands after the round trip — none dropped, none reordered");
  assert.equal(Whole.compose(back, Core), text,
    "a Whole Record carrying the road mints goes in, the identical record comes out");
  assert.equal(Whole.emberBalance(back.embers), 30 + 5 + 2 + 2 + 2 + 10 + 2 + 2 + 1,
    "and its purse reads the game's own sum: 5.6 Embers, 56 tenths");
  assert.equal(Whole.emberFmt(Whole.emberBalance(back.embers)), "5.6",
    "spoken the way every surface speaks it: one decimal, always");
});

test("UPDATE GATE: a record with no ledger round-trips exactly as before", () => {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.deepEqual(rec.embers, []);
  assert.equal(Whole.compose(rec, Core), WHOLE_STRING);
});

test("a flipped Ember digit fails the seal; the record is refused whole before any balance is read", () => {
  const base = Whole.parse(WHOLE_STRING, Core);
  const sealed = Whole.withSeal({ ...base, embers: ["w92", "c92"] }, Core);
  const text = Whole.compose(sealed, Core);
  const flipped = text.replace("w92", "w93");
  assert.notEqual(flipped, text);
  const damaged = Whole.parse(flipped, Core);
  assert.equal(damaged.sealState, "damaged");
  /* the receiving road refuses it whole */
  const preview = Whole.previewIncoming(makeStorage(selorSparkRecord()), Core, flipped);
  assert.equal(preview.readable, false);
  assert.match(preview.summary, /damaged/);
  /* and the purse doors refuse it: no sync, no spend, no mirror */
  const storage = makeStorage(selorSparkRecord());
  storage.setItem(Whole.RECORD_KEY, flipped);
  assert.deepEqual(Whole.syncEmberLedger(storage, Core, { daysSeen: [93] }), { refused: true });
  const spent = Whole.appendEmberSpend(storage, Core, 1, { day: 93, tag: "ab12cd" });
  assert.equal(spent.ok, false);
  assert.equal(spent.reason, "damaged");
  assert.equal(storage.getItem(Whole.EMBERS_MIRROR_KEY), null,
    "no balance was read from a damaged record");
  assert.equal(storage.getItem(Whole.RECORD_KEY), flipped,
    "the damaged copy stands untouched — refused, never repaired");
});

test("merge is set union on event identity: additions only, a day is never paid twice", () => {
  const a = Whole.withSeal({ ...Whole.parse(WHOLE_STRING, Core), embers: ["w5", "c5", "p5a"] }, Core);
  const b = Whole.withSeal({ ...Whole.parse(WHOLE_STRING, Core), embers: ["w5", "g5a", "s6-ab12cd:3"] }, Core);
  const merged = Whole.mergedWith(a, b, Core);
  assert.deepEqual(merged.embers, ["c5", "g5a", "p5a", "w5", "s6-ab12cd:3"]);
  assert.equal(Whole.emberBalance(merged.embers), (3 + 2 + 3 + 1 - 3) * 10,
    "w5 stands on both sides and is paid once");
  assert.equal(merged.sealState, "verified", "the merged whole is sealed over its result");
  /* nothing standing is taken away by a merge */
  const back = Whole.mergedWith(merged, a, Core);
  assert.deepEqual(back.embers, merged.embers);
});

/* ---------------------- the earning hooks ---------------------- */

test("the derivation pays the acts the record keeps — caps and once-only by construction", () => {
  const events = Whole.emberEventsFromActs({
    daysSeen: [92, 92, 93],
    closedDays: [92],
    practiceByDay: { 92: 5, 93: 1 },
    gardenByDay: { 92: 4 },
  });
  assert.deepEqual(events, [
    "c92", "g92a", "g92b", "g92c", "p92a", "p92b", "w92", "p93a", "w93",
  ]);
  assert.equal(Whole.emberBalance(events),
    (3 + 2 + 3 + 3 + 1 + 1 + 1 + 3 + 3) * 10,
    "witness 3 + close 2 + practices capped at 2/day + garden capped at 3/day, counted in tenths");
});

test("INTERCALARY PIN: a day the record does not count pays nothing", () => {
  /* PatternCalendar gives the Day Out of Time and Deep Time
   * dayOfPatternYear: null, and recordVisit therefore never
   * adds them to daysSeen. The derivation keys on the days
   * the record counts (1–364) and nothing else. */
  assert.deepEqual(Whole.emberEventsFromActs({ daysSeen: [null, 365, 0, -1] }), []);
  assert.deepEqual(Whole.emberEventsFromActs({ daysSeen: [364] }), ["w364"]);
  const record = Core.recordVisit(selorSparkRecord(), { patternDay: null, page: "index.html" });
  assert.deepEqual(record.daysSeen, [], "an intercalary visit keeps no witnessed day");
  assert.deepEqual(
    Whole.emberEventsFromActs(Whole.emberActsFromSparkRecord(record)), [],
    "and so mints no witness event — whatever the record counts pays as one");
});

test("the close act is read from the Spark record's own life lines", () => {
  const record = {
    ...selorSparkRecord(),
    daysSeen: [92],
    lifeLines: [
      { line: "care-act", kind: "close-day", ref: "pattern-day:92" },
      { line: "care-act", kind: "kindle", ref: "pattern-day:92" },
      { line: "care-act", kind: "close-day", ref: "pattern-day:93" },
    ],
  };
  const acts = Whole.emberActsFromSparkRecord(record);
  assert.deepEqual(acts.closedDays, [92, 93]);
  assert.deepEqual(Whole.emberEventsFromActs(acts), ["c92", "w92", "c93"]);
});

/* ------------------- the purse, storage side ------------------- */

test("sync unions the derived events into the stored record, seals it, and mirrors the balance", () => {
  const storage = makeStorage(selorSparkRecord());
  const first = Whole.syncEmberLedger(storage, Core, {
    daysSeen: [92], closedDays: [92], practiceByDay: { 92: 1 }, gardenByDay: { 92: 2 },
  });
  assert.equal(first.balance, 3 + 2 + 3 + 1 + 1);
  assert.equal(first.added, 5);
  const text = storage.getItem(Whole.RECORD_KEY);
  assert.ok(text.includes("#E:"), text);
  const rec = Whole.parse(text, Core);
  assert.equal(rec.sealState, "verified");
  assert.equal(JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY)).balance, first.balance,
    "the stall's key stands as the mirror of the computed balance");
  /* a second sync of the same acts adds nothing and pays nothing twice */
  const second = Whole.syncEmberLedger(storage, Core, {
    daysSeen: [92], closedDays: [92], practiceByDay: { 92: 1 }, gardenByDay: { 92: 2 },
  });
  assert.equal(second.added, 0);
  assert.equal(second.balance, first.balance);
  assert.equal(storage.getItem(Whole.RECORD_KEY), text, "the record stands byte-identical");
});

test("a spend appends ONE event at settlement and refreshes the mirror", () => {
  const storage = makeStorage(selorSparkRecord());
  Whole.syncEmberLedger(storage, Core, { daysSeen: [92, 93, 94, 95, 96, 97] });
  assert.equal(JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY)).balance, 18);
  const spent = Whole.appendEmberSpend(storage, Core, 18, { day: 97, tag: "ab12cd34" });
  assert.equal(spent.ok, true);
  assert.equal(spent.balance, 0);
  const rec = Whole.parse(storage.getItem(Whole.RECORD_KEY), Core);
  assert.equal(rec.sealState, "verified", "the record stands sealed over the spend");
  assert.ok(rec.embers.includes("s97-ab12cd34:18"));
  assert.equal(JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY)).balance, 0);
  /* the same settlement redelivered never spends twice */
  const again = Whole.appendEmberSpend(storage, Core, 18, { day: 97, tag: "ab12cd34" });
  assert.equal(again.ok, true);
  assert.equal(again.already, true);
  /* and a shortfall refuses before any write */
  const short = Whole.appendEmberSpend(storage, Core, 1, { day: 97, tag: "zz99yy88" });
  assert.equal(short.ok, false);
  assert.equal(short.reason, "shortfall");
});

test("debt: a purse computed negative refuses new spends and says so in plain words", () => {
  const storage = makeStorage(selorSparkRecord());
  /* a legacy (unsealed) record whose events compute negative —
   * the offline double-spend shape the paper names */
  const base = Whole.parse(WHOLE_STRING, Core);
  const text = Whole.compose({ ...base, embers: ["w5", "s5-ab12cd:20"] }, Core);
  storage.setItem(Whole.RECORD_KEY, text);
  const mirror = Whole.refreshEmberMirror(storage, Core);
  assert.equal(mirror.balance, -17);
  assert.equal(mirror.debt, true);
  assert.equal(JSON.parse(storage.getItem(Whole.EMBERS_MIRROR_KEY)).balance, -17,
    "the debt stands visible in the mirror, not hidden at zero");
  const spent = Whole.appendEmberSpend(storage, Core, 1, { day: 6, tag: "ab12cd" });
  assert.equal(spent.ok, false);
  assert.equal(spent.reason, "debt");
  const lines = Whole.carriesLines(Whole.parse(text, Core), Core);
  assert.ok(lines.some((l) => /in debt/.test(l)), lines.join("\n"));
});

/* --------------------------- fences --------------------------- */

test("fences: the ledger holds no purchase event — Embers are never sold here", () => {
  const src = fs.readFileSync(
    path.join(root, "docs/assets/js/spark-whole-record.js"), "utf8");
  assert.ok(!/buy|purchase|stripe/i.test(
    src.slice(src.indexOf("the Ember ledger"), src.indexOf("the cradles"))),
    "the ledger section names no buying road");
  assert.deepEqual(
    Object.keys(Whole.parseEmberEvent("b92:20") || {}), [],
    "no buy event exists in the grammar");
});
