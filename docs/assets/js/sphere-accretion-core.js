/*
 * sphere-accretion-core.js — Accretion, the Sphere keeping what
 * was witnessed. The pure mouth of Stage 2 of the Sphere
 * Evolution Programme (Aaron, Dec 2, 2026: "Work on all of
 * this"; the fence go-ahead in his own words the same day).
 *
 * Accretion is READ, never stored: witnessed days glow on the
 * ring and stay lit, embers bank at the Hearth, and each
 * completed year leaves a thread. This core computes the one
 * summary everything reads (fail-proofing Part I, P1-7: the
 * picture is computed once on a record change and once on a
 * picked-year change, never per frame, never per cursor move),
 * adjudicates the ember bank against its checkpoint (P1-8),
 * and answers the stage's four askings from that same summary
 * (P1-10), in the plain words P1-9 and P1-10 settle.
 *
 * The attribution rule, named at the bench: the keeper's Spark
 * record keeps its day-witness as Pattern day numbers with no
 * year dimension anywhere, so the witness belongs to the year
 * the record is living — the current Pattern year. A past year
 * speaks only through its folded-year anchor in the ledger:
 * the full thread and the folded sum, never a repainted glow.
 * To paint this year's witness onto another year's ring would
 * be a false claim, and this core never makes it.
 *
 * No DOM, no storage, no Date: the browser layer hands in
 * plain facts read through the sanctioned roads and renders
 * what comes back. UMD like its Stage 1 sibling: Node tests
 * require it, the browser takes the global.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereAccretionCore = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DAYS_IN_YEAR = 364;

  function dayList(value) {
    var out = [];
    var seen = new Set();
    (Array.isArray(value) ? value : []).forEach(function (n) {
      var day = Math.floor(Number(n));
      if (Number.isFinite(day) && day >= 1 && day <= DAYS_IN_YEAR && !seen.has(day)) {
        seen.add(day);
        out.push(day);
      }
    });
    return out.sort(function (a, b) { return a - b; });
  }

  function yearNumber(value) {
    var n = Math.floor(Number(value));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  /* ── the bank, adjudicated (P1-8) ────────────────────────
   * The checkpoint is a line the ledger's own writer keeps
   * with the ledger's mirror: the balance after a banking,
   * and the count of ledger lines it stands on. Trust it only
   * when the stored count matches the ledger's line count as
   * parsed now; otherwise the balance is counted from the
   * start. A damaged seal refuses the whole record: no number
   * is read from it at all. A parse that dropped raw entries
   * is partial truth, and says so. */
  function adjudicateBank(bank) {
    var b = bank || {};
    if (b.seal === "damaged") {
      return { state: "refused", balance: null, road: null, events: 0 };
    }
    var events = Math.max(0, Math.floor(Number(b.events) || 0));
    if (b.seal !== "ok" || events === 0) {
      return { state: "none", balance: 0, road: null, events: events };
    }
    var raw = Math.max(events, Math.floor(Number(b.rawEvents) || 0));
    var mirror = b.mirror || null;
    var road = "counted";
    var balance = Math.floor(Number(b.countedBalance) || 0);
    if (mirror && typeof mirror.balance === "number" && Number.isFinite(mirror.balance)
        && Math.floor(Number(mirror.lines)) === events) {
      road = "checkpoint";
      balance = Math.floor(mirror.balance);
    }
    return {
      state: raw > events ? "partial" : "ok",
      balance: balance,
      road: road,
      events: events
    };
  }

  /* ── the one summary (P1-7) ──────────────────────────────
   * Plain per-year facts: the witnessed day set for the year
   * the record is living, the banked ember balance with its
   * state, and the faced year's thread state. Everything the
   * stage draws or says is read off this object, so the glow,
   * the bank, and the answers can never disagree. */
  function summarize(input) {
    var facts = input || {};
    var currentYear = yearNumber(facts.currentYear);
    var faceYear = yearNumber(facts.faceYear) || currentYear;
    var witnessed = dayList([].concat(
      Array.isArray(facts.witnessedDays) ? facts.witnessedDays : [],
      Array.isArray(facts.closedDays) ? facts.closedDays : []
    ));
    var anchors = {};
    var rawAnchors = facts.anchors || {};
    Object.keys(rawAnchors).forEach(function (key) {
      var year = yearNumber(key);
      var sum = Math.floor(Number(rawAnchors[key]));
      if (year != null && Number.isFinite(sum)) anchors[year] = sum;
    });

    var opened = facts.openedDay || null;
    var openedWitnessed = null;
    if (opened && opened.patternDay != null) {
      if (currentYear != null && Number(opened.patternYear) === currentYear) {
        openedWitnessed = witnessed.indexOf(Math.floor(Number(opened.patternDay))) !== -1;
      }
    }

    var thread;
    if (faceYear != null && currentYear != null && faceYear === currentYear) {
      thread = witnessed.length
        ? { kind: "growing", year: faceYear, points: witnessed.slice(), sum: null }
        : { kind: "none", year: faceYear, points: [], sum: null };
    } else if (faceYear != null && anchors[faceYear] != null) {
      thread = { kind: "full", year: faceYear, points: [], sum: anchors[faceYear] };
    } else {
      thread = { kind: "none", year: faceYear, points: [], sum: null };
    }

    return {
      currentYear: currentYear,
      faceYear: faceYear,
      witnessed: witnessed,
      witnessedCount: witnessed.length,
      /* The glow belongs to the standing year alone. Facing
       * another year never borrows it. */
      glowDays: faceYear != null && faceYear === currentYear ? witnessed.slice() : [],
      glowYear: faceYear != null && faceYear === currentYear ? currentYear : null,
      openedDay: opened,
      openedWitnessed: openedWitnessed,
      anchors: anchors,
      thread: thread,
      bank: adjudicateBank(facts.bank)
    };
  }

  /* ── the standing words (P1-9, P1-10) ──────────────────── */

  var NO_SCORE_LINE = "Embers are banked witness, not a score.";
  var EMPTY_BANK_LINE = "No embers banked yet. Witness a day and the bank begins.";
  var PARTIAL_LINE = "The bank shows what could be read. Part of the ember record could not be read on this device.";
  var REFUSED_LINE = "The ember record could not be read on this device.";

  function bankLines(summary) {
    var bank = summary.bank;
    if (bank.state === "refused") return [REFUSED_LINE];
    if (bank.state === "none") return [EMPTY_BANK_LINE];
    if (bank.state === "partial") {
      return [bank.balance + " embers could be read in the bank.", PARTIAL_LINE, NO_SCORE_LINE];
    }
    return [bank.balance + " embers are banked.", NO_SCORE_LINE];
  }

  function glowLine(summary) {
    if (summary.faceYear !== summary.currentYear) return null;
    if (!summary.witnessedCount) return "No days stand witnessed yet this year.";
    return summary.witnessedCount + (summary.witnessedCount === 1
      ? " witnessed day glows on this year's ring."
      : " witnessed days glow on this year's ring.");
  }

  function threadLine(summary) {
    var thread = summary.thread;
    if (thread.kind === "growing") {
      return "This year's thread, still growing — "
        + thread.points.length + (thread.points.length === 1 ? " day" : " days") + " on it.";
    }
    if (thread.kind === "full") {
      return "The thread of " + thread.year + " stands — folded at its Year Gate, holding "
        + thread.sum + " banked embers.";
    }
    if (summary.faceYear != null && summary.currentYear != null
        && summary.faceYear === summary.currentYear) {
      return "This year's thread has not begun. Witness a day and it starts.";
    }
    return summary.faceYear != null
      ? "No thread stands for " + summary.faceYear + " yet."
      : null;
  }

  /* The Day Desk block's lines, in standing order: the bank,
   * the glow, the thread. */
  function standingLines(summary) {
    var lines = bankLines(summary);
    var glow = glowLine(summary);
    if (glow) lines.push(glow);
    var thread = threadLine(summary);
    if (thread) lines.push(thread);
    return lines;
  }

  /* ── the four askings (P1-10) ──────────────────────────── */

  function normalizeAsking(text) {
    return String(text == null ? "" : text)
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?.!\s]+$/, "");
  }

  function parseAccretionAsking(text) {
    var t = normalizeAsking(text);
    if (!t) return null;
    if (/\bhow many embers\b/.test(t) || /\bember bank\b/.test(t) || /\bmy embers\b/.test(t)) {
      return { kind: "bank" };
    }
    if (/\bis this day witnessed\b/.test(t) || /\bwas this day witnessed\b/.test(t)
        || /\bhave i witnessed this day\b/.test(t) || /\bdid i witness this day\b/.test(t)) {
      return { kind: "day-witnessed" };
    }
    if (/\bwitnessed days this moon\b/.test(t) || /\bshow me my witnessed days\b/.test(t)
        || /\bmy witnessed days\b/.test(t)) {
      return { kind: "moon-witnessed" };
    }
    if (/\blast year's thread\b/.test(t) || /\bthe thread of last year\b/.test(t)
        || /\bwhat did last year hold\b/.test(t)) {
      return { kind: "last-year-thread" };
    }
    return null;
  }

  function dayName(day) {
    if (!day) return "This day";
    var name = day.patternDay != null ? "Pattern Day " + day.patternDay : "This day";
    if (day.moon != null && day.moonDay != null) {
      name += " — Moon " + day.moon + ", Day " + day.moonDay;
    }
    return name;
  }

  function answerAccretion(parsed, summary, context) {
    var ctx = context || {};
    switch (parsed && parsed.kind) {
      case "bank": {
        var lines = bankLines(summary);
        return { lines: lines, spoken: lines.slice() };
      }
      case "day-witnessed": {
        var day = summary.openedDay;
        if (!day || day.patternDay == null) {
          var open = ["Open a day, and ask me again — I will tell you whether it stands witnessed."];
          return { lines: open, spoken: open.slice() };
        }
        if (summary.openedWitnessed === true) {
          var yes = [dayName(day) + " is witnessed."];
          return { lines: yes, spoken: yes.slice() };
        }
        if (summary.openedWitnessed === false) {
          var no = [dayName(day) + " is not witnessed yet. Open it, add to it, or close it, and it will be."];
          return { lines: no, spoken: no.slice() };
        }
        var past = ["That day stands in " + day.patternYear
          + ". Past years keep their witness in the year's thread, not day by day."];
        if (summary.anchors[day.patternYear] != null) {
          past.push("The thread of " + day.patternYear + " holds "
            + summary.anchors[day.patternYear] + " banked embers.");
        }
        return { lines: past, spoken: past.slice() };
      }
      case "moon-witnessed": {
        var moon = Math.floor(Number(ctx.moon));
        if (!Number.isFinite(moon) || moon < 1 || moon > 13) {
          var which = ["Name the Moon by opening one of its days, and I will list its witnessed days."];
          return { lines: which, spoken: which.slice() };
        }
        if (ctx.moonYear != null && summary.currentYear != null
            && Number(ctx.moonYear) !== summary.currentYear) {
          var otherYear = ["The day-by-day witness is kept for the standing year. In "
            + ctx.moonYear + " the witness stands in the year's thread."];
          return { lines: otherYear, spoken: otherYear.slice() };
        }
        var first = (moon - 1) * 28 + 1;
        var days = summary.witnessed.filter(function (d) { return d >= first && d < first + 28; });
        var label = "Moon " + moon + (ctx.moonName ? ", " + ctx.moonName : "");
        if (!days.length) {
          var none = ["No days stand witnessed yet in " + label + "."];
          return { lines: none, spoken: none.slice() };
        }
        var list = ["Your witnessed days this Moon — " + label + ": Pattern Days "
          + days.join(", ") + "."];
        return { lines: list, spoken: list.slice() };
      }
      case "last-year-thread": {
        var year = summary.currentYear != null ? summary.currentYear - 1 : null;
        if (year == null) {
          var unknown = ["The standing year is not named yet, so last year's thread cannot be named from here."];
          return { lines: unknown, spoken: unknown.slice() };
        }
        if (summary.anchors[year] != null) {
          var held = ["Last year's thread — the thread of " + year + " — holds "
            + summary.anchors[year] + " banked embers, folded at its Year Gate."];
          return { lines: held, spoken: held.slice() };
        }
        var notYet = ["No thread stands for last year yet. A year's thread is folded when its Year Gate closes, and it holds the year's banked witness."];
        return { lines: notYet, spoken: notYet.slice() };
      }
      default:
        return null;
    }
  }

  return {
    DAYS_IN_YEAR: DAYS_IN_YEAR,
    NO_SCORE_LINE: NO_SCORE_LINE,
    EMPTY_BANK_LINE: EMPTY_BANK_LINE,
    PARTIAL_LINE: PARTIAL_LINE,
    REFUSED_LINE: REFUSED_LINE,
    summarize: summarize,
    bankLines: bankLines,
    glowLine: glowLine,
    threadLine: threadLine,
    standingLines: standingLines,
    parseAccretionAsking: parseAccretionAsking,
    answerAccretion: answerAccretion
  };
});
