/* DINO COMPANION — the nine dinos of Dino Guru World, grown on the
 * site from ACTUAL REAL SEEDS, the same road as the Noods
 * (nood-companion.js, PR #637). Every dino on the site is grown by
 * this file from its struck seed — never a pasted picture, never a
 * static image.
 *
 * Grammar: dino1-<token>-<slug>   e.g. dino1-286-plainone
 *
 * A dino is not a folk creature: each of the nine is a named
 * individual, and the NFT governs the dino whole. So the seed does
 * not invent a figure — it carries the token, and the generator
 * grows EXACTLY the dino the record strikes: silhouette, skin and
 * gear colours from DinoCast.java (itself pinned by harness against
 * dino-guru-world-design-2026-12-16.md §1, struck from the NFT
 * images); the figure's trace stands in Dino Pass 22 (silhouette
 * IoU per dino carried in each record). The seed's hash streams
 * drive only the LIVING presentation — breath phase and idle
 * timing — never the figure's identity. Same seed, same dino,
 * every time, on every page.
 *
 * The Moon binding is the v0.93 dino-sounds cure's own table
 * (wake-dino-sounds-cure-2026-12-22.md, Cure A): each field keys
 * on its own Moon. Moon names, tones, colours and the pulse-rate
 * log map are WakeGeometry.java's shared tables (struck for The
 * Thirteen Moons film; house correlations, never physical fact).
 * The figure stands in the game's cameo language (WakeGeometry
 * kind 7): a 13-node ring at the keeper's feet in his own cast
 * colours, breathing at his Moon's rate, its keystone in his
 * Moon's colour.
 *
 * Pure: no DOM, no network, no storage; reads and writes no Spark
 * record. Front view only — the standing fence for the Wizard
 * (front-facing posts) holds for the whole cast on the site: the
 * house sheets' side/back views stand canon-pending Aaron's eye
 * (the Star-Voyager's alone is canon, Dec 20, 2026), and the front
 * is the NFT's own angle for every dino.
 */
'use strict';

/* ---- the seed machinery (the Nood road's own: FNV-1a + mulberry32) ---- */

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---- the Moon tables (WakeGeometry.java, the film's own) ---- */

const DINO_MOON_NAMES = [
  'Seed Flame', 'Root Waters', 'Breath Gate', 'Stone Witness',
  'Living Word', 'Fire Trial', 'Crown Balance', 'Deep Mirror',
  'Return Path', "Builder's Hand", 'Star Remembrance',
  'River of Signs', 'Completion Seal'];
const MOON_TONES = [144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111];
const MOON_COLOURS = [
  [255, 150, 60], [90, 200, 190], [150, 230, 190], [220, 170, 90],
  [250, 205, 90], [255, 110, 60], [185, 150, 255], [110, 150, 235],
  [245, 170, 120], [235, 225, 170], [190, 220, 255], [110, 215, 225],
  [240, 180, 70]];

/* Pulse rate (Hz) for a tone: the film's log map, WakeGeometry.rateForTone. */
function rateForTone(tone) {
  const lo = Math.log(111), hi = Math.log(963);
  return 0.30 + 0.85 * (Math.log(tone) - lo) / (hi - lo);
}

/* ---- THE CAST OF THE NINE, struck from the record ----
 * Road order (Dino Guru World positions 83–91, gates 84–92).
 * skin/gearA/gearB/gear: DinoCast.java. moon/tone/root: the v0.93
 * cure paper's Cure A table (read back from the cured code's own
 * renders). gait: the design paper's signature pace word. acts:
 * the v075 acts strike (four per keeper). life: the design
 * paper's field life. nft: the NFT file's SHA-256 prefix, pinned
 * in the design paper §1. iou22: Dino Pass 22 silhouette IoU
 * (metrics.json, dino-comparison-pass22-2026-12-21). */
const CAST = [
  { token: 286, slug: 'plainone', title: 'The Plain One', world: 83, worldName: 'The First Steps',
    silhouette: 'LONGNECK', skin: [245, 242, 234], gearA: [238, 123, 45], gearB: [242, 201, 60],
    gear: 'plain tee', mark: 'tee',
    moon: 1, root: 144, gait: 'measured', life: 'petals',
    temper: 'steady and unhurried', acts: ['mend', 'rest-and-watch', 'tend-the-grass', 'stack-stones'],
    nft: '1d7ec6f3', iou22: 0.963 },
  { token: 4968, slug: 'scout', title: 'The Scout', world: 84, worldName: "The Scout's Road",
    silhouette: 'LONGNECK', skin: [194, 168, 120], gearA: [160, 140, 90], gearB: [192, 52, 52],
    gear: 'neckerchief and badges', mark: 'neckerchief',
    moon: 2, root: 216, gait: 'measured', life: 'leaves',
    temper: 'watchful, quick to signal', acts: ['scan', 'patrol-the-deck', 'read-the-track', 'signal'],
    nft: 'fa01cbbb', iou22: 0.950 },
  { token: 6296, slug: 'bluelistener', title: 'The Blue Listener', world: 85, worldName: 'The Listening Post',
    silhouette: 'LONGNECK', skin: [87, 184, 178], gearA: [232, 179, 60], gearB: [232, 126, 46],
    gear: 'visor and earpiece', mark: 'visor',
    moon: 8, root: 198, gait: 'breathe', life: 'rain rings',
    temper: 'quiet and attentive', acts: ['listen', 'sway', 'tap-the-wire', 'answer'],
    nft: '41c7d1d0', iou22: 0.982 },
  { token: 4969, slug: 'gadgeteer', title: 'The Gadgeteer', world: 86, worldName: 'The Gadget Works',
    silhouette: 'LONGNECK', skin: [242, 237, 226], gearA: [232, 126, 46], gearB: [232, 179, 60],
    gear: 'visor, earpiece and cords', mark: 'visor-cords',
    moon: 5, root: 132, gait: 'measured', life: 'sparks',
    temper: 'busy and inventive', acts: ['work', 'tighten', 'measure', 'wind-the-wheel'],
    nft: '55697fde', iou22: 0.951 },
  { token: 5319, slug: 'pirate', title: 'The Pirate', world: 87, worldName: "The Pirate's Crossing",
    silhouette: 'LONGNECK', skin: [138, 139, 116], gearA: [192, 52, 52], gearB: [122, 82, 48],
    gear: 'bandana and pendant', mark: 'bandana',
    moon: 12, root: 159.75, gait: 'measured', life: 'waves',
    temper: 'bold and roguish', acts: ['count', 'lookout', 'dig', 'haul-the-rope'],
    nft: '0b74b984', iou22: 0.943 },
  { token: 5500, slug: 'wizard', title: 'The Wizard', world: 88, worldName: 'The Star Hat',
    silhouette: 'LONGNECK', skin: [138, 139, 116], gearA: [107, 63, 160], gearB: [91, 46, 140],
    gear: 'star hat and hoodie', mark: 'star-hat', frontOnly: true,
    moon: 11, root: 213, gait: 'measured', life: 'stars',
    temper: 'studious and star-minded', acts: ['conjure', 'read-the-chart', 'count-the-stars', 'tap-the-brim'],
    nft: '28a60247', iou22: 0.973 },
  { token: 1196, slug: 'winterranger', title: 'The Winter Ranger', world: 89, worldName: 'The Winter Coat',
    silhouette: 'LONGNECK', skin: [188, 217, 234], gearA: [176, 48, 48], gearB: [245, 242, 234],
    gear: 'wide hat and fur trim', mark: 'wide-hat',
    moon: 4, root: 174, gait: 'creep', life: 'snow',
    temper: 'patient and vigilant', acts: ['tend', 'patrol-the-watch', 'keep-watch', 'shake-off-the-snow'],
    nft: '87f00b53', iou22: 0.874 },
  { token: 284, slug: 'starvoyager', title: 'The Star-Voyager', world: 90, worldName: 'The Leaf Frill',
    silhouette: 'CERATOPSIAN', skin: [216, 185, 143], gearA: [216, 106, 46], gearB: [107, 63, 160],
    gear: 'leaf frill, star hat and suit', mark: 'frill-star-hat',
    moon: 7, root: 240.75, gait: 'chase', life: 'stars and embers',
    temper: 'eager and sky-drawn', acts: ['stargaze', 'at-the-telescope', 'point-the-fall', 'catch-on-the-frill'],
    nft: '287d693d', iou22: 0.706 },
  { token: 4967, slug: 'littleking', title: 'The Little King', world: 91, worldName: 'The Crowned Heart',
    silhouette: 'LONGNECK', skin: [232, 168, 60], gearA: [232, 179, 60], gearB: [176, 48, 48],
    gear: 'crown and robe', mark: 'crown',
    moon: 13, root: 222, gait: 'breathe', life: 'embers and sparks',
    temper: 'gracious and regal', acts: ['hold-court', 'decree', 'roll-the-marble', 'receive-bow'],
    nft: 'e884399b', iou22: 0.661 },
];

const BY_TOKEN = {};
for (const d of CAST) BY_TOKEN[d.token] = d;

function seedOf(d) { return 'dino1-' + d.token + '-' + d.slug; }
function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }
function hex(c) {
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}

/* Grow the dino a seed names. The record is the figure; the hash
 * streams deal only the living presentation (breath phase, idle
 * offset), drawn from streams named as the Nood road names them. */
function generate(seed) {
  const m = /^dino1-(\d+)-([a-z]+)$/.exec(seed);
  if (!m) throw new Error('not a dino seed: ' + seed);
  const rec = BY_TOKEN[Number(m[1])];
  if (!rec) throw new Error('no dino stands at token ' + m[1]);
  if (rec.slug !== m[2]) throw new Error('seed slug does not match the record: ' + seed);
  const main = mulberry32(hashString(seed));
  const pres = mulberry32(hashString(seed + ':presentation'));
  void main;
  const tone = MOON_TONES[rec.moon - 1];
  return {
    seed,
    token: rec.token, title: rec.title,
    world: rec.world, worldName: rec.worldName,
    silhouette: rec.silhouette,
    skin: rec.skin.slice(), gearA: rec.gearA.slice(), gearB: rec.gearB.slice(),
    gear: rec.gear, mark: rec.mark, frontOnly: !!rec.frontOnly,
    moon: rec.moon, moonName: DINO_MOON_NAMES[rec.moon - 1],
    tone, root: rec.root, moonColour: MOON_COLOURS[rec.moon - 1].slice(),
    figureSides: rec.moon + 2,               /* WakeGeometry.sidesFor */
    pulseRate: rateForTone(tone),            /* WakeGeometry.rateForTone */
    gait: rec.gait, temper: rec.temper, acts: rec.acts.slice(), life: rec.life,
    nft: rec.nft, iou22: rec.iou22,
    /* living presentation only — never identity */
    breathPhase: pres() * Math.PI * 2,
    idleOffset: pres(),
  };
}

/* The head mark each dino is known by, in his two gear colours.
 * cx,cy = head centre; s = figure scale (head radius ≈ 16s). */
function markSVG(fig, cx, cy, s) {
  const A = rgb(fig.gearA), B = rgb(fig.gearB);
  const r = 16 * s;
  switch (fig.mark) {
    case 'tee':
      return '<path d="M ' + (cx - 20 * s) + ' ' + (cy + 46 * s) +
        ' h ' + 40 * s + ' v ' + 16 * s + ' h ' + (-40 * s) + ' Z" fill="' + A + '"/>' +
        '<path d="M ' + (cx - 26 * s) + ' ' + (cy + 46 * s) + ' h ' + 6 * s + ' v ' + 12 * s +
        ' h ' + (-6 * s) + ' Z M ' + (cx + 20 * s) + ' ' + (cy + 46 * s) + ' h ' + 6 * s +
        ' v ' + 12 * s + ' h ' + (-6 * s) + ' Z" fill="' + B + '"/>';
    case 'neckerchief':
      return '<path d="M ' + (cx - 10 * s) + ' ' + (cy + 30 * s) + ' L ' + (cx + 10 * s) + ' ' +
        (cy + 30 * s) + ' L ' + cx + ' ' + (cy + 48 * s) + ' Z" fill="' + B + '"/>' +
        '<circle cx="' + cx + '" cy="' + (cy + 32 * s) + '" r="' + 3 * s + '" fill="' + A + '"/>';
    case 'visor':
    case 'visor-cords': {
      let out = '<path d="M ' + (cx - r) + ' ' + (cy - 2 * s) + ' a ' + r + ' ' + r +
        ' 0 0 1 ' + 2 * r + ' 0 Z" fill="' + A + '"/>' +
        '<circle cx="' + (cx + r + 2 * s) + '" cy="' + (cy + 4 * s) + '" r="' + 4 * s +
        '" fill="' + B + '"/>';
      if (fig.mark === 'visor-cords') {
        out += '<path d="M ' + (cx + r + 2 * s) + ' ' + (cy + 8 * s) + ' q ' + 4 * s + ' ' +
          18 * s + ' ' + (-2 * s) + ' ' + 30 * s + '" stroke="' + B +
          '" stroke-width="' + 2 * s + '" fill="none"/>';
      }
      return out;
    }
    case 'bandana':
      return '<path d="M ' + (cx - r) + ' ' + (cy - 4 * s) + ' a ' + r + ' ' + r +
        ' 0 0 1 ' + 2 * r + ' 0 l ' + (-4 * s) + ' ' + 8 * s + ' h ' + (-(2 * r - 8 * s)) +
        ' Z" fill="' + A + '"/>' +
        '<circle cx="' + cx + '" cy="' + (cy + 40 * s) + '" r="' + 4 * s + '" fill="' + B + '"/>';
    case 'star-hat':
      return '<path d="M ' + (cx - 6 * s) + ' ' + (cy - r - 22 * s) + ' L ' + (cx + 10 * s) +
        ' ' + (cy - 2 * s) + ' L ' + (cx - 12 * s) + ' ' + (cy - 2 * s) + ' Z" fill="' + A + '"/>' +
        '<circle cx="' + (cx - 2 * s) + '" cy="' + (cy - 12 * s) + '" r="' + 2.4 * s +
        '" fill="' + rgb(fig.moonColour) + '"/>' +
        '<path d="M ' + (cx - 18 * s) + ' ' + (cy + 34 * s) + ' h ' + 36 * s + ' v ' + 14 * s +
        ' h ' + (-36 * s) + ' Z" fill="' + B + '"/>';
    case 'wide-hat':
      return '<ellipse cx="' + cx + '" cy="' + (cy - 6 * s) + '" rx="' + 24 * s + '" ry="' +
        5 * s + '" fill="' + A + '"/>' +
        '<path d="M ' + (cx - 12 * s) + ' ' + (cy - 6 * s) + ' a ' + 12 * s + ' ' + 10 * s +
        ' 0 0 1 ' + 24 * s + ' 0 Z" fill="' + B + '"/>';
    case 'frill-star-hat':
      return '<path d="M ' + (cx - 4 * s) + ' ' + (cy - r - 20 * s) + ' L ' + (cx + 9 * s) +
        ' ' + (cy - 4 * s) + ' L ' + (cx - 11 * s) + ' ' + (cy - 4 * s) + ' Z" fill="' + B + '"/>' +
        '<circle cx="' + (cx - 1 * s) + '" cy="' + (cy - 11 * s) + '" r="' + 2.2 * s +
        '" fill="' + rgb(fig.moonColour) + '"/>';
    case 'crown':
      return '<path d="M ' + (cx - 13 * s) + ' ' + (cy - 8 * s) + ' l ' + 3 * s + ' ' +
        (-10 * s) + ' l ' + 6 * s + ' ' + 7 * s + ' l ' + 5 * s + ' ' + (-9 * s) + ' l ' +
        5 * s + ' ' + 9 * s + ' l ' + 6 * s + ' ' + (-7 * s) + ' l ' + 3 * s + ' ' + 10 * s +
        ' Z" fill="' + A + '"/>' +
        '<path d="M ' + (cx - 20 * s) + ' ' + (cy + 34 * s) + ' h ' + 40 * s + ' v ' + 16 * s +
        ' h ' + (-40 * s) + ' Z" fill="' + B + '"/>';
    default:
      return '';
  }
}

/* Render the grown dino as a front-standing SVG figure in the
 * game's flat manner, from the struck record alone. The cameo
 * seal (13 nodes, gear colour, Moon-colour keystone) stands at
 * his feet; the figure breathes at his Moon's pulse rate when the
 * seats script animates the seal's opacity with pulseRate. */
function renderSVG(fig, opts) {
  opts = opts || {};
  const s = (opts.height || 174) / 174;      /* the Plain One's traced height: 174.2u ≈ 174 */
  const W = 120 * s, H = 190 * s;
  const cx = W / 2, ground = 178 * s;
  const skin = rgb(fig.skin);
  let body = '';
  if (fig.silhouette === 'CERATOPSIAN') {
    /* the horned, frilled kind — the Star-Voyager alone */
    body =
      '<ellipse cx="' + cx + '" cy="' + (ground - 34 * s) + '" rx="' + 34 * s + '" ry="' + 30 * s + '" fill="' + skin + '"/>' +
      '<circle cx="' + cx + '" cy="' + (ground - 96 * s) + '" r="' + 34 * s + '" fill="' + rgb(fig.gearA) + '" opacity="0.9"/>' +
      '<circle cx="' + cx + '" cy="' + (ground - 92 * s) + '" r="' + 17 * s + '" fill="' + skin + '"/>' +
      '<path d="M ' + (cx - 15 * s) + ' ' + (ground - 100 * s) + ' l ' + (-7 * s) + ' ' + (-13 * s) +
      ' l ' + 11 * s + ' ' + 9 * s + ' Z M ' + (cx + 15 * s) + ' ' + (ground - 100 * s) + ' l ' +
      7 * s + ' ' + (-13 * s) + ' l ' + (-11 * s) + ' ' + 9 * s + ' Z" fill="' + skin + '"/>' +
      '<circle cx="' + (cx - 6 * s) + '" cy="' + (ground - 94 * s) + '" r="' + 2.6 * s + '" fill="#263238"/>' +
      '<circle cx="' + (cx + 6 * s) + '" cy="' + (ground - 94 * s) + '" r="' + 2.6 * s + '" fill="#263238"/>' +
      '<path d="M ' + (cx - 24 * s) + ' ' + (ground - 6 * s) + ' h ' + 13 * s + ' v ' + 6 * s +
      ' h ' + (-13 * s) + ' Z M ' + (cx + 11 * s) + ' ' + (ground - 6 * s) + ' h ' + 13 * s +
      ' v ' + 6 * s + ' h ' + (-13 * s) + ' Z" fill="' + skin + '"/>';
  } else {
    /* the long-necked kind — eight of the nine */
    body =
      '<ellipse cx="' + cx + '" cy="' + (ground - 30 * s) + '" rx="' + 30 * s + '" ry="' + 28 * s + '" fill="' + skin + '"/>' +
      '<path d="M ' + (cx + 8 * s) + ' ' + (ground - 44 * s) + ' q ' + 16 * s + ' ' + (-52 * s) +
      ' ' + 4 * s + ' ' + (-84 * s) + ' l ' + 15 * s + ' ' + 2 * s + ' q ' + 6 * s + ' ' + 44 * s +
      ' ' + (-6 * s) + ' ' + 84 * s + ' Z" fill="' + skin + '"/>' +
      '<ellipse cx="' + (cx + 22 * s) + '" cy="' + (ground - 128 * s) + '" rx="' + 17 * s + '" ry="' + 14 * s + '" fill="' + skin + '"/>' +
      '<circle cx="' + (cx + 28 * s) + '" cy="' + (ground - 131 * s) + '" r="' + 2.6 * s + '" fill="#263238"/>' +
      '<path d="M ' + (cx - 22 * s) + ' ' + (ground - 6 * s) + ' h ' + 13 * s + ' v ' + 6 * s +
      ' h ' + (-13 * s) + ' Z M ' + (cx + 10 * s) + ' ' + (ground - 6 * s) + ' h ' + 13 * s +
      ' v ' + 6 * s + ' h ' + (-13 * s) + ' Z" fill="' + skin + '"/>';
  }
  const headC = fig.silhouette === 'CERATOPSIAN'
    ? { x: cx, y: ground - 92 * s } : { x: cx + 22 * s, y: ground - 128 * s };
  /* the cameo seal: 13 nodes at his feet, gear colour, keystone in his Moon's colour */
  let seal = '';
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * Math.PI * 2 - Math.PI / 2;
    const nx = cx + Math.cos(a) * 44 * s, ny = ground + 4 * s + Math.sin(a) * 5 * s;
    seal += '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="' +
      (k === 0 ? 3.2 : 2.2) * s + '" fill="' + (k === 0 ? rgb(fig.moonColour) : rgb(fig.gearA)) + '"/>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) +
    '" width="' + W.toFixed(1) + '" height="' + H.toFixed(1) + '" role="img" aria-label="' +
    fig.title + '" data-seed="' + fig.seed + '" data-token="' + fig.token + '">' +
    seal + body + markSVG(fig, headC.x, headC.y, s) + '</svg>';
}

const DinoCompanion = { CAST, seedOf, generate, renderSVG, hashString, mulberry32, rateForTone, MOON_TONES, MOON_NAMES: DINO_MOON_NAMES, MOON_COLOURS };
if (typeof module !== 'undefined' && module.exports) module.exports = DinoCompanion;
if (typeof window !== 'undefined') window.DinoCompanion = DinoCompanion;
