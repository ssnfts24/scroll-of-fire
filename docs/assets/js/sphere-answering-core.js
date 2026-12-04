"use strict";

/*
 * sphere-answering-core.js — the Answering Sphere's mouth.
 *
 * Sphere Evolution Programme, Stage 1 (Direction 2: a Sphere
 * that answers), built to the fail-proofed design in
 * sphere-evolution-failproof-part1-2026-12-02.md, changes
 * P1-1 to P1-6, which are law here:
 *
 *   P1-1, the midnight fence. This core NEVER converts a
 *   date. It holds no calendar, calls no fromCivilDate, and
 *   knows no boundary mode — sunset or any other. The day it
 *   answers for is handed to it as a descriptor read from
 *   the Canonical Living State the Sphere itself is showing,
 *   built at local midnight by the one pipeline. An answer
 *   about the wrong day, spoken confidently, is the worst
 *   failure this stage could ship; this shape makes it
 *   impossible here. (A read path that does carry a sunset
 *   fallback — day-notes.js' conversionForInstant, used when
 *   no cursor stands on a page — is named as a defect found
 *   in the stage's build record. This layer never uses it:
 *   on the Sphere page the cursor always stands.)
 *
 *   P1-2, the answer shape and its cap. One line for the
 *   witnessed state; the keeper's own words grouped by kind,
 *   at most five per kind, the rest counted and reachable by
 *   asking "show me all of them"; repeats as counts and
 *   dates, at most five dates named; a closing line only
 *   when something stands open. The spoken form is short:
 *   the witnessed line and the repeat counts, then "the
 *   rest is on the screen", unless the keeper asks "read
 *   it all". Repeat finding reads an index built once per
 *   record change, never a scan per Ask.
 *
 *   P1-3, three distinct truths. Empty, damaged, and
 *   unreadable are different answers. "Nothing is kept for
 *   this day" is said only when the record was read whole
 *   and holds nothing. A damaged entry is never repaired,
 *   guessed at, or quietly dropped by this layer.
 *
 *   P1-4, the askings, whole set. Named in parseAsking
 *   below; each works spoken or typed; each is answered
 *   from the record alone. No settings, no options, no
 *   menu of question kinds.
 *
 *   P1-5, repeats without verdict creep. A repeat is the
 *   same sign in the keeper's exact words on at least two
 *   different days. Near matches are never merged. Shared
 *   words are labelled "signs sharing a word", never
 *   repeats. Counts and dates only: no "often", no
 *   "always", no verdicts.
 *
 *   P1-6, local-only honesty. Signs are kept on this
 *   device (Slice 2, travelling signs, is absent on main).
 *   An answer that rests on signs carries the line "Signs
 *   are kept on this device." When this device holds no
 *   signs at all, the answer says so as a fact about the
 *   device, never as a fact about the day.
 *
 * Correction Honoured (Dec 3, 2026; Aaron: "Add all of
 * them."): the day's correction lines, pre-rendered by the
 * corrections layer, stand in the answer immediately after
 * the witnessed line — see (1b) in answerForDay. The
 * witness upgrade itself (a correction witnesses its day)
 * is the layer's act, in sphere-answering.js: it raises
 * "unmarked"/"unknown" to "witnessed" only, so the ritual
 * order closed > opened > witnessed > unopened is never
 * reordered and a closed day is never lowered by it.
 *
 * This core is pure: no storage, no DOM, no network, no
 * writes of any kind. The browser layer
 * (sphere-answering.js) reads the record through the
 * sanctioned roads and hands the pieces here. Nothing in
 * this stage adds a Whole Record field or writes a record,
 * so the Spark Update Gate round-trip is untouched by
 * construction and still proven at the stage boundary.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SphereAnswering = api;
})(typeof window !== "undefined" ? window : null, function () {

  const CAP_PER_KIND = 5;
  const CAP_REPEAT_DATES = 5;
  const CAP_MOON_DAYS = 10;

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  /* ── small cleaners (the sign log's own rules) ─────────── */

  function cleanWords(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function cleanInt(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  /* One sign, normalized from either road (the Life Atlas
   * record shape or the sof.signs.v1 mirror shape) — the
   * same normalization the sign markers layer keeps. A sign
   * with no words is no sign. */
  function normalizeSign(raw) {
    if (!raw || typeof raw !== "object") return null;
    const words = cleanWords(raw.words);
    if (!words) return null;
    let patternDay = cleanInt(raw.patternDay);
    if (patternDay != null && (patternDay < 1 || patternDay > 366)) patternDay = null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : null,
      words,
      civilDate: typeof raw.civilDate === "string" ? raw.civilDate : null,
      patternYear: cleanInt(raw.patternYear),
      patternDay,
      moon: cleanInt(raw.moon),
      moonDay: cleanInt(raw.moonDay),
      moonName: typeof raw.moonName === "string" ? raw.moonName : null,
      intercalary: raw.intercalary === true,
      at: typeof raw.at === "string" ? raw.at : null
    };
  }

  function isSignRecord(record) {
    if (!record || typeof record !== "object") return false;
    if (record.subtype === "sign") return true;
    if (Array.isArray(record.tags) && record.tags.includes("sign")) return true;
    return false;
  }

  function signFromRecord(record) {
    if (!record || typeof record !== "object") return null;
    const rawTemporal = record.temporal || {};
    const temporal = rawTemporal.remnant13Moons || rawTemporal;
    const payload = record.payload || {};
    return normalizeSign({
      id: record.id,
      words: payload.words || payload.text || record.title,
      civilDate: rawTemporal.civilDate || (rawTemporal.gregorian && rawTemporal.gregorian.isoDate) || payload.civilDate,
      patternYear: temporal.patternYear,
      patternDay: temporal.patternDay,
      moon: temporal.moon,
      moonDay: temporal.moonDay,
      moonName: temporal.moonName || payload.moonName,
      intercalary: temporal.intercalary === true || temporal.isDayOutOfTime === true,
      at: payload.at || record.createdAt
    });
  }

  /* A day note, from its Life Atlas record: the keeper's
   * words are the note's body (summary), its first line the
   * title when no body stands. */
  function isDayNoteRecord(record) {
    return !!record && record.type === "note" && record.subtype === "day-note";
  }
  function noteFromRecord(record) {
    if (!isDayNoteRecord(record)) return null;
    const words = cleanWords(record.summary) || cleanWords(record.title);
    if (!words) return null;
    const temporal = record.temporal || {};
    return {
      id: typeof record.id === "string" && record.id ? record.id : null,
      words,
      civilDate: typeof temporal.civilDate === "string" ? temporal.civilDate : null,
      patternYear: cleanInt(temporal.patternYear),
      patternDay: cleanInt(temporal.patternDay),
      at: typeof record.createdAt === "string" ? record.createdAt : null
    };
  }

  /* ── day naming (no conversion anywhere) ───────────────── */

  /* A civil date string ("2026-12-02") in plain words.
   * Pure string work on the recorded date itself. */
  function civilWords(iso) {
    if (typeof iso !== "string") return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    return MONTH_NAMES[month - 1] + " " + day + ", " + m[1];
  }

  /* The day's own line, from the descriptor the pipeline
   * published. A day outside the count is named as such and
   * never given a Pattern Day number. */
  function dayLine(day) {
    if (!day) return "this day";
    if (day.isDayOutOfTime) return "the Day Out of Time" + (day.civilDate ? " (" + (civilWords(day.civilDate) || day.civilDate) + ")" : "");
    if (day.patternDay != null && day.moon != null && day.moonDay != null) {
      return "Moon " + day.moon + " · Day " + day.moonDay +
        " · Pattern Day " + day.patternDay +
        (day.patternYear != null ? " · Pattern Year " + day.patternYear : "") +
        (day.civilDate ? " (" + (civilWords(day.civilDate) || day.civilDate) + ")" : "");
    }
    if (day.civilDate) return civilWords(day.civilDate) || day.civilDate;
    return "this day";
  }

  function coordinateLine(entry) {
    const parts = [];
    if (entry.moon != null && entry.moonDay != null) parts.push("Moon " + entry.moon + " · Day " + entry.moonDay);
    if (entry.patternDay != null) parts.push("Pattern Day " + entry.patternDay);
    if (entry.intercalary) parts.push("a day out of time");
    return parts.join(" · ");
  }

  /* The civil date of a Pattern day, by the calendar's own
   * anchor: every Pattern year re-anchors on April 17 of its
   * civil year, and the counted days run from there. Used
   * ONLY to name a day the record already keys (the same-day
   * line), never to decide what day it is — the fixtures pin
   * it: Pattern Year 2026, Day 92 = July 17, 2026; Day 152 =
   * September 15, 2026; Day 230 = December 2, 2026. */
  function civilDateForPatternDay(patternYear, patternDay) {
    if (!Number.isInteger(patternYear) || !Number.isInteger(patternDay)) return null;
    if (patternDay < 1 || patternDay > 364) return null;
    const ms = Date.UTC(patternYear, 3, 17) + (patternDay - 1) * 86400000;
    const d = new Date(ms);
    const y = d.getUTCFullYear();
    const mo = String(d.getUTCMonth() + 1).padStart(2, "0");
    const da = String(d.getUTCDate()).padStart(2, "0");
    return y + "-" + mo + "-" + da;
  }

  function dayKeyOf(day) {
    if (!day) return "";
    if (day.patternYear != null && day.patternDay != null) return "p" + day.patternYear + ":" + day.patternDay;
    if (day.civilDate) return "c" + day.civilDate;
    return "";
  }

  /* ── the repeat index (built once per record change) ───── */

  function entryDayKey(e) {
    if (e.patternYear != null && e.patternDay != null) return "p" + e.patternYear + ":" + e.patternDay;
    if (e.civilDate) return "c" + e.civilDate;
    return "";
  }

  function sortEntries(entries) {
    return entries.slice().sort((a, b) => {
      const ka = a.civilDate || civilDateForPatternDay(a.patternYear, a.patternDay) || "";
      const kb = b.civilDate || civilDateForPatternDay(b.patternYear, b.patternDay) || "";
      if (ka !== kb) return ka < kb ? -1 : 1;
      return String(a.words).localeCompare(String(b.words));
    });
  }

  /* Exact words only (P1-5). The index maps a sign's words,
   * whole and untouched, to every day they stand on. */
  function buildRepeatIndex(signs) {
    const index = new Map();
    for (const s of Array.isArray(signs) ? signs : []) {
      if (!s || !s.words) continue;
      if (!index.has(s.words)) index.set(s.words, []);
      index.get(s.words).push(s);
    }
    for (const [words, entries] of index) index.set(words, sortEntries(entries));
    return index;
  }

  /* The other days a sign stands on, exact words, the asked
   * day itself left out. A repeat exists only at two or more
   * different days (P1-5). */
  function repeatsOf(words, index, excludeKey) {
    if (!index || !words) return [];
    const entries = index.get(words) || [];
    const days = new Map();
    for (const e of entries) {
      const key = entryDayKey(e);
      if (!key || key === excludeKey) continue;
      if (!days.has(key)) days.set(key, e);
    }
    const out = sortEntries(Array.from(days.values()));
    /* The asked day must itself carry the sign for the rest
     * to be "other days" of a repeat; the caller guarantees
     * that. With fewer than one other day there is nothing
     * to name. */
    return out;
  }

  /* Signs sharing a whole word with the asked words (P1-5):
   * labelled as sharing a word, never as repeats. */
  function sharedWordMatches(words, signs) {
    const asked = new Set(String(words || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
    if (!asked.size) return [];
    const out = new Map();
    for (const s of Array.isArray(signs) ? signs : []) {
      if (!s || !s.words || s.words === words) continue;
      const parts = s.words.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      if (parts.some((p) => asked.has(p))) {
        if (!out.has(s.words)) out.set(s.words, []);
        out.get(s.words).push(s);
      }
    }
    return Array.from(out.entries()).map(([w, entries]) => ({ words: w, entries: sortEntries(entries) }));
  }

  /* ── the answer for one day ────────────────────────────── */

  const WITNESS_LINES = {
    closed: "This day was closed with your Spark.",
    witnessed: "This day stands witnessed in your record.",
    unmarked: "This day is not marked witnessed in your record.",
    unknown: "No record of yours stands on this device to read a witness mark from."
  };

  /*
   * answerForDay(input) — the whole mouth of the stage.
   * input: {
   *   day,                 — descriptor from the published Canonical Living State
   *   witnessed,           — "closed" | "witnessed" | "unmarked" | "unknown"
   *   signs, notes,        — this day's entries, normalized
   *   almanac,             — this day's almanac lines, pre-rendered
   *                          by the Stage 7 layer (additive; absent
   *                          means the group does not stand)
   *   reads: { signs, notes },  — "ok" | "partial" | "failed" per kind
   *   signsOnDevice,       — how many signs this device holds in all
   *   repeatIndex,         — from buildRepeatIndex, or null
   *   openItems,           — [{ text }] standing open on the day (later stages)
   *   corrections,         — the day's correction lines, pre-rendered
   *                          by the Correction Honoured layer (Dec 3,
   *                          2026; additive; absent means no correction
   *                          stands on the day). They stand immediately
   *                          after the witnessed line — "corrected"
   *                          beside "witnessed", never as a stain — and
   *                          the first joins the spoken form.
   *   showAll              — the keeper asked "show me all of them"
   * }
   * Returns { state, lines, spoken, capped } — lines is the
   * full on-screen answer in the P1-2 shape; spoken is the
   * short spoken form.
   */
  function answerForDay(input) {
    const day = input.day || {};
    const reads = input.reads || { signs: "ok", notes: "ok" };
    const signs = Array.isArray(input.signs) ? input.signs : [];
    const notes = Array.isArray(input.notes) ? input.notes : [];
    const almanac = Array.isArray(input.almanac) ? input.almanac : [];
    const corrections = (Array.isArray(input.corrections) ? input.corrections : [])
      .filter((line) => typeof line === "string" && line.trim() !== "");
    const showAll = input.showAll === true;

    /* Unreadable whole: neither road could be read. P1-3's
     * second truth, and no witnessed line — we do not know. */
    if (reads.signs === "failed" && reads.notes === "failed") {
      const lines = ["This day's record could not be read on this device. I am not saying nothing is kept there."];
      return { state: "unreadable", lines, spoken: lines.slice(), capped: false };
    }

    const partial = reads.signs !== "ok" || reads.notes !== "ok";
    const lines = [];
    const spoken = [];

    /* (1) the witnessed state */
    const witnessLine = WITNESS_LINES[input.witnessed] || WITNESS_LINES.unknown;
    lines.push(witnessLine);
    spoken.push(witnessLine);

    /* (1b) Correction Honoured (Dec 3, 2026): the day's
     * corrections stand immediately beside the witnessed
     * line — a correction is an act on the day, marked as
     * one, never as a stain — and the first correction line
     * joins the spoken form, so the day is heard whole. */
    for (const line of corrections) lines.push(line);
    if (corrections.length) spoken.push(corrections[0]);

    /* (2) the keeper's own words, grouped by kind, capped */
    let capped = false;
    const groups = [
      { kind: "signs", label: "Signs on this day", entries: signs, more: "more signs on this day" },
      { kind: "notes", label: "Notes on this day", entries: notes, more: "more notes on this day" }
    ];
    for (const group of groups) {
      if (reads[group.kind] === "failed") continue;
      if (!group.entries.length) continue;
      lines.push(group.label + ":");
      const shown = showAll ? group.entries : group.entries.slice(0, CAP_PER_KIND);
      if (!showAll && group.entries.length > CAP_PER_KIND) capped = true;
      for (const entry of shown) {
        const coord = coordinateLine(entry);
        lines.push("“" + entry.words + "”" + (coord ? " — " + coord : ""));
      }
      if (!showAll && group.entries.length > CAP_PER_KIND) {
        lines.push("and " + (group.entries.length - CAP_PER_KIND) + " " + group.more + ". Ask “show me all of them” to see the rest.");
      }
    }

    /* Stage 7's group, beside the signs: the day's almanac
     * lines, pre-rendered by its layer (the entry in its
     * words, its written-on line when it was written later,
     * a damaged entry named as unreadable — S3). Capped
     * like every kind (P1-2). */
    if (almanac.length) {
      lines.push("Almanac on this day:");
      const shownAlmanac = showAll ? almanac : almanac.slice(0, CAP_PER_KIND);
      if (!showAll && almanac.length > CAP_PER_KIND) capped = true;
      for (const line of shownAlmanac) lines.push(String(line));
      if (!showAll && almanac.length > CAP_PER_KIND) {
        lines.push("and " + (almanac.length - CAP_PER_KIND) + " more almanac entries on this day. Ask “show me all of them” to see the rest.");
      }
    }

    /* Signs honesty (P1-6): when this device holds no signs
     * at all, the absence is named as the device's fact. */
    if (reads.signs === "ok" && !signs.length && (input.signsOnDevice || 0) === 0) {
      lines.push("No signs for this day are kept on this device.");
    }

    /* (3) repeats: counts and dates only, capped */
    const repeatLines = [];
    if (input.repeatIndex && signs.length) {
      const here = dayKeyOf(day);
      for (const sign of signs) {
        const others = repeatsOf(sign.words, input.repeatIndex, here);
        if (!others.length) continue;
        const named = others.slice(0, CAP_REPEAT_DATES).map((e) => {
          const when = e.civilDate ? (civilWords(e.civilDate) || e.civilDate) : null;
          const coord = coordinateLine(e);
          return (when ? when : "another day") + (coord ? " (" + coord + ")" : "");
        });
        let line = "“" + sign.words + "” stands on " + (others.length + 1) + " days: this day, and " + named.join(", ");
        if (others.length > CAP_REPEAT_DATES) line += ", and on " + (others.length - CAP_REPEAT_DATES) + " other days";
        line += ".";
        repeatLines.push(line);
      }
    }
    for (const line of repeatLines) lines.push(line);
    for (const line of repeatLines) spoken.push(line);

    /* (4) a closing line only when something stands open */
    const openItems = Array.isArray(input.openItems) ? input.openItems : [];
    for (const item of openItems) {
      if (item && item.text) lines.push(String(item.text));
    }

    /* Nothing kept at all, read whole: P1-3's first truth.
     * A day holding a correction holds something: the
     * correction itself is kept for the day. */
    const nothingKept = !signs.length && !notes.length && !almanac.length && !repeatLines.length && !openItems.length && !corrections.length;
    if (nothingKept && !partial) {
      lines.push("Nothing is kept for this day.");
      spoken.push("Nothing is kept for this day.");
    }

    /* Partial truth looks partial (P1-3). */
    if (partial) {
      lines.push("Part of this day's record could not be read on this device. Nothing was changed.");
    }

    /* The local-only line (P1-6), standing where the keeper
     * can see it whenever signs stand in the answer. */
    if (signs.length) lines.push("Signs are kept on this device.");

    /* The spoken form stays short (P1-2): the witnessed
     * line and the repeat counts are spoken; when the screen
     * holds more than the voice said, the voice says so. */
    if (lines.length > spoken.length) spoken.push("The rest is on the screen.");

    return { state: partial ? "partial" : (nothingKept ? "empty" : "ok"), lines, spoken, capped };
  }

  /* The full spoken form, for "read it all": every line. */
  function spokenFull(answer) {
    return answer && Array.isArray(answer.lines) ? answer.lines.slice() : [];
  }

  /* ── the repeats answer ("has this happened before?") ──── */

  function answerRepeats(input) {
    const signs = Array.isArray(input.signs) ? input.signs : [];
    const index = input.repeatIndex || null;
    if (!signs.length) {
      return { state: "ask", lines: ["Tell me the sign you mean, in the words you kept it, and I will look for its other days."] };
    }
    const here = dayKeyOf(input.day || {});
    const lines = [];
    for (const sign of signs) {
      const others = index ? repeatsOf(sign.words, index, here) : [];
      if (!others.length) {
        lines.push("“" + sign.words + "” stands only on this day in this record.");
        continue;
      }
      const named = others.slice(0, CAP_REPEAT_DATES).map((e) => {
        const when = e.civilDate ? (civilWords(e.civilDate) || e.civilDate) : null;
        const coord = coordinateLine(e);
        return (when ? when : "another day") + (coord ? " (" + coord + ")" : "");
      });
      let line = "“" + sign.words + "” also stands on " + named.join(", ");
      if (others.length > CAP_REPEAT_DATES) line += ", and on " + (others.length - CAP_REPEAT_DATES) + " other days";
      line += ".";
      lines.push(line);
    }
    if (signs.length) lines.push("Signs are kept on this device.");
    return { state: "ok", lines };
  }

  function answerSharedWord(input) {
    const matches = sharedWordMatches(input.words, input.signs || []);
    if (!matches.length) {
      return { state: "empty", lines: ["No signs in this record share a word with “" + String(input.words || "") + "”."] };
    }
    const lines = ["Signs sharing a word with “" + String(input.words || "") + "” (not the same sign, only a shared word):"];
    for (const match of matches) {
      const days = match.entries.map((e) => {
        const when = e.civilDate ? (civilWords(e.civilDate) || e.civilDate) : null;
        const coord = coordinateLine(e);
        return (when ? when : "a day") + (coord ? " (" + coord + ")" : "");
      });
      lines.push("“" + match.words + "” — " + days.join(", "));
    }
    return { state: "ok", lines };
  }

  /* ── the Moon roll-up ("what happened this Moon?") ─────── */

  function answerForMoon(input) {
    const label = input.moonLabel || "This Moon";
    const signDays = Array.isArray(input.signDays) ? input.signDays : [];
    const noteDays = Array.isArray(input.noteDays) ? input.noteDays : [];
    const lines = [label + ", in your record:"];
    if (input.notesRead === "failed") {
      lines.push("Signs stand on " + signDays.length + (signDays.length === 1 ? " day" : " days") + " this Moon (" + (input.signCount || 0) + " kept).");
      lines.push("This Moon's notes could not be read on this device. I am not saying none are kept.");
      return { state: "partial", lines };
    }
    if (!signDays.length && !noteDays.length) {
      lines.push("Nothing is kept for this Moon yet.");
      return { state: "empty", lines };
    }
    const nameDays = (days) => {
      const shown = days.slice(0, CAP_MOON_DAYS).map((d) => "Pattern Day " + d);
      let text = shown.join(", ");
      if (days.length > CAP_MOON_DAYS) text += ", and " + (days.length - CAP_MOON_DAYS) + " more days";
      return text;
    };
    if (signDays.length) lines.push("Signs stand on " + signDays.length + (signDays.length === 1 ? " day" : " days") + " (" + (input.signCount || 0) + " kept): " + nameDays(signDays) + ".");
    if (noteDays.length) lines.push("Notes stand on " + noteDays.length + (noteDays.length === 1 ? " day" : " days") + ": " + nameDays(noteDays) + ".");
    if (signDays.length) lines.push("Signs are kept on this device.");
    return { state: "ok", lines };
  }

  /* ── the askings (P1-4, the whole set) ─────────────────── */

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?!.]+$/, "");
  }

  const MONTH_LOOKUP = {};
  MONTH_NAMES.forEach((name, i) => { MONTH_LOOKUP[name.toLowerCase()] = i + 1; });

  function parseCivilDate(text) {
    let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (m) return m[1] + "-" + m[2] + "-" + m[3];
    m = /^([a-z]+) (\d{1,2}),? (\d{4})$/.exec(text);
    if (m && MONTH_LOOKUP[m[1]]) {
      const month = String(MONTH_LOOKUP[m[1]]).padStart(2, "0");
      const day = String(Number(m[2])).padStart(2, "0");
      /* Round-trip through UTC so a date that does not
       * exist (February 30) is refused, not carried. */
      const check = new Date(Date.UTC(Number(m[3]), MONTH_LOOKUP[m[1]] - 1, Number(m[2])));
      if (check.getUTCDate() !== Number(m[2]) || check.getUTCMonth() !== MONTH_LOOKUP[m[1]] - 1) return null;
      return m[3] + "-" + month + "-" + day;
    }
    return null;
  }

  /*
   * parseAsking(text) — the claim this stage makes on a
   * sentence, or null when it makes none. Kinds:
   *   { kind: "day" }                    — "what happened here?"
   *   { kind: "day-named", civilDate }   — "what happened on December 2, 2026?"
   *   { kind: "same-day", yearsBack }    — "what happened on this day last year?"
   *   { kind: "moon" }                   — "what happened this Moon?"
   *   { kind: "repeats" }                — "has this happened before?" (the opened day's signs)
   *   { kind: "repeats-words", words }   — "when else did 444 happen?"
   *   { kind: "shared-word", words }     — "anything like this: …" / "anything like 444?"
   *   { kind: "show-all" }               — "show me all of them"
   *   { kind: "read-all" }               — "read it all"
   */
  function parseAsking(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const norm = normalize(raw);

    if (norm === "show me all of them" || norm === "show me all" || norm === "show all of them") {
      return { kind: "show-all" };
    }
    if (norm === "read it all" || norm === "read them all" || norm === "read all of it") {
      return { kind: "read-all" };
    }

    let m = /^what happened on this day (last year|(\d+) years? (?:back|ago))$/.exec(norm);
    if (m) return { kind: "same-day", yearsBack: m[1] === "last year" ? 1 : Number(m[2]) };
    if (norm === "what happened on this day last year") return { kind: "same-day", yearsBack: 1 };

    if (norm === "what happened this moon" || norm === "what happened this Moon".toLowerCase()) {
      return { kind: "moon" };
    }

    if (/^(what happened|what stands|what is kept)( here| on this day| today)?$/.test(norm)) {
      return { kind: "day" };
    }

    m = /^what happened on (.+)$/.exec(norm);
    if (m) {
      const civilDate = parseCivilDate(m[1]);
      if (civilDate) return { kind: "day-named", civilDate };
      return { kind: "day-named-unreadable", text: m[1] };
    }

    if (norm === "has this happened before" || norm === "when else did this happen" ||
        norm === "has this sign happened before" || norm === "did this happen before") {
      return { kind: "repeats" };
    }
    m = /^when else did (.+?) happen$/.exec(norm);
    if (m) return { kind: "repeats-words", words: m[1] };
    m = /^anything like this[:\s]+(.+)$/.exec(norm);
    if (m) return { kind: "shared-word", words: m[1].trim().replace(/[?!.]+$/, "") };
    m = /^anything like (.+)$/.exec(norm);
    if (m) return { kind: "shared-word", words: m[1].trim().replace(/[?!.]+$/, "") };

    return null;
  }

  return {
    CAP_PER_KIND,
    CAP_REPEAT_DATES,
    cleanWords,
    normalizeSign,
    isSignRecord,
    signFromRecord,
    isDayNoteRecord,
    noteFromRecord,
    civilWords,
    dayLine,
    coordinateLine,
    civilDateForPatternDay,
    dayKeyOf,
    buildRepeatIndex,
    repeatsOf,
    sharedWordMatches,
    answerForDay,
    answerRepeats,
    answerSharedWord,
    answerForMoon,
    spokenFull,
    parseAsking,
    parseCivilDate,
    WITNESS_LINES
  };
});
