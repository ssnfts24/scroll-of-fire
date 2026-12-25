"use strict";
/*
 * Posted goods direct to the online good only
 * (Dec 19, 2026, Aaron's word over his own shop's deck
 * page: "The codex deck and stuff on my SPATT shop
 * should direct to the online good only").
 *
 * A posted good — its hand-over words say so: the kind
 * "post", or "by post" / "posted" — no longer sells
 * through the hosted page's own payment roads. At serve
 * time, on both roads (the dressed road and the frame
 * road), its card's payment buttons to Stripe, Venmo,
 * Cash App and PayPal, the code chips beside them, the
 * "Where each road goes" line, and the roads carried
 * inside its choices (data-variants) are rested, and
 * one direction stands in their place: "Order at
 * <Store>" where the record carries a verified online
 * listing address, otherwise the being-placed line. A
 * mailto road is not a payment road and stands; a
 * sold-out card is left as it stands; the buyer Spark's
 * pay answer gives the same direction. Proven here on
 * stored pages in both generator shapes, and on Aaron's
 * own standing page, carried in the keeper's publish
 * payload.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const CTX = { houseKeyOk: true, at: "2026-12-19T12:00:00.000Z" };
const PLACED = "This good is sold from its online store, not from this page. It is being placed in its online store now; ask at the table meanwhile.";

/* the fixture shape: pay rows standing in the card, as
   the web publish road composes them */
const FIXTUREPAGE = `<!doctype html><html><head><title>Test Shop</title></head><body><main>
<h1 class="shopname">Test Shop</h1>
<div id="stage">
<div class="wcard" data-i="0"><div class="tcard"><h3>Codex Game Deck</h3><p class="price">$24.99</p><p class="line">Forty-four cards, poker size.</p><p class="handed">Handed over: by post</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/test-deck" target="_blank" rel="noopener">Card</a><a class="paybtn" href="https://venmo.com/u/TestShop?txn=pay&amp;amount=24.99" target="_blank" rel="noopener">Venmo</a><a class="paybtn" href="https://cash.app/$TestShop/24.99" target="_blank" rel="noopener">Cash App</a><a class="paybtn" href="https://www.paypal.com/paypalme/TestShop/24.99" target="_blank" rel="noopener">PayPal</a><button class="qrchip" data-qr="https://buy.stripe.com/test-deck" data-cap="Codex Game Deck" data-dest="Stripe at buy.stripe.com">Code</button></div><p class="roadgoes">Where each road goes: Card to Stripe, Venmo to Venmo, Cash App to Cash App, PayPal to PayPal.</p></div></div>
<div class="wcard" data-i="1"><div class="tcard"><h3>Codex Tarot Deck</h3><p class="price">$39.99</p><p class="line">Sixty-nine cards, tarot size.</p><p class="handed">Handed over: by post</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/test-tarot" target="_blank" rel="noopener">Card</a><button class="qrchip" data-qr="https://buy.stripe.com/test-tarot" data-cap="Codex Tarot Deck" data-dest="Stripe at buy.stripe.com">Code</button></div></div></div>
<div class="wcard" data-i="2"><div class="tcard"><h3>Table Mug</h3><p class="price">$12.00</p><p class="line">A mug for the table.</p><p class="handed">Handed over: at the table</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/test-mug" target="_blank" rel="noopener">Card</a></div></div></div>
<div class="wcard" data-i="3"><div class="tcard"><h3>Email Print</h3><p class="price">$5.00</p><p class="line">A print, sent by email.</p><p class="handed">Handed over: by email</p><div class="payrow"><a class="paybtn first" href="mailto:shop@example.com?subject=Email%20Print%20Order" target="_blank" rel="noopener">Order by Email</a></div></div></div>
<div class="wcard" data-i="4"><div class="tcard"><h3>Fourthwall Tee</h3><p class="price">$28.00</p><p class="line">A tee, printed and shipped by Fourthwall.</p><p class="handed">Handed over: printed and shipped by Fourthwall</p><div class="payrow"><a class="paybtn first" href="https://test-shop.fourthwall.com/products/tee" target="_blank" rel="noopener">Order at Fourthwall</a></div></div></div>
<div class="wcard" data-i="5"><div class="tcard"><h3>Tensor Band</h3><p class="price">$44.44</p><p class="line">Made to order: write first, and sizing, finish, price, shipping and timing are confirmed in writing before you pay.</p><p class="handed">Handed over: made to order, by post</p><div class="payrow"><a class="paybtn first" href="mailto:shop@example.com?subject=Tensor%20Band%20Order" target="_blank" rel="noopener">Write First</a></div></div></div>
<div class="wcard" data-i="6"><div class="tcard"><h3>Sold-Out Deck</h3><p class="price">$19.99</p><p class="line">A deck, gone for now.</p><p class="handed">Handed over: by post</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/test-gone" target="_blank" rel="noopener">Card</a></div></div></div>
</div>
</main></body></html>`;

const FIELDS = {
  display: "Test Shop",
  greeting: "Goods at the table.",
  sparkName: "Fael",
  line: "A test shop.",
  seller: "Test Seller",
  contactRoad: { kind: "email", value: "shop@example.com" },
  goods: [
    { name: "Codex Game Deck", line: "Forty-four cards, poker size.", price: "$24.99", handover: "by post" },
    { name: "Codex Tarot Deck", line: "Sixty-nine cards, tarot size.", price: "$39.99", handover: "by post", online: "https://www.drivethrucards.com/product/000-test-tarot" },
    { name: "Table Mug", line: "A mug for the table.", price: "$12.00", handover: "at the table" },
    { name: "Email Print", line: "A print, sent by email.", price: "$5.00", handover: "by email" },
    { name: "Fourthwall Tee", line: "A tee, printed and shipped by Fourthwall.", price: "$28.00", handover: "printed and shipped by Fourthwall" },
    { name: "Tensor Band", line: "Made to order: write first.", price: "$44.44", handover: "made to order, by post" },
    { name: "Sold-Out Deck", line: "A deck, gone for now.", price: "$19.99", handover: "by post", availability: "Sold out" },
  ],
};

/* the app shape: a roads box on the card, and the
   choices carried in data-variants with their roads */
const APPPAGE = `<!doctype html><html><head><title>Test Shop</title></head><body><main>
<h1 class="shopname">Test Shop</h1>
<div id="stage"><div class="wcard on" data-i="0" data-variants='[{"name":"Large","price":"$30.00","roads":[{"label":"Card","dest":"Stripe at buy.stripe.com","href":"https://buy.stripe.com/app-mug-large"}],"href":"https://buy.stripe.com/app-mug-large"}]'><div class="tcard"><h3>Clay Mug</h3><p class="price">$25.00</p><p class="handed">Handed over: by post</p><div class="roads"><a class="paybtn" href="https://buy.stripe.com/app-mug">Card</a><a class="paybtn" href="https://venmo.com/u/TestShop">Venmo</a><button class="qrchip" data-qr="https://buy.stripe.com/app-mug">Code</button></div></div></div></div>
</main></body></html>`;

const APPFIELDS = {
  display: "Test Shop",
  sparkName: "Fael",
  line: "A test shop.",
  contactRoad: { kind: "email", value: "shop@example.com" },
  goods: [{ name: "Clay Mug", line: "Hand thrown.", price: "$25.00", handover: "post", postage: "$4.50" }],
};

/* A good's card, lifted whole from a served page: the
   wcard block carrying its name in its h3. A served page
   can carry an escaped copy of its own cards inside its
   machinery (quotes backslashed); those copies are not
   the card, and are skipped. The block is bounded by
   the next card or by the house furniture that follows
   the stage. */
const cardOf = (page, name) => {
  let at = -1;
  for (;;) {
    at = page.indexOf('<div class="wcard', at + 1);
    assert.ok(at >= 0, "the card stands for " + name);
    let en = page.length;
    for (const mark of ['<div class="wcard', '<div id="gateFrame"', '<div id="gateSeat"', "</main>", "</body>"]) {
      const j = page.indexOf(mark, at + 1);
      if (j > at && j < en) en = j;
    }
    const slice = page.slice(at, en);
    if (slice.includes("<h3>" + name + "</h3>") && !slice.includes('\\"')) return slice;
  }
};

async function servedFixture() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug: "test-shop", display: FIELDS.display, sparkName: FIELDS.sparkName, line: FIELDS.line, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug: "test-shop", html: FIXTUREPAGE, fields: FIELDS, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

test("fixture shape, dressed road: a posted good's payment roads rest, the direction stands", async () => {
  const store = await servedFixture();
  const h = (await core.serveShop(store, "test-shop")).html;
  const deck = cardOf(h, "Codex Game Deck");
  for (const gone of ["buy.stripe.com/test-deck", "venmo.com/u/TestShop", "cash.app/$TestShop", "paypal.com/paypalme/TestShop", "qrchip", "Where each road goes"]) {
    assert.ok(!deck.includes(gone), "the deck's card no longer carries " + gone);
  }
  assert.ok(deck.includes(PLACED), "the being-placed line stands where the deck's roads stood");
  assert.ok(deck.includes("Forty-four cards, poker size.") && deck.includes("$24.99") && deck.includes("Handed over: by post"), "the description, the price and the hand-over line stay on the card");
  const tarot = cardOf(h, "Codex Tarot Deck");
  assert.ok(!tarot.includes("buy.stripe.com/test-tarot") && !tarot.includes("qrchip"), "the tarot's payment roads rest too");
  assert.ok(tarot.includes("Order at Drivethrucards"), "a good carrying a verified listing stands the Order-at road, its store named from the address");
  assert.ok(tarot.includes('href="https://www.drivethrucards.com/product/000-test-tarot"'), "the road links out to the listing");
  assert.ok(tarot.includes("Sold at Drivethrucards, its online store. This page does not take payment for it."), "and says plainly where the sale stands");
});

test("fixture shape, dressed road: the goods outside the word stand untouched", async () => {
  const store = await servedFixture();
  const h = (await core.serveShop(store, "test-shop")).html;
  assert.ok(cardOf(h, "Table Mug").includes("buy.stripe.com/test-mug"), "a table good's roads stand");
  assert.ok(cardOf(h, "Email Print").includes("mailto:shop@example.com"), "an email good's mailto road stands");
  assert.ok(cardOf(h, "Fourthwall Tee").includes("test-shop.fourthwall.com/products/tee"), "a Fourthwall good's store road stands — it already directs to the online good only");
  const bandBefore = cardOf(FIXTUREPAGE, "Tensor Band");
  assert.equal(cardOf(h, "Tensor Band"), bandBefore, "the Tensor Band's card is byte for byte: no payment road stood on it, so nothing was taken off");
  assert.ok(cardOf(h, "Sold-Out Deck").includes("buy.stripe.com/test-gone"), "a sold-out card, whose roads already stand down, is left as it stands");
});

test("fixture shape, frame road: the same resting, over the standing keeping", async () => {
  const keeping = core.normalizeFields(FIELDS);
  const h = core.frameShopPage(FIXTUREPAGE, { keeping, publishedAt: CTX.at }, "test-shop");
  const deck = cardOf(h, "Codex Game Deck");
  assert.ok(!deck.includes("buy.stripe.com/test-deck") && !deck.includes("cash.app/$TestShop") && !deck.includes("Where each road goes"), "the frame road rests the deck's roads");
  assert.ok(deck.includes(PLACED), "and stands the being-placed line");
  assert.ok(cardOf(h, "Codex Tarot Deck").includes("Order at Drivethrucards"), "the listed good directs out on the frame road too");
  assert.equal(cardOf(h, "Tensor Band"), cardOf(FIXTUREPAGE, "Tensor Band"), "the band's card is unchanged on the frame road");
  assert.ok(cardOf(h, "Table Mug").includes("buy.stripe.com/test-mug"), "the table good stands on the frame road");
});

test("app shape: a roads box rests, and the choices' carried roads are stripped from data-variants", async () => {
  const keeping = core.normalizeFields(APPFIELDS);
  for (const serve of [
    (page) => core.dressShopPage(page, { keeping, publishedAt: CTX.at }, "test-shop"),
    (page) => core.frameShopPage(page, { keeping, publishedAt: CTX.at }, "test-shop"),
  ]) {
    const h = serve(APPPAGE);
    const card = cardOf(h, "Clay Mug");
    assert.ok(!card.includes("buy.stripe.com") && !card.includes("venmo.com"), "no payment address stands anywhere on the card");
    assert.ok(!card.includes('class="roads"'), "the roads box is gone with its roads");
    assert.ok(card.includes(PLACED), "the being-placed line stands");
    const vm1 = /\bdata-variants='([^']*)'/.exec(card);
    assert.ok(vm1, "the choices still ride on the card");
    const variants = JSON.parse(vm1[1]);
    assert.equal(variants.length, 1);
    assert.equal(variants[0].name, "Large", "the choice's name is kept");
    assert.equal(variants[0].price, "$30.00", "the choice's price is kept");
    assert.ok(!("roads" in variants[0]) && !("href" in variants[0]), "the roads the choice carried are stripped");
  }
});

test("the buyer Spark's pay answer matches: the direction for a posted good, the standing answer otherwise", () => {
  const K = core.buyerKnowledge(core.normalizeFields(FIELDS));
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  assert.equal(ctx.gateAnswer("How do I pay for the Codex Game Deck?", K), "Codex Game Deck: " + PLACED, "a posted good with no listing: the being-placed direction");
  assert.equal(ctx.gateAnswer("How do I pay for the Codex Tarot Deck?", K), "Codex Tarot Deck: Order at Drivethrucards: https://www.drivethrucards.com/product/000-test-tarot. Sold at Drivethrucards, its online store. This page does not take payment for it.", "a posted good with a listing: the Order-at direction, the address spoken");
  assert.match(ctx.gateAnswer("How do I pay for the Table Mug?", K), /Pay on Table Mug’s own card/, "a table good keeps the standing pay answer");
  assert.equal(ctx.gateAnswer("How much is the Codex Game Deck?", K), "Codex Game Deck stands at $24.99.", "the price answer is unchanged");
});

test("the record learns the online field: read under its spellings, kept only as a true web address", () => {
  const k = core.normalizeFields({ goods: [
    { name: "A", online: "https://www.drivethrucards.com/product/1" },
    { name: "B", orderLink: "https://lulu.com/shop/book" },
    { name: "C", link: "https://example.com/good" },
    { name: "D", online: "not an address" },
    { name: "E", online: "ftp://example.com/good" },
    { name: "F" },
  ] });
  assert.equal(k.goods[0].online, "https://www.drivethrucards.com/product/1", "online stands");
  assert.equal(k.goods[1].online, "https://lulu.com/shop/book", "orderLink is read");
  assert.equal(k.goods[2].online, "https://example.com/good", "link is read");
  assert.equal(k.goods[3].online, "", "words that are not an address do not stand");
  assert.equal(k.goods[4].online, "", "a non-web address does not stand");
  assert.equal(k.goods[5].online, "", "no field, no address");
  const K = core.buyerKnowledge(k);
  assert.equal(K.goods[0].online, "https://www.drivethrucards.com/product/1", "the buyer knowledge carries the address, so the Spark can speak it");
});

/* The live record's own shape (Dec 19, 2026, the
   calendar cure): Aaron's shop stands published from
   his app, whose record carries a good's hand-over as
   words ("handed") beside a kind ("handoverKind") —
   and the printed calendar's kind reads "table" while
   its words read "in person at the table, or by post".
   The first strike read the kind first and never saw
   the post in the words, so the calendar's card kept
   its roads live (the seat's browser check: Pay by
   card and PayPal standing, no direction) while both
   decks, whose kinds read "post", were cured. The
   goods and cards below stand in the record's real
   shapes — the calendar's own roads and words, the
   band's app-shape card with the shop's name roads
   standing on it — so the miss cannot recur silently. */
const LIVEFIELDS = {
  display: "Codex Of Reality",
  sparkName: "Fael",
  line: "Everything here is made by Aaron Paul Laird.",
  contactRoad: { kind: "email", value: "codexofrealityshop@gmail.com" },
  goods: [
    { name: "The Pattern Calendar (Print)", line: "Pattern Year 2, April 2027 to April 2028, as a printed calendar.", price: "$25.00", handed: "In person at the table, or by post", handoverKind: "table" },
    { name: "Codex Game Deck", line: "Forty-four cards, poker size.", price: "$24.99", handed: "By post", handoverKind: "post" },
    { name: "Tensor Band", line: "Made to order: write first, and I will confirm your sizing, finish, price, shipping, and timing in writing before you pay.", price: "$44.44", handed: "Made to order, by post", handoverKind: "post", choices: [{ name: "A Pair, Forged Together", price: "$88.88" }] },
    { name: "Table-Only Mug", line: "A mug that never leaves the table.", price: "$12.00", handed: "At the table", handoverKind: "table" },
  ],
};

const LIVEPAGE = `<!doctype html><html><head><title>Codex Of Reality</title></head><body><main>
<h1 class="shopname">Codex Of Reality</h1>
<div id="stage">
<div class="wcard on" data-i="0"><div class="tcard"><h3>The Pattern Calendar (Print)</h3><p class="price">$25.00</p><p class="line">Pattern Year 2, April 2027 to April 2028, as a printed calendar.</p><p class="handed">Handed over: In person at the table, or by post</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/9B6aEYfioe2zgNE2eKdjO00" target="_blank" rel="noopener">Pay by card</a><button class="qrchip" data-qr="https://buy.stripe.com/9B6aEYfioe2zgNE2eKdjO00" data-cap="The Pattern Calendar (Print)" data-dest="Stripe at buy.stripe.com">Code</button></div><div class="payrow"><a class="paybtn" href="https://www.paypal.com/ncp/payment/PLB-4CAZH9C5FA94" target="_blank" rel="noopener">PayPal</a><button class="qrchip" data-qr="https://www.paypal.com/ncp/payment/PLB-4CAZH9C5FA94" data-cap="The Pattern Calendar (Print)" data-dest="PayPal at paypal.com">Code</button></div><p class="trust">Where each road goes: Stripe at buy.stripe.com. PayPal at paypal.com. Check the name matches before you pay.</p></div></div>
<div class="wcard" data-i="1"><div class="tcard"><h3>Codex Game Deck</h3><p class="price">$24.99</p><p class="line">Forty-four cards, poker size.</p><p class="handed">Handed over: By post</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/bJe28s8U0bUrdBs2eKdjO01" target="_blank" rel="noopener">Pay by card</a><button class="qrchip" data-qr="https://buy.stripe.com/bJe28s8U0bUrdBs2eKdjO01" data-cap="Codex Game Deck" data-dest="Stripe at buy.stripe.com">Code</button></div><div class="payrow"><a class="paybtn" href="https://venmo.com/u/CodexOfReality" target="_blank" rel="noopener">Venmo</a><button class="qrchip" data-qr="https://venmo.com/u/CodexOfReality" data-cap="Codex Game Deck" data-dest="Venmo at venmo.com">Code</button></div></div></div>
<div class="wcard" data-i="2"><div class="tcard"><h3>Tensor Band</h3><p class="price">$44.44</p><p class="choices">A Pair, Forged Together — $88.88</p><p class="line">Made to order: write first, and I will confirm your sizing, finish, price, shipping, and timing in writing before you pay.</p><p class="handed">Handed over: Made to order, by post</p><div class="payrow"><a class="paybtn first" href="https://venmo.com/u/CodexOfReality" target="_blank" rel="noopener">Venmo</a><button class="qrchip" data-qr="https://venmo.com/u/CodexOfReality" data-cap="Tensor Band" data-dest="Venmo at venmo.com">Code</button></div><div class="payrow"><a class="paybtn" href="https://cash.app/$CodexOfReality" target="_blank" rel="noopener">Cash App</a><button class="qrchip" data-qr="https://cash.app/$CodexOfReality" data-cap="Tensor Band" data-dest="Cash App at cash.app">Code</button></div></div></div>
<div class="wcard" data-i="3"><div class="tcard"><h3>Table-Only Mug</h3><p class="price">$12.00</p><p class="line">A mug that never leaves the table.</p><p class="handed">Handed over: At the table</p><div class="payrow"><a class="paybtn first" href="https://buy.stripe.com/test-table-mug" target="_blank" rel="noopener">Pay by card</a></div></div></div>
</div>
</main></body></html>`;

test("the live record's shape: the calendar's words carry its post past its table kind", () => {
  const keeping = core.normalizeFields(LIVEFIELDS);
  assert.equal(keeping.goods[0].handover, "In person at the table, or by post", "the keeper's hand-over words stand in the keeping, not the kind alone");
  assert.equal(keeping.goods[0].handoverKind, "table", "and the kind is carried beside them");
  assert.equal(keeping.goods[1].handover, "By post", "the decks' words stand as they did");
  for (const serve of [
    (page) => core.dressShopPage(page, { keeping, publishedAt: CTX.at }, "codex-of-reality"),
    (page) => core.frameShopPage(page, { keeping, publishedAt: CTX.at }, "codex-of-reality"),
  ]) {
    const h = serve(LIVEPAGE);
    const cal = cardOf(h, "The Pattern Calendar (Print)");
    for (const gone of ["buy.stripe.com/9B6aEYfioe2zgNE2eKdjO00", "paypal.com/ncp/payment/PLB-4CAZH9C5FA94", "qrchip", "Where each road goes"]) {
      assert.ok(!cal.includes(gone), "the calendar's card no longer carries " + gone);
    }
    assert.ok(cal.includes(PLACED), "the being-placed line stands on the calendar's card");
    assert.ok(cal.includes("Handed over: In person at the table, or by post") && cal.includes("$25.00"), "its hand-over line and price stay — its in-person sale stands on the table page, untouched here");
    const deck = cardOf(h, "Codex Game Deck");
    assert.ok(!deck.includes("buy.stripe.com") && !deck.includes("venmo.com") && deck.includes(PLACED), "the deck's cure is not regressed on the live shape");
    const band = cardOf(h, "Tensor Band");
    assert.ok(!band.includes("venmo.com") && !band.includes("cash.app"), "on the live shape the band's card does carry payment roads (the shop's name roads), and they rest");
    assert.ok(band.includes(PLACED), "so the direction stands on the band's live card — the reconciled truth of the seat's live check");
    assert.ok(band.includes("A Pair, Forged Together — $88.88") && band.includes("$44.44"), "the band's price and its pair choice stand: $44.44 the band, $88.88 the pair");
    assert.ok(cardOf(h, "Table-Only Mug").includes("buy.stripe.com/test-table-mug"), "a good whose kind and words both say table keeps its roads — the cure does not overreach");
  }
  const K = core.buyerKnowledge(keeping);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  assert.equal(ctx.gateAnswer("How do I pay for The Pattern Calendar (Print)?", K), "The Pattern Calendar (Print): " + PLACED, "the buyer Spark gives the direction for the calendar too");
});

test("Aaron's own standing page: the three posted goods direct online, everything else stands", async () => {
  const srcPage = read("docs/spatt/publish.html");
  // CSP cure (Dec 25, 2026): the page's own scripts moved to external files under
  // assets/js/inline/; the payload stands in the file its tag names.
  const src = srcPage + "\n" + [...srcPage.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  const a = src.indexOf("var KEEPER_PAYLOAD");
  const b = src.indexOf("};", a) + 2;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) + "\nKEEPER_PAYLOAD.fields = JSON.parse(KEEPER_PAYLOAD.fieldsText); this.P = KEEPER_PAYLOAD;", ctx);
  const P = ctx.P;
  const keeping = core.normalizeFields(P.fields);
  const h = core.dressShopPage(P.pageTemplate, { keeping, publishedAt: "2026-12-13T00:00:00.000Z" }, "codex-of-reality");
  const count = (hay, needle) => hay.split(needle).length - 1;
  assert.equal(count(h, 'class="payrow"'), count(P.pageTemplate, 'class="payrow"') - 3, "exactly three pay rows rest: the two decks and the printed calendar");
  assert.equal(count(h, 'class="gate-online"'), 3, "three directions stand, one per posted good");
  for (const name of ["Codex Game Deck", "Codex Tarot Deck", "The Pattern Calendar (Print)"]) {
    const card = cardOf(h, name);
    assert.ok(!card.includes("buy.stripe.com") && !card.includes("venmo.com") && !card.includes("cash.app"), name + ": no payment address stands on its card");
    assert.ok(card.includes(PLACED), name + ": the being-placed line stands (no listing stands yet, and none is invented)");
  }
  assert.equal(cardOf(h, "Tensor Band"), cardOf(P.pageTemplate, "Tensor Band"), "the Tensor Band's card is byte for byte, its Write First road standing");
  assert.ok(cardOf(h, "The Living Equation Tee").includes("fourthwall.com"), "the Fourthwall goods stand untouched");
  assert.ok(cardOf(h, "Pattern Calendar 2027–2028 (PDF)").includes("mailto:"), "the calendar PDFs' email roads stand");
});
