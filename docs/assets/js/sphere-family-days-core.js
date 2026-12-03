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
    return k === "birthday" || k === "anniversary" ? k : null;
  }
  function cleanInt(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  /*
   * One family entry, normalized from its Life Atlas
   * record. The payload's month/day is the truth; a record
   * whose name, kind, or month/day cannot be read is
   * damaged — kept in the model as damaged (S3), never
   * drawn, never guessed at. A Feb 29 month/day is valid
   * as kept (the leap rule places it year by year); a
   * year, when given, must make the date real.
   */
  function entryFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    if (record.subtype !== "family-day") return null;
    const payload = record.payload || {};
    const nameText = typeof payload.name === "string" ? payload.name : null;
    const name = cleanName(payload.name);
    const kind = cleanKind(payload.kind);
    const month = cleanInt(payload.month);
    const day = cleanInt(payload.day);
    let year = payload.year == null ? null : cleanInt(payload.year);
    let damaged = false;
    if (!name || !kind || month == null || day == null) damaged = true;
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
      month: damaged ? null : month,
      day: damaged ? null : day,
      year: damaged ? null : year,
      retired: payload.retired === true,
      damaged
    };
  }

  function isFamilyRecord(record) {
    return !!record && typeof record === "object" && record.subtype === "family-day";
  }

  /* The entry's occurrence in one civil year: the civil
   * date it stands on that year. Feb 29 in a short year is
   * kept on Feb 28 and says so. */
  function occurrenceInYear(entry, civilYear) {
    if (!entry || entry.damaged || entry.month == null) return null;
    if (entry.month === 2 && entry.day === 29 && !isLeapYear(civilYear)) {
      return { civilDate: isoOf(civilYear, 2, 28), keptOnFeb28: true, trueDate: "February 29" };
    }
    return { civilDate: isoOf(civilYear, entry.month, entry.day), keptOnFeb28: false, trueDate: null };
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

  /* "[Name]'s birthday" / "[Names]' anniversary", with the
   * age or the years only from a year the keeper gave. */
  function dayName(entry, occurrenceYear) {
    if (!entry) return "";
    if (entry.kind === "birthday") {
      let line = entry.name + "'s birthday";
      if (entry.year != null && occurrenceYear != null && occurrenceYear > entry.year) {
        line += " — turns " + (occurrenceYear - entry.year);
      }
      return line + ".";
    }
    let line = entry.name + "'s anniversary";
    if (entry.year != null && occurrenceYear != null && occurrenceYear > entry.year) {
      const years = occurrenceYear - entry.year;
      line += " — " + years + (years === 1 ? " year" : " years");
    }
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
  function linesForOpenedDay(entries, day) {
    if (!day || !day.civilDate) return [];
    const lines = [];
    const here = parseIso(day.civilDate);
    if (!here) return [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!entry || entry.damaged || entry.retired) continue;
      const occ = occurrenceInYear(entry, here.year);
      if (!occ || occ.civilDate !== day.civilDate) continue;
      let line = dayName(entry, here.year);
      if (occ.keptOnFeb28) {
        line += " Kept on February 28 this year; the true date is February 29.";
      }
      const place = placeInPatternYear(day.patternYear, day.civilDate);
      if (place && place.kind === "oot") line += " It stands on the Day Out of Time, outside the count.";
      if (place && place.kind === "deep") line += " It stands on the Deep Time Day, outside the count.";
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
  function findDuplicate(entries, candidate) {
    const name = cleanName(candidate.name).toLowerCase();
    return standingEntries(entries).find((e) =>
      cleanName(e.name).toLowerCase() === name &&
      e.month === candidate.month && e.day === candidate.day && e.kind === candidate.kind) || null;
  }
  function dayCount(entries, month, day) {
    return standingEntries(entries).filter((e) => e.month === month && e.day === day).length;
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
      const body = m[1];
      /* The kind word, wherever it stands as its own
       * comma piece or trailing word. */
      let kindWord = null;
      const kindMatch = /(?:^|,\s*)(birthday|anniversary)\s*$/i.exec(body) ||
        /(?:^|,\s*)(birthday|anniversary)(?:\s|,|$)/i.exec(body);
      if (kindMatch) kindWord = kindMatch[1].toLowerCase();
      /* The date, in any of the named shapes. */
      let dateText = null;
      const dateMatch = /(\d{4}-\d{2}-\d{2})|([a-z]+ \d{1,2}(?:,? \d{4})?)/i.exec(body);
      if (dateMatch) dateText = dateMatch[0];
      let name = body;
      if (dateText) name = name.replace(dateText, " ");
      if (kindWord) name = name.replace(new RegExp("(?:^|,\\s*)" + kindWord + "(?:\\s|,|$)", "i"), " ");
      name = name.replace(/,+/g, " ").replace(/\s+/g, " ").trim();
      return { act: "add", name: name || null, dateText, kindWord };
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
    const when = entry.year != null
      ? (civilWords(isoOf(entry.year, entry.month, entry.day)) || monthDayWords(entry.month, entry.day))
      : monthDayWords(entry.month, entry.day);
    return entry.name + " — " + entry.kind + ", " + when + (entry.retired ? " (retired)" : "") + ".";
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
            lines.push(dayName(entry, occYear).replace(/\.$/, "") + " — " + (civilWords(civil) || civil) + ".");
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
          const lines = ["No family days are kept in your record yet. Tell me “add a family day”, with a name, a date, and whether it is a birthday or an anniversary, and I will keep it."];
          if (partialLine) lines.push(partialLine);
          return { state: "empty", lines };
        }
        const sorted = all.slice().sort((a, b) => (a.month - b.month) || (a.day - b.day) || a.name.localeCompare(b.name));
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
      "I need three things to keep a family day: the name, the date, and whether it is a birthday or an anniversary. " +
      "Say it like: add a family day: Hadley, December 2, 2016, birthday. Nothing was kept.",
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
    const when = entry.year != null
      ? (civilWords(isoOf(entry.year, entry.month, entry.day)) || "")
      : monthDayWords(entry.month, entry.day);
    return "Kept: " + entry.name + "'s " + entry.kind + ", " + when + ". " + LINES.keptWhere;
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
    placeInPatternYear,
    civilDateForPatternDay,
    buildYearMap,
    dayName,
    linesForOpenedDay,
    nearLines,
    standingEntries,
    findDuplicate,
    dayCount,
    findByName,
    parseNamedDate,
    parseActing,
    parseAsking,
    answerAsking,
    entryListLine,
    addConfirmation,
    LINES
  };
});
