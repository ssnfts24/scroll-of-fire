"use strict";

/*
 * The display seats' standard (Dec 7, 2026) — the Oracle
 * standard brought to the site's own cast, per Aaron's word:
 * "All the other sparks we have on the site need to be updated
 * to be like what we were doing with the Oracle spark," and
 * the purpose ruling of the same morning: only purposeful
 * Sparks stand, each with the behaviours and wit of the
 * normal Spark, customised to its purpose.
 *
 * Pure, like display-sparks-core.js: no DOM, no storage, no
 * network — the same file runs in the browser and in Node
 * tests. THE CAST LAW STANDS WHOLE: these Sparks are the
 * SITE'S OWN cast, plainly framed. This file reads no Spark
 * record, writes nothing anywhere, and never touches the
 * visitor's own Spark. Each seat's character is DERIVED from
 * its seat's fixed seed by the estate's own roads (the
 * companion core's generate, the birth module's birthFor) —
 * never rolled at render time, never stored.
 *
 * What stands here: each display seat's fixed seed, its
 * purpose in one plain line, its seed-derived character, and
 * its greeting speaker pools for the composed greeting
 * (oracle/spark-greeting-core.js) — each seat's wit written
 * to its own purpose, so two seats given the same day facts
 * still greet in their own voices.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      safeRequire("./spark-companion.js"),
      safeRequire("./spark-birth.js")
    );
  } else {
    root.SparkSeatStandard = factory(root.SparkCompanion, root.SparkBirth);
  }
  function safeRequire(p) {
    try { return require(p); } catch (e) { return null; }
  }
})(typeof self !== "undefined" ? self : this, function (DefaultCore, DefaultBirth) {

  /* ------------------------- the seats ------------------------- */

  /* Fixed seeds, one per seat, recorded here so the site's
   * cast is a cast a visitor can come to know. The characters
   * they grow (verified at build): Shop — Pyven, Fire, bold,
   * the Low-Lantern Listener; Library — Selan, Water, gentle,
   * the Long-Echo Witness; Game — Vem, Shadow, quiet, the
   * First-Rain Mender (the worldseat nonce: the first
   * candidate seed grew the name Kami, which is Witness's own
   * Spark's name and must not stand at a public seat); Lost —
   * Zeanel, Air, curious, the Star Witness; Moon — Rolior,
   * Earth, steady, the Ember Listener; the Day Out of Time —
   * Eliri, Light, bright, the Ember Kindler. */
  var SEATS = {
    shop: {
      seed: "spark1-1-1-0-shopseat",
      title: "The Shop Spark",
      purpose: "keeps the shop — names goods and prices from the page's own catalogue and finds a good that fits a person",
      purposeWords: ["shop", "goods", "shelf", "price"],
      keepLine: "One of the site's own Sparks, keeping this shop."
    },
    library: {
      seed: "spark1-1-1-1-libraryseat",
      title: "The Library Spark",
      purpose: "keeps the downloads shelf — finds a thing by what it is about",
      purposeWords: ["shelf", "downloads", "library", "find"],
      keepLine: "One of the site's own Sparks, keeping this shelf."
    },
    game: {
      seed: "spark1-1-1-2-worldseat",
      title: "The Game Spark",
      purpose: "keeps the game door — names the World of the Day by the game's own deal and answers for the worlds and builds",
      purposeWords: ["game", "world", "door", "builds"],
      keepLine: "One of the site's own Sparks, keeping this door."
    },
    lost: {
      seed: "spark1-1-1-3-lostseat",
      title: "The Lost Spark",
      purpose: "keeps the broken gate — names what happened and finds the door the visitor meant",
      purposeWords: ["gate", "door", "road", "way"],
      keepLine: "One of the site's own Sparks, keeping this broken gate."
    },
    moon: {
      seed: "spark1-1-1-4-moonseat",
      title: "The Moon Spark",
      purpose: "keeps the Moon's seat on the Sphere page — speaks the Moon by the one lunar reckoning",
      purposeWords: ["moon", "lunar", "reckoning", "sphere"],
      keepLine: "One of the site's own Sparks, keeping the Moon's seat."
    },
    rest: {
      seed: "spark1-1-1-5-dotseat",
      title: "The Day Out of Time Spark",
      purpose: "keeps the day outside the count",
      purposeWords: ["outside the count", "day out of time", "rests", "rest"],
      keepLine: "One of the site's own Sparks, keeping the day outside the count."
    }
  };
  var SEAT_IDS = ["shop", "library", "game", "lost", "moon", "rest"];

  function seatDef(seatId) {
    return SEATS[seatId] || null;
  }

  /* ----------------------- the character ----------------------- */

  /* The standing value lists for the visible traits, copied
   * exactly from the estate's own sources (spark-companion.js:
   * FORMS, CRESTS, EYES, MARKINGS, PATTERN_STYLES, CREST_STYLES,
   * TRAIL_STYLES, GAITS; spark-birth.js: GLOW_SHAPES, STANCES,
   * FINISHES). They are used only as fallbacks: when the core /
   * birth module handed in exports its own lists, those lists
   * win, so the pass can never drift from the estate's lists
   * while the real modules stand. */
  var FALLBACK_LISTS = {
    forms: ["orb", "comet", "sprout", "shard", "wave", "moth"],
    crests: ["none", "flame", "leaf", "halo", "curl"],
    eyes: ["round", "half", "bright"],
    markings: ["rings", "speckles", "seam", "stripes", "stars"],
    patterns: ["speckles", "bands", "belly", "none"],
    crestStyles: ["tuft", "horns", "fin", "halo", "leaf", "plain"],
    trails: ["wisp", "ribbon", "sparkles", "none"],
    gaits: ["stroll", "drift", "hop"],
    glowShapes: ["halo", "rays", "pool", "shimmer"],
    stances: ["upright", "leaning", "low", "reaching"],
    finishes: ["bright", "matte", "misted"]
  };

  function listFrom(exported, fallback) {
    return Array.isArray(exported) && exported.length ? exported.slice() : fallback.slice();
  }

  /* Clone helpers: the distinction pass adjusts COPIES only.
   * The objects generate()/birthFor() return are never mutated,
   * so no adjustment can leak across seats or into a keeper's
   * own Spark (whose derivation this file never touches). */
  function cloneCompanion(c) {
    if (!c) return c;
    var out = {};
    for (var k in c) out[k] = c[k];
    if (c.markings) { out.markings = {}; for (var m in c.markings) out.markings[m] = c.markings[m]; }
    if (c.details) { out.details = {}; for (var d in c.details) out.details[d] = c.details[d]; }
    if (c.shape) { out.shape = {}; for (var s in c.shape) out.shape[s] = c.shape[s]; }
    if (c.palette) { out.palette = {}; for (var p in c.palette) out.palette[p] = c.palette[p]; }
    return out;
  }
  function cloneProfile(p) {
    if (!p) return p;
    var out = {};
    for (var k in p) out[k] = p[k];
    ["bearing", "harmony", "temper", "casting", "growth"].forEach(function (key) {
      if (p[key]) { out[key] = {}; for (var j in p[key]) out[key][j] = p[key][j]; }
    });
    return out;
  }

  /* One seat's raw character, exactly as its fixed seed grows
   * it, before the distinction pass. */
  function rawCharacterFor(seatId, Core, Birth) {
    var def = SEATS[seatId];
    if (!def) return null;
    if (!Core || typeof Core.generate !== "function") return null;
    var companion = Core.generate(def.seed);
    if (!companion) return null;
    var profile = Birth && typeof Birth.birthFor === "function"
      ? Birth.birthFor(def.seed, Core) : null;
    companion = cloneCompanion(companion);
    profile = cloneProfile(profile);
    return {
      seat: seatId,
      seed: def.seed,
      title: def.title,
      purpose: def.purpose,
      name: companion.name,
      kind: companion.kind,
      kindName: companion.kindName,
      temperament: companion.temperament,
      trait: companion.trait,
      expression: profile ? profile.temper.expression : null,
      energy: profile ? profile.temper.energy : null,
      quirk: profile ? profile.quirk : null,
      epithet: profile ? profile.epithet : null,
      finish: profile ? profile.finish : null,
      glowShape: profile ? profile.harmony.glowShape : null,
      valueKey: profile ? profile.harmony.valueKey : null,
      stance: profile ? profile.bearing.stance : null,
      companion: companion,
      profile: profile
    };
  }

  /* The visible fields the distinction pass makes pairwise
   * distinct across the cast, each with its standing list and
   * its read/write roads. Writes land on the character's cloned
   * companion AND, for the birth-derived fields, on the cloned
   * profile at the exact places renderSVG reads
   * (profile.harmony.glowShape, profile.bearing.stance,
   * profile.finish) as well as the character's top-level
   * copies, so every consumer sees the same distinguished
   * values. Identity fields — name, kind/kindName, temperament,
   * trait, epithet, quirk, expression, energy, palette/hue,
   * seed — are never written here. */
  function visibleFields(Core, Birth) {
    return [
      { id: "form",
        list: listFrom(Core && Core.FORMS, FALLBACK_LISTS.forms),
        get: function (c) { return c.companion && c.companion.form; },
        set: function (c, v) { if (c.companion) c.companion.form = v; } },
      { id: "crest",
        list: listFrom(Core && Core.CRESTS, FALLBACK_LISTS.crests),
        get: function (c) { return c.companion && c.companion.crest; },
        set: function (c, v) { if (c.companion) c.companion.crest = v; } },
      { id: "eye",
        list: listFrom(Core && Core.EYES, FALLBACK_LISTS.eyes),
        get: function (c) { return c.companion && c.companion.eye; },
        set: function (c, v) { if (c.companion) c.companion.eye = v; } },
      { id: "markingsStyle",
        list: listFrom(Core && Core.MARKINGS, FALLBACK_LISTS.markings),
        get: function (c) { return c.companion && c.companion.markings && c.companion.markings.style; },
        set: function (c, v) { if (c.companion && c.companion.markings) c.companion.markings.style = v; } },
      { id: "pattern",
        list: listFrom(Core && Core.PATTERN_STYLES, FALLBACK_LISTS.patterns),
        get: function (c) { return c.companion && c.companion.details && c.companion.details.pattern; },
        set: function (c, v) { if (c.companion && c.companion.details) c.companion.details.pattern = v; } },
      { id: "crestStyle",
        list: listFrom(Core && Core.CREST_STYLES, FALLBACK_LISTS.crestStyles),
        get: function (c) { return c.companion && c.companion.details && c.companion.details.crestStyle; },
        set: function (c, v) { if (c.companion && c.companion.details) c.companion.details.crestStyle = v; } },
      { id: "trail",
        list: listFrom(Core && Core.TRAIL_STYLES, FALLBACK_LISTS.trails),
        get: function (c) { return c.companion && c.companion.details && c.companion.details.trail; },
        set: function (c, v) { if (c.companion && c.companion.details) c.companion.details.trail = v; } },
      { id: "gait",
        list: listFrom(Core && Core.GAITS, FALLBACK_LISTS.gaits),
        get: function (c) { return c.companion && c.companion.shape && c.companion.shape.gait; },
        set: function (c, v) { if (c.companion && c.companion.shape) c.companion.shape.gait = v; } },
      { id: "glowShape",
        list: listFrom(Birth && Birth.GLOW_SHAPES, FALLBACK_LISTS.glowShapes),
        get: function (c) { return c.glowShape; },
        set: function (c, v) {
          c.glowShape = v;
          if (c.profile && c.profile.harmony) c.profile.harmony.glowShape = v;
        } },
      { id: "stance",
        list: listFrom(Birth && Birth.STANCES, FALLBACK_LISTS.stances),
        get: function (c) { return c.stance; },
        set: function (c, v) {
          c.stance = v;
          if (c.profile && c.profile.bearing) c.profile.bearing.stance = v;
        } },
      { id: "finish",
        list: listFrom(Birth && Birth.FINISHES, FALLBACK_LISTS.finishes),
        get: function (c) { return c.finish; },
        set: function (c, v) {
          c.finish = v;
          if (c.profile) c.profile.finish = v;
        } }
    ];
  }

  /* The distinction pass (Aaron, Dec 11, 2026: "All the sparks
   * should have the digital uniqueness aspect and upgrade the
   * uniqueness... no two may read as recolours of one another").
   * Pure and deterministic: seats are taken in SEAT_IDS order;
   * for each visible field, a value already taken by an earlier
   * seat advances to the next value in that field's own standing
   * list (cycling, skipping values already taken) until it is
   * distinct. Where a list holds fewer values than seats, the
   * cast reaches that list's maximum distinct count and later
   * seats keep their seed-born value — nothing is invented
   * outside the standing lists. */
  function distinguishCast(characters, Core, Birth) {
    var fields = visibleFields(Core, Birth);
    fields.forEach(function (field) {
      var taken = {};
      characters.forEach(function (c) {
        if (!c) return;
        var value = field.get(c);
        if (value == null) return;
        if (!taken[value]) { taken[value] = true; return; }
        var idx = field.list.indexOf(value);
        if (idx < 0) return;
        for (var step = 1; step < field.list.length; step++) {
          var next = field.list[(idx + step) % field.list.length];
          if (!taken[next]) {
            field.set(c, next);
            taken[next] = true;
            return;
          }
        }
        /* List exhausted: keep the seed-born value (maximum
         * distinctness this list allows). */
      });
    });
    return characters;
  }

  /* The whole cast, distinguished. Recomputed on each call —
   * cheap and pure, so no memo can go stale across different
   * core/birth modules handed in by different consumers. */
  function castFor(Core, Birth) {
    var characters = SEAT_IDS.map(function (id) { return rawCharacterFor(id, Core, Birth); });
    return distinguishCast(characters, Core, Birth);
  }

  /* A seat's character, derived from its fixed seed by the
   * estate's own roads: the companion the core grows, wearing
   * the widened birth profile (temperament, temper, quirk,
   * epithet, finish), then passed through the distinction pass
   * above so the cast's visible traits never collide beyond
   * what a field's standing list allows. Pure: the same seat
   * settles the same character on any device, forever. Null
   * when the roads will not open — a seat never invents a
   * character. */
  function characterFor(seatId, core, birth) {
    var def = SEATS[seatId];
    if (!def) return null;
    var Core = core || DefaultCore;
    var Birth = birth || DefaultBirth;
    if (!Core || typeof Core.generate !== "function") return null;
    var cast = castFor(Core, Birth);
    var idx = SEAT_IDS.indexOf(seatId);
    return idx >= 0 ? cast[idx] : null;
  }

  /* --------------------- the greeting pools -------------------- */

  var WATCH_WORDS = {
    deepnight: "deep night", dawn: "dawning", morning: "morning",
    midday: "midday", afternoon: "afternoon", evening: "evening",
    night: "night"
  };

  function watchWord(watchKey) {
    return WATCH_WORDS[watchKey] || "day";
  }

  /* One seat's day-thing, in its own voice, from the facts the
   * seat's own reckoning supplied: { patternDay, moon, moonDay,
   * isDayOutOfTime, moonLine, seasonName, worldName }. A source
   * the seat has no true fact for yields null, and the greeting
   * core walks on to the next source — nothing is invented. */
  function dayThingFor(seatId) {
    return function (source, f) {
      f = f || {};
      if (source === "tone") {
        if (f.isDayOutOfTime) {
          if (seatId === "rest") return "Today stands outside the count altogether — no Pattern Day, no Moon day. That is the day I keep.";
          return "Today is the Day Out of Time, the day outside the count.";
        }
        if (f.patternDay == null) return null;
        switch (seatId) {
          case "shop": return "The shelves turn with the day: today is Pattern Day " + f.patternDay + ", and the featured shelf turns with it.";
          case "library": return "The shelf is shelved by the day: today is Pattern Day " + f.patternDay + " of the Pattern year.";
          case "game": return "The deal turns with the day: today is Pattern Day " + f.patternDay + ", and a world is dealt from it.";
          case "lost": return "Even a broken gate stands in a day: today is Pattern Day " + f.patternDay + ".";
          case "moon": return "The count runs under the Moon: today is Pattern Day " + f.patternDay + ", Moon " + f.moon + ", Day " + f.moonDay + ".";
          case "rest": return "The count runs on without me today: Pattern Day " + f.patternDay + " stands in it, and I keep the day outside it.";
          default: return null;
        }
      }
      if (source === "moon") {
        if (!f.moonLine) return null;
        switch (seatId) {
          case "moon": return f.moonLine + " — by the one lunar reckoning the whole Sphere keeps, and so do I.";
          case "rest": return f.moonLine + " The day I keep stands outside her count too.";
          case "shop": return f.moonLine + " The shop keeps its hours under the same Moon.";
          case "library": return f.moonLine + " The shelf stands under the same Moon.";
          case "game": return f.moonLine + " The worlds turn under the same Moon.";
          case "lost": return f.moonLine + " Even lost, you are under a known Moon.";
          default: return null;
        }
      }
      if (source === "sky") {
        if (!f.moonLine) return null;
        switch (seatId) {
          case "moon": return "Look up when you can: " + f.moonLine.charAt(0).toLowerCase() + f.moonLine.slice(1);
          case "lost": return "The sky has not lost you: " + f.moonLine.charAt(0).toLowerCase() + f.moonLine.slice(1);
          default: return null;
        }
      }
      if (source === "season") {
        if (!f.seasonName) return null;
        switch (seatId) {
          case "shop": return "It is " + f.seasonName + " outside the shop door, and the shelves know the season's goods.";
          case "library": return "It is " + f.seasonName + ", and the shelf keeps something for every season.";
          case "game": return "It is " + f.seasonName + " out there; in here, the worlds keep their own weather.";
          case "lost": return "It is " + f.seasonName + " wherever you were headed. The road will still be there.";
          case "moon": return "It is " + f.seasonName + ", and the Moon turns through it, one reckoning for the whole turning year.";
          case "rest": return "It is " + f.seasonName + ", and even the seasons rest on the day outside the count.";
          default: return null;
        }
      }
      if (source === "archetype") {
        switch (seatId) {
          case "game":
            return f.worldName
              ? "Today's World of the Day is " + f.worldName + ", dealt to every keeper by the game's own deal."
              : null;
          case "shop":
            return "Every good on these shelves stands every day — the featured shelf only turns, it never hides.";
          case "library":
            return "Everything on this shelf stands by what it is about — ask for a thing by its subject and I will find where it stands.";
          case "lost":
            return "A gate that did not open is all that has happened. Every real door of this house stands one road from here.";
          case "moon":
            return f.moon != null
              ? "Moon " + f.moon + " of thirteen turns overhead; I keep her seat and speak her by the one reckoning."
              : null;
          case "rest":
            return "Thirteen Moons of twenty-eight days make the year, and this one day stands outside them all — that is the day I keep.";
          default: return null;
        }
      }
      return null;
    };
  }

  var OPENERS = {
    shop: [
      function (w) { return "Good " + w + ", and welcome to the shop. I keep these shelves, and I can name any good and its price."; },
      function (w) { return "Well met this " + w + ". The shop is open, the goods stand in their places, and I keep the shelf."; },
      function (w) { return "Come in, come in — the " + w + " light suits the shelves. Ask me for a good, a price, or a gift that fits."; }
    ],
    library: [
      function (w) { return "Good " + w + ", and welcome to the shelf. I keep the downloads here, and I find things by what they are about."; },
      function (w) { return "Well met this " + w + ". The library shelf stands open; tell me a subject and I will find where its thing stands."; },
      function (w) { return "The " + w + " is a good hour for a shelf. I keep this one — ask me for a thing by what it is about."; }
    ],
    game: [
      function (w) { return "Good " + w + ", and welcome at the game door. I keep it, and I can name today's world and answer for the builds."; },
      function (w) { return "Well met this " + w + ". The door stands open and the worlds stand behind it; I keep the deal and the doors alike."; },
      function (w) { return "The " + w + " finds the game door kept. Ask me a world by name, or ask which world today deals."; }
    ],
    lost: [
      function (w) { return "Well met this " + w + " — even at a broken gate. I keep this gate, and I can find the door you meant."; },
      function (w) { return "Good " + w + ". This gate did not open, and that is all that has happened. I keep it, and the roads from here are real."; },
      function (w) { return "You have come to a gate that did not open, this " + w + ". I keep the broken gate — name a place, and I will find its door."; }
    ],
    moon: [
      function (w) { return "Good " + w + ", and welcome under the Moon. I keep her seat here, and I speak her by the one lunar reckoning."; },
      function (w) { return "Well met this " + w + ". The Sphere turns, the Moon turns with it, and I keep her seat on this page."; },
      function (w) { return "The " + w + " stands over the Sphere, and the Moon over it all. I keep her seat — ask me a Moon by name or number."; }
    ],
    rest: [
      function (w) { return "Good " + w + ", on the day outside the count. I keep this day; it rests, and so does the road."; },
      function (w) { return "Well met, this " + w + ", on the Day Out of Time. I keep the day that stands outside the count of Moons."; },
      function (w) { return "The " + w + " of the Day Out of Time is a quiet one. I keep this day — nothing is counted here, and nothing is owed."; }
    ]
  };

  var STANDING = {
    shop: {
      first: "If this is your first visit to the shop: every price I name comes from the page's own catalogue, never from my head.",
      back: "You have stood at this shelf before. The goods turn a little each day; the prices I name are the page's own."
    },
    library: {
      first: "If this is your first visit to the shelf: nothing here needs an account — the downloads stand open, each with its own road.",
      back: "You have browsed this shelf before. It stands as it stood, and I still find things by what they are about."
    },
    game: {
      first: "If this is your first visit to the game door: the World of the Day is the same for every keeper today — the deal does not favour anyone.",
      back: "You have stood at this door before. The deal has turned since; ask me today's world."
    },
    lost: {
      first: "If this gate is your first sight of the house: you have still landed somewhere kept. The standing roads are below my words.",
      back: "You have found this gate before. It still did not open, and the roads from here still stand."
    },
    moon: {
      first: "If this is your first standing at the Moon's seat: I appear only when the Moon herself names the day — new, or full.",
      back: "You have stood at the Moon's seat before. She has turned since, and I keep the count of her turning."
    },
    rest: {
      first: "If this is your first Day Out of Time: it comes once a year, the one day no Moon claims. Rest is part of the road.",
      back: "You have rested on a Day Out of Time before. The count resumes tomorrow; today still rests."
    }
  };

  var CLOSINGS = {
    shop: "Ask me for a good by name, a price, or a gift for someone, and I will answer from the shelf itself.",
    library: "Ask me for a thing by what it is about, and I will find where it stands on the shelf.",
    game: "Ask me a world by name, or ask for today's world, and I will answer from the game's own deal.",
    lost: "Name a place, and I will find its door — or take one of the standing roads below.",
    moon: "Ask me a Moon by name or number, or when the next full Moon stands, and I will answer by the one reckoning.",
    rest: "There is nothing to ask of a resting day — but I am here, and the road resumes tomorrow."
  };

  /* The greeting speaker for one seat, in the greeting core's
   * own shape ({ name, pools }). The name it speaks under is
   * the character's seed-born name, plainly the seat's Spark.
   * No name is ever asked for, and no carried name stands at a
   * display seat, so the naming pool yields nothing. */
  function speakerFor(seatId, core, birth) {
    var def = SEATS[seatId];
    if (!def) return null;
    var character = characterFor(seatId, core, birth);
    var standing = STANDING[seatId];
    return {
      name: character ? character.name : def.title,
      seat: seatId,
      pools: {
        openers: function (watchKey) {
          var w = watchWord(watchKey);
          return OPENERS[seatId].map(function (fn) { return fn(w); });
        },
        naming: function () { return null; },
        dayThing: dayThingFor(seatId),
        standing: function (f) {
          if (f && f.firstVisit) return standing.first;
          if (f && f.returnVisit) return standing.back;
          return null;
        },
        closing: function () { return CLOSINGS[seatId]; }
      }
    };
  }

  return {
    SEATS: SEATS,
    SEAT_IDS: SEAT_IDS,
    seatDef: seatDef,
    characterFor: characterFor,
    speakerFor: speakerFor
  };
});
