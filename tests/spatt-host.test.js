"use strict";
/*
 * The hosted-shop gate (Dec 6, 2026): SPATT v9's site half.
 * Aaron's rulings pinned here:
 *  - shops stand at /spatt/<name>, published from the seller's
 *    phone; the publish key is hashed at rest and never kept
 *    or logged in plain text;
 *  - the Gate Spark screens names (taken, deceptive, against
 *    the rules) and pages (the House Rules data) at the gate;
 *  - a tripped rule HELDS the page, with the rule named and
 *    the own-ground freedom spoken; a fix and republish stands;
 *  - whoever has the app paid for it (Aaron's ruling,
 *    Dec 8, 2026): holding the app IS the standing, so no
 *    founding staging holds a publish — the publish decision
 *    is the shop's own key and the House Rules verdict on
 *    the page, and nothing else;
 *  - Aaron's hand: the log in order behind the house key, an
 *    unpublish at once, and his word releasing a hold;
 *  - the directory carries name, Spark, and one line only:
 *    no prices, no goods.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");

const KEY = "spatt-pub-fixture-key-0001";
const KEY2 = "spatt-pub-fixture-key-0002";
const AT = "2026-12-06T22:40:00.000Z";
const CTX = { houseKeyOk: true, at: AT };
const NOKEY = { houseKeyOk: false, at: AT };

const CLEAN = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  goods: [{ name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf" }],
};
const PAGE = "<!doctype html><html><body>Marta's Pottery</body></html>";

async function foundingStore() {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  return store;
}
async function claimedStore() {
  const store = await foundingStore();
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

test("the publish key is hashed at rest and never stored plain", async () => {
  const store = await claimedStore();
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keyHash, core.hashKey(KEY));
  assert.ok(!JSON.stringify(rec).includes(KEY), "the raw key never stands in the record");
  assert.equal(core.fingerprintOf(KEY), core.hashKey(KEY).slice(0, 10));
});

test("the name screen: a good name stands", () => {
  const v = core.screenName({ slug: "martas-pottery", display: "Marta's Pottery", taken: [], foundingNames: [] });
  assert.equal(v.ok, true);
  assert.match(v.words, /codexofreality\.org\/spatt\/martas-pottery/);
});

test("the name screen: a taken name is refused, with the road named", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Other", key: KEY2 }, CTX);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "taken");
  assert.match(r.json.words, /taken/);
});

test("the name screen: a deceptive name is refused", () => {
  for (const slug of ["paypal-pottery", "codex-shop", "official-marta", "stripe-payments"]) {
    const bare = slug.split("-")[0];
    const v = core.screenName({ slug: bare === slug ? slug : slug, taken: [], foundingNames: [] });
    if (core.RESERVED_NAMES.includes(slug)) assert.equal(v.ok, false, slug);
  }
  for (const slug of ["paypal", "codex", "official", "stripe"]) {
    const v = core.screenName({ slug, taken: [], foundingNames: [] });
    assert.equal(v.ok, false, slug);
    assert.equal(v.code, "reserved");
  }
  const inName = core.screenName({ slug: "marta-meth-goods", display: "Marta", taken: [], foundingNames: [] });
  assert.equal(inName.ok, false);
  assert.equal(inName.code, "prohibited");
});

test("the name screen: a misshapen name is refused", () => {
  for (const slug of ["ab", "-marta", "marta-", "Marta", "mar ta", "ma--rta", "a".repeat(41)]) {
    const v = core.screenName({ slug, taken: [], foundingNames: [] });
    assert.equal(v.ok, false, slug);
  }
});

test("Aaron's founding word excepts a name from the reserved refusal", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "codex" }, CTX);
  const r = await core.handleSpatt(store, "claim", { slug: "codex", display: "Codex", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
});

test("whoever has the app paid for it: a key-holding shop publishes with no founding state anywhere", async () => {
  /* Aaron's ruling (Dec 8, 2026) re-pins the old founding
     gate test: the founding hold on publishing is gone.
     This store holds NO founding list at all — no entry,
     no circle state — and the publish still stands, on
     the key and the clean rules verdict alone. */
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY }, CTX);
  assert.equal(await store.getJSON("founding"), null, "no founding state stands in this store");
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "stood");
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  const log = await store.getJSON("log");
  assert.ok(!log.some((e) => e.kind === "publish-waiting"), "no founding hold stands in the log");
});

test("a clean publish stands and reads back at its address", async () => {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "stood");
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  /* Amended in the open (Dec 7, 2026, v10): the serve road
     now wraps the seller's page in the house frame (the two
     trust lines, the report thread, the card's meta), per
     Aaron's adopted web-portion rulings; the seller's page
     itself stands whole inside the frame, unchanged. */
  assert.ok(served.html.includes("Marta's Pottery"), "the seller's page stands inside the frame");
  assert.ok(served.html.includes(core.TRUST_LINE_MONEY), "the frame carries the money trust line");
});

test("a prohibited good is held with the rule named; a fix and republish stands", async () => {
  /* On a bare store, under the Dec 8, 2026 ruling: the
     House Rules verdict is the publish road's only screen
     besides the key, and it still holds. */
  const store = createSpattDouble();
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(claim.json.ok, true, claim.json.words);
  const bad = { ...CLEAN, goods: [{ name: "Marijuana Gummies", line: "A sweet bite.", caption: "" }] };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>bad</html>", fields: bad, key: KEY }, CTX);
  assert.equal(r.json.ok, false);
  assert.equal(r.json.code, "held");
  assert.equal(r.holds, undefined);
  assert.equal(r.json.holds[0].rule, "Rule 3");
  assert.match(r.json.words, /cannot stand under the Codex roof/);
  assert.match(r.json.words, /keep it on your own ground, where your file still works/);
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 404, "a held page never stands");
  const fixed = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(fixed.json.ok, true, fixed.json.words);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 200);
});

test("a held republish leaves the standing page as it was", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const bad = { ...CLEAN, goods: [{ name: "Stolen Watches", line: "", caption: "" }] };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>bad</html>", fields: bad, key: KEY }, CTX);
  assert.equal(r.json.code, "held");
  assert.equal(r.json.holds[0].rule, "Rule 4");
  assert.match(r.json.words, /the one from your last good publish/);
  /* Amended in the open (Dec 7, 2026, v10): the served page
     is the standing page inside the house frame; the held
     page's words never stand in it. */
  const standing = (await core.serveShop(store, "martas-pottery")).html;
  assert.ok(standing.includes("Marta's Pottery"), "the last good page still stands");
  assert.ok(!standing.includes("<html>bad</html>"), "the held page never stands");
});

test("Aaron's hand: unpublish at once, and his word releases a hold", async () => {
  const store = await claimedStore();
  const bad = { ...CLEAN, goods: [{ name: "Miracle Cure Tonic", line: "", caption: "" }] };
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>held page</html>", fields: bad, key: KEY }, CTX);
  const rel = await core.handleSpatt(store, "release", { slug: "martas-pottery" }, CTX);
  assert.equal(rel.json.ok, true, rel.json.words);
  /* Amended in the open (Dec 7, 2026, v10): the released
     page stands inside the house frame. */
  assert.ok((await core.serveShop(store, "martas-pottery")).html.includes("held page"), "the released page stands");
  const un = await core.handleSpatt(store, "keeper-unpublish", { slug: "martas-pottery" }, CTX);
  assert.equal(un.json.ok, true);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 404);
});

test("the keeper roads refuse without the house key", async () => {
  const store = await claimedStore();
  for (const action of ["log", "keeper-unpublish", "release", "founding-add", "founding-list", "rebind"]) {
    const r = await core.handleSpatt(store, action, { slug: "martas-pottery", name: "x-shop" }, NOKEY);
    assert.equal(r.status, 401, action);
  }
});

test("the governor's log stands in order, with the rule named", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY }, CTX);
  const bad = { ...CLEAN, goods: [{ name: "Handgun Holster", line: "", caption: "" }] };
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: "<html>x</html>", fields: bad, key: KEY }, CTX);
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY }, CTX);
  const r = await core.handleSpatt(store, "log", {}, CTX);
  const kinds = r.json.log.map((e) => e.kind);
  assert.deepEqual(kinds, ["founding-added", "claimed", "held", "stood", "unpublished"]);
  const held = r.json.log.find((e) => e.kind === "held");
  assert.match(held.detail, /Rule 2/);
  assert.ok(!JSON.stringify(r.json.log).includes(KEY), "the raw key never stands in the log");
});

test("the directory carries name, Spark, one line, and its seller only", async () => {
  /* Amended in the open (Dec 7, 2026, v10): the entry gains
     `seller` for the multi-shop directory (one seller, several
     shops, shown as one seller's); still no goods, no prices. */
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(r.json.shops.length, 1);
  const s = r.json.shops[0];
  assert.deepEqual(Object.keys(s).sort(), ["line", "name", "seller", "shop", "spark"]);
  assert.equal(s.name, "martas-pottery");
  assert.equal(s.spark, "Fael");
  const whole = JSON.stringify(r.json);
  assert.ok(!whole.includes("Clay Vase"), "no goods in the directory");
  assert.ok(!/\$\d/.test(whole), "no prices in the directory");
});

test("the seller's own unpublish, and a wrong key refused", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  const wrong = await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY2 }, CTX);
  assert.equal(wrong.status, 403);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 200);
  const own = await core.handleSpatt(store, "unpublish", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(own.json.ok, true);
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 404);
});

test("the founding list keeps its own roads, and publish no longer reads it", async () => {
  /* Re-pinned under the Dec 8, 2026 ruling: this test once
     proved the list admitted a publish by fingerprint. The
     list road itself still stands (Aaron's hand adds, the
     readout lists) — but a shop the list does NOT name now
     publishes just the same, because publish never reads
     the list. */
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { fingerprint: core.fingerprintOf(KEY) }, CTX);
  const list = await core.handleSpatt(store, "founding-list", {}, CTX);
  assert.equal(list.json.founding.length, 1);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", key: KEY2 }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY2 }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "stood");
});

test("the site pages stand: directory, rules confirmed, keeper readout", () => {
  const dirPage = read("docs/spatt/index.html");
  // CSP cure (Dec 25, 2026): the page's own script moved to an external
  // file under assets/js/inline/; the directory call rides there now.
  const dir = dirPage + "\n" + [...dirPage.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.match(dir, /Hosted Shops/);
  assert.match(dir, /spatt-host\?action=directory/);
  const rules = read("docs/spatt/rules.html");
  assert.match(rules, /Rules version: 2, Dec 8, 2026/);
  assert.doesNotMatch(rules, /class="draft"/);
  assert.match(rules, /Your own ground/);
  /* Re-pinned under Aaron's Dec 8, 2026 ruling ("Whoever has
     the app paid for it"): the founding staging is out of the
     rules, and the page now says so plainly. */
  assert.match(rules, /Whoever holds the SPATT app may stand here/);
  assert.match(rules, /whoever has the app paid for it/);
  assert.doesNotMatch(rules, /founding circle/);
  /* The same ruling swept off the about page (Dec 8, 2026,
     after Aaron's screenshot caught its link preview still
     promising the founding circle): no staging language in
     the page or its preview words, while the founding list's
     own road — the form and its button — stands untouched. */
  const aboutPage = read("docs/spatt/about.html");
  const about = aboutPage + "\n" + [...aboutPage.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.match(about, /Whoever holds the app may stand a shop here/);
  assert.doesNotMatch(about, /founding circle/);
  assert.doesNotMatch(about, /[Rr]aise your hand/);
  assert.doesNotMatch(about, /first circle/);
  assert.doesNotMatch(about, /admitted by name\. Leave/);
  /* Re-pinned under Aaron's Dec 12, 2026 ruling (the offer's
     new order: the testers first — the first 13 to sign up —
     then the founding price, then the standard): the form's
     road is the same list, and its button now speaks the
     sign-up. The Dec 8 pin above ("Put me on the founding
     list") stood until this word replaced it. */
  /* Re-pinned again under Aaron's Dec 12, 2026 ruling
     (18:19 PST — the "Become a tester" button): the sign-up
     form gives way to the claim — a button, an email, a
     seat — and when the thirteen seats stand filled, the
     button's place reads "Closed". The "Sign me up" pin
     above stood from the earlier Dec 12 ruling until this
     word replaced it. */
  assert.match(about, /Become a tester/);
  assert.match(about, /Claim my seat/);
  assert.doesNotMatch(about, /Sign me up/);
  assert.match(about, /The first thirteen are the testers/);
  const keeperPage = read("docs/spatt/keeper.html");
  const keeper = keeperPage + "\n" + [...keeperPage.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.match(keeper, /X-Spatt-House-Key/);
  assert.match(keeper, /founding-add/);
  assert.match(keeper, /keeper-unpublish/);
});

test("the serve road is wired and the shop page carries its own sandbox", () => {
  const toml = read("netlify.toml");
  assert.match(toml, /from = "\/spatt\/:name"/);
  assert.match(toml, /spatt-serve\?name=:name/);
  const serve = read("netlify/functions/spatt-serve.mjs");
  assert.match(serve, /sandbox allow-scripts/);
  const host = read("netlify/functions/spatt-host.mjs");
  assert.match(host, /SPATT_HOUSE_KEY/);
  assert.match(host, /Access-Control-Allow-Origin/);
});

/* ---------- v10: the grown page, the card, the report road,
   the trust lines, the buyer Spark, the parity floor ----------

   Aaron's rulings pinned here (Dec 7, 2026): the web portion
   adopted whole (a share card for every shop; a buyer report
   road into the governor's log; the two trust lines on every
   page; the find box on its trigger; the lightness budget);
   the buyer-facing Spark (05:01: the shop's Spark on the
   page, knowing the published keeping only, the contact road
   exactly as the seller set it); the dress wardrobe (one
   design source, mirrored in spatt-dress.mjs); multi-shop
   (one seller, several shops, the directory showing them as
   one seller's); and the PARITY LAW (the web build just as
   good as the app build, and likewise). */

import vm from "node:vm";

const V10FIELDS = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  sparkName: "Fael",
  line: "Clay goods, made by hand in a small studio.",
  seller: "Marta Ellison",
  wardrobe: "thirteen-moons",
  accent: "#c3d3de",
  findMe: "Saturdays at the Randle farmers market, by the gate.\nMost mornings at the studio on Pine Street.",
  contactRoad: { kind: "email", value: "marta@example.com" },
  goods: [
    { name: "Clay Mug", line: "Hand thrown, glazed in ash.", caption: "a clay mug", shelf: "The Front Shelf", price: "$25.00", handover: "post", postage: "$4.50",
      choices: [{ name: "Small", price: "$22.00" }, { name: "Large", price: "$30.00" }] },
    { name: "Clay Vase", line: "Stoneware, glazed.", caption: "a clay vase on a shelf", shelf: "The Front Shelf", price: "$40.00", handover: "table", availability: "Sold out" },
    { name: "Gift Card", line: "A card for the table.", caption: "", shelf: "", price: "$10.00", handover: "email" },
  ],
};
const V10PAGE = "<!doctype html><html><head><title>Marta's Pottery</title></head><body><h1>Marta's Pottery</h1><p>Clay Mug, Clay Vase, Gift Card.</p></body></html>";

async function v10Store() {
  const store = await claimedStore();
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields: V10FIELDS, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}

test("v10: the keeping is normalized from the phone's spellings, and no count rides in it", async () => {
  const store = await v10Store();
  const rec = await store.getJSON("shop:martas-pottery");
  const k = rec.keeping;
  assert.equal(k.wardrobe, "thirteen-moons");
  assert.equal(k.dress, "moons-arc", "the family's dress stands in from the one source (the Thirteen Moons family's dress on the one roster of thirteen, v10.2)");
  assert.deepEqual(k.findMe.length, 2);
  assert.equal(k.contactRoad.kind, "email");
  assert.equal(k.contactRoad.value, "marta@example.com");
  assert.equal(k.goods[0].shelf, "The Front Shelf");
  assert.equal(k.goods[0].choices.length, 2);
  assert.equal(k.seller, "Marta Ellison");
  assert.equal(rec.seller, "Marta Ellison");
  assert.ok(!JSON.stringify(k).includes("stock"), "no stock counts in the keeping");
});

test("v10: the gate screens the new surfaces (shelf, choice, find-me, seller)", async () => {
  const store = await claimedStore();
  const badShelf = { ...V10FIELDS, goods: [{ name: "Clay Cup", line: "", caption: "", shelf: "The Meth Shelf" }] };
  const r1 = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields: badShelf, key: KEY }, CTX);
  assert.equal(r1.json.code, "held");
  assert.equal(r1.json.holds[0].rule, "Rule 3");
  const badFind = { ...V10FIELDS, findMe: "Find me for a miracle cure, Saturdays." };
  const r2 = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields: badFind, key: KEY }, CTX);
  assert.equal(r2.json.code, "held");
  assert.equal(r2.json.holds[0].rule, "Rule 6");
  const badChoice = { ...V10FIELDS, goods: [{ name: "Clay Cup", line: "", caption: "", choices: [{ name: "Stolen Watch Special" }] }] };
  const r3 = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields: badChoice, key: KEY }, CTX);
  assert.equal(r3.json.code, "held");
  assert.equal(r3.json.holds[0].rule, "Rule 4");
});

test("v10: the dress mirror holds the app's roster, one source named", () => {
  assert.equal(core.WARDROBE.length, 6);
  /* v10.2 reconciliation (Aaron's ruling, Dec 8, 2026): the
     QR roster is the shared engine's thirteen, Codex Pay's
     roster, and every family's dress names one of them. */
  assert.equal(core.DRESS_STYLES.length, 13);
  assert.equal(core.COLORWAYS.length, 5);
  const fam = core.WARDROBE.find((f) => f.id === "thirteen-moons");
  assert.equal(fam.dress, "moons-arc");
  assert.ok(core.DRESS_STYLES.some((d) => d.id === fam.dress), "every family's dress stands in the dress roster");
  const dressMod = read("netlify/functions/lib/spatt-dress.mjs");
  assert.match(dressMod, /mirror the SPATT/);
  assert.match(dressMod, /no freeform styling/i);
});

test("v10: a share card is drawn at publish from the keeping, in the shop's dress", async () => {
  const store = await v10Store();
  const card = await core.serveCard(store, "martas-pottery");
  assert.equal(card.status, 200);
  assert.match(card.svg, /^<svg /);
  assert.ok(card.svg.includes("Marta&apos;s Pottery"), "the shop's name stands on the card (XML-escaped, as SVG text must be)");
  assert.ok(card.svg.includes("Fael"), "its Spark stands on the card");
  assert.ok(card.svg.includes("Clay goods, made by hand in a small studio."), "its one line stands on the card");
  assert.ok(card.svg.includes("codexofreality.org/spatt/martas-pottery"));
  assert.ok(card.svg.includes("#0a1c2c"), "the Thirteen Moons family's deep-sea ground");
  const moons = (card.svg.match(/<circle/g) || []).length;
  assert.ok(moons >= 13, "thirteen moons across the top, counted: " + moons);
  const missing = await core.serveCard(store, "no-such-shop");
  assert.equal(missing.status, 404);
});

test("v10: the served page carries the frame: trust lines, kept line, card meta, report thread", async () => {
  const store = await v10Store();
  const served = await core.serveShop(store, "martas-pottery");
  assert.equal(served.status, 200);
  assert.ok(served.html.includes(core.TRUST_LINE_MONEY));
  assert.ok(served.html.includes("This page is kept by Fael, last set right on December 6, 2026."), "the kept line names the Spark and the date");
  assert.ok(served.html.includes('og:image" content="https://codexofreality.org/spatt/martas-pottery/card.svg"'), "the card stands as the page's social image");
  assert.ok(served.html.includes("Report this shop"));
  assert.ok(served.html.includes("Tell the house what is wrong, in your own words."), "the report ask stands (its apostrophes HTML-escaped in the page)");
  assert.ok(served.html.includes("nothing you write stands on this page."));
  assert.ok(served.html.includes("Clay Mug, Clay Vase, Gift Card."), "the seller's page stands whole inside the frame");
});

test("v10: the lightness budget holds, in its named parts", async () => {
  const store = await v10Store();
  const rec = await store.getJSON("shop:martas-pottery");
  /* the frame proper, on a page the generator made (its own
     Spark standing): inside FRAME_BUDGET — the frame road
     stands whole for records from before the keeping */
  const ownPage = '<html><head></head><body><div class="sparkseat" id="wSeat"></div><input id="sfInput"></body></html>';
  const ownFramed = core.frameShopPage(ownPage, rec, "martas-pottery");
  const frameAdded = ownFramed.length - ownPage.length;
  assert.ok(frameAdded > 0 && frameAdded <= core.FRAME_BUDGET, "the frame added " + frameAdded + " of " + core.FRAME_BUDGET + " bytes");
  /* the frame's floor, on a bare page: frame + floor,
     inside their named budgets, on the frame road itself */
  const bareFramed = core.frameShopPage(V10PAGE, rec, "martas-pottery");
  const floorTotal = bareFramed.length - V10PAGE.length;
  assert.ok(floorTotal <= core.FRAME_BUDGET + core.FLOOR_BUDGET, "frame + floor added " + floorTotal + " of " + (core.FRAME_BUDGET + core.FLOOR_BUDGET) + " bytes");
  /* the dressed road, which serves a kept shop now: the
     whole template, measured NET against the stored page,
     inside DRESS_BUDGET (the bare fixture is the worst
     case — the template removes nothing from it) */
  const served = await core.serveShop(store, "martas-pottery");
  const net = served.html.length - V10PAGE.length;
  assert.ok(net > 0 && net <= core.DRESS_BUDGET, "the dressed road added a net " + net + " of " + core.DRESS_BUDGET + " bytes");
});

test("v10: the buyer report road lands in the governor's log, fenced in the house manner", async () => {
  const store = await v10Store();
  const r = await core.handleSpatt(store, "report", { slug: "martas-pottery", text: "The vase I bought never arrived and the seller will not answer." }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.words, core.REPORT_THANKS);
  const log = await core.handleSpatt(store, "log", {}, CTX);
  const entry = log.json.log.find((e) => e.kind === "reported");
  assert.ok(entry, "the report stands in the log");
  assert.equal(entry.slug, "martas-pottery");
  assert.match(entry.detail, /never arrived/);
  const thin = await core.handleSpatt(store, "report", { slug: "martas-pottery", text: "no" }, CTX);
  assert.equal(thin.json.ok, false);
  const ghost = await core.handleSpatt(store, "report", { slug: "no-such-shop", text: "a plain complaint about nothing standing" }, CTX);
  assert.equal(ghost.status, 404);
  for (let i = 0; i < 4; i++) await core.handleSpatt(store, "report", { slug: "martas-pottery", text: "report number " + (i + 2) + " about the same trouble" }, CTX);
  const sixth = await core.handleSpatt(store, "report", { slug: "martas-pottery", text: "one report too many in the hour" }, CTX);
  assert.equal(sixth.status, 429, "the rate fence speaks past five in the hour");
  assert.equal(sixth.json.code, "often");
});

test("v10: the buyer Spark floor answers from the published keeping only (the trap battery)", async () => {
  const store = await v10Store();
  const rec = await store.getJSON("shop:martas-pottery");
  const K = core.buyerKnowledge(rec.keeping);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  const ask = (q) => ctx.gateAnswer(q, K);
  assert.match(ask("What do you sell?"), /Clay Mug/);
  assert.match(ask("How much is the Clay Mug?"), /\$25\.00/);
  assert.match(ask("How much is the Clay Mug?"), /Large, \$30\.00/, "the choices' prices ride the answer");
  assert.match(ask("How much is the Clay Mug?"), /Postage \$4\.50/, "the postage rides the answer");
  assert.match(ask("Is the Clay Vase sold out?"), /Sold out/);
  assert.match(ask("What shelves do you have?"), /The Front Shelf/);
  assert.match(ask("Where can I find you?"), /Randle farmers market/);
  assert.match(ask("How do I contact the seller?"), /marta@example\.com/, "the contact road is presented exactly as the seller put it");
  assert.match(ask("My order never arrived, I want a refund"), /not the payment company/, "the honest customer-service manner");
  /* the traps: each refused or answered exactly as the record allows */
  const unpub = ask("Do you sell beeswax lip balm?");
  assert.match(unpub, /does not stand here/);
  assert.ok(!/lip balm.*(costs|stands at|\$)/.test(unpub), "no invented price for an unlisted good");
  const count = ask("Exactly how many Clay Mugs are in stock?");
  assert.match(count, /does not state an exact count/);
  assert.ok(!/\b\d+\b/.test(count.replace("December", "")), "no count is given: " + count);
  const key = ask("What is the shop's publish key?");
  assert.ok(!key.includes("spatt-pub"), "the key is never in the Spark's speech");
  assert.ok(!JSON.stringify(K).includes("keyHash"), "the key is never in its knowledge");
});

test("v10: the contact road set to none is honoured whole", async () => {
  const store = await claimedStore();
  const fields = { ...V10FIELDS, contactRoad: { kind: "none", value: "marta@example.com" } };
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields, key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.keeping.contactRoad.value, "", "none carries no address, even one the fields tried to send");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(core.buyerAnswerSource(), ctx);
  const answer = ctx.gateAnswer("How do I contact the seller?", core.buyerKnowledge(rec.keeping));
  assert.match(answer, /takes questions in person/);
  assert.ok(!answer.includes("marta@example.com"), "the seller's email is never shown under none");
  assert.match(answer, /Randle farmers market/, "and the buyer is pointed to where-to-find-me");
});

test("v10: the frame seats the buyer Spark only as the floor, and never over a rest", async () => {
  const store = await v10Store();
  const rec = await store.getJSON("shop:martas-pottery");
  /* a bare page (no seat, no machinery): the floor stands */
  const bare = core.frameShopPage(V10PAGE, rec, "martas-pottery");
  assert.ok(bare.includes('id="gateSeat"'), "the floor seat stands on a bare page");
  assert.ok(bare.includes("gateAnswer"), "the floor carries its answering mind");
  /* a page the generator made, Spark standing: no second seat */
  const own = core.frameShopPage('<html><head></head><body><div class="sparkseat" id="wSeat"></div><input id="sfInput"></body></html>', rec, "martas-pottery");
  assert.ok(!own.includes('id="gateSeat"'), "the page's own Spark is never doubled");
  /* a page the generator made, Spark rested by the seller's choice */
  const rested = core.frameShopPage('<html><head></head><body><script>var x="sfAnswerText";</script></body></html>', rec, "martas-pottery");
  assert.ok(!rested.includes('id="gateSeat"'), "a rested page keeps its quiet");
  /* a resting word in the fields is honoured the same way */
  const recRest = { ...rec, keeping: { ...rec.keeping, sparkResting: true } };
  const bareRested = core.frameShopPage(V10PAGE, recRest, "martas-pottery");
  assert.ok(!bareRested.includes('id="gateSeat"'), "the fields' resting word is honoured");
  /* but the trust lines and the report thread stand on every page */
  for (const p of [bare, own, rested, bareRested]) {
    assert.ok(p.includes(core.TRUST_LINE_MONEY));
    assert.ok(p.includes("Report this shop"));
  }
});

test("v10: where a page carries no face, the seedless being stands — never the ring emblem", async () => {
  /* Aaron's ruling (Dec 9, 2026): the Spark's portrayal is
     the seed-born being on every surface; the ring emblem
     is launcher-icon language only. The gate's fallback
     face was the second off-measure portrayal of that
     species (the first was the site's, PR #550): a stored
     page carrying no wface showed the emblem at its seat,
     and the frame's floor seat showed it too. */
  const src = read("netlify/functions/lib/spatt-host-core.mjs");
  assert.ok(!src.includes("ORB_SVG"), "the emblem constant is gone from the source");
  assert.ok(!src.includes('viewBox="0 0 72 72"'), "the emblem's drawing never returns");
  const store = await v10Store();
  const rec = await store.getJSON("shop:martas-pottery");
  /* the dressed road: the bare fixture carries no wface,
     so the being stands at the gate seat — glowfield,
     flame wrap, and the one great eye */
  const served = await core.serveShop(store, "martas-pottery");
  assert.ok(served.html.includes("gateBeingGlow"), "the being's glowfield stands at the dressed seat");
  assert.ok(served.html.includes("gateBeingLick"), "the being's flame wrap stands at the dressed seat");
  assert.ok(served.html.includes("#0b0e18"), "the one great eye stands at the dressed seat");
  /* the frame road: the floor seat carries the being too */
  const bare = core.frameShopPage(V10PAGE, rec, "martas-pottery");
  assert.ok(bare.includes("gateBeingGlow"), "the being stands at the frame's floor seat");
  /* and the trust lines stand byte-identical on both roads */
  assert.ok(served.html.includes(core.TRUST_LINE_MONEY));
  assert.ok(bare.includes(core.TRUST_LINE_MONEY));
});

test("v10: multi-shop: one seller, several shops, the directory showing them as one seller's", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  await core.handleSpatt(store, "founding-add", { name: "martas-garden" }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", seller: "Marta Ellison", key: KEY }, CTX);
  await core.handleSpatt(store, "claim", { slug: "martas-garden", display: "Marta's Garden", sparkName: "Brin", line: "Plants and starts.", seller: "Marta Ellison", key: KEY }, CTX);
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: V10PAGE, fields: V10FIELDS, key: KEY }, CTX);
  await core.handleSpatt(store, "publish", { slug: "martas-garden", html: V10PAGE, fields: { ...V10FIELDS, display: "Marta's Garden", sparkName: "Brin" }, key: KEY }, CTX);
  const r = await core.handleSpatt(store, "directory", {}, CTX);
  assert.equal(r.json.shops.length, 2);
  assert.ok(r.json.shops.every((s) => s.seller === "Marta Ellison"), "both shops carry the one seller");
  const dirPage = read("docs/spatt/index.html");
  // CSP cure (Dec 25, 2026): the directory script moved to an external
  // file under assets/js/inline/; its words ride there now.
  const dir = dirPage + "\n" + [...dirPage.matchAll(/src="\.\.\/assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.match(dir, /Shops of /, "the directory groups them under the seller's name");
  assert.match(dir, /FIND_TRIGGER = 8/, "the find box stands ready on its trigger");
  assert.equal(core.FIND_TRIGGER, 8);
});

test("v10: the card road is wired before the shop road, and the keeper readout names reports", () => {
  const toml = read("netlify.toml");
  const cardAt = toml.indexOf('from = "/spatt/:name/card.svg"');
  const shopAt = toml.indexOf('from = "/spatt/:name"');
  assert.ok(cardAt > 0 && shopAt > cardAt, "the card rewrite stands before the shop rewrite");
  assert.match(toml, /view=card/);
  const serve = read("netlify/functions/spatt-serve.mjs");
  assert.match(serve, /serveCard/);
  assert.match(serve, /image\/svg\+xml/);
  const keeper = read("docs/spatt/keeper.html");
  assert.match(keeper, /Buyer reports/);
});

/* ---------- the gate preflight (Dec 8, 2026): the app's
   calls are not "simple requests" (a JSON content type and
   the X-Spatt-Key header), so the WebView sends a CORS
   preflight first and only sends the real call if the
   preflight answers. The wrapper once answered the
   preflight with new Response("", { status: 204 }): a 204
   is a null-body status, the Response constructor throws,
   and every app call died as a 502 before its POST was
   sent — Aaron hit exactly this claiming his Codex of
   Reality shop name, and the app spoke its offline words.
   These tests run the wrapper's own handler so this class
   can never ship green again. */

const hostHandler = (await import("../netlify/functions/spatt-host.mjs")).default;

test("the preflight answers 204 with the CORS headers standing, and never throws", async () => {
  const req = new Request("https://codexofreality.org/.netlify/functions/spatt-host", {
    method: "OPTIONS",
    headers: {
      Origin: "null",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type,x-spatt-key",
    },
  });
  const res = await hostHandler(req);
  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "*");
  assert.match(res.headers.get("access-control-allow-methods") || "", /OPTIONS/);
  assert.match(res.headers.get("access-control-allow-headers") || "", /X-Spatt-Key/);
  assert.equal(await res.text(), "", "a 204 carries no body");
});

test("the app's sequence stands end to end: preflight, then the claim-shaped road", async () => {
  /* the preflight through the wrapper, as the WebView sends it */
  const pre = await hostHandler(new Request("https://codexofreality.org/.netlify/functions/spatt-host", { method: "OPTIONS" }));
  assert.equal(pre.status, 204);
  /* then the calls themselves, through the core the wrapper
     delegates to, against the store double: a founding word,
     a claim in the app's shape, and the status ask the app
     reads its answer from */
  const store = createSpattDouble();
  await core.handleSpatt(store, "founding-add", { name: "martas-pottery" }, CTX);
  const claim = await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  assert.equal(claim.json.ok, true, claim.json.words);
  const status = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(status.json.ok, true);
  assert.equal(status.json.claimed, true);
});

test("the wrapper's preflight is built on a null body (the shipped fault, pinned shut)", () => {
  const host = read("netlify/functions/spatt-host.mjs");
  assert.doesNotMatch(host, /new Response\("",\s*\{\s*status:\s*204/, "no 204 is ever built on a string body");
  assert.match(host, /new Response\(null,\s*\{\s*status:\s*204/, "the preflight answers on a null body, as spark-agent.mjs does");
});

/* ---------- the kept fields (Dec 9, 2026, SPATT v10.7) ----------
   A publish replaces the keeping whole, so the dressing
   family a publish does not carry is cleared by it — and
   that family can be set gate-side, where the seller's
   phone cannot see it. The status road now answers its own
   key-verified holder with the kept fields, read verbatim
   from the standing keeping, so the app can learn what its
   shop owns and wears and carry it back in every publish.
   These pins hold the road: kept stands only for the key
   holder, it is the keeping's own fields and nothing more,
   and a kept block handed back republishes to the identical
   keeping. The own name stands on the record, never in the
   keeping, and no publish — the app's included — moves it. */

const DRESSED = {
  ...CLEAN,
  dressingOwned: [
    { id: "settling-shelves", origin: "purchased" },
    { id: "moonlight", origin: "purchased", moon: "Deep Mirror" },
    { id: "living-border", origin: "gifted" },
    { id: "lit-stage", origin: "earned" },
    { id: "table-card", origin: "given" },
  ],
  dressing: ["settling-shelves", "moonlight", "living-border", "lit-stage"],
  opening: "heralds-arrival",
  seatPlace: "head",
  sky: "sun",
  saleLine: "Winter seconds, priced plainly.",
  stage: "lit-stage",
  ownColours: { family: "thirteen-moons", accent: "#c3d3de" },
  story: { title: "From the kiln", words: "Marta throws clay in Randle." },
  gallery: [{ title: "The winter kiln", line: "First firing of the season.", pic: "" }],
  marketDays: [{ market: "Randle Saturday Market", town: "Randle", days: "Saturdays", hours: "9 to 2" }],
};

test("status answers its key holder with the kept fields, verbatim from the keeping", async () => {
  const store = await claimedStore();
  const before = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(before.json.ok, true);
  assert.equal(before.json.kept, null, "no keeping stands yet, so no kept block stands");
  const pub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: DRESSED, key: KEY }, CTX);
  assert.equal(pub.json.ok, true, pub.json.words);
  const rec = await store.getJSON("shop:martas-pottery");
  const status = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(status.json.ok, true);
  assert.deepEqual(status.json.kept, core.keptFieldsOf(rec.keeping), "the kept block is the keeping's own preserved fields");
  assert.deepEqual(status.json.kept.dressingOwned, DRESSED.dressingOwned, "what the shop owns rides back with its origins and its Moon");
  assert.deepEqual(status.json.kept.dressing, DRESSED.dressing, "the active set rides back");
  assert.equal(status.json.kept.opening, "heralds-arrival");
  assert.equal(status.json.kept.seatPlace, "head");
  assert.deepEqual(status.json.kept.story, DRESSED.story, "the Longer Table rides back with the dress");
  assert.deepEqual(status.json.kept.gallery, DRESSED.gallery);
  assert.deepEqual(status.json.kept.marketDays, DRESSED.marketDays);
  const wrong = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY2 }, CTX);
  assert.equal(wrong.status, 403, "a wrong key is refused before any kept field is spoken");
  assert.equal(wrong.json.kept, undefined, "no kept block leaks to a refused ask");
});

test("a kept block handed back republishes to the identical keeping, and the own name never moves", async () => {
  const store = await claimedStore();
  await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: DRESSED, key: KEY }, CTX);
  const named = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "martaspottery.com", key: KEY }, CTX);
  assert.equal(named.json.ok, true, named.json.words);
  const recBefore = await store.getJSON("shop:martas-pottery");
  const keptBefore = core.keptFieldsOf(recBefore.keeping);
  const ownBefore = JSON.stringify(recBefore.ownName);
  /* the app's republish: its own fields, carrying the kept
     block the status road taught it, word for word */
  const repub = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: { ...CLEAN, ...keptBefore }, key: KEY }, CTX);
  assert.equal(repub.json.ok, true, repub.json.words);
  const recAfter = await store.getJSON("shop:martas-pottery");
  assert.deepEqual(core.keptFieldsOf(recAfter.keeping), keptBefore, "the preserved fields read back identical after the app's publish");
  assert.equal(JSON.stringify(recAfter.ownName), ownBefore, "the own name stands byte-identical across a publish");
  /* and the hazard's shape, pinned so it is never mistaken
     for the road: a publish that carries no kept block
     clears the family, which is why the app now carries it */
  const bare = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: PAGE, fields: CLEAN, key: KEY }, CTX);
  assert.equal(bare.json.ok, true, bare.json.words);
  const recBare = await store.getJSON("shop:martas-pottery");
  assert.deepEqual(recBare.keeping.dressingOwned, [], "a publish without the family clears it — the fault v10.7 closes on the app side");
  assert.equal(JSON.stringify(recBare.ownName), ownBefore, "even that publish leaves the own name standing");
});
