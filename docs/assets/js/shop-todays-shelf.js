/* The shop's day, and Today's Shelf — the rotating
 * feature (redesign Nov 30, 2026; the day greeting
 * folded in the same night, Aaron's word).
 *
 * The page opens by greeting the buyer with today's
 * real Pattern coordinate — Pattern Day N · Moon M,
 * Day D — read from the single temporal authority,
 * PatternCalendar.fromCivilDate, at the visitor's local
 * sunset — the day is born at the Turning (Aaron's ruling,
 * Dec 7, 2026), the site's standing day rule. The store
 * lives on the same clock as the rest of the site.
 *
 * One shelf is then featured for the day, chosen
 * deterministically by that same Pattern Day, rotating
 * across the four selling shelves: the calendar, the
 * bands, a named Spark good, a shirt. Rotation only,
 * and labelled as itself: every shelf on the page
 * stands every day, nothing is scarce, nothing counts
 * down. The choice is also published on
 * window.__shopTodaysShelf (and as a "shop:todays-shelf"
 * event) so the page's Spark seat can present it.
 *
 * If the calendar engine or the goods data cannot be
 * read, the printed fallback lines simply stand, and
 * the page is whole without this file.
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

  var TEES = [
    ["The Living Equation", "https://codex-of-reality-shop.fourthwall.com/products/the-living-equation"],
    ["Let There Be Resonance", "https://codex-of-reality-shop.fourthwall.com/products/let-there-be-resonance"],
    ["The Sphere Wheel", "https://codex-of-reality-shop.fourthwall.com/products/the-sphere-wheel"],
    ["Scroll of Fire", "https://codex-of-reality-shop.fourthwall.com/products/scroll-of-fire"],
    ["Scribe of Circuits", "https://codex-of-reality-shop.fourthwall.com/products/scribe-of-circuits"],
    ["Pattern Day", "https://codex-of-reality-shop.fourthwall.com/products/pattern-day"],
  ];
  var PRICE = { Pocket: 2, Keeper: 7, Heirloom: 19 };

  function init() {
    var line = document.getElementById("todays-shelf-line");
    var dayLine = document.getElementById("shop-day-line");
    var engine = window.PatternCalendar;
    if (!engine || typeof engine.fromCivilDate !== "function") return;

    function feature(label, name, href, detail, external) {
      var choice = { label: label, name: name, href: href, detail: detail };
      window.__shopTodaysShelf = choice;
      window.dispatchEvent(new CustomEvent("shop:todays-shelf", { detail: choice }));
      if (!line) return;
      var strong = document.createElement("strong");
      strong.textContent = label + " — ";
      var link = document.createElement("a");
      link.href = href;
      link.textContent = name;
      if (external) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      line.replaceChildren(
        strong, link, document.createTextNode(" · " + detail));
    }

    function calendarFeature(label) {
      feature(label, "The Pattern Calendar 2027–2028",
        "./shop.html#pattern-calendar",
        "$9.99 — delivered by email the moment you pay");
    }

    var summary;
    try {
      summary = engine.fromCivilDate({
        date: new Date(),
        timeZone: (window.Intl && Intl.DateTimeFormat()
          .resolvedOptions().timeZone) || "UTC",
        boundaryMode: "sunset",
      });
    } catch (err) {
      return; /* the printed fallbacks stand */
    }
    if (!summary) return;

    /* ---- the day greets the buyer ---- */
    if (dayLine) {
      if (summary.insideCountedYear
          && typeof summary.dayOfPatternYear === "number") {
        dayLine.textContent = "Pattern Day " + summary.dayOfPatternYear
          + " · Moon " + summary.moon + ", Day " + summary.day
          + " — the shop keeps the same day as the rest of the"
          + " site, read at your local sunset.";
      } else {
        dayLine.textContent = "Today is "
          + (summary.moonName || "a day outside the count")
          + " — a day outside the count, and the shop keeps it"
          + " with the rest of the site.";
      }
    }

    var pd = Number(summary.dayOfPatternYear);
    if (!pd || pd < 1) {
      /* A day outside the count — the Day Out of Time or
       * the Deep Time Day. Its own product is today's shelf. */
      calendarFeature("Today stands outside the count");
      return;
    }

    var label = "Pattern Day " + pd;
    var kind = pd % 4;
    if (kind === 0) {
      calendarFeature(label);
    } else if (kind === 1) {
      if (pd % 2 === 0) {
        feature(label, "Tensor Band — Single Band",
          "./shop.html#tensor-bands",
          "$44.44 — made to order, confirmed in writing before the forge");
      } else {
        feature(label, "Tensor Bands — the Pair Forged Together",
          "./shop.html#tensor-bands",
          "$88.88 — made to order, confirmed in writing before the forge");
      }
    } else if (kind === 2) {
      var fallback = function () {
        feature(label, "The Wayfarer's Lantern",
          "./companions.html#spark-stall",
          "Keeper · $7 — at the Stall, beside your Spark");
      };
      packedFetch("assets/data/spark-goods.json",
        { headers: { accept: "application/json" } })
        .then(function (res) { return res.ok ? res.json() : null; })
        .then(function (data) {
          var sellable = ((data && data.items) || [])
            .filter(function (x) { return x && x.band && PRICE[x.band]; });
          if (!sellable.length) { fallback(); return; }
          var good = sellable[pd % sellable.length];
          feature(label, good.name, "./companions.html#spark-stall",
            good.band + " · $" + PRICE[good.band] +
            " — at the Stall, beside your Spark");
        })
        .catch(fallback);
    } else {
      var tee = TEES[pd % TEES.length];
      feature(label, tee[0], tee[1],
        "$28 — printed & shipped by Fourthwall", true);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
