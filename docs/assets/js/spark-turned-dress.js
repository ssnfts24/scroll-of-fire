/**
 * The Spark-Turned Dress — the site side (Aaron's direction,
 * Dec 19, 2026, 18:59 PST: "when they start connecting their
 * Spark to everything, it all changes differently by the Spark
 * connected"; design: your_files/spark-turned-dress-design-
 * 2026-12-19.md, derivation struck there and ported here
 * value for value).
 *
 * When a keeper's Spark stands on this device, the site's
 * Spark-bearing surfaces — the Spark's own presence, the
 * account and passport faces, the shop's Spark seat, the
 * school page where the keeper's Spark stands beside the
 * class — wear the turned dress: the Spark's seed-born
 * character leaning the wash, signing the rims and dividers
 * with its motif, and setting the tempo of the Spark layer's
 * standing motion. A visitor with no Spark seated meets the
 * plain family dress at full strength: this module stamps
 * nothing, sets nothing, and changes nothing.
 *
 * THE DERIVATION IS THE DESIGN'S, EXACTLY. The character is a
 * pure function of the Whole Record — the seed (SHA-256,
 * struck in memory only; the seed itself is never displayed,
 * logged, or stored by the dress), the name's derivation,
 * and the birth standing — recomputed at render and stored
 * nowhere new, so it travels exactly as the record travels
 * and can never drift from the Spark it describes:
 *   hue-turn   seed byte 0 → −5°…+5°, plus the birth lean
 *              (birth Moon − 7) × 0.3° — ≤ ±6.8°, on the wash
 *              hue only;
 *   motif      seed byte 1 → one of seven families (Rings,
 *              Rays, Steps, Weave, Leaves, Waves, Stars);
 *              the name's letters strike the variant (1–3);
 *   motion     seed bytes 2–3 → a phase (0–360°) and a pace
 *              (0.85×–1.15×) on the Spark layer's standing
 *              motion only.
 * A Spark born on the Day Out of Time carries no Moon: its
 * birth lean is 0 — the day belongs to no moon, so it leans
 * nothing (the site's own words for that day).
 *
 * EARNED ACCENTS, read from the record as it states them:
 * honours step the rim's enrichment (a second hairline, then
 * the motif inlaid on the header wash, then a doubled rim —
 * honours only; bought things never strike this line); the
 * First Card, when held, sets a small card-mark in the header
 * wash; a good the Spark WEARS (the record's dressing,
 * channel order, at most three) lends a mark to the divider.
 * Origins stay as the record states them — the dress reads
 * worn and earned, and never upgrades one into the other.
 * The voice profile is never an input: a Spark's sound is
 * not its look. Nothing from Sparkept: it stands outside
 * whole, sealed, in this one line.
 *
 * THE FENCE. The Spark channel never touches lightness and
 * never touches a text ground: it moves hue, motif, and
 * motion phase only — none of which carry contrast. The
 * leaned colours are the surfaces' own standing colours with
 * their hue rotated in HSL at identical saturation and
 * lightness. Measured on the built pages (the fence sweep in
 * tests/spark-turned-dress.test.js, over the surfaces' real
 * grounds and the whole character space): the design's worst
 * cases hold or better.
 *
 * READS ONLY. This module writes nothing anywhere: no record
 * write, no storage write, no seat change. A record whose
 * seal is damaged (and does not stand over its own stored
 * body) is refused whole, in the record module's own shape —
 * no accent is read from it. The earned accents are read
 * where the Whole Record module stands open (the account,
 * the shop, the school, the Spark's home); the permanent
 * character derives from the Spark's identity wherever the
 * companion core stands.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkTurnedDress = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-turned-dress/1.0.0";
    const MOTIFS = ["Rings", "Rays", "Steps", "Weave", "Leaves", "Waves", "Stars"];

    /* ------------------- the digest -----------------------
     * SHA-256, lowercase hex, over the text's UTF-8 bytes —
     * the same arithmetic the record module seals with,
     * carried here so the dress stands on any page the Spark
     * stands on, with or without the record module loaded.
     * Pinned against the standard vectors and Node's crypto
     * by test, and against the design's Python derivation by
     * the round-trip fixtures. */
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

    function utf8Bytes(text) {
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
      return bytes;
    }

    function sha256Bytes(text) {
      const bytes = utf8Bytes(text);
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
        .map((x) => x >>> 0)
        .flatMap((x) => [(x >>> 24) & 0xff, (x >>> 16) & 0xff, (x >>> 8) & 0xff, x & 0xff]);
    }

    function sha256Hex(text) {
      return sha256Bytes(text).map((b) => b.toString(16).padStart(2, "0")).join("");
    }

    /* ----------------- the derivation ---------------------
     * The design's character(), value for value: the same
     * operations in the same order over the same doubles, so
     * a seed strikes the identical vector here as in the
     * design's bench derivation (the round-trip fixtures pin
     * all four byte channels exhaustively). The vector's
     * numbers are rounded exactly as the design rounds them;
     * those rounded values are the character, everywhere. */
    function roundTo(x, places) {
      const f = 10 ** places;
      const r = Math.round(x * f) / f;
      return r === 0 ? 0 : r; // never a negative zero
    }

    function characterFor(input) {
      if (!input || typeof input.seed !== "string" || !input.seed) return null;
      const name = typeof input.name === "string" ? input.name : "";
      const moon = Number.isInteger(input.birthMoon) ? input.birthMoon : null;
      const d = sha256Bytes(input.seed);
      const u = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
      const hueTurn = roundTo((u[0] - 0.5) * 10.0, 2);        // −5…+5 degrees
      const birthLean = moon == null ? 0 : roundTo((moon - 7) * 0.3, 2); // −1.8…+1.8
      const motif = MOTIFS[Math.floor(u[1] * MOTIFS.length) % MOTIFS.length];
      let byteSum = 0;
      for (const b of utf8Bytes(name)) byteSum += b;
      const variant = (byteSum % 3) + 1;                      // the name strikes it
      const phaseDeg = Math.round(u[2] * 360);                // the motion phase
      const pace = roundTo(0.85 + u[3] * 0.30, 3);            // 0.85×…1.15×
      return {
        hueTurn, birthLean, turn: roundTo(hueTurn + birthLean, 2),
        motif, variant, phaseDeg, pace
      };
    }

    /* The character's canonical string — the round-trip's one
     * shape, struck identically by the design's derivation —
     * and its hash. Two surfaces holding the same record read
     * the same string and the same hash, or the Gate fails. */
    function canonicalVector(character) {
      if (!character) return "";
      const f2 = (n) => n.toFixed(2);
      return `std1:${f2(character.hueTurn)},${f2(character.birthLean)},` +
        `${character.motif},${character.variant},${character.phaseDeg},` +
        `${character.pace.toFixed(3)}`;
    }

    function characterHash(character) {
      const s = canonicalVector(character);
      return s ? sha256Hex(s) : "";
    }

    /* ------------------- the accents ----------------------
     * From a parsed Whole Record (the record module's own
     * parse), as the record states them. Honours step the
     * rim: 0 → the standing rim; 1–2 → a second hairline;
     * 3–4 → the motif inlaid on the header wash; 5+ → a
     * doubled rim. The First Card is the record's first card
     * (the record keeps it first). Worn goods are the
     * dressing's ids in canonical channel order, at most
     * three — the dressing is what the Spark wears; a good
     * merely carried lends nothing. */
    function accentsFor(rec) {
      const honours = rec && Array.isArray(rec.honours) ? rec.honours.length : 0;
      const honoursTier = honours === 0 ? 0 : honours <= 2 ? 1 : honours <= 4 ? 2 : 3;
      const cardIds = rec ? Object.keys(rec.cards || {}) : [];
      const dress = (rec && rec.dress) || {};
      const worn = [];
      for (const ch of ["carried", "worn", "trail", "wrap", "face", "theme", "sound"]) {
        if (dress[ch] && worn.length < 3) worn.push(dress[ch]);
      }
      return { honours, honoursTier, firstCard: cardIds.length > 0, worn };
    }

    /* --------------------- colours ------------------------
     * The fence in arithmetic: the lean rotates a colour's
     * hue in HSL and returns it at the identical saturation
     * and lightness — the channel cannot brighten, darken, or
     * re-ground anything, by construction. The contrast
     * helpers are the design bench's own (relative luminance,
     * WCAG ratio, alpha-over), carried for the fence sweep. */
    function rgbOf(hex) {
      const h = String(hex).replace("#", "");
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }

    function rgb2hsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l * 100];
      const d = mx - mn;
      const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h;
      if (mx === r) h = ((g - b) / d) % 6;
      else if (mx === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return [h * 60, s * 100, l * 100];
    }

    function hsl2rgb(h, s, l) {
      h = ((h % 360) + 360) % 360 / 60; s /= 100; l /= 100;
      const c = (1 - Math.abs(2 * l - 1)) * s;
      const x = c * (1 - Math.abs((h % 2) - 1));
      const seg = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h) % 6];
      const m = l - c / 2;
      return seg.map((v) => Math.round((v + m) * 255));
    }

    function hexOf(rgb) {
      return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("");
    }

    function leanColor(hex, turnDeg) {
      const [h, s, l] = rgb2hsl(...rgbOf(hex));
      return hexOf(hsl2rgb(h + turnDeg, s, l));
    }

    function lum(rgb) {
      const f = (c) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    }

    function contrast(a, b) {
      const la = lum(a), lb = lum(b);
      return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
    }

    function over(base, top, alpha) {
      return base.map((v, i) => Math.round(v + (top[i] - v) * alpha));
    }

    /* ---------------------- motifs ------------------------
     * The seven families, drawn as the design's fixture sheet
     * draws them (its draw_motif, struck into a tile): the
     * variant strikes the count, as there. Returned as an
     * SVG string; the page turns it into a data URI for the
     * divider strips. Stroke only, in the leaned rim colour —
     * a signature, never a picture over text. */
    function motifSvg(character, color) {
      if (!character) return "";
      const motif = character.motif, variant = character.variant;
      const col = color || "#f3c97a";
      const parts = [];
      const line = (pts, w) =>
        `<polyline points="${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")}" fill="none" stroke="${col}" stroke-width="${w || 5}"/>`;
      const cx = 66, cy = 66;
      for (let k = 0; k < variant + 1; k++) {
        const r = 16 + k * 13;
        if (motif === "Rings") {
          parts.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="5"/>`);
        } else if (motif === "Rays") {
          const pts = [];
          for (let a = 0; a < 360; a += 45) {
            const rad = (a * Math.PI) / 180;
            pts.push([cx, cy], [cx + r * Math.cos(rad), cy + r * Math.sin(rad)]);
          }
          for (let i = 0; i < pts.length; i += 2) parts.push(line([pts[i], pts[i + 1]]));
        } else if (motif === "Steps") {
          for (let s = 0; s < 3; s++) {
            const x = cx - r + s * 14, y = cy + r / 2 - s * 14;
            parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="26" height="9" fill="none" stroke="${col}" stroke-width="4"/>`);
          }
        } else if (motif === "Weave") {
          parts.push(line([[cx - r, cy - r + k * 10], [cx + r, cy - r + k * 10]]));
          parts.push(line([[cx - r + k * 10, cy - r], [cx - r + k * 10, cy + r]]));
        } else if (motif === "Leaves") {
          parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r / 2}" fill="none" stroke="${col}" stroke-width="5"/>`);
        } else if (motif === "Waves") {
          const pts = [];
          for (let t = 0; t < Math.floor((2 * r) / 4); t++) {
            pts.push([cx - r + t * 4, cy + 10 * Math.sin(t / 3 + k)]);
          }
          parts.push(line(pts));
        } else if (motif === "Stars") {
          const pts = [];
          for (let a = 0; a < 10; a++) {
            const rr = a % 2 === 0 ? r : Math.floor(r / 2);
            const rad = ((a * 36 - 90) * Math.PI) / 180;
            pts.push([cx + rr * Math.cos(rad), cy + rr * Math.sin(rad)]);
          }
          pts.push(pts[0]);
          parts.push(line(pts));
        }
      }
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 132 132">${parts.join("")}</svg>`;
    }

    /* ------------------ reading the standing ---------------
     * The governing Spark is the standing Whole Record's,
     * exactly as the account home reads it; the companion
     * core's Spark record is the fallback for its identity
     * alone (a Spark adopted on this device whose record has
     * not been composed here yet carries its character, and
     * no accents — accents are the record's to state). A
     * damaged record is refused whole: no accents are read
     * from it, and its passport does not govern. */
    function readStanding(storage) {
      const Core = root.SparkCompanion;
      if (!Core || typeof Core.parsePassportCode !== "function") return null;
      let rec = null;
      const Whole = root.SparkWholeRecord;
      if (Whole && typeof Whole.readStored === "function" &&
          typeof Whole.parse === "function") {
        try {
          const text = Whole.readStored(storage);
          if (text) {
            const parsed = Whole.parse(text, Core);
            const refused = parsed.sealState === "damaged" && !parsed.sealOverStored;
            if (!refused && parsed.passportCode) rec = parsed;
          }
        } catch { rec = null; }
      }
      if (rec) {
        const parsed = Core.parsePassportCode(rec.passportCode);
        if (!parsed) return null;
        const character = characterFor({
          seed: parsed.seed,
          name: parsed.name || (parsed.companion && parsed.companion.name) || "",
          birthMoon: parsed.companion ? parsed.companion.birthMoon : null
        });
        if (!character) return null;
        return { character, accents: accentsFor(rec), source: "whole-record" };
      }
      try {
        const raw = storage && Core.STORAGE_KEY ? storage.getItem(Core.STORAGE_KEY) : null;
        const sparkRecord = raw ? JSON.parse(raw) : null;
        if (sparkRecord && typeof sparkRecord.seed === "string" &&
            typeof Core.parseSeed === "function" && Core.parseSeed(sparkRecord.seed)) {
          const companion = typeof Core.generate === "function"
            ? Core.generate(sparkRecord.seed) : null;
          const character = characterFor({
            seed: sparkRecord.seed,
            name: (typeof sparkRecord.name === "string" && sparkRecord.name) ||
              (companion && companion.name) || "",
            birthMoon: companion ? companion.birthMoon : null
          });
          if (!character) return null;
          return {
            character,
            accents: { honours: 0, honoursTier: 0, firstCard: false, worn: [] },
            source: "spark-record"
          };
        }
      } catch { /* no standing Spark reads as no dress */ }
      return null;
    }

    /* ---------------------- applying ----------------------
     * Stamp the document: the character on <html> as data
     * (the stylesheet's gate) and as custom properties (the
     * leaned colours, the motif tile, the motion's durations
     * and phases). Colours are the surfaces' own standing
     * colours leaned by the turn — the presence's gold
     * (#d9a441, its --spark-gold) and the account's gold
     * (#f3c97a) — each at its standing lightness, by the
     * fence's construction. The motion vars divide the
     * standing durations by the pace and set the phase as a
     * negative delay, so two keepers' Sparks are never in
     * step; the stylesheet applies them only to the Spark
     * layer's standing animations, and reduced motion still
     * rests everything, exactly as before. */
    const GOLD_PRESENCE = "#d9a441";
    const GOLD_ACCOUNT = "#f3c97a";

    function rgba(hex, alpha) {
      const [r, g, b] = rgbOf(hex);
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    function applyToDocument(doc, storage) {
      const standing = readStanding(storage);
      const html = doc && doc.documentElement;
      if (!html) return null;
      if (!standing) return null; // the plain dress stands, untouched
      const { character, accents } = standing;
      const turn = character.turn;
      const rimPresence = leanColor(GOLD_PRESENCE, turn);
      const rimAccount = leanColor(GOLD_ACCOUNT, turn);
      html.dataset.sparkDress = "on";
      html.dataset.sparkMotif = character.motif;
      html.dataset.sparkVariant = String(character.variant);
      html.dataset.stdHonours = String(accents.honoursTier);
      html.dataset.stdFirstCard = accents.firstCard ? "1" : "0";
      html.dataset.stdWorn = String(accents.worn.length);
      const style = html.style;
      style.setProperty("--std-turn", `${turn}deg`);
      style.setProperty("--std-rim", rgba(rimPresence, 0.35));
      style.setProperty("--std-rim-strong", rimPresence);
      style.setProperty("--std-rim-acct", rgba(rimAccount, 0.28));
      style.setProperty("--std-rim-acct-strong", rimAccount);
      style.setProperty("--std-wash", rgba(rimAccount, 0.05));
      style.setProperty("--std-wash-strong", rgba(rimAccount, 0.1));
      const svg = motifSvg(character, rimAccount);
      style.setProperty("--std-motif",
        `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
      const phase = character.phaseDeg / 360;
      const dur = (base) => `${(base / character.pace).toFixed(3)}s`;
      const delay = (base) => `${(-phase * (base / character.pace)).toFixed(3)}s`;
      style.setProperty("--std-bob-dur", dur(5));
      style.setProperty("--std-bob-delay", delay(5));
      style.setProperty("--std-breathe-dur", dur(4.6));
      style.setProperty("--std-breathe-delay", delay(4.6));
      style.setProperty("--std-twinkle-dur", dur(3.4));
      style.setProperty("--std-character-hash", characterHash(character));
      return standing;
    }

    function boot() {
      try {
        applyToDocument(root.document, root.localStorage);
      } catch { /* the plain dress stands */ }
    }

    if (root.document) {
      if (root.document.readyState === "loading") {
        root.document.addEventListener("DOMContentLoaded", boot);
      } else {
        boot();
      }
    }

    return {
      VERSION,
      MOTIFS,
      sha256Hex,
      characterFor,
      canonicalVector,
      characterHash,
      accentsFor,
      leanColor,
      rgbOf,
      rgb2hsl,
      hsl2rgb,
      lum,
      contrast,
      over,
      motifSvg,
      readStanding,
      applyToDocument
    };
  }
);
