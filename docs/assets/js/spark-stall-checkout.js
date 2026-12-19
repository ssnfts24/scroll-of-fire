/* The Spark Stall's till, page side — Nov 27, 2026;
 * remade as a real store Nov 29, 2026 (Aaron's word,
 * from his own screenshots of this page: "Buy button
 * needs to be made better. And you can select multiple
 * things but it only shows to buy one. That needs to
 * be made way better. Make it like a actual store.").
 *
 * The stall's printed standing says the till is not
 * open, and while that is true this script does
 * NOTHING: it draws no button, changes no word, and
 * the page stands exactly as it stands without it.
 * The till lights only when the stall's own function
 * (/.netlify/functions/stall) reports charging
 * connected — Aaron's Stripe, connected by his own
 * pastes — and only then does this script:
 *
 *   - correct the printed standing to say the till
 *     is open (a page must not claim dark when lit);
 *   - keep TRYING and BUYING apart, as two acts.
 *     Standing a good on the Spark (the catalogue's
 *     own tap) stays free, any number, exactly as it
 *     was. Buying is the basket: every sellable good's
 *     card and detail view carries its own buy state —
 *     ADD TO BASKET (in dollars) · IN YOUR BASKET
 *     (with a remove) · YOURS (already in the keeper's
 *     record; no buy offered) · EARNED, NEVER SOLD
 *     (earned goods refuse the basket in plain words,
 *     here and again at the server);
 *   - stand the basket bar where the old till bar
 *     stood: how many goods, the total, the basket
 *     opened to a list — each good with its dollar
 *     price and a remove — and ONE buy button for the
 *     whole basket;
 *   - on the buy tap: ONE Stripe checkout session is
 *     opened for the whole basket, one line item each,
 *     with the Spark's passport code riding along when
 *     the keeper's own record offers one. When the
 *     keeper is signed in and a purse stands, the tap
 *     also carries an Ember claim (see the discount
 *     note below): the function settles the discount
 *     against the account's stored record first, and
 *     the session opens at the reduced amounts. If the
 *     discount cannot be settled, the page says so
 *     plainly and the next tap goes at full price —
 *     no silent promise broken, no dead end;
 *   - on the return from a placed order, read the
 *     recorded order back from the function and write
 *     EVERY good in it onto this device, in the
 *     catalogue's lineage shape — the brass tag,
 *     obtained "purchased", hash-chained to the
 *     entries before it, kept in this script's own
 *     shelf (sof.spark.goods.v1), the shelf the Spark's
 *     Whole Record assembles its goods from. A good
 *     whose write fails is NAMED, stays in the basket,
 *     and is written when the page is opened again —
 *     fulfilment is idempotent, so nothing is charged
 *     or written twice. Then the account-carry
 *     (SparkWholeRecordAccount.pushAfterPurchase)
 *     takes the whole updated record to the keeper's
 *     other devices, as it did for a single good.
 *
 * The basket itself (sof.spark.basket.v1) is a
 * shopping list on this device only — what is OWNED
 * lives in the goods shelf and the record; the basket
 * never enters the Whole Record.
 *
 * THE EMBER DISCOUNT (Dec 8, 2026, the Ember remodel —
 * Aaron's ruling: Ember is a discount, like coupons,
 * never a full purchase price). The basket is dollars
 * only: no Ember currency stands in it, and no card
 * offers a good for Embers. The discount settles
 * SERVER-side: the buy tap carries a claim tag (kept
 * at sof.spark.basket.ember-claim.v1, bound to the
 * basket's own fingerprint) and the stall function
 * composes the spend against the account's stored
 * Whole Record before the session opens — this page
 * never spends Embers itself. A retry of the same
 * basket reuses the claim and spends nothing twice;
 * a cancelled checkout's words say plainly that the
 * spent Embers stand spent, as a made code's do.
 * This device's mirror (sof.spark.embers.v1 — the
 * Ember ledger inside the keeper's Whole Record,
 * computed by the record module) is read here only to
 * decide whether a claim is worth carrying and to
 * stand the purse line in the basket; the account's
 * stored record is the balance that governs. Baskets
 * stored by the old road with Ember entries lose
 * those entries on read: nothing was ever charged
 * for them, and turning one into dollars silently
 * would charge what the keeper never agreed to.
 *
 * If the function cannot be reached at all (a mirror
 * of the site, a network failure), the page simply
 * stays as it stands: dark till, catalogue whole.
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
  var section = document.getElementById("spark-stall");
  if (!section) return;
  var listEl = document.getElementById("stall-list");
  var tillPrinted = section.querySelector(".stall-till");

  var BASKET_KEY = "sof.spark.basket.v1";
  var EMBERS_KEY = "sof.spark.embers.v1";
  var params = new URLSearchParams(window.location.search);

  var bar = document.createElement("div");
  bar.className = "stall-till-bar";
  bar.setAttribute("role", "status");
  bar.setAttribute("aria-live", "polite");
  bar.style.display = "none";
  bar.style.margin = "0.75rem 0";
  if (tillPrinted && tillPrinted.parentNode === section) {
    section.insertBefore(bar, tillPrinted.nextSibling);
  } else {
    section.appendChild(bar);
  }

  function say(html) {
    bar.innerHTML = html;
    bar.style.display = html ? "" : "none";
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* ---- the shared goods-shelf core ----
   * The session and passport reads, the shelf reads, and
   * the lineage write itself live in ONE place now —
   * spark-goods-shelf-core.js, loaded before this script
   * — shared with the Companions "What you have" shelf
   * and the shop's Your Shelf, so the write that lands a
   * bought good on a Spark is the same write everywhere.
   * Resolved lazily, at the moment of use: if the core
   * somehow does not stand, the reads answer empty and
   * the write refuses (the good stays in the basket, to
   * be written when the page is opened again) — the
   * stall's own failure shape, never a second logic. */
  function shelfCore() {
    return window.SparkGoodsShelfCore || null;
  }
  function keeperSession() {
    var core = shelfCore();
    return core ? core.keeperSession(window) : "";
  }
  function keeperPassport() {
    var core = shelfCore();
    return core ? core.keeperPassport(window) : "";
  }
  function readShelf() {
    var core = shelfCore();
    return core ? core.readShelf(window.localStorage) : [];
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
  /* Write one good's provenance onto the shelf — the
   * shared core's lineage write (spark-goods-shelf-core.js),
   * stamped with today in Living Time as this page reads
   * it. Returns the entry standing for it, or null when
   * the write itself failed — the caller names the
   * failure, and the good stays in the basket to be
   * written later. A good already standing as purchased
   * (an earlier partial fulfilment, a redelivered return)
   * counts as written: fulfilment never duplicates it. */
  function writeProvenance(itemId, row, opts) {
    var core = shelfCore();
    if (!core) return null;
    return core.attachGood(window.localStorage, itemId, row, opts, todayPattern());
  }
  function ownedIds() {
    var out = {};
    readShelf().forEach(function (e) {
      var id = e && (e.itemId || e.id);
      if (id) out[id] = true;
    });
    return out;
  }

  /* ---- the basket: this device's shopping list only.
   * Dollars only since the remodel (Dec 8, 2026): an
   * entry stored in the retired Ember currency is
   * dropped on read (see the header's discount note). ---- */
  function readBasket() {
    try {
      var raw = window.localStorage.getItem(BASKET_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (e) {
        return e && typeof e.id === "string" && e.currency === "usd";
      });
    } catch (e) { return []; }
  }
  function writeBasket(basket) {
    try {
      window.localStorage.setItem(BASKET_KEY, JSON.stringify(basket));
      return true;
    } catch (e) { return false; }
  }
  function basketEntry(basket, id) {
    for (var i = 0; i < basket.length; i++) {
      if (basket[i].id === id) return basket[i];
    }
    return null;
  }

  /* ---- the Ember purse: the record is the truth, this
   * key its mirror. Reads refresh the mirror from the
   * record first (the reconciler). The mirror is READ
   * here and never spent from: since the remodel the
   * discount settles against the account's stored
   * record, on the server, before the session opens. ---- */
  function wholeRecord() {
    return window.SparkWholeRecord || null;
  }
  function companionCore() {
    return window.SparkCompanion || null;
  }
  function reconcileEmbers() {
    var Whole = wholeRecord();
    var Core = companionCore();
    if (!Whole || !Core || typeof Whole.refreshEmberMirror !== "function") return;
    try {
      if (Whole.readStored(window.localStorage)) {
        Whole.refreshEmberMirror(window.localStorage, Core);
      }
    } catch (e) { /* the mirror stands as it was */ }
  }
  function emberBalance() {
    reconcileEmbers();
    try {
      var raw = window.localStorage.getItem(EMBERS_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed.balance === "number" && parsed.balance >= 0) {
        return Math.floor(parsed.balance);
      }
    } catch (e) { /* no ledger stands */ }
    return 0;
  }

  /* ---- the Ember claim: one tag, one basket ----
   * The claim is the discount's identity, the way a
   * code claim's tag is its identity on the Fourthwall
   * road: minted when a purse-bearing keeper first
   * buys a basket, bound to that basket's fingerprint
   * (its sorted good ids), and reused by every retry
   * of the same basket, so a settled spend is never
   * spent twice. Any basket edit clears it — a changed
   * basket is a new claim. It lives on this device
   * only, like the basket itself. */
  var CLAIM_KEY = "sof.spark.basket.ember-claim.v1";
  var CLAIM_SETTLED_KEY = "sof.spark.basket.ember-settled";
  function readClaim() {
    try {
      var raw = window.localStorage.getItem(CLAIM_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed.tag === "string"
          && /^[a-z0-9]{4,12}$/.test(parsed.tag)
          && typeof parsed.fingerprint === "string") {
        return parsed;
      }
    } catch (e) { /* no claim stands */ }
    return null;
  }
  function writeClaim(claim) {
    try {
      window.localStorage.setItem(CLAIM_KEY, JSON.stringify(claim));
    } catch (e) { /* the claim is a discipline, not a gate */ }
  }
  function clearClaim() {
    try { window.localStorage.removeItem(CLAIM_KEY); } catch (e) {}
  }
  function mintTag() {
    var bytes = new Uint8Array(6);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    var tag = "";
    bytes.forEach(function (b) { tag += (b % 36).toString(36); });
    return tag.slice(0, 8);
  }
  function moneyOff(cents) {
    return "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");
  }

  /* ---- the catalogue, read the way the stall reads it ---- */
  var catalogueById = {};
  function withCatalogue(fn) {
    packedFetch("assets/data/spark-goods.json")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        (data.items || []).forEach(function (it) { catalogueById[it.id] = it; });
        fn();
      })
      .catch(function () { fn(); });
  }

  /* ---- the account carry, after any settled purchase ---- */
  function carryPush() {
    /* The account holds the Spark (Dec 1, 2026): a
     * settled purchase is saved into the account's
     * stored record in this same flow — not opt-in,
     * because the account holding the Spark is the
     * standing law now. Signed out, nothing changes. */
    var dealer = window.SparkAccountRecord;
    if (dealer && typeof dealer.saveCurrent === "function") {
      dealer.saveCurrent().then(function (saved) {
        if (saved && saved.ok) {
          bar.innerHTML +=
            " Your account holds them now, too — sign in anywhere and they are there.";
        }
      }).catch(function () {});
    }
    var carrier = window.SparkWholeRecordAccount;
    if (carrier && typeof carrier.pushAfterPurchase === "function") {
      carrier.pushAfterPurchase().then(function (carried) {
        if (carried) {
          bar.innerHTML +=
            " Your account is carrying it to your other devices.";
        }
      }).catch(function () {});
    }
  }

  /* ---- the return from checkout ---- */
  if (params.get("order") === "cancelled") {
    /* A basket whose Ember discount settled before the
     * Stripe leg (the claim was carried and applied)
     * keeps its spend when the keeper leaves checkout —
     * the spend settled when the discounted session was
     * composed, as a made code's spend settles when the
     * code is made — and the words must say so plainly:
     * "nothing was charged" is only the dollar truth. */
    var claimSettled = false;
    try {
      claimSettled = !!window.sessionStorage.getItem(CLAIM_SETTLED_KEY);
      window.sessionStorage.removeItem(CLAIM_SETTLED_KEY);
    } catch (e) { /* the marker is a courtesy, never a gate */ }
    say("<strong>Checkout was left unfinished</strong> — nothing was " +
      "charged. Your basket stands as it was, whenever you are ready." +
      (claimSettled
        ? " The Embers spent for this basket's discount stand spent, " +
          "as a made code's do. Buy the same basket again and they " +
          "are not spent twice."
        : ""));
    return;
  }
  if (params.get("order") === "placed" && params.get("session_id")) {
    var sessionId = params.get("session_id");
    clearClaim();
    try {
      window.sessionStorage.removeItem(CLAIM_SETTLED_KEY);
    } catch (e) { /* the marker is a courtesy, never a gate */ }
    say("Recording your purchase…");
    fetch("/.netlify/functions/stall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "fulfilment", sessionId: sessionId }),
    }).then(function (res) { return res.ok ? res.json() : null; })
      .then(function (out) {
        if (out && out.ok && out.order) {
          withCatalogue(function () {
            var order = out.order;
            var goods = Array.isArray(order.items) && order.items.length
              ? order.items : [{ id: order.item, name: order.name }];
            var written = [], failed = [];
            goods.forEach(function (g) {
              if (!g || !g.id) return;
              var opts = { sessionId: sessionId };
              /* The Ember part rides the lineage (Dec 8,
               * 2026): a good the discount touched is
               * written purchased, its entry naming what
               * the Embers took off — origins stay honest,
               * the discount is part of the good's story. */
              if (typeof g.embers === "number" && g.embers > 0
                  && typeof g.discountCents === "number") {
                opts.paidWith = "Embers took " +
                  moneyOff(g.discountCents) + " off";
                opts.fromWhom = "The Spark Stall — Stripe checkout, with Embers";
              }
              var entry = writeProvenance(g.id, catalogueById[g.id], opts);
              (entry ? written : failed).push(g);
            });
            /* The basket keeps only what is not yet written:
             * the fulfilled goods leave it, a failed
             * good stays to be written on the next opening. */
            var writtenIds = {};
            written.forEach(function (g) { writtenIds[g.id] = true; });
            writeBasket(readBasket().filter(function (e) {
              return !writtenIds[e.id];
            }));
            var names = written.map(function (g) {
              return esc(g.name || g.id);
            }).join(", ");
            if (failed.length) {
              say("<strong>Paid and recorded — thank you.</strong> " +
                names + " now stand in your Spark's record. " +
                failed.map(function (g) {
                  return esc(g.name || g.id);
                }).join(", ") +
                " could not be written just now — those stay in your " +
                "basket, and re-opening this page writes them. Nothing " +
                "was charged twice.");
            } else {
              say("<strong>Paid and recorded — thank you.</strong> " +
                names + (goods.length === 1 ? " is" : " are") +
                " yours: written into your Spark's record as purchased, " +
                "brass tag and all, and they travel with your Spark.");
            }
            /* Account-Carried Travel (§5.1 item 4): if the
             * keeper is signed in and has said yes to
             * carrying, the account takes the new goods to
             * their other devices in this same flow. Off or
             * signed out, nothing above changes by a word. */
            carryPush();
          });
        } else {
          say("Your payment is being recorded. If you re-open this page " +
            "in a moment, the goods will be written into your record " +
            "then — nothing is lost, and nothing was charged twice.");
        }
      })
      .catch(function () {
        say("Your payment went through, but this page could not reach " +
          "the record just now. Re-open the page in a moment and the " +
          "goods will be written into your record then.");
      });
    return;
  }

  /* ---- the standing probe: dark means invisible ---- */
  /* The catalogue loads alongside the probe, not only after
   * it: the detail view's buy row (its seat stands in the card
   * from birth) can then be filled the moment the till lights
   * or the moment it is opened, never waiting on a second
   * fetch chained behind the status answer. */
  withCatalogue(function () {});
  fetch("/.netlify/functions/stall", { headers: { accept: "application/json" } })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (status) {
      if (status && status.ok && status.preview) {
        /* A preview copy must say so plainly (Nov 29,
         * 2026): the printed standing ("the till is not
         * open, nothing can be bought yet") reads as a
         * broken shop on a preview, and the function's
         * old dark words claimed Stripe was not connected
         * while the live till stood open. On a preview
         * the truth is the copy, not the connection. */
        if (tillPrinted) {
          tillPrinted.innerHTML = "<strong>This is a preview of " +
            "the site.</strong> The till is open on the live " +
            "site — codexofreality.org — and buying lives " +
            "there. On this preview copy nothing can be " +
            "bought, and no payment can be taken.";
        }
        return;
      }
      if (!status || !status.ok || !status.charging) return;
      if (tillPrinted) {
        tillPrinted.innerHTML = "<strong>The till is open.</strong> " +
          "Tap any good to stand it on your Spark. Standing it on " +
          "is free, and you can stand on as many as you like. When " +
          "you want a good for keeps, add it to your basket and buy " +
          "from the bar below, by card or Cash App Pay on Stripe's " +
          "own page. Adults buy; nothing is sold to a child. Earned " +
          "goods are never sold, at any price.";
      }
      withCatalogue(function () { standStore(); });
    })
    .catch(function () { /* the printed standing stands */ });

  /* ==================================================================
   * The store: buy states on the cards and the detail
   * view, and the basket bar. Everything below stands
   * only when the till is open.
   * ================================================================== */
  var basketOpen = false;
  var detailId = null;
  var tillLit = false;

  function stateOf(row, basket, owned) {
    if (!row) return "unknown";
    if (row.rarity && row.rarity.type === "earned-only") return "earned";
    if (owned[row.id]) return "owned";
    if (typeof row.price !== "number" || !(row.price > 0)) return "unpriced";
    if (basketEntry(basket, row.id)) return "in-basket";
    return "add";
  }
  function priceWords(row) {
    return "$" + row.price;
  }
  function buyRowHtml(row, basket, owned) {
    var state = stateOf(row, basket, owned);
    if (state === "earned") {
      return '<span class="stall-buy-state">Earned, never sold — ' +
        "no price, ever.</span>";
    }
    if (state === "owned") {
      return '<span class="stall-buy-state">Yours — written in your ' +
        "Spark's record.</span>";
    }
    if (state === "unpriced") {
      return '<span class="stall-buy-state">Carries no price in the ' +
        "catalogue, so the till cannot sell it.</span>";
    }
    if (state === "in-basket") {
      return '<span class="stall-buy-state">In your basket — ' +
        priceWords(row) + ".</span>" +
        '<button type="button" class="stall-mini-btn" data-remove="' +
        row.id + '">Remove</button>';
    }
    return '<button type="button" class="stall-add-btn" data-add="' +
      row.id + '" data-cur="usd">Add to basket <span class="stall-add-price">— $' +
      row.price + "</span></button>";
  }
  function syncBuyUI() {
    var basket = readBasket();
    var owned = ownedIds();
    section.querySelectorAll("[data-buy-row]").forEach(function (el) {
      var row = catalogueById[el.getAttribute("data-buy-row")];
      if (row) el.innerHTML = buyRowHtml(row, basket, owned);
    });
    syncDetailBuy(basket, owned);
    standBar();
  }
  function syncDetailBuy(basket, owned) {
    var wrap = section.querySelector("[data-detail-buy]");
    if (!wrap || !detailId) return;
    /* The detail's buy row stands in the card from birth now
     * (spark-goods.js builds the seat), so this fill can be
     * reached before the till lights — the Look-closer tap
     * calls it directly. Until the till is lit the row stays
     * empty, exactly as the card rows do. */
    if (!tillLit) { wrap.innerHTML = ""; return; }
    basket = basket || readBasket();
    owned = owned || ownedIds();
    var row = catalogueById[detailId];
    if (!row) { wrap.innerHTML = ""; return; }
    wrap.innerHTML = buyRowHtml(row, basket, owned);
    var note = section.querySelector("[data-detail-note]");
    if (note) {
      var state = stateOf(row, basket, owned);
      note.textContent =
        state === "add" || state === "in-basket"
          ? "Buying writes this good into your Spark's record as " +
            "purchased, and it travels with your Spark — into the " +
            "app and the game."
          : state === "owned"
            ? "This good already stands in your Spark's record."
            : "";
      note.hidden = !note.textContent;
    }
  }

  /* ---- the basket bar ---- */
  function tallies(basket) {
    var t = { count: 0, usd: 0 };
    basket.forEach(function (e) {
      var row = catalogueById[e.id];
      if (!row) return;
      t.count++;
      t.usd += typeof row.price === "number" ? row.price : 0;
    });
    return t;
  }
  function totalsWords(t) {
    return t.usd > 0 ? "$" + t.usd : "";
  }
  var barWords = "";
  function standBar(words) {
    if (typeof words === "string") barWords = words;
    /* The purse mirror answers the record before the
     * bar reads it (the reconciler) — the purse line
     * and the claim decision read what stands now. */
    reconcileEmbers();
    var basket = readBasket();
    var t = tallies(basket);
    var html = "";
    if (barWords) html += '<p class="stall-basket-words">' + barWords + "</p>";
    if (!t.count) {
      html += "<strong>The till is open.</strong> Your basket is empty. " +
        "Standing a good on your Spark is free — add the ones you " +
        "want for keeps.";
      bar.innerHTML = html;
      bar.style.display = "";
      return;
    }
    html += "<strong>Basket</strong> — " + t.count +
      (t.count === 1 ? " good" : " goods") + " · " + totalsWords(t) + ".";
    html += '<div class="stall-basket-actions">' +
      '<button type="button" class="stall-mini-btn" data-basket-toggle>' +
      (basketOpen ? "Hide the basket" : "See the basket") + "</button>" +
      '<button type="button" class="stall-buy-btn" data-buy-basket>' +
      "Buy the basket — " + totalsWords(t) + "</button></div>";
    if (basketOpen) {
      html += '<div class="stall-basket-list">';
      basket.forEach(function (e) {
        var row = catalogueById[e.id];
        if (!row) return;
        html += '<div class="stall-basket-row">' +
          '<span class="stall-basket-name">' + esc(row.name) + "</span>" +
          '<span class="stall-basket-price">' +
          priceWords(row) + "</span>" +
          '<button type="button" class="stall-mini-btn" ' +
          'data-remove="' + row.id + '">Remove</button></div>';
      });
      html += '<p class="stall-basket-total">Total — ' +
        totalsWords(t) + ".</p>";
      /* The purse line: the discount is real, and the
       * basket says where it lands — at checkout,
       * against the account's record, down to each
       * good's floor. Only a signed-in keeper with a
       * purse standing is told so; the claim rides
       * only where a session stands to settle it. */
      var balance = emberBalance();
      if (keeperSession() && balance > 0) {
        html += '<p class="stall-basket-embers">Your purse holds ' +
          balance + (balance === 1 ? " Ember" : " Embers") +
          " — at checkout they take money off the goods in your " +
          "basket, down to each good's floor price.</p>";
      }
      html += "</div>";
    }
    bar.innerHTML = html;
    bar.style.display = "";
    /* The tiles' "With Embers" lines answer the purse
     * that stands now (the stage door's refresh). */
    var Stage = window.SparkStallStage;
    if (Stage && typeof Stage.refreshEmberLines === "function") {
      try { Stage.refreshEmberLines(); } catch (e) { /* lines stand */ }
    }
  }

  /* ---- the buy tap: one checkout; the Ember discount
   * settles on the server before the session opens ----
   * When the last ask carried a claim the road could
   * not settle, the keeper was told plainly and chose
   * to go on: the next tap sends no claim and checks
   * out at full price. Any basket edit resets that —
   * a changed basket is a new decision. */
  var emberDeclined = false;
  var EMBER_REFUSAL_WORDS = {
    "no-record": "your account holds no Spark record yet, so no " +
      "purse stands there to spend from",
    "spark-record-damaged": "your record's seal does not check " +
      "out, so it is refused whole",
    "spark-record-shape": "your record could not be read whole",
    "debt": "your purse stands in debt in the ledger",
    "shortfall": "your purse cannot take money off these goods",
    "no-discount": "your purse cannot take money off these goods",
  };
  function buyBasket() {
    var basket = readBasket();
    if (!basket.length) return;
    var ids = basket.map(function (e) { return e.id; });
    var session = keeperSession();
    var emberTag = "";
    var day = 0;
    if (session && !emberDeclined && emberBalance() > 0) {
      var fingerprint = ids.slice().sort().join(",");
      var claim = readClaim();
      if (!claim || claim.fingerprint !== fingerprint) {
        claim = { tag: mintTag(), fingerprint: fingerprint };
        writeClaim(claim);
      }
      emberTag = claim.tag;
      var tp = todayPattern();
      day = typeof tp.patternDay === "number" ? tp.patternDay : 0;
    }
    standBar("Opening secure checkout…");
    syncBuyRowsOnly();
    fetch("/.netlify/functions/stall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        items: ids,
        passport: keeperPassport(),
        session: session,
        ...(emberTag ? { emberTag: emberTag, day: day } : {}),
        successUrl: window.location.origin +
          "/companions.html?order=placed&session_id={CHECKOUT_SESSION_ID}",
        cancelUrl: window.location.origin +
          "/companions.html?order=cancelled",
      }),
    }).then(function (res) { return res.json(); })
      .then(function (out) {
        if (out && out.ok && emberTag && out.ember && !out.ember.applied) {
          /* The session that came back is a full-price
           * one, and the keeper has not agreed to full
           * price in place of the discount they were
           * shown: do not send them to it. Say why,
           * plainly, and let the next tap be their
           * choice to go at full price. Nothing was
           * spent and nothing was charged. */
          emberDeclined = true;
          var why = EMBER_REFUSAL_WORDS[out.ember.reason] ||
            "the discount could not be settled just now";
          standBar("<strong>Your Embers did not come off this " +
            "time</strong> — " + why + ". Nothing was spent and " +
            "nothing was charged. Tap Buy the basket again to " +
            "check out at full price, or leave the basket as " +
            "it stands.");
          syncBuyRowsOnly();
          return;
        }
        if (out && out.ok && out.url) {
          if (out.ember && out.ember.applied) {
            /* The discount settled before the session
             * opened: the cancelled-return words owe the
             * keeper that truth (the claim marker). */
            try {
              window.sessionStorage.setItem(CLAIM_SETTLED_KEY, "1");
            } catch (e) { /* the marker is a courtesy, never a gate */ }
          }
          window.location.assign(out.url);
          return;
        }
        var words = (out && out.words) ||
          "Checkout could not open. Nothing was charged.";
        if (out && out.ember && out.ember.applied) {
          words += " Your Embers stand spent for this basket " +
            "under its claim; buying the same basket again " +
            "spends nothing more.";
        }
        standBar(words);
        syncBuyRowsOnly();
      })
      .catch(function () {
        standBar("Checkout could not be reached. " +
          "Nothing was charged.");
        syncBuyRowsOnly();
      });
  }
  function syncBuyRowsOnly() {
    var basket = readBasket();
    var owned = ownedIds();
    section.querySelectorAll("[data-buy-row]").forEach(function (el) {
      var row = catalogueById[el.getAttribute("data-buy-row")];
      if (row) el.innerHTML = buyRowHtml(row, basket, owned);
    });
    syncDetailBuy(basket, owned);
  }

  /* ---- decoration: buy rows onto the cards and the detail view ---- */
  function decorate() {
    if (!listEl) return false;
    var tiles = listEl.querySelectorAll("[data-tile]");
    if (!tiles.length) return false;
    tiles.forEach(function (tile) {
      if (tile.querySelector("[data-buy-row]")) return;
      var row = document.createElement("div");
      row.className = "stall-buy-row";
      row.setAttribute("data-buy-row", tile.getAttribute("data-tile"));
      tile.appendChild(row);
    });
    var card = section.querySelector(".stall-detail-card");
    if (card && !card.querySelector("[data-detail-buy]")) {
      var wrap = document.createElement("div");
      wrap.className = "stall-buy-row";
      wrap.setAttribute("data-detail-buy", "");
      var note = document.createElement("p");
      note.className = "stall-buy-note spark-note";
      note.setAttribute("data-detail-note", "");
      note.hidden = true;
      var toggle = card.querySelector(".stall-detail-toggle");
      if (toggle) {
        card.insertBefore(wrap, toggle);
        card.insertBefore(note, toggle);
      } else {
        card.appendChild(wrap);
        card.appendChild(note);
      }
    }
    syncBuyUI();
    return true;
  }
  function standStore() {
    tillLit = true;
    if (decorate()) return;
    var tries = 0;
    var timer = window.setInterval(function () {
      tries++;
      if (decorate() || tries > 40) window.clearInterval(timer);
    }, 250);
    standBar();
  }

  /* ---- the store's own clicks, delegated at the section ---- */
  section.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target : null;
    if (!t || !t.closest) return;
    var det = t.closest("[data-detail]");
    if (det) {
      /* The catalogue's own handler (on the list, nearer the
       * tap) has already opened the detail view by the time
       * this bubble reaches the section. */
      detailId = det.getAttribute("data-detail");
      syncDetailBuy();
      return;
    }
    var add = t.closest("[data-add]");
    if (add) {
      var id = add.getAttribute("data-add");
      var row = catalogueById[id];
      if (!row) return;
      var basket = readBasket();
      var state = stateOf(row, basket, ownedIds());
      if (state !== "add") { syncBuyUI(); return; }
      basket.push({ id: id, currency: "usd" });
      writeBasket(basket);
      clearClaim();
      emberDeclined = false;
      barWords = "";
      syncBuyUI();
      return;
    }
    var remove = t.closest("[data-remove]");
    if (remove) {
      var rid = remove.getAttribute("data-remove");
      writeBasket(readBasket().filter(function (e) { return e.id !== rid; }));
      clearClaim();
      emberDeclined = false;
      barWords = "";
      syncBuyUI();
      return;
    }
    if (t.closest("[data-basket-toggle]")) {
      basketOpen = !basketOpen;
      standBar();
      return;
    }
    if (t.closest("[data-buy-basket]")) {
      buyBasket();
    }
  });
})();
