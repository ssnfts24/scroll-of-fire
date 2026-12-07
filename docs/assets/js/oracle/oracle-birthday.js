/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE GENESIS DAY RECORD (Dec 5, 2026)

   The birthday, set on the calendar: one standing record per
   Genesis profile, kept on the device in the Oracle's own
   log (sof.oracle-genesis-day.v1), additions-only in spirit:
   the same coordinate set again stands exactly as it stood;
   a corrected birth input makes a new profile, and its
   record stands beside the old, never over it.

   The next Genesis Day's civil date is counted by the
   calendar authority itself, walking civil days until the
   calendar places a day on the birth Pattern Day. The walk
   is bounded; a walk that finds nothing returns null rather
   than a guessed date.
   ════════════════════════════════════════════════════════════ */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (root) root.GenesisOracleBirthday = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : null), function () {
  "use strict";

  var LOG_KEY = "sof.oracle-genesis-day.v1";
  var LOG_VERSION = 1;

  function cleanInt(value, lo, hi) {
    var n = Number(value);
    if (!Number.isFinite(n)) return null;
    n = Math.trunc(n);
    return n >= lo && n <= hi ? n : null;
  }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== "object") return null;
    var profileId = typeof raw.profileId === "string" && raw.profileId ? raw.profileId : null;
    var birthPatternDay = cleanInt(raw.birthPatternDay, 1, 364);
    if (!profileId || birthPatternDay == null) return null;
    return {
      version: LOG_VERSION,
      profileId: profileId,
      birthCivilDate: typeof raw.birthCivilDate === "string" ? raw.birthCivilDate : null,
      birthMoon: cleanInt(raw.birthMoon, 1, 13),
      birthDay: cleanInt(raw.birthDay, 1, 28),
      birthPatternDay: birthPatternDay,
      moonName: typeof raw.moonName === "string" ? raw.moonName : null,
      setAt: typeof raw.setAt === "string" ? raw.setAt : null
    };
  }

  function readRecords(storage) {
    if (!storage) return [];
    try {
      var raw = storage.getItem(LOG_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      var list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.records) ? parsed.records : []);
      return list.map(normalizeRecord).filter(Boolean);
    } catch (e) {
      return [];
    }
  }

  function writeRecords(storage, records) {
    try { storage.setItem(LOG_KEY, JSON.stringify({ version: LOG_VERSION, records: records })); } catch (e) {}
  }

  /* One standing record per profile: the same profile set
     with the same coordinate stands exactly as it stands;
     a changed coordinate replaces that profile's record
     (a correction, spoken in the open by the asking), and
     every other profile's record is untouched. */
  function setBirthday(storage, record) {
    var clean = normalizeRecord(record);
    if (!storage || !clean) return null;
    var records = readRecords(storage);
    var existing = null;
    for (var i = 0; i < records.length; i++) if (records[i].profileId === clean.profileId) existing = records[i];
    if (existing && existing.birthPatternDay === clean.birthPatternDay && existing.birthCivilDate === clean.birthCivilDate) {
      return existing;
    }
    records = records.filter(function (r) { return r.profileId !== clean.profileId; });
    records.push(clean);
    writeRecords(storage, records);
    return clean;
  }

  function recordForProfile(storage, profileId) {
    if (!profileId) return null;
    return readRecords(storage).find((r) => r.profileId === profileId) || null;
  }

  /*
   * Days around the ring from today's Pattern Day to the
   * birth Pattern Day: 0 when today IS the Genesis Day.
   */
  function daysUntil(todayPatternDay, birthPatternDay) {
    const t = cleanInt(todayPatternDay, 1, 366);
    const b = cleanInt(birthPatternDay, 1, 364);
    if (t == null || b == null) return null;
    return ((b - t) % 364 + 364) % 364;
  }

  /*
   * The civil date of the next Genesis Day, counted by the
   * calendar authority itself: walk forward from today one
   * civil day at a time until the calendar places a day on
   * the birth Pattern Day. `calendar` is the canonical
   * PatternCalendar; `fromCivilISO` is today's civil date in
   * the keeper's zone; `timeZone` theirs. The walk is
   * bounded (a Pattern year plus the Day Out of Time and a
   * leap day's slack), and a walk that finds nothing returns
   * null rather than a guessed date.
   */
  function nextGenesisCivilDate({ calendar, fromCivilISO, timeZone, birthPatternDay }) {
    const ahead = daysUntilPatternDay(calendar, fromCivilISO, timeZone, birthPatternDay);
    if (ahead == null) return null;
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromCivilISO || "");
    if (!parts) return null;
    const cursor = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])));
    cursor.setUTCDate(cursor.getUTCDate() + ahead.civilSteps);
    const iso = cursor.toISOString().slice(0, 10);
    return { iso, inDays: ahead.ringDays, civilSteps: ahead.civilSteps };
  }

  function daysUntilPatternDay(calendar, fromCivilISO, timeZone, birthPatternDay) {
    if (!calendar || typeof calendar.fromCivilDate !== "function") return null;
    const today = calendar.fromCivilDate({ date: fromCivilISO, timeZone, boundaryMode: "midnight" });
    if (!today || !today.dayOfPatternYear) return null;
    const ringDays = daysUntil(today.dayOfPatternYear, birthPatternDay);
    if (ringDays == null) return null;
    if (ringDays === 0) return { ringDays: 0, civilSteps: 0 };
    const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromCivilISO || "");
    if (!parts) return null;
    const cursor = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])));
    for (let step = 1; step <= 400; step += 1) {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      const iso = cursor.toISOString().slice(0, 10);
      const placed = calendar.fromCivilDate({ date: iso, timeZone, boundaryMode: "midnight" });
      if (placed && placed.dayOfPatternYear === birthPatternDay) {
        return { ringDays, civilSteps: step };
      }
    }
    return null;
  }

  /*
   * The count of a life against the ring (the Oracle Upgrade,
   * Dec 6, 2026). Days lived is plain civil arithmetic between
   * the two civil dates. Returns behind, how many times the
   * Pattern has come round to the birth Pattern Day since the
   * birth, is counted by Pattern years: the calendar places
   * each Pattern Day exactly once in each Pattern year (the
   * Day Out of Time and the Deep Time Day stand outside the
   * count, after day 364), so the years strictly between the
   * birth's year and today's year hold one return each, and
   * today's year holds its return when today stands on or past
   * the birth day in the ring (an intercalary today stands
   * past every counted day). The next return's date comes
   * from nextGenesisCivilDate, the calendar's own walk,
   * never from dividing days by 364. Anything unresolvable
   * returns null rather than a guessed count.
   */
  function countReturns({ calendar, birthCivilISO, birthPatternDay, timeZone, todayISO }) {
    if (!calendar || typeof calendar.fromCivilDate !== "function") return null;
    const b = cleanInt(birthPatternDay, 1, 364);
    const bp = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthCivilISO || "");
    const tp = /^(\d{4})-(\d{2})-(\d{2})$/.exec(todayISO || "");
    if (b == null || !bp || !tp) return null;
    const birthMs = Date.UTC(Number(bp[1]), Number(bp[2]) - 1, Number(bp[3]));
    const todayMs = Date.UTC(Number(tp[1]), Number(tp[2]) - 1, Number(tp[3]));
    if (!(todayMs > birthMs)) return null;
    const daysLived = Math.round((todayMs - birthMs) / 86400000);
    const birthPlaced = calendar.fromCivilDate({ date: birthCivilISO, timeZone, boundaryMode: "midnight" });
    const todayPlaced = calendar.fromCivilDate({ date: todayISO, timeZone, boundaryMode: "midnight" });
    if (!birthPlaced || !todayPlaced || birthPlaced.dayOfPatternYear !== b) return null;
    if (birthPlaced.patternYear == null || todayPlaced.patternYear == null) return null;
    let behind = 0;
    if (todayPlaced.patternYear > birthPlaced.patternYear) {
      behind = todayPlaced.patternYear - birthPlaced.patternYear - 1;
      const thisYearPassed = todayPlaced.dayOfPatternYear == null || todayPlaced.dayOfPatternYear >= b;
      if (thisYearPassed) behind += 1;
    }
    const next = nextGenesisCivilDate({ calendar, fromCivilISO: todayISO, timeZone, birthPatternDay: b });
    if (!next) return null;
    return {
      daysLived,
      behind,
      nextISO: next.iso,
      nextInDays: next.civilSteps,
      nextIsToday: next.iso === todayISO
    };
  }

  return Object.freeze({
    LOG_KEY,
    LOG_VERSION,
    normalizeRecord,
    readRecords,
    setBirthday,
    recordForProfile,
    daysUntil,
    nextGenesisCivilDate,
    countReturns
  });
});
