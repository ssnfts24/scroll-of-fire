/*
 * oracle-readings.js, the Oracle's memory: the kept readings log.
 *
 * Aaron, Dec 1, 2026: "The Spark should remember it, so the
 * Sphere should remember it too."
 *
 * Until this module, a Genesis Oracle reading was computed,
 * shown, and gone, only birth profiles were kept, in the
 * Oracle's own drawer, where neither the Spark nor the Sphere
 * ever looked. A reading is a record of a day, and on this site
 * records of days live in the keeper's local record family ,
 * the road signs took first (the plain local mirror
 * "sof.signs.v1", the SignsLog shape, read by the Spark's lens
 * and by the Sphere's sign markers). Readings take the same
 * road, in the same shape family, under the same laws:
 *
 *   - The mirror is "sof.oracle-readings.v1": an array of
 *     entries { id, kind, civilDate, patternYear, patternDay,
 *     moon, moonDay, moonName, intercalary, birthMoon,
 *     birthDay, birthTone, toneToday, headline, intention,
 *     at }, the day's Pattern coordinate computed by the
 *     canonical calendar at the moment of keeping, the reading's
 *     own headline in plain words, and the keeper's named
 *     intention when the close asked for one.
 *   - Additions only. This module exposes no erase, edit, or
 *     clear function, the refusal the Acting Spark makes in
 *     words ("I can add, but I won't erase") is made here in
 *     shape. Keeping a reading appends one entry; nothing that
 *     stands is ever rewritten by a later keep.
 *   - The Whole Record is not implicated: the passport string
 *     holds the Spark whole, identity and what it carries ,
 *     and its own law keeps records of days out of it. The
 *     readings log stands beside it, untouched and untouching,
 *     and a test pins exactly that (tests/oracle-readings
 *     .test.js, the Update Gate line).
 *   - Recurrences surface as observations with counts and
 *     dates, never verdicts, the signs law, kept.
 *
 * The core is pure (entries in, facts out) but for the storage
 * its caller injects, so the whole log is testable off the page.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GenesisOracleReadings = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  const LOG_KEY = "sof.oracle-readings.v1";
  const LOG_VERSION = "oracle-readings/1.0.0";
  const MAX_ENTRIES = 400;

  /* ── cleaning ───────────────────────────────────────────── */

  function cleanText(value, max) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, max || 500);
  }

  function cleanInt(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  function cleanCoordInt(value, lo, hi) {
    const n = cleanInt(value);
    if (n == null) return null;
    return n >= lo && n <= hi ? n : null;
  }

  /*
   * One kept reading, normalized. A reading with no headline
   * is no reading (the log's own rule, as a sign with no words
   * is no sign); a reading with no Pattern day still stands by
   * its civil date, a Day Out of Time reading is a real
   * reading, kept as one, flagged intercalary.
   */
  function normalizeEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    const headline = cleanText(raw.headline, 300);
    if (!headline) return null;
    const kind = raw.kind === "birth" ? "birth" : "mirror";
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : null,
      kind,
      civilDate: typeof raw.civilDate === "string" ? raw.civilDate : null,
      patternYear: cleanInt(raw.patternYear),
      patternDay: cleanCoordInt(raw.patternDay, 1, 366),
      moon: cleanCoordInt(raw.moon, 1, 13),
      moonDay: cleanCoordInt(raw.moonDay, 1, 28),
      moonName: cleanText(raw.moonName, 80) || null,
      intercalary: raw.intercalary === true,
      birthMoon: cleanCoordInt(raw.birthMoon, 1, 13),
      birthDay: cleanCoordInt(raw.birthDay, 1, 28),
      birthTone: cleanCoordInt(raw.birthTone, 1, 13),
      toneToday: cleanCoordInt(raw.toneToday, 1, 13),
      headline,
      intention: cleanText(raw.intention, 300) || null,
      at: typeof raw.at === "string" ? raw.at : null
    };
  }

  function normalizeLog(raw) {
    let parsed = raw;
    if (typeof raw === "string") {
      try { parsed = JSON.parse(raw); } catch { return []; }
    }
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry).filter(Boolean).slice(-MAX_ENTRIES);
  }

  /*
   * Build the entry for a reading being kept now. `result` is
   * the engine's own output; `kind` says which face of the
   * Oracle produced it. The coordinate stamped is the READING's
   * day, for a mirror reading, today; for a birth reading, the
   * day the reading is kept (its birth coordinate rides in the
   * birthMoon/birthDay fields). The headline is plain words a
   * stranger can read cold.
   */
  function buildEntry({ result, kind, intention, now }) {
    if (!result || typeof result !== "object") return null;
    const mirror = result.dailyMirror || result.mirrorReading || null;
    const gate = mirror && mirror.dailyGate ? mirror.dailyGate : null;
    const pos = result.patternPosition || {};
    const core = result.coreSignature || {};
    const stamp = now instanceof Date ? now : new Date();

    const isMirror = kind !== "birth";
    const moon = isMirror && gate ? cleanInt(gate.moon) : cleanInt(pos.moonNumber);
    const moonDay = isMirror && gate ? cleanInt(gate.moonDay) : cleanInt(pos.dayInMoon);
    const patternDay = isMirror && gate ? cleanInt(gate.dayOf364) : cleanInt(pos.dayOfPatternYear);
    const patternYear = isMirror && gate ? cleanInt(gate.patternYear) : cleanInt(pos.patternYear);
    const moonName = (isMirror && gate ? gate.moonName : pos.moonName) || null;
    const intercalary = isMirror && gate
      ? gate.moon == null || gate.dayOf364 == null
      : !pos.moonNumber;

    const toneToday = isMirror && gate ? cleanInt(gate.tone) : cleanInt(core.tone);
    const headline = isMirror
      ? `Daily Mirror · ${moonName || "a day outside the count"} · Day ${moonDay != null ? moonDay : "outside the count"} · Tone ${toneToday != null ? toneToday : "outside the count"}`
      : `Birth reading · born under ${pos.moonName || "a day outside the count"} · Day ${pos.dayInMoon != null ? pos.dayInMoon : "outside the count"} · Tone ${core.tone != null ? core.tone : "outside the count"}`;

    return normalizeEntry({
      id: `reading-${stamp.getTime()}-${Math.floor(Math.random() * 1e6)}`,
      kind: isMirror ? "mirror" : "birth",
      civilDate: isMirror && gate ? gate.civilDate : (result.input ? result.input.birthDate : null),
      patternYear,
      patternDay,
      moon,
      moonDay,
      moonName,
      intercalary,
      birthMoon: cleanInt(pos.moonNumber),
      birthDay: cleanInt(pos.dayInMoon),
      birthTone: cleanInt(core.tone),
      toneToday,
      headline,
      intention: intention || "",
      at: stamp.toISOString()
    });
  }

  /* ── the store (injected) ───────────────────────────────── */

  function readLog(storage) {
    if (!storage) return [];
    try {
      return normalizeLog(storage.getItem(LOG_KEY));
    } catch {
      return [];
    }
  }

  /* Append one entry. Additions only: the array that stands is
   * read, the new entry is pushed, the whole is written back ,
   * no entry is edited or removed by any road in this module. */
  function appendReading(storage, entry) {
    const clean = normalizeEntry(entry);
    if (!clean || !storage) return null;
    const log = readLog(storage);
    log.push(clean);
    try {
      storage.setItem(LOG_KEY, JSON.stringify(log.slice(-MAX_ENTRIES)));
    } catch {
      return null;
    }
    return clean;
  }

  /* ── reading the log back ───────────────────────────────── */

  function byDay(entries, patternYear, patternDay) {
    if (patternYear == null || patternDay == null) return [];
    return (entries || []).filter(
      (e) => e.patternDay === patternDay && e.patternYear === patternYear
    );
  }

  function byCivil(entries, civilDate) {
    if (!civilDate) return [];
    return (entries || []).filter((e) => e.civilDate === civilDate);
  }

  /* The same Moon-and-day in OTHER Pattern years, the
   * one-instrument line: what stands on this day elsewhere in
   * the keeper's own years. */
  function sameDayOtherYears(entries, entry) {
    if (!entry || entry.moon == null || entry.moonDay == null) return [];
    return (entries || []).filter(
      (e) =>
        e !== entry &&
        !(e.id && entry.id && e.id === entry.id) &&
        e.moon === entry.moon &&
        e.moonDay === entry.moonDay &&
        e.patternYear !== entry.patternYear
    );
  }

  /*
   * Recurrences, as observations: counted, dated, and left
   * uninterpreted. Kinds: a tone met again across kept mirror
   * readings; a Moon returned to; the same Pattern Day read in
   * more than one year. Fewer than two occurrences is not a
   * recurrence and is never dressed as one.
   */
  function recurrences(entries) {
    const list = (entries || []).filter(Boolean);
    const out = [];
    const tally = (keyOf, describe) => {
      const groups = new Map();
      for (const e of list) {
        const key = keyOf(e);
        if (key == null) continue;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(e);
      }
      for (const [key, group] of groups) {
        if (group.length < 2) continue;
        out.push({
          kind: describe.kind,
          key,
          count: group.length,
          years: Array.from(new Set(group.map((e) => e.patternYear).filter((y) => y != null))).sort(),
          text: describe.text(key, group)
        });
      }
    };
    tally(
      (e) => (e.kind === "mirror" && e.toneToday != null ? e.toneToday : null),
      {
        kind: "tone",
        text: (tone, group) =>
          `Tone ${tone} has stood in ${group.length} of your kept readings.`
      }
    );
    tally(
      (e) => (e.moon != null ? e.moon : null),
      {
        kind: "moon",
        text: (moon, group) =>
          `Moon ${moon}${group[0].moonName ? ` (${group[0].moonName})` : ""} has been read ${group.length} times in your kept readings.`
      }
    );
    tally(
      (e) => (e.patternDay != null ? e.patternDay : null),
      {
        kind: "pattern-day",
        text: (day, group) =>
          `Pattern Day ${day} has been read in ${new Set(group.map((e) => e.patternYear)).size} different years.`
      }
    );
    return out;
  }

  /* A plain summary a surface can speak without inventing:
   * how many readings stand, the latest one's headline and
   * day, and the recurrences. An empty log summarizes as
   * empty, surfaces say so plainly rather than filling in. */
  function summarize(entries) {
    const list = (entries || []).filter(Boolean);
    if (!list.length) return { count: 0, latest: null, recurrences: [] };
    const sorted = list.slice().sort((a, b) => String(a.at || "").localeCompare(String(b.at || "")));
    return {
      count: list.length,
      latest: sorted[sorted.length - 1],
      recurrences: recurrences(list)
    };
  }

  return Object.freeze({
    LOG_KEY,
    LOG_VERSION,
    MAX_ENTRIES,
    normalizeEntry,
    normalizeLog,
    buildEntry,
    readLog,
    appendReading,
    byDay,
    byCivil,
    sameDayOtherYears,
    recurrences,
    summarize
  });
});
