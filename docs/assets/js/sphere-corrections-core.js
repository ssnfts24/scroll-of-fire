"use strict";

/*
 * sphere-corrections-core.js — Correction Honoured, the mouth.
 *
 * Adopted by Aaron's word, Dec 3, 2026 ("As for your other
 * ideas of additions. Add all of them."): when a keeper
 * corrects a day — moves an act to another day, takes one
 * off, fixes its words — the day STAYS witnessed. A
 * correction is itself an act on the day, and it is marked
 * as one in the day's own telling: "corrected" stands
 * beside "witnessed", never as a stain. Nothing about a
 * correction unwitnesses a day, shames it, or ranks it
 * below an uncorrected day; the telling states what was
 * corrected, in plain words, and that is all.
 *
 * The marks ride the same road as the family days: Life
 * Atlas records in the keeper's own record on their device
 * (type "milestone", subtype "day-correction"), written
 * only by the correction acts themselves, through the
 * repository. They are the keeper's record of their own
 * acts — never the Spark's carries, never in the Whole
 * Record. This core is pure: no storage, no DOM, no
 * network, no writes. It converts no instant into a day:
 * a correction record carries the civil date (and, when
 * the standing stamp gives them, the Pattern year and day)
 * of the day it corrects, and matching is equality on
 * those kept fields, nothing more.
 *
 * The day ritual's order is untouched by this stage: a
 * correction can raise an unwitnessed day to witnessed in
 * the telling (any touch witnesses a day — the Nov 23,
 * 2026 ruling), and it never lowers a closed day, never
 * reorders closed > opened > witnessed > unopened. The
 * answering layer makes that one upgrade; this core only
 * names the corrections that stand on a day.
 *
 * Damage rule, as everywhere on this Sphere: a correction
 * whose kept fields cannot be read is never told and never
 * placed on a guessed day.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SphereCorrectionsCore = api;
})(typeof window !== "undefined" ? window : null, function () {

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function cleanText(value) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  }
  function cleanInt(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }
  function cleanKind(value) {
    const k = typeof value === "string" ? value.trim().toLowerCase() : "";
    return k === "moved" || k === "removed" || k === "words" ? k : null;
  }

  function civilWords(iso) {
    if (typeof iso !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return MONTH_NAMES[month - 1] + " " + day + ", " + m[1];
  }

  /*
   * One correction, normalized from its Life Atlas record.
   * The payload is the truth: { act, title, civilDate,
   * patternYear, patternDay, toCivilDate }. A record whose
   * act or title cannot be read, or that carries no day to
   * stand on (neither a civil date nor a Pattern year and
   * day), is damaged — kept in the model as damaged, never
   * told, never guessed at.
   */
  function entryFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    if (record.subtype !== "day-correction") return null;
    const payload = record.payload || {};
    const act = cleanKind(payload.act);
    const title = cleanText(payload.title);
    const civilDate = typeof payload.civilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.civilDate)
      ? payload.civilDate : null;
    const patternYear = cleanInt(payload.patternYear);
    const patternDay = cleanInt(payload.patternDay);
    const toCivilDate = typeof payload.toCivilDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.toCivilDate)
      ? payload.toCivilDate : null;
    let damaged = false;
    if (!act || !title) damaged = true;
    if (!civilDate && (patternYear == null || patternDay == null)) damaged = true;
    if (act === "moved" && !toCivilDate) damaged = true;
    return {
      id: typeof record.id === "string" && record.id ? record.id : null,
      act: damaged ? null : act,
      title: damaged ? (title || null) : title,
      civilDate: damaged ? null : civilDate,
      patternYear: damaged ? null : patternYear,
      patternDay: damaged ? null : patternDay,
      toCivilDate: damaged ? null : toCivilDate,
      at: typeof payload.at === "string" ? payload.at : (typeof record.createdAt === "string" ? record.createdAt : null),
      damaged
    };
  }

  function isCorrectionRecord(record) {
    return !!record && typeof record === "object" && record.subtype === "day-correction";
  }

  /* Does this correction stand on the given day? The day
   * is the answering layer's descriptor { civilDate,
   * patternYear, patternDay }. Equality on the kept
   * fields only — a correction is never moved onto a day
   * it does not name. */
  function standsOn(entry, day) {
    if (!entry || entry.damaged || !day) return false;
    if (entry.civilDate && day.civilDate) return entry.civilDate === day.civilDate;
    if (entry.patternYear != null && entry.patternDay != null &&
        day.patternYear != null && day.patternDay != null) {
      return entry.patternYear === day.patternYear && entry.patternDay === day.patternDay;
    }
    return false;
  }

  /* The day's telling for one correction: honoured words,
   * no stain language, the act named as the keeper's own. */
  function lineFor(entry) {
    if (!entry || entry.damaged) return null;
    const title = "“" + entry.title + "”";
    if (entry.act === "moved") {
      const to = civilWords(entry.toCivilDate) || entry.toCivilDate;
      return "Corrected on this day: " + title + " was moved to " + to + ". The day stands witnessed by the correction.";
    }
    if (entry.act === "removed") {
      return "Corrected on this day: " + title + " was taken off this day. The day stands witnessed by the correction.";
    }
    return "Corrected on this day: the words of " + title + " were changed. The day stands witnessed by the correction.";
  }

  /* Every correction line standing on a day, in the order
   * they were made (the record's own order, then by kept
   * time when it stands). */
  function linesForDay(entries, day) {
    const lines = [];
    for (const entry of Array.isArray(entries) ? entries : []) {
      if (!standsOn(entry, day)) continue;
      const line = lineFor(entry);
      if (line) lines.push(line);
    }
    return lines;
  }

  function hasCorrectionOn(entries, day) {
    return (Array.isArray(entries) ? entries : []).some((e) => standsOn(e, day));
  }

  return {
    entryFromRecord,
    isCorrectionRecord,
    standsOn,
    lineFor,
    linesForDay,
    hasCorrectionOn,
    civilWords
  };
});
