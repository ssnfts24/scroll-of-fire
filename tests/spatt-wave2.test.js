"use strict";
/*
 * The dressing catalogue, wave two (Dec 9, 2026): the
 * animation wave (the header settling, the goods
 * arriving, the Spark at work, the Day's Breath, the
 * Seller's Sky, the ceremonies, the Moon family), the
 * new purchasable kinds (themes, stages, seats, the
 * page tone, the printed table card), and their fences —
 * the reader's closed vocabularies, the showcase's demo
 * marks leaving the record untouched, the tone never
 * sounding unchosen, the directory carrying no dressing,
 * and the budget measured with the full wave standing.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const CTX = { houseKeyOk: true, at: "2026-12-09T10:00:00.000Z" };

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

const BARE = "<!doctype html><html><head><title>Marta's Pottery</title></head><body><h1>Marta's Pottery</h1><p>Clay Mug, Clay Vase, Gift Card.</p></body></html>";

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
const WAVE2_IDS = core.DRESSING.map((d) => d.id);

async function dressedStore(fields = FIELDS, page = APPPAGE, slug = "martas-pottery") {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug, display: fields.display, sparkName: fields.sparkName, line: fields.line, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug, html: page, fields, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}
const count = (hay, needle) => hay.split(needle).length - 1;

test("wave2: the catalogue carries the whole second wave, each piece named and kinded", () => {
  const ids = WAVE2_IDS;
  for (const id of ["header-settling", "goods-arriving", "spark-at-work", "the-days-breath", "the-sellers-sky", "new-at-the-table", "sale-day",
    "lit-stage", "market-stall", "night-market", "first-light-dress", "lantern-seat", "garland-seat", "the-page-tone"]) {
    assert.ok(ids.includes(id), id + " stands in the catalogue");
  }
  assert.ok(core.openingById("the-market-opens"), "the new opening stands");
  assert.equal(core.dressingById("night-market").kind, "theme");
  assert.equal(core.dressingById("first-light-dress").kind, "theme");
  assert.equal(core.dressingById("lit-stage").kind, "stage");
  assert.equal(core.dressingById("market-stall").kind, "stage");
  assert.equal(core.dressingById("lantern-seat").kind, "seat");
  assert.equal(core.dressingById("the-page-tone").kind, "tone");
  /* the Moon family: thirteen windowed pieces, each carrying its Moon.
     (The second purchasables wave's First Fire also carries Seed Flame
     as its window; it is a seasonal piece, not a Moon-family piece, so
     the family is counted on its own ids, as it stood.) */
  const MOON_FAMILY = ["seed-flame", "root-waters", "breath-gate", "stone-witness", "living-word", "fire-trial", "crown-balance", "deep-mirror", "return-path", "builders-hand", "star-remembrance", "river-of-signs", "completion-seal"];
  const moons = core.DRESSING.filter((d) => MOON_FAMILY.includes(d.id));
  assert.equal(moons.length, 13, "thirteen Moon pieces");
  assert.deepEqual(moons.map((d) => d.moon), ["Seed Flame", "Root Waters", "Breath Gate", "Stone Witness", "Living Word", "Fire Trial", "Crown Balance", "Deep Mirror", "Return Path", "Builder's Hand", "Star Remembrance", "River of Signs", "Completion Seal"]);
  assert.ok(moons.every((d) => d.windowed === true), "every Moon piece is windowed");
  assert.equal(core.dressingById("first-fire").moon, "Seed Flame", "the First Fire's window is the Year Gate's Moon");
  /* the printed table card is a page good: ownable, never wearable */
  assert.equal(core.pageGoodById("table-card").name, "The Printed Table Card");
  assert.ok(!core.dressingById("table-card"), "a page good is not dressing");
  /* every family tone stands in the house's thirteen-tone set */
  const house = [144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111];
  for (const hz of Object.values(core.FAMILY_TONES)) assert.ok(house.includes(hz), hz + " is a house tone");
});

test("wave2: the reader's new fences — sky vocabulary, sale line screened, fresh mark, stage fenced by owned", async () => {
  const store = await dressedStore({
    ...FIELDS,
    sky: "meteors",
    saleLine: "Ten percent off mugs this week.",
    stage: "lit-stage",
    goods: [{ ...FIELDS.goods[0], fresh: true }],
    dressingOwned: owned(["lit-stage"]),
    dressing: ["lit-stage"],
  });
  const k = (await store.getJSON("shop:martas-pottery")).keeping;
  assert.equal(k.sky, "", "a sky word outside the closed vocabulary is dropped");
  assert.equal(k.saleLine, "Ten percent off mugs this week.");
  assert.equal(k.goods[0].fresh, true, "the fresh mark rides the keeping");
  assert.equal(k.stage, "lit-stage", "the stage stands: its piece is owned");

  const unowned = await dressedStore({ ...FIELDS, stage: "lit-stage" });
  assert.equal((await unowned.getJSON("shop:martas-pottery")).keeping.stage, "", "a stage named without its piece owned does not stand");

  const badSale = await dressedStore({ ...FIELDS, saleLine: "Fine mugs and methamphetamine too." }).catch(() => null);
  assert.equal(badSale, null, "a sale line carrying a screened word holds the publish");
});

test("wave2: the showcase stands the whole wave with demo marks, and the record is untouched", async () => {
  const store = await dressedStore();
  const before = JSON.stringify(await store.getJSON("shop:martas-pottery"));
  const pageBefore = await store.getText("page:martas-pottery");
  const r = await core.serveShop(store, "martas-pottery", { showcase: true });
  assert.equal(r.status, 200);
  for (const id of WAVE2_IDS) assert.ok(r.html.includes("dress-" + id), "showcase stands " + id);
  assert.ok(r.html.includes("Test dressing"), "the plainly-test line stands");
  assert.ok(r.html.includes("both waves"), "the test line names the whole catalogue");
  assert.ok(r.html.includes('class="gate-wash"'), "the Day's Breath wash stands");
  assert.ok(r.html.includes('<div class="gate-newband">'), "the new-good ceremony borrows its demo occasion");
  assert.ok(r.html.includes("New at the table"), "the ceremony names the good");
  assert.ok(r.html.includes('<div class="gate-saleband">'), "the sale ceremony borrows its demo line");
  assert.ok(r.html.includes("gate-mote rain"), "the Seller's Sky borrows a demo rain");
  assert.ok(r.html.includes('<div class="gate-stones"'), "the Return Path's stones stand");
  assert.ok(r.html.includes('<div class="gate-sealring"'), "the Completion Seal's ring stands");
  assert.ok(r.html.includes('<div class="gate-leveline"'), "the Crown Balance's level line stands");
  assert.ok(r.html.includes("stage-lit-stage"), "the showcase stands the lit stage");
  const bodyTag = /<body[^>]*>/.exec(r.html)[0];
  assert.ok(!bodyTag.includes("stage-market-stall"), "one stage stands at a time");
  assert.ok(!r.html.includes("#070605"), "no theme dresses the showcase: Aaron's bench keeps his own dress");
  assert.equal(JSON.stringify(await store.getJSON("shop:martas-pottery")), before, "the record is untouched");
  assert.equal(await store.getText("page:martas-pottery"), pageBefore, "the stored page is untouched");
  const plain = await core.serveShop(store, "martas-pottery");
  assert.ok(!plain.html.includes('<div class="gate-newband">'), "the plain address borrows no ceremony");
  assert.ok(!plain.html.includes("gate-mote rain"), "the plain address borrows no sky");
});

test("wave2: the Moon family renders — bands, rising motes, twinkles, and the still pieces", async () => {
  const store = await dressedStore({
    ...FIELDS,
    dressingOwned: owned(["seed-flame", "star-remembrance", "root-waters", "deep-mirror"]),
    dressing: ["seed-flame", "star-remembrance", "root-waters", "deep-mirror"],
  });
  const r = await core.serveShop(store, "martas-pottery");
  assert.ok(r.html.includes("band-seed-flame") && r.html.includes("band-star-remembrance"), "the band wears its pieces' classes");
  assert.ok(r.html.includes("band-root-waters") && r.html.includes("band-deep-mirror"), "the still pieces lend their classes");
  assert.ok(r.html.includes("gate-mote rise"), "the flame Moon's motes rise");
  assert.ok(r.html.includes("gate-mote twinkle"), "Star Remembrance's motes twinkle");
});

test("wave2: a theme re-palettes the whole page, and only off the showcase", async () => {
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["night-market"]), dressing: ["night-market"] });
  const r = await core.serveShop(store, "martas-pottery");
  assert.ok(r.html.includes("#070605"), "the Night Market's ground stands on the page");
  assert.ok(r.html.includes("#e8a33d"), "its lantern amber stands");
  assert.ok(r.html.includes("dress-night-market"));
  const light = await dressedStore({ ...FIELDS, dressingOwned: owned(["first-light-dress"]), dressing: ["first-light-dress"] });
  const rl = await core.serveShop(light, "martas-pottery");
  assert.ok(rl.html.includes("#f3ecdb"), "the First Light dress stands on its own page");
});

test("wave2: the stage treatments — the stall's awning, the lit stage's class", async () => {
  const stall = await dressedStore({ ...FIELDS, dressingOwned: owned(["market-stall"]), dressing: ["market-stall"] });
  const rs = await core.serveShop(stall, "martas-pottery");
  assert.ok(rs.html.includes('<div class="gate-awning"'), "the stall raises its awning over the goods");
  assert.ok(rs.html.includes("stage-market-stall"));
  const lit = await dressedStore({ ...FIELDS, dressingOwned: owned(["lit-stage"]), dressing: ["lit-stage"] });
  const rl = await core.serveShop(lit, "martas-pottery");
  assert.ok(rl.html.includes("stage-lit-stage"));
  assert.ok(!rl.html.includes('<div class="gate-awning"'), "the lit stage wears no awning");
});

test("wave2: the page tone — the button stands, and the script never sounds unchosen", async () => {
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["the-page-tone"]), dressing: ["the-page-tone"] });
  const r = await core.serveShop(store, "martas-pottery");
  assert.ok(r.html.includes('id="gateToneBtn"'), "the tone button stands at the seat");
  assert.ok(r.html.includes("Hear the page tone"));
  assert.ok(r.html.includes('"hz":741'), "the Gate family's own tone rides the engine");
  assert.ok(r.html.includes("'gate-tone:'+G.tone.slug"), "the choice is remembered per shop on the visitor's own device");
  assert.ok(!/chime\(\);?\s*<\/script>/.test(r.html), "no chime is called at page load");
  const bare = await dressedStore();
  const rb = await core.serveShop(bare, "martas-pottery");
  assert.ok(!rb.html.includes("gateToneBtn"), "without the piece, no button");
  assert.ok(!rb.html.includes("AudioContext"), "without the piece, no sound machinery at all");
});

test("wave2: the ceremonies stand only on their occasions, and the sky renders nothing without a sky word", async () => {
  const quiet = await dressedStore({ ...FIELDS, dressingOwned: owned(["new-at-the-table", "sale-day", "the-sellers-sky"]), dressing: ["new-at-the-table", "sale-day", "the-sellers-sky"] });
  const rq = await core.serveShop(quiet, "martas-pottery");
  assert.ok(!rq.html.includes('<div class="gate-newband">'), "no fresh good, no ceremony");
  assert.ok(!rq.html.includes('<div class="gate-saleband">'), "no sale line, no ceremony");
  assert.ok(!rq.html.includes("band-the-sellers-sky"), "no sky word, no sky band");
  const loud = await dressedStore({
    ...FIELDS, sky: "snow", saleLine: "Market week: two mugs for forty dollars.",
    goods: [{ ...FIELDS.goods[0], fresh: true }],
    dressingOwned: owned(["new-at-the-table", "sale-day", "the-sellers-sky"]),
    dressing: ["new-at-the-table", "sale-day", "the-sellers-sky"],
  });
  const rl = await core.serveShop(loud, "martas-pottery");
  assert.ok(rl.html.includes('<div class="gate-newband">') && rl.html.includes("Clay Mug"), "the new good is named");
  assert.ok(rl.html.includes("Market week: two mugs for forty dollars."), "the seller's own sale words stand verbatim");
  assert.ok(rl.html.includes("band-the-sellers-sky"), "the sky band stands on its word");
  const walk = await core.serveShop(loud, "martas-pottery");
  assert.ok(walk.html.includes('"fresh":true'), "the walk knows the fresh good");
});

test("wave2: the Day's Breath — the wash stands, phases by the visitor's clock, and reduced motion rests it", async () => {
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["the-days-breath"]), dressing: ["the-days-breath"] });
  const r = await core.serveShop(store, "martas-pottery");
  assert.ok(r.html.includes('class="gate-wash" id="gateWash"'));
  assert.ok(r.html.includes("data-phase"), "the engine phases the wash");
  assert.ok(r.html.includes('"breath":true'), "the breath rides the engine only when the piece stands");
  const dressStart = r.html.indexOf('<style id="gateDress">');
  const dress = r.html.slice(dressStart, r.html.indexOf("</style>", dressStart));
  const reduced = dress.slice(dress.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.ok(reduced.includes(".gate-wash"), "reduced motion rests the wash");
  assert.ok(reduced.includes(".gate-mote"), "reduced motion rests the motes");
  assert.ok(reduced.includes(".gate-stones span"), "reduced motion rests the stones");
  const bare = await dressedStore();
  const rb = await core.serveShop(bare, "martas-pottery");
  assert.ok(!rb.html.includes("gateWash"), "without the piece, no wash");
  assert.ok(!rb.html.includes('"breath":true'), "without the piece, no breath engine");
});

test("wave2: the house foot is byte-identical with the full wave standing", async () => {
  const plain = await dressedStore();
  const rp = await core.serveShop(plain, "martas-pottery");
  const full = await dressedStore({
    ...FIELDS, sky: "rain", saleLine: "Sale day words.", goods: [{ ...FIELDS.goods[0], fresh: true }],
    dressingOwned: owned(WAVE2_IDS), dressing: WAVE2_IDS,
  });
  const rf = await core.serveShop(full, "martas-pottery");
  const foot = (h) => h.slice(h.indexOf('<div id="gateFrame"'), h.indexOf("<script>", h.indexOf('<div id="gateFrame"')));
  assert.equal(foot(rf.html), foot(rp.html), "the trust block does not move a byte under the full wave");
  assert.ok(rf.html.includes("You pay the seller directly through their own link; the Codex never touches your money."));
});

test("wave2: the placement fence — a fully dressed shop's directory entry carries no dressing", async () => {
  const store = await dressedStore({
    ...FIELDS, sky: "storm", saleLine: "Sale day words.",
    dressingOwned: owned(WAVE2_IDS), dressing: WAVE2_IDS,
  });
  const d = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(d.json.ok, true);
  assert.equal(d.json.shops.length, 1, "the shop stands in the directory");
  const entry = d.json.shops[0];
  assert.deepEqual(Object.keys(entry).sort(), ["line", "name", "seller", "shop", "spark"], "the entry carries exactly the plain fields: no dressing, no sky, no standing bought");
});

test("wave2: the printed table card previews under the same key fences", async () => {
  const store = await dressedStore({ ...FIELDS, dressingOwned: owned(["table-card"]), dressing: [] });
  const rec = await store.getJSON("shop:martas-pottery");
  const token = core.previewTokenFor(rec.keyHash, "martas-pottery", "table-card");
  const ok = await core.servePreview(store, "martas-pottery", "table-card", token);
  assert.equal(ok.status, 200);
  assert.ok(ok.html.includes("the printed table card"), "the card names itself");
  assert.ok(ok.html.includes("Marta&#39;s Pottery"), "the card carries the shop's name");
  assert.ok(ok.html.includes("codexofreality.org/spatt/martas-pottery"), "the card carries its address in type");
  assert.ok(ok.html.includes('content="noindex, nofollow"'), "the card preview is unlisted");
  const wrong = await core.servePreview(store, "martas-pottery", "table-card", "0".repeat(64));
  assert.equal(wrong.status, 404, "a wrong token answers the plain not-found");
  const none = await core.servePreview(store, "martas-pottery", "table-card", "");
  assert.equal(none.status, 404, "no token, no card");
});

test("wave2: the budget holds with the full wave standing on the bare page", async () => {
  const store = await dressedStore(FIELDS, BARE);
  const plain = await core.serveShop(store, "martas-pottery");
  const plainNet = plain.html.length - BARE.length;
  assert.ok(plainNet <= core.DRESS_BUDGET, "the plain dressed road added a net " + plainNet + " of " + core.DRESS_BUDGET + " bytes");
  const shown = await core.serveShop(store, "martas-pottery", { showcase: true });
  const showNet = shown.html.length - BARE.length;
  assert.ok(showNet <= core.DRESS_BUDGET, "the whole catalogue standing at once added a net " + showNet + " of " + core.DRESS_BUDGET + " bytes");
});
