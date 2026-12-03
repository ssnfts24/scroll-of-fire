/*
 * The Farm Almanac — the pure core (Sphere Evolution
 * Programme, Stage 7, Direction 8; Aaron, Dec 2, 2026:
 * "Let's work on all these").
 *
 * Homestead entries kept with the day in the keeper's own
 * words — animal births, well and equipment service, first
 * frost, plantings — surfaced beside the signs on the day
 * and answered across years: "when was the well pump last
 * serviced?", "when was first frost, each year?" Built to
 * the fail-proofed design (Part II, section 2, as changed
 * by P2-6 to P2-10) under the shared rules S1 to S4:
 *
 *   P2-6 — a backdated entry is honestly marked: it stands
 *   on its named day and carries "written on [the day it
 *   was actually given]" wherever it is surfaced; entries
 *   for days older than the living two Pattern years are
 *   refused plainly, once, with the reason.
 *   P2-7 — no reminders, no due dates, no invented service
 *   intervals, ever. This layer answers; it never reminds.
 *   P2-8 — the cross-year read is bounded: the almanac
 *   subtype only, newest first; "last" questions stop at
 *   the first match; list questions name every match up
 *   to 50, and past 50 name the count and the most recent
 *   50, the rest standing in the record by year.
 *   P2-9 — every surfaced fact carries its full date in
 *   words, including its year, anywhere but its own day's
 *   place.
 *   P2-10 — the number read-back is narrow (spoken entries
 *   whose speech road marks a word uncertain); this
 *   surface receives typed text with no uncertainty marks,
 *   so typed entries are kept without read-back, as the
 *   rule provides.
 *   S3 — a damaged entry is read on its own: named as
 *   unreadable on its day when its stamp survives, never
 *   placed on a guessed day, its words never reconstructed.
 *
 * Hard facts are kept as said: "twin lambs, one lived"
 * stands verbatim. Matching is plain words — the keeper's
 * own place words matched as written, a word counting as
 * itself grown by its own tail (plant ~ planted), no
 * synonyms and no fuzzy meaning matching. The almanac has
 * no ring mark.
 *
 * Pure: no DOM, no storage, no clock of its own. The layer
 * (sphere-almanac.js) feeds it the opened day from the
 * published Canonical Living State and the entries read
 * from the Life Atlas repository, and carries out the
 * noting acts. This module never converts a date.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereAlmanacCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  var MONTH_INDEX = {};
  MONTHS.forEach(function (name, i) { MONTH_INDEX[name.toLowerCase()] = i + 1; });

  var LIST_CAP = 50;

  /* The plainly homestead words that let the short road
   * ("note this: …") file an entry as the almanac's. A
   * named fence, kept tight: a sign's sighting words do
   * not stand here. */
  var HOMESTEAD_WORDS = [
    "pump", "well", "frost", "lamb", "lambs", "lambing", "goat", "goats",
    "kidding", "ewe", "ewes", "ram", "hen", "hens", "chicken", "chickens",
    "egg", "eggs", "milk", "tractor", "chainsaw", "fence", "pipe", "tank",
    "planted", "planting", "sowed", "sown", "harvest", "harvested",
    "bed", "garden", "born", "serviced", "service", "repaired", "repair",
    "replaced", "froze", "frozen", "freeze", "hay", "seed", "seeds",
    "sprouted", "kale", "barn", "pasture", "greenhouse"
  ];

  var LINES = {
    cannotTell: "I could not tell if that is a sign or a farm note, so I kept neither. Say “note this sign: …” for a sign, or “note this for the almanac: …” for the almanac.",
    tooOld: "That day is older than the almanac keeps by hand. The almanac keeps the living two years; older history stands as already kept.",
    futureDay: "That day has not come yet, so nothing can be kept on it.",
    unclearDay: "I could not read that day plainly, so I kept nothing. Name the day like “December 1” and say the entry again.",
    noRoad: "The day records are not standing on this page, so I kept nothing.",
    empty: "No almanac entries stand in your record yet.",
    noMatch: "Your almanac holds nothing about that.",
    noMatchLastYear: "Your almanac holds nothing about that from last year.",
    moonEmpty: "No almanac entries stand in this Moon.",
    unreadable: "The almanac cannot be read on this device right now.",
    keptWhere: "It is kept with your day records on this device."
  };

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function wordsOf(text) {
    return String(text || "").toLowerCase().match(/[a-z0-9']+/g) || [];
  }

  function dateInWords(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  /* ── entries ─────────────────────────────────────────── */

  /* One repository record → one entry, or null when the
   * record is not the almanac's. A damaged entry is kept
   * damaged (S3): its words are never reconstructed and it
   * is never placed on a guessed day. */
  function entryFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    if (record.subtype !== "almanac") return null;
    var payload = record.payload && typeof record.payload === "object" ? record.payload : {};
    var temporal = record.temporal && typeof record.temporal === "object" ? record.temporal : {};
    var words = typeof payload.words === "string" ? payload.words.trim() : "";
    var civilDate = typeof temporal.civilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(temporal.civilDate)
      ? temporal.civilDate : null;
    var writtenOn = typeof payload.writtenOnCivilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.writtenOnCivilDate)
      ? payload.writtenOnCivilDate : null;
    return {
      id: typeof record.id === "string" ? record.id : null,
      words: words || null,
      wordList: words ? wordsOf(words) : [],
      civilDate: civilDate,
      patternYear: typeof temporal.patternYear === "number" ? temporal.patternYear : null,
      patternDay: typeof temporal.patternDay === "number" ? temporal.patternDay : null,
      moon: typeof temporal.moon === "number" ? temporal.moon : null,
      writtenOn: writtenOn,
      backdated: Boolean(civilDate && writtenOn && writtenOn !== civilDate),
      created: typeof record.createdAt === "string" ? record.createdAt : "",
      damaged: !words || !civilDate
    };
  }

  function sortNewest(entries) {
    return entries.slice().sort(function (a, b) {
      if (a.civilDate !== b.civilDate) return a.civilDate < b.civilDate ? 1 : -1;
      if (a.created !== b.created) return a.created < b.created ? 1 : -1;
      return String(a.id) < String(b.id) ? 1 : -1;
    });
  }

  function standing(entries) {
    return entries.filter(function (e) { return e && !e.damaged; });
  }

  /* The day's own place: the entry in its words, with the
   * written-on line when it was written later (P2-6). No
   * date stands here — this IS the day's place (P2-9). */
  function dayLines(entries, civilDate) {
    var lines = [];
    var damaged = 0;
    entries.forEach(function (e) {
      if (!e || e.civilDate !== civilDate) return;
      if (e.damaged) { damaged += 1; return; }
      var line = e.words;
      if (e.backdated) line += " (written on " + dateInWords(e.writtenOn) + ")";
      lines.push(line);
    });
    return { lines: lines, damaged: damaged };
  }

  /* ── matching (plain whole words, no fuzzy meaning) ──── */

  /* A query word matches an entry word when they are the
   * same word, or when one is the other grown by its own
   * tail (plant ~ planted, service ~ serviced), the
   * shorter at least four letters. That is the whole of
   * the matching: no synonyms, no meanings, no fuzz beyond
   * a word's own growth — the design's own example ("what
   * did we plant…" against "planted kale…") stands or
   * falls on it. */
  function wordMatches(queryWord, entryWords) {
    return entryWords.some(function (w) {
      if (w === queryWord) return true;
      if (Math.min(w.length, queryWord.length) < 4) return false;
      return w.indexOf(queryWord) === 0 || queryWord.indexOf(w) === 0;
    });
  }

  function entryMatches(entry, queryWords) {
    if (!entry || entry.damaged) return false;
    var have = Array.isArray(entry.wordList) ? entry.wordList : wordsOf(entry.words);
    return queryWords.every(function (w) { return wordMatches(w, have); });
  }

  function matchEntries(entries, queryWords) {
    return sortNewest(standing(entries).filter(function (e) { return entryMatches(e, queryWords); }));
  }

  /* P2-8's shape for "last" questions: the scan walks
   * newest first and stops at the first match — it does
   * not read the whole record to answer when the pump was
   * last serviced. */
  function firstMatch(entries, queryWords) {
    var ordered = sortNewest(standing(entries));
    for (var i = 0; i < ordered.length; i++) {
      if (entryMatches(ordered[i], queryWords)) return ordered[i];
    }
    return null;
  }

  function hasHomesteadMarker(text) {
    var have = {};
    wordsOf(text).forEach(function (w) { have[w] = true; });
    return HOMESTEAD_WORDS.some(function (w) { return have[w] === true; });
  }

  /* ── the noting grammar ──────────────────────────────── */

  function normalize(text) {
    return String(text || "").trim().replace(/\s+/g, " ");
  }

  /* "December 2, 2016" / "December 2" / "2016-12-02" →
   * {month, day, year|null}; null when not a named date or
   * the date cannot stand. Feb 29 with a year stands only
   * in a leap year; without a year it stands as named. */
  function parseNamedDate(text) {
    var t = normalize(text).replace(/,$/, "");
    var iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (iso) {
      var y = Number(iso[1]); var mo = Number(iso[2]); var d = Number(iso[3]);
      return validDate(y, mo, d) ? { month: mo, day: d, year: y } : null;
    }
    var named = /^([a-z]+)\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i.exec(t);
    if (!named) return null;
    var month = MONTH_INDEX[named[1].toLowerCase()];
    if (!month) return null;
    var day = Number(named[2]);
    var year = named[3] ? Number(named[3]) : null;
    if (year !== null) return validDate(year, month, day) ? { month: month, day: day, year: year } : null;
    if (month === 2 && day === 29) return { month: 2, day: 29, year: null };
    return validDate(2027, month, day) ? { month: month, day: day, year: null } : null;
  }

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m) {
    return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function validDate(y, m, d) {
    return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }

  /* The noting acts. "note this for the almanac: …" files
   * on today; "note this for [a named day]: …" files on
   * that day; the short road "note this: …" files only
   * when the words carry a homestead marker, and otherwise
   * answers cannot-tell and keeps neither kind. "note this
   * sign: …" is the signs road's and never parses here. */
  function parseActing(text) {
    var raw = normalize(text);
    var lower = raw.toLowerCase();
    if (/^note this sign\b/.test(lower)) return null;
    var m = /^note this for the almanac:\s*(.+)$/i.exec(raw);
    if (m) return { act: "note", dayText: null, words: m[1].trim() };
    m = /^note this for ([^:]+):\s*(.+)$/i.exec(raw);
    if (m) return { act: "note", dayText: m[1].trim(), words: m[2].trim() };
    m = /^note this:\s*(.+)$/i.exec(raw);
    if (m) {
      var words = m[1].trim();
      if (hasHomesteadMarker(words)) return { act: "note", dayText: null, words: words };
      return { act: "unclear-note", words: words };
    }
    return null;
  }

  /* ── the asking grammar ──────────────────────────────── */

  var STOPWORDS = { the: true, a: true, an: true, in: true, on: true, at: true, of: true };

  function queryWords(text) {
    return wordsOf(text).filter(function (w) { return !STOPWORDS[w]; });
  }

  function parseAsking(text) {
    var t = normalize(text).toLowerCase().replace(/\?+$/, "").replace(/\.$/, "");
    if (/^show me this moon'?s almanac$/.test(t)) return { kind: "moon" };
    var m = /^when was (.+?) last year$/.exec(t);
    if (m) return { kind: "last-year", query: queryWords(m[1]), subject: m[1].trim() };
    m = /^when was (.+?),? each year$/.exec(t);
    if (m) return { kind: "each-year", query: queryWords(m[1]), subject: m[1].trim() };
    m = /^when was (.+?) last ([a-z]+)$/.exec(t);
    if (m) return { kind: "last", query: queryWords(m[1]).concat([m[2]]), subject: m[1].trim(), verb: m[2] };
    m = /^what did we (.+?)( this year)?$/.exec(t);
    if (m) return { kind: "this-year", query: queryWords(m[1]), subject: m[1].trim() };
    return null;
  }

  /* ── the answers ─────────────────────────────────────── */

  function datedLine(entry) {
    var line = dateInWords(entry.civilDate) + ": “" + entry.words + "”";
    if (entry.backdated) line += " (written on " + dateInWords(entry.writtenOn) + ")";
    return line;
  }

  function listAnswer(header, matches) {
    var lines = [header];
    var shown = matches.slice(0, LIST_CAP);
    shown.forEach(function (e) { lines.push(datedLine(e)); });
    if (matches.length > LIST_CAP) {
      lines.push("That is the most recent " + LIST_CAP + " of " + matches.length +
        ". The rest stand in the record by year; ask by year and I will read that year.");
    }
    return { state: "answer", lines: lines };
  }

  /* ctx: {entries, read, day, standingYear} — the day is
   * the opened day's published coordinate (for the Moon
   * asking); standingYear is the opened day's Pattern year
   * (the anchor civil year), previous year one less. */
  function answerAsking(intent, ctx) {
    if (!intent) return null;
    if (!ctx || ctx.read === "failed") return { state: "unreadable", lines: [LINES.unreadable] };
    var entries = standing(ctx.entries || []);
    if (!entries.length && ctx.read !== "partial") {
      return { state: "answer", lines: [LINES.empty] };
    }
    if (intent.kind === "moon") {
      var day = ctx.day;
      if (!day || typeof day.moon !== "number") return { state: "answer", lines: [LINES.moonEmpty] };
      var inMoon = entries.filter(function (e) {
        return e.patternYear === day.patternYear && e.moon === day.moon;
      }).sort(function (a, b) { return (a.patternDay || 0) - (b.patternDay || 0); });
      if (!inMoon.length) return { state: "answer", lines: [LINES.moonEmpty] };
      return listAnswer("This Moon's almanac:", inMoon);
    }
    if (intent.kind === "last") {
      var first = firstMatch(ctx.entries || [], intent.query);
      if (!first) return { state: "answer", lines: [LINES.noMatch] };
      var lines = ["“" + first.words + "”", "Kept on " + dateInWords(first.civilDate) + "."];
      if (first.backdated) lines[1] += " Written on " + dateInWords(first.writtenOn) + ".";
      return { state: "answer", lines: lines };
    }
    if (intent.kind === "each-year") {
      var all = matchEntries(ctx.entries || [], intent.query);
      if (!all.length) return { state: "answer", lines: [LINES.noMatch] };
      return listAnswer("Every one in your almanac:", all);
    }
    if (intent.kind === "last-year") {
      var prev = (typeof ctx.standingYear === "number" ? ctx.standingYear : 0) - 1;
      var lastYears = matchEntries(ctx.entries || [], intent.query)
        .filter(function (e) { return e.patternYear === prev; });
      if (!lastYears.length) return { state: "answer", lines: [LINES.noMatchLastYear] };
      return listAnswer("From last year:", lastYears);
    }
    if (intent.kind === "this-year") {
      var thisYears = matchEntries(ctx.entries || [], intent.query)
        .filter(function (e) { return e.patternYear === ctx.standingYear; });
      if (!thisYears.length) return { state: "answer", lines: [LINES.noMatch] };
      return listAnswer("This year in your almanac:", thisYears);
    }
    return null;
  }

  function keptConfirmation(entryDayIso, words, backdated, writtenOnIso) {
    var line = "Kept in the almanac for " + dateInWords(entryDayIso) + ": “" + words + "”";
    if (backdated) line += " Written on " + dateInWords(writtenOnIso) + ".";
    return line;
  }

  return {
    MONTHS: MONTHS,
    LIST_CAP: LIST_CAP,
    HOMESTEAD_WORDS: HOMESTEAD_WORDS,
    LINES: LINES,
    dateInWords: dateInWords,
    entryFromRecord: entryFromRecord,
    sortNewest: sortNewest,
    standing: standing,
    dayLines: dayLines,
    entryMatches: entryMatches,
    matchEntries: matchEntries,
    firstMatch: firstMatch,
    hasHomesteadMarker: hasHomesteadMarker,
    parseNamedDate: parseNamedDate,
    parseActing: parseActing,
    parseAsking: parseAsking,
    answerAsking: answerAsking,
    keptConfirmation: keptConfirmation
  };
});
