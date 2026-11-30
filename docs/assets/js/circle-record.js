/**
 * The Circle's record — the shared record core (The Circle,
 * Build A Stage 1; design: circle-farm-app-design-2026-11-29,
 * Aaron's order Nov 29, 2026: "Build it").
 *
 * ONE string a Circle can carry — between the page and the
 * app, between phones — holding the Circle whole: its name,
 * its keeper, its members, its shared day, its talk, its
 * list, and its places. It is the Whole Record's sibling,
 * and it keeps the Whole Record's discipline letter for
 * letter, because Build B (the Living Day room) must be
 * able to port it draw for draw, the way the app's
 * WholeRecord.java ports spark-whole-record.js:
 *
 *   · a canonical text: a head line naming the circle,
 *     then sections in a fixed order, each standing only
 *     when it holds something;
 *   · a seal ("#S:") at the head, immediately after the
 *     head line — the lowercase hex SHA-256 of the
 *     canonical base text (everything else, the seal
 *     itself excluded), so a shortened copy still carries
 *     the seal it fails. A record whose seal does not
 *     check out is "damaged" and is refused whole before
 *     anything is offered or applied; a record with no
 *     seal is "legacy" — never refused, named plainly,
 *     and sealed at its next write or merge;
 *   · compose reproduces a standing seal verbatim — it
 *     never mints and never repairs one. Seals are minted
 *     only at the write doors (withSeal, mergedWith);
 *   · merges are additions only: entry sets union, and
 *     nothing standing is ever taken away;
 *   · a section this build does not know is preserved
 *     verbatim and written back after the known sections
 *     (forward only, losslessly).
 *
 * THE SHAPE. The head line is "CIR1-<circle id>". Then,
 * in canonical order:
 *   "#S:" the seal (above);
 *   "#N:" NAME entries — the circle's name, as entries so
 *         a renaming is a fact in the record, not an edit;
 *   "#K:" KEEPER entries — who holds the keeper role
 *         (paper §6.3: a chore, not a rank);
 *   "#M:" MEMBER entries — joinings, leavings, removals,
 *         role and name changes: membership is derived
 *         from these facts, never stored as a snapshot;
 *   "#D:" DAY entries — the shared day: plans at Pattern
 *         coordinates (Pattern Day, Moon, Day — computed
 *         by the surface's one calendar authority and
 *         carried here as numbers, so this core needs no
 *         calendar of its own), and drops that retire a
 *         plan by reference;
 *   "#T:" TALK entries — what the Sparks carry (paper
 *         §10): messages, nudges, asks, answers to asks,
 *         announcements. An entry's author is its "by";
 *         an ask's answers name it by "re";
 *   "#L:" LIST entries — items, and dones that close an
 *         item by reference;
 *   the PLACES (paper §3, the Law of Places), each an
 *   additions-only set of notes {subject, text, data?}:
 *   "#A:" ANIMALS · "#G:" GARDEN · "#J:" PROJECTS &
 *         IMPROVEMENTS · "#H:" PEOPLE (shared
 *         responsibilities, what is agreed) · "#F:" MONEY
 *         · "#Q:" EQUIPMENT & INVENTORIES · "#U:"
 *         MAINTENANCE;
 *   "#R:" the record's version mark ("1" for this shape).
 *
 * AN ENTRY is one line of canonical JSON (the door's
 * canonical form: sorted keys, JS number spelling — the
 * same form accounts-core.mjs and the dealer spell, so an
 * id computed here names the same entry everywhere). Its
 * fields: "at" (ISO time the writer wrote it), "by" (the
 * writer's account id), "u" (a short uniqueness string,
 * so two identical words written in the same breath are
 * two entries), "id" (the first 16 hex of the SHA-256 of
 * the canonical entry without its id — an entry that does
 * not verify against its own id is dropped on read), and
 * the section's own fields. Entries never contain a
 * literal newline (JSON escapes them), so one entry is
 * always exactly one line.
 *
 * DERIVED STATE is computed, never stored: the current
 * name and keeper are the last of their entries (by "at",
 * then "id"); members fold the same way, per account;
 * days stand unless a drop names them; the list's open
 * items are its items no done names. Two surfaces folding
 * the same record get the same Circle — by construction.
 *
 * READ STATE IS NOT IN THE RECORD. What a keeper has seen
 * is that keeper's own device state (paper §11.5: unheard
 * is shown as unheard, on the sender's side, from the
 * sender's own watermark). This core supplies the entries
 * and the pending computation (pendingFor) over a
 * caller-held watermark of seen entry ids, so nothing is
 * delivered twice and nothing is silently dropped.
 *
 * THE FENCES (paper §5.1, §7): this record holds no part
 * of anyone's Whole Record — no goods, cards, honours,
 * wardrobe, roster, voice. It names members by account id
 * and the display name they chose for the Circle, and
 * nothing else about them. A child's membership is
 * written by a grown-up's act elsewhere; nothing here is
 * a child's surface.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CircleRecord = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "circle-record/1.0.0";
    const RECORD_VERSION = "1";
    const HEAD_PREFIX = "CIR1-";

    /* ----------------- canonical form ------------------- */

    /* The door's own canonical form (accounts-core.mjs),
     * mirrored letter for letter: sorted keys, JS number
     * spelling — so an entry id computed here names the
     * same entry at the door and in the app. */
    function canonical(value) {
      if (value === null) return "null";
      if (typeof value === "string") return JSON.stringify(value);
      if (typeof value === "boolean") return value ? "true" : "false";
      if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new Error("non-finite number");
        return String(value);
      }
      if (Array.isArray(value)) {
        return "[" + value.map(canonical).join(",") + "]";
      }
      if (typeof value === "object") {
        const keys = Object.keys(value).sort();
        return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
      }
      throw new Error("uncanonical value");
    }

    /* ------------------- the seal's digest ------------------ */

    /* SHA-256, lowercase hex, over the text's UTF-8 bytes —
     * the seal's one digest, the same plain-arithmetic
     * implementation spark-whole-record.js carries (itself
     * pinned against the standard vectors and Node's
     * crypto), mirrored here so this core stands alone and
     * a Java port reads it against MessageDigest. */
    const SHA256_K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];

    function sha256Hex(text) {
      const s = String(text);
      const bytes = [];
      for (let i = 0; i < s.length; i++) {
        let cp = s.charCodeAt(i);
        if (cp < 0x80) {
          bytes.push(cp);
        } else if (cp < 0x800) {
          bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
        } else if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length &&
            s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) {
          cp = 0x10000 + ((cp - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
          bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
            0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        } else {
          bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        }
      }
      const bitLenHi = Math.floor(bytes.length / 0x20000000);
      const bitLenLo = bytes.length << 3;
      bytes.push(0x80);
      while (bytes.length % 64 !== 56) bytes.push(0);
      for (let i = 3; i >= 0; i--) bytes.push((bitLenHi >>> (i * 8)) & 0xff);
      for (let i = 3; i >= 0; i--) bytes.push((bitLenLo >>> (i * 8)) & 0xff);
      let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
      let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
      const w = new Array(64);
      const rotr = (x, n) => (x >>> n) | (x << (32 - n));
      for (let block = 0; block < bytes.length; block += 64) {
        for (let t = 0; t < 16; t++) {
          const o = block + t * 4;
          w[t] = (bytes[o] << 24) | (bytes[o + 1] << 16) | (bytes[o + 2] << 8) | bytes[o + 3];
        }
        for (let t = 16; t < 64; t++) {
          const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
          const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
          w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
        }
        let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
        for (let t = 0; t < 64; t++) {
          const s1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          const ch = (e & f) ^ (~e & g);
          const t1 = (h + s1 + ch + SHA256_K[t] + w[t]) | 0;
          const s0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          const maj = (a & b) ^ (a & c) ^ (b & c);
          const t2 = (s0 + maj) | 0;
          h = g; g = f; f = e; e = (d + t1) | 0;
          d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
        h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
      }
      return [h0, h1, h2, h3, h4, h5, h6, h7]
        .map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
    }

    /* --------------------- the sections --------------------- */

    /* Section marks in canonical order. The seal and the
     * version mark are not entry sections. */
    const ENTRY_SECTIONS = ["N", "K", "M", "D", "T", "L",
      "A", "G", "J", "H", "F", "Q", "U"];
    const PLACES = ["A", "G", "J", "H", "F", "Q", "U"];
    const PLACE_NAMES = {
      A: "Animals", G: "Garden", J: "Projects & Improvements",
      H: "People", F: "Money", Q: "Equipment & Inventories",
      U: "Maintenance",
    };
    const MARKS = ["#S:", ...ENTRY_SECTIONS.map((s) => "#" + s + ":"), "#R:"];
    const TALK_KINDS = ["message", "nudge", "ask", "answer", "announce"];
    const MEMBER_ROLES = ["keeper", "member", "child"];
    const MEMBER_STATES = ["in", "left", "removed"];

    function isCircleId(id) {
      return typeof id === "string" && id.length >= 8 && id.length <= 64 &&
        /^[a-z0-9-]+$/.test(id);
    }

    function isAccountId(id) {
      return typeof id === "string" && id.length >= 1 && id.length <= 80 &&
        /^[A-Za-z0-9-]+$/.test(id);
    }

    /* ------------------------- entries ---------------------- */

    /* An entry's id: the first 16 hex of the SHA-256 of
     * its canonical form without the id. Content-derived,
     * so the same entry written on two surfaces is one
     * entry, and merges dedupe by construction. */
    function entryId(entryWithoutId) {
      return sha256Hex(canonical(entryWithoutId)).slice(0, 16);
    }

    /* Build a standing entry: stamps it with its writer,
     * its time, its uniqueness string, and its id. The
     * uniqueness string comes from the caller's rng (a
     * function returning a short string); surfaces pass a
     * crypto-backed one, proofs a fixed one. */
    function makeEntry(section, fields, by, atIso, rng) {
      if (!ENTRY_SECTIONS.includes(section)) return null;
      const entry = {
        ...(fields || {}),
        at: typeof atIso === "string" && atIso ? atIso : new Date().toISOString(),
        by: by,
        u: typeof rng === "function" ? String(rng()).slice(0, 12) : "",
      };
      if (!validEntry(section, entry)) return null;
      entry.id = entryId(entry);
      return entry;
    }

    /* The shape check, per section — read leniently, in
     * the record's manner: an entry that does not stand
     * up is dropped on read, and the seal (not this
     * check) is what catches a tampered whole. */
    function validEntry(section, e) {
      if (!e || typeof e !== "object" || Array.isArray(e)) return false;
      if (typeof e.at !== "string" || !e.at) return false;
      if (!isAccountId(e.by)) return false;
      if (typeof e.u !== "string") return false;
      switch (section) {
        case "N":
          return typeof e.name === "string" && e.name.length >= 1 && e.name.length <= 120;
        case "K":
          return isAccountId(e.keeper);
        case "M":
          return isAccountId(e.member) &&
            typeof e.name === "string" && e.name.length >= 1 && e.name.length <= 80 &&
            MEMBER_ROLES.includes(e.role) && MEMBER_STATES.includes(e.state);
        case "D":
          if (e.kind === "drop") return typeof e.re === "string" && e.re.length >= 1;
          return (e.kind === undefined || e.kind === "plan") &&
            Number.isInteger(e.pd) && e.pd >= 1 && e.pd <= 366 &&
            (e.moon === undefined || e.moon === null ||
              (Number.isInteger(e.moon) && e.moon >= 1 && e.moon <= 13)) &&
            (e.day === undefined || e.day === null ||
              (Number.isInteger(e.day) && e.day >= 1 && e.day <= 28)) &&
            typeof e.title === "string" && e.title.length >= 1 && e.title.length <= 200 &&
            (e.note === undefined || (typeof e.note === "string" && e.note.length <= 2000));
        case "T":
          return TALK_KINDS.includes(e.kind) &&
            typeof e.text === "string" && e.text.length <= 4000 &&
            (e.kind === "nudge" || e.text.length >= 1) &&
            (e.to === undefined || e.to === null || isAccountId(e.to)) &&
            (e.re === undefined || (typeof e.re === "string" && e.re.length >= 1)) &&
            (e.needBy === undefined || (typeof e.needBy === "string" && e.needBy.length <= 120)) &&
            (e.pd === undefined || e.pd === null ||
              (Number.isInteger(e.pd) && e.pd >= 1 && e.pd <= 366));
        case "L":
          if (e.kind === "done") return typeof e.re === "string" && e.re.length >= 1;
          return (e.kind === undefined || e.kind === "item") &&
            typeof e.text === "string" && e.text.length >= 1 && e.text.length <= 500;
        default:
          if (PLACES.includes(section)) {
            return typeof e.subject === "string" && e.subject.length >= 1 &&
              e.subject.length <= 200 &&
              typeof e.text === "string" && e.text.length <= 8000 &&
              (e.data === undefined ||
                (e.data !== null && typeof e.data === "object" && !Array.isArray(e.data)));
          }
          return false;
      }
    }

    /* An entry read from a line: parses, stands up, and
     * verifies against its own id. Anything else is null. */
    function readEntry(section, line) {
      let e = null;
      try { e = JSON.parse(line); } catch { return null; }
      if (!validEntry(section, e)) return null;
      if (typeof e.id !== "string") return null;
      const rest = { ...e };
      delete rest.id;
      return entryId(rest) === e.id ? e : null;
    }

    /* ------------------- parse and compose ------------------ */

    /* Split a record text into its lines and sort them:
     * the head, the seal, the known sections' lines, and
     * the unknown sections preserved verbatim (a maximal
     * run of lines under a mark this build does not know,
     * kept whole, in standing order). */
    function splitLines(text) {
      const out = {
        head: null, seal: null, sections: new Map(), preserved: [],
      };
      if (typeof text !== "string") return out;
      const lines = text.split("\n");
      let current = null; // {kind: "section"|"unknown", mark}
      let unknownRun = null;
      const flushUnknown = () => {
        if (unknownRun && unknownRun.length) out.preserved.push(unknownRun.join("\n"));
        unknownRun = null;
      };
      for (const rawLine of lines) {
        const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        if (out.head === null) {
          if (line.startsWith(HEAD_PREFIX)) { out.head = line; continue; }
          if (!line.trim()) continue;
          /* No head where a head must stand: the text is
           * not a circle record; read nothing from it. */
          return { head: null, seal: null, sections: new Map(), preserved: [] };
        }
        const mark = MARKS.find((m) => line.startsWith(m));
        if (mark === "#S:") {
          flushUnknown();
          current = null;
          if (out.seal === null) out.seal = line.slice(3);
          continue;
        }
        if (mark === "#R:") {
          flushUnknown();
          current = null;
          continue;
        }
        if (mark) {
          flushUnknown();
          const section = mark.slice(1, 2);
          current = { kind: "section", section };
          if (!out.sections.has(section)) out.sections.set(section, []);
          out.sections.get(section).push(line.slice(3));
          continue;
        }
        if (/^#[A-Za-z]+:/.test(line)) {
          flushUnknown();
          current = { kind: "unknown" };
          unknownRun = [line];
          continue;
        }
        if (!line.trim()) continue;
        if (current && current.kind === "section") {
          /* A continuation line inside a known section is
           * not an entry (entries are one line each); it
           * drops like any junk. */
          continue;
        }
        if (current && current.kind === "unknown" && unknownRun) {
          unknownRun.push(line);
        }
      }
      flushUnknown();
      return out;
    }

    /* Read a carried record back. A head that does not
     * verify is refused whole (id null) and every section
     * still reads, in the Whole Record's manner. */
    function parse(text) {
      const split = splitLines(text);
      const rec = {
        id: null,
        sections: {},
        preserved: split.preserved,
        seal: split.seal,
        sealState: "legacy",
        versionMark: null,
      };
      for (const s of ENTRY_SECTIONS) rec.sections[s] = [];
      if (split.head) {
        const id = split.head.slice(HEAD_PREFIX.length).trim();
        if (isCircleId(id)) rec.id = id;
      }
      for (const [section, rawLines] of split.sections) {
        const seen = new Set();
        for (const line of rawLines) {
          const entry = readEntry(section, line);
          if (entry && !seen.has(entry.id)) {
            seen.add(entry.id);
            rec.sections[section].push(entry);
          }
        }
        rec.sections[section].sort((a, b) => (a.id < b.id ? -1 : 1));
      }
      if (typeof text === "string" && text.includes("#R:")) rec.versionMark = RECORD_VERSION;
      if (rec.seal != null) {
        rec.sealState = /^[0-9a-f]{64}$/.test(rec.seal) &&
            sha256Hex(baseText(rec)) === rec.seal
          ? "verified" : "damaged";
      }
      return rec;
    }

    function composeParts(rec) {
      let body = "";
      for (const s of ENTRY_SECTIONS) {
        const entries = [...(rec.sections[s] || [])]
          .sort((a, b) => (a.id < b.id ? -1 : 1));
        for (const e of entries) body += "\n#" + s + ":" + canonical(e);
      }
      body += "\n#R:" + RECORD_VERSION;
      const tail = (rec.preserved || []).length
        ? "\n" + rec.preserved.join("\n") : "";
      return { head: rec.id ? HEAD_PREFIX + rec.id : "", body, tail };
    }

    /* The canonical base text the seal covers: the whole
     * record composed with no seal section. */
    function baseText(rec) {
      if (!rec || !rec.id) return "";
      const parts = composeParts(rec);
      return parts.head + parts.body + parts.tail;
    }

    /* Compose the Circle record. A seal that stands on
     * the record is reproduced verbatim: compose never
     * mints a seal and never repairs one, so a sealed
     * record round-trips byte-identically, seal included,
     * and a damaged seal is never laundered into a fresh
     * one by a mere read-and-rewrite. */
    function compose(rec) {
      if (!rec || !rec.id) return "";
      const parts = composeParts(rec);
      const seal = typeof rec.seal === "string" && rec.seal
        ? "\n#S:" + rec.seal : "";
      return parts.head + seal + parts.body + parts.tail;
    }

    /* A write door: this record with its seal computed
     * (or recomputed) over its canonical base text. */
    function withSeal(rec) {
      if (!rec || !rec.id) return rec;
      const base = baseText(rec);
      if (!base) return { ...rec, seal: null, sealState: "legacy" };
      return { ...rec, seal: sha256Hex(base), sealState: "verified" };
    }

    /* ---------------------- construction -------------------- */

    function emptyRecord(id) {
      const sections = {};
      for (const s of ENTRY_SECTIONS) sections[s] = [];
      return {
        id: isCircleId(id) ? id : null,
        sections, preserved: [], seal: null,
        sealState: "legacy", versionMark: RECORD_VERSION,
      };
    }

    /* Append an entry (built by makeEntry) to a record —
     * a fresh record object; the standing one is not
     * mutated. Returns null when the entry does not
     * belong to this circle's shape. */
    function addEntry(rec, section, entry) {
      if (!rec || !entry || !ENTRY_SECTIONS.includes(section)) return null;
      if (!validEntry(section, entry)) return null;
      const rest = { ...entry };
      delete rest.id;
      if (entryId(rest) !== entry.id) return null;
      const sections = { ...rec.sections };
      const held = sections[section] || [];
      if (!held.some((e) => e.id === entry.id)) {
        sections[section] = [...held, entry]
          .sort((a, b) => (a.id < b.id ? -1 : 1));
      }
      return { ...rec, sections };
    }

    /* A new circle's id, from the caller's rng (a function
     * returning hex characters): "cir-" + 20 hex. */
    function newCircleId(rng) {
      let hex = "";
      while (hex.length < 20) hex += String(rng ? rng() : "");
      return "cir-" + hex.replace(/[^0-9a-f]/gi, "").slice(0, 20).toLowerCase();
    }

    /* The founding entries: the name, the keeper, and the
     * keeper's own membership — written by the creator's
     * act, sealed by the caller (withSeal) before the
     * record first travels. */
    function foundCircle({ id, name, keeperId, keeperName, at, rng }) {
      let rec = emptyRecord(id);
      const stamps = [
        ["N", { name }, keeperId],
        ["K", { keeper: keeperId }, keeperId],
        ["M", {
          member: keeperId, name: keeperName || "Keeper",
          role: "keeper", state: "in",
        }, keeperId],
      ];
      for (const [section, fields, by] of stamps) {
        const entry = makeEntry(section, fields, by, at, rng);
        if (!entry) return null;
        rec = addEntry(rec, section, entry);
        if (!rec) return null;
      }
      return rec;
    }

    /* ------------------------ the merge --------------------- */

    /* The additions-only merge: what the incoming record
     * brings is ADDED to what stands here — entry sets
     * union by id, preserved sections union verbatim, and
     * nothing standing is ever taken away. Two records of
     * DIFFERENT circles never merge. A merge is a write:
     * the merged whole is sealed over its result. */
    function mergedWith(standing, incoming) {
      if (!incoming) return standing;
      if (!standing) return withSeal(incoming);
      if (!standing.id || !incoming.id || standing.id !== incoming.id) return standing;
      const sections = {};
      for (const s of ENTRY_SECTIONS) {
        const byId = new Map();
        for (const e of [...(standing.sections[s] || []), ...(incoming.sections[s] || [])]) {
          if (!byId.has(e.id)) byId.set(e.id, e);
        }
        sections[s] = [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
      }
      const preserved = [...(standing.preserved || [])];
      for (const p of incoming.preserved || []) {
        if (!preserved.includes(p)) preserved.push(p);
      }
      return withSeal({
        id: standing.id, sections, preserved,
        seal: null, sealState: "legacy", versionMark: RECORD_VERSION,
      });
    }

    /* --------------------- derived state -------------------- */

    /* Entries in standing order: by "at", then "id" — the
     * order derivations fold in, identical on every
     * surface that holds the same record. */
    function standingOrder(entries) {
      return [...(entries || [])].sort((a, b) => {
        if (a.at !== b.at) return a.at < b.at ? -1 : 1;
        return a.id < b.id ? -1 : 1;
      });
    }

    function lastOf(entries) {
      const ordered = standingOrder(entries);
      return ordered.length ? ordered[ordered.length - 1] : null;
    }

    /* The Circle as it currently stands, folded from its
     * facts. Pure over the record. */
    function deriveState(rec) {
      const out = {
        id: rec ? rec.id : null,
        name: null,
        keeper: null,
        members: [],
        days: [],
        talk: [],
        listOpen: [],
        listDone: [],
        places: {},
      };
      if (!rec) return out;
      const nameEntry = lastOf(rec.sections.N);
      out.name = nameEntry ? nameEntry.name : null;
      const keeperEntry = lastOf(rec.sections.K);
      out.keeper = keeperEntry ? keeperEntry.keeper : null;
      const byMember = new Map();
      for (const e of standingOrder(rec.sections.M)) byMember.set(e.member, e);
      out.members = [...byMember.values()]
        .filter((e) => e.state === "in")
        .map((e) => ({
          accountId: e.member, name: e.name, role: e.role, entryId: e.id,
        }));
      const dropped = new Set(
        (rec.sections.D || []).filter((e) => e.kind === "drop").map((e) => e.re));
      out.days = standingOrder(rec.sections.D)
        .filter((e) => e.kind !== "drop" && !dropped.has(e.id))
        .map((e) => ({
          id: e.id, pd: e.pd, moon: e.moon ?? null, day: e.day ?? null,
          title: e.title, note: e.note || "", by: e.by, at: e.at,
        }));
      const answers = new Map();
      for (const e of rec.sections.T || []) {
        if (e.kind === "answer" && e.re) {
          if (!answers.has(e.re)) answers.set(e.re, []);
          answers.get(e.re).push(e);
        }
      }
      out.talk = standingOrder(rec.sections.T).map((e) => ({
        id: e.id, kind: e.kind, text: e.text, by: e.by,
        to: e.to ?? null, re: e.re || null, needBy: e.needBy || null,
        pd: e.pd ?? null, at: e.at,
        answered: e.kind === "ask" ? (answers.get(e.id) || []).length > 0 : undefined,
        answers: e.kind === "ask"
          ? standingOrder(answers.get(e.id) || []).map((a) => a.id) : undefined,
      }));
      const doneIds = new Set(
        (rec.sections.L || []).filter((e) => e.kind === "done").map((e) => e.re));
      for (const e of standingOrder(rec.sections.L)) {
        if (e.kind === "done") continue;
        const item = { id: e.id, text: e.text, by: e.by, at: e.at };
        if (doneIds.has(e.id)) out.listDone.push(item);
        else out.listOpen.push(item);
      }
      for (const s of PLACES) {
        out.places[s] = standingOrder(rec.sections[s]).map((e) => ({
          id: e.id, subject: e.subject, text: e.text,
          data: e.data || null, by: e.by, at: e.at,
        }));
      }
      return out;
    }

    /* ----------------- pending (notifications) -------------- */

    /* What stands pending for one keeper, computed locally
     * from the record and the keeper's own watermark of
     * seen entry ids (paper §11: computed on the device,
     * from the local record; nothing delivered twice,
     * nothing silently dropped):
     *   freshTalk — talk entries not yet seen, not the
     *     keeper's own, addressed to the circle or to them;
     *   asksAwaiting — asks standing unanswered that the
     *     keeper could answer (not their own);
     *   dueDays — shared-day plans standing at or before
     *     today's Pattern Day that have not been seen;
     *   openList — the list's open items (a count with the
     *     items themselves, for the surface to speak).
     * Pure: the caller holds the watermark; markSeen
     * returns the watermark grown by the given entries. */
    function pendingFor(rec, { me, seen, todayPd } = {}) {
      const state = deriveState(rec);
      const seenSet = new Set(seen || []);
      const freshTalk = state.talk.filter((e) =>
        e.by !== me && !seenSet.has(e.id) &&
        (e.to === null || e.to === me || e.kind === "announce"));
      const asksAwaiting = state.talk.filter((e) =>
        e.kind === "ask" && !e.answered && e.by !== me &&
        (e.to === null || e.to === me));
      const dueDays = state.days.filter((e) =>
        Number.isInteger(todayPd) && e.pd <= todayPd && !seenSet.has(e.id));
      return {
        freshTalk, asksAwaiting, dueDays,
        openList: state.listOpen,
        counts: {
          freshTalk: freshTalk.length,
          asksAwaiting: asksAwaiting.length,
          dueDays: dueDays.length,
          openList: state.listOpen.length,
        },
      };
    }

    function markSeen(seen, entries) {
      const out = new Set(seen || []);
      for (const e of entries || []) {
        if (e && typeof e.id === "string") out.add(e.id);
      }
      return [...out];
    }

    /* ---------------------- plain words --------------------- */

    /* "What this circle holds", in plain words — the
     * preview a keeper reads BEFORE anything joins, in
     * the Link summary's family. */
    function circleSummary(rec) {
      const state = deriveState(rec);
      const parts = [];
      if (state.members.length) {
        parts.push(state.members.length === 1
          ? "1 member" : `${state.members.length} members`);
      }
      if (state.days.length) parts.push(`${state.days.length} shared days`);
      if (state.talk.length) parts.push(`${state.talk.length} things carried in Talk`);
      if (state.listOpen.length) parts.push(`${state.listOpen.length} things on the List`);
      let placeCount = 0;
      for (const s of PLACES) placeCount += state.places[s].length;
      if (placeCount) parts.push(`${placeCount} notes in the places`);
      const name = state.name || "An unnamed circle";
      if (!parts.length) return `${name} — nothing written down yet.`;
      return `${name} — ${parts.join(", ")}.`;
    }

    const api = {
      VERSION,
      RECORD_VERSION,
      HEAD_PREFIX,
      ENTRY_SECTIONS,
      PLACES,
      PLACE_NAMES,
      canonical,
      sha256Hex,
      isCircleId,
      isAccountId,
      entryId,
      makeEntry,
      validEntry,
      parse,
      compose,
      baseText,
      withSeal,
      emptyRecord,
      addEntry,
      newCircleId,
      foundCircle,
      mergedWith,
      standingOrder,
      deriveState,
      pendingFor,
      markSeen,
      circleSummary,
    };
    return api;
  }
);
