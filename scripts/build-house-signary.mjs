#!/usr/bin/env node
/*
 * The House Signary builder (Dec 13, 2026).
 *
 * Draws the house's own signary — emoji, signs, symbols and
 * signals — as plain SVG artwork in the house style (deep
 * night ground, house gold, teal, cream; thick friendly
 * strokes; the seed-born being's grammar of orb, eye, flame
 * and mote). No stock emoji artwork stands anywhere in it:
 * every path here is drawn in this file.
 *
 * The set is a portable asset: a folder of SVG files plus a
 * plain manifest (manifest.json and manifest.txt). Any
 * surface — site, app, Discord — takes the files as they
 * stand; nothing web-only rides inside them.
 *
 * Run: node scripts/build-house-signary.mjs
 * Output: docs/assets/signary/<family>/<id>.svg + manifests.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "docs", "assets", "signary");

const GOLD = "#f3c97a", DEEPGOLD = "#d99545", TEAL = "#5fd4c4", CREAM = "#f6efdd",
  INK = "#0b1120", NIGHT = "#131c33", RED = "#e07856", GREEN = "#9ed07a",
  BLUE = "#7ab3e0", VIOLET = "#b49ae0";

const ring = (cx, cy, r, stroke = GOLD, w = 5, fill = "none") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const dot = (cx, cy, r, fill = GOLD) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
const path = (d, stroke = GOLD, w = 5, fill = "none", extra = "") =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const ticks = (n, r1, r2, cx = 64, cy = 64, stroke = GOLD, w = 4) => {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    s += `<line x1="${(cx + Math.cos(a) * r1).toFixed(1)}" y1="${(cy + Math.sin(a) * r1).toFixed(1)}" x2="${(cx + Math.cos(a) * r2).toFixed(1)}" y2="${(cy + Math.sin(a) * r2).toFixed(1)}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
  }
  return s;
};
/* The being's own grammar: a round body, one great eye, a crest. */
function face({ eyes = "open", crest = "flame", body = GOLD, mouth = "smile" } = {}) {
  let eye = "";
  if (eyes === "open") eye = dot(64, 60, 11, INK) + dot(64, 60, 5, TEAL) + dot(67.5, 56.5, 2.4, "#fff");
  else if (eyes === "glad") eye = path("M50 62 Q64 48 78 62", INK, 6);
  else if (eyes === "curious") eye = dot(64, 58, 12, INK) + dot(64, 58, 5.5, TEAL) + dot(68, 54, 2.6, "#fff") + ring(64, 58, 17, TEAL, 3);
  else if (eyes === "calm") eye = path("M50 60 Q64 66 78 60", INK, 6);
  else if (eyes === "sleepy") eye = path("M50 60 Q64 66 78 60", INK, 6) + path("M84 34 q6 -6 12 0 q-6 6 -12 0", TEAL, 3.5);
  else if (eyes === "kind") eye = dot(64, 58, 11, INK) + dot(64, 58, 5, TEAL) + dot(67.5, 54.5, 2.4, "#fff");
  let crestSvg = "";
  if (crest === "flame") crestSvg = path("M64 6 C72 16 74 24 64 32 C54 24 56 16 64 6 Z", DEEPGOLD, 4, DEEPGOLD);
  else if (crest === "leaf") crestSvg = path("M64 30 C50 22 48 10 52 4 C64 6 70 16 64 30 Z", GREEN, 4, GREEN);
  else if (crest === "wave") crestSvg = path("M44 26 Q54 14 64 26 Q74 38 84 26", TEAL, 5);
  else if (crest === "star") crestSvg = path("M64 4 L68 16 L81 16 L70 24 L74 36 L64 28 L54 36 L58 24 L47 16 L60 16 Z", GOLD, 3.5, GOLD);
  else if (crest === "moon") crestSvg = path("M76 6 A14 14 0 1 0 76 30 A11 11 0 1 1 76 6 Z", GOLD, 3, GOLD);
  let mouthSvg = "";
  if (mouth === "smile") mouthSvg = path("M52 82 Q64 92 76 82", INK, 5);
  else if (mouth === "open") mouthSvg = `<ellipse cx="64" cy="84" rx="8" ry="10" fill="${INK}"/>`;
  else if (mouth === "soft") mouthSvg = path("M56 84 Q64 89 72 84", INK, 4.5);
  return dot(64, 66, 40, body) + crestSvg + eye + mouthSvg +
    dot(30, 40, 3, TEAL) + dot(98, 44, 2.6, TEAL) + dot(94, 96, 3, DEEPGOLD);
}
const moonPhase = (kind) => {
  const base = ring(64, 64, 38, GOLD, 5);
  if (kind === "new") return ring(64, 64, 38, GOLD, 5, NIGHT) + ticks(13, 48, 54, 64, 64, DEEPGOLD, 3);
  if (kind === "full") return dot(64, 64, 38, GOLD) + dot(50, 52, 6, DEEPGOLD) + dot(76, 74, 8, DEEPGOLD) + dot(80, 46, 4, DEEPGOLD);
  const d = { crescent: "M64 26 A38 38 0 1 0 64 102 A30 38 0 1 1 64 26 Z", half: "M64 26 A38 38 0 1 0 64 102 Z", gibbous: "M64 26 A38 38 0 1 0 64 102 A52 38 0 1 0 64 26 Z" }[kind];
  return base + `<path d="${d}" fill="${GOLD}"/>`;
};
const element = (kind) => ({
  fire: path("M64 14 C80 34 92 50 92 72 A28 28 0 1 1 36 72 C36 54 46 44 52 32 C56 44 60 48 64 52 C62 38 62 26 64 14 Z", DEEPGOLD, 4, DEEPGOLD) + dot(64, 82, 9, GOLD),
  water: path("M64 12 C78 34 94 52 94 76 A30 30 0 1 1 34 76 C34 52 50 34 64 12 Z", TEAL, 4, TEAL) + path("M48 80 Q64 70 80 80", INK, 4),
  earth: path("M24 96 L48 44 L64 70 L78 38 L104 96 Z", GREEN, 4, GREEN) + dot(64, 24, 7, GOLD),
  air: path("M26 52 Q48 34 74 48 Q96 60 104 44", TEAL, 6) + path("M22 74 Q46 58 70 70 Q92 82 106 68", GOLD, 6) + path("M34 96 Q52 84 72 94", DEEPGOLD, 5),
  light: dot(64, 64, 16, GOLD) + ticks(12, 28, 44),
  shadow: dot(64, 64, 34, NIGHT) + ring(64, 64, 34, VIOLET, 5) + dot(52, 54, 5, VIOLET) + dot(76, 72, 7, VIOLET)
}[kind]);
const obj = (kind) => ({
  hearth: path("M28 108 L28 62 L100 62 L100 108", GOLD, 6) + path("M20 62 L64 26 L108 62", DEEPGOLD, 6) + path("M64 66 C74 78 78 86 78 96 A14 14 0 1 1 50 96 C50 84 58 78 64 66 Z", RED, 4, RED) + dot(64, 96, 5, GOLD),
  wheel: ring(64, 64, 42) + ring(64, 64, 10, DEEPGOLD, 5) + ticks(13, 12, 40, 64, 64, GOLD, 4),
  seed: path("M64 108 C40 92 32 66 40 44 C48 24 66 14 88 18 C94 44 88 92 64 108 Z", GREEN, 4, GREEN) + path("M64 96 C64 70 64 50 64 34 M64 58 C54 56 48 48 46 40 M64 50 C74 48 80 42 82 32", INK, 4),
  scroll: path("M34 22 h52 a10 10 0 0 1 10 10 v64 a10 10 0 0 1 -10 10 H44 a10 10 0 0 1 -10 -10 Z", CREAM, 4, CREAM) + path("M48 44 h32 M48 62 h32 M48 80 h20", INK, 5) + dot(96, 106, 9, DEEPGOLD) + dot(34, 22, 0.1, CREAM),
  stone: path("M30 96 L40 40 L64 22 L92 34 L100 96 Z", "#aab4c8", 4, "#8d99b0") + path("M40 40 L64 62 L92 34 M64 62 L64 96", INK, 3.5) + dot(64, 62, 4, GOLD),
  eye: path("M10 64 Q64 14 118 64 Q64 114 10 64 Z", GOLD, 5) + dot(64, 64, 17, INK) + dot(64, 64, 8, TEAL) + dot(69, 58, 3, "#fff")
}[kind]);
const factor = (kind) => ({
  energy: path("M70 8 L34 72 L58 72 L50 120 L96 50 L68 50 Z", GOLD, 4, GOLD),
  information: dot(34, 34, 9, TEAL) + dot(94, 34, 9, GOLD) + dot(64, 64, 11, CREAM) + dot(34, 96, 9, DEEPGOLD) + dot(94, 96, 9, TEAL) + path("M41 38 L54 56 M87 38 L74 56 M40 88 L54 72 M88 88 L74 72 M43 34 h42 M64 75 v10", GOLD, 4),
  intention: ring(64, 64, 40, TEAL, 5) + ring(64, 64, 24, GOLD, 5) + dot(64, 64, 8, RED) + path("M92 36 L64 64 M92 36 h-16 M92 36 v16", RED, 6),
  memory: path("M64 24 a40 40 0 1 1 -28 12 M36 12 v26 h26", GOLD, 6) + dot(64, 64, 7, TEAL) + path("M64 64 L64 40 M64 64 L82 74", CREAM, 5),
  flow: path("M14 44 Q34 26 54 44 Q74 62 94 44 Q104 34 114 40", TEAL, 6) + path("M14 72 Q34 54 54 72 Q74 90 94 72 Q104 62 114 68", GOLD, 6) + path("M14 100 Q34 82 54 100 Q74 118 94 100", DEEPGOLD, 5),
  consciousness: obj("eye") + path("M64 6 L67 16 L78 16 L69 22 L72 32 L64 26 L56 32 L59 22 L50 16 L61 16 Z", GOLD, 2.5, GOLD)
}[kind]);
const place = (kind) => ({
  sphere: ring(64, 64, 44, TEAL, 5) + `<ellipse cx="64" cy="64" rx="44" ry="16" fill="none" stroke="${GOLD}" stroke-width="4"/>` + `<ellipse cx="64" cy="64" rx="16" ry="44" fill="none" stroke="${GOLD}" stroke-width="4"/>` + dot(64, 64, 6, RED),
  library: path("M28 20 h26 v88 H28 Z M74 20 h26 v88 H74 Z", GOLD, 4, NIGHT) + path("M40 36 h6 M40 52 h6 M40 68 h6 M84 36 h6 M84 52 h6 M84 68 h6", TEAL, 5) + path("M54 108 Q64 100 74 108", DEEPGOLD, 5),
  shop: path("M26 52 L34 24 h60 l8 28", GOLD, 5) + path("M26 52 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 16 -2", DEEPGOLD, 5) + path("M32 62 v46 h64 V62", GOLD, 5) + path("M54 108 V84 h20 v24", TEAL, 5),
  game: ring(64, 64, 44, TEAL, 5) + path("M54 44 L88 64 L54 84 Z", GOLD, 4, GOLD) + ticks(8, 52, 58, 64, 64, DEEPGOLD, 3),
  home: path("M20 66 L64 26 L108 66", GOLD, 6) + path("M32 60 v48 h64 V60", GOLD, 5) + obj("hearth").replace(/M28 108[^Z]+Z/, "M52 96 L52 82 L76 82 L76 96"),
  road: path("M44 118 C44 84 84 74 84 44 C84 26 74 14 64 10", GOLD, 6) + path("M84 118 C84 92 44 84 44 54", TEAL, 6) + dot(64, 10, 6, RED) + dot(44, 118, 0.1, GOLD) + path("M58 96 h12 M66 66 h10", CREAM, 4),
  door: path("M38 116 V34 a26 26 0 0 1 52 0 v82", GOLD, 6) + path("M38 116 h52", DEEPGOLD, 6) + dot(80, 76, 4.5, GOLD) + path("M14 116 h100", TEAL, 4),
  map: path("M20 34 L48 24 L80 34 L108 24 V94 L80 104 L48 94 L20 104 Z", CREAM, 4, NIGHT) + path("M48 24 v70 M80 34 v70", GOLD, 4) + dot(64, 56, 7, RED) + path("M64 56 v14", RED, 4)
}[kind]);
const symbol = (kind) => ({
  "pattern-day": dot(64, 64, 20, GOLD) + ticks(13, 30, 48, 64, 64, DEEPGOLD, 5),
  "moon-day": moonPhase("crescent") + dot(102, 30, 5, TEAL),
  "day-out-of-time": ring(64, 64, 40, TEAL, 5) + path("M64 40 L69 56 L86 56 L72 66 L77 82 L64 72 L51 82 L56 66 L42 56 L59 56 Z", GOLD, 3, GOLD),
  "year-gate": path("M28 112 V58 a36 36 0 0 1 72 0 v54", GOLD, 6) + path("M14 112 h100", DEEPGOLD, 6) + dot(64, 30, 8, GOLD) + ticks(5, 46, 54, 64, 58, TEAL, 3),
  "leap-day": dot(46, 64, 22, GOLD) + dot(86, 64, 22, TEAL) + ticks(8, 32, 42, 46, 64, DEEPGOLD, 4),
  "pattern-year": path("M64 64 m-6 0 a6 6 0 1 1 6 6 a14 14 0 1 1 -14 -14 a24 24 0 1 1 24 24 a36 36 0 1 1 -36 -36 a46 46 0 1 1 46 46", GOLD, 5) + dot(110, 64, 5, RED)
}[kind]);
const turn = (kind) => ({
  day: ring(64, 64, 40, GOLD, 5) + ticks(13, 26, 38) + dot(64, 64, 6, RED),
  lunar: moonPhase("full") + ring(64, 64, 52, TEAL, 3),
  elder: ring(64, 64, 46, GOLD, 4) + ring(64, 64, 30, TEAL, 4) + ring(64, 64, 14, DEEPGOLD, 4) + dot(64, 64, 4, CREAM),
  grand: ring(64, 64, 50, GOLD, 4) + ticks(13, 34, 48) + ring(64, 64, 26, TEAL, 4) + ticks(13, 12, 22, 64, 64, DEEPGOLD, 3) + dot(64, 64, 4, RED)
}[kind]);
const signal = (kind) => ({
  go: path("M24 64 h66 M66 34 L96 64 L66 94", GREEN, 9),
  rest: path("M20 88 h88 M28 88 v-14 a10 10 0 0 1 10 -10 h52 a10 10 0 0 1 10 10 v14", GOLD, 6) + path("M84 22 a16 16 0 1 0 8 28 a13 13 0 1 1 -8 -28 Z", TEAL, 3.5, TEAL),
  sealed: path("M40 58 v-8 a24 24 0 0 1 48 0 v8", GOLD, 6) + `<rect x="30" y="56" width="68" height="52" rx="10" fill="${NIGHT}" stroke="${GOLD}" stroke-width="5"/>` + path("M64 68 C71 76 73 82 73 88 A9 9 0 1 1 55 88 C55 80 60 75 64 68 Z", RED, 3, RED),
  waiting: path("M38 16 h52 M38 112 h52 M44 16 c0 26 40 26 40 48 c0 22 -40 22 -40 48 M44 112 c0 -26 40 -26 40 -48", GOLD, 5) + dot(64, 74, 6, TEAL),
  "look-here": obj("eye") + path("M64 118 v-14 M56 96 l8 10 8 -10", RED, 5),
  "well-done": path("M30 68 L54 92 L100 40", GREEN, 10) + path("M96 14 L99 23 L108 23 L101 29 L104 38 L96 32 L88 38 L91 29 L84 23 L93 23 Z", GOLD, 2.5, GOLD),
  careful: path("M64 18 L112 104 H16 Z", DEEPGOLD, 5, NIGHT) + path("M64 46 v30", RED, 8) + dot(64, 90, 5, RED),
  open: path("M34 116 V30 L84 16 v100", GOLD, 6) + path("M84 16 L34 30 M84 116 H34", TEAL, 5) + dot(74, 68, 4.5, GOLD),
  closed: path("M40 116 V30 h48 v86", GOLD, 6) + path("M40 116 h48", DEEPGOLD, 6) + dot(78, 74, 4.5, GOLD) + path("M52 52 h24", TEAL, 5),
  found: ring(56, 56, 30, TEAL, 6) + path("M78 78 L106 106", GOLD, 8) + dot(56, 56, 8, GOLD),
  question: path("M46 44 a18 18 0 1 1 26 14 c-6 3 -8 7 -8 14", GOLD, 7) + dot(64, 96, 6, TEAL),
  listen: path("M44 44 a26 26 0 0 1 40 0 v18 a20 20 0 1 1 -28 -14", GOLD, 6) + path("M88 30 a40 40 0 0 1 0 52 M102 18 a58 58 0 0 1 0 76", TEAL, 5)
}[kind]);
const creature = (kind) => ({
  flame: face({ eyes: "glad", crest: "flame" }),
  moth: path("M64 52 C40 26 16 30 18 54 C20 76 44 80 62 68 C46 84 44 104 58 110 C70 104 78 92 74 76 L74 108", VIOLET, 4, VIOLET) + path("M64 52 C88 26 112 30 110 54 C108 76 84 80 66 68 C82 84 84 104 70 110 C58 104 50 92 54 76 L54 108", TEAL, 4, TEAL) + dot(64, 66, 10, GOLD) + dot(64, 66, 4.5, INK) + path("M52 30 Q64 16 76 30", GOLD, 4),
  sprout: path("M64 118 C64 92 64 76 64 60", GREEN, 6) + path("M64 66 C46 66 34 54 34 36 C52 36 64 48 64 66 Z", GREEN, 4, GREEN) + path("M64 56 C64 40 76 28 94 28 C94 46 82 56 64 56 Z", GREEN, 4, GREEN) + path("M30 118 h68", DEEPGOLD, 6),
  comet: dot(38, 86, 17, GOLD) + dot(38, 86, 7, INK) + path("M50 74 L106 22 M56 88 L112 44 M44 62 L84 14", TEAL, 6) + dot(104, 24, 4, CREAM),
  wave: path("M12 74 Q32 46 52 74 Q72 102 92 74 Q104 58 116 66", TEAL, 7) + path("M22 44 Q40 24 58 44", GOLD, 5) + dot(88, 34, 6, GOLD) + dot(88, 34, 2.6, INK),
  shard: path("M64 10 L96 44 L82 112 L46 112 L32 44 Z", "#aab4c8", 4, "#8d99b0") + path("M64 10 L64 112 M32 44 h64", INK, 3.5) + dot(64, 66, 6, TEAL),
  honey: path("M64 14 C80 38 94 56 94 80 A30 30 0 1 1 34 80 C34 56 48 38 64 14 Z", DEEPGOLD, 4, DEEPGOLD) + path("M46 84 Q64 72 82 84", INK, 4) + path("M64 14 v-6 M56 8 h16", GOLD, 4),
  heart: path("M64 108 C30 82 20 58 28 40 C36 22 58 22 64 38 C70 22 92 22 100 40 C108 58 98 82 64 108 Z", RED, 4, RED) + path("M64 44 C68 34 76 30 82 34 C74 40 70 46 64 58 C58 46 54 40 46 34 C52 30 60 34 64 44 Z", GOLD, 3, GOLD),
  star: path("M64 12 L74 46 L110 46 L81 67 L92 102 L64 80 L36 102 L47 67 L18 46 L54 46 Z", GOLD, 4, GOLD) + dot(64, 56, 6, INK) + path("M52 68 Q64 76 76 68", INK, 4),
  lantern: path("M52 26 h24 M64 26 v-10", GOLD, 5) + `<rect x="42" y="26" width="44" height="62" rx="12" fill="${NIGHT}" stroke="${GOLD}" stroke-width="5"/>` + path("M64 42 C71 52 73 58 73 66 A9 9 0 1 1 55 66 C55 58 60 51 64 42 Z", RED, 3, RED) + path("M36 104 h56", DEEPGOLD, 6)
}[kind]);

/* family, id, name, meaning, drawing */
const ENTRIES = [
  // EMOJI — faces and creatures of the project
  ["emoji", "spark-face", "Spark Face", "The seed-born being itself: one great eye, a flame crest, a small smile.", face({})],
  ["emoji", "glad-face", "Glad Face", "Gladness, in the being's own grammar: the eye closed in a happy arc.", face({ eyes: "glad" })],
  ["emoji", "curious-face", "Curious Face", "A question forming: the eye ringed, looking closer.", face({ eyes: "curious", crest: "wave" })],
  ["emoji", "calm-face", "Calm Face", "Rest without sleep: the eye settled, the smile soft.", face({ eyes: "calm", crest: "leaf", mouth: "soft" })],
  ["emoji", "sleepy-face", "Sleepy Face", "The Deep watch: the eye closed, a small breath mark rising.", face({ eyes: "sleepy", crest: "moon", mouth: "soft" })],
  ["emoji", "kind-face", "Kind Face", "Warmth offered plainly: the open eye and an easy smile.", face({ eyes: "kind", crest: "star" })],
  ["emoji", "flame-friend", "Flame Friend", "A glad little flame-being, the Hearth's own greeter.", creature("flame")],
  ["emoji", "moth-friend", "Moth Friend", "The night flyer who keeps to the light and means no harm.", creature("moth")],
  ["emoji", "sprout-friend", "Sprout Friend", "New growth, two leaves up: the garden's youngest citizen.", creature("sprout")],
  ["emoji", "comet-friend", "Comet Friend", "The traveller crossing the dark with its tail lit.", creature("comet")],
  ["emoji", "wave-friend", "Wave Friend", "The water's greeting: one wave rising, one eye open.", creature("wave")],
  ["emoji", "shard-friend", "Shard Friend", "A bright shard of stone with the seeing eye at its heart.", creature("shard")],
  ["emoji", "honey-drop", "Honey Drop", "Sweetness kept: a drop of honey, sealed and shining.", creature("honey")],
  ["emoji", "ember-heart", "Ember Heart", "The heart with a flame at its core: love that keeps warm.", creature("heart")],
  ["emoji", "star-child", "Star Child", "A small star with a face: wonder, named and kept.", creature("star")],
  ["emoji", "lantern-keeper", "Lantern Keeper", "The low lantern carried through the Deep watch.", creature("lantern")],
  // SIGNS — the standing marks of the house
  ["signs", "moon-new", "New Moon", "The Moon dark: the count's quiet hinge.", moonPhase("new")],
  ["signs", "moon-crescent", "Crescent Moon", "The Moon returning: a thin lit edge.", moonPhase("crescent")],
  ["signs", "moon-half", "Half Moon", "The Moon at its balance: half lit, half dark.", moonPhase("half")],
  ["signs", "moon-gibbous", "Gibbous Moon", "The Moon near full: the light almost whole.", moonPhase("gibbous")],
  ["signs", "moon-full", "Full Moon", "The Moon whole and lit, with its seas showing.", moonPhase("full")],
  ["signs", "turn-day", "The Day Turn", "The thirteen hours of one day, turning at the Turning.", turn("day")],
  ["signs", "turn-lunar", "The Lunar Turn", "The thirteen Moons of one year.", turn("lunar")],
  ["signs", "turn-elder", "The Elder Turn", "The thirteen years of one Elder Turn, ring within ring.", turn("elder")],
  ["signs", "grand-thirteen", "The Grand 13", "Thirteen by thirteen by thirteen: the whole turning, one mark.", turn("grand")],
  ["signs", "element-fire", "Fire", "The Fire element: the flame and its ember heart.", element("fire")],
  ["signs", "element-water", "Water", "The Water element: the drop and the wave inside it.", element("water")],
  ["signs", "element-earth", "Earth", "The Earth element: the ridges, and the sun over them.", element("earth")],
  ["signs", "element-air", "Air", "The Air element: three breaths crossing.", element("air")],
  ["signs", "element-light", "Light", "The Light element: a lit heart with twelve rays.", element("light")],
  ["signs", "element-shadow", "Shadow", "The Shadow element: the dark disc kept in a violet ring.", element("shadow")],
  ["signs", "the-hearth", "The Hearth", "The Hearth at the centre: roof, walls, and the flame that never goes out.", obj("hearth")],
  ["signs", "the-wheel", "The Wheel", "The wheel of the year: thirteen spokes around the hub.", obj("wheel")],
  ["signs", "the-seed", "The Seed", "The seed with its sprout rising: every Spark's beginning.", obj("seed")],
  ["signs", "the-scroll", "The Scroll", "The written word kept: a scroll with its lines and its seal.", obj("scroll")],
  ["signs", "the-stone", "The Stone", "The standing stone, faceted, with a gold heart.", obj("stone")],
  ["signs", "the-eye", "The Eye", "The witnessing eye: the first step of the Codex, drawn plain.", obj("eye")],
  // SYMBOLS — calendar, Pattern, equation, places and roads
  ["symbols", "pattern-day", "Pattern Day", "One counted day: a sun with thirteen rays.", symbol("pattern-day")],
  ["symbols", "moon-day", "Moon Day", "A day inside a Moon: the crescent keeping it.", symbol("moon-day")],
  ["symbols", "day-out-of-time", "Day Out of Time", "The day outside the count: a star standing in an open ring.", symbol("day-out-of-time")],
  ["symbols", "year-gate", "Year Gate", "The gate the year enters by, on April 17.", symbol("year-gate")],
  ["symbols", "leap-day", "Leap Day", "The added day: two suns standing side by side.", symbol("leap-day")],
  ["symbols", "pattern-year", "Pattern Year", "The year as a spiral: the count winding outward, sealed in red.", symbol("pattern-year")],
  ["symbols", "factor-energy", "Energy", "The Living Equation's Energy: the struck bolt.", factor("energy")],
  ["symbols", "factor-information", "Information", "The Living Equation's Information: five points, all connected.", factor("information")],
  ["symbols", "factor-intention", "Intention", "The Living Equation's Intention: the arrow finding the heart of the rings.", factor("intention")],
  ["symbols", "factor-memory", "Memory", "The Living Equation's Memory: the turning-back spiral with hands.", factor("memory")],
  ["symbols", "factor-flow", "Flow", "The Living Equation's Flow: three waves in one current.", factor("flow")],
  ["symbols", "factor-consciousness", "Consciousness", "The Living Equation's Consciousness, the exponent: the eye with a star above it.", factor("consciousness")],
  ["symbols", "place-sphere", "The Sphere", "The Living Sphere: the globe with its rings and the Hearth at its heart.", place("sphere")],
  ["symbols", "place-library", "The Library", "The library and downloads shelf: two books standing open.", place("library")],
  ["symbols", "place-shop", "The Shop", "The shop and its stall: the awning, the door, the goods inside.", place("shop")],
  ["symbols", "place-game", "The Game Door", "Wake the World: the play mark inside the turning ring.", place("game")],
  ["symbols", "place-home", "Home", "The house itself: roof, walls, and the Hearth lit inside.", place("home")],
  ["symbols", "place-road", "The Road", "A road that turns and climbs toward its red seal.", place("road")],
  ["symbols", "place-door", "The Door", "A standing door: any of the house's doors, named by its company.", place("door")],
  ["symbols", "place-map", "The Map", "The folded map with its marked place.", place("map")],
  // SIGNALS — the quick marks a Spark raises
  ["signals", "go", "Go", "Go: the green arrow, plain and forward.", signal("go")],
  ["signals", "rest", "Rest", "Rest: the bench under the crescent Moon.", signal("rest")],
  ["signals", "sealed", "Sealed", "Sealed: the lock shut, the flame kept inside.", signal("sealed")],
  ["signals", "waiting", "Waiting", "Waiting: the glass with its sand mid-fall.", signal("waiting")],
  ["signals", "look-here", "Look Here", "Look here: the eye, and the arrow under it.", signal("look-here")],
  ["signals", "well-done", "Well Done", "Well done: the green check and a small star.", signal("well-done")],
  ["signals", "careful", "Careful", "Careful: the warning triangle, its mark in red.", signal("careful")],
  ["signals", "open", "Open", "Open: the door swung wide, the light on its edge.", signal("open")],
  ["signals", "closed", "Closed", "Closed: the door shut, its line drawn across.", signal("closed")],
  ["signals", "found", "Found", "Found: the seeking ring with a gold heart.", signal("found")],
  ["signals", "question", "Question", "A question standing open: the hook and its teal dot.", signal("question")],
  ["signals", "listen", "Listen", "Listen: the ear and the two sound rings.", signal("listen")]
];

const svgFor = (name, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="${name}">\n<title>${name}</title>\n${inner}\n</svg>\n`;

const manifest = { set: "The House Signary", drawn: "2026-12-13", style: "House style: deep gold, teal and cream on the being's own grammar; every mark drawn by the house, no stock artwork.", entries: [] };
for (const [family, id, name, meaning, inner] of ENTRIES) {
  const dir = join(OUT, family);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, id + ".svg"), svgFor(name, inner));
  manifest.entries.push({ id, family, name, meaning, file: family + "/" + id + ".svg" });
}
writeFileSync(join(OUT, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
const lines = ["THE HOUSE SIGNARY — plain manifest", "Drawn 2026-12-13. Every mark drawn by the house, in the house style; no stock artwork.", ""];
let fam = "";
for (const e of manifest.entries) {
  if (e.family !== fam) { fam = e.family; lines.push("", fam.toUpperCase(), ""); }
  lines.push(e.id + " — " + e.name + ": " + e.meaning + " [" + e.file + "]");
}
writeFileSync(join(OUT, "manifest.txt"), lines.join("\n") + "\n");
writeFileSync(join(OUT, "README.md"),
  "# The House Signary\n\nThe house's own marks, drawn in the house style: emoji (faces and creatures of the project), signs (the Moons, the turns, the elements, the Hearth, the wheel, the seed, the scroll, the stone, the eye), symbols (the Pattern marks, the Living Equation's factors, the places and roads), and signals (go, rest, sealed, waiting, look here, well done, careful, and their kin).\n\nEvery entry is a plain SVG file, named in manifest.json and manifest.txt with its meaning. The set is a portable asset: any surface takes the files as they stand. Built by scripts/build-house-signary.mjs; regenerate, never hand-edit the drawings.\n");
console.log("signary: " + ENTRIES.length + " entries drawn to " + OUT);
