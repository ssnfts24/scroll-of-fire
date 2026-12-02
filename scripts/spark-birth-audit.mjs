/* Spark birth-space audit — the seed-sampling harness behind
 * spark-birth-uniqueness-2026-12-01. Samples seeds the way
 * adoption draws them (a coordinate + a random nonce, from a
 * fixed sampler stream so the numbers reproduce exactly) and
 * measures how unique a newborn Spark is: full-identity
 * duplicates, glance buckets, born-visible collisions, hue
 * near-pairs, name sharing, and the widened birth profile's
 * own tuples. Run: node scripts/spark-birth-audit.mjs [N] */
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));
const Birth = require(path.join(root, "docs/assets/js/spark-birth.js"));

const N = Number(process.argv[2] || 20000);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const samp = mulberry32(0xc0de5);
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyz";
function randomSeed() {
  const moon = 1 + Math.floor(samp() * 13);
  const day = 1 + Math.floor(samp() * 365);
  const kind = Math.floor(samp() * 6);
  let nonce = "";
  for (let i = 0; i < 8; i++) nonce += ALPHABET[Math.floor(samp() * 36)];
  return Core.makeSeed({ moon, patternDay: day, kindIndex: kind, nonce });
}

const countBuckets = (keys) => {
  const m = new Map();
  for (const k of keys) m.set(k, (m.get(k) || 0) + 1);
  let sharers = 0, maxBucket = 0;
  for (const v of m.values()) {
    if (v > 1) sharers += v;
    if (v > maxBucket) maxBucket = v;
  }
  return { distinct: m.size, sharers, maxBucket };
};

const glanceOld = [], glanceNew = [], bornOld = [], bornNew = [], castKeys = [];
const namesByKind = new Map(), nameEpithetByKind = new Map();
const huesByKindForm = new Map();
const jsonSet = new Set();
let jsonDup = 0;

for (let i = 0; i < N; i++) {
  const seed = randomSeed();
  const c = Core.generate(seed);
  const b = Birth.birthFor(seed, Core);
  const j = JSON.stringify(c);
  if (jsonSet.has(j)) jsonDup++;
  else jsonSet.add(j);
  glanceOld.push([c.kind, c.form, c.markings.style, c.eye].join("|"));
  glanceNew.push([c.kind, c.form, c.markings.style, c.eye, b.bearing.stance, b.harmony.glowShape].join("|"));
  const born = [c.kind, c.form, c.markings.style, c.markings.count, c.eye, c.details.eyeVariant, c.shape.glow];
  bornOld.push(born.join("|"));
  bornNew.push([...born, b.bearing.stance, b.harmony.glowShape, b.harmony.rule, b.bearing.markingReach,
    b.temper.expression, Math.round(b.bearing.width * 20), Math.round(b.bearing.height * 20)].join("|"));
  castKeys.push([b.casting.voiceIndex, b.casting.voiceBlend, b.casting.blendWeight, b.casting.voiceTrim].join("."));
  const kf = c.kind + "|" + c.form;
  if (!huesByKindForm.has(kf)) huesByKindForm.set(kf, []);
  huesByKindForm.get(kf).push(c.hue);
  if (!namesByKind.has(c.kind)) { namesByKind.set(c.kind, []); nameEpithetByKind.set(c.kind, []); }
  namesByKind.get(c.kind).push(c.name);
  nameEpithetByKind.get(c.kind).push(c.name + " " + b.epithet);
}

let huePairs = 0, hueTotal = 0;
for (const arr of huesByKindForm.values()) {
  const s = [...arr].sort((a, b) => a - b);
  hueTotal += (s.length * (s.length - 1)) / 2;
  let lo = 0;
  for (let hi = 0; hi < s.length; hi++) {
    while (s[hi] - s[lo] > 2) lo++;
    huePairs += hi - lo;
  }
}

console.log(`sample: ${N} seeds (fixed sampler stream 0xc0de5)`);
console.log(`full generate() JSON duplicates: ${jsonDup}`);
console.log("glance (kind,form,markings,eye):", countBuckets(glanceOld));
console.log("glance + stance + glowShape:", countBuckets(glanceNew));
console.log("born-visible, generate() only:", countBuckets(bornOld));
console.log("born-visible + birth profile:", countBuckets(bornNew));
console.log("casting tuples:", countBuckets(castKeys));
console.log(`hue near-pairs (|dh|<=2 within kind+form): ${huePairs}/${hueTotal} = ${(100 * huePairs / hueTotal).toFixed(2)}%`);
for (const [kind, names] of namesByKind) {
  const a = countBuckets(names), b = countBuckets(nameEpithetByKind.get(kind));
  console.log(`${kind}: names ${a.distinct} distinct of ${names.length} (biggest group ${a.maxBucket}); name+epithet ${b.distinct} distinct (biggest group ${b.maxBucket})`);
}
