(() => {
  "use strict";

  const BANDS = Object.freeze({
    FAR: "far",
    MEDIUM: "medium",
    NEAR: "near",
    DETAIL: "detail",
  });

  const BAND_ORDER = Object.freeze([BANDS.FAR, BANDS.MEDIUM, BANDS.NEAR, BANDS.DETAIL]);

  const BASE_THRESHOLDS = Object.freeze({
    farMin: 3.25,
    mediumMin: 2.35,
    nearMin: 1.62,
  });

  const BAND_VISIBILITY = Object.freeze({
    [BANDS.FAR]: Object.freeze({
      exactDays: false,
      weekGates: false,
      outsideDays: false,
      recurrence: false,
      dayLabelMode: "hidden",
      moonLabelMode: "essential",
      connectionMode: "selected",
      maxConnections: 3,
      dayNodeOpacity: 0.22,
    }),
    [BANDS.MEDIUM]: Object.freeze({
      exactDays: true,
      weekGates: true,
      outsideDays: false,
      recurrence: false,
      dayLabelMode: "key",
      moonLabelMode: "balanced",
      connectionMode: "contextual",
      maxConnections: 6,
      dayNodeOpacity: 0.5,
    }),
    [BANDS.NEAR]: Object.freeze({
      exactDays: true,
      weekGates: true,
      outsideDays: true,
      recurrence: true,
      // Days-visibility law (Dec 6, 2026, §6 item 4): disclosure
      // is MONOTONIC — the near band widens the medium band's key
      // window instead of narrowing it to the selected day alone
      // (the study's F4: numbers left before they arrived). The
      // window's radius travels with distance (dayLabelWindowAt).
      dayLabelMode: "window",
      moonLabelMode: "balanced",
      connectionMode: "contextual",
      maxConnections: 10,
      dayNodeOpacity: 0.72,
    }),
    [BANDS.DETAIL]: Object.freeze({
      exactDays: true,
      weekGates: true,
      outsideDays: true,
      recurrence: true,
      dayLabelMode: "all",
      moonLabelMode: "all",
      connectionMode: "full",
      maxConnections: 16,
      dayNodeOpacity: 0.9,
    }),
  });

  /*
   * B7.60 — overhead (top-view) elevation gate.
   * Day numerals are composed for the tilted front view; near top-down the
   * canonical rail compresses into unreadable piles, so callers gate day
   * disclosure on camera elevation. phi is elevation from the XZ plane, so
   * top-down is π/2. The pattern/top camera preset rests at phi ≈ 1.28,
   * inside this tolerance; the default tilted view (phi ≈ 0.7) is not.
   */
  const OVERHEAD_PHI_TOLERANCE = 0.35;

  function isOverheadPhi(phi) {
    const p = Number(phi);
    if (!Number.isFinite(p)) return false;
    return Math.abs(p - Math.PI / 2) <= OVERHEAD_PHI_TOLERANCE;
  }

  function _mobileOffset(screenWidth) {
    const w = Number(screenWidth) || 1024;
    if (w < 480) return 0.24;
    if (w < 760) return 0.12;
    return 0;
  }

  function resolveBand({ distance, screenWidth } = {}) {
    const d = Number(distance);
    if (!Number.isFinite(d)) return BANDS.MEDIUM;
    const offset = _mobileOffset(screenWidth);
    const farMin = BASE_THRESHOLDS.farMin - offset;
    const mediumMin = BASE_THRESHOLDS.mediumMin - offset;
    const nearMin = BASE_THRESHOLDS.nearMin - offset;
    if (d >= farMin) return BANDS.FAR;
    if (d >= mediumMin) return BANDS.MEDIUM;
    if (d >= nearMin) return BANDS.NEAR;
    return BANDS.DETAIL;
  }

  function resolveVisibility({ baseLayers = {}, band, connectionMode } = {}) {
    const zoom = BAND_VISIBILITY[band] || BAND_VISIBILITY[BANDS.MEDIUM];
    const layers = { ...baseLayers };
    layers.exactDays = !!baseLayers.exactDays && zoom.exactDays;
    layers.weekGates = !!baseLayers.weekGates && zoom.weekGates;
    layers.outsideDays = !!baseLayers.outsideDays && zoom.outsideDays;
    layers.recurrence = !!baseLayers.recurrence && zoom.recurrence;
    return {
      band,
      visibility: layers,
      moonLabelMode: zoom.moonLabelMode,
      dayLabelMode: zoom.dayLabelMode,
      connectionMode: connectionMode === "off" ? "off" : zoom.connectionMode,
      maxConnections: zoom.maxConnections,
      dayNodeOpacity: zoom.dayNodeOpacity,
    };
  }

  /*
   * ── The Days-Visibility Law (Dec 6, 2026) ─────────────────────
   * The six countries and their cross-cutting rules, as pure
   * functions of distance. The design paper is
   * sphere-days-visibility-design-2026-12-06.md (§2, §3, §8);
   * every function below names the rule it carries. Distances
   * are the code's own, phone values via the standing mobile
   * offset; desktop in the base thresholds.
   */

  const COUNTRIES = Object.freeze({
    DEEP_FAR: "deep-far",
    YEARS: "years",
    WORKING: "working",
    APPROACH: "approach",
    CLOSE: "close",
    THRESHOLD: "threshold",
  });

  // §2: the Deep Far begins past ≈5.5 (the years distance is
  // ≈4.6); the Close/Threshold split stands at ≈0.95 (the
  // Hearth's bars at 0.585, the hook rest at 0.30 beyond it).
  const DEEP_FAR_MIN = 5.5;
  const THRESHOLD_MAX = 0.95;

  function _thresholds(screenWidth) {
    const offset = _mobileOffset(screenWidth);
    return {
      farMin: BASE_THRESHOLDS.farMin - offset,
      mediumMin: BASE_THRESHOLDS.mediumMin - offset,
      nearMin: BASE_THRESHOLDS.nearMin - offset,
    };
  }

  function resolveCountry({ distance, screenWidth } = {}) {
    const d = Number(distance);
    if (!Number.isFinite(d)) return COUNTRIES.WORKING;
    const { farMin, mediumMin, nearMin } = _thresholds(screenWidth);
    if (d >= DEEP_FAR_MIN) return COUNTRIES.DEEP_FAR;
    if (d >= farMin) return COUNTRIES.YEARS;
    if (d >= mediumMin) return COUNTRIES.WORKING;
    if (d >= nearMin) return COUNTRIES.APPROACH;
    if (d >= THRESHOLD_MAX) return COUNTRIES.CLOSE;
    return COUNTRIES.THRESHOLD;
  }

  // The named lines a single wheel glide may not cross more than
  // one of (§2, the stride rule, answering F2): every country
  // boundary, widest first.
  function countryLines(screenWidth) {
    const { farMin, mediumMin, nearMin } = _thresholds(screenWidth);
    return Object.freeze([
      DEEP_FAR_MIN,
      farMin,
      mediumMin,
      nearMin,
      THRESHOLD_MAX,
    ]);
  }

  /*
   * The stride rule (§2): clamp a travel destination so one
   * glide crosses at most one country line, and rests ON that
   * line until the glide lands — the next glide may cross the
   * next line. `from` is the distance the glide starts at (the
   * camera's standing distance, not a still-running target).
   */
  function clampTravelDestination({ from, to, screenWidth } = {}) {
    const start = Number(from);
    const dest = Number(to);
    if (!Number.isFinite(start) || !Number.isFinite(dest) || dest === start) return dest;
    const lines = countryLines(screenWidth);
    // The lines stand widest first; in both directions the
    // FIRST line the glide would cross is the first match in
    // that order — outward, the smallest line above the start;
    // inward, the largest line below it.
    if (dest > start) {
      for (let i = lines.length - 1; i >= 0; i -= 1) {
        const line = lines[i];
        if (line > start + 1e-6 && dest > line) return line;
      }
    } else {
      for (const line of lines) {
        if (line < start - 1e-6 && dest < line) return line;
      }
    }
    return dest;
  }

  /*
   * R1: the day-node opacity is a RAMP, not steps — the bands'
   * anchor values (far 0.22, medium 0.50, near 0.72, detail
   * 0.90) become points the opacity travels between as distance
   * falls, so a band crossing never flips the field in a frame.
   */
  function dayNodeOpacityAt({ distance, screenWidth } = {}) {
    const d = Number(distance);
    if (!Number.isFinite(d)) return BAND_VISIBILITY[BANDS.MEDIUM].dayNodeOpacity;
    const { farMin, mediumMin, nearMin } = _thresholds(screenWidth);
    const anchors = [
      [farMin + 1.5, BAND_VISIBILITY[BANDS.FAR].dayNodeOpacity],
      [farMin, BAND_VISIBILITY[BANDS.FAR].dayNodeOpacity],
      [mediumMin, BAND_VISIBILITY[BANDS.MEDIUM].dayNodeOpacity],
      [nearMin, BAND_VISIBILITY[BANDS.NEAR].dayNodeOpacity],
      [THRESHOLD_MAX, BAND_VISIBILITY[BANDS.DETAIL].dayNodeOpacity],
    ];
    if (d >= anchors[0][0]) return anchors[0][1];
    for (let i = 0; i < anchors.length - 1; i += 1) {
      const [dHi, vHi] = anchors[i];
      const [dLo, vLo] = anchors[i + 1];
      if (d <= dHi && d >= dLo) {
        const t = (dHi - d) / Math.max(dHi - dLo, 1e-9);
        return vHi + (vLo - vHi) * t;
      }
    }
    return BAND_VISIBILITY[BANDS.DETAIL].dayNodeOpacity;
  }

  /*
   * §2 row 4 / §6 item 4: the Approach window — how many
   * neighbours on each side of the selected day carry numbers in
   * the near band. The window grows as distance falls: 3 at the
   * Working line, 13 (half a Moon) at the Close line, so the
   * label set only ever widens on the way in.
   */
  const WINDOW_MIN = 3;
  const WINDOW_MAX = 13;
  function dayLabelWindowAt({ distance, screenWidth } = {}) {
    const d = Number(distance);
    const { mediumMin, nearMin } = _thresholds(screenWidth);
    if (!Number.isFinite(d)) return WINDOW_MIN;
    if (d >= mediumMin) return WINDOW_MIN;
    if (d <= nearMin) return WINDOW_MAX;
    const t = (mediumMin - d) / Math.max(mediumMin - nearMin, 1e-9);
    return Math.round(WINDOW_MIN + (WINDOW_MAX - WINDOW_MIN) * t);
  }

  /*
   * §8.4 — approach growth: a drawn day's seat scale follows a
   * shallow ramp as distance falls, ≈0.9× at the Working line
   * to ≈1.1× at Close, capped there — a gentle
   * counter-perspective over true perspective. It belongs to
   * distance, not motion, so it stands under reduced motion too.
   */
  const APPROACH_SCALE_MIN = 0.9;
  const APPROACH_SCALE_MAX = 1.1;
  function approachScaleAt({ distance, screenWidth } = {}) {
    const d = Number(distance);
    const { mediumMin } = _thresholds(screenWidth);
    if (!Number.isFinite(d)) return 1;
    if (d >= mediumMin) return APPROACH_SCALE_MIN;
    if (d <= THRESHOLD_MAX) return APPROACH_SCALE_MAX;
    const t = (mediumMin - d) / Math.max(mediumMin - THRESHOLD_MAX, 1e-9);
    return APPROACH_SCALE_MIN + (APPROACH_SCALE_MAX - APPROACH_SCALE_MIN) * t;
  }

  /*
   * R2 — the legibility floor: a numeral perspective would
   * render under ~13 px on a phone is not drawn smaller; it is
   * RESTED — its node stands, its number waits for a closer
   * country.
   */
  const NUMERAL_FLOOR_PX = 13;
  function numeralRests(projectedPx) {
    const px = Number(projectedPx);
    if (!Number.isFinite(px)) return false;
    return px < NUMERAL_FLOOR_PX;
  }

  /*
   * §8 — the wave. One crest on the ring, a 30 s circuit, a
   * raised-cosine rise of 6 px at a 390 px stage (scaling with
   * the stage), phase = seat index over the 364 seats. It runs
   * only in the countries that draw days (Working, Approach,
   * Close, and the Inside rail — the rail seen from the centre
   * is the Close country's own view past the Threshold, ruled
   * by the caller's inside state, so THRESHOLD defers to the
   * caller), rests in the Deep Far, the Years, and the Day Open,
   * and does not exist under reduced motion.
   */
  const WAVE = Object.freeze({
    PERIOD_MS: 30000,
    SEATS: 364,
    RISE_PX_AT_390: 6,
    REFERENCE_STAGE_PX: 390,
    RESUME_AFTER_SETTLE_MS: 300,
  });

  function waveRunsInCountry(country, { dayOpen = false, inside = false } = {}) {
    if (dayOpen) return false;
    switch (country) {
      case COUNTRIES.WORKING:
      case COUNTRIES.APPROACH:
      case COUNTRIES.CLOSE:
        return true;
      case COUNTRIES.THRESHOLD:
        return !!inside;
      default:
        return false;
    }
  }

  function wavePhaseForSeat(seatIndex) {
    const n = Number(seatIndex);
    if (!Number.isFinite(n)) return 0;
    const wrapped = ((Math.round(n) % WAVE.SEATS) + WAVE.SEATS) % WAVE.SEATS;
    return (wrapped / WAVE.SEATS) * Math.PI * 2;
  }

  // The rise of one seat at one moment, in px at the reference
  // stage. Raised cosine: 0 at the trough, RISE at the crest.
  function waveOffsetAt({ seatIndex, elapsedMs, stagePx = WAVE.REFERENCE_STAGE_PX } = {}) {
    const t = Number(elapsedMs);
    if (!Number.isFinite(t)) return 0;
    const stage = Number(stagePx) > 0 ? Number(stagePx) : WAVE.REFERENCE_STAGE_PX;
    const rise = WAVE.RISE_PX_AT_390 * (stage / WAVE.REFERENCE_STAGE_PX);
    const cycle = ((t % WAVE.PERIOD_MS) + WAVE.PERIOD_MS) % WAVE.PERIOD_MS;
    const angle = (cycle / WAVE.PERIOD_MS) * Math.PI * 2 - wavePhaseForSeat(seatIndex);
    return (rise / 2) * (1 - Math.cos(angle));
  }

  // The CSS road (§8.6): the same wave as a compositor
  // animation — per-seat negative delay, zero per-frame script.
  function waveDelayMsForSeat(seatIndex) {
    return -(wavePhaseForSeat(seatIndex) / (Math.PI * 2)) * WAVE.PERIOD_MS;
  }

  /*
   * Almanac band gate (Sphere cure, Dec 18, 2026 — Fault 4):
   * a planting-window band stands only on the FACED Moon, and
   * only in the medium or near band — the same bands where that
   * Moon's day plates are actually read. At far/detail the bands
   * rest, so a year view can never carry a second grid of bands
   * over the plates. Pure: the caller supplies the band, the
   * band's Moon, and the faced Moon.
   */
  function almanacBandStands({ band, moon, facedMoon } = {}) {
    const b = String(band || "").toLowerCase();
    if (b !== BANDS.MEDIUM && b !== BANDS.NEAR) return false;
    const m = Number(moon || 0);
    const f = Number(facedMoon || 0);
    return !!m && !!f && m === f;
  }

  globalThis.LivingTimeSphereSemanticZoom = Object.freeze({
    BANDS,
    BAND_ORDER,
    BASE_THRESHOLDS,
    BAND_VISIBILITY,
    OVERHEAD_PHI_TOLERANCE,
    isOverheadPhi,
    resolveBand,
    resolveVisibility,
    COUNTRIES,
    DEEP_FAR_MIN,
    THRESHOLD_MAX,
    resolveCountry,
    countryLines,
    clampTravelDestination,
    dayNodeOpacityAt,
    dayLabelWindowAt,
    WINDOW_MIN,
    WINDOW_MAX,
    approachScaleAt,
    APPROACH_SCALE_MIN,
    APPROACH_SCALE_MAX,
    NUMERAL_FLOOR_PX,
    numeralRests,
    WAVE,
    waveRunsInCountry,
    wavePhaseForSeat,
    waveOffsetAt,
    waveDelayMsForSeat,
    almanacBandStands,
  });
})();
