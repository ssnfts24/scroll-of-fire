"use strict";

/*
 * The Christmas Spark: core (no DOM, no network, no storage).
 *
 * The Christmas Spark is the home page seat's seasonal dress: the
 * same greeter the Birthday Spark's scroll moment grew, wearing a
 * Santa hat while snow falls, for the Christmas season. The figure
 * does not change. It is grown by the site's own SparkCompanion
 * road from the seat's one seed, and only the worn piece changes
 * with the season: the party hat is swept out, the Santa hat is on.
 *
 * It is a greeter, not a character of its own and never a keeper's
 * Spark: it is never adopted or carried, and no record is read for
 * it or written by it. The dress is presence only, a hat drawn in
 * the figure's own frame, and it carries no power, no progress,
 * and no record with it.
 *
 * Everything here is a pure function of its inputs. The SparkCompanion
 * core is passed in by the caller, so this file runs in the browser
 * (window.SparkChristmas) and in Node tests (module.exports) alike,
 * and never reaches for a global.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SparkChristmas = factory();
})(typeof self !== "undefined" ? self : this, function () {
  /* The home page's one seasonal seat: the same seed the birthday
   * moment's greeter grew from, so the same Spark stands at the
   * corner in every season and only its dress turns. Grown in the
   * page's memory only and written nowhere. */
  const SEAT_SEED = "spark1-1-1-5-birthdayseat";

  const RED = "#b3312a";
  const FUR = "#f2ede2";

  /* ---- the Santa hat, drawn in renderSVG's own 100-unit frame ---- */

  /* A soft red cap flopped to one side with a fur band and a fur
   * pompom, standing where a crest would stand, the same seat the
   * party hat takes in its season. The glue sets it inside the
   * figure's own SVG, so hat and Spark travel together wherever
   * the figure goes. */
  function santaHatSVG(red, fur) {
    const cap = red || RED;
    const trim = fur || FUR;
    return (
      `<g class="xmas-hat" transform="rotate(3 50 14)">` +
      `<path d="M35 22 Q40 -2 55 -2 Q72 -2 75 8 Q77 15 70 19 L65 22 Z" fill="${cap}"/>` +
      `<circle cx="71" cy="17" r="4.8" fill="${trim}"/>` +
      `<rect x="33" y="20" width="34" height="7" rx="3.5" fill="${trim}"/>` +
      `</g>`
    );
  }

  /* The greeter's figure with its Santa hat on: the one drawing of
   * the Christmas Spark, the canonical figure grown by the one
   * renderSVG road, the hat glued inside its own frame. */
  function hostFigure(Core, companion) {
    if (!Core || !Core.renderSVG || !companion) return "";
    const fig = Core.renderSVG(companion, { stage: 0 });
    if (!fig) return "";
    const hat = santaHatSVG();
    if (/<\/svg>\s*$/.test(fig)) return fig.replace(/<\/svg>\s*$/, `${hat}</svg>`);
    return fig;
  }

  /* The season's window, struck Dec 23, 2026 on Aaron's word
   * (the Christmas Spark "needs to show just a little bit
   * longer"). As landed on Dec 22, the moment carried no closing
   * date at all: it would have shown on every load, indefinitely,
   * until swept out by hand. The window now stands in the open:
   * the moment shows from December 1, 2026 through January 1,
   * 2027, the New Year turn, in the visitor's own civil dates,
   * both days included. The window is this season's, struck
   * once; when it closes, the seat rests until its next dress
   * is struck, the way the birthday dress rested before it. */
  const SEASON_START = { year: 2026, month: 12, day: 1 };
  const SEASON_END = { year: 2027, month: 1, day: 1 };

  function inSeason(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) return false;
    const t = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
    const a = SEASON_START.year * 10000 + SEASON_START.month * 100 + SEASON_START.day;
    const b = SEASON_END.year * 10000 + SEASON_END.month * 100 + SEASON_END.day;
    return t >= a && t <= b;
  }

  return {
    SEAT_SEED,
    RED,
    FUR,
    santaHatSVG,
    hostFigure,
    SEASON_START,
    SEASON_END,
    inSeason
  };
});
