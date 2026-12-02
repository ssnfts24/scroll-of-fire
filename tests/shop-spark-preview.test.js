/*
 * The shop's Spark preview window (Dec 2, 2026, Aaron's
 * word on the voice call): a little window of your Spark
 * above the shop's items; tap an item and it appears on
 * your Spark, clear as can be.
 *
 * The real page scripts run in a vm over a small fake
 * DOM, the stall-basket harness's way: the real companion
 * core grows the Spark, the real stall module
 * (spark-goods.js) lends its one dressing road through
 * window.SparkStallStage, and the real preview script
 * (shop-spark-preview.js) drives the panel.
 *
 * What is proven here:
 *  - a keeper meets their own Spark in the panel, wearing
 *    what the record already carries, by default;
 *  - tapping a good (a full card or a compact row alike)
 *    previews it on that Spark, under the stall's stage
 *    rules, and the reset returns the panel to what the
 *    Spark carries;
 *  - a visitor with no record meets a plainly framed
 *    sample Spark, never named as their own;
 *  - THE SPARK UPDATE GATE: a planted Whole Record, the
 *    companion record, and the goods shelf go in and come
 *    out byte-identical through every preview interaction,
 *    and no storage write of any kind happens on this road;
 *  - the record 362 road still stands: the shared core's
 *    attachGood writes a bought good onto the shelf as
 *    purchased, the way "Put on my Spark" writes it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Core = require("../docs/assets/js/spark-companion.js");
const Whole = require("../docs/assets/js/spark-whole-record.js");
const ShelfCore = require("../docs/assets/js/spark-goods-shelf-core.js");

const catalogue = JSON.parse(fs.readFileSync(
  new URL("../docs/assets/data/spark-goods.json", import.meta.url), "utf8"));
const companionSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-companion.js", import.meta.url), "utf8");
const stallSource = fs.readFileSync(
  new URL("../docs/assets/js/spark-goods.js", import.meta.url), "utf8");
const previewSource = fs.readFileSync(
  new URL("../docs/assets/js/shop-spark-preview.js", import.meta.url), "utf8");
const shopHtml = fs.readFileSync(
  new URL("../docs/shop.html", import.meta.url), "utf8");

const RECORD_KEY = "sof.spark.v1";
const SHELF_KEY = "sof.spark.goods.v1";
const WHOLE_KEY = "sof.spark.whole.v1";
const byId = (id) => catalogue.items.find((it) => it.id === id);
const lantern = byId("the-wayfarers-lantern");
const pouch = byId("the-seed-pouch");
const stormWrap = byId("the-storm-wrap");
const comet = byId("comet-tail");

/* ---------------- the fake DOM ---------------- */

class ClassList {
  constructor(el) { this.el = el; }
  add(c) { this.el._classes.add(c); }
  remove(c) { this.el._classes.delete(c); }
  toggle(c, on) { if (on) this.el._classes.add(c); else this.el._classes.delete(c); }
  contains(c) { return this.el._classes.has(c); }
}

class El {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.parent = null;
    this._classes = new Set();
    this.classList = new ClassList(this);
    this._text = "";
    this._html = "";
    this.hidden = false;
    this._attrs = {};
    this._listeners = {};
  }
  get className() { return [...this._classes].join(" "); }
  set className(v) {
    this._classes = new Set(String(v || "").split(/\s+/).filter(Boolean));
  }
  get textContent() {
    return this._text + this.children.map((c) => c.textContent || "").join("");
  }
  set textContent(v) { this._text = String(v); this.children = []; }
  get innerHTML() { return this._html; }
  set innerHTML(v) { this._html = String(v); this.children = []; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  setAttribute(k, v) { this._attrs[k] = String(v); }
  getAttribute(k) { return k in this._attrs ? this._attrs[k] : null; }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  click() {
    (this._listeners.click || []).forEach((fn) => fn({ target: this }));
  }
  _matchesSimple(sel) {
    if (sel.startsWith(".")) return this._classes.has(sel.slice(1));
    return this.tagName === sel.toUpperCase();
  }
  _matches(sel) {
    const parts = sel.trim().split(/\s+/);
    if (!this._matchesSimple(parts[parts.length - 1])) return false;
    let node = this.parent;
    for (let i = parts.length - 2; i >= 0; i--) {
      while (node && !node._matchesSimple(parts[i])) node = node.parent;
      if (!node) return false;
      node = node.parent;
    }
    return true;
  }
  querySelectorAll(sel) {
    const sels = sel.split(",").map((s) => s.trim());
    const out = [];
    const walk = (el) => {
      for (const c of el.children) {
        if (sels.some((s) => c._matches(s))) out.push(c);
        walk(c);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
}

function makeStorage(seed) {
  const map = new Map(Object.entries(seed || {}));
  const writes = [];
  return {
    map, writes,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { writes.push(["set", k]); map.set(k, String(v)); },
    removeItem: (k) => { writes.push(["remove", k]); map.delete(k); },
  };
}

function goodCard(id, row) {
  const el = new El(row ? "li" : "article");
  if (!row) el.className = "good-card";
  const img = new El("img");
  img.className = row ? "row-thumb" : "good-thumb";
  img.setAttribute("src", "assets/img/shop/goods/" + id + ".svg");
  el.appendChild(img);
  return el;
}

async function runShop(storage) {
  const local = storage;
  const panel = new El("div");
  const art = new El("div");
  const title = new El("h3");
  const line = new El("p");
  const reset = new El("button");
  reset.hidden = true;
  const section = new El("section");
  const cards = {
    lantern: goodCard(lantern.id, false),
    wrap: goodCard(stormWrap.id, false),
    pouchRow: goodCard(pouch.id, true),
    cometRow: goodCard(comet.id, true),
  };
  const list = new El("ul");
  list.className = "catalogue-list";
  list.appendChild(cards.pouchRow);
  list.appendChild(cards.cometRow);
  section.appendChild(cards.lantern);
  section.appendChild(cards.wrap);
  section.appendChild(list);

  const byIdMap = {
    "shop-spark-preview": panel,
    "shop-preview-art": art,
    "shop-preview-title": title,
    "shop-preview-line": line,
    "shop-preview-reset": reset,
    "spark-goods-shelf": section,
  };
  const document = {
    readyState: "complete",
    getElementById: (id) => byIdMap[id] || null,
    createElement: (tag) => new El(tag),
    createTextNode: (text) => String(text),
    addEventListener: () => {},
  };
  const fetch = async (url) => {
    if (url === "assets/data/spark-goods.json") {
      return { ok: true, json: async () => catalogue };
    }
    throw new Error("unexpected fetch " + url);
  };
  const window = { localStorage: local, fetch, document };
  const sandbox = { console, fetch, document, window };
  vm.runInNewContext(companionSource, sandbox);
  window.SparkCompanion = sandbox.SparkCompanion;
  vm.runInNewContext(stallSource, sandbox);
  /* spark-goods.js shares its road as window.SparkStallStage,
   * on the window itself — already standing for the preview. */
  vm.runInNewContext(previewSource, sandbox);
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0));
  return { local, panel, art, title, line, reset, section, cards };
}

/* Plant a keeper: a real companion record, a real goods
 * shelf carrying two bought goods, and a real Whole
 * Record assembled from them by the site's own module. */
function plantKeeper() {
  const seed = Core.makeSeed({ moon: 9, patternDay: 229, kindIndex: 0, nonce: "previewgate" });
  const sparkRecord = Core.newRecord({ seed, name: "", civilDate: "2026-12-02" });
  const shelf = [
    { itemId: lantern.id, obtained: "purchased", chainHash: "abc1234" },
    { itemId: pouch.id, obtained: "purchased", chainHash: "def5678" },
  ];
  const whole = Whole.assembleSiteRecord({
    core: Core, sparkRecord, shelfRaw: JSON.stringify(shelf), albumData: null,
  });
  const wholeText = Whole.compose(whole, Core);
  const storage = makeStorage({
    [RECORD_KEY]: JSON.stringify(sparkRecord),
    [SHELF_KEY]: JSON.stringify(shelf),
    [WHOLE_KEY]: wholeText,
  });
  return { storage, sparkRecord, shelf, wholeText };
}

/* ---------------- the page and the road ---------------- */

test("the shop page carries the panel and loads the one dressing road", () => {
  assert.match(shopHtml, /id="shop-spark-preview"/);
  assert.match(shopHtml, /id="shop-preview-art"/);
  assert.match(shopHtml, /spark-goods\.js\?v=/, "the stall module is loaded");
  assert.match(shopHtml, /shop-spark-preview\.js\?v=/, "the preview script is loaded");
  assert.ok(shopHtml.indexOf('id="shop-spark-preview"') <
    shopHtml.indexOf('id="your-shelf"'),
    "the panel stands above the shelf's own goods");
});

test("the preview road writes nothing: no storage write stands in either script", () => {
  assert.ok(!/localStorage\s*\.\s*setItem|localStorage\s*\.\s*removeItem/.test(previewSource),
    "the preview script holds no storage write");
  assert.match(stallSource, /window\.SparkStallStage/,
    "the stall module shares its figure road");
  assert.match(stallSource, /if \(section\) \{/,
    "the stall boots only where the stall stands");
});

/* ---------------- the keeper's panel ---------------- */

test("a keeper meets their own Spark, wearing what it carries", async () => {
  const { storage } = plantKeeper();
  const { art, title, line, reset } = await runShop(storage);
  assert.equal(title.textContent, "Your Spark");
  assert.match(line.textContent, /wearing what it carries/);
  assert.ok(art.innerHTML.includes("<svg"), "the figure stands");
  assert.ok(art.innerHTML.includes('x="228"'), "the carried lantern is drawn");
  assert.ok(art.innerHTML.includes("q10 14 24 0"), "the carried pouch is drawn");
  assert.equal(reset.hidden, true, "no reset before any preview");
  assert.deepEqual(storage.writes, [], "no write on load");
});

test("tapping a good previews it on the Spark; the reset returns to what it wears", async () => {
  const { storage } = plantKeeper();
  const { art, line, reset, cards } = await runShop(storage);
  cards.wrap.click();
  assert.match(line.textContent, new RegExp("Seeing " + stormWrap.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.ok(art.innerHTML.includes('fill="#e8a33d"'), "the storm wrap's petals ring the Spark");
  assert.ok(art.innerHTML.includes('x="228"'), "what it carries still stands");
  assert.equal(cards.wrap.classList.contains("previewing"), true,
    "the tapped card is marked as the one being seen");
  assert.equal(reset.hidden, false);
  cards.cometRow.click();
  assert.match(line.textContent, /Comet Tail/);
  assert.ok(art.innerHTML.includes("M128 118 L34 96"), "the comet trail is drawn");
  assert.equal(cards.wrap.classList.contains("previewing"), false,
    "the mark moves to the newly tapped good");
  reset.click();
  assert.match(line.textContent, /wearing what it carries/);
  assert.ok(art.innerHTML.includes("q10 14 24 0"), "the carried pouch stands again");
  assert.ok(!art.innerHTML.includes("M128 118 L34 96"), "the preview is cleared");
  assert.equal(reset.hidden, true);
  assert.deepEqual(storage.writes, [], "no write through any preview");
});

test("every shelf good becomes tappable, full cards and compact rows alike", async () => {
  const { storage } = plantKeeper();
  const { section } = await runShop(storage);
  const buttons = section.querySelectorAll(".good-preview-btn");
  assert.equal(buttons.length, 4, "one preview button per good in the harness shelf");
});

/* ---------------- the Update Gate ---------------- */

test("SPARK UPDATE GATE: the planted Whole Record comes out byte-identical through every preview interaction", async () => {
  const { storage, sparkRecord, shelf, wholeText } = plantKeeper();
  const before = {
    record: storage.map.get(RECORD_KEY),
    shelf: storage.map.get(SHELF_KEY),
    whole: storage.map.get(WHOLE_KEY),
  };
  assert.equal(before.whole, wholeText, "the planted Whole Record stands as composed");
  const { reset, cards } = await runShop(storage);
  cards.wrap.click();
  cards.cometRow.click();
  cards.lantern.click();
  cards.pouchRow.click();
  reset.click();
  cards.wrap.click();
  reset.click();
  assert.deepEqual(storage.writes, [],
    "no storage write of any kind through the whole interaction set");
  assert.equal(storage.map.get(RECORD_KEY), before.record,
    "the companion record is byte-identical");
  assert.equal(storage.map.get(SHELF_KEY), before.shelf,
    "the goods shelf is byte-identical");
  assert.equal(storage.map.get(WHOLE_KEY), before.whole,
    "the Whole Record is byte-identical, in and out");
  assert.equal(JSON.stringify(sparkRecord), before.record);
  assert.equal(JSON.stringify(shelf), before.shelf);
});

/* ---------------- the visitor with no record ---------------- */

test("a visitor with no record meets a plainly framed sample Spark", async () => {
  const storage = makeStorage();
  const { art, title, line, cards } = await runShop(storage);
  assert.equal(title.textContent, "A Sample Spark");
  assert.match(line.textContent, /sample Spark stands here, an example only/);
  assert.ok(art.innerHTML.includes("<svg"), "a sample figure stands");
  cards.lantern.click();
  assert.match(line.textContent, /on a sample Spark, an example only/);
  assert.ok(art.innerHTML.includes('x="228"'), "the tapped good is drawn on the sample");
  assert.equal(storage.map.size, 0, "nothing is written for a visitor");
  assert.deepEqual(storage.writes, []);
});

/* ---------------- the record 362 road still stands ---------------- */

test("record 362 regression: a bought good still attaches to the Spark through the shared core", () => {
  const storage = makeStorage({ [SHELF_KEY]: "[]" });
  const entry = ShelfCore.attachGood(storage, lantern.id, lantern,
    { sessionId: "cs_preview_regression" }, { moon: 9, patternDay: 229 });
  assert.ok(entry, "the attach write answers with the entry");
  assert.equal(entry.itemId, lantern.id);
  assert.equal(entry.obtained, "purchased");
  const shelf = ShelfCore.readShelf(storage);
  assert.equal(shelf.length, 1);
  assert.equal(shelf[0].itemId, lantern.id);
  const again = ShelfCore.attachGood(storage, lantern.id, lantern,
    { sessionId: "cs_preview_regression" }, { moon: 9, patternDay: 229 });
  assert.equal(again.itemId, lantern.id, "attaching twice is idempotent");
  assert.equal(ShelfCore.readShelf(storage).length, 1, "still one entry");
});
