/*
 * sphere-corrections.js — Correction Honoured, the hands.
 *
 * Adopted by Aaron's word, Dec 3, 2026. The mouth — what a
 * correction is and how a day tells it — is the pure core,
 * sphere-corrections-core.js (global SphereCorrectionsCore).
 * This layer is only the record:
 *
 *   - It reads the keeper's corrections through the Life
 *     Atlas repository, one query by their own subtype
 *     ("day-correction"), and keeps the model for the
 *     answering layer's day answer.
 *   - It writes a correction mark when a correction act
 *     lands on this page — the Spark's confirmed take-off
 *     and move proposals, and the Day Details panel's
 *     remove and postpone writes call noteCorrection()
 *     after their own write stands. The mark is a Life
 *     Atlas record, type "milestone", subtype
 *     "day-correction", stamped with the corrected day by
 *     the standing day-notes builders, exactly as the
 *     family days are stamped. Marks are append-only:
 *     putting a plan back does not unmake the correction,
 *     and no road here deletes or edits a mark.
 *   - Beside the mark, the correction is also entered on
 *     the standing witness road (CodexMemory.recordWitness,
 *     the same call the standing completion write makes),
 *     fail-soft: the day stands witnessed in the memory
 *     ledger too. That ledger is its own store; nothing
 *     here reads or writes the Spark record or the Whole
 *     Record, and this layer's tests guard that by source.
 *
 * A failed road writes nothing and says nothing false: the
 * correction itself already stood in the planner before
 * this layer was called, and noteCorrection reports its
 * own failure plainly to its caller, which ignores it —
 * a correction is never blocked by its mark.
 */
(function (global) {
  "use strict";
  if (global.__sphereCorrections) return;
  global.__sphereCorrections = true;

  var Core = global.SphereCorrectionsCore || null;
  var Helpers = global.CodexRecordHelpers || null;
  var resolveRepository = Helpers && typeof Helpers.createRepositoryResolver === "function"
    ? Helpers.createRepositoryResolver()
    : function () { return Promise.resolve(null); };

  var SUBTYPE = "day-correction";
  var SOURCE_ID = "living-time-sphere.html#corrections";

  /* ── the model ─────────────────────────────────────────── */

  var model = { entries: [], read: "ok", loaded: false };
  var modelPromise = null;

  function loadModel() {
    if (modelPromise) return modelPromise;
    modelPromise = resolveRepository().then(function (repo) {
      if (!repo || typeof repo.query !== "function") {
        model = { entries: [], read: "failed", loaded: true };
        return model;
      }
      return Promise.resolve(repo.query({ subtype: SUBTYPE })).then(function (rows) {
        var entries = [];
        var damaged = 0;
        (rows || []).forEach(function (record) {
          var entry = Core ? Core.entryFromRecord(record) : null;
          if (!entry) return;
          entries.push(entry);
          if (entry.damaged) damaged++;
        });
        model = { entries: entries, read: damaged ? "partial" : "ok", loaded: true };
        return model;
      });
    }).catch(function () {
      model = { entries: [], read: "failed", loaded: true };
      return model;
    }).then(function (m) {
      modelPromise = null;
      return m;
    });
    return modelPromise;
  }

  function reload() {
    modelPromise = null;
    return loadModel();
  }

  /* ── the record building (the day-notes road) ──────────── */

  /* The Atlas stamp for a civil date, through the standing
   * day-notes conversion at local noon — the same road the
   * family days are stamped by. */
  function stampFor(civilIso) {
    var DN = global.CodexDayNotes || null;
    var HelpersNow = global.CodexRecordHelpers || null;
    if (!DN || typeof DN.conversionForInstant !== "function" ||
        !HelpersNow || typeof HelpersNow.temporalFromConversion !== "function") {
      return null;
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(civilIso || "");
    if (!m) return null;
    var instant = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    var conversion = DN.conversionForInstant(instant);
    if (!conversion) return null;
    return HelpersNow.temporalFromConversion(conversion, instant);
  }

  function notifyChanged(recordId) {
    var H = global.CodexRecordHelpers || null;
    if (H && typeof H.notifyRecordsChanged === "function") {
      H.notifyRecordsChanged({ source: "sphere-corrections", recordId: recordId || null });
    }
  }

  /*
   * noteCorrection({ civilDate, act, title, toCivilDate })
   * — the one write. Called by the correction acts after
   * their own write stands. Resolves true when the mark
   * stands in the record, false when the road failed; the
   * caller never blocks on it. The payload carries the
   * civil date and, from the standing stamp, the Pattern
   * year and day of the corrected day, so the answering
   * layer matches on kept fields alone.
   */
  function noteCorrection(note) {
    if (!Core || !note) return Promise.resolve(false);
    var act = typeof note.act === "string" ? note.act : "";
    var title = typeof note.title === "string" ? note.title.trim().replace(/\s+/g, " ") : "";
    var civilDate = typeof note.civilDate === "string" ? note.civilDate : "";
    var toCivilDate = typeof note.toCivilDate === "string" ? note.toCivilDate : null;
    if ((act !== "moved" && act !== "removed" && act !== "words") || !title || !/^\d{4}-\d{2}-\d{2}$/.test(civilDate)) {
      return Promise.resolve(false);
    }
    if (act === "moved" && !toCivilDate) return Promise.resolve(false);
    var temporal = stampFor(civilDate);
    if (!temporal) return Promise.resolve(false);
    var stamp = temporal.remnant13Moons || temporal;
    var record = {
      type: "milestone",
      subtype: SUBTYPE,
      title: "Corrected: " + title,
      summary: "A correction stood on this day: " + title + ".",
      temporal: temporal,
      tags: [SUBTYPE],
      payload: {
        act: act,
        title: title,
        civilDate: civilDate,
        patternYear: typeof stamp.patternYear === "number" ? stamp.patternYear : null,
        patternDay: typeof stamp.patternDay === "number" ? stamp.patternDay : null,
        toCivilDate: toCivilDate,
        at: new Date().toISOString()
      },
      provenance: {
        sourceType: "sphere-corrections",
        sourceId: SOURCE_ID,
        calculationAuthority: "PatternCalendar"
      },
      privacy: { visibility: "private", containsPersonalData: true }
    };
    return resolveRepository().then(function (repo) {
      if (!repo || typeof repo.put !== "function") return false;
      return Promise.resolve(repo.put(record)).then(function (saved) {
        notifyChanged(saved && saved.id);
        /* The standing witness road, fail-soft, exactly as
         * the completion write keeps it: the correction is
         * an act on the day, and the day stands witnessed. */
        try {
          var memory = global.CodexMemory || null;
          if (memory && typeof memory.recordWitness === "function") {
            void memory.recordWitness({ date: civilDate, label: "Corrected: " + title });
          }
        } catch (err) { /* the mark stands without the witness write */ }
        return reload().then(function () { return true; });
      }).catch(function () { return false; });
    }).catch(function () { return false; });
  }

  /* The correction lines standing on a day, for the
   * answering layer's day answer. Nothing here is spoken
   * unasked; these lines stand inside a day the keeper
   * opened, beside its witnessed line. */
  function forDay(day) {
    if (!Core || !day || !model.loaded) return [];
    return Core.linesForDay(model.entries, day);
  }

  function hasCorrection(day) {
    if (!Core || !day || !model.loaded) return false;
    return Core.hasCorrectionOn(model.entries, day);
  }

  /* ── boot and the change events ────────────────────────── */

  function boot() {
    if (!Core) return;
    void loadModel();
    setInterval(function () {
      if (!model.loaded) void loadModel();
    }, 1500);
  }

  global.addEventListener("sof:life-atlas-records-changed", function () { void reload(); });

  global.SphereCorrections = Object.freeze({
    noteCorrection: noteCorrection,
    forDay: forDay,
    hasCorrection: hasCorrection,
    model: function () { return model; }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
