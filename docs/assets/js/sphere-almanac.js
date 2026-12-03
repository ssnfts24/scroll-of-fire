/*
 * The Farm Almanac — the layer (Sphere Evolution
 * Programme, Stage 7, Direction 8).
 *
 * The pure core (sphere-almanac-core.js) holds every word
 * this layer can say; this layer holds the roads: one
 * repository read by the almanac's own subtype (S1's
 * settled form for this stage), the noting acts carried
 * out through the repository's put, and the day's entries
 * handed to the answering layer, which is the one mouth.
 * The almanac draws nothing — it has no ring mark, kept so
 * by the fail-proofing pass.
 *
 * The fences stand in the core and are not re-decided
 * here: backdated entries honestly marked (P2-6), no
 * reminders or invented intervals (P2-7), the bounded
 * cross-year read (P2-8), full dates in words on every
 * surfaced fact (P2-9), the narrow read-back (P2-10 — this
 * surface receives typed text, so the condition cannot
 * trigger here), damaged entries read on their own (S3).
 *
 * Writes: Life Atlas records in the almanac subtype only,
 * additions only — an entry is never edited or deleted by
 * this layer. This layer reads and writes no Spark record
 * and no Whole Record, and adds no field to either.
 */
(function (global) {
  "use strict";
  if (global.__sphereAlmanac) return;
  global.__sphereAlmanac = true;

  var Core = global.SphereAlmanacCore;
  var SUBTYPE = "almanac";

  var model = { loaded: false, read: "failed", entries: [] };

  /* ── the day, only from the published state (P1-1) ───── */

  /* The published coordinate carries its civil date at
   * gregorian.isoDate (a top-level civilDate stands only
   * on some shapes) — read it the way the family layer
   * does, with the same fallbacks. (This layer's first
   * build read the top level only and was saved by its
   * civil-today fallback; the thread layer's build caught
   * the same shape gating its acts shut, and both layers
   * are corrected together.) */
  function openedDay() {
    var coord = global.SOFCurrentTemporalCoordinate || null;
    if (!coord || typeof coord !== "object") return null;
    var p = coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
    var civil = coord.civilDate || (coord.gregorian && coord.gregorian.isoDate) || null;
    var patternDay = p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null);
    return {
      civilDate: typeof civil === "string" ? civil : null,
      patternYear: p.patternYear != null ? Number(p.patternYear) : null,
      patternDay: patternDay != null ? Number(patternDay) : null,
      moon: p.moon != null ? Number(p.moon) : null,
      moonDay: p.moonDay != null ? Number(p.moonDay) : null,
      isDayOutOfTime: p.isDayOutOfTime === true || coord.isDayOutOfTime === true
    };
  }

  /* ── the repository road ─────────────────────────────── */

  function resolveRepository() {
    var helpers = global.CodexRecordHelpers;
    if (!helpers || typeof helpers.createRepositoryResolver !== "function") return Promise.resolve(null);
    return helpers.createRepositoryResolver()().then(function (repo) {
      return repo && typeof repo.query === "function" && typeof repo.put === "function" ? repo : null;
    }).catch(function () { return null; });
  }

  function loadModel() {
    return resolveRepository().then(function (repo) {
      if (!repo) { model = { loaded: true, read: "failed", entries: [] }; return model; }
      return repo.query({ subtype: SUBTYPE }).then(function (rows) {
        var entries = [];
        var damaged = 0;
        (Array.isArray(rows) ? rows : []).forEach(function (row) {
          var entry = Core ? Core.entryFromRecord(row) : null;
          if (!entry) return;
          if (entry.damaged) damaged += 1;
          entries.push(entry);
        });
        model = {
          loaded: true,
          read: damaged ? "partial" : "ok",
          entries: entries
        };
        return model;
      }).catch(function () {
        model = { loaded: true, read: "failed", entries: [] };
        return model;
      });
    });
  }

  /* ── the day stamp road (the day-notes conversion) ───── */

  function localNoonOfIso(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0);
  }

  function conversionForIso(iso) {
    var notes = global.CodexDayNotes;
    var noon = localNoonOfIso(iso);
    if (!notes || typeof notes.conversionForInstant !== "function" || !noon) return null;
    try { return notes.conversionForInstant(noon); } catch { return null; }
  }

  /* The stamp's own patternYear IS the anchor year (the
   * record helpers derive it in temporalFromConversion);
   * the window check reads the years from the stamps the
   * entries will carry, so the check and the stamp can
   * never disagree. */
  function stampForIso(iso) {
    var helpers = global.CodexRecordHelpers;
    var conversion = conversionForIso(iso);
    if (!helpers || typeof helpers.temporalFromConversion !== "function" || !conversion) return null;
    try { return helpers.temporalFromConversion(conversion); } catch { return null; }
  }

  function civilTodayIso() {
    var now = new Date();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function isoOf(year, month, day) {
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return year + "-" + pad(month) + "-" + pad(day);
  }

  /* ── the noting acts ─────────────────────────────────── */

  function act(text) {
    if (!Core) return Promise.resolve(null);
    var parsed = Core.parseActing(text);
    if (!parsed) return Promise.resolve(null);
    if (parsed.act === "unclear-note") {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.cannotTell] });
    }
    var today = openedDay();
    var todayIso = today && today.civilDate ? today.civilDate : civilTodayIso();
    /* The target day. */
    var targetIso = todayIso;
    if (parsed.dayText && parsed.dayText.toLowerCase() !== "today") {
      var named = Core.parseNamedDate(parsed.dayText);
      if (!named) return Promise.resolve({ state: "answer", lines: [Core.LINES.unclearDay] });
      if (named.year !== null) {
        targetIso = isoOf(named.year, named.month, named.day);
      } else {
        var thisYear = Number(todayIso.slice(0, 4));
        var candidate = isoOf(thisYear, named.month, named.day);
        if (candidate > todayIso) candidate = isoOf(thisYear - 1, named.month, named.day);
        targetIso = candidate;
      }
    }
    if (targetIso > todayIso) {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.futureDay] });
    }
    /* P2-6's window: the current and previous Pattern year,
     * read from the stamps themselves — the same road the
     * entry will be kept on. */
    var stamp = stampForIso(targetIso);
    var todayStamp = stampForIso(todayIso);
    var standingYear = todayStamp && typeof todayStamp.patternYear === "number" ? todayStamp.patternYear : null;
    var targetYear = stamp && typeof stamp.patternYear === "number" ? stamp.patternYear : null;
    if (!stamp || standingYear === null || targetYear === null) {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.noRoad] });
    }
    if (targetYear < standingYear - 1 || targetYear > standingYear) {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.tooOld] });
    }
    return resolveRepository().then(function (repo) {
      if (!repo) return { state: "answer", lines: [Core.LINES.noRoad] };
      var record = {
        type: "event",
        subtype: SUBTYPE,
        title: "Almanac: " + parsed.words.slice(0, 60),
        summary: parsed.words,
        temporal: stamp,
        tags: [SUBTYPE],
        payload: { words: parsed.words, writtenOnCivilDate: todayIso },
        provenance: { sourceType: "sphere-almanac", sourceId: "living-time-sphere.html#almanac" },
        privacy: { visibility: "private", containsPersonalData: true }
      };
      return repo.put(record).then(function (saved) {
        var helpers = global.CodexRecordHelpers;
        if (helpers && typeof helpers.notifyRecordsChanged === "function" && saved && saved.id) {
          try { helpers.notifyRecordsChanged({ source: "sphere-almanac", recordId: saved.id }); } catch { /* the reload below still stands */ }
        }
        return loadModel().then(function () {
          return {
            state: "answer",
            lines: [
              Core.keptConfirmation(targetIso, parsed.words, targetIso !== todayIso, todayIso),
              Core.LINES.keptWhere
            ]
          };
        });
      }).catch(function () {
        return { state: "answer", lines: [Core.LINES.noRoad] };
      });
    });
  }

  /* ── the askings ─────────────────────────────────────── */

  function ask(text) {
    if (!Core) return null;
    var intent = Core.parseAsking(text);
    if (!intent) return null;
    var day = openedDay();
    return Core.answerAsking(intent, {
      entries: model.entries,
      read: model.loaded ? model.read : "failed",
      day: day,
      standingYear: day ? day.patternYear : null
    });
  }

  /* The day's almanac lines for the answering layer's day
   * answer: the entries in their words with their
   * written-on lines, and a damaged entry named as
   * unreadable on its day (S3). A failed read names itself
   * as one line rather than darkening the whole answer. */
  function entriesForDay(day) {
    if (!Core || !day || !day.civilDate) return { lines: [], damaged: 0 };
    if (!model.loaded || model.read === "failed") {
      return { lines: [Core.LINES.unreadable], damaged: 0 };
    }
    var found = Core.dayLines(model.entries, day.civilDate);
    var lines = found.lines.slice();
    if (found.damaged === 1) lines.push("One almanac entry on this day cannot be read.");
    else if (found.damaged > 1) lines.push(found.damaged + " almanac entries on this day cannot be read.");
    return { lines: lines, damaged: found.damaged };
  }

  /* ── boot ────────────────────────────────────────────── */

  function boot() {
    loadModel();
    global.addEventListener("sof:life-atlas-records-changed", function () { loadModel(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  global.SphereAlmanac = Object.freeze({
    act: act,
    ask: ask,
    entriesForDay: entriesForDay,
    model: function () {
      return { loaded: model.loaded, read: model.read, entries: model.entries.slice() };
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
