/*
 * Your Shelf heals its display (Dec 1, 2026, "Purchases
 * reach the Spark", Stage D).
 *
 * The real shop-your-shelf.js and the real shared core
 * (spark-goods-shelf-core.js) run in a vm over a small
 * fake DOM and map storage, the stall-basket harness's
 * way: signed in, goods the keeper owns but this device
 * does not hold show as "Yours — waiting to be put on
 * your Spark", each with its door to the Companions
 * shelf (companions.html#what-you-have); the shop stays
 * read-only (the goods shelf is never written); signed
 * out or unanswered, the page behaves exactly as today.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const catalogue = JSON.parse(fs.readFileSync(
  new URL("../docs/assets/data/spark-goods.json", import.meta.url), "utf8"));
const coreSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-goods-shelf-core.js", import.meta.url), "utf8");
const pageSource = fs.readFileSync(
  new URL("../docs/assets/js/shop-your-shelf.js", import.meta.url), "utf8");

const SHELF_KEY = "sof.spark.goods.v1";
const SESSION_KEY = "sof.account.session.v1";
const byName = (name) => catalogue.items.find((it) => it.name === name);
const lantern = byName("The Wayfarer's Lantern");
const pouch = byName("The Seed Pouch");

class El {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.href = "";
  }
  appendChild(c) { this.children.push(c); return c; }
  texts() {
    return this.children.map((c) =>
      typeof c === "string" ? c : (c.textContent || "") + c.texts());
  }
  findAll(tag) {
    const out = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (typeof c === "string") continue;
        if (c.tagName === tag) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
}

function makeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  const writes = [];
  return {
    map, writes,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { writes.push(k); map.set(k, String(v)); },
    removeItem: (k) => map.delete(k),
  };
}

async function runShop(opts) {
  opts = opts || {};
  const local = makeStorage(opts.storage);
  const box = new El("div");
  const lead = new El("p");
  lead.textContent = "the printed line";
  const list = new El("ul");
  box.appendChild(lead);
  box.appendChild(list);
  const calls = { stall: 0 };
  const fetch = async (url, options) => {
    if (url === "assets/data/spark-goods.json") {
      return { ok: true, json: async () => catalogue };
    }
    if (url === "/.netlify/functions/stall") {
      calls.stall++;
      const body = JSON.parse(options.body);
      assert.equal(body.action, "my-orders");
      return opts.stallReply || { ok: false, json: async () => ({ ok: false }) };
    }
    throw new Error("unexpected fetch " + url);
  };
  const document = {
    readyState: "complete",
    getElementById: (id) =>
      id === "your-shelf" ? box
        : id === "your-shelf-list" ? list
          : id === "your-shelf-lead" ? lead : null,
    createElement: (tag) => new El(tag),
    createTextNode: (text) => String(text),
    addEventListener: () => {},
  };
  const window = { localStorage: local, fetch, document };
  const sandbox = { console, fetch, document, window };
  vm.runInNewContext(coreSource, sandbox);
  window.SparkGoodsShelfCore = sandbox.SparkGoodsShelfCore;
  vm.runInNewContext(pageSource, sandbox);
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0));
  return { box, lead, list, calls, local };
}

const ORDER = {
  items: [
    { id: pouch.id, name: pouch.name },
    { id: lantern.id, name: lantern.name },
  ],
  receivedAt: "2026-12-01T00:00:00Z", amountTotalCents: 900,
  currency: "usd", sessionId: "cs_order_a",
};
const okReply = {
  ok: true, json: async () => ({ ok: true, orders: [ORDER] }),
};

test("signed in: an owned-but-not-on-this-device good waits, with its door to Companions", async () => {
  const { box, list, local } = await runShop({
    storage: {
      [SESSION_KEY]: "session-1",
      [SHELF_KEY]: JSON.stringify([
        { itemId: lantern.id, obtained: "purchased", chainHash: "aaaa001" },
      ]),
    },
    stallReply: okReply,
  });
  assert.deepEqual(list.children.map((li) => li.textContent), [lantern.name],
    "the device good stands as it always has, once");
  const waitingLead = box.findAll("P")
    .find((p) => p.className === "your-shelf-waiting-lead");
  assert.ok(waitingLead, "the waiting line stands");
  assert.equal(waitingLead.textContent, "Yours — waiting to be put on your Spark");
  const waitingList = box.findAll("UL")
    .find((ul) => ul.className.includes("your-shelf-waiting-list"));
  assert.ok(waitingList);
  assert.equal(waitingList.children.length, 1,
    "only the orders-only good waits — the lantern is already here");
  const li = waitingList.children[0];
  assert.ok(li.texts().join("").includes(pouch.name));
  const doors = li.findAll("A");
  assert.equal(doors.length, 1);
  assert.equal(doors[0].href, "companions.html#what-you-have",
    "the door lands on the Companions shelf, under its Stage C anchor");
  assert.equal(doors[0].textContent, "Put it on your Spark");
  assert.deepEqual(local.writes, [], "the shop stays read-only — nothing is written");
});

test("signed out: the stall is never asked and the page behaves exactly as today", async () => {
  const { box, list, calls } = await runShop({
    storage: {
      [SHELF_KEY]: JSON.stringify([
        { itemId: lantern.id, obtained: "purchased", chainHash: "aaaa001" },
      ]),
    },
    stallReply: okReply,
  });
  assert.equal(calls.stall, 0);
  assert.deepEqual(list.children.map((li) => li.textContent), [lantern.name]);
  assert.equal(box.findAll("UL").length, 1, "no waiting list stands");
});

test("signed in but the stall cannot answer: device goods only, nothing invented", async () => {
  const { box, list, calls } = await runShop({
    storage: {
      [SESSION_KEY]: "session-1",
      [SHELF_KEY]: JSON.stringify([
        { itemId: lantern.id, obtained: "earned", chainHash: "aaaa001" },
      ]),
    },
    stallReply: { ok: false, json: async () => ({ ok: false, reason: "session" }) },
  });
  assert.equal(calls.stall, 1, "the question was asked");
  assert.deepEqual(list.children.map((li) => li.textContent), [lantern.name]);
  assert.equal(box.findAll("UL").length, 1, "no waiting list stands on no answer");
});

test("signed in with nothing on this device: the waiting goods still stand", async () => {
  const { box, lead } = await runShop({
    storage: { [SESSION_KEY]: "session-1" },
    stallReply: okReply,
  });
  const waitingList = box.findAll("UL")
    .find((ul) => ul.className.includes("your-shelf-waiting-list"));
  assert.ok(waitingList, "both ordered goods wait");
  assert.equal(waitingList.children.length, 2);
  assert.equal(lead.textContent, "the printed line",
    "the carried-goods lead is untouched when this device carries none");
});

test("wiring: shop loads the shared core before Your Shelf, and the shelf only points", () => {
  const html = fs.readFileSync(
    new URL("../docs/shop.html", import.meta.url), "utf8");
  const coreAt = html.indexOf("spark-goods-shelf-core.js");
  const shelfAt = html.indexOf("shop-your-shelf.js");
  assert.ok(coreAt > -1 && shelfAt > coreAt,
    "the core stands before Your Shelf on the shop page");
  assert.match(pageSource, /companions\.html#what-you-have/);
  assert.ok(!/attachGood/.test(pageSource) && !/\.setItem\(/.test(pageSource),
    "no write road stands in the shop's shelf script");
});
