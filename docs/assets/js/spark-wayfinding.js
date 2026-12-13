/*
 * The Spark finds the way (Aaron, Nov 30, 2026, 10:49 PST:
 * "The spark needs to be smarter. It needs to know how to
 * bring you around the site or to pages if you ask about
 * them. Like I asked where I find Aiyanas room and it
 * couldn't really help me.").
 *
 * The knowledge the Spark answers from lives in
 * spark-knowledge.js — built from the page registry, the
 * growth record, and the Moons, with a small curated layer
 * of plain names and topic lines (scripts/build-spark-
 * knowledge.mjs). This core is the matching: pure, storage-
 * free, date-free, like spark-answers.js beside it. The
 * browser layer hands in the knowledge and the moment's
 * context; the core hands back an answer it can ground.
 *
 * What it can ground:
 *   places   — every destination in the registry, by the
 *              name people actually say for it, or by its
 *              own name and the words of its telling.
 *   topics   — what things are (the Circle, the Stall, the
 *              Whole Record, the game, the app, the book),
 *              each carrying its availability honestly.
 *   moons    — a named or numbered Moon, and where it lives.
 *   newest   — the growth record's head, for "what's new".
 *   shelves  — the carried shelves (knowledge fill, Dec 7,
 *              2026): labelled, sourced items the Spark
 *              carries, handed in as knowledge.shelves;
 *              they answer only what the places, topics,
 *              and Moons above do not ground.
 *
 * The shapes of an answer:
 *   { kind: "journey", text, href, label, arriveLine, lead }
 *     — a place was asked for. lead=true when the visitor's
 *       own words asked to be taken ("take me…", "show me…"):
 *       the layer speaks the text, leaves the arriveLine as
 *       the arrival note, and navigates. Otherwise the road
 *       is offered as a choice (lead=false).
 *   { kind: "place", ... } — same fields, offered not led.
 *   { kind: "here", text } — the asked place is this page.
 *   { kind: "topic", text, more, href, label } — a what-is
 *     answer; `more` is the depth a follow-up tap earns.
 *   { kind: "unknown-place", text, roads } — a place was
 *     sought and none matched: said plainly, with the
 *     nearest known places offered as roads.
 *   null — nothing here is grounded; the keeper-record core
 *     (spark-answers.js) takes the question, as before.
 *
 * Nothing is invented: a place not in the knowledge is
 * answered as not known, never described; a topic not in
 * the knowledge is not answered at all.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkWayfinding = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ---- words ---- */
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[^a-z0-9' ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function wordsOf(text) {
    return normalize(text).split(" ").filter(Boolean);
  }

  function hasPhrase(normText, phrase) {
    const p = normalize(phrase);
    if (!p) return false;
    return (" " + normText + " ").includes(" " + p + " ");
  }

  /* The visitor's own words, sorted by what they ask for:
   * to be taken, to be told where, or to be told what. */
  const GO_WORDS = /\b(take me|show me|bring me|lead me|go to|take us|head to|open|visit)\b/;
  const WHERE_WORDS = /\b(where|find|look for|looking for|locate)\b/;
  const WHAT_WORDS = /\b(what is|what are|what's|whats|tell me about|explain|describe)\b/;
  const NEW_WORDS = /\b(what's new|whats new|what is new|latest|new here|changed|recent)\b/;

  function intentOf(normText) {
    if (GO_WORDS.test(normText)) return "go";
    if (WHERE_WORDS.test(normText)) return "where";
    if (WHAT_WORDS.test(normText)) return "what";
    return null;
  }

  /* Words that carry no place in them — question words and
   * the house's own common words. A page NAMED "Where Every
   * Number Comes From" must never be found by the word
   * "where". */
  const STOP_WORDS = new Set([
    "where", "what", "when", "have", "been", "does", "your", "yours",
    "this", "that", "with", "from", "comes", "every", "about", "there",
    "their", "them", "then", "than", "into", "over", "while", "since",
    "were", "will", "would", "could", "should", "here", "find", "show",
    "take", "want", "know", "tell", "give", "make", "made", "keep",
    "kept", "stand", "stands", "page", "pages", "room", "rooms", "site",
    "codex", "scroll", "fire", "remnant", "living", "pattern", "reality"
  ]);

  /* ---- places ---- */
  function placeNameNorm(place) {
    return normalize(place.name);
  }

  function findPlace(normText, knowledge) {
    const places = (knowledge && knowledge.places) || [];
    /* Aliases first — the names people actually say, the
     * longest phrase winning ("aiyana's story door" before
     * "story door" before "aiyana"). */
    let best = null;
    for (const place of places) {
      for (const alias of place.aliases || []) {
        const a = normalize(alias);
        if (a && hasPhrase(normText, a)) {
          if (!best || a.length > best.via.length) best = { place, via: a, viaKind: "alias" };
        }
      }
    }
    if (best) return best;
    /* Then the places' own names, as whole phrases. */
    for (const place of places) {
      const n = placeNameNorm(place);
      if (n && n.length >= 4 && hasPhrase(normText, n)) {
        if (!best || n.length > best.via.length) best = { place, via: n, viaKind: "name" };
      }
    }
    if (best) return best;
    /* Then a single distinctive name word ("whitepaper"
     * said alone) — a word of four letters or more, no
     * stop word, belonging to one place's name alone. */
    const textWords = new Set(wordsOf(normText));
    const hits = [];
    for (const place of places) {
      const nameWords = wordsOf(place.name).filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
      if (nameWords.some((w) => textWords.has(w))) hits.push(place);
    }
    if (hits.length === 1) return { place: hits[0], via: hits[0].name, viaKind: "word" };
    return null;
  }

  /* The nearest known places, by shared words with the
   * places' names and tellings — for the honest not-known. */
  function nearestPlaces(normText, knowledge, limit) {
    const places = (knowledge && knowledge.places) || [];
    const textWords = new Set(wordsOf(normText).filter((w) => w.length >= 4));
    const scored = [];
    for (const place of places) {
      const hay = new Set([
        ...wordsOf(place.name),
        ...wordsOf(place.about),
        ...(place.aliases || []).flatMap((a) => wordsOf(a))
      ]);
      let score = 0;
      for (const w of textWords) if (hay.has(w)) score += 1;
      if (score > 0) scored.push({ place, score });
    }
    scored.sort((a, b) => b.score - a.score || a.place.name.localeCompare(b.place.name));
    return scored.slice(0, limit || 3).map((s) => s.place);
  }

  function placeAnswer(found, intent, here, knowledge) {
    const place = found.place;
    if (here && place.path === here) {
      return {
        kind: "here",
        text: `You're standing in it — this is ${place.name}. ${place.about}`,
        place
      };
    }
    /* A doorstep place is kept for its own keeper: the
     * Spark tells what it is and offers the public door
     * instead of leading inside. */
    if (place.doorstep) {
      const door = ((knowledge && knowledge.places) || []).find((p) => p.path === place.doorstep);
      return {
        kind: "place",
        text: `${place.name} — ${place.about}`,
        href: place.doorstep,
        label: "Go to " + (door ? door.name : "the door"),
        place,
        arriveLine: door ? `This is ${door.name}. ${door.about}` : null,
        lead: false
      };
    }
    const lead = intent === "go";
    return {
      kind: lead ? "journey" : "place",
      text: `${place.name} — ${place.about}` + (lead ? " Come — I'll take you there." : ""),
      href: place.path,
      label: "Take me there",
      place,
      arriveLine: `This is ${place.name}. ${place.about}`,
      lead
    };
  }

  /* ---- topics ---- */
  function findTopic(normText, knowledge) {
    const topics = (knowledge && knowledge.topics) || [];
    let best = null;
    for (const topic of topics) {
      for (const key of topic.keys || []) {
        if (hasPhrase(normText, key)) {
          if (!best || key.length > best.via.length) best = { topic, via: key };
        }
      }
    }
    return best;
  }

  /* ---- the carried shelves ----
   * The shelves the Spark carries (knowledge fill, Dec 7,
   * 2026): public-safe items imported from Sparkfellow's
   * seat, handed in as knowledge.shelves by the browser
   * layers (window.SparkShelves.entries, loaded beside
   * spark-knowledge.js). The labelling law rides with every
   * answer: the item's label and source stand in the
   * answer's first line, so lore and fiction never stand
   * where a fact stands. Story-labelled items (FICTION,
   * LORE-TRADITION) answer only when they are NAMED — by
   * one of their own keys, or by their title's words in a
   * story-shaped ask — never as the answer to a plain
   * question they happen to share words with. */
  const STORY_LABELS = new Set(["FICTION", "LORE-TRADITION"]);
  const STORY_ASK = /\b(story|stories|tale|tales|fable|fables|poem|poetry|read me)\b/;

  function distinctive(text) {
    const out = new Set();
    for (const w of wordsOf(text)) {
      if (w.length >= 4 && !STOP_WORDS.has(w)) out.add(w);
    }
    return out;
  }

  function titleTokens(entry) {
    return distinctive(entry.title);
  }
  function bodyTokens(entry) {
    return distinctive((entry.line || "") + " " + (entry.more || ""));
  }

  /* Key matches only: the question names an item by one of
   * its own phrases. This is the ground the word-match
   * arbitration in answer() trusts over a single-name-word
   * place. */
  function findShelfKey(normText, knowledge) {
    const entries = (knowledge && knowledge.shelves) || [];
    let keyBest = null;
    for (const entry of entries) {
      for (const key of entry.keys || []) {
        if (hasPhrase(normText, key)) {
          if (!keyBest || key.length > keyBest.via.length) keyBest = { entry, via: key };
        }
      }
    }
    return keyBest;
  }

  function findShelf(normText, knowledge) {
    const entries = (knowledge && knowledge.shelves) || [];
    if (!entries.length) return null;
    const storyAsk = STORY_ASK.test(normText);

    /* Keys first — the phrases a visitor would say, the
     * longest winning, as with topics. A key hit names its
     * item, so story-labelled items answer here: they were
     * asked for by name. */
    const keyBest = findShelfKey(normText, knowledge);
    if (keyBest) return keyBest;

    /* The token road: distinctive words of the question,
     * covered by the item's title and telling. Judged, not
     * tripped — a scatter of common words through a long body
     * is no match: a body-only hit must cover the question
     * whole, and only in words few items carry (a word every
     * shelf uses — "passport" across the Codex items — proves
     * nothing, and a secret-shaped ask is refused by the same
     * rule, not by a special case). */
    const q = distinctive(normText);
    if (!q.size) return null;
    const df = new Map();
    for (const entry of entries) {
      const all = new Set([...titleTokens(entry), ...bodyTokens(entry)]);
      for (const tok of all) df.set(tok, (df.get(tok) || 0) + 1);
    }
    /* Rare means carried by a handful of items at most —
     * the Hearthkeeper shelf's rarity weight in this core's
     * plainer dress (its idf bar, over a corpus this size,
     * lands at the same handful). */
    const rareBar = 3;
    const rare = (tok) => (df.get(tok) || 0) <= rareBar;
    let best = null;
    for (const entry of entries) {
      const tt = titleTokens(entry);
      const bt = bodyTokens(entry);
      let covered = 0;
      let titleHits = 0;
      const coveredTokens = [];
      for (const tok of q) {
        if (tt.has(tok)) { covered++; titleHits++; coveredTokens.push(tok); }
        else if (bt.has(tok)) { covered++; coveredTokens.push(tok); }
      }
      if (!covered) continue;
      const story = STORY_LABELS.has(entry.label);
      let ok = false;
      if (q.size === 1) {
        /* One distinctive word: it must stand in the title —
         * the item was named by it. */
        ok = titleHits === 1;
      } else if (story) {
        /* A story answers a plain question only when named
         * into it: two of its title's words in the ask, or a
         * story-shaped ask carrying one. */
        ok = titleHits >= 2 || (storyAsk && titleHits >= 1);
      } else {
        ok = covered >= 2 && (titleHits >= 1
          || (covered === q.size && coveredTokens.every(rare)));
      }
      if (!ok) continue;
      const score = covered + 2 * titleHits;
      if (!best || score > best.score) best = { entry, via: null, score };
    }
    return best;
  }

  function shelfAnswer(hit) {
    const e = hit.entry;
    return {
      kind: "topic",
      text: `From the carried shelves — ${e.title} (${e.label}; ${e.source}): ${e.line}`,
      more: e.more || null,
      href: null,
      label: null,
      shelf: e.id
    };
  }

  /* ---- moons ---- */
  function findMoon(normText, knowledge) {
    const moons = (knowledge && knowledge.moons) || [];
    const num = normText.match(/\bmoon\s+(\d{1,2})\b/);
    if (num) {
      const moon = moons.find((m) => m.n === Number(num[1]));
      if (moon) return moon;
    }
    for (const moon of moons) {
      if (moon.name && hasPhrase(normText, moon.name)) return moon;
    }
    return null;
  }

  /* ---- follow-ups (v2) ----
   * Within a visit, a question may lean on the one before
   * it: "and the game?" after the app, "where is it?" after
   * a place was named. The layer hands the last subject in
   * as ctx.last — { subject: {type:"place", path} or
   * {type:"topic", id}, intent } — held in the session only,
   * so a new visit starts clean by construction, and the
   * Spark never claims a memory it does not hold. A
   * follow-up is rewritten into the full question it means
   * and answered by the same road as any question; if the
   * rewriting grounds nothing, the question falls through
   * and is answered (or not) on its own words. */
  const FOLLOW_PREFIX = /^(and|what about|how about)\s+(.+)$/;
  const IT_WORDS = /^(where is it|what is it|take me there|go there|show me it|and it)$/;

  /* The words a person would say for a topic — the matcher
   * keys are search words ("buy", "tensor"), not speech.
   * Each phrase holds one of the topic's own keys inside
   * it, so a question built from the phrase resolves to
   * the topic by the same road as any typed question. */
  const TOPIC_PHRASES = {
    circle: "the circle",
    buying: "buying",
    account: "an account",
    record: "the whole record",
    spark: "the spark",
    game: "the game",
    app: "the app",
    book: "Aaron's Laws",
    films: "the films",
    "living-time": "Living Time",
    signs: "signs",
    equation: "the equation",
    settle: "the evening settle",
    carryword: "asks and nudges",
    manifest: "the Manifest"
  };
  function topicPhrase(topic) {
    if (!topic) return null;
    if (TOPIC_PHRASES[topic.id]) return TOPIC_PHRASES[topic.id];
    const keys = (topic.keys || []).filter(Boolean);
    if (!keys.length) return null;
    return keys.slice().sort((a, b) => b.length - a.length)[0];
  }
  function topicQuestion(topic) {
    const phrase = topicPhrase(topic);
    return phrase ? `what is ${phrase}` : null;
  }
  function topicLabel(topic) {
    if (topic && topic.id === "buying") return "How does buying work?";
    const phrase = topicPhrase(topic);
    return phrase ? `What is ${phrase}?` : null;
  }

  function subjectQuestion(subject, intent, knowledge) {
    if (!subject) return null;
    if (subject.type === "place") {
      const p = ((knowledge && knowledge.places) || []).find((x) => x.path === subject.path);
      if (!p) return null;
      const name = (p.aliases && p.aliases[0]) || p.name;
      return intent === "go" ? `take me to ${name}` : intent === "where" ? `where is ${name}` : `what is ${name}`;
    }
    if (subject.type === "topic") {
      const t = ((knowledge && knowledge.topics) || []).find((x) => x.id === subject.id);
      if (!t) return null;
      const phrase = topicPhrase(t);
      if (!phrase) return null;
      return intent === "go" ? `take me to ${phrase}` : `what is ${phrase}`;
    }
    return null;
  }

  function followUp(normText, knowledge, ctx) {
    const last = ctx && ctx.last && ctx.last.subject ? ctx.last : null;
    if (!last) return null;
    const bare = { here: ctx.here, today: ctx.today };
    const fp = normText.match(FOLLOW_PREFIX);
    if (fp) {
      /* "What about X" frames itself — it asks what, whatever
       * came before. Only a bare "and X" leans on the last
       * question's shape. */
      const lead = fp[1] !== "and" ? "what is "
        : last.intent === "go" ? "take me to "
        : last.intent === "where" ? "where is "
        : last.intent === "what" ? "what is " : "";
      return answer(lead + fp[2].trim(), knowledge, bare);
    }
    if (IT_WORDS.test(normText)) {
      const wantsGo = /there|take|show/.test(normText);
      const q = subjectQuestion(last.subject, wantsGo ? "go" : normText.startsWith("where") ? "where" : "what", knowledge);
      if (q) return answer(q, knowledge, bare);
    }
    return null;
  }

  /* ---- true next questions (v2) ----
   * After an answer, the Spark offers two or three tappable
   * questions onward — drawn only from what this core can
   * actually answer: the place's own topic, its same-domain
   * neighbours, a topic's road and its neighbouring topics.
   * Every offered question is a canonical string this core
   * resolves; the tests walk the whole knowledge and prove
   * each one lands. */
  function offerList() {
    const out = [];
    const seen = new Set();
    return {
      out,
      push(label, question) {
        if (!label || !question || seen.has(question) || out.length >= 3) return;
        seen.add(question);
        out.push({ label, question });
      }
    };
  }

  function nextQuestions(knowledge, subject) {
    const list = offerList();
    if (!knowledge || !subject) return list.out;
    if (subject.type === "place") {
      const place = (knowledge.places || []).find((p) => p.path === subject.path);
      if (!place) return list.out;
      const topic = (knowledge.topics || []).find((t) => t.href === place.path);
      if (topic) list.push(topicLabel(topic), topicQuestion(topic));
      const sibs = (knowledge.places || []).filter((p) => p.path !== place.path && p.domain === place.domain && p.aliases && p.aliases.length);
      for (const s of sibs) list.push(`Take me to ${s.aliases[0]}`, `take me to ${s.aliases[0]}`);
      if (list.out.length < 2) {
        const anySibs = (knowledge.places || []).filter((p) => p.path !== place.path && p.domain === place.domain);
        for (const s of anySibs) list.push(`Take me to ${s.name}`, `take me to ${s.name}`);
      }
    }
    if (subject.type === "topic") {
      const topics = knowledge.topics || [];
      const idx = topics.findIndex((t) => t.id === subject.id);
      if (idx < 0) return list.out;
      const topic = topics[idx];
      if (topic.href) {
        const p = (knowledge.places || []).find((x) => x.path === topic.href);
        if (p) {
          const nm = (p.aliases && p.aliases[0]) || p.name;
          list.push(`Take me to ${nm}`, `take me to ${nm}`);
        }
      }
      const next = topics[idx + 1] || topics[0];
      if (next && next.id !== topic.id) list.push(topicLabel(next), topicQuestion(next));
      const prev = topics[idx - 1];
      if (prev) list.push(topicLabel(prev), topicQuestion(prev));
    }
    return list.out;
  }

  /* ---- page-aware first offers (v2) ----
   * When the Spark is summoned on a page, its first offers
   * fit the page it stands on: the topic that points here,
   * this place's own telling, and a road to a neighbour.
   * Same law as the next questions: every offer is a
   * question this core resolves, proven across all places. */
  function firstOffers(knowledge, here) {
    const list = offerList();
    if (!knowledge || !here) return list.out;
    const place = (knowledge.places || []).find((p) => p.path === here);
    if (!place) return list.out;
    const topic = (knowledge.topics || []).find((t) => t.href === here);
    if (topic) list.push(topicLabel(topic), topicQuestion(topic));
    const nm = (place.aliases && place.aliases[0]) || place.name;
    list.push("Tell me about this place", `tell me about ${nm}`);
    const sibs = (knowledge.places || []).filter((p) => p.path !== here && p.domain === place.domain && p.aliases && p.aliases.length);
    for (const s of sibs) list.push(`Take me to ${s.aliases[0]}`, `take me to ${s.aliases[0]}`);
    return list.out;
  }

  /* ---- the whole place (v2) ----
   * The short whole-site journey's stops, resolved from the
   * knowledge: the Sphere, Companions, the Stall, your
   * Circle. A stop the knowledge does not hold is dropped —
   * the journey only ever walks to real places. */
  const TOUR_PATHS = ["living-time-sphere.html", "companions.html", "shop.html", "your-circle.html"];
  function tourStops(knowledge) {
    const places = (knowledge && knowledge.places) || [];
    return TOUR_PATHS
      .map((path) => places.find((p) => p.path === path))
      .filter(Boolean)
      .map((p) => ({ path: p.path, name: p.name, line: `This is ${p.name}. ${p.about}` }));
  }

  /* ---- the answering ----
   * context: { here } — the page the question is asked on;
   * { today } — today's coordinate ({ moon, moonName }) when
   * the layer could read the calendar, for the Moon answer. */
  function answer(question, knowledge, context) {
    const ctx = context || {};
    const normText = normalize(question);
    if (!normText || !knowledge) return null;
    const intent = intentOf(normText);

    /* A follow-up leaning on the visit's last subject is
     * rewritten and answered first; if it grounds nothing,
     * the question stands on its own words below. */
    if (ctx.last) {
      const followed = followUp(normText, knowledge, ctx);
      if (followed) return followed;
    }

    /* What's new — from the growth record's own head. */
    if (NEW_WORDS.test(normText) && !findPlace(normText, knowledge)) {
      const newest = knowledge.newest || [];
      if (newest.length) {
        return {
          kind: "topic",
          text: `The newest work, from the growth record: ${newest.slice(0, 3).map((u) => `“${u.title}” — ${u.date}`).join(" · ")}. The record holds ${knowledge.growthCount || newest.length} entries and grows as the work lands.`,
          more: newest.slice(3, 5).map((u) => `“${u.title}” — ${u.date}`).join(" · "),
          href: "index.html",
          label: "See the front door"
        };
      }
    }

    /* A Moon, named or numbered. */
    const moon = findMoon(normText, knowledge);
    if (moon && /\bmoon\b/.test(normText)) {
      const today = ctx.today;
      const todayLine = today && typeof today.moon === "number"
        ? (today.moon === moon.n
          ? " It is the Moon we stand in today."
          : ` Today stands in Moon ${today.moon}${today.moonName ? `, the ${today.moonName} moon` : ""}.`)
        : "";
      return {
        kind: "topic",
        text: `Moon ${moon.n} is the ${moon.name} moon.${todayLine} The Moons live on the Sphere, and on the Moons page in plain words.`,
        more: null,
        href: "moons.html",
        label: "See the Moons"
      };
    }

    const found = findPlace(normText, knowledge);
    const topicHit = findTopic(normText, knowledge);

    /* What-is questions go to the topic when a topic truly
     * matches: when no place matched, when the place was
     * found only by a name word (a page that merely HOLDS
     * the word — "the Memory Game" is not the game Aaron
     * means), or when the topic's key and the place's name
     * are the same words said two ways ("the stall" / the
     * Stall's prices). A place named plainly, with no topic
     * over it, answers for itself. */
    if (intent === "what" && topicHit) {
      const family = found && (found.via.includes(topicHit.via) || topicHit.via.includes(found.via));
      const topicWins = !found || found.viaKind !== "alias" || family || topicHit.via.length >= (found.via || "").length;
      if (topicWins) {
        const t = topicHit.topic;
        return { kind: "topic", text: t.line, more: t.more || null, href: t.href || null, label: t.label || null, topic: t };
      }
    }
    /* The word-match arbitration for the carried shelves,
     * beside the topic arbitration above that distrusts the
     * same ground ("a page that merely HOLDS the word is not
     * the thing meant"): when a place was found by a single
     * name word only, the intent is not "go", and a shelf
     * item is NAMED by the question (a key hit), the shelf
     * answers. Alias and full-name place matches always win;
     * a go intent always wins; a topic that won its
     * arbitration has already returned above this slot. */
    if (found && found.viaKind === "word" && intent !== "go") {
      const shelfKeyHit = findShelfKey(normText, knowledge);
      if (shelfKeyHit) return shelfAnswer(shelfKeyHit);
    }
    if (found) {
      return placeAnswer(found, intent, ctx.here, knowledge);
    }
    if (topicHit) {
      const t = topicHit.topic;
      return { kind: "topic", text: t.line, more: t.more || null, href: t.href || null, label: t.label || null, topic: t };
    }

    /* The shelves' fall-through: places, topics, and Moons
     * keep their precedence — the reviewed lines stand
     * first; the shelves answer what none of them ground,
     * and the fall-through to the keeper-record core
     * (spark-answers.js) still stands last. */
    const shelfHit = findShelf(normText, knowledge);
    if (shelfHit) return shelfAnswer(shelfHit);

    /* A place was sought and none matched: say so plainly,
     * and offer the nearest known places as roads. */
    if (intent === "go" || intent === "where") {
      const near = nearestPlaces(normText, knowledge, 3);
      if (near.length) {
        return {
          kind: "unknown-place",
          text: "I don't know a place by that name here. The nearest I know are " +
            near.map((p) => p.name).join(", ") + " — or name another place, and I'll take you.",
          roads: near.map((p) => ({ href: p.path, label: p.name, arriveLine: `This is ${p.name}. ${p.about}` }))
        };
      }
      return {
        kind: "unknown-place",
        text: "I don't know a place by that name here. Name a place — the Sphere, the Stall, Aiyana's World — and I'll take you there.",
        roads: []
      };
    }
    return null;
  }

  return { normalize, intentOf, findPlace, findTopic, findShelf, findShelfKey, findMoon, nearestPlaces, answer, nextQuestions, firstOffers, tourStops };
});
