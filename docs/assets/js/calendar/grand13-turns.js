(() => {
  "use strict";

  // THE GRAND 13 — derived views over the one PatternCalendar
  // authority, read by THE SUNSET STANDARD as the SITE runs it.
  //
  // Aaron's ruling (Dec 7, 2026, 18:04 PST): "Make sunset the
  // standard everywhere." The Pattern Day, its Moon day, and the
  // Day Turn's 13 hours ALL turn at the Turning (sunset).
  //
  // THE SITE'S BOUNDARY. This module mints no reckoning of its
  // own. WHICH day stands is decided by PatternCalendar alone,
  // through fromCivilDate — the authority whose shipped boundary
  // is the sunset CLOCK (default 18:00 local, or the sunsetTime
  // a surface supplies), as pinned by tests/sunset-standard.
  // test.js. The Day Turn span is that boundary, boundary to
  // boundary: from the sunset clock on the civil day before the
  // effective (light) date to the sunset clock on the effective
  // date itself. The span is normally 24 hours; on the
  // spring-forward day it is 23 and on the fall-back day 25
  // (the clock changes at 02:00, inside the span), and the 13
  // hours divide the whole span exactly either way.
  //
  // This differs from the app bench's grand13-turns.js in ONE
  // named way: the bench reads astronomical sunsets from
  // CodexSkyEngine, while the site's authority resolves its
  // Turning by the sunset clock. Copying the bench's sky
  // arithmetic here would mint a second reckoning that can
  // disagree with the authority's own day, so this module
  // derives from the authority's boundary the way the site's
  // other sunset seats do. Where a surface supplies a true
  // sunset clock (e.g. 16:19 for Aaron's Dec 7 fixture), the
  // readings agree with the bench's.
  //
  //   The Day Turn   — the boundary-to-boundary span divided
  //                    into 13 equal Pattern hours.
  //   The Lunar Turn — the year's 13 Moons (the authority's own).
  //   The Elder Turn — 13 Pattern years, grouped from the
  //                    calendar's own year count: Elder Turn 1 =
  //                    Pattern Years 1-13. The floor arithmetic
  //                    runs backward with no seam (Pattern Year
  //                    0 = year 13 of Turn 0).
  //   The Grand 13   — the three together, 13 x 13 x 13 = 2,197.
  //
  // The Day Out of Time and the Deep Time Day stand outside
  // every turn's count: they carry no Moon and no day number,
  // they advance no turn, and their Grand 13 position is null.
  // Their span still divides into a Day Turn, as every day's
  // does.
  //
  // Day Turn hour names, ruled by Aaron (Dec 7, 2026, 19:27
  // PST), in sunset order: 1 Still, 2 Lamp, 3 Hearth, 4 Quiet,
  // 5 Dreaming, 6 First Stirring, 7 Grey, 8 Dawn, 9 Rising,
  // 10 High, 11 Full, 12 Golden, 13 Sealing.
  //
  // A keeper's PERSONAL Elder Turn (counted from their birth
  // Pattern year) is a reading only — the same arithmetic
  // re-anchored at one life. It groups nothing public and is
  // never a second authority.

  const HOURS_PER_DAY_TURN = 13;
  const MOONS_PER_LUNAR_TURN = 13;
  const YEARS_PER_ELDER_TURN = 13;
  const DAYS_PER_COUNTED_YEAR = 364;

  const DAY_TURN_HOUR_NAMES = Object.freeze([
    "Still", "Lamp", "Hearth", "Quiet", "Dreaming",
    "First Stirring", "Grey", "Dawn", "Rising", "High",
    "Full", "Golden", "Sealing"
  ]);

  // --- civil time in a zone (timezone arithmetic only) -----------

  function zonedParts(date, timeZone) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false
    }).formatToParts(date);
    const result = {};
    for (const part of parts) {
      if (part.type === "literal" || part.type === "weekday") continue;
      const numeric = Number(part.value);
      result[part.type] = (part.type === "hour" && numeric === 24) ? 0 : numeric;
    }
    return result;
  }

  function zoneOffsetMs(date, timeZone) {
    const p = zonedParts(date, timeZone);
    const wallAsUTC = Date.UTC(p.year, p.month - 1, p.day,
      p.hour, p.minute, p.second);
    return wallAsUTC - Math.floor(date.getTime() / 1000) * 1000;
  }

  // The instant a wall-clock time stands at in a zone.
  function wallTimeToInstantMs(year, month, day, hour, minute, timeZone) {
    let guess = Date.UTC(year, month - 1, day, hour, minute, 0);
    for (let i = 0; i < 3; i += 1) {
      guess = Date.UTC(year, month - 1, day, hour, minute, 0) -
        zoneOffsetMs(new Date(guess), timeZone);
    }
    return guess;
  }

  function parseISODate(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }

  function addCivilDays(civil, amount) {
    const d = new Date(Date.UTC(civil.year, civil.month - 1, civil.day + amount));
    return {
      year: d.getUTCFullYear(),
      month: d.getUTCMonth() + 1,
      day: d.getUTCDate()
    };
  }

  function boundaryClock(boundaryMode, sunsetTime) {
    if (boundaryMode === "midnight") return { hour: 0, minute: 0 };
    const parsed = PatternCalendarFormat.parseClock(sunsetTime || "18:00");
    return { hour: parsed.hour, minute: parsed.minute };
  }

  // --- the Day Turn: the boundary span, divided by 13 ------------

  function dayTurn(input = {}) {
    const instant = PatternCalendarFormat.coerceDate(input.date);
    const timeZone = input.timeZone || "UTC";
    const boundaryMode = ["sunset", "manual", "midnight"].includes(input.boundaryMode)
      ? input.boundaryMode : "sunset";
    const sunsetTime = input.sunsetTime || "18:00";
    const summary = PatternCalendar.fromCivilDate({
      date: instant, timeZone, boundaryMode, sunsetTime
    });
    const effective = parseISODate(summary.effectiveDate);
    const clock = boundaryClock(boundaryMode, sunsetTime);
    // The span opens at the boundary that BORE the effective
    // day and closes at the next one. Under the sunset standard
    // the day is born at the sunset clock of the civil day
    // before its light; under an explicit midnight choice it is
    // born at midnight opening its own civil date.
    const startCivil = boundaryMode === "midnight"
      ? effective : addCivilDays(effective, -1);
    const endCivil = boundaryMode === "midnight"
      ? addCivilDays(effective, 1) : effective;
    const startMs = wallTimeToInstantMs(
      startCivil.year, startCivil.month, startCivil.day,
      clock.hour, clock.minute, timeZone);
    const endMs = wallTimeToInstantMs(
      endCivil.year, endCivil.month, endCivil.day,
      clock.hour, clock.minute, timeZone);
    const dayLengthMs = endMs - startMs;
    const hourLengthMs = dayLengthMs / HOURS_PER_DAY_TURN;
    const elapsedMs = instant.getTime() - startMs;
    let index = Math.floor(elapsedMs / hourLengthMs);
    if (index < 0) index = 0;
    if (index > HOURS_PER_DAY_TURN - 1) index = HOURS_PER_DAY_TURN - 1;
    const hour = index + 1;
    return {
      hour,
      hourName: DAY_TURN_HOUR_NAMES[index],
      hoursInDay: HOURS_PER_DAY_TURN,
      shortForm: `Day Turn · hour ${hour} of 13`,
      fraction: hourLengthMs > 0
        ? (elapsedMs - index * hourLengthMs) / hourLengthMs : 0,
      hourStart: new Date(startMs + index * hourLengthMs),
      hourEnd: new Date(startMs + (index + 1) * hourLengthMs),
      dayStart: new Date(startMs),
      dayEnd: new Date(endMs),
      dayLengthMs,
      hourLengthMs,
      effectiveDate: summary.effectiveDate,
      boundaryMode,
      sunsetTime: summary.sunsetTime
    };
  }

  // The Day Turn of a wall-clock moment named in its own zone
  // (a birth date + birth time, as the Genesis Oracle holds
  // them): the wall time is read in the given zone, never as
  // the host's local time.
  function dayTurnForWallTime(dateISO, timeHHMM, options = {}) {
    const civil = parseISODate(dateISO);
    const tm = /^(\d{1,2}):(\d{2})$/.exec(String(timeHHMM || ""));
    if (!civil || !tm) return null;
    const timeZone = options.timeZone || "UTC";
    const ms = wallTimeToInstantMs(civil.year, civil.month, civil.day,
      Number(tm[1]), Number(tm[2]), timeZone);
    return dayTurn({
      date: new Date(ms),
      timeZone,
      boundaryMode: options.boundaryMode,
      sunsetTime: options.sunsetTime
    });
  }

  // --- the turns over PatternCalendar's reckoning ------------------

  function elderTurnForYear(patternYear) {
    const year = Math.trunc(Number(patternYear));
    const index = Math.floor((year - 1) / YEARS_PER_ELDER_TURN) + 1;
    const firstYear = YEARS_PER_ELDER_TURN * (index - 1) + 1;
    return {
      elderTurn: index,
      yearWithinTurn: year - YEARS_PER_ELDER_TURN * (index - 1),
      yearsInTurn: YEARS_PER_ELDER_TURN,
      firstYear,
      lastYear: firstYear + YEARS_PER_ELDER_TURN - 1,
      bandLabel: `Elder Turn ${index} · years ${firstYear}–${firstYear + YEARS_PER_ELDER_TURN - 1} of the count`
    };
  }

  function elderTurnBandLabel(patternYear) {
    return elderTurnForYear(patternYear).bandLabel;
  }

  function dayTurnShortForm(hour) {
    const n = Math.max(1, Math.min(HOURS_PER_DAY_TURN, Math.trunc(Number(hour) || 1)));
    return `Day Turn · hour ${n} of 13`;
  }

  function hourName(hour) {
    const n = Math.trunc(Number(hour));
    return n >= 1 && n <= HOURS_PER_DAY_TURN ? DAY_TURN_HOUR_NAMES[n - 1] : null;
  }

  function personalElderTurn(birthPatternYear, patternYear) {
    const elapsed = Math.trunc(Number(patternYear)) - Math.trunc(Number(birthPatternYear));
    const index = Math.floor(elapsed / YEARS_PER_ELDER_TURN) + 1;
    return {
      personalTurn: index,
      yearWithinTurn: elapsed - YEARS_PER_ELDER_TURN * (index - 1) + 1,
      readingOnly: true
    };
  }

  function grand13(input = {}) {
    const instant = PatternCalendarFormat.coerceDate(input.date);
    const timeZone = input.timeZone || "UTC";
    const boundaryMode = input.boundaryMode || "sunset";
    const sunsetTime = input.sunsetTime || "18:00";
    const summary = PatternCalendar.fromCivilDate({
      date: instant, timeZone, boundaryMode, sunsetTime
    });
    const turn = dayTurn({ date: instant, timeZone, boundaryMode, sunsetTime });
    const elder = elderTurnForYear(summary.patternYear);
    if (!summary.insideCountedYear) {
      return {
        summary,
        dayTurn: turn,
        lunarTurn: null,
        elderTurn: { ...elder, standsOutsideCount: true },
        grand13: null,
        standsOutsideCount: true,
        outsideKind: summary.isDayOutOfTime ? "Day Out of Time" : "Deep Time Day"
      };
    }
    const hourOfElderTurn =
      ((elder.yearWithinTurn - 1) * DAYS_PER_COUNTED_YEAR +
        (summary.dayOfPatternYear - 1)) * HOURS_PER_DAY_TURN + turn.hour;
    return {
      summary,
      dayTurn: turn,
      lunarTurn: {
        moon: summary.moon,
        moonName: summary.moonName,
        dayOfMoon: summary.day,
        moonsInTurn: MOONS_PER_LUNAR_TURN,
        dayOfPatternYear: summary.dayOfPatternYear
      },
      elderTurn: { ...elder, standsOutsideCount: false },
      grand13: {
        triple: [turn.hour, summary.moon, elder.yearWithinTurn],
        hourOfElderTurn,
        hoursInElderTurn: YEARS_PER_ELDER_TURN *
          DAYS_PER_COUNTED_YEAR * HOURS_PER_DAY_TURN,
        shape: HOURS_PER_DAY_TURN * MOONS_PER_LUNAR_TURN * YEARS_PER_ELDER_TURN
      },
      standsOutsideCount: false,
      outsideKind: null
    };
  }

  globalThis.Grand13 = Object.freeze({
    dayTurn,
    dayTurnForWallTime,
    wallTimeToInstantMs,
    elderTurnForYear,
    elderTurnBandLabel,
    dayTurnShortForm,
    hourName,
    personalElderTurn,
    grand13,
    hourNames: DAY_TURN_HOUR_NAMES,
    constants: Object.freeze({
      hoursPerDayTurn: HOURS_PER_DAY_TURN,
      moonsPerLunarTurn: MOONS_PER_LUNAR_TURN,
      yearsPerElderTurn: YEARS_PER_ELDER_TURN,
      grandShape: 2197,
      boundary: "sunset"
    })
  });
})();
