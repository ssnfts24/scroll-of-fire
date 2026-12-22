/**
 * The Spark's Whole Record — the site side (Whole Record v2,
 * Aaron's adopted law, Nov 27, 2026: "so a Spark never needs a
 * reset again"; paper: spark-whole-record-never-reset-2026-11-27).
 *
 * ONE string a keeper can carry — between this site and the
 * game, between phones — holding the Spark whole: its passport,
 * its seed-born voice, and EVERYTHING it carries. Nothing else
 * is in it: no progress, no record of days — a surface's local
 * progress is the only thing a reset may ever clear, and it
 * never lives here.
 *
 * This module is a faithful port of the game's canonical
 * encoding (SPARK! Wake the World, CarriedRecord / SparkVoice /
 * Wardrobe / GoodsCatalogue at the depth build, 6fc2bc1), so a
 * record string written here parses whole in the game and vice
 * versa. The format: the canonical passport code, then the
 * sections, each standing only when it holds something, in this
 * canonical order —
 *   "#W:" the wardrobe's equip string ("slot=id;…");
 *   "#G:" the catalogue goods held, "id=origin" comma-joined
 *         in catalogue order;
 *   "#D:" the dressing, "channel=id" pairs in channel order;
 *   "#C:" the CARDS held, "id=origin" comma-joined in the
 *         record's own order — the First Card first;
 *   "#H:" the HONOURS, comma-joined in canonical order;
 *   "#T:" the TEAM roster (the roster build, Nov 29,
 *         2026 — Aaron's ruling: the crew travels):
 *         "role@world" comma-joined in join order —
 *         the friends won in the game (the Ember at The
 *         Ember Kept, world 25; the Hearth-Keeper at
 *         The Shoulder, world 42), each re-grown from
 *         the keeper's seed by the cradle ports below,
 *         so the entry carries no identity of its own.
 *         No origin word stands here, ever: a friend's
 *         origin is earned by definition;
 *   "#E:" the EMBER LEDGER (the Ember economy build,
 *         Dec 1, 2026 — Aaron's adopted design, paper
 *         ember-economy-design-2026-11-29 §4): a set of
 *         earning and spending EVENTS, comma-joined in
 *         canonical order (by day, then kind, then key).
 *         The amount is implied by the kind: "w<day>" a
 *         day witnessed +3; "c<day>" a day closed with
 *         the Spark +2; "p<day>a/b" the day's paid
 *         practices +3 each; "g<day>a/b/c" the day's paid
 *         garden acts +1 each; "v<world>-<place>" a place
 *         woken in the game +3, with a trailing "d" its
 *         deep chain +1; "s<day>-<rand>:<n>" a settled
 *         Ember spend of n; "y<year>:<sum>" a folded year
 *         anchor. The balance is always the COMPUTED sum
 *         of the events — never a stored number — and a
 *         merge is set union on event identity, so the
 *         same act can never be paid twice. Embers are
 *         earned by living the days, never bought, and
 *         never expire;
 *   "#V:" the VOICE profile, born of the Spark's seed;
 *   "#R:" the record's version mark ("2" for this shape);
 *   "#S:" the SEAL — a whole-record checksum (the checksum
 *         fix, Nov 29, 2026, closing the Recovery Proof's one
 *         failure): the lowercase hex SHA-256 of the record's
 *         canonical base text (everything above, in canonical
 *         order, preserved sections included, the seal itself
 *         excluded), standing at the head of the record,
 *         immediately after the passport — so a shortened
 *         copy still carries the seal it fails. A
 *         record whose seal does not check out is refused
 *         whole before any restore is offered; a record with
 *         no seal is a legacy record — never refused, named
 *         plainly as uncheckable, and sealed at its next
 *         write or merge on an updated surface. To a build
 *         from before the seal, "#S:" is an unknown section
 *         and is preserved verbatim by law 3, so the seal
 *         survives the pass and still verifies after it.
 * A section this build does not know is preserved verbatim and
 * written back after the known sections (law 3 — forward only,
 * losslessly). Origins are the record's own words — "earned",
 * "purchased", "gifted" — and they never blur.
 *
 * Two honest differences of surface, both deliberate:
 *   - The goods space here is the SITE's catalogue (the 65
 *     goods of assets/data/spark-goods.json, embedded below in
 *     the JSON's own order and pinned against it by test). The
 *     43 goods with a game form stand in the same relative
 *     order in the game's catalogue, so a record both surfaces
 *     can read composes byte-identically on either. A good with
 *     no game form (a sticker set, a home good) is carried here
 *     whole; the game drops what it cannot read, by its own
 *     law — the site never drops its own Spark's goods.
 *   - The site originates the passport, the goods (from its
 *     shelf), the cards (from its album) and the voice (from
 *     the seed). The wardrobe, dressing and honours sections
 *     are the game's to originate; the site carries them whole
 *     when a record brings them, and never invents them.
 *
 * The laws, pinned by tests/spark-whole-record.test.js (the
 * Update Gate: a Whole Record goes in and comes out IDENTICAL,
 * every carried thing accounted for):
 *   · a damaged passport is refused whole, and every other
 *     section still reads;
 *   · compose(parse(x)) is byte-identical to x for any record
 *     this build composes, v1 or v2 — the game's own pinned
 *     strings included;
 *   · a v1 record upgrades in place, losing nothing it held;
 *   · the Link's merge is additions only — nothing standing is
 *     ever taken away, and an earning is never un-said by a
 *     purchase (origin rank: earned > gifted > purchased).
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkWholeRecord = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-whole-record/2.0.0";
    const RECORD_KEY = "sof.spark.whole.v1";
    const LINKED_KEY = "sof.spark.whole.linked.v1";
    const GOODS_SHELF_KEY = "sof.spark.goods.v1"; // spark-stall-checkout.js
    const RECORD_VERSION = "2";

    /* ----------------- the canonical lists ----------------- */

    /* The site's catalogue, in spark-goods.json's own order:
     * [id, channel]. Pinned against the JSON by test. */
    const GOODS = [
      ["the-wayfarers-lantern", "carried"], ["the-seed-pouch", "carried"],
      ["the-scroll-case", "carried"], ["the-travellers-satchel", "carried"],
      ["the-astrolabe-charm", "carried"], ["the-north-bead", "carried"],
      ["the-key-of-the-thirteenth-door", "carried"],
      ["the-kind-scarf", "worn"], ["the-moon-phase-band", "worn"],
      ["the-cloak-clasp-of-the-road", "worn"], ["the-ember-circlet", "worn"],
      ["the-ribbon-of-the-day-out-of-time", "worn"], ["the-veil-of-quiet-hours", "worn"],
      ["petal-drift", "trail"], ["ember-motes", "trail"], ["ripple-step", "trail"],
      ["season-motes", "trail"], ["the-long-ribbon", "trail"], ["comet-tail", "trail"],
      ["firefly-scatter", "trail"], ["moonlit-wake", "trail"],
      ["the-hearth-wrap", "wrap"], ["the-storm-wrap", "wrap"],
      ["the-petal-wrap", "wrap"], ["the-return-path-wrap", "wrap"],
      ["brightenings---the-first-set", "face"], ["the-startle-set", "face"],
      ["the-celebration-set", "face"], ["quiet-manners", "face"],
      ["your-spark-in-stickers", "stickers"], ["codex-glyph-stickers", "stickers"],
      ["moons-and-days-stickers", "stickers"], ["the-road-stickers", "stickers"],
      ["sparklight-emoji", "stickers"],
      ["observatory-night", "theme"], ["garden-morning", "theme"],
      ["hearth-evening", "theme"], ["first-light", "theme"],
      ["moon-of-the-return-path", "theme"],
      ["the-keepers-bench", "home"], ["the-reading-stone", "home"],
      ["the-resting-hammock", "home"], ["the-clearing-lamp", "home"],
      ["the-path-lanterns-set-of-three", "home"], ["the-hearth-ring", "home"],
      ["path-stones-set-of-seven", "home"], ["the-garden-gate", "home"],
      ["the-stepping-bridge", "home"], ["the-round-fountain", "home"],
      ["the-rain-barrel-and-dipper", "home"], ["the-young-orchard-tree", "home"],
      ["the-vine-pergola", "home"], ["the-threshold-stone", "home"],
      ["the-token-shelf", "home"], ["the-hum-rail", "home"],
      ["the-chronicle-shelf", "home"],
      ["comet-trail---spark!", "trail"], ["the-wake-wrap---spark!", "wrap"],
      ["game-expressions---spark!", "face"], ["floating-isles-theme---spark!", "theme"],
      ["victory-brightening---spark!", "face"],
      ["chime-set---the-moon-tones", "sound"], ["chime-set---hearth-and-copper", "sound"],
      ["the-arrival-bell", "sound"], ["the-whistle-call", "sound"],
      ["episode-hums---the-first-shelf", "sound"],
      ["the-moon-hum-repertoire", "sound"],
      ["comet-crest", "worn"], ["prism-trail", "trail"],
      ["aurora-glow", "worn"]
    ];
    const GOOD_CHANNEL = new Map(GOODS);
    const GOOD_NAME = new Map([
      ["the-wayfarers-lantern", "The Wayfarer's Lantern"], ["the-seed-pouch", "The Seed Pouch"],
      ["the-scroll-case", "The Scroll-Case"], ["the-travellers-satchel", "The Traveller's Satchel"],
      ["the-astrolabe-charm", "The Astrolabe Charm"], ["the-north-bead", "The North Bead"],
      ["the-key-of-the-thirteenth-door", "The Key of the Thirteenth Door"],
      ["the-kind-scarf", "The Kind Scarf"], ["the-moon-phase-band", "The Moon-Phase Band"],
      ["the-cloak-clasp-of-the-road", "The Cloak-Clasp of the Road"],
      ["the-ember-circlet", "The Ember Circlet"],
      ["the-ribbon-of-the-day-out-of-time", "The Ribbon of the Day Out of Time"],
      ["the-veil-of-quiet-hours", "The Veil of Quiet Hours"],
      ["petal-drift", "Petal Drift"], ["ember-motes", "Ember Motes"],
      ["ripple-step", "Ripple-Step"], ["season-motes", "Season Motes"],
      ["the-long-ribbon", "The Long Ribbon"], ["comet-tail", "Comet Tail"],
      ["firefly-scatter", "Firefly Scatter"], ["moonlit-wake", "Moonlit Wake"],
      ["the-hearth-wrap", "The Hearth Wrap"], ["the-storm-wrap", "The Storm Wrap"],
      ["the-petal-wrap", "The Petal Wrap"], ["the-return-path-wrap", "The Return-Path Wrap"],
      ["brightenings---the-first-set", "Brightenings — The First Set"],
      ["the-startle-set", "The Startle Set"], ["the-celebration-set", "The Celebration Set"],
      ["quiet-manners", "Quiet Manners"],
      ["observatory-night", "Observatory Night"], ["garden-morning", "Garden Morning"],
      ["hearth-evening", "Hearth Evening"], ["first-light", "First Light"],
      ["moon-of-the-return-path", "Moon of the Return Path"],
      ["comet-trail---spark!", "Comet Trail — SPARK!"], ["the-wake-wrap---spark!", "The Wake Wrap — SPARK!"],
      ["game-expressions---spark!", "Game Expressions — SPARK!"],
      ["floating-isles-theme---spark!", "Floating Isles Theme — SPARK!"],
      ["victory-brightening---spark!", "Victory Brightening — SPARK!"],
      ["chime-set---the-moon-tones", "Chime Set — The Moon Tones"],
      ["chime-set---hearth-and-copper", "Chime Set — Hearth & Copper"],
      ["the-arrival-bell", "The Arrival Bell"],
      ["the-whistle-call", "The Whistle Call"],
      ["episode-hums---the-first-shelf", "Episode Hums — The First Shelf"],
      ["the-moon-hum-repertoire", "The Moon Hum Repertoire"],
      ["comet-crest", "Comet Crest"], ["prism-trail", "Prism Trail"],
      ["aurora-glow", "Aurora Glow"]
    ]);

    /* The game's wardrobe: slots in order, items id → slot,
     * and the six game-native honours in canonical order —
     * carried whole here, originated in the game. */
    const SLOTS = ["hat", "wrap", "trail", "glow"];
    const WARDROBE_SLOT = new Map([
      ["ember-cap", "hat"], ["moon-circlet", "hat"], ["star-crown", "hat"], ["comet-crest", "hat"],
      ["dawn-wrap", "wrap"], ["river-wrap", "wrap"], ["storm-wrap", "wrap"],
      ["petal-trail", "trail"], ["comet-trail", "trail"], ["prism-trail", "trail"],
      ["candle-glow", "glow"], ["hearth-glow", "glow"], ["aurora-glow", "glow"]
    ]);
    const WARDROBE_NAME = new Map([
      ["ember-cap", "Ember Cap"], ["moon-circlet", "Moon Circlet"], ["star-crown", "Star Crown"],
      ["comet-crest", "Comet Crest"], ["dawn-wrap", "Dawn Wrap"], ["river-wrap", "River Wrap"],
      ["storm-wrap", "Storm Wrap"], ["petal-trail", "Petal Trail"], ["comet-trail", "Comet Trail"],
      ["prism-trail", "Prism Trail"], ["candle-glow", "Candle Glow"], ["hearth-glow", "Hearth Glow"],
      ["aurora-glow", "Aurora Glow"]
    ]);
    const HONOURS = ["ember-cap", "star-crown", "dawn-wrap", "river-wrap", "candle-glow", "hearth-glow"];
    const CHANNELS = ["carried", "worn", "trail", "wrap", "face", "theme", "sound"];

    const ORIGINS = ["earned", "purchased", "gifted"];
    const isOrigin = (o) => ORIGINS.includes(o);
    const originRank = (o) => (o === "earned" ? 3 : o === "gifted" ? 2 : o === "purchased" ? 1 : 0);

    /* ------------- the seed's arithmetic (mirrors) ---------- */

    /* The companion core's own hash and stream, mirrored the
     * way spark-voice.js mirrors them, so a seed means the
     * same thing here as everywhere else it is read. */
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

    /* ------------------- the seal's digest ------------------ */

    /* SHA-256, lowercase hex, over the text's UTF-8 bytes —
     * the seal's one digest, defined identically in the app
     * and the game (MessageDigest there). The record module
     * is synchronous, so the digest is computed here in plain
     * arithmetic; it is pinned against the standard vectors
     * and cross-checked against Node's crypto by test. */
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

    /* ------------------- the voice profile ------------------ */

    /* The seed-born voice (the game's SparkVoice, ported draw
     * for draw): pitch family, pace, warmth, and a four-step
     * signature call, from the seed's own ":voice" side stream.
     * LADDER_STEPS is the game's ladder size (15). */
    const LADDER_STEPS = 15;

    function voiceDerive(rand) {
      const ratePct = 88 + Math.floor(rand() * 27);
      const pacePct = 85 + Math.floor(rand() * 36);
      const warmth = Math.floor(rand() * 101);
      const steps = [2 + Math.floor(rand() * 6)];
      for (let i = 1; i < 4; i++) {
        const move = Math.floor(rand() * 6) - 2;
        steps.push(Math.max(0, Math.min(LADDER_STEPS - 1, steps[i - 1] + move)));
      }
      return { ratePct, pacePct, warmth, callSteps: steps };
    }

    function voiceForSeed(seed, core) {
      if (typeof seed !== "string" || !seed) return null;
      if (core && typeof core.parseSeed === "function" && !core.parseSeed(seed)) return null;
      return voiceDerive(mulberry32(hashString(seed + ":voice")));
    }

    function voiceEncode(profile) {
      if (!profile) return "";
      return ["v1", profile.ratePct, profile.pacePct, profile.warmth,
        ...profile.callSteps].join(".");
    }

    /* A doubtful voice is refused whole, like a doubtful
     * passport — the seed speaks the voice afresh instead. */
    function voiceParse(text) {
      if (typeof text !== "string") return null;
      const p = text.trim().split(".");
      if (p.length !== 8 || p[0] !== "v1") return null;
      const nums = p.slice(1).map((s) => (/^-?\d+$/.test(s) ? Number(s) : NaN));
      if (nums.some((n) => !Number.isInteger(n))) return null;
      const [rate, pace, warmth, ...steps] = nums;
      if (rate < 80 || rate > 125 || pace < 70 || pace > 140 || warmth < 0 || warmth > 100) return null;
      if (steps.some((s) => s < 0 || s >= LADDER_STEPS)) return null;
      return { ratePct: rate, pacePct: pace, warmth, callSteps: steps };
    }

    function voiceDescribe(profile) {
      if (!profile) return "";
      const pitch = profile.ratePct < 97 ? "low" : profile.ratePct > 106 ? "high" : "middle";
      const pace = profile.pacePct < 95 ? "unhurried" : profile.pacePct > 108 ? "brisk" : "easy";
      const warm = profile.warmth < 34 ? "clear and bright" : profile.warmth > 66 ? "soft and breathy" : "warm";
      return `a ${pitch} voice, ${pace}, ${warm}`;
    }

    /* --------------------- the sections --------------------- */

    const MARKS = ["#W:", "#G:", "#D:", "#C:", "#H:", "#V:", "#R:", "#S:", "#T:", "#E:"];

    function parseWardrobe(text) {
      const out = {};
      if (typeof text === "string") {
        for (const part of text.split(";")) {
          const eq = part.indexOf("=");
          if (eq <= 0) continue;
          const slot = part.slice(0, eq).trim();
          const id = part.slice(eq + 1).trim();
          if (WARDROBE_SLOT.get(id) === slot) out[slot] = id;
        }
      }
      const ordered = {};
      for (const slot of SLOTS) if (out[slot]) ordered[slot] = out[slot];
      return ordered;
    }

    function encodeWardrobe(wardrobe) {
      if (!wardrobe) return "";
      const parts = [];
      for (const slot of SLOTS) {
        const id = wardrobe[slot];
        if (id && WARDROBE_SLOT.get(id) === slot) parts.push(`${slot}=${id}`);
      }
      return parts.join(";");
    }

    /* A good id's shape: a lowercase slug, checked the way a
     * card id's shape is checked — the shape, never the
     * membership. */
    function isGoodId(id) {
      return typeof id === "string" && id.length >= 1 && id.length <= 48 &&
        /^[a-z0-9-]+$/.test(id);
    }

    /* Stranger goods (the game's own carry, ported to this
     * surface Dec 21, 2026): a good this surface's catalogue
     * does not name, carried under a well-shaped id with an
     * honest origin, is NOT dropped — it stands in the
     * record's stranger shelf (rec.unknownGoods) in the
     * order it arrived, the way the game's CarriedRecord
     * carries the goods its catalogue cannot name. A good
     * the catalogue DOES name never stands there: the known
     * shelf takes it, so a stranger graduates the moment a
     * surface learns its name. An entry whose origin is not
     * an origin drops whole, stranger or not. Until this
     * port, a read-and-rewrite on this surface silently lost
     * every good the apps and the game had written that the
     * site's catalogue had not yet learned — the merge
     * cure below stands on this shelf. */
    function parseGoods(text) {
      const found = new Map();
      const strangers = new Map();
      if (typeof text === "string") {
        for (const part of text.split(",")) {
          const eq = part.indexOf("=");
          if (eq <= 0) continue;
          const id = part.slice(0, eq).trim();
          const origin = part.slice(eq + 1).trim();
          if (!isOrigin(origin)) continue;
          if (GOOD_CHANNEL.has(id)) found.set(id, origin);
          else if (isGoodId(id)) strangers.set(id, origin);
        }
      }
      const out = {};
      for (const [id] of GOODS) if (found.has(id)) out[id] = found.get(id);
      const unknownGoods = {};
      for (const [id, origin] of strangers) unknownGoods[id] = origin;
      return { goods: out, unknownGoods };
    }

    function encodeGoods(goods, unknownGoods) {
      if (!goods && !unknownGoods) return "";
      const parts = [];
      for (const [id] of GOODS) {
        const origin = goods ? goods[id] : null;
        if (origin && isOrigin(origin)) parts.push(`${id}=${origin}`);
      }
      /* The strangers stand after the known goods, in the
       * order they arrived — the game's own order, so a
       * record composed here reads the same everywhere. */
      for (const [id, origin] of Object.entries(unknownGoods || {})) {
        if (GOOD_CHANNEL.has(id)) continue;
        if (isOrigin(origin)) parts.push(`${id}=${origin}`);
      }
      return parts.join(",");
    }

    function parseDress(text) {
      const found = new Map();
      if (typeof text === "string") {
        for (const part of text.split(";")) {
          const eq = part.indexOf("=");
          if (eq <= 0) continue;
          const channel = part.slice(0, eq).trim();
          const id = part.slice(eq + 1).trim();
          if (GOOD_CHANNEL.get(id) !== channel) continue;
          found.set(channel, id);
        }
      }
      const out = {};
      for (const ch of CHANNELS) if (found.has(ch)) out[ch] = found.get(ch);
      return out;
    }

    function encodeDress(dress) {
      if (!dress) return "";
      const parts = [];
      for (const ch of CHANNELS) {
        const id = dress[ch];
        if (id && GOOD_CHANNEL.get(id) === ch) parts.push(`${ch}=${id}`);
      }
      return parts.join(";");
    }

    /* The dressing's channel for a good, from the catalogue
     * table above — null when the good has no channel the
     * dressing carries. Sticker sheets and home pieces have
     * none: a sheet is held out, a home piece stands at home;
     * neither is worn, so neither can be put on or taken off. */
    function channelOf(id) {
      const ch = GOOD_CHANNEL.get(id);
      return ch && CHANNELS.includes(ch) ? ch : null;
    }

    /* The equip act (Dec 5, 2026 — Aaron's report from the
     * Companions page: the card said the item was attached,
     * with no clear way to attach or detach it; until this
     * act, nothing on the site wrote the dressing at all).
     * This record with one good put on or taken off: putting
     * on sets the good's channel (one good per channel — the
     * channel's standing good steps down to the shelf);
     * taking off clears the channel only when this good
     * stands in it. Nothing else in the record moves — the
     * goods and their origins are untouched, because a good
     * taken off stays carried: detach is not un-owning. The
     * seal is NOT recomputed here; sealing stays the write
     * doors' act (withSeal), the way compose never mints one. */
    function withDress(rec, id, on) {
      if (!rec) return rec;
      const ch = channelOf(id);
      if (!ch) return rec;
      const dress = { ...(rec.dress || {}) };
      if (on) dress[ch] = id;
      else if (dress[ch] === id) delete dress[ch];
      return { ...rec, dress };
    }

    /* A card id's shape: a lowercase slug — the album's ids
     * are the family's; the shape is checked, never the
     * membership, exactly as the game checks it. */
    function isCardId(id) {
      return typeof id === "string" && id.length >= 1 && id.length <= 48 &&
        /^[a-z0-9-]+$/.test(id);
    }

    function parseCards(text) {
      const out = {};
      if (typeof text === "string") {
        for (const part of text.split(",")) {
          const eq = part.indexOf("=");
          if (eq <= 0) continue;
          const id = part.slice(0, eq).trim();
          const origin = part.slice(eq + 1).trim();
          if (!isCardId(id) || !isOrigin(origin)) continue;
          if (!(id in out)) out[id] = origin;
        }
      }
      return out;
    }

    function encodeCards(cards) {
      if (!cards) return "";
      const parts = [];
      for (const [id, origin] of Object.entries(cards)) {
        if (isCardId(id) && isOrigin(origin)) parts.push(`${id}=${origin}`);
      }
      return parts.join(",");
    }

    function parseHonours(text) {
      const found = new Set();
      if (typeof text === "string") {
        for (const part of text.split(",")) {
          const id = part.trim();
          if (HONOURS.includes(id)) found.add(id);
        }
      }
      return HONOURS.filter((h) => found.has(h));
    }

    function encodeHonours(honours) {
      if (!Array.isArray(honours)) return "";
      return HONOURS.filter((h) => honours.includes(h)).join(",");
    }

    /* ------------------------- the team --------------------
     * The roster: one entry per friend won in the game —
     * its cradle role and the world where it was won.
     * Read leniently, in the record's manner: malformed
     * entries drop, a repeated role keeps its first
     * standing (a friend joins once). Shape is checked,
     * never membership: a role this build has no cradle
     * for is still carried whole. No origin word is read
     * here, ever — the grammar admits none, because a
     * friend's origin is earned by definition. */
    function parseTeam(s) {
      const out = [];
      if (!s) return out;
      for (const part of String(s).split(",")) {
        const at = part.indexOf("@");
        if (at <= 0) continue;
        const role = part.slice(0, at).trim();
        const world = Number(part.slice(at + 1).trim());
        if (!isCardId(role)) continue;
        if (!Number.isInteger(world) || world < 1 || world > 9999) continue;
        if (out.some((m) => m.role === role)) continue;
        out.push({ role, world });
      }
      return out;
    }

    function encodeTeam(list) {
      const roles = [];
      const parts = [];
      for (const m of list || []) {
        if (!m || !isCardId(m.role)) continue;
        if (!Number.isInteger(m.world) || m.world < 1 || m.world > 9999) continue;
        if (roles.includes(m.role)) continue;
        roles.push(m.role);
        parts.push(m.role + "@" + m.world);
      }
      return parts.join(",");
    }

    /* The roster union, the merge's and the game's write
     * door's one shape: what stands keeps its order;
     * what the other side brings and this side lacks is
     * appended. A roster built this way never shrinks. */
    function unionTeam(standing, incoming) {
      const out = [];
      for (const m of [...(standing || []), ...(incoming || [])]) {
        if (m && !out.some((x) => x.role === m.role)) {
          out.push({ role: m.role, world: m.world });
        }
      }
      return out;
    }

    /* --------------------- the Ember ledger -----------------
     * The purse, built the record's way: a set of facts that
     * only ever grows (§4 of the design paper). An event's
     * amount is implied by its kind, so events stay a few
     * characters each. Earn events are deterministic — the
     * same act on any surface mints the identical event —
     * so a merge (set union on the event string itself) can
     * never double-pay a day. Spend events carry a short
     * device-minted random tag because two spends are never
     * the same fact. The balance is the computed sum; debt
     * is a computed, visible state, never a stored one. */
    const EMBERS_MIRROR_KEY = "sof.spark.embers.v1";
    const EMBER_DAY_MAX = 364;

    /* Amounts in this port are counted in TENTHS of an
     * Ember (Dec 7, 2026 — the ledger port taught the
     * road kinds): the game's port (EmberLedger) has
     * counted tenths since the Ember Design, and every
     * standing kind keeps its whole-Ember worth (w +3
     * reads as 30 tenths), so a purse earned under the
     * old rates stands un-revalued. The road kinds the
     * game mints — v under the tenths seal (place 2,
     * with its d/p/o suffixes), k (a country arrived,
     * its Great Waking), t (a giant met), m1 (the comet
     * met), f (a field guide page opened) — parse here
     * exactly as the game reads them, so a record
     * carrying them round-trips whole on this surface
     * too: before this, parseEmbers dropped them like
     * junk and a sync through the site lost them. */
    function parseEmberEvent(raw) {
      if (typeof raw !== "string") return null;
      const s = raw.trim();
      let m;
      const dayOk = (d) => Number.isInteger(d) && d >= 1 && d <= EMBER_DAY_MAX;
      if ((m = /^w(\d{1,3})$/.exec(s)) && dayOk(+m[1])) {
        return { raw: s, kind: "w", day: +m[1], amount: 30 };
      }
      if ((m = /^c(\d{1,3})$/.exec(s)) && dayOk(+m[1])) {
        return { raw: s, kind: "c", day: +m[1], amount: 20 };
      }
      if ((m = /^p(\d{1,3})([ab])$/.exec(s)) && dayOk(+m[1])) {
        return { raw: s, kind: "p", day: +m[1], slot: m[2], amount: 30 };
      }
      if ((m = /^g(\d{1,3})([abc])$/.exec(s)) && dayOk(+m[1])) {
        return { raw: s, kind: "g", day: +m[1], slot: m[2], amount: 10 };
      }
      if ((m = /^v(\d{1,4})-(\d{1,4})([dpo]?)$/.exec(s))) {
        const place = +m[2];
        const suf = m[3] || "";
        if (place === 1) {
          // the first arrangement: whole Embers, kept whole
          if (suf === "d") return { raw: s, kind: "v", world: +m[1], place, deep: true, amount: 10 };
          if (suf === "") return { raw: s, kind: "v", world: +m[1], place, deep: false, amount: 30 };
          return null;
        }
        if (place === 2) {
          // the tenths arrangement (Ember Design, Dec 6, 2026)
          if (suf === "d") return { raw: s, kind: "v", world: +m[1], place, deep: true, amount: 2 };
          if (suf === "p") return { raw: s, kind: "v", world: +m[1], place, par: true, amount: 2 };
          if (suf === "o") return { raw: s, kind: "v", world: +m[1], place, oneShot: true, amount: 3 };
          if (suf === "") return { raw: s, kind: "v", world: +m[1], place, amount: 5 };
          return null;
        }
        // any other place is the standing arrangement's
        // seal as the older ports wrote it: +3 whole,
        // its deep chain +1 whole
        if (suf === "d") return { raw: s, kind: "v", world: +m[1], place, deep: true, amount: 10 };
        if (suf === "") return { raw: s, kind: "v", world: +m[1], place, amount: 30 };
        return null;
      }
      if ((m = /^k(\d{1,3})([ag])$/.exec(s))) {
        return { raw: s, kind: "k", world: +m[1], great: m[2] === "g", amount: m[2] === "g" ? 10 : 2 };
      }
      if ((m = /^t(\d{1,4})$/.exec(s))) {
        return { raw: s, kind: "t", world: +m[1], amount: 2 };
      }
      if (s === "m1") {
        return { raw: s, kind: "m", amount: 2 };
      }
      if ((m = /^f([a-z0-9][a-z0-9-]{0,24})$/.exec(s))) {
        return { raw: s, kind: "f", entry: m[1], amount: 1 };
      }
      if ((m = /^s(\d{1,3})-([a-z0-9]{4,12}):(\d{1,6})$/.exec(s)) &&
          +m[1] >= 0 && +m[1] <= EMBER_DAY_MAX && +m[3] >= 1) {
        return { raw: s, kind: "s", day: +m[1], tag: m[2], amount: -(+m[3]) * 10 };
      }
      if ((m = /^y(\d{1,4}):(-?\d{1,9})$/.exec(s))) {
        return { raw: s, kind: "y", year: +m[1], amount: (+m[2]) * 10 };
      }
      return null;
    }

    /* A balance in tenths, written the way the purse
     * is spoken on every surface: one decimal, always
     * ("99.0", "2.3") — the game's EmberLedger.fmt,
     * mirrored. */
    function emberFmt(tenths) {
      const t = Math.trunc(Number(tenths) || 0);
      const a = Math.abs(t);
      return `${t < 0 ? "-" : ""}${Math.floor(a / 10)}.${a % 10}`;
    }

    /* The canonical order (§4): by day, then kind, then key.
     * Year anchors carry no day and stand first; game events
     * carry no day either and stand after the day's events,
     * by world then place; the raw string is the final key,
     * so every port emits byte-identical text from the same
     * set. */
    function emberSortKey(ev) {
      const dayKey = ev.kind === "y" ? -1
        : ev.kind === "v" ? 10000 + ev.world * 10000 + ev.place
        : ev.kind === "k" ? 200000000 + ev.world
        : ev.kind === "t" ? 300000000 + ev.world
        : ev.kind === "m" ? 400000000
        : ev.kind === "f" ? 500000000
        : ev.day;
      return [dayKey, ev.kind, ev.raw];
    }

    function sortEmberEvents(events) {
      return [...events].sort((a, b) => {
        const ka = emberSortKey(a), kb = emberSortKey(b);
        if (ka[0] !== kb[0]) return ka[0] - kb[0];
        if (ka[1] !== kb[1]) return ka[1] < kb[1] ? -1 : 1;
        return ka[2] < kb[2] ? -1 : ka[2] > kb[2] ? 1 : 0;
      });
    }

    /* Read a ledger section: valid events only, deduped on
     * identity, in canonical order. A malformed entry drops
     * like any junk in the record — but the seal still covers
     * the section as written, so tampering with a sealed
     * record is refused whole at the seal, long before any
     * balance is read from it here. */
    function parseEmbers(text) {
      const byRaw = new Map();
      if (typeof text === "string") {
        for (const part of text.split(",")) {
          const ev = parseEmberEvent(part);
          if (ev && !byRaw.has(ev.raw)) byRaw.set(ev.raw, ev);
        }
      }
      return sortEmberEvents([...byRaw.values()]).map((ev) => ev.raw);
    }

    function encodeEmbers(events) {
      return parseEmbers(Array.isArray(events) ? events.join(",") : "").join(",");
    }

    /* The computed balance. Year-fold (§4): when a year
     * anchor stands, day-keyed events are superseded on
     * read — still carried, never counted twice; the
     * anchor holds the year's net, spends included. Game
     * events are world-keyed, not day-keyed, and count
     * alongside the anchors. */
    /* The computed balance, in TENTHS. Year-fold: when
     * a year anchor stands, day-keyed events are
     * superseded on read — still carried, never counted
     * twice; the anchor holds the year's net, spends
     * included. Game events (v, k, t, m, f) are
     * world-keyed, not day-keyed, and count alongside
     * the anchors — the game's balance, mirrored. */
    function emberBalance(events) {
      const parsed = (Array.isArray(events) ? events : [])
        .map(parseEmberEvent).filter(Boolean);
      const anchored = parsed.some((ev) => ev.kind === "y");
      let total = 0;
      for (const ev of parsed) {
        if (anchored && ev.kind !== "y" && ev.kind !== "v" && ev.kind !== "k"
            && ev.kind !== "t" && ev.kind !== "m" && ev.kind !== "f") continue;
        total += ev.amount;
      }
      return total;
    }

    function unionEmbers(standing, incoming) {
      return parseEmbers([...(standing || []), ...(incoming || [])].join(","));
    }

    /* The earning derivation: the acts the record already
     * keeps, turned into the events they pay. Pure over its
     * inputs — the same kept acts derive the same events on
     * every surface, which is what makes the payment
     * once-only by construction. acts: {
     *   daysSeen: [patternDay…]        → w, +3, once per day
     *   closedDays: [patternDay…]      → c, +2, once per day
     *   practiceByDay: {day: sessions} → p slots a/b, +3
     *   gardenByDay: {day: acts}       → g slots a/b/c, +1
     * } Days are Pattern days 1–364, the days the record
     * itself counts: an intercalary day (Day Out of Time,
     * Deep Time) carries no Pattern day number and the
     * record keeps no witnessed day for it, so it mints no
     * event — whatever the record counts as a witnessed
     * day pays as one, and nothing else pays. */
    function emberEventsFromActs(acts) {
      const out = [];
      const a = acts || {};
      const seen = new Set();
      for (const d of Array.isArray(a.daysSeen) ? a.daysSeen : []) {
        if (Number.isInteger(d) && d >= 1 && d <= EMBER_DAY_MAX && !seen.has(d)) {
          seen.add(d);
          out.push(`w${d}`);
        }
      }
      const closed = new Set();
      for (const d of Array.isArray(a.closedDays) ? a.closedDays : []) {
        if (Number.isInteger(d) && d >= 1 && d <= EMBER_DAY_MAX && !closed.has(d)) {
          closed.add(d);
          out.push(`c${d}`);
        }
      }
      const slotsFor = (byDay, slots, prefix) => {
        for (const [dayText, count] of Object.entries(byDay || {})) {
          const day = Number(dayText);
          if (!Number.isInteger(day) || day < 1 || day > EMBER_DAY_MAX) continue;
          const n = Math.max(0, Math.min(slots.length, Math.floor(Number(count) || 0)));
          for (let i = 0; i < n; i++) out.push(`${prefix}${day}${slots[i]}`);
        }
      };
      slotsFor(a.practiceByDay, ["a", "b"], "p");
      slotsFor(a.gardenByDay, ["a", "b", "c"], "g");
      return parseEmbers(out.join(","));
    }

    /* The acts a Spark record itself keeps: the witnessed
     * days (daysSeen) and the closed days (the inhabitant's
     * care-act life lines, kind "close-day", ref
     * "pattern-day:<N>"). */
    function emberActsFromSparkRecord(record) {
      const closedDays = [];
      const lines = record && Array.isArray(record.lifeLines) ? record.lifeLines : [];
      for (const l of lines) {
        if (!l || l.line !== "care-act" || l.kind !== "close-day") continue;
        const m = /^pattern-day:(\d{1,3})$/.exec(String(l.ref || ""));
        if (m) closedDays.push(+m[1]);
      }
      return {
        daysSeen: record && Array.isArray(record.daysSeen) ? record.daysSeen : [],
        closedDays,
        practiceByDay: {},
        gardenByDay: {}
      };
    }

    /* Gather every act the ledger pays on, from the Spark
     * record and the Life Atlas: practice sessions (subtype
     * "practice-session") and the garden's Witness acts
     * (subtype "garden-witness" — the Pattern Garden's own
     * record-kept tending act; its header: "Tending is
     * witnessing"), counted per Pattern day. An Atlas record
     * with no Pattern day cannot be keyed, so it cannot be
     * paid — the ledger pays keyed acts only. */
    async function gatherEmberActs(rootObj, sparkRecord) {
      const acts = emberActsFromSparkRecord(sparkRecord);
      try {
        const repo = rootObj && rootObj.CodexLifeAtlasRepository;
        if (!repo || typeof repo.query !== "function") return acts;
        const count = async (subtype, target) => {
          const rows = await repo.query({ subtype });
          for (const s of Array.isArray(rows) ? rows : []) {
            const day = s && s.temporal && s.temporal.patternDay;
            if (Number.isInteger(day) && day >= 1 && day <= EMBER_DAY_MAX) {
              target[day] = (target[day] || 0) + 1;
            }
          }
        };
        await count("practice-session", acts.practiceByDay);
        await count("garden-witness", acts.gardenByDay);
      } catch { /* the record's own acts still stand */ }
      return acts;
    }

    /* ----------------------- the cradles -------------------
     * Draw-for-draw ports of the game's CompanionGen —
     * the ONLY cradles, here as everywhere: a friend is
     * born of the keeper's seed and the place they met,
     * by a private stream that can never collide with
     * the Spark's own or a sibling's. The roster entry
     * carries no identity; every surface re-grows the
     * same friend through these draws. The fixtures in
     * the suites pin the ports against the Java cradle
     * itself. */
    const TEAM_MIDDLES = ["a", "e", "i", "o"];
    const EMBER_OPENERS = ["Kes", "Ash", "Em", "Tal", "Rin", "Vel", "Cor", "Sef", "Ond", "Mir"];
    const EMBER_CLOSERS = ["a", "ek", "or", "ith", "an", "el", "is", "um"];
    const EMBER_FORMS = ["coal", "teardrop", "shard", "orb"];
    const EMBER_TEMPERAMENTS = ["bold", "gentle", "patient", "bright", "steady", "quick"];
    const KEEPER_OPENERS = ["Tor", "Bran", "Ost", "Karg", "Rud", "Fen", "Grom", "Hal", "Sed", "Alm"];
    const KEEPER_CLOSERS = ["ak", "orn", "ek", "ath", "um", "or", "is", "an"];
    const KEEPER_FORMS = ["boulder", "pillar", "arch", "cairn"];
    const KEEPER_TEMPERAMENTS = ["steady", "patient", "slow", "sure", "gentle", "vast"];
    const TEAM_RADII = [30, 34, 38];
    const EMBER_WORLD = 24;   /* 0-based: world 25, The Ember Kept */
    const KEEPER_WORLD = 41;  /* 0-based: world 42, The Shoulder */

    function cradleName(rand, openers, closers) {
      let name = openers[Math.floor(rand() * openers.length)];
      if (rand() < 0.45) name += TEAM_MIDDLES[Math.floor(rand() * TEAM_MIDDLES.length)];
      return name + closers[Math.floor(rand() * closers.length)];
    }

    function cradleVoice(rand, rateBase, rateSpan, paceBase, paceSpan) {
      const ratePct = rateBase + Math.floor(rand() * rateSpan);
      const pacePct = paceBase + Math.floor(rand() * paceSpan);
      const warmth = Math.floor(rand() * 101);
      const steps = [2 + Math.floor(rand() * 6)];
      for (let i = 1; i < 4; i++) {
        const move = Math.floor(rand() * 6) - 2;
        steps.push(Math.max(0, Math.min(LADDER_STEPS - 1, steps[i - 1] + move)));
      }
      return { ratePct, pacePct, warmth, callSteps: steps };
    }

    function deriveMate(seed, entry) {
      if (seed == null || !entry) return null;
      const worldIndex = entry.world - 1;
      if (entry.role === "ember") {
        const rand = mulberry32(hashString("ember-companion:" + seed + ":" + worldIndex));
        const name = cradleName(rand, EMBER_OPENERS, EMBER_CLOSERS);
        const form = EMBER_FORMS[Math.floor(rand() * EMBER_FORMS.length)];
        const hue = 16 + rand() * 34;
        const accentHue = hue + 24 + rand() * 30;
        const bodyHsl = [Math.round(hue), Math.round(68 + rand() * 16), Math.round(50 + rand() * 12)];
        const glowHsl = [Math.round(hue), 88, Math.round(66 + rand() * 10)];
        const accentHsl = [Math.round(accentHue), 74, Math.round(60 + rand() * 10)];
        const temperament = EMBER_TEMPERAMENTS[Math.floor(rand() * EMBER_TEMPERAMENTS.length)];
        const voice = cradleVoice(rand, 88, 27, 85, 36);
        const touchRadius = TEAM_RADII[Math.floor(rand() * TEAM_RADII.length)];
        const trailScale = Math.round((0.8 + rand() * 0.4) * 100) / 100;
        return { name, form, bodyHsl, glowHsl, accentHsl, temperament, voice, touchRadius, trailScale };
      }
      if (entry.role === "keeper") {
        const rand = mulberry32(hashString("keeper-companion:" + seed + ":" + worldIndex));
        const name = cradleName(rand, KEEPER_OPENERS, KEEPER_CLOSERS);
        const form = KEEPER_FORMS[Math.floor(rand() * KEEPER_FORMS.length)];
        const hue = 20 + rand() * 20;
        const accentHue = 80 + rand() * 40;
        const bodyHsl = [Math.round(hue), Math.round(24 + rand() * 16), Math.round(36 + rand() * 14)];
        const glowHsl = [Math.round(36 + rand() * 12), 85, Math.round(60 + rand() * 10)];
        const accentHsl = [Math.round(accentHue), Math.round(34 + rand() * 20), Math.round(44 + rand() * 12)];
        const temperament = KEEPER_TEMPERAMENTS[Math.floor(rand() * KEEPER_TEMPERAMENTS.length)];
        const voice = cradleVoice(rand, 76, 16, 78, 22);
        const touchRadius = TEAM_RADII[Math.floor(rand() * TEAM_RADII.length)];
        const trailScale = Math.round((0.8 + rand() * 0.4) * 100) / 100;
        return { name, form, bodyHsl, glowHsl, accentHsl, temperament, voice, touchRadius, trailScale };
      }
      return null;
    }

    /* A friend's standing title and joining place, for
     * plain words — the same tables the game speaks. */
    function mateTitle(role) {
      if (role === "ember") return "the Ember";
      if (role === "keeper") return "the Hearth-Keeper";
      return role;
    }

    function matePlace(role, world) {
      if (role === "ember" && world === EMBER_WORLD + 1) return "The Ember Kept";
      if (role === "keeper" && world === KEEPER_WORLD + 1) return "The Shoulder";
      return null;
    }

    /* One crew line, in plain words: the friend's
     * re-grown name where the seed speaks it, its title,
     * and where it was won — earned by waking, as every
     * friend is. The same line on every surface. */
    function crewLine(entry, seed) {
      const c = deriveMate(seed, entry);
      const place = matePlace(entry.role, entry.world);
      const won = place != null
        ? "won at " + place + " (world " + entry.world + ")"
        : "won at world " + entry.world;
      if (c != null) {
        return c.name + " — " + mateTitle(entry.role) + " · " + won + ", earned by waking";
      }
      return "A friend of the road · " + entry.role + ", " + won + ", earned by waking";
    }

    /* ------------------- parse and compose ------------------ */

    /* Cut the sections this build does not know out of the
     * working string, keeping them verbatim (mark and all),
     * in the order they stood. A '#' begins a section; a
     * stray '#' with no mark is junk and drops like any junk. */
    function extractUnknown(record, preserved) {
      if (record == null) return null;
      const text = String(record);
      let out = "";
      let i = 0;
      while (i < text.length) {
        const hash = text.indexOf("#", i);
        if (hash < 0) { out += text.slice(i); break; }
        out += text.slice(i, hash);
        const known = MARKS.some((m) => text.startsWith(m, hash));
        const next = text.indexOf("#", hash + 1) < 0 ? text.length : text.indexOf("#", hash + 1);
        if (known) {
          out += text.slice(hash, next);
        } else {
          let colon = -1;
          for (let k = hash + 1; k < Math.min(text.length, hash + 10); k++) {
            const ch = text[k];
            if (ch === ":") { colon = k; break; }
            if (!/[A-Za-z]/.test(ch)) break;
          }
          if (colon > hash + 1) preserved.push(text.slice(hash, next));
        }
        i = next;
      }
      return out;
    }

    function canonicalCode(passportText, core) {
      if (!core || typeof core.parsePassportCode !== "function" ||
          typeof core.passportCodeFor !== "function") return null;
      const parsed = core.parsePassportCode(passportText);
      if (!parsed) return null;
      return core.passportCodeFor({ seed: parsed.seed, name: parsed.name || "" });
    }

    /* Read a carried record back. Each part may be absent or
     * damaged independently of the others; a passport that
     * does not verify is refused whole (passportCode null)
     * and every other section still reads. */
    function parse(text, core) {
      const preserved = [];
      const work = extractUnknown(text == null ? null : String(text), preserved);
      const sec = new Array(MARKS.length).fill(null);
      let passportPart = null;
      if (work != null) {
        const at = MARKS.map((m) => work.indexOf(m));
        let first = work.length;
        for (const a of at) if (a >= 0) first = Math.min(first, a);
        passportPart = work.slice(0, first);
        for (let i = 0; i < MARKS.length; i++) {
          if (at[i] < 0) continue;
          let end = work.length;
          for (let j = 0; j < MARKS.length; j++) {
            if (at[j] > at[i]) end = Math.min(end, at[j]);
          }
          sec[i] = work.slice(at[i] + MARKS[i].length, end);
        }
      }
      const voiceProfile = sec[5] == null ? null : voiceParse(sec[5]);
      const goodsRead = parseGoods(sec[1] || "");
      const rec = {
        passportCode: passportPart && passportPart.trim()
          ? canonicalCode(passportPart, core) : null,
        wardrobe: parseWardrobe(sec[0] || ""),
        goods: goodsRead.goods,
        unknownGoods: goodsRead.unknownGoods,
        dress: parseDress(sec[2] || ""),
        cards: parseCards(sec[3] || ""),
        honours: parseHonours(sec[4] || ""),
        team: parseTeam(sec[8] || ""),
        embers: parseEmbers(sec[9] || ""),
        voice: voiceProfile ? voiceEncode(voiceProfile) : null,
        voiceProfile,
        versionMark: sec[6] == null || !sec[6].trim() ? null : sec[6].trim(),
        preserved,
        seal: sec[7] == null ? null : sec[7],
        sealState: "legacy"
      };
      /* The seal's verdict, computed over the canonical base
       * text: a seal that stands and matches is "verified";
       * a seal that stands and does not — malformed,
       * duplicated into its own segment, or simply not the
       * digest of what stands here — is "damaged"; no seal
       * at all is "legacy", the record before the seal's day. */
      if (rec.seal != null) {
        rec.sealState = /^[0-9a-f]{64}$/.test(rec.seal) &&
            sha256Hex(baseText(rec, core)) === rec.seal
          ? "verified" : "damaged";
      }
      /* The stored-body reading, beside the canonical one:
       * true when the seal stands over the record exactly
       * as it was handed in. A "damaged" verdict with this
       * standing true is a foreign shape, not damage (see
       * sealStandsOverStoredBody). */
      rec.sealOverStored = rec.seal != null &&
        sealStandsOverStoredBody(typeof text === "string" ? text : "");
      return rec;
    }

    /* The record composed in three parts: the passport,
     * the body (every known section, the version mark last)
     * and the tail (the preserved unknown sections). The
     * seal stands between the passport and the body, at the
     * head of the record. */
    function composeParts(rec, core) {
      if (!rec) return { passport: "", body: "", tail: "" };
      const code = rec.passportCode
        ? (core ? canonicalCode(rec.passportCode, core) : rec.passportCode) : null;
      const w = encodeWardrobe(rec.wardrobe);
      const g = encodeGoods(rec.goods, rec.unknownGoods);
      const dr = encodeDress(rec.dress);
      const cd = encodeCards(rec.cards);
      const hn = encodeHonours(rec.honours);
      const eb = encodeEmbers(rec.embers);
      const tm = encodeTeam(rec.team);
      const vp = rec.voice ? voiceParse(rec.voice) : null;
      const vc = vp ? voiceEncode(vp) : "";
      const v2 = Boolean(cd || hn || tm || vc || eb || rec.versionMark);
      let body = "";
      if (w) body += "#W:" + w;
      if (g) body += "#G:" + g;
      if (dr) body += "#D:" + dr;
      if (cd) body += "#C:" + cd;
      if (hn) body += "#H:" + hn;
      if (eb) body += "#E:" + eb;
      if (tm) body += "#T:" + tm;
      if (vc) body += "#V:" + vc;
      if (v2) body += "#R:" + (rec.versionMark || RECORD_VERSION);
      const tail = Array.isArray(rec.preserved) ? rec.preserved.join("") : "";
      return { passport: code || "", body, tail };
    }

    /* The canonical base text the seal covers: the whole
     * record composed with no seal section. */
    function baseText(rec, core) {
      const parts = composeParts(rec, core);
      return parts.passport + parts.body + parts.tail;
    }

    /* Compose the Whole Record: every section, in canonical
     * order. The version mark stands when any v2 section
     * (cards, honours, voice) holds something, or when a mark
     * is handed in. A passport that does not verify is left
     * out whole — the record never carries a doubtful Spark.
     * A seal that stands on the record is reproduced
     * verbatim: compose never mints a seal and never repairs
     * one, so a sealed record round-trips byte-identically,
     * seal included, and a damaged seal is never laundered
     * into a fresh one by a mere read-and-rewrite. Seals are
     * minted only at the write doors — withSeal, below. */
    function compose(rec, core) {
      if (!rec) return "";
      const parts = composeParts(rec, core);
      const seal = typeof rec.seal === "string" && rec.seal
        ? "#S:" + rec.seal : "";
      return parts.passport + seal + parts.body + parts.tail;
    }

    /* A write door: this record with its seal computed (or
     * recomputed) over its canonical base text. An empty
     * record carries no seal. */
    function withSeal(rec, core) {
      if (!rec) return rec;
      const base = baseText(rec, core);
      if (!base) return { ...rec, seal: null, sealState: "legacy" };
      return { ...rec, seal: sha256Hex(base), sealState: "verified" };
    }

    /* Does the seal carried in this exact text stand over
     * the text exactly as stored — the stored body, with the
     * seal lifted out, hashing to the seal itself? This is
     * the distinction the canonical cure (Dec 18, 2026)
     * stands on: a record whose seal fails over THIS
     * surface's canonical recompose but stands over its own
     * stored body is not damaged — it is whole, written in
     * another surface's order (a foreign shape), and a write
     * door that unions it re-composes it canonically, which
     * is the heal. A record whose seal stands over neither
     * is damaged, and is refused whole everywhere. */
    function sealStandsOverStoredBody(text) {
      if (typeof text !== "string") return false;
      const work = text.trim();
      const at = work.indexOf("#S:");
      if (at < 0) return false;
      const seal = work.slice(at + 3, at + 67);
      if (!/^[0-9a-f]{64}$/i.test(seal)) return false;
      const body = work.slice(0, at) + work.slice(at + 67);
      return sha256Hex(body) === seal.toLowerCase();
    }

    /* ------------------------ the merge --------------------- */

    /* The Link's merge: what the incoming record brings is
     * ADDED to what stands here — nothing standing is ever
     * taken away. Goods and cards keep the honester origin;
     * the incoming voice stands when it carries one; unknown
     * sections from either side survive.
     *
     * The single-valued sections (the wardrobe, the
     * dressing) fill only empty slots — and since Dec 21,
     * 2026 (Aaron's cure, struck from the figure-change
     * forensic), a slot the two sides fill DIFFERENTLY no
     * longer drops the incoming item: the standing item
     * keeps the slot, worn, and the displaced item steps
     * down into the carried goods with its origin kept, so
     * the union is additions-only on EVERY section. The
     * displaced item's origin is the honester origin either
     * side's goods record for it; an item no goods section
     * names stands as earned — the game's wardrobe is
     * earned by waking, and anything a shop settled already
     * stands in the goods as purchased, so a wardrobe or
     * dressing item with no recorded origin arrived by an
     * earning. A catalogue good steps onto the known shelf;
     * any other item steps onto the stranger shelf, which
     * carries it whole. */
    function mergedWith(standing, incoming, core) {
      if (!incoming) return standing;
      if (!standing) return incoming;
      const goods = { ...standing.goods };
      for (const [id, origin] of Object.entries(incoming.goods || {})) {
        if (!(id in goods) || originRank(origin) > originRank(goods[id])) goods[id] = origin;
      }
      const unknownGoods = { ...(standing.unknownGoods || {}) };
      for (const [id, origin] of Object.entries(incoming.unknownGoods || {})) {
        if (GOOD_CHANNEL.has(id)) {
          if (!(id in goods) || originRank(origin) > originRank(goods[id])) goods[id] = origin;
        } else if (!(id in unknownGoods) || originRank(origin) > originRank(unknownGoods[id])) {
          unknownGoods[id] = origin;
        }
      }
      const originFor = (id) => {
        const held = [
          incoming.goods && incoming.goods[id],
          incoming.unknownGoods && incoming.unknownGoods[id],
          standing.goods && standing.goods[id],
          standing.unknownGoods && standing.unknownGoods[id]
        ];
        let best = null;
        for (const o of held) {
          if (isOrigin(o) && (best === null || originRank(o) > originRank(best))) best = o;
        }
        return best || "earned";
      };
      const carryDisplaced = (id) => {
        const origin = originFor(id);
        if (GOOD_CHANNEL.has(id)) {
          if (!(id in goods) || originRank(origin) > originRank(goods[id])) goods[id] = origin;
        } else if (!(id in unknownGoods) || originRank(origin) > originRank(unknownGoods[id])) {
          unknownGoods[id] = origin;
        }
      };
      const wardrobe = { ...standing.wardrobe };
      for (const [slot, id] of Object.entries(incoming.wardrobe || {})) {
        if (!(slot in wardrobe)) wardrobe[slot] = id;
        else if (wardrobe[slot] !== id) carryDisplaced(id);
      }
      const dress = { ...standing.dress };
      for (const [ch, id] of Object.entries(incoming.dress || {})) {
        if (!(ch in dress)) dress[ch] = id;
        else if (dress[ch] !== id) carryDisplaced(id);
      }
      const cards = { ...standing.cards };
      for (const [id, origin] of Object.entries(incoming.cards || {})) {
        if (!(id in cards) || originRank(origin) > originRank(cards[id])) cards[id] = origin;
      }
      const honours = HONOURS.filter(
        (h) => (standing.honours || []).includes(h) || (incoming.honours || []).includes(h));
      /* The crew unions like the rest — additions only:
       * a friend standing on either side stands in the
       * result, and a roster never shrinks in a merge. */
      const team = unionTeam(standing.team, incoming.team);
      /* The purse unions on event identity — set union,
       * additions only: the same act arriving from two
       * surfaces is one event, paid once, and a spend
       * standing on either side stands in the result. */
      const embers = unionEmbers(standing.embers, incoming.embers);
      const preserved = [...(standing.preserved || [])];
      for (const p of incoming.preserved || []) {
        if (!preserved.includes(p)) preserved.push(p);
      }
      /* A merge is a write: the merged whole is sealed over
       * its result, whatever either side carried before. */
      return withSeal({
        passportCode: incoming.passportCode || standing.passportCode,
        wardrobe, goods, unknownGoods, dress, cards, honours, team, embers,
        voice: incoming.voice || standing.voice,
        voiceProfile: (incoming.voice ? voiceParse(incoming.voice) : null) ||
          standing.voiceProfile || null,
        versionMark: standing.versionMark || incoming.versionMark,
        preserved,
        seal: null,
        sealState: "legacy"
      }, core);
    }

    /* The merge, reckoned in the open (the report cure,
     * Dec 21, 2026): what a union of these two records
     * holds from each side, named by ITEM ID on every
     * section — the wardrobe and the dressing by the items
     * they hold, never by their slot keys, so a change of
     * dress can never again reckon as nothing. `contested`
     * names each single-valued slot the two sides filled
     * differently: the standing item kept (it stays worn),
     * and the incoming item carried (it steps down into
     * the goods — see mergedWith). `originRaised` names the
     * goods and cards the two sides held under different
     * origins, where the honester one stands. */
    function mergeReport(standing, incoming) {
      const carriedIdsOf = (rec) => {
        const out = new Set();
        if (!rec) return out;
        for (const id of Object.keys(rec.goods || {})) out.add(id);
        for (const id of Object.keys(rec.unknownGoods || {})) out.add(id);
        for (const id of Object.keys(rec.cards || {})) out.add(id);
        for (const h of rec.honours || []) out.add(h);
        for (const id of Object.values(rec.wardrobe || {})) out.add(id);
        for (const id of Object.values(rec.dress || {})) out.add(id);
        for (const e of rec.embers || []) out.add(e);
        return out;
      };
      const sIds = carriedIdsOf(standing);
      const iIds = carriedIdsOf(incoming);
      const contested = [];
      for (const [section, order] of [["wardrobe", SLOTS], ["dress", CHANNELS]]) {
        const sm = (standing && standing[section]) || {};
        const im = (incoming && incoming[section]) || {};
        for (const slot of order) {
          if (sm[slot] && im[slot] && sm[slot] !== im[slot]) {
            contested.push({ section, slot, kept: sm[slot], carried: im[slot] });
          }
        }
      }
      const originRaised = [];
      const raisedIn = (sMap, iMap) => {
        for (const id of Object.keys(sMap || {})) {
          if (iMap && id in iMap && sMap[id] !== iMap[id]) originRaised.push(id);
        }
      };
      raisedIn(
        { ...((standing && standing.goods) || {}), ...((standing && standing.unknownGoods) || {}) },
        { ...((incoming && incoming.goods) || {}), ...((incoming && incoming.unknownGoods) || {}) });
      raisedIn(standing && standing.cards, incoming && incoming.cards);
      return {
        fromStanding: [...sIds].filter((id) => !iIds.has(id)).sort(),
        fromIncoming: [...iIds].filter((id) => !sIds.has(id)).sort(),
        contested,
        originRaised: [...new Set(originRaised)].sort()
      };
    }

    /* ---------------------- plain words --------------------- */

    function passportOf(rec, core) {
      if (!rec || !rec.passportCode || !core ||
          typeof core.parsePassportCode !== "function") return null;
      return core.parsePassportCode(rec.passportCode);
    }

    /* The Link's permission line — what a code holds, said
     * plainly BEFORE anything joins, in the game's own words. */
    function linkSummary(rec, core) {
      const parts = [];
      const cardCount = Object.keys(rec.cards || {}).length;
      const goodCount = Object.keys(rec.goods || {}).length +
        Object.keys(rec.unknownGoods || {}).length;
      if (cardCount) parts.push(cardCount === 1 ? "1 card" : `${cardCount} cards`);
      if (goodCount) parts.push(goodCount === 1 ? "1 thing carried" : `${goodCount} things carried`);
      if ((rec.honours || []).length) {
        parts.push(rec.honours.length === 1 ? "1 honour" : `${rec.honours.length} honours`);
      }
      if ((rec.team || []).length) {
        parts.push(rec.team.length === 1 ? "1 friend aboard" : `${rec.team.length} friends aboard`);
      }
      if ((rec.embers || []).length) {
        const bal = emberBalance(rec.embers);
        parts.push(bal < 0 ? "a purse in debt" : `${emberFmt(bal)} Ember${bal === 10 ? "" : "s"} in its purse`);
      }
      if (Object.keys(rec.wardrobe || {}).length) parts.push("its wardrobe");
      if (rec.voice) parts.push("its own voice");
      const joined = parts.join(", ");
      const parsed = passportOf(rec, core);
      if (parsed) {
        const name = parsed.name || (parsed.companion && parsed.companion.name) || "Spark";
        const kind = parsed.companion && parsed.companion.kindName
          ? parsed.companion.kindName : "";
        return `This code carries ${name}, ${kind}: ` +
          (parts.length ? joined + "." : "the Spark alone.");
      }
      if (!parts.length) return "This code carries nothing this page can read.";
      return `This code carries ${joined} — no Spark travels with it; ` +
        "the Spark here keeps its home.";
    }

    /* "What my Spark carries", in plain words — the view's
     * list and the proof's list are this one list. */
    function carriesLines(rec, core) {
      const out = [];
      const parsed = passportOf(rec, core);
      if (parsed) {
        const name = parsed.name || (parsed.companion && parsed.companion.name) || "Spark";
        const c = parsed.companion || {};
        out.push(`${name} — ${c.kindName || ""} · ${c.temperament || ""}`);
      } else {
        out.push("No Spark's passport stands in this record");
      }
      const cardIds = Object.keys(rec.cards || {});
      if (cardIds.length) {
        out.push("CARDS");
        cardIds.forEach((id, i) => {
          out.push(i === 0 ? `The First Card — ${rec.cards[id]}` : `Card · ${id} — ${rec.cards[id]}`);
        });
      }
      const goodIds = Object.keys(rec.goods || {});
      const strangerIds = Object.keys(rec.unknownGoods || {});
      if (goodIds.length || strangerIds.length) {
        out.push("THINGS CARRIED");
        for (const id of goodIds) {
          out.push(`${GOOD_NAME.get(id) || id} — ${rec.goods[id]}`);
        }
        /* The strangers are carried too, and the list says
         * so — a wardrobe piece standing on the stranger
         * shelf speaks by its wardrobe name. */
        for (const id of strangerIds) {
          out.push(`${GOOD_NAME.get(id) || WARDROBE_NAME.get(id) || id} — ${rec.unknownGoods[id]}`);
        }
      }
      if ((rec.honours || []).length) {
        out.push("HONOURS");
        for (const h of rec.honours) out.push(`${WARDROBE_NAME.get(h) || h} — earned by waking`);
      }
      if ((rec.team || []).length) {
        out.push("THE CREW");
        for (const m of rec.team) out.push(crewLine(m, parsed ? parsed.seed : null));
      }
      if ((rec.embers || []).length) {
        out.push("EMBERS");
        const balance = emberBalance(rec.embers);
        out.push(balance < 0
          ? `The purse stands ${emberFmt(-balance)} Ember${balance === -10 ? "" : "s"} in debt — ` +
            "goods already delivered are never taken back; new Ember spends wait until earnings refill the purse"
          : `${emberFmt(balance)} Ember${balance === 10 ? "" : "s"} in the purse — earned by living the days, never bought`);
      }
      const slots = SLOTS.filter((s) => rec.wardrobe && rec.wardrobe[s]);
      if (slots.length) {
        out.push("WARDROBE, WORN");
        for (const slot of slots) {
          out.push(`${slot} · ${WARDROBE_NAME.get(rec.wardrobe[slot]) || rec.wardrobe[slot]}`);
        }
      }
      out.push("VOICE");
      const vp = rec.voiceProfile || (rec.voice ? voiceParse(rec.voice) : null);
      if (vp) {
        out.push(`Its own voice — ${voiceDescribe(vp)}, born of its seed`);
      } else if (parsed) {
        const born = voiceForSeed(parsed.seed, core);
        out.push(`Its own voice — ${born ? voiceDescribe(born) : "born of its seed"}, born of its seed`);
      } else {
        out.push("Its own voice, born of its seed");
      }
      return out;
    }

    /* ---------------- the site's own sources ---------------- */

    /* The goods shelf (sof.spark.goods.v1): an array of
     * entries in the stall checkout's lineage shape
     * ({ itemId, obtained, … }), or { goods: [...] } /
     * { owned: [...] }. The origin word is the entry's own
     * "obtained" when it is one of the record's words. */
    function goodsFromShelf(shelfRaw) {
      let parsed = null;
      try { parsed = shelfRaw ? JSON.parse(shelfRaw) : null; } catch { parsed = null; }
      const list = Array.isArray(parsed) ? parsed
        : (parsed && (parsed.goods || parsed.owned)) || [];
      const out = {};
      for (const entry of Array.isArray(list) ? list : []) {
        if (!entry || typeof entry !== "object") continue;
        const id = entry.itemId || entry.id;
        const origin = entry.obtained || entry.origin || "purchased";
        if (GOOD_CHANNEL.has(id) && isOrigin(origin) && !(id in out)) out[id] = origin;
      }
      const ordered = {};
      for (const [id] of GOODS) if (id in out) ordered[id] = out[id];
      return ordered;
    }

    /* The album's held cards, in the album's own order, the
     * First Card first when the album's pinned seed is this
     * Spark's seed (the meeting is the album's to pin; the
     * record only carries what the album holds). Album cards
     * are found by doing — their origin word is "earned". */
    function cardsFromAlbum(albumData, recordSeed) {
      const out = {};
      if (!albumData || typeof albumData !== "object") return out;
      if (albumData.firstSeedPinned && albumData.firstSeedPinned === recordSeed) {
        out["first-card"] = "earned";
      }
      const copies = albumData.copies || {};
      const byDesign = albumData.byDesign || {};
      for (const designId of Object.keys(byDesign)) {
        const copy = copies[byDesign[designId]];
        if (copy && copy.state === "held" && isCardId(designId) && !(designId in out)) {
          out[designId] = "earned";
        }
      }
      return out;
    }

    /* Assemble the site's Whole Record from its own sources:
     * the Spark record (identity), the goods shelf, the album,
     * and the seed-born voice. Pure over its inputs, so the
     * proof and the page read the same assembly. */
    function assembleSiteRecord({ core, sparkRecord, shelfRaw, albumData }) {
      if (!core || !sparkRecord || !core.parseSeed ||
          !core.parseSeed(sparkRecord.seed)) return null;
      const passportCode = typeof core.passportCodeFor === "function"
        ? core.passportCodeFor(sparkRecord) : null;
      if (!passportCode) return null;
      const profile = voiceForSeed(sparkRecord.seed, core);
      return {
        passportCode,
        wardrobe: {},
        goods: goodsFromShelf(shelfRaw),
        dress: {},
        cards: cardsFromAlbum(albumData, sparkRecord.seed),
        honours: [],
        team: [],
        embers: [],
        voice: profile ? voiceEncode(profile) : null,
        voiceProfile: profile,
        versionMark: RECORD_VERSION,
        preserved: [],
        seal: null,
        sealState: "legacy"
      };
    }

    /* -------------------- storage roads --------------------- */

    function readStored(storage) {
      try {
        const raw = storage && storage.getItem(RECORD_KEY);
        return raw ? String(raw) : null;
      } catch { return null; }
    }

    function writeStored(storage, text) {
      try {
        if (storage && text) storage.setItem(RECORD_KEY, text);
      } catch { /* the record rests */ }
    }

    function readSparkRecord(storage, core) {
      try {
        const raw = storage && core && storage.getItem(core.STORAGE_KEY);
        if (!raw) return null;
        const record = JSON.parse(raw);
        return record && core.parseSeed(record.seed) ? record : null;
      } catch { return null; }
    }

    function readAlbumData(storage, core, sparkRecord) {
      try {
        if (!root || !root.CodexCards || typeof root.CodexCards.createStore !== "function") {
          return null;
        }
        const key = typeof root.CodexCards.keeperKeyForSeed === "function"
          ? root.CodexCards.keeperKeyForSeed(sparkRecord.seed)
          : null;
        if (!key) return null;
        return root.CodexCards.createStore(storage, key).load();
      } catch { return null; }
    }

    /* Refresh the stored Whole Record from the site's own
     * sources, merged additions-only with what already stands
     * (so a section only a travelled record carries — the
     * wardrobe, the honours, a card the album cannot name —
     * is never dropped by a refresh). Returns the record. */
    function refreshStored(storage, core) {
      const sparkRecord = readSparkRecord(storage, core);
      if (!sparkRecord) return null;
      let shelfRaw = null;
      try { shelfRaw = storage.getItem(GOODS_SHELF_KEY); } catch { shelfRaw = null; }
      const assembled = assembleSiteRecord({
        core, sparkRecord, shelfRaw,
        albumData: readAlbumData(storage, core, sparkRecord)
      });
      if (!assembled) return null;
      const standingText = readStored(storage);
      const standing = standingText ? parse(standingText, core) : null;
      const merged = standing && standing.passportCode === assembled.passportCode
        ? mergedWith(standing, assembled, core) : assembled;
      /* A refresh is a write: what is stored stands sealed,
       * so a legacy record gains its seal here. */
      const sealed = withSeal(merged, core);
      writeStored(storage, compose(sealed, core));
      return sealed;
    }

    /* ---------------- the Ember purse, storage side ---------
     * The stall's key (sof.spark.embers.v1) is superseded as
     * the truth and kept as a mirror (§4): the ledger in the
     * Whole Record is the truth, and these doors compute the
     * balance from it and mirror {balance} into the key the
     * stall already reads. A damaged sealed record is
     * refused whole here too — no balance is read from it,
     * no mirror is refreshed from it, nothing is written. */

    /* The mirror also carries the checkpoint (Sphere
     * Evolution Programme, Stage 2, fail-proofing P1-8): the
     * count of ledger lines the balance stands on, written
     * here — by the ledger's own writer, at banking time —
     * and nowhere else. A reader trusts the mirrored balance
     * only when the ledger's line count still matches it;
     * otherwise the reader counts from the start. The mirror
     * is not part of the record text and never travels. */
    /* The mirror is the stall's cache, and the stall
     * counts whole Embers — so the mirror is written in
     * whole Embers (the balance's whole part, toward
     * zero), while the ledger itself, the only truth,
     * counts tenths. Callers pass the tenths balance;
     * the conversion stands here and nowhere else. */
    function writeEmberMirror(storage, balance, lines) {
      try {
        if (!storage) return;
        const mirror = { balance: Math.trunc((Number(balance) || 0) / 10) };
        if (Number.isInteger(lines) && lines >= 0) mirror.lines = lines;
        storage.setItem(EMBERS_MIRROR_KEY, JSON.stringify(mirror));
      } catch { /* the record still carries the truth */ }
    }

    /* Recompute the balance from the stored record's ledger
     * and refresh the mirror. Returns { balance, debt } —
     * the balance in WHOLE Embers (the shop-facing reading:
     * the whole Embers a purse can spend, its tenths
     * standing in the ledger), debt read from the tenths
     * truth — or { refused: true } when the stored record's
     * seal is damaged, or null when no record stands. */
    function refreshEmberMirror(storage, core) {
      const text = readStored(storage);
      if (!text) return null;
      const rec = parse(text, core);
      if (rec.sealState === "damaged") return { refused: true };
      const balance = emberBalance(rec.embers);
      writeEmberMirror(storage, balance, (rec.embers || []).length);
      return { balance: Math.trunc(balance / 10), debt: balance < 0 };
    }

    /* The earning hook, storage side: union the events the
     * keeper's kept acts derive into the stored record's
     * ledger, reseal, write, and refresh the mirror. A
     * record that does not stand yet is first assembled
     * from the site's own sources (refreshStored); a Spark
     * with no record here earns nothing yet — the purse
     * lives in the record, nowhere else. */
    function syncEmberLedger(storage, core, acts) {
      let text = readStored(storage);
      let rec = text ? parse(text, core) : null;
      if (rec && rec.sealState === "damaged") return { refused: true };
      if (!rec) {
        rec = refreshStored(storage, core);
        if (!rec) return null;
        text = readStored(storage);
        rec = text ? parse(text, core) : rec;
        if (rec && rec.sealState === "damaged") return { refused: true };
      }
      const derived = emberEventsFromActs(acts);
      const before = (rec.embers || []).length;
      const merged = unionEmbers(rec.embers, derived);
      let standing = rec;
      if (merged.length !== before) {
        standing = withSeal({ ...rec, embers: merged }, core);
        writeStored(storage, compose(standing, core));
      }
      const balance = emberBalance(standing.embers);
      writeEmberMirror(storage, balance, (standing.embers || []).length);
      return { balance: Math.trunc(balance / 10), debt: balance < 0, added: merged.length - before };
    }

    /* The stall's settlement door: append ONE spend event
     * to the stored record's ledger and refresh the mirror.
     * Refusals, all before any write: no record stands
     * (no-record), the record's seal is damaged (damaged),
     * the purse stands in debt (debt), or the balance
     * cannot cover the spend (shortfall). Goods already
     * delivered are never taken back — a refusal here only
     * ever stops a NEW spend. The same day+tag+amount event
     * already standing counts as appended (a redelivered
     * settlement never spends twice). */
    function appendEmberSpend(storage, core, amount, opts) {
      const n = Math.floor(Number(amount) || 0);
      if (!(n >= 1)) return { ok: false, reason: "amount" };
      const o = opts || {};
      const day = Number.isInteger(o.day) && o.day >= 0 && o.day <= EMBER_DAY_MAX ? o.day : 0;
      const tag = typeof o.tag === "string" && /^[a-z0-9]{4,12}$/.test(o.tag) ? o.tag : null;
      if (!tag) return { ok: false, reason: "tag" };
      let text = readStored(storage);
      let rec = text ? parse(text, core) : null;
      if (rec && rec.sealState === "damaged") return { ok: false, reason: "damaged" };
      if (!rec) {
        rec = refreshStored(storage, core);
        if (!rec) return { ok: false, reason: "no-record" };
        text = readStored(storage);
        rec = text ? parse(text, core) : rec;
        if (rec && rec.sealState === "damaged") return { ok: false, reason: "damaged" };
      }
      const raw = `s${day}-${tag}:${n}`;
      // the spend is asked in whole Embers (the event's
      // own shape); the purse is counted in tenths —
      // the refusals read the tenths truth
      const balance = emberBalance(rec.embers);
      const whole = Math.trunc(balance / 10);
      if ((rec.embers || []).includes(raw)) {
        writeEmberMirror(storage, balance, (rec.embers || []).length);
        return { ok: true, balance: whole, already: true };
      }
      if (balance < 0) return { ok: false, reason: "debt", balance: whole };
      if (n * 10 > balance) return { ok: false, reason: "shortfall", balance: whole };
      const standing = withSeal(
        { ...rec, embers: unionEmbers(rec.embers, [raw]) }, core);
      writeStored(storage, compose(standing, core));
      const next = emberBalance(standing.embers);
      writeEmberMirror(storage, next, (standing.embers || []).length);
      return { ok: true, balance: Math.trunc(next / 10) };
    }

    /* The Link's receiving road, storage side: parse the
     * incoming code and say plainly what it carries. NOTHING
     * is written here — the keeper's "Yes, bring everything"
     * is the only door, and it calls applyIncoming. */
    function previewIncoming(storage, core, text) {
      const incoming = parse(text, core);
      const sealState = incoming.sealState || "legacy";
      /* The seal is verified BEFORE any restore is offered:
       * a damaged seal refuses the code whole, in the
       * passport-refusal family — nothing is offered,
       * nothing can be applied. A seal that fails over the
       * canonical recompose but stands over the copy exactly
       * as written is NOT damage (the canonical cure,
       * Dec 18, 2026): the copy is whole, written in another
       * surface's order, and it is offered — applying it
       * unions it in and writes it back in this surface's
       * canonical order, which is the heal. */
      if (sealState === "damaged" && !incoming.sealOverStored) {
        return {
          incoming, readable: false, sealState,
          summary: "This copy is damaged — nothing was brought in."
        };
      }
      const foreign = sealState === "damaged" && incoming.sealOverStored;
      const readable = incoming.passportCode ||
        Object.keys(incoming.goods).length || Object.keys(incoming.cards).length ||
        incoming.honours.length || (incoming.team || []).length ||
        (incoming.embers || []).length ||
        Object.keys(incoming.wardrobe).length ||
        incoming.voice || incoming.preserved.length;
      let summary = linkSummary(incoming, core);
      /* A legacy record is never refused — and is named
       * plainly for what it is: a record from before the
       * seal, which cannot be checked for damage. */
      if (sealState === "legacy") {
        summary += " This record predates the seal and cannot be checked for damage.";
      }
      if (foreign) {
        summary += " This copy is whole — its seal stands over it exactly as"
          + " written — but it was composed in another surface's order, so"
          + " bringing it in writes it back in this surface's order.";
      }
      return { incoming, readable: Boolean(readable), summary, sealState, foreign };
    }

    /* Apply a confirmed incoming record, additions only:
     * the stored Whole Record unions; goods also land on the
     * shelf (so the stall and the Hearth see them), and cards
     * the album can name are collected into the album (so the
     * album shows them) — a card the album cannot name is
     * still carried whole in the record. The Spark record
     * itself (identity, days, growth) is never touched here:
     * moving a different Spark in stays the passport door's
     * own deliberate act. */
    function applyIncoming(storage, core, incoming) {
      /* Defence in depth: even called directly, a record
       * whose seal does not check out is refused whole —
       * nothing is written, nothing joins the shelf or the
       * album, and what stands here stands untouched. A
       * foreign-shaped record (its seal stands over the
       * copy as written; see previewIncoming) is no
       * exception to apply — the union below is its heal:
       * what is written home is composed canonically. */
      if (incoming && incoming.sealState === "damaged"
          && !incoming.sealOverStored) {
        const standingText = readStored(storage);
        return standingText ? parse(standingText, core) : null;
      }
      const standingText = readStored(storage);
      const standing = standingText ? parse(standingText, core)
        : refreshStored(storage, core);
      const merged = standing ? mergedWith(standing, incoming, core) : incoming;
      /* What is written home stands sealed over the result. */
      const sealed = withSeal(merged, core);
      writeStored(storage, compose(sealed, core));
      try { storage.setItem(LINKED_KEY, "1"); } catch { /* a courtesy flag */ }
      mergeGoodsIntoShelf(storage, incoming.goods);
      mergeCardsIntoAlbum(storage, core, incoming.cards);
      return sealed;
    }

    function mergeGoodsIntoShelf(storage, goods) {
      const ids = Object.keys(goods || {});
      if (!ids.length) return;
      try {
        const raw = storage.getItem(GOODS_SHELF_KEY);
        let parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) {
          if (parsed && Array.isArray(parsed.goods)) parsed = parsed.goods;
          else if (parsed && Array.isArray(parsed.owned)) parsed = parsed.owned;
          else parsed = [];
        }
        const have = new Set(parsed.map((e) => e && (e.itemId || e.id)));
        for (const id of ids) {
          if (!have.has(id)) parsed.push({ itemId: id, obtained: goods[id], via: "the-link" });
        }
        storage.setItem(GOODS_SHELF_KEY, JSON.stringify(parsed));
      } catch { /* the record still carries them */ }
    }

    function mergeCardsIntoAlbum(storage, core, cards) {
      const ids = Object.keys(cards || {}).filter((id) => id !== "first-card");
      if (!ids.length) return;
      try {
        if (!root || !root.CodexCards || typeof root.CodexCards.createStore !== "function" ||
            typeof root.CodexCards.cardById !== "function") return;
        const sparkRecord = readSparkRecord(storage, core);
        if (!sparkRecord) return;
        const key = typeof root.CodexCards.keeperKeyForSeed === "function"
          ? root.CodexCards.keeperKeyForSeed(sparkRecord.seed) : null;
        if (!key) return;
        const store = root.CodexCards.createStore(storage, key);
        for (const id of ids) {
          if (root.CodexCards.cardById(id)) {
            store.collect(id, { via: "the-link" });
          }
        }
      } catch { /* the record still carries them */ }
    }

    function hasLinked(storage) {
      try { return Boolean(storage && storage.getItem(LINKED_KEY)); } catch { return false; }
    }

    return {
      VERSION,
      RECORD_KEY,
      LINKED_KEY,
      GOODS_SHELF_KEY,
      GOODS,
      SLOTS,
      CHANNELS,
      HONOURS,
      hashString,
      mulberry32,
      sha256Hex,
      baseText,
      withSeal,
      sealStandsOverStoredBody,
      voiceForSeed,
      voiceEncode,
      voiceParse,
      voiceDescribe,
      parse,
      compose,
      channelOf,
      withDress,
      mergedWith,
      mergeReport,
      linkSummary,
      carriesLines,
      parseTeam,
      encodeTeam,
      unionTeam,
      EMBERS_MIRROR_KEY,
      parseEmberEvent,
      emberFmt,
      parseEmbers,
      encodeEmbers,
      emberBalance,
      unionEmbers,
      emberEventsFromActs,
      emberActsFromSparkRecord,
      gatherEmberActs,
      refreshEmberMirror,
      syncEmberLedger,
      appendEmberSpend,
      deriveMate,
      crewLine,
      mateTitle,
      matePlace,
      goodsFromShelf,
      cardsFromAlbum,
      assembleSiteRecord,
      readStored,
      writeStored,
      refreshStored,
      previewIncoming,
      applyIncoming,
      hasLinked,
      firstCardId(rec) {
        const ids = Object.keys((rec && rec.cards) || {});
        return ids.length ? ids[0] : null;
      }
    };
  }
);
