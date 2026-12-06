"use strict";

/*
 * The display Sparks' room mind (Dec 5, 2026, Aaron's word:
 * "So I thought they would act like actual sparks. And be
 * actual sparks."). No DOM, no storage, no network: the same
 * file runs in the browser and in Node tests, like the core
 * beside it.
 *
 * THE CAST LAW stands whole: this mind holds no Spark
 * record, reads none, writes none. Its memory is the visit's
 * own — the last subject and intent, held by the panel that
 * asks and gone when the page is. The keeper's own Spark is
 * never read, named, dressed, or stood in for here.
 *
 * The laws it shares with the site's real ask mind
 * (spark-wayfinding.js, read before this was designed):
 * normalize the words, match phrases before loose words,
 * sort the intent, remember the last subject so a follow-up
 * can lean on it, and fail honestly — a thing that is not
 * here is said to be not here, with the nearest standing
 * things offered, never a stonewall and never an invention.
 *
 * What a room adds to those laws:
 *   parts    — an ask with several things in it is answered
 *              part by part. A match on any part is never
 *              reported as "nothing."
 *   widening — "what else", "everything", "the rest" earns
 *              the wider answer, not a repeat of the narrow
 *              one: the rest of the group the last answer
 *              stood in, or the whole room when nothing
 *              narrower stands behind the ask.
 *   subjects — each thing in a room carries the words people
 *              actually say for it (its subjects), curated
 *              the way SparkKnowledge curates its aliases.
 *
 * A room's knowledge, built by the mount from the page's own
 * live data:
 *   { room, items, topics, doors, priced, gifted,
 *     missLine(part, nearestNames), widenLine(group),
 *     wholeLine }
 * An item: { id, name, line, more, subjects, where,
 *   priceLine, group, links: [{ label, href }] }.
 * A topic: { id, keys, line, links } — a room fact or road
 *   the mount has already reckoned from the page's own
 *   authorities (today's deal, the next full Moon, the
 *   featured shelf), never a copied guess.
 * The answer is blocks the mount renders short:
 *   { type: "items", part, lead, items }
 *   { type: "text", text, links }
 *   { type "miss", part, text, nearest }
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.DisplaySparksMind = factory();
})(typeof self !== "undefined" ? self : this, function () {

  /* ------------------------------------------------ words */

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[^a-z0-9' ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function squash(text) {
    return normalize(text).replace(/ /g, "");
  }

  function singular(word) {
    return word.length > 3 && word.endsWith("s") && !word.endsWith("ss")
      ? word.slice(0, -1) : word;
  }

  var STOP = { a: 1, an: 1, the: 1, is: 1, are: 1, was: 1, were: 1, it: 1,
    its: 1, of: 1, to: 1, in: 1, on: 1, at: 1, for: 1, me: 1, my: 1, i: 1,
    you: 1, your: 1, do: 1, does: 1, did: 1, can: 1, could: 1, would: 1,
    what: 1, where: 1, when: 1, who: 1, find: 1, show: 1, tell: 1, give: 1,
    get: 1, got: 1, have: 1, has: 1, please: 1, just: 1, about: 1, with: 1,
    from: 1, here: 1, there: 1, this: 1, that: 1, and: 1, or: 1, if: 1,
    by: 1, be: 1, been: 1, am: 1, im: 1, "i'm": 1, look: 1, looking: 1,
    want: 1, need: 1, seek: 1, seeking: 1, know: 1, thing: 1, things: 1,
    stuff: 1, one: 1, ones: 1, some: 1, any: 1, "don't": 1, dont: 1 };

  function wordsOf(text) {
    return normalize(text).split(" ").filter(Boolean);
  }

  // The words that carry weight in a part: no stop words,
  // singularized, digits kept whole.
  function keyWords(text) {
    var out = [];
    var seen = {};
    wordsOf(text).forEach(function (w) {
      if (STOP[w]) return;
      var s = /^\d+$/.test(w) ? w : singular(w);
      if (s.length < 3 && !/^\d+$/.test(s)) return;
      if (!seen[s]) { seen[s] = true; out.push(s); }
    });
    return out;
  }

  function hasPhrase(normText, phrase) {
    var p = normalize(phrase);
    if (!p) return false;
    if ((" " + normText + " ").indexOf(" " + p + " ") >= 0) return true;
    var sq = squash(phrase);
    if (sq.length < 5) return false;
    // The squashed road ("whitepaper" for "white paper"),
    // with one guard: a phrase ending in a digit must not
    // match the head of a longer number ("moon 1" inside
    // "moon 13"), and likewise at its head.
    var hay = squash(normText);
    var at = hay.indexOf(sq);
    while (at >= 0) {
      var before = at > 0 ? hay[at - 1] : "";
      var after = at + sq.length < hay.length ? hay[at + sq.length] : "";
      var headOk = !/\d/.test(sq[0]) || !/\d/.test(before);
      var tailOk = !/\d/.test(sq[sq.length - 1]) || !/\d/.test(after);
      if (headOk && tailOk) return true;
      at = hay.indexOf(sq, at + 1);
    }
    return false;
  }

  /* ------------------------------------------- item index */

  function indexItem(item) {
    if (item._nw) return item;
    var nameWords = {};
    keyWords(item.name).forEach(function (w) { nameWords[w] = true; });
    var hayWords = {};
    keyWords(item.name + " " + (item.line || "") + " " +
      (item.subjects || []).join(" ")).forEach(function (w) { hayWords[w] = true; });
    item._nw = nameWords;
    item._hw = hayWords;
    item._nn = normalize(item.name);
    // The same name without its leading article: an ask that
    // drops the "the" still names the thing whole.
    item._nn2 = item._nn.replace(/^the /, "");
    return item;
  }

  // A word that stands in nearly every thing in the room
  // ("moon" among the Moons, "world" among the worlds)
  // distinguishes nothing, so loose-word scoring skips it.
  // Phrase matches are untouched: a name or a subject said
  // whole still lands at full weight.
  function commonWords(items, partKeys) {
    var common = {};
    var list = items || [];
    if (list.length < 3) return common;
    partKeys.forEach(function (w) {
      var n = 0;
      list.forEach(function (item) { indexItem(item); if (item._hw[w]) n++; });
      if (n > list.length * 0.75) common[w] = true;
    });
    return common;
  }

  function scoreItem(item, partNorm, partKeys, common) {
    indexItem(item);
    var score = 0;
    if (hasPhrase(partNorm, item._nn) || hasPhrase(partNorm, item._nn2)) score += 100;
    var subjects = item.subjects || [];
    for (var i = 0; i < subjects.length; i++) {
      if (hasPhrase(partNorm, subjects[i])) { score += 80; break; }
    }
    partKeys.forEach(function (w) {
      if (common && common[w]) return;
      if (item._nw[w]) score += 10;
      else if (item._hw[w]) score += 3;
    });
    return score;
  }

  function matchItems(items, text, limit) {
    var partNorm = normalize(text);
    var partKeys = keyWords(text);
    if (!partKeys.length && !partNorm) return [];
    var common = commonWords(items, partKeys);
    var scored = [];
    (items || []).forEach(function (item, idx) {
      var s = scoreItem(item, partNorm, partKeys, common);
      if (s >= 10) scored.push({ item: item, score: s, idx: idx });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    // A thing named whole stands alone: its namesakes do
    // not crowd in behind a full name said outright.
    if (scored.length && scored[0].score >= 100) {
      scored = scored.filter(function (s) { return s.score >= 100; });
    }
    return scored.slice(0, limit || 3).map(function (s) { return s.item; });
  }

  // A gift ask names a person, not a thing: the words after
  // the asking are the person's own, so a single content
  // word meeting a thing's telling is enough to offer it.
  function giftMatch(items, text, limit) {
    var partNorm = normalize(text);
    var partKeys = keyWords(text);
    var common = commonWords(items, partKeys);
    var scored = [];
    (items || []).forEach(function (item, idx) {
      indexItem(item);
      var s = 0;
      var subjects = item.subjects || [];
      for (var i = 0; i < subjects.length; i++) {
        if (hasPhrase(partNorm, subjects[i])) { s += 80; break; }
      }
      partKeys.forEach(function (w) {
        if (common[w]) return;
        if (item._nw[w]) s += 10;
        else if (item._hw[w]) s += 3;
      });
      if (s >= 3) scored.push({ item: item, score: s, idx: idx });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    return scored.slice(0, limit || 3).map(function (s) { return s.item; });
  }

  // The nearest standing things, however weak the meeting of
  // words — for the honest miss. Zero overlap earns none.
  function nearestItems(items, text, limit) {
    var partKeys = keyWords(text);
    var common = commonWords(items, partKeys);
    var scored = [];
    (items || []).forEach(function (item, idx) {
      indexItem(item);
      var s = 0;
      partKeys.forEach(function (w) {
        if (common[w]) return;
        if (item._nw[w]) s += 10;
        else if (item._hw[w]) s += 3;
      });
      if (s > 0) scored.push({ item: item, score: s, idx: idx });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    return scored.slice(0, limit || 2).map(function (s) { return s.item; });
  }

  /* ------------------------------------------------ parts */

  // An ask cut into the things it names: on commas and
  // semicolons first. A comma-less ask with "and" in it is
  // tried both whole and cut; the answering scores both and
  // keeps the one that grounds more.
  function splitParts(ask) {
    var raw = String(ask || "");
    var commaParts = raw.split(/[,;]+/).map(function (p) { return p.trim(); })
      .filter(function (p) { return normalize(p).length > 0; });
    if (commaParts.length > 1) return { variants: [commaParts] };
    var whole = commaParts.length ? commaParts[0] : raw.trim();
    var andParts = whole.split(/\s+and\s+/i).map(function (p) { return p.trim(); })
      .filter(function (p) { return normalize(p).length > 0; });
    if (andParts.length > 1) return { variants: [[whole], andParts] };
    return { variants: [[whole]] };
  }

  /* ----------------------------------------------- topics */

  function matchTopic(topics, partNorm) {
    var best = null;
    (topics || []).forEach(function (topic) {
      (topic.keys || []).forEach(function (key) {
        if (hasPhrase(partNorm, key)) {
          if (!best || key.length > best.via.length) best = { topic: topic, via: key };
        }
      });
    });
    return best;
  }

  /* ----------------------------------------- price & gift */

  var PRICE_HEAD = /^(how much|how much is|how much does|what is the price of|what's the price of|price of|cost of|what does)\s+/;
  var PRICE_TAIL = /\s+(cost|price)$/;

  function priceRemainder(partNorm) {
    if (!PRICE_HEAD.test(partNorm) && !PRICE_TAIL.test(partNorm)) return null;
    var rest = partNorm.replace(PRICE_HEAD, "").replace(PRICE_TAIL, "")
      .replace(/\b(cost|price|is|it|does|the)\b/g, " ").replace(/\s+/g, " ").trim();
    return rest;
  }

  var GIFT_HEAD = /\b(gift|present|for someone|for a person|for my|for her|for him|for them|someone who|a person who|who loves|who likes|for a)\b/;

  /* ---------------------------------------------- widening */

  var WIDEN = /\b(everything|all of it|all of them|what else|show me more|the rest|whole shelf|whole list|full list|all the|every one)\b/;

  function isWiden(norm) {
    return WIDEN.test(norm) || norm === "more" || norm === "show me everything";
  }

  function widen(kb, memory) {
    var items = kb.items || [];
    var group = memory && memory.group;
    var pool = group ? items.filter(function (i) { return i.group === group; }) : items;
    if (!pool.length) pool = items;
    var shown = (memory && memory.shownIds) || [];
    var fresh = pool.filter(function (i) { return shown.indexOf(i.id) < 0; });
    var list = fresh.length ? fresh : pool;
    var lead = fresh.length && shown.length
      ? (kb.widenLine ? kb.widenLine(group, true) : "The rest of it:")
      : (kb.widenLine ? kb.widenLine(group, false) : (kb.wholeLine || "Everything here:"));
    var mem = remember(memory, list, null, null);
    return { blocks: [{ type: "items", part: null, lead: lead, items: list }], memory: mem, grounded: list.length > 0 };
  }

  /* ----------------------------------------------- memory */

  function remember(memory, items, topic, intent) {
    var mem = { shownIds: ((memory && memory.shownIds) || []).slice() };
    (items || []).forEach(function (i) { if (mem.shownIds.indexOf(i.id) < 0) mem.shownIds.push(i.id); });
    if (items && items.length) {
      mem.lastItemIds = items.map(function (i) { return i.id; });
      mem.group = items[0].group || (memory && memory.group) || null;
    } else if (memory) {
      mem.lastItemIds = memory.lastItemIds || null;
      mem.group = memory.group || null;
    }
    mem.lastTopicId = topic ? topic.id : (memory ? memory.lastTopicId : null);
    mem.intent = intent || null;
    return mem;
  }

  function lastItem(kb, memory) {
    if (!memory || !memory.lastItemIds || !memory.lastItemIds.length) return null;
    var id = memory.lastItemIds[0];
    return (kb.items || []).filter(function (i) { return i.id === id; })[0] || null;
  }

  /* --------------------------------------------- follow-ups */

  var FOLLOW_PREFIX = /^(and|what about|how about)\s+(.+)$/;
  var IT_PRICE = /^(how much is it|how much does it cost|what does it cost|what is its price)$/;
  var IT_WHERE = /^(where is it|where does it stand|where do i find it)$/;
  var IT_MORE = /^(tell me more|more about it|go on|tell me about it)$/;
  var IT_ROAD = /^(take me there|go there|show me it|open it)$/;

  function followUp(kb, norm, memory) {
    if (!memory || (!memory.lastItemIds && !memory.lastTopicId && !memory.intent)) return null;
    if (IT_PRICE.test(norm) && kb.priced) {
      var pItem = lastItem(kb, memory);
      if (pItem) return { blocks: [priceBlock(null, [pItem])], memory: remember(memory, [pItem], null, "price"), grounded: true };
    }
    if (IT_WHERE.test(norm)) {
      var wItem = lastItem(kb, memory);
      if (wItem) {
        return { blocks: [{ type: "text", text: wItem.name + " stands " + (wItem.where || "here") + ".", links: wItem.links || [] }],
          memory: remember(memory, [wItem], null, null), grounded: true };
      }
    }
    if (IT_MORE.test(norm)) {
      var mItem = lastItem(kb, memory);
      if (mItem && (mItem.more || mItem.line)) {
        return { blocks: [{ type: "text", text: mItem.more || mItem.line, links: mItem.links || [] }],
          memory: remember(memory, [mItem], null, null), grounded: true };
      }
      var mTopic = (kb.topics || []).filter(function (t) { return t.id === memory.lastTopicId; })[0];
      if (mTopic && mTopic.more) {
        return { blocks: [{ type: "text", text: mTopic.more, links: mTopic.links || [] }],
          memory: remember(memory, null, mTopic, null), grounded: true };
      }
    }
    if (IT_ROAD.test(norm)) {
      var rItem = lastItem(kb, memory);
      if (rItem && rItem.links && rItem.links.length) {
        return { blocks: [{ type: "text", text: "The road to " + rItem.name + " stands below.", links: rItem.links }],
          memory: remember(memory, [rItem], null, null), grounded: true };
      }
    }
    var fp = norm.match(FOLLOW_PREFIX);
    if (fp) {
      var rest = fp[2].trim();
      if (!rest) return null;
      if (fp[1] === "and" && memory.intent === "price" && kb.priced) {
        return answerParts(kb, ["how much is " + rest], memory, "price");
      }
      if (fp[1] === "and" && memory.intent === "gift" && kb.gifted) {
        return answerParts(kb, [rest], memory, "gift");
      }
      return answerParts(kb, [rest], memory, null);
    }
    return null;
  }

  /* ---------------------------------------------- answering */

  function priceBlock(part, items) {
    return { type: "items", part: part, lead: null, priced: true, items: items };
  }

  function answerOnePart(kb, partRaw, memory, intentHint) {
    var partNorm = normalize(partRaw);
    var items = kb.items || [];

    // A room fact first, unless a thing is named outright
    // (an exact name phrase beats a fact's key).
    var topicHit = matchTopic(kb.topics, partNorm);
    var itemHits = matchItems(items, partRaw, kb.limit || 3);
    var topScore = itemHits.length ? scoreItem(itemHits[0], partNorm, keyWords(partRaw)) : 0;
    if (topicHit && topScore < 100) {
      return { blocks: [{ type: "text", text: topicHit.topic.line, links: topicHit.topic.links || [], topicId: topicHit.topic.id }],
        memory: remember(memory, null, topicHit.topic, null), grounded: true };
    }

    // Price, asked of a thing.
    if (kb.priced) {
      var rest = priceRemainder(partNorm);
      if (rest !== null) {
        var pHits = rest ? matchItems(items, rest, kb.limit || 3) : [];
        if (!pHits.length && !rest) { var li = lastItem(kb, memory); if (li) pHits = [li]; }
        if (pHits.length) {
          return { blocks: [priceBlock(null, pHits)], memory: remember(memory, pHits, null, "price"), grounded: true };
        }
        return { blocks: [missBlock(kb, partRaw, rest || partRaw)], memory: remember(memory, null, null, "price"), grounded: false };
      }
    }

    // A gift asked for a person: the words after the asking
    // are the person's own; match the things against them,
    // loosely — one true word meeting a telling is enough.
    var intent = intentHint || null;
    if (kb.gifted && (intent === "gift" || GIFT_HEAD.test(partNorm))) {
      var gHits = giftMatch(items, partRaw, kb.limit || 3);
      if (gHits.length) {
        return { blocks: [{ type: "items", part: null, lead: kb.giftLead || "These fit those words:", items: gHits }],
          memory: remember(memory, gHits, null, "gift"), grounded: true };
      }
      return { blocks: [missBlock(kb, partRaw, partRaw)], memory: remember(memory, null, null, "gift"), grounded: false };
    }

    if (itemHits.length) {
      return { blocks: [{ type: "items", part: null, lead: null, items: itemHits }],
        memory: remember(memory, itemHits, null, intent), grounded: true };
    }
    return { blocks: [missBlock(kb, partRaw, partRaw)], memory: remember(memory, null, null, intent), grounded: false };
  }

  function missBlock(kb, partRaw, seekText) {
    var near = nearestItems(kb.items || [], seekText || partRaw, 2);
    var names = near.map(function (i) { return i.name; });
    var text = kb.missLine
      ? kb.missLine(partRaw, names)
      : "Nothing here goes by those words" + (names.length ? ". The nearest standing things are " + names.join(" and ") + "." : ".");
    return { type: "miss", part: partRaw, text: text, nearest: near, doors: kb.doors || [] };
  }

  function answerParts(kb, parts, memory, intentHint) {
    var blocks = [];
    var mem = memory || {};
    var grounded = false;
    var multi = parts.length > 1;
    parts.forEach(function (part) {
      var res = answerOnePart(kb, part, mem, intentHint);
      mem = res.memory;
      if (res.grounded) grounded = true;
      res.blocks.forEach(function (b) {
        if (multi && b.type === "items" && !b.part) b.part = part;
        if (multi && b.type === "text" && !b.part) b.part = part;
        blocks.push(b);
      });
    });
    return { blocks: blocks, memory: mem, grounded: grounded };
  }

  function groundScore(res) {
    var n = 0;
    res.blocks.forEach(function (b) { if (b.type === "items") n += b.items.length; if (b.type === "text") n += 1; });
    return n;
  }

  function answer(kb, ask, memory) {
    var norm = normalize(ask);
    if (!norm) {
      return { blocks: [{ type: "text", text: kb.emptyLine || "Ask me in plain words, and I will look.", links: [] }], memory: memory || {}, grounded: false };
    }
    var fu = followUp(kb, norm, memory || {});
    if (fu) return fu;
    // A room fact named whole ("all the files", "every
    // file") is answered as the fact it names, before the
    // widening words inside it can widen the ask instead —
    // unless a thing is named outright, which stands first.
    var wholeTopic = matchTopic(kb.topics, norm);
    if (wholeTopic) {
      var named = matchItems(kb.items || [], ask, 1);
      var namedScore = named.length ? scoreItem(named[0], norm, keyWords(ask)) : 0;
      if (namedScore < 100) {
        return { blocks: [{ type: "text", text: wholeTopic.topic.line, links: wholeTopic.topic.links || [], topicId: wholeTopic.topic.id }],
          memory: remember(memory || {}, null, wholeTopic.topic, null), grounded: true };
      }
    }
    if (isWiden(norm)) return widen(kb, memory || {});
    var split = splitParts(ask);
    var best = null;
    split.variants.forEach(function (parts) {
      var res = answerParts(kb, parts, memory || {}, null);
      if (!best || groundScore(res) > groundScore(best)) best = res;
    });
    return best;
  }

  /* --------------------------------- the shelf's own words */

  // The Library shelf's subjects, keyed by each card's own
  // road — the words people actually say for the things that
  // stand there, curated the way SparkKnowledge curates its
  // aliases. A card whose road is not here still answers by
  // its own name and telling.
  var LIBRARY_SUBJECTS = {
    "codex-white-paper.html": ["white paper", "whitepaper", "the paper", "flagship paper",
      "founding paper", "remnant whitepaper", "the framework", "the document"],
    "13-moon-whitepaper.html": ["moons", "moon", "13 moons", "thirteen moons", "whitepaper",
      "pattern time", "pattern calendar", "the calendar", "observatory"],
    "scroll/index.html": ["scroll", "scroll of fire", "the library", "reading", "sections",
      "search the scroll", "the scrolls"],
    "scripture/index.html": ["scripture", "bible", "genesis", "exodus", "hebrew", "torah",
      "old testament", "chapters", "word studies", "the words"],
    "install.html": ["app", "android", "phone", "install", "living day", "home screen",
      "download the app", "the application"]
  };

  return {
    normalize: normalize,
    wordsOf: wordsOf,
    keyWords: keyWords,
    hasPhrase: hasPhrase,
    splitParts: splitParts,
    matchItems: matchItems,
    giftMatch: giftMatch,
    nearestItems: nearestItems,
    answer: answer,
    LIBRARY_SUBJECTS: LIBRARY_SUBJECTS
  };
});
