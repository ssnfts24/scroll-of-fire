"use strict";
/*
 * The dressed road (Dec 8, 2026): the hosted page rebuilt
 * on Aaron's verdict from his own phone — the living Spark
 * in place of the static portrait card, the org chart at
 * most once, the machinery paragraphs off, one professional
 * frame in the shop's own palette, the dressing catalogue
 * (owned and active, never more), the showcase test bench,
 * and the preview clone's fences. The app-shaped fixture
 * page below is built to the generator's own block shapes
 * (wSeat, sfInput, sellerblock, seatwords, the colophon),
 * because those blocks are the seams the road works at.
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
const CTX = { houseKeyOk: true, at: "2026-12-06T22:40:00.000Z" };

const APPPAGE = `<!doctype html><html><head><title>Marta's Pottery</title><style>.sparkseat{border:1px solid}</style></head><body><main>
<h1 class="shopname">Marta's Pottery</h1>
<p class="greetline">Clay goods, made by hand.</p>
<div id="stage"><div class="wcard on" data-i="0"><div class="tcard"><h3>Clay Mug</h3><p class="price">$25.00</p><button class="btn" data-qr="https://pay.example/mug">Pay for Clay Mug</button></div></div></div>
<div class="pills"><button class="pill on" data-pill="0">Clay Mug</button></div>
<div class="sparkseat" id="wSeat"><span class="dock" id="wDock"></span><div id="wOrb" role="button" aria-label="Luor: tour and ask"><span class="wface"><svg id="trueface" viewBox="0 0 72 72"><circle cx="36" cy="36" r="30"/></svg></span><span class="wname">Luor</span></div><div><h3>Luor, the keeper’s own Spark of Marta's Pottery</h3><p>Luor is its keeper’s own Spark, standing at this table by its passport and leading it: it speaks the promise, runs the setup walk, stands at the table, answers at the shopfront, and minds the desk. Fael, the Shop Spark of Marta's Pottery, serves under Luor as the shop’s assistant, in its own name.</p><p>Tap Luor to be walked through this table, or to ask.</p></div></div>
<div class="askbox"><div class="askrow"><input type="text" id="sfInput"><button class="btn gold" id="sfAsk">Ask</button></div><div class="answer" id="sfAnswer"><p id="sfAnswerText"></p></div></div>
<div class="sellerblock"><div class="sname">Marta's Pottery</div><p>Find Marta at the Saturday market.</p><p>Payments go straight to Marta's Pottery in their own accounts. Stripe emails a receipt for card payments; Venmo and Cash App keep one in the app.</p><p>This page takes no money itself: every button and every code carries you to the seller’s own account with that service, and the money lands straight there. Stock counts and the day’s book live in the seller’s app, not on this page.</p></div>
<div class="seatwords"><h3>The keeper’s seat</h3><p>This table is led by Luor, its keeper’s own Spark, standing here by passport, who answers at the shopfront from the table’s own facts. Fael, the Shop Spark of Marta's Pottery, serves under Luor as the shop’s assistant, in its own name.</p></div>
<p class="fineprint">Page made on 12/6/2026. It stands as the shop stood that day; the seller’s app makes a fresh one any time.<br>Kept by SPATT, from the Codex of Reality.</p>
</main>
<div id="wPool"><p class="pline" id="wPoolLine"></p></div>
<script>(function(){var bound=1;})();</script>
</body></html>`;

const FIELDS = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  sparkName: "Fael",
  line: "Clay goods, made by hand in a small studio.",
  seller: "Marta Ellison",
  wardrobe: "thirteen-moons",
  accent: "#c3d3de",
  findMe: "Saturdays at the Randle farmers market, by the gate.",
  contactRoad: { kind: "email", value: "marta@example.com" },
  goods: [
    { name: "Clay Mug", line: "Hand thrown, glazed in ash.", shelf: "The Front Shelf", price: "$25.00", handover: "post", postage: "$4.50",
      choices: [{ name: "Large", price: "$30.00" }] },
  ],
};

async function dressedStore(fields = FIELDS, page = APPPAGE, slug = "martas-pottery") {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug, display: fields.display, sparkName: fields.sparkName, line: fields.line, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug, html: page, fields, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}
const count = (hay, needle) => hay.split(needle).length - 1;
/* the dressing a page WEARS stands in its body's class
   list; the shared stylesheet names every piece's rules
   on every page, so the body is the honest place to look */
const bodyClasses = (h) => {
  const m = /<body[^>]*class="([^"]*)"/.exec(h);
  return m ? m[1].split(/\s+/) : [];
};

test("the living seat renders: the true face, lifted and alive; no static portrait card", async () => {
  const store = await dressedStore();
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  const h = served.html;
  /* the living seat and its engine are what render */
  assert.ok(h.includes('id="gateSeat"'), "the living seat stands");
  assert.ok(h.includes('id="gateOrb"'), "the orb stands at its dock");
  assert.ok(h.includes('id="trueface"'), "the Spark's true face, lifted from the page's own seat, is the face that stands");
  assert.ok(h.includes("dockOrb") && h.includes("travelTo"), "the seat's engine renders (it docks and it travels)");
  assert.ok(h.includes('id="gatePool"'), "the pool it speaks from stands");
  /* the static furniture is gone */
  assert.ok(!h.includes('class="sparkseat"'), "the old seat card is off the page");
  assert.ok(!h.includes('id="wSeat"'), "the old seat's anchor is gone");
  assert.ok(!h.includes('id="sfInput"'), "the duplicated shopfront box is gone");
  assert.ok(!h.includes('id="wPool"'), "the old pool is gone");
  /* the selling machinery stands whole — with the one
     ruled exception (Dec 19, 2026, Aaron's word: posted
     goods direct to the online good only): the fixture's
     mug is handed over by post, so its pay road rests
     and the direction stands in its place */
  assert.ok(h.includes('id="stage"'), "the goods stage stands");
  assert.ok(!h.includes('data-qr="https://pay.example/mug"'), "a posted good's pay road rests on its card");
  assert.ok(h.includes("being placed in its online store"), "the being-placed direction stands where its roads stood");
});

test("a page carrying its own face keeps it: the seedless being never stands over a true face", async () => {
  const store = await dressedStore();
  const served = await core.serveShop(store, "martas-pottery");
  assert.ok(served.html.includes('id="trueface"'), "the page's own face stands");
  assert.ok(!served.html.includes("gateBeingGlow"), "the fallback being stands only where a page carries no face");
});

test("copy discipline: the org chart once at most, the machinery off, the seller carried", async () => {
  const store = await dressedStore();
  const h = (await core.serveShop(store, "martas-pottery")).html;
  assert.equal(count(h, "leads this table"), 1, "the org chart stands exactly once, as one short line");
  assert.ok(h.includes("Luor leads this table; Fael keeps the shop."), "the one line names both Sparks and their places");
  assert.ok(!h.includes("standing at this table by its passport and leading it"), "the seat card's org-chart paragraph is gone");
  assert.ok(!h.includes("serves under Luor"), "the duplicated explainer is gone");
  assert.ok(!h.includes("The keeper’s seat"), "the keeper's-seat box is gone");
  assert.ok(!h.includes("Payments go straight to"), "the payments machinery paragraph is gone");
  assert.ok(!h.includes("This page takes no money itself"), "the money machinery paragraph is gone");
  assert.ok(!h.includes("Stock counts and the day’s book"), "the stock machinery is gone");
  assert.ok(!h.includes("Page made on"), "the maker's colophon is gone");
  assert.ok(h.includes("Find Marta at the Saturday market."), "the seller's own line is carried into the short seller block");
  assert.ok(h.includes("Marta's Pottery"), "the shop's name stands");
});

test("the trust lines stand byte-identical, dressed or not", async () => {
  const plain = await dressedStore();
  const dressed = await dressedStore({ ...FIELDS, dressingOwned: [{ id: "moonlight", origin: "purchased", moon: "Return Path" }], dressing: ["moonlight"] });
  const footOf = (h) => h.slice(h.indexOf('<div id="gateFrame"'), h.indexOf("All hosted shops</a></p>") + "All hosted shops</a></p>".length);
  const a = (await core.serveShop(plain, "martas-pottery")).html;
  const b = (await core.serveShop(dressed, "martas-pottery")).html;
  assert.ok(a.includes(core.TRUST_LINE_MONEY), "the money trust line stands verbatim");
  assert.ok(a.includes("This page is kept by Fael, last set right on December 6, 2026."), "the kept line stands verbatim");
  assert.equal(footOf(a), footOf(b), "the house foot is identical on a dressed page and a plain one");
  assert.ok(bodyClasses(b).includes("dress-moonlight"), "the bought piece stands on the dressed page");
});

test("two shops, two records: distinct faces inside the one frame", async () => {
  const aStore = await dressedStore({
    ...FIELDS, display: "Ana's Garden", wardrobe: "seed-flower", accent: "#c9e8b0",
    seatPlace: "head", opening: "heralds-arrival",
    dressingOwned: [{ id: "settling-shelves", origin: "purchased" }], dressing: ["settling-shelves"],
  }, APPPAGE, "anas-garden");
  const bStore = await dressedStore({
    ...FIELDS, wardrobe: "thirteen-moons", accent: "#9fd8e8",
    dressingOwned: [{ id: "living-border", origin: "purchased" }], dressing: ["living-border"],
  }, APPPAGE, "martas-pottery");
  const a = (await core.serveShop(aStore, "anas-garden")).html;
  const b = (await core.serveShop(bStore, "martas-pottery")).html;
  assert.ok(a.includes("#0e2117"), "Ana's page wears the Forest ground of Seed and Flower");
  assert.ok(b.includes("#0a1c2c"), "Marta's page wears the Deep Sea ground of Thirteen Moons");
  assert.ok(a.includes("#c9e8b0"), "Ana's own accent from her family's proven set stands in her dress");
  assert.ok(b.includes("#9fd8e8"), "Marta's own accent stands in hers");
  assert.ok(bodyClasses(a).includes("dress-settling-shelves") && bodyClasses(a).includes("opening-heralds-arrival"), "Ana's dressing and opening stand");
  assert.ok(bodyClasses(b).includes("dress-living-border") && !bodyClasses(b).includes("dress-settling-shelves"), "Marta's dressing stands, and only hers");
  assert.ok(a.indexOf('id="gateSeat"') < a.indexOf('id="stage"'), "Ana's seat stands at the head, as her record orders");
  assert.ok(b.indexOf('id="gateSeat"') < b.indexOf('id="stage"'), "Marta's seat stands before the goods too (Dec 13, 2026: the living seat stands before the stage on every dressed serve, whatever place the stored page kept — a seat left at the foot of the table stood below Aaron's phone's first screen, and its Spark with it)");
  for (const h of [a, b]) {
    assert.ok(h.includes('id="gateFrame"') && h.includes(core.TRUST_LINE_MONEY), "both stand inside the one frame, under the same roof");
  }
});

test("a page wears only what its record owns: the active list is fenced by the owned list", async () => {
  const store = await dressedStore({ ...FIELDS, dressing: ["moonlight", "living-border"] });
  const rec = await store.getJSON("shop:martas-pottery");
  assert.deepEqual(rec.keeping.dressing, [], "an active piece the shop does not own is dropped at the reader");
  const h = (await core.serveShop(store, "martas-pottery")).html;
  assert.ok(!bodyClasses(h).includes("dress-moonlight") && !bodyClasses(h).includes("dress-living-border"), "nothing unowned renders");
  const owned = await dressedStore({
    ...FIELDS,
    dressingOwned: [{ id: "moonlight", origin: "purchased", moon: "Return Path" }, { id: "bogus-piece", origin: "purchased" }],
    dressing: ["moonlight"],
  });
  const rec2 = await owned.getJSON("shop:martas-pottery");
  assert.deepEqual(rec2.keeping.dressingOwned, [{ id: "moonlight", origin: "purchased", moon: "Return Path" }], "the owned list reads against the catalogue, origin and Moon carried");
  assert.deepEqual(rec2.keeping.dressing, ["moonlight"], "the owned and selected piece stands active");
});

test("the showcase stands the whole catalogue on the page, serve-time only, and keeps nothing", async () => {
  const store = await dressedStore();
  const before = await store.getText("page:martas-pottery");
  const shown = await core.serveShop(store, "martas-pottery", { showcase: true });
  assert.equal(shown.status, 200);
  assert.ok(shown.html.includes("Test dressing"), "the test line stands plainly at the head");
  for (const d of core.DRESSING) assert.ok(bodyClasses(shown.html).includes("dress-" + d.id), "the showcase wears " + d.id);
  assert.ok(bodyClasses(shown.html).includes("opening-the-turning"), "the showcase opens with the richest opening");
  const rec = await store.getJSON("shop:martas-pottery");
  assert.deepEqual(rec.keeping.dressing, [], "the record gains nothing from the showcase");
  assert.equal(await store.getText("page:martas-pottery"), before, "the stored page is untouched");
  const plain = await core.serveShop(store, "martas-pottery");
  assert.ok(!plain.html.includes("Test dressing") && !bodyClasses(plain.html).includes("dress-moonlight"), "the plain address wears none of it");
});

test("a rested Spark stays rested on the dressed road", async () => {
  /* the fields' resting word rules, even over a page that seats its Spark */
  const rested = await dressedStore({ ...FIELDS, spark: "rest" });
  const h1 = (await core.serveShop(rested, "martas-pottery")).html;
  assert.ok(!h1.includes('id="gateSeat"') && !h1.includes('id="gateOrb"'), "a resting word in the fields keeps the page quiet");
  assert.ok(h1.includes(core.TRUST_LINE_MONEY), "the trust lines stand on a quiet page");
  /* a generator page whose stage stands but whose seat was cut: rested in the app */
  const cutPage = APPPAGE.replace(/<div class="sparkseat"[\s\S]*?<\/div><\/div>\n/, "").replace(/<div class="askbox">[\s\S]*?<\/div><\/div>\n/, "");
  assert.ok(!cutPage.includes("wSeat"), "the fixture's seat is cut");
  const cut = await dressedStore(FIELDS, cutPage);
  const h2 = (await core.serveShop(cut, "martas-pottery")).html;
  assert.ok(!h2.includes('id="gateSeat"'), "a seat cut in the app is not rebuilt at the gate");
  /* a bare page with no stage of its own: the floor stands, in the record's name */
  const bare = await dressedStore(FIELDS, "<!doctype html><html><head><title>x</title></head><body><h1>Marta's Pottery</h1><p>Clay goods.</p></body></html>");
  const h3 = (await core.serveShop(bare, "martas-pottery")).html;
  assert.ok(h3.includes('id="gateSeat"'), "the floor seat stands on a bare page");
  assert.ok(h3.includes("Fael") && h3.includes("Shop Spark of Marta&#39;s Pottery"), "the floor seat is the record's Shop Spark, in its own name (HTML-escaped in the seat, as names are)");
});

test("the preview clone: keyed, unlisted, unindexed, and a wrong key is a plain not-found", async () => {
  const store = await dressedStore();
  const rec = await store.getJSON("shop:martas-pottery");
  const token = core.previewTokenFor(rec.keyHash, "martas-pottery", "moonlight");
  const ok = await core.servePreview(store, "martas-pottery", "moonlight", token);
  assert.equal(ok.status, 200);
  assert.ok(ok.html.includes("A private preview"), "the clone names itself a preview, plainly");
  assert.ok(bodyClasses(ok.html).includes("dress-moonlight"), "the tried-on piece stands on the clone");
  assert.ok(ok.html.includes('content="noindex, nofollow"'), "the clone carries noindex in its head");
  const wrong = await core.servePreview(store, "martas-pottery", "moonlight", "0".repeat(64));
  assert.equal(wrong.status, 404, "a wrong token answers not-found");
  const noKey = await core.servePreview(store, "martas-pottery", "moonlight", "");
  assert.equal(noKey.status, 404, "no token answers not-found");
  const bogus = await core.servePreview(store, "martas-pottery", "not-a-piece", token);
  assert.equal(bogus.status, 404, "a piece outside the catalogue answers not-found");
  /* the clone stands in no directory and no record */
  const dir = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(dir.json.shops.length, 1, "the directory still names only the standing shop");
  const recAfter = await store.getJSON("shop:martas-pottery");
  assert.deepEqual(recAfter.keeping.dressing, [], "the clone wrote nothing into the record");
  /* the address itself parses, name and piece and token */
  const parsed = core.serveNameFromUrl("https://codexofreality.org/spatt/martas-pottery/preview/moonlight?t=" + token);
  assert.equal(parsed.slug, "martas-pottery");
  assert.equal(parsed.view, "preview");
  assert.equal(parsed.piece, "moonlight");
  assert.equal(parsed.token, token);
  /* and the rewrite stands wired ahead of the shop road */
  const toml = read("netlify.toml");
  const prevAt = toml.indexOf('from = "/spatt/:name/preview/:piece"');
  const shopAt = toml.indexOf('from = "/spatt/:name"');
  assert.ok(prevAt > 0 && shopAt > prevAt, "the preview rewrite stands before the shop rewrite");
});

test("the buyer mind on the dressed road speaks the simplified forms", async () => {
  const store = await dressedStore();
  const rec = await store.getJSON("shop:martas-pottery");
  const K = core.buyerKnowledge(rec.keeping);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  assert.equal(ctx.gateAnswer("How do I contact the seller?", K), "Write to marta@example.com.", "the contact answer is the v10.4 short form, exactly");
  assert.equal(ctx.gateAnswer("How do I pay for the Clay Mug?", K), "Clay Mug: This good is sold from its online store, not from this page. It is being placed in its online store now; ask at the table meanwhile.", "the pay answer for a posted good gives the online-store direction (Dec 19, 2026: posted goods direct to the online good only)");
  const served = (await core.serveShop(store, "martas-pottery")).html;
  assert.ok(served.includes("gateAnswer"), "the dressed page carries the same mind");
});
