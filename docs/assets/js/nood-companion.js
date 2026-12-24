"use strict";

/*
 * The Noods: the seed road, carried to the site (Dec 23, 2026).
 *
 * A Nood is a small green bird-warrior of Wake the World, grown
 * whole from a seed `nood1-<kind>-<nonce>` by the same road the
 * game grows it: FNV-1a + mulberry32 streams (the Spark road's
 * arithmetic, reused), the kind table Aaron's own record struck
 * (FreeTheNoods/game.js, read into the Everything Enters design),
 * and the figure drawn from the game's own draw list (NoodFigure),
 * rendered here as SVG in the FREED standing: upright, at its
 * business, weapon in hand.
 *
 * Aaron's law for them, whole: the body is green for EVERY kind;
 * the kind shows in the crest's cut, the accents, the eyes, the
 * heart gem and the weapon: never the body colour. The element
 * is not a badge: it is embodied in the look (the crest's cut and
 * the kind's colours), the act (the kind's gait, carried here by
 * the seat's motion in nood-seats.css), and the being (the kind's
 * temperament, named beside every seat). Rarity is rolled at the
 * seed and rides as dress and gear richness only: never power.
 *
 * A Nood is not a Spark: a Nood seed is `nood1-…`, never
 * `spark1-…`; a Nood carries no Whole Record, no passport, no
 * seat in any app, and nothing here reads or writes a Spark
 * record. Noods are inhabitants. This file is pure: no DOM, no
 * network, no storage. It runs in the browser (window.NoodCompanion)
 * and in Node tests (module.exports) alike.
 *
 * The Metal row (index 6) is the honest extension struck in the
 * Metal Noods design (Dec 21, 2026): the KIND is Aaron's record
 * (his bot schema's element enum, and his Nov 28, 2026 schematics'
 * placed kind Metal / conduction); its stats and ability names
 * are DESIGN, struck in the six's own ranges, and the row says so
 * on its face (designRow). The extension is append-only: indices
 * 0–5 and every stream draw stand exactly as the game struck them.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NoodCompanion = factory();
})(typeof self !== "undefined" ? self : this, function () {
  /* ---- the seed arithmetic: the Spark road's own, reused ---- */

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

  /* Java's String.hashCode, for the two draw-layer reads the
   * figure takes from it (the hop's phase, the lean's side). */
  function javaHash(text) {
    let h = 0;
    const s = String(text);
    for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    return h;
  }

  function hslToRgb(hsl) {
    const h = (((hsl[0] % 360) + 360) % 360) / 60.0;
    const s = hsl[1] / 100.0, l = hsl[2] / 100.0;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h % 2) - 1));
    const m = l - c / 2;
    let r, g, b;
    if (h < 1) { r = c; g = x; b = 0; }
    else if (h < 2) { r = x; g = c; b = 0; }
    else if (h < 3) { r = 0; g = c; b = x; }
    else if (h < 4) { r = 0; g = x; b = c; }
    else if (h < 5) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }

  function rgbHex(rgb) {
    return "#" + rgb.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
  }

  function mixRgb(c1, c2, t) {
    return [
      Math.trunc(c1[0] + (c2[0] - c1[0]) * t),
      Math.trunc(c1[1] + (c2[1] - c1[1]) * t),
      Math.trunc(c1[2] + (c2[2] - c1[2]) * t)
    ];
  }

  function hsl(h, s, l) {
    const hh = ((h % 360) + 360) % 360;
    return [Math.round(hh), Math.round(s), Math.round(l)];
  }

  /* ---- the name road: the Spark core's tables, as the game's
   * seedNameFor reads them. A Nood kind id is looked up in the
   * Spark kind table; "wind" and "metal" stand in no Spark row,
   * so their folk ride the fallback: the light openers: exactly
   * as the game's road rides it (named in the Metal design). ---- */
  const SPARK_KIND_IDS = ["fire", "water", "shadow", "air", "earth", "light"];
  const NAME_OPENERS = [
    ["Ka", "Em", "Sol", "Py", "Rav", "Ash"],
    ["Mi", "Lu", "Na", "Sel", "On", "Tha"],
    ["Ve", "No", "Um", "Se", "Ka", "Lo"],
    ["Ae", "Wi", "Ze", "Si", "Fa", "Or"],
    ["Te", "Ga", "Ro", "An", "Du", "Ma"],
    ["Lu", "A", "So", "Ra", "Eli", "No"]
  ];
  const NAME_MIDDLES = ["a", "e", "i", "o", "li", "ra", "mi", "an"];
  const NAME_CLOSERS = ["ra", "m", "th", "lo", "ri", "n", "sha", "el", "or", "mi", "ka", "ven"];

  function seedNameFor(seed, kindId) {
    const rand = mulberry32(hashString(String(seed) + ":name"));
    let ki = SPARK_KIND_IDS.indexOf(kindId);
    if (ki < 0) ki = 5;
    const openers = NAME_OPENERS[ki];
    let name = openers[Math.floor(rand() * openers.length)];
    if (rand() < 0.45) name += NAME_MIDDLES[Math.floor(rand() * NAME_MIDDLES.length)];
    name += NAME_CLOSERS[Math.floor(rand() * NAME_CLOSERS.length)];
    return name;
  }

  /* ---- the kinds: Aaron's record order (game.js): Fire, Water,
   * Shadow, Wind ("Air Nood" in the same line), Earth, Light,
   * and Metal appended, the honest extension. Eye, gem and weapon
   * per kind are the look brief's, read off his six portraits. ---- */
  const KINDS = [
    { id: "fire", name: "Fire", crestFamily: "flame-swept", gait: "dart", temperament: "impatient",
      weapon: "blue crystal longsword", eyeHue: 18, gemHue: 40, accentHue: 45,
      hp: 120, atk: 80, def: 25, spd: 15, ability1: "Flame Strike", ability2: "Inferno Blast",
      buildW: 1.00, buildH: 1.00, darkFeet: false },
    { id: "water", name: "Water", crestFamily: "wave-swept", gait: "flow", temperament: "clever",
      weapon: "golden trident", eyeHue: 140, gemHue: 185, accentHue: 190,
      hp: 100, atk: 100, def: 20, spd: 20, ability1: "Aqua Shield", ability2: "Tsunami",
      buildW: 1.00, buildH: 1.00, darkFeet: false },
    { id: "shadow", name: "Shadow", crestFamily: "wild-spike", gait: "slip", temperament: "mischievous",
      weapon: "curved glowing scimitar", eyeHue: 262, gemHue: 275, accentHue: 250,
      hp: 110, atk: 90, def: 30, spd: 10, ability1: "Shadow Slice", ability2: "Dark Pulse",
      buildW: 0.97, buildH: 1.02, darkFeet: true },
    { id: "wind", name: "Wind", crestFamily: "wind-swept", gait: "skip", temperament: "curious",
      weapon: "long spear", eyeHue: 174, gemHue: 168, accentHue: 160,
      hp: 90, atk: 110, def: 20, spd: 20, ability1: "Gale Force", ability2: "Whirlwind",
      buildW: 0.92, buildH: 1.08, darkFeet: true },
    { id: "earth", name: "Earth", crestFamily: "stone-swept", gait: "plod", temperament: "stubborn",
      weapon: "crystal staff and shield", eyeHue: 28, gemHue: 172, accentHue: 90,
      hp: 130, atk: 70, def: 25, spd: 25, ability1: "Rock Throw", ability2: "Earthquake",
      buildW: 1.12, buildH: 0.96, darkFeet: false },
    { id: "light", name: "Light", crestFamily: "flare-wing", gait: "glide", temperament: "bright",
      weapon: "crystal-flame staff", eyeHue: 348, gemHue: 140, accentHue: 50,
      hp: 100, atk: 90, def: 20, spd: 15, ability1: "Healing Light", ability2: "Radiant Beam",
      buildW: 1.00, buildH: 1.03, darkFeet: false },
    /* METAL: the kind is Aaron's record; the stats and ability
     * names are DESIGN (the record wrote none), struck in the
     * six's own ranges, and this row says so on its face. */
    { id: "metal", name: "Metal", crestFamily: "plate-swept", gait: "march", temperament: "steady",
      weapon: "smith's hammer and tongs", eyeHue: 212, gemHue: 205, accentHue: 218,
      hp: 125, atk: 75, def: 30, spd: 10, ability1: "Forgehammer", ability2: "Tempering",
      buildW: 1.08, buildH: 1.00, darkFeet: true, designRow: true }
  ];

  const CREST_VARIANTS = [
    ["single-flame", "twin-flame", "crown-flame"],
    ["low-wave", "high-wave", "curl-wave"],
    ["wild-spikes", "storm-spikes", "hood-spikes"],
    ["three-sweep", "five-sweep", "long-sweep"],
    ["short-swept", "full-swept", "twin-swept"],
    ["flare-fan", "grand-flare", "halo-flare"],
    ["single-plate", "twin-plate", "full-plate"]
  ];

  const STANCES = ["proud", "ready", "lean"];
  const FEATHER_PATTERNS = ["speckled", "banded", "plain"];
  const RARITIES = ["Common", "Rare", "Legendary", "God-Tier"];

  /* ---- the named cast: the elders' seeds: struck once,
   * standing forever. The nonce carries the given name so the
   * seed itself testifies whose it is. ---- */
  function elderSeed(givenName, kindIndex) {
    return "nood1-" + kindIndex + "-elder" + String(givenName).toLowerCase();
  }

  const ELDERS = [
    { name: "Brann", kindIndex: 0, line: "Every fire here was lit by a waking.", guardian: false },
    { name: "Wenda", kindIndex: 1, line: "Tell me who you freed, and I will tell you the way.", guardian: false },
    { name: "Vesh", kindIndex: 2, line: "What the red wings cannot see, they cannot hold.", guardian: false },
    { name: "Sella", kindIndex: 3, line: "News of a waking travels on my feet.", guardian: false },
    { name: "Torm", kindIndex: 4, line: "A house is a freeing that stays.", guardian: false },
    { name: "Ora", kindIndex: 5, line: "Rest first. The road keeps.", guardian: false },
    /* The Smith of the Forgehold: named by role, as the Guardian
     * is: Aaron's record names no smith, and no personal name is
     * invented for him. His line is draft, as every elder's line
     * stands until Aaron's exact-text pass. */
    { name: "Smith", kindIndex: 6, line: "What the road breaks, bring to me. I mend; I do not remake.", guardian: false },
    { name: "The Guardian", kindIndex: 0, line: "No one here is bought. Everyone here was freed.", guardian: true }
  ];

  function elderByName(name) {
    const e = ELDERS.find((x) => x.name === name);
    if (!e) return null;
    return {
      name: e.name,
      kindIndex: e.kindIndex,
      line: e.line,
      guardian: e.guardian,
      seed: e.guardian ? "nood1-0-guardian" : elderSeed(e.name, e.kindIndex)
    };
  }

  function folkSeed(kindIndex, serial) {
    return "nood1-" + kindIndex + "-folk" + serial;
  }

  /* ---- the seed ---- */

  function parseSeed(seed) {
    if (typeof seed !== "string") return null;
    const parts = seed.split("-");
    if (parts.length !== 3 || parts[0] !== "nood1") return null;
    if (!/^\d+$/.test(parts[1])) return null;
    const kindIndex = parseInt(parts[1], 10);
    if (kindIndex < 0 || kindIndex >= KINDS.length) return null;
    if (!parts[2]) return null;
    return { kindIndex, nonce: parts[2] };
  }

  /* A Nood grown whole from its seed: the game's stream
   * discipline, draw for draw: main stream for the body,
   * :shape for proportions, :detail for the fine grain, :name
   * for the spoken name. */
  function generate(seed) {
    const parsed = parseSeed(seed);
    if (!parsed) return null;
    const kind = KINDS[parsed.kindIndex];
    const rand = mulberry32(hashString(seed));
    const n = { seed, kind, guardian: seed === "nood1-0-guardian" };

    const hue = 100 + rand() * 48;
    const sat = 40 + rand() * 16;
    const lit = 46 + rand() * 10;
    n.bodyHsl = hsl(hue, sat, lit);
    n.darkHsl = hsl(hue, sat + 8, lit - 14);
    n.liteHsl = hsl(hue - 4, sat - 8, lit + 10);
    n.headHsl = hsl(hue - 8, sat - 12, lit + 16);

    const roll = rand();
    n.rarity = roll < 0.60 ? 0 : roll < 0.90 ? 1 : roll < 0.99 ? 2 : 3;

    n.crestVariant = CREST_VARIANTS[parsed.kindIndex][Math.floor(rand() * 3)];
    n.beakScale = Math.round((0.90 + rand() * 0.25) * 100) / 100;
    n.crestSweep = Math.round((0.85 + rand() * 0.35) * 100) / 100;
    n.stance = STANCES[Math.floor(rand() * STANCES.length)];
    n.featherPattern = FEATHER_PATTERNS[Math.floor(rand() * FEATHER_PATTERNS.length)];
    n.markingsCount = 2 + Math.floor(rand() * 4);

    const r2 = mulberry32(hashString(seed + ":shape"));
    n.heightScale = Math.round((0.90 + r2() * 0.24) * 100) / 100;
    n.widthScale = Math.round((0.90 + r2() * 0.22) * 100) / 100;
    n.plump = Math.round((0.90 + r2() * 0.25) * 100) / 100;
    n.crestScale = Math.round((0.85 + r2() * 0.35) * 100) / 100;
    n.pace = Math.round((0.9 + r2() * 0.2) * 100) / 100;

    const r3 = mulberry32(hashString(seed + ":detail"));
    n.eyeHsl = hsl(kind.eyeHue + (r3() * 16 - 8), 72 + r3() * 16, 46 + r3() * 10);
    n.eyeScale = Math.round((0.92 + r3() * 0.22) * 100) / 100;
    n.featherRows = 5 + Math.floor(r3() * 3);
    n.gemHsl = hsl(kind.gemHue, 78, 55);

    n.gait = kind.gait;
    n.seedName = seedNameFor(seed, kind.id);
    n.bodyRgb = hslToRgb(n.bodyHsl);
    n.darkRgb = hslToRgb(n.darkHsl);
    n.liteRgb = hslToRgb(n.liteHsl);
    n.headRgb = hslToRgb(n.headHsl);
    n.eyeRgb = hslToRgb(n.eyeHsl);
    n.gemRgb = hslToRgb(n.gemHsl);
    return n;
  }

  /* ---- the figure: the game's draw list (NoodFigure), struck
   * as SVG in the FREED standing. In the freed standing the
   * freeing's colour shares stand at 1, so the plumage and the
   * kit wear their true colours, exactly as the game draws them.
   * The gaze rests forward; the scene clock stands at 0, so the
   * freed hop sits where the game's own first frame puts it. ---- */

  const GOLD = [216, 164, 64];
  const TEAL = [38, 150, 148];
  const INK = [24, 30, 26];
  const BEAK = [232, 138, 36];
  const BEAK_TOP = [246, 178, 60];
  const BEAK_LOW = [198, 104, 30];
  const LEATHER = [110, 72, 40];
  const CLAW = [238, 230, 205];
  const LEG_ORANGE = [214, 128, 44];
  const LEG_DARK = [72, 60, 54];

  function renderSVG(nood, opts) {
    if (!nood || !nood.kind) return "";
    const options = opts || {};
    const n = nood;
    const u = 56;
    const cx = options.shield && n.guardian ? 94 : 110;
    const groundY = 250;
    const out = [];
    const defs = [];
    let gradSeq = 0;
    /* Gradient ids are struck from the seed itself, so the same
     * seed draws the identical figure wherever it stands, and
     * two figures on one page never share an id by accident. */
    const uid = "ng" + hashString(n.seed).toString(36) + "-";

    const F = (v) => Math.round(v * 100) / 100;
    const pts = (arr) => {
      const p = [];
      for (let i = 0; i < arr.length; i += 2) p.push(F(arr[i]) + "," + F(arr[i + 1]));
      return p.join(" ");
    };
    const op = (a) => (a >= 0.999 ? "" : ` fill-opacity="${F(a)}"`);
    const poly = (arr, color, alpha) => {
      out.push(`<polygon points="${pts(arr)}" fill="${rgbHex(color)}"${op(alpha)}/>`);
    };
    const facet = poly;
    const ellipse = (x, y, rx, ry, color, alpha) => {
      out.push(`<ellipse cx="${F(x)}" cy="${F(y)}" rx="${F(rx)}" ry="${F(ry)}" fill="${rgbHex(color)}"${op(alpha)}/>`);
    };
    const circle = (x, y, r, color, alpha) => {
      out.push(`<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="${rgbHex(color)}"${op(alpha)}/>`);
    };
    const ring = (x, y, r, w, color, alpha) => {
      out.push(`<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="none" stroke="${rgbHex(color)}" stroke-width="${F(w)}"${alpha >= 0.999 ? "" : ` stroke-opacity="${F(alpha)}"`}/>`);
    };
    const line = (x1, y1, x2, y2, w, color, alpha) => {
      out.push(`<line x1="${F(x1)}" y1="${F(y1)}" x2="${F(x2)}" y2="${F(y2)}" stroke="${rgbHex(color)}" stroke-width="${F(w)}" stroke-linecap="round"${alpha >= 0.999 ? "" : ` stroke-opacity="${F(alpha)}"`}/>`);
    };
    const gradientCircleSoft = (x, y, r, color, alpha) => {
      const id = uid + rgbHex(color).slice(1) + "-" + (++gradSeq);
      defs.push(`<radialGradient id="${id}"><stop offset="0%" stop-color="${rgbHex(color)}" stop-opacity="${F(alpha)}"/><stop offset="100%" stop-color="${rgbHex(color)}" stop-opacity="0"/></radialGradient>`);
      out.push(`<circle cx="${F(x)}" cy="${F(y)}" r="${F(r)}" fill="url(#${id})"/>`);
    };

    /* proportions: the seed's measure of the one bird */
    const ph = (javaHash(n.seed) & 63);
    const hop = Math.max(0, Math.sin(ph)) * u * 0.06;
    const gy = groundY - hop;
    const totalH = 2 * u * n.heightScale * n.kind.buildH;
    const W = totalH * 0.54 * n.widthScale * n.kind.buildW;
    const legsH = totalH * 0.15;
    const bodyH = totalH * 0.52;
    const feetY = gy;
    const bodyBotY = feetY - legsH + totalH * 0.02;
    const bodyTopY = bodyBotY - bodyH;
    const bodyCy = (bodyTopY + bodyBotY) / 2;
    const headRy = totalH * 0.36 * 0.52;
    const headRx = W * 0.46;
    const lean = n.stance === "lean" ? ((javaHash(n.seed) & 1) === 0 ? 1 : -1) * W * 0.045 : 0;
    const headCx = cx + lean;
    const headCy = bodyTopY - headRy * 0.52;

    const body = n.bodyRgb, dark = n.darkRgb, lite = n.liteRgb, head = n.headRgb;
    const eyeCol = n.guardian ? TEAL : n.eyeRgb;
    const gemCol = n.guardian ? TEAL : n.gemRgb;
    const accent = hslToRgb(hsl(n.kind.accentHue, 65, 58));
    const bronze = n.rarity >= 2 ? GOLD : [160, 112, 60];
    const leather = LEATHER;
    const goldKit = GOLD;

    function drawLeg(x, topY) {
      const legCol = n.kind.darkFeet ? LEG_DARK : LEG_ORANGE;
      const clawCol = n.kind.darkFeet ? [40, 34, 30] : CLAW;
      const ankleY = feetY - u * 0.03;
      line(x, topY, x, ankleY, u * 0.075, legCol, 1);
      line(x - u * 0.045, topY + (ankleY - topY) * 0.45, x + u * 0.045, topY + (ankleY - topY) * 0.45, u * 0.02, clawCol, 0.5);
      const footW = u * 0.34;
      for (let tI = -1; tI <= 1; tI++) {
        const tipX = x + tI * footW * 0.42;
        const tipY = feetY - (tI === 0 ? u * 0.004 : u * 0.018);
        line(x, ankleY, tipX, tipY, u * 0.058, legCol, 1);
        poly([tipX - u * 0.028, tipY - u * 0.01, tipX + u * 0.035, tipY + u * 0.012, tipX - u * 0.005, tipY + u * 0.052], clawCol, 1);
      }
    }

    function drawWing(shX, shY, handX, handY, dir) {
      const feathers = 4;
      for (let i = 0; i < feathers; i++) {
        const rootX = shX + dir * i * W * 0.030;
        const tipX = handX + dir * (i - (feathers - 1) / 2) * W * 0.045;
        const tipY = handY - u * 0.05 + i * u * 0.028;
        const wdt = u * 0.052;
        poly([rootX - wdt, shY, rootX + wdt, shY, tipX + wdt * 0.4, tipY, tipX - wdt * 0.4, tipY],
          i % 2 === 0 ? dark : lite, i % 2 === 0 ? 1 : 0.75);
      }
    }

    function drawHand(x, y) {
      circle(x, y, u * 0.058, body, 1);
      circle(x - u * 0.045, y + u * 0.045, u * 0.030, body, 1);
      circle(x + u * 0.045, y + u * 0.045, u * 0.030, body, 1);
    }

    function drawBracer(x, y) {
      line(x - u * 0.075, y, x + u * 0.075, y, u * 0.055, bronze, 1);
      line(x - u * 0.075, y + u * 0.055, x + u * 0.075, y + u * 0.055, u * 0.03, bronze, 0.8);
    }

    function drawPauldron(x, y) {
      for (let s = 0; s < 3; s++) {
        ellipse(x, y + s * u * 0.052, W * 0.175 - s * W * 0.022, u * 0.080,
          s === 0 && n.rarity >= 1 ? goldKit : bronze, 1);
      }
      poly([x - W * 0.10, y + u * 0.13, x + W * 0.10, y + u * 0.13, x, y + u * 0.24], bronze, 0.95);
    }

    function drawScaleChest(topY, botY) {
      const rows = n.featherRows;
      const rowH = (botY - topY) / rows;
      for (let r = 0; r < rows; r++) {
        const y = topY + (r + 0.55) * rowH;
        const bellyCurve = Math.sin(Math.PI * (r + 0.5) / rows);
        const halfW = W * 0.40 * (0.80 + 0.20 * bellyCurve);
        const count = 3 + (r % 2);
        for (let i = 0; i < count; i++) {
          const sx = cx + (i - (count - 1) / 2) * (2 * halfW / count) * 0.82;
          let col;
          if (n.featherPattern === "banded") col = r % 2 === 0 ? lite : body;
          else col = (i + r) % 2 === 0 ? lite : body;
          if (n.featherPattern === "speckled" && (i * 7 + r * 3 + n.markingsCount) % 5 === 0) col = dark;
          ellipse(sx, y, halfW * 2 / count * 0.54, rowH * 0.60, col, 0.95);
        }
      }
    }

    function drawEye(x, y, r) {
      ellipse(x, y, r * 1.06, r * 0.98, INK, 1);
      circle(x, y, r * 0.72, eyeCol, 1);
      circle(x, y, r * 0.38, INK, 1);
      circle(x - r * 0.22, y - r * 0.24, r * 0.17, [255, 255, 255], 0.95);
    }

    function drawBrow(eyeX, eyeY, eyeR, side) {
      const inX = eyeX - side * eyeR * 0.95;
      const outX = eyeX + side * eyeR * 1.10;
      poly([outX, eyeY - eyeR * 1.28, inX, eyeY - eyeR * 0.86, inX, eyeY - eyeR * 0.52, outX, eyeY - eyeR * 0.92], dark, 0.9);
    }

    function drawBeak() {
      const beakW = headRy * 1.14 * n.beakScale;
      const topY = headCy + headRy * 0.10;
      const len = headRy * 0.76 * n.beakScale;
      poly([headCx - beakW * 0.30, topY + len * 0.50, headCx + beakW * 0.27, topY + len * 0.50, headCx - beakW * 0.02, topY + len * 0.82], BEAK_LOW, 1);
      poly([headCx - beakW * 0.50, topY, headCx + beakW * 0.50, topY, headCx + beakW * 0.30, topY + len * 0.55,
        headCx + beakW * 0.03, topY + len, headCx - beakW * 0.20, topY + len * 0.62, headCx - beakW * 0.34, topY + len * 0.30], BEAK, 1);
      poly([headCx - beakW * 0.50, topY, headCx + beakW * 0.50, topY, headCx + beakW * 0.18, topY + len * 0.40, headCx - beakW * 0.12, topY + len * 0.38], BEAK_TOP, 0.85);
      circle(headCx + beakW * 0.10, topY + len * 0.17, headRy * 0.035, INK, 0.55);
    }

    function blade(rootX, rootY, angleDeg, len, wid, col, tipCol) {
      const a = angleDeg * Math.PI / 180;
      const dx = Math.sin(a), dy = -Math.cos(a);
      const px = Math.cos(a), py = Math.sin(a);
      const tipX = rootX + dx * len, tipY = rootY + dy * len;
      const midX = rootX + dx * len * 0.55, midY = rootY + dy * len * 0.55;
      poly([rootX - px * wid, rootY - py * wid, midX + px * wid * 0.62, midY + py * wid * 0.62,
        tipX, tipY, midX - px * wid * 0.62, midY - py * wid * 0.62], col, 0.97);
      if (tipCol) {
        const bX = rootX + dx * len * 0.60, bY = rootY + dy * len * 0.60;
        poly([bX - px * wid * 0.55, bY - py * wid * 0.55, tipX, tipY, bX + px * wid * 0.55, bY + py * wid * 0.55], tipCol, 0.95);
      }
    }

    function drawCrest() {
      const baseLen = headRy * 1.18 * n.crestScale * n.crestSweep;
      const rootY = headCy - headRy * 0.78;
      const v = n.crestVariant;
      const boost = (v.includes("twin") || v.includes("double") || v.includes("crown") || v.includes("grand") || v.includes("five")) ? 1 : 0;
      const cut = (v.includes("single") || v.includes("low") || v.includes("short") || v.includes("three")) ? -1 : 0;

      if (n.guardian) {
        for (let i = 0; i < 5; i++) {
          const ang = -44 + i * 21;
          const len = baseLen * (0.82 + 0.26 * Math.cos(ang * Math.PI / 180));
          blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.30, rootY, ang, len, u * 0.075, head, GOLD);
        }
        return;
      }
      switch (n.kind.id) {
        case "fire": {
          const count = 5 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -46 + i * (92.0 / Math.max(1, count - 1));
            const len = baseLen * (0.80 + 0.30 * Math.cos(ang * Math.PI / 180));
            blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.30, rootY, ang, len, u * 0.080, head, accent);
          }
          break;
        }
        case "water": {
          const count = 4 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -38 + i * (72.0 / Math.max(1, count - 1));
            const len = baseLen * 0.88 * (0.85 + 0.22 * Math.cos(ang * Math.PI / 180));
            const rootX = headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.30;
            blade(rootX, rootY, ang, len, u * 0.088, head, null);
            const a = ang * Math.PI / 180;
            ring(rootX + Math.sin(a) * len * 0.96, rootY - Math.cos(a) * len * 0.96, u * 0.068, u * 0.034, lite, 0.95);
          }
          break;
        }
        case "shadow": {
          const count = 7 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -58 + i * (116.0 / Math.max(1, count - 1)) + ((i * 37) % 13 - 6);
            const len = baseLen * 0.82 * (0.75 + 0.4 * ((i * 53) % 10) / 10);
            blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.32, rootY, ang, len, u * 0.048, i % 2 === 0 ? head : accent, null);
          }
          break;
        }
        case "wind": {
          const count = 5 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -70 + i * 17;
            const len = baseLen * 1.22 * (0.85 + 0.25 * i / Math.max(1, count - 1));
            blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.26, rootY, ang, len, u * 0.070, lite, null);
          }
          break;
        }
        case "earth": {
          const count = 4 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -30 + i * (60.0 / Math.max(1, count - 1));
            const len = baseLen * 0.62 * (0.85 + 0.22 * Math.cos(ang * Math.PI / 180));
            blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.30, rootY, ang, len, u * 0.115, head, null);
          }
          break;
        }
        case "metal": {
          const count = 4 + boost + cut;
          for (let i = 0; i < count; i++) {
            const ang = -34 + i * (68.0 / Math.max(1, count - 1));
            const len = baseLen * 0.66 * (0.85 + 0.22 * Math.cos(ang * Math.PI / 180));
            const rootX = headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.30;
            blade(rootX, rootY, ang, len, u * 0.125, head, accent);
            circle(rootX, rootY, u * 0.020, accent, 0.95);
          }
          break;
        }
        default: { /* light: great wing-feathers flaring from the head's sides */
          for (let i = 0; i < 2 + boost; i++) {
            const ang = -14 + i * 28;
            blade(headCx + Math.sin(ang * Math.PI / 180) * headRx * 0.22, rootY, ang, baseLen * 0.42, u * 0.075, lite, null);
          }
          for (let s = -1; s <= 1; s += 2) {
            for (let i = 0; i < 3; i++) {
              const ang = s * (58 + i * 24);
              const rootX = headCx + s * headRx * 0.82;
              const rootYy = headCy - headRy * 0.30 + i * headRy * 0.16;
              blade(rootX, rootYy, ang, baseLen * (0.80 - i * 0.10), u * 0.068, lite, null);
            }
          }
          if (v.startsWith("halo")) ring(headCx, headCy - headRy * 1.02, headRx * 0.62, u * 0.026, GOLD, 0.85);
          break;
        }
      }
    }

    function drawWeapon(hx, hy) {
      const gold = GOLD, wood = LEATHER;
      switch (n.kind.id) {
        case "fire": {
          const tipX = hx - totalH * 0.05, tipY = hy - totalH * 0.60;
          const crystal = [126, 206, 245];
          poly([hx - u * 0.052, hy, tipX, tipY, hx + u * 0.052, hy], crystal, 1);
          line(hx, hy, tipX, tipY, u * 0.016, [70, 150, 200], 0.8);
          line(hx - u * 0.10, hy + u * 0.012, hx + u * 0.10, hy + u * 0.012, u * 0.034, gold, 1);
          line(hx, hy + u * 0.012, hx, hy + u * 0.10, u * 0.036, wood, 1);
          break;
        }
        case "water": {
          const topY = hy - totalH * 0.56;
          line(hx, hy + u * 0.10, hx, topY, u * 0.042, gold, 1);
          line(hx - u * 0.075, topY + totalH * 0.05, hx + u * 0.075, topY + totalH * 0.05, u * 0.028, gold, 1);
          for (let p = -1; p <= 1; p++) {
            const px = hx + p * u * 0.075;
            const pTop = topY + (p === 0 ? 0 : totalH * 0.045);
            poly([px - u * 0.020, topY + totalH * 0.05, px, pTop, px + u * 0.020, topY + totalH * 0.05], gold, 1);
          }
          break;
        }
        case "shadow": {
          gradientCircleSoft(hx - u * 0.16, hy - totalH * 0.24, u * 0.30, [150, 90, 230], 0.35);
          const arc = [[hx, hy], [hx - u * 0.15, hy - totalH * 0.20],
            [hx - u * 0.23, hy - totalH * 0.37], [hx - u * 0.17, hy - totalH * 0.50]];
          const scim = [178, 120, 255];
          for (let i = 0; i < 3; i++) {
            const w0 = u * (0.055 - i * 0.013), w1 = u * (0.042 - i * 0.013);
            poly([arc[i][0] - w0, arc[i][1], arc[i + 1][0] - w1, arc[i + 1][1],
              arc[i + 1][0] + w1 * 0.4, arc[i + 1][1], arc[i][0] + w0 * 0.4, arc[i][1]], scim, 1);
          }
          line(hx, hy, hx - u * 0.03, hy + u * 0.09, u * 0.034, INK, 1);
          break;
        }
        case "wind": {
          const topY = hy - totalH * 0.64;
          line(hx, hy + u * 0.12, hx, topY + totalH * 0.12, u * 0.036, wood, 1);
          poly([hx - u * 0.038, topY + totalH * 0.12, hx, topY, hx + u * 0.038, topY + totalH * 0.12], [200, 208, 216], 1);
          break;
        }
        case "earth": {
          const topY = hy - totalH * 0.52;
          line(hx, hy + u * 0.10, hx, topY + u * 0.08, u * 0.042, wood, 1);
          gradientCircleSoft(hx, topY, u * 0.15, gemCol, 0.4);
          const cr = u * 0.085;
          facet([hx, topY - cr, hx + cr * 0.7, topY, hx, topY + cr, hx - cr * 0.7, topY], gemCol, 1);
          ring(hx, topY, cr * 1.05, u * 0.016, gold, 0.8);
          break;
        }
        case "metal": {
          const topY = hy - totalH * 0.46;
          const steel = [196, 204, 214], steelDark = [130, 140, 152];
          line(hx, hy + u * 0.10, hx, topY + u * 0.05, u * 0.040, wood, 1);
          poly([hx - u * 0.16, topY - u * 0.045, hx + u * 0.13, topY - u * 0.045,
            hx + u * 0.13, topY + u * 0.045, hx - u * 0.16, topY + u * 0.045], steel, 1);
          poly([hx + u * 0.13, topY - u * 0.045, hx + u * 0.20, topY, hx + u * 0.13, topY + u * 0.045], steelDark, 1);
          line(hx - u * 0.16, topY - u * 0.045, hx - u * 0.16, topY + u * 0.045, u * 0.018, [240, 246, 252], 0.9);
          break;
        }
        default: { /* light: the crystal-flame staff */
          const topY = hy - totalH * 0.50;
          line(hx, hy + u * 0.10, hx, topY + u * 0.10, u * 0.040, gold, 1);
          gradientCircleSoft(hx, topY, u * 0.20, [255, 170, 120], 0.4);
          const fw = u * 0.085, fh = u * 0.17;
          poly([hx - fw, topY + u * 0.08, hx - fw * 0.3, topY - fh * 0.35, hx, topY - fh,
            hx + fw * 0.45, topY - fh * 0.30, hx + fw, topY + u * 0.08, hx, topY + u * 0.14], [255, 150, 95], 1);
          poly([hx - fw * 0.5, topY + u * 0.06, hx, topY - fh * 0.55, hx + fw * 0.5, topY + u * 0.06, hx, topY + u * 0.11], [255, 214, 150], 1);
          circle(hx, topY + u * 0.02, u * 0.026, [255, 250, 235], 0.95);
          break;
        }
      }
    }

    /* Wind's long tail-feather skirt, behind everything */
    if (n.kind.id === "wind") {
      for (let i = -1; i <= 1; i++) {
        const rx = cx + i * W * 0.16;
        poly([rx - W * 0.05, bodyBotY - bodyH * 0.22, rx + W * 0.05, bodyBotY - bodyH * 0.22,
          rx + i * W * 0.10, feetY - legsH * 0.05], dark, 0.9);
      }
    }

    /* legs and taloned feet */
    drawLeg(cx - W * 0.20, bodyBotY);
    drawLeg(cx + W * 0.20, bodyBotY);

    /* the far wing-arm, flight feathers hanging */
    const farHandX = cx + W * 0.55, farHandY = bodyTopY + bodyH * 0.80;
    drawWing(cx + W * 0.40, bodyTopY + bodyH * 0.10, farHandX, farHandY, 1);
    drawBracer(farHandX - W * 0.03, farHandY - u * 0.13);
    if (n.kind.id === "earth" && !n.guardian) {
      const shX = cx + W * 0.56, shY = bodyCy + bodyH * 0.10, shR = W * 0.30;
      circle(shX, shY, shR, bronze, 1);
      ring(shX, shY, shR * 0.72, u * 0.035, leather, 1);
      circle(shX, shY, shR * 0.30, goldKit, 1);
    }
    drawHand(farHandX, farHandY);

    /* torso: the layered scale-feather chest */
    ellipse(cx, bodyCy, W * 0.50, bodyH * 0.52, dark, 1);
    drawScaleChest(bodyTopY + bodyH * 0.10, bodyBotY - bodyH * 0.12);

    /* feather pauldrons */
    drawPauldron(cx - W * 0.42, bodyTopY + bodyH * 0.09);
    drawPauldron(cx + W * 0.42, bodyTopY + bodyH * 0.09);

    /* the belt, round buckle at its heart */
    const beltY = bodyBotY - bodyH * 0.13;
    poly([cx - W * 0.45, beltY, cx + W * 0.45, beltY, cx + W * 0.43, beltY + u * 0.085, cx - W * 0.43, beltY + u * 0.085], leather, 1);
    ring(cx, beltY + u * 0.042, u * 0.055, u * 0.026, goldKit, 1);
    circle(cx, beltY + u * 0.042, u * 0.026, leather, 1);

    /* the smith's apron and tongs (Metal only) */
    if (n.kind.id === "metal" && !n.guardian) {
      const apron = [56, 52, 50], steel = [170, 180, 192];
      const apTop = bodyTopY + bodyH * 0.30, apBot = bodyBotY + u * 0.05;
      poly([cx - W * 0.30, apTop, cx + W * 0.30, apTop, cx + W * 0.36, apBot, cx - W * 0.36, apBot], apron, 1);
      line(cx - W * 0.30, apTop, cx + W * 0.30, apTop, u * 0.022, [140, 148, 158], 0.9);
      const tgY = apBot - u * 0.17;
      line(cx - u * 0.09, tgY, cx + u * 0.07, tgY + u * 0.13, u * 0.020, steel, 0.95);
      line(cx + u * 0.09, tgY, cx - u * 0.07, tgY + u * 0.13, u * 0.020, steel, 0.95);
    }

    /* the near wing-arm and its weapon */
    const handX = cx - W * 0.55, handY = bodyTopY + bodyH * 0.80;
    drawWing(cx - W * 0.40, bodyTopY + bodyH * 0.10, handX, handY, -1);
    drawBracer(handX + W * 0.03, handY - u * 0.13);
    if (!n.guardian) drawWeapon(handX, handY);
    drawHand(handX, handY);

    /* the heart medallion, glowing in the kind's gem */
    const medY = bodyTopY + bodyH * 0.20;
    gradientCircleSoft(cx, medY, u * 0.21, gemCol, 0.45);
    circle(cx, medY, u * 0.105, goldKit, 1);
    if (n.rarity >= 2) ring(cx, medY, u * 0.132, u * 0.02, goldKit, 0.9);
    const gr = u * 0.074;
    facet([cx, medY - gr, cx + gr * 0.8, medY, cx, medY + gr, cx - gr * 0.8, medY], gemCol, 1);
    circle(cx - gr * 0.25, medY - gr * 0.3, u * 0.016, [255, 255, 255], 0.9 + 0.1);

    /* scarf or cowl at the neck (Shadow, Wind, Light wear one) */
    if (n.kind.id === "shadow") {
      poly([headCx - headRx * 0.8, bodyTopY + bodyH * 0.02, headCx + headRx * 0.8, bodyTopY + bodyH * 0.02,
        headCx + headRx * 0.6, bodyTopY + bodyH * 0.16, headCx - headRx * 0.6, bodyTopY + bodyH * 0.16], [38, 32, 48], 1);
    } else if (n.kind.id === "wind" || n.kind.id === "light") {
      poly([headCx - headRx * 0.75, bodyTopY + bodyH * 0.02, headCx + headRx * 0.75, bodyTopY + bodyH * 0.02,
        headCx + headRx * 0.55, bodyTopY + bodyH * 0.13, headCx - headRx * 0.55, bodyTopY + bodyH * 0.13],
        n.kind.id === "wind" ? [196, 222, 210] : [240, 220, 170], 1);
    }

    /* Shadow's cowl stands behind the head */
    if (n.kind.id === "shadow") {
      ellipse(headCx, headCy - headRy * 0.05, headRx * 1.15, headRy * 1.10, [40, 34, 54], 1);
    }

    /* the crest: the kind's cut of the swept crown */
    drawCrest();

    /* the head: mint above, deepening green below */
    ellipse(headCx, headCy, headRx, headRy, head, 1);
    ellipse(headCx, headCy + headRy * 0.36, headRx * 0.88, headRy * 0.60, body, 0.50);
    for (let s = -1; s <= 1; s += 2) {
      poly([headCx + s * headRx * 0.86, headCy + headRy * 0.02, headCx + s * headRx * 1.10, headCy + headRy * 0.22,
        headCx + s * headRx * 0.84, headCy + headRy * 0.30], lite, 0.85);
      poly([headCx + s * headRx * 0.88, headCy + headRy * 0.30, headCx + s * headRx * 1.06, headCy + headRy * 0.46,
        headCx + s * headRx * 0.82, headCy + headRy * 0.50], lite, 0.7);
    }

    /* eyes and brows, then the beak */
    const eyeY = headCy - headRy * 0.04;
    const eyeDx = headRx * 0.40;
    const eyeR = headRx * 0.235 * n.eyeScale;
    drawBrow(headCx - eyeDx, eyeY, eyeR, -1);
    drawBrow(headCx + eyeDx, eyeY, eyeR, 1);
    drawEye(headCx - eyeDx, eyeY, eyeR);
    drawEye(headCx + eyeDx, eyeY, eyeR);
    drawBeak();

    /* the smith's forehead band (Metal only) */
    if (n.kind.id === "metal" && !n.guardian) {
      const band = [48, 46, 48], steel = [196, 204, 214];
      const bandY = headCy - headRy * 0.52;
      poly([headCx - headRx * 0.86, bandY + headRy * 0.10, headCx - headRx * 0.80, bandY - headRy * 0.08,
        headCx + headRx * 0.80, bandY - headRy * 0.08, headCx + headRx * 0.86, bandY + headRy * 0.10], band, 1);
      facet([headCx, bandY - headRy * 0.13, headCx + headRx * 0.13, bandY, headCx, bandY + headRy * 0.13, headCx - headRx * 0.13, bandY], steel, 1);
    }

    /* God-Tier dress: a gold circlet rides the crest's base */
    if (n.rarity >= 3) ring(headCx, headCy - headRy * 0.90, headRx * 0.52, u * 0.028, goldKit, 0.9);

    /* the Guardian's shield, beside its bearer: the one
     * deliberate carry-over of Aaron's record art: gold shield,
     * teal winged crest (drawGuardianShield in the game). */
    if (options.shield && n.guardian) {
      const su = u * 0.72;
      const scx = cx + W * 1.02, sgy = feetY;
      const w = su * 0.95, h = su * 1.15, top = sgy - h;
      poly([scx - w, top, scx + w, top, scx + w, top + h * 0.55, scx, top + h, scx - w, top + h * 0.55], GOLD, 1);
      poly([scx - w * 0.72, top + h * 0.14, scx + w * 0.72, top + h * 0.14, scx + w * 0.72, top + h * 0.52,
        scx, top + h * 0.78, scx - w * 0.72, top + h * 0.52], TEAL, 1);
      circle(scx, top + h * 0.36, su * 0.16, GOLD, 1);
      line(scx - w * 0.55, top + h * 0.30, scx - w * 0.12, top + h * 0.42, su * 0.045, GOLD, 1);
      line(scx + w * 0.55, top + h * 0.30, scx + w * 0.12, top + h * 0.42, su * 0.045, GOLD, 1);
    }

    const defsStr = defs.length ? `<defs>${defs.join("")}</defs>` : "";
    return `<svg viewBox="0 0 220 264" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">${defsStr}${out.join("")}</svg>`;
  }

  return {
    KINDS,
    CREST_VARIANTS,
    RARITIES,
    ELDERS,
    elderSeed,
    elderByName,
    folkSeed,
    parseSeed,
    generate,
    renderSVG,
    seedNameFor,
    hashString,
    mulberry32,
    hslToRgb
  };
});
