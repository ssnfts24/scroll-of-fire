/*
 * The Table — the living card game, stage 2 (Aaron, Nov 26, 2026).
 *
 * The album is live; this is the match that stands on it. Solo
 * against the day, first form: the keeper's own field against
 * the field the day deals, over the engine the cards core
 * already proves (deriveMatch / applyPlay / fieldAnswer — the
 * same state, the same hash, on any device).
 *
 * The alive layer, as adopted:
 *   · cards day-true in play — a card whose Moon is today's
 *     stands brighter, and the sky shows the real Moon;
 *   · the shared sky ANSWERS when a chord locks — light
 *     gathers over the table, harmony you can see;
 *   · cards carry their matches — a finished match is written
 *     into each played copy's trail, and the album's lineage
 *     panel reads it back;
 *   · the keeper's Spark attends the table and hums at a triad;
 *   · the table is a place: it sits under the sky's root Moon,
 *     the Moon turns every fourth round, and its light follows
 *     the real Pattern Day (the day's own table, the same for
 *     everyone, deals the other side);
 *   · a finished match composes a piece of music from the
 *     cards actually played, and the keeper keeps it here;
 *   · dissonance is gathered as fuel, never destroyed — it
 *     hangs in the sky, gatherable, and pays for triads that
 *     close across two Moons.
 *
 * Game law, kept: harmony, not combat. A match never moves an
 * instance; win or lose, collections leave unchanged. The
 * First Card sounds once as a wild harmony and is never
 * tradable. Nothing losable, no streaks, no guilt.
 *
 * The mechanics-best pass (Dec 1, 2026) stands on this table:
 *   · the field plays in a MANNER — Gatherer, Caller, or Tuner,
 *     dealt by the match code and named by the Spark at the
 *     opening, so the keeper plays against a readable opponent;
 *   · the sky's target steps with the Pattern Year (the engine's
 *     band), and an evening table stands after the day's, a
 *     higher sky over the same day;
 *   · the keeper CHOOSES their deck from what they hold (the
 *     choice is kept on this device; the day still lends to a
 *     short album, marked as lent);
 *   · every hand card shows what it would sound for before it
 *     is played — the engine's own preview, consonance named;
 *   · field cards stand as small faces, and a locked chord
 *     wears the gold frame; the sky band counts its seven
 *     steps toward the next root in pips.
 */
(function () {
  "use strict";

  var Cards = window.CodexCards;
  if (!Cards) return;
  var mount = document.querySelector("[data-card-match]");
  if (!mount) return;

  var storage = null;
  try { storage = window.localStorage; storage.getItem("sof.cards.probe"); } catch (e) { storage = null; }
  if (!storage) { mount.textContent = "The table needs this device's storage to stand."; return; }

  var companionRecord = null;
  var companion = null;
  try {
    var raw = storage.getItem("sof.spark.v1");
    if (raw) companionRecord = JSON.parse(raw);
  } catch (e) { companionRecord = null; }
  if (companionRecord && window.SparkCompanion) {
    try { companion = window.SparkCompanion.generate(companionRecord.seed); } catch (e) { companion = null; }
  }

  var keeperKey = Cards.keeperKeyForSeed(companionRecord ? companionRecord.seed : null);
  var store = Cards.createStore(storage, keeperKey);
  var TRAIL_KEY = "sof.cards.matchtrail.v1." + keeperKey;
  var PIECES_KEY = "sof.cards.pieces.v1." + keeperKey;

  function todayCoord() {
    try {
      if (window.PatternCalendar && window.PatternCalendar.fromCivilDate) {
        var tz = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "UTC";
        var c = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz });
        if (c) return { moon: c.moon || null, dayOfMoon: c.day || null, patternDay: c.dayOfPatternYear || null };
      }
    } catch (e) { /* the calendar is the authority */ }
    return { moon: null, dayOfMoon: null, patternDay: null };
  }
  var TODAY = todayCoord();
  var patternDay = TODAY.patternDay || 1;

  /* ---------- sound (the album's own way) ---------- */
  var audioCtx = null;
  function tone(hz, offset, dur) {
    if (!hz) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === "suspended") audioCtx.resume();
    var t0 = audioCtx.currentTime + (offset || 0);
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.value = hz;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.9));
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + (dur || 0.9) + 0.05);
  }
  function cardHz(card) {
    if (!card) return 432;
    if (card.hum && card.hum.hz) return card.hum.hz;
    var root = Cards.MOONS[card.moonAffinity[0] - 1];
    return root ? root.freq : 432;
  }
  function soundCard(card) { tone(cardHz(card), 0, 1.0); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function moonName(idx) {
    var m = Cards.MOONS[idx - 1];
    return m ? m.name : "Moon " + idx;
  }

  /* ---------- the match ---------- */
  var state = null;
  var callMoon = null;
  var gatherTarget = null;
  var pieceNotes = [];
  var logLines = [];
  var lentIds = {};
  var recordedCode = null;
  var settled = null; // winner, when the light or the cards run out on the side to sound
  var tableKind = "day"; // "day" | "evening" — the evening sky stands higher
  var manner = null; // the field's manner for this match (Cards.MANNERS entry)
  var DECK_KEY = "sof.cards.deck.v1." + keeperKey;

  function heldDesigns() {
    var data = store.load();
    var ids = [];
    Object.keys(data.copies).forEach(function (instanceId) {
      var copy = data.copies[instanceId];
      if (copy.state === "held" && ids.indexOf(copy.designId) < 0) ids.push(copy.designId);
    });
    return ids;
  }

  // The keeper's chosen deck: their saved choice where every card
  // is still held, else the album's first twenty in registry order.
  function chosenDeck() {
    var held = heldDesigns();
    try {
      var saved = JSON.parse(storage.getItem(DECK_KEY) || "null");
      if (Array.isArray(saved) && saved.length) {
        var ok = saved.every(function (id) { return held.indexOf(id) >= 0; });
        if (ok) return saved.slice(0, Cards.DECK_MAX);
      }
    } catch (e) { /* the choice rests */ }
    return Cards.REGISTRY.map(function (c) { return c.id; })
      .filter(function (id) { return held.indexOf(id) >= 0; })
      .slice(0, Cards.DECK_MAX);
  }

  function saveDeck(ids) {
    try { storage.setItem(DECK_KEY, JSON.stringify(ids)); } catch (e) { /* the choice rests */ }
  }

  // The sky's target band steps with the Pattern Year (M5): the
  // year opens gentle and deepens; the evening table stands one
  // step higher over the same day.
  function bandFor(kind) {
    var dayOfYear = ((patternDay - 1) % 364) + 1;
    var band = dayOfYear <= 121 ? [6, 8] : dayOfYear <= 243 ? [7, 9] : [8, 10];
    if (kind === "evening") return [band[0] + 1, Math.min(band[1] + 1, 11)];
    return band;
  }

  // The play's accounts, in plain words — the engine's detail,
  // never re-derived here.
  function breakdown(result) {
    var d = result.detail;
    if (!d || d.base == null) return "";
    var parts = [String(d.base)];
    if (d.affinity) parts.push("+1 your Spark's kind");
    if (d.callDoubled) parts.push("doubled by the Call — the sky leans toward " + moonName(d.callMoon || 1));
    if (d.heldAtRim) parts.push("the swell rests one under the rim — a called note cannot fill the sky");
    if (d.consonanceWith) {
      var partner = Cards.cardById(d.consonanceWith);
      parts.push("+1 answering " + (partner ? partner.name : "the field"));
    }
    if (d.duet) parts.push("a duet — light returned");
    if (d.triadMoon) parts.push("the triad of Moon " + d.triadMoon + " locks");
    return " (" + parts.join(" · ") + ")";
  }

  function start(kind) {
    tableKind = kind === "evening" ? "evening" : "day";
    var mine = chosenDeck();
    lentIds = {};
    if (mine.length < 8) {
      var table = Cards.dailyTable(patternDay);
      for (var i = 0; i < table.length && mine.length < 8; i++) {
        if (mine.indexOf(table[i]) < 0) { mine.push(table[i]); lentIds[table[i]] = true; }
      }
    }
    var dayDeck = Cards.dailyTable(patternDay).slice(0, 12);
    var seed = tableKind === "evening"
      ? "solo-evening:" + patternDay + ":" + keeperKey
      : "solo:" + patternDay + ":" + keeperKey;
    var code = Cards.makeMatchCode(Cards.hashString(seed));
    state = Cards.deriveMatch(code, mine, dayDeck, {
      a: companion ? companion.kind : null,
      b: null
    }, { band: bandFor(tableKind) });
    manner = Cards.mannerFor ? Cards.mannerFor(code) : null;
    callMoon = null;
    gatherTarget = null;
    settled = null;
    pieceNotes = [];
    logLines = [
      "The table is set under " + moonName(state.fieldMoon) + ". Your field is yours; the sky is shared.",
      manner ? "Today the field plays as " + manner.name + ". " + manner.line : ""
    ].filter(Boolean);
    if (tableKind === "evening") {
      logLines.push("The evening table: the same day, a higher sky — first to " + state.targetResonance + ".");
    }
    render();
  }

  function log(line) {
    logLines.unshift(line);
    logLines = logLines.slice(0, 6);
  }

  var EVENT_LINES = {
    "sounded": "sounded into the field",
    "called-and-sounded": "answered the Call — its resonance doubled",
    "duet": "sounded a duet — light returned",
    "triad": "locked a triad",
    "triad-waits": "a triad stands waiting — across two Moons it asks gathered dissonance",
    "dimmed": "hangs in the sky, gatherable",
    "fell-sky-full": "the sky is full; its note falls for this match — the card itself is untouched",
    "gathered": "gathered dissonance out of the sky — fuel banked",
    "heart": "the First Card sounded — a wild harmony",
    "ended-spent": "the side to sound is spent — the sky is scored as it stands"
  };

  function playMine(play) {
    if (!state || state.complete || settled || state.turn !== "a") return;
    play.by = "a";
    play.expectedHash = Cards.stateHash(state);
    var before = state;
    var result = Cards.applyPlay(state, play);
    if (!result.ok) { log("The play was refused (" + result.reason + ") — the table stands as it was."); render(); return; }
    state = result.state;
    var card = play.cardId === "first-card" ? null : Cards.cardById(play.cardId);
    if (play.cardId === "first-card") {
      var kindCard = companion ? Cards.cardById("kind-" + companion.kind) : null;
      pieceNotes.push(cardHz(kindCard));
    } else if (card) {
      pieceNotes.push(cardHz(card));
      soundCard(card);
    }
    var line = (card ? card.name : "The First Card") + " " + (EVENT_LINES[result.event] || "sounded") + "." + breakdown(result);
    if (result.event === "triad") line += " The sky answers.";
    log(line);
    if (result.event === "triad" && window.SparkLiving && window.SparkLiving.humNow) {
      window.SparkLiving.humNow("A triad locks — I heard that.");
    }
    render(result.event === "triad");
    if (state.complete) {
      finishMatch();
    } else if (!settleIfSpent() && state.turn === "b") {
      window.setTimeout(dayAnswers, 750);
    }
    void before;
  }

  function dayAnswers() {
    if (!state || state.complete || state.turn !== "b") return;
    var play = Cards.fieldAnswer(state, manner ? manner.id : undefined);
    if (!play) { if (!settleIfSpent()) render(); return; }
    var result = Cards.applyPlay(state, play);
    if (!result.ok) { if (!settleIfSpent()) render(); return; }
    state = result.state;
    var card = Cards.cardById(play.cardId);
    if (card) { pieceNotes.push(cardHz(card)); soundCard(card); }
    if (play.gather) {
      var skyCard = Cards.cardById(play.gather);
      log("The day gathers " + (skyCard ? skyCard.name : play.gather) + " out of the sky with " + (card ? card.name : play.cardId) + " — fuel banked.");
    } else {
      if (play.callMoon) log("The day calls Moon " + play.callMoon + " — " + moonName(play.callMoon) + ".");
      log("The day sounds " + (card ? card.name : play.cardId) + " — " + (EVENT_LINES[result.event] || "sounded") + "." + breakdown(result));
    }
    if (result.event === "triad" && window.SparkLiving && window.SparkLiving.humNow) {
      window.SparkLiving.humNow("The day locks a triad — I heard that.");
    }
    render(result.event === "triad");
    if (state.complete) finishMatch();
    else settleIfSpent();
  }

  /* The engine scores a match when both sides are spent; a
   * one-sided spending ends it the same honest way — by the
   * resonance standing in the sky, never by a coin toss. (A
   * side to sound with no light, or no card and no deck, has
   * no play the rules can take.) */
  function settleIfSpent() {
    if (!state || state.complete || settled) return false;
    var side = state.turn;
    var noLight = state.light[side] <= 0;
    var noCards = state.hands[side].length === 0 && state.decks[side].length === 0;
    if (!noLight && !noCards) return false;
    settled = state.resonanceBy.a === state.resonanceBy.b ? "draw"
      : (state.resonanceBy.a > state.resonanceBy.b ? "a" : "b");
    log(noLight
      ? "The light is spent on the side to sound — the sky is scored as it stands."
      : "No cards remain to the side to sound — the sky is scored as it stands.");
    finishMatch(settled);
    return true;
  }

  function finishMatch(winnerOverride) {
    var winner = winnerOverride || state.winner;
    var outcome = winner === "a"
      ? "Your field filled the sky first."
      : winner === "b"
        ? "The day filled the sky first — and the music is still yours to keep."
        : "The sky filled evenly — a drawn match.";
    log(outcome);
    /* the piece the match composed, from the cards actually played */
    var pieces = [];
    try { pieces = JSON.parse(storage.getItem(PIECES_KEY) || "[]"); } catch (e) { pieces = []; }
    if (!pieces.some(function (p) { return p.code === state.code && p.day === patternDay; })) {
      pieces.push({ day: patternDay, code: state.code, winner: winner, table: tableKind, notes: pieceNotes.slice() });
      try { storage.setItem(PIECES_KEY, JSON.stringify(pieces.slice(-50))); } catch (e) { /* the shelf rests */ }
    }
    /* the trail: each of the keeper's played copies carries this match */
    if (recordedCode !== state.code) {
      recordedCode = state.code;
      var data = store.load();
      var trail = {};
      try { trail = JSON.parse(storage.getItem(TRAIL_KEY) || "{}"); } catch (e) { trail = {}; }
      var played = {};
      state.fields.a.concat(state.locked.a).forEach(function (id) { played[id] = true; });
      Object.keys(played).forEach(function (designId) {
        var instanceId = data.byDesign[designId];
        if (!instanceId) return; // lent by the day — no copy to carry it
        trail[instanceId] = trail[instanceId] || [];
        if (trail[instanceId].some(function (t) { return t.code === state.code; })) return;
        trail[instanceId].push({
          day: patternDay,
          code: state.code,
          result: winner,
          triads: state.lockedTriads.a.length
        });
      });
      try { storage.setItem(TRAIL_KEY, JSON.stringify(trail)); } catch (e) { /* the trail rests */ }
    }
    if (window.SparkLiving) {
      window.SparkLiving.noteAct("act", "match");
      window.SparkLiving.noteMoved({
        text: "A match against the day left you a piece of music.",
        href: "card-album.html",
        label: "Hear it at the table"
      });
    }
    render(true);
  }

  /* ---------- the deck picker ---------- */
  // The keeper's own twenty, chosen from what they hold. The
  // choice is kept on this device and read back at every table.
  function deckPicker() {
    var held = heldDesigns();
    var wrap = el("div", "match-deck");
    wrap.appendChild(el("h4", null, "Your deck"));
    if (!held.length) {
      wrap.appendChild(el("p", "match-deck__note",
        "No cards stand in your album yet — the day lends you a table deck. Find cards on their home pages and they will stand here, ready to choose."));
      return wrap;
    }
    var chosen = chosenDeck().filter(function (id) { return !lentIds[id]; });
    var count = el("p", "match-deck__note", "");
    function refreshCount() {
      count.textContent = chosen.length + " of " + Cards.DECK_MAX + " chosen"
        + (chosen.length < 8 ? " — the day lends the rest, marked as lent" : "");
    }
    var chips = el("div", "match-deck__chips");
    Cards.REGISTRY.forEach(function (card) {
      if (held.indexOf(card.id) < 0) return;
      var on = chosen.indexOf(card.id) >= 0;
      var chip = el("button", "match-deck__chip" + (on ? " is-on" : ""), card.name);
      chip.type = "button";
      chip.addEventListener("click", function () {
        var at = chosen.indexOf(card.id);
        if (at >= 0) { chosen.splice(at, 1); chip.classList.remove("is-on"); }
        else if (chosen.length < Cards.DECK_MAX) { chosen.push(card.id); chip.classList.add("is-on"); }
        else { chip.title = "A deck holds twenty — lift one card out before another stands in."; return; }
        saveDeck(chosen);
        refreshCount();
      });
      chips.appendChild(chip);
    });
    refreshCount();
    wrap.appendChild(count);
    wrap.appendChild(chips);
    return wrap;
  }

  /* ---------- rendering ---------- */
  function skyBand(flash) {
    var band = el("div", "match-sky is-" + Cards.MOONS[Cards.effectiveMoon(state) - 1].element.toLowerCase());
    if (flash) band.classList.add("is-answering");
    var info = Cards.moonTurnInfo(state);
    band.appendChild(el("p", "match-sky__moon",
      "The table answers to Moon " + Cards.effectiveMoon(state) + " — " + moonName(Cards.effectiveMoon(state)) +
      " · root " + Cards.MOONS[Cards.effectiveMoon(state) - 1].freq + " Hz" +
      (TODAY.moon ? " · today stands in Moon " + TODAY.moon + " — " + moonName(TODAY.moon) : "")));
    band.appendChild(el("p", "match-sky__turn",
      info.announced
        ? "The Moon turns after this round — affinities are about to rotate."
        : "The Moon turns in " + info.playsUntilTurn + " plays."));
    if (manner) {
      band.appendChild(el("p", "match-sky__manner",
        "The field plays as " + manner.name + " at the " + tableKind + " table."));
    }
    var pips = el("p", "match-sky__pips");
    var pipText = "";
    for (var p = 0; p < 7; p++) pipText += p < state.sky.shift ? "●" : "○";
    pips.appendChild(el("span", "match-sky__pipglyphs", pipText));
    pips.appendChild(el("span", null,
      " the sky's steps toward its next root — " + state.sky.shift + " of 7 sounded"));
    band.appendChild(pips);
    var skyRow = el("div", "match-sky__slots");
    if (!state.sky.dissonance.length) {
      skyRow.appendChild(el("span", "match-sky__clear", "The sky is clear — no dissonance hangs."));
    }
    state.sky.dissonance.forEach(function (id) {
      var card = Cards.cardById(id);
      var chip = el("button", "match-sky__chip" + (gatherTarget === id ? " is-target" : ""), card ? card.name : id);
      chip.type = "button";
      chip.title = "Gather this dissonance: choose it, then play its re-tune from your hand.";
      chip.addEventListener("click", function () {
        if (state.gathered.a >= 3) {
          log("Your bank is full — gathered dissonance is spent when a triad closes across two Moons.");
          render();
          return;
        }
        gatherTarget = gatherTarget === id ? null : id;
        render();
      });
      skyRow.appendChild(chip);
    });
    band.appendChild(skyRow);
    band.appendChild(el("p", "match-sky__bank",
      "Gathered dissonance banked: you " + state.gathered.a + " · the day " + state.gathered.b +
      " · resonance: you " + state.resonanceBy.a + " · the day " + state.resonanceBy.b +
      " · first to " + state.targetResonance + " fills the sky"));
    // The near-miss, named while it is live: when either field
    // stands one strong sound from filling the sky, the band
    // says so — tension the keeper can play against, not a
    // surprise at the end.
    var lead = Math.max(state.resonanceBy.a, state.resonanceBy.b);
    if (!state.complete && lead > 0 && state.targetResonance - lead <= 3) {
      band.appendChild(el("p", "match-sky__tension",
        state.resonanceBy.a >= state.resonanceBy.b
          ? "One strong sound could fill the sky — and it is yours to play for."
          : "The day stands one strong sound from filling the sky — answer it."));
    }
    return band;
  }

  function fieldRow(side, label) {
    var row = el("div", "match-field");
    row.appendChild(el("h4", null, label));
    var cards = el("div", "match-field__cards");
    var ids = state.fields[side].concat(state.locked[side]);
    if (!ids.length) cards.appendChild(el("span", "match-field__empty", "Nothing sounding yet."));
    ids.forEach(function (id) {
      if (id === "first-card") {
        cards.appendChild(el("span", "match-field__card is-heart", "The First Card ✦"));
        return;
      }
      var card = Cards.cardById(id);
      if (!card) return;
      var locked = state.locked[side].indexOf(id) >= 0;
      // A small face, not a name chip: the card's own art, its
      // name, and its resonance as pips. A locked chord wears
      // the gold frame.
      var face = el("span", "match-field__card is-face" + (locked ? " is-locked" : ""));
      var art = el("span", "match-field__art");
      art.innerHTML = Cards.cardArtSVG(card);
      face.appendChild(art);
      face.appendChild(el("span", "match-field__name", card.name));
      var pips = "";
      for (var p = 0; p < 3; p++) pips += p < card.resonance ? "●" : "○";
      face.appendChild(el("span", "match-field__pips", pips));
      cards.appendChild(face);
    });
    if (state.lockedTriads[side].length) {
      cards.appendChild(el("span", "match-field__triads",
        "Triads locked: " + state.lockedTriads[side].map(moonName).join(", ")));
    }
    row.appendChild(cards);
    return row;
  }

  function handCard(id) {
    var card = Cards.cardById(id);
    if (!card) return el("span");
    var btn = el("button", "match-hand__card");
    btn.type = "button";
    var ownDay = TODAY.moon && card.moonAffinity.indexOf(TODAY.moon) >= 0;
    if (ownDay) btn.classList.add("is-own-day");
    if (Cards.harmonizesWith(card, Cards.effectiveMoon(state))) btn.classList.add("is-attuned");
    if (gatherTarget) {
      var target = Cards.cardById(gatherTarget);
      var shares = target && (target.element === card.element ||
        target.moonAffinity.some(function (m) { return card.moonAffinity.indexOf(m) >= 0; }));
      if (shares) btn.classList.add("is-retune");
    }
    var art = el("span", "match-hand__art");
    if (card.art && card.art.image) {
      var painted = document.createElement("img");
      painted.className = "tcard__painted";
      painted.src = card.art.image;
      painted.alt = "";
      painted.loading = "lazy";
      art.appendChild(painted);
    } else {
      art.innerHTML = Cards.cardArtSVG(card);
    }
    btn.appendChild(art);
    btn.appendChild(el("span", "match-hand__name", card.name + (lentIds[id] ? " · lent by the day" : "")));
    // What this card would sound for, read from the engine before
    // the play is committed — consonance and the standing Call
    // included, duets and triads never promised.
    var meta = "resonance " + card.resonance + (ownDay ? " · its own day — it stands brighter" : "");
    if (!gatherTarget && Cards.soundingPreview) {
      var preview = Cards.soundingPreview(state, "a", id, callMoon);
      if (preview && preview.harmonizes) {
        meta += " · sounds for " + preview.gained;
        if (preview.consonanceWith) {
          var partner = Cards.cardById(preview.consonanceWith);
          meta += " — answers " + (partner ? partner.name : "the field") + " (+1)";
        }
        if (callMoon && card.moonAffinity[0] === callMoon) meta += " · the Call stands on its Moon — doubled";
      } else if (preview) {
        meta += " · does not answer this Moon — it would hang in the sky, gatherable";
      }
    }
    btn.appendChild(el("span", "match-hand__meta", meta));
    btn.disabled = state.complete || !!settled || state.turn !== "a";
    btn.addEventListener("click", function () {
      if (gatherTarget) {
        var target = gatherTarget;
        gatherTarget = null;
        playMine({ cardId: id, gather: target });
      } else {
        playMine({ cardId: id, callMoon: callMoon });
      }
    });
    return btn;
  }

  function render(flash) {
    mount.innerHTML = "";
    if (!state) return;
    mount.appendChild(skyBand(flash));

    var table = el("div", "match-table");
    var witness = el("div", "match-witness");
    if (companion && window.SparkCompanion) {
      /* The witness stands at its Whole Record's growth
       * stage — the same stage it stands at everywhere
       * (Spark Visual Standard §5, the site sweep), read
       * through the whole record module's own road; any
       * failure gives the born stage. */
      var figStage = 0;
      try {
        if (typeof window.SparkCompanion.visualGrowthFor === "function") {
          var whole = null;
          var W = window.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
            var wtext = W.readStored(window.localStorage);
            whole = wtext ? W.parse(wtext, window.SparkCompanion) : null;
          }
          var pdNow = null;
          if (window.PatternCalendar && typeof window.PatternCalendar.fromCivilDate === "function") {
            var tz = "UTC";
            try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e2) { /* UTC stands */ }
            var t = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" });
            pdNow = t ? t.dayOfPatternYear : null;
          }
          figStage = window.SparkCompanion.visualGrowthFor({ whole: whole, seed: companionRecord.seed, patternDayNow: pdNow }).stage;
        } else {
          figStage = window.SparkCompanion.stageOf(companionRecord, companion).index;
        }
      } catch (e) { figStage = 0; }
      var art = el("span", "match-witness__art" + (flash ? " is-delighted" : ""));
      art.innerHTML = window.SparkCompanion.renderSVG(companion, {
        stage: figStage,
        revealed: window.SparkCompanion.revealsFor({ record: companionRecord, companion: companion }).revealed,
        wrap: window.SparkCompanion.wrapFor(companionRecord),
        /* The attending figure wears the dress — the same
         * whole record read above for its stage, through
         * the core's one gate (the attachment law, Dec 21,
         * 2026, binds the match table as it binds every
         * other surface). */
        dress: typeof window.SparkCompanion.dressFor === "function"
          ? window.SparkCompanion.dressFor({ whole: typeof whole !== "undefined" ? whole : null, seed: companionRecord.seed })
          : null
      });
      witness.appendChild(art);
      witness.appendChild(el("p", "match-witness__line",
        window.SparkCompanion.displayName(companionRecord, companion) + " attends the table."));
    } else {
      witness.appendChild(el("p", "match-witness__line",
        "Meet a Spark, and it will attend your matches and hum at a triad."));
    }
    table.appendChild(witness);
    table.appendChild(fieldRow("b", "The day's field"));
    table.appendChild(fieldRow("a", "Your field"));
    mount.appendChild(table);

    if (!state.complete && !settled) {
      var callRow = el("div", "match-call");
      callRow.appendChild(el("span", "match-call__label", "The Call — name the Moon whose note the field needs:"));
      for (var m = 1; m <= 13; m++) {
        (function (mm) {
          var chip = el("button", "match-call__chip" + (callMoon === mm ? " is-on" : ""), String(mm));
          chip.type = "button";
          chip.title = moonName(mm);
          chip.addEventListener("click", function () {
            callMoon = callMoon === mm ? null : mm;
            render();
          });
          callRow.appendChild(chip);
        })(m);
      }
      if (gatherTarget) {
        callRow.appendChild(el("span", "match-call__hint",
          "Gathering: play a card in " + (Cards.cardById(gatherTarget) || {}).name + "'s element or Moon from your hand."));
      }
      mount.appendChild(callRow);

      var hand = el("div", "match-hand");
      state.hands.a.forEach(function (id) { hand.appendChild(handCard(id)); });
      mount.appendChild(hand);

      if (companion && !state.hearts.a.used) {
        var heart = el("button", "match-heart", "Sound the First Card — a wild harmony, once");
        heart.type = "button";
        heart.disabled = state.turn !== "a";
        heart.addEventListener("click", function () { playMine({ cardId: "first-card" }); });
        mount.appendChild(heart);
      }
      mount.appendChild(el("p", "match-turn",
        state.turn === "a" ? "Your sound." : "The day is answering…"));
    } else {
      var again = el("button", "match-again", "Play the day's match again");
      again.type = "button";
      again.addEventListener("click", function () { start("day"); });
      mount.appendChild(again);
      var evening = el("button", "match-again", "Take the evening table — a higher sky");
      evening.type = "button";
      evening.addEventListener("click", function () { start("evening"); });
      mount.appendChild(evening);
      mount.appendChild(deckPicker());
    }

    var logEl = el("div", "match-log");
    logLines.forEach(function (line) { logEl.appendChild(el("p", null, line)); });
    mount.appendChild(logEl);

    renderPieces();
  }

  function renderPieces() {
    var pieces = [];
    try { pieces = JSON.parse(storage.getItem(PIECES_KEY) || "[]"); } catch (e) { pieces = []; }
    if (!pieces.length) return;
    var shelf = el("section", "match-pieces");
    // The chase, in plain standing: the day wears three manners,
    // and the evening sky stands higher. What a skilled keeper
    // hunts is written here from the matches actually played —
    // every manner answered, and the evening sky filled.
    if (Cards.mannerFor) {
      var beaten = {};
      var eveningFilled = 0;
      pieces.forEach(function (p) {
        if (p.winner !== "a") return;
        if (p.table === "evening") eveningFilled += 1;
        else beaten[Cards.mannerFor(p.code).id] = true;
      });
      var parts = Cards.MANNERS.map(function (m) {
        return m.name.replace("the ", "") + (beaten[m.id] ? " answered" : " unanswered");
      });
      shelf.appendChild(el("p", "match-pieces__standing",
        "Your standing against the day: " + parts.join(" · ") +
        " · the evening sky " + (eveningFilled ? "filled " + eveningFilled + "×" : "not yet filled") + "."));
    }
    shelf.appendChild(el("h4", null, "Music the matches left with you"));
    pieces.slice().reverse().forEach(function (piece) {
      var row = el("div", "match-pieces__row");
      row.appendChild(el("span", null,
        "Pattern Day " + piece.day + " · " + piece.notes.length + " notes · " +
        (piece.winner === "a" ? "your field filled the sky" : piece.winner === "b" ? "the day filled the sky" : "a drawn sky")));
      var play = el("button", null, "Play it");
      play.type = "button";
      play.addEventListener("click", function () {
        piece.notes.forEach(function (hz, i) { tone(hz, i * 0.32, 0.3); });
      });
      row.appendChild(play);
      shelf.appendChild(row);
    });
    mount.appendChild(shelf);
  }

  var intro = el("div", "match-intro");
  intro.appendChild(el("p", null,
    "A match against the day, dealt from the day itself — the same table for everyone who stands in Pattern Day " +
    patternDay + ". Sound cards into your own field; lock triads (a Moon, its Word, and a kindred Kind); " +
    "gather the dissonance that hangs in the shared sky and spend it on triads across two Moons. " +
    "Each day the field plays in a manner — the Gatherer, the Caller, or the Tuner — and your Spark names it when the table opens, " +
    "so you always know how the day will answer. The sky's target deepens as the Pattern Year turns, and an evening table " +
    "stands after the day's under a higher sky. " +
    "Nothing is ever played into another's field, and a match never moves a card out of your album."));
  var begin = el("button", "match-begin", "Take your seat at the table");
  begin.type = "button";
  begin.addEventListener("click", function () { start("day"); });
  intro.appendChild(begin);
  var beginEvening = el("button", "match-begin", "Take the evening table — a higher sky");
  beginEvening.type = "button";
  beginEvening.addEventListener("click", function () { start("evening"); });
  intro.appendChild(beginEvening);
  intro.appendChild(deckPicker());
  mount.appendChild(intro);
})();
