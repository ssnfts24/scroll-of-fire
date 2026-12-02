/*
 * The Codex Card System — the find layer (browser glue).
 *
 * Design: codex-card-system-design-2026-11-25.md. The registry and the
 * rules live in codex-cards.js; this layer only notices real acts on
 * real surfaces and offers the find — the Spark notices first, the
 * keeper is never made to hunt blind, and an offer declined is not
 * repeated within the visit.
 *
 * Surfaces in this slice:
 *   - moons.html — a Moon's card glints when a day in that Moon stands
 *     witnessed in Day Notes (the real Life Atlas day-note records,
 *     read through the shared repository resolver; re-scanned whenever
 *     the records-changed notice fires).
 *   - scripture/word-studies/<word>.html — a Word's card glints when
 *     the word is heard on its own page (the study's Hear the Hebrew
 *     button, or a tap on a pointed span — the study layer's own acts).
 *   - companions.html — the keeper's Kind card glints off the real
 *     companion record (adoption), and the First Card is announced
 *     once: it is derived from the pinned first seed, never collected.
 *
 * The Lands (mechanics-best pass, Dec 1, 2026): each Land's card
 * glints on its own door page when the keeper does the thing the
 * land is — the Practice Yard when a practice seals, the Garden
 * when a tending stands, the Sound Observatory when its tone
 * plays, the Registry at the Stall where it truly stands, the
 * High Library when the explainer has played through, the
 * Roundhouse when a tool is opened, the Word-Hoard when a word
 * is looked up, the Lore Halls when a shelved text is entered,
 * the Wheel and the Clearing by standing in them, the World
 * Gate by coming through again on a later day. Two doors have
 * no keeper act to notice yet — the Desk (witness.html) and the
 * Proving Grounds (claims-atlas.html) — and their cards wait,
 * named in the build paper, rather than glint on a faked act.
 *
 * Season copies (improved design §4): an offer stands only when
 * collecting would mint — a design already held in this season
 * does not glint again; a new season's copy glints as itself.
 *
 * Nothing here fakes an act, mints a Spark, or touches a protected
 * file. Storage failures leave the pages exactly as they were.
 */
(function () {
  "use strict";

  var Cards = window.CodexCards;
  if (!Cards) return;

  var scriptEl = document.currentScript;
  var assetsBase = "assets/";
  if (scriptEl && scriptEl.src) {
    var marker = "js/codex-cards-layer.js";
    var at = scriptEl.src.indexOf(marker);
    if (at > 0) assetsBase = scriptEl.src.slice(0, at);
  }
  var rootBase = assetsBase.replace(/assets\/$/, "");

  // The card styles ride along; a page that already links them is left alone.
  if (!document.querySelector('link[href*="codex-cards.css"]')) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = assetsBase + "css/codex-cards.css";
    document.head.appendChild(link);
  }

  var storage = null;
  try { storage = window.localStorage; storage.getItem("sof.cards.probe"); } catch (e) { storage = null; }
  if (!storage) return;

  function readCompanionRecord() {
    try {
      var raw = storage.getItem("sof.spark.v1");
      if (!raw) return null;
      var record = JSON.parse(raw);
      return record && typeof record.seed === "string" ? record : null;
    } catch (e) { return null; }
  }

  var companionRecord = readCompanionRecord();
  var keeperKey = Cards.keeperKeyForSeed(companionRecord ? companionRecord.seed : null);
  var store = Cards.createStore(storage, keeperKey);
  if (companionRecord) store.pinFirstSeed(companionRecord.seed);

  function today() {
    try {
      if (window.PatternCalendar && window.PatternCalendar.fromCivilDate) {
        var tz = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "UTC";
        var c = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz });
        if (c) return { moon: c.moon || null, patternDay: c.dayOfPatternYear || null };
      }
    } catch (e) { /* the calendar is the authority; without it, no day is claimed */ }
    return { moon: null, patternDay: null };
  }

  /* ------------------------- the glint offer ------------------------- */

  var queue = [];
  var showing = false;

  function declinedThisVisit(cardId) {
    try { return !!window.sessionStorage.getItem("sof.cards.declined." + cardId); } catch (e) { return false; }
  }
  function declineThisVisit(cardId) {
    try { window.sessionStorage.setItem("sof.cards.declined." + cardId, "1"); } catch (e) { /* politeness is best-effort */ }
  }

  function offer(entry) {
    // entry: { card, note, collectLabel, onCollect } or { firstCard: true }
    queue.push(entry);
    pump();
  }

  function pump() {
    if (showing || !queue.length) return;
    showing = true;
    var entry = queue.shift();
    render(entry, function () { showing = false; pump(); });
  }

  // The glint shows the card's own face in miniature — the same
  // artwork window the album frame carries, drawn from the record.
  function glintFace(artSVG, name) {
    var face = document.createElement("div");
    face.className = "codex-card-glint__face";
    var art = document.createElement("div");
    art.className = "codex-card-glint__art";
    art.innerHTML = artSVG;
    var label = document.createElement("span");
    label.textContent = name;
    face.append(art, label);
    return face;
  }

  function render(entry, done) {
    var banner = document.createElement("div");
    banner.className = "codex-card-glint";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "A card is glinting here");

    var face = null;
    var actions = document.createElement("div");
    actions.className = "codex-card-glint__actions";

    function close() { banner.remove(); done(); }
    function declineBtn(label) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "codex-card-glint__later";
      b.textContent = label || "Not now";
      b.addEventListener("click", function () {
        if (entry.card) declineThisVisit(entry.card.id);
        close();
      });
      return b;
    }

    if (entry.firstCard) {
      var fc = entry.firstCard;
      face = glintFace(Cards.firstCardArtSVG(fc), "The First Card");
      var text = document.createElement("p");
      text.className = "codex-card-glint__text";
      text.textContent = "Your Spark came with a card. The First Card — " + fc.kindName +
        ", met in " + fc.moonName + ", Pattern Day " + fc.patternDay + " — is the first entry in your album.";
      var see = document.createElement("a");
      see.className = "codex-card-glint__take";
      see.href = rootBase + "card-album.html";
      see.textContent = "See it in the album";
      see.addEventListener("click", function () { store.ackFirstCard(); });
      actions.append(see, declineBtn("Later"));
      banner.append(face, text, actions);
      document.body.appendChild(banner);
      return;
    }

    var card = entry.card;
    face = glintFace(Cards.cardArtSVG(card), card.name);
    var text2 = document.createElement("p");
    text2.className = "codex-card-glint__text";
    text2.textContent = entry.note || ("Something is glinting here — the Spark noticed a card: " + card.name + ".");
    var take = document.createElement("button");
    take.type = "button";
    take.className = "codex-card-glint__take";
    take.textContent = entry.collectLabel || "Take it into the album";
    take.addEventListener("click", function () {
      var t = today();
      var copy = store.collect(card.id, {
        patternDay: t.patternDay, moon: t.moon, via: card.home.act, cycle: cycleKeyFor(card)
      });
      if (entry.onCollect) entry.onCollect(copy);
      banner.innerHTML = "";
      var keptFace = glintFace(Cards.cardArtSVG(card), card.name);
      var kept = document.createElement("p");
      kept.className = "codex-card-glint__text";
      kept.textContent = entry.seasonCopy
        ? "Kept in your album — a new season's copy of " + card.name + " stands beside the first, stamped with its own season."
        : "Kept in your album — " + card.sub + ". First Edition, stamped with the day it was found.";
      var albumLink = document.createElement("a");
      albumLink.className = "codex-card-glint__take";
      albumLink.href = rootBase + "card-album.html";
      albumLink.textContent = "Open the album";
      var ok = document.createElement("button");
      ok.type = "button";
      ok.className = "codex-card-glint__later";
      ok.textContent = "Stay here";
      ok.addEventListener("click", close);
      var acts = document.createElement("div");
      acts.className = "codex-card-glint__actions";
      acts.append(albumLink, ok);
      banner.append(keptFace, kept, acts);
    });
    actions.append(take, declineBtn());
    banner.append(face, text2, actions);
    document.body.appendChild(banner);
  }

  // The season a find today would carry (improved design §4):
  // Moon-window cards cycle by Pattern Year, common cards by
  // Moon within the year, earned-only cards never cycle. Where
  // the calendar does not speak, no season is claimed and the
  // standing one-copy behaviour holds.
  function cycleKeyFor(card) {
    if (!card || card.rarity === "earned-only") return null;
    var t = today();
    if (!t.patternDay) return null;
    var year = Math.floor((t.patternDay - 1) / 364) + 1;
    if (card.rarity === "moon-window") return "y" + year;
    return "y" + year + "m" + (t.moon || card.moonAffinity[0]);
  }

  function offerCard(card, note) {
    if (!card) return;
    // An offer stands only when collecting would mint: a design
    // held in this season does not glint again, and a parted
    // design's season does not silently return.
    if (!store.canCollect(card.id, cycleKeyFor(card))) return;
    if (declinedThisVisit(card.id)) return;
    var held = store.copyFor(card.id);
    offer({
      card: card,
      note: note,
      seasonCopy: !!(held && held.state === "held")
    });
  }

  /* ------------------------- moons: witnessing ------------------------- */

  var path = window.location.pathname;
  var isMoons = /\/moons\.html$/.test(path) || path.endsWith("/moons.html");
  var isCompanions = /\/companions\.html$/.test(path);
  var wordMatch = path.match(/\/scripture\/word-studies\/([a-z]+)\.html$/);

  function scanWitnessed() {
    if (!window.CodexRecordHelpers || !window.CodexRecordHelpers.createRepositoryResolver) return;
    var resolve = window.CodexRecordHelpers.createRepositoryResolver();
    Promise.resolve(resolve()).then(function (repo) {
      if (!repo || typeof repo.query !== "function") return null;
      return repo.query({ type: "note", subtype: "day-note" }).catch(function () { return []; });
    }).then(function (records) {
      if (!records) return;
      var moons = new Set();
      records.forEach(function (r) {
        if (r && r.temporal && Number.isInteger(r.temporal.moon)) moons.add(r.temporal.moon);
      });
      moons.forEach(function (moonIdx) {
        var card = Cards.cardById("moon-" + String(moonIdx).padStart(2, "0"));
        offerCard(card, "Something is glinting here — a day in " + (card ? card.name : "this Moon") +
          " stands witnessed in your Day Notes, and its card has been waiting in that light.");
      });
    }).catch(function () { /* no Atlas on this page — no scan, no claim */ });
  }

  if (isMoons) {
    scanWitnessed();
    window.addEventListener("sof:life-atlas-records-changed", function () { scanWitnessed(); });
    document.addEventListener("sof:life-atlas-records-changed", function () { scanWitnessed(); });
  }

  /* ------------------------- words: hearing the word ------------------------- */

  if (wordMatch) {
    var wordCard = Cards.cardById("word-" + wordMatch[1]);
    if (wordCard) {
      document.addEventListener("click", function (event) {
        var t = event.target;
        if (!t || !t.closest) return;
        if (t.closest(".ra-btn") || t.closest('.hebrew[lang="he"]')) {
          offerCard(wordCard, "Something is glinting here — you heard " + wordCard.word.hebrew +
            " sounded on its own page, and its card answers to the hearing.");
        }
      });
    }
  }

  /* ------------------------- companions: the meeting ------------------------- */

  if (isCompanions && companionRecord && window.SparkCompanion) {
    var companion = null;
    try { companion = window.SparkCompanion.generate(companionRecord.seed); } catch (e) { companion = null; }
    if (companion && companion.kind) {
      offerCard(Cards.cardById("kind-" + companion.kind),
        "Something is glinting here — " + (companion.name || "your Spark") +
        " is a " + companion.kindName + " Spark, and the " + companion.kindName + " card belongs with this meeting.");
    }
    if (!store.firstCardAcked()) {
      var pinned = store.pinnedFirstSeed();
      var fc = Cards.firstCardFor({ seed: pinned || companionRecord.seed },
        companion ? companion.name : null);
      if (fc) offer({ firstCard: fc });
    }
  }

  /* ------------------------- the Lands: their own doors ------------------------- */

  var isIndex = /(^|\/)index\.html$/.test(path) || path === "/" || path.endsWith("/");
  var isGlossary = /\/glossary\.html$/.test(path);
  var isPractices = /\/practices\.html$/.test(path);
  var isHub = /\/hub\.html$/.test(path);
  var isGarden = /\/garden\.html$/.test(path);
  var isTheory = /\/theory\.html$/.test(path);
  var isFrequencies = /\/systems\/frequencies\.html$/.test(path);
  var isScrollIndex = /\/scroll\/index\.html$/.test(path);

  function landCard(landId) {
    return Cards.REGISTRY.find(function (c) { return c.set === "lands" && c.land && c.land.id === landId; }) || null;
  }
  function offerLand(landId, note) {
    var card = landCard(landId);
    if (card) offerCard(card, note || ("Something is glinting here — you stand in " + card.name +
      ", and its card answers to the standing."));
  }

  // The Wheel (moons.html): the page itself is the year seen whole.
  if (isMoons) {
    offerLand("wheel", "Something is glinting here — from the Wheel the year stands whole, thirteen stones on the hill, and its card answers to the seeing.");
  }

  // The Clearing (companions.html): standing at home, with your Spark.
  if (isCompanions && companionRecord) {
    offerLand("clearing", "Something is glinting here — you stand in the Clearing, where your Spark's home stands, and its card answers to the standing.");
  }

  // The Registry (companions.html): the stall is where the book is
  // kept — a hand in the stall is the act the Registry notices.
  if (isCompanions) {
    document.addEventListener("click", function (event) {
      var t = event.target;
      if (t && t.closest && t.closest("#spark-stall")) {
        offerLand("registry", "Something is glinting here — the Registry keeps its book at the Stall, and your hand in the stall is entered in it.");
      }
    });
  }

  // The World Gate (index.html): coming through again, on a later
  // day than the last time the gate saw you.
  if (isIndex) {
    try {
      var GATE_KEY = "sof.cards.gate-visit.v1";
      var t0 = today();
      var last = parseInt(storage.getItem(GATE_KEY) || "0", 10);
      if (t0.patternDay && last && t0.patternDay > last) {
        offerLand("gate", "Something is glinting here — you came through the World Gate again, on a new day, and its card answers to the returning.");
      }
      if (t0.patternDay) storage.setItem(GATE_KEY, String(t0.patternDay));
    } catch (e) { /* the gate keeps no stamp — no claim */ }
  }

  // The Word-Hoard (glossary.html): a word looked up in the hoard.
  if (isGlossary) {
    var search = document.querySelector("#glossary-search");
    if (search) {
      search.addEventListener("input", function () {
        if (search.value && search.value.trim().length >= 2) {
          offerLand("word-hoard", "Something is glinting here — you looked a word up in the Word-Hoard, where words are kept like seeds, and its card answers to the looking.");
        }
      });
    }
  }

  // The Practice Yard (practices.html): a practice seals a record,
  // and the records-changed notice is its sound.
  if (isPractices) {
    var yardOffer = function () {
      offerLand("practice-yard", "Something is glinting here — a practice was done by hand in the Practice Yard, and its card answers to the doing.");
    };
    window.addEventListener("sof:life-atlas-records-changed", yardOffer);
    document.addEventListener("sof:life-atlas-records-changed", yardOffer);
  }

  // The Garden (garden.html): a tending stands in the garden's own
  // record — the beds have been tended, and the Garden knows.
  if (isGarden) {
    try {
      if (storage.getItem("sof.pattern-garden.tending.v1")) {
        offerLand("garden", "Something is glinting here — the Garden of Thirteen Beds has been tended, bed by bed, and its card answers to the tending.");
      }
    } catch (e) { /* no record read — no claim */ }
  }

  // The Sound Observatory (systems/frequencies.html): its tone, played.
  if (isFrequencies) {
    document.addEventListener("click", function (event) {
      var t = event.target;
      if (t && t.closest && t.closest("#instPlay")) {
        offerLand("sound-observatory", "Something is glinting here — a tone sounded in the Sound Observatory, the world's smallest land, and its card answers to the listening.");
      }
    });
  }

  // The Roundhouse (hub.html): a tool opened and tried.
  if (isHub) {
    document.addEventListener("click", function (event) {
      var t = event.target;
      if (t && t.closest && t.closest(".hub-card a")) {
        offerLand("roundhouse", "Something is glinting here — a tool was taken up at the Roundhouse, where nothing is believed until it has been tried, and its card answers to the trying.");
      }
    });
  }

  // The Lore Halls (scroll/index.html): a shelved text, entered.
  if (isScrollIndex) {
    document.addEventListener("click", function (event) {
      var t = event.target;
      if (!t || !t.closest) return;
      var a = t.closest("main a[href$='.html']");
      if (a && !a.closest(".living-nav") && !a.closest(".masthead-links")) {
        offerLand("lore-halls", "Something is glinting here — you walked into the Lore Halls and opened a shelved text, and its card answers to the walking.");
      }
    });
  }

  // The High Library (theory.html): the explainer, heard through.
  if (isTheory) {
    var explainer = document.querySelector("#theory-explainer video");
    if (explainer) {
      explainer.addEventListener("ended", function () {
        offerLand("high-library", "Something is glinting here — the page explained itself to the end in the High Library, and its card answers to the hearing through.");
      });
    }
  }
})();
