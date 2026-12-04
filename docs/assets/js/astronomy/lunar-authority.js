/*
 * CodexLunarAuthority — the Sphere's ONE lunar reckoning.
 *
 * Aaron's defect, mapped Dec 3, 2026: the Sphere read the Moon
 * three different ways at once — the sky line from the sky
 * engine's computed phase, Day Details from the calendar's
 * mean-age cosine, the stage banner from the calendar's synodic
 * count — three numbers for one Moon on one screen.
 *
 * The ruling this module carries: a day's Moon is reckoned ONCE,
 * by the sky engine's computed phase (CodexSkyEngine.moonPhase —
 * the Moon's computed place against the Sun's, the only one of
 * the three that is an actual sky reckoning, with its accuracy
 * measured and pinned in the engine's tests), evaluated at the
 * day's LOCAL MIDNIGHT — the site's standing day law: the whole
 * site reads the day from local midnight.
 *
 * Every panel that speaks of a day's Moon reads it here: the
 * sky line, Day Details, the stage banner and its disc, the
 * sky dome, the day in words, the live lunar state, the Today
 * panel. The age and cycle position a reader needs are DERIVED
 * from the reckoning's own elongation, so nothing downstream
 * ever has to ask a second reckoning for them.
 *
 * The Alignment Ledger's own record keeps its data (it is the
 * ledger's canonical study record); where a panel speaks that
 * record's Moon in words, it asks here, at the record's own
 * instant (forInstant), so the words are this reckoning's too.
 *
 * No engine, no reading: this module returns null rather than
 * fall back to a rival count. A panel that cannot read the one
 * reckoning says so honestly instead of printing another Moon.
 */
(() => {
  "use strict";

  const SYNODIC_MONTH = 29.530588853;
  const SOURCE = "computed-sky";
  const BASIS =
    "The Moon's computed place against the Sun's at the day's local midnight, " +
    "worked out on this device. Illumination within about a percent; " +
    "phase instants within about three hours.";

  function engine() {
    const e = globalThis.CodexSkyEngine;
    return e && typeof e.moonPhase === "function" ? e : null;
  }

  /* One reading, one shape, from any instant. */
  function forInstant(date) {
    const e = engine();
    if (!e || !(date instanceof Date) || Number.isNaN(date.getTime())) return null;
    let phase = null;
    try { phase = e.moonPhase(date); } catch { phase = null; }
    if (!phase || typeof phase.illumination !== "number") return null;
    const elongation = ((phase.elongation % 360) + 360) % 360;
    const cyclePosition = elongation / 360;
    return Object.freeze({
      name: phase.name,
      illumination: phase.illumination,
      illuminationPercent: Number((phase.illumination * 100).toFixed(1)),
      waxing: Boolean(phase.waxing),
      elongation,
      cyclePosition: Number(cyclePosition.toFixed(6)),
      ageDays: Number((cyclePosition * SYNODIC_MONTH).toFixed(6)),
      instant: date.toISOString(),
      source: SOURCE,
      basis: BASIS
    });
  }

  /* The wall-clock parts of an instant in an IANA timezone. */
  function wallParts(instant, timeZone) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
    const parts = {};
    for (const part of fmt.formatToParts(instant)) {
      if (part.type !== "literal") parts[part.type] = Number(part.value);
    }
    return parts;
  }

  /*
   * The instant of local midnight (00:00 wall time) on a civil
   * date in a timezone, found by walking the guess until the
   * wall clock agrees. On the rare day a timezone skips or
   * repeats midnight itself, the walk settles on the closest
   * instant whose wall date is the asked date.
   */
  function midnightInstant(civil, timeZone) {
    const zone = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const target = Date.UTC(civil.year, civil.month - 1, civil.day, 0, 0, 0);
    let guess = target;
    for (let i = 0; i < 4; i += 1) {
      const p = wallParts(new Date(guess), zone);
      const wallAsUTC = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
      const diff = target - wallAsUTC;
      if (diff === 0) break;
      guess += diff;
    }
    return new Date(guess);
  }

  function forCivil(civil, timeZone) {
    if (!civil || !Number.isInteger(civil.year) || !Number.isInteger(civil.month) || !Number.isInteger(civil.day)) {
      return null;
    }
    // No silent roll-over: a civil date that does not exist
    // (month 13, day 40) is no date at all.
    const probe = new Date(Date.UTC(civil.year, civil.month - 1, civil.day));
    if (
      probe.getUTCFullYear() !== civil.year ||
      probe.getUTCMonth() !== civil.month - 1 ||
      probe.getUTCDate() !== civil.day
    ) {
      return null;
    }
    return forInstant(midnightInstant(civil, timeZone));
  }

  function forDay(iso, timeZone) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return forCivil(
      { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) },
      timeZone
    );
  }

  globalThis.CodexLunarAuthority = Object.freeze({
    SYNODIC_MONTH,
    SOURCE,
    BASIS,
    forInstant,
    forCivil,
    forDay,
    midnightInstant
  });
})();
