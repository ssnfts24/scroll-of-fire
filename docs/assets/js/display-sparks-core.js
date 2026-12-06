"use strict";

/*
 * The display Sparks' shared core (Dec 5, 2026, Aaron's word:
 * "And do all of these"). No DOM, no storage, no network: the
 * same file runs in the browser and in Node tests.
 *
 * THE CAST LAW: these Sparks are the SITE'S OWN cast, plainly
 * framed as such wherever they stand. This file reads no Spark
 * record, writes nothing anywhere, and touches no passport,
 * minting, goods, or Whole Record road. The keeper's own Spark
 * is never read, named, dressed, or stood in for here.
 *
 * What stands here: the shop catalogue read from the shop
 * page's own JSON-LD (never a copied list), the featured
 * shelf's rotation by Pattern Day, the fit-answer over the
 * goods' own words, the game's shared World of the Day deal
 * carried whole, and the Moon / rest-day decisions the two
 * Sphere-seat Sparks appear by.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DisplaySparksCore = factory();
})(typeof self !== "undefined" ? self : this, function () {

  /* -------------------------------------------------- shop */

  // The catalogue, read from the shop page's own JSON-LD
  // ItemLists. Each good: { name, price (a number, or null when
  // the offer is a range), low, high, description, url }.
  // The url is the good's own road as the page prints it.
  function catalogueFromJsonLdTexts(texts) {
    var goods = [];
    var seen = {};
    (texts || []).forEach(function (text) {
      var data;
      try { data = JSON.parse(text); } catch (e) { return; }
      var graph = (data && data["@graph"]) || [];
      graph.forEach(function (node) {
        if (!node || node["@type"] !== "ItemList") return;
        (node.itemListElement || []).forEach(function (entry) {
          var item = entry && entry.item;
          if (!item || item["@type"] !== "Product" || !item.name) return;
          if (seen[item.name]) return;
          seen[item.name] = true;
          var offers = item.offers || {};
          var price = offers.price != null ? Number(offers.price) : null;
          goods.push({
            name: item.name,
            price: Number.isFinite(price) ? price : null,
            low: offers.lowPrice != null ? Number(offers.lowPrice) : null,
            high: offers.highPrice != null ? Number(offers.highPrice) : null,
            description: item.description || "",
            url: item.url || offers.url || ""
          });
        });
      });
    });
    return goods;
  }

  function priceLine(good) {
    if (!good) return "";
    if (good.price != null) return "$" + good.price.toFixed(2);
    if (good.low != null && good.high != null) {
      return "$" + good.low.toFixed(2) + " to $" + good.high.toFixed(2);
    }
    return "";
  }

  // The featured shelf: three goods dealt by the Pattern Day,
  // turning deterministically across the whole catalogue.
  // Rotation only — every good stands every day.
  function featuredForDay(goods, patternDay) {
    if (!goods || !goods.length) return [];
    var n = goods.length;
    var start = ((Math.abs(Math.floor(patternDay || 1)) - 1) * 3) % n;
    var out = [];
    for (var i = 0; i < Math.min(3, n); i++) out.push(goods[(start + i) % n]);
    return out;
  }

  var STOP = { a: 1, an: 1, the: 1, who: 1, what: 1, fits: 1, fit: 1, for: 1,
    person: 1, someone: 1, likes: 1, like: 1, loves: 1, love: 1, into: 1,
    and: 1, or: 1, of: 1, to: 1, is: 1, are: 1, would: 1, suit: 1, suits: 1,
    give: 1, gift: 1, buy: 1, get: 1, me: 1, my: 1, i: 1, im: 1, "i'm": 1 };

  function wordsOf(text) {
    return String(text || "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ")
      .split(/\s+/).filter(Boolean);
  }

  // "What fits a person who…" — the goods whose own names and
  // descriptions meet the ask's words. Up to three, best first.
  function fitAnswer(goods, ask) {
    var askWords = wordsOf(ask).filter(function (w) { return !STOP[w]; });
    if (!askWords.length || !goods || !goods.length) return [];
    var scored = [];
    goods.forEach(function (good, idx) {
      var hay = wordsOf(good.name + " " + good.description);
      var set = {};
      hay.forEach(function (w) { set[w] = true; });
      var score = 0;
      askWords.forEach(function (w) { if (set[w]) score++; });
      if (score) scored.push({ good: good, score: score, idx: idx });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    return scored.slice(0, 3).map(function (s) { return s.good; });
  }

  /* --------------------------------------- World of the Day */

  // The game's spoken road, in GateLevels.all() order, carried
  // whole from the game's own list (Dec 5, 2026). Position 45
  // is the hidden world: it stands in the list because the deal
  // counts positions, and it is never dealt.
  var WORLDS = [
    "First Awakening", "First Cascade", "The Primed Field", "The Bank",
    "The Prism", "The Gilded Hour", "The Bloom", "Crossed Light",
    "Dawn Chorus", "The Hidden One", "The Trellis", "The Long Chain",
    "Many Roads", "The Second Flowering", "The Whole World", "The Long Light",
    "The Open Gate", "The Watering", "The Prism's Answer", "The Ferry",
    "Echo Relay", "The Current", "The Falling Stone", "Reunion",
    "Crossed Storms", "The Far Bank", "The Narrow Gate", "The Deep Field",
    "The Whole Sky", "The Counterweight", "The Tower", "The Sleeping Mill",
    "The Long Proof", "The Guardian", "The Ashes", "The Ember Kept",
    "The Written Thing", "The Witness Stand", "The Sealed Door", "The Hearth",
    "The Threshold", "The Shoulder", "The Long Carry", "The Door Stands Open",
    "The Longest Light", "The Billy Barnes", "First Fall", "The Long Fall",
    "Her Arrival", "First Herald", "Two Falls", "The Star Road",
    "Crossfall", "The Herald's Court", "The First Fall", "The Wide Country"
  ];
  var HIDDEN_POSITION = 45;
  var SPOKEN = 55;

  // The one deal every surface speaks (GateDaily):
  //   k = floorMod(days * 17 + 11, 55); position = k < 45 ? k : k + 1.
  function worldPositionForDays(days) {
    var d = Math.floor(days || 0);
    var k = ((d * 17 + 11) % SPOKEN + SPOKEN) % SPOKEN;
    return k < HIDDEN_POSITION ? k : k + 1;
  }

  function worldNameForDays(days) {
    return WORLDS[worldPositionForDays(days)];
  }

  // days since the Pattern epoch from the site calendar's own
  // summary: Pattern Day 1 (Moon 1 Day 1, Pattern Year 1) is
  // days 0. The Day Out of Time closes its year at +364.
  function daysFromSummary(summary) {
    if (!summary) return null;
    var year = summary.patternYear;
    if (!Number.isInteger(year) || year < 1) return null;
    if (summary.isDayOutOfTime) return (year - 1) * 365 + 364;
    var doy = summary.dayOfPatternYear;
    if (!Number.isInteger(doy) || doy < 1 || doy > 364) return null;
    return (year - 1) * 365 + (doy - 1);
  }

  /* ------------------------------------- the Sphere's seats */

  // The Moon Spark appears only on the authority's own naming:
  // a New Moon day or a Full Moon day. The reading is the ONE
  // lunar authority's ({ name, illuminationPercent }).
  function moonSeat(reading) {
    if (!reading || !reading.name) return null;
    if (reading.name === "New Moon") {
      return { kind: "new", line: "The Moon is new tonight: the road is dark and the year turns a fresh page." };
    }
    if (reading.name === "Full Moon") {
      return { kind: "full", line: "The Moon stands full tonight, lit whole. A good night to look up." };
    }
    return null;
  }

  function restDaySeat(summary) {
    if (summary && summary.isDayOutOfTime) {
      return { kind: "rest", line: "Today is the Day Out of Time: the one day of the year that stands outside the count. The road rests, and so does this Spark." };
    }
    return null;
  }

  return {
    catalogueFromJsonLdTexts: catalogueFromJsonLdTexts,
    priceLine: priceLine,
    featuredForDay: featuredForDay,
    fitAnswer: fitAnswer,
    WORLDS: WORLDS,
    HIDDEN_POSITION: HIDDEN_POSITION,
    SPOKEN: SPOKEN,
    worldPositionForDays: worldPositionForDays,
    worldNameForDays: worldNameForDays,
    daysFromSummary: daysFromSummary,
    moonSeat: moonSeat,
    restDaySeat: restDaySeat
  };
});
