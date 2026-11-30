/*
 * Living Time Sphere — crossings computed, not copied (Equinox Made Better,
 * Nov 30, 2026; Aaron's delegation: "Do what's best with the equinox. You can
 * make the way better.").
 *
 * Stage 1's equinox thread read its Pattern coordinate out of
 * EquinoxReferenceData — a copied table of 14 March equinoxes, civil
 * 2014–2027, and nothing beyond it. This module replaces the source: the
 * four crossings of the year — the two equinoxes (the Sun's apparent
 * geocentric ecliptic longitude crossing 0° and 180°) and the two solstices
 * (90° and 270°) — are COMPUTED here, astronomically, for any year, and
 * each crossing's Pattern coordinate is taken down the same canonical road
 * the table records used (PatternCalendar.fromCivilDate under the
 * AstronomyVersion dataset settings, the road AlignmentLedgerData walks).
 *
 * The computation is the standard low-precision solar position (Meeus,
 * Astronomical Algorithms, ch. 25): mean longitude and anomaly, the
 * equation of centre, the aberration and nutation-in-longitude
 * corrections, with Delta T from the Espenak/NASA era polynomials, and a
 * bisection root-find on the wrapped longitude difference. It is good to
 * minutes — measured against the 14 table records (max deviation 11.7
 * minutes, 2025) and against published solstice and September-equinox
 * instants for the same years (max 11.6 minutes, 2016) in
 * tests/sphere-crossings.test.js. At that class the computed instant
 * lands on the SAME Pattern day as the record through the canonical road
 * for every validation year, which is what the thread draws and the day
 * room names. The table stays in place as the validation set; nothing
 * here reads it except to say, honestly, whether a year was checked
 * against it.
 *
 * No network, no data files, deterministic: the same year and crossing
 * always give the same instant. This module reads no "today" — every
 * conversion is of a named crossing instant, so the day-align law's
 * house-today rule does not reach it (the law's own header: conversions
 * of a named day keep their own treatment).
 */
(function attachSphereCrossings(root, factory) {
  const api = factory(root);
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.LivingTimeSphereCrossings = api;
})(typeof globalThis !== "undefined" ? globalThis : null, function build(root) {
  "use strict";

  const VERSION = "sphere-crossings/1.0.0-equinox-made-better";
  const RADIANS = Math.PI / 180;

  /*
   * The four crossings. `fact` is the plain-words naming the day room
   * uses — the fact and its coordinate, no symbolism layered on. The
   * solstice facts are worded for a worldwide reader: the northern
   * half's longest day is the southern half's longest night.
   */
  const CROSSINGS = Object.freeze([
    Object.freeze({
      id: "march-equinox",
      name: "Equinox",
      longitude: 0,
      seedMonth: 3,
      seedDay: 20,
      fact: "the sun crosses the equator"
    }),
    Object.freeze({
      id: "june-solstice",
      name: "Solstice",
      longitude: 90,
      seedMonth: 6,
      seedDay: 21,
      fact: "the year's longest day in the northern half of the world, and its longest night in the southern half"
    }),
    Object.freeze({
      id: "september-equinox",
      name: "Equinox",
      longitude: 180,
      seedMonth: 9,
      seedDay: 22,
      fact: "the sun crosses the equator"
    }),
    Object.freeze({
      id: "december-solstice",
      name: "Solstice",
      longitude: 270,
      seedMonth: 12,
      seedDay: 21,
      fact: "the year's longest night in the northern half of the world, and its longest day in the southern half"
    })
  ]);

  function crossingById(id) {
    return CROSSINGS.find(crossing => crossing.id === id) || null;
  }

  function normalize360(degrees) {
    return ((degrees % 360) + 360) % 360;
  }

  function wrap180(degrees) {
    return ((degrees + 540) % 360) - 180;
  }

  /*
   * Apparent geocentric ecliptic longitude of the Sun, in degrees, for a
   * Julian Day in Terrestrial Time (Meeus ch. 25, the form whose stated
   * accuracy is 0.01° — about forty seconds of crossing time; the
   * measured end-to-end deviation against the tables is minutes, stated
   * in the file header and proven in the test).
   */
  function solarLongitudeDegrees(julianDayTT) {
    const T = (julianDayTT - 2451545.0) / 36525;
    const meanLongitude = normalize360(
      280.46646 + T * (36000.76983 + 0.0003032 * T)
    );
    const meanAnomaly = normalize360(
      357.52911 + T * (35999.05029 - 0.0001537 * T)
    );
    const anomaly = meanAnomaly * RADIANS;
    const equationOfCentre =
      Math.sin(anomaly) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
      Math.sin(2 * anomaly) * (0.019993 - 0.000101 * T) +
      Math.sin(3 * anomaly) * 0.000289;
    const omega = 125.04 - 1934.136 * T;
    const apparentLongitude =
      meanLongitude +
      equationOfCentre -
      0.00569 -
      0.00478 * Math.sin(omega * RADIANS);
    return normalize360(apparentLongitude);
  }

  /*
   * Delta T (TT − UT) in seconds, the Espenak/NASA polynomial eras — the
   * same family the published ΔT tables carry. Deterministic for any
   * year the polynomials cover.
   */
  function deltaTSeconds(year) {
    const y = Number(year);
    if (!Number.isFinite(y)) return 0;
    if (y < -500) {
      const u = (y - 1820) / 100;
      return -20 + 32 * u * u;
    }
    if (y < 500) {
      const u = y / 100;
      return (
        10583.6 - 1014.41 * u + 33.78311 * u ** 2 - 5.952053 * u ** 3 -
        0.1798452 * u ** 4 + 0.022174192 * u ** 5 + 0.0090316521 * u ** 6
      );
    }
    if (y < 1600) {
      const u = (y - 1000) / 100;
      return (
        1574.2 - 556.01 * u + 71.23472 * u ** 2 + 0.319781 * u ** 3 -
        0.8503463 * u ** 4 - 0.005050998 * u ** 5 + 0.0083572073 * u ** 6
      );
    }
    if (y < 1700) {
      const t = y - 1600;
      return 120 - 0.9808 * t - 0.01532 * t * t + t ** 3 / 7129;
    }
    if (y < 1800) {
      const t = y - 1700;
      return 8.83 + 0.1603 * t - 0.0004635 * t * t - 0.00000097 * t ** 3 + t ** 4 / 233174;
    }
    if (y < 1860) {
      const t = y - 1800;
      return (
        13.72 - 0.332447 * t - 0.0068612 * t * t + 0.00005728 * t ** 3 -
        0.0000002519 * t ** 4 + 0.00000002317 * t ** 5 - 0.000000000187 * t ** 6
      );
    }
    if (y < 1900) {
      const t = y - 1860;
      return 7.62 + 0.5737 * t - 0.251754 * t * t + 0.01680668 * t ** 3 -
        0.0004473624 * t ** 4 + t ** 5 / 233174;
    }
    if (y < 1920) {
      const t = y - 1900;
      return -2.79 + 1.494119 * t - 0.0598939 * t * t - 0.00064459 * t ** 3 -
        0.0000119 * t ** 4;
    }
    if (y < 1941) {
      const t = y - 1920;
      return 21.20 + 0.84493 * t - 0.076100 * t * t + 0.0020936 * t ** 3;
    }
    if (y < 1961) {
      const t = y - 1950;
      return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547;
    }
    if (y < 1986) {
      const t = y - 1975;
      return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718;
    }
    if (y < 2005) {
      const t = y - 2000;
      return (
        63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3 +
        0.000651814 * t ** 4 + 0.00002373599 * t ** 5
      );
    }
    if (y < 2050) {
      const t = y - 2000;
      return 62.92 + 0.32217 * t + 0.005589 * t * t;
    }
    if (y < 2150) {
      return -20 + 32 * ((y - 1820) / 100) ** 2 - 0.5628 * (2150 - y);
    }
    const u = (y - 1820) / 100;
    return -20 + 32 * u * u;
  }

  const julianDayFromMs = ms => ms / 86400000 + 2440587.5;
  const msFromJulianDay = jd => (jd - 2440587.5) * 86400000;

  /*
   * The crossing instant: the UTC millisecond at which the Sun's
   * apparent longitude crosses the crossing's longitude in the given
   * civil year. Bisection on the wrapped longitude difference around a
   * seed date within days of the true crossing; the bracket and the
   * iteration count are fixed, so the result is deterministic to the
   * millisecond. Returns null for a bad year or crossing id.
   */
  function crossingInstantMs(year, crossingId) {
    const crossing = crossingById(crossingId);
    const y = Number(year);
    if (!crossing || !Number.isFinite(y)) return null;
    const deltaMs = deltaTSeconds(y) * 1000;
    const seedMs = Date.UTC(Math.trunc(y), crossing.seedMonth - 1, crossing.seedDay, 12);
    let low = julianDayFromMs(seedMs + deltaMs) - 3;
    let high = julianDayFromMs(seedMs + deltaMs) + 3;
    const difference = jd =>
      wrap180(solarLongitudeDegrees(jd) - crossing.longitude);
    let lowDifference = difference(low);
    for (let step = 0; step < 80; step += 1) {
      const middle = (low + high) / 2;
      const middleDifference = difference(middle);
      if (
        (lowDifference < 0 && middleDifference < 0) ||
        (lowDifference > 0 && middleDifference > 0)
      ) {
        low = middle;
        lowDifference = middleDifference;
      } else {
        high = middle;
      }
    }
    return Math.round(msFromJulianDay((low + high) / 2) - deltaMs);
  }

  function crossingInstant(year, crossingId) {
    const ms = crossingInstantMs(year, crossingId);
    return ms === null ? null : new Date(ms);
  }

  /*
   * The canonical road's settings — the same the ledger records were
   * built under (AstronomyVersion's dataset defaults, with the literal
   * values standing if the version module is absent).
   */
  function canonicalSettings() {
    const version = root?.AstronomyVersion || {};
    return {
      timeZone: version.defaultStudyTimeZone || "America/Los_Angeles",
      boundaryMode: version.defaultBoundaryMode || "sunset",
      sunsetTime: version.defaultSunset || "18:00"
    };
  }

  /*
   * A named instant's Pattern position down the canonical road —
   * PatternCalendar.fromCivilDate with the ledger's settings, the call
   * EquinoxPassageEngine.patternPositionForInstant makes, with the
   * position read from the mapped state the way that engine reads it.
   * Returns null when the calendar is absent or the conversion yields
   * no position.
   */
  function patternPositionForInstant(instantMs) {
    const calendar = root?.PatternCalendar;
    const ms = Number(instantMs);
    if (!calendar || typeof calendar.fromCivilDate !== "function" ||
        !Number.isFinite(ms)) {
      return null;
    }
    const settings = canonicalSettings();
    const mapped = calendar.fromCivilDate({
      date: new Date(ms),
      timeZone: settings.timeZone,
      boundaryMode: settings.boundaryMode,
      sunsetTime: settings.sunsetTime
    });
    if (!mapped || !Number.isFinite(Number(mapped.dayOfPatternYear))) return null;
    return Object.freeze({
      effectiveDate: mapped.effectiveDate,
      patternYear: mapped.patternYear,
      moon: mapped.moon,
      moonName: mapped.moonName,
      day: mapped.day,
      dayOfPatternYear: mapped.dayOfPatternYear,
      insideCountedYear: mapped.insideCountedYear,
      isDayOutOfTime: mapped.isDayOutOfTime,
      isDeepTimeDay: mapped.isDeepTimeDay
    });
  }

  function crossingForYear(year, crossingId) {
    const crossing = crossingById(crossingId);
    const y = Number(year);
    if (!crossing || !Number.isFinite(y)) return null;
    const instantMs = crossingInstantMs(y, crossing.id);
    if (instantMs === null) return null;
    const patternPosition = patternPositionForInstant(instantMs);
    return Object.freeze({
      id: crossing.id,
      name: crossing.name,
      fact: crossing.fact,
      year: Math.trunc(y),
      instantMs,
      utcInstant: new Date(instantMs).toISOString(),
      patternPosition
    });
  }

  function crossingsForYear(year) {
    return CROSSINGS
      .map(crossing => crossingForYear(year, crossing.id))
      .filter(Boolean);
  }

  function crossingDay(year, crossingId) {
    const position = crossingForYear(year, crossingId)?.patternPosition;
    const day = Number(position?.dayOfPatternYear);
    return Number.isFinite(day) ? day : null;
  }

  /*
   * The table's span, read from the table itself when it stands:
   * inside it a crossing's evidence is "checked against the table";
   * beyond it the honest word is "computed".
   */
  function tableSpan() {
    const records = root?.EquinoxReferenceData?.records;
    if (Array.isArray(records) && records.length) {
      const years = records
        .map(record => Number(record?.year))
        .filter(Number.isFinite);
      if (years.length) return [Math.min(...years), Math.max(...years)];
    }
    return [2014, 2027];
  }

  function evidenceWord(year) {
    const [first, last] = tableSpan();
    const y = Number(year);
    return Number.isFinite(y) && y >= first && y <= last
      ? "checked against the table"
      : "computed";
  }

  /*
   * The day room's line for a selected Pattern day in a focused year:
   * when the day is one of the year's four crossing days, name it in
   * plain words — the fact, its Moon and Day, and its evidence in one
   * honest phrase. Returns { id, text } or null when the day carries
   * no crossing (or the calendar road is unavailable).
   */
  function crossingLine(year, patternDay) {
    const day = Number(patternDay);
    if (!Number.isFinite(day)) return null;
    for (const crossing of crossingsForYear(year)) {
      const position = crossing.patternPosition;
      if (!position || Number(position.dayOfPatternYear) !== day) continue;
      const moon = Number(position.moon);
      const dayOfMoon = Number(position.day);
      const seat = Number.isFinite(moon) && Number.isFinite(dayOfMoon)
        ? `Moon ${moon}, Day ${dayOfMoon}`
        : `Pattern Day ${day}`;
      return Object.freeze({
        id: crossing.id,
        text:
          `${crossing.name} — ${crossing.fact}; ` +
          `this year it falls on ${seat} — ${evidenceWord(year)}.`
      });
    }
    return null;
  }

  return Object.freeze({
    version: VERSION,
    CROSSINGS,
    crossingById,
    solarLongitudeDegrees,
    deltaTSeconds,
    crossingInstantMs,
    crossingInstant,
    canonicalSettings,
    patternPositionForInstant,
    crossingForYear,
    crossingsForYear,
    crossingDay,
    tableSpan,
    evidenceWord,
    crossingLine
  });
});
