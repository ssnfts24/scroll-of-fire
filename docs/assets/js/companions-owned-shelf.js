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
 * mergeOwned), and its state, readable at a glance.
 *
 * THE EQUIP ACT (Dec 5, 2026 — Aaron's report: the card
 * said the item was attached, with no clear way to attach
 * or detach it; until this pass the state line "On your
 * Spark" was printed for every good standing on this
 * device, worn or not, and the record's dressing — the
 * #D section, the actual equip state — had no writer on
 * the site at all). Now the words mean what they say:
 *   - a good named by an order but not yet on this device
 *     offers "Put on my Spark": the lineage write brings
 *     it home (the shared core's attachGood: brass tag,
 *     obtained "purchased", hash-chained — the SAME write
 *     the stall's return flow uses), and then the equip
 *     write puts it on, as this page's own copy promises;
 *   - a good on this device but not worn says so —
 *     "Yours — not on your Spark" — with the same button;
 *   - a worn good says "On your Spark" and offers
 *     "Take it off": the dressing's channel clears, and
 *     the good stays yours on this shelf — detach is not
 *     un-owning, and the hash-chained provenance is never
 *     rewritten;
 *   - a good with no dressing channel (sticker sheets,
 *     home pieces) says "Yours" and offers no wear
 *     button: a sheet is held out, a home piece stands
 *     at home; neither is worn.
 * The equip write goes through the standing Whole Record
 * road (refreshStored → withDress → withSeal →
 * writeStored), then the account carry
 * (SparkAccountRecord.saveCurrent, and
 * SparkWholeRecordAccount.pushAfterPurchase where the
 * dealer does not stand) takes the updated record onward,
 * the Whole Record view is redrawn from the same shelf —
 * its plain goods lines yield to these pictured cards,
 * one component, so the carries view is this shelf
 * (spark-whole-record-link.js skips its THINGS CARRIED
 * lines once this shelf stands) — and the shelf announces
 * sof:spark-dress-changed, so the Spark at the head of
 * this room dresses or undresses in the same breath.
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
      var conv = window.PatternCalendar
        && window.PatternCalendar.fromCivilDate(new Date());
      if (conv && typeof conv.dayOfPatternYear === "number") {
        return { moon: conv.moon || null, patternDay: conv.dayOfPatternYear };
      }
    } catch (e) { /* the date is a stamp, never a gate */ }
    return { moon: null, patternDay: null };
  }

  var catalogueById = {};
  var cardsById = {};
  var lastCards = [];
  var lastSignedIn = false;

  /* ---- the dressing: the record's equip state ---- */
  function whole() { return window.SparkWholeRecord || null; }
  function companionCore() { return window.SparkCompanion || null; }

  /* A Spark stands on this device when its record does —
   * the same read every surface makes. No Spark, no
   * wearing: the shelf still stands, and its cards say
   * "Yours" until a Spark comes home to wear them. */
  function sparkStands() {
    try {
      var Core = companionCore();
      if (!Core || !Core.parseSeed) return false;
      var raw = window.localStorage.getItem(Core.STORAGE_KEY || "sof.spark.v1");
      if (!raw) return false;
      var record = JSON.parse(raw);
      return !!(record && Core.parseSeed(record.seed));
    } catch (e) { return false; }
  }

  /* The dressing as it stands, read through the record's
   * own refresh road — the same road the account save
   * reads before it carries the record onward. */
  function readDress() {
    try {
      var Whole = whole();
      var Core = companionCore();
      if (!Whole || !Core || !Whole.refreshStored) return {};
      var rec = Whole.refreshStored(window.localStorage, Core);
      return (rec && rec.dress) || {};
    } catch (e) { return {}; }
  }

  /* The equip write: refresh, change the one channel,
   * seal, store. Returns false when no record stands to
   * write — the caller names the failure in plain words,
   * and nothing is half-written. */
  function writeDress(id, on) {
    try {
      var Whole = whole();
      var Core = companionCore();
      if (!Whole || !Core || !Whole.refreshStored || !Whole.withDress) return false;
      var rec = Whole.refreshStored(window.localStorage, Core);
      if (!rec) return false;
      var next = Whole.withSeal(Whole.withDress(rec, id, on), Core);
      Whole.writeStored(window.localStorage, Whole.compose(next, Core));
      return true;
    } catch (e) { return false; }
  }

  function cardHtml(card) {
    var state;
    if (card.worn) {
      state = '<p class="owned-card-state">On your Spark</p>' +
        '<button type="button" class="spark-button owned-card-take" ' +
        'data-take-off="' + esc(card.id) + '">Take it off</button>';
    } else if (card.onSpark) {
      state = card.channel && sparkStands()
        ? '<p class="owned-card-state">Yours — not on your Spark</p>' +
          '<button type="button" class="spark-button owned-card-put" ' +
          'data-put-on="' + esc(card.id) + '">Put on my Spark</button>'
        : '<p class="owned-card-state">Yours</p>';
    } else {
      state = '<button type="button" class="spark-button owned-card-put" ' +
        'data-put-on="' + esc(card.id) + '">Put on my Spark</button>';
    }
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
    lastCards = cards;
    lastSignedIn = signedIn;
    var Whole = whole();
    var dress = readDress();
    cards.forEach(function (c) {
      c.channel = Whole && Whole.channelOf ? Whole.channelOf(c.id) : null;
      c.worn = !!(c.channel && dress[c.channel] === c.id);
    });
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

  /* After any equip change: the shelf redraws from the
   * record's fresh dressing (one good stepping on can
   * step another in its channel down), the Whole Record
   * view redraws, the Spark at the head of the room is
   * told to dress or undress, and the account carry takes
   * the updated record onward — the wearing stands
   * server-side: sign out, sign in, it is still on. */
  function afterEquipChange(card, on, verbLine) {
    render(lastCards, lastSignedIn);
    note(verbLine);
    var link = window.SparkWholeLink;
    if (link && typeof link.redraw === "function") link.redraw();
    try {
      window.dispatchEvent(new CustomEvent("sof:spark-dress-changed"));
    } catch (e) { /* the figure re-reads the record on its own turns */ }
    var dealer = window.SparkAccountRecord;
    if (dealer && typeof dealer.saveCurrent === "function") {
      dealer.saveCurrent().then(function (saved) {
        if (saved && saved.ok) {
          note(verbLine + " Your account holds it too — sign in " +
            "anywhere and it is there.");
        }
      }).catch(function () {});
    }
    var carrier = window.SparkWholeRecordAccount;
    if (carrier && typeof carrier.pushAfterPurchase === "function") {
      carrier.pushAfterPurchase().then(function (carried) {
        if (carried && !dealer) {
          note(verbLine + " Your account is carrying it to your " +
            "other devices.");
        }
      }).catch(function () {});
    }
  }

  host.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t || !t.closest) return;

    var offBtn = t.closest("[data-take-off]");
    if (offBtn) {
      var offId = offBtn.getAttribute("data-take-off");
      var offCard = cardsById[offId];
      if (!offCard || !offCard.worn) return;
      if (!writeDress(offId, false)) {
        note(offCard.name + " could not be taken off just now — " +
          "it stands as it stood, and tapping again tries again.");
        return;
      }
      afterEquipChange(offCard, false,
        offCard.name + " is off your Spark. It stays yours, " +
        "on this shelf.");
      return;
    }

    var btn = t.closest("[data-put-on]");
    if (!btn) return;
    var id = btn.getAttribute("data-put-on");
    var card = cardsById[id];
    if (!card || card.worn) return;
    /* The lineage write first, when the good is not yet on
     * this device: it brings the good home. A good already
     * home skips it — attachGood is idempotent, and the
     * equip write below is the whole act for it. */
    if (!card.onSpark) {
      var entry = Core.attachGood(window.localStorage, id,
        catalogueById[id], { sessionId: card.sessionId }, todayPattern());
      if (!entry) {
        note(card.name + " could not be written just now — it stays " +
          "yours in your orders, and tapping again writes it.");
        return;
      }
      card.onSpark = true;
      card.state = "on-spark";
    }
    /* Then the equip write, when the good has a channel
     * and a Spark stands to wear it — the act this page's
     * copy has promised since the shelf first stood. */
    var Whole = whole();
    card.channel = Whole && Whole.channelOf ? Whole.channelOf(id) : null;
    if (card.channel && sparkStands()) {
      if (!writeDress(id, true)) {
        render(lastCards, lastSignedIn);
        note(card.name + " is yours on this shelf, but it could " +
          "not be put on your Spark just now — tap its button " +
          "again to finish putting it on.");
        return;
      }
      afterEquipChange(card, true,
        card.name + " now stands on your Spark.");
      return;
    }
    render(lastCards, lastSignedIn);
    note(card.name + " is yours on this shelf now.");
    var link = window.SparkWholeLink;
    if (link && typeof link.redraw === "function") link.redraw();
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
    packedFetch("assets/data/spark-goods.json",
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
