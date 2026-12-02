/*
 * "What you have" — the Companions pictured shelf and the
 * shared goods-shelf core (Dec 1, 2026, "Purchases reach
 * the Spark", Stage C).
 *
 * The merge and the attach act are factored into
 * docs/assets/js/spark-goods-shelf-core.js precisely so
 * these proofs drive the REAL functions at node level:
 * the merge (dedupe across device shelf + my-orders;
 * state choice; origin words), the lineage write the
 * "Put on my Spark" button and the stall's return flow
 * share (hash-chained, obtained "purchased", earned-only
 * refused), and the session/passport/my-orders reads.
 *
 * THE SPARK UPDATE GATE for this stage: a Whole Record
 * assembled by the real site assembly (Whole.refreshStored
 * over a fake storage) goes in; the attach act runs for a
 * bought good; the record comes out identical except the
 * addition — every previously carried thing still present,
 * origins preserved verbatim. The assembly and the attach
 * are the real ones; only the DOM click that calls the
 * attach is not driven here (the page script is a thin
 * shell over these functions, pinned by the wiring tests
 * at the bottom).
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
const earnedOnly = catalogue.items.find(
  (it) => it.rarity && it.rarity.type === "earned-only");

function fakeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    _map: map,
  };
}

/* --------------------------- the merge --------------------------- */

const ORDER_A = {
  items: [
    { id: "the-seed-pouch", name: "The Seed Pouch" },
    { id: "the-wayfarers-lantern", name: "The Wayfarer's Lantern" },
  ],
  receivedAt: "2026-12-01T00:00:00Z", amountTotalCents: 900,
  currency: "usd", sessionId: "cs_order_a",
};
const ORDER_B = {
  items: [{ id: "the-seed-pouch", name: "The Seed Pouch" }],
  receivedAt: "2026-12-01T01:00:00Z", amountTotalCents: 200,
  currency: "usd", sessionId: "cs_order_b",
};

test("merge: a good in both sources appears once, on the Spark, with its device origin", () => {
  const cards = Shelf.mergeOwned({
    shelf: [{ itemId: "the-wayfarers-lantern", obtained: "purchased", chainHash: "aaaa001" }],
    orders: [ORDER_A],
    catalogue: catalogue.items,
  });
  const lantern = cards.filter((c) => c.id === "the-wayfarers-lantern");
  assert.equal(lantern.length, 1, "deduped across device and orders");
  assert.equal(lantern[0].state, "on-spark");
  assert.equal(lantern[0].onSpark, true);
  assert.equal(lantern[0].originWord, "Bought");
  assert.equal(lantern[0].name, "The Wayfarer's Lantern");
});

test("merge: state choice — in the record stands, orders-only waits with its order's session", () => {
  const cards = Shelf.mergeOwned({
    shelf: [{ itemId: "the-astrolabe-charm", obtained: "earned" }],
    orders: [ORDER_A, ORDER_B],
    catalogue: catalogue.items,
  });
  assert.deepEqual(cards.map((c) => c.id),
    ["the-astrolabe-charm", "the-seed-pouch", "the-wayfarers-lantern"],
    "device goods first in shelf order, then orders-only in order order, each once");
  const pouch = cards.find((c) => c.id === "the-seed-pouch");
  assert.equal(pouch.state, "waiting", "in two orders but not on this device: attach is offered");
  assert.equal(pouch.onSpark, false);
  assert.equal(pouch.obtained, "purchased");
  assert.equal(pouch.sessionId, "cs_order_a", "the first order that names it lends its session");
  const charm = cards.find((c) => c.id === "the-astrolabe-charm");
  assert.equal(charm.state, "on-spark");
});

test("merge: origin words are plain — Bought, Earned, Gifted", () => {
  assert.equal(Shelf.originWord("purchased"), "Bought");
  assert.equal(Shelf.originWord("earned"), "Earned");
  assert.equal(Shelf.originWord("gifted"), "Gifted");
  assert.equal(Shelf.originWord("stolen"), "", "an unknown origin gets no invented word");
  const cards = Shelf.mergeOwned({
    shelf: [
      { itemId: "the-north-bead", obtained: "gifted" },
      { itemId: "the-astrolabe-charm", obtained: "earned" },
    ],
    orders: [],
    catalogue: catalogue.items,
  });
  assert.deepEqual(cards.map((c) => c.originWord), ["Gifted", "Earned"]);
});

test("merge: names resolve from the catalogue, then the order, then the id", () => {
  const cards = Shelf.mergeOwned({
    shelf: [],
    orders: [{ items: [{ id: "the-seed-pouch", name: "Wrong Name" },
      { id: "a-good-the-catalogue-lacks", name: "Named By The Order" }],
      sessionId: "cs_x" }],
    catalogue: catalogue.items,
  });
  assert.equal(cards[0].name, "The Seed Pouch", "the catalogue's name wins");
  assert.equal(cards[1].name, "Named By The Order", "the order's name stands when the catalogue has none");
});

/* --------------------- the session / orders reads --------------------- */

test("reads: the session comes the accounts way — SparkAccount first, the storage key behind it", () => {
  const storage = fakeStorage({ "sof.account.session.v1": "stored-session" });
  assert.equal(Shelf.keeperSession({ localStorage: storage }), "stored-session");
  assert.equal(Shelf.keeperSession({
    localStorage: storage,
    SparkAccount: { session: () => "live-session" },
  }), "live-session");
  assert.equal(Shelf.keeperSession({ localStorage: fakeStorage() }), "");
});

test("reads: my-orders is not even asked when signed out, and a bad answer is no answer", async () => {
  let asked = 0;
  const signedOut = {
    localStorage: fakeStorage(),
    fetch: async () => { asked++; return { ok: true, json: async () => ({ ok: true, orders: [] }) }; },
  };
  assert.equal(await Shelf.loadMyOrders(signedOut), null);
  assert.equal(asked, 0, "no session, no question");
  const storage = fakeStorage({ "sof.account.session.v1": "s1" });
  const refused = {
    localStorage: storage,
    fetch: async () => ({ ok: false, json: async () => ({ ok: false, reason: "session" }) }),
  };
  assert.equal(await Shelf.loadMyOrders(refused), null);
  const answered = {
    localStorage: storage,
    fetch: async (url, opts) => {
      assert.equal(url, "/.netlify/functions/stall");
      const body = JSON.parse(opts.body);
      assert.equal(body.action, "my-orders");
      assert.equal(body.session, "s1");
      return { ok: true, json: async () => ({ ok: true, orders: [ORDER_A] }) };
    },
  };
  assert.deepEqual(await Shelf.loadMyOrders(answered), [ORDER_A]);
});

/* --------------------------- the attach --------------------------- */

test("attach: the lineage write — brass tag fields, obtained purchased, hash-chained", () => {
  const storage = fakeStorage({
    [Shelf.GOODS_SHELF_KEY]: JSON.stringify([
      { itemId: "the-north-bead", obtained: "earned", chainHash: "zzzz999" },
    ]),
  });
  const row = byId["the-seed-pouch"];
  const entry = Shelf.attachGood(storage, "the-seed-pouch", row,
    { sessionId: "cs_order_a" }, { moon: 6, patternDay: 152 });
  assert.ok(entry);
  assert.equal(entry.obtained, "purchased");
  assert.equal(entry.obtainedPatternDay, 152);
  assert.equal(entry.edition, row.rarity.edition || "");
  assert.equal(entry.chainHash,
    Shelf.checksum("zzzz999|the-seed-pouch|cs_order_a|152|card"),
    "the hash chains to the entry before it, as the stall's write always did");
  const shelf = JSON.parse(storage.getItem(Shelf.GOODS_SHELF_KEY));
  assert.equal(shelf.length, 2, "additions only — the earned entry stands untouched");
  assert.deepEqual(shelf[0],
    { itemId: "the-north-bead", obtained: "earned", chainHash: "zzzz999" });
});

test("attach: idempotent for a good already standing as purchased; a failed write is null", () => {
  const storage = fakeStorage({
    [Shelf.GOODS_SHELF_KEY]: JSON.stringify([
      { itemId: "the-seed-pouch", obtained: "purchased", chainHash: "aaaa001" },
    ]),
  });
  const again = Shelf.attachGood(storage, "the-seed-pouch",
    byId["the-seed-pouch"], { sessionId: "cs_other" }, { patternDay: 1 });
  assert.equal(again.chainHash, "aaaa001", "the standing entry answers; nothing is written twice");
  assert.equal(JSON.parse(storage.getItem(Shelf.GOODS_SHELF_KEY)).length, 1);
  const broken = {
    getItem: () => null,
    setItem: () => { throw new Error("storage full"); },
  };
  assert.equal(Shelf.attachGood(broken, "the-seed-pouch",
    byId["the-seed-pouch"], {}, {}), null,
    "a write that fails reports failure — the good stays the keeper's in their orders");
});

test("attach: an earned-only good can never be written as purchased", () => {
  const storage = fakeStorage();
  const entry = Shelf.attachGood(storage, earnedOnly.id, earnedOnly,
    { sessionId: "cs_forged" }, { patternDay: 1 });
  assert.equal(entry, null, "the attach path invents no road for earned goods");
  assert.equal(storage.getItem(Shelf.GOODS_SHELF_KEY), null, "nothing was written");
});

/* ------------------------- THE UPDATE GATE ------------------------- */

test("UPDATE GATE (Stage C): record in, attach runs, record out identical except the addition", () => {
  const SELOR_SEED = "spark1-8-217-1-iuebk69z";
  const sparkRecord = Core.newRecord({
    seed: SELOR_SEED, name: "", civilDate: "2026-11-27",
  });
  const storage = fakeStorage({
    [Core.STORAGE_KEY]: JSON.stringify(sparkRecord),
    [Shelf.GOODS_SHELF_KEY]: JSON.stringify([
      { itemId: "the-astrolabe-charm", obtained: "earned", chainHash: "aaaa001" },
      { itemId: "the-north-bead", obtained: "gifted", chainHash: "aaaa002" },
    ]),
  });
  const before = Whole.refreshStored(storage, Core);
  assert.ok(before, "the record assembles before the attach");
  assert.deepEqual(before.goods, {
    "the-astrolabe-charm": "earned",
    "the-north-bead": "gifted",
  });
  const textBefore = storage.getItem(Whole.RECORD_KEY);

  /* The attach act — the very call the shelf's button makes. */
  const entry = Shelf.attachGood(storage, "the-seed-pouch",
    byId["the-seed-pouch"], { sessionId: "cs_order_a" },
    { moon: 6, patternDay: 152 });
  assert.ok(entry && entry.obtained === "purchased");

  const after = Whole.refreshStored(storage, Core);
  const textAfter = storage.getItem(Whole.RECORD_KEY);
  assert.notEqual(textAfter, textBefore, "the record grew by the one addition");
  assert.deepEqual(after.goods, {
    "the-astrolabe-charm": "earned",
    "the-north-bead": "gifted",
    "the-seed-pouch": "purchased",
  }, "the bought good reads purchased — never earned — and every carried thing still stands");
  assert.equal(after.passportCode, before.passportCode);
  assert.deepEqual(after.cards, before.cards);
  assert.deepEqual(after.honours, before.honours);
  assert.deepEqual(after.wardrobe, before.wardrobe);
  assert.equal(after.voice, before.voice);
  const parsed = Whole.parse(textAfter, Core);
  assert.equal(Whole.compose(parsed, Core), textAfter,
    "the record after the attach round-trips byte-identically");
  assert.equal(parsed.sealState, "verified", "and its seal verifies whole");
  /* additions only, at the shelf itself */
  const shelf = JSON.parse(storage.getItem(Shelf.GOODS_SHELF_KEY));
  assert.equal(shelf.length, 3);
  assert.equal(shelf[0].obtained, "earned");
  assert.equal(shelf[1].obtained, "gifted");
});

/* ----------------------------- wiring ----------------------------- */

test("wiring: companions loads the core before the stall, and the shelf stands under the Spark", () => {
  const html = read("docs/companions.html");
  const coreAt = html.indexOf("spark-goods-shelf-core.js");
  const stallAt = html.indexOf("spark-stall-checkout.js");
  const shelfAt = html.indexOf("companions-owned-shelf.js");
  assert.ok(coreAt > -1 && stallAt > coreAt, "the core stands before the stall checkout");
  assert.ok(shelfAt > stallAt, "the shelf script stands after them");
  assert.ok(html.includes('id="what-you-have"'),
    "the shelf's host stands on the page");
  /* RE-SEATED Dec 1, 2026 (the account holds the Spark):
   * the shelf stood in the Carrying room's Whole Record
   * section when this pin was written, and Aaron's phone
   * proof of record 362 failed on exactly that — "I
   * didn't see anyway to put it on." The shelf now
   * stands in the Your Spark room, right under the
   * Spark, and the pin holds it there; the Carrying
   * room's carries view still yields its THINGS CARRIED
   * lines to the pictured shelf when it stands (the
   * link asserts below), so the tie to the Whole Record
   * is unbroken — only the seat moved, to where a
   * keeper actually looks. */
  const sparkPanelAt = html.indexOf('data-room-panel="spark"');
  const stallPanelAt = html.indexOf('data-room-panel="stall"');
  const shelfSeat = html.indexOf('id="what-you-have"');
  assert.ok(shelfSeat > sparkPanelAt && shelfSeat < stallPanelAt,
    "the shelf stands in the Your Spark room, under the Spark");
});

test("wiring: one lineage write — the stall and the shelf both call the core's attach", () => {
  const stall = read("docs/assets/js/spark-stall-checkout.js");
  assert.match(stall, /core\.attachGood\(window\.localStorage/);
  assert.ok(!/chainHash: hash/.test(stall), "no second copy of the lineage write stands in the stall");
  const shelf = read("docs/assets/js/companions-owned-shelf.js");
  assert.match(shelf, /Core\.attachGood\(window\.localStorage/);
  assert.match(shelf, /pushAfterPurchase/,
    "the account carry runs after the attach, as the stall's flow runs it");
  assert.match(shelf, /assets\/img\/shop\/goods\//,
    "the cards reuse the shop shelf's per-good art, not a second art system");
  const link = read("docs/assets/js/spark-whole-record-link.js");
  assert.match(link, /THINGS CARRIED[\s\S]{0,200}shelfStands/,
    "the carries view yields its goods lines to the pictured shelf when it stands");
  assert.match(link, /SparkWholeLink = \{ redraw: drawWhole \}/);
});

/* ------------- record 364: the shelf made obvious -------------
 * Aaron, on his own device, found no inventory on this
 * page: the shelf was JS-drawn into an unnamed space at
 * the bottom of the room, and a failed catalogue read
 * left a blank. These pins hold the fix: the heading
 * stands in the HTML itself, the script fills only the
 * body beneath it, failure speaks in plain words, and
 * two signposts point at the shelf. */

test("obvious: the heading and the plain line stand in the HTML itself, above the body the script fills", () => {
  const html = read("docs/companions.html");
  const hostAt = html.indexOf('id="what-you-have"');
  const bodyAt = html.indexOf('id="what-you-have-body"');
  assert.ok(hostAt > -1 && bodyAt > hostAt,
    "the shelf's body stands inside the shelf's section");
  const head = html.slice(hostAt, bodyAt);
  assert.ok(head.includes(">What you have</h3>"),
    "the heading is static HTML, not drawn by a script");
  assert.ok(head.includes("Everything your Spark carries"),
    "one plain line says what the shelf is");
  assert.ok(head.includes("Put on my Spark"),
    "and how a card is worn");
});

test("obvious: the script fills the body and never writes a heading of its own", () => {
  const shelf = read("docs/assets/js/companions-owned-shelf.js");
  assert.ok(!shelf.includes("What you have</h3>"),
    "no injected heading — a cached old script was the only thing that could erase the static one, and the page bumps its version");
  assert.match(shelf, /getElementById\("what-you-have-body"\)/,
    "the render targets the body under the standing heading");
  assert.match(shelf, /body\.innerHTML = html/,
    "cards and notes land in the body, the heading untouched");
});

test("obvious: no invisible failure — an unreadable shelf speaks in plain words", () => {
  const shelf = read("docs/assets/js/companions-owned-shelf.js");
  assert.match(shelf, /function renderUnread\(\)/,
    "the failure drawing exists");
  assert.ok(shelf.includes("This shelf could not be"),
    "it says the shelf could not be read");
  assert.ok(shelf.includes("safe in your Spark's record"),
    "it says the keeper's things are safe in the Spark's record");
  assert.ok(shelf.includes("the text list in the Carrying room stands whole"),
    "and it points at the Carrying room's standing text list");
  assert.match(shelf, /\.catch\(function \(\) \{ renderUnread\(\); \}\)/,
    "a failed read lands on the plain line, not a blank");
  assert.match(shelf, /!Array\.isArray\(data\.items\)\) \{ renderUnread\(\); return; \}/,
    "an unreadable catalogue lands on the plain line too");
  assert.match(shelf, /if \(!Core\) \{ renderUnread\(\); return; \}/,
    "even a missing core leaves the line under the heading");
});

test("obvious: a signpost stands under the Spark, and the Stall points at the shelf", () => {
  const html = read("docs/companions.html");
  const sparkPanelAt = html.indexOf('data-room-panel="spark"');
  const signpostAt = html.indexOf("data-shelf-signpost");
  const shelfSeat = html.indexOf('id="what-you-have"');
  assert.ok(signpostAt > sparkPanelAt && signpostAt < shelfSeat,
    "the signpost stands in the Your Spark room, above the shelf");
  assert.ok(html.includes('href="#what-you-have" data-shelf-signpost'),
    "the signpost is a plain anchor to the shelf — it stands even if no script runs");
  assert.ok(html.includes("your Spark&rsquo;s shelf"),
    "and it names the shelf in plain words");
  const shelf = read("docs/assets/js/companions-owned-shelf.js");
  assert.match(shelf, /scrollIntoView\(\{ behavior: "smooth"/,
    "the script only adds the smooth ride to the standing anchor");
  const stallAt = html.indexOf('data-room-panel="stall"');
  const homeAt = html.indexOf('data-room-panel="home"');
  const stall = html.slice(stallAt, homeAt);
  assert.ok(stall.includes('href="#what-you-have"'),
    "the Stall's intro links to the shelf (the room switcher opens the Your Spark room for it)");
  assert.ok(stall.includes("Where bought goods stand"),
    "and says plainly where bought goods stand");
});
