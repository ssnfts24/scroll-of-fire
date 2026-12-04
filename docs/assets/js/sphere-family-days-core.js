"use strict";

/*
 * sphere-family-days-core.js — Family Days, the mouth.
 *
 * Sphere Evolution Programme, Stage 6 (Direction 10: family
 * days on the ring), built to the settled design in the
 * programme record as changed by the fail-proofing pass
 * Part II, section 1 (changes P2-1 to P2-5) and the shared
 * rules S1 to S4, which are law here:
 *
 *   P2-1, no unasked surfacing. Family days never trigger
 *   reminders, advance notices, badges, or announcements.
 *   They are visible on the ring, named in the opened day,
 *   and answered when asked. This core contains no wording
 *   that announces a family day outside an opened day or an
 *   answer, and its tests search for the banned shapes.
 *
 *   P2-2, the near-day line. Inside a day the keeper chose
 *   to open, within seven days before a family day, one
 *   plain line names the coming family day and its date.
 *   Only there. Never spoken unasked.
 *
 *   P2-3, travel honesty. Entries ride the Life Atlas
 *   day-record road. The add confirmation names where the
 *   entry is kept, in plain words.
 *
 *   P2-4, the settled rules. A Feb 29 entry is lit on
 *   Feb 28 in short years and named as kept on Feb 28, its
 *   true date still shown. Retired entries stop lighting
 *   and stop being named as standing, but stay readable:
 *   a past year's opened day still tells the truth about
 *   what stood then. A duplicate add (same name, same
 *   month and day, same kind) is refused with one plain
 *   sentence and the single standing entry kept.
 *
 *   P2-5, caps. At most 6 family entries stand on one day
 *   and at most 500 stand in the record. Past either, the
 *   keeper is told plainly, once, and offered their own
 *   next step. Nothing is dropped in silence (S2).
 *
 *   S3, damaged part, honest part. An entry whose kept
 *   fields cannot be read is never drawn, never placed on
 *   a guessed day, and is named only when the keeper asks
 *   whether their family days are all readable — by the
 *   name text that can be read, or as a name that cannot
 *   be read. Nothing else on any day is affected.
 *
 *   The age rule (fail-proofing 1.2): "turns N" is said
 *   only from a birth year the keeper actually gave as a
 *   full birth date. A month and day alone earns "birthday"
 *   with no age, ever.
 *
 * LIFE DAYS (Dec 3, 2026; Aaron, adopting Witness's
 * standing proposals: "As for your other ideas of
 * additions. Add all of them."). Family days are life
 * days, and this build completes them to that spec:
 *
 *   THE COUNT. Every life day keeps ONE count and its mark
 *   says which. By the civil date — the standing road, and
 *   what every entry kept before this build already means:
 *   an entry with no count field reads as civil, so nothing
 *   already kept changes its meaning. Families count
 *   birthdays by the civil date; Hadley's birthday is
 *   December 2 in every year, whatever the Pattern year
 *   does. Or by the Pattern year: a Moon and a day of the
 *   Moon, standing on that Pattern day in every Pattern
 *   year — for days that are counted in Pattern years. The
 *   years a day has stood count in the count it keeps: a
 *   Pattern-kept birthday turns in Pattern years.
 *
 *   THE THIRD KIND. Beside birthday and anniversary, a day
 *   the family counts (kind "counted"): its own name, no
 *   person's, named as what it is.
 *
 *   THE OTHER-YEARS LINE. A life day's telling names its
 *   line to the same day in other years — the one
 *   instrument's same-day corridor, which the layered
 *   years draw for the selected day; the telling states
 *   that the line runs, and the count it runs by.
 *
 * This core is pure: no storage, no DOM, no network, no
 * writes. It converts no instant into a day: the civil
 * dates it works with are the keeper's own named dates and
 * the opened day's published civil date, and its Pattern
 * mapping is string-and-anchor arithmetic on those dates
 * (every Pattern year re-anchors on April 17 of its civil
 * year; the leap day stands outside the count), pinned by
 * fixtures. The browser layer (sphere-family-days.js)
 * reads and writes the record through the repository.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SphereFamilyDaysCore = api;
})(typeof window !== "undefined" ? window : null, function () {

  const CAP_PER_DAY = 6;
  const CAP_STANDING = 500;
  const NEAR_DAYS = 7;

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const MONTH_LOOKUP = {};
  MONTH_NAMES.forEach((name, i) => { MONTH_LOOKUP[name.toLowerCase()] = i + 1; });
  const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  /* ── civil dates: string work and UTC arithmetic only ── */

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  }
  function daysInMonth(y, m) {
    if (m === 2) return isLeapYear(y) ? 29 : 28;
    return MONTH_DAYS[m - 1];
  }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function isoOf(y, m, d) { return y + "-" + pad2(m) + "-" + pad2(d); }

  /* A strict civil date: real month, real day for that
   * month in that year (Feb 29 only in a leap year). */
  function parseIso(iso) {
    if (typeof iso !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
    return { year: y, month: mo, day: d };
  }

  function dayNumber(iso) {
    const p = parseIso(iso);
    if (!p) return null;
    return Math.round(Date.UTC(p.year, p.month - 1, p.day) / 86400000);
  }
  function isoFromDayNumber(n) {
    const d = new Date(n * 86400000);
    return isoOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }
  /* Whole days from one civil date to another (b - a). */
  function daysBetween(aIso, bIso) {
    const a = dayNumber(aIso), b = dayNumber(bIso);
    if (a == null || b == null) return null;
    return b - a;
  }

  function civilWords(iso) {
    const p = parseIso(iso);
    if (!p) return null;
    return MONTH_NAMES[p.month - 1] + " " + p.day + ", " + p.year;
  }
  function monthDayWords(month, day) {
    if (!MONTH_NAMES[month - 1] || !day) return null;
    return MONTH_NAMES[month - 1] + " " + day;
  }

  /* ── entries ─────────────────────────────────────────── */

  function cleanName(value) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  }
  function cleanKind(value) {
    const k = typeof value === "string" ? value.trim().toLowerCase() : "";
    return k === "birthday" || k === "anniversary" || k === "counted" ? k : null;
  }
  function cleanCount(value) {
    return value === "pattern" ? "pattern" : "civil";
  }
  function cleanInt(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  /*
   * One family entry, normalized from its Life Atlas
   * record. The payload is the truth, in the count the
   * entry keeps:
   *   civil   — month/day (and a year, when given). A
   *             Feb 29 month/day is valid as kept (the
   *             leap rule places it year by year); a year,
   *             when given, must make the date real.
   *   pattern — moon/moonDay (and patternYear, the first
   *             Pattern year it was kept in, when given).
   * A record whose name, kind, or kept anchor cannot be
   * read is damaged — kept in the model as damaged (S3),
   * never drawn, never guessed at. An entry with no count
   * field reads as civil: nothing already kept changes
   * its meaning.
   */
  function entryFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    if (record.subtype !== "family-day") return null;
    const payload = record.payload || {};
    const nameText = typeof payload.name === "string" ? payload.name : null;
    const name = cleanName(payload.name);
    const kind = cleanKind(payload.kind);
    const count = cleanCount(payload.count);
    const retired = payload.retired === true;
    let damaged = false;
    if (!name || !kind) damaged = true;
    if (count === "pattern") {
      const moon = cleanInt(payload.moon);
      const moonDay = cleanInt(payload.moonDay);
      const patternYear = payload.patternYear == null ? null : cleanInt(payload.patternYear);
      if (moon == null || moon < 1 || moon > 13) damaged = true;
      if (moonDay == null || moonDay < 1 || moonDay > 28) damaged = true;
      if (payload.patternYear != null && patternYear == null) damaged = true;
      return {
        id: typeof record.id === "string" && record.id ? record.id : null,
        name: damaged ? (name || null) : name,
        nameText: nameText,
        kind: damaged ? (kind || null) : kind,
        count: "pattern",
        month: null,
        day: null,
        year: null,
        moon: damaged ? null : moon,
        moonDay: damaged ? null : moonDay,
        patternYear: damaged ? null : patternYear,
        retired,
        damaged
      };
    }
    const month = cleanInt(payload.month);
    const day = cleanInt(payload.day);
    let year = payload.year == null ? null : cleanInt(payload.year);
    if (month == null || day == null) damaged = true;
    if (month != null && (month < 1 || month > 12)) damaged = true;
    if (!damaged && day != null) {
      const maxDay = month === 2 ? 29 : MONTH_DAYS[month - 1];
      if (day < 1 || day > maxDay) damaged = true;
    }
    if (!damaged && year != null && day != null && month != null) {
      if (day > daysInMonth(year, month)) damaged = true;
    }
    if (payload.year != null && year == null) damaged = true;
    return {
      id: typeof record.id === "string" && record.id ? record.id : null,
      name: damaged ? (name || null) : name,
      nameText: nameText,
      kind: damaged ? (kind || null) : kind,
      count: "civil",
      month: damaged ? null : month,
      day: damaged ? null : day,
      year: damaged ? null : year,
      moon: null,
      moonDay: null,
      patternYear: null,
      retired,
      damaged
    };
  }

  function isFamilyRecord(record) {
    return !!record && typeof record === "object" && record.subtype === "family-day";
  }

  /* The entry's occurrence in one civil year: the civil
   * date it stands on that year. Feb 29 in a short year is
   * kept on Feb 28 and says so. A Pattern-kept entry has no
   * civil occurrence — its occurrence is per Pattern year
   * (patternOccurrence below), and this returns null for it
   * rather than guessing a civil date. */
  function occurrenceInYear(entry, civilYear) {
    if (!entry || entry.damaged || entry.month == null) return null;
    if (entry.count === "pattern") return null;
    if (entry.month === 2 && entry.day === 29 && !isLeapYear(civilYear)) {
      return { civilDate: isoOf(civilYear, 2, 28), keptOnFeb28: true, trueDate: "February 29" };
    }
    return { civilDate: isoOf(civilYear, entry.month, entry.day), keptOnFeb28: false, trueDate: null };
  }

  /* The Pattern day a Pattern-kept entry stands on, in
   * every Pattern year: (moon - 1) * 28 + moonDay. */
  function patternDayOfEntry(entry) {
    if (!entry || entry.count !== "pattern" || entry.moon == null || entry.moonDay == null) return null;
    return (entry.moon - 1) * 28 + entry.moonDay;
  }

  /* A Pattern-kept entry's occurrence in one Pattern year:
   * its Pattern day, and the civil date the anchor gives
   * that day in that year (for naming, never for deciding). */
  function patternOccurrence(entry, patternYear) {
    const patternDay = patternDayOfEntry(entry);
    if (patternDay == null || !Number.isInteger(patternYear)) return null;
    return { patternDay, civilDate: civilDateForPatternDay(patternYear, patternDay) };
  }

  /* ── the Pattern mapping (anchor arithmetic) ─────────── */

  /*
   * Where a civil date falls in a Pattern year. Every
   * Pattern year re-anchors on April 17 of its civil year
   * and its counted days run 1 to 364; the span's Feb 29
   * stands outside the count (the Deep Time Day) and the
   * closing April 16 is the Day Out of Time. Returns
   * { kind: "counted", patternDay } | { kind: "deep" } |
   * { kind: "oot" } | null (outside the year's span).
   * Pinned by fixtures, including the leap span of Pattern
   * Year 2027: Feb 28 2028 = PD 318, Feb 29 = deep,
   * Mar 1 2028 = PD 319, Apr 15 2028 = PD 364.
   */
  function placeInPatternYear(patternYear, civilIso) {
    const p = parseIso(civilIso);
    if (!p || !Number.isInteger(patternYear)) return null;
    const anchor = dayNumber(isoOf(patternYear, 4, 17));
    const n = dayNumber(civilIso);
    if (anchor == null || n == null) return null;
    if (civilIso === isoOf(patternYear + 1, 4, 16)) return { kind: "oot" };
    if (p.month === 2 && p.day === 29 && p.year === patternYear + 1) return { kind: "deep" };
    let diff = n - anchor;
    if (diff < 0) return null;
    /* The leap day inside this span stands outside the
     * count: a date past it counts one less. */
    if (isLeapYear(patternYear + 1)) {
      const leapDay = dayNumber(isoOf(patternYear + 1, 2, 29));
      if (leapDay != null && n > leapDay) diff -= 1;
    }
    const patternDay = diff + 1;
    if (patternDay < 1 || patternDay > 364) return null;
    return { kind: "counted", patternDay };
  }

  /* The civil date of a counted Pattern day (the inverse,
   * with the same leap skip). */
  function civilDateForPatternDay(patternYear, patternDay) {
    if (!Number.isInteger(patternYear) || !Number.isInteger(patternDay)) return null;
    if (patternDay < 1 || patternDay > 364) return null;
    let n = dayNumber(isoOf(patternYear, 4, 17)) + (patternDay - 1);
    if (isLeapYear(patternYear + 1)) {
      const leapDay = dayNumber(isoOf(patternYear + 1, 2, 29));
      if (leapDay != null && n >= leapDay) n += 1;
    }
    return isoFromDayNumber(n);
  }

  /* ── the year's family map ───────────────────────────── */

  /*
   * buildYearMap(entries, patternYear) — what stands where
   * in one faced year:
   *   lights: Map patternDay -> [entries]  (counted days;
   *     one light per day in the drawing, all entries named
   *     in the opened place)
   *   unnumbered: [{ entry, place: "oot"|"deep", civilDate }]
   * Retired and damaged entries never stand.
   */
  function buildYearMap(entries, patternYear) {
    const lights = new Map();
    const unnumbered = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!entry || entry.damaged || entry.retired) continue;
      /* A Pattern-kept entry stands on its own Pattern day
       * in every Pattern year, by its own anchor — no civil
       * occurrence is consulted. */
      if (entry.count === "pattern") {
        const pd = patternDayOfEntry(entry);
        if (pd == null) continue;
        if (!lights.has(pd)) lights.set(pd, []);
        lights.get(pd).push(entry);
        continue;
      }
      /* The occurrence that falls inside this Pattern
       * year's span: its month/day in the anchor year or
       * the year after, whichever the span holds. */
      let placed = null;
      for (const civilYear of [patternYear, patternYear + 1]) {
        const occ = occurrenceInYear(entry, civilYear);
        if (!occ) continue;
        const place = placeInPatternYear(patternYear, occ.civilDate);
        if (place) { placed = { occ, place }; break; }
      }
      if (!placed) continue;
      if (placed.place.kind === "counted") {
        const key = placed.place.patternDay;
        if (!lights.has(key)) lights.set(key, []);
        lights.get(key).push(entry);
      } else {
        unnumbered.push({ entry, place: placed.place.kind, civilDate: placed.occ.civilDate, keptOnFeb28: placed.occ.keptOnFeb28 });
      }
    }
    return { lights, unnumbered };
  }

  /* ── naming an entry on its day ──────────────────────── */

  /* "[Name]'s birthday" / "[Names]' anniversary" / a
   * counted day under its own name, with the age or the
   * years only from a year the keeper gave — counted in
   * the count the entry keeps: occurrenceYear is a civil
   * year for a civil entry and a Pattern year for a
   * Pattern entry, and the base year is the entry's own
   * (year for civil, patternYear for Pattern). */
  function dayName(entry, occurrenceYear) {
    if (!entry) return "";
    const baseYear = entry.count === "pattern" ? entry.patternYear : entry.year;
    const years = baseYear != null && occurrenceYear != null && occurrenceYear > baseYear
      ? occurrenceYear - baseYear : null;
    if (entry.kind === "counted") {
      let line = entry.name + " — a day the family counts";
      if (years != null) line += " — " + years + (years === 1 ? " year" : " years");
      return line + ".";
    }
    if (entry.kind === "birthday") {
      let line = entry.name + "'s birthday";
      if (years != null) line += " — turns " + years;
      return line + ".";
    }
    let line = entry.name + "'s anniversary";
    if (years != null) line += " — " + years + (years === 1 ? " year" : " years");
    return line + ".";
  }

  /* The lines for the opened day itself: whose day it is,
   * the Feb 28 keeping named, the unnumbered place named.
   * `day` is the answering layer's descriptor
   * { civilDate, patternYear, patternDay, isDayOutOfTime }.
   * Retired entries are named in no opened day as standing
   * (fail-proofing 1.1: they stop being named as standing);
   * their records stand whole in the repository, where the
   * day panel reads what stood, and the list answer names
   * them as retired. */
  /* The count sentence every life day's telling carries:
   * which count the mark keeps, and its line to the same
   * day in other years — the one instrument's same-day
   * corridor, drawn by the layered years for the selected
   * day. The mark is never ambiguous about its count. */
  function countLineFor(entry) {
    if (!entry) return "";
    if (entry.count === "pattern") {
      return "Kept by the Pattern year: Moon " + entry.moon + ", Day " + entry.moonDay +
        ", every Pattern year. A line runs from this day to the same day in other years.";
    }
    return "Kept by the civil date: " + (monthDayWords(entry.month, entry.day) || "") +
      ", every year. A line runs from this day to the same day in other years.";
  }

  function linesForOpenedDay(entries, day) {
    if (!day || !day.civilDate) return [];
    const lines = [];
    const here = parseIso(day.civilDate);
    if (!here) return [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!entry || entry.damaged || entry.retired) continue;
      if (entry.count === "pattern") {
        if (day.patternYear == null || day.patternDay == null) continue;
        if (patternDayOfEntry(entry) !== day.patternDay) continue;
        lines.push(dayName(entry, day.patternYear) + " " + countLineFor(entry));
        continue;
      }
      const occ = occurrenceInYear(entry, here.year);
      if (!occ || occ.civilDate !== day.civilDate) continue;
      let line = dayName(entry, here.year);
      if (occ.keptOnFeb28) {
        line += " Kept on February 28 this year; the true date is February 29.";
      }
      const place = placeInPatternYear(day.patternYear, day.civilDate);
      if (place && place.kind === "oot") line += " It stands on the Day Out of Time, outside the count.";
      if (place && place.kind === "deep") line += " It stands on the Deep Time Day, outside the count.";
      line += " " + countLineFor(entry);
      lines.push(line);
    }
    return lines;
  }

  /* P2-2: the near-day line, inside the opened day only.
   * One line per family day standing 1..7 days ahead of
   * the opened day, by civil date. */
  function nearLines(entries, day) {
    if (!day || !day.civilDate) return [];
    const lines = [];
    const seen = new Set();
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!entry || entry.damaged || entry.retired) continue;
      if (entry.count === "pattern") {
        /* By Pattern days within the year, and across its
         * seam into the next Pattern year, the same seven
         * days — counted in the entry's own count. */
        if (day.patternYear == null || day.patternDay == null) continue;
        const pd = patternDayOfEntry(entry);
        let ahead = pd - day.patternDay;
        let occYear = day.patternYear;
        if (ahead < 1) { ahead = pd + 364 - day.patternDay; occYear = day.patternYear + 1; }
        if (ahead >= 1 && ahead <= NEAR_DAYS && !seen.has(entry.id || entry.name)) {
          seen.add(entry.id || entry.name);
          const civil = civilDateForPatternDay(occYear, pd);
          lines.push(dayName(entry, occYear).replace(/\.$/, "")
            + " is on " + (civilWords(civil) || civil)
            + ", " + ahead + (ahead === 1 ? " day" : " days") + " from this day.");
        }
        continue;
      }
      for (const civilYear of [Number(day.civilDate.slice(0, 4)), Number(day.civilDate.slice(0, 4)) + 1]) {
        const occ = occurrenceInYear(entry, civilYear);
        if (!occ) continue;
        const ahead = daysBetween(day.civilDate, occ.civilDate);
        if (ahead != null && ahead >= 1 && ahead <= NEAR_DAYS && !seen.has(entry.id || entry.name)) {
          seen.add(entry.id || entry.name);
          let line = dayName(entry, civilYear).replace(/\.$/, "")
            + " is on " + (civilWords(occ.civilDate) || occ.civilDate)
            + ", " + ahead + (ahead === 1 ? " day" : " days") + " from this day.";
          if (occ.keptOnFeb28) line += " Kept on February 28 this year; the true date is February 29.";
          lines.push(line);
        }
      }
    }
    return lines;
  }

  /* ── caps and duplicates (P2-4, P2-5) ────────────────── */

  function standingEntries(entries) {
    return (Array.isArray(entries) ? entries : []).filter((e) => e && !e.damaged && !e.retired);
  }
  /* Duplicates and the per-day cap read per count: a
   * civil December 2 and a Pattern Moon 9 Day 6 can share
   * a civil date in one year and still be two different
   * life days, kept by two different counts — neither is
   * the other's duplicate, and each day's cap counts the
   * entries standing on it in their own count. */
  function findDuplicate(entries, candidate) {
    const name = cleanName(candidate.name).toLowerCase();
    const count = cleanCount(candidate.count);
    return standingEntries(entries).find((e) =>
      cleanName(e.name).toLowerCase() === name && e.kind === candidate.kind &&
      e.count === count &&
      (count === "pattern"
        ? e.moon === candidate.moon && e.moonDay === candidate.moonDay
        : e.month === candidate.month && e.day === candidate.day)) || null;
  }
  function dayCount(entries, month, day) {
    return standingEntries(entries).filter((e) => e.count !== "pattern" && e.month === month && e.day === day).length;
  }
  function dayCountFor(entries, candidate) {
    if (candidate && cleanCount(candidate.count) === "pattern") {
      return standingEntries(entries).filter((e) =>
        e.count === "pattern" && e.moon === candidate.moon && e.moonDay === candidate.moonDay).length;
    }
    return dayCount(entries, candidate ? candidate.month : null, candidate ? candidate.day : null);
  }
  function findByName(entries, name, opts) {
    const want = cleanName(name).toLowerCase();
    if (!want) return [];
    return (Array.isArray(entries) ? entries : []).filter((e) =>
      e && !e.damaged && cleanName(e.name).toLowerCase() === want &&
      (!opts || !opts.standingOnly || !e.retired));
  }

  /* ── the askings and the acts (fail-proofing 1.1) ────── */

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?!.]+$/, "");
  }

  /* A date the keeper named, in the shapes the askings
   * use: "December 2, 2016", "December 2", "2016-12-02",
   * "February 29, 2020", "February 29". Returns
   * { month, day, year|null } or null. A full date that
   * does not exist (February 29, 2025) is refused. */
  function parseNamedDate(text) {
    const t = String(text || "").trim().replace(/,+$/, "");
    let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (m) {
      const p = parseIso(m[1] + "-" + m[2] + "-" + m[3]);
      return p ? { month: p.month, day: p.day, year: p.year } : null;
    }
    m = /^([a-z]+) (\d{1,2})(?:,? (\d{4}))?$/.exec(t.toLowerCase());
    if (m && MONTH_LOOKUP[m[1]]) {
      const month = MONTH_LOOKUP[m[1]];
      const day = Number(m[2]);
      const year = m[3] ? Number(m[3]) : null;
      const maxDay = month === 2 ? 29 : MONTH_DAYS[month - 1];
      if (day < 1 || day > maxDay) return null;
      if (year != null && day > daysInMonth(year, month)) return null;
      return { month, day, year };
    }
    return null;
  }

  /* A Pattern date the keeper named: "Moon 9 Day 7" or
   * "Moon 9, Day 7". Returns { moon, moonDay } or null.
   * A Moon past 13 or a day past 28 does not exist in the
   * count and is refused, never rounded. */
  function parsePatternDate(text) {
    const m = /^moon (\d{1,2}),? day (\d{1,2})$/i.exec(String(text || "").trim());
    if (!m) return null;
    const moon = Number(m[1]);
    const moonDay = Number(m[2]);
    if (moon < 1 || moon > 13 || moonDay < 1 || moonDay > 28) return null;
    return { moon, moonDay };
  }

  /*
   * parseActing(text) — the keeping sentences, or null.
   *   { act: "add", name, dateText, kindWord }
   *   { act: "change-date", name, dateText }
   *   { act: "rename", from, to }
   *   { act: "retire", name }
   *   { act: "restore", name }
   * The parse only claims the sentence; the layer checks
   * the pieces and asks once when a piece is missing —
   * ambiguity never writes.
   */
  function parseActing(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    /* Structure is matched case-insensitively on the raw
     * sentence, so the keeper's names keep their own
     * letters — the record keeps what was actually said. */
    const body0 = raw.replace(/[?!.]+$/, "");
    let m;

    m = /^add a family day[:\s]+([\s\S]+)$/i.exec(body0);
    if (m) {
      let body = m[1];
      /* The count hint, when the keeper names it: "by the
       * pattern year" / "by the civil date". A phrase of
       * the sentence, never part of the name. It rides the
       * parse only when it stands in the sentence. */
      let countHint = null;
      const hintMatch = /\bby the (pattern year|civil date)\b/i.exec(body);
      if (hintMatch) {
        countHint = hintMatch[1].toLowerCase().indexOf("pattern") === 0 ? "pattern" : "civil";
        body = body.replace(hintMatch[0], " ");
      }
      /* The kind phrase, wherever it stands as its own
       * comma piece or trailing words. "counted day" is
       * tried before "counted" so the phrase is read and
       * removed whole; its kind word is "counted". */
      let kindWord = null;
      let kindPhrase = null;
      const kindMatch = /(?:^|,\s*)(birthday|anniversary|counted day|counted)\s*$/i.exec(body) ||
        /(?:^|,\s*)(birthday|anniversary|counted day|counted)(?:\s|,|$)/i.exec(body);
      if (kindMatch) {
        kindPhrase = kindMatch[1].toLowerCase();
        kindWord = kindPhrase === "counted day" ? "counted" : kindPhrase;
      }
      /* The date, in any of the named shapes. A Pattern
       * date ("Moon 9 Day 7") is tried first: its "Day 7"
       * tail would otherwise be misread as a civil shape. */
      let dateText = null;
      const patternDateMatch = /\bmoon \d{1,2},? day \d{1,2}\b/i.exec(body);
      const dateMatch = patternDateMatch || /(\d{4}-\d{2}-\d{2})|([a-z]+ \d{1,2}(?:,? \d{4})?)/i.exec(body);
      if (dateMatch) dateText = dateMatch[0];
      let name = body;
      if (dateText) name = name.replace(dateText, " ");
      if (kindPhrase) name = name.replace(new RegExp("(?:^|,\\s*)" + kindPhrase.replace(/ /g, "\\s+") + "(?:\\s|,|$)", "i"), " ");
      name = name.replace(/,+/g, " ").replace(/\s+/g, " ").trim();
      const parsedAdd = { act: "add", name: name || null, dateText, kindWord };
      if (countHint) parsedAdd.countHint = countHint;
      return parsedAdd;
    }

    m = /^change (.+?)'s family day to ([\s\S]+)$/i.exec(body0);
    if (m) return { act: "change-date", name: m[1].trim(), dateText: m[2].trim() };

    m = /^rename (.+?) to ([\s\S]+?) on their family day$/i.exec(body0);
    if (m) return { act: "rename", from: m[1].trim(), to: m[2].trim() };
    m = /^rename (.+?)'s family day to ([\s\S]+)$/i.exec(body0);
    if (m) return { act: "rename", from: m[1].trim(), to: m[2].trim() };

    m = /^retire (.+?)'s family day$/i.exec(body0);
    if (m) return { act: "retire", name: m[1].trim() };

    m = /^bring back (.+?)'s family day$/i.exec(body0);
    if (m) return { act: "restore", name: m[1].trim() };

    return null;
  }

  /*
   * parseAsking(text) — the questions, or null.
   *   { kind: "whose-day" }   — whose family day is on this day?
   *   { kind: "moon-list" }   — what family days are in this Moon?
   *   { kind: "list" }        — what family days have I set?
   *   { kind: "readable" }    — are my family days all readable?
   */
  function parseAsking(text) {
    const norm = normalize(text);
    if (!norm) return null;
    if (norm === "whose family day is on this day" || norm === "whose family day is today" ||
        norm === "whose day is this" || norm === "is this a family day") {
      return { kind: "whose-day" };
    }
    if (norm === "what family days are in this moon" || norm === "what family days are in this Moon".toLowerCase()) {
      return { kind: "moon-list" };
    }
    if (norm === "what family days have i set" || norm === "list my family days" ||
        norm === "what family days are there" || norm === "show me my family days") {
      return { kind: "list" };
    }
    if (norm === "are my family days all readable" || norm === "are all my family days readable") {
      return { kind: "readable" };
    }
    return null;
  }

  /* ── the answers ─────────────────────────────────────── */

  function entryListLine(entry) {
    if (entry.count === "pattern") {
      let when = "Moon " + entry.moon + ", Day " + entry.moonDay;
      if (entry.patternYear != null) {
        const civil = civilDateForPatternDay(entry.patternYear, patternDayOfEntry(entry));
        if (civil) when += " (" + (civilWords(civil) || civil) + ")";
      }
      return entry.name + " — " + entry.kind + ", " + when + " — kept by the Pattern year" + (entry.retired ? " (retired)" : "") + ".";
    }
    const when = entry.year != null
      ? (civilWords(isoOf(entry.year, entry.month, entry.day)) || monthDayWords(entry.month, entry.day))
      : monthDayWords(entry.month, entry.day);
    return entry.name + " — " + entry.kind + ", " + when + " — kept by the civil date" + (entry.retired ? " (retired)" : "") + ".";
  }

  function answerAsking(parsed, input) {
    const entries = Array.isArray(input.entries) ? input.entries : [];
    const read = input.read || "ok";
    const day = input.day || null;
    if (read === "failed") {
      return { state: "unreadable", lines: ["Your family days could not be read on this device. I am not saying none are kept."] };
    }
    const partialLine = read === "partial"
      ? "Part of your family days could not be read on this device. Nothing was changed."
      : null;

    switch (parsed.kind) {
      case "whose-day": {
        if (!day) return { state: "ask", lines: ["Open a day, and I will tell you whose family day stands on it."] };
        const lines = linesForOpenedDay(entries, day);
        if (!lines.length) lines.push("No family day stands on this day in your record.");
        if (partialLine) lines.push(partialLine);
        return { state: lines.length && lines[0].indexOf("No family day") !== 0 ? "ok" : "empty", lines };
      }
      case "moon-list": {
        if (!day || day.patternYear == null || day.moon == null) {
          return { state: "ask", lines: ["Open a day in a Moon, and I will name its family days."] };
        }
        const map = buildYearMap(entries, day.patternYear);
        const first = (day.moon - 1) * 28 + 1;
        const lines = [];
        const named = new Set();
        for (let pd = first; pd < first + 28; pd++) {
          const here = map.lights.get(pd) || [];
          for (const entry of here) {
            if (named.has(entry.id || entry.name)) continue;
            named.add(entry.id || entry.name);
            const civil = civilDateForPatternDay(day.patternYear, pd);
            const occYear = civil ? Number(civil.slice(0, 4)) : day.patternYear;
            /* A Pattern-kept entry's years count in Pattern
             * years; a civil entry's in civil years. */
            const nameYear = entry.count === "pattern" ? day.patternYear : occYear;
            lines.push(dayName(entry, nameYear).replace(/\.$/, "") + " — " + (civilWords(civil) || civil) + ".");
          }
        }
        if (!lines.length) lines.unshift("No family days stand in this Moon in your record.");
        else lines.unshift("Family days in Moon " + day.moon + ":");
        if (partialLine) lines.push(partialLine);
        return { state: named.size ? "ok" : "empty", lines };
      }
      case "list": {
        const all = entries.filter((e) => e && !e.damaged);
        if (!all.length) {
          const lines = ["No family days are kept in your record yet. Tell me “add a family day”, with a name, a date, and what kind of day it is — a birthday, an anniversary, or a day your family counts — and I will keep it. The date can be a civil date, or a Moon and day kept by the Pattern year."];
          if (partialLine) lines.push(partialLine);
          return { state: "empty", lines };
        }
        /* Civil entries sort by their month and day;
         * Pattern entries after them, by their Moon and
         * day — each in its own count's order. */
        const sortKey = (e) => e.count === "pattern"
          ? [1, e.moon || 0, e.moonDay || 0]
          : [0, e.month || 0, e.day || 0];
        const sorted = all.slice().sort((a, b) => {
          const ka = sortKey(a), kb = sortKey(b);
          return (ka[0] - kb[0]) || (ka[1] - kb[1]) || (ka[2] - kb[2]) || a.name.localeCompare(b.name);
        });
        const lines = ["Your family days:"].concat(sorted.map(entryListLine));
        if (partialLine) lines.push(partialLine);
        return { state: "ok", lines };
      }
      case "readable": {
        const damaged = entries.filter((e) => e && e.damaged);
        if (!damaged.length && read === "ok") {
          return { state: "ok", lines: ["Every family day in your record can be read whole."] };
        }
        const lines = [];
        for (const e of damaged) {
          lines.push(e.nameText
            ? "One entry, kept under the name “" + e.nameText + "”, cannot be read whole. It is not drawn, and no day was guessed for it."
            : "One entry cannot be read at all, not even its name. It is not drawn, and no day was guessed for it.");
        }
        if (!lines.length && partialLine) lines.push(partialLine);
        if (!lines.length) lines.push("Every family day in your record can be read whole.");
        return { state: "partial", lines };
      }
      default:
        return { state: "ask", lines: [] };
    }
  }

  /* The add confirmation and its refusals, worded once
   * here so the layer and the tests share them. */
  const LINES = {
    addUnclear:
      "I need three things to keep a family day: the name, the date, and what kind of day it is — a birthday, an anniversary, or a day your family counts. " +
      "Say it like: add a family day: Hadley, December 2, 2016, birthday. A day can also be kept by the Pattern year: add a family day: Luor, Moon 9 Day 7, birthday. Nothing was kept.",
    patternUncounted:
      "That day stands outside the count of the Pattern year, so it cannot be kept by the Pattern year. Nothing was kept.",
    duplicate:
      "That family day already stands in your record, so I kept the one that stands and added nothing.",
    dayFull:
      "That day already carries six family days, the most one day holds. Nothing was added. " +
      "If one of them should not stand, tell me to retire it, and then tell me the new one again.",
    recordFull:
      "Your record already holds five hundred standing family days, the most it holds. Nothing was added.",
    keptWhere:
      "It is kept with your day records on this device.",
    notFound:
      "I could not find that family day in your record. Nothing was changed.",
    ambiguous:
      "More than one family day stands under that name. Tell me which one, by its date, and I will do it. Nothing was changed.",
    noRoad:
      "The day record store is not standing just now, so nothing was kept. Try me again in a moment."
  };

  function addConfirmation(entry) {
    const label = entry.kind === "counted"
      ? entry.name + ", a day the family counts"
      : entry.name + "'s " + entry.kind;
    if (entry.count === "pattern") {
      return "Kept: " + label + ", Moon " + entry.moon + ", Day " + entry.moonDay +
        " — kept by the Pattern year. " + LINES.keptWhere;
    }
    const when = entry.year != null
      ? (civilWords(isoOf(entry.year, entry.month, entry.day)) || "")
      : monthDayWords(entry.month, entry.day);
    return "Kept: " + label + ", " + when + " — kept by the civil date. " + LINES.keptWhere;
  }

  return {
    CAP_PER_DAY,
    CAP_STANDING,
    NEAR_DAYS,
    MONTH_NAMES,
    isLeapYear,
    daysInMonth,
    parseIso,
    isoOf,
    daysBetween,
    civilWords,
    monthDayWords,
    entryFromRecord,
    isFamilyRecord,
    occurrenceInYear,
    patternDayOfEntry,
    patternOccurrence,
    placeInPatternYear,
    civilDateForPatternDay,
    buildYearMap,
    dayName,
    countLineFor,
    linesForOpenedDay,
    nearLines,
    standingEntries,
    findDuplicate,
    dayCount,
    dayCountFor,
    findByName,
    parseNamedDate,
    parsePatternDate,
    parseActing,
    parseAsking,
    answerAsking,
    entryListLine,
    addConfirmation,
    LINES
  };
});
