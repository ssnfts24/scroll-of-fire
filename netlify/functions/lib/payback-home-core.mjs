"use strict";
/*
 * THE PAYBACK BRIDGE (Dec 19, 2026 — Aaron's ruling: "The
 * home learns PayBack's envelope").
 *
 * PayBack's sync payload is its own sealed envelope —
 * { format:"payback-home-sync", formatVersion:1,
 *   rules:<payback-profile text>, record:<PayBack Whole
 *   Record text> } — not the family's canonical text
 * record the standing spark-home validates. Until today
 * the home refused that envelope whole (REFUSED_HOME),
 * so no PayBack round could ever land. This module is
 * the home learning the envelope, on the home side:
 *
 *   - the envelope is parsed and proven WHOLE here,
 *     by the same law the app applies: the profile must
 *     import, and the record must pass THE SPARK UPDATE
 *     GATE — seal verified (FNV-1a over the canonical
 *     body, base-36), and the stored identity and birth
 *     papers agreeing field for field with what the
 *     seed itself derives. The derivation below is a
 *     draw-for-draw port of PayBack's SparkDerivation
 *     (itself proven draw-for-draw against the estate's
 *     engine), and the site battery runs it against
 *     fixtures the Java core itself struck.
 *   - the union runs HERE, home-side, additions-only,
 *     mirroring SyncEnvelope.union rule for rule: rule
 *     classifications and differentials join by name,
 *     carried goods/cards/honours join by name with the
 *     honester origin kept, and the union record is
 *     re-proven through the Gate before it is stored
 *     or returned. Two different Sparks never union —
 *     that is a refusal (409), not a merge.
 *   - PayBack's compose is UNTOUCHED: the record that
 *     comes back is in PayBack's own sealed shape, and
 *     the app Gate-proves it again on adoption, exactly
 *     as it always has.
 *
 * THE CARRIAGE is the one door: the round rides the
 * keeper's accounts session (the session the app earned
 * by spending the account page's one-time app code at
 * the accounts door — Strike 1). No typed home key
 * stands anywhere on this road: the session names the
 * account, the account id keys the home's PayBack seat,
 * and the seat is deleted with the account.
 *
 * Storage: the accounts store gains one seat per
 * account — getPaybackHome / putPaybackHome — holding
 * { accountId, seed, text, updatedAt }: the standing
 * envelope text, verbatim as this module struck it.
 */

import { readSessionChecked } from "./accounts-core.mjs";

export const PAYBACK_FORMAT = "payback-home-sync";
export const PAYBACK_FORMAT_VERSION = 1;

/* ================= PayBack's Json.write, mirrored =================
 * Compact, insertion-ordered, integral doubles written
 * as longs — the byte shape the seal is struck over. */
export function paybackJsonWrite(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("payback-json-number");
    if (Number.isInteger(value)) return String(value);
    return String(value);
  }
  if (Array.isArray(value)) {
    return "[" + value.map(paybackJsonWrite).join(",") + "]";
  }
  if (typeof value === "object") {
    const parts = [];
    for (const [k, v] of Object.entries(value)) {
      parts.push(JSON.stringify(k) + ":" + paybackJsonWrite(v));
    }
    return "{" + parts.join(",") + "}";
  }
  throw new Error("payback-json-shape");
}

function parseJsonObject(text) {
  if (typeof text !== "string") return null;
  try {
    const v = JSON.parse(text.trim());
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/* Java's typed accessors, mirrored: strings or null,
 * numbers truncated the way longValue() truncates. */
function jstr(m, key, fallback) {
  const v = m ? m[key] : undefined;
  if (typeof v === "string") return v;
  return fallback === undefined ? null : fallback;
}
function jlng(m, key, fallback) {
  const v = m ? m[key] : undefined;
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  return fallback === undefined ? null : fallback;
}
function jnum(m, key) {
  const v = m ? m[key] : undefined;
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
function jbool(m, key, fallback) {
  const v = m ? m[key] : undefined;
  return typeof v === "boolean" ? v : fallback;
}
function jarr(m, key) {
  const v = m ? m[key] : undefined;
  return Array.isArray(v) ? v : [];
}
function jobj(m, key) {
  const v = m ? m[key] : undefined;
  return v && typeof v === "object" && !Array.isArray(v) ? v : null;
}

/* ================= the derivation, draw for draw ================= */

export function sparkHash(text) {
  let h = 0x811c9dc5 | 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

class Rand {
  constructor(seedNum) { this.a = seedNum | 0; }
  next() {
    this.a = (this.a + 0x6d2b79f5) | 0;
    let t = Math.imul(this.a ^ (this.a >>> 15), 1 | this.a);
    t = ((t + Math.imul(t ^ (t >>> 7), 61 | t)) | 0) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296.0;
  }
  pick(n) { return Math.floor(this.next() * n); }
}

const KINDS = [
  { id: "fire", name: "Fire", temperament: "bold", line: "Quick to start, warm to sit beside.", hueLo: 14, hueHi: 38 },
  { id: "water", name: "Water", temperament: "gentle", line: "Calm on the surface, deep underneath.", hueLo: 188, hueHi: 214 },
  { id: "shadow", name: "Shadow", temperament: "quiet", line: "Notices what the light walks past.", hueLo: 258, hueHi: 286 },
  { id: "air", name: "Air", temperament: "curious", line: "Always halfway to the next question.", hueLo: 168, hueHi: 196 },
  { id: "earth", name: "Earth", temperament: "steady", line: "Slow to move, hard to shake.", hueLo: 84, hueHi: 128 },
  { id: "light", name: "Light", temperament: "bright", line: "First up, and glad about it.", hueLo: 42, hueHi: 56 },
];
const FORMS = ["orb", "comet", "sprout", "shard", "wave", "moth"];
const MARKINGS = ["rings", "speckles", "seam", "stripes", "stars"];
const EYES = ["round", "half", "bright"];
const CRESTS = ["none", "flame", "leaf", "halo", "curl"];
const TRAITS = ["keeps good notes", "hums at low hours", "collects small stones",
  "asks one more question", "remembers every door", "likes high shelves", "watches the weather",
  "guards the quiet", "counts the moons", "follows old maps"];
const NAME_OPENERS = [
  ["Ka", "Em", "Sol", "Py", "Rav", "Ash"],
  ["Mi", "Lu", "Na", "Sel", "On", "Tha"],
  ["Ve", "No", "Um", "Se", "Ka", "Lo"],
  ["Ae", "Wi", "Ze", "Si", "Fa", "Or"],
  ["Te", "Ga", "Ro", "An", "Du", "Ma"],
  ["Lu", "A", "So", "Ra", "Eli", "No"],
];
const NAME_MIDDLES = ["a", "e", "i", "o", "li", "ra", "mi", "an"];
const NAME_CLOSERS = ["ra", "m", "th", "lo", "ri", "n", "sha", "el", "or", "mi", "ka", "ven"];

function sparkHsl(h, s, l) {
  return `hsl(${Math.round(h)} ${Math.round(s)}% ${Math.round(l)}%)`;
}

export function parseSeed(seed) {
  if (typeof seed !== "string") return null;
  const parts = seed.split("-");
  if (parts.length !== 5 || parts[0] !== "spark1") return null;
  const moon = Number(parts[1]);
  const day = Number(parts[2]);
  const kindIndex = Number(parts[3]);
  if (!Number.isInteger(moon) || !Number.isInteger(day) || !Number.isInteger(kindIndex)) return null;
  if (String(moon) !== parts[1].replace(/^0+(?=\d)/, "") && Number(parts[1]) !== moon) return null;
  if (moon < 0 || moon > 13) return null;
  if (day < 1 || day > 365) return null;
  if (kindIndex < 0 || kindIndex >= KINDS.length) return null;
  if (!parts[4]) return null;
  return { moon: moon === 0 ? null : moon, patternDay: day, kindIndex, nonce: parts[4] };
}

function seedName(seed, kindId) {
  const rand = new Rand(sparkHash(seed + ":name"));
  let ki = 5;
  for (let i = 0; i < KINDS.length; i++) if (KINDS[i].id === kindId) ki = i;
  const openers = NAME_OPENERS[ki];
  let name = openers[Math.floor(rand.next() * openers.length)];
  if (rand.next() < 0.45) name += NAME_MIDDLES[Math.floor(rand.next() * NAME_MIDDLES.length)];
  name += NAME_CLOSERS[Math.floor(rand.next() * NAME_CLOSERS.length)];
  return name;
}

/** generate(), ported draw for draw. Null when the seed does not parse. */
export function generateIdentity(seed) {
  const parsed = parseSeed(seed);
  if (!parsed) return null;
  const rand = new Rand(sparkHash(seed));
  const kind = KINDS[parsed.kindIndex];
  const hue = kind.hueLo + rand.next() * (kind.hueHi - kind.hueLo);
  const accentHue = hue + 30 + rand.next() * 40;
  const out = {};
  out.seed = seed;
  out.kind = kind.id;
  out.kindName = kind.name;
  out.kindLine = kind.line;
  out.temperament = kind.temperament;
  out.hue = Math.round(hue);
  out.trait = TRAITS[Math.floor(rand.next() * TRAITS.length)];
  out.form = FORMS[Math.floor(rand.next() * FORMS.length)];
  const markingStyle = MARKINGS[Math.floor(rand.next() * MARKINGS.length)];
  const markingCount = 2 + Math.floor(rand.next() * 4);
  out.eye = EYES[Math.floor(rand.next() * EYES.length)];
  out.crest = CRESTS[Math.floor(rand.next() * CRESTS.length)];
  const paletteBody = sparkHsl(hue, 62 + rand.next() * 18, 52 + rand.next() * 12);
  const paletteGlow = sparkHsl(hue, 85, 68 + rand.next() * 10);
  const paletteAccent = sparkHsl(accentHue, 72, 60 + rand.next() * 10);
  out.birthMoon = parsed.moon;
  out.birthPatternDay = parsed.patternDay;
  out.name = seedName(seed, kind.id);
  const r2 = new Rand(sparkHash(seed + ":shape"));
  const shapeSize = Math.round((0.85 + r2.next() * 0.33) * 100) / 100.0;
  const shapeGlow = ["soft", "bright", "deep"][Math.floor(r2.next() * 3)];
  const shapeGait = ["stroll", "drift", "hop"][Math.floor(r2.next() * 3)];
  const shapePace = Math.round((0.9 + r2.next() * 0.2) * 100) / 100.0;
  const r3 = new Rand(sparkHash(seed + ":detail"));
  const detailCrestStyle = ["tuft", "horns", "fin", "halo", "leaf", "plain"][Math.floor(r3.next() * 6)];
  const detailEars = ["fins", "tufts", "points", "none"][Math.floor(r3.next() * 4)];
  const detailTrail = ["wisp", "ribbon", "sparkles", "none"][Math.floor(r3.next() * 4)];
  const detailCheeks = ["glow", "blush", "freckles", "none"][Math.floor(r3.next() * 4)];
  const detailPattern = ["speckles", "bands", "belly", "none"][Math.floor(r3.next() * 4)];
  const detailDensity = Math.round((0.7 + r3.next() * 0.6) * 100) / 100.0;
  const detailEyeVariant = ["sparkle", "lash", "ring", "plain"][Math.floor(r3.next() * 4)];
  // SparkIdentity.toJson()'s field order, exactly.
  return {
    seed: out.seed, kind: out.kind, kindName: out.kindName, kindLine: out.kindLine,
    temperament: out.temperament, hue: out.hue, trait: out.trait, form: out.form,
    markings: { style: markingStyle, count: markingCount },
    eye: out.eye, crest: out.crest,
    palette: { body: paletteBody, glow: paletteGlow, accent: paletteAccent },
    birthMoon: out.birthMoon, birthPatternDay: out.birthPatternDay, name: out.name,
    shape: { size: shapeSize, glow: shapeGlow, gait: shapeGait, pace: shapePace },
    details: {
      crestStyle: detailCrestStyle, ears: detailEars, trail: detailTrail,
      cheeks: detailCheeks, pattern: detailPattern, density: detailDensity,
      eyeVariant: detailEyeVariant,
    },
  };
}

const STANCES = ["upright", "leaning", "low", "reaching"];
const HARMONIES = ["analogous", "split", "triad", "duet"];
const GLOW_SHAPES = ["halo", "rays", "pool", "shimmer"];
const EXPRESSIONS = ["open", "guarded", "merry", "solemn", "wonder-eyed", "calm"];
const ENERGIES = ["quick", "even", "slow-burning"];
const IDLE_MOTIONS = ["bob", "sway", "pulse", "hover", "twirl"];
const QUIRKS = ["greets the dawn first", "leaves light in corners", "counts things twice",
  "always looks back once", "dances when unobserved", "guards the doorway kindly", "hums when it rains",
  "keeps the last word warm", "follows the keeper's shadow", "listens at walls",
  "startles at thunder, kindly", "warms cold hands", "collects echoes", "answers questions with questions",
  "remembers the birthdays of stones", "sleeps facing the door"];
const HABITS = ["a morning round", "a noon stretch", "an evening settle", "a night watch",
  "a first-light drink", "a dusk tidying", "a midday nap in the sun", "a last look at the sky"];
const GROWTH_PATHS = ["steady climb", "long ember", "quick kindling", "deep root", "wide bloom", "spiral"];
const SEASON_LEANS = ["spring", "summer", "autumn", "winter"];
const EPITHET_IMAGES = ["Low-Lantern", "First-Rain", "Ember", "Long-Echo", "Quiet-Flame",
  "Stone", "River", "Dawn", "Night-Watch", "Honey", "Ash", "Star"];
const EPITHET_ROLES = ["Keeper", "Witness", "Bearer", "Watcher", "Singer", "Gardener",
  "Scribe", "Traveller", "Mender", "Listener", "Kindler", "Friend"];

/** birthFor(), ported draw for draw. */
export function generateBirth(seed) {
  const c = generateIdentity(seed);
  if (!c) return null;
  const rb = new Rand(sparkHash(seed + ":bearing"));
  const bearingWidth = Math.round((0.86 + Math.floor(rb.next() * 29) * 0.01) * 100) / 100.0;
  const bearingHeight = Math.round((0.86 + Math.floor(rb.next() * 29) * 0.01) * 100) / 100.0;
  const bearingStance = STANCES[Math.floor(rb.next() * STANCES.length)];
  const bearingEyeSize = Math.round((0.85 + Math.floor(rb.next() * 8) * 0.05) * 100) / 100.0;
  const bearingEyeGap = Math.round((0.9 + Math.floor(rb.next() * 11) * 0.02) * 100) / 100.0;
  const bearingMarkingReach = ["close", "spread", "wide"][Math.floor(rb.next() * 3)];

  const rh = new Rand(sparkHash(seed + ":harmony"));
  const rule = HARMONIES[Math.floor(rh.next() * HARMONIES.length)];
  let a2h;
  if (rule === "split") a2h = c.hue + 150 + rh.next() * 30;
  else if (rule === "triad") a2h = c.hue + 110 + rh.next() * 20;
  else if (rule === "duet") a2h = c.hue + 168 + rh.next() * 24;
  else a2h = c.hue + 62 + rh.next() * 26;
  a2h = Math.round(a2h % 360);
  const harmonyAccent2 = sparkHsl(a2h, 66 + rh.next() * 20, 56 + rh.next() * 14);
  const harmonyValueKey = ["bright", "mid", "deep"][Math.floor(rh.next() * 3)];
  const harmonyValueShift = -8 + Math.floor(rh.next() * 17);
  const harmonyGlowShape = GLOW_SHAPES[Math.floor(rh.next() * GLOW_SHAPES.length)];

  const rt = new Rand(sparkHash(seed + ":temper"));
  const temperExpression = EXPRESSIONS[Math.floor(rt.next() * EXPRESSIONS.length)];
  const temperEnergy = ENERGIES[Math.floor(rt.next() * ENERGIES.length)];
  const temperIdleMotion = IDLE_MOTIONS[Math.floor(rt.next() * IDLE_MOTIONS.length)];

  const rq = new Rand(sparkHash(seed + ":quirk"));
  const quirk = QUIRKS[Math.floor(rq.next() * QUIRKS.length)];
  const habit = HABITS[Math.floor(rq.next() * HABITS.length)];

  const rg = new Rand(sparkHash(seed + ":growth"));
  const growthPath = GROWTH_PATHS[Math.floor(rg.next() * GROWTH_PATHS.length)];
  const growthSeasonLean = SEASON_LEANS[Math.floor(rg.next() * SEASON_LEANS.length)];

  const re = new Rand(sparkHash(seed + ":epithet"));
  const epithet = "the " + EPITHET_IMAGES[Math.floor(re.next() * EPITHET_IMAGES.length)]
    + " " + EPITHET_ROLES[Math.floor(re.next() * EPITHET_ROLES.length)];

  // SparkBirth.toJson()'s field order, exactly.
  return {
    seed,
    bearing: {
      width: bearingWidth, height: bearingHeight, stance: bearingStance,
      eyeSize: bearingEyeSize, eyeGap: bearingEyeGap, markingReach: bearingMarkingReach,
    },
    harmony: {
      rule, accent2: harmonyAccent2, valueKey: harmonyValueKey,
      valueShift: harmonyValueShift, glowShape: harmonyGlowShape,
    },
    temper: { expression: temperExpression, energy: temperEnergy, idleMotion: temperIdleMotion },
    quirk, habit,
    growth: { path: growthPath, seasonLean: growthSeasonLean },
    epithet,
  };
}

/* ================= the Whole Record, PayBack's shape =================
 * SparkIdentity.fromJson / SparkBirth.fromJson, mirrored:
 * a stored paper is read with the Java defaults and
 * written back in toJson()'s order, so the comparison
 * against the seed's own derivation is field for field,
 * exactly as the app's Gate makes it. */

function normalizeIdentity(m) {
  if (!m || typeof m !== "object" || Array.isArray(m)) return null;
  const mk = jobj(m, "markings");
  const pal = jobj(m, "palette");
  const sh = jobj(m, "shape");
  const d = jobj(m, "details");
  const bm = jlng(m, "birthMoon");
  return {
    seed: jstr(m, "seed", ""),
    kind: jstr(m, "kind", ""),
    kindName: jstr(m, "kindName", ""),
    kindLine: jstr(m, "kindLine", ""),
    temperament: jstr(m, "temperament", ""),
    hue: jlng(m, "hue", 0),
    trait: jstr(m, "trait", ""),
    form: jstr(m, "form", ""),
    markings: {
      style: mk ? jstr(mk, "style", "") : "",
      count: mk ? jlng(mk, "count", 0) : 0,
    },
    eye: jstr(m, "eye", ""),
    crest: jstr(m, "crest", ""),
    palette: {
      body: pal ? jstr(pal, "body", "") : "",
      glow: pal ? jstr(pal, "glow", "") : "",
      accent: pal ? jstr(pal, "accent", "") : "",
    },
    birthMoon: bm === null ? null : bm,
    birthPatternDay: jlng(m, "birthPatternDay", 0),
    name: jstr(m, "name", ""),
    shape: {
      size: sh ? jnum(sh, "size") : 0,
      glow: sh ? jstr(sh, "glow", "") : "",
      gait: sh ? jstr(sh, "gait", "") : "",
      pace: sh ? jnum(sh, "pace") : 0,
    },
    details: {
      crestStyle: d ? jstr(d, "crestStyle", "") : "",
      ears: d ? jstr(d, "ears", "") : "",
      trail: d ? jstr(d, "trail", "") : "",
      cheeks: d ? jstr(d, "cheeks", "") : "",
      pattern: d ? jstr(d, "pattern", "") : "",
      density: d ? jnum(d, "density") : 0,
      eyeVariant: d ? jstr(d, "eyeVariant", "") : "",
    },
  };
}

function normalizeBirth(m) {
  if (!m || typeof m !== "object" || Array.isArray(m)) return null;
  const be = jobj(m, "bearing");
  const h = jobj(m, "harmony");
  const t = jobj(m, "temper");
  const g = jobj(m, "growth");
  return {
    seed: jstr(m, "seed", ""),
    bearing: {
      width: be ? jnum(be, "width") : 0,
      height: be ? jnum(be, "height") : 0,
      stance: be ? jstr(be, "stance", "") : "",
      eyeSize: be ? jnum(be, "eyeSize") : 0,
      eyeGap: be ? jnum(be, "eyeGap") : 0,
      markingReach: be ? jstr(be, "markingReach", "") : "",
    },
    harmony: {
      rule: h ? jstr(h, "rule", "") : "",
      accent2: h ? jstr(h, "accent2", "") : "",
      valueKey: h ? jstr(h, "valueKey", "") : "",
      valueShift: h ? jlng(h, "valueShift", 0) : 0,
      glowShape: h ? jstr(h, "glowShape", "") : "",
    },
    temper: {
      expression: t ? jstr(t, "expression", "") : "",
      energy: t ? jstr(t, "energy", "") : "",
      idleMotion: t ? jstr(t, "idleMotion", "") : "",
    },
    quirk: jstr(m, "quirk", ""),
    habit: jstr(m, "habit", ""),
    growth: {
      path: g ? jstr(g, "path", "") : "",
      seasonLean: g ? jstr(g, "seasonLean", "") : "",
    },
    epithet: jstr(m, "epithet", ""),
  };
}

function readCarried(m, key) {
  const out = [];
  for (const o of jarr(m, key)) {
    if (o && typeof o === "object" && !Array.isArray(o)) {
      out.push({ name: jstr(o, "name", ""), origin: jstr(o, "origin", "") });
    }
  }
  return out;
}

function recordBody(rec) {
  return {
    record: "spark-whole-record",
    version: 1,
    seed: rec.seed,
    name: rec.name,
    purpose: rec.purpose,
    bornAt: rec.bornAt,
    bornIn: rec.bornIn,
    identity: rec.identity,
    birth: rec.birth,
    voice: rec.voice,
    personality: rec.personality,
    goods: rec.goods,
    cards: rec.cards,
    honours: rec.honours,
  };
}

function recordSeal(rec) {
  return sparkHash(paybackJsonWrite(recordBody(rec))).toString(36).toUpperCase();
}

export function recordCanonicalText(rec) {
  const body = recordBody(rec);
  body.seal = recordSeal(rec);
  return paybackJsonWrite(body);
}

/**
 * WholeRecord.fromText, mirrored: read a record whole,
 * or refuse it whole — bad shape, bad seal, an
 * unparseable seed, or stored papers that disagree
 * with the seed's own derivation. Returns the record
 * in canonical field order, or null.
 */
export function parsePaybackRecord(text) {
  const m = parseJsonObject(text);
  if (!m) return null;
  if (jstr(m, "record") !== "spark-whole-record") return null;
  const seed = jstr(m, "seed");
  if (!seed || !parseSeed(seed)) return null;
  const rec = {
    seed,
    name: jstr(m, "name", ""),
    purpose: jstr(m, "purpose", ""),
    bornAt: jlng(m, "bornAt", 0),
    bornIn: jstr(m, "bornIn", ""),
    identity: normalizeIdentity(jobj(m, "identity")),
    birth: normalizeBirth(jobj(m, "birth")),
    voice: jobj(m, "voice") || {},
    personality: jobj(m, "personality") || {},
    goods: readCarried(m, "goods"),
    cards: readCarried(m, "cards"),
    honours: readCarried(m, "honours"),
  };
  if (!rec.identity || !rec.birth) return null;
  const seal = jstr(m, "seal");
  if (!seal || seal !== recordSeal(rec)) return null;
  const derived = generateIdentity(seed);
  const derivedBirth = generateBirth(seed);
  if (paybackJsonWrite(rec.identity) !== paybackJsonWrite(derived)) return null;
  if (paybackJsonWrite(rec.birth) !== paybackJsonWrite(derivedBirth)) return null;
  if (!rec.name) return null;
  return rec;
}

/** WholeRecord.accountFor, mirrored — the Gate's accounting lines. */
export function recordAccountFor(rec) {
  const spoken = (v) => (v === null || v === undefined ? "null" : String(v));
  const out = [];
  out.push(`identity: ${rec.name}, ${rec.identity.kindName} Spark, seed ${rec.seed}`);
  out.push(`epithet: ${rec.birth.epithet}`);
  out.push(`voice: ${spoken(rec.voice.pitch)} pitch, ${spoken(rec.voice.pace)} pace, ${spoken(rec.voice.timbre)} timbre`);
  out.push(`personality: ${spoken(rec.personality.humour)} humour, ${spoken(rec.personality.leaning)}, curious about ${spoken(rec.personality.curiosity)}`);
  for (const c of rec.goods) out.push(`good: ${c.name} (from ${c.origin})`);
  for (const c of rec.cards) out.push(`card: ${c.name} (from ${c.origin})`);
  for (const c of rec.honours) out.push(`honour: ${c.name} (from ${c.origin})`);
  out.push(`carried: ${rec.goods.length} goods, ${rec.cards.length} cards, ${rec.honours.length} honours`);
  return out;
}

/* ================= the pay-rule profile, mirrored ================= */

const DIFF_KINDS = new Set(["CENTS_PER_HOUR", "PERCENT_OF_RATE"]);
const PERDIEM_BASES = new Set(["PER_DAY", "PER_HOUR"]);

function profileFromJson(m) {
  if (!m || typeof m !== "object" || Array.isArray(m)) return null;
  const p = {
    id: jstr(m, "id", ""),
    name: jstr(m, "name", ""),
    version: jstr(m, "version", "1"),
    classifications: [],
    dailyOtAfterMin: jlng(m, "dailyOtAfterMin"),
    weeklyOtAfterMin: jlng(m, "weeklyOtAfterMin"),
    otPremiumPct: jlng(m, "otPremiumPct", 50),
    dailyDtAfterMin: jlng(m, "dailyDtAfterMin"),
    dtPremiumPct: jlng(m, "dtPremiumPct", 100),
    seventhDayRule: jbool(m, "seventhDayRule", false),
    differentials: [],
    perDiem: null,
    payPeriodDays: jlng(m, "payPeriodDays", 7),
    weekStartDay: jlng(m, "weekStartDay", 1),
  };
  for (const o of jarr(m, "classifications")) {
    if (o && typeof o === "object" && !Array.isArray(o)) {
      p.classifications.push({
        name: jstr(o, "name", ""),
        rateCents: jlng(o, "rateCents", 0),
        prevailingWage: jbool(o, "prevailingWage", false),
      });
    }
  }
  for (const o of jarr(m, "differentials")) {
    if (o && typeof o === "object" && !Array.isArray(o)) {
      const kind = jstr(o, "kind", "CENTS_PER_HOUR");
      p.differentials.push({
        name: jstr(o, "name", ""),
        kind: DIFF_KINDS.has(kind) ? kind : "CENTS_PER_HOUR",
        value: jlng(o, "value", 0),
        appliesTo: jstr(o, "appliesTo", ""),
      });
    }
  }
  const pd = jobj(m, "perDiem");
  if (pd) {
    const basis = jstr(pd, "basis", "PER_DAY");
    p.perDiem = {
      amountCents: jlng(pd, "amountCents", 0),
      basis: PERDIEM_BASES.has(basis) ? basis : "PER_DAY",
      taxable: jbool(pd, "taxable", false),
    };
  }
  return p;
}

function profileToJson(p) {
  return {
    id: p.id, name: p.name, version: p.version,
    classifications: p.classifications.map((c) => ({
      name: c.name, rateCents: c.rateCents, prevailingWage: c.prevailingWage,
    })),
    dailyOtAfterMin: p.dailyOtAfterMin,
    weeklyOtAfterMin: p.weeklyOtAfterMin,
    otPremiumPct: p.otPremiumPct,
    dailyDtAfterMin: p.dailyDtAfterMin,
    dtPremiumPct: p.dtPremiumPct,
    seventhDayRule: p.seventhDayRule,
    differentials: p.differentials.map((d) => ({
      name: d.name, kind: d.kind, value: d.value, appliesTo: d.appliesTo,
    })),
    perDiem: p.perDiem ? {
      amountCents: p.perDiem.amountCents, basis: p.perDiem.basis, taxable: p.perDiem.taxable,
    } : null,
    payPeriodDays: p.payPeriodDays,
    weekStartDay: p.weekStartDay,
  };
}

/** ProfileShare.importJson, mirrored: a profile, or a refusal. */
export function parsePaybackProfile(text) {
  const env = parseJsonObject(text);
  if (!env) return null;
  if (jstr(env, "format") !== "payback-profile") return null;
  const profile = profileFromJson(jobj(env, "profile"));
  if (!profile || profile.classifications.length === 0) return null;
  return profile;
}

/** ProfileShare.exportJson, mirrored. */
export function exportPaybackProfile(profile) {
  return paybackJsonWrite({
    format: "payback-profile",
    formatVersion: 1,
    profile: profileToJson(profile),
  });
}

/* ================= the envelope and its union ================= */

/** SyncEnvelope.parse, mirrored: a payload proven whole, or null. */
export function parsePaybackEnvelope(text) {
  const env = parseJsonObject(text);
  if (!env) return null;
  if (jstr(env, "format") !== PAYBACK_FORMAT) return null;
  const rulesText = jstr(env, "rules");
  const recordText = jstr(env, "record");
  if (rulesText === null || recordText === null) return null;
  const rules = parsePaybackProfile(rulesText);
  if (!rules) return null;
  const record = parsePaybackRecord(recordText);
  if (!record) return null;
  return { rules, record };
}

/** SyncEnvelope.build, mirrored. */
export function buildPaybackEnvelope(payload) {
  return paybackJsonWrite({
    format: PAYBACK_FORMAT,
    formatVersion: PAYBACK_FORMAT_VERSION,
    rules: exportPaybackProfile(payload.rules),
    record: recordCanonicalText(payload.record),
  });
}

function originRank(origin) {
  if (origin === "earned") return 3;
  if (origin === "gifted") return 2;
  if (origin === "purchased") return 1;
  return 0;
}

function unionCarried(target, standing, incoming, kind, report) {
  for (const c of incoming) {
    const held = target.find((e) => e.name === c.name);
    if (!held) {
      target.push({ name: c.name, origin: c.origin });
      report.fromDevice.push(`${kind}:${c.name}`);
    } else if (originRank(c.origin) > originRank(held.origin)) {
      held.origin = c.origin;
      report.originRaised.push(`${kind}:${c.name}`);
    }
  }
  for (const c of standing) {
    if (!incoming.some((e) => e.name === c.name)) {
      report.fromHome.push(`${kind}:${c.name}`);
    }
  }
}

/**
 * SyncEnvelope.union, mirrored rule for rule — and the
 * union record is re-proven through THE SPARK UPDATE
 * GATE before it is returned, its accounting naming
 * every carried thing from both sides. Throws
 * { reason:"spark-record-other-spark" } for two
 * different Sparks, and { reason:"payback-union-gate" }
 * if the union will not re-prove.
 */
export function unionPaybackEnvelopes(standing, incoming) {
  if (standing.record.seed !== incoming.record.seed) {
    const err = new Error("spark-record-other-spark");
    err.reason = "spark-record-other-spark";
    throw err;
  }
  const report = { fromHome: [], fromDevice: [], originRaised: [] };

  const rules = profileFromJson(profileToJson(standing.rules));
  for (const c of incoming.rules.classifications) {
    if (!rules.classifications.some((e) => e.name === c.name)) {
      rules.classifications.push({ name: c.name, rateCents: c.rateCents, prevailingWage: c.prevailingWage });
      report.fromDevice.push(`rule:${c.name}`);
    }
  }
  for (const c of standing.rules.classifications) {
    if (!incoming.rules.classifications.some((e) => e.name === c.name)) {
      report.fromHome.push(`rule:${c.name}`);
    }
  }
  for (const d of incoming.rules.differentials) {
    if (!rules.differentials.some((e) => e.name === d.name)) {
      rules.differentials.push({ name: d.name, kind: d.kind, value: d.value, appliesTo: d.appliesTo });
      report.fromDevice.push(`differential:${d.name}`);
    }
  }

  const rec = parsePaybackRecord(recordCanonicalText(standing.record));
  unionCarried(rec.goods, standing.record.goods, incoming.record.goods, "good", report);
  unionCarried(rec.cards, standing.record.cards, incoming.record.cards, "card", report);
  unionCarried(rec.honours, standing.record.honours, incoming.record.honours, "honour", report);

  // THE SPARK UPDATE GATE, by name — the same proof the
  // app makes: the union re-reads whole, and every
  // carried thing from BOTH sides is accounted for.
  const proven = parsePaybackRecord(recordCanonicalText(rec));
  if (!proven) {
    const err = new Error("payback-union-gate");
    err.reason = "payback-union-gate";
    throw err;
  }
  const accounting = recordAccountFor(proven);
  const requireAccounted = (prefix) => {
    if (!accounting.some((line) => line.startsWith(prefix))) {
      const err = new Error("payback-union-gate");
      err.reason = "payback-union-gate";
      throw err;
    }
  };
  for (const c of standing.record.goods) requireAccounted(`good: ${c.name}`);
  for (const c of incoming.record.goods) requireAccounted(`good: ${c.name}`);
  for (const c of standing.record.cards) requireAccounted(`card: ${c.name}`);
  for (const c of incoming.record.cards) requireAccounted(`card: ${c.name}`);
  for (const c of standing.record.honours) requireAccounted(`honour: ${c.name}`);
  for (const c of incoming.record.honours) requireAccounted(`honour: ${c.name}`);

  return { payload: { rules, record: proven }, report };
}

/** Every id a payload carries, in the report's prefixed shape. */
function allCarriedIds(payload) {
  const ids = [];
  for (const c of payload.rules.classifications) ids.push(`rule:${c.name}`);
  for (const d of payload.rules.differentials) ids.push(`differential:${d.name}`);
  for (const c of payload.record.goods) ids.push(`good:${c.name}`);
  for (const c of payload.record.cards) ids.push(`card:${c.name}`);
  for (const c of payload.record.honours) ids.push(`honour:${c.name}`);
  return ids;
}

/**
 * One PayBack round against the account's seat at the
 * home. The incoming envelope is proven whole before
 * anything is read into a merge or written anywhere;
 * nothing standing is ever overwritten by a refusal.
 * Answers the spark-home shape: { ok, merged, record,
 * report } or { ok:false, reason }.
 */
export async function syncPaybackHome(store, accountId, envelopeText, nowMs) {
  const incoming = parsePaybackEnvelope(envelopeText);
  if (!incoming) return { ok: false, reason: "payback-envelope-refused" };
  const at = typeof nowMs === "number" ? nowMs : Date.now();

  const standingDoc = await store.getPaybackHome(accountId);
  const standingText = standingDoc && typeof standingDoc.text === "string" && standingDoc.text
    ? standingDoc.text : null;

  if (standingText === null) {
    const text = buildPaybackEnvelope(incoming);
    await store.putPaybackHome({
      accountId, seed: incoming.record.seed, text, updatedAt: at,
    });
    return {
      ok: true, merged: false, record: text,
      report: { fromHome: [], fromDevice: allCarriedIds(incoming), originRaised: [] },
    };
  }

  const standing = parsePaybackEnvelope(standingText);
  if (!standing) {
    /* What stands at the home did not prove whole. It
     * is never overwritten, ever — the keeper's own
     * copy is the road back, by their hand. */
    return { ok: false, reason: "payback-standing-damaged" };
  }

  let union;
  try {
    union = unionPaybackEnvelopes(standing, incoming);
  } catch (err) {
    if (err && err.reason === "spark-record-other-spark") {
      return { ok: false, reason: "spark-record-other-spark" };
    }
    return { ok: false, reason: "payback-union-gate" };
  }

  const text = buildPaybackEnvelope(union.payload);
  await store.putPaybackHome({
    accountId, seed: union.payload.record.seed, text, updatedAt: at,
  });
  return { ok: true, merged: true, record: text, report: union.report };
}

/**
 * The bridge's one handler, behind the accounts door's
 * verified session — the session names the account,
 * and the account id is taken from it alone, never
 * from the body. Answers { status, json } in the
 * spark-home shape the app's round already reads.
 */
export async function handlePaybackSync(store, request, ctx) {
  const sessionSecret = ctx && ctx.sessionSecret;
  const nowMs = ctx && typeof ctx.nowMs === "number" ? ctx.nowMs : Date.now();
  if (!sessionSecret) {
    return { status: 503, json: { ok: false, error: "payback-door-unset" } };
  }
  const session = await readSessionChecked(store, request && request.session, sessionSecret, nowMs);
  if (!session) return { status: 401, json: { ok: false, error: "session" } };
  const account = await store.getAccountById(session.accountId);
  if (!account) return { status: 401, json: { ok: false, error: "session" } };

  const result = await syncPaybackHome(store, account.id, request && request.record, nowMs);
  if (result.ok) {
    return {
      status: 200,
      json: { ok: true, merged: result.merged, record: result.record, report: result.report },
    };
  }
  if (result.reason === "spark-record-other-spark") {
    return { status: 409, json: { ok: false, error: "spark-record-other-spark" } };
  }
  if (result.reason === "payback-standing-damaged") {
    return { status: 500, json: { ok: false, error: "payback-standing-damaged" } };
  }
  return { status: 400, json: { ok: false, error: result.reason } };
}
