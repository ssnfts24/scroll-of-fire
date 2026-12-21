/* Your Shelf — the keeper's carried goods, reflected
 * on the shop page (redesign amendment, Nov 30, 2026).
 *
 * READ ONLY, and read the way the Stall reads: the
 * goods shelf at sof.spark.goods.v1 — the shelf the
 * Whole Record assembles its goods from — holds one
 * entry per carried good ({itemId, obtained, ...}).
 * Names are resolved against the standing catalogue
 * (assets/data/spark-goods.json); nothing is written,
 * nothing is transferred, and the display is presence
 * only, like everything the goods are.
 *
 * Stage D (Dec 1, 2026, "Purchases reach the Spark"):
 * when the keeper is signed in, the shelf also reads
 * their recorded orders (the stall's my-orders read,
 * through the shared goods-shelf core) and shows the
 * goods that are theirs but not yet on this device as
 * "Yours — waiting to be put on your Spark", each with
 * a door to the Companions shelf, where the putting-on
 * act lives. This page still only shows and points —
 * the shop's charter. Signed out, or when the stall
 * cannot answer, the script behaves exactly as it
 * always has: the device goods, and nothing invented.
 *
 * With no record on this device, the printed line
 * stands: the page says plainly where the goods would
 * stand, and invents none.
 */
(function () {
  "use strict";

  /* The packed data road (assets/js/packed-data.js): the site's
   * large data files are tried in packed tiny-mark form first
   * and fall back to the plain file on any refusal. The loader
   * is fetched on demand beside this file; a data URL that is
   * not a packed surface goes straight to the plain road. */
  var __packedDataReady = null;
  function packedFetch(url, opts) {
    if (!/assets\/data\/[a-z0-9-]+\.json($|[?#])/.test(String(url))) return fetch(url, opts);
    if (window.CodexPackedData) return window.CodexPackedData.fetch(url, opts);
    if (!__packedDataReady) {
      __packedDataReady = new Promise(function (resolve) {
        var done = false;
        var finish = function () { if (!done) { done = true; resolve(); } };
        try {
          var base = "";
          var tags = document.getElementsByTagName("script");
          for (var i = 0; i < tags.length; i++) {
            var m = /^(.*\/assets\/js\/)/.exec(tags[i].src || "");
            if (m) { base = m[1]; break; }
          }
          var s = document.createElement("script");
          s.src = base + "packed-data.js";
          s.onload = finish;
          s.onerror = finish;
          document.head.appendChild(s);
          setTimeout(finish, 1500);
        } catch (e) { finish(); }
      });
    }
    return __packedDataReady.then(function () {
      return window.CodexPackedData ? window.CodexPackedData.fetch(url, opts) : fetch(url, opts);
    });
  }

  function init() {
    var box = document.getElementById("your-shelf");
    var list = document.getElementById("your-shelf-list");
    if (!box || !list) return;
    var Core = window.SparkGoodsShelfCore || null;

    var entries = [];
    try {
      var raw = window.localStorage.getItem("sof.spark.goods.v1");
      var parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) entries = parsed;
    } catch (e) { entries = []; }
    var ids = [];
    var seen = {};
    entries.forEach(function (e) {
      var id = e && (e.itemId || e.id);
      if (id && !seen[id]) { seen[id] = true; ids.push(id); }
    });

    /* The orders read is asked only when the shared
     * core stands and a session is held — loadMyOrders
     * itself answers null without one, and null (signed
     * out, refused, unreachable) leaves this page
     * exactly as it has always behaved. */
    var ordersPromise = Core
      ? Core.loadMyOrders(window) : Promise.resolve(null);
    if (!ids.length && !(Core && Core.keeperSession(window))) {
      return; /* the printed line stands */
    }

    packedFetch("assets/data/spark-goods.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return null;
        var byId = {};
        data.items.forEach(function (x) { byId[x.id] = x; });
        var names = ids.map(function (id) {
          return byId[id] ? byId[id].name : null;
        }).filter(Boolean);
        if (names.length) {
          var lead = document.getElementById("your-shelf-lead");
          if (lead) {
            lead.textContent = "Your Spark carries "
              + names.length + (names.length === 1 ? " good" : " goods")
              + " — they stand here the way they stand in your"
              + " record: a look, and nothing more.";
          }
          names.forEach(function (name) {
            var li = document.createElement("li");
            li.textContent = name;
            list.appendChild(li);
          });
          box.hidden = false;
        }
        return ordersPromise.then(function (orders) {
          if (!orders) return;
          var waiting = Core.mergeOwned({
            shelf: entries, orders: orders, catalogue: data.items,
          }).filter(function (c) { return c.state === "waiting"; });
          if (!waiting.length) return;
          var wlead = document.createElement("p");
          wlead.className = "your-shelf-waiting-lead";
          wlead.textContent = "Yours — waiting to be put on your Spark";
          box.appendChild(wlead);
          var wlist = document.createElement("ul");
          wlist.className = "your-shelf-list your-shelf-waiting-list";
          waiting.forEach(function (card) {
            var li = document.createElement("li");
            li.appendChild(document.createTextNode(card.name + " — "));
            var door = document.createElement("a");
            door.href = "companions.html#what-you-have";
            door.textContent = "Put it on your Spark";
            li.appendChild(door);
            wlist.appendChild(li);
          });
          box.appendChild(wlist);
          box.hidden = false;
        });
      })
      .catch(function () { /* the printed line stands */ });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
