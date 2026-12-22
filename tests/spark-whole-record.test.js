/*
 * The Whole Record, site side — THE UPDATE GATE, pinned.
 *
 * Aaron's adopted law (Nov 27, 2026): no build ships on any
 * surface without the round-trip proof — a Whole Record goes
 * in, the identical Whole Record comes out, every carried
 * thing accounted for. The game proved it first (SPARK!
 * v0.13.0, IdentityHarness at 6fc2bc1); this file pins the
 * site's port of the same canonical encoding against the
 * game's own pinned strings, byte for byte — the strings
 * below were produced by running the game's Java itself.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const SparkVoice = require(path.join(root, "docs/assets/js/spark-voice.js"));

const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6"; // the game's SparkVoice.forSeed, run in Java
/* The game's pinned Whole Record (IdentityHarness, Depth pass). */
const WHOLE_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted" +
  "#H:ember-cap,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2";
const V1_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon";

/* ------------------------- the voice ------------------------- */

test("the seed-born voice is the game's voice, seed for seed", () => {
  assert.equal(Whole.voiceEncode(Whole.voiceForSeed(SELOR_SEED, Core)), SELOR_VOICE);
  assert.equal(Whole.voiceEncode(Whole.voiceForSeed("spark1-1-1-0-00000000", Core)), "v1.96.106.12.6.5.3.4");
  assert.equal(Whole.voiceEncode(Whole.voiceForSeed("spark1-13-364-5-zzzzzzzz", Core)), "v1.96.118.88.3.6.8.7");
  assert.equal(Whole.voiceDescribe(Whole.voiceForSeed(SELOR_SEED, Core)), "a low voice, easy, warm");
  assert.notEqual(
    Whole.voiceEncode(Whole.voiceForSeed(SELOR_SEED, Core)),
    Whole.voiceEncode(Whole.voiceForSeed("spark1-1-1-0-00000000", Core)),
    "two seeds are two voices");
});

test("a doubtful voice is refused whole", () => {
  assert.equal(Whole.voiceParse("v1.999.1.1.0.0.0.0"), null);
  assert.equal(Whole.voiceParse("robot"), null);
  assert.deepEqual(Whole.voiceParse(SELOR_VOICE), Whole.voiceForSeed(SELOR_SEED, Core));
});

/* --------------------- THE UPDATE GATE ----------------------- */

test("UPDATE GATE: the game's Whole Record round-trips byte-identically on the site", () => {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.equal(rec.passportCode, SELOR_CODE);
  assert.deepEqual(rec.wardrobe, { hat: "moon-circlet", glow: "candle-glow" });
  assert.equal(Object.keys(rec.goods).length, 3);
  assert.equal(rec.goods["episode-hums---the-first-shelf"], "earned");
  assert.deepEqual(rec.dress, { carried: "the-wayfarers-lantern", trail: "the-long-ribbon" });
  assert.equal(Object.keys(rec.cards).length, 3);
  assert.equal(Whole.firstCardId(rec), "first-card", "the First Card stands first");
  assert.deepEqual(rec.honours, ["ember-cap", "river-wrap"]);
  assert.equal(rec.voice, SELOR_VOICE);
  assert.equal(rec.versionMark, "2");
  assert.equal(Whole.compose(rec, Core), WHOLE_STRING,
    "a Whole Record goes in, the identical Whole Record comes out");
});

test("UPDATE GATE: the site composes the game's record byte-identically", () => {
  const composed = Whole.compose({
    passportCode: SELOR_CODE,
    wardrobe: { glow: "candle-glow", hat: "moon-circlet" }, // out of slot order on purpose
    goods: {
      "the-long-ribbon": "purchased",
      "the-wayfarers-lantern": "purchased",
      "episode-hums---the-first-shelf": "earned"
    },
    dress: { trail: "the-long-ribbon", carried: "the-wayfarers-lantern" },
    cards: { "first-card": "earned", "moon-8-deep-mirror": "earned", "a-card-the-game-cannot-name": "gifted" },
    honours: ["river-wrap", "ember-cap"], // out of canonical order on purpose
    voice: SELOR_VOICE,
    versionMark: null,
    preserved: []
  }, Core);
  assert.equal(composed, WHOLE_STRING);
});

test("the game's v1 Selor string re-encodes as itself through the site's code", () => {
  const rec = Whole.parse(V1_STRING, Core);
  assert.deepEqual(rec.cards, {});
  assert.deepEqual(rec.honours, []);
  assert.equal(rec.voice, null);
  assert.equal(rec.versionMark, null);
  assert.equal(Whole.compose(rec, Core), V1_STRING);
  /* and the bare passport alone is a record too */
  assert.equal(Whole.compose(Whole.parse(SELOR_CODE, Core), Core), SELOR_CODE);
  /* a bare seed carries as its canonical code, as in the game */
  const fromSeed = Whole.parse(SELOR_SEED + "#W:hat=moon-circlet;glow=candle-glow", Core);
  assert.equal(fromSeed.passportCode, SELOR_CODE);
});

test("a v1 record upgrades in place, losing nothing it held", () => {
  const v1 = Whole.parse(V1_STRING, Core);
  const upgraded = Whole.mergedWith(v1, Whole.parse(
    SELOR_CODE + "#C:first-card=earned#H:ember-cap#V:" + SELOR_VOICE, Core));
  assert.equal(Object.keys(upgraded.goods).length, 3);
  assert.deepEqual(upgraded.wardrobe, { hat: "moon-circlet", glow: "candle-glow" });
  assert.equal(upgraded.cards["first-card"], "earned");
  assert.deepEqual(upgraded.honours, ["ember-cap"]);
  const text = Whole.compose(upgraded, Core);
  assert.equal(Whole.compose(Whole.parse(text, Core), Core), text,
    "the upgraded record round-trips");
});

test("unknown sections survive verbatim, in order", () => {
  const fut = Whole.parse(WHOLE_STRING + "#X:a-future-section=with-stuff", Core);
  assert.deepEqual(fut.preserved, ["#X:a-future-section=with-stuff"]);
  assert.equal(Whole.compose(fut, Core), WHOLE_STRING + "#X:a-future-section=with-stuff");
});

test("a damaged passport refuses the Spark whole; cards, honours and voice survive", () => {
  const damaged = Whole.parse(
    "SPK1-8-217-1-IUEBK69Z-SELOR-8J#C:first-card=earned#H:ember-cap#V:" + SELOR_VOICE, Core);
  assert.equal(damaged.passportCode, null);
  assert.deepEqual(damaged.cards, { "first-card": "earned" });
  assert.deepEqual(damaged.honours, ["ember-cap"]);
  assert.equal(damaged.voice, SELOR_VOICE);
  /* and it composes back without inventing a Spark */
  assert.equal(Whole.compose(damaged, Core),
    "#C:first-card=earned#H:ember-cap#V:" + SELOR_VOICE + "#R:2");
});

test("lenient reading: bad origins, wardrobe pieces and cards drop; the known keep — and a well-shaped stranger good is carried, not dropped", () => {
  const gunk = Whole.parse(SELOR_CODE +
    "#W:hat=moon-circlet;hat2=nope;wrap=not-a-piece" +
    "#G:the-seed-pouch=stolen,not-a-good=earned,the-north-bead=earned" +
    "#C:Bad_Card=earned,ok-card=stolen,first-card=earned,ok-card=earned", Core);
  assert.deepEqual(gunk.wardrobe, { hat: "moon-circlet" });
  assert.deepEqual(gunk.goods, { "the-north-bead": "earned" });
  /* Re-struck Dec 21, 2026 (the stranger-goods port): an
   * unknown good with an honest origin no longer drops —
   * it stands on the stranger shelf, the game's own carry.
   * The bad origin (the-seed-pouch=stolen) still drops
   * whole, from both shelves. */
  assert.deepEqual(gunk.unknownGoods, { "not-a-good": "earned" });
  assert.deepEqual(gunk.cards, { "first-card": "earned", "ok-card": "earned" });
  assert.equal(Whole.firstCardId(gunk), "first-card", "the record's own order keeps");
});

/* ------------------------- the merge ------------------------- */

test("the Link's merge is additions only, and an earning is never un-said by a purchase", () => {
  const standing = Whole.parse(SELOR_CODE +
    "#G:the-north-bead=earned#C:first-card=earned#H:ember-cap", Core);
  const incoming = Whole.parse(SELOR_CODE +
    "#G:the-north-bead=purchased,the-seed-pouch=gifted#C:moon-01=earned#H:river-wrap" +
    "#W:hat=moon-circlet", Core);
  const merged = Whole.mergedWith(standing, incoming);
  assert.equal(merged.goods["the-north-bead"], "earned", "earned outranks purchased");
  assert.equal(merged.goods["the-seed-pouch"], "gifted", "what arrives is added");
  assert.deepEqual(Object.keys(merged.cards), ["first-card", "moon-01"]);
  assert.deepEqual(merged.honours, ["ember-cap", "river-wrap"]);
  assert.deepEqual(merged.wardrobe, { hat: "moon-circlet" }, "empty slots fill");
  const again = Whole.mergedWith(merged, standing);
  assert.equal(Whole.compose(again, Core), Whole.compose(merged, Core),
    "merging what already stands changes nothing");
});

/* The merge cure (Dec 21, 2026 — the figure-change
 * forensic): two records holding DIFFERENT items on the
 * same single-valued slot. Before the cure, the double
 * union dropped the displaced item out of the record
 * whole, and the sync's report — reckoning slot keys, not
 * item ids — read the change as nothing. The cure: the
 * standing item keeps the slot, worn; the displaced item
 * is carried into the goods with its origin kept; the
 * report names the items. */
test("UPDATE GATE, the merge cure: a contested wardrobe slot keeps the standing piece worn and carries the displaced piece", () => {
  const standing = Whole.parse(SELOR_CODE + "#W:hat=star-crown", Core);
  const incoming = Whole.parse(SELOR_CODE + "#W:hat=moon-circlet", Core);
  const merged = Whole.mergedWith(standing, incoming, Core);
  assert.deepEqual(merged.wardrobe, { hat: "star-crown" },
    "the standing piece stays worn");
  assert.deepEqual(merged.unknownGoods, { "moon-circlet": "earned" },
    "the displaced piece is carried, not dropped — no goods record names an origin, so it stands as earned");
  const text = Whole.compose(merged, Core);
  const reread = Whole.parse(text, Core);
  assert.deepEqual(reread.wardrobe, { hat: "star-crown" });
  assert.deepEqual(reread.unknownGoods, { "moon-circlet": "earned" },
    "the carried piece survives the round trip whole");
  const again = Whole.mergedWith(merged, incoming, Core);
  assert.equal(Whole.compose(again, Core), text,
    "the cure is idempotent — the carried piece does not bounce");
});

test("the merge cure: a displaced item keeps the origin the goods recorded for it", () => {
  const standing = Whole.parse(SELOR_CODE + "#W:hat=comet-crest", Core);
  const incoming = Whole.parse(SELOR_CODE +
    "#W:hat=moon-circlet#G:moon-circlet=purchased", Core);
  const merged = Whole.mergedWith(standing, incoming, Core);
  assert.deepEqual(merged.wardrobe, { hat: "comet-crest" });
  assert.equal(merged.unknownGoods["moon-circlet"], "purchased",
    "the origin the incoming goods recorded stands");
  /* A catalogue good displaced from the dressing steps
   * onto the known shelf. */
  const dressed = Whole.parse(SELOR_CODE + "#D:worn=the-kind-scarf", Core);
  const redress = Whole.parse(SELOR_CODE + "#D:worn=the-ember-circlet", Core);
  const mergedDress = Whole.mergedWith(dressed, redress, Core);
  assert.deepEqual(mergedDress.dress, { worn: "the-kind-scarf" },
    "the standing garment stays dressed");
  assert.equal(mergedDress.goods["the-ember-circlet"], "earned",
    "the displaced garment is carried on the known shelf");
});

test("the merge report reckons item ids: a change of dress can never read as nothing", () => {
  const standing = Whole.parse(SELOR_CODE +
    "#W:hat=star-crown#D:wrap=the-hearth-wrap", Core);
  const incoming = Whole.parse(SELOR_CODE +
    "#W:hat=moon-circlet#D:wrap=the-storm-wrap", Core);
  const report = Whole.mergeReport(standing, incoming);
  assert.deepEqual(report.contested, [
    { section: "wardrobe", slot: "hat", kept: "star-crown", carried: "moon-circlet" },
    { section: "dress", slot: "wrap", kept: "the-hearth-wrap", carried: "the-storm-wrap" }
  ], "every contested slot names the kept item and the carried item");
  const named = new Set([
    ...report.fromStanding, ...report.fromIncoming,
    ...report.contested.flatMap((c) => [c.kept, c.carried])
  ]);
  for (const id of ["star-crown", "moon-circlet", "the-hearth-wrap", "the-storm-wrap"]) {
    assert.ok(named.has(id), `the report names ${id} — the change cannot read as 0/0/0`);
  }
  /* And the merged record itself holds all four items:
   * two worn, two carried. Nothing dropped. */
  const merged = Whole.mergedWith(standing, incoming, Core);
  assert.equal(merged.wardrobe.hat, "star-crown");
  assert.equal(merged.dress.wrap, "the-hearth-wrap");
  assert.equal(merged.unknownGoods["moon-circlet"], "earned");
  assert.equal(merged.goods["the-storm-wrap"], "earned");
});

test("UPDATE GATE, strangers: a record carrying a good this catalogue cannot name round-trips identical", () => {
  /* evergreen-wrap stands in the game's wardrobe (the
   * Founding Christmas set) and in no site catalogue —
   * the shape of record the apps write and this surface
   * used to thin on a read-and-rewrite. */
  const text = SELOR_CODE +
    "#G:the-north-bead=earned,evergreen-wrap=earned" +
    "#R:2";
  const rec = Whole.parse(text, Core);
  assert.deepEqual(rec.goods, { "the-north-bead": "earned" });
  assert.deepEqual(rec.unknownGoods, { "evergreen-wrap": "earned" });
  assert.equal(Whole.compose(rec, Core), text,
    "the stranger stands after the known goods, in the game's own order — byte-identical");
  const sealed = Whole.withSeal(rec, Core);
  const reread = Whole.parse(Whole.compose(sealed, Core), Core);
  assert.equal(reread.sealState, "verified", "the seal covers the stranger shelf");
  assert.deepEqual(reread.unknownGoods, { "evergreen-wrap": "earned" });
  const selfMerged = Whole.mergedWith(rec, rec, Core);
  assert.equal(Whole.compose(selfMerged, Core), Whole.compose(Whole.withSeal(rec, Core), Core),
    "a merge with itself takes nothing");
  assert.ok(Whole.linkSummary(rec, Core).includes("2 things carried"),
    "the permission line counts the stranger");
  assert.ok(Whole.carriesLines(rec, Core).some((l) => l.startsWith("evergreen-wrap")),
    "the carries list names the stranger");
});

/* ----------------------- plain words ------------------------- */

test("the permission line says plainly what the code carries, in the game's own words", () => {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.equal(Whole.linkSummary(rec, Core),
    "This code carries Selor, Water: 3 cards, 3 things carried, 2 honours, its wardrobe, its own voice.");
  const lines = Whole.carriesLines(rec, Core);
  assert.equal(lines[0], "Selor — Water · gentle");
  assert.ok(lines.includes("The First Card — earned"));
  assert.ok(lines.includes("The Wayfarer's Lantern — purchased"));
  assert.ok(lines.includes("Ember Cap — earned by waking"));
  assert.ok(lines.includes("hat · Moon Circlet"));
  assert.ok(lines.includes("Its own voice — a low voice, easy, warm, born of its seed"));
});

/* ------------------ the site's own assembly ------------------ */

function fakeStorage(seedRecord, shelf, albumData, keeperKey) {
  const map = new Map();
  if (seedRecord) map.set(Core.STORAGE_KEY, JSON.stringify(seedRecord));
  if (shelf) map.set(Whole.GOODS_SHELF_KEY, JSON.stringify(shelf));
  if (albumData && keeperKey) map.set("sof.cards.v1." + keeperKey, JSON.stringify(albumData));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map
  };
}

test("the site assembles its Whole Record from its own sources — identity, shelf, album, voice", () => {
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  const shelf = [
    { itemId: "the-wayfarers-lantern", obtained: "purchased", chainHash: "abc1234" },
    { itemId: "episode-hums---the-first-shelf", obtained: "earned" },
    { itemId: "not-a-good", obtained: "purchased" }
  ];
  const albumData = {
    counter: 2,
    copies: {
      cx1: { designId: "moon-08", instanceId: "cx1", state: "held", tradable: true, lineage: { keepers: ["the-keeper"] } },
      cx2: { designId: "word-or", instanceId: "cx2", state: "traded-away", tradable: true, lineage: { keepers: ["the-keeper"] } }
    },
    byDesign: { "moon-08": "cx1", "word-or": "cx2" },
    firstSeedPinned: SELOR_SEED,
    firstCardAck: true,
    declined: {}
  };
  const rec = Whole.assembleSiteRecord({ core: Core, sparkRecord, shelfRaw: JSON.stringify(shelf), albumData });
  assert.equal(rec.passportCode, SELOR_CODE);
  assert.deepEqual(rec.goods, {
    "the-wayfarers-lantern": "purchased",
    "episode-hums---the-first-shelf": "earned"
  });
  assert.deepEqual(Object.keys(rec.cards), ["first-card", "moon-08"],
    "the First Card first, then the album's held cards; a parted card is not carried as held");
  assert.equal(rec.voice, SELOR_VOICE);
  const text = Whole.compose(rec, Core);
  assert.equal(Whole.compose(Whole.parse(text, Core), Core), text, "the site's own record round-trips");
});

test("UPDATE GATE: an album holding all 40 designs + the First Card round-trips whole (record 367)", () => {
  const Cards = require(path.join(root, "docs/assets/js/codex-cards.js"));
  globalThis.CodexCards = Cards;
  try {
    const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
    const keeperKey = Cards.keeperKeyForSeed(SELOR_SEED);
    const storage = fakeStorage(sparkRecord, [], null, keeperKey);
    const store = Cards.createStore(storage, keeperKey);
    store.pinFirstSeed(SELOR_SEED);
    // Every design in the registry, found — including the thirteen
    // Lands and a second-season copy of one Moon (the record
    // carries designs, so the season copy changes nothing there).
    for (const card of Cards.REGISTRY) {
      store.collect(card.id, { patternDay: 100, moon: card.moonAffinity[0], via: card.home.act, cycle: "y1m" + card.moonAffinity[0] });
    }
    store.collect("moon-02", { patternDay: 394, moon: 2, via: "witness-day", cycle: "y2m2" });
    const albumData = JSON.parse(storage.getItem("sof.cards.v1." + keeperKey));
    const rec = Whole.assembleSiteRecord({ core: Core, sparkRecord, shelfRaw: "[]", albumData });
    const cardIds = Object.keys(rec.cards);
    assert.equal(cardIds[0], "first-card", "the First Card stands first in #C:");
    assert.equal(cardIds.length, 41, "first card + all 40 designs carried");
    for (const card of Cards.REGISTRY) {
      assert.equal(rec.cards[card.id], "earned", card.id + " is carried as earned");
    }
    const text = Whole.compose(rec, Core);
    assert.equal(Whole.compose(Whole.parse(text, Core), Core), text,
      "a Whole Record goes in, the identical Whole Record comes out — Lands and all");
  } finally {
    delete globalThis.CodexCards;
  }
});

test("refresh keeps what only a travelled record carries — a refresh never shrinks the record", () => {
  const Cards = require(path.join(root, "docs/assets/js/codex-cards.js"));
  globalThis.CodexCards = Cards;
  try {
    const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
    const keeperKey = Cards.keeperKeyForSeed(SELOR_SEED);
    const storage = fakeStorage(sparkRecord, [], null, keeperKey);
    /* a travelled record already stands, carrying the game's sections */
    storage.setItem(Whole.RECORD_KEY, WHOLE_STRING);
    const rec = Whole.refreshStored(storage, Core);
    assert.deepEqual(rec.wardrobe, { hat: "moon-circlet", glow: "candle-glow" });
    assert.deepEqual(rec.honours, ["ember-cap", "river-wrap"]);
    assert.equal(rec.cards["a-card-the-game-cannot-name"], "gifted",
      "a card the album cannot name is still carried");
    assert.equal(Whole.readStored(storage), Whole.compose(rec, Core));
  } finally {
    delete globalThis.CodexCards;
  }
});

test("the receiving road writes nothing before the keeper says yes", () => {
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  const storage = fakeStorage(sparkRecord, [], null, null);
  const preview = Whole.previewIncoming(storage, Core, WHOLE_STRING);
  assert.equal(preview.readable, true);
  assert.match(preview.summary, /^This code carries Selor, Water:/);
  assert.equal(storage.getItem(Whole.RECORD_KEY), null, "a preview writes nothing");
  const merged = Whole.applyIncoming(storage, Core, preview.incoming);
  assert.equal(merged.passportCode, SELOR_CODE);
  assert.ok(storage.getItem(Whole.RECORD_KEY).includes("#C:first-card=earned"));
  assert.equal(Whole.hasLinked(storage), true);
  /* the goods landed on the shelf too, so the stall and the Hearth see them */
  const shelf = JSON.parse(storage.getItem(Whole.GOODS_SHELF_KEY));
  assert.deepEqual(shelf.map((e) => e.itemId).sort(),
    ["episode-hums---the-first-shelf", "the-long-ribbon", "the-wayfarers-lantern"]);
});

/* ---------------- the missing-lists record flaw -------------- */

test("a record missing its lists does not lose its visit — and loses nothing else", () => {
  /* a record seeded with only some of its fields, plus a
   * field no build here knows — the standing flaw's shape */
  const thin = { seed: SELOR_SEED, name: "Selor", aFutureField: { kept: [1, 2, 3] } };
  const healed = Core.normalizeRecord(thin);
  assert.deepEqual(healed.daysSeen, []);
  assert.deepEqual(healed.pagesSeen, []);
  assert.deepEqual(healed.practiceDays, []);
  assert.deepEqual(healed.revealsSeen, []);
  assert.deepEqual(healed.aFutureField, { kept: [1, 2, 3] }, "unknown fields preserved verbatim");
  const visited = Core.recordVisit(thin, { patternDay: 225, page: "companions.html" });
  assert.deepEqual(visited.daysSeen, [225], "the visit is recorded");
  assert.deepEqual(visited.pagesSeen, ["companions.html"]);
  assert.deepEqual(visited.practiceDays, [], "the practice list stands, empty and whole");
  assert.deepEqual(visited.aFutureField, { kept: [1, 2, 3] });
  const practiced = Core.recordPractice(thin, { patternDay: 225 });
  assert.deepEqual(practiced.practiceDays, [225]);
  /* the panel the visit feeds reads the healed record whole */
  const companion = Core.generate(SELOR_SEED);
  const panel = Core.panelFor({ record: visited, companion, today: null });
  assert.equal(panel.daysTogether, 1);
});

/* --------------------- the voice wiring ---------------------- */

test("the record's voice drives the spoken pitch and pace", () => {
  const profile = { voiceName: "A Voice", voiceURI: "urn:voice", lang: "en-US", pitch: 0.91, rate: 0.9 };
  const whole = Whole.voiceForSeed(SELOR_SEED, Core); // 95 / 95 / 34
  const spoken = SparkVoice.spokenFromWhole(profile, whole, 0.93);
  assert.equal(spoken.pitch, 0.95, "the utterance's pitch is the record's pitch family");
  assert.equal(spoken.rate, Math.round(0.93 * 0.95 * 100) / 100, "the record's pace scales the temperament's rate");
  assert.equal(spoken.voiceURI, "urn:voice", "the device voice pick is the seed's, unchanged");
  assert.equal(SparkVoice.spokenFromWhole(profile, null, 0.93), profile,
    "no record voice, no change");
});

/* ------------- the release is complete in one step ---------- */

test("letting a Spark go clears its Whole Record on this surface in the same step", () => {
  /* Cross-surface correlation audit (Nov 27, 2026): the
   * name-confirmed "let go" removed the identity record but
   * left sof.spark.whole.v1 standing in storage until a later
   * refresh overwrote it. The handler now removes the Whole
   * Record key and the linked flag in the same action. */
  const page = read("docs/assets/js/spark-companions-page.js");
  const at = page.indexOf("go for good");
  assert.ok(at > -1, "the let-go handler stands");
  const handler = page.slice(page.lastIndexOf("confirm.addEventListener", at + 2000) > -1 ? page.indexOf("confirm.addEventListener") : 0,
    page.indexOf("confirm.addEventListener") + 1600);
  assert.match(handler, /removeItem\(Whole\.RECORD_KEY\)/, "the Whole Record key is removed");
  assert.match(handler, /removeItem\(Whole\.LINKED_KEY\)/, "the linked flag is removed");
});

/* ------------------- the catalogue pin ----------------------- */

test("the embedded catalogue is spark-goods.json's own list, in its own order", () => {
  const data = JSON.parse(read("docs/assets/data/spark-goods.json"));
  assert.deepEqual(Whole.GOODS.map(([id]) => id), data.items.map((it) => it.id),
    "the ids and their order are the catalogue's own");
  /* The record's channel for a good is the GAME's channel
   * (the dressing's law); the site's category names map to
   * it — trails→trail, wraps→wrap, expressions→face,
   * themes→theme — and the five SPARK! goods carry their
   * game channel outright. */
  const CHANNEL_OF_CATEGORY = {
    carried: "carried", worn: "worn", trails: "trail", wraps: "wrap",
    expressions: "face", themes: "theme", stickers: "stickers",
    home: "home", sound: "sound"
  };
  const embedded = new Map(Whole.GOODS);
  for (const item of data.items) {
    if (item.category === "game") {
      assert.ok(["trail", "wrap", "face", "theme"].includes(embedded.get(item.id)),
        `${item.id} carries a game channel`);
    } else {
      assert.equal(embedded.get(item.id), CHANNEL_OF_CATEGORY[item.category],
        `${item.id}'s channel is its category's game name`);
    }
  }
});

/* The two special goods (Dec 1, 2026 — Aaron: "a couple of the
 * coolest things you can... special items in the shop"): the
 * Spark Update Gate line for THIS build. A record carrying
 * both new goods goes in and comes out identical, origins
 * intact — and a merge with an older record adds them without
 * taking anything the older record held. */
test("UPDATE GATE: a record carrying the two special goods round-trips identical", () => {
  const withSpecials =
    SELOR_CODE +
    "#G:first-light=purchased,the-whistle-call=purchased" +
    "#R:2";
  const rec = Whole.parse(withSpecials, Core);
  assert.equal(rec.goods["first-light"], "purchased");
  assert.equal(rec.goods["the-whistle-call"], "purchased");
  assert.equal(Whole.compose(rec, Core), withSpecials,
    "a record carrying the new goods goes in, the identical record comes out");
  const composed = Whole.compose({
    passportCode: SELOR_CODE,
    goods: { "the-whistle-call": "purchased", "first-light": "purchased" }, // out of order on purpose
    versionMark: "2",
    preserved: []
  }, Core);
  assert.equal(composed, withSpecials, "compose orders the new goods by the catalogue's own order");
  const merged = Whole.mergedWith(Whole.parse(WHOLE_STRING, Core), rec);
  assert.equal(merged.goods["first-light"], "purchased");
  assert.equal(merged.goods["the-whistle-call"], "purchased");
  assert.equal(merged.goods["episode-hums---the-first-shelf"], "earned",
    "the merge adds the new goods and takes nothing back");
  const mergedText = Whole.compose(merged, Core);
  assert.equal(Whole.compose(Whole.parse(mergedText, Core), Core), mergedText,
    "the merged record round-trips");
});

/* ------------------------- THE SEAL -------------------------
 * The checksum fix (Nov 29, 2026), closing the Recovery
 * Proof's one failure: the sections carry an integrity
 * check of their own. The seal literals below were
 * computed independently of this code (system sha256sum
 * over the base texts) and are pinned as literals in the
 * app and game suites too — one record, one seal value,
 * every surface. */

const SEAL_OF_WHOLE = "ac29a5d4d8b430845a9adac1af7d0684261adcfcc087d8086faab880e1c23665";
const SEALED_WHOLE_STRING = WHOLE_STRING.replace(
  SELOR_CODE, SELOR_CODE + "#S:" + SEAL_OF_WHOLE);
/* The shared cross-surface fixture: the Recovery Proof's
 * rich record, six goods and a preserved section. */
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

test("the seal's digest is SHA-256, pinned against the standard vectors", () => {
  assert.equal(Whole.sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  assert.equal(Whole.sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(Whole.sha256Hex("abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq"),
    "248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1");
  assert.equal(Whole.sha256Hex(WHOLE_STRING), SEAL_OF_WHOLE,
    "the fixture's seal is the independently computed digest of its base text");
  assert.equal(Whole.sha256Hex(RICH_STRING), SEAL_OF_RICH,
    "the shared fixture's seal is the Recovery Proof's own recorded digest");
});

test("UPDATE GATE, SEALED: a sealed record goes in and comes out identical, seal included", () => {
  const rec = Whole.parse(SEALED_RICH_STRING, Core);
  assert.equal(rec.seal, SEAL_OF_RICH);
  assert.equal(rec.sealState, "verified");
  assert.equal(Whole.compose(rec, Core), SEALED_RICH_STRING,
    "a sealed Whole Record goes in, the identical sealed Whole Record comes out");
  const whole = Whole.parse(SEALED_WHOLE_STRING, Core);
  assert.equal(whole.sealState, "verified");
  assert.equal(Whole.compose(whole, Core), SEALED_WHOLE_STRING);
});

test("a legacy record is legacy: never refused, and a mere read does not seal it", () => {
  const rec = Whole.parse(WHOLE_STRING, Core);
  assert.equal(rec.seal, null);
  assert.equal(rec.sealState, "legacy");
  assert.equal(Whole.compose(rec, Core), WHOLE_STRING,
    "compose reproduces a legacy record as itself — seals are minted at write doors only");
});

test("the seal catches the Recovery Proof's three damages", () => {
  const cut = SEALED_RICH_STRING.slice(0, Math.floor(SEALED_RICH_STRING.length / 2));
  assert.equal(Whole.parse(cut, Core).sealState, "damaged",
    "a backup truncated at 50% still carries its head seal — and fails it");
  const cardFlip = SEALED_RICH_STRING.replace("first-card", "first-carb");
  assert.equal(Whole.parse(cardFlip, Core).sealState, "damaged",
    "a flipped letter in #C is caught");
  const goodFlip = SEALED_RICH_STRING.replace("the-wayfarers-lantern", "the-wayfarers-lanterm");
  assert.equal(Whole.parse(goodFlip, Core).sealState, "damaged",
    "a flipped letter in #G is caught");
  const sealFlip = SEALED_RICH_STRING.replace("#S:d", "#S:e");
  assert.equal(Whole.parse(sealFlip, Core).sealState, "damaged",
    "a flipped letter in the seal itself is caught");
});

test("the Bring preview refuses a damaged seal whole, and names a legacy record plainly", () => {
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  const storage = fakeStorage(sparkRecord, [], null, null);
  const damaged = Whole.previewIncoming(storage, Core,
    SEALED_RICH_STRING.replace("first-card", "first-carb"));
  assert.equal(damaged.sealState, "damaged");
  assert.equal(damaged.readable, false, "a damaged copy is never offered");
  assert.equal(damaged.summary, "This copy is damaged — nothing was brought in.");
  const legacy = Whole.previewIncoming(storage, Core, WHOLE_STRING);
  assert.equal(legacy.sealState, "legacy");
  assert.equal(legacy.readable, true, "a legacy record is never refused");
  assert.match(legacy.summary,
    /This record predates the seal and cannot be checked for damage\./);
  const sealed = Whole.previewIncoming(storage, Core, SEALED_RICH_STRING);
  assert.equal(sealed.sealState, "verified");
  assert.equal(sealed.readable, true);
});

test("applyIncoming refuses a damaged seal even called directly, and seals what it writes", () => {
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  const storage = fakeStorage(sparkRecord, [], null, null);
  const damagedRec = Whole.parse(
    SEALED_RICH_STRING.replace("first-card", "first-carb"), Core);
  const refused = Whole.applyIncoming(storage, Core, damagedRec);
  assert.equal(refused, null, "nothing stands to be returned — nothing was applied");
  assert.equal(storage.getItem(Whole.RECORD_KEY), null, "nothing was written");
  assert.deepEqual(JSON.parse(storage.getItem(Whole.GOODS_SHELF_KEY) || "[]"), [],
    "nothing joined the shelf");
  /* a legacy record brought in gains its seal at the write */
  const legacyRec = Whole.parse(WHOLE_STRING, Core);
  const applied = Whole.applyIncoming(storage, Core, legacyRec);
  assert.equal(applied.sealState, "verified");
  assert.equal(applied.seal, SEAL_OF_WHOLE);
  assert.equal(storage.getItem(Whole.RECORD_KEY), SEALED_WHOLE_STRING,
    "the stored record is the sealed whole");
});

test("a merge is a write: the merged whole is sealed over its result", () => {
  const standing = Whole.parse(SELOR_CODE +
    "#G:the-kind-scarf=earned#C:first-card=earned#V:" + SELOR_VOICE + "#R:2", Core);
  const merged = Whole.mergedWith(standing, Whole.parse(WHOLE_STRING, Core), Core);
  assert.equal(merged.sealState, "verified");
  const text = Whole.compose(merged, Core);
  assert.equal(Whole.parse(text, Core).sealState, "verified",
    "the merged record's seal verifies against its own text");
  assert.equal(Whole.compose(Whole.parse(text, Core), Core), text,
    "and the sealed merge round-trips byte-identically");
});

/* ------------------------- the team roster -------------------------
 * The roster build (Nov 29, 2026 — Aaron's ruling: the crew
 * travels). The rostered string below is the game's own pinned
 * crewed record (IdentityHarness carries the identical literal);
 * the derivation literals were produced by running the game's
 * CompanionGen itself, and are pinned identically in the game's
 * harness and the app's suite. */

const CREWED_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#C:first-card=earned" +
  "#H:ember-cap,river-wrap" +
  "#T:ember@25,keeper@42" +
  "#V:" + SELOR_VOICE +
  "#R:2";

test("UPDATE GATE, CREWED: a record with a roster goes in and comes out identical — the game's bytes", () => {
  const rec = Whole.parse(CREWED_STRING, Core);
  assert.deepEqual(rec.team, [{ role: "ember", world: 25 }, { role: "keeper", world: 42 }]);
  assert.equal(Whole.compose(rec, Core), CREWED_STRING,
    "the site's crewed record is the game's crewed record, byte for byte");
});

test("the roster reads leniently: malformed entries drop, a repeated role keeps its first standing", () => {
  const rec = Whole.parse(SELOR_CODE + "#T:ember@25,bogus,ember@99,keeper@42,UPPER@3,ember@x,keeper@0", Core);
  assert.deepEqual(rec.team, [{ role: "ember", world: 25 }, { role: "keeper", world: 42 }]);
  assert.deepEqual(Whole.parseTeam(""), []);
  assert.equal(Whole.encodeTeam([{ role: "ember", world: 25 }, { role: "ember", world: 99 }]), "ember@25");
});

test("the cradle ports grow the game's own friends, fixture for fixture", () => {
  const em = Whole.deriveMate(SELOR_SEED, { role: "ember", world: 25 });
  assert.equal(em.name, "Coris");
  assert.equal(em.form, "teardrop");
  assert.deepEqual(em.bodyHsl, [42, 80, 56]);
  assert.deepEqual(em.glowHsl, [42, 88, 70]);
  assert.deepEqual(em.accentHsl, [68, 74, 68]);
  assert.equal(em.temperament, "patient");
  assert.equal(Whole.voiceEncode(em.voice), "v1.114.107.32.5.5.8.8");
  assert.equal(em.touchRadius, 30);
  assert.equal(em.trailScale.toFixed(2), "1.19");
  const kp = Whole.deriveMate(SELOR_SEED, { role: "keeper", world: 42 });
  assert.equal(kp.name, "Rudoek");
  assert.equal(kp.form, "cairn");
  assert.deepEqual(kp.bodyHsl, [24, 38, 44]);
  assert.deepEqual(kp.glowHsl, [40, 85, 64]);
  assert.deepEqual(kp.accentHsl, [89, 49, 48]);
  assert.equal(kp.temperament, "sure");
  assert.equal(Whole.voiceEncode(kp.voice), "v1.85.98.66.5.8.10.12");
  assert.equal(kp.touchRadius, 30);
  assert.equal(kp.trailScale.toFixed(2), "1.16");
  const em0 = Whole.deriveMate("spark1-1-1-0-00000000", { role: "ember", world: 25 });
  const kp0 = Whole.deriveMate("spark1-1-1-0-00000000", { role: "keeper", world: 42 });
  assert.equal(em0.name, "Emel");
  assert.equal(em0.form, "shard");
  assert.equal(Whole.voiceEncode(em0.voice), "v1.90.105.41.5.6.7.6");
  assert.equal(kp0.name, "Almaorn");
  assert.equal(kp0.form, "boulder");
  assert.equal(Whole.voiceEncode(kp0.voice), "v1.84.99.12.7.9.11.9");
  assert.equal(kp0.touchRadius, 38);
  assert.equal(Whole.deriveMate(SELOR_SEED, { role: "farfriend", world: 57 }), null,
    "a role with no cradle here derives nothing — and is still carried whole");
});

test("the crew stands in plain words — the same lines the game speaks", () => {
  const rec = Whole.parse(CREWED_STRING, Core);
  const lines = Whole.carriesLines(rec, Core);
  assert.ok(lines.includes("THE CREW"));
  assert.ok(lines.includes("Coris — the Ember · won at The Ember Kept (world 25), earned by waking"));
  assert.ok(lines.includes("Rudoek — the Hearth-Keeper · won at The Shoulder (world 42), earned by waking"));
  assert.ok(Whole.linkSummary(rec, Core).includes("2 friends aboard"),
    "the Link's permission line counts the crew aboard");
});

test("the merge unions the crew, additions only — a roster never shrinks", () => {
  const onlyEmber = Whole.parse(SELOR_CODE + "#T:ember@25", Core);
  const onlyKeeper = Whole.parse(SELOR_CODE + "#T:keeper@42", Core);
  const merged = Whole.mergedWith(onlyEmber, onlyKeeper, Core);
  assert.deepEqual(merged.team, [{ role: "ember", world: 25 }, { role: "keeper", world: 42 }]);
  const unshrunk = Whole.mergedWith(merged, Whole.parse(SELOR_CODE, Core), Core);
  assert.equal(unshrunk.team.length, 2, "a merge with a crewless record keeps the whole crew");
});

test("the seal covers the roster: a sealed crewed record verifies; a flipped letter in #T is refused", () => {
  const sealed = Whole.withSeal(Whole.parse(CREWED_STRING, Core), Core);
  const text = Whole.compose(sealed, Core);
  assert.equal(Whole.parse(text, Core).sealState, "verified");
  assert.equal(Whole.compose(Whole.parse(text, Core), Core), text,
    "the sealed crewed record round-trips, seal included");
  const tampered = text.replace("ember@25", "embeb@25");
  assert.equal(Whole.parse(tampered, Core).sealState, "damaged");
  const sparkRecord = Core.newRecord({ seed: SELOR_SEED, name: "", civilDate: "2026-11-27" });
  const storage = fakeStorage(sparkRecord, [], null, null);
  const refused = Whole.previewIncoming(storage, Core, tampered);
  assert.equal(refused.readable, false, "a damaged roster is never offered");
  assert.equal(refused.summary, "This copy is damaged — nothing was brought in.");
});

test("a role with no cradle here is carried whole, named plainly, never renamed", () => {
  const rec = Whole.parse(SELOR_CODE + "#T:farfriend@57", Core);
  assert.deepEqual(rec.team, [{ role: "farfriend", world: 57 }]);
  assert.equal(Whole.compose(rec, Core), SELOR_CODE + "#T:farfriend@57#R:2",
    "the roster alone stands the version mark, as in the game");
  assert.ok(Whole.carriesLines(rec, Core).includes(
    "A friend of the road · farfriend, won at world 57, earned by waking"));
});
