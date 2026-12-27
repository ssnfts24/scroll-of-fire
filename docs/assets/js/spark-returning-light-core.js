"use strict";

/*
 * The Returning Light: core (no DOM, no network, no storage).
 *
 * The Returning Light is the home page seat's seasonal dress for
 * the deep winter, swept in on Aaron's word (Dec 26, 2026) in the
 * Christmas Spark's place: the same greeter the seat has always
 * grown, the Santa hat and the snow swept out, and in their place
 * a dawn at the figure's base that grows week by week from the
 * winter solstice to the Year Gate. The figure does not change.
 * It is grown by the site's own SparkCompanion road from the
 * seat's one seed, and only the dress turns with the season.
 *
 * It is a greeter, not a character of its own and never a keeper's
 * Spark: it is never adopted or carried, and no record is read for
 * it or written by it. The dress is presence only, a dawn drawn in
 * the figure's own frame, and it carries no power, no progress,
 * and no record with it.
 *
 * The dawn is the season's, not the Spark's stage. The earned
 * stages (Ember, Flame, Radiant) are a Spark's own, earned from
 * its Whole Record alone, and no calendar moves them. This dress
 * names no stage and borrows none: it is a season the greeter
 * wears while the light returns, and at the Year Gate it is gone.
 *
 * Everything here is a pure function of its inputs. The
 * SparkCompanion core is passed in by the caller, so this file
 * runs in the browser (window.SparkReturningLight) and in Node
 * tests (module.exports) alike, and never reaches for a global.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SparkReturningLight = factory();
})(typeof self !== "undefined" ? self : this, function () {
  /* The home page's one seasonal seat: the same seed the birthday
   * and Christmas moments grew from, so the same Spark stands at
   * the corner in every season and only its dress turns. Grown in
   * the page's memory only and written nowhere. */
  const SEAT_SEED = "spark1-1-1-5-birthdayseat";

  /* The dawn's family, struck from the house's own golds: ember
   * copper at first light, bright gold standing clear, leaning
   * always on the family gold. Never garish: the wash stays low
   * at the figure's base and never crosses its face or its eye. */
  const EMBER = "#c96f4a";
  const GOLD = "#e8b33a";
  const FAMILY = "#c9a227";
  const PALE = "#ffe9a8";

  /* ---- the season's measure: the Pattern Day, by the house's
   * own reckoning ----
   *
   * The Pattern Year turns at the Year Gate, April 17, by the
   * fixed-epoch arithmetic the site's Pattern Calendar core keeps
   * (docs/assets/js/calendar/pattern-calendar.js). The day turns
   * at sunset: the calendar's standing boundary is 18:00 in the
   * visitor's own time, after which the next Pattern Day already
   * stands. This core mirrors that arithmetic in the visitor's
   * local time so the dawn and the calendar never disagree. */

  const DAY_MS = 86400000;
  const SUNSET_HOUR = 18;

  function civilDay(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /* The Pattern standing of a moment: which Pattern Year, which
   * day of it (1..364), or the Day Out of Time that closes the
   * year. Null when the moment cannot be read. */
  function patternStanding(date) {
    if (!(date instanceof Date) || isNaN(date.getTime())) return null;
    let day = civilDay(date);
    if (date.getHours() >= SUNSET_HOUR) day += DAY_MS;
    const year = new Date(day).getUTCFullYear();
    let start = Date.UTC(year, 3, 17);
    if (day < start) start = Date.UTC(year - 1, 3, 17);
    const diff = Math.round((day - start) / DAY_MS);
    const patternYear = new Date(start).getUTCFullYear() - 2026 + 1;
    if (diff >= 0 && diff < 364) {
      return { patternYear, dayOfYear: diff + 1, dayOutOfTime: false };
    }
    if (diff === 364 || diff === 365) {
      return { patternYear, dayOfYear: null, dayOutOfTime: true };
    }
    return null;
  }

  /* The season's window, struck Dec 26, 2026 on Aaron's word.
   * The Returning Light shows from the winter solstice, Pattern
   * Day 249 of the Sowing Year (Moon 9, Day 25; Dec 21, 2026),
   * through the Day Out of Time that closes the year (Apr 16,
   * 2027). At the Year Gate (Apr 17, 2027) the season is complete
   * and the seat rests until its next dress is struck, the way it
   * rested between seasons before. The window is this season's,
   * struck once; it does not recur on its own. */
  const SEASON_YEAR = 1;
  const SOLSTICE_DAY = 249;
  const SEASON_SPAN = 116; /* solstice to the Gate's eve, in days */

  /* The dawn's standing at a moment: whether the season stands,
   * how many days of it have turned, which week of the Returning
   * it is (1..17), and the growth, 0 at the solstice to 1 at the
   * Gate's eve. The week's step is the named measure; within the
   * week the growth also creeps, so no morning snaps. */
  function dawnStanding(date) {
    const standing = patternStanding(date);
    if (!standing || standing.patternYear !== SEASON_YEAR) {
      return { inSeason: false, elapsed: 0, week: 0, growth: 0 };
    }
    let elapsed;
    if (standing.dayOutOfTime) {
      elapsed = SEASON_SPAN;
    } else {
      if (standing.dayOfYear < SOLSTICE_DAY) {
        return { inSeason: false, elapsed: 0, week: 0, growth: 0 };
      }
      elapsed = standing.dayOfYear - SOLSTICE_DAY;
    }
    return {
      inSeason: true,
      elapsed,
      week: Math.floor(elapsed / 7) + 1,
      growth: elapsed / SEASON_SPAN
    };
  }

  function inSeason(date) {
    return dawnStanding(date).inSeason;
  }

  /* ---- the dawn, drawn in renderSVG's own 100-unit frame ---- */

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixHex(h1, h2, t) {
    const a = [1, 3, 5].map((i) => parseInt(h1.slice(i, i + 2), 16));
    const b = [1, 3, 5].map((i) => parseInt(h2.slice(i, i + 2), 16));
    return (
      "#" +
      a.map((v, i) => Math.round(lerp(v, b[i], t)).toString(16).padStart(2, "0")).join("")
    );
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  /* A low horizon at the figure's base and a sun rising out of
   * it. At growth 0 the sun's centre stands on the horizon line
   * itself (y 97), only its upper rim clear, in ember copper. As
   * the growth climbs the centre rises to y 66, the rays lengthen,
   * and the colour warms through the family gold to bright gold,
   * with a pale heart near the season's end. The dawn is drawn
   * behind the figure, so the light stands at its feet and around
   * its base, and never over its face or its eye. */
  function dawnSVG(growth) {
    const g = Math.max(0, Math.min(1, growth || 0));
    const horizon = 97;
    const cy = round1(lerp(horizon, 66, g));
    const r = round1(lerp(6.5, 9.5, g));
    const sun = mixHex(EMBER, GOLD, g);
    const heart = mixHex(sun, PALE, g * 0.55);
    const glowRx = round1(lerp(24, 40, g));
    const glowOpacity = Math.round(lerp(0.16, 0.27, g) * 1000) / 1000;
    const rayIn = r + 2.5;
    const rayOut = rayIn + lerp(2.5, 6.5, g);
    let rays = "";
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (Math.PI * i) / 6; /* the upper arc only */
      const x1 = round1(50 + Math.cos(a) * rayIn);
      const y1 = round1(cy + Math.sin(a) * rayIn);
      const x2 = round1(50 + Math.cos(a) * rayOut);
      const y2 = round1(cy + Math.sin(a) * rayOut);
      rays += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    }
    return (
      `<g class="rlight-dawn">` +
      `<ellipse cx="50" cy="${horizon}" rx="${glowRx}" ry="10" fill="${FAMILY}" opacity="${glowOpacity}"/>` +
      `<g stroke="${sun}" stroke-width="1.6" stroke-linecap="round" opacity="${0.45 + 0.4 * g}">${rays}</g>` +
      `<circle cx="50" cy="${cy}" r="${r}" fill="${sun}"/>` +
      `<circle cx="50" cy="${cy}" r="${round1(r * 0.55)}" fill="${heart}"/>` +
      `<rect x="6" y="${horizon}" width="88" height="1.6" rx="0.8" fill="${sun}" opacity="0.85"/>` +
      `</g>`
    );
  }

  /* The greeter's figure with its dawn: the one drawing of the
   * Returning Light, the canonical figure grown by the one
   * renderSVG road, the dawn laid inside its own frame behind the
   * figure, so dawn and Spark travel together wherever the figure
   * goes. */
  function hostFigure(Core, companion, growth) {
    if (!Core || !Core.renderSVG || !companion) return "";
    const fig = Core.renderSVG(companion, { stage: 0 });
    if (!fig) return "";
    const dawn = dawnSVG(growth);
    const open = fig.match(/^<svg[^>]*>/);
    if (open) return open[0] + dawn + fig.slice(open[0].length);
    return fig;
  }

  return {
    SEAT_SEED,
    EMBER,
    GOLD,
    FAMILY,
    PALE,
    SEASON_YEAR,
    SOLSTICE_DAY,
    SEASON_SPAN,
    patternStanding,
    dawnStanding,
    inSeason,
    dawnSVG,
    hostFigure
  };
});
