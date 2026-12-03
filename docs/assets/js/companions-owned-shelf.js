/* "What you have" — the pictured shelf of everything
 * the keeper owns, on the Companions page (Dec 1, 2026,
 * "Purchases reach the Spark", Stage C).
 *
 * The shelf merges two sources through the shared core
 * (spark-goods-shelf-core.js):
 *   (i)  the goods on this device — the shelf at
 *        sof.spark.goods.v1, the same shelf the Whole
 *        Record assembles its goods from;
 *   (ii) when the keeper is signed in, their recorded
 *        orders (the stall's my-orders read) — so a good
 *        bought on any device stands here too, waiting.
 *
 * Each card carries the good's picture (the same art the
 * shop's whole shelf shows, one picture per good), its
 * name, how it came in plain words (Bought / Earned /
 * Gifted), its plain DOES line from the catalogue (what
 * you see when the Spark wears or carries it — the worth
 * pass, Dec 1, 2026, carried through the shared core's
 * mergeOwned), and its state: "On your Spark" when it stands
 * in the record on this device, or one button — "Put on
 * my Spark" — when an order names it but this device
 * does not hold it yet. The button writes through the
 * SAME lineage write the stall's return flow uses (the
 * shared core's attachGood: brass tag, obtained
 * "purchased", hash-chained), then the account carry
 * (SparkWholeRecordAccount.pushAfterPurchase) takes the
 * updated record onward, and the Whole Record view above
 * is redrawn from the same shelf — its plain goods lines
 * yield to these pictured cards, one component, so the
 * carries view is this shelf (spark-whole-record-link.js
 * skips its THINGS CARRIED lines once this shelf stands).
 *
 * THE ACCOUNT HOLDS THE SPARK (Dec 1, 2026, later the
 * same day — Aaron's ruling after this shelf's first
 * phone proof failed): the shelf now stands in the
 * "Your Spark" room, right under the Spark, not in the
 * Carrying room where a keeper never found it. Before
 * its first drawing it waits for the account-record
 * sync (SparkAccountRecord.ready): signing in restores
 * the account's stored record onto this device first,
 * so the shelf draws the whole truth — and after a
 * "Put on my Spark" lands, the updated record is saved
 * to the account (SparkAccountRecord.saveCurrent), so
 * the wearing stands server-side: sign out, sign in,
 * the item is still on the Spark.
 *
 * Fail-closed, like its neighbours: signed out, the
 * device goods stand alone, with one plain line saying
 * signing in brings purchases made anywhere home.
 *
 * MADE OBVIOUS (Dec 1, 2026, later still — record 364;
 * Aaron, on his own device, found no inventory on this
 * page): the section's heading and its plain line now
 * stand in the HTML itself, and this script fills only
 * the body beneath them (#what-you-have-body) — it never
 * writes the heading, so the shelf has a name on the page
 * even before any script runs. And no failure is
 * invisible any more: when the shelf cannot be read —
 * the catalogue unreadable, or the keeper signed in and
 * the stall cannot answer with nothing account-true on
 * this device to draw from — the body carries one plain
 * line saying so, that the keeper's things are safe in
 * the Spark's record, and that the Carrying room's text
 * list stands whole. Never a blank space where a shelf
 * should be. The signpost under the Spark ("What you
 * have — your Spark's shelf ↓") is a plain anchor in the
 * page, so it stands and jumps even if this script never
 * runs; here it only gains the smooth ride.
 */
(function () {
  "use strict";
  var host = document.getElementById("what-you-have");
  if (!host) return;
  var body = document.getElementById("what-you-have-body") || host;

  Array.prototype.forEach.call(
    document.querySelectorAll("[data-shelf-signpost]"), function (a) {
      a.addEventListener("click", function (ev) {
        ev.preventDefault();
        host.scrollIntoView({ behavior: "smooth", block: "start" });
        try {
          window.history.replaceState(null, "", "#what-you-have");
        } catch (e) { /* the hash is a courtesy */ }
      });
    });

  function renderUnread() {
    body.innerHTML = '<p class="spark-note">This shelf could not be ' +
      "read just now. Your things are safe in your Spark's record — " +
      "and the text list in the Carrying room stands whole.</p>";
  }

  var Core = window.SparkGoodsShelfCore;
  if (!Core) { renderUnread(); return; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function todayPattern() {
    try {
      /* One day, midnight, everywhere (Aaron, Nov 26, 2026): device zone, midnight boundary — a bare call stamps the UTC day. */
      var timeZone = "UTC";
      try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { /* UTC stands */ }
      var conv = window.PatternCalendar
        && window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: timeZone, boundaryMode: "midnight" });
      if (conv && typeof conv.dayOfPatternYear === "number") {
        return { moon: conv.moon || null, patternDay: conv.dayOfPatternYear };
      }
    } catch (e) { /* the date is a stamp, never a gate */ }
    return { moon: null, patternDay: null };
  }

  var catalogueById = {};
  var cardsById = {};

  function cardHtml(card) {
    var state = card.onSpark
      ? '<p class="owned-card-state">On your Spark</p>'
      : '<button type="button" class="spark-button owned-card-put" ' +
        'data-put-on="' + esc(card.id) + '">Put on my Spark</button>';
    return '<article class="owned-card" data-owned-card="' + esc(card.id) + '">' +
      '<img class="owned-card-art" width="320" height="240" loading="lazy" alt="" ' +
      'src="assets/img/shop/goods/' + esc(card.id) + '.svg">' +
      '<h4 class="owned-card-name">' + esc(card.name) + "</h4>" +
      (card.originWord
        ? '<p class="owned-card-origin">' + esc(card.originWord) + "</p>" : "") +
      (card.does
        ? '<p class="owned-card-does">' + esc(card.does) + "</p>" : "") +
      state +
      "</article>";
  }

  function render(cards, signedIn) {
    cardsById = {};
    cards.forEach(function (c) { cardsById[c.id] = c; });
    /* The heading stands in the HTML itself (record 364);
     * the render fills the body beneath it and never
     * writes a heading of its own. */
    var html = "";
    if (!signedIn) {
      html += '<p class="spark-note">These are the goods on this device. ' +
        "Sign in, and purchases you made anywhere come home to this " +
        "shelf too.</p>";
    }
    if (cards.length) {
      html += '<div class="spark-owned-shelf">';
      cards.forEach(function (c) { html += cardHtml(c); });
      html += "</div>";
    } else if (signedIn) {
      html += '<p class="spark-note">Nothing stands here yet — goods ' +
        "your Spark carries, and goods you buy, will stand on this " +
        "shelf.</p>";
    }
    html += '<p class="spark-note" id="owned-shelf-note" role="status" ' +
      'aria-live="polite"></p>';
    body.innerHTML = html;
    host.setAttribute("data-rendered", "1");
    /* The Whole Record above reads the same shelf: redraw
     * it now this shelf stands, so its plain goods lines
     * yield to these pictured cards and its code is whole. */
    var link = window.SparkWholeLink;
    if (link && typeof link.redraw === "function") link.redraw();
  }

  function note(text) {
    var el = document.getElementById("owned-shelf-note");
    if (el) el.textContent = text;
  }

  host.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    var btn = t && t.closest ? t.closest("[data-put-on]") : null;
    if (!btn) return;
    var id = btn.getAttribute("data-put-on");
    var card = cardsById[id];
    if (!card || card.onSpark) return;
    var entry = Core.attachGood(window.localStorage, id,
      catalogueById[id], { sessionId: card.sessionId }, todayPattern());
    if (!entry) {
      note(card.name + " could not be written just now — it stays " +
        "yours in your orders, and tapping again writes it.");
      return;
    }
    card.onSpark = true;
    card.state = "on-spark";
    var cardEl = host.querySelector('[data-owned-card="' + id + '"]');
    if (cardEl) {
      var holder = document.createElement("div");
      holder.innerHTML = cardHtml(card);
      cardEl.replaceWith(holder.firstChild);
    }
    note(card.name + " now stands on your Spark.");
    var link = window.SparkWholeLink;
    if (link && typeof link.redraw === "function") link.redraw();
    /* The account holds the Spark: the updated record is
     * saved to the account, so the wearing stands
     * server-side — sign out, sign in, it is still on. */
    var dealer = window.SparkAccountRecord;
    if (dealer && typeof dealer.saveCurrent === "function") {
      dealer.saveCurrent().then(function (saved) {
        if (saved && saved.ok) {
          note(card.name + " now stands on your Spark, and your " +
            "account holds it — sign in anywhere and it is there.");
        }
      }).catch(function () {});
    }
    var carrier = window.SparkWholeRecordAccount;
    if (carrier && typeof carrier.pushAfterPurchase === "function") {
      carrier.pushAfterPurchase().then(function (carried) {
        if (carried && !dealer) {
          note(card.name + " now stands on your Spark, and your " +
            "account is carrying it to your other devices.");
        }
      }).catch(function () {});
    }
  });

  /* The first drawing waits for the account-record
   * sync: a sign-in may restore the account's stored
   * record onto this device (goods included) before
   * the shelf reads what stands here. The wait is the
   * dealer's own promise; without the dealer on the
   * page, the shelf proceeds exactly as it always has. */
  var dealerReady = (window.SparkAccountRecord
      && window.SparkAccountRecord.ready)
    || Promise.resolve(null);
  dealerReady.then(function () {
    var signedIn = !!Core.keeperSession(window);
    var shelf = Core.readShelf(window.localStorage);
    var ordersPromise = signedIn
      ? Core.loadMyOrders(window) : Promise.resolve(null);
    fetch("assets/data/spark-goods.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) { renderUnread(); return; }
        data.items.forEach(function (it) { catalogueById[it.id] = it; });
        return ordersPromise.then(function (orders) {
          /* Signed in but the stall gave no answer: draw
           * from this device when the account's stored
           * record was applied on this load or the device
           * shelf already stands with goods — then this
           * device speaks account-truth. Otherwise the
           * shelf cannot be read: the body says so in
           * plain words under the standing heading
           * (record 364 — never a blank space). */
          if (signedIn && orders === null) {
            var applied = false;
            try {
              applied = !!(window.SparkAccountRecord
                && window.SparkAccountRecord.state
                && window.SparkAccountRecord.state().appliedStored);
            } catch (e) { applied = false; }
            if (!applied && !shelf.length) { renderUnread(); return; }
            orders = [];
          }
          render(Core.mergeOwned({
            shelf: shelf, orders: orders || [], catalogue: data.items,
          }), signedIn);
        });
      })
      .catch(function () { renderUnread(); });
  });
})();
