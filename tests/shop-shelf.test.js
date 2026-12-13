/*
 * The shop shelf's selling-point truths — Nov 24, 2026;
 * the whole-shelf and Scribe truths updated Nov 30, 2026
 * for the one-page storefront redesign.
 *
 * Pins the claims a buyer relies on, so they cannot drift
 * stale the way the homepage's app section did: the buy
 * road that works TODAY is the human-confirmed Cash App
 * door (confirm in writing first, pay second, Aaron
 * confirms receipt by hand); the book is HELD by Aaron's
 * word and not sold anywhere — and since the redesign it
 * carries no price on this page, held meaning held; the
 * Spark goods shelf shows the whole standing catalogue —
 * all 70 goods at the set band prices, the First Shelf's
 * 22 in full and the rest by name and band — with no buy
 * control anywhere on the shelf itself (the basket stands
 * at the Stall, beside the keeper's Spark) and no buy
 * control anywhere on the page but the standard shelf
 * pieces (the two Tensor Bands, and — since Nov 30,
 * 2026 — the Pattern Calendar, whose own road is proven
 * in shop-calendar.test.js); and the buyer's practical
 * page (shipping, timing, returns) stands on the page.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const shop = readFileSync(new URL("../docs/shop.html", import.meta.url), "utf8");
const goodsData = JSON.parse(readFileSync(new URL("../docs/assets/data/spark-goods.json", import.meta.url), "utf8"));

test("the ordering road names the Cash App door, confirm before pay", () => {
  assert.match(shop, /Cash App/);
  // Re-pinned 2026-12-13 at Aaron's word ("Fix that all"): the ordering
  // road names the Codex's own Cash App handle, not Aaron's personal one —
  // the same swap PR #585 made everywhere else on the site.
  assert.match(shop, /\$CodexOfReality/);
  assert.match(shop, /Nothing is\s+charged before that confirmation/);
  assert.match(shop, /Aaron confirms receipt by hand/);
  assert.match(shop, /No payment before confirmation, ever/);
});

test("the book stands held, not for sale — and carries no price here", () => {
  const card = shop.slice(shop.indexOf('id="aarons-laws"'), shop.indexOf('id="spark-connected"'));
  assert.match(card, /not publishing it\s+yet/);
  assert.match(card, /not for sale anywhere/);
  assert.ok(!/\$\d/.test(card), "held means held: no price stands in the Scribe card");
  assert.ok(!/data-shop-item/.test(card), "no buy control in the Scribe card");
});

test("the goods shelf shows the whole catalogue: 22 in full, the rest by name and band", () => {
  // The shelf slice runs from the shelf to the clothing
  // section that follows it in the redesigned programme.
  // 48 rows: the game's purchasable pieces Comet Crest
  // and Prism Trail stand on the shelf with the rest
  // (the Dec 7, 2026 shelf build, landed with the
  // ledger-port re-strike); Aurora Glow joined them
  // Dec 13, 2026 on Aaron's word, priced at the set
  // Pocket band ($2) over its 99-cent draft figure.
  const shelf = shop.slice(shop.indexOf('id="spark-goods-shelf"'), shop.indexOf('id="clothing-merch"'));
  const cards = shelf.match(/class="good-card"/g) || [];
  assert.equal(cards.length, 22);
  const rows = shelf.match(/<li>\s*<span>/g) || [];
  assert.equal(rows.length, 48);
  for (const item of goodsData.items) {
    const shown = item.name.replace(/&/g, "&amp;");
    assert.ok(shelf.includes(shown), `good shown on the shelf: ${item.name}`);
  }
  for (const band of ["Pocket · $2", "Keeper · $7", "Heirloom · $19"]) {
    assert.ok(shelf.includes(band), `band shown: ${band}`);
  }
  assert.match(shelf, /never power, never progress/);
  assert.match(shelf, /never\s+carry the tag/);
  assert.ok(shelf.includes('href="companions.html#spark-stall"'), "the shelf names the Stall road");
  assert.ok(!/data-shop-item/.test(shelf), "no buy control on the goods shelf");
});

test("only the standard shelf pieces carry buy buttons", () => {
  const items = [...shop.matchAll(/data-shop-item="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(items, ["pattern-calendar-2026-2027", "pattern-calendar-2027-2028", "tensor-band", "tensor-band-pair"]);
});

test("the buyer's practical page stands: shipping, timing, returns", () => {
  const s = shop.slice(shop.indexOf('id="shipping-returns"'), shop.indexOf('Living Technology Archive'));
  for (const head of ["Timing", "Photographed before it ships", "Shipping", "If something is wrong", "Returns", "Copper, honestly"]) {
    assert.ok(s.includes(head), `section present: ${head}`);
  }
  assert.match(s, /maker's word is the warranty/);
});

test("joining no longer promises Stripe alone opens the tiers", () => {
  const tiers = shop.slice(shop.indexOf('id="spark-connected"'), shop.indexOf('id="spark-goods"'));
  assert.ok(!/Joining opens the moment Stripe is connected/.test(tiers));
  assert.match(tiers, /accounts standing/);
});
