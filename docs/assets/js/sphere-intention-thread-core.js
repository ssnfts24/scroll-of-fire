/*
 * The Intention Thread — the pure core (Sphere Evolution
 * Programme, Stage 8, Direction 11; Aaron, Dec 2, 2026:
 * "Let's work on all these").
 *
 * The keeper sets an intention on a day, in their own
 * words. A thread runs along the ring from that day until
 * the keeper closes it with their own closing words, kept
 * verbatim with the closing day. Notes may be added to an
 * open thread, dated, additions only. Built to the
 * fail-proofed design (Part II, section 3, as changed by
 * P2-11 to P2-14) under the shared rules S1 to S4:
 *
 *   P2-11 — a thread draws only on its own Pattern year's
 *   ring (start day to closing day, or to the year's end
 *   while it stands open past its year); in a later year
 *   it resumes from Moon 1 Day 1 only while it stays open
 *   (the carried-open thread), and it is named as carried
 *   open in Moon 1 Day 1's place there. Closed threads
 *   never draw outside their year.
 *   P2-12 — thread notes: dated, additions only, kept
 *   with the day given, read as part of the thread; they
 *   never edit the opening or closing words.
 *   P2-13 — at most 12 threads open at once. At the cap,
 *   one plain answer names the cap and the open count and
 *   offers the keeper's choice once: close one, or leave
 *   the words as a sign on the day instead.
 *   P2-14 — no closing prompts, no setting prompts, no
 *   thread statistics of any kind: no counts of closed
 *   against open, no durations spoken as achievement.
 *   The thread's dates are shown as dates, because dates
 *   are the record. A build test searches this stage's
 *   shipped words for prompt and score phrasings.
 *   S3 — a damaged thread is read on its own: it does not
 *   draw; an unreadable opening is named as unreadable in
 *   the open-threads answer; a closed thread whose
 *   closing words are damaged shows as closed with its
 *   closing words named unreadable, never as open again.
 *
 * Closing words that are hard are kept verbatim. The
 * Spark never drafts intention or closing words, never
 * softens, never reframes, and never follows with comfort
 * unasked. Changing the opening words is not a road:
 * close the thread and open a new one.
 *
 * Pure: no DOM, no storage, no clock of its own. The
 * layer (sphere-intention-thread.js) feeds it the opened
 * day from the published Canonical Living State and the
 * threads read from the Life Atlas repository, and
 * carries out the acts. This module never converts a
 * date.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereThreadCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  var CAP_OPEN = 12;

  var LINES = {
    keptWhere: "It is kept with your day records on this device.",
    noRoad: "The day records are not standing on this page, so I kept nothing.",
    futureDay: "A thread starts on its own day, and that day has not come. For a day ahead, the roads that fit are a letter to that day, or next year's ring.",
    pastDay: "A thread starts on the day it is set, so it cannot be started on a day already past. Set it on the day in front of you and it stands from there.",
    notFoundOpen: "No open thread in your record matches those words.",
    alreadyClosed: "That thread is already closed.",
    noClosingWords: "Closing words are yours to give, and I keep them verbatim. Say it like: close my thread about your words. What came of it: your words.",
    noMatch: "No thread in your record matches those words.",
    noneOpen: "No intentions stand open in your record.",
    unreadable: "The intention threads cannot be read on this device right now."
  };

  function dateInWords(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function wordsOf(text) {
    return String(text || "").toLowerCase().match(/[a-z0-9']+/g) || [];
  }

  /* The almanac's plain growth rule, the same fence: a
   * word counts as itself grown by its own tail. */
  function wordMatches(queryWord, entryWords) {
    return entryWords.some(function (w) {
      if (w === queryWord) return true;
      if (Math.min(w.length, queryWord.length) < 4) return false;
      return w.indexOf(queryWord) === 0 || queryWord.indexOf(w) === 0;
    });
  }

  /* ── threads ─────────────────────────────────────────── */

  function unnumberedKind(civilDate) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(civilDate || ""));
    if (!m) return null;
    if (Number(m[2]) === 4 && Number(m[3]) === 16) return "oot";
    if (Number(m[2]) === 2 && Number(m[3]) === 29) return "deep";
    return null;
  }

  /* A ring position: the Pattern day itself for a counted
   * day; the Year Gate (364.5) for the Day Out of Time;
   * 318.5 for the Deep Time Day, which stands between
   * Pattern Days 318 and 319 in a leap span. */
  function ringPosition(civilDate, patternDay) {
    if (typeof patternDay === "number") return patternDay;
    var kind = unnumberedKind(civilDate);
    if (kind === "oot") return 364.5;
    if (kind === "deep") return 318.5;
    return null;
  }

  /* One repository record → one thread, or null when the
   * record is not a thread's. Damage is kept damaged (S3). */
  function threadFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    if (record.subtype !== "intention-thread") return null;
    var payload = record.payload && typeof record.payload === "object" ? record.payload : {};
    var temporal = record.temporal && typeof record.temporal === "object" ? record.temporal : {};
    var opening = typeof payload.openingWords === "string" ? payload.openingWords.trim() : "";
    var startCivil = typeof payload.startCivilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.startCivilDate)
      ? payload.startCivilDate : null;
    var notes = [];
    if (Array.isArray(payload.notes)) {
      payload.notes.forEach(function (n) {
        if (n && typeof n.words === "string" && n.words.trim() &&
            typeof n.civilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(n.civilDate)) {
          notes.push({ civilDate: n.civilDate, words: n.words.trim() });
        }
      });
    }
    var closingCivil = typeof payload.closingCivilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.closingCivilDate)
      ? payload.closingCivilDate : null;
    var closingWords = typeof payload.closingWords === "string" && payload.closingWords.trim()
      ? payload.closingWords.trim() : null;
    var closed = payload.state === "closed" || closingCivil !== null;
    return {
      id: typeof record.id === "string" ? record.id : null,
      record: record,
      openingWords: opening || null,
      startCivilDate: startCivil,
      startPatternYear: typeof temporal.patternYear === "number" ? temporal.patternYear : null,
      startPatternDay: typeof temporal.patternDay === "number" ? temporal.patternDay : null,
      notes: notes,
      state: closed ? "closed" : "open",
      closingWords: closingWords,
      closingCivilDate: closingCivil,
      /* The closing day's own Pattern coordinate, kept in
       * the payload at closing time (the layer stands on
       * that day when it closes the thread), so the span
       * can be drawn without converting a date here. */
      closingPatternYear: typeof payload.closingPatternYear === "number" ? payload.closingPatternYear : null,
      closingPatternDay: typeof payload.closingPatternDay === "number" ? payload.closingPatternDay : null,
      closingDamaged: closed && !closingWords,
      damaged: !opening || !startCivil
    };
  }

  function isOpen(thread) { return Boolean(thread) && !thread.damaged && thread.state === "open"; }

  function openThreads(threads) {
    return (threads || []).filter(isOpen);
  }

  /* "The thread about [words]": the asked phrase standing
   * in the opening words, else every asked word standing
   * in them. Damaged threads never match. */
  function matchThreads(threads, about) {
    var phrase = String(about || "").trim().toLowerCase();
    if (!phrase) return [];
    var whole = (threads || []).filter(function (t) {
      return t && !t.damaged && t.openingWords.toLowerCase().indexOf(phrase) !== -1;
    });
    if (whole.length) return whole;
    var query = wordsOf(about);
    if (!query.length) return [];
    return (threads || []).filter(function (t) {
      if (!t || t.damaged) return false;
      var have = wordsOf(t.openingWords);
      return query.every(function (w) { return wordMatches(w, have); });
    });
  }

  function ambiguousLine(matches) {
    var named = matches.map(function (t) { return "set on " + dateInWords(t.startCivilDate); });
    return "More than one thread matches those words: " + named.join("; ") +
      ". Ask again with more of the words of the one you mean.";
  }

  /* ── drawing spans (P2-11) ───────────────────────────── */

  /* spansForYear(threads, standingYear, todayPatternDay):
   * todayPatternDay is the live day's Pattern day when the
   * standing year is the current year, else null (a past
   * year stands complete). Each span: {id, from, to} in
   * ring positions (see ringPosition). */
  function spansForYear(threads, standingYear, todayPatternDay) {
    var spans = [];
    (threads || []).forEach(function (t) {
      if (!t || t.damaged || typeof t.startPatternYear !== "number") return;
      var startPos = ringPosition(t.startCivilDate, t.startPatternDay);
      if (startPos === null) return;
      var endOfYear = 364;
      if (t.startPatternYear === standingYear) {
        var to;
        if (t.state === "closed") {
          if (t.closingPatternYear === t.startPatternYear) {
            var closePos = ringPosition(t.closingCivilDate, t.closingPatternDay);
            to = closePos !== null ? closePos : endOfYear;
          } else {
            /* Closed in a later year: on its own year's
             * ring it stood open to the gate. */
            to = endOfYear;
          }
        } else {
          to = typeof todayPatternDay === "number" ? Math.max(startPos, todayPatternDay) : endOfYear;
        }
        spans.push({ id: t.id, from: startPos, to: to, thread: t });
      } else if (t.startPatternYear < standingYear && t.state === "open") {
        spans.push({
          id: t.id, from: 1,
          to: typeof todayPatternDay === "number" ? todayPatternDay : endOfYear,
          thread: t, carried: true
        });
      }
    });
    return spans;
  }

  /* ── the day's opened place ──────────────────────────── */

  function dayLines(threads, day) {
    var lines = [];
    if (!day || !day.civilDate) return lines;
    (threads || []).forEach(function (t) {
      if (!t || t.damaged) return;
      if (t.startCivilDate === day.civilDate) {
        lines.push("An intention you set on this day, in your words: “" + t.openingWords + "”");
        if (t.state === "closed") {
          lines.push(t.closingCivilDate === day.civilDate
            ? "Closed on this day. What came of it: " + (t.closingDamaged ? "its closing words cannot be read." : "“" + t.closingWords + "”")
            : "Closed on " + dateInWords(t.closingCivilDate) + ". What came of it: " + (t.closingDamaged ? "its closing words cannot be read." : "“" + t.closingWords + "”"));
        }
      } else if (t.closingCivilDate === day.civilDate) {
        lines.push("Your thread “" + t.openingWords + "” was closed on this day. What came of it: " +
          (t.closingDamaged ? "its closing words cannot be read." : "“" + t.closingWords + "”"));
      }
      t.notes.forEach(function (n) {
        if (n.civilDate === day.civilDate && t.startCivilDate !== day.civilDate) {
          lines.push("On this day you added to your thread about “" + t.openingWords + "”: “" + n.words + "”");
        }
      });
      if (day.patternDay === 1 && t.state === "open" &&
          typeof t.startPatternYear === "number" && typeof day.patternYear === "number" &&
          t.startPatternYear < day.patternYear) {
        lines.push("Carried open from " + dateInWords(t.startCivilDate) + ": “" + t.openingWords + "”");
      }
    });
    return lines;
  }

  /* ── named dates (for the set act's named-day form) ──── */

  var MONTH_INDEX = {};
  MONTHS.forEach(function (name, i) { MONTH_INDEX[name.toLowerCase()] = i + 1; });

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m) {
    return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  }
  function validDate(y, m, d) {
    return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
  }

  function parseNamedDate(text) {
    var t = String(text || "").trim().replace(/\s+/g, " ").replace(/,$/, "");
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

  /* ── the acting grammar ──────────────────────────────── */

  function normalize(text) {
    return String(text || "").trim().replace(/\s+/g, " ");
  }

  function parseActing(text) {
    var raw = normalize(text);
    var m = /^set an intention on (today|this day):\s*(.+)$/i.exec(raw);
    if (m) return { act: "set", dayText: null, words: m[2].trim() };
    m = /^set an intention on ([^:]+):\s*(.+)$/i.exec(raw);
    if (m) return { act: "set", dayText: m[1].trim(), words: m[2].trim() };
    m = /^(?:add to my thread about|note this on my thread about) ([^:]+):\s*(.+)$/i.exec(raw);
    if (m) return { act: "note", about: m[1].trim(), note: m[2].trim() };
    m = /^close my thread about (.+?)(?:\.\s*what came of it:\s*|\s+what came of it:\s*|:\s*)(.+)$/i.exec(raw);
    if (m) return { act: "close", about: m[1].trim(), closing: m[2].trim() };
    m = /^close my thread about (.+)$/i.exec(raw);
    if (m) return { act: "close", about: m[1].trim(), closing: null };
    return null;
  }

  /* ── the asking grammar ──────────────────────────────── */

  function parseAsking(text) {
    var t = normalize(text).toLowerCase().replace(/\?+$/, "").replace(/\.$/, "");
    if (/^what intentions are (still )?open$/.test(t)) return { kind: "open-list" };
    var m = /^show me the thread about (.+)$/.exec(t);
    if (m) return { kind: "show", about: m[1].trim() };
    return null;
  }

  /* ── the answers ─────────────────────────────────────── */

  function storyLines(thread) {
    var lines = ["“" + thread.openingWords + "”", "Set on " + dateInWords(thread.startCivilDate) + "."];
    thread.notes.slice().sort(function (a, b) { return a.civilDate < b.civilDate ? -1 : 1; })
      .forEach(function (n) { lines.push(dateInWords(n.civilDate) + ": “" + n.words + "”"); });
    if (thread.state === "open") {
      lines.push("It stands open.");
    } else if (thread.closingDamaged) {
      lines.push("Closed on " + dateInWords(thread.closingCivilDate) + ". Its closing words cannot be read.");
    } else {
      lines.push("Closed on " + dateInWords(thread.closingCivilDate) + ". What came of it: “" + thread.closingWords + "”");
    }
    return lines;
  }

  function answerAsking(intent, ctx) {
    if (!intent) return null;
    if (!ctx || ctx.read === "failed") return { state: "unreadable", lines: [LINES.unreadable] };
    var threads = ctx.threads || [];
    if (intent.kind === "open-list") {
      var lines = [];
      var open = openThreads(threads);
      var damagedOpen = threads.filter(function (t) {
        return t && t.damaged && t.state === "open";
      });
      if (!open.length && !damagedOpen.length) {
        return { state: "answer", lines: [LINES.noneOpen] };
      }
      lines.push("Your open intentions:");
      open.slice().sort(function (a, b) { return a.startCivilDate < b.startCivilDate ? -1 : 1; })
        .forEach(function (t) { lines.push("“" + t.openingWords + "” — set on " + dateInWords(t.startCivilDate) + "."); });
      damagedOpen.forEach(function () { lines.push("One intention in your record cannot be read whole."); });
      return { state: "answer", lines: lines };
    }
    if (intent.kind === "show") {
      var matches = matchThreads(threads, intent.about);
      if (!matches.length) return { state: "answer", lines: [LINES.noMatch] };
      if (matches.length > 1) return { state: "answer", lines: [ambiguousLine(matches)] };
      return { state: "answer", lines: storyLines(matches[0]) };
    }
    return null;
  }

  /* ── the act answers' shapes ─────────────────────────── */

  function capAnswer(openCount, words) {
    return {
      state: "answer",
      lines: [
        "Twelve intentions can stand open at once, and " + openCount + " stand open now, so this one cannot be set yet: “" + words + "”",
        "Close one of the open threads and it can be set, or leave these words as a sign on this day instead: say “note this sign: " + words + "” and I will keep them as a sign."
      ]
    };
  }

  function setConfirmation(dayIso, words) {
    return "Kept: your intention stands on " + dateInWords(dayIso) + ": “" + words + "”";
  }

  function noteConfirmation(thread, dayIso, note) {
    return "Added to your thread about “" + thread.openingWords + "”, on " + dateInWords(dayIso) + ": “" + note + "”";
  }

  function closeConfirmation(dayIso, closing) {
    return "Closed and kept, on " + dateInWords(dayIso) + ": “" + closing + "”";
  }

  return {
    CAP_OPEN: CAP_OPEN,
    LINES: LINES,
    dateInWords: dateInWords,
    ringPosition: ringPosition,
    unnumberedKind: unnumberedKind,
    threadFromRecord: threadFromRecord,
    isOpen: isOpen,
    openThreads: openThreads,
    matchThreads: matchThreads,
    ambiguousLine: ambiguousLine,
    spansForYear: spansForYear,
    dayLines: dayLines,
    parseNamedDate: parseNamedDate,
    parseActing: parseActing,
    parseAsking: parseAsking,
    answerAsking: answerAsking,
    storyLines: storyLines,
    capAnswer: capAnswer,
    setConfirmation: setConfirmation,
    noteConfirmation: noteConfirmation,
    closeConfirmation: closeConfirmation
  };
});
