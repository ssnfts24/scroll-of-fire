"use strict";
/*
 * The own-name build, stage one (Dec 9, 2026): a shop
 * brings its own domain name — written down by its
 * keeper, verified by the gate's own DNS check, and
 * answered by the serve road only once verified — and
 * the Longer Table stands: the seller's story, gallery,
 * and market days at their own paths, in the same dress,
 * under the same trust lines. The Month's Telling is
 * composed from what the gate truly holds, and the
 * Quiet Roof stands on the bench as a proposal only.
 * Prices are nowhere in this file: they are Aaron's to
 * set, and nothing here charges anyone.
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
const AT = "2026-12-09T12:00:00.000Z";
const CTX = { houseKeyOk: true, at: AT };

const APPPAGE = `<!doctype html><html><head><title>Marta's Pottery</title></head><body><main>
<h1 class="shopname">Marta's Pottery</h1>
<p class="greetline">Clay goods, made by hand.</p>
<div id="stage"><div class="wcard on" data-i="0"><div class="tcard"><h3>Clay Mug</h3><p class="price">$25.00</p></div></div></div>
<div class="sellerblock"><div class="sname">Marta's Pottery</div><p>Find Marta at the Saturday market.</p></div>
</main></body></html>`;

const FIELDS = {
  display: "Marta's Pottery",
  greeting: "Clay goods, made by hand.",
  sparkName: "Fael",
  line: "Clay goods, made by hand in a small studio.",
  seller: "Marta Ellison",
  wardrobe: "the-gate",
  contactRoad: { kind: "email", value: "marta@example.com" },
  goods: [{ name: "Clay Mug", line: "Hand thrown, glazed in ash.", price: "$25.00" }],
};

const TABLE_FIELDS = {
  ...FIELDS,
  story: { title: "How the pottery began", words: "Marta learned clay at her grandmother's table.\n\nThe studio came later, one wheel at a time." },
  gallery: [{ title: "The Ash Bowl", line: "Glazed in wood ash, fired in October.", pic: "data:image/png;base64,iVBORw0KGgo=" }],
  marketDays: [{ market: "Randle Farmers Market", town: "Randle", days: "Saturdays", hours: "9 to 2" }],
};

async function standingStore(fields = FIELDS, slug = "martas-pottery", key = KEY) {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug, display: fields.display, sparkName: fields.sparkName, line: fields.line, key }, CTX);
  const r = await core.handleSpatt(store, "publish", { slug, html: APPPAGE, fields, key }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  return store;
}
/* a resolver double: the one name points by CNAME, one
   by its addresses, everything else answers nothing */
const DOOR_A = ["203.0.113.7"];
const resolver = async (name, type) => {
  if (type === "CNAME" && name === "www.mariasbakery.com") return ["codexofreality.org."];
  if (type === "A" && name === "codexofreality.org") return DOOR_A;
  if (type === "A" && name === "mariasbakery.com") return DOOR_A;
  return [];
};
const ctxDns = { ...CTX, resolveName: resolver };
const footOf = (h) => h.slice(h.indexOf('<div id="gateFrame"'), h.indexOf("<script>", h.indexOf('<div id="gateFrame"')));

test("ownname: a name is written down by its keeper, with the exact records to set", async () => {
  const store = await standingStore();
  const r = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  assert.equal(r.json.ok, true, r.json.words);
  assert.equal(r.json.code, "named");
  assert.deepEqual(r.json.records, [{ type: "CNAME", host: "www", name: "www.mariasbakery.com", value: "codexofreality.org" }], "a www name points by one CNAME at the house's door");
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.ownName.name, "www.mariasbakery.com");
  assert.equal(rec.ownName.state, "named");
  assert.equal((await store.getJSON("hostnames"))["www.mariasbakery.com"], "martas-pottery", "the map carries the name");
  const apex = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "mariasbakery.com", key: KEY }, CTX);
  assert.deepEqual(apex.json.records.map((x) => x.type), ["ALIAS", "CNAME"], "a bare name is told the ALIAS road and its www CNAME");
  const pasted = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "https://www.mariasbakery.com/", key: KEY }, CTX);
  assert.equal(pasted.json.ok, true, "a pasted address reads as the name it carries");
});

test("ownname: the screen refuses house names, bad shapes, screened words, and another shop's name", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "claim", { slug: "other-shop", display: "Other Shop", sparkName: "Fael", line: "Other goods.", key: KEY2 }, CTX);
  await core.handleSpatt(store, "publish", { slug: "other-shop", html: APPPAGE, fields: FIELDS, key: KEY2 }, CTX);
  const house = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "codexofreality.org", key: KEY }, CTX);
  assert.equal(house.json.code, "house");
  const sub = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "martas.codexofreality.org", key: KEY }, CTX);
  assert.equal(sub.json.code, "house", "a name under the house's own is the house's to give");
  const shape = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "not a domain", key: KEY }, CTX);
  assert.equal(shape.json.code, "shape");
  const bad = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "methamphetamine.example.com", key: KEY }, CTX);
  assert.equal(bad.json.ok, false, "the prohibited words are read over a domain as over a shop name");
  await core.handleSpatt(store, "name-set", { slug: "other-shop", domain: "www.mariasbakery.com", key: KEY2 }, CTX);
  const taken = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  assert.equal(taken.json.code, "taken", "one name stands over one door only");
  const wrongKey = await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.other.com", key: KEY2 }, CTX);
  assert.equal(wrongKey.status, 403, "another shop's key writes nothing");
});

test("ownname: the gate's own check proves the pointing — by CNAME, by address, and not before", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  const checked = await core.handleSpatt(store, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  assert.equal(checked.json.code, "pointing");
  assert.equal((await store.getJSON("shop:martas-pottery")).ownName.state, "pointing");
  const log = await store.getJSON("log");
  assert.ok(log.some((e) => e.kind === "name-pointing"), "the pointing stands in the governor's log");

  const apex = await standingStore();
  await core.handleSpatt(apex, "name-set", { slug: "martas-pottery", domain: "mariasbakery.com", key: KEY }, CTX);
  const apexChecked = await core.handleSpatt(apex, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  assert.equal(apexChecked.json.code, "pointing", "a bare name pointing by its addresses proves too");

  const waiting = await standingStore();
  await core.handleSpatt(waiting, "name-set", { slug: "martas-pottery", domain: "www.notyet.com", key: KEY }, CTX);
  const w = await core.handleSpatt(waiting, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  assert.equal(w.json.code, "waiting", "a name that does not point is never guessed true");
  assert.equal((await waiting.getJSON("shop:martas-pottery")).ownName.state, "named");
  assert.ok(Array.isArray(w.json.records) && w.json.records.length, "the waiting words carry the records again");

  const noRoad = await core.handleSpatt(waiting, "name-check", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(noRoad.status, 503, "with no resolver standing, the check says so and changes nothing");
});

test("ownname: a pointing that breaks falls back, in the open, and a cleared name frees its map", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  await core.handleSpatt(store, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  const broken = await core.handleSpatt(store, "name-check", { slug: "martas-pottery", key: KEY }, { ...CTX, resolveName: async () => [] });
  assert.equal(broken.json.code, "unpointed");
  assert.equal((await store.getJSON("shop:martas-pottery")).ownName.state, "named", "the state falls back honestly, never smoothed");
  const cleared = await core.handleSpatt(store, "name-clear", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(cleared.json.ok, true);
  assert.equal((await store.getJSON("shop:martas-pottery")).ownName, null);
  assert.equal((await store.getJSON("hostnames"))["www.mariasbakery.com"], undefined, "the map frees the name");
});

test("ownname: a republish never clears the name — it lives on the record, not the keeping", async () => {
  const store = await standingStore();
  await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  await core.handleSpatt(store, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  const r = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: APPPAGE, fields: FIELDS, key: KEY }, CTX);
  assert.equal(r.json.ok, true);
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.ownName.name, "www.mariasbakery.com", "the name stands through a republish");
  assert.equal(rec.ownName.state, "pointing");
  const status = await core.handleSpatt(store, "status", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(status.json.ownName.state, "pointing", "the status road tells the name's state");
});

test("ownname: the serve road answers on a verified name — and turns it live on the first true answer", async () => {
  const store = await standingStore(TABLE_FIELDS);
  await core.handleSpatt(store, "name-set", { slug: "martas-pottery", domain: "www.mariasbakery.com", key: KEY }, CTX);
  /* written down is not verified: the host road answers nothing */
  const early = await core.serveShopByHost(store, "www.mariasbakery.com", "/");
  assert.equal(early.status, 404, "an unverified name answers nothing; the house address carries the page");
  assert.equal((await core.serveShop(store, "martas-pottery")).status, 200, "the house address answers all the while");
  await core.handleSpatt(store, "name-check", { slug: "martas-pottery", key: KEY }, ctxDns);
  const front = await core.serveShopByHost(store, "www.mariasbakery.com", "/");
  assert.equal(front.status, 200, "the verified name answers with the shop's page");
  assert.ok(front.html.includes("Marta&#39;s Pottery") || front.html.includes("Marta's Pottery"));
  assert.ok(front.html.includes('href="/story"'), "on its own name, the Longer Table stands at the name's root");
  const rec = await store.getJSON("shop:martas-pottery");
  assert.equal(rec.ownName.state, "live", "the first true answer turns the name live");
  assert.ok(rec.ownName.liveAt, "and the moment is kept");
  const log = await store.getJSON("log");
  assert.ok(log.some((e) => e.kind === "name-live"), "the celebration stands in the log");
  const story = await core.serveShopByHost(store, "www.mariasbakery.com", "/story");
  assert.equal(story.status, 200, "the story answers on the name too");
  const card = await core.serveShopByHost(store, "www.mariasbakery.com", "/card.svg");
  assert.equal(card.status, 200);
  assert.ok(card.svg.includes("<svg"), "the card answers on the name");
  const unknown = await core.serveShopByHost(store, "www.someoneelse.com", "/");
  assert.equal(unknown.status, 404, "a name the map does not hold answers the plain not-found");
  const house = await core.serveShopByHost(store, "codexofreality.org", "/");
  assert.equal(house.status, 404, "the house's own host never reads the map");
  const strange = await core.serveShopByHost(store, "www.mariasbakery.com", "/wp-admin");
  assert.equal(strange.status, 404, "a path the shop does not keep answers nothing on its name");
});

test("longer table: the story, gallery, and market days stand at their paths, in the same dress, under the same trust lines", async () => {
  const store = await standingStore(TABLE_FIELDS);
  const front = await core.serveShop(store, "martas-pottery");
  assert.ok(front.html.includes('href="/spatt/martas-pottery/story"'), "the front links the story");
  assert.ok(front.html.includes('href="/spatt/martas-pottery/gallery"'), "the front links the gallery");
  assert.ok(front.html.includes('href="/spatt/martas-pottery/days"'), "the front links the market days");
  const story = await core.servePageKind(store, "martas-pottery", "story");
  assert.equal(story.status, 200);
  assert.ok(story.html.includes("How the pottery began"));
  assert.ok(story.html.includes("Marta learned clay at her grandmother&#39;s table.") || story.html.includes("Marta learned clay"), "the seller's own words stand");
  const gallery = await core.servePageKind(store, "martas-pottery", "gallery");
  assert.equal(gallery.status, 200);
  assert.ok(gallery.html.includes("The Ash Bowl"));
  assert.ok(gallery.html.includes("data:image/png;base64,iVBORw0KGgo="), "the piece's own picture stands");
  const days = await core.servePageKind(store, "martas-pottery", "days");
  assert.equal(days.status, 200);
  assert.ok(days.html.includes("Randle Farmers Market"));
  assert.ok(days.html.includes("Next"), "the next market stands first, named");
  for (const page of [story, gallery, days]) {
    assert.equal(footOf(page.html), footOf(front.html), "the house foot — trust lines and report road — is byte-identical on every page kind");
  }
});

test("longer table: a kind the record does not hold is a plain not-found, and the front wears no roads it has not got", async () => {
  const store = await standingStore(FIELDS);
  for (const kind of ["story", "gallery", "days"]) {
    assert.equal((await core.servePageKind(store, "martas-pottery", kind)).status, 404, kind + " is not held, so it is not found");
  }
  const front = await core.serveShop(store, "martas-pottery");
  assert.ok(!front.html.includes('<nav class="gate-pages">'), "no page roads stand on a front that holds none (the shared stylesheet names the classes on every page; the nav is the honest place to look)");
  assert.equal((await core.servePageKind(store, "martas-pottery", "wp-admin")).status, 404, "an unknown kind is refused at the reader");
});

test("longer table: the page screen reads the new surfaces — a held word in the story holds the publish", async () => {
  const store = createSpattDouble();
  await core.handleSpatt(store, "claim", { slug: "martas-pottery", display: "Marta's Pottery", sparkName: "Fael", line: "Clay goods.", key: KEY }, CTX);
  const held = await core.handleSpatt(store, "publish", { slug: "martas-pottery", html: APPPAGE, fields: { ...TABLE_FIELDS, story: { title: "Our story", words: "We sell methamphetamine on Fridays." } }, key: KEY }, CTX);
  assert.equal(held.json.ok, false);
  assert.equal(held.json.code, "held", "the story is screened like every other line on the page");
});

test("longer table: the gallery's picture fence — only a data image the phone composed can stand", async () => {
  const k = core.normalizeFields({ gallery: [
    { title: "A road picture", line: "x", pic: "https://example.com/pic.jpg" },
    { title: "A composed picture", line: "y", pic: "data:image/jpeg;base64,/9j/4AAQ" },
    { title: "Words only", line: "z" },
  ] });
  assert.equal(k.gallery[0].pic, "", "a picture addressed elsewhere never stands");
  assert.ok(k.gallery[1].pic.startsWith("data:image/jpeg"), "the phone's own composed picture stands");
  assert.equal(k.gallery[2].pic, "");
});

test("longer table: the bench stands every kind with samples, and the record is untouched", async () => {
  const store = await standingStore(FIELDS);
  const before = JSON.stringify(await store.getJSON("shop:martas-pottery"));
  for (const kind of ["story", "gallery", "days"]) {
    const page = await core.servePageKind(store, "martas-pottery", kind, { showcase: true });
    assert.equal(page.status, 200, kind + " stands on the bench");
    assert.ok(page.html.includes("A test page"), "the bench's pages name themselves test pages");
  }
  const story = await core.servePageKind(store, "martas-pottery", "story", { showcase: true });
  assert.ok(story.html.includes("A sample story"), "the sample stands where the record holds none");
  assert.equal(JSON.stringify(await store.getJSON("shop:martas-pottery")), before, "the record is untouched by the bench");
});

test("own colours: a pairing drawn from the seller's own picture governs the page — inside the roster's law", async () => {
  const drawn = await standingStore({ ...FIELDS, wardrobe: "the-gate", ownColours: { family: "hearth", accent: "#e07840" } });
  const rec = await drawn.getJSON("shop:martas-pottery");
  assert.deepEqual(rec.keeping.ownColours, { family: "hearth", accent: "#e07840" }, "the drawn pairing stands in the record with its origin");
  assert.equal(rec.keeping.wardrobe, "hearth", "the drawn family governs the keeping");
  const page = await core.serveShop(drawn, "martas-pottery");
  assert.ok(page.html.includes("#e07840"), "the drawn accent stands on the page");
  const stray = core.normalizeFields({ ownColours: { family: "hearth", accent: "#123456" } });
  assert.equal(stray.ownColours, null, "an accent outside the family's proven set is not read, drawn or not");
  const noFam = core.normalizeFields({ ownColours: { family: "not-a-family", accent: "#e07840" } });
  assert.equal(noFam.ownColours, null, "a family the roster does not hold is not read");
});

test("the telling: composed from what the gate truly holds — visits counted plainly, no sale claimed, no question kept", async () => {
  const store = await standingStore(TABLE_FIELDS);
  const before = await core.handleSpatt(store, "telling", { slug: "martas-pottery", key: KEY }, CTX);
  assert.equal(before.json.ok, true);
  assert.ok(before.json.words.includes("No visits stand counted yet"), "before the counter counts, the telling says so");
  await core.serveShop(store, "martas-pottery");
  await core.serveShop(store, "martas-pottery");
  await core.serveShop(store, "martas-pottery", { showcase: true });
  const visits = await store.getJSON("visits:martas-pottery");
  assert.equal(visits.total, 2, "two plain serves counted; the bench's eye is not a visit");
  const after = await core.handleSpatt(store, "telling", { slug: "martas-pottery", key: KEY }, CTX);
  assert.ok(after.json.words.includes("visited 2 times"), "the telling speaks the counter's number");
  assert.ok(after.json.words.includes("keeps no record of what visitors ask"), "the questions line stands: that keeping is off");
  assert.ok(after.json.words.includes("claims no sale"), "the telling never claims a sale the house cannot see");
  assert.ok(!/sold|revenue|earned/i.test(after.json.words.replace("What sold stands in your own book, in the app.", "")), "no sales figure is invented anywhere in the telling");
  const wrongKey = await core.handleSpatt(store, "telling", { slug: "martas-pottery", key: KEY2 }, CTX);
  assert.equal(wrongKey.status, 403, "the telling answers only to the shop's own keeper");
});

test("the telling on the bench: the showcase carries the sample, composed from the shop's own record and log", async () => {
  const store = await standingStore(TABLE_FIELDS);
  const shown = await core.serveShop(store, "martas-pottery", { showcase: true });
  assert.ok(shown.html.includes("The Month&rsquo;s Telling"), "the sample block stands on the bench");
  assert.ok(shown.html.includes("A sample of the keeper&rsquo;s report"), "and names itself a sample");
  assert.ok(shown.html.includes("good stands on your table"), "composed from this shop's own record");
  const plain = await core.serveShop(store, "martas-pottery");
  assert.ok(!plain.html.includes('<section class="gate-telling">'), "no live page carries the sample (the shared stylesheet names the class everywhere; the section is the honest place to look)");
});

test("the quiet roof: a proposal on the bench only — the trust lines word for word, the report road whole, the mark set small", async () => {
  const store = await standingStore(TABLE_FIELDS);
  const plain = await core.serveShop(store, "martas-pottery");
  const shown = await core.serveShop(store, "martas-pottery", { showcase: true });
  const trustOf = (h) => h.slice(h.indexOf("You pay the seller directly"), h.indexOf("Report this shop"));
  assert.equal(trustOf(shown.html), trustOf(plain.html), "the trust lines stand byte-identical under the quiet roof");
  assert.ok(shown.html.includes('id="gateReportForm"'), "the report road stands whole on the bench");
  assert.ok(plain.html.includes("Standing under the Codex roof"), "the plain foot wears the roof line as it stands tonight");
  assert.ok(!footOf(shown.html).includes("Standing under the Codex roof &middot;"), "on the bench, the roof line gives way");
  assert.ok(shown.html.includes("A hosted shop, standing under the Codex roof."), "the house's name stands small at the foot");
  assert.ok(shown.html.includes("the Quiet Roof"), "the proposal names itself, for Aaron's word");
  /* and no record field can switch it: a keeping that
     claims a quiet roof changes nothing on a live page */
  const claimed = await standingStore({ ...TABLE_FIELDS, quietRoof: true });
  const live = await core.serveShop(claimed, "martas-pottery");
  assert.ok(footOf(live.html).includes("Standing under the Codex roof &middot;"), "a record's claim switches nothing live");
});

test("ownname: the roads are wired — the serve function reads the host, the gate function wires the resolver, the kinds have their rewrites", () => {
  const serve = read("netlify/functions/spatt-serve.mjs");
  assert.match(serve, /serveShopByHost/, "spatt-serve answers on a seller's own name through the core's host road");
  assert.match(serve, /servePageKind/, "spatt-serve stands the Longer Table's pages");
  const host = read("netlify/functions/spatt-host.mjs");
  assert.match(host, /resolveName/, "spatt-host wires the platform's resolver into the gate");
  assert.match(host, /node:dns\/promises/, "the resolver is the platform's own DNS");
  const toml = read("netlify.toml");
  for (const kind of ["story", "gallery", "days"]) {
    assert.ok(toml.includes('from = "/spatt/:name/' + kind + '"'), "the " + kind + " rewrite stands");
  }
  const reader = core.serveNameFromUrl("https://codexofreality.org/spatt/martas-pottery/story");
  assert.equal(reader.slug, "martas-pottery");
  assert.equal(reader.kind, "story", "the one reader reads a page kind from its path");
  assert.equal(core.NAME_TARGET, "codexofreality.org", "the pointing target is the house's own door, named once");
});
