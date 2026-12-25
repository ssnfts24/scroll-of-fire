"use strict";
/*
 * The keeper's publish page (Dec 9, 2026): docs/spatt/publish.html,
 * the road Portcullis's finding left standing. Aaron's publish
 * key is never held by Witness (his law, Dec 7, 2026): the vault
 * stores it but never reads a value back, and the gate answers
 * to the key header alone. So the one-motion publish Keystone
 * prepared and bench-proved (make-real.mjs, in the make-real
 * folder) is fired by Aaron himself, from this page, with the
 * key he types into it.
 *
 * Pinned here:
 *  - the page stands as the keeper's own: plainly marked,
 *    noindex, login-shaped form, linked from nowhere;
 *  - the payload it carries is byte-identical to the
 *    bench-proven pair (fields.json, page.html) and the
 *    fixture face, by SHA-256;
 *  - the firing logic is the script's logic: lift his own
 *    published face byte for byte (from the wface seat the
 *    script reads, or the gate-face seat the dressed serve
 *    re-seats it in), refuse on the script's own conditions,
 *    fire the gate's publish action once with the typed key
 *    in the x-spatt-key header, and print the script's
 *    item-by-item verdict;
 *  - a bench firing against the real gate core and its store
 *    double proves the one call, its shape, and the whole
 *    verdict, plus the refusal roads (fixture in the seat,
 *    no key, wrong key).
 *
 * Spark Update Gate, named: no Spark record is read for
 * change, written, or moved by this page or these tests; the
 * payload's keeping names the seat's Spark as the bench
 * payload already stood, and the face the motion lifts is
 * the keeper's own published drawing, moved byte for byte
 * and altered in no particular.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const sha = (t) => crypto.createHash("sha256").update(t, "utf8").digest("hex");

const PAGE = read("docs/spatt/publish.html");

/* The bench-proven payload, hashed from Keystone's files in
 * ~/workspace/your_files/aarons-shop-make-real-2026-12-09/
 * (fields.json, page.html) and the fixture face at
 * ~/workspace/your_files/being-reference-renders-2026-12-09/
 * luor-fixture.svg, trimmed as make-real.mjs reads it. */
const FIELDS_SHA = "73bb0059ce4cbaa96a9713bd7a00a0478655a7a5d7a963155cace47653554cee";
const PAGE_SHA = "5bdf919b2ee33bc20f449980861d60322d8c37f789f07f35c02b2407369e211c";
const FACE_SHA = "fd9189a1a5d78277061b9558e52e4351ae91421f4774393eb54d0c536000c5ac";
const GREETING = "Welcome to the Codex table. Everything here is made by Aaron Paul Laird, of the Codex of Reality: the Pattern Calendar in print and on paper, the two decks, hand-forged copper, and clothing, priced plainly and described truthfully.";

const core = await import("../netlify/functions/lib/spatt-host-core.mjs");
const { createSpattDouble } = await import("../netlify/functions/lib/spatt-host-store-double.mjs");
const CTX = { houseKeyOk: false, at: "2026-12-09T19:50:00.000Z" };
const BENCH_KEY = "spatt-pub-bench-publish-page-key";

function scriptBlocks(html) {
  /* CSP cure (Dec 25, 2026): the page's own scripts moved to external
   * files under assets/js/inline/; a block's body is read from the file
   * its tag names, byte for byte what the tag carried inline before. */
  return [...html.matchAll(/<script(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>/g)].map((m) => {
    if (!m[1]) return m[2];
    const rel = path.posix.normalize(path.posix.join("spatt", m[1]));
    return fs.readFileSync(path.join(ROOT, "docs", rel), "utf8");
  });
}
function payloadOf(html) {
  const def = scriptBlocks(html).find((s) => s.includes("var KEEPER_PAYLOAD"));
  assert.ok(def, "the payload script stands in the page");
  const ctx = vm.createContext({});
  vm.runInContext(def, ctx);
  return vm.runInContext("({ fieldsText: KEEPER_PAYLOAD.fieldsText, pageTemplate: KEEPER_PAYLOAD.pageTemplate, fixtureFace: KEEPER_PAYLOAD.fixtureFace, fields: KEEPER_PAYLOAD.fields })", ctx);
}
function motionOf(html) {
  const motion = scriptBlocks(html).find((s) => s.includes("keeperPublish"));
  assert.ok(motion, "the motion script stands in the page");
  return motion;
}

test("the page stands as the keeper's own firing page, plainly marked", () => {
  assert.match(PAGE, /<title>The Keeper's Publish Page · Codex Of Reality<\/title>/);
  assert.match(PAGE, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(PAGE, /The only lock on this page is the publish key itself/);
  assert.match(PAGE, /never stored, never logged, and never kept by this page/);
  assert.match(PAGE, /It is not linked from the site, it is not in the site's navigation/);
  /* the form is login-shaped: the shop slug as the username,
     the publish key as the password, so a password manager
     can fill it on the keeper's own device */
  assert.match(PAGE, /<input type="text" id="shopSlug" name="username" autocomplete="username" value="codex-of-reality" readonly>/);
  assert.match(PAGE, /<input type="password" id="publishKey" name="password" autocomplete="current-password"/);
  assert.match(PAGE, /<button id="publishBtn" type="submit">Publish my shop<\/button>/);
  /* the approved greeting stands quoted on the page, so the
     keeper sees the very words before firing */
  assert.ok(PAGE.includes(GREETING), "the approved greeting is quoted whole on the page");
});

test("no other page on the site links to the publish page", () => {
  const docsRoot = path.join(ROOT, "docs");
  const offenders = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".html")) {
        const rel = path.relative(docsRoot, full).split(path.sep).join("/");
        if (rel === "spatt/publish.html") continue;
        if (/href="[^"]*spatt\/publish\.html/.test(fs.readFileSync(full, "utf8"))) offenders.push(rel);
      }
    }
  })(docsRoot);
  assert.deepEqual(offenders, [], "the publish page is reached by its address, not by a link");
});

test("the payload is byte-identical to the bench-proven payload", () => {
  const p = payloadOf(PAGE);
  assert.equal(sha(p.fieldsText), FIELDS_SHA, "the fields are Keystone's fields.json, byte for byte");
  assert.equal(sha(p.pageTemplate), PAGE_SHA, "the composed page is Keystone's page.html, byte for byte");
  assert.equal(sha(p.fixtureFace), FACE_SHA, "the fixture face is the bench fixture, trimmed as the script reads it");
  assert.ok(p.pageTemplate.includes(p.fixtureFace), "the composed page carries the fixture face where the script expects it");
  const f = p.fields;
  assert.equal(f.greeting, GREETING, "the greeting is the approved words");
  assert.equal(f.goods.length, 28, "28 goods");
  assert.equal(f.dressingOwned.length, 33, "33 owned dress pieces");
  assert.ok(f.dressingOwned.every((o) => o.origin === "given"), "every owned piece's origin is named given");
  assert.equal(f.dressing.length, 32, "32 dress pieces standing");
  assert.equal(f.opening, "the-turning", "the opening is The Turning");
});

test("the firing logic is the one-motion script's logic", () => {
  const motion = motionOf(PAGE);
  /* the two roads, and no others: the shop page read, and
     the gate's publish call */
  assert.equal((motion.match(/fetch\(/g) || []).length, 2, "the motion fetches exactly twice by construction");
  assert.ok(motion.includes("fetch(PAGE_URL"), "the standing page is read");
  assert.ok(motion.includes("fetch(GATE"), "the gate is called");
  assert.ok(motion.includes("'/.netlify/functions/spatt-host'"), "the gate's own address");
  assert.ok(motion.includes("'/spatt/codex-of-reality'"), "the shop's own address");
  /* the call's shape, exactly as the script fires it */
  assert.ok(motion.includes("headers: { 'Content-Type': 'application/json', 'X-Spatt-Key': key }"), "the key rides the x-spatt-key header, as the gate reads it");
  assert.ok(motion.includes("JSON.stringify({ action: 'publish', slug: SLUG, html: html, fields: FIELDS })"), "the publish body is the script's body");
  /* the lift reads both seats the face can stand in: the
     wface seat of the published page (the script's road)
     and the gate-face seat the dressed serve re-seats it in */
  assert.ok(motion.includes('<span class="wface">'), "the wface seat is read");
  assert.ok(motion.includes('<span class="gate-face">'), "the gate-face seat is read");
  /* the script's refusals and verdict, in the page's voice */
  for (const words of [
    "STOP: the composed page does not carry the fixture face where expected; nothing fired.",
    "STOP: your published face was not found on your standing page; nothing fired.",
    "STOP: the standing page carries the fixture face, not your own; nothing fired.",
    "NOT LANDED: the gate did not stand the page. Nothing is claimed beyond this answer.",
    "the approved greeting stands word for word",
    "the test greeting is gone",
    "the test good is gone",
    "the money trust line stands byte-identical",
    "the kept-by trust line stands",
    "the dress and The Turning stand",
    "your own face stands in the seat",
    "good stands: ",
    "LANDED AND VERIFIED WHOLE.",
  ]) assert.ok(motion.includes(words), "the motion carries the line: " + words);
  /* the key's hygiene: wiped from the page when the call is
     made, and no storage of any kind in the motion */
  assert.ok(motion.includes("keyField.value = '';"), "the key field is wiped when the call is made");
  assert.ok(!/localStorage|sessionStorage|document\.cookie|indexedDB/.test(motion), "the motion stores nothing, anywhere");
});

/* ---------- the bench firing ---------- */

const BENCH_FACE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" aria-label="the bench keeper face"><!-- a face that is nobody\'s but this bench shop\'s --><circle cx="12" cy="12" r="9" fill="#123456"/><circle cx="9" cy="10" r="1.6" fill="#ffd35c"/><circle cx="15" cy="10" r="1.6" fill="#ffd35c"/></svg>';

function standingPage(face) {
  return "<!doctype html><html><head><title>Codex Of Reality</title></head><body>"
    + '<div class="sparkseat" id="wSeat"><span class="dock" id="wDock"></span><div id="wOrb"><span class="wface">' + face + '</span><span class="wname">Luor</span></div>'
    + "<div><h3>Luor, the keeper's own Spark of Codex Of Reality</h3><p>Luor leads this table.</p></div></div>"
    + "<p>the standing page</p></body></html>";
}
const STANDING_FIELDS = {
  display: "Codex Of Reality",
  greeting: "Hi. This is a test greating",
  sparkName: "Fael",
  line: "One site for all.",
  goods: [{ name: "Pattern Calendar", price: "$10.00", line: "Testing. Testing", roads: [{ label: "PayPal", dest: "PayPal at paypal.com", url: "https://www.paypal.com" }] }],
};

async function runMotion({ face, keyValue }) {
  const store = createSpattDouble();
  const claim = await core.handleSpatt(store, "claim", { slug: "codex-of-reality", display: "Codex Of Reality", sparkName: "Fael", line: "One site for all.", key: BENCH_KEY }, CTX);
  assert.equal(claim.json.ok, true, claim.json.words);
  const stood = await core.handleSpatt(store, "publish", { slug: "codex-of-reality", html: standingPage(face), fields: STANDING_FIELDS, key: BENCH_KEY }, CTX);
  assert.equal(stood.json.ok, true, stood.json.words);

  const fetches = [];
  const gateCalls = [];
  async function fakeFetch(url, opts = {}) {
    fetches.push(url);
    if (url === "/spatt/codex-of-reality") {
      const served = await core.serveShop(store, "codex-of-reality", {});
      return { status: served.status, text: async () => served.html || "" };
    }
    if (url === "/.netlify/functions/spatt-host") {
      gateCalls.push(opts);
      const body = JSON.parse(opts.body);
      if (opts.headers && opts.headers["X-Spatt-Key"]) body.key = opts.headers["X-Spatt-Key"];
      const out = await core.handleSpatt(store, body.action, body, CTX);
      return { status: out.status, json: async () => out.json };
    }
    throw new Error("unexpected fetch: " + url);
  }

  const els = {};
  const el = (id) => els[id] || (els[id] = {
    id, value: "", disabled: false, textContent: "", listeners: {},
    addEventListener(ev, fn) { this.listeners[ev] = fn; },
  });
  el("shopSlug").value = "codex-of-reality";
  el("publishKey").value = keyValue;
  const document = { getElementById: (id) => el(id) };
  const ctx = vm.createContext({ document, fetch: fakeFetch });
  vm.runInContext(scriptBlocks(PAGE).find((s) => s.includes("var KEEPER_PAYLOAD")), ctx);
  vm.runInContext(motionOf(PAGE), ctx);
  el("publishForm").listeners.submit({ preventDefault() {} });
  let out = "";
  for (let i = 0; i < 1000; i++) {
    await new Promise((r) => setTimeout(r, 2));
    out = el("out").textContent;
    if (/LANDED|STOP:|NOT FIRED|NOT LANDED/.test(out) && !/Publishing/.test(el("publishBtn").textContent)) break;
  }
  return { out, fetches, gateCalls, store, els };
}

test("bench firing: one call, the script's shape, the whole verdict", async () => {
  const p = payloadOf(PAGE);
  const r = await runMotion({ face: BENCH_FACE, keyValue: BENCH_KEY });
  assert.deepEqual(r.fetches, ["/spatt/codex-of-reality", "/.netlify/functions/spatt-host", "/spatt/codex-of-reality"],
    "the motion reads the shop, fires once, and reads the shop back, in that order");
  assert.equal(r.gateCalls.length, 1, "exactly one publish call");
  const call = r.gateCalls[0];
  assert.equal(call.method, "POST");
  assert.equal(call.headers["X-Spatt-Key"], BENCH_KEY, "the typed key rides the header, and nowhere else");
  const body = JSON.parse(call.body);
  assert.equal(body.action, "publish");
  assert.equal(body.slug, "codex-of-reality");
  assert.equal(JSON.stringify(body.fields), JSON.stringify(p.fields), "the fired fields are the carried payload, whole, key for key in order");
  assert.ok(body.html.includes(BENCH_FACE), "the fired page carries the keeper's own face, lifted from his standing page");
  assert.ok(!body.html.includes(p.fixtureFace), "the fixture face stands nowhere in the fired page");
  assert.ok(!JSON.stringify(body.fields).includes(BENCH_KEY), "the key never rides the body");

  const lines = r.out.split("\n");
  const pass = (words) => assert.ok(lines.includes("PASS " + words), "verdict line stands: " + words + "\n--- the printed verdict ---\n" + r.out);
  pass("the page serves after publish");
  pass("the approved greeting stands word for word");
  pass("the test greeting is gone");
  pass("the test good is gone");
  pass("the money trust line stands byte-identical");
  pass("the kept-by trust line stands");
  pass("the dress and The Turning stand");
  pass("your own face stands in the seat");
  for (const g of p.fields.goods) pass("good stands: " + g.name);
  assert.ok(lines.includes("LANDED AND VERIFIED WHOLE."), "the verdict closes whole\n--- the printed verdict ---\n" + r.out);
  assert.ok(!lines.some((l) => l.startsWith("FAIL")), "no failure stands in the verdict");
  assert.equal(r.els.publishKey.value, "", "the key field stands wiped after the call");

  const rec = await r.store.getJSON("shop:codex-of-reality");
  assert.equal(rec.standing, true);
  assert.equal(rec.keeping.greeting, GREETING, "the keeping that landed carries the approved greeting");
  assert.equal(rec.keeping.dressingOwned.length, 33);
  assert.ok(rec.keeping.dressingOwned.every((o) => o.origin === "given"));
  assert.equal(rec.keeping.opening, "the-turning");
});

test("bench firing refused: the fixture in the seat fires nothing", async () => {
  const p = payloadOf(PAGE);
  const r = await runMotion({ face: p.fixtureFace, keyValue: BENCH_KEY });
  assert.equal(r.gateCalls.length, 0, "no publish call is made");
  assert.ok(r.out.includes("STOP: the standing page carries the fixture face, not your own; nothing fired."), r.out);
  const rec = await r.store.getJSON("shop:codex-of-reality");
  assert.equal(rec.keeping.greeting, "Hi. This is a test greating", "the standing shop is untouched");
});

test("bench firing refused: no key typed fires nothing", async () => {
  const r = await runMotion({ face: BENCH_FACE, keyValue: "" });
  assert.equal(r.gateCalls.length, 0, "no publish call is made");
  assert.ok(r.out.includes("NOT FIRED: no publish key typed."), r.out);
});

test("bench firing refused by the gate: a wrong key lands nothing", async () => {
  const r = await runMotion({ face: BENCH_FACE, keyValue: "not-the-shops-key" });
  assert.equal(r.gateCalls.length, 1, "the one call is made and refused");
  assert.ok(r.out.includes("GATE: HTTP 403"), r.out);
  assert.ok(r.out.includes("NOT LANDED: the gate did not stand the page. Nothing is claimed beyond this answer."), r.out);
  assert.ok(!r.out.includes("LANDED AND VERIFIED WHOLE."), "no landed verdict is claimed");
  const rec = await r.store.getJSON("shop:codex-of-reality");
  assert.equal(rec.keeping.greeting, "Hi. This is a test greating", "the standing shop is untouched");
  assert.equal(r.els.publishKey.value, "", "even a refused key is wiped from the page");
});
