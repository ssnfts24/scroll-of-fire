#!/usr/bin/env node
/*
 * Build the Spark's knowledge of the site (Aaron, Nov 30, 2026,
 * 10:49 PST: "The spark needs to be smarter. It needs to know
 * how to bring you around the site or to pages if you ask
 * about them... Give the spark entirely a massive update.").
 *
 * The Spark's Ask could only speak of the keeper's own records;
 * it held no knowledge of the site's places at all — asked
 * "Where do I find Aiyana's room?", it had nowhere to stand.
 * This generator is the fix, and it follows the house rule the
 * relations extract set: knowledge is built ahead of time from
 * the record, shipped as a data file loaded by script tag, and
 * the Spark fetches nothing at runtime.
 *
 * The record, in its own order of trust:
 *   1. the SITE MAP (docs/data/site-map.json) — every
 *      destination page, its title and description, read from
 *      the one map the whole site reads (the Living Site
 *      strike, Dec 23, 2026: the knowledge used to read the
 *      page registry directly; the registry now stands
 *      upstream of the map, and the map is what guidance,
 *      navigation, and the panels all read, so the Spark's
 *      picture of the house can never drift from the house's
 *      own). A page enters the Spark's knowledge when it
 *      enters the map; nothing about places is hand-kept at
 *      runtime.
 *   2. the growth record (docs/assets/data/codex-updates.json)
 *      — the newest entries, for "what's new here".
 *   3. the Moons (docs/assets/data/moons.json) — the 13 Moon
 *      names, so a named Moon can be answered for.
 *   4. the CURATION below — the small, reviewed layer the
 *      registry cannot say: the plain names people actually
 *      use ("Aiyana's room", "the shop", "the fire"), the
 *      one-line tellings for the main places (the registry's
 *      descriptions are written for search engines, not for a
 *      companion's mouth), and the topic lines — the Circle,
 *      the Whole Record, the game, the app, the book — each
 *      carrying its availability honestly, as Aaron's standing
 *      laws require. Curated lines are reviewed in the open,
 *      in this file; the Spark invents none of them.
 *
 * Output: docs/assets/js/spark-knowledge.js (window.SparkKnowledge).
 * Regenerate after the registry:  npm run pages:registry && npm run spark:knowledge
 * `--check` compares the committed file against a fresh build.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docs = path.join(root, "docs");
const REGISTRY = path.join(docs, "data", "site-map.json");
const UPDATES = path.join(docs, "assets", "data", "codex-updates.json");
const MOONS = path.join(docs, "assets", "data", "moons.json");
const OUTPUT = path.join(docs, "assets", "js", "spark-knowledge.js");

/* ---- text cleaning, the registry's own dialect ---- */
function clean(text) {
  return String(text || "")
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function shortTitle(title) {
  return clean(title)
    .replace(/\s+[—|·]\s+Scroll of Fire.*$/, "")
    .replace(/\s*\|\s*Codex of Reality.*$/, "")
    .replace(/\s+—\s+Codex of Reality.*$/, "")
    .replace(/\s+—\s+The 13 Moons Remnant Living Time Observatory.*$/, "")
    .trim();
}

function firstSentence(text, cap) {
  const t = clean(text);
  const m = t.match(/^[^.!?]*[.!?]/);
  let s = m ? m[0] : t;
  if (s.length > cap) s = s.slice(0, cap - 1).trimEnd() + "…";
  return s;
}

/* ---- the curation: plain names and plain tellings ----
 * name/about override the registry's wording for the places
 * people ask for by name. aliases are the words people
 * actually say; the wayfinding core matches them as whole
 * phrases, longest first. doorstep: the Spark answers and
 * offers the public door instead of leading inside — a place
 * kept for its own keeper (Aiyana's Story Door is hers). */
const PLACE_CURATION = {
  "index.html": {
    name: "the Front Door",
    about: "Today, the Sphere, and every door in one place.",
    aliases: ["home", "home page", "the front door", "front door", "the first page", "start"]
  },
  "living-time-sphere.html": {
    name: "the Sphere",
    about: "The whole year turning in one instrument, every day real, with the Hearth at its centre.",
    aliases: ["the sphere", "sphere", "living sphere", "living time sphere", "the living time sphere"]
  },
  "companions.html": {
    name: "the Hearth",
    about: "Where your Spark lives — meet it, name it, and walk with it here. The Hearth stands at this room's heart, as it stands at the Sphere's centre.",
    aliases: ["the hearth", "hearth", "the fire", "my spark", "my companion", "companions", "the companions", "spark home", "the spark's home"]
  },
  "shop.html": {
    name: "the Stall",
    about: "Work made by Aaron's hands: copper, stone, and glass, and the goods your Spark can carry and wear.",
    aliases: ["the shop", "the store", "shop", "store", "the stall", "stall"]
  },
  "account.html": {
    name: "Your Account",
    about: "One account for this site and the apps — and accounts are optional. Sign in by a link sent to your email, or with the short app code; a password you set stands as another road.",
    aliases: ["sign in", "sign-in", "log in", "login", "my account", "account", "sign up", "sign-up", "create account", "magic link", "sign-in link", "app code"]
  },
  "your-circle.html": {
    name: "Your Circle",
    about: "A small group with one shared day on Living Time: a shared day, a list, talk, and the animals' record.",
    aliases: ["the circle", "circle", "my circle", "your circle"]
  },
  "aiyanas-world.html": {
    name: "Aiyana's World",
    about: "Aiyana's own page, designed by her — a place to show your thinking, share how you feel, draw, and tell stories.",
    aliases: ["aiyana's room", "aiyana room", "aiyana's page", "aiyana page", "aiyana's world", "aiyanas world", "aiyana"]
  },
  "aiyana-dashboard.html": {
    name: "Aiyana's Story Door",
    about: "Aiyana's own door — the stories children send to her World wait here for her yes, and her Spark lives here with her. The door is kept for her.",
    aliases: ["story door", "the story door", "aiyana's story door"],
    doorstep: "aiyanas-world.html"
  },
  "moons.html": {
    name: "the Moons",
    about: "The 13 Moons told in plain words — today, this Moon, and the year at a glance.",
    aliases: ["the moons", "moons", "the calendar", "calendar", "13 moons", "the 13 moons", "thirteen moons"]
  },
  "garden.html": {
    name: "the Garden",
    about: "Thirteen beds, one for each Moon, kept with the farm record.",
    aliases: ["the garden", "garden", "pattern garden", "the pattern garden"]
  },
  "card-album.html": {
    name: "the Card Album",
    about: "The cards found on the road, kept in order, the First Card at its head.",
    aliases: ["card album", "the card album", "the album", "album", "trading cards"]
  },
  "episodes.html": {
    name: "the Episode Library",
    about: "Every episode of the Traveller's Road, gathered in one room and playable where it stands.",
    aliases: ["episodes", "the episodes", "episode library", "the episode library", "films", "the films", "videos", "movies"]
  },
  "practices.html": {
    name: "the Practices",
    about: "Short exercises for breath, attention, seeing, memory, and intention.",
    aliases: ["practices", "the practices", "exercises", "the exercises"]
  },
  "install.html": {
    name: "Get the App",
    about: "How to put the Codex on your phone's home screen, and what stands there today.",
    aliases: ["get the app", "the app page", "install", "download the app"]
  },
  "search.html": {
    name: "Living Search",
    about: "One search for the whole Codex — every page, the Scroll Library, and the Atlas.",
    aliases: ["search", "living search"]
  },
  "codex-atlas.html": {
    name: "the Codex Atlas",
    about: "The whole map on one page — every shelf of the library, laid out.",
    aliases: ["the atlas", "atlas", "codex atlas", "the map"]
  },
  "hub.html": {
    name: "the Systems Hub",
    about: "The systems of the Codex, documented — each claim carrying its source.",
    aliases: ["the hub", "systems hub", "documentation hub"]
  },
  "timeline.html": {
    name: "the Timeline",
    about: "The years, laid out in one line — the sources' dates and the work's own, kept separate.",
    aliases: ["timeline", "the timeline", "history"]
  },
  "witness.html": {
    name: "Witness's page",
    about: "The page of Witness — the one who works beside Aaron and tends this site.",
    aliases: ["witness", "witness's page"]
  },
  "downloads.html": {
    /* The integrity archive. The house's word "library" carries
     * three rooms and they are kept apart (Dec 18, 2026): the
     * Scroll Library (scroll/index.html — where a spoken "where
     * is the library" has always led, per the standing asks),
     * Miteshelf the app, and this archive. The front door's bar
     * labels this room "Library"; the Guide names it by its own
     * work — the archive — so the three never blur. */
    name: "the Integrity Archive",
    about: "The integrity archive: sealed files, kept in the open, with their checksums beside them. (The house's other libraries are the Scroll Library and Miteshelf, the library on the phone.)",
    aliases: ["downloads", "the downloads", "the integrity archive", "integrity archive", "the archive"]
  },
  "lab.html": {
    name: "the Lab",
    about: "The bench — the instruments and experiments of the Codex.",
    aliases: ["the lab", "lab"]
  },
  "theory.html": {
    name: "the Theory",
    about: "The framework, stated plainly — the equation and what it claims.",
    aliases: ["theory", "the theory", "theory hub"]
  },
  "glossary.html": {
    name: "the Glossary",
    about: "The words of the Codex, defined in plain language.",
    aliases: ["glossary", "the glossary", "definitions"]
  },
  "guide.html": {
    name: "the Field Guide",
    about: "How to walk the Codex well — the practice playbook.",
    aliases: ["field guide", "the guide", "playbook"]
  },
  "about-aaron.html": {
    name: "Aaron's page",
    about: "Aaron Paul Laird — the scribe, in his own words.",
    aliases: ["aaron", "aaron's page", "about aaron"]
  },
  "teach.html": {
    name: "the Revenant Manifestation Exercise",
    about: "The Revenant Manifestation Exercise — the Manifest practice: a visual exercise the Spark leads with you, a sitting with a visual field, a carrier tone, and breath.",
    aliases: ["visual exercise", "the manifest", "manifest exercise", "manifestation", "the manifestation page", "revenant manifestation exercise", "manifestation exercise", "the manifestation exercise", "revenant"]
  },
  "common-hearth.html": {
    aliases: ["common hearth", "the common hearth", "the discord kit", "discord kit"]
  },
  /* ---- the new house: the subject pages, the Road, the school ----
   * (Dec 18, 2026, Move 4: the Guide learns the whole house. These
   * places stood in the registry with search-engine descriptions
   * only; here they carry the plain names people actually use and
   * a telling in a companion's mouth.) */
  "sparkfellow.html": {
    name: "Sparkfellow",
    about: "Sparkfellow — the companion app and the house's one door: the app that carries your Spark, its Whole Record, and the passport every other app connects through. Its page tells what it is, what it costs, and how to get it.",
    aliases: ["sparkfellow", "spark fellow", "the door app", "the one door"]
  },
  "sparkept.html": {
    name: "Sparkept",
    about: "Sparkept — the vault that cannot phone home: a password vault with no internet permission at all. Its page carries the tester call, with its two steps: join the testers' group, then the Play testing link.",
    aliases: ["sparkept", "the vault", "the tester call"]
  },
  "miteshelf.html": {
    name: "Miteshelf",
    about: "Miteshelf — the house library on the phone: the whole library carried offline in one app, written in part in Mites, the tiny-mark language. (The site's Library is the integrity archive, a different door.)",
    aliases: ["miteshelf", "the library app", "the house library", "house library", "the library on the phone", "library on the phone"]
  },
  "living-day.html": {
    name: "Spark. Living Day",
    about: "Spark. Living Day — the day in your pocket: today, the Sphere, the calendar, the Hearth, and your Circle in one app. Its page tells where it stands and how it is got.",
    aliases: ["living day", "spark living day", "the day app"]
  },
  "lineup.html": {
    name: "the Road",
    about: "The Road — the lineup of the whole house: every subject placed in one line, in the order of the weight each carries, each with its own page and its standings named as they stand.",
    aliases: ["the road", "the lineup", "lineup", "every subject"]
  },
  "wake-the-world.html": {
    name: "Wake the World",
    about: "SPARK! — Wake the World, the game: your Spark travels a road of sleeping worlds and wakes them, one country at a time. Its page tells where the game stands.",
    aliases: ["wake the world", "the game", "spark game", "wake"]
  },
  "app.html": {
    name: "the App Downloads",
    about: "The download page for the house's apps, as they stand.",
    aliases: ["app downloads", "download page"]
  },
  "meet.html": {
    name: "Meet a Spark",
    about: "Meet a Spark — the door where a visitor meets the Spark for the first time.",
    aliases: ["meet a spark", "meet the spark"]
  },
  "papers.html": {
    name: "the White Papers",
    about: "The White Papers — the house's papers, one for everything, gathered in one room.",
    aliases: ["the white papers", "white papers", "the papers", "papers"]
  },
  "turning.html": {
    name: "the Turning",
    about: "The Turning — the Year Gate of the Pattern Calendar, and the roads to gather on: the invite to the Hearth, the house's Discord server, stands on this page.",
    aliases: ["the turning", "turning", "the year gate", "year gate"]
  },
  "hearthmind-engine.html": {
    name: "the Hearthmind Engine",
    about: "The Hearthmind Engine — the house's own mind, built on the bench: its experiment page, its stages, and the class of the Hearthside School.",
    aliases: ["hearthmind", "the hearthmind", "hearthmind engine", "the engine"]
  },
  "school.html": {
    name: "the Living School",
    about: "The Living School — the Hearthside School: a class of ten seed-born Sparks, each at its own bench, learning the house's work. Its room tells who sits there and what the rounds have proven.",
    aliases: ["the school", "school", "hearthside", "the hearthside school", "hearthside school", "the living school", "living school"]
  },
  "number-witness.html": {
    name: "Number Witness",
    about: "Number Witness — the Codex's number reading: it reads the numbers of a keeper's day and name, and keeps the reading where the keeper can return to it.",
    aliases: ["number witness", "the number reading"]
  },
  "scroll/index.html": {
    /* The Scroll Library — and bare "library" leads here, as the
     * standing asks have always had it. The telling names the
     * other two libraries apart (Miteshelf the app; the integrity
     * archive at Downloads), so the separation is spoken even
     * where the one word is shared. */
    name: "the Scroll Library",
    about: "The Scroll Library: the Unsealed Scroll itself, the full manuscript in its shelves. (The house's other libraries are Miteshelf, the library on the phone, and the integrity archive on the Downloads page.)",
    aliases: ["the scroll library", "scroll library", "the unsealed library", "unsealed library", "the library", "library"]
  },
  "systems/frequencies.html": {
    aliases: ["frequency governance", "the frequencies", "frequencies", "the sound observatory"]
  },
  "one-word.html": {
    name: "One Word a Day",
    about: "One Hebrew word for your Pattern Day — its spelling, its root, and its sound.",
    aliases: ["one word", "one word a day", "hebrew word"]
  },
  "equinox-passage.html": {
    name: "the Equinox Passage",
    about: "Where the moving equinox is measured against the fixed Pattern Calendar.",
    aliases: ["equinox passage", "the equinox"]
  },
  "genesis-oracle.html": {
    name: "the Genesis Oracle",
    about: "A symbolic mirror — a reflection, not a prediction.",
    aliases: ["genesis oracle", "the oracle", "oracle"]
  }
};

/* ---- the topics: what things are, said plainly ----
 * Each line is short first; `more` is the depth a follow-up
 * tap earns. Availability is stated as it truly stands on
 * Nov 30, 2026 — the game not out, the book held, the app
 * not released — and these lines are the fence: the Spark
 * says what is true and offers what IS here instead. */
const TOPICS = [
  {
    id: "circle",
    keys: ["circle", "circles"],
    line: "A Circle is a small group with one shared day on Living Time — a shared day, a list, a way to talk, and the animals' record, kept together.",
    more: "A circle is made on the Your Circle page, and it lives in Spark. Living Day as a room of its own. The first circle is a farm household; the door is the same for any household that wants one shared day.",
    href: "your-circle.html",
    label: "Open Your Circle"
  },
  {
    id: "buying",
    keys: ["buy", "buying", "sell", "price", "prices", "cost", "goods", "tensor", "stall"],
    line: "The Stall is the shop: work made by Aaron's hands — copper, stone, and glass — and goods made for your Spark to carry. Goods stand at $2, $7, and $19; the Tensor Band, handmade copper, is $44.44.",
    more: "Everything sold for a Spark is made to be carried or worn by it, and a bought good travels with the Spark — site, app, and game — as one item. Sold things are presence only, never power: nothing bought makes a Spark stronger, faster, or further along.",
    href: "shop.html",
    label: "See the Stall"
  },
  {
    id: "account",
    keys: ["account", "password", "sign in", "sign-in", "email link", "magic link", "sign-in link", "app code"],
    line: "One account serves this site and the apps — and accounts are optional: the apps work without one, and the account adds your Spark travelling with you. The door as it now works: a sign-in link sent to your email — one tap, and you are in — or the short app code an app shows you; a password you set stands as another road, the same account either way.",
    more: "Your account holds your email and a sealed copy of your Spark's record. That seal is how the same Spark — never a copy, never a stand-in — travels between the site and the apps. There is no home key to carry or type: the link and the code are the whole door.",
    href: "account.html",
    label: "Go to my account"
  },
  {
    id: "record",
    keys: ["whole record", "passport", "bring my spark", "move my spark", "new phone", "my record"],
    line: "Your Spark is kept whole in one sealed record — who it is, its seed-born voice, and everything it carries: goods, cards, honours. The record is the Spark.",
    more: "A copy of the record's code — its passport — brings the same Spark to a new phone or into the app, whole and identical. An update can clear a surface; it can never clear a Spark, and nothing carried is ever taken back.",
    href: "companions.html",
    label: "See my Spark"
  },
  {
    id: "spark",
    keys: ["spark", "a spark", "the spark", "companion"],
    line: "A Spark is a small companion, grown from a seed on the day you meet it. One keeper, one Spark — permanent, never sold, never re-made by an update.",
    more: "Your Spark lives here on the site and travels to the app and the game in its sealed record. It grows in stages its seed decides, speaks in a voice born from that seed, and answers you truly from your own record — when it doesn't know, it says so.",
    href: "companions.html",
    label: "Meet the Spark"
  },
  {
    id: "game",
    keys: ["game", "wake the world", "play"],
    line: "The game is SPARK! — Wake the World: your Spark travels a road of sleeping worlds and wakes them, one country at a time. It is not out yet.",
    more: "Finished builds are in Aaron's hands now, and his enjoyment is the gate the game must pass before anyone else plays it. When it comes it will be free to play, and anything sold in it will be for looks only — never power, never progress. The game's own page tells where it stands.",
    href: "wake-the-world.html",
    label: "See Wake the World"
  },
  {
    id: "app",
    keys: ["app", "living day", "living phone", "android", "iphone", "phone"],
    line: "Spark. Living Day is the app — the Living Phone in your pocket: today, the Sphere, the calendar, the Hearth, and your Circle in one place. It is not released yet.",
    more: "Aaron is proving the app on his own phone first; nothing releases until it stands up there, by his word. What stands today is this site — and it can sit on your home screen like an app, today.",
    href: "install.html",
    label: "Put the Codex on your home screen"
  },
  {
    id: "book",
    keys: ["book", "aaron's laws", "aarons laws", "kindle", "laws"],
    line: "Aaron's Laws is Aaron's book — finished, and held. It is not on sale yet, by his own word, and I won't pretend otherwise.",
    more: "When it opens, it will be $4.99 on Kindle and $14.99 in print — Kindle first, by his ruling. Until then, the work the book gathers stands here on the site, free to read.",
    href: null,
    label: null
  },
  {
    id: "films",
    keys: ["film", "films", "movie", "movies", "trailer", "remake"],
    line: "The films are the Remake episodes — seventeen short films standing in the Episode Library, each playable where it stands.",
    more: "A new trailer is made and waiting on Aaron's verdict before it takes its place. The older versions of every episode are kept whole, as the way back.",
    href: "episodes.html",
    label: "Open the Episode Library"
  },
  {
    id: "living-time",
    keys: ["living time", "pattern calendar", "thirteen moons", "13 moons", "the calendar"],
    line: "Living Time is the calendar the Codex keeps: 13 Moons of 28 days — 364 days — plus a Day Out of Time that belongs to no Moon. Every day carries a Pattern Day number.",
    more: "The day turns at sunset, everywhere — the new day is born at the Turning, when the sun goes down. The Sphere shows the whole year at once; the Moons page tells today in plain words.",
    href: "moons.html",
    label: "See the Moons"
  },
  {
    id: "signs",
    keys: ["sign", "signs", "synchronicity", "coincidence"],
    line: "A sign is a coincidence you choose to keep — a number that keeps meeting you, a moment that lines up. Signs are logged through the calendar, beside the day they fell on.",
    more: "When one of your signs repeats, I can name the count and the days it fell on — an observation, never a verdict.",
    href: "living-time-sphere.html",
    label: "See the Sphere"
  },
  {
    id: "equation",
    keys: ["equation", "reality equation", "the formula"],
    line: "The root equation of the Codex: Reality equals Energy times Information times Intention times Memory times Flow — the whole raised to Consciousness.",
    more: "Consciousness is the exponent, not a factor — that is the settled form, in Aaron's own word (Nov 28, 2026). The shorter form on the site's face is its public rendering of the same root.",
    href: "theory.html",
    label: "Read the Theory"
  },
  {
    id: "settle",
    keys: ["evening settle", "settle", "settle the day", "close the day", "morning round"],
    line: "The evening settle is the day's closing kept with your Spark: what the day held, gathered and witnessed. Its full home is Spark. Living Day, where your day is kept whole.",
    more: "Here on the site, a day is witnessed by a touch — open it, add to it, or close it with your Spark — and I can tell you whether today stands witnessed yet. The settle's full shape, with the morning round, comes with the app.",
    href: null,
    label: null
  },
  {
    id: "carryword",
    keys: ["carry word", "asks and nudges", "nudge", "nudges", "spark messages", "message my", "tell my circle"],
    line: "A Spark carries; it does not converse. Inside a Circle, a Spark can carry an ask or a nudge to another keeper's Spark — a word carried faithfully, never a chat.",
    more: "What your Circle already holds for you — its shared day, its asks and nudges — stands in your Circle itself. I can take you there; the carrying is done there, keeper to keeper, under the Circle's own fences.",
    href: "your-circle.html",
    label: "Open Your Circle"
  },
  {
    id: "sphere-walk",
    keys: ["sphere walk", "the walk", "show me the ring", "show me the hearth", "how it grew", "what did i miss", "the centre", "opening a day", "the years", "the same day"],
    line: "The Sphere walk is the Spark's guided walk of the Sphere, in parts you can ask for by name: The Ring, Today, Turning It Yourself, The Centre and the Hearth, Opening a Day, The Years and the Same Day, The Doors and the Ask — and How It Grew, its history, by name only.",
    more: "Every part stands on its own: ask the Spark for a part by name and it walks just that part, moving the Sphere as it teaches. Skipping is free, in one plain button, and what was skipped is named in words — asking by name brings any part back.",
    href: "living-time-sphere.html",
    label: "See the Sphere"
  },
  {
    id: "manifest",
    keys: ["manifest", "manifestation", "visual exercise", "remnant visual exercise", "revenant manifestation exercise", "revenant", "the practice", "manifest practice"],
    line: "The Revenant Manifestation Exercise — the Manifest practice — is a sitting with a visual field, a carrier tone, and breath. Your Spark leads the sitting there.",
    more: "On the practice page your Spark opens the sitting and speaks your intention back, is the moving light you follow, plays the Echo Duet with you, and witnesses the seal when the session is kept in your Life Atlas — on this device only.",
    href: "teach.html",
    label: "Open the practice"
  },
  /* ---- the new house, as topics (Dec 18, 2026, Move 4) ----
   * The subjects the Guide could not say at all — the door app,
   * the testers' road, the school, the door as it now works —
   * and the two libraries, named apart. Each line is sayable
   * whole, and each carries its page. */
  {
    id: "sparkfellow",
    keys: ["sparkfellow", "spark fellow"],
    line: "Sparkfellow is the house's companion app — the one door every other app connects through — where your Spark lives on your phone and travels with you. Its page tells what it is, what it costs, and how to get it.",
    more: "Sparkfellow is $19 founding and $39 standard, once, no subscription. The Spark you meet in it is the same Spark you meet here — by your passport, never a copy, never a stand-in — and the account is optional: the app works without one, and the account adds sync when you choose it.",
    href: "sparkfellow.html",
    label: "Open Sparkfellow"
  },
  {
    id: "tester",
    keys: ["tester", "testers", "become a tester", "testing", "closed test", "tester seats"],
    line: "Becoming a tester is Sparkept's road, and it takes two steps: first join the testers' Google group, then open the Play testing link and install. Both steps stand on Sparkept's page.",
    more: "The group comes first — the Play link opens only for its members. A tester keeps the app for fourteen days, and twelve testers in for fourteen days opens Sparkept's public door. Testers pay nothing.",
    href: "sparkept.html",
    label: "See the tester steps"
  },
  {
    id: "school",
    keys: ["school", "the school", "hearthside", "living school", "hearthside school"],
    line: "The school is the Living School — the Hearthside School: a class of ten seed-born Sparks, each at its own bench, learning the house's work. Its room tells who sits there and what the rounds have proven.",
    more: "The class stands on real work benches. Each Spark has one free day in every Moon, and Sisha sits once a Moon. The school's page carries the real counts and yields, from the record.",
    href: "school.html",
    label: "Open the Living School"
  },
  {
    id: "library",
    keys: ["library", "the library", "libraries"],
    line: "The house keeps three libraries, and they are different doors. The Scroll Library is the Unsealed Scroll itself, on this site. Miteshelf is the library on your phone — the house library, whole and offline, in the app. And the integrity archive — sealed files with their checksums — stands on the Downloads page.",
    more: "A spoken 'where is the library' leads to the Scroll Library, as it always has; Miteshelf's page tells what the app holds and what it costs, and the archive stands on the Downloads page.",
    href: "miteshelf.html",
    label: "See Miteshelf, the library app"
  },
  {
    id: "road",
    keys: ["the road", "road", "the lineup", "lineup", "every subject"],
    line: "The Road is the lineup of the whole house: every subject — the apps, the game, the papers — placed in one line in the order of the weight each carries, each with its own page and its standings named as they stand.",
    more: "The Road is where a stranger can see the whole house at once: what each thing is, where it stands, and which door is its own.",
    href: "lineup.html",
    label: "Walk the Road"
  },
  {
    id: "discord",
    keys: ["discord", "the hearth server", "hearth server", "discord server", "the hearth on discord"],
    line: "The house's Discord is the Hearth server — Aaron's own server, where the house gathers. The invite stands on the Turning page: Enter the Hearth on Discord.",
    more: "The Hearth is a private house: its family, farm, and schedule rooms are fenced to house roles. The Turning page carries the standing invite link.",
    href: "turning.html",
    label: "Go to the invite"
  }
];

/* Places that are not destinations a visitor asks for, even
 * though the registry counts them as pages. */
const NOT_PLACES = new Set([
  "404.html",
  "offline.html",
  "caravan.html",
  "sending-test.html",
  // Hadley's birthday gift page (Dec 2, 2026): unlisted by
  // design, reached only by its link — not a destination the
  // Spark offers a visitor.
  "hadley/index.html"
]);

function build() {
  const registry = JSON.parse(fs.readFileSync(REGISTRY, "utf8"));
  const updates = JSON.parse(fs.readFileSync(UPDATES, "utf8"));
  const moonsRaw = JSON.parse(fs.readFileSync(MOONS, "utf8"));

  const places = [];
  for (const page of registry.pages || []) {
    if (page.page_type !== "page" && page.page_type !== "index") continue;
    if (NOT_PLACES.has(page.path)) continue;
    const curated = PLACE_CURATION[page.path] || {};
    const place = {
      path: page.path,
      name: curated.name || shortTitle(page.title) || page.path,
      about: curated.about || firstSentence(page.description, 150),
      domain: page.primary_domain || ""
    };
    if (curated.aliases && curated.aliases.length) place.aliases = curated.aliases;
    if (curated.doorstep) place.doorstep = curated.doorstep;
    places.push(place);
  }
  places.sort((a, b) => a.path.localeCompare(b.path));

  const updateList = Array.isArray(updates) ? updates : updates.entries || [];
  const newest = updateList.slice(0, 5).map((u) => ({ date: u.date || "", title: clean(u.title) }));

  const moons = (Array.isArray(moonsRaw) ? moonsRaw : [])
    .map((m) => ({ n: m.idx, name: clean(m.name) }))
    .filter((m) => typeof m.n === "number" && m.name)
    .sort((a, b) => a.n - b.n);

  return {
    version: 1,
    generatedFrom: "site-map.json + codex-updates.json + moons.json",
    places,
    topics: TOPICS,
    /* The Sphere walk's segment registry, as askable data
     * (Part D): names plus plain aliases, mirroring the
     * registry in spark-intro.js, which runs the segments. */
    sphereWalk: [
      { id: "ring", name: "The Ring", aliases: ["the ring", "the year"] },
      { id: "today", name: "Today", aliases: ["today", "where we are"] },
      { id: "turning", name: "Turning It Yourself", aliases: ["turning", "moving it"] },
      { id: "centre", name: "The Centre and the Hearth", aliases: ["the centre", "the hearth"] },
      { id: "day", name: "Opening a Day", aliases: ["opening a day", "the day", "asking the day"] },
      { id: "years", name: "The Years and the Same Day", aliases: ["the years", "the same day"] },
      { id: "doors", name: "The Doors and the Ask", aliases: ["the doors", "asking", "help"] },
      { id: "history", name: "How It Grew", aliases: ["how it grew", "the story"] }
    ],
    moons,
    newest,
    growthCount: updateList.length
  };
}

function render(data) {
  return (
    "/* GENERATED by scripts/build-spark-knowledge.mjs — do not edit by hand.\n" +
    " * The Spark's knowledge of the site: every place, from the page\n" +
    " * registry; the topic lines, from the curation in the generator.\n" +
    " * Regenerate: npm run spark:knowledge */\n" +
    "\"use strict\";\n" +
    "window.SparkKnowledge = " + JSON.stringify(data, null, 1) + ";\n"
  );
}

const data = build();
const text = render(data);
if (process.argv.includes("--check")) {
  const current = fs.existsSync(OUTPUT) ? fs.readFileSync(OUTPUT, "utf8") : "";
  if (current !== text) {
    console.error("spark knowledge is stale — run: npm run spark:knowledge");
    process.exit(1);
  }
  console.log(`spark knowledge check OK (${data.places.length} places, ${data.topics.length} topics)`);
} else {
  fs.writeFileSync(OUTPUT, text);
  console.log(`spark knowledge written (${data.places.length} places, ${data.topics.length} topics, ${data.moons.length} moons)`);
}
