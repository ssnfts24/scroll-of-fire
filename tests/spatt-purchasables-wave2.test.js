"use strict";
/*
 * The SPATT purchasables, second wave (Dec 9, 2026;
 * Frieze's design, built by Ruleline) — and the prices,
 * RULED by Aaron the same evening ("Okay. Go for that.
 * I approve all of it."). Pinned here:
 *
 *  - the catalogue grows 42 → 72: thirty new pieces in
 *    five families, each with the design paper's own one
 *    plain sentence, each at its ruled price in the
 *    charge core's server-side list — and still no price
 *    id and no amount ever travels in the catalogue
 *    answer;
 *  - the Ember law as ruled: a discount, never a price
 *    and never a full price — 10¢ an Ember at parity to
 *    the class floor ($2 → $0.99 at 10 Embers, $7 →
 *    $1.99 at 50, $19 → $4.99 at 140), computed by the
 *    one function and never shown where it was not
 *    computed;
 *  - the window law widened: Moon ranges, every Moon,
 *    and the Day Out of Time alone govern selling AND
 *    standing for the seasonal family, through the one
 *    reckoner, on the house fixtures;
 *  - the caps grow with the catalogue, in the open:
 *    owned 48 → 80, active 32 → 68, so the whole
 *    seventy-two-piece catalogue can stand in one
 *    ledger and on one page;
 *  - the practical family's fences: a testimonial
 *    stands only with the keeper's own yes on it, read
 *    at the one reader; a question stands only with
 *    its answer; kept words stand under the page
 *    screen; a kept piece whose keeping carries
 *    nothing renders nothing; and the house foot —
 *    the trust block and the report road — is
 *    byte-identical bought or not;
 *  - the buying road whole for a wave-2 piece: charge,
 *    fixture-signed webhook, attach with origin
 *    purchased and the standing Moon in its lineage,
 *    and never sold twice;
 *  - THE SPARK UPDATE GATE, as its named line: a
 *    record goes in and comes out identical, every
 *    carried thing accounted for — the whole wave-2
 *    keeping, origins and Moon lineage whole, through
 *    publish, status, and the kept-fields round trip.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const charge = await import("../netlify/functions/lib/spatt-charge-core.mjs");
const dress = await import("../netlify/functions/lib/spatt-dress.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const AT_MOON9 = "2026-12-09T20:00:00.000Z"; /* PD 237, Moon 9 (Return Path) Day 13 */
const AT_MOON4 = "2026-07-17T19:00:00.000Z"; /* PD 92, Moon 4 (Stone Witness) Day 8 */
const AT_MOON5 = "2026-08-10T19:00:00.000Z"; /* Moon 5 (Living Word) */
const AT_MOON1 = "2026-04-20T19:00:00.000Z"; /* Moon 1 (Seed Flame) */
const AT_MOON11 = "2027-01-25T20:00:00.000Z"; /* Moon 11 (Star Remembrance) */
const AT_DOOT = "2027-04-16T19:00:00.000Z"; /* PD 365, the Day Out of Time */

const APPPAGE = `<!doctype html><html><head><title>Marta's Pottery</title><style>.sparkseat{border:1px solid}</style></head><body><main>
<h1 class="shopname">Marta's Pottery</h1>
<p class="greetline">Clay goods, made by hand.</p>
<div id="stage"><div class="wcard on" data-i="0"><div class="tcard"><h3>Clay Mug</h3><p class="price">$25.00</p><button class="btn" data-qr="https://pay.example/mug">Pay for Clay Mug</button></div></div></div>
<div class="pills"><button class="pill on" data-pill="0">Clay Mug</button></div>
<div class="sparkseat" id="wSeat"><span class="dock" id="wDock"></span><div id="wOrb" role="button" aria-label="Luor: tour and ask"><span class="wface"><svg id="trueface" viewBox="0 0 72 72"><circle cx="36" cy="36" r="30"/></svg></span><span class="wname">Luor</span></div><div><h3>Luor, the keeper’s own Spark of Marta's Pottery</h3><p>Luor is its keeper’s own Spark, standing at this table by its passport and leading it.</p></div></div>
<div class="askbox"><div class="askrow"><input type="text" id="sfInput"><button class="btn gold" id="sfAsk">Ask</button></div><div class="answer" id="sfAnswer"><p id="sfAnswerText"></p></div></div>
<div class="sellerblock"><div class="sname">Marta's Pottery</div><p>Find Marta at the Saturday market.</p></div>
</main>
<div id="wPool"><p class="pline" id="wPoolLine"></p></div>
</body></html>`;

const FIELDS = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  sparkName: "Fael",
  line: "Clay goods, made by hand in a small studio.",
  seller: "Marta Ellison",
  wardrobe: "the-gate",
  findMe: "Saturdays at the Randle farmers market, by the gate.",
  contactRoad: { kind: "email", value: "marta@example.com" },
  goods: [
    { name: "Clay Mug", line: "Hand thrown, glazed in ash.", shelf: "The Front Shelf", price: "$25.00", handover: "post", postage: "$4.50" },
  ],
};

const owned = (ids) => ids.map((id) => ({ id, origin: "purchased" }));
const CTX9 = { houseKeyOk: true, at: AT_MOON9 };

async function dressedStore(fields = FIELDS, page = APPPAGE, slug = "martas-pottery") {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug, display: fields.display, sparkName: fields.sparkName, line: fields.line, key: KEY }, CTX9);
  const r = await core.handleSpatt(store, "publish", { slug, html: page, fields, key: KEY }, CTX9);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

/* the thirty, with the design paper's own sentences and ruled prices */
const WAVE2 = [
  ["grand-arrival-page", "The Grand Arrival (page)", null, "Your Spark crosses your page and settles at its seat before it greets your buyer.", 700],
  ["sparks-page-flourish", "The Spark's Page Flourish", null, "When your Spark rises to speak on your page, it circles once in its own light, then speaks.", 700],
  ["page-breathes", "The Page Breathes", null, "When a buyer comes back to your page, the whole page breathes once, softly, as it takes its seat.", 200],
  ["gold-turn", "The Gold Turn", null, "When you mark a good sold in your app, your page turns a small coin of gold light beside that good the next time it opens.", 200],
  ["turning-page", "The Turning Page", null, "In the turning watch of the visitor's day, your page's light warms to gold for a breath.", 200],
  ["ember-colourway", "The Ember Colourway", "colourway", "Your page's accents, rules, and lit places take a warm ember colour, under your family's own pattern.", 700],
  ["riverlight-colourway", "The Riverlight Colourway", "colourway", "Your page's accents, rules, and lit places take a cool river colour, under your family's own pattern.", 700],
  ["deep-field-colourway", "The Deep Field Colourway", "colourway", "Your page's accents, rules, and lit places take a deep field green, under your family's own pattern.", 700],
  ["carved-frame", "The Carved Frame", "frame", "A carved-look frame in your family's geometry stands around your whole page.", 700],
  ["full-tracery", "The Full Tracery", "frame", "Your family's tracery grows around every part of your page, head, goods, and foot, drawn whole.", 1900],
  ["long-table", "The Long Table", "layout", "Your goods stand in one long table down the page, each with its story standing beside it.", 700],
  ["market-rows", "The Market Rows", "layout", "Your goods stand in rows across the page, the way stalls stand at a fair.", 700],
  ["story-first", "The Story First", "layout", "Your shop's own story stands first on your page, and your goods follow after it.", 700],
  ["gallery-wall", "The Gallery Wall", "kept", "A wall on your page where your shop's pictures stand together, each with its own name under it.", 700],
  ["hours-booking", "The Hours and Booking Block", "kept", "Your open hours and how to book you stand in one plain block on your page, in your own words.", 700],
  ["gift-road", "The Gift Road", "kept", "A buyer can choose one of your goods for someone else and leave a short note with it, paying you the same direct way as always.", 700],
  ["testimonials-wall", "The Testimonials Wall", "kept", "Words your buyers leave for you stand on a wall on your page, each one shown only after you say yes to it.", 700],
  ["questions-fold", "The Questions Fold", "kept", "The questions your buyers ask most stand folded on your page, each one opening to your own answer.", 200],
  ["letter-list", "The Letter List", "kept", "A buyer can leave their address on your page to hear from your shop by letter, and the list belongs to you alone.", 700],
  ["travelling-cloak", "The Travelling Cloak", "seat", "Your Spark wears a travelling cloak at its seat on your page, in your family's colours.", 700],
  ["makers-apron", "The Maker's Apron", "seat", "Your Spark wears a maker's apron at its seat, the dress of a shop that makes its own goods.", 700],
  ["canopy-seat", "The Canopy Seat", "seat", "A small canopy in your family's pattern stands over your Spark's seat on your page.", 700],
  ["stone-stage", "The Stone Stage", "seat", "Your Spark's seat stands on a low stage of laid stones on your page.", 700],
  ["crowned-seat", "The Crowned Seat", "seat", "Your Spark's seat stands crowned with your family's tracery, drawn whole around it.", 1900],
  ["first-fire", "The First Fire", "seasonal", "While the Year Gate stands, a first fire burns small at your page's head.", 200],
  ["long-light", "The Long Light", "seasonal", "While the long days stand, your page's head carries the long light, bright and late.", 200],
  ["harvest-band", "The Harvest Band", "seasonal", "While the harvest stands, a band of gathered gold stands under your shop's name.", 200],
  ["deep-hearth", "The Deep Hearth", "seasonal", "While the deep of the year stands, a hearth glow keeps at your page's head through the dark.", 200],
  ["day-out-of-time-dress", "The Day Out of Time Dress", "seasonal", "On the Day Out of Time alone, your page stands outside the count, dressed in stillness and one ring of light.", 200],
  ["turning-year-band", "The Turning Year Band", "seasonal", "While any Moon turns, a thin band at your page's head turns with it, one step for each day of the Moon.", 700],
];

/* ---------- the catalogue, whole ---------- */

test("wave2p: the catalogue holds all seventy-two, the thirty new with their names, kinds, and sentences", () => {
  assert.equal(core.OPENINGS.length + core.DRESSING.length + core.PAGE_GOODS.length + core.APP_DRESSING.length, 72,
    "4 openings + 62 dressing + 1 page good + 5 app pieces");
  assert.equal(WAVE2.length, 30);
  for (const [id, name, kind, line] of WAVE2) {
    const p = core.pieceById(id);
    assert.ok(p, id + " stands in the catalogue");
    assert.equal(p.name, name, id + " carries its name");
    if (kind) assert.equal(p.kind, kind, id + " carries its kind");
    assert.equal(core.pieceLineFor(id), line, id + " carries the design paper's own sentence, verbatim");
    assert.equal(core.pieceSide(id), "page", id + " is a page piece");
  }
  /* every piece in the whole catalogue carries a sentence — none ships without one */
  for (const p of [...core.OPENINGS, ...core.DRESSING, ...core.PAGE_GOODS, ...core.APP_DRESSING]) {
    assert.ok(core.pieceLineFor(p.id).length > 10, p.id + " carries its one plain sentence");
  }
});

test("wave2p: the ruled prices stand server-side for every piece — and no amount ever travels", async () => {
  for (const p of [...core.OPENINGS, ...core.DRESSING, ...core.PAGE_GOODS, ...core.APP_DRESSING]) {
    assert.notEqual(charge.listCentsFor(p.id), null, p.id + " carries its ruled price");
  }
  assert.equal(charge.listCentsFor("first-light"), 0, "First Light is free and never sold");
  assert.equal(charge.listCentsFor("the-turning"), 1900);
  assert.equal(charge.listCentsFor("moonlight"), 200);
  assert.equal(charge.listCentsFor("table-card"), 700, "the composed card's ruled figure; the print cost-plus is not in code, because Aaron has not ruled it");
  for (const [id, , , , cents] of WAVE2) assert.equal(charge.listCentsFor(id), cents, id + " at its ruled paper price");
  const store = await dressedStore();
  const r = await core.handleSpatt(store, "catalogue", { slug: "martas-pottery", key: KEY }, { houseKeyOk: true, at: AT_MOON9, env: {}, stripeTransport: null });
  assert.equal(r.json.pieces.length, 72);
  const raw = JSON.stringify(r.json);
  assert.ok(!raw.includes("price_"), "no price id travels");
  assert.ok(!raw.includes("listCents") && !raw.includes("1900"), "no amount travels");
});

/* ---------- the Ember law ---------- */

test("wave2p: the Ember law — a discount, never a price, never the whole price", () => {
  assert.deepEqual(charge.emberDiscount(200, 10), { discountCents: 101, dueCents: 99, embersSpent: 10 }, "a $2 piece floors at $0.99, and 10 Embers reach the floor");
  assert.deepEqual(charge.emberDiscount(200, 3), { discountCents: 30, dueCents: 170, embersSpent: 3 }, "a partial purse spends at parity, 10¢ an Ember");
  assert.deepEqual(charge.emberDiscount(700, 50), { discountCents: 501, dueCents: 199, embersSpent: 50 }, "a $7 piece floors at $1.99 at 50 Embers");
  assert.deepEqual(charge.emberDiscount(700, 7), { discountCents: 70, dueCents: 630, embersSpent: 7 });
  assert.deepEqual(charge.emberDiscount(1900, 140), { discountCents: 1401, dueCents: 499, embersSpent: 140 }, "a $19 piece floors at $4.99 at 140 Embers");
  assert.deepEqual(charge.emberDiscount(1900, 900), { discountCents: 1401, dueCents: 499, embersSpent: 140 }, "a deeper purse spends no more than the cap");
  assert.deepEqual(charge.emberDiscount(200, 0), { discountCents: 0, dueCents: 200, embersSpent: 0 }, "no purse, no discount");
  assert.deepEqual(charge.emberDiscount(500, 10), { discountCents: 0, dueCents: 500, embersSpent: 0 }, "a price outside the ruled classes takes no Ember — the table is the law");
  for (const cents of [200, 700, 1900]) {
    assert.ok(charge.emberDiscount(cents, 100000).dueCents > 0, "nothing is ever free by Ember");
  }
  assert.deepEqual(charge.emberDiscountForPiece("moonlight", 10), { discountCents: 101, dueCents: 99, embersSpent: 10 }, "the law reads a piece by its ruled price");
  assert.equal(charge.emberDiscountForPiece("first-light", 10).discountCents, 0, "the never-sold piece takes no discount road");
  assert.equal(charge.emberDiscountForPiece("no-such-piece", 10).discountCents, 0);
});

/* ---------- the widened window law ---------- */

test("wave2p: the window law — Moon ranges, every Moon, and the Day Out of Time", () => {
  const ll = core.dressingById("long-light");
  assert.equal(charge.windowOpen(ll, new Date(AT_MOON4)), true, "the Long Light stands in Moon 4");
  assert.equal(charge.windowOpen(ll, new Date(AT_MOON5)), true, "and in Moon 5");
  assert.equal(charge.windowOpen(ll, new Date(AT_MOON9)), false, "and rests outside its range");
  const hb = core.dressingById("harvest-band");
  assert.equal(charge.windowOpen(hb, new Date(AT_MOON9)), true, "the Harvest Band stands in Moon 9");
  assert.equal(charge.windowOpen(hb, new Date(AT_MOON4)), false);
  const dh = core.dressingById("deep-hearth");
  assert.equal(charge.windowOpen(dh, new Date(AT_MOON11)), true, "the Deep Hearth stands in Moon 11");
  assert.equal(charge.windowOpen(dh, new Date(AT_MOON9)), false);
  const ff = core.dressingById("first-fire");
  assert.equal(charge.windowOpen(ff, new Date(AT_MOON1)), true, "the First Fire stands in Moon 1");
  assert.equal(charge.windowOpen(ff, new Date(AT_MOON9)), false);
  const dot = core.dressingById("day-out-of-time-dress");
  assert.equal(charge.windowOpen(dot, new Date(AT_DOOT)), true, "the Day Out of Time Dress sells on its day alone");
  assert.equal(charge.windowOpen(dot, new Date(AT_MOON9)), false);
  const tyb = core.dressingById("turning-year-band");
  assert.equal(charge.windowOpen(tyb, new Date(AT_MOON9)), true, "the Turning Year Band stands in any Moon");
  assert.equal(charge.windowOpen(tyb, new Date(AT_MOON4)), true);
  assert.equal(charge.windowOpen(tyb, new Date(AT_DOOT)), false, "and rests on the Day Out of Time, which stands in no Moon");
  assert.equal(charge.attachMoonFor(ll, new Date(AT_MOON5)), "Living Word", "a range piece's attach records the Moon that stood");
  assert.equal(charge.attachMoonFor(dot, new Date(AT_DOOT)), "", "the Day Out of Time carries no Moon in its lineage");
  assert.match(charge.outsideWindowWords(dot), /sold only on the Day Out of Time/);
  assert.match(charge.outsideWindowWords(ll), /Stone Witness or Living Word/);
});

/* ---------- the caps, grown in the open ---------- */

test("wave2p: the whole catalogue fits one ledger and one page — the caps grew with it", async () => {
  const allIds = [...core.OPENINGS, ...core.DRESSING, ...core.PAGE_GOODS, ...core.APP_DRESSING].map((p) => p.id);
  assert.equal(allIds.length, 72);
  const store = await dressedStore({
    ...FIELDS,
    dressingOwned: owned(allIds),
    dressing: core.DRESSING.map((d) => d.id),
    appDressing: core.APP_DRESSING.map((d) => d.id),
  });
  const kept = (await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX9)).json.kept;
  assert.equal(kept.dressingOwned.length, 72, "the owned cap (80) holds the whole catalogue in one ledger");
  assert.equal(kept.dressing.length, 62, "the active cap (68) stands the whole dressing catalogue at once");
  assert.equal(kept.appDressing.length, 5);
});

/* ---------- the practical family's fences ---------- */

const KEPT_FIELDS = {
  ...FIELDS,
  story: { title: "How the pottery began", words: "Marta learned clay at her grandmother's table.\nThe studio came later, one wheel at a time." },
  gallery: [{ title: "The ash glaze shelf", line: "Winter work.", pic: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==" }],
  marketDays: [{ market: "Randle Farmers Market", town: "Randle", days: "Saturdays", hours: "9 to 2" }],
  testimonials: [
    { name: "June", words: "The mug is the best thing on my shelf.", ok: true },
    { name: "Unvetted", words: "This was never said yes to.", ok: false },
  ],
  questions: [
    { q: "Do you ship?", a: "Yes, by post, in paper and straw." },
    { q: "An unanswered one", a: "" },
  ],
};
const KEPT_IDS = ["gallery-wall", "hours-booking", "gift-road", "testimonials-wall", "questions-fold", "letter-list"];

test("wave2p: the reader's fences — a testimonial stands only with the keeper's yes; a question only with its answer", async () => {
  const store = await dressedStore({ ...KEPT_FIELDS, dressingOwned: owned(KEPT_IDS), dressing: KEPT_IDS });
  const kept = (await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX9)).json.kept;
  assert.deepEqual(kept.testimonials, [{ name: "June", words: "The mug is the best thing on my shelf.", ok: true }], "the unapproved testimonial is not read at all; the approved one carries its yes");
  assert.deepEqual(kept.questions, [{ q: "Do you ship?", a: "Yes, by post, in paper and straw." }], "the unanswered question is not read at all");
  const held = await dressedStore({ ...KEPT_FIELDS, testimonials: [{ name: "Bad", words: "Fine mugs and methamphetamine too.", ok: true }] }).catch(() => null);
  assert.equal(held, null, "a testimonial carrying a screened word holds the publish, like every word on the page");
});

test("wave2p: the practical sections stand on the front — from the keeper's own keeping, and only with their pieces", async () => {
  const store = await dressedStore({ ...KEPT_FIELDS, dressingOwned: owned(KEPT_IDS), dressing: KEPT_IDS });
  const r = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  for (const mark of ["The gallery wall", "The ash glaze shelf", "Hours and booking", "Randle Farmers Market", "Buying for someone else", "Words from buyers", "The mug is the best thing on my shelf.", "Questions buyers ask", "Do you ship?", "Hear from this shop by letter", "marta@example.com"]) {
    assert.ok(r.html.includes(mark), "the front carries: " + mark);
  }
  assert.ok(r.html.includes('<details class="gate-fold">'), "the questions stand folded");
  assert.ok(!r.html.includes("This was never said yes to."), "the unapproved words never reach the page");
  const bare = await dressedStore(KEPT_FIELDS);
  const rb = await core.serveShop(bare, "martas-pottery", { at: AT_MOON9 });
  for (const mark of ["The gallery wall", "Words from buyers", "Questions buyers ask", "Buying for someone else"]) {
    assert.ok(!rb.html.includes(mark), "without the piece, no section: " + mark);
  }
  const empty = await dressedStore({ ...FIELDS, dressingOwned: owned(KEPT_IDS), dressing: KEPT_IDS });
  const re = await core.serveShop(empty, "martas-pottery", { at: AT_MOON9 });
  assert.ok(!re.html.includes("The gallery wall"), "a kept piece whose keeping carries nothing renders nothing");
  assert.ok(!re.html.includes("Words from buyers"), "no testimonials in the keeping, no wall");
  /* the trust block is byte-identical, bought or not */
  const foot = (h) => h.slice(h.indexOf('<div id="gateFrame"'), h.indexOf("<script>", h.indexOf('<div id="gateFrame"')));
  assert.equal(foot(r.html), foot(rb.html), "the house foot does not move a byte under the practical family");
});

/* ---------- design pieces and the seat's wardrobe, rendered ---------- */

test("wave2p: the colourway recolours the accents — and rests while a theme stands", async () => {
  const cw = dress.colourwayPieceById("ember-colourway");
  assert.equal(cw.accent, "#e07840");
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["ember-colourway"]), dressing: ["ember-colourway"] });
  const r = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  assert.ok(r.html.includes("#e07840"), "the ember accent drives the dressed page");
  const themed = await dressedStore({ ...FIELDS, dressingOwned: owned(["ember-colourway", "night-market"]), dressing: ["ember-colourway", "night-market"] });
  const rt = await core.serveShop(themed, "martas-pottery", { at: AT_MOON9 });
  assert.ok(rt.html.includes("#070605"), "the theme dresses the whole page");
  assert.ok(!rt.html.includes("#e07840"), "while a theme stands, the colourway rests");
});

test("wave2p: the Full Tracery grows around head, goods, and foot; the Crowned Seat crowns the seat", async () => {
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["full-tracery", "crowned-seat"]), dressing: ["full-tracery", "crowned-seat"] });
  const r = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  assert.equal(r.html.split('class="gate-tracery"').length - 1, 3, "the tracery stands at the head, the goods, and the foot");
  assert.ok(r.html.includes('class="gate-crown"'), "the seat stands crowned");
  const plain = await dressedStore(FIELDS);
  const rp = await core.serveShop(plain, "martas-pottery", { at: AT_MOON9 });
  assert.ok(!rp.html.includes('class="gate-crown"'), "no crown without the piece");
});

test("wave2p: the Story First layout stands the story before the goods; another layout rests it", async () => {
  const store = await dressedStore({ ...KEPT_FIELDS, dressingOwned: owned(["story-first"]), dressing: ["story-first"] });
  const r = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  assert.ok(r.html.includes('class="gate-storyfirst"'), "the story stands as its own block");
  assert.ok(r.html.indexOf("gate-storyfirst") < r.html.indexOf('id="stage"'), "the story stands first, the goods after it");
  assert.ok(r.html.includes("How the pottery began"), "in the keeper's own words");
  const other = await dressedStore({ ...KEPT_FIELDS, dressingOwned: owned(["long-table"]), dressing: ["long-table"] });
  const ro = await core.serveShop(other, "martas-pottery", { at: AT_MOON9 });
  assert.ok(!ro.html.includes('<section class="gate-storyfirst">'), "the Long Table does not stand the story first");
  assert.ok(ro.html.includes("dress-long-table"), "the layout's own class stands");
});

test("wave2p: the Gold Turn turns beside the record's own sold mark — and nowhere else", async () => {
  const sold = { ...FIELDS, goods: [{ ...FIELDS.goods[0], availability: "Sold" }] };
  const store = await dressedStore({ ...sold, dressingOwned: owned(["gold-turn"]), dressing: ["gold-turn"] });
  const r = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  assert.ok(r.html.includes('class="gate-goldcoin"'), "the coin stands beside the sold good");
  const unsold = await dressedStore({ ...FIELDS, dressingOwned: owned(["gold-turn"]), dressing: ["gold-turn"] });
  const ru = await core.serveShop(unsold, "martas-pottery", { at: AT_MOON9 });
  assert.ok(!ru.html.includes('class="gate-goldcoin"'), "no sold mark in the record, no coin — the gate invents no sale");
});

/* ---------- the seasonal family, standing in its window only ---------- */

test("wave2p: the seasonal faces stand in their windows and rest outside them", async () => {
  const fields = { ...FIELDS, dressingOwned: owned(["first-fire", "harvest-band", "turning-year-band", "day-out-of-time-dress"]), dressing: ["first-fire", "harvest-band", "turning-year-band", "day-out-of-time-dress"] };
  const store = await dressedStore(fields);
  const m9 = await core.serveShop(store, "martas-pottery", { at: AT_MOON9 });
  assert.ok(m9.html.includes('class="gate-harvestband"'), "the Harvest Band stands in Moon 9");
  assert.ok(m9.html.includes('class="gate-yearband"'), "the Turning Year Band stands in any Moon");
  assert.equal(m9.html.split('class="gate-yearband"').length - 1, 1);
  assert.ok(!m9.html.includes('<div class="gate-firstfire"'), "the First Fire rests outside Moon 1");
  const band = /<div class="gate-yearband"[^>]*>([\s\S]*?)<\/div>/.exec(m9.html)[1];
  assert.equal(band.split("<span").length - 1, 28, "one step for each day of the Moon");
  assert.equal(band.split('class="on"').length - 1, 1, "the standing day is lit");
  const m4 = await core.serveShop(store, "martas-pottery", { at: AT_MOON4 });
  assert.ok(!m4.html.includes('<div class="gate-harvestband"'), "the Harvest Band rests in Moon 4");
  assert.ok(m4.html.includes('class="gate-yearband"'), "the Turning Year Band stands in Moon 4 too");
  const m1 = await core.serveShop(store, "martas-pottery", { at: AT_MOON1 });
  assert.ok(m1.html.includes('class="gate-firstfire"'), "the First Fire burns in Moon 1");
  const doot = await core.serveShop(store, "martas-pottery", { at: AT_DOOT });
  assert.ok(doot.html.includes("dress-day-out-of-time-dress"), "the Day Out of Time Dress stands on its day");
  assert.ok(!doot.html.includes('class="gate-yearband"'), "the Turning Year Band rests on the Day Out of Time");
});

/* ---------- the try-on road ---------- */

test("wave2p: a wave-2 piece tries on through the same keyed clone — and only through it", async () => {
  const store = await dressedStore(FIELDS);
  const rec = await store.getJSON("shop:martas-pottery");
  const token = core.previewTokenFor(rec.keyHash, "martas-pottery", "ember-colourway");
  const ok = await core.servePreview(store, "martas-pottery", "ember-colourway", token);
  assert.equal(ok.status, 200);
  assert.ok(ok.html.includes("dress-ember-colourway"), "the tried-on piece stands on the clone");
  assert.ok(ok.html.includes("#e07840"), "the colourway recolours the clone");
  assert.ok(ok.html.includes("A private preview"), "the clone names itself a preview");
  const wrong = await core.servePreview(store, "martas-pottery", "ember-colourway", "0".repeat(64));
  assert.equal(wrong.status, 404, "a wrong token answers the plain not-found");
  const after = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX9);
  assert.ok(!after.json.kept.dressingOwned.some((o) => o.id === "ember-colourway"), "trying writes nothing: the piece is not owned for having been tried");
});

/* ---------- the buying road, whole, for a wave-2 piece ---------- */

const ENV2 = {
  STRIPE_SECRET_KEY: "sk_test_fixture",
  STRIPE_SPATT_WEBHOOK_SECRET: "whsec_fixture_secret",
  SPATT_PIECE_PRICES: JSON.stringify({
    "turning-year-band": "price_fixture_band",
    "long-light": "price_fixture_light",
    "day-out-of-time-dress": "price_fixture_doot",
  }),
};
function stripeDouble(captured) {
  return async (url, init) => {
    captured.push({ url, init });
    return { status: 200, json: { id: "cs_fixture_2", url: "https://checkout.stripe.com/c/fixture2" } };
  };
}
const chargeCtx = (at, env, transport) => ({ houseKeyOk: true, at, env, stripeTransport: transport, baseUrl: "https://codexofreality.org" });

function signedEvent(secret, eventObj) {
  const rawBody = JSON.stringify(eventObj);
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", secret).update(ts + "." + rawBody).digest("hex");
  return { rawBody, header: "t=" + ts + ",v1=" + sig, now: ts };
}

test("wave2p: the charge road refuses a wave-2 window shut — and opens for one standing open", async () => {
  const store = await dressedStore();
  const captured = [];
  const ask = (piece, at) => core.handleSpatt(store, "dress-charge", { slug: "martas-pottery", key: KEY, piece }, chargeCtx(at, ENV2, stripeDouble(captured)));
  let r = await ask("day-out-of-time-dress", AT_MOON9);
  assert.equal(r.json.code, "outside-its-moon");
  assert.match(r.json.words, /Day Out of Time/, "the refusal names the piece's own window");
  r = await ask("long-light", AT_MOON9);
  assert.equal(r.json.code, "outside-its-moon", "a range piece rests outside its range");
  assert.equal(captured.length, 0, "no refusal reached Stripe");
  r = await ask("long-light", AT_MOON4);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "checkout", "in its window, priced, the checkout opens");
  assert.equal(captured.length, 1);
});

test("wave2p: the whole walk for a wave-2 piece — charge, signed webhook, attach, never twice", async () => {
  const store = await dressedStore();
  const event = {
    type: "checkout.session.completed",
    data: { object: { payment_status: "paid", metadata: { spatt_shop: "martas-pottery", spatt_piece: "turning-year-band" } } },
  };
  const { rawBody, header, now } = signedEvent(ENV2.STRIPE_SPATT_WEBHOOK_SECRET, event);
  assert.equal(charge.verifySpattWebhook({ env: ENV2, rawBody, signatureHeader: header, nowSeconds: now }).ok, true);
  const grant = charge.grantFromPieceCheckout(JSON.parse(rawBody));
  assert.deepEqual(grant, { ok: true, slug: "martas-pottery", piece: "turning-year-band" });
  const piece = core.pieceById(grant.piece);
  const out = await core.attachPurchasedPiece(store, grant.slug, grant.piece, { moon: charge.attachMoonFor(piece, new Date(AT_MOON9)), at: AT_MOON9 });
  assert.deepEqual(out, { ok: true, already: false });
  const st = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX9);
  assert.deepEqual(st.json.kept.dressingOwned.find((o) => o.id === "turning-year-band"),
    { id: "turning-year-band", origin: "purchased", moon: "Return Path" },
    "the band stands purchased, carrying the Moon standing at payment");
  const rebuy = await core.handleSpatt(store, "dress-charge", { slug: "martas-pottery", key: KEY, piece: "turning-year-band" }, chargeCtx(AT_MOON9, ENV2, stripeDouble([])));
  assert.equal(rebuy.json.code, "already-owned", "a bought piece is never sold twice to its owner");
});

/* ---------- THE SPARK UPDATE GATE ---------- */

test("THE SPARK UPDATE GATE: a record goes in and comes out identical, every carried thing accounted for", async () => {
  /* the round-trip line, as the Gate names it in every
     build brief: what the record carries goes in whole
     and comes out whole — every piece with its origin,
     every windowed piece with its Moon lineage, the
     kept content word for word. */
  const allIds = [...core.OPENINGS, ...core.DRESSING, ...core.PAGE_GOODS, ...core.APP_DRESSING].map((p) => p.id);
  const ownedIn = allIds.map((id, i) => {
    const e = { id, origin: ["earned", "gifted", "purchased", "given"][i % 4] };
    const p = core.pieceById(id);
    if (p && p.windowed && p.moon) e.moon = p.moon;
    if (id === "turning-year-band") e.moon = "Return Path";
    return e;
  });
  const fields = {
    ...KEPT_FIELDS,
    dressingOwned: ownedIn,
    dressing: core.DRESSING.map((d) => d.id),
    appDressing: core.APP_DRESSING.map((d) => d.id),
    opening: "the-turning",
  };
  const store = await dressedStore(fields);
  const kept1 = (await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX9)).json.kept;
  assert.deepEqual(kept1.dressingOwned, ownedIn, "every owned piece comes back with its origin and its Moon, in order");
  assert.deepEqual(kept1.dressing, fields.dressing, "every standing piece comes back standing");
  assert.deepEqual(kept1.appDressing, fields.appDressing);
  assert.deepEqual(kept1.testimonials, [{ name: "June", words: "The mug is the best thing on my shelf.", ok: true }]);
  assert.deepEqual(kept1.questions, [{ q: "Do you ship?", a: "Yes, by post, in paper and straw." }]);
  /* and the kept block, handed back as the next publish's fields, reads to the identical keeping */
  const store2 = await dressedStore({ ...KEPT_FIELDS, ...kept1, goods: FIELDS.goods });
  const kept2 = (await core.handleSpatt(store2, "status", { slug: "martas-pottery", key: KEY }, CTX9)).json.kept;
  assert.deepEqual(kept2, kept1, "the round trip is identical, twice over: nothing dropped, nothing re-minted, nothing renamed");
});
