/*
 * The shop's app-face restructure (Dec 5, 2026) —
 * Aaron's word the same evening: the items were not
 * clickable, Ember gave no discount, and the shop must
 * feel more app like, with less scrolling and side
 * scrolls. The pins:
 *
 * every merch card is a road — its picture and its name
 * carry the good's own Fourthwall link (the form the
 * picture shows, on a multi-form card), a single-road
 * card is marked for the whole-card stretch, and every
 * product link carries its Ember slug and price, equal
 * to the discount road's own catalogue (imported from
 * the function's core, so page and road cannot drift);
 * the Holiday and Clothing shelves stand as rails with
 * working arrows; the display Shop Spark's named seat
 * stands empty at the head of the goods; the Ember
 * purse panel and the sticky-bar purse chip stand; the
 * page opens on one shelf (the app module), with hash
 * roads preserved; and the Ember module speaks the
 * boundary plainly while the road is dark and never
 * spends on a refusal.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { EMBER_CATALOGUE } from "../netlify/functions/lib/ember-discount-core.mjs";

const shop = readFileSync(new URL("../docs/shop.html", import.meta.url), "utf8");
const emberJs = readFileSync(new URL("../docs/assets/js/shop-ember.js", import.meta.url), "utf8");
const appJs = readFileSync(new URL("../docs/assets/js/shop-app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../docs/assets/css/shop.css", import.meta.url), "utf8");

const FW = "https://codex-of-reality-shop.fourthwall.com/products/";
const cards = [...shop.matchAll(/<article class="(merch-card[^"]*)">([\s\S]*?)<\/article>/g)]
  .map((m) => ({ cls: m[1], body: m[2] }));

test("every merch card is a road: picture and name carry the good's link", () => {
  assert.equal(cards.length, 19, "the page's nineteen merch cards");
  for (const card of cards) {
    const roads = [...card.body.matchAll(/<a class="merch-road" href="([^"]+)"/g)]
      .map((m) => m[1]);
    assert.equal(roads.length, 2, "picture and name, both roads");
    assert.equal(roads[0], roads[1], "both roads lead to the same good");
    assert.ok(roads[0].startsWith(FW), "the road is the good's Fourthwall page");
    const slug = roads[0].slice(FW.length);
    assert.ok(EMBER_CATALOGUE[slug], `${slug} stands in the Ember catalogue`);
    /* The lead road is one of the card's own product roads. */
    const own = [...card.body.matchAll(/data-ember-slug="([a-z0-9-]+)"/g)]
      .map((m) => m[1]);
    assert.ok(own.includes(slug), "the lead road is the card's own");
  }
});

test("single-road cards stretch the road over the whole card; multi-form cards do not", () => {
  let singles = 0;
  for (const card of cards) {
    const slugs = new Set([...card.body.matchAll(/data-ember-slug="([a-z0-9-]+)"/g)]
      .map((m) => m[1]));
    if (slugs.size === 1) {
      singles++;
      assert.match(card.cls, /merch-card--single/, "a one-road card is marked single");
    } else {
      assert.doesNotMatch(card.cls, /merch-card--single/,
        "a multi-form card keeps one road per form");
    }
  }
  assert.equal(singles, 16, "sixteen single-road cards");
  assert.match(css, /\.merch-card--single > p > a\.btn::after/,
    "the stretch stands in the stylesheet");
});

test("every product link carries its Ember price, equal to the road's catalogue", () => {
  const tagged = [...shop.matchAll(/data-ember-slug="([a-z0-9-]+)" data-ember-cents="(\d+)"/g)];
  assert.equal(tagged.length, 23, "twenty-three product roads across the cards");
  for (const [, slug, cents] of tagged) {
    assert.ok(EMBER_CATALOGUE[slug], slug);
    assert.equal(Number(cents), EMBER_CATALOGUE[slug].priceCents, slug);
  }
});

test("the Holiday and Clothing shelves stand as rails, with arrows that slide them", () => {
  const rails = [...shop.matchAll(/<div class="goods-grid goods-rail">/g)];
  assert.equal(rails.length, 2, "two rails: holiday and clothing");
  const arrows = [...shop.matchAll(/data-rail-step="(-?1)"/g)];
  assert.equal(arrows.length, 4, "a back and a forward arrow per rail");
  assert.match(css, /#holiday-selection \.goods-rail[\s\S]*?overflow-x:auto/);
  assert.match(css, /scroll-snap-type:x mandatory/);
  assert.match(appJs, /scrollBy/, "the arrows slide their rail");
});

test("the display Shop Spark's seat stands at the head of the goods, and the keeper's seat stands untouched above it", () => {
  const seat = shop.indexOf('id="shop-spark-display-seat"');
  const holiday = shop.indexOf('id="holiday-selection"');
  const keeperSeat = shop.indexOf('id="shop-spark-seat"');
  assert.ok(keeperSeat > -1 && seat > keeperSeat, "the display seat stands below the keeper's own");
  assert.ok(seat > -1 && seat < holiday, "the display seat stands at the head of the goods");
});

test("the Ember purse stands in the Buy-today room and in the sticky bar", () => {
  assert.match(shop, /id="shop-ember-purse"/);
  assert.match(shop, /id="shop-ember-chip"/);
  assert.match(shop, /10 Embers\s+take \$1 off a Fourthwall good, up to half its price/);
  assert.match(shop, /assets\/js\/shop-ember\.js/);
  assert.match(shop, /assets\/js\/shop-app\.js/);
});

test("the page opens on one shelf, and a named place opens its own shelf", () => {
  assert.match(appJs, /openShelf\("clothing", null\)/, "the door opens on the clothing shelf");
  assert.match(appJs, /location\.hash/, "the hash road is read");
  assert.match(appJs, /closest\("\[data-chip\]"\)/, "a place finds its shelf from the page itself");
});

test("the Ember module names the dark boundary and never spends on a refusal", () => {
  assert.match(emberJs, /the code road is not lit yet/);
  assert.match(emberJs, /Nothing was spent/);
  assert.match(emberJs, /\/\.netlify\/functions\/ember-discount/);
  assert.match(emberJs, /appendEmberSpend/,
    "the device copy settles through the engine's own door");
  assert.match(emberJs, /refreshEmberMirror/,
    "the purse is read through the engine's own mirror door");
});
