/*
 * "Your purchases" on the account page (Dec 1, 2026,
 * "Purchases reach the Spark", Stage E).
 *
 * The row building and the two order-book reads are
 * factored into docs/assets/js/spark-account-purchases.js
 * so these proofs drive the REAL functions: the pure
 * rows (one per stall good, one per shop order, kinds
 * classified by the shop shelf's own ids, newest
 * first, plain day words), the reads (never asked
 * signed out; a refusal or a bad shape is "no
 * answer"), and the page wiring in a vm over a fake
 * DOM — goods rows carry their door to the Companions
 * shelf, a calendar row carries its download link
 * again, a band row carries the forge standing in
 * plain words, and when neither book answers the
 * section does not stand and the page is as it was.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Purchases = require(path.join(
  root, "docs/assets/js/spark-account-purchases.js"));
const pageSource = read("docs/assets/js/spark-account-purchases.js");

const SESSION = "session-double";
const EMAIL = "keeper@example.org";

const STALL_ORDERS = [{
  items: [
    { id: "the-seed-pouch", name: "The Seed Pouch" },
    { id: "the-wayfarers-lantern", name: "The Wayfarer's Lantern" },
  ],
  receivedAt: "2026-11-30T10:00:00.000Z", amountTotalCents: 900,
  currency: "usd", sessionId: "cs_test_stall_1",
}];
const SHOP_ORDERS = [
  {
    item: "tensor-band", shelf: "Tensor Band — Single Band",
    receivedAt: "2026-12-01T09:00:00.000Z", amountTotalCents: 4444,
    currency: "usd", sessionId: "cs_test_shop_1",
  },
  {
    item: "pattern-calendar-2027-2028",
    shelf: "The Pattern Calendar 2027–2028 — A Printable Year of Thirteen Moons (PDF)",
    receivedAt: "2026-12-01T11:00:00.000Z", amountTotalCents: 999,
    currency: "usd", sessionId: "cs_test_shop_2",
    downloadUrl: "https://codexofreality.org/.netlify/functions/calendar-download?token=cal1.double",
  },
];

/* --------------------------- the pure rows --------------------------- */

test("the row kinds are the shop shelf's own ids, classified plainly", async () => {
  const shopCore = await import(
    "../netlify/functions/lib/shop-core.mjs");
  assert.deepEqual(Object.keys(shopCore.SHOP_ITEMS).sort(), [
    ...Object.keys(Purchases.CALENDAR_ITEM_IDS),
    ...Object.keys(Purchases.BAND_ITEM_IDS),
  ].sort(), "the client's kind ids are exactly the shop record's item ids");
  assert.equal(Purchases.shopKind(Purchases.CALENDAR_ITEM_ID), "calendar");
  assert.equal(Purchases.shopKind("pattern-calendar-2026-2027"), "calendar");
  assert.equal(Purchases.shopKind("tensor-band"), "band");
  assert.equal(Purchases.shopKind("tensor-band-pair"), "band");
  assert.equal(Purchases.shopKind("anything-else"), "shop");
});

test("purchaseRows: one row per good and per shop order, newest first", () => {
  const rows = Purchases.purchaseRows({
    stallOrders: STALL_ORDERS, shopOrders: SHOP_ORDERS,
  });
  assert.deepEqual(rows.map((r) => [r.kind, r.name]), [
    ["calendar", SHOP_ORDERS[1].shelf],
    ["band", "Tensor Band — Single Band"],
    ["goods", "The Seed Pouch"],
    ["goods", "The Wayfarer's Lantern"],
  ]);
  assert.equal(rows[0].downloadUrl, SHOP_ORDERS[1].downloadUrl);
  assert.equal(rows[1].downloadUrl, "");
  /* A book that gave no answer names nothing. */
  assert.deepEqual(Purchases.purchaseRows({ stallOrders: null, shopOrders: null }), []);
  assert.equal(Purchases.purchaseRows({ stallOrders: STALL_ORDERS }).length, 2);
});

test("dateWords: an order's day in plain words; anything else is empty", () => {
  assert.equal(Purchases.dateWords("2026-12-01T11:00:00.000Z"), "1 December 2026");
  assert.equal(Purchases.dateWords("2026-11-30T10:00:00.000Z"), "30 November 2026");
  assert.equal(Purchases.dateWords(""), "");
  assert.equal(Purchases.dateWords("not a day"), "");
  assert.equal(Purchases.dateWords(null), "");
});

/* --------------------------- the reads --------------------------- */

function fakeWin({ session, answers } = {}) {
  const calls = [];
  const store = new Map();
  if (session) store.set("sof.account.session.v1", session);
  store.set("sof.account.email.v1", EMAIL);
  return {
    calls,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
    fetch: (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      const answer = answers && answers[url];
      if (!answer) return Promise.reject(new Error("unreachable double"));
      return Promise.resolve({
        ok: answer.status !== 401,
        json: () => Promise.resolve(answer.payload),
      });
    },
  };
}

test("loadOrders never asks either book signed out", async () => {
  const win = fakeWin({ session: "" });
  const got = await Purchases.loadOrders(win);
  assert.deepEqual(got, { stall: null, shop: null });
  assert.equal(win.calls.length, 0);
});

test("loadOrders asks both books with the session; the shop is asked with the keeper's email", async () => {
  const win = fakeWin({
    session: SESSION,
    answers: {
      "/.netlify/functions/stall": { payload: { ok: true, orders: STALL_ORDERS } },
      "/.netlify/functions/shop": { payload: { ok: true, orders: SHOP_ORDERS } },
    },
  });
  const got = await Purchases.loadOrders(win);
  assert.deepEqual(got, { stall: STALL_ORDERS, shop: SHOP_ORDERS });
  const byUrl = Object.fromEntries(win.calls.map((c) => [c.url, c.body]));
  assert.equal(byUrl["/.netlify/functions/stall"].action, "my-orders");
  assert.equal(byUrl["/.netlify/functions/stall"].session, SESSION);
  assert.equal(byUrl["/.netlify/functions/shop"].action, "my-orders");
  assert.equal(byUrl["/.netlify/functions/shop"].session, SESSION);
  assert.equal(byUrl["/.netlify/functions/shop"].email, EMAIL);
});

test("loadOrders: a refused or malformed answer is no answer, book by book", async () => {
  const win = fakeWin({
    session: SESSION,
    answers: {
      "/.netlify/functions/stall": { status: 401, payload: { ok: false, reason: "session" } },
      "/.netlify/functions/shop": { payload: { ok: true, orders: SHOP_ORDERS } },
    },
  });
  const got = await Purchases.loadOrders(win);
  assert.equal(got.stall, null);
  assert.deepEqual(got.shop, SHOP_ORDERS);
});

/* --------------------------- the page wiring (vm) --------------------------- */

class El {
  constructor(tag) {
    this.tagName = String(tag || "div").toUpperCase();
    this.children = [];
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.href = "";
  }
  get firstChild() { return this.children[0] || null; }
  appendChild(c) { this.children.push(c); return c; }
  removeChild(c) {
    const i = this.children.indexOf(c);
    if (i >= 0) this.children.splice(i, 1);
    return c;
  }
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

async function runPage({ session, answers } = {}) {
  const box = new El("div");
  box.hidden = true;
  const list = new El("ul");
  const win = fakeWin({ session, answers });
  win.document = {
    getElementById: (id) =>
      id === "acct-purchases" ? box : id === "acct-purchases-list" ? list : null,
    createElement: (tag) => new El(tag),
    createTextNode: (text) => String(text),
  };
  const sandbox = {
    window: win, self: win, module: undefined, console,
    Promise, JSON, Object, Array, String, Number,
  };
  win.window = win;
  vm.createContext(sandbox);
  vm.runInContext(pageSource, sandbox);
  const stood = await win.SparkAccountPurchases.load(win);
  return { box, list, stood, win };
}

const BOTH_ANSWER = {
  "/.netlify/functions/stall": { payload: { ok: true, orders: STALL_ORDERS } },
  "/.netlify/functions/shop": { payload: { ok: true, orders: SHOP_ORDERS } },
};

test("the page: signed in, both books answer — every kind stands with its useful act", async () => {
  const { box, list, stood } = await runPage({
    session: SESSION, answers: BOTH_ANSWER,
  });
  assert.equal(stood, true);
  assert.equal(box.hidden, false);
  const rows = list.children;
  assert.equal(rows.length, 4);
  const texts = rows.map((r) => r.textContent + r.texts().join(""));
  /* Calendar first (newest): name, day, the download again. */
  assert.match(texts[0], /Pattern Calendar/);
  assert.match(texts[0], /bought 1 December 2026/);
  const calLink = rows[0].findAll("A")[0];
  assert.equal(calLink.textContent, "Download your calendar again");
  assert.equal(calLink.href, SHOP_ORDERS[1].downloadUrl);
  /* The band: name, day, the forge standing in plain words. */
  assert.match(texts[1], /Tensor Band — Single Band/);
  assert.match(texts[1], /The forge has your order/);
  assert.match(texts[1], /confirmed with you by email before the forge/);
  assert.equal(rows[1].findAll("A").length, 0);
  /* The goods: name, day, and the door to the Companions shelf. */
  for (const i of [2, 3]) {
    const door = rows[i].findAll("A")[0];
    assert.equal(door.textContent, "See it with your Spark");
    assert.equal(door.href, "./companions.html#what-you-have");
  }
  assert.match(texts[2], /The Seed Pouch/);
  assert.match(texts[2], /bought 30 November 2026/);
});

test("the page: when neither book can answer, the section does not stand", async () => {
  const { box, list, stood } = await runPage({
    session: SESSION,
    answers: {
      "/.netlify/functions/stall": { status: 401, payload: { ok: false, reason: "session" } },
      "/.netlify/functions/shop": { status: 401, payload: { ok: false, reason: "session" } },
    },
  });
  assert.equal(stood, false);
  assert.equal(box.hidden, true);
  assert.equal(list.children.length, 0);
});

test("the page: signed out, nothing is asked and nothing stands", async () => {
  const { box, stood, win } = await runPage({ session: "", answers: BOTH_ANSWER });
  assert.equal(stood, false);
  assert.equal(box.hidden, true);
  assert.equal(win.calls.length, 0);
});

test("the page: both books answer with nothing bought — the plain line stands", async () => {
  const { box, list, stood } = await runPage({
    session: SESSION,
    answers: {
      "/.netlify/functions/stall": { payload: { ok: true, orders: [] } },
      "/.netlify/functions/shop": { payload: { ok: true, orders: [] } },
    },
  });
  assert.equal(stood, true);
  assert.equal(box.hidden, false);
  assert.equal(list.children.length, 1);
  assert.match(list.children[0].textContent, /Nothing bought yet/);
});

/* --------------------------- wiring pins --------------------------- */

test("wiring: the account page loads the script, seats the section in the signed-in block, and calls load on render", () => {
  const htmlPage = read("docs/account.html");
  // CSP cure (Dec 25, 2026): the page's own wiring script moved to an
  // external file under assets/js/inline/; read it with the page.
  const html = htmlPage + "\n" + [...htmlPage.matchAll(/src="assets\/js\/inline\/([a-f0-9]+\.js)"/g)]
    .map((m) => read("docs/assets/js/inline/" + m[1])).join("\n");
  assert.match(html, /spark-account-purchases\.js/);
  const signedIn = html.indexOf('id="signed-in"');
  const purchases = html.indexOf('id="acct-purchases"');
  const after = html.indexOf("Bring your Spark from the app");
  assert.ok(signedIn >= 0 && purchases > signedIn && purchases < after,
    "the purchases section stands inside the signed-in block");
  assert.match(html, /id="acct-purchases-list"/);
  assert.match(html, /SparkAccountPurchases\.load\(\)/);
});

test("wiring: the shop checkout carries the keeper's session, read through the shared core", () => {
  const checkout = read("docs/assets/js/shop-checkout.js");
  assert.match(checkout, /session: keeperSession\(\)/);
  assert.match(checkout, /SparkGoodsShelfCore/);
  assert.match(checkout, /core\.keeperSession\(window\)/);
  const shop = read("docs/shop.html");
  assert.match(shop, /spark-goods-shelf-core\.js/,
    "the shared core stands on shop.html for the session read");
  assert.match(shop, /shop-checkout\.js/);
});
