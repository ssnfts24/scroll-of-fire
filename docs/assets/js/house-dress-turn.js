/**
 * The House Dress Turn — Amendment 1 made the site's standing
 * derivation (the One Massive Update — the website strike,
 * Dec 24, 2026).
 *
 * The House Dress Kit (House App Standard §7) defines the one
 * vibe; its Amendment 1 — THE TURN MADE VISIBLE (Dec 23, 2026,
 * 16:36 PST) — struck the numbers that make the turn readable:
 * the Moon's 66° hue arc with thirteen named lights, the day's
 * depth that never returns to its first value, the hour's
 * warmth and PLACE, and the Turning swell inside the sunset
 * cross. The amendment named its carriers: the apps in their
 * makeover order, and the two carriers in flight — the Living
 * Site strike (PR #640) and Sparkfellow 1.28.30 — to receive
 * the amended numbers as a separate note. This module is that
 * note, landed on the site: the site's standing derivation of
 * the turn, one pure core, read by the Moon theme's wash.
 *
 * The channels never blur (Amendment 1's own rule):
 *   Moon → the wash's hue (the thirteen lights below, struck
 *          at the reference tint in the amendment's table);
 *   Day  → the wash's depth, the ground's lift, the rim's
 *          strength;
 *   Hour → the rim's colour (blue slate #7E8CA8 at the cold
 *          end, bright gold #E8B33A at the warm) and the
 *          glow's place, travelling its arc;
 *   the Turning → the swell inside the cross: at the house's
 *          standing sunset boundary (18:00, the Pattern
 *          Calendar's own boundary) the light gathers —
 *          rim and glow swelling on sin(π·t/120) — then
 *          settles. The Moon's turn carries the same swell
 *          at half strength inside its 300-second cross.
 * Identity never turns: the family-gold marks stand at
 * #C9A227 at every standing, exactly as the amendment rules;
 * this layer touches no mark, no icon, no text ground. Text
 * zones are never dressed — the wash rides the page's ground
 * only, under the theme's standing floors.
 *
 * The wearing (Amendment 2, Dec 24, 2026): one light, worn in
 * the surface's own place. The site wears the light where the
 * site carries light — the Moon theme's whole-page wash, its
 * travelling glow, and the day line's rim — never in a
 * borrowed place. This is the same light table the Turning
 * Fleet extracted for the apps' icons (rim hsl(hue, .622,
 * .498) on the dress hue's arc), so the site and the apps
 * stand in the same moment.
 *
 * The Season Turn (Amendment 4, Dec 29, 2026) landed on the
 * site in the Massive Update's combined site PR (Dec 30,
 * 2026), in the same numbers the apps carry: a fourth
 * signal on its own terms. The season moves the light's
 * temperature and the ground's seasonal depth, as slow
 * biases laid under the hour's own swing: the temperature
 * lean at the season hearts (Spring the Return +0.12,
 * Summer the Fullness +0.26, Autumn the Lowering +0.03,
 * Winter the Deep −0.24) added to the hour's warmth in the
 * rim lerp, cosine-interpolated between hearts so the lean
 * at a turning is the mean of the two hearts it joins; the
 * ground lean at the same hearts (+0.03 / +0.07 / −0.015 /
 * −0.07) added to the lifted ground; and the turning-day
 * swell, cos²(π·Δ/24h) within twelve hours of a turning —
 * rim +0.18·s, glow +0.22·s, rim colour +0.5·s toward
 * bright gold. The season of a day is read off the turning
 * table struck below (the season paper's register: the
 * 2026 turnings and Spring 2027 at the U.S. Naval
 * Observatory's instants; the flanking years carried by the
 * register's own drift measure, about 5¾ hours a year; the
 * table is re-struck yearly, as the register is). Outside
 * the table's hearts the season channel fails down whole —
 * no lean, no swell — and the other channels stand exactly
 * as they stood. The Sphere page's renderer is not touched
 * by this layer, here or anywhere.
 *
 * The fences, by construction:
 *   - Presentation only. The core is pure: numbers in,
 *     numbers out; no calendar math of its own (the browser
 *     layer reads the canonical PatternCalendar, the same
 *     road living-moon-theme.js reads), nothing fetched,
 *     nothing stored, nothing tracked. Analytics stays off.
 *   - Fail-down whole: where the calendar does not answer,
 *     the layer stamps nothing and the Moon theme stands
 *     exactly as it stood before this module existed.
 *   - Reduced motion honoured: the swell is a change of
 *     colour, not a movement (the amendment's own ruling),
 *     so it stands under reduced motion; nothing here moves.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.HouseDressTurn = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "house-dress-turn/1.1.0";

    /* THE MOON — the thirteen named lights (Amendment 1,
     * A1.2): moon hue = 13 + (Moon − 1) × 5.5°; the dress hue
     * and the wash struck at the reference tint, Day 14,
     * midday, in the amendment's own table. The wash hex is
     * the table's; the dress hue is the channel the apps'
     * rims ride (the Turning Fleet's extraction). */
    const MOON_LIGHTS = [
      { moon: 1, name: "Ember", moonHue: 13.0, dressHue: 23.5, wash: "#CA7137" },
      { moon: 2, name: "Copper", moonHue: 18.5, dressHue: 27.6, wash: "#CB7D3B" },
      { moon: 3, name: "Rust Gold", moonHue: 24.0, dressHue: 31.8, wash: "#CC8A3F" },
      { moon: 4, name: "Amber", moonHue: 29.5, dressHue: 35.9, wash: "#CD9543" },
      { moon: 5, name: "Honey Gold", moonHue: 35.0, dressHue: 40.0, wash: "#CDA045" },
      { moon: 6, name: "Pale Gold", moonHue: 40.5, dressHue: 44.1, wash: "#CEAA47" },
      { moon: 7, name: "True Gold", moonHue: 46.0, dressHue: 48.2, wash: "#CEB347" },
      { moon: 8, name: "Straw Gold", moonHue: 51.5, dressHue: 52.4, wash: "#CEBC47" },
      { moon: 9, name: "Meadow Gold", moonHue: 57.0, dressHue: 56.5, wash: "#CDC545" },
      { moon: 10, name: "Lemon Gold", moonHue: 62.5, dressHue: 60.6, wash: "#CBCD43" },
      { moon: 11, name: "Pale Spring", moonHue: 68.0, dressHue: 64.8, wash: "#C1CC3F" },
      { moon: 12, name: "Spring Gold", moonHue: 73.5, dressHue: 68.9, wash: "#B5CB3B" },
      { moon: 13, name: "High Spring", moonHue: 79.0, dressHue: 73.0, wash: "#AACA37" }
    ];

    function moonLight(moon) {
      const m = Number(moon);
      if (!Number.isFinite(m) || m < 1 || m > 13) return null;
      return MOON_LIGHTS[Math.round(m) - 1];
    }

    /* THE DAY — the depth, with ends that differ (A1.2):
     * rises steadily to Day 14, falls back only part-way —
     * Day 1 stands at 0, Day 14 at 1, Day 28 at 0.28, never
     * back at Day 1's bare standing. The channels it drives:
     * wash alpha 0.06 + 0.26 × depth; the lifted ground
     * lightens by up to a further 0.18 lerp; rim strength
     * 0.75 + 0.5 × depth. */
    function dayDepth(day) {
      const d = Number(day);
      if (!Number.isFinite(d) || d < 1 || d > 28) return null;
      if (d <= 14) return (d - 1) / 13;
      return 1 - ((d - 14) / 14) * 0.72;
    }

    function washAlpha(depth) {
      return 0.06 + 0.26 * depth;
    }

    function groundLift(depth) {
      return 0.18 * depth;
    }

    function rimStrength(depth) {
      return 0.75 + 0.5 * depth;
    }

    /* THE HOUR — warmth and place (A1.2). The rim's colour
     * lerps blue slate #7E8CA8 → bright gold #E8B33A on
     * (warmth + 1) / 2; warmth rides the Day Turn as a cosine
     * peaking at the Full hour (13:00) and troughing in the
     * Deep (01:00) — the dress plan's hour table in one curve.
     * The glow's centre travels the amendment's arc:
     * Morning (0.78, 0.20) east and high · Midday (0.50, 0.06)
     * overhead · the Turning (0.20, 0.30) west and sinking ·
     * the Deep (0.50, 0.92) low and withdrawn — interpolated
     * by hour between the anchors (the Deep at 0 and at 24,
     * so the arc closes). */
    const COOL = [0x7e, 0x8c, 0xa8];
    const WARM = [0xe8, 0xb3, 0x3a];

    function warmthAt(hourFloat) {
      const h = Number(hourFloat);
      if (!Number.isFinite(h)) return null;
      return Math.cos(((h - 13) / 24) * 2 * Math.PI);
    }

    function lerpColor(a, b, t) {
      const k = Math.min(1, Math.max(0, t));
      const c = a.map((v, i) => Math.round(v + (b[i] - v) * k));
      return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
    }

    function rimColorAt(hourFloat) {
      const w = warmthAt(hourFloat);
      if (w === null) return null;
      return lerpColor(COOL, WARM, (w + 1) / 2);
    }

    const GLOW_ANCHORS = [
      { hour: 0, x: 0.50, y: 0.92 },
      { hour: 8, x: 0.78, y: 0.20 },
      { hour: 13, x: 0.50, y: 0.06 },
      { hour: 18, x: 0.20, y: 0.30 },
      { hour: 23, x: 0.50, y: 0.92 },
      { hour: 24, x: 0.50, y: 0.92 }
    ];

    function glowPlaceAt(hourFloat) {
      const h = Number(hourFloat);
      if (!Number.isFinite(h) || h < 0 || h >= 24) return null;
      for (let i = 0; i < GLOW_ANCHORS.length - 1; i++) {
        const a = GLOW_ANCHORS[i];
        const b = GLOW_ANCHORS[i + 1];
        if (h >= a.hour && h <= b.hour) {
          const t = b.hour === a.hour ? 0 : (h - a.hour) / (b.hour - a.hour);
          const round4 = (v) => Math.round(v * 10000) / 10000;
          return { x: round4(a.x + (b.x - a.x) * t), y: round4(a.y + (b.y - a.y) * t) };
        }
      }
      return null;
    }

    /* THE TURNING — the swell inside the cross (A1.2):
     * s(t) = sin(π × t / span) rides the cross — rim alpha
     * +0.25 × s, rim colour +0.5 × s toward bright gold,
     * glow +0.30 × s — peaking at the cross's midpoint and
     * easing out as the new standing takes. The day cross
     * spans 120 s at full strength; the Moon cross spans
     * 300 s at half strength. Outside the cross, no swell. */
    function swellAt(secondsSinceCross, kind) {
      const span = kind === "moon" ? 300 : 120;
      const strength = kind === "moon" ? 0.5 : 1;
      const t = Number(secondsSinceCross);
      if (!Number.isFinite(t) || t < 0 || t > span) return null;
      const s = Math.sin((Math.PI * t) / span) * strength;
      return {
        s,
        rimAlphaBoost: 0.25 * s,
        rimWarmthBoost: 0.5 * s,
        glowBoost: 0.30 * s
      };
    }

    /* THE SEASON — the fourth turning (Amendment 4): the
     * temperature lean and the ground lean, figured from
     * the true turnings at the moment the face is drawn.
     * The turning table is the season paper's register:
     * the 2026 turnings and Spring 2027 stand at the U.S.
     * Naval Observatory's instants; the flanking years are
     * carried by the register's own drift measure (Mar
     * 5.75 h, Jun 5.70 h, Sep 5.77 h, Dec 5.78 h a year).
     * The dress reads days, not minutes — at the measure
     * the dress keeps, the table is exact. A season's heart
     * is the midpoint between its two turnings; between
     * hearts the leans are cosine-interpolated, so at every
     * turning the lean stands at the mean of the two hearts
     * it joins: continuous, no snap, no step. Outside the
     * hearts the table covers, the season fails down whole
     * (null) and the standing keeps its unseasoned values. */
    const SEASON_TURNINGS = [
      { at: "2024-12-21T09:16:00Z", opens: "winter" },
      { at: "2025-03-20T09:01:00Z", opens: "spring" },
      { at: "2025-06-21T02:42:00Z", opens: "summer" },
      { at: "2025-09-22T18:19:00Z", opens: "autumn" },
      { at: "2025-12-21T15:03:00Z", opens: "winter" },
      { at: "2026-03-20T14:46:00Z", opens: "spring" },
      { at: "2026-06-21T08:24:00Z", opens: "summer" },
      { at: "2026-09-23T00:05:00Z", opens: "autumn" },
      { at: "2026-12-21T20:50:00Z", opens: "winter" },
      { at: "2027-03-20T20:24:00Z", opens: "spring" },
      { at: "2027-06-21T14:06:00Z", opens: "summer" },
      { at: "2027-09-23T05:51:00Z", opens: "autumn" },
      { at: "2027-12-22T02:37:00Z", opens: "winter" }
    ];

    const SEASONS = {
      spring: { name: "the Return", tempLean: 0.12, groundLean: 0.03 },
      summer: { name: "the Fullness", tempLean: 0.26, groundLean: 0.07 },
      autumn: { name: "the Lowering", tempLean: 0.03, groundLean: -0.015 },
      winter: { name: "the Deep", tempLean: -0.24, groundLean: -0.07 }
    };

    const TURNING_MS = SEASON_TURNINGS.map((t) => ({ at: Date.parse(t.at), opens: t.opens }));
    const SEASON_HEARTS = [];
    for (let i = 0; i < TURNING_MS.length - 1; i++) {
      SEASON_HEARTS.push({
        at: (TURNING_MS[i].at + TURNING_MS[i + 1].at) / 2,
        season: TURNING_MS[i].opens
      });
    }

    function seasonAt(instantMs) {
      const t = Number(instantMs);
      if (!Number.isFinite(t)) return null;
      if (SEASON_HEARTS.length < 2) return null;
      if (t < SEASON_HEARTS[0].at || t > SEASON_HEARTS[SEASON_HEARTS.length - 1].at) return null;
      /* The season standing at t: the last turning at or
       * before it opens it; the next turning ends it. */
      let span = null;
      for (let i = 0; i < TURNING_MS.length - 1; i++) {
        if (t >= TURNING_MS[i].at && t < TURNING_MS[i + 1].at) { span = i; break; }
      }
      if (span === null) return null;
      const season = TURNING_MS[span].opens;
      const start = TURNING_MS[span].at;
      const end = TURNING_MS[span + 1].at;
      /* The leans ride between the hearts that bound t. */
      let h = 0;
      while (h < SEASON_HEARTS.length - 2 && t > SEASON_HEARTS[h + 1].at) h++;
      const h1 = SEASON_HEARTS[h];
      const h2 = SEASON_HEARTS[h + 1];
      const u = (t - h1.at) / (h2.at - h1.at);
      const blend = (a, b) => a + (b - a) * ((1 - Math.cos(Math.PI * u)) / 2);
      const lean1 = SEASONS[h1.season];
      const lean2 = SEASONS[h2.season];
      /* The turning-day swell: within twelve hours either
       * side of a turning, s = cos²(π·Δ/24h), peaking at
       * the instant itself. */
      let swell = null;
      for (const turning of TURNING_MS) {
        const deltaH = Math.abs(t - turning.at) / 3600000;
        if (deltaH <= 12) {
          const s = Math.cos((Math.PI * deltaH) / 24) ** 2;
          swell = { s, rimAlphaBoost: 0.18 * s, rimWarmthBoost: 0.5 * s, glowBoost: 0.22 * s };
          break;
        }
      }
      const round4 = (v) => Math.round(v * 10000) / 10000;
      return {
        season,
        name: SEASONS[season].name,
        fraction: round4((t - start) / (end - start)),
        tempLean: round4(blend(lean1.tempLean, lean2.tempLean)),
        groundLean: round4(blend(lean1.groundLean, lean2.groundLean)),
        swell
      };
    }

    /* The whole standing, in one call: the theme stamps
     * these as the --hdt-* variables its wash reads. Any
     * input the calendar did not honestly give leaves the
     * whole standing null — the layer stamps nothing. The
     * season (Amendment 4) rides as its own input: figured
     * by seasonAt at the drawing moment and passed in, or
     * left out, in which case the standing is unseasoned. */
    function standingFor({ moon, day, hourFloat, secondsSinceCross, crossKind, season } = {}) {
      const light = moonLight(moon);
      const depth = dayDepth(day);
      const warmth = warmthAt(hourFloat);
      const place = glowPlaceAt(hourFloat);
      if (!light || depth === null || warmth === null || !place) return null;
      const swell = secondsSinceCross == null ? null : swellAt(secondsSinceCross, crossKind);
      const tempLean = season && Number.isFinite(season.tempLean) ? season.tempLean : 0;
      const groundLean = season && Number.isFinite(season.groundLean) ? season.groundLean : 0;
      const seasonSwell = season ? season.swell : null;
      const rimT = Math.min(1, Math.max(0, (warmth + tempLean + 1) / 2
        + (swell ? swell.rimWarmthBoost : 0)
        + (seasonSwell ? seasonSwell.rimWarmthBoost : 0)));
      return {
        light,
        depth,
        wash: light.wash,
        washAlpha: washAlpha(depth),
        groundLift: groundLift(depth) + groundLean,
        rimStrength: rimStrength(depth)
          + (swell ? swell.rimAlphaBoost : 0)
          + (seasonSwell ? seasonSwell.rimAlphaBoost : 0),
        rimColor: lerpColor(COOL, WARM, rimT),
        glowPlace: place,
        glowBoost: (swell ? swell.glowBoost : 0) + (seasonSwell ? seasonSwell.glowBoost : 0),
        swell,
        season: season || null
      };
    }

    /* ------------------- browser layer -------------------
     * Reads the canonical calendar the way the Moon theme
     * reads it (PatternCalendar.fromCivilDate, sunset
     * boundary), figures the standing, and stamps the
     * --hdt-* variables on the document root, where
     * living-moon-theme.css's wash reads them — with the
     * standing values as its fallbacks, so a page this layer
     * never reaches looks exactly as it did before. Across
     * the Turning it re-stamps as the swell rides; otherwise
     * it stamps once a minute, so the glow's travel is a
     * drift of colour, never a jump. */
    if (typeof document !== "undefined" && typeof window !== "undefined") {
      const SUNSET_HOUR = 18; // the calendar's standing boundary (sunsetTime 18:00)

      function todaySummary() {
        try {
          const calendar = window.PatternCalendar;
          if (!calendar || typeof calendar.fromCivilDate !== "function") return null;
          const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
          return calendar.fromCivilDate({ date: Date.now(), timeZone, boundaryMode: "sunset" });
        } catch { return null; }
      }

      function crossState(now, summary) {
        /* Seconds since today's sunset cross, and which
         * cross it was: on a Moon's first day the cross that
         * just passed turned the Moon as well as the day. */
        const cross = new Date(now.getFullYear(), now.getMonth(), now.getDate(), SUNSET_HOUR, 0, 0);
        let since = (now.getTime() - cross.getTime()) / 1000;
        if (since < 0) since += 24 * 3600; // the cross stands ahead: the last one was yesterday's
        const moonTurned = summary && summary.day === 1;
        return { since, kind: moonTurned ? "moon" : "day" };
      }

      function stamp() {
        const summary = todaySummary();
        if (!summary || !summary.insideCountedYear) return;
        const now = new Date();
        const hourFloat = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
        const cross = crossState(now, summary);
        const inCross = cross.since <= (cross.kind === "moon" ? 300 : 120);
        const standing = standingFor({
          moon: summary.moon,
          day: summary.day,
          hourFloat,
          secondsSinceCross: inCross ? cross.since : null,
          crossKind: cross.kind,
          season: seasonAt(now.getTime())
        });
        if (!standing) return;
        const root = document.documentElement;
        root.dataset.hdt = "on";
        root.dataset.hdtLight = standing.light.name;
        if (standing.season) root.dataset.hdtSeason = standing.season.name;
        root.style.setProperty("--hdt-wash", standing.wash);
        root.style.setProperty("--hdt-wash-alpha", standing.washAlpha.toFixed(3));
        root.style.setProperty("--hdt-lift", standing.groundLift.toFixed(3));
        root.style.setProperty("--hdt-rim-strength", standing.rimStrength.toFixed(3));
        root.style.setProperty("--hdt-rim-color", standing.rimColor);
        root.style.setProperty("--hdt-glow-x", `${Math.round(standing.glowPlace.x * 100)}%`);
        root.style.setProperty("--hdt-glow-y", `${Math.round(standing.glowPlace.y * 100)}%`);
        root.style.setProperty("--hdt-glow-boost", standing.glowBoost.toFixed(3));
      }

      const start = () => {
        stamp();
        /* Inside a cross the swell moves by the second;
         * outside it, a minute's drift is the standing pace. */
        const tick = () => {
          stamp();
          const now = new Date();
          const cross = crossState(now, todaySummary());
          const inCross = cross.since <= (cross.kind === "moon" ? 300 : 120);
          window.setTimeout(tick, inCross ? 1000 : 60000);
        };
        window.setTimeout(tick, 1000);
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
      } else {
        start();
      }
    }

    return {
      VERSION,
      MOON_LIGHTS,
      moonLight,
      dayDepth,
      washAlpha,
      groundLift,
      rimStrength,
      warmthAt,
      rimColorAt,
      glowPlaceAt,
      swellAt,
      SEASON_TURNINGS,
      SEASONS,
      seasonAt,
      standingFor
    };
  }
);
