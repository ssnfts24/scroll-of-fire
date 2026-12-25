"use strict";
/*
 * The SPATT purchasables build (Dec 9, 2026): the buying
 * road and the pages upgrade, pinned.
 *
 * Aaron's fences, as designed in the purchasables
 * checkpoint and pinned here:
 *  - the catalogue answer carries every piece (page and
 *    app in one answer), each with its one plain
 *    sentence — a piece without a sentence does not
 *    ship — and NO price id or amount ever travels in
 *    it: amounts are Aaron's, set in his own Stripe;
 *  - the charge road refuses in the design's order:
 *    unknown piece, already owned, a named Moon's piece
 *    outside its Moon, not priced yet, Stripe dark —
 *    and until Aaron rules the prices and plugs the ids
 *    into SPATT_PIECE_PRICES himself, every live ask
 *    receives "not priced yet" by construction;
 *  - a piece attaches ONLY from a verified webhook
 *    (this road's own secret) resolving a paid checkout
 *    completion: signature first, unverifiable grants
 *    nothing, unpaid grants nothing, and the attach is
 *    idempotent with origin purchased, a windowed piece
 *    carrying the Moon standing at payment;
 *  - the Moon reckoner stands on the house fixtures;
 *  - the keeping's appDressing list is fenced by
 *    ownership exactly as the page's dressing is, and
 *    the page's active list never wears an app piece;
 *  - the pages upgrade stands on every serve: the
 *    share/OG meta from the shop's own face, the goods
 *    pictures lazy with their TRUE dimensions, the
 *    directory filter, a visible keyboard focus, and
 *    every palette's quiet colour at 4.5:1 or better on
 *    its grounds (measured, not assumed).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const charge = await import("../netlify/functions/lib/spatt-charge-core.mjs");
const dress = await import("../netlify/functions/lib/spatt-dress.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const AT_MOON9 = "2026-12-09T20:00:00.000Z"; /* Wed Dec 9 2026, noon Pacific: PD 237, Moon 9 Day 13 */
const AT_MOON4 = "2026-07-17T19:00:00.000Z"; /* Fri Jul 17 2026, noon Pacific: PD 92, Moon 4 Day 8 */

const ENV = {
  STRIPE_SECRET_KEY: "sk_test_fixture",
  STRIPE_SPATT_WEBHOOK_SECRET: "whsec_fixture_secret",
  SPATT_PIECE_PRICES: JSON.stringify({
    "the-turning": "price_fixture_turning",
    "return-path": "price_fixture_return",
    "seed-flame": "price_fixture_seed",
    "the-grand-arrival": "price_fixture_arrival",
  }),
};

function stripeDouble(captured) {
  return async (url, init) => {
    captured.push({ url, init });
    return { status: 200, json: { id: "cs_fixture_1", url: "https://checkout.stripe.com/c/fixture" } };
  };
}
const chargeCtx = (at, env, transport) => ({ houseKeyOk: true, at, env, stripeTransport: transport, baseUrl: "https://codexofreality.org" });

async function claimedStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, { houseKeyOk: true, at: AT_MOON9 });
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, { houseKeyOk: true, at: AT_MOON9 });
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

/* ---------- the Moon reckoner ---------- */

test("the Moon reckoner stands on the house fixtures", () => {
  const jul = charge.patternReading(new Date(AT_MOON4));
  assert.equal(jul.pd, 92); assert.equal(jul.moon, "Stone Witness"); assert.equal(jul.moonDay, 8);
  const sep = charge.patternReading(new Date("2026-09-15T19:00:00.000Z"));
  assert.equal(sep.pd, 152); assert.equal(sep.moon, "Fire Trial"); assert.equal(sep.moonDay, 12);
  const dec = charge.patternReading(new Date(AT_MOON9));
  assert.equal(dec.pd, 237); assert.equal(dec.moon, "Return Path"); assert.equal(dec.moonDay, 13);
  const doot = charge.patternReading(new Date("2027-04-16T19:00:00.000Z"));
  assert.equal(doot.pd, 365); assert.equal(doot.moon, null); assert.equal(doot.outOfTime, true);
});

test("the window law: a named Moon's piece sells only in its Moon; Moonlight stands in any", () => {
  const rp = core.dressingById("return-path");
  assert.equal(charge.windowOpen(rp, new Date(AT_MOON9)), true);
  assert.equal(charge.windowOpen(rp, new Date(AT_MOON4)), false);
  const ml = core.dressingById("moonlight");
  assert.equal(ml.windowed, true); assert.equal(ml.moon, undefined);
  assert.equal(charge.windowOpen(ml, new Date(AT_MOON4)), true);
  assert.equal(charge.windowOpen(ml, new Date("2027-04-16T19:00:00.000Z")), true);
  assert.equal(charge.windowOpen(rp, new Date("2027-04-16T19:00:00.000Z")), false);
  assert.equal(charge.attachMoonFor(rp, new Date(AT_MOON9)), "Return Path");
  assert.equal(charge.attachMoonFor(ml, new Date(AT_MOON9)), "Return Path");
  assert.equal(charge.attachMoonFor(core.dressingById("the-turning"), new Date(AT_MOON9)), "");
});

/* ---------- the prices env ---------- */

test("the prices env fails closed: malformed reads as no prices at all", () => {
  assert.deepEqual(charge.piecePrices({ SPATT_PIECE_PRICES: "{not json" }), {});
  assert.deepEqual(charge.piecePrices({ SPATT_PIECE_PRICES: "[1,2]" }), {});
  assert.deepEqual(charge.piecePrices({}), {});
  assert.equal(charge.priceIdFor({ SPATT_PIECE_PRICES: '{"a-b":"price_x","c":7}' }, "a-b"), "price_x");
  assert.equal(charge.priceIdFor({ SPATT_PIECE_PRICES: '{"a-b":"price_x"}' }, "c"), "");
});

/* ---------- the catalogue ---------- */

test("the catalogue: every piece, one plain sentence each, and no price ever travels", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "catalogue", { slug: "martas-pottery", key: KEY }, chargeCtx(AT_MOON9, {}, null));
  assert.equal(r.json.ok, true, r.json.words);
  const pieces = r.json.pieces;
  assert.equal(pieces.length, 42, "4 openings + 32 dressing + 1 page good + 5 app pieces");
  assert.equal(new Set(pieces.map((p) => p.id)).size, 42, "no piece stands twice");
  for (const p of pieces) {
    assert.ok(typeof p.line === "string" && p.line.length > 10, p.id + " carries its one plain sentence");
    assert.ok(p.side === "page" || p.side === "app", p.id + " names its side");
    assert.equal(p.priced, false, p.id + " unpriced with an empty prices env");
  }
  const raw = JSON.stringify(r.json);
  assert.ok(!raw.includes("price_"), "no price id ever travels in the catalogue answer");
  const fl = pieces.find((p) => p.id === "first-light");
  assert.equal(fl.owned, true, "First Light stands on every page already");
  assert.equal(fl.standing, true, "and it is the opening a new shop stands with");
  const rp = pieces.find((p) => p.id === "return-path");
  assert.deepEqual(rp.window, { moon: "Return Path", open: true }, "Moon 9 stands on Dec 9");
  const sf = pieces.find((p) => p.id === "seed-flame");
  assert.equal(sf.window.open, false, "Seed Flame's window is shut in Moon 9");
  const ml = pieces.find((p) => p.id === "moonlight");
  assert.deepEqual(ml.window, { moon: null, open: true }, "Moonlight may be bought in any Moon");
  const ga = pieces.find((p) => p.id === "the-grand-arrival");
  assert.equal(ga.side, "app"); assert.equal(ga.kind, "app");
});

test("the catalogue: a plugged-in price id marks the piece priced — and still never travels", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "catalogue", { slug: "martas-pottery", key: KEY }, chargeCtx(AT_MOON9, ENV, null));
  assert.equal(r.json.pieces.find((p) => p.id === "the-turning").priced, true);
  assert.equal(r.json.pieces.find((p) => p.id === "moonlight").priced, false);
  assert.ok(!JSON.stringify(r.json).includes("price_fixture"), "the id itself stays in the environment");
});

/* ---------- the charge road's refusals, in order ---------- */

test("dress-charge refuses in the design's order", async () => {
  const store = await claimedStore();
  const captured = [];
  const ask = (piece, at, env, transport) =>
    core.handleSpatt(store, "dress-charge", { slug: "martas-pottery", key: KEY, piece }, chargeCtx(at, env, transport));

  let r = await ask("no-such-piece", AT_MOON9, ENV, stripeDouble(captured));
  assert.equal(r.json.code, "unknown-piece");

  r = await ask("first-light", AT_MOON9, ENV, stripeDouble(captured));
  assert.equal(r.json.code, "already-owned", "First Light is never sold");

  r = await ask("the-turning", AT_MOON9, {}, stripeDouble(captured));
  assert.equal(r.json.code, "not-priced", "no price id plugged in, no charge — by construction");

  r = await ask("the-turning", AT_MOON9, ENV, null);
  assert.equal(r.json.code, "stripe-dark", "priced but no transport: the till is dark");

  r = await ask("return-path", AT_MOON4, ENV, stripeDouble(captured));
  assert.equal(r.json.code, "outside-its-moon", "Return Path is not sold in Moon 4");

  r = await ask("seed-flame", AT_MOON9, ENV, stripeDouble(captured));
  assert.equal(r.json.code, "outside-its-moon", "the window law stands before Stripe is ever reached");
  assert.equal(captured.length, 0, "no refusal ever reached Stripe");
});

test("dress-charge opens a checkout carrying the shop and the piece — and nothing attaches yet", async () => {
  const store = await claimedStore();
  const captured = [];
  const r = await core.handleSpatt(store, "dress-charge",
    { slug: "martas-pottery", key: KEY, piece: "return-path" },
    chargeCtx(AT_MOON9, ENV, stripeDouble(captured)));
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "checkout");
  assert.equal(r.json.url, "https://checkout.stripe.com/c/fixture");
  assert.equal(captured.length, 1);
  const form = new URLSearchParams(captured[0].init.body);
  assert.equal(form.get("mode"), "payment");
  assert.equal(form.get("line_items[0][price]"), "price_fixture_return");
  assert.equal(form.get("metadata[spatt_shop]"), "martas-pottery");
  assert.equal(form.get("metadata[spatt_piece]"), "return-path");
  const recAfter = await store.getJSON("shop:martas-pottery");
  assert.ok(!(((recAfter.keeping || {}).dressingOwned) || []).some((o) => o.id === "return-path"),
    "opening a checkout attaches nothing — only the verified webhook does");
});

/* ---------- the webhook: the whole walk, bench-proven ---------- */

function signedEvent(secret, eventObj) {
  const rawBody = JSON.stringify(eventObj);
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac("sha256", secret).update(ts + "." + rawBody).digest("hex");
  return { rawBody, header: "t=" + ts + ",v1=" + sig, now: ts };
}

test("the whole walk: charge, fixture-signed webhook, attach — purchased, with its Moon", async () => {
  const store = await claimedStore();
  const event = {
    type: "checkout.session.completed",
    data: { object: { payment_status: "paid", metadata: { spatt_shop: "martas-pottery", spatt_piece: "return-path" } } },
  };
  const { rawBody, header, now } = signedEvent(ENV.STRIPE_SPATT_WEBHOOK_SECRET, event);
  const verdict = charge.verifySpattWebhook({ env: ENV, rawBody, signatureHeader: header, nowSeconds: now });
  assert.equal(verdict.ok, true, verdict.reason);
  const grant = charge.grantFromPieceCheckout(JSON.parse(rawBody));
  assert.deepEqual(grant, { ok: true, slug: "martas-pottery", piece: "return-path" });

  const piece = core.pieceById(grant.piece);
  const out = await core.attachPurchasedPiece(store, grant.slug, grant.piece,
    { moon: charge.attachMoonFor(piece, new Date(AT_MOON9)), at: AT_MOON9 });
  assert.deepEqual(out, { ok: true, already: false });

  const st = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, { houseKeyOk: true, at: AT_MOON9 });
  const owned = st.json.kept.dressingOwned.find((o) => o.id === "return-path");
  assert.deepEqual(owned, { id: "return-path", origin: "purchased", moon: "Return Path" },
    "the piece stands purchased, carrying the Moon standing at payment");

  const again = await core.attachPurchasedPiece(store, grant.slug, grant.piece, { moon: "Return Path", at: AT_MOON9 });
  assert.deepEqual(again, { ok: true, already: true }, "a redelivered event changes nothing twice");
  const st2 = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, { houseKeyOk: true, at: AT_MOON9 });
  assert.equal(st2.json.kept.dressingOwned.filter((o) => o.id === "return-path").length, 1);

  const cat = await core.handleSpatt(store, "catalogue", { slug: "martas-pottery", key: KEY }, chargeCtx(AT_MOON9, ENV, null));
  assert.equal(cat.json.pieces.find((p) => p.id === "return-path").owned, true);
  const rebuy = await core.handleSpatt(store, "dress-charge",
    { slug: "martas-pottery", key: KEY, piece: "return-path" }, chargeCtx(AT_MOON9, ENV, stripeDouble([])));
  assert.equal(rebuy.json.code, "already-owned", "a bought piece is never sold twice");
});

test("the webhook grants nothing unverifiable, unpaid, or off-type", () => {
  const paid = { type: "checkout.session.completed", data: { object: { payment_status: "paid", metadata: { spatt_shop: "s", spatt_piece: "the-turning" } } } };
  const good = signedEvent(ENV.STRIPE_SPATT_WEBHOOK_SECRET, paid);
  const badSig = charge.verifySpattWebhook({ env: ENV, rawBody: good.rawBody, signatureHeader: "t=" + good.now + ",v1=" + "0".repeat(64), nowSeconds: good.now });
  assert.equal(badSig.ok, false, "a wrong signature verifies nothing");
  const wrongSecret = signedEvent("whsec_someone_elses", paid);
  assert.equal(charge.verifySpattWebhook({ env: ENV, rawBody: wrongSecret.rawBody, signatureHeader: wrongSecret.header, nowSeconds: wrongSecret.now }).ok, false,
    "another road's secret does not open this one");
  assert.equal(charge.verifySpattWebhook({ env: {}, rawBody: good.rawBody, signatureHeader: good.header, nowSeconds: good.now }).ok, false,
    "with this road's secret unset, nothing verifies");
  assert.equal(charge.grantFromPieceCheckout({ type: "checkout.session.completed", data: { object: { payment_status: "unpaid", metadata: { spatt_shop: "s", spatt_piece: "the-turning" } } } }).ok, false,
    "an unpaid session grants nothing");
  assert.equal(charge.grantFromPieceCheckout({ type: "payment_intent.succeeded", data: { object: { payment_status: "paid", metadata: { spatt_shop: "s", spatt_piece: "the-turning" } } } }).ok, false,
    "only a completed checkout grants");
  assert.equal(charge.grantFromPieceCheckout({ type: "checkout.session.completed", data: { object: { payment_status: "paid", metadata: {} } } }).ok, false,
    "a completion carrying no shop and piece grants nothing");
});

/* ---------- the app side of the keeping ---------- */

test("appDressing: fenced by ownership like the page's dressing, and never worn by the page", async () => {
  const store = await claimedStore();
  const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";
  const fields = {
    display: "Marta's Pottery", greeting: "Clay goods, made by hand.",
    goods: [{ name: "Clay Vase", line: "Stoneware, glazed." }],
    dressingOwned: [{ id: "the-grand-arrival", origin: "purchased" }],
    appDressing: ["the-grand-arrival"],
    dressing: ["the-grand-arrival"],
  };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields, key: KEY }, { houseKeyOk: true, at: AT_MOON9 });
  assert.equal(r.json.ok, true, r.json.words);
  const kept = (await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, { houseKeyOk: true, at: AT_MOON9 })).json.kept;
  assert.deepEqual(kept.appDressing, ["the-grand-arrival"], "an owned app piece stands in the app");
  assert.deepEqual(kept.dressing, [], "the page's active list never wears an app piece");
  assert.ok(kept.dressingOwned.some((o) => o.id === "the-grand-arrival" && o.origin === "purchased"),
    "the owned list is the one ledger for both sides");

  const store2 = await claimedStore();
  const r2 = await core.handleSpatt(store2, "publish", {
    slug: "martas-pottery", html: PAGE, key: KEY,
    fields: { display: "Marta's Pottery", greeting: "Clay goods.", goods: [{ name: "Clay Vase", line: "Stoneware." }], appDressing: ["the-grand-arrival"] },
  }, { houseKeyOk: true, at: AT_MOON9 });
  assert.equal(r2.json.ok, true, r2.json.words);
  const kept2 = (await core.handleSpatt(store2, "status", { slug: "martas-pottery", key: KEY }, { houseKeyOk: true, at: AT_MOON9 })).json.kept;
  assert.deepEqual(kept2.appDressing, [], "an unowned app piece is stripped at the reader, exactly as the page's is");
});

/* ---------- the pages upgrade ---------- */

const PNG_1X1 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

test("the goods pictures land softly: lazy, with their true dimensions — and no invented numbers", () => {
  assert.deepEqual(core.imageDimsOf(PNG_1X1), { w: 1, h: 1 });
  assert.equal(core.imageDimsOf("data:image/png;base64,AAAA"), null);
  assert.equal(core.imageDimsOf("https://example.com/x.png"), null);
  const page = '<div><img class="good" src="' + PNG_1X1 + '" alt="Clay Vase">'
    + '<img class="good" src="data:image/png;base64,AAAA" alt="Mystery">'
    + '<img class="bannerart" src="' + PNG_1X1 + '" alt="banner"></div>';
  const out = core.lazyGoodsPictures(page);
  assert.match(out, /<img class="good" src="data:image\/png;base64,iVBOR[^>]*loading="lazy" decoding="async" width="1" height="1">/);
  const mystery = /<img class="good" src="data:image\/png;base64,AAAA"[^>]*>/.exec(out)[0];
  assert.ok(mystery.includes('loading="lazy"'), "an unreadable picture still lands lazy");
  assert.ok(!mystery.includes("width="), "and gains no invented dimensions");
  assert.ok(!/class="bannerart"[^>]*loading=/.test(out), "the banner keeps its own road — only goods pictures are touched");
});

test("the dressed page carries the focus rule, the share meta, and the soft-landing goods pictures", async () => {
  const store = await claimedStore();
  const fields = {
    display: "Marta's Pottery", greeting: "Clay goods, made by hand.",
    line: "Clay goods, made by hand in a small studio.", sparkName: "Fael",
    wardrobe: "thirteen-moons",
    goods: [{ name: "Clay Vase", line: "Stoneware, glazed." }],
  };
  const page = '<!doctype html><html><head><title>Marta\'s Pottery</title></head><body><main>'
    + '<h1 class="shopname">Marta\'s Pottery</h1>'
    + '<img class="good" src="' + PNG_1X1 + '" alt="Clay Vase">'
    + "</main></body></html>";
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: page, fields, key: KEY }, { houseKeyOk: true, at: AT_MOON9 });
  assert.equal(r.json.ok, true, r.json.words);
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  const h = served.html;
  assert.ok(h.includes('property="og:title"'), "the share meta stands on the dressed road");
  assert.ok(h.includes("Marta's Pottery"), "from the shop's own face");
  assert.ok(h.includes(":focus-visible"), "a keyboard's focus stands visible on the dressed page");
  assert.ok(h.includes('loading="lazy"'), "the goods pictures land lazy on the serve");
});

test("the frame's own controls carry the focus rule too", async () => {
  const store = await claimedStore();
  const rec = await store.getJSON("shop:martas-pottery");
  const framed = core.frameShopPage("<!doctype html><html><body><p>plain</p></body></html>", rec, "martas-pottery");
  assert.ok(framed.includes("#gateFrame :focus-visible"), "the house foot's controls show their focus, bought dressing or none");
});

test("the directory page: the filter stands, and its focus is visible", () => {
  const pageHtml = read("docs/spatt/index.html");
  // CSP cure (Dec 25, 2026): the page's own script moved to an external file under
  // assets/js/inline/; read it with the page.
  const page = pageHtml + "\n" + [...pageHtml.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.ok(page.includes('id="shopFind"'), "the directory's find field stands");
  assert.ok(page.includes("data-find"), "the shop cards carry what the filter reads");
  assert.ok(page.includes("FIND_TRIGGER"), "the filter wakes at its standing count");
  assert.ok(page.includes(":focus-visible"), "the directory's focus stands visible");
});

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test("the contrast pass, measured: every palette's quiet colour clears 4.5:1 on its grounds", () => {
  const palettes = [...dress.COLORWAYS, ...dress.THEMES.filter((t) => t.muted)];
  assert.ok(palettes.length >= 7, "the five colourways and the two theme dresses");
  for (const p of palettes) {
    for (const ground of ["bg", "card", "card2"]) {
      const ratio = contrast(p.muted, p[ground]);
      assert.ok(ratio >= 4.5, p.id + " muted on " + ground + " measures " + ratio.toFixed(2) + ":1");
    }
  }
  assert.ok(contrast("#9a917c", "#0d0f14") >= 4.5, "the house frame's quiet colour on its ground");
});
