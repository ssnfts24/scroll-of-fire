"use strict";

/*
 * spark-acting.js — the Spark's hands, Slice 1.
 *
 * Aaron, Nov 30, 2026, 23:10 PST: "I should be able to talk
 * to it. And it should be able to add stuff to the sphere.
 * The calendar. And basically do anything from any screen."
 *
 * Until this slice the site-wide Spark read the keeper's
 * local record and answered from it — read-only, by design
 * (spark-observations.js). Slice 1 gives it hands, from any
 * page, through the record's own standing write paths, and
 * additions only:
 *
 *   1. A sign, by sentence. "note this sign: 333" writes the
 *      entry into the sign log's plain local mirror,
 *      "sof.signs.v1", in the exact SignsLog shape the
 *      design names (id, civilDate, patternYear, patternDay,
 *      moon, moonDay, moonName, intercalary, words, at) —
 *      the same store the Sphere's sign markers read
 *      (sphere-sign-markers.js) and the same mirror the
 *      Spark's own lens reads back. The entry is stamped
 *      with today's Pattern coordinate from the canonical
 *      calendar at local midnight, through the one standing
 *      stamp (record-helpers' temporalFromConversion), and
 *      the Spark confirms in words, naming the day it
 *      landed on.
 *
 *   2. A day note, by sentence. "add to today: …" writes a
 *      day note through the standing day-notes path — the
 *      caller's glue builds the record with day-notes.js'
 *      own builder and puts it in the Life Atlas repository,
 *      so the note is indistinguishable from the panel's.
 *      Append only: a sentence never edits or overwrites a
 *      note that already stands.
 *
 * The shape laws, held in this core and pinned by tests:
 *   - Additions only. No delete, overwrite, or clear verb
 *     exists here; a sentence asking for one is answered
 *     plainly: "I can add, but I won't erase — that's yours
 *     to do in the day room."
 *   - Ambiguity never writes. A keeping verb with no thing
 *     to keep earns one short question, not a guess.
 *   - No record, no pretence. A visitor with no Spark
 *     record of their own is told plainly that the keeping
 *     belongs to their own Spark's record — nothing is
 *     written into a sample cast's hands.
 *   - A failed road writes nothing and says so. If today's
 *     coordinate or the store cannot be reached, the answer
 *     names it and no entry stands.
 *
 * This core is pure but for the effects its caller injects
 * (storage, today's stamp, the note road) — the same split
 * spark-observations keeps, so the whole slice is testable
 * off the page. No record shape changes: the mirror entry
 * is the design's named shape and the note is the panel's
 * own record, so the Spark Update Gate is not implicated.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SparkActing = api;
})(typeof window !== "undefined" ? window : null, function () {
  const MIRROR_KEY = "sof.signs.v1";

  /* ── intent: what a sentence plainly asks ───────────────── */

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }

  const ERASE_VERBS = [
    "delete", "remove", "erase", "clear", "wipe", "forget",
    "undo", "strike", "drop", "take back", "get rid of"
  ];
  const ERASE_NOUNS = [
    "sign", "signs", "note", "notes", "entry", "entries",
    "log", "record", "that", "it", "them", "everything", "all"
  ];
  const KEEP_VERBS = ["note", "log", "record", "mark", "write down", "keep"];
  const SIGN_NOUNS = ["sign", "synchronicity", "coincidence"];

  /* The separators that hand the Spark the thing itself:
   * "note this sign: 333", "log a synchronicity — 444",
   * "add to today, the gate was open". */
  const SEPARATOR = "\\s*[:;—–-]\\s*|\\s*,\\s*";

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /* The keeper's words, whole: ends trimmed, one pair of
   * surrounding quotes lifted, the inside untouched — the
   * log keeps what was actually said. */
  function cleanWords(raw) {
    let words = String(raw || "").trim();
    const pairs = [["“", "”"], ["\"", "\""], ["'", "'"]];
    for (const [open, close] of pairs) {
      if (words.length >= 2 && words.startsWith(open) && words.endsWith(close)) {
        words = words.slice(open.length, words.length - close.length).trim();
        break;
      }
    }
    return words.slice(0, 500);
  }

  /*
   * intentOf(sentence) — the claim this slice makes on a
   * typed sentence, or null when it makes none (questions
   * and everything else fall through to the standing cores,
   * exactly as before). Kinds:
   *   { kind: "sign", words }      — write this sign
   *   { kind: "sign-unclear" }     — a sign was named, the thing itself was not
   *   { kind: "note", text }       — write this day note
   *   { kind: "note-unclear" }     — a note was named, its words were not
   *   { kind: "erase" }            — refused in words; nothing is ever erased
   */
  function intentOf(sentence) {
    const raw = String(sentence || "").trim();
    if (!raw) return null;
    const norm = normalize(raw);

    /* A negation is not an instruction to write. */
    if (/^(don't|do not|never|stop)\b/.test(norm)) return null;

    /* Erasure is claimed first, so it can never fall
     * through to a write or be answered as a question. */
    const eraseVerb = ERASE_VERBS.find(
      (v) => norm.startsWith(v + " ") || norm === v
    );
    if (eraseVerb && ERASE_NOUNS.some((n) => new RegExp("(^| )" + n + "( |$|[.!?])").test(norm))) {
      return { kind: "erase" };
    }

    /* The sentence with a leading "please" lifted, so the
     * patterns below stand on the ask itself. The capture
     * groups are taken from this same string, so the words
     * kept are the keeper's own. */
    const body = raw.replace(/^\s*please\s+/i, "");

    /* Signs. The noun must be named — a bare "note this"
     * could be anything, and ambiguity never writes. */
    const verbAlt = KEEP_VERBS.map(escapeRegExp).join("|");
    const nounAlt = SIGN_NOUNS.join("|");
    const signFull = new RegExp(
      "^(?:" + verbAlt + ")\\s+(?:this\\s+|a\\s+|the\\s+)?(?:" + nounAlt + ")(?:" + SEPARATOR + ")([\\s\\S]+)$",
      "i"
    );
    const mSign = signFull.exec(body);
    if (mSign) {
      const words = cleanWords(mSign[1]);
      if (words) return { kind: "sign", words };
      return { kind: "sign-unclear" };
    }
    const signBare = new RegExp(
      "^(?:" + verbAlt + ")\\s+(?:this\\s+|a\\s+|the\\s+)?(?:" + nounAlt + ")\\b",
      "i"
    );
    if (signBare.test(body)) return { kind: "sign-unclear" };

    /* Day notes. "note for today" and its family — kept
     * apart from the sign patterns above, which claim
     * their sentences first. */
    const noteHeads = [
      "add to today", "note for today", "add a note",
      "write a note", "note down", "jot down", "add this to today"
    ];
    const headAlt = noteHeads.map(escapeRegExp).join("|");
    const noteFull = new RegExp(
      "^(?:" + headAlt + ")(?:" + SEPARATOR + "|\\s+)([\\s\\S]+)$",
      "i"
    );
    const mNote = noteFull.exec(body);
    if (mNote) {
      const text = String(mNote[1] || "").trim();
      if (text) return { kind: "note", text };
      return { kind: "note-unclear" };
    }
    const noteBare = new RegExp("^(?:" + headAlt + ")\\s*[:;—–,-]?\\s*$", "i");
    if (noteBare.test(body)) return { kind: "note-unclear" };

    return null;
  }

  /* ── the sign entry: the design's named shape ─────────── */

  let idCounter = 0;

  /*
   * buildSignEntry(words, stamp, opts) — one mirror entry.
   * `stamp` is the standing Atlas temporal stamp for today
   * (record-helpers' temporalFromConversion over the
   * canonical conversion): { civilDate, patternYear,
   * patternDay, moon, moonDay }. opts: { moonName,
   * intercalary, now }. A sign with no words is no sign
   * (the log's own rule) — null.
   */
  function buildSignEntry(words, stamp, opts = {}) {
    const kept = cleanWords(words);
    if (!kept) return null;
    if (!stamp || typeof stamp !== "object") return null;
    const now = opts.now instanceof Date ? opts.now : new Date();
    idCounter += 1;
    return {
      id: "sign-" + now.getTime().toString(36) + "-" + idCounter.toString(36),
      civilDate: typeof stamp.civilDate === "string" ? stamp.civilDate : null,
      patternYear: Number.isInteger(stamp.patternYear) ? stamp.patternYear : null,
      patternDay: Number.isInteger(stamp.patternDay) ? stamp.patternDay : null,
      moon: Number.isInteger(stamp.moon) ? stamp.moon : null,
      moonDay: Number.isInteger(stamp.moonDay) ? stamp.moonDay : null,
      moonName: typeof opts.moonName === "string" && opts.moonName ? opts.moonName : null,
      intercalary: opts.intercalary === true,
      words: kept,
      at: now.toISOString()
    };
  }

  /* ── the mirror: read and append, nothing else ─────────── */

  /* The mirror as it stands. A corrupt mirror reads as
   * null — never as an empty list to be written over. */
  function readSigns(storage) {
    if (!storage || typeof storage.getItem !== "function") return null;
    try {
      const raw = storage.getItem(MIRROR_KEY);
      if (raw == null) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  /* Append one entry. Additions only: the list that stands
   * is preserved whole, and a mirror that cannot be read is
   * never overwritten — the append refuses instead. */
  function appendSign(storage, entry) {
    if (!entry || typeof entry.words !== "string" || !entry.words) return null;
    const list = readSigns(storage);
    if (!list) return null;
    const next = list.concat([entry]);
    try {
      storage.setItem(MIRROR_KEY, JSON.stringify(next));
    } catch {
      return null;
    }
    return next;
  }

  /* ── the words the Spark answers with ──────────────────── */

  function coordinateLine(stamp, moonName, intercalary) {
    if (intercalary) return "the Day Out of Time";
    if (stamp && stamp.moon != null && stamp.moonDay != null && stamp.patternDay != null) {
      return "Moon " + stamp.moon + ", Day " + stamp.moonDay +
        " — Pattern Day " + stamp.patternDay;
    }
    if (stamp && stamp.civilDate) return stamp.civilDate;
    return "today";
  }

  const LINES = {
    erase:
      "I can add, but I won't erase — that's yours to do in the day room. " +
      "Tell me what to add, and I'll write it whole.",
    signUnclear:
      "Tell me the sign itself — the number you saw, the moment, the thing " +
      "itself — and I'll note it whole, on today.",
    noteUnclear:
      "Say the note itself, and I'll write it on today whole — I keep your " +
      "words as you give them.",
    noRecord:
      "There's no record of yours on this device for me to write into — and " +
      "I won't pretend a keeping for the sample cast. When your own Spark " +
      "stands here, tell me again, and I'll note it on the day.",
    noCoordinate:
      "I can't reach today's coordinate just now, so I haven't noted it — " +
      "nothing was written. Try me again in a moment.",
    noStore:
      "The sign log isn't standing on this device just now, so I haven't " +
      "noted it — nothing was written. Try me again in a moment.",
    noNoteStore:
      "The day's record store isn't standing just now, so I haven't written " +
      "it — nothing was saved. Try me again in a moment."
  };

  /* ── the act ────────────────────────────────────────────── */

  /*
   * act(sentence, env) — carry out one claimed sentence.
   * Returns an answer { kind, text, wrote } or null when
   * the sentence is not this slice's to claim.
   *
   * env: {
   *   hasRecord,                 — the keeper's own Spark record stands here
   *   todayStamp(),              — { stamp, moonName, intercalary } | null
   *   storage,                   — the local mirror's store { getItem, setItem }
   *   saveNote(text),            — the standing day-notes path; Promise<boolean>
   *   now                        — optional Date, for the entry's stamp
   * }
   */
  async function act(sentence, env = {}) {
    const intent = intentOf(sentence);
    if (!intent) return null;

    if (intent.kind === "erase") {
      return { kind: "acting-refusal", text: LINES.erase, wrote: null };
    }
    if (intent.kind === "sign-unclear") {
      return { kind: "acting-ask", text: LINES.signUnclear, wrote: null };
    }
    if (intent.kind === "note-unclear") {
      return { kind: "acting-ask", text: LINES.noteUnclear, wrote: null };
    }
    if (!env.hasRecord) {
      return { kind: "acting-no-record", text: LINES.noRecord, wrote: null };
    }

    if (intent.kind === "sign") {
      const today = typeof env.todayStamp === "function" ? env.todayStamp() : null;
      if (!today || !today.stamp) {
        return { kind: "acting-failed", text: LINES.noCoordinate, wrote: null };
      }
      const entry = buildSignEntry(intent.words, today.stamp, {
        moonName: today.moonName,
        intercalary: today.intercalary,
        now: env.now
      });
      if (!entry) {
        return { kind: "acting-ask", text: LINES.signUnclear, wrote: null };
      }
      const next = appendSign(env.storage, entry);
      if (!next) {
        return { kind: "acting-failed", text: LINES.noStore, wrote: null };
      }
      const line = coordinateLine(today.stamp, today.moonName, today.intercalary);
      return {
        kind: "acting-sign",
        text: "Noted on " + line + ": “" + entry.words + "”. " +
          "It stands in your sign log now — and the day wears its mark on the Sphere.",
        wrote: "sign",
        entry
      };
    }

    if (intent.kind === "note") {
      let saved = false;
      if (typeof env.saveNote === "function") {
        try { saved = await env.saveNote(intent.text); } catch { saved = false; }
      }
      if (!saved) {
        return { kind: "acting-failed", text: LINES.noNoteStore, wrote: null };
      }
      const today = typeof env.todayStamp === "function" ? env.todayStamp() : null;
      const line = today && today.stamp
        ? coordinateLine(today.stamp, today.moonName, today.intercalary)
        : "today";
      return {
        kind: "acting-note",
        text: "Written on " + line + ". It stands with the day's own notes — " +
          "the day room and the calendar will read it with the rest of the day.",
        wrote: "note"
      };
    }

    return null;
  }

  return {
    MIRROR_KEY,
    normalize,
    intentOf,
    cleanWords,
    buildSignEntry,
    readSigns,
    appendSign,
    coordinateLine,
    LINES,
    act
  };
});
