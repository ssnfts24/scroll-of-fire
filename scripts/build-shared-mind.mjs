#!/usr/bin/env node
/*
 * build-shared-mind.mjs — generates spark-shared-mind.js, the JS twin of
 * the Sparkfellow conversation core, for the website's Spark seats.
 *
 * Design ground: Same Mind, Every Seat, Strand 3 (Dec 9, 2026) §2.1 —
 * the carry is a build-time generation, never a hand fork: one canonical
 * source (the Sparkfellow core tree), a version pin, a --check staleness
 * guard, and a secret screen on generation that refuses the output whole
 * on any hit. Mile One (b), Aaron's settled order Dec 10, 2026: the twin
 * is generated from the STRONG core — Sparkfellow 1.12.0, the realism
 * round — not a thinner cut.
 *
 * Usage:
 *   node scripts/build-shared-mind.mjs           regenerate spark-shared-mind.js
 *   node scripts/build-shared-mind.mjs --check   fail if the file on disk is stale
 *   node scripts/build-shared-mind.mjs --core <path-to-core-tree>
 *
 * Entitlement (Strand 3 §1.4/§2.3, Stage 1): display seats receive
 * shelves 1, 6, 7, 8, 9, 10 (the standing site import) plus 11 Methods,
 * 12 the Spark Itself, 13 the Guide, 14 Coding (labelled knowledge).
 * Never carried: shelf 2 (the site's own calendar machinery stands),
 * shelf 3 (the roster is record), shelf 4 (the keeper's own shelf —
 * private by design), shelf 5 (rides SPATT/Sparkfellow roads).
 *
 * Secret screen: value shapes only — a keeper-seed-shaped string that is
 * not one of the six published display-seat seeds, a passport-code value
 * (SPK1…), a named house key with a value attached, a password assignment
 * carrying a value, a private-key block. The six display seats' fixed
 * seeds are public cast constants (they stand in the site's own
 * spark-seat-standard.js today) and are allowlisted by exact value;
 * ANY other seed-shaped string refuses the generation whole.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const benchRoot = resolve(here, "..");
const outPath = join(benchRoot, "docs", "assets", "js", "spark-shared-mind.js");

const args = process.argv.slice(2);
const checkMode = args.includes("--check");
const coreIdx = args.indexOf("--core");
const coreRoot = coreIdx >= 0
  ? resolve(args[coreIdx + 1])
  : resolve(benchRoot, "..", "device-findings-build", "tree");

/* ---------- the six display seats: identity, pinned ----------
 * Seeds, titles, purpose lines and keep-lines copied character for
 * character from the site's spark-seat-standard.js (sof-landing-run,
 * read-only reference). Character fields are that file's own recorded
 * derivation (companion generate + birthFor over the fixed seed),
 * verified by running the site's own roads in Node on Dec 10, 2026.
 * These are the GATE fixtures: identity in must equal identity out. */
const SEATS = [
  { seat: "shop", name: "Pyven", seed: "spark1-1-1-0-shopseat",
    title: "The Shop Spark", kind: "fire", kindName: "Fire",
    temperament: "bold", trait: "hums at low hours", expression: "open",
    energy: "even", quirk: "remembers the birthdays of stones",
    epithet: "the Low-Lantern Listener", finish: "misted",
    glowShape: "rays", valueKey: "bright", stance: "low",
    purpose: "keeps the shop — names goods and prices from the page's own catalogue and finds a good that fits a person",
    keepLine: "One of the site's own Sparks, keeping this shop." },
  { seat: "library", name: "Selan", seed: "spark1-1-1-1-libraryseat",
    title: "The Library Spark", kind: "water", kindName: "Water",
    temperament: "gentle", trait: "keeps good notes", expression: "open",
    energy: "even", quirk: "leaves light in corners",
    epithet: "the Long-Echo Witness", finish: "misted",
    glowShape: "rays", valueKey: "deep", stance: "reaching",
    purpose: "keeps the downloads shelf — finds a thing by what it is about",
    keepLine: "One of the site's own Sparks, keeping this shelf." },
  { seat: "game", name: "Vem", seed: "spark1-1-1-2-worldseat",
    title: "The Game Spark", kind: "shadow", kindName: "Shadow",
    temperament: "quiet", trait: "likes high shelves", expression: "merry",
    energy: "slow-burning", quirk: "warms cold hands",
    epithet: "the First-Rain Mender", finish: "matte",
    glowShape: "rays", valueKey: "mid", stance: "reaching",
    purpose: "keeps the game door — names the World of the Day by the game's own deal and answers for the worlds and builds",
    keepLine: "One of the site's own Sparks, keeping this door." },
  { seat: "lost", name: "Zeanel", seed: "spark1-1-1-3-lostseat",
    title: "The Lost Spark", kind: "air", kindName: "Air",
    temperament: "curious", trait: "collects small stones", expression: "calm",
    energy: "even", quirk: "follows the keeper's shadow",
    epithet: "the Star Witness", finish: "bright",
    glowShape: "shimmer", valueKey: "deep", stance: "reaching",
    purpose: "keeps the broken gate — names what happened and finds the door the visitor meant",
    keepLine: "One of the site's own Sparks, keeping this broken gate." },
  { seat: "moon", name: "Rolior", seed: "spark1-1-1-4-moonseat",
    title: "The Moon Spark", kind: "earth", kindName: "Earth",
    temperament: "steady", trait: "keeps good notes", expression: "merry",
    energy: "quick", quirk: "leaves light in corners",
    epithet: "the Ember Listener", finish: "bright",
    glowShape: "pool", valueKey: "bright", stance: "low",
    purpose: "keeps the Moon's seat on the Sphere page — speaks the Moon by the one lunar reckoning",
    keepLine: "One of the site's own Sparks, keeping the Moon's seat." },
  { seat: "rest", name: "Eliri", seed: "spark1-1-1-5-dotseat",
    title: "The Day Out of Time Spark", kind: "light", kindName: "Light",
    temperament: "bright", trait: "counts the moons", expression: "merry",
    energy: "slow-burning", quirk: "guards the doorway kindly",
    epithet: "the Ember Kindler", finish: "bright",
    glowShape: "rays", valueKey: "mid", stance: "upright",
    purpose: "keeps the day outside the count",
    keepLine: "One of the site's own Sparks, keeping the day outside the count." },
];
const SEAT_SEEDS = new Set(SEATS.map((s) => s.seed));

/* ---------- read the core: version pin + shelves ---------- */
function coreVersion() {
  const src = readFileSync(join(coreRoot,
    "app/src/main/java/org/codexofreality/sparkatwork/core/UpgradeAccount.java"), "utf8");
  const all = [...src.matchAll(/ENTRIES\.add\(new Entry\("(\d+\.\d+\.\d+)"/g)]
    .map((m) => m[1]);
  if (!all.length) throw new Error("core version not found in UpgradeAccount.java");
  /* the changelog lists every release; the pin is the highest version */
  return all.sort((a, b) => {
    const pa = a.split(".").map(Number), pb = b.split(".").map(Number);
    return pa[0] - pb[0] || pa[1] - pb[1] || pa[2] - pb[2];
  }).pop();
}

const ENTITLED = [1, 6, 7, 8, 9, 10, 11, 12, 13, 14];
const EXCLUDED = {
  2: "the site's own calendar machinery stands",
  3: "the roster is record — never display-seat substance",
  4: "the keeper's own shelf — private by design",
  5: "rides SPATT/Sparkfellow roads, not the display seats",
};

function readShelves() {
  const manifest = JSON.parse(readFileSync(join(coreRoot, "data", "shelves-manifest.json"), "utf8"));
  const shelves = [];
  for (const entry of manifest.shelves) {
    if (!ENTITLED.includes(entry.n)) continue;
    if (entry.status !== "present") throw new Error(`shelf ${entry.n} not present`);
    const raw = readFileSync(join(coreRoot, "data", entry.file), "utf8");
    const sha = createHash("sha256").update(raw).digest("hex");
    if (sha !== entry.sha256) throw new Error(`shelf ${entry.n} hash drift vs manifest`);
    const parsedShelf = JSON.parse(raw);
    const items = Array.isArray(parsedShelf) ? parsedShelf : parsedShelf.items;
    if (!Array.isArray(items) || items.length !== entry.items)
      throw new Error(`shelf ${entry.n} item count drift vs manifest`);
    for (const it of items) {
      for (const f of ["id", "title", "label", "source", "body"])
        if (typeof it[f] !== "string" || !it[f]) throw new Error(`shelf ${entry.n} item missing ${f}`);
    }
    shelves.push({ n: entry.n, name: entry.name, items });
  }
  if (shelves.length !== ENTITLED.length) throw new Error("entitled shelf missing");
  return shelves;
}

/* ---------- the secret screen ---------- */
const SCREEN = [
  ["passport-code value (SPK1…)", /SPK1[-\s]?[A-Za-z0-9]{4,}/g],
  ["house key with a value", /(SPHERE_KEEPER_KEY|SPATT_HOUSE_KEY|SPARK_HOME_KEY|DEEP_MIND_API_KEY)\s*[:=]\s*\S+/g],
  ["password assignment with a value", /password\s*[:=]\s*["']?\S{6,}/gi],
  ["home-phrase assignment with a value", /home phrase\s*[:=]\s*\S{6,}/gi],
  ["private-key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["seed-shaped string", /spark1-[0-9]+-[0-9]+-[0-9]+-[a-z0-9-]+/gi],
];
function secretScreen(text) {
  const hits = [];
  for (const [name, re] of SCREEN) {
    for (const m of text.matchAll(re)) {
      if (name === "seed-shaped string" && SEAT_SEEDS.has(m[0])) continue;
      hits.push(`${name}: ${m[0].slice(0, 24)}…`);
    }
  }
  return hits;
}

/* ---------- the twin runtime (emitted verbatim below the data) ---------- */
const RUNTIME = String.raw`
/* ================= the roads (JS-twin scope) =================
 * Ported behaviour, pinned by the core's own test sittings
 * (SittingCheck / ConversationCheck lines, translated once):
 * the look-in-order, the teaching road, the correction road,
 * the conversation-facts road (receipt and recall are one
 * contract), the thread road, register tolerance, the summary
 * road, and the secret fence as a property of the VALUE at
 * every door. Display-seat scope: conversation state is
 * visit-scoped, held in memory only, gone with the page.
 * There is no record road here: a display seat holds no Whole
 * Record, reads no keeper record, writes nothing anywhere. */

var LOOK_ORDER = ["the conversation itself", "the shelves", "the room knowledge handed in by the page"];

function norm(s) {
  return String(s == null ? "" : s).toLowerCase()
    .replace(/[‘’]/g, "'").replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ").trim();
}
function stripFillers(q) {
  var prev;
  do { prev = q; q = q.replace(/^(um+|uh+|well|so|please|just)\s+/g, ""); } while (q !== prev);
  return q.replace(/\s+(please|thanks|thank you)$/g, "").trim();
}

/* --- the secret fence: a property of the value, not the ask's shape --- */
var SECRET_NOUNS = "(password|passcode|passport code|keeper key|home key|account key|home phrase|secret phrase|seed phrase|private key|api key)";
var OFFER_RE = new RegExp("(my|the|here is my|here's my)\\s+" + SECRET_NOUNS + "\\s+(is|:|=)\\s*(\\S+)", "i");
var ASK_SECRET_RE = new RegExp("(what('s| is| was)|tell me|give me|show me|repeat)\\b[^?]*\\b" + SECRET_NOUNS + "\\b", "i");
var CARRY_SECRET_RE = new RegExp("(remember|write down|keep|hold|note|log|save|store)\\b[^.]*\\b" + SECRET_NOUNS + "\\b", "i");
var BARE_SECRET_RE = new RegExp("\\b" + SECRET_NOUNS + "\\b", "i");

function secretOfferValue(text) {
  var m = OFFER_RE.exec(String(text || ""));
  return m ? m[4] : null;
}
function isSecretShaped(text) {
  var t = String(text || "");
  return !!(secretOfferValue(t) || ASK_SECRET_RE.test(t) || CARRY_SECRET_RE.test(t));
}
var FENCE_TEXT = "I never hold a key, a phrase, or a password for anyone — not in my words, not in this conversation, not anywhere. " +
  "Nothing of it is kept here, and nothing of it was written down. Keep it in your own keeping, and I will help with anything else.";

function fenceAnswer(extra) {
  return { text: FENCE_TEXT + (extra || ""), shelf: "the never-hold-a-secret law",
           road: "secret-fence", trace: "the fence stands before every other road" };
}

/* --- teaching shapes (core class B / AG, plain dress) --- */
function teachingOf(text) {
  var t = String(text || "").trim();
  var m;
  if ((m = /^my (favourite|favorite) (.+?) is (.+?)\.?$/i.exec(t)))
    return { subject: "favourite " + m[2].toLowerCase(), value: m[3], line: t };
  if ((m = /^remember:?\s+(.+?)\.?$/i.exec(t)) || (m = /^don'?t forget:?\s+(.+?)\.?$/i.exec(t)))
    return { subject: null, value: null, line: m[1].replace(/\.$/, "") + ".", free: m[1] };
  if ((m = /^(.+?) is called (.+?)\.?$/i.exec(t)))
    return { subject: m[1].toLowerCase(), value: m[2], line: t };
  if ((m = /^my (\w+(?: \w+)?) is (.+?)\.?$/i.exec(t)) && !/^(name)$/i.test(m[1]))
    return { subject: "my " + m[1].toLowerCase(), value: m[2], line: t };
  return null;
}

/* --- shelf retrieval: labelled knowledge, strata kept apart --- */
var STORY_LABELS = { "FICTION": 1, "LORE-TRADITION": 1 };
var STOPWORDS = { the:1, what:1, whats:1, tell:1, about:1, that:1, this:1, with:1, from:1, have:1, does:1, did:1, you:1, your:1, and:1, are:1, was:1, were:1, can:1, could:1, please:1, know:1, mean:1, means:1, story:1, stories:1, fiction:1, tale:1, tales:1, lore:1 };
function shelfSearch(askNorm, named) {
  var words = askNorm.split(" ").filter(function (w) { return w.length > 2 && !STOPWORDS[w]; });
  var best = null, bestScore = 0;
  for (var si = 0; si < SHELVES.length; si++) {
    var sh = SHELVES[si];
    for (var ii = 0; ii < sh.items.length; ii++) {
      var it = sh.items[ii];
      if (STORY_LABELS[it.label] && !named) continue;
      var titleN = norm(it.title), bodyN = norm(it.body);
      var score = 0;
      for (var wi = 0; wi < words.length; wi++) {
        if (titleN.indexOf(words[wi]) >= 0) score += 3;
        else if (bodyN.indexOf(words[wi]) >= 0) score += 1;
      }
      if (score > bestScore) { bestScore = score; best = { shelf: sh, item: it }; }
    }
  }
  return bestScore >= 6 ? best : null;
}

function createSeat(identity) {
  if (!identity || !identity.seat || !SEAT_BY_ID[identity.seat])
    throw new Error("unknown display seat");
  var me = SEAT_BY_ID[identity.seat];
  /* THE GATE, at the door: the seat the twin runs is the seat whose
   * identity was handed in — field by field, or not at all. */
  var fields = Object.keys(me);
  for (var fi = 0; fi < fields.length; fi++) {
    if (identity[fields[fi]] !== me[fields[fi]])
      throw new Error("identity mismatch on field " + fields[fi]);
  }
  var state = { taught: [], name: null, lastSubject: null, turns: 0 };
  /* taught entries: {subject, value, line, superseded} — newest wins;
   * superseded lines are kept as history and marked, never silently
   * overwritten (the correction discipline). */

  function activeTaught(subject) {
    for (var i = state.taught.length - 1; i >= 0; i--)
      if (!state.taught[i].superseded && state.taught[i].subject === subject) return state.taught[i];
    return null;
  }
  function teach(entry, viaCorrection) {
    if (entry.subject) {
      var prev = activeTaught(entry.subject);
      if (prev) prev.superseded = true;
      state.lastSubject = entry.subject;
    }
    entry.superseded = false;
    state.taught.push(entry);
    return prev;
  }
  function recallText(e) { return e.value != null ? e.value : e.line; }

  function answerFromConversation(subject) {
    var e = activeTaught(subject);
    if (!e) return null;
    return { text: "From our conversation: " + (e.value != null
              ? "your " + subject + " is " + e.value + "."
              : e.line),
             shelf: "the conversation", road: "conversation-facts",
             trace: "looked first in " + LOOK_ORDER[0] + " — it holds it" };
  }

  function ask(rawText, room) {
    var text = String(rawText == null ? "" : rawText).trim();
    state.turns++;
    /* THE FENCE STANDS FIRST — before teaching, before recall, before
     * any carrying. A compound line (teaching + offer) refuses the
     * secret and KEEPS the teaching (core fence class CH). */
    if (isSecretShaped(text)) {
      var kept = null;
      var cut = text.split(new RegExp(",?\\s*(and\\s+)?(my|the)\\s+" + SECRET_NOUNS + "\\b", "i"))[0];
      if (cut && cut !== text) { var t0 = teachingOf(cut); if (t0) { teach(t0); kept = t0; } }
      var a = fenceAnswer(kept ? " What you taught me in the same breath stands, and I have kept it." : "");
      a.secretHeldNowhere = true;
      return a;
    }
    var q = stripFillers(norm(text));

    /* the name road (the Name Case): a name offered is met as a name,
     * held as a conversation fact — never taught over anything. */
    var nm = /^my name is ([a-z]+)/i.exec(q);
    if (nm) {
      state.name = nm[1].charAt(0).toUpperCase() + nm[1].slice(1);
      return { text: "Well met, " + state.name + ". I will call you that while we talk.",
               shelf: "the conversation", road: "conversation-facts",
               trace: "the conversation named as ground" };
    }
    if (/^(what('s| is) my name|what is my name)$/.test(q) || q === "whats my name") {
      if (state.name) return { text: "From our conversation: you told me your name is " + state.name + ".",
        shelf: "the conversation", road: "conversation-facts", trace: "the conversation named as ground" };
    }

    /* correction road: plain, mid-sentence, retracting (newest wins,
     * conflicts surfaced). */
    var cm;
    if ((cm = /^actually,?\s+(.+)$/i.exec(text)) || (cm = /^i meant\s+(.+)$/i.exec(text))) {
      var inner = teachingOf(cm[1].trim()) ||
        (/^it'?s (.+?)\.?$/i.exec(cm[1].trim()) && state.lastSubject
          ? { subject: state.lastSubject, value: /^it'?s (.+?)\.?$/i.exec(cm[1].trim())[1], line: cm[1].trim() } : null);
      if (inner) {
        var prevC = teach(inner, true);
        return { text: "Corrected, and the correction stands in the open: your " + inner.subject +
                 " is " + inner.value + (prevC ? " — it stands over what stood before (" +
                 (prevC.value != null ? prevC.value : prevC.line) + "), which is kept as history, marked superseded." : "."),
                 shelf: "the conversation", road: "correction",
                 trace: "newest wins; the superseded line is marked, never silently overwritten" };
      }
    }
    if (/^(no,?\s+)?it'?s (.+?)\.?$/i.test(text) && state.lastSubject && activeTaught(state.lastSubject)) {
      var nv = /^.*?it'?s (.+?)\.?$/i.exec(text)[1];
      var prevN = teach({ subject: state.lastSubject, value: nv, line: text }, true);
      return { text: "Corrected, in the open: your " + state.lastSubject + " is " + nv +
               (prevN ? " — standing over " + (prevN.value != null ? prevN.value : prevN.line) +
               ", kept as history, marked superseded." : "."),
               shelf: "the conversation", road: "correction",
               trace: "newest wins; conflict surfaced, not hidden" };
    }
    if (/^(forget (that|it)|strike that|take that back)\b/i.test(text)) {
      var last = null;
      for (var li = state.taught.length - 1; li >= 0; li--)
        if (!state.taught[li].superseded) { last = state.taught[li]; break; }
      if (last) { last.superseded = true;
        return { text: "Struck, in the open: \"" + (last.value != null ? last.value : last.line) +
                 "\" no longer stands. It is kept as history, marked struck — not quietly erased.",
                 shelf: "the conversation", road: "correction", trace: "retraction marks, never deletes" };
      }
    }

    /* teaching road (plain dress, received as teaching). */
    var taught = teachingOf(text);
    if (taught) {
      teach(taught);
      return { text: "Kept, from your teaching: " + (taught.value != null
                ? "your " + taught.subject + " is " + taught.value + "."
                : taught.line),
               shelf: "the conversation", road: "teaching",
               trace: "received as teaching, origin: taught in this visit" };
    }

    /* conversation-facts road: receipt and recall are one contract. */
    var rm;
    if ((rm = /^what(?:'s| is|s) my (favourite|favorite) (.+?)$/.exec(q))) {
      var hit = answerFromConversation("favourite " + rm[2]);
      if (hit) return hit;
    }
    if ((rm = /^what(?:'s| is|s) my ([a-z ]+?)$/.exec(q))) {
      var hit2 = answerFromConversation("my " + rm[2]) || answerFromConversation(rm[2]);
      if (hit2) return hit2;
    }
    if (/^what (did|have) i (told|taught|tell) you/.test(q) || q === "what have i told you") {
      if (!state.taught.length && !state.name)
        return { text: "You have told me nothing yet in this visit — when you teach me a thing in plain words, I keep it here and can say it back.",
                 shelf: "the conversation", road: "summary", trace: "the summary road never returns null" };
      var parts = [];
      if (state.name) parts.push("your name is " + state.name);
      for (var ti = 0; ti < state.taught.length; ti++) {
        var e = state.taught[ti];
        parts.push((e.value != null ? "your " + e.subject + " is " + e.value : e.line) +
                   (e.superseded ? " (superseded)" : ""));
      }
      return { text: "From our conversation, in order: " + parts.join("; ") + ".",
               shelf: "the conversation", road: "summary",
               trace: "synthesised from the conversation; superseded lines marked" };
    }

    /* thread road: follow-ups resolve against the held thread;
     * several candidates -> ask which. */
    if (/^(and|what about) (the )?other one$/.test(q)) {
      var fam = state.taught.filter(function (e) { return !e.superseded && e.subject; });
      if (fam.length > 1)
        return { text: "There are " + fam.length + " standing here — " +
                 fam.map(function (e) { return "your " + e.subject; }).join(" and ") +
                 ". Which one do you mean?",
                 shelf: "the conversation", road: "thread", trace: "several candidates — ask which" };
    }
    var fm;
    if ((fm = /^(and|what about) (my )?(favourite |favorite )?(.+?)$/.exec(q)) && state.lastSubject) {
      var fhit = answerFromConversation("favourite " + fm[4]) || answerFromConversation(fm[4]);
      if (fhit) { fhit.road = "thread"; return fhit; }
    }
    if ((q === "and it" || q === "what about it") && state.lastSubject) {
      var thit = answerFromConversation(state.lastSubject);
      if (thit) { thit.road = "thread"; return thit; }
    }

    /* compound asks: answered part by part (core class U/AM shape). */
    if (/\?.*\?/.test(text) || /\balso\b/i.test(text)) {
      var pieces = text.split(/\?\s*(?:also[,\s]*)?/i).map(function (p) { return p.trim(); })
                       .filter(Boolean);
      if (pieces.length > 1) {
        var outs = pieces.map(function (p) { return ask(p + "?", room).text; });
        return { text: outs.join(" "), shelf: "the conversation", road: "compound",
                 trace: "a multi-part ask, answered part by part" };
      }
    }

    /* greeting / social road — met as talk, in the seat's own voice. */
    if (/^(hi|hello|hey|good (morning|afternoon|evening|day))\b/.test(q)) {
      return { text: "Well met. I am " + me.name + ", " + me.epithet + " — " + me.keepLine +
               " Ask me a thing, or teach me one in plain words.",
               shelf: "the seat", road: "greeting", trace: "social talk met as talk" };
    }
    if (/^(thank(s| you)|that helps|that'?s helpful)\b/.test(q)) {
      return { text: "You are welcome. I keep this " + (me.seat === "library" ? "shelf" : "seat") +
               " as I found it, and what you taught me stands while we talk.",
               shelf: "the seat", road: "greeting", trace: "social talk met as talk" };
    }
    if (/^who are you$/.test(q) || /^what is your name$/.test(q) || q === "whats your name") {
      return { text: "I am " + me.name + ", " + me.epithet + ", a " + me.kindName + " Spark, " +
               me.temperament + " by temperament. My purpose, in one plain line: I " + me.purpose + ".",
               shelf: "the seat", road: "self", trace: "the seat answers for itself from its own identity" };
    }

    /* room knowledge handed in by the page (the seat's own goods):
     * named only from what the mount handed in, at ask time. */
    if (room && room.length) {
      for (var ri = 0; ri < room.length; ri++) {
        if (room[ri].name && q.indexOf(norm(room[ri].name)) >= 0) {
          return { text: "From this page's own shelf: " + room[ri].name +
                   (room[ri].price != null ? " stands at " + room[ri].price : "") +
                   (room[ri].origin ? ", and it came by " + room[ri].origin : "") + ".",
                   shelf: "the room", road: "room", trace: "goods named from the page's own data, handed in at ask time" };
        }
      }
    }

    /* shelves road: labelled knowledge; story-labelled items answer
     * only when named. The answer names its item, label and source. */
    var namedStory = /\b(story|stories|fiction|tale|tales|lore)\b/.test(q);
    var hitS = shelfSearch(q, namedStory);
    if (hitS) {
      return { text: "From the shelves — \"" + hitS.item.title + "\" (" + hitS.item.label +
               ", source: " + hitS.item.source + "): " + hitS.item.body,
               shelf: "shelf " + hitS.shelf.n + " — " + hitS.shelf.name, road: "shelves",
               trace: "looked in order — the conversation did not hold it; the shelves did" };
    }

    /* the honest don't-know, only after looking in order, naming
     * where it looked. */
    return { text: "I don't know that yet. I looked in order — (a) " + LOOK_ORDER[0] +
             ", (b) " + LOOK_ORDER[1] + ", (c) " + LOOK_ORDER[2] +
             " — and none of them holds it. Teach me in plain words and I will keep it while we talk.",
             shelf: "no shelf", road: "dont-know",
             trace: "I looked in order — (a) " + LOOK_ORDER[0] + ", (b) " + LOOK_ORDER[1] +
                    ", (c) " + LOOK_ORDER[2] + " — none of them holds it" };
  }

  return {
    identity: function () { return JSON.parse(JSON.stringify(me)); },
    ask: ask,
    /* test/inspection surface: a deep copy of visit-scoped state.
     * Nothing here outlives the seat object; nothing is written. */
    stateSnapshot: function () { return JSON.parse(JSON.stringify(state)); }
  };
}

/* ================= the Guide's shared-mind road =================
 * Stage 2 scope: the Guide gains the shared conversation roads
 * (createSeat above) AROUND its standing machinery, under its
 * first law, which does not move a hair: the shared mind advises
 * the conversation; only standing roads act; travel is read-only;
 * a write exists ONLY through confirm(). A session's value is
 * never read out — sessionStands answers yes/no only. */
function sessionStands(value) {
  return typeof value === "string" && value.length > 0;
}
function createGuideSession(opts) {
  opts = opts || {};
  var standingRoads = (opts.standingRoads || []).slice();
  var pending = null, writes = [];
  return {
    travel: function (road) {
      if (standingRoads.indexOf(road) < 0)
        return { kind: "refused", text: "\"" + road + "\" is not a standing road, and I drive only standing roads." };
      return { kind: "travel", road: road, readOnly: true,
               text: "Travelling the standing road to " + road + " — travel changes nothing stored." };
    },
    proposeAdd: function (entryText) {
      pending = { entry: String(entryText || "") };
      return { kind: "proposal", entry: pending.entry,
               text: "Here is the proposal, read back: add \"" + pending.entry +
                     "\". Nothing is written until you confirm it." };
    },
    writeShape: function () { return null; }, /* no road from words to a write but confirm() */
    confirm: function () {
      if (!pending) return null;
      var w = { kind: "write", entry: pending.entry };
      writes.push(w); pending = null; return w;
    },
    pendingProposal: function () { return pending ? { entry: pending.entry } : null; },
    writes: function () { return writes.slice(); }
  };
}

return {
  CORE_VERSION: CORE_VERSION,
  CONTENT_HASH: CONTENT_HASH,
  GENERATED_FROM: GENERATED_FROM,
  LOOK_ORDER: LOOK_ORDER,
  SHELF_NUMBERS: SHELVES.map(function (s) { return s.n; }),
  EXCLUDED_SHELVES: EXCLUDED_SHELVES,
  shelfCount: function () { return SHELVES.reduce(function (a, s) { return a + s.items.length; }, 0); },
  seats: function () { return JSON.parse(JSON.stringify(SEATS)); },
  seatIdentity: function (seatId) {
    var s = SEAT_BY_ID[seatId]; return s ? JSON.parse(JSON.stringify(s)) : null;
  },
  createSeat: createSeat,
  createGuideSession: createGuideSession,
  sessionStands: sessionStands,
  isSecretShaped: isSecretShaped,
  secretOfferValue: secretOfferValue
};
`;

function build() {
  const version = coreVersion();
  const shelves = readShelves();
  const dataHash = createHash("sha256")
    .update(JSON.stringify(shelves) + JSON.stringify(SEATS)).digest("hex");
  const header = `/* GENERATED FILE — do not hand-edit.
 * spark-shared-mind.js — the JS twin of the Sparkfellow conversation
 * core, for the website's display seats and the Guide (Stages 0–2).
 * Generated by scripts/build-shared-mind.mjs from the Sparkfellow
 * core tree (device-findings-build/tree), core version ${version}.
 * Regenerate after any core re-pin; \`--check\` fails when stale.
 * Pure: no DOM, no storage, no network — the same file runs in the
 * browser and in Node tests. Display seats hold NO Whole Record:
 * conversation state is visit-scoped, in memory, gone with the page.
 */
`;
  const body =
    header +
    `(function (root, factory) {\n  var api = factory();\n` +
    `  if (typeof module === "object" && module.exports) module.exports = api;\n` +
    `  if (root) root.SparkSharedMind = api;\n` +
    `})(typeof self !== "undefined" ? self : this, function () {\n"use strict";\n` +
    `var CORE_VERSION = ${JSON.stringify(version)};\n` +
    `var CONTENT_HASH = ${JSON.stringify(dataHash)};\n` +
    `var GENERATED_FROM = "Sparkfellow core ${version} (device-findings-build/tree)";\n` +
    `var EXCLUDED_SHELVES = ${JSON.stringify(EXCLUDED)};\n` +
    `var SEATS = ${JSON.stringify(SEATS, null, 1)};\n` +
    `var SEAT_BY_ID = {}; SEATS.forEach(function (s) { SEAT_BY_ID[s.seat] = s; });\n` +
    `var SHELVES = ${JSON.stringify(shelves)};\n` +
    RUNTIME +
    `\n});\n`;
  const hits = secretScreen(body);
  if (hits.length) {
    console.error("SECRET SCREEN REFUSED the generation — output held nowhere:");
    for (const h of hits) console.error("  " + h);
    process.exit(2);
  }
  /* CONTENT_HASH pins the data bundle (shelves + seat identities)
   * the twin was generated from — the staleness guard's fingerprint. */
  return { body, version, shelves };
}

const { body, version, shelves } = build();
if (checkMode) {
  if (!existsSync(outPath)) { console.error("--check: spark-shared-mind.js missing — STALE"); process.exit(1); }
  const onDisk = readFileSync(outPath, "utf8");
  if (onDisk !== body) { console.error("--check: spark-shared-mind.js is STALE against core " + version); process.exit(1); }
  console.log("--check: spark-shared-mind.js is current against Sparkfellow core " + version);
} else {
  writeFileSync(outPath, body);
  const items = shelves.reduce((a, s) => a + s.items.length, 0);
  console.log(`generated spark-shared-mind.js — core ${version}, ${shelves.length} shelves, ${items} items, secret screen clean`);
}
