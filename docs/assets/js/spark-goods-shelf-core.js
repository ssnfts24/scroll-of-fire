"use strict";

/*
 * The goods shelf, shared — the merge, the origin words,
 * and the one lineage write (Dec 1, 2026, "Purchases
 * reach the Spark", Stages C+D).
 *
 * One home for what three surfaces need alike:
 *   - the stall checkout (spark-stall-checkout.js), whose
 *     return flow writes bought goods onto this device;
 *   - the Companions "What you have" shelf, which shows
 *     everything a keeper owns — the goods on this device
 *     (sof.spark.goods.v1) merged with the orders their
 *     account names (the stall's my-orders read) — and
 *     whose "Put on my Spark" button writes through the
 *     very same lineage write;
 *   - the shop's Your Shelf, which reads the same merge
 *     and only ever points.
 *
 * The lineage write is the catalogue's provenance shape:
 * the brass tag fields from the good's rarity, obtained
 * "purchased", hash-chained to the entry before it. It
 * is idempotent (a good already standing as purchased
 * counts as written) and it refuses earned-only goods
 * outright — they cannot be bought, so no road here may
 * write one as purchased.
 *
 * Pure over its inputs wherever it can be: storage and
 * the page root are handed in, so the node suite drives
 * the real functions (tests/spark-owned-shelf.test.js).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SparkGoodsShelfCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  var GOODS_SHELF_KEY = "sof.spark.goods.v1";
  var SESSION_KEY = "sof.account.session.v1";
  var ORIGIN_WORDS = { purchased: "Bought", earned: "Earned", gifted: "Gifted" };

  /* How a good came, in plain words. */
  function originWord(obtained) {
    return ORIGIN_WORDS[obtained] || "";
  }

  /* ---- the keeper's account session, when signed in ----
   * SparkAccount.session() when that client stands on
   * the page, else the storage key it holds the session
   * under. Nothing new is stored — only read. */
  function keeperSession(root) {
    try {
      if (root.SparkAccount && typeof root.SparkAccount.session === "function") {
        return root.SparkAccount.session() || "";
      }
      return root.localStorage.getItem(SESSION_KEY) || "";
    } catch (e) { return ""; }
  }

  /* ---- the keeper's passport, when a record offers one ---- */
  function keeperPassport(root) {
    try {
      var Core = root.SparkCompanion;
      if (!Core || !Core.passportCodeFor) return "";
      var raw = root.localStorage.getItem(Core.STORAGE_KEY || "sof.spark.v1");
      if (!raw) return "";
      return Core.passportCodeFor(JSON.parse(raw)) || "";
    } catch (e) { return ""; }
  }

  /* The my-orders read (Stage B): the keeper's own
   * recorded orders, or null when signed out, refused,
   * or unreachable — null means "no answer", and every
   * caller stands exactly as it stood without one. */
  function loadMyOrders(root) {
    if (!root || typeof root.fetch !== "function") return Promise.resolve(null);
    if (!keeperSession(root)) return Promise.resolve(null);
    return root.fetch("/.netlify/functions/stall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "my-orders",
        session: keeperSession(root),
        passport: keeperPassport(root),
      }),
    }).then(function (res) { return res && res.ok ? res.json() : null; })
      .then(function (out) {
        return out && out.ok && Array.isArray(out.orders) ? out.orders : null;
      })
      .catch(function () { return null; });
  }

  /* ---- the provenance shelf: the catalogue's lineage shape ---- */
  function checksum(text) {
    var h = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = (h * 0x01000193) >>> 0;
    }
    return ("0000000" + h.toString(36)).slice(-7);
  }
  function readShelf(storage) {
    try {
      var raw = storage.getItem(GOODS_SHELF_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function writeShelf(storage, shelf) {
    try {
      storage.setItem(GOODS_SHELF_KEY, JSON.stringify(shelf));
      return true;
    } catch (e) { return false; }
  }

  /* Write one bought good onto the shelf, hash-chained
   * to the entries before it. `when` is {moon,
   * patternDay} as the page reads Living Time (a stamp,
   * never a gate). Returns the entry standing for the
   * good, or null when the write failed or the good may
   * not be written as purchased — the caller names the
   * failure, and the good stays the keeper's in their
   * orders to be written later. */
  function attachGood(storage, itemId, row, opts, when) {
    opts = opts || {};
    when = when || {};
    if (!storage || !itemId) return null;
    if (row && row.rarity && row.rarity.type === "earned-only") return null;
    var shelf = readShelf(storage);
    for (var j = 0; j < shelf.length; j++) {
      var standing = shelf[j];
      if (standing && (standing.itemId || standing.id) === itemId
          && standing.obtained === "purchased") return standing;
    }
    var rarity = (row && row.rarity) || {};
    var prev = shelf.length ? String(shelf[shelf.length - 1].chainHash || "") : "";
    var hash = checksum(prev + "|" + itemId + "|" +
      (opts.sessionId || "") + "|" + (when.patternDay || "") + "|" +
      (opts.paidWith || "card"));
    var entry = {
      itemId: itemId,
      edition: rarity.edition || "",
      issuedMoon: typeof rarity.issuedMoon === "number" ? rarity.issuedMoon : null,
      issuedPatternDay: typeof rarity.issuedPatternDay === "number" ? rarity.issuedPatternDay : null,
      obtained: "purchased",
      obtainedPatternDay: when.patternDay != null ? when.patternDay : null,
      fromWhom: opts.fromWhom || "The Spark Stall — Stripe checkout",
      chainHash: hash,
    };
    if (opts.paidWith) entry.paidWith = opts.paidWith;
    shelf.push(entry);
    return writeShelf(storage, shelf) ? entry : null;
  }

  /* ---- the merge: what a keeper has, from both sources ----
   * Device shelf entries first, in the order they stand;
   * then goods named only by orders, in the order the
   * orders name them. One card per good, however many
   * sources name it. A card on the device shelf is
   * "on-spark"; an orders-only card is "waiting" — bought,
   * the keeper's, and not yet on this device. */
  function mergeOwned(input) {
    input = input || {};
    var shelf = Array.isArray(input.shelf) ? input.shelf : [];
    var orders = Array.isArray(input.orders) ? input.orders : [];
    var byId = {};
    var catalogue = input.catalogue;
    if (Array.isArray(catalogue)) {
      catalogue.forEach(function (it) { if (it && it.id) byId[it.id] = it; });
    } else if (catalogue && typeof catalogue === "object") {
      byId = catalogue;
    }
    var cards = [];
    var seen = {};
    function push(id, name, obtained, onSpark, sessionId) {
      if (!id || seen[id]) return;
      seen[id] = true;
      var row = byId[id];
      cards.push({
        id: id,
        name: (row && row.name) || name || id,
        does: (row && row.does) || "",
        obtained: obtained || null,
        originWord: originWord(obtained),
        onSpark: !!onSpark,
        state: onSpark ? "on-spark" : "waiting",
        sessionId: sessionId || "",
      });
    }
    shelf.forEach(function (e) {
      if (!e) return;
      push(e.itemId || e.id, "", e.obtained || "", true, "");
    });
    orders.forEach(function (order) {
      var items = order && Array.isArray(order.items) ? order.items : [];
      items.forEach(function (it) {
        if (!it) return;
        push(it.id, it.name || "", "purchased", false,
          order.sessionId || "");
      });
    });
    return cards;
  }

  return {
    GOODS_SHELF_KEY, SESSION_KEY, ORIGIN_WORDS,
    originWord, keeperSession, keeperPassport, loadMyOrders,
    checksum, readShelf, writeShelf, attachGood, mergeOwned,
  };
});
