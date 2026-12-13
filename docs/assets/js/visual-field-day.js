/**
 * Visual Field — the Living Seed.
 *
 * Aaron, Dec 9, 2026: "Take what I had already built to the next
 * levels. Like way past what it is now. Think big."
 *
 * Slice One of the Visual Field's next level: THE FIELD READS THE
 * DAY. Until now the Remnant Visual Field opened on a random seed
 * and a carrier standing at 432 Hz whatever the day was. Now the
 * field opens born of the day itself:
 *
 *   - Its seed is derived deterministically from today's Pattern
 *     coordinate, read from PatternCalendar — the single temporal
 *     authority, at the sunset boundary, the standing standard.
 *     The same day opens the same field for every keeper,
 *     everywhere: the field the day itself draws.
 *   - Its standing carrier is the day's Moon tone, from the
 *     canonical Moon table (PatternCalendarData, whose names and
 *     frequencies are the house's standing table). The tone is
 *     offered standing, never sounded by this module — sound
 *     remains the keeper's own act on the Play button.
 *   - Its Day Turn hour is read from Grand13.dayTurn, the same
 *     derivation the Sphere's Grand 13 band speaks, and named.
 *
 * Honesty fences, stated plainly: the seed is a derivation, not a
 * measurement — it names which field the day opens, and claims
 * nothing about the day beyond the calendar's own arithmetic.
 * The Day Out of Time stands outside the counted year: it carries
 * no Moon and no tone here, and its seed is the year's turning
 * seed. Ξ remains the console's own estimate, untouched by this
 * module. Nothing here writes anywhere; the seal path
 * (manifest-practice.js) reads the day's spec through the page's
 * own getter and records it beside the seed it already names.
 *
 * The pure functions (moonTone, moonName, daySeedFor,
 * turningSeedFor, specFromReadings) carry no DOM dependency and
 * are unit-tested in tests/visual-field-day.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexVisualFieldDay = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "visual-field-day/1.0.0";

    /* The standing Moon table (Aaron's law, verbatim): Moon names
       in order, and each Moon's tone in Hz. The canonical runtime
       source is PatternCalendarData.moons; these frozen copies are
       the fallback when that data has not loaded, and the tests
       pin the two against each other so they can never drift. */
    const MOON_NAMES = Object.freeze([
      "Seed Flame", "Root Waters", "Breath Gate", "Stone Witness",
      "Living Word", "Fire Trial", "Crown Balance", "Deep Mirror",
      "Return Path", "Builder’s Hand", "Star Remembrance",
      "River of Signs", "Completion Seal"
    ]);

    const MOON_TONES = Object.freeze([
      144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111
    ]);

    function moonIndex(moon) {
      const n = Math.floor(Number(moon));
      return n >= 1 && n <= 13 ? n : null;
    }

    function moonName(moon, data) {
      const idx = moonIndex(moon);
      if (idx === null) return null;
      const fromData = data?.moons?.[idx - 1]?.name;
      return typeof fromData === "string" && fromData
        ? fromData
        : MOON_NAMES[idx - 1];
    }

    function moonTone(moon, data) {
      const idx = moonIndex(moon);
      if (idx === null) return null;
      const freq = data?.moons?.[idx - 1]?.freq;
      if (typeof freq === "string") {
        const parsed = Number.parseInt(freq, 10);
        if (Number.isFinite(parsed) && parsed > 0) return parsed;
      }
      if (Number.isFinite(Number(freq)) && Number(freq) > 0) {
        return Number(freq);
      }
      return MOON_TONES[idx - 1];
    }

    /* ------------------------- the seed ------------------------- */

    /* FNV-1a over the coordinate's own numbers, mapped onto the
       engine's seed range (the standing engine seeds 0..10000).
       Deterministic by construction: the same coordinate always
       yields the same seed, on any device, in any zone — the
       coordinate is the input, never the clock. */
    function seedFromKey(key) {
      const text = String(key);
      let hash = 0x811c9dc5;
      for (let i = 0; i < text.length; i += 1) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
      /* Two more mixing rounds so neighbouring days separate. */
      hash ^= hash >>> 13;
      hash = Math.imul(hash, 0x5bd1e995) >>> 0;
      hash = (hash ^ (hash >>> 15)) >>> 0;
      return Math.round((hash / 0xffffffff) * 10000 * 10000) / 10000;
    }

    function daySeedFor(coord) {
      if (!coord) return null;
      const day = Math.floor(Number(coord.patternDay));
      const moon = moonIndex(coord.moon);
      const moonDay = Math.floor(Number(coord.moonDay));
      const year = Math.floor(Number(coord.anchorYear));
      if (!Number.isFinite(day) || day < 1 || day > 364) return null;
      if (moon === null || !Number.isFinite(moonDay)) return null;
      if (!Number.isFinite(year)) return null;
      return seedFromKey(`vfd1|${year}|${day}|${moon}|${moonDay}`);
    }

    /* The Day Out of Time stands outside the count: no Pattern
       Day, no Moon. Its seed is the turning seed of its year —
       the same for the whole turning, different from every
       counted day's seed. */
    function turningSeedFor(coord) {
      const year = Math.floor(Number(coord?.anchorYear));
      if (!Number.isFinite(year)) return null;
      return seedFromKey(`vfd1|${year}|turning`);
    }

    /* ------------------------- the spec ------------------------- */

    /**
     * Build the day's field spec from the authorities' own
     * readings: a PatternCalendar conversion and (optionally) a
     * Grand13 Day Turn reading. Pure; returns null when the
     * conversion does not stand.
     */
    function specFromReadings(conversion, turn, data) {
      if (!conversion || typeof conversion !== "object") return null;

      const effective = String(conversion.effectiveDate || "");
      const yearMatch = /^(\d{4})/.exec(effective);
      const anchorYear = yearMatch ? Number(yearMatch[1]) : null;

      const turnBlock =
        turn && Number.isFinite(Number(turn.hour))
          ? {
              dayTurnHour: Math.max(1, Math.min(13, Math.floor(Number(turn.hour)))),
              dayTurnHourName:
                typeof turn.hourName === "string" && turn.hourName
                  ? turn.hourName
                  : null
            }
          : { dayTurnHour: null, dayTurnHourName: null };

      if (conversion.isDayOutOfTime || !conversion.insideCountedYear) {
        if (anchorYear === null) return null;
        return Object.freeze({
          insideCountedYear: false,
          isDayOutOfTime: Boolean(conversion.isDayOutOfTime),
          anchorYear,
          patternDay: null,
          moon: null,
          moonDay: null,
          moonName: null,
          toneHz: null,
          seed: turningSeedFor({ anchorYear }),
          seedOrigin: "turning",
          ...turnBlock
        });
      }

      const patternDay = Math.floor(Number(conversion.dayOfPatternYear));
      const moon = moonIndex(conversion.moon);
      const moonDay = Math.floor(Number(conversion.day));
      if (!Number.isFinite(patternDay) || moon === null || !Number.isFinite(moonDay)) {
        return null;
      }
      if (anchorYear === null) return null;

      const coord = { anchorYear, patternDay, moon, moonDay };
      return Object.freeze({
        insideCountedYear: true,
        isDayOutOfTime: false,
        anchorYear,
        patternDay,
        moon,
        moonDay,
        moonName: moonName(moon, data),
        toneHz: moonTone(moon, data),
        seed: daySeedFor(coord),
        seedOrigin: "day",
        ...turnBlock
      });
    }

    /**
     * Read the day's spec for an instant through the standing
     * authorities. Every authority is optional in the argument so
     * callers degrade to "no day field" rather than inventing one:
     * without PatternCalendar there is no spec at all.
     */
    function specForInstant(options = {}) {
      const calendar = options.calendar || null;
      if (!calendar || typeof calendar.fromCivilDate !== "function") {
        return null;
      }
      const instant =
        options.instant instanceof Date ? options.instant : new Date();
      const timeZone =
        options.timeZone ||
        (() => {
          try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone;
          } catch {
            return "UTC";
          }
        })();

      let conversion = null;
      try {
        conversion = calendar.fromCivilDate({
          date: instant,
          timeZone,
          boundaryMode: "sunset",
          sunsetTime: options.sunsetTime || "18:00"
        });
      } catch {
        return null;
      }
      if (!conversion) return null;

      let turn = null;
      const grand13 = options.grand13 || null;
      if (grand13 && typeof grand13.dayTurn === "function") {
        try {
          turn = grand13.dayTurn({
            date: instant,
            timeZone,
            boundaryMode: "sunset",
            sunsetTime: options.sunsetTime || "18:00"
          });
        } catch {
          turn = null;
        }
      }

      return specFromReadings(conversion, turn, options.data || null);
    }

    /** The HUD chip's line: the coordinate named in full. */
    function chipText(spec) {
      if (!spec) return "Day: —";
      if (!spec.insideCountedYear) {
        return spec.dayTurnHourName
          ? `Day Out of Time · the year turns · ${spec.dayTurnHourName}`
          : "Day Out of Time · the year turns";
      }
      const parts = [
        `Moon ${spec.moon} · ${spec.moonName}`,
        `Day ${spec.moonDay}`,
        `Pattern Day ${spec.patternDay}`,
        spec.toneHz ? `${spec.toneHz} Hz` : null,
        spec.dayTurnHour
          ? `Day Turn hour ${spec.dayTurnHour} · ${spec.dayTurnHourName || ""}`.trim()
          : null
      ].filter(Boolean);
      return parts.join(" · ");
    }

    /* ------------------------- browser layer ------------------------- */

    /** The spec for this moment, from the page's own globals. */
    function specForNow() {
      const root = typeof globalThis !== "undefined" ? globalThis : {};
      return specForInstant({
        calendar: root.PatternCalendar || null,
        grand13: root.Grand13 || null,
        data: root.PatternCalendarData || null,
        instant: new Date()
      });
    }

    return Object.freeze({
      VERSION,
      MOON_NAMES,
      MOON_TONES,

      moonName,
      moonTone,
      seedFromKey,
      daySeedFor,
      turningSeedFor,
      specFromReadings,
      specForInstant,
      chipText,

      specForNow
    });
  }
);
