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
 *     ADD TO BASKET (in dollars, or in Embers where
 *     the catalogue prices the good in Embers) · IN
 *     YOUR BASKET (with a remove) · YOURS (already in
 *     the keeper's record; no buy offered) · EARNED,
 *     NEVER SOLD (earned goods refuse the basket in
 *     plain words, here and again at the server);
 *   - stand the basket bar where the old till bar
 *     stood: how many goods, the totals, the basket
 *     opened to a list — each good with its price in
 *     the currency chosen for it, a remove, and where
 *     the good carries both prices a switch between
 *     them — and ONE buy button for the whole basket;
 *   - on the buy tap: Ember goods settle first, from
 *     the keeper's Ember balance in the local record
 *     (see the ledger note below), each written to
 *     the goods shelf as purchased, paid in Embers;
 *     then ONE Stripe checkout session is opened for
 *     the dollar goods together, one line item each,
 *     with the Spark's passport code riding along when
 *     the keeper's own record offers one. A basket of
 *     Ember goods only never leaves the page. If the
 *     Ember balance cannot cover the Ember tally, the
 *     tap refuses plainly and nothing proceeds;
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
 * THE EMBER LEDGER (sof.spark.embers.v1): Embers are
 * earned by living the days, never bought. The truth
 * of the purse is the Ember ledger inside the keeper's
 * Whole Record (the "#E:" section — events, not a
 * number; the Ember economy build, Dec 1, 2026, paper
 * ember-economy-design-2026-11-29 §4). This key is
 * kept as a MIRROR of that ledger's computed balance:
 * the record module computes the balance and writes
 * {balance} here, and this script refreshes the mirror
 * from the record before it reads. A settled Ember
 * purchase no longer debits the mirror directly — it
 * appends a spend event to the record's ledger at
 * settlement and refreshes the mirror from the new
 * computed balance. The read path is unchanged. Where
 * no Whole Record stands on this device yet, the
 * mirror stands as it always did and settles as it
 * always did. A device whose record holds no ledger
 * holds no Embers, and the basket says so plainly.
 *
 * If the function cannot be reached at all (a mirror
 * of the site, a network failure), the page simply
 * stays as it stands: dark till, catalogue whole.
 */
(function () {
  "use strict";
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

  /* ---- the basket: this device's shopping list only ---- */
  function readBasket() {
    try {
      var raw = window.localStorage.getItem(BASKET_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (e) {
        return e && typeof e.id === "string"
          && (e.currency === "usd" || e.currency === "embers");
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

  /* ---- the Ember ledger: the record is the truth, this
   * key its mirror. Reads refresh the mirror from the
   * record first (the reconciler); a settlement appends a
   * spend event to the record's ledger and refreshes the
   * mirror — it never debits the mirror into being and
   * never credits a balance into being. ---- */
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
  function debitEmbers(amount) {
    if (!(amount > 0)) return true;
    /* Where the Whole Record stands, the debit is a spend
     * EVENT appended to its ledger at settlement, and the
     * mirror is refreshed from the computed balance. A
     * damaged record, a purse in debt, or a shortfall
     * refuses the debit whole — nothing is written. */
    var Whole = wholeRecord();
    var Core = companionCore();
    if (Whole && Core && typeof Whole.appendEmberSpend === "function") {
      try {
        if (Whole.readStored(window.localStorage)) {
          var tag = (Math.random().toString(36).slice(2, 8) +
            Math.random().toString(36).slice(2, 6)).slice(0, 10);
          var day = todayPattern().patternDay;
          var spent = Whole.appendEmberSpend(window.localStorage, Core, amount, {
            day: typeof day === "number" ? day : 0, tag: tag,
          });
          return !!(spent && spent.ok);
        }
      } catch (e) { return false; }
    }
    var bal = emberBalance();
    if (amount > bal) return false;
    try {
      window.localStorage.setItem(EMBERS_KEY,
        JSON.stringify({ balance: bal - amount }));
      return true;
    } catch (e) { return false; }
  }

  /* ---- the catalogue, read the way the stall reads it ---- */
  var catalogueById = {};
  function withCatalogue(fn) {
    fetch("assets/data/spark-goods.json")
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
    /* A mixed basket settles its Ember goods before the
     * Stripe leg; if the keeper then leaves checkout,
     * those goods are already theirs, and the words
     * must say so — "nothing was charged" is only the
     * dollar truth. */
    var embersSettled = false;
    try {
      embersSettled = !!window.sessionStorage.getItem(
        "sof.spark.basket.embers-settled");
      window.sessionStorage.removeItem("sof.spark.basket.embers-settled");
    } catch (e) { /* the marker is a courtesy, never a gate */ }
    say("<strong>Checkout was left unfinished</strong> — nothing was " +
      "charged. Your basket stands as it was, whenever you are ready." +
      (embersSettled
        ? " The goods you paid for in Embers before checkout are " +
          "already written in your record."
        : ""));
    return;
  }
  if (params.get("order") === "placed" && params.get("session_id")) {
    var sessionId = params.get("session_id");
    try {
      window.sessionStorage.removeItem("sof.spark.basket.embers-settled");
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
              var entry = writeProvenance(g.id, catalogueById[g.id],
                { sessionId: sessionId });
              (entry ? written : failed).push(g);
            });
            /* The basket keeps only what is not yet written:
             * the fulfilled dollar goods leave it, a failed
             * good stays to be written on the next opening. */
            var writtenIds = {};
            written.forEach(function (g) { writtenIds[g.id] = true; });
            writeBasket(readBasket().filter(function (e) {
              return !(e.currency === "usd" && writtenIds[e.id]);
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
            /* The Ember discount settles (Dec 7, 2026):
             * the paid order names it, and now — the
             * goods written — its spend stands in the
             * record's ledger as one event, through the
             * record's own settlement door. The door is
             * idempotent: a re-opened return never spends
             * twice. It settles BEFORE the carry push, so
             * the spend travels with the goods. */
            if (order.emberDiscount && order.emberDiscount.embers > 0
                && writtenIds[order.emberDiscount.good]) {
              try {
                var Whole2 = wholeRecord();
                var Core2 = companionCore();
                if (Whole2 && Core2
                    && typeof Whole2.appendEmberSpend === "function"
                    && Whole2.readStored(window.localStorage)) {
                  Whole2.appendEmberSpend(window.localStorage, Core2,
                    order.emberDiscount.embers, {
                      day: order.emberDiscount.day,
                      tag: order.emberDiscount.tag,
                    });
                }
              } catch (e) { /* the goods stand; the spend is the door's to refuse */ }
              try { window.sessionStorage.removeItem(HANDOFF_KEY); }
              catch (e) { /* a courtesy clearing */ }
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
          "Tap a good on a shelf to stand it on your Spark — standing " +
          "it on is free, any number. When you want goods for keeps, " +
          "add them to your basket and buy the basket from the bar " +
          "below — card or Cash App Pay, on Stripe's own page. Adults " +
          "buy; nothing is sold to a child. Earned goods are never " +
          "sold, at any price.";
      }
      withCatalogue(function () { applyHandoff(); standStore(); });
    })
    .catch(function () { /* the printed standing stands */ });

  /* ---- the game's hand-off (Dec 7, 2026 — the
   * shelf's door): the game sends its keeper here with
   * ?stall=<good>&embers=<whole Embers> — the good
   * stands in the basket in dollars, and the Embers
   * stand against it as a discount at the till (the
   * standing parity, capped at half its price, settled
   * as one spend event in the record when the paid
   * order is read back). The offer is kept in
   * sessionStorage so a page reload before buying does
   * not quietly drop it; it dies with the session. */
  var HANDOFF_KEY = "sof.spark.handoff.v1";
  function readHandoff() {
    var h = null;
    var fromUrl = params.get("stall");
    if (fromUrl) {
      h = {
        good: fromUrl,
        embers: Math.max(0, Math.floor(Number(params.get("embers")) || 0)),
      };
      try { window.sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(h)); }
      catch (e) { /* the offer stands for this page only */ }
    } else {
      try {
        var raw = window.sessionStorage.getItem(HANDOFF_KEY);
        if (raw) h = JSON.parse(raw);
      } catch (e) { /* no offer stands */ }
    }
    if (!h || typeof h.good !== "string" || !h.good) return null;
    return h;
  }
  function applyHandoff() {
    var h = readHandoff();
    if (!h) return;
    var row = catalogueById[h.good];
    if (!row || typeof row.price !== "number" || !(row.price > 0)) return;
    if (row.rarity && row.rarity.type === "earned-only") return;
    if (ownedIds()[h.good]) return;
    var basket = readBasket();
    if (!basketEntry(basket, h.good)) {
      basket.push({ id: h.good, currency: "usd" });
      writeBasket(basket);
    }
  }
  /* The discount the buy tap carries, or null: the
   * hand-off's Embers, clamped to the purse the page
   * can read and to the good's own cap — the stall
   * core validates it whole again on its own ground. */
  function handoffDiscount(basket) {
    var h = readHandoff();
    if (!h || !(h.embers > 0)) return null;
    if (!basketEntry(basket, h.good)) return null;
    var entry = basketEntry(basket, h.good);
    if (entry.currency !== "usd") return null;
    var row = catalogueById[h.good];
    if (!row || typeof row.price !== "number") return null;
    var cap = Math.floor(Math.round(row.price * 100) / 2 / 10);
    var embers = Math.min(h.embers, cap, emberBalance());
    if (!(embers >= 1)) return null;
    var tag = (Math.random().toString(36).slice(2, 8) +
      Math.random().toString(36).slice(2, 6)).slice(0, 10);
    var day = todayPattern().patternDay;
    return {
      good: h.good, embers: embers, tag: tag,
      day: typeof day === "number" ? day : 0,
    };
  }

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
  function priceWords(row, currency) {
    return currency === "embers"
      ? row.embers + " Embers" : "$" + row.price;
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
      var entry = basketEntry(basket, row.id);
      return '<span class="stall-buy-state">In your basket — ' +
        priceWords(row, entry.currency) + ".</span>" +
        '<button type="button" class="stall-mini-btn" data-remove="' +
        row.id + '">Remove</button>';
    }
    var html = '<button type="button" class="stall-add-btn" data-add="' +
      row.id + '" data-cur="usd">Add to basket <span class="stall-add-price">— $' +
      row.price + "</span></button>";
    if (typeof row.embers === "number" && row.embers > 0) {
      html += '<button type="button" class="stall-add-btn" data-add="' +
        row.id + '" data-cur="embers">Add to basket <span class="stall-add-price">— ' +
        row.embers + " Embers</span></button>";
    }
    return html;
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
    var t = { count: 0, usd: 0, embers: 0 };
    basket.forEach(function (e) {
      var row = catalogueById[e.id];
      if (!row) return;
      t.count++;
      if (e.currency === "embers") {
        t.embers += typeof row.embers === "number" ? row.embers : 0;
      } else {
        t.usd += typeof row.price === "number" ? row.price : 0;
      }
    });
    return t;
  }
  function totalsWords(t) {
    var parts = [];
    if (t.usd > 0) parts.push("$" + t.usd);
    if (t.embers > 0) parts.push(t.embers + " Embers");
    return parts.join(" · ");
  }
  var barWords = "";
  function standBar(words) {
    if (typeof words === "string") barWords = words;
    var basket = readBasket();
    var t = tallies(basket);
    var balance = emberBalance();
    var short = t.embers > balance;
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
    /* The hand-off's Embers, spoken before any buying:
     * what stands against the good, and what it takes
     * off — the same numbers the till will settle. */
    var hd = readHandoff();
    if (hd && hd.embers > 0 && basketEntry(basket, hd.good)) {
      var hdRow = catalogueById[hd.good];
      var hdEntry = basketEntry(basket, hd.good);
      if (hdRow && hdEntry.currency === "usd"
          && typeof hdRow.price === "number") {
        var hdCap = Math.floor(Math.round(hdRow.price * 100) / 2 / 10);
        var hdEmbers = Math.min(hd.embers, hdCap, balance);
        if (hdEmbers >= 1) {
          html += '<p class="stall-basket-embers">' + hdEmbers +
            (hdEmbers === 1 ? " Ember" : " Embers") + " stand against " +
            esc(hdRow.name) + " — $" + (hdEmbers / 10).toFixed(2) +
            " off at the till, settled in your record when the " +
            "order is read back.</p>";
        }
      }
    }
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
          priceWords(row, e.currency) + "</span>";
        if (e.currency === "embers"
            && typeof row.price === "number" && row.price > 0) {
          html += '<button type="button" class="stall-mini-btn" ' +
            'data-flip="' + row.id + '">Pay in $ instead</button>';
        } else if (e.currency === "usd"
            && typeof row.embers === "number" && row.embers > 0) {
          html += '<button type="button" class="stall-mini-btn" ' +
            'data-flip="' + row.id + '">Pay in Embers instead</button>';
        }
        html += '<button type="button" class="stall-mini-btn" ' +
          'data-remove="' + row.id + '">Remove</button></div>';
      });
      html += '<p class="stall-basket-total">Total — ' +
        totalsWords(t) + ".</p>";
      if (t.embers > 0) {
        html += '<p class="stall-basket-embers">Your record holds ' +
          balance + (balance === 1 ? " Ember" : " Embers") + "." +
          (short
            ? " That cannot cover these goods yet — Embers are earned " +
              "by living the days. Pay for them in dollars instead, " +
              "or take them out of the basket."
            : "") + "</p>";
      }
      html += "</div>";
    } else if (short) {
      html += '<p class="stall-basket-embers">Your record holds ' +
        balance + (balance === 1 ? " Ember" : " Embers") +
        " — not enough for the Ember goods yet. See the basket " +
        "to pay for them in dollars instead.</p>";
    }
    bar.innerHTML = html;
    bar.style.display = "";
  }

  /* ---- the buy tap: Embers settle here; dollars go to Stripe ---- */
  function buyBasket() {
    var basket = readBasket();
    if (!basket.length) return;
    var t = tallies(basket);
    var balance = emberBalance();
    if (t.embers > balance) {
      basketOpen = true;
      standBar("<strong>The Ember goods cannot be bought yet.</strong> " +
        "They need " + t.embers + " Embers, and your record holds " +
        balance + ". Nothing was charged and nothing was taken. " +
        "Pay for those goods in dollars instead, or take them out " +
        "of the basket.");
      syncBuyRowsOnly();
      return;
    }
    var settled = [], failed = [], settledEmbers = 0;
    basket.filter(function (e) { return e.currency === "embers"; })
      .forEach(function (e) {
        var row = catalogueById[e.id];
        var entry = row && writeProvenance(e.id, row, {
          sessionId: "",
          paidWith: "Embers",
          fromWhom: "The Spark Stall — paid in Embers",
        });
        if (entry) {
          settled.push(e);
          settledEmbers += typeof row.embers === "number" ? row.embers : 0;
        } else {
          failed.push(e);
        }
      });
    if (settled.length) {
      debitEmbers(settledEmbers);
      var settledIds = {};
      settled.forEach(function (e) { settledIds[e.id] = true; });
      basket = basket.filter(function (e) { return !settledIds[e.id]; });
      writeBasket(basket);
    }
    if (failed.length) {
      standBar("<strong>" +
        failed.map(function (e) {
          var row = catalogueById[e.id];
          return esc(row ? row.name : e.id);
        }).join(", ") +
        " could not be written just now</strong> — they stay in your " +
        "basket, and no Embers were taken for them. The rest of the " +
        "basket stands as it was.");
      syncBuyRowsOnly();
      return;
    }
    var settledWords = settled.length
      ? "<strong>Paid in Embers — thank you.</strong> " +
        settled.map(function (e) {
          var row = catalogueById[e.id];
          return esc(row ? row.name : e.id);
        }).join(", ") +
        (settled.length === 1 ? " is" : " are") +
        " written into your Spark's record as purchased. "
      : "";
    if (!basket.length) {
      standBar(settledWords +
        "Your basket is empty — everything in it is yours.");
      syncBuyRowsOnly();
      carryPush();
      return;
    }
    if (settled.length) {
      try {
        window.sessionStorage.setItem(
          "sof.spark.basket.embers-settled", "1");
      } catch (e) { /* the marker is a courtesy, never a gate */ }
    }
    standBar(settledWords + "Opening secure checkout…");
    syncBuyRowsOnly();
    /* The game's hand-off discount (Dec 7, 2026):
     * when the door's Embers stand against a good in
     * this basket, they ride the checkout — the stall
     * core validates them whole and the paid order
     * carries them back, where the spend is settled
     * into the record (see the return above). */
    var discount = handoffDiscount(basket);
    fetch("/.netlify/functions/stall", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "checkout",
        items: basket.map(function (e) { return e.id; }),
        passport: keeperPassport(),
        session: keeperSession(),
        emberDiscount: discount,
        successUrl: window.location.origin +
          "/companions.html?order=placed&session_id={CHECKOUT_SESSION_ID}",
        cancelUrl: window.location.origin +
          "/companions.html?order=cancelled",
      }),
    }).then(function (res) { return res.json(); })
      .then(function (session) {
        if (session && session.ok && session.url) {
          window.location.assign(session.url);
        } else {
          standBar(settledWords + ((session && session.words) ||
            "Checkout could not open. Nothing was charged."));
          syncBuyRowsOnly();
        }
      })
      .catch(function () {
        standBar(settledWords + "Checkout could not be reached. " +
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
      basket.push({ id: id, currency: add.getAttribute("data-cur") });
      writeBasket(basket);
      barWords = "";
      syncBuyUI();
      return;
    }
    var remove = t.closest("[data-remove]");
    if (remove) {
      var rid = remove.getAttribute("data-remove");
      writeBasket(readBasket().filter(function (e) { return e.id !== rid; }));
      barWords = "";
      syncBuyUI();
      return;
    }
    var flip = t.closest("[data-flip]");
    if (flip) {
      var fid = flip.getAttribute("data-flip");
      var fb = readBasket();
      var fe = basketEntry(fb, fid);
      if (fe) {
        fe.currency = fe.currency === "embers" ? "usd" : "embers";
        writeBasket(fb);
      }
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
