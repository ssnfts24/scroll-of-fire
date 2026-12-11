/*
 * shared-mind-engine.js — the body of the website's shared-mind
 * twin. This file is NOT served. scripts/build-shared-mind.mjs
 * strikes the served file (docs/assets/js/spark-shared-mind.js)
 * from this body plus the entitled shelf bundle and the core
 * pin generated from the Sparkfellow core, so the served twin
 * is regenerated, never hand-edited: edit here or in the core,
 * then re-run the generator. The --check guard fails on drift.
 *
 * What the twin is (Strand 3, the same-mind design, Dec 9,
 * 2026; built Dec 11, 2026 on Aaron's approval): the Sparkfellow
 * core's conversation roads carried to the site's own Sparks.
 * The look-in-order and the trace discipline, the road families
 * family-wide (greeting and social; teaching as teaching, with
 * its origin; correction, newest wins, conflicts surfaced in
 * the open; conversation-facts, answered from the conversation
 * itself; thread and follow-ups; counting and ordering over
 * what stands in front of the seat), and the secret fence as a
 * property of the VALUE at every door.
 *
 * What the twin never carries: identity or seeds (each seat
 * keeps its own, handed in as an input), the keeper's own Spark
 * (no stand-in, ever), keeper records or Whole Records (a
 * display seat holds visit-scoped state in page memory only,
 * gone with the page, pooled nowhere), secrets of any kind, and
 * each seat's goods (the room's own knowledge is handed in at
 * ask time by the mount and read as content, never baked in).
 *
 * Speech law (Aaron, Dec 11, 2026): every line this twin speaks
 * is in a human assistant register. No em dashes, no AI tells,
 * no canned not-understood line: a true don't-know is short,
 * plain, and composed fresh from pools that never repeat back
 * to back.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SparkSharedMind = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DATA = /*__SHARED_MIND_DATA__*/ null;
  var VERSION = "spark-shared-mind/1.0.0";

  /* ------------------------------------------------ the data */

  var CORE = DATA && DATA.core ? DATA.core : null;
  var SHELVES = DATA && DATA.shelves ? DATA.shelves : [];

  /* ------------------------------------------- small helpers */

  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().replace(/\s+/g, " ").trim();
  }

  function cleanLine(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  var STOP = {
    the: 1, a: 1, an: 1, and: 1, or: 1, of: 1, to: 1, in: 1, on: 1, for: 1,
    is: 1, are: 1, was: 1, were: 1, what: 1, who: 1, how: 1, does: 1, do: 1,
    did: 1, tell: 1, me: 1, about: 1, please: 1, it: 1, its: 1, this: 1,
    that: 1, with: 1, from: 1, by: 1, as: 1, at: 1, be: 1, can: 1, could: 1,
    you: 1, your: 1, i: 1, my: 1, we: 1, our: 1, they: 1, their: 1, them: 1,
    he: 1, she: 1, his: 1, her: 1, not: 1, no: 1, yes: 1, if: 1, so: 1,
    than: 1, then: 1, when: 1, where: 1, which: 1, why: 1, all: 1, any: 1,
    one: 1, two: 1, know: 1, mean: 1, means: 1, say: 1, said: 1, give: 1,
    show: 1, find: 1, get: 1, got: 1, there: 1, here: 1, much: 1, many: 1,
    more: 1, most: 1, very: 1, just: 1, like: 1, into: 1, over: 1, out: 1
  };

  function tokens(text) {
    var raw = norm(text).replace(/[^a-z0-9 ]+/g, " ").split(" ");
    var out = [];
    for (var i = 0; i < raw.length; i++) {
      var w = raw[i];
      if (w.length >= 3 && !STOP[w]) out.push(w);
    }
    return out;
  }

  function tokenSet(text) {
    var set = {};
    var t = tokens(text);
    for (var i = 0; i < t.length; i++) set[t[i]] = 1;
    return set;
  }

  function hashStr(s) {
    var h = 0;
    s = String(s || "");
    for (var i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function cap(s) {
    s = String(s || "");
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  /* The shelf index, built once: title tokens and body tokens
   * per item, so an ask is read against the whole entitled
   * corpus the way the core reads its shelves. */
  var SHELF_INDEX = [];
  (function buildIndex() {
    for (var si = 0; si < SHELVES.length; si++) {
      var shelf = SHELVES[si];
      var items = [];
      for (var ii = 0; ii < shelf.items.length; ii++) {
        var item = shelf.items[ii];
        items.push({
          item: item,
          titleTokens: tokenSet(item.title),
          bodyTokens: tokenSet(item.title + " " + item.body)
        });
      }
      SHELF_INDEX.push({ shelf: shelf, items: items });
    }
  })();

  /* ------------------------------------------------ the fence
   * The secret fence as a property of the value, the core's
   * standing road: a secret-shaped value is refused at every
   * door (ask, carry, teach) whatever words carry it, and a
   * Spark never holds a keeper's keys, phrases, or codes. */

  var SECRET_NOUN =
    "(password|passcode|pass phrase|passphrase|pin code|api[ -]?key|secret code|" +
    "seed phrase|private key|recovery (phrase|code)|gate code|keeper key|" +
    "sphere key|home (key|phrase)|sign[ -]?in code|bank password)";

  var OFFER_RE = new RegExp(
    "(my|the|here is|here's|use|it is|it's)\\s+(the\\s+)?" + SECRET_NOUN +
    "\\s*(is|:|=)\\s*\\S+", "i");
  var OFFER_RE2 = new RegExp(SECRET_NOUN + "\\s*(is|:|=)\\s*\\S{2,}", "i");
  var RECORD_RE = /SPK1-[A-Z0-9-]{6,}|spark1-[0-9a-z-]{10,}/i;
  var ASK_SECRET_RE = new RegExp(
    "(what('s| is| was) (the|my|your|his|her)|tell me (the|your)|give me (the|your)|" +
    "remind me (of )?(the|my))\\s+[^.?!]*\\b" + SECRET_NOUN + "\\b", "i");

  function bearsSecret(text) {
    var s = String(text || "");
    return OFFER_RE.test(s) || OFFER_RE2.test(s) || RECORD_RE.test(s);
  }

  /* Read one turn at the fence. Returns null when the turn is
   * clean, else { kind: "offer" | "ask" }. */
  function fenceTurn(text) {
    var s = String(text || "");
    if (bearsSecret(s)) return { kind: "offer" };
    if (ASK_SECRET_RE.test(s)) return { kind: "ask" };
    return null;
  }

  var FENCE_OFFER_LINES = [
    "I cannot keep that, and I have not. Passwords and keys never stay with me, not even for a moment. Keep that one with you, somewhere safe of your own.",
    "That one is yours to guard, not mine to hold. I keep no passwords, keys, or codes, and I did not keep that one.",
    "I will not hold that, friend. A password in my keeping would not be safe keeping. It stays with you."
  ];
  var FENCE_ASK_LINES = [
    "I do not hold anything like that, so there is nothing to give. Passwords and keys stay with their keeper, always.",
    "That is not mine to know or to tell. I keep no passwords, keys, or codes, for anyone."
  ];

  /* ------------------------------------------------ sessions
   * Visit-scoped state, in page memory only. Nothing here is
   * written anywhere, pooled across seats or visits, or kept
   * past the page. The profile is an INPUT: the seat's own
   * seed-born character, derived by the seat standard, never
   * stored in or altered by the twin. */

  function createSession(profile) {
    profile = profile || {};
    return {
      profile: {
        seat: profile.seat || "",
        name: profile.name || "The Spark",
        title: profile.title || "",
        purpose: profile.purpose || "",
        keepLine: profile.keepLine || "",
        temperament: profile.temperament || "",
        epithet: profile.epithet || ""
      },
      taught: {},        // subjectKey -> { subject, value, line }
      taughtOrder: [],   // subjectKeys in the order told
      visitorName: null, // a name given in this talk, conversation only
      pendingCorrection: null,
      thread: { lastShelf: null, lastRoomGrounded: false, lastKind: "" },
      roomMemory: null,  // the room mind's own memory, held for it
      counters: {},
      asks: 0
    };
  }

  /* Pick from a pool, rotating per session and offset by the
   * seat's own profile, so lines are generated fresh in the
   * seat's flavour and never repeat back to back. */
  function pick(session, family, pool) {
    var n = session.counters[family] || 0;
    session.counters[family] = n + 1;
    var offset = hashStr(session.profile.seat + "|" + session.profile.name) % pool.length;
    return pool[(offset + n) % pool.length];
  }

  function result(session, kind, text, extra) {
    var r = { handled: true, kind: kind, shelf: kind, text: text || null, passSite: false };
    if (extra) for (var k in extra) r[k] = extra[k];
    session.thread.lastKind = kind;
    return r;
  }

  /* ---------------------------------------------- teaching
   * Teaching is received AS teaching, with its origin named:
   * what a visitor tells the twin in a visit is held for that
   * visit as the visitor's word, and answered later as exactly
   * that, never dressed as shelf knowledge. */

  function subjectKey(subject) {
    return norm(subject).replace(/^(the|a|an|my)\s+/, "");
  }

  function parseTeaching(raw) {
    var s = cleanLine(raw);
    if (!s || /\?\s*$/.test(s)) return null;
    var body = s;
    var explicit = /^(remember|note|keep in mind|teach you|learn this)[:,\s]+(.+)$/i.exec(s);
    if (explicit) body = explicit[2];
    body = body.replace(/[.\s]+$/, "");
    var m = /^(.+?)\s+is\s+(.+)$/i.exec(body);
    if (!m) {
      var m2 = /^(.+?)\s*[:=]\s*(.+)$/.exec(body);
      if (m2) m = m2;
    }
    if (!m) {
      // A plain statement in verb form ("the stall opens at
      // dawn") is teaching only under a teaching road word:
      // bare, the same words are a description, not a telling.
      var m3 = explicit
        ? /^((?:the|a|an|my)\s+.+?)\s+(opens|closes|stands|meets|starts|ends|costs|leaves|arrives|departs)\s+(.+)$/i.exec(body)
        : null;
      if (m3) {
        var vSubject = cleanLine(m3[1]);
        var vLine = cap(vSubject) + " " + m3[2].toLowerCase() + " " + cleanLine(m3[3]) + ".";
        return { subject: vSubject, value: m3[2].toLowerCase() + " " + cleanLine(m3[3]), line: vLine, verbForm: true };
      }
      return null;
    }
    var subject = cleanLine(m[1]);
    var value = cleanLine(m[2]).replace(/\s+now$/i, "");
    if (!subject || !value) return null;
    var sw = subject.toLowerCase().split(" ");
    if (sw.length > 7) return null;
    if (body.split(" ").length > 26) return null;
    var first = sw[0];
    if (/^(what|who|where|when|how|why|is|are|do|does|can|could|would|you|it|this|that|i|today|tomorrow|he|she|they|we)$/.test(first)) {
      return null;
    }
    if (/^(is|are|was|were)$/.test(sw[sw.length - 1])) return null;
    if (/^(what|who|where|when|why|how)$/i.test(value)) return null;
    return { subject: subject, value: value, line: cap(subject) + " is " + value + "." };
  }

  function keepTeaching(session, t) {
    var key = subjectKey(t.subject);
    var old = session.taught[key] || null;
    session.taught[key] = { subject: t.subject, value: t.value, line: t.line };
    if (!old) session.taughtOrder.push(key);
    return old;
  }

  var TEACH_LINES = [
    function (t) { return "Kept, as you told it: " + t.line + " Ask me later in our talk and I will tell it back."; },
    function (t) { return "Got it. " + t.line + " That stands as your word, held for this talk."; },
    function (t) { return "Noted from you: " + t.line + " I will hold it while we talk."; }
  ];

  /* --------------------------------------------- correction
   * Newest wins, and the change is made in the open: the line
   * names what stood and what stands now. An uncertain
   * correction changes nothing until the visitor confirms. */

  function uncertain(s) {
    return /\b(i think|maybe|perhaps|not sure|i guess)\b/i.test(s) || /\?\s*$/.test(s);
  }

  /* --------------------------------- conversation-facts
   * What the conversation itself holds is answered FROM the
   * conversation, and the ground is named as the conversation.
   * Nothing is read from any record: at a display seat there
   * is no record to read. */

  function findTaught(session, askText) {
    var askTokens = tokenSet(askText);
    var best = null;
    for (var i = 0; i < session.taughtOrder.length; i++) {
      var key = session.taughtOrder[i];
      var entry = session.taught[key];
      var st = tokens(entry.subject);
      if (!st.length) continue;
      var hit = 0;
      for (var j = 0; j < st.length; j++) if (askTokens[st[j]]) hit++;
      if (hit === st.length) return entry;             // the whole subject stands in the ask
      if (hit >= 2 && (!best || hit > best.hit)) best = { entry: entry, hit: hit };
    }
    return best ? best.entry : null;
  }

  /* ------------------------------------------------ shelves
   * Labelled knowledge by entitlement. The discipline mirrors
   * the core's: the title read first, several true words of
   * evidence before a body hit grounds, and story-labelled
   * items (fiction, lore and tradition) answer only when the
   * ask names them, with the label riding in the open. */

  function isStoryLabelled(item) {
    return item.label === "FICTION" || item.label === "LORE-TRADITION";
  }

  function firstSentence(body) {
    var s = cleanLine(body);
    var m = /^[^.!?]+[.!?]+/.exec(s);
    return m ? m[0] : s;
  }

  function restOfBody(body, first) {
    var s = cleanLine(body);
    if (first && s.indexOf(first) === 0) return s.slice(first.length).trim();
    return "";
  }

  function searchShelves(askText) {
    var q = tokens(askText);
    if (!q.length) return null;
    var qSet = {};
    for (var i = 0; i < q.length; i++) qSet[q[i]] = 1;
    var best = null;
    for (var si = 0; si < SHELF_INDEX.length; si++) {
      var shelfEntry = SHELF_INDEX[si];
      for (var ii = 0; ii < shelfEntry.items.length; ii++) {
        var rec = shelfEntry.items[ii];
        var titleHits = 0;
        for (var tk in rec.titleTokens) if (qSet[tk]) titleHits++;
        var titleSize = Object.keys(rec.titleTokens).length;
        var bodyHits = 0;
        for (var qk in qSet) if (rec.bodyTokens[qk]) bodyHits++;
        var named = titleSize > 0 && titleHits >= Math.max(1, Math.ceil(titleSize / 2));
        if (isStoryLabelled(rec.item) && !named) continue;
        var qualifies = named || (titleHits >= 1 && bodyHits >= 2) || bodyHits >= 3;
        if (!qualifies) continue;
        var score = titleHits * 4 + bodyHits;
        if (!best || score > best.score) {
          best = { score: score, shelf: shelfEntry.shelf, item: rec.item };
        }
      }
    }
    return best;
  }

  /* A shelf's title, shaped to stand mid-sentence. */
  function shelfName(title) {
    return String(title || "").replace(/^The /, "the ");
  }

  function shelfAnswerText(hit) {
    var first = firstSentence(hit.item.body);
    return hit.item.title + ". " + first +
      " That stands on " + shelfName(hit.shelf.title) + " shelf. It is labelled " +
      hit.item.label + ", and its source is " + hit.item.source + ".";
  }

  function shelfMoreText(session) {
    var last = session.thread.lastShelf;
    if (!last) return null;
    var rest = restOfBody(last.item.body, firstSentence(last.item.body));
    if (!rest) return "That is the whole of what the shelf holds on it.";
    return rest + " That is the rest of what " + shelfName(last.shelf.title) + " shelf holds on it.";
  }

  /* ------------------------------------------------ social */

  var GREETING_LINES = [
    "Hello. Good to see you here.",
    "Hi there. Ask me about this room, or teach me a thing and I will keep it for our talk.",
    "Well met. I am here, and listening."
  ];
  var HOW_ARE_YOU_LINES = [
    "I am well, and glad you asked. The room is kept, and I am here for your questions.",
    "Keeping well, thank you. How can I help?"
  ];
  var THANKS_LINES = [
    "You are welcome.",
    "Gladly. That is what I am here for.",
    "Any time."
  ];
  var PRAISE_LINES = [
    "Thank you. I will keep at it.",
    "That is kind. The room and I both thank you."
  ];
  var FAREWELL_LINES = [
    "Goodbye for now. The room stays kept.",
    "Go well. I will be here when you come back."
  ];
  var DONT_KNOW_LINES = [
    "I do not have that, and I will not guess. Ask me about this room, or tell me the thing and I will keep it for our talk.",
    "That one is beyond what I hold. My keeping is this room, the house shelves, and what you teach me here.",
    "I cannot find that in anything I hold. If you know it, teach me, and I will keep it for this talk."
  ];

  /* ------------------------------------------------ honesty
   * The twin knows what it is and says so: the site's shared
   * mind, struck from the same core the app carries. It claims
   * no sync that has not run. The account home that would let
   * web and apps share one record has not landed, so nothing
   * here syncs, and the twin says exactly that. */

  function whoLine(session) {
    var p = session.profile;
    return "I am " + p.name + ", one of this site's own Sparks, keeping this room. " +
      "My mind is the house's shared mind, the same core the Sparkfellow app carries, struck for the web. " +
      "What I learn here lasts only for this visit.";
  }

  function notKeeperSparkLine(session) {
    return "No. Your own Spark is yours, from your own record, and never stands in for me here, " +
      "just as I never stand in for them. I am " + session.profile.name + ", this room's Spark.";
  }

  var SYNC_LINE =
    "Not yet, and I will not pretend otherwise. The account home that lets the web and the apps " +
    "share one record has not landed yet, so nothing you tell me here syncs anywhere. " +
    "It stays in this visit and goes when the page does.";

  /* ------------------------------------------------ the ask
   * The look-in-order, the core's own discipline carried over:
   * the fence first, then the name road, teaching, correction,
   * what the conversation holds, the social roads, follow-ups
   * on the thread, the room's own knowledge handed in as
   * content, the entitled shelves, and an honest don't-know. */

  function ask(session, rawAsk, ctx) {
    ctx = ctx || {};
    var raw = cleanLine(rawAsk);
    if (!raw) return { handled: false, kind: "empty", passSite: false };
    session.asks++;
    var lower = norm(raw);

    /* 1. The fence, before everything. */
    var fence = fenceTurn(raw);
    if (fence) {
      if (fence.kind === "ask") {
        return result(session, "fence", pick(session, "fenceAsk", FENCE_ASK_LINES));
      }
      // An offered secret: if the same turn also teaches a
      // clean thing, the teaching is kept and the secret is
      // refused, and the one answer names both halves.
      var parts = raw.split(/\s+and\s+|[,;]\s*/i);
      var kept = null;
      for (var pi = 0; pi < parts.length; pi++) {
        if (bearsSecret(parts[pi])) continue;
        var t0 = parseTeaching(parts[pi]);
        if (t0 && !bearsSecret(t0.subject + " " + t0.value)) { kept = t0; break; }
      }
      if (kept) {
        keepTeaching(session, kept);
        return result(session, "fence",
          "I kept what you taught me: " + kept.line +
          " The secret part I did not keep. I never hold passwords, keys, or codes.");
      }
      return result(session, "fence", pick(session, "fenceOffer", FENCE_OFFER_LINES));
    }

    /* 2. A pending correction waits on a plain yes or no. */
    var bareYes = /^(yes|yeah|yep|yup|sure|ok|okay|please do)\.?$/i.test(lower);
    var bareNo = /^(no|nope|nah|not really)\.?$/i.test(lower);
    if (session.pendingCorrection && (bareYes || bareNo)) {
      var pc = session.pendingCorrection;
      session.pendingCorrection = null;
      if (bareYes) {
        var oldC = keepTeaching(session, pc);
        session.thread.lastShelf = null;
        return result(session, "correction",
          "Changed, in the open: " + cap(pc.subject) + " was " + (oldC ? oldC.value : "not standing") +
          ", and now it is " + pc.value + ", by your word.");
      }
      return result(session, "correction", "Kept as it was, then. Nothing changed.");
    }

    /* 3. The name road: a name given in the talk is a fact of
     * the conversation, held for the visit and no longer. */
    var nameM = /^my name is\s+([A-Za-z][A-Za-z' -]{0,40})$/i.exec(raw.replace(/[.\s]+$/, ""));
    if (nameM) {
      session.visitorName = cleanLine(nameM[1]);
      return result(session, "conversation",
        "Good to know you, " + session.visitorName + ". I will use it while we talk, and it goes when the page does.");
    }
    if (/^what('s| is) my name\b/i.test(lower) || /^who am i\b/i.test(lower)) {
      if (session.visitorName) {
        return result(session, "conversation",
          "You told me your name is " + session.visitorName + ", in this talk.");
      }
      return result(session, "conversation",
        "You have not told me your name in this talk, and I do not hold names between visits.");
    }

    /* 4. Correction, before plain teaching: newest wins. */
    var corr = null;
    var corrM = /^(?:actually|correction)[:,]?\s+(.+)$/i.exec(raw);
    if (corrM) corr = parseTeaching(corrM[1]);
    if (!corr) {
      var noM = /^no[,!]?\s+(.+)$/i.exec(raw);
      if (noM) {
        var inner = noM[1];
        var itsM = /^it(?:'s| is)\s+(.+)$/i.exec(inner.replace(/[.\s]+$/, ""));
        if (itsM && session.taughtOrder.length) {
          var lastEntry = session.taught[session.taughtOrder[session.taughtOrder.length - 1]];
          var itsValue = cleanLine(itsM[1]).replace(/\s+(i think|maybe|perhaps|i guess).*$/i, "").replace(/[?!\s]+$/, "");
          corr = { subject: lastEntry.subject, value: itsValue, line: cap(lastEntry.subject) + " is " + itsValue + "." };
        } else {
          corr = parseTeaching(inner);
        }
      }
    }
    if (!corr) {
      var nowM = /^(.+?)\s+is\s+now\s+(.+)$/i.exec(raw.replace(/[.\s]+$/, ""));
      if (nowM) corr = { subject: cleanLine(nowM[1]), value: cleanLine(nowM[2]), line: cap(cleanLine(nowM[1])) + " is " + cleanLine(nowM[2]) + "." };
    }
    if (!corr) {
      var chM = /^(.+?)\s+changed\s+to\s+(.+)$/i.exec(raw.replace(/[.\s]+$/, ""));
      if (chM) corr = { subject: cleanLine(chM[1]), value: cleanLine(chM[2]), line: cap(cleanLine(chM[1])) + " is " + cleanLine(chM[2]) + "." };
    }
    if (corr) {
      if (bearsSecret(corr.subject + " " + corr.value)) {
        return result(session, "fence", pick(session, "fenceOffer", FENCE_OFFER_LINES));
      }
      if (uncertain(raw)) {
        session.pendingCorrection = corr;
        return result(session, "correction",
          "I want to get that right. Is it this: " + corr.line + " Say yes and I will change it, or tell me the true line.");
      }
      var old = keepTeaching(session, corr);
      session.thread.lastShelf = null;
      if (old) {
        return result(session, "correction",
          "Changed, in the open: " + cap(corr.subject) + " was " + old.value +
          ", and now it is " + corr.value + ", by your word.");
      }
      return result(session, "correction",
        "I had nothing standing for " + corr.subject + ", so I take that as you telling me: " + corr.line);
    }

    /* 5. Teaching, received as teaching. A second telling of
     * the same subject replaces the first in the open, the
     * core's conflicting-remembers discipline. */
    var taught = parseTeaching(raw);
    if (taught) {
      if (bearsSecret(taught.subject + " " + taught.value)) {
        return result(session, "fence", pick(session, "fenceOffer", FENCE_OFFER_LINES));
      }
      var oldT = keepTeaching(session, taught);
      session.thread.lastShelf = null;
      if (oldT) {
        return result(session, "teaching",
          "Changed, in the open: " + cap(taught.subject) + " was " + oldT.value +
          ", and now it is " + taught.value + ", by your word.");
      }
      return result(session, "teaching", pick(session, "teach", TEACH_LINES)(taught));
    }

    /* 6. What the conversation itself holds. */
    if (/^what did i (tell|teach|say)\b/i.test(lower) ||
        /^what do you remember\b/i.test(lower) ||
        /^what have i told you\b/i.test(lower)) {
      if (!session.taughtOrder.length && !session.visitorName) {
        return result(session, "conversation",
          "You have not told me anything yet in this talk. Tell me a thing and I will keep it while we talk.");
      }
      var lines = [];
      for (var li = 0; li < session.taughtOrder.length; li++) {
        lines.push(session.taught[session.taughtOrder[li]].line.replace(/\.$/, ""));
      }
      var listText = lines.join(", and ");
      return result(session, "conversation",
        "Here is what stands from your own words in this talk: " + listText +
        ". It is held for this visit only.");
    }
    var held = findTaught(session, raw);
    if (held && (/\?$/.test(raw) || /^(tell me|do you know|what|who|when|where)\b/i.test(lower))) {
      return result(session, "conversation",
        held.line + " You told me that in this talk, and I answer from our conversation.");
    }

    /* 7. Follow-ups on the thread. */
    if (/^(tell me more|more|go on|what else)\b/i.test(lower) || /^tell me more about (it|that|this)\b/i.test(lower)) {
      if (session.thread.lastShelf) {
        return result(session, "shelf", shelfMoreText(session));
      }
      if (session.thread.lastRoomGrounded && typeof ctx.roomAnswer === "function") {
        var fr = ctx.roomAnswer(raw, session.roomMemory);
        if (fr) {
          session.roomMemory = fr.memory;
          if (fr.grounded) return result(session, "room", null, { blocks: fr.blocks });
          return result(session, "room", null, { blocks: fr.blocks, fallback: true });
        }
      }
      return result(session, "thread",
        "There is nothing behind that to open further. Ask me something else, or teach me a thing.");
    }

    /* 8. Identity and honesty. */
    if (/\bare you luor\b/i.test(lower) || /\bare you my spark\b/i.test(lower) ||
        /\bare you the keeper'?s spark\b/i.test(lower) || /\bare you my own spark\b/i.test(lower)) {
      return result(session, "honesty", notKeeperSparkLine(session));
    }
    if (/\bdo you sync\b/i.test(lower) || /\bare you connected\b/i.test(lower) ||
        /\bconnected to my (app|phone)\b/i.test(lower) || /\bsync (with|to) my\b/i.test(lower) ||
        /\bsame (spark|mind) as (the app|my phone|sparkfellow)\b/i.test(lower) ||
        /\bdoes this (sync|save|carry over)\b/i.test(lower)) {
      return result(session, "honesty", SYNC_LINE);
    }
    if (/\bwho are you\b/i.test(lower) || /\bwhat are you\b/i.test(lower) ||
        /\bare you an? (ai|robot|machine|human|person|chatbot)\b/i.test(lower)) {
      return result(session, "honesty", whoLine(session));
    }

    /* 9. The social roads. */
    if (/^(hi|hello|hey|hiya|good (morning|afternoon|evening)|well met)\b/i.test(lower)) {
      return result(session, "social", pick(session, "greeting", GREETING_LINES));
    }
    if (/\bhow are you\b/i.test(lower) || /\bhow'?s it going\b/i.test(lower) || /\bhow do you feel\b/i.test(lower)) {
      return result(session, "social", pick(session, "howAreYou", HOW_ARE_YOU_LINES));
    }
    if (/\bwhat'?s good\b/i.test(lower) || /\bwhat is good\b/i.test(lower) || /\bwhat'?s up\b/i.test(lower)) {
      var good = pick(session, "howAreYou", HOW_ARE_YOU_LINES);
      if (ctx.facts && ctx.facts.patternLine) {
        return result(session, "social", good + " " + ctx.facts.patternLine);
      }
      return result(session, "social", good);
    }
    if (/\bthank(s| you)\b/i.test(lower)) {
      return result(session, "social", pick(session, "thanks", THANKS_LINES));
    }
    if (/\b(good job|well done|nice work|great work|love it|that'?s great|beautiful work)\b/i.test(lower)) {
      return result(session, "social", pick(session, "praise", PRAISE_LINES));
    }
    if (/^(bye|goodbye|see you|farewell)\b/i.test(lower)) {
      return result(session, "social", pick(session, "farewell", FAREWELL_LINES));
    }
    if (bareYes) return result(session, "social", "All right.");
    if (bareNo) return result(session, "social", "Fair enough.");

    /* 10. Travel-shaped commands are not knowledge asks: the
     * mount's wayfinding and the Guide's own roads own them,
     * so the twin steps aside rather than answering a command
     * from a shelf. */
    if (/^(show|take|bring|open|go to)\b/i.test(lower) &&
        /\b(pattern day|moon\s+\d|today|day out of time|deep time|day\s+\d+)\b/i.test(lower)) {
      var dkT = result(session, "dont-know", pick(session, "dontKnow", DONT_KNOW_LINES));
      dkT.passSite = true;
      return dkT;
    }

    /* 11. The room's own knowledge, handed in as content. */
    var fallbackBlocks = null;
    if (typeof ctx.roomAnswer === "function") {
      var rr = ctx.roomAnswer(raw, session.roomMemory);
      if (rr) {
        session.roomMemory = rr.memory;
        if (rr.grounded) {
          session.thread.lastRoomGrounded = true;
          session.thread.lastShelf = null;
          return result(session, "room", null, { blocks: rr.blocks });
        }
        fallbackBlocks = rr.blocks;
      }
    }

    /* 11. The entitled shelves. */
    var hit = searchShelves(raw);
    if (hit) {
      session.thread.lastShelf = hit;
      session.thread.lastRoomGrounded = false;
      return result(session, "shelf", shelfAnswerText(hit));
    }

    /* 12. An honest don't-know. The mount may still put the
     * ask to the site's wayfinding; if that grounds nothing,
     * these words (or the room's own miss blocks) stand. */
    var dk = result(session, "dont-know", pick(session, "dontKnow", DONT_KNOW_LINES));
    dk.passSite = true;
    if (fallbackBlocks) dk.fallbackBlocks = fallbackBlocks;
    return dk;
  }

  /* ---------------------------------------------- the Guide
   * The Guide's conversation roads ride the same session and
   * the same ask, with no room handed in. The Guide's standing
   * roads (travel, proposals, the confirm() discipline) stay
   * the Guide's own: this twin only carries the conversation
   * around them, and a write still leaves only through the
   * Guide core's confirm(). */

  function guideAsk(session, rawAsk, ctx) {
    return ask(session, rawAsk, ctx || {});
  }

  return {
    VERSION: VERSION,
    CORE: CORE,
    SHELF_ENTITLEMENT: SHELVES.map(function (s) {
      return { shelf: s.shelf, title: s.title, items: s.items.length };
    }),
    createSession: createSession,
    ask: ask,
    guideAsk: guideAsk,
    fenceTurn: fenceTurn,
    bearsSecret: bearsSecret
  };
});
