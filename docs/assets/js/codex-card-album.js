/*
 * The Card Album — the collection view (design §4).
 *
 * Renders the keeper's album from the local record only: the First
 * Card first (derived from the pinned first seed — the meeting itself,
 * never stored as a find and never reissued), then the three sets of
 * the first slice. Found cards show both faces: the collection face,
 * and the game face with its play values, so the game designed in the
 * paper is visible living in the cards. Missing cards are silhouettes
 * with their season named. Traded-away copies are tombstone lines.
 *
 * The album is a shelf built to be received into the Hearth build as
 * furniture; it reads the same store the find layer writes.
 */
(function () {
  "use strict";

  var Cards = window.CodexCards;
  if (!Cards) return;

  var storage = null;
  try { storage = window.localStorage; storage.getItem("sof.cards.probe"); } catch (e) { storage = null; }

  var companionRecord = null;
  var companion = null;
  if (storage) {
    try {
      var raw = storage.getItem("sof.spark.v1");
      if (raw) companionRecord = JSON.parse(raw);
    } catch (e) { companionRecord = null; }
    if (companionRecord && window.SparkCompanion) {
      try { companion = window.SparkCompanion.generate(companionRecord.seed); } catch (e) { companion = null; }
    }
  }

  var keeperKey = Cards.keeperKeyForSeed(companionRecord ? companionRecord.seed : null);
  var store = storage ? Cards.createStore(storage, keeperKey) : null;
  if (store && companionRecord) store.pinFirstSeed(companionRecord.seed);

  /* ----- the likeness pass (§10, Dec 1, 2026): the first cards a
   * keeper gets carry a likeness of their own Spark. The likeness
   * is drawn live from the record on this device — the Spark
   * renderer widened by its birth profile — and it is read-only:
   * nothing here writes to the record, and a keeper with no Spark
   * simply has no likeness seat lit. --- */

  function birthForSeed(seed) {
    if (!seed || !window.SparkBirth) return null;
    try { return window.SparkBirth.birthFor(seed, window.SparkCompanion); } catch (e) { return null; }
  }

  var companionBirth = companion ? birthForSeed(companionRecord.seed) : null;

  // The first design found in each set, by the collection's own
  // find order (copies stand in the order they were minted).
  var firstFoundBySet = {};
  if (store) {
    store.heldCopies().forEach(function (copy) {
      var design = Cards.cardById(copy.designId);
      if (design && !(design.set in firstFoundBySet)) firstFoundBySet[design.set] = copy.designId;
    });
  }

  /* The living likeness (Dec 13, 2026): the album's likeness
   * is not a still portrait pasted into card art. It is drawn
   * the way the standard seat draws the Spark — the same
   * seed, the same birth profile, and, where the keeper's own
   * record stands behind it, the record's own stage, reveals
   * and flame wrap, exactly as the presence draws them — and
   * the holder carries the seat's motion (the is-living dress
   * in codex-cards.css). A likeness drawn from a bare seed
   * (the First Card's fallback road) still wears its birth
   * profile and the same motion. */
  function livingOpts(comp, brth, record) {
    var opts = { birth: brth };
    if (record && window.SparkCompanion) {
      try {
        /* The likeness wears the figure's own stage — the
         * Whole Record's growth stage, as the presence now
         * draws it (Spark Visual Standard §5, the site
         * sweep), read through the whole record module's own
         * road; any failure leaves the birth drawing's stage
         * (the born stage) standing. */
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
          opts.stage = window.SparkCompanion.visualGrowthFor({ whole: whole, seed: record.seed, patternDayNow: pdNow }).stage;
          /* The likeness wears the dress too — the same
           * whole record, the core's one gate (the
           * attachment law, Dec 21, 2026, binds the album
           * as it binds every other surface). */
          if (typeof window.SparkCompanion.dressFor === "function") {
            var dr = window.SparkCompanion.dressFor({ whole: whole, seed: record.seed });
            if (dr) opts.dress = dr;
          }
        } else if (window.SparkCompanion.stageOf) {
          var st = window.SparkCompanion.stageOf(record, comp);
          if (st) opts.stage = st.index;
        }
        if (window.SparkCompanion.revealsFor) {
          opts.revealed = window.SparkCompanion.revealsFor({ record: record, companion: comp }).revealed;
        }
        if (window.SparkCompanion.wrapFor) opts.wrap = window.SparkCompanion.wrapFor(record);
      } catch (e) { /* the birth drawing stands on its own */ }
    }
    return opts;
  }

  function likenessEl(comp, brth, cls, record) {
    if (!comp || !window.SparkCompanion || !window.SparkCompanion.renderSVG) return null;
    var svg = "";
    try { svg = window.SparkCompanion.renderSVG(comp, livingOpts(comp, brth, record)); } catch (e) { svg = ""; }
    if (!svg) return null;
    var wrap = el("div", "tcard__likeness " + cls);
    var holder = el("div", "tcard__likeness-art is-living");
    holder.setAttribute("data-living-likeness", "1");
    holder.innerHTML = svg;
    wrap.appendChild(holder);
    wrap.appendChild(el("span", "tcard__likeness-name", comp.name));
    return wrap;
  }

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

  /* ----- the interactivity standard (design §13): a card is a living
   * object. Tap sounds its hum and turns it; hold shows its lineage
   * and rings; faces are computed from the record + the real day. --- */

  function todayCoord() {
    try {
      if (window.PatternCalendar && window.PatternCalendar.fromCivilDate) {
        var tz = (Intl.DateTimeFormat().resolvedOptions() || {}).timeZone || "UTC";
        var c = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz });
        if (c) return { moon: c.moon || null, dayOfMoon: c.day || null, patternDay: c.dayOfPatternYear || null };
      }
    } catch (e) { /* the calendar is the authority; without it, no day is claimed */ }
    return { moon: null, dayOfMoon: null, patternDay: null };
  }
  var TODAY = todayCoord();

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

  function speakWord(card) {
    try {
      if (!window.speechSynthesis || !card.hum || !card.hum.motif) return;
      var u = new SpeechSynthesisUtterance(card.hum.motif);
      u.rate = 0.8;
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech is an added sense, never the only road */ }
  }

  // Sound a card from its own record: frequency cards sound their Hz;
  // a Word sounds its letter-beats on its home Moon's hum and speaks.
  function soundCard(card) {
    try {
      if (card.hum && card.hum.hz) { tone(card.hum.hz, 0, 1.0); return; }
      if (card.hum && card.hum.motif) {
        var root = Cards.MOONS[card.moonAffinity[0] - 1];
        var hz = root ? root.freq : 432;
        var beats = Math.min(card.hum.beats || 3, 8);
        for (var i = 0; i < beats; i++) tone(hz, i * 0.17, 0.13);
        speakWord(card);
      }
    } catch (e) { /* sound is an added sense, never the only road */ }
  }

  function lineagePanel(card, copy) {
    var panel = el("div", "codex-card__lineage");
    panel.hidden = true;
    var L = copy.lineage;
    panel.appendChild(el("p", "codex-card__stamp",
      "This copy · " + copy.instanceId + " · lineage head " + L.headHash));
    panel.appendChild(el("p", "codex-card__stamp",
      "Found on Pattern Day " + (L.found.patternDay != null ? L.found.patternDay : "—") +
      (L.found.act ? " · " + L.found.act : "") +
      (seasonText(L.found.cycle) ? " · found in " + seasonText(L.found.cycle) : "") +
      " · held by " + L.keepers.length + " keeper" + (L.keepers.length === 1 ? "" : "s")));
    panel.appendChild(el("p", "codex-card__stamp",
      "Rings: " + L.keepers.length + " hand" + (L.keepers.length === 1 ? "" : "s") +
      " so far — matches sounded in will add their rings here."));
    /* The match trail (Nov 26, 2026): matches this copy has
     * sounded in, written by the Table and read back here —
     * genealogy as rarity, growing ring by ring. */
    try {
      var trail = JSON.parse(storage.getItem("sof.cards.matchtrail.v1." + keeperKey) || "{}");
      var entries = trail[copy.instanceId] || [];
      if (entries.length) {
        panel.appendChild(el("p", "codex-card__stamp",
          "Matches: sounded in " + entries.length + " match" + (entries.length === 1 ? "" : "es") +
          " at the Table · first on Pattern Day " + entries[0].day +
          " · " + entries.reduce(function (n, t) { return n + (t.triads || 0); }, 0) + " triads locked with it standing in the field."));
      }
    } catch (e) { /* the trail rests */ }
    return panel;
  }

  // Hold (600ms) toggles the panel; a plain click after a hold must
  // not also flip the card. A Lineage button gives the same state
  // without the hold, so every state is reachable every way.
  function wireHold(tile, panel) {
    var timer = null;
    var holdFiredAt = 0;
    tile.addEventListener("pointerdown", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        holdFiredAt = Date.now();
        panel.hidden = !panel.hidden;
      }, 600);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) {
      tile.addEventListener(ev, function () { if (timer) clearTimeout(timer); });
    });
    tile.addEventListener("click", function (e) {
      if (Date.now() - holdFiredAt < 350) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    return function wasHold() { return Date.now() - holdFiredAt < 350; };
  }

  function humText(card) {
    if (card.hum.hz) return card.hum.hz + " Hz" + (card.hum.derivedFrom ? " (sounds " + Cards.cardById(card.hum.derivedFrom).name + ")" : "");
    return "the word sounded — " + card.hum.motif + ", " + card.hum.beats + " beats";
  }

  function gameFace(card) {
    var wrap = el("div", "codex-card__game");
    var dl = document.createElement("dl");
    var atTable = card.gameRole;
    if (card.set === "lands") {
      atTable = card.gameRole === "voice"
        ? "a Voice — it sounds under its Moon, duets with it, and can sit in Moon " + card.voiceFor + "'s seat, closing that Moon's triad"
        : "Ground — it sounds under its home Moon and duets with its Moon and its element's Kinds";
    }
    var rows = [
      ["Element", card.element],
      ["Hum", humText(card)],
      ["Resonance", "●".repeat(card.resonance) + "○".repeat(3 - card.resonance) + " (" + card.resonance + ")"],
      ["Moon affinity", card.moonAffinity.map(function (m) { return "Moon " + m + " · " + moonName(m); }).join("; ")]
    ];
    // The Asking (the physical deck's game, Dec 1, 2026): a Moon's
    // game face names its Voice and its Sounds in words, not only
    // in counts, because the game is played by asking for cards by
    // their true names. The names come from the registry's own
    // derivation, the same source the printed face is generated
    // from, and they are sized with the rest of the game face so
    // they stay readable at print size.
    if (card.set === "moons" && Cards.voiceAndSoundsForMoon) {
      var vs = Cards.voiceAndSoundsForMoon(card.moonAffinity[0]);
      if (vs) {
        if (vs.voiceName) rows.push(["Voice", vs.voiceName]);
        if (vs.soundNames.length) rows.push(["Sounds", vs.soundNames.join(", ")]);
      }
    }
    rows.push(
      ["Harmonizes with", card.harmonyKeys.length + " cards"],
      ["Re-tuned by", "a later card sharing " + card.retune.by.join(" or ")],
      ["Cost to play", card.playCost.light + " light"],
      ["At the table", atTable]
    );
    rows.forEach(function (row) {
      dl.append(el("dt", null, row[0]), el("dd", null, row[1]));
    });
    wrap.appendChild(dl);
    return wrap;
  }

  /* ----- the trading-card faces (Aaron, Nov 25, 2026: "The cards
   * should look like actual trading cards"). A portrait frame with
   * the anatomy of a real card: name banner with its rarity mark, an
   * artwork window drawn from the card's own record, a type line with
   * its set and number, a text box, a hum/stat strip, and the edition
   * + found stamps along the foot. The game face turns over inside
   * the same frame. Data, lineage and mechanics are untouched — this
   * is the card's dress, not its record. --- */

  var SET_LABELS = { moons: "The Thirteen Moons", words: "The Words", kinds: "The Spark Kinds", lands: "The Lands" };

  function rarityMark(card) {
    if (card.rarity === "moon-window") return { glyph: "◐", label: "Moon Window" };
    if (card.rarity === "earned-only") return { glyph: "✦", label: "Earned" };
    return { glyph: "●", label: "Common" };
  }

  function setNumber(card) {
    var set = Cards.REGISTRY.filter(function (c) { return c.set === card.set; });
    var n = set.findIndex(function (c) { return c.id === card.id; }) + 1;
    return {
      label: SET_LABELS[card.set] || card.set,
      text: String(n).padStart(2, "0") + "/" + set.length
    };
  }

  function humShort(card) {
    if (card.hum && card.hum.hz) return card.hum.hz + " Hz";
    if (card.hum && card.hum.motif) return card.hum.motif + " · " + card.hum.beats + " beats";
    return "—";
  }

  function pips(n) { return "●".repeat(n) + "○".repeat(3 - n); }

  function bannerEl(name, chipText, chipLabel, chipCls) {
    var banner = el("div", "tcard__banner");
    banner.appendChild(el("span", "tcard__name codex-card__name", name));
    var chip = el("span", "tcard__chip" + (chipCls ? " " + chipCls : ""), chipText);
    if (chipLabel) { chip.title = chipLabel; chip.setAttribute("aria-label", chipLabel); }
    banner.appendChild(chip);
    return banner;
  }

  function typeEl(left, right) {
    var type = el("div", "tcard__type");
    type.append(el("span", "tcard__typeline", left), el("span", "tcard__setno", right));
    return type;
  }

  function stampsEl(left, right) {
    var stamps = el("div", "tcard__stamps");
    stamps.append(el("span", "tcard__stamp", left), el("span", "tcard__stamp", right));
    return stamps;
  }

  // A copy's season, in words: the cycle key the find layer
  // stamped (y<year> for a Moon-window card, y<year>m<moon> for a
  // common one) read back plainly.
  function seasonText(cycle) {
    if (!cycle) return null;
    var m = /^y(\d+)(?:m(\d+))?$/.exec(cycle);
    if (!m) return null;
    return "Year " + m[1] + (m[2] ? " · Moon " + m[2] : "");
  }

  function foundStamp(copy) {
    var f = copy.lineage.found;
    var season = seasonText(f.cycle);
    return (f.moon ? "Moon " + f.moon : "Moon —") +
      " · PD " + (f.patternDay != null ? f.patternDay : "—") +
      (season ? " · " + season : "");
  }

  // The details section, filled with the card's own truth (the
  // face upgrade, Dec 1, 2026 — Aaron: "the details section is
  // pretty empty"). Every line is composed from the registry and
  // the record behind it — the calendar's practice lines, the
  // study pages' word data, the companion core's kinds, the
  // lands register — never filler, and identical by construction
  // on the printed face, which is generated from the same fields.
  function shortName(c) {
    if (!c) return "";
    return c.set === "words" && c.word ? c.word.translit : c.name;
  }

  function joinNames(names) {
    if (names.length <= 1) return names.join("");
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  // The partners a card harmonizes with, named — the same names a
  // player asks for at the table (the Asking, Dec 1, 2026).
  function partnerLine(card) {
    var names = (card.harmonyKeys || []).map(function (id) { return shortName(Cards.cardById(id)); }).filter(Boolean);
    if (!names.length) return null;
    if (names.length > 4) return "It harmonizes with " + joinNames(names.slice(0, 3)) + " and " + (names.length - 3) + " more cards.";
    return "It harmonizes with " + joinNames(names) + ".";
  }

  function detailLines(card) {
    var lines = [];
    if (card.set === "moons") {
      var n = card.moonAffinity[0];
      lines.push(card.essence + ".");
      lines.push("Its practice: " + card.practice);
      lines.push("Pattern Days " + ((n - 1) * 28 + 1) + "–" + (n * 28) + " of the year · "
        + card.element + " · " + card.hum.hz + " Hz · its window is its own season.");
      var vs = Cards.voiceAndSoundsForMoon ? Cards.voiceAndSoundsForMoon(n) : null;
      if (vs && vs.voiceName) {
        lines.push("Its Voice is " + vs.voiceName + "; it sounds with " + joinNames(vs.soundNames) + ".");
      }
    } else if (card.set === "words" && card.word) {
      lines.push(card.word.hebrew + " · " + card.word.translit + " · " + card.word.strongs
        + " — “" + card.word.gloss + ".”");
      lines.push(card.essence);
      lines.push("At the table it is the seat of Moon " + card.moonAffinity[0] + "'s triad — "
        + "sound it beside its Moon and a kindred Kind, and the chord locks.");
      var wp = partnerLine(card);
      if (wp) lines.push(wp);
    } else if (card.set === "kinds" && card.kind) {
      lines.push(card.kind.line);
      lines.push("A " + card.kind.temperament + " kind — its hum sounds "
        + Cards.cardById(card.hum.derivedFrom).name + " at " + card.hum.hz + " Hz.");
      lines.push("At the table it sounds under " + card.moonAffinity.length + " Moons ("
        + card.moonAffinity.map(moonName).join(", ") + "); a keeper whose Spark is this kind gains +1 when it sounds.");
      var kp = partnerLine(card);
      if (kp) lines.push(kp);
    } else if (card.set === "lands") {
      lines.push(card.essence);
      lines.push(card.gameRole === "voice"
        ? "A Voice of Moon " + card.voiceFor + " — at the table it sounds under its Moon, duets with it, and can sit in that Moon's seat to close its triad."
        : "Ground under Moon " + card.moonAffinity[0] + " — at the table it sounds under its home Moon or any Moon of its element, and duets wide.");
      lines.push("Found on its own door — " + card.home.page + " — by doing the thing this land is.");
      var lp = partnerLine(card);
      if (lp) lines.push(lp);
    }
    return lines;
  }

  function frontFace(card, copy, tint, likeness) {
    var front = el("div", "tcard__side tcard__front codex-card__face" + (card.set === "words" ? " tcard__front--word" : ""));
    var mark = rarityMark(card);
    var num = setNumber(card);
    front.appendChild(bannerEl(card.name, mark.glyph, "Rarity: " + mark.label, "tcard__chip--rarity"));
    var art = el("div", "tcard__art" + (card.set === "kinds" ? " codex-card__face--kindred-motion" : ""));
    // The art seat: a painted scene where the registry carries
    // one; the drawn-by-rule art is the fallback, never the
    // pretence of a painting.
    if (card.art && card.art.image) {
      var painted = document.createElement("img");
      painted.className = "tcard__painted";
      painted.src = card.art.image;
      painted.alt = "";
      painted.loading = "lazy";
      art.appendChild(painted);
    } else {
      art.innerHTML = Cards.cardArtSVG(card, { hue: tint });
    }
    // The likeness seat: on the first card found in each family,
    // the keeper's own Spark stands in the corner of the window
    // over the card's painting (§10). No Spark, no figure — the
    // seat stays unlit.
    if (likeness) {
      var lik = likenessEl(companion, companionBirth, "tcard__likeness--corner", companionRecord);
      if (lik) art.appendChild(lik);
    }
    // Day-true face: a Moon card answers the real day, as a ribbon
    // across its artwork window.
    if (card.set === "moons" && TODAY.moon) {
      art.appendChild(el("p", "codex-card__today",
        TODAY.moon === card.moonAffinity[0]
          ? "Its Moon is today — Day " + (TODAY.dayOfMoon || "—") + " of " + moonName(TODAY.moon)
          : "Today stands in " + moonName(TODAY.moon)));
    }
    front.appendChild(art);
    front.appendChild(typeEl(card.element + " · " + card.sub, num.text));
    var text = el("div", "tcard__text" + (card.set === "words" ? " tcard__text--dense" : ""));
    detailLines(card).forEach(function (line, i) {
      text.appendChild(el("p", i === 0 ? "tcard__essence codex-card__essence" : "tcard__detail", line));
    });
    front.appendChild(text);
    var stats = el("div", "tcard__stats");
    stats.append(el("span", null, "Hum · " + humShort(card)), el("span", null, "Res " + pips(card.resonance)));
    front.appendChild(stats);
    front.appendChild(stampsEl(card.edition.name, foundStamp(copy)));
    // The registry mark (dual-table layer, Dec 1, 2026): the
    // card's registry id, small and plain, on the face itself —
    // the same mark the printed face will carry, so a physical
    // card and this card name themselves identically, and a
    // future entry or scan needs no redesign.
    front.appendChild(el("p", "tcard__regid", card.id));
    return front;
  }

  function backFace(card) {
    var back = el("div", "tcard__side tcard__back");
    var num = setNumber(card);
    back.appendChild(bannerEl(card.name, "Game face", null, "tcard__chip--game"));
    back.appendChild(gameFace(card));
    back.appendChild(stampsEl(num.label, num.text));
    return back;
  }

  function silhouetteFace(card, note) {
    var front = el("div", "tcard__side tcard__front codex-card__face tcard__front--dim" + (card.set === "words" ? " tcard__front--word" : ""));
    var mark = rarityMark(card);
    var num = setNumber(card);
    front.appendChild(bannerEl(card.name, mark.glyph, "Rarity: " + mark.label, "tcard__chip--rarity"));
    var art = el("div", "tcard__art");
    art.innerHTML = Cards.cardArtSVG(card, { dim: true });
    front.appendChild(art);
    front.appendChild(typeEl(card.element + " · " + card.sub, num.text));
    var text = el("div", "tcard__text");
    text.appendChild(el("p", "codex-card__stamp", note));
    front.appendChild(text);
    front.appendChild(stampsEl(num.label, num.text));
    return front;
  }

  var renderedTiles = [];

  function cardTile(card) {
    var copy = store ? store.copyFor(card.id) : null;
    var held = !!(copy && copy.state === "held");
    var tile = el("article", "codex-card" + (held ? "" : " codex-card--missing"));
    var stage = el("div", "tcard");
    var inner = el("div", "tcard__inner");
    stage.appendChild(inner);
    tile.appendChild(stage);
    if (held) {
      var tint = card.seedVariant && companion ? companion.hue : null;
      var front = frontFace(card, copy, tint, firstFoundBySet[card.set] === card.id);
      var back = backFace(card);
      inner.append(front, back);
      var flip = el("button", "codex-card__flip", "See the game face");
      flip.type = "button";
      var doFlip = function () {
        tile.classList.toggle("is-game");
        flip.textContent = tile.classList.contains("is-game") ? "See the collection face" : "See the game face";
      };
      flip.addEventListener("click", doFlip);
      var panel = lineagePanel(card, copy);
      var linBtn = el("button", "codex-card__flip codex-card__lineage-btn", "See its lineage");
      linBtn.type = "button";
      linBtn.addEventListener("click", function () {
        panel.hidden = !panel.hidden;
        linBtn.textContent = panel.hidden ? "See its lineage" : "Hide its lineage";
      });
      front.addEventListener("click", function () { soundCard(card); doFlip(); });
      back.addEventListener("click", function () { soundCard(card); doFlip(); });
      front.style.cursor = "pointer";
      back.style.cursor = "pointer";
      var controls = el("div", "codex-card__controls");
      controls.append(flip, linBtn);
      tile.append(controls,
        el("p", "codex-card__stamp codex-card__affordance",
          "Tap the card to hear it and turn it · hold it for its lineage"),
        panel);
      wireHold(tile, panel);
      // Season copies (improved design §4): more than one copy of
      // a design stands as a stack — the count on the tile, and a
      // drawer naming each copy with its own season. Every copy
      // past the first is trade stock in waiting: trading is
      // designed, not built, and the drawer says so plainly.
      var allCopies = store ? store.copiesFor(card.id) : [];
      var heldCopies = allCopies.filter(function (c) { return c.state === "held"; });
      if (heldCopies.length > 1) {
        tile.classList.add("codex-card--stacked");
        var drawer = el("div", "codex-card__copies");
        drawer.hidden = true;
        heldCopies.forEach(function (c, i) {
          drawer.appendChild(el("p", "codex-card__stamp",
            "Copy " + (i + 1) + " · " + c.instanceId +
            " · found Pattern Day " + (c.lineage.found.patternDay != null ? c.lineage.found.patternDay : "—") +
            (seasonText(c.lineage.found.cycle) ? " · " + seasonText(c.lineage.found.cycle) : "") +
            (i === 0 ? " · the copy that stands in the album" : " · trade stock in waiting — trading is designed, not yet built")));
        });
        var stackBtn = el("button", "codex-card__flip", heldCopies.length + " copies — see them");
        stackBtn.type = "button";
        stackBtn.addEventListener("click", function () {
          drawer.hidden = !drawer.hidden;
          stackBtn.textContent = drawer.hidden
            ? heldCopies.length + " copies — see them"
            : "Hide the copies";
        });
        tile.append(stackBtn, drawer);
      }
      renderedTiles.push({ card: card, tile: tile });
    } else if (copy && copy.state === "traded-away") {
      inner.appendChild(silhouetteFace(card,
        "This copy moved on — its line is kept below, with the tombstones."));
    } else {
      var hint = card.set === "moons"
        ? "Of Moon " + card.moonAffinity[0] + " — witness a day in this Moon, on the Moons page."
        : card.set === "words"
          ? "Hear the word sounded on its own study page."
          : card.set === "lands"
            ? (card.id === "land-desk" || card.id === "land-proving-grounds")
              ? "This Land's find is still being built — no keeper act on its door page exists to notice yet, and the card will not glint on a faked one."
              : "Found on its own door — " + card.home.page + " — when the thing this land is gets done there."
            : "The kinds are met on their own roads — adoption, play, and greetings; those roads are still being built.";
      inner.appendChild(silhouetteFace(card, hint));
    }
    return tile;
  }

  function firstCardTile() {
    if (!store) return null;
    var pinned = store.pinnedFirstSeed();
    if (!pinned) return null;
    var fc = Cards.firstCardFor({ seed: pinned }, companion && companionRecord && companionRecord.seed === pinned ? companion.name : null);
    if (!fc) return null;
    var tile = el("article", "codex-card codex-card--first");
    var kindCard = Cards.cardById("kind-" + fc.kind);
    var stage = el("div", "tcard");
    var inner = el("div", "tcard__inner");
    stage.appendChild(inner);
    tile.appendChild(stage);

    var front = el("div", "tcard__side tcard__front codex-card__face");
    front.appendChild(bannerEl("The First Card", "✦ Never tradable", "Never tradable, never sold, never reissued", "tcard__chip--seal"));
    var art = el("div", "tcard__art");
    art.innerHTML = Cards.firstCardArtSVG(fc);
    // The likeness at full seat (§10): the keeper's Spark itself
    // stands in the window over its meeting sky, drawn live from
    // the pinned seed with its birth profile. The drawn orb face
    // stands as the fallback when no Spark can be drawn here.
    var fcCompanion = companion && companionRecord && companionRecord.seed === pinned ? companion : null;
    if (!fcCompanion && window.SparkCompanion) {
      try { fcCompanion = window.SparkCompanion.generate(pinned); } catch (e) { fcCompanion = null; }
    }
    var fcLik = fcCompanion ? likenessEl(fcCompanion, birthForSeed(pinned), "tcard__likeness--centre",
      companionRecord && companionRecord.seed === pinned ? companionRecord : null) : null;
    if (fcLik) art.appendChild(fcLik);
    front.appendChild(art);
    front.appendChild(typeEl(
      (fc.sparkName ? fc.sparkName + " · " : "") + fc.kindName + " Spark · The Meeting", "1 of 1"));
    var text = el("div", "tcard__text");
    text.appendChild(el("p", "tcard__essence codex-card__essence",
      "The card of the meeting itself — met in " + fc.moonName + ", Pattern Day " + fc.patternDay + "."));
    if (fcLik) {
      text.appendChild(el("p", "tcard__detail",
        "The face in the window is " + (fc.sparkName || "your Spark") + " itself, drawn from its seed. "
        + "No two keepers' First Cards wear the same face."));
    }
    text.appendChild(el("p", "tcard__detail",
      "It opens the album because the meeting is where every keeper's collection begins: before any card was found, "
      + "this one was struck — a Spark and a keeper, met. It is never sold, never traded, never reissued, and at the Table "
      + "it sounds once as the heart, a wild harmony in its Spark's kind."));
    front.appendChild(text);
    var stats = el("div", "tcard__stats");
    stats.append(el("span", null, "Hum · " + (kindCard ? humShort(kindCard) : "—")),
      el("span", null, "Heart · wild harmony"));
    front.appendChild(stats);
    front.appendChild(stampsEl(Cards.FIRST_CARD.edition.name,
      "Met · " + fc.moonName + " · PD " + fc.patternDay));
    front.appendChild(el("p", "tcard__regid", "first-card"));
    inner.appendChild(front);

    var back = el("div", "tcard__side tcard__back");
    back.appendChild(bannerEl("The First Card", "Game face", null, "tcard__chip--game"));
    var game = el("div", "codex-card__game");
    var dl = document.createElement("dl");
    [["Kind", fc.kindName],
     ["Moon of the meeting", "Moon " + fc.moon + " · " + fc.moonName],
     ["Hum", kindCard ? humText(kindCard) : "—"],
     ["At the table", "the heart — a wild harmony in its Spark's kind, once per match"],
     ["Tradable", "Never — struck at the meeting, kept for good"]].forEach(function (row) {
      dl.append(el("dt", null, row[0]), el("dd", null, row[1]));
    });
    game.appendChild(dl);
    back.appendChild(game);
    back.appendChild(stampsEl("The Meeting", "1 of 1"));
    inner.appendChild(back);

    var flip = el("button", "codex-card__flip", "See the game face");
    flip.type = "button";
    var doFlip = function () {
      tile.classList.toggle("is-game");
      flip.textContent = tile.classList.contains("is-game") ? "See the collection face" : "See the game face";
    };
    flip.addEventListener("click", doFlip);
    if (kindCard) {
      front.style.cursor = "pointer";
      back.style.cursor = "pointer";
      front.addEventListener("click", function () { soundCard(kindCard); doFlip(); });
      back.addEventListener("click", function () { soundCard(kindCard); doFlip(); });
    }
    var controls = el("div", "codex-card__controls");
    controls.appendChild(flip);
    tile.append(controls,
      el("p", "codex-card__stamp",
        "A keepsake of the meeting. Never sold, never traded, never reissued · " + fc.instanceId),
      el("p", "codex-card__stamp codex-card__affordance", "Tap the card to hear its kind sound and turn it"));
    renderedTiles.push({ card: kindCard, tile: tile, first: true });
    return tile;
  }

  function render() {
    var firstSlot = document.querySelector("[data-card-album-first]");
    var fcTile = firstCardTile();
    if (firstSlot && fcTile) firstSlot.appendChild(fcTile);
    if (firstSlot && !fcTile) {
      firstSlot.appendChild(el("p", "card-set__note",
        "No Spark has been met on this device yet — the First Card is struck at the meeting, and this shelf will open on it."));
    }
    var sets = { moons: "[data-card-set-moons]", words: "[data-card-set-words]", kinds: "[data-card-set-kinds]", lands: "[data-card-set-lands]" };
    Object.keys(sets).forEach(function (set) {
      var slot = document.querySelector(sets[set]);
      if (!slot) return;
      Cards.REGISTRY.filter(function (c) { return c.set === set; }).forEach(function (card) {
        slot.appendChild(cardTile(card));
      });
    });
    var tombSlot = document.querySelector("[data-card-tombstones]");
    if (tombSlot && store) {
      var tombs = store.tombstones();
      if (!tombs.length) {
        tombSlot.appendChild(el("li", null, "No card has moved on from this album. When one does, its line will be kept here — name, the day it was found, and the day it moved on."));
      }
      tombs.forEach(function (copy) {
        var design = Cards.cardById(copy.designId);
        var li = el("li", null,
          (design ? design.name : copy.designId) + " — found on Pattern Day " +
          (copy.lineage.found.patternDay != null ? copy.lineage.found.patternDay : "—") +
          ", held by " + copy.lineage.keepers.length + " keeper" + (copy.lineage.keepers.length === 1 ? "" : "s") +
          ", lineage head " + copy.lineage.headHash + ".");
        tombSlot.appendChild(li);
      });
    }
    var countSlot = document.querySelector("[data-card-count]");
    if (countSlot && store) {
      // Designs held, not copies counted — a second season's copy
      // deepens the album without inflating the shelf's count.
      var heldDesignCount = {};
      store.heldCopies().forEach(function (c) { heldDesignCount[c.designId] = true; });
      countSlot.textContent = Object.keys(heldDesignCount).length + " of " + Cards.REGISTRY.length + " cards in the album";
    }
    var todaySlot = document.querySelector("[data-card-today]");
    if (todaySlot && TODAY.moon) {
      todaySlot.textContent = "Today in Living Time: Moon " + TODAY.moon + " · " + moonName(TODAY.moon) +
        (TODAY.patternDay ? " · Pattern Day " + TODAY.patternDay : "") + ". ";
    }
    // Completion brightening (§13): HELD cards brighten when their set
    // completes, and when a triad they belong to stands complete in the
    // album. A missing card's silhouette never glows — no guilt light.
    if (store) {
      var heldIds = {};
      store.heldCopies().forEach(function (c) { heldIds[c.designId] = true; });
      var byDesign = {};
      renderedTiles.forEach(function (r) { if (r.card && !r.first) byDesign[r.card.id] = r.tile; });
      ["moons", "words", "kinds", "lands"].forEach(function (set) {
        var designs = Cards.REGISTRY.filter(function (c) { return c.set === set; });
        if (designs.every(function (c) { return heldIds[c.id]; })) {
          designs.forEach(function (c) {
            if (byDesign[c.id]) byDesign[c.id].classList.add("codex-card--set-complete");
          });
        }
      });
      Cards.namedTriads().forEach(function (t) {
        if (heldIds[t.moon] && heldIds[t.word] && heldIds[t.kind]) {
          [t.moon, t.word, t.kind].forEach(function (id) {
            if (byDesign[id]) byDesign[id].classList.add("codex-card--triad-held");
          });
        }
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();

  /* The Table (stage 2 of the card order) loads lazily, the
   * living layer's own way: the album stands first, and the
   * match module and its styles ride in behind it, so the
   * page's first load does not carry the game. */
  (function loadTable() {
    if (!document.querySelector("[data-card-match]")) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "assets/css/codex-card-match.css?v=20261201-2";
    document.head.appendChild(link);
    var script = document.createElement("script");
    script.src = "assets/js/codex-card-match.js?v=20261201-2";
    script.defer = true;
    document.head.appendChild(script);
  })();

  /* The Spark's guided tour of this room rides in the same
   * lazy way (Aaron, Nov 26, 2026): the album stands first,
   * and the tour module — its offer, its Tour button, the
   * walk itself — comes behind it. The album page carries no
   * presence of its own, so the tour loads from here. */
  (function loadTour() {
    if (window.SparkIntro) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "assets/css/spark-intro.css?v=20261211-1";
    document.head.appendChild(link);
    var script = document.createElement("script");
    script.src = "assets/js/spark-intro.js?v=20261211-1";
    script.defer = true;
    document.head.appendChild(script);
  })();
})();
