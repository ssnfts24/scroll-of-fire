/* The shop's Spark preview window (Dec 2, 2026, Aaron's
 * word on the voice call): "a little window of your Spark
 * right above the items, so that way when you click on
 * highlight a item it appears on your Spark... just to
 * make it really clear."
 *
 * The panel stands at the top of the shop's goods shelf.
 * The figure is drawn by the ONE dressing road the site
 * has: the Stall's shared stage (window.SparkStallStage,
 * opened by spark-goods.js) — SparkCompanion.generate and
 * renderSVG grow the Spark from the record at
 * sof.spark.v1, and the stall's figure builder dresses it
 * with each good's stage drawing. No second renderer
 * stands here.
 *
 * WHOSE SPARK STANDS HERE (Aaron's ruling, Dec 2, 2026,
 * before this build merges: "that sample spark on the
 * shop should be your actual spark"): the keeper's own
 * Spark, never a stand-in dressed as theirs. The account
 * holds the Spark (record 363): a keeper who signs in on
 * a fresh device has no record on the device until the
 * sign-in sync seats it, and the sync is the account
 * record dealer's work (spark-account-record.js, which
 * the shop page now loads like the Companions and
 * account pages do). So the window's first drawing WAITS
 * for the dealer's ready promise, the same wait the Your
 * Spark room's shelf keeps before its first drawing: a
 * sign-in may seat the Spark here first, and only then
 * does the window read what stands on this device. With
 * no dealer on the page, the window proceeds exactly as
 * it always has. The seating, when it happens, is the
 * account road's own act; this window's road stays read
 * only, and looking still never wears anything.
 *
 * READ ONLY, by construction: this file holds no storage
 * write of any kind. Looking never wears anything and
 * never changes a record; a good is worn for real only
 * through the standing roads (the Stall's shelf and the
 * Companions "Put on my Spark", record 362), which this
 * file never calls.
 *
 * THE GOOD'S OWN VIEW (Dec 7, 2026 — Aaron, from his
 * phone: "digital items I cannot select. It selects the
 * whole box. I think those items and how they are
 * selected and viewed needs to be different"): until
 * today this script hung its preview on a click listener
 * over the WHOLE card, so any tap anywhere on a digital
 * good merely selected the box and lit its outline; the
 * good itself could not be opened or read from here, and
 * the preview panel the tap changed stands at the top of
 * the section, off a phone's screen. Now each card
 * carries two named controls and no card-wide listener:
 * "See it on your Spark" previews, and brings the panel
 * into view so the tap's answer can be seen; "View the
 * good" opens the good's own view — the good worn on the
 * Spark in full, what it does, its band and price, and
 * the price Embers take it to at the Stall (the stall's
 * own price line, in the stall's own shape), and the
 * road to take it at the Stall. Ember on this shelf is
 * presented the way the standing law runs it (Aaron's
 * ruling, Dec 8, 2026, the Ember remodel): Ember is a
 * discount, never a price — at the Stall it takes a
 * digital good down to its floor, the one table the
 * stall's stage door carries; the discount-code road
 * (10 Embers = $1 off, $5 off at most on a made thing)
 * belongs to the Fourthwall goods and is shop-ember.js's
 * to speak. Still read only: the view writes nothing,
 * wears nothing, and buys nothing — taking a good stays
 * the Stall's road, as the section's own words have
 * always said.
 *
 * By default the panel shows what the keeper's Spark
 * already carries, read from the goods shelf at
 * sof.spark.goods.v1 the way the shop's Your Shelf reads
 * it. Tapping a good on the shelf previews that good on
 * the figure: it joins what the Spark carries, under the
 * stall's own stage rules (one flame wrap at a time, one
 * sky at a time). The reset button returns the panel to
 * what the Spark carries.
 *
 * A visitor with no Spark record meets the stall's own
 * sample cast, framed the way the site frames it on the
 * homepage and at the Hearth: BY NAME (Kalo, Nan, Seor,
 * Galiri, Raan — five since Dec 7, 2026, when Siram came
 * off the cast under the purpose ruling), in the title,
 * the line, and the
 * figure's label — a sample, an example only, never
 * named as the visitor's own Spark, held in page memory
 * only. When a tapped good brings a different member of
 * the cast forward, the line names that member too: the
 * figure never changes identity in silence.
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
    var panel = document.getElementById("shop-spark-preview");
    var art = document.getElementById("shop-preview-art");
    var title = document.getElementById("shop-preview-title");
    var line = document.getElementById("shop-preview-line");
    var reset = document.getElementById("shop-preview-reset");
    var section = document.getElementById("spark-goods-shelf");
    if (!panel || !art || !title || !line || !section) return;
    var Stage = window.SparkStallStage;
    if (!Stage || !Stage.figure || !Stage.readKeeper) return;

    /* The first drawing waits for the account record
     * sync, the Your Spark room shelf's own pattern: a
     * sign-in may restore the account's stored record
     * onto this device (the Spark and what it carries)
     * before the window reads what stands here. Without
     * the dealer on the page, the window proceeds at
     * once, exactly as it always has. */
    var dealerReady = (window.SparkAccountRecord
        && window.SparkAccountRecord.ready)
      || Promise.resolve(null);
    var begun = false;
    function begin() {
      if (begun) return;
      begun = true;
      var keeper = null;
      try { keeper = Stage.readKeeper(); } catch (e) { keeper = null; }
      Stage.setKeeper(keeper);
      start(keeper);
    }
    dealerReady.then(begin, begin);

    function start(keeper) {

    /* What the Spark already carries, from the device
     * goods shelf — the same entries Your Shelf reads.
     * Ids only; the catalogue resolves them to goods. */
    function carriedIds() {
      var ids = [];
      try {
        var raw = window.localStorage.getItem("sof.spark.goods.v1");
        var parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return ids;
        var seen = {};
        parsed.forEach(function (e) {
          var id = e && (e.itemId || e.id);
          if (id && !seen[id]) { seen[id] = true; ids.push(id); }
        });
      } catch (e) { /* no shelf readable: the plain figure stands */ }
      return ids;
    }

    /* The stall's stage rules, kept while a set is built:
     * one flame wrap at a time, one sky at a time; a later
     * wrap or sky takes the earlier one's place. */
    function buildSet(byId, ids) {
      var wrapId = null, themeId = null;
      ids.forEach(function (id) {
        var it = byId[id];
        if (!it) return;
        if (Stage.shelfOf(it) === "wraps") wrapId = id;
        if (it.form === "ground-theme") themeId = id;
      });
      return ids.filter(function (id) {
        var it = byId[id];
        if (!it) return false;
        if (Stage.shelfOf(it) === "wraps") return id === wrapId;
        if (it.form === "ground-theme") return id === themeId;
        return true;
      }).map(function (id) { return byId[id]; });
    }

    function draw(items, label) {
      art.innerHTML = Stage.figure(items, label, items[items.length - 1]);
    }

    /* The name of the sample standing for a good (or, with
     * no good, the cast member the plain stage stands):
     * the same member the figure builder will draw, read
     * from the stall's own cast, so the words and the
     * figure always name the same Spark. */
    function sampleName(it) {
      try {
        var c = Stage.sampleFor(it || null);
        return c && c.name ? c.name : null;
      } catch (e) { return null; }
    }

    packedFetch("assets/data/spark-goods.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        var byId = {};
        data.items.forEach(function (it) { byId[it.id] = it; });

        var baseIds = keeper ? carriedIds() : [];
        var baseItems = buildSet(byId, baseIds);
        var current = null; // the good being previewed, when one is

        function drawBase() {
          current = null;
          if (keeper) {
            title.textContent = "Your Spark";
            line.textContent = baseItems.length
              ? keeper.name + ", wearing what it carries. Tap an item on the shelf to see it here too."
              : "This is " + keeper.name + ", your own Spark. Tap an item on the shelf to see it on " + keeper.name + ".";
            draw(baseItems, keeper.name + ", your Spark, wearing what it carries");
          } else {
            var name = sampleName(null);
            title.textContent = name ? name + ", a sample Spark" : "A Sample Spark";
            line.textContent = name
              ? name + " is a sample Spark, one of the sample cast, standing here as an example only. Tap an item on the shelf to see it worn. Your own Spark will stand here once it is yours."
              : "A sample Spark stands here, an example only. Tap an item on the shelf to see it worn. Your own Spark would wear these its own way.";
            draw([], name
              ? name + ", a sample Spark, an example only, never any keeper's own Spark"
              : "A sample Spark, an example only, never any keeper's own Spark");
          }
          if (reset) reset.hidden = true;
          section.querySelectorAll(".previewing").forEach(function (el) {
            el.classList.remove("previewing");
          });
        }

        /* The good's price, in the stall's own shape
         * (spark-goods.js's priceLine): band, dollars,
         * and the price Embers take the good to, from
         * the one discount table the stage door carries.
         * Earned-only goods have no price, ever. */
        function priceLineFor(it) {
          if (it.rarity && it.rarity.type === "earned-only") {
            return "Earned, never sold — no price, ever.";
          }
          var p = it.band + " · $" + it.price + " catalogue";
          var priceCents = Math.round(it.price * 100);
          var floor = Stage.digitalFloorCents(priceCents);
          if (floor < priceCents) {
            p += " · with Embers, as low as $" + (floor / 100).toFixed(2);
          }
          return p;
        }

        function preview(it, el) {
          var ids = baseIds.slice();
          if (ids.indexOf(it.id) === -1) ids.push(it.id);
          var items = buildSet(byId, ids);
          current = it;
          if (keeper) {
            title.textContent = "Your Spark";
            line.textContent = "Seeing " + it.name + " on " + keeper.name + ".";
            draw(items, it.name + ", shown on " + keeper.name + ", your Spark");
          } else {
            var name = sampleName(it);
            title.textContent = name ? name + ", a sample Spark" : "A Sample Spark";
            line.textContent = name
              ? "Seeing " + it.name + " on " + name + ", a sample Spark, an example only."
              : "Seeing " + it.name + " on a sample Spark, an example only.";
            draw(items, name
              ? it.name + ", shown on " + name + ", a sample Spark, an example only"
              : it.name + ", shown on a sample Spark, an example only");
          }
          if (reset) {
            reset.textContent = keeper
              ? "Back to what your Spark wears"
              : "Back to the plain sample";
            reset.hidden = false;
          }
          section.querySelectorAll(".previewing").forEach(function (other) {
            other.classList.remove("previewing");
          });
          if (el) el.classList.add("previewing");
          /* The panel stands at the top of the section;
           * on a phone the tapped good is far below it.
           * Bring the panel into view, so the tap's
           * answer is seen where the tap was made. */
          if (panel && typeof panel.scrollIntoView === "function") {
            panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
        }

        /* ---- the good's own view (Dec 7, 2026) ----
         * One view, built once, filled per good: the
         * stall detail's shape on this page — the good
         * worn on the Spark in full, what it does, its
         * price in the stall's own line, and the road to
         * take it. While it stands, the roaming presence
         * steps aside (the body class shop.css answers),
         * the menu-present precedent: furniture yields to
         * the panel the keeper opened. */
        var view = document.createElement("div");
        view.className = "shop-good-view";
        view.hidden = true;
        var viewCard = document.createElement("div");
        viewCard.className = "shop-good-view-card";
        viewCard.setAttribute("role", "dialog");
        viewCard.setAttribute("aria-modal", "true");
        var viewClose = document.createElement("button");
        viewClose.type = "button";
        viewClose.className = "shop-good-view-close";
        viewClose.textContent = "Close";
        var viewArt = document.createElement("div");
        viewArt.className = "shop-good-view-art";
        var viewName = document.createElement("h3");
        viewName.className = "shop-good-view-name";
        var viewPrice = document.createElement("p");
        viewPrice.className = "shop-good-view-price";
        var viewDoes = document.createElement("p");
        viewDoes.className = "shop-good-view-does";
        var viewOn = document.createElement("p");
        viewOn.className = "shop-good-view-on";
        var viewRoad = document.createElement("p");
        viewRoad.className = "shop-good-view-road";
        var viewRoadWords = document.createElement("span");
        var viewLink = document.createElement("a");
        viewLink.className = "btn shop-good-view-link";
        viewLink.href = "companions.html#spark-stall";
        viewLink.textContent = "Take it at the Stall";
        viewRoad.appendChild(viewRoadWords);
        viewRoad.appendChild(viewLink);
        viewCard.appendChild(viewClose);
        viewCard.appendChild(viewArt);
        viewCard.appendChild(viewName);
        viewCard.appendChild(viewPrice);
        viewCard.appendChild(viewDoes);
        viewCard.appendChild(viewOn);
        viewCard.appendChild(viewRoad);
        view.appendChild(viewCard);
        /* The view hangs on the body, not the section: the
         * living layer's reveal machinery transforms <main>,
         * and a fixed layer inside a transformed ancestor
         * stops being fixed to the screen — it scrolls away
         * under the header instead of standing over the
         * page. On the body it is a true screen layer. */
        if (document.body && document.body.appendChild) {
          document.body.appendChild(view);
        } else {
          section.appendChild(view);
        }

        var viewReturn = null;
        function openView(it, btn) {
          var ids = baseIds.slice();
          if (ids.indexOf(it.id) === -1) ids.push(it.id);
          var items = buildSet(byId, ids);
          viewArt.innerHTML = Stage.figure(items, keeper
            ? it.name + ", shown on " + keeper.name + ", your Spark"
            : it.name + ", shown on " + (sampleName(it) || "a sample Spark") +
              ", a sample Spark, an example only", it);
          viewName.textContent = it.name;
          viewPrice.textContent = priceLineFor(it);
          viewDoes.textContent = it.does || it.onSpark || "";
          viewOn.textContent = it.onSpark || "";
          var earnedOnly = it.rarity && it.rarity.type === "earned-only";
          viewRoadWords.textContent = earnedOnly
            ? "Earned by living the days with your Spark. It is never sold, here or anywhere."
            : "Goods are taken at the Stall, beside your Spark, where Embers take money off.";
          viewLink.hidden = !!earnedOnly;
          viewReturn = btn || null;
          view.hidden = false;
          if (document.body && document.body.classList) {
            document.body.classList.add("shop-good-view-open");
          }
          if (typeof viewClose.focus === "function") viewClose.focus();
        }
        function closeView() {
          view.hidden = true;
          if (document.body && document.body.classList) {
            document.body.classList.remove("shop-good-view-open");
          }
          if (viewReturn && typeof viewReturn.focus === "function") {
            viewReturn.focus();
          }
          viewReturn = null;
        }
        viewClose.addEventListener("click", closeView);
        view.addEventListener("click", function (ev) {
          if (ev.target === view) closeView();
        });
        document.addEventListener("keydown", function (ev) {
          if (ev.key === "Escape" && !view.hidden) closeView();
        });

        /* Every good on the shelf gains its two named
         * controls: the full cards of the First Shelf and
         * the compact rows after them alike, each named
         * by the picture file it carries, which is the
         * catalogue id. The buttons' printed words follow
         * the state: a sample is never offered under
         * "your Spark". NO click listener stands on the
         * card itself (Dec 7, 2026): the whole box is
         * never the tap target again — a tap that means
         * nothing does nothing, and the two acts a keeper
         * can take stand on their own buttons. The
         * card also gains the good's Embers line — the
         * price Embers take it to at the Stall — so
         * Ember's standing on a digital good is printed
         * where the good stands, the way the Fourthwall
         * goods print theirs. */
        var tappables = [];
        section.querySelectorAll(".good-card, .catalogue-list li")
          .forEach(function (el) { tappables.push(el); });
        tappables.forEach(function (el) {
          var img = el.querySelector("img");
          var m = img && img.getAttribute("src")
            ? img.getAttribute("src").match(/goods\/([^./]+)\.svg/)
            : null;
          var it = m ? byId[m[1]] : null;
          if (!it) return;
          var actions = document.createElement("span");
          actions.className = "good-actions";
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "good-preview-btn";
          btn.textContent = keeper
            ? "See it on your Spark"
            : "See it on a sample Spark";
          btn.setAttribute("aria-label",
            "See " + it.name + " on " + (keeper ? "your Spark" : "a sample Spark"));
          btn.addEventListener("click", function () { preview(it, el); });
          actions.appendChild(btn);
          var viewBtn = document.createElement("button");
          viewBtn.type = "button";
          viewBtn.className = "good-view-btn";
          viewBtn.textContent = "View the good";
          viewBtn.setAttribute("aria-label",
            "View " + it.name + " — what it is, its price, and the road to take it");
          viewBtn.addEventListener("click", function () { openView(it, viewBtn); });
          actions.appendChild(viewBtn);
          var floorCents = typeof it.price === "number" && it.price > 0
            ? Stage.digitalFloorCents(Math.round(it.price * 100)) : null;
          if (floorCents != null && floorCents < Math.round(it.price * 100)) {
            var emberLine = document.createElement("span");
            emberLine.className = "good-ember-line";
            emberLine.textContent = "Embers take it to $" +
              (floorCents / 100).toFixed(2) + " at the Stall";
            actions.appendChild(emberLine);
          } else if (it.rarity && it.rarity.type === "earned-only") {
            var earnedLine = document.createElement("span");
            earnedLine.className = "good-ember-line";
            earnedLine.textContent = "Earned by living — never sold";
            actions.appendChild(earnedLine);
          }
          el.appendChild(actions);
        });

        if (reset) reset.addEventListener("click", drawBase);
        drawBase();
      })
      .catch(function () { /* the printed words stand; the page is whole */ });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
