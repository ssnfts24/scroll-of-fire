"use strict";

/*
 * Your purchases, on the account page (Dec 1, 2026,
 * "Purchases reach the Spark", Stage E).
 *
 * A signed-in keeper's account page shows what they
 * have bought, read back from the two order books:
 * the stall's my-orders (Spark goods) and the shop's
 * my-orders (the shelf pieces). Each row names the
 * thing and its day, and carries its useful act:
 *   - a good: a door to the Companions shelf, where
 *     it can be put on the Spark;
 *   - the Pattern Calendar: its download link again,
 *     minted by the shop for this keeper's own order;
 *   - a Tensor Band: its standing in plain words —
 *     the forge has the order, and sizing and finish
 *     are confirmed by email before the forge.
 *
 * Fail-closed, like its neighbours: signed out, the
 * reads are never asked; when neither book can
 * answer, the section does not stand and the page
 * stands exactly as it stood. Nothing is written —
 * this page reads orders, it never touches a record.
 *
 * The pure pieces (the row building, the day words)
 * stand apart from the page so the node suite drives
 * them directly (tests/account-purchases.test.js).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.SparkAccountPurchases = api;
})(typeof self !== "undefined" ? self : this, function () {
  var SESSION_KEY = "sof.account.session.v1";
  var EMAIL_KEY = "sof.account.email.v1";
  var SPARK_KEY = "sof.spark.v1";
  /* The shop shelf's pieces, by the ids shop-core's
   * SHOP_ITEMS names — the calendar is the delivered
   * piece; the two bands are the forge pieces. */
  var CALENDAR_ITEM_ID = "pattern-calendar-2027-2028";
  var CALENDAR_ITEM_IDS = {
    "pattern-calendar-2027-2028": 1, "pattern-calendar-2026-2027": 1,
  };
  var BAND_ITEM_IDS = { "tensor-band": 1, "tensor-band-pair": 1 };
  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

  function shopKind(item) {
    if (CALENDAR_ITEM_IDS[item]) return "calendar";
    if (BAND_ITEM_IDS[item]) return "band";
    return "shop";
  }

  /* An order's day, in plain words — "1 December
   * 2026" — read from the day the order itself names.
   * Anything that does not read as a day is "". */
  function dateWords(iso) {
    var m = typeof iso === "string"
      && /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
    if (!m) return "";
    var month = MONTHS[Number(m[2]) - 1];
    if (!month) return "";
    return Number(m[3]) + " " + month + " " + m[1];
  }

  /* Both books' lean rows become one list of
   * purchases, newest first: one row per good in a
   * stall order, one row per shop order. A book that
   * gave no answer (null) simply names nothing. */
  function purchaseRows(input) {
    input = input || {};
    var rows = [];
    var stall = Array.isArray(input.stallOrders) ? input.stallOrders : [];
    var shop = Array.isArray(input.shopOrders) ? input.shopOrders : [];
    stall.forEach(function (order) {
      if (!order || !Array.isArray(order.items)) return;
      order.items.forEach(function (it) {
        if (!it || !it.id) return;
        rows.push({
          kind: "goods", name: it.name || it.id,
          receivedAt: order.receivedAt || "", downloadUrl: "",
        });
      });
    });
    shop.forEach(function (order) {
      if (!order || !order.item) return;
      rows.push({
        kind: shopKind(order.item), name: order.shelf || order.item,
        receivedAt: order.receivedAt || "",
        downloadUrl: order.downloadUrl || "",
      });
    });
    rows.sort(function (a, b) {
      return a.receivedAt < b.receivedAt ? 1
        : a.receivedAt > b.receivedAt ? -1 : 0;
    });
    return rows;
  }

  /* ---- the keeper's standing, read the accounts way ----
   * SparkAccount when it stands on the page, else the
   * storage keys it holds the session and email under.
   * Nothing new is stored — only read. */
  function keeperSession(win) {
    try {
      if (win.SparkAccount && typeof win.SparkAccount.session === "function") {
        return win.SparkAccount.session() || "";
      }
      return win.localStorage.getItem(SESSION_KEY) || "";
    } catch (e) { return ""; }
  }
  function keeperEmail(win) {
    try {
      if (win.SparkAccount && typeof win.SparkAccount.email === "function") {
        return win.SparkAccount.email() || "";
      }
      return win.localStorage.getItem(EMAIL_KEY) || "";
    } catch (e) { return ""; }
  }
  function keeperPassport(win) {
    try {
      var Core = win.SparkCompanion;
      if (!Core || !Core.passportCodeFor) return "";
      var raw = win.localStorage.getItem(Core.STORAGE_KEY || SPARK_KEY);
      return raw ? Core.passportCodeFor(JSON.parse(raw)) || "" : "";
    } catch (e) { return ""; }
  }

  /* One book's answer: its orders, or null — null
   * means "no answer" (refused, unreachable, a bad
   * shape), and the caller stands as it stood. */
  function askBook(win, fn, body) {
    return win.fetch("/.netlify/functions/" + fn, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }).then(function (res) { return res && res.ok ? res.json() : null; })
      .then(function (out) {
        return out && out.ok && Array.isArray(out.orders) ? out.orders : null;
      })
      .catch(function () { return null; });
  }

  /* Both books, asked together. Never asked signed
   * out: without a session there is no one to ask for. */
  function loadOrders(win) {
    if (!win || typeof win.fetch !== "function") {
      return Promise.resolve({ stall: null, shop: null });
    }
    var session = keeperSession(win);
    if (!session) return Promise.resolve({ stall: null, shop: null });
    return Promise.all([
      askBook(win, "stall", {
        action: "my-orders", session: session,
        passport: keeperPassport(win),
      }),
      askBook(win, "shop", {
        action: "my-orders", session: session,
        email: keeperEmail(win),
      }),
    ]).then(function (r) { return { stall: r[0], shop: r[1] }; });
  }

  /* ---- the page wiring (the account page only) ---- */
  var loadedFor = "";
  function renderRows(doc, list, rows) {
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!rows.length) {
      var none = doc.createElement("li");
      none.textContent = "Nothing bought yet — when you buy " +
        "something, it stands here.";
      list.appendChild(none);
      return;
    }
    rows.forEach(function (row) {
      var li = doc.createElement("li");
      var day = dateWords(row.receivedAt);
      li.textContent = row.name + (day ? " — bought " + day : "");
      if (row.kind === "goods") {
        li.appendChild(doc.createTextNode(" · "));
        var door = doc.createElement("a");
        door.href = "./companions.html#what-you-have";
        door.textContent = "See it with your Spark";
        li.appendChild(door);
      } else if (row.kind === "calendar" && row.downloadUrl) {
        li.appendChild(doc.createTextNode(" · "));
        var again = doc.createElement("a");
        again.href = row.downloadUrl;
        again.textContent = "Download your calendar again";
        li.appendChild(again);
      } else if (row.kind === "band") {
        var standing = doc.createElement("span");
        standing.textContent = " The forge has your order — sizing " +
          "and finish are confirmed with you by email before the " +
          "forge, and your piece is then made by hand.";
        li.appendChild(standing);
      }
      list.appendChild(li);
    });
  }

  /* Stands the section for the signed-in keeper. The
   * account page's own render calls this whenever it
   * shows the signed-in face; it answers once per
   * session, and when neither book can answer it
   * leaves the section folded — the page stands
   * exactly as it stood. */
  function load(win) {
    win = win || (typeof window !== "undefined" ? window : null);
    if (!win || !win.document) return Promise.resolve(false);
    var box = win.document.getElementById("acct-purchases");
    var list = win.document.getElementById("acct-purchases-list");
    if (!box || !list) return Promise.resolve(false);
    var session = keeperSession(win);
    if (!session || loadedFor === session) {
      return Promise.resolve(!!session && loadedFor === session);
    }
    return loadOrders(win).then(function (got) {
      if (got.stall === null && got.shop === null) return false;
      loadedFor = session;
      renderRows(win.document, list, purchaseRows({
        stallOrders: got.stall, shopOrders: got.shop,
      }));
      box.hidden = false;
      return true;
    }).catch(function () { return false; });
  }

  return {
    CALENDAR_ITEM_ID, CALENDAR_ITEM_IDS, BAND_ITEM_IDS, shopKind, dateWords,
    purchaseRows, keeperSession, keeperEmail, keeperPassport,
    loadOrders, load,
  };
});
