/* The shop's Spark seat — the figure that presents
 * Today's Shelf (redesign amendment, Nov 30, 2026).
 *
 * The figure is drawn by the standing renderer every
 * surface uses (SparkCompanion.generate + renderSVG),
 * from the record at sof.spark.v1 — read the way the
 * Stall reads it, and READ ONLY: this file never
 * writes a record.
 *
 * A keeper whose record stands on this device meets
 * their own Spark here, wearing what it carries (the
 * record's own reveals and flame wrap, as the other
 * surfaces draw them). A visitor with no record meets
 * a member of the sample cast — grown from a fixed
 * sample seed by the same generate, framed plainly as
 * a sample in the caption, in memory only, never
 * written anywhere and never named as the visitor's
 * own Spark (the stand-in law, kept).
 *
 * The seat presents Today's Shelf: the caption names
 * the day's featured piece, read from the choice the
 * Today's Shelf script publishes. If the Core or the
 * record cannot be read, the printed caption stands
 * and the page is whole without this file.
 */
(function () {
  "use strict";

  function init() {
    var art = document.getElementById("shop-spark-art");
    var cap = document.getElementById("shop-spark-caption");
    if (!art || !cap) return;
    var Core = window.SparkCompanion;
    if (!Core || !Core.generate || !Core.renderSVG) return;

    var baseCaption = null;

    function caption() {
      if (!baseCaption) return;
      var choice = window.__shopTodaysShelf;
      cap.textContent = baseCaption + (choice
        ? " It presents today's shelf: " + choice.name + "."
        : "");
    }
    window.addEventListener("shop:todays-shelf", caption);

    /* ---- the keeper's own Spark, when a record stands ---- */
    var keeper = null;
    try {
      var raw = window.localStorage.getItem(Core.STORAGE_KEY || "sof.spark.v1");
      if (raw) {
        var record = JSON.parse(raw);
        if (record && (!Core.parseSeed || Core.parseSeed(record.seed))) {
          var companion = Core.generate(record.seed);
          if (companion) {
            keeper = {
              record: record, companion: companion,
              name: record.name || companion.name,
            };
          }
        }
      }
    } catch (e) { keeper = null; }

    /* The widened birth profile, worn at this seat (Dec 7,
     * 2026, the Oracle standard), when the birth module
     * stands on the page; without it, opts carry no profile
     * and the drawing stands exactly as it did before. */
    function birthOf(companion) {
      try {
        return window.SparkBirth && window.SparkBirth.birthFor
          ? window.SparkBirth.birthFor(companion.seed, Core) : null;
      } catch (e) { return null; }
    }

    if (keeper) {
      var opts = { stage: 0 };
      /* The keeper's Spark stands at its Whole Record's
       * growth stage here as everywhere (Spark Visual
       * Standard §5, the site sweep) — read through the whole
       * record module's own road; any failure leaves the born
       * stage standing. The sample below keeps stage 0: it has
       * no record, and the born stage is its honest stage. */
      try {
        if (Core.visualGrowthFor) {
          var whole = null;
          var W = window.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
            var wtext = W.readStored(window.localStorage);
            whole = wtext ? W.parse(wtext, Core) : null;
          }
          var pdNow = null;
          if (window.PatternCalendar && typeof window.PatternCalendar.fromCivilDate === "function") {
            var tz2 = "UTC";
            try { tz2 = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e3) { /* UTC stands */ }
            var t2 = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz2, boundaryMode: "sunset" });
            pdNow = t2 ? t2.dayOfPatternYear : null;
          }
          opts.stage = Core.visualGrowthFor({ whole: whole, seed: keeper.record.seed, patternDayNow: pdNow }).stage;
        }
      } catch (e) { /* the born stage stands */ }
      var keeperBirth = birthOf(keeper.companion);
      if (keeperBirth) opts.birth = keeperBirth;
      try {
        var rev = Core.revealsFor
          ? Core.revealsFor({ record: keeper.record, companion: keeper.companion })
          : null;
        if (rev && rev.revealed) opts.revealed = rev.revealed;
        if (Core.wrapFor) opts.wrap = Core.wrapFor(keeper.record);
      } catch (e) { /* the plain figure stands */ }
      /* And it wears what its record says it wears — the
       * wardrobe and the dressing stand on the figure here
       * as everywhere (the attachment law, Dec 21, 2026),
       * read from the same whole the stage above read. */
      try {
        if (Core.dressFor) {
          opts.dress = Core.dressFor({ whole: whole, seed: keeper.record.seed });
        }
      } catch (e) { /* the plain figure stands */ }
      art.innerHTML = Core.renderSVG(keeper.companion, opts);
      baseCaption = keeper.name
        + " — your Spark, wearing what it carries.";
      caption();
      return;
    }

    /* ---- the sample cast, plainly framed ---- */
    try {
      var seed = Core.makeSeed
        ? Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: 0, nonce: "sample0" })
        : "spark1-1-1-0-sample0";
      var sample = Core.generate(seed);
      if (!sample) return;
      var sampleOpts = { stage: 0 };
      var sampleBirth = birthOf(sample);
      if (sampleBirth) sampleOpts.birth = sampleBirth;
      art.innerHTML = Core.renderSVG(sample, sampleOpts);
      baseCaption = "A sample Spark — an example only, never any"
        + " keeper's Spark — shows the goods the way your own"
        + " Spark would wear them.";
      caption();
    } catch (e) { /* the printed caption stands */ }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
