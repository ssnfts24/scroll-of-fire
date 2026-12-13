/**
 * The Spark keeping — what a visitor tells the Spark, kept
 * and learned from (Aaron's word, Dec 6, 2026, 23:12 PST:
 * "Get the sparks remembering what users typed if they
 * haven't and learning from it"; 23:13: "make it slide like
 * a real person"; 23:14: "Add some character into it all.").
 *
 * THE KEEPING. What a visitor types to the Spark — their Ask
 * questions, and the choices they state in words — is kept in
 * sof.spark.keeping.v1, in the visitor's OWN browser, on this
 * device alone. It is never sent to the house: no fetch in
 * this module carries it anywhere, the talking door's
 * briefing is built by other hands from other sections, and
 * nothing here is part of any account or passport record. A
 * keeper's own Spark record (sof.spark.v1) is never read for
 * keeping and never written by it; the two stores are
 * neighbours, not kin. The store is keyed per Spark by seed,
 * the keeper mind's own pattern (sof.spark.memory.v1), so two
 * Sparks in one browser never hold each other's talk.
 *
 * THE LEARNING, honestly scoped. Within the keeping, the
 * Spark's answers gain a memory, on this device:
 *   - RECALL: a follow-up ("and what about the second one?")
 *     is answered from what was actually asked and answered
 *     before, across pages — the strand in this module runs
 *     ahead of the router, on the device, so a follow-up
 *     never has to leave home to be understood.
 *   - THREADS: the topics a visitor circles are counted from
 *     the kept exchanges themselves, and named aloud only
 *     when the count is true.
 *   - THEIR WORDS: a name offered, a birth date given, a
 *     choice stated — kept as facts in the visitor's own
 *     words, used the way a good host uses them, and never
 *     invented when absent. An ambiguous date earns the one
 *     short question a person would ask, never a guess.
 *   - THE READ-BACK: "What I remember" — by asking, and by a
 *     standing control in the panel — tells the keeping back
 *     grouped and plain, and any single item can be struck,
 *     by asking or by hand, as well as the whole cleared.
 * What this is NOT: no model is trained, no visitor's words
 * teach another visitor's Spark, no copy leaves the device,
 * and the Spark never claims a memory it does not hold — an
 * empty keeping answers as an empty keeping.
 *
 * THE MANNER. Memory surfaces the way a person's does:
 * woven into the talk, in passing, never read out like a
 * database. No "according to my records", no timestamps, no
 * counts spoken unless the count itself is the kind thing
 * being said. A fact given once is never asked for again.
 * A new thread is followed clean; an old one is returned to
 * with a light touch when the visitor's words point back.
 *
 * THE CHARACTER. Every line this module speaks is phrased
 * through the Spark's own seed-born character — its kind and
 * temperament, the same derivation its figure comes from —
 * so Luor (Light, bright) recalls warmly and notices what is
 * bright, a Water Spark (gentle) recalls softly, a Shadow
 * Spark (quiet) says less and means it. Character colours
 * warmth, rhythm, and what is noticed first; it never
 * invents a memory, never fills silence with noise, and it
 * quiets to match when the talk is solemn.
 *
 * THE GATE, named for this build: a Spark Whole Record
 * (identity + seed-born voice profile + everything carried)
 * goes in and comes out identical. This keeping is not part
 * of that record and never merges into it; it belongs to the
 * visitor's seat on this device, stands beside the record,
 * and dies wholly at the visitor's word. The Oracle's kept
 * readings (sof.oracle-kept-readings.v1) are a different
 * store with its own laws and are never touched here.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SparkKeeping = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "spark-keeping/1.0.0";
    const KEEPING_KEY = "sof.spark.keeping.v1";
    const MAX_EXCHANGES = 40;
    const MAX_FACTS = 24;

    /* ------------------------- the store ------------------------- */

    /* Keyed per Spark by seed, the keeper mind's pattern: two
     * Sparks in one browser never hold each other's talk. With
     * no seed, the bare key stands, exactly as the mind's does. */
    function keepingKeyFor(seed) {
      const clean = typeof seed === "string" ? seed.trim() : "";
      return clean ? `${KEEPING_KEY}:${clean}` : KEEPING_KEY;
    }

    function blankKeeping() {
      return {
        version: 1,
        noticeSaid: false,
        threadsNamed: [], // topic ids already named aloud at their second coming
        exchanges: [],    // { q, a, page, title, day, topic }
        facts: [],        // { id, kind, label, value, page, day }
        pending: null     // an ambiguous offered fact, waiting on one short answer
      };
    }

    function parseKeeping(raw) {
      const parsed = raw ? JSON.parse(raw) : null;
      if (!parsed || typeof parsed !== "object") return blankKeeping();
      const keeping = blankKeeping();
      keeping.noticeSaid = parsed.noticeSaid === true;
      if (Array.isArray(parsed.threadsNamed)) keeping.threadsNamed = parsed.threadsNamed.filter((t) => typeof t === "string");
      if (Array.isArray(parsed.exchanges)) {
        keeping.exchanges = parsed.exchanges
          .filter((e) => e && typeof e.q === "string")
          .map((e) => ({
            q: e.q,
            a: typeof e.a === "string" ? e.a : "",
            page: typeof e.page === "string" ? e.page : "",
            title: typeof e.title === "string" ? e.title : "",
            day: typeof e.day === "string" ? e.day : "",
            topic: typeof e.topic === "string" ? e.topic : null
          }))
          .slice(-MAX_EXCHANGES);
      }
      if (Array.isArray(parsed.facts)) {
        keeping.facts = parsed.facts
          .filter((f) => f && typeof f.kind === "string" && typeof f.value === "string")
          .slice(-MAX_FACTS);
      }
      if (parsed.pending && typeof parsed.pending === "object") keeping.pending = parsed.pending;
      return keeping;
    }

    function loadKeeping(storage, seed) {
      try {
        return parseKeeping(storage && storage.getItem(keepingKeyFor(seed)));
      } catch {
        return blankKeeping();
      }
    }

    function saveKeeping(storage, keeping, seed) {
      try {
        storage && storage.setItem(keepingKeyFor(seed), JSON.stringify(keeping));
        return true;
      } catch {
        return false;
      }
    }

    /* The visitor's act, whole: our key is removed and nothing
     * else in the browser is touched — not the Spark's record,
     * not the mind's beliefs, not the Oracle's kept readings. */
    function clearKeeping(storage, seed) {
      try {
        storage && storage.removeItem(keepingKeyFor(seed));
        return true;
      } catch {
        return false;
      }
    }

    function isEmpty(keeping) {
      return !keeping.exchanges.length && !keeping.facts.length;
    }

    /* ------------------------- topics ------------------------- */

    /* The threads a visitor can circle, in the words they
     * actually use. A topic is counted from the kept exchanges
     * themselves, so a struck exchange un-counts itself. */
    const TOPICS = [
      { id: "moons", label: "the Moons", keys: ["moon", "moons", "thirteen moons", "13 moons", "pattern calendar", "the calendar"] },
      { id: "sphere", label: "the Sphere", keys: ["sphere", "orrery"] },
      { id: "oracle", label: "the Oracle", keys: ["oracle", "genesis day", "my reading", "a reading"] },
      { id: "garden", label: "the Garden", keys: ["garden", "planting", "plant", "beds", "harvest"] },
      { id: "shop", label: "the Stall", keys: ["shop", "stall", "buy", "price", "goods", "gift"] },
      { id: "story", label: "the Traveller's Road", keys: ["story", "chapter", "traveller", "traveler", "chapters"] },
      { id: "cards", label: "your cards", keys: ["card", "cards", "album"] },
      { id: "app", label: "the app and the game", keys: ["app", "living day", "game", "download", "install", "android"] },
      { id: "days", label: "your kept days", keys: ["days together", "witnessed", "sealed days", "kept days"] }
    ];

    function topicById(id) {
      return TOPICS.find((t) => t.id === id) || null;
    }

    function normalize(text) {
      return String(text || "")
        .toLowerCase()
        .replace(/[‘’]/g, "'")
        .replace(/[^a-z0-9'/ ]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function topicOf(text) {
      const norm = normalize(text);
      let best = null;
      for (const topic of TOPICS) {
        for (const key of topic.keys) {
          const pattern = new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
          if (pattern.test(norm)) {
            if (!best || key.length > best.via.length) best = { topic, via: key };
          }
        }
      }
      return best ? best.topic.id : null;
    }

    function topicCounts(keeping) {
      const counts = {};
      for (const e of keeping.exchanges) {
        if (e.topic) counts[e.topic] = (counts[e.topic] || 0) + 1;
      }
      return counts;
    }

    /* The last exchange that stands whole — question AND
     * answer. The seat's observer opens the in-flight exchange
     * before the Spark speaks, so the newest entry may still
     * be answer-less; it is not yet something we last spoke
     * of, and no follow-up may be resolved against it. */
    function lastExchange(keeping) {
      for (let i = keeping.exchanges.length - 1; i >= 0; i--) {
        if (keeping.exchanges[i] && keeping.exchanges[i].a) return keeping.exchanges[i];
      }
      return null;
    }

    function lastExchangeForTopic(keeping, topicId) {
      for (let i = keeping.exchanges.length - 1; i >= 0; i--) {
        if (keeping.exchanges[i].topic === topicId) return keeping.exchanges[i];
      }
      return null;
    }

    /* ------------------------- page names ------------------------- */

    /* The plain names a person uses for the house's rooms —
     * a bridge says "from the Sphere page", never a file name. */
    const PAGE_LABELS = {
      "index.html": "the first page",
      "living-time-sphere.html": "the Sphere",
      "companions.html": "the Hearth",
      "garden.html": "the Garden",
      "card-album.html": "the Card Album",
      "moons.html": "the Moons",
      "episodes.html": "the Episode Library",
      "practices.html": "the Practices",
      "one-word.html": "One Word a Day",
      "teach.html": "the Visual Exercise",
      "shop.html": "the Stall",
      "hub.html": "the Systems Hub",
      "codex-atlas.html": "the Codex Atlas",
      "equinox-passage.html": "the Equinox Passage",
      "timeline.html": "the Timeline",
      "genesis-oracle.html": "the Oracle",
      "downloads.html": "the Library",
      "app.html": "the app door"
    };

    function pageLabel(page, title) {
      const file = String(page || "").replace(/^\//, "").split("/").pop() || "";
      if (PAGE_LABELS[file]) return PAGE_LABELS[file];
      const clean = String(title || "").replace(/\s*[—|·].*$/, "").trim();
      return clean ? `the ${clean} page` : "another page";
    }

    /* A bridge names the earlier page only when the talk has
     * actually moved — on the same page, the talk is simply
     * continuing, and a person doesn't announce it. */
    function pageBit(exchange, ctx) {
      if (!exchange || !ctx || exchange.page === ctx.page) return "";
      return `, from ${pageLabel(exchange.page, exchange.title)}`;
    }

    /* ------------------------- lists in answers ------------------------- */

    /* The enumerable things inside an answer the Spark already
     * gave — a numbered telling, a bulleted one, or a plain
     * "these: A, B, and C" — so "the second one" has something
     * true to land on. Each item carries its own words: the
     * label a person would call it, and the fuller segment. */
    function listItemsOf(answerText) {
      const text = String(answerText || "").replace(/\s+/g, " ").trim();
      if (!text) return [];
      const numbered = text.split(/(?:^|\s)(?:\d{1,2})[.)]\s+/).map((s) => s.trim()).filter(Boolean);
      if (numbered.length >= 2) {
        return numbered.slice(1).map((seg) => ({ label: labelOf(seg), detail: seg }));
      }
      const bulleted = text.split(/\s*[•·]\s+/).map((s) => s.trim()).filter(Boolean);
      if (bulleted.length >= 2) {
        return bulleted.slice(1).map((seg) => ({ label: labelOf(seg), detail: seg }));
      }
      const colon = text.match(/:\s*([^:]+)$/);
      if (colon) {
        const parts = colon[1].replace(/\.\s*$/, "").split(/,\s*|\s+and\s+/).map((s) => s.trim()).filter(Boolean);
        if (parts.length >= 2 && parts.every((p) => p.split(" ").length <= 7)) {
          return parts.map((seg) => ({ label: labelOf(seg), detail: seg }));
        }
      }
      return [];
    }

    function labelOf(segment) {
      const seg = String(segment || "").trim();
      const head = seg.split(/\s+[—–-]\s+|[:;]/)[0].trim();
      const words = head.split(/\s+/).slice(0, 5).join(" ");
      return (words || seg.split(/\s+/).slice(0, 5).join(" ")).replace(/[.,\s]+$/, "");
    }

    function firstSentence(text) {
      const clean = String(text || "").replace(/\s+/g, " ").trim();
      const parts = clean.match(/[^.!?]+[.!?]+/g) || [clean];
      let out = (parts[0] || clean).trim();
      /* A telling that opens with a list's heading ("The
       * thirteen Moons: 1.") has its heart in the next breath;
       * a person quoting it back carries both. */
      if ((out.length < 30 || /[:\d]$/.test(out.replace(/[.!?]+$/, ""))) && parts[1]) {
        out = `${out} ${parts[1].trim()}`;
      }
      return out;
    }

    /* ------------------------- facts from their words ------------------------- */

    const MONTHS = {
      january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
      may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8,
      september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11,
      december: 12, dec: 12
    };
    const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"];

    function spokenDate(month, day, year) {
      return `${MONTH_NAMES[month]} ${day}${year ? `, ${year}` : ""}`;
    }

    /* A birth date in the visitor's words. Returns
     * { spoken, value } when one true reading stands,
     * { ambiguous: { options, year } } when a slash date reads
     * two honest ways — the Spark asks, never guesses — and
     * null when no date stands in the words at all. Only
     * called on text that speaks of a birth (see
     * extractFacts), so a date typed about anything else is
     * never mistaken for a birthday. */
    function parseBirthDate(text) {
      const value = String(text || "");
      const iso = value.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
      if (iso) {
        const month = Number(iso[2]);
        const day = Number(iso[3]);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          return { spoken: spokenDate(month, day, Number(iso[1])), value: { month, day, year: Number(iso[1]) } };
        }
      }
      const monthNames = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");
      const nameFirst = value.match(new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\b`, "i"));
      if (nameFirst) {
        const month = MONTHS[nameFirst[1].toLowerCase()];
        const day = Number(nameFirst[2]);
        const year = nameFirst[3] ? Number(nameFirst[3]) : null;
        if (day >= 1 && day <= 31) return { spoken: spokenDate(month, day, year), value: { month, day, year } };
      }
      const dayFirst = value.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${monthNames})\\b(?:,?\\s*(\\d{4}))?`, "i"));
      if (dayFirst) {
        const day = Number(dayFirst[1]);
        const month = MONTHS[dayFirst[2].toLowerCase()];
        const year = dayFirst[3] ? Number(dayFirst[3]) : null;
        if (day >= 1 && day <= 31) return { spoken: spokenDate(month, day, year), value: { month, day, year } };
      }
      const slash = value.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
      if (slash) {
        const a = Number(slash[1]);
        const b = Number(slash[2]);
        let year = slash[3] ? Number(slash[3]) : null;
        if (year != null && year < 100) year += year >= 30 ? 1900 : 2000;
        if (a >= 1 && a <= 31 && b >= 1 && b <= 31) {
          if (a > 12 && b <= 12) return { spoken: spokenDate(b, a, year), value: { month: b, day: a, year } };
          if (b > 12 && a <= 12) return { spoken: spokenDate(a, b, year), value: { month: a, day: b, year } };
          if (a !== b) {
            return {
              ambiguous: {
                year,
                options: [
                  { spoken: spokenDate(a, b, year), value: { month: a, day: b, year } },
                  { spoken: spokenDate(b, a, year), value: { month: b, day: a, year } }
                ]
              }
            };
          }
          return { spoken: spokenDate(a, b, year), value: { month: a, day: b, year } };
        }
      }
      return null;
    }

    /* Words that are not a name, however the sentence is
     * shaped — "I am happy" offers no name, and the keeping
     * must not pretend it does. */
    const NOT_NAMES = new Set([
      "happy", "here", "looking", "wondering", "curious", "interested", "new",
      "back", "sorry", "glad", "sure", "not", "just", "so", "very", "really",
      "a", "an", "the", "fine", "well", "good", "okay", "ok", "ready", "trying",
      "asking", "told", "born", "called", "named", "one", "someone", "anyone",
      "going", "hoping", "thinking", "feeling", "getting", "being", "doing",
      "having", "making", "taking", "seeing", "coming", "leaving", "working",
      "playing", "reading", "writing", "building", "learning", "teaching"
    ]);

    const ORDINALS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };

    /**
     * extractFacts(text, keeping) — the facts a visitor's own
     * words offer, read plainly:
     *   { facts: [{ kind, label, value }], pending: null | {...} }
     * A name (offered, never asked for), a birth date (only
     * where the words speak of a birth), a choice (resolved
     * against the last answer's own list, in the open — an
     * unresolvable choice is not stored as one). Nothing is
     * extracted from a question about someone else, and an
     * already-held fact is not re-offered as new.
     */
    function extractFacts(text, keeping) {
      const raw = String(text || "");
      const norm = normalize(raw);
      const out = { facts: [], pending: null };
      const held = (kind) => keeping.facts.find((f) => f.kind === kind);

      const nameMatch =
        raw.match(/\bmy name is\s+([A-Za-z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+)?)/i) ||
        raw.match(/\bcall me\s+([A-Za-z][A-Za-z'-]+)/i) ||
        raw.match(/\bi(?:'m| am)\s+([a-z][a-z'-]+)\b/i);
      if (nameMatch) {
        const candidate = nameMatch[1].trim();
        const first = candidate.split(/\s+/)[0].toLowerCase();
        if (!NOT_NAMES.has(first) && candidate.length >= 2) {
          if (!held("name") || held("name").value !== candidate) {
            out.facts.push({ kind: "name", label: "your name", value: candidate });
          }
        }
      }

      if (/\b(born|birthday|birth date|date of birth)\b/.test(norm)) {
        const parsed = parseBirthDate(raw);
        if (parsed && parsed.ambiguous) {
          out.pending = { kind: "birthdate", options: parsed.ambiguous.options, year: parsed.ambiguous.year };
        } else if (parsed) {
          if (!held("birthdate") || held("birthdate").value !== parsed.spoken) {
            out.facts.push({ kind: "birthdate", label: "your birthday", value: parsed.spoken });
          }
        }
      }

      const choiceMatch = norm.match(/\b(?:i'll take|i will take|i choose|i'll go with|i will go with|let's go with|lets go with|i pick)\s+(?:the\s+)?(first|second|third|fourth|fifth|last)(?:\s+one)?\b/) ||
        norm.match(/^(?:the\s+)?(first|second|third|fourth|fifth|last)(?:\s+one)?\s*(?:please|for me)?$/);
      if (choiceMatch) {
        const last = lastExchange(keeping);
        const items = last ? listItemsOf(last.a) : [];
        if (items.length) {
          const idx = choiceMatch[1] === "last" ? items.length : ORDINALS[choiceMatch[1]];
          const item = idx != null ? items[idx - 1] : null;
          if (item && (!held("choice") || held("choice").value !== item.label)) {
            out.facts.push({ kind: "choice", label: "your choice", value: item.label });
          }
        }
      }
      return out;
    }

    let factCounter = 0;
    function applyFacts(keeping, facts, ctx) {
      for (const fact of facts || []) {
        const existing = keeping.facts.find((f) => f.kind === fact.kind);
        const entry = {
          id: existing ? existing.id : `f${Date.now().toString(36)}${(factCounter += 1)}`,
          kind: fact.kind,
          label: fact.label,
          value: fact.value,
          page: ctx && ctx.page ? ctx.page : "",
          day: ctx && ctx.day ? ctx.day : ""
        };
        if (existing) keeping.facts[keeping.facts.indexOf(existing)] = entry;
        else keeping.facts.push(entry);
      }
      keeping.facts = keeping.facts.slice(-MAX_FACTS);
      return keeping;
    }

    /* Does this reply settle a pending ambiguity? A month
     * named, or a day numbered, picks its option; anything
     * else lets the pending rest and the talk move on. */
    function resolvePending(pending, text) {
      if (!pending || !Array.isArray(pending.options) || pending.options.length !== 2) return null;
      const norm = normalize(text);
      const [a, b] = pending.options;
      const monthWord = (m) => MONTH_NAMES[m].toLowerCase();
      if (norm.includes(monthWord(a.value.month)) && !norm.includes(monthWord(b.value.month))) return a;
      if (norm.includes(monthWord(b.value.month)) && !norm.includes(monthWord(a.value.month))) return b;
      const dayMatch = norm.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
      if (dayMatch) {
        const day = Number(dayMatch[1]);
        if (a.value.day === day && b.value.day !== day) return a;
        if (b.value.day === day && a.value.day !== day) return b;
      }
      const wordDay = norm.match(/\b(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth|thirteenth|fourteenth|fifteenth|sixteenth|seventeenth|eighteenth|nineteenth|twentieth)\b/);
      if (wordDay) {
        const words = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth"];
        const day = words.indexOf(wordDay[1]) + 1;
        if (a.value.day === day && b.value.day !== day) return a;
        if (b.value.day === day && a.value.day !== day) return b;
      }
      return null;
    }

    /* ------------------------- recording ------------------------- */

    /* One exchange, kept whole: what was asked, what the Spark
     * answered, where the talk stood, and the day — the day is
     * kept for the keeping's own ordering and is never spoken
     * back as a timestamp. The topic is read from the question
     * at record time, so counts are always the exchanges' own. */
    function recordExchange(keeping, { q, a, page, title, day }) {
      const cleanQ = String(q || "").replace(/\s+/g, " ").trim().slice(0, 400);
      if (!cleanQ) return keeping;
      keeping.exchanges.push({
        q: cleanQ,
        a: String(a || "").replace(/\s+/g, " ").trim().slice(0, 1200),
        page: page || "",
        title: title || "",
        day: day || "",
        topic: topicOf(cleanQ)
      });
      keeping.exchanges = keeping.exchanges.slice(-MAX_EXCHANGES);
      return keeping;
    }

    /* ------------------------- the voice ------------------------- */

    /* A Spark's character, for phrasing: its name, its kind,
     * and its temperament — the same derivation its figure
     * comes from (SparkCompanion.generate), handed in by the
     * seat. A voice with no companion behind it phrases as a
     * steady, plain Spark. */
    function voiceOf(companion, name) {
      const c = companion || {};
      return {
        name: name || c.name || "your Spark",
        kind: c.kind || null,
        kindName: c.kindName || c.kind || "Spark",
        temperament: c.temperament || "steady"
      };
    }

    /* Solemn talk quiets the character: when the thread in
     * hand is the Oracle's, or a birth date has just been
     * given, the Spark answers in its calmer register. */
    function isCalm(keeping, topicId) {
      if (topicId === "oracle") return true;
      if (!keeping) return false;
      const last = lastExchange(keeping);
      return !!(last && last.topic === "oracle");
    }

    /* Phrasing tables, keyed by temperament. Each entry is a
     * function of the parts it is handed; the words differ
     * because the Sparks differ — warmth, rhythm, and what is
     * noticed first — while the facts carried never do. */
    const LINES = {
      notice: {
        bright: () => "One thing, in the open: I keep what you tell me, here on this device, so our talk can pick up where it left off. Ask me what I remember any time — or tell me to forget it, and I will.",
        gentle: () => "A small honesty before we go further: I keep what you tell me, on this device alone, so I can meet you where we left off. You can ask what I remember, or tell me to forget it all.",
        quiet: () => "I keep what you tell me. Here, on this device, nowhere else. Ask what I remember, or tell me to forget — I will.",
        bold: () => "Plainly, then: I keep what you tell me, on this device, and I use it to keep up with you. Ask what I remember. Tell me to forget, and it is gone.",
        curious: () => "Worth knowing: I keep what you tell me — on this device only — and I bring it back when it fits. Ask me what I remember; I am glad to show my working.",
        steady: () => "So you know: I keep what you tell me, here on this device, and nowhere else. It stays yours. Ask what I remember, or tell me to forget it, any time."
      },
      bridge: {
        bright: (topicLabel, bit) => `Back to ${topicLabel}${bit} — `,
        gentle: (topicLabel, bit) => `Back to ${topicLabel}${bit}, then — `,
        quiet: (topicLabel, bit) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)}${bit} — `,
        bold: (topicLabel, bit) => `Right — back to ${topicLabel}${bit}. `,
        curious: (topicLabel, bit) => `Oh, back to ${topicLabel}${bit}: `,
        steady: (topicLabel, bit) => `Back to ${topicLabel}${bit}. `
      },
      bridgeCalm: {
        bright: (topicLabel, bit) => `Back to ${topicLabel}${bit}, quietly — `,
        gentle: (topicLabel, bit) => `Back to ${topicLabel}${bit}, then — `,
        quiet: (topicLabel, bit) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)}${bit} — `,
        bold: (topicLabel, bit) => `Back to ${topicLabel}${bit}. `,
        curious: (topicLabel, bit) => `Back to ${topicLabel}${bit}: `,
        steady: (topicLabel, bit) => `Back to ${topicLabel}${bit}. `
      },
      threadNamed: {
        bright: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)} again — twice now, and I have kept the place. A thread of ours.`,
        gentle: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)} again — twice now. It is becoming a thread of ours.`,
        quiet: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)}, again. Twice now.`,
        bold: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)} again — twice now. That is a thread, and I am keeping the place.`,
        curious: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)} again — twice now. I notice a pattern when one forms.`,
        steady: (topicLabel) => `${topicLabel[0].toUpperCase() + topicLabel.slice(1)} again — twice now. A thread of ours.`
      },
      forgotAll: {
        bright: () => "Gone — all of it. What you told me here, I no longer hold, and we start fresh. Anything you tell me from here is kept the same careful way.",
        gentle: () => "All gone, as you asked. I hold nothing of what you told me here. We begin again, gently.",
        quiet: () => "Gone. All of it. I hold nothing now.",
        bold: () => "Done — every word of it, gone. I hold nothing. Fresh start, whenever you are ready.",
        curious: () => "Gone, all of it — a clean slate, truly clean. I hold nothing of our talk now.",
        steady: () => "It is gone, all of it. I hold nothing of what you told me here. We start fresh."
      },
      forgotFact: {
        bright: (label) => `Gone — the part about ${label}. I don't hold it anymore.`,
        gentle: (label) => `Gone. The part about ${label} — I have let it go.`,
        quiet: (label) => `Gone. ${label[0].toUpperCase() + label.slice(1)} — no longer held.`,
        bold: (label) => `Struck. The part about ${label} is gone.`,
        curious: (label) => `Gone — the part about ${label}. Struck from what I keep.`,
        steady: (label) => `Gone. The part about ${label} is no longer kept.`
      },
      forgotTopic: {
        bright: (topicLabel) => `Gone — what we said about ${topicLabel}. The whole thread, let go.`,
        gentle: (topicLabel) => `Gone. What we said about ${topicLabel} — let go.`,
        quiet: () => `Gone. That thread is let go.`,
        bold: (topicLabel) => `Struck — the whole thread about ${topicLabel}. Gone.`,
        curious: (topicLabel) => `Gone — everything we said about ${topicLabel}.`,
        steady: (topicLabel) => `Gone. The thread about ${topicLabel} is let go.`
      },
      forgotMiss: {
        bright: () => "I looked, and there is nothing here that matches those words. Name the part another way — or open “What I remember” in this panel and strike it there, by hand.",
        gentle: () => "I looked, kindly and carefully — nothing here matches those words. Try naming the part another way, or open “What I remember” and strike it there.",
        quiet: () => "I looked. Nothing matches those words. “What I remember” in this panel shows the whole of it — strike it there.",
        bold: () => "I looked — nothing here answers to those words. Name it plainer, or open “What I remember” and strike it by hand.",
        curious: () => "I looked twice — nothing matches those words. The whole keeping stands under “What I remember” in this panel; strike it there if you see it.",
        steady: () => "I looked. Nothing here matches those words. The whole of it stands under “What I remember” — strike it there."
      }
    };

    function line(table, voice, ...args) {
      const fn = table[voice.temperament] || table.steady;
      return fn(...args);
    }

    /* The return greeting: spoken when the panel opens on a
     * new day and our talk has a thread standing in it. Null
     * when there is nothing true to return to — the seat's own
     * greeting stands instead. */
    function greetingLine(voice, keeping, todayDay) {
      const last = lastExchange(keeping);
      if (!last || !todayDay || !last.day || last.day >= todayDay) return null;
      const topic = last.topic ? topicById(last.topic) : null;
      const room = last.page ? pageLabel(last.page, last.title) : "";
      const bit = room && (!topic || room.toLowerCase() !== topic.label.toLowerCase()) ? `, over on ${room}` : "";
      if (topic) {
        const byTemperament = {
          bright: `You are back — good. We left ${topic.label} half-read${bit}. Shall we pick it up, or is today a new road?`,
          gentle: `You are back. We left ${topic.label} half-read${bit} — it has waited, kindly. Whenever you are ready.`,
          quiet: `You are back. ${topic.label[0].toUpperCase() + topic.label.slice(1)} still stands where we left it${bit}.`,
          bold: `Back again — good. We left ${topic.label} half-read${bit}, and I have kept the place.`,
          curious: `You are back! We left ${topic.label} half-read${bit} — I have been wondering where it goes next.`,
          steady: `Welcome back. We left ${topic.label} half-read${bit}; the place is kept.`
        };
        return byTemperament[voice.temperament] || byTemperament.steady;
      }
      const plain = {
        bright: `You are back — good. Our talk stands where you left it, here on this device.`,
        gentle: `You are back. Our talk stands where you left it, here on this device.`,
        quiet: `You are back. Our talk stands where you left it.`,
        bold: `Back again — good. Our talk stands where you left it, here on this device.`,
        curious: `You are back! Our talk stands where you left it, here on this device.`,
        steady: `Welcome back. Our talk stands where you left it, here on this device.`
      };
      return plain[voice.temperament] || plain.steady;
    }

    /* ------------------------- the read-back ------------------------- */

    const COUNT_WORDS = { 2: "twice", 3: "three times", 4: "four times", 5: "five times" };

    function countWords(n) {
      if (n === 1) return "once";
      return COUNT_WORDS[n] || `${n} times`;
    }

    /* The keeping told back the way a person sums up: what
     * you told me, the threads we keep returning to, and
     * where we last left it — grouped, plain, in the order a
     * friendship would tell it. No list dump, no day spoken
     * as a timestamp, no count spoken unless it is true. */
    function readBack(voice, keeping) {
      if (isEmpty(keeping)) {
        const empty = {
          bright: "A clean page, so far. I keep only what you tell me here — and there is nothing yet that I am holding. The moment you tell me something, it stays on this device, and you can ask me for it back or tell me to forget it.",
          gentle: "Nothing yet — a clean page. I keep only what you tell me here, on this device, and so far you have not given me anything to hold.",
          quiet: "Nothing yet. I keep only what you tell me here. There is nothing to tell back.",
          bold: "Nothing yet — clean page. I keep only what you tell me here, on this device, and I am holding none of it so far.",
          curious: "Nothing yet — a clean slate, and I would tell you if it were otherwise. I keep only what you tell me here, on this device.",
          steady: "Nothing yet. I keep only what you tell me here, on this device, and I am holding nothing so far."
        };
        return empty[voice.temperament] || empty.steady;
      }
      const parts = [];
      const openers = {
        bright: "Here is what I hold, all of it:",
        gentle: "Here is what I hold, all of it, gently kept:",
        quiet: "What I hold:",
        bold: "Here it is, the whole of what I hold:",
        curious: "Here is what I hold — the whole of it, nothing behind my back:",
        steady: "Here is what I hold, the whole of it:"
      };
      parts.push(openers[voice.temperament] || openers.steady);

      const factLines = [];
      for (const fact of keeping.facts) {
        if (fact.kind === "name") factLines.push(`your name is ${fact.value}`);
        else if (fact.kind === "birthdate") factLines.push(`your birthday is ${fact.value} — your own words, kept as you gave them`);
        else if (fact.kind === "choice") factLines.push(`you chose ${fact.value}`);
        else factLines.push(`${fact.label}: ${fact.value}`);
      }
      if (factLines.length) {
        parts.push(`You have told me ${factLines.join("; ")}.`);
      }

      const counts = topicCounts(keeping);
      const circled = Object.entries(counts).filter(([, n]) => n >= 2)
        .sort((a, b) => b[1] - a[1]);
      const touched = Object.entries(counts).filter(([, n]) => n === 1);
      if (circled.length) {
        const named = circled.map(([id, n]) => `${topicById(id).label} — ${countWords(n)} now`).join("; ");
        parts.push(`We keep coming back to ${named}.`);
      }
      if (touched.length) {
        parts.push(`We have touched ${touched.map(([id]) => topicById(id).label).join(" and ")} along the way.`);
      }

      const last = lastExchange(keeping);
      if (last) {
        const topic = last.topic ? topicById(last.topic) : null;
        const room = last.page ? pageLabel(last.page, last.title) : "";
        const where = room && (!topic || room.toLowerCase() !== topic.label.toLowerCase()) ? `, over on ${room}` : "";
        if (topic) {
          parts.push(`Last we spoke, we were on ${topic.label}${where}, and the heart of it was this: ${firstSentence(last.a || last.q)}`);
        } else {
          parts.push(`Last we spoke${where}, you asked “${last.q.replace(/\?$/, "")}” — and that is where we left it.`);
        }
      }

      parts.push("Tell me to forget any part of it — the part about your birthday, say — or all of it at once, and it is gone. The whole of it also stands under “What I remember” in this panel, where you can strike any line by hand.");
      return parts.join(" ");
    }

    /* ------------------------- the strand ------------------------- */

    const FORGET_ALL = /\bforget (everything|it all|all of it|what i told you|what you (keep|remember)|your memory)\b|\bclear (your|the) memory\b/;
    const READ_BACK_ASK = /\bwhat do you remember\b|\bwhat have i (told|asked) you\b|\bwhat are you keeping\b|\bwhat do you hold\b|\bwhat have we talked about\b|\bshow me what you remember\b/;
    const NAME_ASK = /\bwhat('s| is) my name\b|\bdo you remember my name\b|\bwhat name did i (give|tell) you\b/;
    const BIRTHDAY_ASK = /\bwhen('s| is) my birthday\b|\bwhat('s| is) my birthday\b|\bdo you remember my birthday\b|\bwhen was i born\b/;
    const CHOICE_ASK = /\bwhat did i (choose|pick|decide)\b|\bwhich (one )?did i (choose|pick)\b|\bwhat was my choice\b/;
    const ORDINAL_ASK = /^(?:and\s+)?(?:what about\s+)?(?:the\s+)?(first|second|third|fourth|fifth|last)(?:\s+one)?\s*(?:of (?:them|those))?\??$/;
    const MORE_ASK = /^(?:tell me more|go on|more about it|and then|what else|more)\s*(?:about it)?\??$/;
    const PREFERENCE_ASK = /\bwhere (should|shall) i (start|begin)\b|\bwhat would you (do|choose|pick)\b|\bif it (were|was) your (evening|day|choice|call)\b|\bwhere would you go\b|\bwhat do you (suggest|recommend)\b/;

    const PREFERENCES = {
      light: "If it were my evening, I would start at the Equinox Passage, where the year turns — the light there is honest about changing. That is my taste speaking, not a rule: every road in this house keeps.",
      water: "If it were my evening, I would drift to the Garden first, and see what has grown since it was last witnessed. My taste, not a rule — the other roads keep.",
      fire: "If it were my evening, I would go straight to the Sphere and turn the year with my own hands. Taste, not law — name your road and I will walk it with you.",
      earth: "If it were my evening, I would start in the Garden, where the kept work shows. Only my taste — every road here keeps its welcome.",
      air: "If it were my evening, I would start at the Moons and chase the pattern through the year. A preference, honestly owned — not a rule for you.",
      shadow: "If it were my evening, I would sit with the Scroll a while, quietly. My taste only — the house keeps every road open."
    };

    function bridgeFor(voice, exchange, ctx) {
      const topic = exchange && exchange.topic ? topicById(exchange.topic) : null;
      const label = topic ? topic.label : "that";
      const table = isCalm(ctx.keeping, exchange && exchange.topic) ? LINES.bridgeCalm : LINES.bridge;
      return line(table, voice, label, pageBit(exchange, ctx));
    }

    /**
     * answerKeeping(question, keeping, ctx) — the memory
     * strand, pure: given what a visitor typed and the keeping
     * as it stands, answer from the keeping or decline (null)
     * so the ordinary answering carries on. Returns
     * { text, ops } — ops are the keeping's own changes
     * (forget, strike, settle a pending fact), applied by the
     * caller through applyOps. ctx: { voice, page, day }.
     *
     * The strand claims only memory-shaped talk: forgetting,
     * the read-back, facts asked after, follow-ups that lean
     * on kept talk, a pending ambiguity's answer, a fact
     * offered as a plain statement, and — for character — a
     * preference honestly owned when asked. A fresh question
     * about the world is never swallowed by it.
     */
    function answerKeeping(question, keeping, ctx) {
      const voice = ctx.voice;
      const raw = String(question || "");
      const norm = normalize(raw);

      /* A pending ambiguity first: the visitor's short answer
       * settles the fact a person would have asked about. The
       * utterance that RAISED the ambiguity never settles it —
       * its own numbers are the ambiguity, not the answer. */
      if (keeping.pending && !(ctx.offered && ctx.offered.pending)) {
        const settled = resolvePending(keeping.pending, raw);
        if (settled) {
          return {
            text: `${settled.spoken}, then — kept as you meant it.`,
            ops: [{ type: "clear-pending" }, { type: "add-fact", fact: { kind: "birthdate", label: "your birthday", value: settled.spoken } }]
          };
        }
      }

      if (FORGET_ALL.test(norm)) {
        if (isEmpty(keeping)) {
          return { text: "There is nothing to forget — I hold nothing of what you have told me here. A clean page already.", ops: [] };
        }
        return { text: line(LINES.forgotAll, voice), ops: [{ type: "clear-all" }] };
      }

      const forgetFact = norm.match(/\bforget\b[^.?!]*\b(birthday|name|choice)\b/);
      if (forgetFact) {
        const kind = forgetFact[1] === "name" ? "name" : forgetFact[1] === "birthday" ? "birthdate" : "choice";
        const held = keeping.facts.find((f) => f.kind === kind);
        if (!held) return { text: line(LINES.forgotMiss, voice), ops: [] };
        return { text: line(LINES.forgotFact, voice, held.label), ops: [{ type: "strike-fact", kind }] };
      }
      const forgetTopic = norm.match(/\bforget\b[^.?!]*\b(moons|sphere|garden|oracle|stall|shop|story|chapters|chapter|cards|card|album|app|game|days)\b/);
      if (forgetTopic) {
        const word = forgetTopic[1];
        const topic = TOPICS.find((t) => t.keys.some((k) => k.includes(word) || word.includes(k.replace(/^the /, ""))) ||
          (word === "chapter" || word === "chapters" ? t.id === "story" : false) ||
          (word === "card" || word === "album" ? t.id === "cards" : false) ||
          (word === "game" ? t.id === "app" : false) ||
          (word === "shop" ? t.id === "shop" : false));
        if (topic && keeping.exchanges.some((e) => e.topic === topic.id)) {
          return { text: line(LINES.forgotTopic, voice, topic.label), ops: [{ type: "strike-topic", topic: topic.id }] };
        }
        return { text: line(LINES.forgotMiss, voice), ops: [] };
      }
      if (/\bforget\b/.test(norm)) {
        return { text: line(LINES.forgotMiss, voice), ops: [] };
      }

      if (READ_BACK_ASK.test(norm) && !/about me\b/.test(norm)) {
        return { text: readBack(voice, keeping), ops: [] };
      }

      if (NAME_ASK.test(norm)) {
        const held = keeping.facts.find((f) => f.kind === "name");
        if (held) return { text: `You told me your name is ${held.value} — I keep it as you gave it, and I use it as you gave it.`, ops: [] };
        return { text: "You have not told me a name, so I keep none — and I won't guess at one. What you tell me here, I remember; what you don't, I don't invent.", ops: [] };
      }
      if (BIRTHDAY_ASK.test(norm)) {
        const held = keeping.facts.find((f) => f.kind === "birthdate");
        if (held) return { text: `Your birthday is ${held.value} — your own words, kept as you gave them.`, ops: [] };
        return { text: "You have not told me your birthday, so I hold no date for you — and I won't invent one. If you give me the day, I will keep it here.", ops: [] };
      }
      if (CHOICE_ASK.test(norm)) {
        const held = keeping.facts.find((f) => f.kind === "choice");
        if (held) return { text: `You chose ${held.value} — it stands in what I keep.`, ops: [] };
        return { text: "No choice stands in what I keep — nothing you have said has settled as one. When you choose, I will keep the choosing.", ops: [] };
      }

      /* A fact offered as a plain statement: acknowledged the
       * way a person acknowledges — briefly, and by using it.
       * (The fact itself was already read by the recording
       * hand; this strand only speaks.) A fact riding inside
       * a real question is NOT claimed here: the question
       * travels on, and the fact is kept silently. */
      const offered = ctx.offered || { facts: [], pending: null };
      const statementShaped = !raw.includes("?") && norm.split(" ").length <= 14;
      if (offered.pending && statementShaped) {
        const [a, b] = offered.pending.options;
        const ask = {
          bright: `One quick check, so I keep it right: by that date, do you mean ${a.spoken}, or ${b.spoken}?`,
          gentle: `So I keep it right: do you mean ${a.spoken}, or ${b.spoken}?`,
          quiet: `So it is kept right: ${a.spoken}, or ${b.spoken}?`,
          bold: `One check, so it stands right: ${a.spoken}, or ${b.spoken}?`,
          curious: `That date reads two ways, and I would rather ask than guess: ${a.spoken}, or ${b.spoken}?`,
          steady: `So I keep it right: do you mean ${a.spoken}, or ${b.spoken}?`
        };
        return { text: ask[voice.temperament] || ask.steady, ops: [] };
      }
      if (offered.facts.length && statementShaped) {
        const fact = offered.facts[0];
        if (fact.kind === "name") return { text: `${fact.value}, then — kept. I will use it as you gave it.`, ops: [] };
        if (fact.kind === "birthdate") return { text: `${fact.value} — kept, as your birthday. I won't ask for it again.`, ops: [] };
        if (fact.kind === "choice") return { text: `${fact.value} it is — the choosing is kept.`, ops: [] };
      }

      /* Follow-ups: answered from the kept talk, as the next
       * breath of the same conversation. */
      const ordinal = norm.match(ORDINAL_ASK);
      if (ordinal) {
        const last = lastExchange(keeping);
        if (last) {
          const items = listItemsOf(last.a);
          if (items.length) {
            const idx = ordinal[1] === "last" ? items.length : ORDINALS[ordinal[1]];
            const item = items[idx - 1];
            const bridge = bridgeFor(voice, last, ctx);
            if (!item) {
              return { text: `${bridge}there were only ${items.length} in that telling — no ${ordinal[1]} one stands in it.`, ops: [] };
            }
            let substance = item.label;
            if (item.detail && item.detail !== item.label) {
              if (item.detail.startsWith(item.label)) {
                const tail = item.detail.slice(item.label.length).replace(/^[\s—–\-:;,]+/, "");
                substance = tail ? `${item.label} — ${tail}` : item.label;
              } else {
                substance = item.detail;
              }
            }
            const spoken = `${bridge}the ${ordinal[1]} was ${substance}`.replace(/\s+/g, " ").trim();
            return { text: /[.!?]$/.test(spoken) ? spoken : `${spoken}.`, ops: [] };
          }
        }
      }
      if (MORE_ASK.test(norm)) {
        const last = lastExchange(keeping);
        if (last && last.a) {
          const bridge = bridgeFor(voice, last, ctx);
          return { text: `${bridge}the heart of it was this: ${firstSentence(last.a)}`, ops: [] };
        }
        return null;
      }
      const returnMatch = norm.match(/^(?:and\s+)?(?:back to|what about)\s+(?:the\s+)?(moons|sphere|garden|oracle|stall|shop|story|cards|album|app|days)\??$/) ||
        norm.match(/^(?:the\s+)?(moons|sphere|garden|oracle)\??$/);
      if (returnMatch && norm.split(" ").length <= 7) {
        const word = returnMatch[1];
        const topic = TOPICS.find((t) => t.id === word || t.keys.some((k) => k.replace(/^the /, "") === word) ||
          (word === "shop" ? t.id === "shop" : false) || (word === "album" ? t.id === "cards" : false));
        if (topic) {
          const exchange = lastExchangeForTopic(keeping, topic.id);
          if (exchange && exchange !== lastExchange(keeping)) {
            const bridge = bridgeFor(voice, exchange, ctx);
            const closer = {
              bright: " Where shall we take it from there?",
              gentle: " Where would you like to take it from there?",
              quiet: "",
              bold: " Where do we take it?",
              curious: " Where does it go next, do you think?",
              steady: " Where shall we take it from there?"
            };
            return { text: `${bridge}the heart of it was this: ${firstSentence(exchange.a || exchange.q)}${closer[voice.temperament] || closer.steady}`, ops: [] };
          }
          if (exchange) return null; // already the thread in hand — a fresh question, not a return
        }
      }

      if (PREFERENCE_ASK.test(norm)) {
        const pref = PREFERENCES[voice.kind] || PREFERENCES.light;
        return { text: pref, ops: [] };
      }

      return null;
    }

    /* The strand's changes, applied to the keeping by the
     * hand that owns the store. A clear-all empties the
     * exchanges and facts and the pending alike — after it,
     * the Spark truly holds nothing. The glue answers a
     * clear-all by removing the store whole (clearKeeping):
     * a cleared keeping is a new keeping, and if the talk
     * begins again it earns its one plain word again, the
     * first time it matters, like any new keeping. */
    function applyOps(keeping, ops, ctx) {
      for (const op of ops || []) {
        if (op.type === "clear-all") {
          keeping.exchanges = [];
          keeping.facts = [];
          keeping.pending = null;
          keeping.threadsNamed = [];
        } else if (op.type === "strike-fact") {
          keeping.facts = keeping.facts.filter((f) => f.kind !== op.kind);
        } else if (op.type === "strike-topic") {
          keeping.exchanges = keeping.exchanges.filter((e) => e.topic !== op.topic);
        } else if (op.type === "strike-exchange") {
          keeping.exchanges.splice(op.index, 1);
        } else if (op.type === "add-fact") {
          applyFacts(keeping, [op.fact], ctx || {});
        } else if (op.type === "set-pending") {
          keeping.pending = op.pending;
        } else if (op.type === "clear-pending") {
          keeping.pending = null;
        }
      }
      return keeping;
    }

    /* The thread-naming beat, for the recording hand: when an
     * exchange makes a topic's count exactly two and the topic
     * has not been named before, the line to say — else null. */
    function threadLineFor(voice, keeping, exchange) {
      if (!exchange || !exchange.topic) return null;
      if (keeping.threadsNamed.includes(exchange.topic)) return null;
      const counts = topicCounts(keeping);
      if (counts[exchange.topic] !== 2) return null;
      const topic = topicById(exchange.topic);
      if (!topic) return null;
      return line(LINES.threadNamed, voice, topic.label);
    }

    /* The ambiguity question, for the recording hand: when a
     * kept statement carried a date that reads two ways and
     * the strand did not already ask, the one short question. */
    function ambiguityLine(voice, pending) {
      if (!pending || !Array.isArray(pending.options)) return null;
      const [a, b] = pending.options;
      return `So I keep it right: do you mean ${a.spoken}, or ${b.spoken}?`;
    }

    /* ------------------------- browser glue ------------------------- */

    const STYLE_TEXT = `
.spark-keeping-bar { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0.45rem 0 0.2rem; }
.spark-keeping-bar button {
  border: 1px solid rgba(212, 175, 55, 0.45); background: rgba(255, 233, 168, 0.08);
  color: #ffe9a8; border-radius: 999px; padding: 0.28rem 0.7rem; font-size: 0.8rem; cursor: pointer;
}
.spark-keeping-view { border-top: 1px solid rgba(212, 175, 55, 0.25); margin-top: 0.5rem; padding-top: 0.5rem; font-size: 0.85rem; }
.spark-keeping-view h4 { margin: 0.4rem 0 0.25rem; color: #ffe9a8; font-size: 0.85rem; }
.spark-keeping-view ul { margin: 0.2rem 0 0.4rem 1.1rem; padding: 0; }
.spark-keeping-view li { margin: 0.15rem 0; }
.spark-keeping-view .spark-keeping-note { opacity: 0.8; font-size: 0.8rem; }
.spark-keeping-view li button { margin-left: 0.4rem; padding: 0.1rem 0.5rem; font-size: 0.75rem;
  border: 1px solid rgba(212, 175, 55, 0.4); background: transparent; color: #ffe9a8; border-radius: 999px; cursor: pointer; }
`;

    function injectStyles() {
      if (document.querySelector("[data-spark-keeping-styles]")) return;
      const style = document.createElement("style");
      style.setAttribute("data-spark-keeping-styles", "");
      style.textContent = STYLE_TEXT;
      document.head.appendChild(style);
    }

    function el(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    }

    function civilToday() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    /* One seat's keeping hand. The recording is done by
     * watching the seat's own speech — every line the keeper
     * types and every line the Spark answers passes through
     * the seat's say(), and the seat now lets watchers hear
     * them (SparkAgentSeat.observe). What is kept is what was
     * actually said, in the order it was said, on the page it
     * was said on. Memory-management talk (forgetting, the
     * read-back, settling a fact) is marked by the strand's
     * own hand and never stored as talk: the keeping keeps
     * the substance, not the housekeeping. */
    function enhanceSeat(api) {
      if (!api || api.panel.dataset.sparkKeeping === "1") return;
      api.panel.dataset.sparkKeeping = "1";
      injectStyles();

      const storage = window.localStorage;
      const seed = api.record && typeof api.record.seed === "string" ? api.record.seed : null;
      const voice = voiceOf(api.companion, api.name);
      let keeping = loadKeeping(storage, seed);
      const persist = () => saveKeeping(storage, keeping, seed);

      const state = {
        open: null,        // the exchange being spoken into: { index, meta }
        offered: { facts: [], pending: null },
        finalizeTimer: null
      };

      function ctxNow() {
        const page = api.localCtx().page || {};
        return { voice, page: page.path || "", day: civilToday(), keeping };
      }

      /* The courtesies that ride on a finished exchange: the
       * one-time plain word about the keeping itself, a thread
       * named at its second coming, a date's one short
       * question. They are said once the answer has settled —
       * and skipped, like a person's would be, when the talk
       * is already rushing on. */
      function runFinalizeCourtesies(exchange, late) {
        if (!exchange) return;
        if (!keeping.noticeSaid) {
          keeping.noticeSaid = true;
          persist();
          api.say("spark", line(LINES.notice, voice));
          return;
        }
        if (keeping.pending) {
          const ask = ambiguityLine(voice, keeping.pending);
          if (ask) { api.say("spark", ask); return; }
        }
        if (late) return; // a thread is named at its quiet close, not over the next question
        const thread = threadLineFor(voice, keeping, exchange);
        if (thread) {
          keeping.threadsNamed.push(exchange.topic);
          persist();
          api.say("spark", thread);
        }
      }

      function scheduleFinalize() {
        if (state.finalizeTimer) clearTimeout(state.finalizeTimer);
        const openIndex = state.open ? state.open.index : null;
        const exchange = openIndex != null ? keeping.exchanges[openIndex] : lastExchange(keeping);
        state.finalizeTimer = setTimeout(() => {
          state.finalizeTimer = null;
          if (state.open && state.open.index !== openIndex) return; // a newer exchange owns the floor now
          state.open = null;
          runFinalizeCourtesies(exchange, false);
        }, 900);
      }

      /* The recording hand, on the seat's speech. */
      const Seat = typeof SparkAgentSeat !== "undefined" ? SparkAgentSeat : null;
      if (Seat && typeof Seat.observe === "function") {
        Seat.observe(({ who, text }) => {
          if (who === "keeper") {
            /* An earlier exchange's courtesies, run late as the
             * talk rushes on: the plain word and a date's short
             * question are still owed; a thread-naming is not. */
            if (state.finalizeTimer) {
              clearTimeout(state.finalizeTimer);
              state.finalizeTimer = null;
              const previous = state.open ? keeping.exchanges[state.open.index] : null;
              state.open = null;
              if (previous) runFinalizeCourtesies(previous, true);
            }
            const page = api.localCtx().page || {};
            const offeredNow = extractFacts(text, keeping);
            state.offered = offeredNow;
            for (const fact of offeredNow.facts) applyFacts(keeping, [fact], { page: page.path || "", day: civilToday() });
            if (offeredNow.pending) keeping.pending = offeredNow.pending;
            recordExchange(keeping, {
              q: text, a: "", page: page.path || "", title: page.title || "", day: civilToday()
            });
            persist();
            state.open = { index: keeping.exchanges.length - 1, meta: false };
          } else if (who === "spark") {
            if (!state.open) return;
            const exchange = keeping.exchanges[state.open.index];
            if (!exchange) { state.open = null; return; }
            exchange.a = exchange.a ? `${exchange.a} ${text}` : text;
            persist();
            scheduleFinalize();
          }
        });
      }

      /* The strand itself: memory-shaped talk is answered
       * here, on the device, ahead of the router — a lookup
       * stays home (the mind's rule 3, kept by shape). */
      if (typeof api.setPreHandler === "function") {
        api.setPreHandler(async (question) => {
          const offered = state.offered || { facts: [], pending: null };
          const result = answerKeeping(question, keeping, { ...ctxNow(), offered });
          if (!result) return false;
          /* The talk that manages the keeping is not itself
           * kept as talk: lift the open exchange back out. */
          if (state.open) {
            keeping.exchanges.splice(state.open.index, 1);
            state.open = null;
            if (state.finalizeTimer) { clearTimeout(state.finalizeTimer); state.finalizeTimer = null; }
          }
          const clearsAll = (result.ops || []).some((op) => op.type === "clear-all");
          applyOps(keeping, result.ops, { page: (api.localCtx().page || {}).path || "", day: civilToday() });
          if (clearsAll) {
            clearKeeping(storage, seed);
            keeping = loadKeeping(storage, seed);
          } else {
            persist();
          }
          api.say("spark", result.text);
          renderKeeping();
          return true;
        });
      }

      /* ---------------- the standing control ---------------- */

      const bar = el("div", "spark-keeping-bar");
      const rememberButton = el("button", "", "What I remember");
      rememberButton.type = "button";
      bar.append(rememberButton);

      const view = el("div", "spark-keeping-view");
      view.hidden = true;
      api.panel.insertBefore(bar, api.formEl || null);
      api.panel.insertBefore(view, api.formEl || null);

      function renderKeeping() {
        view.replaceChildren();
        view.append(el("h4", "", "What I remember"));
        view.append(el("p", "spark-keeping-note",
          "This keeping lives on this device alone, in this browser. It is not part of your Spark's record, it is never sent anywhere, and striking a line here strikes it for good."));
        if (isEmpty(keeping)) {
          view.append(el("p", "spark-keeping-note", "Nothing yet. What you tell me in our talk — your questions, and the facts you offer — will stand here, where you can read and strike them."));
          return;
        }
        if (keeping.facts.length) {
          view.append(el("h4", "", "What you have told me"));
          const list = el("ul");
          for (const fact of keeping.facts) {
            const item = el("li", "");
            item.append(el("span", "", `${fact.label[0].toUpperCase() + fact.label.slice(1)}: ${fact.value}`));
            const forget = el("button", "", "Forget");
            forget.type = "button";
            forget.addEventListener("click", () => {
              applyOps(keeping, [{ type: "strike-fact", kind: fact.kind }]);
              persist();
              api.say("spark", line(LINES.forgotFact, voice, fact.label));
              renderKeeping();
            });
            item.append(forget);
            list.appendChild(item);
          }
          view.append(list);
        }
        if (keeping.exchanges.length) {
          view.append(el("h4", "", "Our talk"));
          const list = el("ul");
          keeping.exchanges.forEach((exchange, index) => {
            const item = el("li", "");
            const topic = exchange.topic ? topicById(exchange.topic) : null;
            const where = pageLabel(exchange.page, exchange.title);
            const topicBit = topic && topic.label !== where ? ` — ${topic.label}` : "";
            item.append(el("span", "", `“${exchange.q}”${topicBit}, ${where}`));
            const forget = el("button", "", "Forget");
            forget.type = "button";
            forget.addEventListener("click", () => {
              applyOps(keeping, [{ type: "strike-exchange", index }]);
              persist();
              api.say("spark", "Gone — that exchange is let go.");
              renderKeeping();
            });
            item.append(forget);
            list.appendChild(item);
          });
          view.append(list);
        }
        const forgetAll = el("button", "", "Forget everything");
        forgetAll.type = "button";
        forgetAll.addEventListener("click", () => {
          clearKeeping(storage, seed);
          keeping = loadKeeping(storage, seed);
          api.say("spark", line(LINES.forgotAll, voice));
          renderKeeping();
        });
        view.append(forgetAll);
      }

      rememberButton.addEventListener("click", () => {
        const opening = view.hidden;
        view.hidden = !opening;
        if (opening) renderKeeping();
      });
    }

    function init() {
      const Seat = typeof SparkAgentSeat !== "undefined" ? SparkAgentSeat : null;
      if (Seat && typeof Seat.attach === "function") Seat.attach(enhanceSeat);
    }

    if (typeof document !== "undefined") init();

    return {
      VERSION,
      KEEPING_KEY,
      keepingKeyFor,
      blankKeeping,
      parseKeeping,
      loadKeeping,
      saveKeeping,
      clearKeeping,
      isEmpty,
      TOPICS,
      topicById,
      topicOf,
      topicCounts,
      lastExchange,
      lastExchangeForTopic,
      pageLabel,
      listItemsOf,
      parseBirthDate,
      extractFacts,
      applyFacts,
      resolvePending,
      recordExchange,
      voiceOf,
      greetingLine,
      readBack,
      answerKeeping,
      applyOps,
      threadLineFor,
      ambiguityLine
    };
  }
);
