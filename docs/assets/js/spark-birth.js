/**
 * The Spark's widened birth space — the site side (Dec 1, 2026).
 *
 * Aaron's word: "Need more uniqueness to the sparks that are
 * born." The audit behind this module (spark-birth-uniqueness-
 * 2026-12-01; harness: scripts/spark-birth-audit.mjs) measured
 * the old space: a Spark's full identity was already unique and
 * its voice nearly so, but the newborn FACE lived in 540 glance
 * buckets — six silhouettes worn identically by every Spark of
 * a form, 24 degrees of hue to a kind, three eyes, three glows,
 * three gaits, and some 600 seed-names to a kind, endlessly
 * re-met.
 *
 * This module widens the BIRTH space without moving one
 * existing draw. The core's generate() is untouched — field
 * for field, draw for draw — and every dimension here is drawn
 * from its OWN new side stream (:bearing, :harmony, :temper,
 * :quirk, :casting, :growth, :epithet, and — added Dec 7,
 * 2026, in the same discipline — :finish), the discipline that
 * kept the core's :shape and :detail streams from ever moving
 * the parts drawn before them. So every Spark already born
 * regenerates exactly who they are, and their Whole Records —
 * which carry the seed, never the derived face — do not change
 * by a byte. The Spark Update Gate is pinned against this by
 * tests/spark-birth-uniqueness.test.js.
 *
 * The profile is data, the way the voice box and the sound
 * family are data. Surfaces meet it at BIRTH: a Spark born
 * under the widened space is presented wearing it (the core
 * renderer's one hook, renderSVG's opt-in `birth`, draws the
 * bearing only when a profile is handed in). Nothing here is
 * stored in any record: like the voice, the seed speaks its
 * birth profile afresh wherever it is read. A doubtful seed
 * is refused whole, like a doubtful passport.
 *
 * The module lives apart from the core on purpose: the core
 * stands on nearly every page, and the widening must not grow
 * it by a byte on pages that never present a birth. Its hash
 * and stream arithmetic mirror the core's, the way
 * spark-whole-record.js mirrors them, and the tests pin the
 * mirrors against the core's own.
 */
(function (root, factory) {
  "use strict";
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkBirth = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-birth/1.0.0";

    /* ------------- the seed's arithmetic (mirrors) ---------- */

    /* The companion core's own hash and stream, mirrored the
     * way spark-whole-record.js mirrors them, so a seed means
     * the same thing here as everywhere else it is read. */
    function hashString(text) {
      let h = 0x811c9dc5;
      const s = String(text);
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
      }
      return h >>> 0;
    }

    function mulberry32(seed) {
      let a = seed >>> 0;
      return function () {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function hsl(h, s, l) {
      return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
    }

    /* The core, when no core is handed in: the page's own
     * SparkCompanion in the browser; the sibling module in
     * Node. The profile needs the core for exactly two things —
     * refusing a doubtful seed (parseSeed) and the body hue
     * generate() drew (the harmony builds from it). */
    function coreOf(core) {
      if (core) return core;
      if (root && root.SparkCompanion) return root.SparkCompanion;
      if (typeof require === "function") {
        try {
          return require("./spark-companion.js");
        } catch (e) {
          return null;
        }
      }
      return null;
    }

    /* ------------------- the dimensions -------------------- */

    const STANCES = ["upright", "leaning", "low", "reaching"];
    const MARKING_REACHES = ["close", "spread", "wide"];
    const HARMONIES = ["analogous", "split", "triad", "duet"];
    const VALUE_KEYS = ["bright", "mid", "deep"];
    const GLOW_SHAPES = ["halo", "rays", "pool", "shimmer"];
    const EXPRESSIONS = ["open", "guarded", "merry", "solemn", "wonder-eyed", "calm"];
    const ENERGIES = ["quick", "even", "slow-burning"];
    const IDLE_MOTIONS = ["bob", "sway", "pulse", "hover", "twirl"];
    const QUIRKS = [
      "greets the dawn first", "leaves light in corners",
      "counts things twice", "always looks back once",
      "dances when unobserved", "guards the doorway kindly",
      "hums when it rains", "keeps the last word warm",
      "follows the keeper's shadow", "listens at walls",
      "startles at thunder, kindly", "warms cold hands",
      "collects echoes", "answers questions with questions",
      "remembers the birthdays of stones", "sleeps facing the door"
    ];
    const HABITS = [
      "a morning round", "a noon stretch", "an evening settle",
      "a night watch", "a first-light drink", "a dusk tidying",
      "a midday nap in the sun", "a last look at the sky"
    ];
    const GROWTH_PATHS = [
      "steady climb", "long ember", "quick kindling",
      "deep root", "wide bloom", "spiral"
    ];
    const SEASON_LEANS = ["spring", "summer", "autumn", "winter"];
    /* The surface finish (Dec 7, 2026; ruled in the Dec 5
     * design paper, Part 6 decision 2): bright — a polished
     * shine; matte — a soft, chalked glow; misted — light
     * diffused, edges softened. Drawn from its own :finish
     * side stream, like every dimension here, so no existing
     * draw moves. */
    const FINISHES = ["bright", "matte", "misted"];
    const EPITHET_IMAGES = [
      "Low-Lantern", "First-Rain", "Ember", "Long-Echo",
      "Quiet-Flame", "Stone", "River", "Dawn",
      "Night-Watch", "Honey", "Ash", "Star"
    ];
    const EPITHET_ROLES = [
      "Keeper", "Witness", "Bearer", "Watcher",
      "Singer", "Gardener", "Scribe", "Traveller",
      "Mender", "Listener", "Kindler", "Friend"
    ];

    /* The cast voice's company: the natural-voice road
     * (spark-natural-voice-road-2026-12-01) speaks in 54 seed
     * voices; the casting draw below names the voice, its blend
     * partner, and the blend's weight from this stream alone,
     * so a Spark has exactly one cast voice by exactly one road. */
    const CAST_VOICES = 54;

    /* The second accent's hue, by the harmony the seed chose.
     * The accent generate() drew stands exactly as it was; this
     * is a second colour, obeying its own rule from the same
     * body hue — near for analogous, across the wheel for duet. */
    function harmonyHue(hue, harmony, rand) {
      switch (harmony) {
        case "split": return hue + 150 + rand() * 30;
        case "triad": return hue + 110 + rand() * 20;
        case "duet": return hue + 168 + rand() * 24;
        case "analogous":
        default: return hue + 62 + rand() * 26;
      }
    }

    /* The widened birth profile: everything a Spark is born
     * being, beyond the face generate() grows — its bearing and
     * proportions, its palette's structure, the temper it shows,
     * its quirk and habit, its cast voice, the flavour of its
     * growth, and the title it is born carrying. Pure: the same
     * seed settles the same profile on any device, forever. */
    function birthFor(input, core) {
      const seed = typeof input === "string" ? input : input && input.seed;
      const c = coreOf(core);
      if (!c || typeof c.parseSeed !== "function" || !c.parseSeed(seed)) return null;
      const companion = c.generate(seed);
      if (!companion) return null;

      const rb = mulberry32(hashString(seed + ":bearing"));
      const bearing = {
        /* Body proportions, by the hundredth: the flat face's
         * first seed-born dimensions. */
        width: Math.round((0.86 + Math.floor(rb() * 29) * 0.01) * 100) / 100,
        height: Math.round((0.86 + Math.floor(rb() * 29) * 0.01) * 100) / 100,
        stance: STANCES[Math.floor(rb() * STANCES.length)],
        eyeSize: Math.round((0.85 + Math.floor(rb() * 8) * 0.05) * 100) / 100,
        eyeGap: Math.round((0.9 + Math.floor(rb() * 11) * 0.02) * 100) / 100,
        markingReach: MARKING_REACHES[Math.floor(rb() * MARKING_REACHES.length)]
      };

      const rh = mulberry32(hashString(seed + ":harmony"));
      const harmonyRule = HARMONIES[Math.floor(rh() * HARMONIES.length)];
      const accent2Hue = Math.round(harmonyHue(companion.hue, harmonyRule, rh) % 360);
      const harmony = {
        rule: harmonyRule,
        accent2: hsl(accent2Hue, 66 + rh() * 20, 56 + rh() * 14),
        accent2Hue,
        valueKey: VALUE_KEYS[Math.floor(rh() * VALUE_KEYS.length)],
        valueShift: -8 + Math.floor(rh() * 17),
        glowShape: GLOW_SHAPES[Math.floor(rh() * GLOW_SHAPES.length)]
      };

      const rt = mulberry32(hashString(seed + ":temper"));
      const temper = {
        expression: EXPRESSIONS[Math.floor(rt() * EXPRESSIONS.length)],
        energy: ENERGIES[Math.floor(rt() * ENERGIES.length)],
        idleMotion: IDLE_MOTIONS[Math.floor(rt() * IDLE_MOTIONS.length)]
      };

      const rq = mulberry32(hashString(seed + ":quirk"));
      const quirk = QUIRKS[Math.floor(rq() * QUIRKS.length)];
      const habit = HABITS[Math.floor(rq() * HABITS.length)];

      const rc = mulberry32(hashString(seed + ":casting"));
      const voiceIndex = Math.floor(rc() * CAST_VOICES);
      let voiceBlend = Math.floor(rc() * CAST_VOICES);
      /* A blend with itself is no blend: the partner steps one
       * voice on, deterministically, so the pair always differs. */
      if (voiceBlend === voiceIndex) voiceBlend = (voiceBlend + 1) % CAST_VOICES;
      const casting = {
        voiceIndex,
        voiceBlend,
        blendWeight: Math.round((0.15 + Math.floor(rc() * 7) * 0.05) * 100) / 100,
        voiceTrim: Math.round((0.92 + Math.floor(rc() * 17) * 0.01) * 100) / 100
      };

      const rg = mulberry32(hashString(seed + ":growth"));
      const growth = {
        path: GROWTH_PATHS[Math.floor(rg() * GROWTH_PATHS.length)],
        seasonLean: SEASON_LEANS[Math.floor(rg() * SEASON_LEANS.length)]
      };

      const rf = mulberry32(hashString(seed + ":finish"));
      const finish = FINISHES[Math.floor(rf() * FINISHES.length)];

      const re = mulberry32(hashString(seed + ":epithet"));
      const epithet =
        "the " +
        EPITHET_IMAGES[Math.floor(re() * EPITHET_IMAGES.length)] +
        " " +
        EPITHET_ROLES[Math.floor(re() * EPITHET_ROLES.length)];

      return { seed, bearing, harmony, temper, quirk, habit, casting, growth, epithet, finish };
    }

    /* The birth profile in one plain line, for the surfaces
     * that introduce a Spark: how it stands, how it carries
     * its kind, and the manner it was born with. */
    function birthLineFor(profile) {
      if (!profile) return "";
      const stance =
        profile.bearing.stance === "upright"
          ? "stands upright"
          : profile.bearing.stance === "leaning"
            ? "leans as it stands"
            : profile.bearing.stance === "low"
              ? "stands low and close"
              : "reaches as it stands";
      const finishClause = profile.finish
        ? profile.finish === "bright"
          ? " Its finish is bright — a polished shine."
          : profile.finish === "matte"
            ? " Its finish is matte — a soft, chalked glow; it does not shine, it settles."
            : " Its finish is misted — its light diffused, its edges softened."
        : "";
      return (
        `It ${stance}; ${profile.temper.expression} and ${profile.temper.energy}, ` +
        `it ${profile.quirk}.${finishClause}`
      );
    }

    return {
      VERSION,
      hashString,
      mulberry32,
      STANCES,
      MARKING_REACHES,
      HARMONIES,
      VALUE_KEYS,
      GLOW_SHAPES,
      EXPRESSIONS,
      ENERGIES,
      IDLE_MOTIONS,
      QUIRKS,
      HABITS,
      GROWTH_PATHS,
      SEASON_LEANS,
      EPITHET_IMAGES,
      EPITHET_ROLES,
      FINISHES,
      CAST_VOICES,
      birthFor,
      birthLineFor
    };
  }
);
