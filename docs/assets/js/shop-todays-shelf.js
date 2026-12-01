/* Today's Shelf — the shop's rotating feature
 * (redesign, Nov 30, 2026).
 *
 * One shelf is featured each day, chosen deterministically
 * by the real Pattern Day, read from the single temporal
 * authority — PatternCalendar.fromCivilDate, at the
 * visitor's local midnight, the site's standing day rule.
 * The rotation runs across the four selling shelves: the
 * calendar, the bands, a named Spark good, a shirt.
 *
 * Rotation only, and labelled as itself: every shelf on
 * the page stands every day, nothing is scarce, nothing
 * counts down. If the calendar engine or the goods data
 * cannot be read, the printed fallback line simply
 * stands, and the page is whole without this file.
 */
(function () {
  "use strict";
  var line = document.getElementById("todays-shelf-line");
  if (!line) return;
  var engine = window.PatternCalendar;
  if (!engine || typeof engine.fromCivilDate !== "function") return;

  var TEES = [
    ["The Living Equation", "https://codex-of-reality-shop.fourthwall.com/products/the-living-equation"],
    ["Let There Be Resonance", "https://codex-of-reality-shop.fourthwall.com/products/let-there-be-resonance"],
    ["The Sphere Wheel", "https://codex-of-reality-shop.fourthwall.com/products/the-sphere-wheel"],
    ["Scroll of Fire", "https://codex-of-reality-shop.fourthwall.com/products/scroll-of-fire"],
    ["Scribe of Circuits", "https://codex-of-reality-shop.fourthwall.com/products/scribe-of-circuits"],
    ["Pattern Day", "https://codex-of-reality-shop.fourthwall.com/products/pattern-day"],
  ];
  var PRICE = { Pocket: 2, Keeper: 7, Heirloom: 19 };

  function feature(label, name, href, detail, external) {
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
      boundaryMode: "midnight",
    });
  } catch (err) {
    return; /* the printed fallback stands */
  }
  if (!summary) return;

  var pd = Number(summary.dayOfPatternYear);
  if (!pd || pd < 1) {
    /* A day outside the count — the Day Out of Time or the
     * Deep Time Day. Its own product is today's shelf. */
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
    fetch("assets/data/spark-goods.json",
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
})();
