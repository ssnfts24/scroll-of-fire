/*
 * The Spark Stall as a real store — the basket proofs
 * (Nov 29, 2026, Aaron's word: "Make it like a actual
 * store").
 *
 * Server side, against the REAL catalogue and the
 * stall core with a double transport and a memory
 * order store: a basket builds ONE session with one
 * line item per good and every amount the catalogue's
 * own; the metadata carries the whole list (chunked
 * under Stripe's 500-char value cap) and resolves
 * back whole; a paid basket order names EVERY good;
 * the amount is checked against the SUM; earned and
 * unknown goods refuse the basket by name; a single
 * good still builds the exact form it always did.
 *
 * Page side, the real spark-stall-checkout.js runs in
 * a vm over a small fake DOM and map storage: the buy
 * states stand on the cards (Add / In your basket /
 * Yours / Earned, never sold); the basket totals
 * across several goods in dollars (the Ember remodel,
 * Dec 8, 2026: the basket's Ember currency retired
 * whole — Ember is a discount, never a price); the
 * basket persists on the device, and a basket stored
 * with Ember entries loses them on read; a signed-in
 * keeper with a purse sends an Ember claim with the
 * checkout and the discount settles on the server —
 * the page itself spends nothing; a claim the road
 * cannot settle is answered plainly and the keeper is
 * never sent to a full-price checkout in silence;
 * fulfilment writes EVERY good of a placed order into
 * the record's shelf, and a good whose write fails is
 * named and stays in the basket.
 *
 * Update Gate: the shelf entries the stall writes
 * assemble into the keeper's Whole Record with origin
 * "purchased" — bought never imitates earned — and
 * the composed record round-trips whole.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

import {
  MemoryOrderStore, buildSessionForm, createStallCheckout,
  fulfilStallOrder, orderFromStallCheckoutCompleted, recordOrder,
} from "../netlify/functions/lib/stall-core.mjs";

const require = createRequire(import.meta.url);
const Core = require("../docs/assets/js/spark-companion.js");
const Whole = require("../docs/assets/js/spark-whole-record.js");

const catalogue = JSON.parse(fs.readFileSync(
  new URL("../docs/assets/data/spark-goods.json", import.meta.url), "utf8"));
const pageSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-stall-checkout.js", import.meta.url), "utf8");
/* The shared goods-shelf core stands on the page before
 * the checkout script (companions.html's own order since
 * Stage C) — the harness loads it the same way. */
const coreSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-goods-shelf-core.js", import.meta.url), "utf8");
/* The Whole Record port and the companion core — loaded by
 * the Ember-ledger page proofs (opts.withLedger), the same
 * modules companions.html itself loads. */
const companionSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-companion.js", import.meta.url), "utf8");
const wholeSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-whole-record.js", import.meta.url), "utf8");

const SECRET = "sk_test_double";
const WHSEC = "whsec_test_double";
const ENV = { STRIPE_SECRET_KEY: SECRET, STRIPE_WEBHOOK_SECRET: WHSEC };
const OK_URLS = {
  successUrl: "https://codexofreality.org/companions.html?order=placed&session_id={CHECKOUT_SESSION_ID}",
  cancelUrl: "https://codexofreality.org/companions.html?order=cancelled",
  siteOrigin: "https://codexofreality.org",
};

const sellable = catalogue.items.filter((it) =>
  !(it.rarity && it.rarity.type === "earned-only")
  && typeof it.price === "number" && it.price > 0);
const byBand = (band) => sellable.find((it) => it.band === band);
const pocket = byBand("Pocket");
const keeperBand = byBand("Keeper");
const heirloom = byBand("Heirloom");
const earned = catalogue.items.find(
  (it) => it.rarity && it.rarity.type === "earned-only");
const cents = (n) => Math.round(n * 100);

/* ============================ server ============================ */

test("basket: one session, one line item per good, every amount the catalogue's", () => {
  const goods = [pocket, keeperBand, heirloom];
  const built = buildSessionForm({
    catalogue, items: goods.map((g) => g.id), ...OK_URLS,
  });
  assert.equal(built.ok, true);
  const form = built.form;
  goods.forEach((g, i) => {
    assert.equal(form.get(`line_items[${i}][price_data][currency]`), "usd");
    assert.equal(form.get(`line_items[${i}][price_data][product_data][name]`), g.name);
    assert.equal(form.get(`line_items[${i}][price_data][unit_amount]`), String(cents(g.price)));
    assert.equal(form.get(`line_items[${i}][quantity]`), "1");
  });
  assert.equal(form.get("line_items[3][price_data][currency]"), null,
    "no fourth line item stands");
  assert.equal(form.get("metadata[item]"), goods[0].id,
    "the first good still rides as metadata[item]");
  const listed = (form.get("metadata[items]") || "").split(",");
  assert.deepEqual(listed, goods.map((g) => g.id),
    "the whole basket rides in the metadata, in order");
});

test("basket: a single good builds the exact form it always did", () => {
  const built = buildSessionForm({ catalogue, item: pocket.id, ...OK_URLS });
  assert.equal(built.ok, true);
  assert.equal(built.form.get("metadata[items]"), null);
  assert.equal(built.form.get("metadata[item]"), pocket.id);
  assert.equal(built.form.get("line_items[0][price_data][unit_amount]"),
    String(cents(pocket.price)));
  assert.equal(built.form.get("line_items[1][price_data][currency]"), null);
});

test("basket: createStallCheckout sends the whole basket in one session", async () => {
  let body = null;
  const out = await createStallCheckout({
    env: ENV, catalogue, items: [pocket.id, heirloom.id], ...OK_URLS,
    transport: async (url, options) => {
      body = new URLSearchParams(options.body);
      return { status: 200, json: { id: "cs_test_basket", url: "https://checkout.stripe.com/c/cs_test_basket" } };
    },
  });
  assert.equal(out.ok, true);
  assert.equal(out.sessionId, "cs_test_basket");
  assert.equal(body.get("line_items[1][price_data][product_data][name]"), heirloom.name);
});

test("basket: earned and unknown goods refuse the basket by name", async () => {
  for (const [items, reason] of [
    [[pocket.id, earned.id], "item-earned-never-sold"],
    [[earned.id], "item-earned-never-sold"],
    [["no-such-good"], "item-unknown"],
    [[pocket.id, "no-such-good"], "item-unknown"],
    [[], "item-unknown"],
  ]) {
    const out = await createStallCheckout({
      env: ENV, catalogue, items, ...OK_URLS,
      transport: async () => { throw new Error("must not be called"); },
    });
    assert.equal(out.ok, false, JSON.stringify(items));
    assert.equal(out.reason, reason, JSON.stringify(items));
  }
});

test("basket: a paid basket order names EVERY good, checked against the sum", async () => {
  const goods = [pocket, keeperBand, heirloom];
  const total = goods.reduce((s, g) => s + cents(g.price), 0);
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_basket", payment_status: "paid", currency: "usd",
        amount_total: total, payment_method_types: ["card"],
        metadata: {
          item: goods[0].id,
          items: goods.map((g) => g.id).join(","),
        },
      },
    },
  };
  const resolved = orderFromStallCheckoutCompleted(event, catalogue, "2026-11-29T00:00:00Z");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.item, goods[0].id);
  assert.deepEqual(resolved.order.items.map((i) => i.id), goods.map((g) => g.id));
  assert.equal(resolved.order.amountTotalCents, total);

  const store = new MemoryOrderStore();
  const recorded = await recordOrder(store, resolved.order);
  assert.equal(recorded.ok, true);
  const fulfilled = await fulfilStallOrder({
    env: ENV, store, catalogue, sessionId: "cs_test_basket",
    transport: async () => { throw new Error("the record answers first"); },
  });
  assert.equal(fulfilled.ok, true);
  assert.deepEqual(fulfilled.order.items.map((i) => i.id), goods.map((g) => g.id),
    "fulfilment reads back every good in the basket");
});

test("basket: a paid total that is not the catalogue sum records nothing", () => {
  const goods = [pocket, keeperBand];
  const total = goods.reduce((s, g) => s + cents(g.price), 0);
  for (const wrong of [total - 100, total + 100, cents(pocket.price)]) {
    const event = {
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_wrong", payment_status: "paid", currency: "usd",
          amount_total: wrong, payment_method_types: ["card"],
          metadata: { item: goods[0].id, items: goods.map((g) => g.id).join(",") },
        },
      },
    };
    const resolved = orderFromStallCheckoutCompleted(event, catalogue, "");
    assert.equal(resolved.ok, false, "total " + wrong);
    assert.equal(resolved.reason, "order-amount-mismatch");
  }
});

test("basket: the whole catalogue fits the metadata cap and resolves whole", async () => {
  const ids = sellable.map((g) => g.id);
  const built = buildSessionForm({ catalogue, items: ids, ...OK_URLS });
  assert.equal(built.ok, true);
  const md = {};
  for (const [key, value] of built.form.entries()) {
    assert.ok(value.length <= 500, key + " stays under Stripe's cap");
    if (key.startsWith("metadata[")) md[key.slice(9, -1)] = value;
  }
  const total = sellable.reduce((s, g) => s + cents(g.price), 0);
  const event = {
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_test_all", payment_status: "paid", currency: "usd",
        amount_total: total, payment_method_types: ["card"], metadata: md,
      },
    },
  };
  const resolved = orderFromStallCheckoutCompleted(event, catalogue, "");
  assert.equal(resolved.ok, true);
  assert.equal(resolved.order.items.length, ids.length,
    "every good in a full-catalogue basket resolves");
});

/* ============================ page ============================ */

class El {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.parentNode = null;
    this.attributes = {};
    this.className = "";
    this.style = {};
    this.innerHTML = "";
    this.textContent = "";
    this.hidden = false;
    this.listeners = {};
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return k in this.attributes ? this.attributes[k] : null; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) {
    c.parentNode = this;
    const i = this.children.indexOf(ref);
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  }
  addEventListener(type, fn) {
    (this.listeners[type] = this.listeners[type] || []).push(fn);
  }
  matches(sel) {
    if (sel.startsWith(".")) {
      return this.className.split(/\s+/).includes(sel.slice(1));
    }
    const m = /^\[([a-zA-Z0-9-]+)\]$/.exec(sel);
    return m ? m[1] in this.attributes : false;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (c.matches(sel)) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) {
    let el = this;
    while (el) {
      if (el.matches && el.matches(sel)) return el;
      el = el.parentNode;
    }
    return null;
  }
}

function makeStorage(failPlan) {
  const map = new Map();
  const counts = new Map();
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      const n = (counts.get(k) || 0) + 1;
      counts.set(k, n);
      if (failPlan && failPlan(k, n)) throw new Error("storage full");
      map.set(k, String(v));
    },
    removeItem: (k) => map.delete(k),
  };
}

const SHELF_KEY = "sof.spark.goods.v1";
const BASKET_KEY = "sof.spark.basket.v1";
const EMBERS_KEY = "sof.spark.embers.v1";

/* Run the real page script over a fake stall: tiles for
 * the given goods already rendered (as spark-goods.js
 * renders them), a detail card standing in the section,
 * and a fetch double that answers the probe, the
 * catalogue, checkout and fulfilment. */
async function runStall(opts) {
  opts = opts || {};
  const local = opts.local || makeStorage(opts.failPlan);
  const session = makeStorage();
  const section = new El("section");
  const listEl = new El("div");
  section.appendChild(listEl);
  const tileIds = opts.tiles || [pocket.id, keeperBand.id, heirloom.id, earned.id];
  for (const id of tileIds) {
    const tile = new El("div");
    tile.className = "stall-tile";
    tile.setAttribute("data-tile", id);
    const wear = new El("button");
    wear.className = "stall-tile-wear";
    wear.setAttribute("data-item", id);
    const det = new El("button");
    det.className = "stall-tile-detail";
    det.setAttribute("data-detail", id);
    tile.appendChild(wear);
    tile.appendChild(det);
    listEl.appendChild(tile);
  }
  const detail = new El("div");
  detail.className = "stall-detail";
  const card = new El("div");
  card.className = "stall-detail-card";
  const toggle = new El("button");
  toggle.className = "stall-detail-toggle";
  card.appendChild(toggle);
  detail.appendChild(card);
  section.appendChild(detail);

  const calls = { checkout: [], fulfilment: [], assigned: [], pushes: 0 };
  const fetch = async (url, options) => {
    if (url === "assets/data/spark-goods.json") {
      return { ok: true, json: async () => catalogue };
    }
    const body = options && options.body ? JSON.parse(options.body) : null;
    if (body && body.action === "checkout") {
      calls.checkout.push(body);
      const reply = typeof opts.checkoutReply === "function"
        ? opts.checkoutReply(body) : opts.checkoutReply;
      return { ok: true, json: async () => (reply ||
        { ok: true, url: "https://checkout.stripe.com/c/cs_test_page" }) };
    }
    if (body && body.action === "fulfilment") {
      calls.fulfilment.push(body);
      return { ok: true, json: async () => opts.fulfilmentReply || { ok: false } };
    }
    return { ok: true, json: async () => ({ ok: true, charging: true }) };
  };
  const document = {
    getElementById: (id) =>
      id === "spark-stall" ? section : id === "stall-list" ? listEl : null,
    createElement: (tag) => new El(tag),
  };
  const window = {
    localStorage: local,
    sessionStorage: session,
    location: {
      search: opts.search || "",
      origin: "https://codexofreality.org",
      assign: (url) => calls.assigned.push(url),
    },
    setInterval: () => 0,
    clearInterval: () => {},
  };
  if (opts.withCarrier) {
    window.SparkWholeRecordAccount = {
      pushAfterPurchase: async () => { calls.pushes++; return true; },
    };
  }
  if (opts.accountSession) {
    window.SparkAccount = { session: () => opts.accountSession };
  }
  const sandbox = { console, URLSearchParams, fetch, document, window };
  vm.runInNewContext(coreSource, sandbox);
  window.SparkGoodsShelfCore = sandbox.SparkGoodsShelfCore;
  if (opts.withLedger) {
    vm.runInNewContext(companionSource, sandbox);
    window.SparkCompanion = sandbox.SparkCompanion;
    vm.runInNewContext(wholeSource, sandbox);
    window.SparkWholeRecord = sandbox.SparkWholeRecord;
  }
  vm.runInNewContext(pageSource, sandbox);
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0));

  const bar = section.children.find((c) => c.className === "stall-till-bar");
  const click = (attrs) => {
    const target = new El("button");
    for (const [k, v] of Object.entries(attrs)) target.setAttribute(k, v);
    section.appendChild(target);
    for (const fn of section.listeners.click || []) fn({ target });
  };
  const buyRow = (id) =>
    section.querySelectorAll("[data-buy-row]")
      .find((el) => el.getAttribute("data-buy-row") === id);
  /* The words a keeper reads in an element whose innerHTML the
   * page sets (the harness keeps textContent separate). */
  const words = (el) => (el ? el.innerHTML.replace(/<[^>]+>/g, "") : "");
  return { section, listEl, bar, click, buyRow, words, calls, local, session };
}

const readJson = (storage, key) => {
  const raw = storage.getItem(key);
  return raw ? JSON.parse(raw) : null;
};

test("page: every card stands in its buy state", async () => {
  const local = makeStorage();
  local.setItem(SHELF_KEY, JSON.stringify([
    { itemId: heirloom.id, obtained: "purchased", chainHash: "abc1234" },
  ]));
  const { buyRow, words } = await runStall({ local });
  assert.match(words(buyRow(pocket.id)), /Add to basket — \$2/);
  assert.ok(!/Embers/.test(words(buyRow(pocket.id))),
    "no card offers a good for Embers — Ember is a discount, never a price");
  assert.match(words(buyRow(keeperBand.id)), /Add to basket — \$7/);
  assert.match(buyRow(heirloom.id).innerHTML, /Yours — written in your Spark's record/);
  assert.ok(!/data-add/.test(buyRow(heirloom.id).innerHTML),
    "an owned good offers no buy");
  assert.match(buyRow(earned.id).innerHTML, /Earned, never sold/);
  assert.ok(!/data-add/.test(buyRow(earned.id).innerHTML),
    "an earned good refuses the basket — no add stands on its card");
});

test("page: the detail view carries the same states and the plain buying words", async () => {
  const { section, click } = await runStall({});
  click({ "data-detail": pocket.id });
  const wrap = section.querySelector("[data-detail-buy]");
  assert.match(wrap.innerHTML.replace(/<[^>]+>/g, ""), /Add to basket — \$2/);
  const note = section.querySelector("[data-detail-note]");
  assert.match(note.textContent,
    /into your Spark's record as purchased, and it travels with your Spark/);
  assert.ok(!/written purchased on this device/.test(note.textContent),
    "the broken line stands nowhere");
});

test("page: basket totals across several goods, in dollars only", async () => {
  const { bar, click, buyRow, words, local } = await runStall({});
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-add": keeperBand.id, "data-cur": "usd" });
  click({ "data-add": heirloom.id, "data-cur": "usd" });
  assert.deepEqual(readJson(local, BASKET_KEY), [
    { id: pocket.id, currency: "usd" },
    { id: keeperBand.id, currency: "usd" },
    { id: heirloom.id, currency: "usd" },
  ]);
  assert.match(bar.innerHTML, /Basket<\/strong> — 3 goods · \$28/);
  assert.match(bar.innerHTML, /Buy the basket — \$28/,
    "the one buy button names the dollar total");
  assert.ok(!/Embers/.test(bar.innerHTML),
    "no Ember tally stands in the basket — the discount is not a currency");
  assert.match(buyRow(keeperBand.id).innerHTML, /In your basket — \$7/);
  /* remove one, and the totals answer */
  click({ "data-remove": keeperBand.id });
  assert.match(bar.innerHTML, /2 goods · \$21/);
  assert.match(words(buyRow(keeperBand.id)), /Add to basket — \$7/);
});

test("page: the basket persists on the device across a reopening", async () => {
  const local = makeStorage();
  const first = await runStall({ local });
  first.click({ "data-add": keeperBand.id, "data-cur": "usd" });
  const second = await runStall({ local });
  assert.match(second.bar.innerHTML, /Basket<\/strong> — 1 good · \$7/);
  assert.match(second.buyRow(keeperBand.id).innerHTML, /In your basket — \$7/);
});

test("page: a basket stored in the retired Ember currency loses those entries on read", async () => {
  /* The migration the remodel rules: nothing was ever
   * charged for an Ember entry, and converting one to
   * dollars silently would charge what the keeper
   * never agreed to — so the Ember entries drop and
   * the dollar entries stand. */
  const local = makeStorage();
  local.setItem(BASKET_KEY, JSON.stringify([
    { id: pocket.id, currency: "embers" },
    { id: keeperBand.id, currency: "usd" },
  ]));
  const { bar, buyRow, words } = await runStall({ local });
  assert.match(bar.innerHTML, /Basket<\/strong> — 1 good · \$7/,
    "only the dollar good stands in the basket");
  assert.match(buyRow(keeperBand.id).innerHTML, /In your basket — \$7/);
  assert.match(words(buyRow(pocket.id)), /Add to basket — \$2/,
    "the Ember-entered good is offered fresh, in dollars");
});

test("page: a signed-in keeper with a purse sends an Ember claim with the checkout", async () => {
  const local = makeStorage();
  local.setItem(EMBERS_KEY, JSON.stringify({ balance: 100 }));
  const { click, calls } = await runStall({
    local, accountSession: "body.sig-session",
  });
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-add": keeperBand.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1, "one checkout for the whole basket");
  assert.deepEqual(calls.checkout[0].items, [pocket.id, keeperBand.id]);
  assert.match(calls.checkout[0].emberTag, /^[a-z0-9]{4,12}$/,
    "the claim tag rides the ask — the discount settles on the server");
  assert.equal(typeof calls.checkout[0].day, "number");
  assert.deepEqual(calls.assigned, ["https://checkout.stripe.com/c/cs_test_page"]);
  assert.equal(local.getItem(SHELF_KEY), null,
    "nothing is written as owned at the tap — fulfilment writes it");
  assert.equal(readJson(local, EMBERS_KEY).balance, 100,
    "the page itself spends nothing — the mirror stands untouched");
  const claim = readJson(local, "sof.spark.basket.ember-claim.v1");
  assert.equal(claim.tag, calls.checkout[0].emberTag,
    "the claim is kept on the device, bound to this basket");
});

test("page: a claim the road cannot settle is answered plainly — never a silent full-price checkout", async () => {
  const local = makeStorage();
  local.setItem(EMBERS_KEY, JSON.stringify({ balance: 100 }));
  const { bar, click, calls } = await runStall({
    local, accountSession: "body.sig-session",
    checkoutReply: (body) => body.emberTag
      ? { ok: true, url: "https://checkout.stripe.com/c/cs_test_page",
          ember: { applied: false, reason: "no-record" } }
      : { ok: true, url: "https://checkout.stripe.com/c/cs_test_page" },
  });
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(calls.assigned, [],
    "the keeper is NOT sent to the full-price session in silence");
  assert.match(bar.innerHTML, /Your Embers did not come off this time/);
  assert.match(bar.innerHTML, /no Spark record yet/);
  assert.match(bar.innerHTML, /Nothing was spent and nothing was charged/);
  /* the keeper's own choice: the next tap goes at full price */
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 2);
  assert.equal(calls.checkout[1].emberTag, undefined,
    "the second tap carries no claim");
  assert.deepEqual(calls.assigned, ["https://checkout.stripe.com/c/cs_test_page"]);
});

test("page: a guest checkout carries no Ember claim", async () => {
  const local = makeStorage();
  local.setItem(EMBERS_KEY, JSON.stringify({ balance: 100 }));
  const { click, calls } = await runStall({ local });
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-add": heirloom.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1, "one checkout carries every good");
  assert.deepEqual(calls.checkout[0].items, [pocket.id, heirloom.id]);
  assert.equal(calls.checkout[0].emberTag, undefined,
    "no session stands to settle a claim, so none rides");
  assert.deepEqual(calls.assigned, ["https://checkout.stripe.com/c/cs_test_page"]);
  assert.deepEqual(readJson(local, BASKET_KEY), [
    { id: pocket.id, currency: "usd" },
    { id: heirloom.id, currency: "usd" },
  ], "the goods stay in the basket until fulfilment writes them");
});

test("page: one checkout carries every dollar good in the basket", async () => {
  const { click, calls } = await runStall({});
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-add": keeperBand.id, "data-cur": "usd" });
  click({ "data-add": heirloom.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1);
  assert.deepEqual(calls.checkout[0].items,
    [pocket.id, keeperBand.id, heirloom.id]);
  assert.deepEqual(calls.assigned, ["https://checkout.stripe.com/c/cs_test_page"]);
});

test("page: checkout carries the keeper's account session when the page holds one (stage A)", async () => {
  const { click, calls } = await runStall({ accountSession: "body.sig-session" });
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1);
  assert.equal(calls.checkout[0].session, "body.sig-session");
  // a signed-out page offers no session — guest checkout is unchanged
  const guest = await runStall({});
  guest.click({ "data-add": pocket.id, "data-cur": "usd" });
  guest.click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(guest.calls.checkout.length, 1);
  assert.equal(guest.calls.checkout[0].session, "");
});

test("page: fulfilment writes EVERY good of a placed order and empties the basket of them", async () => {
  const local = makeStorage();
  local.setItem(BASKET_KEY, JSON.stringify([
    { id: pocket.id, currency: "usd" },
    { id: keeperBand.id, currency: "usd" },
    { id: heirloom.id, currency: "usd" },
  ]));
  const goods = [pocket, keeperBand, heirloom];
  const { bar, calls } = await runStall({
    local,
    search: "?order=placed&session_id=cs_test_page",
    withCarrier: true,
    fulfilmentReply: {
      ok: true,
      order: {
        item: goods[0].id, name: goods[0].name,
        items: goods.map((g) => ({ id: g.id, name: g.name })),
        sessionId: "cs_test_page",
      },
    },
  });
  const shelf = readJson(local, SHELF_KEY);
  assert.deepEqual(shelf.map((e) => [e.itemId, e.obtained]), [
    [pocket.id, "purchased"],
    [keeperBand.id, "purchased"],
    [heirloom.id, "purchased"],
  ], "every good in the order stands on the shelf as purchased");
  assert.deepEqual(readJson(local, BASKET_KEY), [],
    "the basket empties of the fulfilled goods");
  assert.match(bar.innerHTML, /Paid and recorded — thank you/);
  assert.equal(calls.pushes, 1,
    "the account carry runs once, over the whole basket's writes");
});

test("page: a good whose write fails is named and stays in the basket", async () => {
  /* The shelf's second write throws — the second good's
   * provenance cannot be written on this device. */
  const failPlan = (key, n) => key === SHELF_KEY && n === 2;
  const local = makeStorage(failPlan);
  local.map.set(BASKET_KEY, JSON.stringify([
    { id: pocket.id, currency: "usd" },
    { id: keeperBand.id, currency: "usd" },
  ]));
  const goods = [pocket, keeperBand];
  const { bar } = await runStall({
    local,
    search: "?order=placed&session_id=cs_test_page",
    fulfilmentReply: {
      ok: true,
      order: {
        item: goods[0].id, name: goods[0].name,
        items: goods.map((g) => ({ id: g.id, name: g.name })),
        sessionId: "cs_test_page",
      },
    },
  });
  const shelf = readJson(local, SHELF_KEY);
  assert.deepEqual(shelf.map((e) => e.itemId), [pocket.id],
    "the first good stands written");
  assert.deepEqual(readJson(local, BASKET_KEY),
    [{ id: keeperBand.id, currency: "usd" }],
    "the failed good stays in the basket — never silently dropped");
  assert.match(bar.innerHTML, /could not be written just now/);
  assert.match(bar.innerHTML, new RegExp(keeperBand.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

/* ========================= Update Gate ========================= */

test("UPDATE GATE: the stall's writes land in the Whole Record as purchased, and the record round-trips", () => {
  const SELOR_SEED = "spark1-8-217-1-iuebk69z";
  const map = new Map();
  const sparkRecord = Core.newRecord({
    seed: SELOR_SEED, name: "", civilDate: "2026-11-28",
  });
  map.set(Core.STORAGE_KEY, JSON.stringify(sparkRecord));
  /* The shelf exactly as the stall writes it: two goods
   * from a Stripe basket, one paid in Embers — every one
   * obtained "purchased", the record's own word. */
  map.set(Whole.GOODS_SHELF_KEY, JSON.stringify([
    { itemId: pocket.id, obtained: "purchased", chainHash: "aaaa001" },
    { itemId: keeperBand.id, obtained: "purchased", chainHash: "aaaa002" },
    {
      itemId: heirloom.id, obtained: "purchased", paidWith: "Embers",
      fromWhom: "The Spark Stall — paid in Embers", chainHash: "aaaa003",
    },
  ]));
  const storage = {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
  const rec = Whole.refreshStored(storage, Core);
  assert.ok(rec, "the record assembles from the stall's shelf");
  assert.equal(rec.goods[pocket.id], "purchased");
  assert.equal(rec.goods[keeperBand.id], "purchased");
  assert.equal(rec.goods[heirloom.id], "purchased",
    "an Ember-bought good is bought — it never imitates earned, and never vanishes");
  const text = map.get(Whole.RECORD_KEY);
  assert.ok(text && text.includes("#G:"), "the goods ride the record");
  const parsed = Whole.parse(text, Core);
  assert.deepEqual(parsed.goods, rec.goods);
  assert.equal(Whole.compose(parsed, Core), text,
    "the record the stall fed comes back out identical");
  /* The seal (PR #414, landed on main 83cd44f14): the
   * record module seals what it writes, so the record
   * the stall's writes fed must carry its seal and
   * verify whole. */
  assert.ok(text.includes("#S:"), "the written record carries its seal");
  assert.equal(parsed.sealState, "verified",
    "the sealed record the stall's writes fed verifies whole");
});

/* ================== the Ember ledger (Build 1) ==================
 * The purse becomes real (Dec 1, 2026): the balance the stall
 * reads is computed from the Ember ledger inside the keeper's
 * Whole Record; the sof.spark.embers.v1 key is its mirror.
 * Since the remodel (Dec 8, 2026) the page READS that balance
 * and nothing more: the discount settles against the
 * account's stored record on the server, so the page appends
 * no spend event and debits no mirror — and the basket's
 * purse line stands the moment a real credit stands. */

const LEDGER_SEED = "spark1-8-217-1-iuebk69z";

function ledgerStorage() {
  const local = makeStorage();
  const sparkRecord = Core.newRecord({
    seed: LEDGER_SEED, name: "", civilDate: "2026-09-23",
  });
  local.setItem(Core.STORAGE_KEY, JSON.stringify(sparkRecord));
  /* A real earned balance, the way the earning hooks write
   * it: ten witnessed days = 30 Embers, sealed whole. */
  const base = Whole.assembleSiteRecord({
    core: Core, sparkRecord, shelfRaw: null, albumData: null,
  });
  const sealed = Whole.withSeal({
    ...base,
    embers: ["w1", "w2", "w3", "w4", "w5", "w6", "w7", "w8", "w9", "w10"],
  }, Core);
  local.setItem(Whole.RECORD_KEY, Whole.compose(sealed, Core));
  return local;
}

test("page: the stall reads a real earned balance and sends its claim — the page itself spends nothing", async () => {
  const local = ledgerStorage();
  const before = local.getItem(Whole.RECORD_KEY);
  const { bar, click, calls } = await runStall({
    local, withLedger: true, accountSession: "body.sig-session",
  });
  /* the mirror did not stand before the stall read: the
   * reconciler computed it from the record's ledger */
  assert.equal(readJson(local, EMBERS_KEY).balance, 30,
    "the mirror is refreshed from the record, not trusted");
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-basket-toggle": "" });
  assert.match(bar.innerHTML, /Your purse holds 30 Embers/,
    "a real credit stands — the purse line names where it lands");
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1, "the basket goes to one checkout");
  assert.match(calls.checkout[0].emberTag, /^[a-z0-9]{4,12}$/,
    "the claim rides — the server settles the discount");
  assert.deepEqual(calls.assigned, ["https://checkout.stripe.com/c/cs_test_page"]);
  assert.equal(local.getItem(Whole.RECORD_KEY), before,
    "the page appended no spend event — the record stands exactly as it stood");
  assert.equal(readJson(local, EMBERS_KEY).balance, 30,
    "the mirror is not debited by the page");
  assert.equal(local.getItem(SHELF_KEY), null,
    "no good was written at the tap — fulfilment writes it");
});

test("page: a damaged record sends no claim — no purse is read from it, and it stands untouched", async () => {
  const local = ledgerStorage();
  const good = local.getItem(Whole.RECORD_KEY);
  local.setItem(Whole.RECORD_KEY, good.replace("w10", "w11"));
  const { click, calls } = await runStall({
    local, withLedger: true, accountSession: "body.sig-session",
  });
  click({ "data-add": pocket.id, "data-cur": "usd" });
  click({ "data-buy-basket": "" });
  for (let i = 0; i < 10; i++) await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.checkout.length, 1,
    "checkout itself proceeds — a damaged record blocks the discount, not the buying");
  assert.equal(calls.checkout[0].emberTag, undefined,
    "no claim rides: no purse is read from a damaged record");
  assert.equal(local.getItem(SHELF_KEY), null,
    "no good was written at the tap");
  assert.equal(local.getItem(Whole.RECORD_KEY), good.replace("w10", "w11"),
    "the damaged copy stands untouched");
});
