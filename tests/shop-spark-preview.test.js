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
 *  - a visitor with no record meets the sample cast framed
 *    BY NAME (Kalo on the plain stage; the member a tapped
 *    good brings forward is named too), never as their own;
 *  - Aaron's pre-merge ruling (Dec 2, 2026): the shop page
 *    loads the account road, and the window's first drawing
 *    waits for the account record sync — a signed-in keeper
 *    whose Spark the account seats on an empty device meets
 *    THEIR OWN Spark in the window, drawn from the seated
 *    record's seed, never a sample;
 *  - THE SPARK UPDATE GATE: a planted Whole Record, the
 *    companion record, and the goods shelf go in and come
 *    out byte-identical through every preview interaction,
 *    and no storage write of any kind happens on this road;
 *  - the record 362 road still stands: the shared core's
 *    attachGood writes a bought good onto the shelf as
 *    purchased, the way "Put on my Spark" writes it;
 *  - the good's own view (Dec 7, 2026, Aaron's phone
 *    report: "digital items I cannot select. It selects
 *    the whole box"): NO click listener stands on a card
 *    — a tap on the card's body selects and changes
 *    nothing. Each good carries two named controls: the
 *    preview button (which also brings the panel into
 *    view, so its answer is seen on a phone) and "View
 *    the good", which opens the good's own view — the
 *    good worn in full, the stall's price line with the
 *    price Embers take it to at the Stall, and the road
 *    to take it at the Stall. Since the Ember remodel
 *    (Dec 8, 2026) every priced good carries that floor
 *    line, editions included; only an earned good
 *    carries none, and says so instead. The view opens
 *    and closes (button, backdrop, Escape) with no
 *    storage write of any kind — the Update Gate is
 *    re-pinned over the whole new interaction set.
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
const ribbon = byId("the-long-ribbon");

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
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolledIntoView = true; }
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

async function runShop(storage, opts) {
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
    ribbon: goodCard(ribbon.id, false),
    pouchRow: goodCard(pouch.id, true),
    cometRow: goodCard(comet.id, true),
  };
  const list = new El("ul");
  list.className = "catalogue-list";
  list.appendChild(cards.pouchRow);
  list.appendChild(cards.cometRow);
  section.appendChild(cards.lantern);
  section.appendChild(cards.wrap);
  section.appendChild(cards.ribbon);
  section.appendChild(list);

  const byIdMap = {
    "shop-spark-preview": panel,
    "shop-preview-art": art,
    "shop-preview-title": title,
    "shop-preview-line": line,
    "shop-preview-reset": reset,
    "spark-goods-shelf": section,
  };
  const docListeners = {};
  const document = {
    readyState: "complete",
    body: new El("body"),
    getElementById: (id) => byIdMap[id] || null,
    createElement: (tag) => new El(tag),
    createTextNode: (text) => String(text),
    addEventListener: (type, fn) => {
      (docListeners[type] = docListeners[type] || []).push(fn);
    },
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
  if (opts && opts.dealerReady) {
    /* A fake account record dealer, standing where the real
     * spark-account-record.js would: its ready promise is
     * the sign-in sync the window waits for. The fake seats
     * the keeper the way the real sync seats an empty device
     * (the account's record lands on the device through the
     * dealer's own writes), then resolves. */
    window.SparkAccountRecord = { ready: opts.dealerReady(local) };
  }
  vm.runInNewContext(previewSource, sandbox);
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0));
  return { local, window, panel, art, title, line, reset, section, cards, document, docListeners };
}

/* The two named controls a good carries (Dec 7, 2026). */
const previewBtn = (card) => card.querySelector(".good-preview-btn");
const viewBtn = (card) => card.querySelector(".good-view-btn");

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

/* Plant an account-held keeper: the device starts EMPTY,
 * and the fake dealer's sync seats the account's record on
 * it — a companion record and its goods shelf, the shape
 * the real restore leaves behind (spark-account-record.js
 * seats the record from the stored Whole Record's passport
 * and applies what it carries). The fixture is a test
 * Spark, never Aaron's own. */
function plantAccountKeeper(seedOpts) {
  const seed = Core.makeSeed(seedOpts ||
    { moon: 5, patternDay: 120, kindIndex: 3, nonce: "accountseated" });
  const sparkRecord = Core.newRecord({ seed, name: "", civilDate: "2026-12-02" });
  const companion = Core.generate(seed);
  const shelf = [
    { itemId: lantern.id, obtained: "purchased", chainHash: "fed4321" },
  ];
  const dealerReady = (storage) => new Promise((resolve) => {
    setTimeout(() => {
      storage.setItem(RECORD_KEY, JSON.stringify(sparkRecord));
      storage.setItem(SHELF_KEY, JSON.stringify(shelf));
      resolve({ ok: true, restored: true });
    }, 0);
  });
  return { dealerReady, sparkRecord, companion, shelf, seed };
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

test("the shop page loads the account road ahead of the preview, so the sync can seat the Spark", () => {
  /* Aaron's pre-merge ruling: the sample stood in the
   * window for a signed-in keeper because the account
   * record sync never ran on the shop page. The page now
   * carries the same account stack the Companions and
   * account pages carry, ahead of the window's script. */
  const at = (name) => shopHtml.indexOf(name);
  for (const mod of ["spark-whole-record.js", "spark-account.js",
    "spark-account-record.js"]) {
    assert.ok(at(mod) > -1, mod + " is loaded on the shop page");
    assert.ok(at(mod) < at("shop-spark-preview.js"),
      mod + " loads ahead of the preview script");
  }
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

test("the preview button previews the good on the Spark; the reset returns to what it wears", async () => {
  const { storage } = plantKeeper();
  const { art, line, reset, cards, panel } = await runShop(storage);
  previewBtn(cards.wrap).click();
  assert.match(line.textContent, new RegExp("Seeing " + stormWrap.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.ok(art.innerHTML.includes('fill="#e8a33d"'), "the storm wrap's petals ring the Spark");
  assert.ok(art.innerHTML.includes('x="228"'), "what it carries still stands");
  assert.equal(cards.wrap.classList.contains("previewing"), true,
    "the previewed card is marked as the one being seen");
  assert.equal(panel.scrolledIntoView, true,
    "the panel is brought into view, so the tap's answer is seen on a phone");
  assert.equal(reset.hidden, false);
  previewBtn(cards.cometRow).click();
  assert.match(line.textContent, /Comet Tail/);
  assert.ok(art.innerHTML.includes("M128 118 L34 96"), "the comet trail is drawn");
  assert.equal(cards.wrap.classList.contains("previewing"), false,
    "the mark moves to the newly previewed good");
  reset.click();
  assert.match(line.textContent, /wearing what it carries/);
  assert.ok(art.innerHTML.includes("q10 14 24 0"), "the carried pouch stands again");
  assert.ok(!art.innerHTML.includes("M128 118 L34 96"), "the preview is cleared");
  assert.equal(reset.hidden, true);
  assert.deepEqual(storage.writes, [], "no write through any preview");
});

test("every shelf good carries its two named controls, full cards and compact rows alike", async () => {
  const { storage } = plantKeeper();
  const { section } = await runShop(storage);
  assert.equal(section.querySelectorAll(".good-preview-btn").length, 5,
    "one preview button per good in the harness shelf");
  assert.equal(section.querySelectorAll(".good-view-btn").length, 5,
    "one view button per good in the harness shelf");
});

/* ---------------- the whole box is not a tap target ---------------- */

test("a tap on the card's body selects nothing and changes nothing (Dec 7, 2026)", async () => {
  const { storage } = plantKeeper();
  const { art, line, cards, panel, section } = await runShop(storage);
  const baseLine = line.textContent;
  const baseArt = art.innerHTML;
  cards.wrap.click();
  cards.lantern.click();
  cards.pouchRow.click();
  cards.cometRow.click();
  assert.equal(line.textContent, baseLine, "the panel's words do not move");
  assert.equal(art.innerHTML, baseArt, "the figure does not move");
  assert.equal(panel.scrolledIntoView, undefined, "the panel is not summoned");
  assert.equal(section.querySelectorAll(".previewing").length, 0,
    "no card is marked as selected");
  assert.deepEqual(storage.writes, [], "no write");
});

/* ---------------- the good's own view ---------------- */

test("the good's own view: the good worn in full, its price and Ember floor line, and the road to the Stall", async () => {
  const { storage } = plantKeeper();
  const { section, cards, document } = await runShop(storage);
  const view = document.body.querySelector(".shop-good-view");
  assert.ok(view, "the view stands built on the body");
  assert.equal(view.hidden, true, "and stands closed until it is opened");
  viewBtn(cards.lantern).click();
  assert.equal(view.hidden, false, "the view button opens it");
  assert.equal(document.body.classList.contains("shop-good-view-open"), true,
    "the body carries the open mark the seat-yield rule answers");
  assert.equal(view.querySelector(".shop-good-view-name").textContent, lantern.name);
  const price = view.querySelector(".shop-good-view-price").textContent;
  assert.match(price, /Keeper · \$7 catalogue · with Embers, as low as \$1\.99/,
    "the stall's price line, with the price Embers take the good to: " + price);
  const art = view.querySelector(".shop-good-view-art");
  assert.ok(art.innerHTML.includes("<svg"), "the figure stands in the view");
  assert.ok(art.innerHTML.includes('x="228"'), "the good itself is drawn on the Spark");
  const link = view.querySelector(".shop-good-view-link");
  assert.equal(link.href, "companions.html#spark-stall",
    "the road to take it stands in the view");
  assert.equal(link.hidden, false);
  view.querySelector(".shop-good-view-close").click();
  assert.equal(view.hidden, true, "the Close button closes it");
  assert.equal(document.body.classList.contains("shop-good-view-open"), false,
    "the open mark leaves with it");
  assert.deepEqual(storage.writes, [], "no write through the view");
});

test("every priced good carries its Ember floor line, editions included (the remodel)", async () => {
  /* Re-pinned Dec 8, 2026: under the old law the Long
   * Ribbon, an edition, carried no Embers line and its
   * view said "no Embers price". Under the remodel the
   * floor follows the PRICE, not the item — a $19
   * Heirloom good floors at $4.99 like any other — so
   * the ribbon carries the line, and its view names
   * the floor plainly. */
  const { storage } = plantKeeper();
  const { section, cards, document } = await runShop(storage);
  assert.ok(cards.ribbon.querySelector(".good-ember-line"),
    "the Long Ribbon (an edition, $19) carries its Ember floor line now");
  assert.equal(cards.ribbon.querySelector(".good-ember-line").textContent,
    "Embers take it to $4.99 at the Stall");
  assert.ok(cards.lantern.querySelector(".good-ember-line"),
    "the lantern carries its Embers line");
  assert.equal(cards.lantern.querySelector(".good-ember-line").textContent,
    "Embers take it to $1.99 at the Stall");
  viewBtn(cards.ribbon).click();
  const view = document.body.querySelector(".shop-good-view");
  assert.equal(view.hidden, false);
  assert.match(view.querySelector(".shop-good-view-price").textContent,
    /Heirloom · \$19 catalogue · with Embers, as low as \$4\.99/,
    "the view names the floor plainly");
  assert.ok(!/no Embers price/.test(
    view.querySelector(".shop-good-view-price").textContent),
    "the retired standing is spoken nowhere");
  assert.equal(view.querySelector(".shop-good-view-link").hidden, false,
    "the dollar road to the Stall still stands");
});

test("Escape closes the good's view; a tap on the backdrop closes it too", async () => {
  const { storage } = plantKeeper();
  const { section, cards, docListeners, document } = await runShop(storage);
  const view = document.body.querySelector(".shop-good-view");
  viewBtn(cards.lantern).click();
  assert.equal(view.hidden, false);
  (docListeners.keydown || []).forEach((fn) => fn({ key: "Escape" }));
  assert.equal(view.hidden, true, "Escape closes it");
  viewBtn(cards.lantern).click();
  assert.equal(view.hidden, false);
  view.click();
  assert.equal(view.hidden, true, "a tap on the backdrop itself closes it");
});

/* ------------- the account-seated keeper ------------- */

test("a signed-in keeper whose Spark the account seats meets their own Spark, not a sample", async () => {
  const storage = makeStorage(); // the device starts empty
  const { dealerReady, companion } = plantAccountKeeper();
  const { art, title, line, section } = await runShop(storage, { dealerReady });
  assert.equal(title.textContent, "Your Spark",
    "the window waited for the sync and seated the keeper");
  assert.ok(line.textContent.includes(companion.name),
    "the line names the keeper's own Spark");
  assert.ok(!/sample/i.test(title.textContent + " " + line.textContent),
    "no sample is spoken of in the keeper state");
  assert.ok(art.innerHTML.includes("<svg"), "the figure stands");
  assert.ok(art.innerHTML.includes('x="228"'),
    "what the seated record carries is drawn (the lantern)");
  const buttons = section.querySelectorAll(".good-preview-btn");
  assert.ok(buttons.length > 0);
  assert.equal(buttons[0].textContent, "See it on your Spark",
    "the buttons speak of the keeper's Spark in the keeper state");
});

test("the seated keeper's figure is derived from the seated record's seed", async () => {
  const a = plantAccountKeeper(
    { moon: 5, patternDay: 120, kindIndex: 3, nonce: "accountseated" });
  const runA = await runShop(makeStorage(), { dealerReady: a.dealerReady });
  const b = plantAccountKeeper(
    { moon: 2, patternDay: 40, kindIndex: 0, nonce: "accountseated" });
  const runB = await runShop(makeStorage(), { dealerReady: b.dealerReady });
  assert.notEqual(a.companion.name, b.companion.name,
    "the two fixture Sparks are different Sparks");
  assert.ok(runA.line.textContent.includes(a.companion.name));
  assert.ok(runB.line.textContent.includes(b.companion.name));
  assert.notEqual(runA.art.innerHTML, runB.art.innerHTML,
    "change the seed and the drawn Spark changes");
  assert.ok(!/Kalo/.test(runA.title.textContent + runA.line.textContent),
    "a sample's name never stands for a record holder");
  assert.ok(!/Kalo/.test(runB.title.textContent + runB.line.textContent),
    "a sample's name never stands for a record holder");
});

test("UPDATE GATE, account-seated state: previews add no write and the seated record stands byte-identical", async () => {
  const storage = makeStorage();
  const { dealerReady } = plantAccountKeeper();
  const { reset, cards } = await runShop(storage, { dealerReady });
  const seatedRecord = storage.map.get(RECORD_KEY);
  const seatedShelf = storage.map.get(SHELF_KEY);
  assert.ok(seatedRecord, "the sync seated the record before the window drew");
  const writesAfterSeating = storage.writes.length;
  assert.ok(writesAfterSeating > 0,
    "the seating writes are the dealer's own (the account road's act)");
  previewBtn(cards.wrap).click();
  previewBtn(cards.cometRow).click();
  previewBtn(cards.lantern).click();
  reset.click();
  assert.equal(storage.writes.length, writesAfterSeating,
    "no further write of any kind through the preview interactions");
  assert.equal(storage.map.get(RECORD_KEY), seatedRecord,
    "the seated companion record is byte-identical");
  assert.equal(storage.map.get(SHELF_KEY), seatedShelf,
    "the seated goods shelf is byte-identical");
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
  const { reset, cards, section, document } = await runShop(storage);
  previewBtn(cards.wrap).click();
  previewBtn(cards.cometRow).click();
  previewBtn(cards.lantern).click();
  previewBtn(cards.pouchRow).click();
  reset.click();
  previewBtn(cards.wrap).click();
  reset.click();
  cards.wrap.click(); // the card's body: no act stands there anymore
  const view = document.body.querySelector(".shop-good-view");
  viewBtn(cards.lantern).click();
  assert.equal(view.hidden, false, "the good's view opens inside the Gate set");
  view.querySelector(".shop-good-view-close").click();
  assert.equal(view.hidden, true);
  viewBtn(cards.ribbon).click();
  view.click(); // the backdrop closes it
  assert.equal(view.hidden, true);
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

test("a visitor with no record meets the sample cast, framed by name", async () => {
  const storage = makeStorage();
  const { window, art, title, line, cards, section } = await runShop(storage);
  /* The plain stage stands cast member 0, grown from the
   * stall's own sample seeds: Kalo, named the way the site
   * names the cast on the homepage and at the Hearth. */
  assert.equal(title.textContent, "Kalo, a sample Spark");
  assert.match(line.textContent,
    /Kalo is a sample Spark, one of the sample cast, standing here as an example only/);
  assert.ok(art.innerHTML.includes("<svg"), "a sample figure stands");
  const buttons = section.querySelectorAll(".good-preview-btn");
  assert.ok(buttons.length > 0);
  assert.equal(buttons[0].textContent, "See it on a sample Spark",
    "a sample is never offered under the words 'your Spark'");
  /* Tapping a good brings forward the cast member the
   * stall's own hash chooses for that good — and the line
   * names that member, so the figure never changes
   * identity in silence. */
  const lanternSample = window.SparkStallStage.sampleFor(lantern);
  assert.ok(lanternSample && lanternSample.name, "the cast member has a name");
  previewBtn(cards.lantern).click();
  assert.equal(title.textContent, lanternSample.name + ", a sample Spark");
  assert.ok(line.textContent.includes(
    "on " + lanternSample.name + ", a sample Spark, an example only"));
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
