/*
 * The Codex Card System — registry, collection, and the deterministic
 * match foundation.
 *
 * Design: ~/workspace/your_files/codex-card-system-design-2026-11-25.md
 * (Aaron's commission, Nov 25, 2026: cards placed all around the site,
 * found through real engagement, collected in an album in the Hearth;
 * a resonance game designed FIRST so the cards' fields serve it and no
 * card is ever reissued; same-room play by match + turn codes with no
 * connection; trading by passport-style codes, keeper to keeper).
 *
 * This module is the data + rules core. It holds:
 *   - the card registry (40 designs: 13 Moons, 8 Words, 6 Kinds, and
 *     the 13 Lands of the improved design, Nov 28, 2026), every field
 *     derived from the record — Moon frequencies
 *     from PatternCalendarData, Word motifs from the studies, Kind
 *     frequencies by the paper's stated derivation — never invented;
 *   - the First Card class (a special instance derived deterministically
 *     from a keeper's Spark record; earned/keepsake; never tradable);
 *   - the collection store: instances with lineage chains and
 *     head-hashes, tombstones for traded-away copies;
 *   - the match foundation: match codes in the passport family, a
 *     deterministic initial state from a code + two collection hashes,
 *     and a state hash both sides verify before a move applies (§7 of
 *     the design). The game itself is designed, not built; this is its
 *     proven root.
 *
 * Pure and storage-injected: the browser layer passes a localStorage-like
 * object; tests pass a shim. No DOM in here.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CodexCards = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  /* ------------------------- small hashes ------------------------- */

  // FNV-1a 32-bit — the same hash family the companion core uses
  // (SparkCompanion.hashString is a sibling implementation).
  function hashString(str) {
    let h = 0x811c9dc5;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function hash36(str) {
    return hashString(str).toString(36);
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Canonical JSON: object keys sorted recursively, so two devices
  // holding the same state produce the same string — and the same hash.
  function canonical(value) {
    if (value === null || typeof value !== "object") return JSON.stringify(value);
    if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
    const keys = Object.keys(value).sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
  }

  function stateHash(state) {
    return hash36(canonical(state));
  }

  /* ------------------------- the record's data ------------------------- */

  // The Thirteen Moons, from PatternCalendarData (the calendar's own
  // record — tests pin this table against pattern-calendar-data.js).
  const MOONS = [
    { idx: 1, name: "Seed Flame", element: "Fire", freq: 144, essence: "Beginning, ignition, first witness", practice: "Start clean. Speak the first word. Mark the seed." },
    { idx: 2, name: "Root Waters", element: "Water", freq: 432, essence: "Memory, cleansing, emotional ground", practice: "Cleanse memory. Listen to dreams. Watch emotional weather." },
    { idx: 3, name: "Breath Gate", element: "Air", freq: 369, essence: "Word, air, signal, exchange", practice: "Guard speech. Track repeated words. Breathe before response." },
    { idx: 4, name: "Stone Witness", element: "Earth", freq: 174, essence: "Body, structure, faithful record", practice: "Build structure. Repair the physical. Record what happened." },
    { idx: 5, name: "Living Word", element: "Aether", freq: 528, essence: "Speech, vow, creative command", practice: "Speak with care. Create through ordered language." },
    { idx: 6, name: "Fire Trial", element: "Fire", freq: 417, essence: "Testing, courage, purification", practice: "Let false things burn. Choose courage without rushing." },
    { idx: 7, name: "Crown Balance", element: "Aether", freq: 963, essence: "Completion, justice, centered rule", practice: "Weigh the pattern. Balance mercy, truth, and consequence." },
    { idx: 8, name: "Deep Mirror", element: "Water", freq: 396, essence: "Reflection, hidden pattern, inner waters", practice: "Look beneath the surface. Journal before judging." },
    { idx: 9, name: "Return Path", element: "Earth", freq: 285, essence: "Restoration, repentance, spiral home", practice: "Correct course. Repair one broken loop." },
    { idx: 10, name: "Builder’s Hand", element: "Earth", freq: 741, essence: "Craft, repair, stewardship", practice: "Build, fix, organize, and make the invisible useful." },
    { idx: 11, name: "Star Remembrance", element: "Air", freq: 852, essence: "Inheritance, names, celestial memory", practice: "Remember names, lineage, signs, and the long story." },
    { idx: 12, name: "River of Signs", element: "Water", freq: 639, essence: "Movement, omens, living flow", practice: "Track timing. Move with wisdom. Do not force the river." },
    { idx: 13, name: "Completion Seal", element: "Aether", freq: 111, essence: "Harvest, sealing, preparation for reset", practice: "Close the loop. Harvest the lesson. Prepare the reset." }
  ];

  // The eight studied words, from their studies (Hebrew, transliteration,
  // Strong's number, gloss — the study pages' own data; tests pin the
  // Hebrew + transliteration against the live study pages).
  // homeMoon + ground: the design paper §5.2 table (Aaron's to amend).
  const WORDS = [
    { slug: "or", hebrew: "אוֹר", translit: "or", strongs: "H216", gloss: "light", homeMoon: 1, ground: "Day-one light against “beginning, ignition, first witness”" },
    { slug: "adam", hebrew: "אָדָם", translit: "adam", strongs: "H120", gloss: "man, humankind", homeMoon: 4, ground: "The formed body; Genesis 1–5 worked sense by sense, the faithful record" },
    { slug: "adamah", hebrew: "אֲדָמָה", translit: "adamah", strongs: "H127", gloss: "ground, land", homeMoon: 9, ground: "The study's own arc is curse-and-lifting, Genesis 3 to 8 — restoration, return" },
    { slug: "enosh", hebrew: "אֱנוֹשׁ", translit: "enosh", strongs: "H582", gloss: "man as mortal", homeMoon: 8, ground: "Mortality faced in reflection — hidden pattern, inner waters" },
    { slug: "ruach", hebrew: "רוּחַ", translit: "ruach", strongs: "H7307", gloss: "wind, breath, spirit", homeMoon: 3, ground: "Breath itself against “word, air, signal, exchange”" },
    { slug: "nephesh", hebrew: "נֶפֶשׁ", translit: "nephesh", strongs: "H5315", gloss: "life, being, self", homeMoon: 2, ground: "The seat of appetite and feeling against “memory, emotional ground”" },
    { slug: "shem", hebrew: "שֵׁם", translit: "shem", strongs: "H8034", gloss: "name, reputation, the Name", homeMoon: 11, ground: "“Remember names, lineage, signs, and the long story”" },
    { slug: "davar", hebrew: "דָּבָר", translit: "davar", strongs: "H1697", gloss: "word, thing, matter", homeMoon: 5, ground: "The Word itself against “speech, vow, creative command”" }
  ];

  // The six kinds, from the companion core (id, name, temperament, line,
  // hue range — tests pin against spark-companion.js's KINDS).
  const KINDS = [
    { id: "fire", name: "Fire", temperament: "bold", line: "Quick to start, warm to sit beside.", hues: [14, 38] },
    { id: "water", name: "Water", temperament: "gentle", line: "Calm on the surface, deep underneath.", hues: [188, 214] },
    { id: "shadow", name: "Shadow", temperament: "quiet", line: "Notices what the light walks past.", hues: [258, 286] },
    { id: "air", name: "Air", temperament: "curious", line: "Always halfway to the next question.", hues: [168, 196] },
    { id: "earth", name: "Earth", temperament: "steady", line: "Slow to move, hard to shake.", hues: [84, 128] },
    { id: "light", name: "Light", temperament: "bright", line: "First up, and glad about it.", hues: [42, 56] }
  ];

  /* ------------------------- game derivations ------------------------- */

  // The kindred table (design §5.2): a Moon's element and the Kinds that
  // harmonize with it. Aether kindred with Light and Shadow.
  const KINDRED = { Fire: ["fire"], Water: ["water"], Air: ["air"], Earth: ["earth"], Aether: ["light", "shadow"] };
  const KIND_ELEMENT = { fire: "Fire", water: "Water", shadow: "Aether", air: "Air", earth: "Earth", light: "Aether" };

  function kindredMoonsForKind(kindId) {
    return MOONS.filter((m) => (KINDRED[m.element] || []).includes(kindId)).map((m) => m.idx);
  }

  function firstKindredMoon(kindId) {
    // The paper's stated derivation: a Kind sounds the first Moon of its
    // kindred element — except Shadow, which takes the second Aether
    // Moon so Light (Moon 5) and Shadow (Moon 7) sound differently.
    const moons = kindredMoonsForKind(kindId);
    if (kindId === "shadow") return moons[1];
    return moons[0];
  }

  // Resonance (design §6): the consonance class of a frequency against
  // the root tone 432 Hz, folded by octaves into one octave and read
  // against the interval table — unison/octave 3, fifth/fourth 2,
  // major third/sixth 1, else 0. Tolerance 1.5%.
  const ROOT_HZ = 432;
  const INTERVALS = [ [1.0, 3], [1.5, 2], [4 / 3, 2], [1.25, 1], [5 / 3, 1], [2.0, 3] ];
  function resonanceForHz(hz) {
    if (!hz || !(hz > 0)) return 0;
    let r = hz / ROOT_HZ;
    while (r >= 2) r /= 2;
    while (r < 1) r *= 2;
    for (const [target, value] of INTERVALS) {
      if (Math.abs(r - target) / target <= 0.015) return value;
    }
    return 0;
  }

  // A word's resonance is its Hebrew letter count, capped at 3 — a word
  // sounds as many beats as it has letters (design §6). Counts base
  // letters only (nikkud and cantillation are not letters; final forms
  // are letters).
  function hebrewLetterCount(hebrew) {
    return [...String(hebrew)].filter((ch) => /[\u05D0-\u05EA]/.test(ch)).length;
  }

  const ELEMENT_PALETTES = {
    Fire: ["#2a1408", "#d99545"],
    Water: ["#07182b", "#3f8fae"],
    Air: ["#10201c", "#9fd8c9"],
    Earth: ["#171a10", "#a8b06a"],
    Aether: ["#170f2e", "#c9b8ff"]
  };

  const EDITION = { name: "First Edition", window: "Founding Pattern Year" };

  /* ------------------------- the registry ------------------------- */

  function buildRegistry() {
    const cards = [];

    for (const moon of MOONS) {
      cards.push({
        id: "moon-" + String(moon.idx).padStart(2, "0"),
        set: "moons",
        name: moon.name,
        sub: "Moon " + moon.idx + " of 13",
        essence: moon.essence,
        practice: moon.practice,
        art: { palette: ELEMENT_PALETTES[moon.element], motif: "moon-" + moon.idx, hue: null },
        home: { page: "moons.html", act: "witness-day", moon: moon.idx },
        rarity: "moon-window",
        edition: { ...EDITION },
        element: moon.element,
        hum: { hz: moon.freq },
        moonAffinity: [moon.idx],
        resonance: resonanceForHz(moon.freq),
        retune: { by: ["element:" + moon.element, "moon:" + moon.idx] },
        playCost: { light: 1 },
        gameRole: "anchor",
        tradable: true,
        seedVariant: false
      });
    }

    for (const word of WORDS) {
      const homeMoon = MOONS[word.homeMoon - 1];
      const beats = hebrewLetterCount(word.hebrew);
      cards.push({
        id: "word-" + word.slug,
        set: "words",
        name: word.hebrew + " · " + word.translit,
        sub: word.gloss + " · " + word.strongs,
        essence: word.ground,
        art: { palette: ELEMENT_PALETTES[homeMoon.element], motif: "word-" + word.slug, hue: null },
        home: { page: "scripture/word-studies/" + word.slug + ".html", act: "hear-the-word", moon: word.homeMoon },
        rarity: "common",
        edition: { ...EDITION },
        element: homeMoon.element,
        hum: { motif: word.translit, beats, hebrew: word.hebrew },
        moonAffinity: [word.homeMoon],
        resonance: Math.min(beats, 3),
        retune: { by: ["element:" + homeMoon.element, "moon:" + word.homeMoon] },
        playCost: { light: 1 },
        gameRole: "voice",
        tradable: true,
        seedVariant: false,
        word: { hebrew: word.hebrew, translit: word.translit, strongs: word.strongs, gloss: word.gloss }
      });
    }

    for (const kind of KINDS) {
      const moons = kindredMoonsForKind(kind.id);
      const soundMoon = MOONS[firstKindredMoon(kind.id) - 1];
      cards.push({
        id: "kind-" + kind.id,
        set: "kinds",
        name: kind.name,
        sub: "The " + kind.name + " kind · " + kind.temperament,
        essence: kind.line,
        art: { palette: ELEMENT_PALETTES[KIND_ELEMENT[kind.id]], motif: "kind-" + kind.id, hueRange: kind.hues },
        home: { page: "companions.html", act: "adoption", moon: null },
        rarity: "earned-only",
        edition: { ...EDITION },
        element: KIND_ELEMENT[kind.id],
        hum: { hz: soundMoon.freq, derivedFrom: "moon-" + String(soundMoon.idx).padStart(2, "0") },
        moonAffinity: moons,
        resonance: resonanceForHz(soundMoon.freq),
        retune: { by: ["element:" + KIND_ELEMENT[kind.id]].concat(moons.map((m) => "moon:" + m)) },
        playCost: { light: 1 },
        gameRole: "sound",
        tradable: false, // earned-only: giftable under the trade protocol, never a priced sale (design §8)
        giftOnly: true,
        seedVariant: true,
        kind: { id: kind.id, temperament: kind.temperament, line: kind.line }
      });
    }

    // The thirteen Lands (improved design §2): the world's own lands,
    // from world-lands.js — id, name, character, colour and door are
    // that register's values, value for value (the grounding tests
    // pin them). Derivations, as the paper prints them: home Moon
    // from the land's character against the Moon's essence; element
    // and hum from the home Moon; a Voice land carries its Moon's
    // resonance whole, a Ground land its Moon's resonance minus one
    // (floor 0); a Voice land — and only a Voice land — may sit in
    // the Word's seat of its home Moon's triad, giving the five
    // Word-less Moons (6, 7, 10, 12, 13) their missing voice.
    const LANDS = [
      { id: "land-gate", land: "gate", homeMoon: 1, role: "ground", act: "come-through-again" },
      { id: "land-desk", land: "desk", homeMoon: 2, role: "ground", act: "bring-your-days" },
      { id: "land-word-hoard", land: "word-hoard", homeMoon: 3, role: "ground", act: "fill-the-hoard" },
      { id: "land-registry", land: "registry", homeMoon: 4, role: "ground", act: "read-the-book" },
      { id: "land-practice-yard", land: "practice-yard", homeMoon: 5, role: "ground", act: "do-a-practice" },
      { id: "land-proving-grounds", land: "proving-grounds", homeMoon: 6, role: "voice", act: "weigh-a-claim" },
      { id: "land-wheel", land: "wheel", homeMoon: 7, role: "voice", act: "see-the-year-whole" },
      { id: "land-sound-observatory", land: "sound-observatory", homeMoon: 8, role: "ground", act: "listen-at-the-observatory" },
      { id: "land-clearing", land: "clearing", homeMoon: 9, role: "ground", act: "stand-at-home" },
      { id: "land-roundhouse", land: "roundhouse", homeMoon: 10, role: "voice", act: "try-at-the-roundhouse" },
      { id: "land-lore-halls", land: "lore-halls", homeMoon: 11, role: "ground", act: "walk-the-halls" },
      { id: "land-garden", land: "garden", homeMoon: 12, role: "voice", act: "tend-the-garden" },
      { id: "land-high-library", land: "high-library", homeMoon: 13, role: "voice", act: "climb-to-the-library" }
    ];
    // The register's own values for those lands (world-lands.js,
    // generated from the site catalog; the tests pin equality).
    const LAND_RECORD = {
      "gate": { name: "The World Gate", color: "#d8cfc0", door: "index.html", character: "The gate where the road appears — the whole world as a raised relief on the Atlas Room's long table, under today's sky." },
      "desk": { name: "The Desk at the Crossroads", color: "#c9a35f", door: "witness.html", character: "A crossroads where five roads meet: one desk, one lantern, two books — the tale and the account." },
      "word-hoard": { name: "The Word-Hoard", color: "#9a86c8", door: "glossary.html", character: "A hoard-room of drawers and labelled shelves, where words are kept like seeds." },
      "registry": { name: "The Registry & Storehouse", color: "#8f8578", door: "shop.html", character: "A registry stall and a storehouse: made things entered in the book before they are offered, sealed packages on shelves." },
      "practice-yard": { name: "The Practice Yard", color: "#c8b45f", door: "practices.html", character: "An open yard for small things done daily, by hand — try first, then the reveal." },
      "proving-grounds": { name: "The Proving Grounds", color: "#b87d5a", door: "claims-atlas.html", character: "An open ground where claims are brought and weighed, their grades hung where all can see." },
      "wheel": { name: "The Wheel", color: "#b8c4ce", door: "moons.html", character: "A hill crowned with thirteen standing stones — the year seen whole. From the Wheel, look up: the Sphere turns above it." },
      "sound-observatory": { name: "The Sound Observatory", color: "#5f9ea8", door: "systems/frequencies.html", character: "A small round listening room on its own rise — the world's smallest land." },
      "clearing": { name: "The Clearing", color: "#7fae5c", door: "companions.html", character: "A wooded clearing at the road's beginning, where the Sparks live — and where your own Spark's home stands." },
      "roundhouse": { name: "The Roundhouse", color: "#a85f5f", door: "hub.html", character: "A working roundhouse and workshop yard — nothing believed until it has been tried." },
      "lore-halls": { name: "The Lore Halls", color: "#8a6f4d", door: "scroll/index.html", character: "Shelved halls that go deep — lamplight, bound pages, and the oldest rooms of the house. The halls are the doorway; the text inside stays a reading room." },
      "garden": { name: "The Garden of Thirteen Beds", color: "#a8b45a", door: "garden.html", character: "Thirteen raised beds in a walled garden, one waking per moon, planted from the real farm record." },
      "high-library": { name: "The High Library", color: "#7d94b8", door: "theory.html", character: "A high library on the far hill: the pattern under the road, kept on boards and in tall shelves." }
    };

    for (const land of LANDS) {
      const rec = LAND_RECORD[land.land];
      const moon = MOONS[land.homeMoon - 1];
      const moonRes = resonanceForHz(moon.freq);
      cards.push({
        id: land.id,
        set: "lands",
        name: rec.name,
        sub: "The Lands · under Moon " + land.homeMoon + " · " + moon.name,
        essence: rec.character,
        art: { palette: [ELEMENT_PALETTES[moon.element][0], rec.color], motif: "land-" + land.land, hue: null, landColor: rec.color },
        home: { page: rec.door, act: land.act, moon: land.homeMoon },
        rarity: "common",
        edition: { ...EDITION },
        element: moon.element,
        hum: { hz: moon.freq, derivedFrom: "moon-" + String(moon.idx).padStart(2, "0") },
        moonAffinity: [land.homeMoon],
        resonance: land.role === "voice" ? moonRes : Math.max(moonRes - 1, 0),
        retune: { by: ["element:" + moon.element, "moon:" + land.homeMoon] },
        playCost: { light: 1 },
        gameRole: land.role,
        voiceFor: land.role === "voice" ? land.homeMoon : null,
        tradable: true,
        seedVariant: false,
        land: { id: land.land, color: rec.color, door: rec.door }
      });
    }

    // Painted art (the face upgrade, Dec 1, 2026): where a card
    // carries a painted scene — generated from its own data in
    // the tarot's black-and-gold family — the registry names the
    // asset, and every renderer (the album face today, the print
    // generator by the same field) seats the painting in the art
    // window. Cards without a painting yet keep the drawn-by-rule
    // art as their fallback — never as a pretence of the painting.
    const PAINTED_ART = {
      "moon-01": "assets/img/cards/moon-01.jpg",
      "moon-02": "assets/img/cards/moon-02.jpg",
      "moon-03": "assets/img/cards/moon-03.jpg",
      "moon-04": "assets/img/cards/moon-04.jpg",
      "moon-05": "assets/img/cards/moon-05.jpg",
      "moon-06": "assets/img/cards/moon-06.jpg",
      "moon-07": "assets/img/cards/moon-07.jpg",
      "moon-08": "assets/img/cards/moon-08.jpg",
      "moon-09": "assets/img/cards/moon-09.jpg",
      "moon-10": "assets/img/cards/moon-10.jpg",
      "moon-11": "assets/img/cards/moon-11.jpg",
      "moon-12": "assets/img/cards/moon-12.jpg",
      "moon-13": "assets/img/cards/moon-13.jpg",
      "word-or": "assets/img/cards/word-or.jpg",
      "word-adam": "assets/img/cards/word-adam.jpg",
      "word-adamah": "assets/img/cards/word-adamah.jpg",
      "word-enosh": "assets/img/cards/word-enosh.jpg",
      "word-ruach": "assets/img/cards/word-ruach.jpg",
      "word-nephesh": "assets/img/cards/word-nephesh.jpg",
      "word-shem": "assets/img/cards/word-shem.jpg",
      "word-davar": "assets/img/cards/word-davar.jpg",
      "kind-fire": "assets/img/cards/kind-fire.jpg",
      "kind-water": "assets/img/cards/kind-water.jpg",
      "kind-shadow": "assets/img/cards/kind-shadow.jpg",
      "kind-air": "assets/img/cards/kind-air.jpg",
      "kind-earth": "assets/img/cards/kind-earth.jpg",
      "kind-light": "assets/img/cards/kind-light.jpg",
      "land-gate": "assets/img/cards/land-gate.jpg",
      "land-desk": "assets/img/cards/land-desk.jpg",
      "land-word-hoard": "assets/img/cards/land-word-hoard.jpg",
      "land-registry": "assets/img/cards/land-registry.jpg",
      "land-practice-yard": "assets/img/cards/land-practice-yard.jpg",
      "land-proving-grounds": "assets/img/cards/land-proving-grounds.jpg",
      "land-wheel": "assets/img/cards/land-wheel.jpg",
      "land-sound-observatory": "assets/img/cards/land-sound-observatory.jpg",
      "land-clearing": "assets/img/cards/land-clearing.jpg",
      "land-roundhouse": "assets/img/cards/land-roundhouse.jpg",
      "land-lore-halls": "assets/img/cards/land-lore-halls.jpg",
      "land-garden": "assets/img/cards/land-garden.jpg",
      "land-high-library": "assets/img/cards/land-high-library.jpg"
    };
    for (const c of cards) c.art.image = PAINTED_ART[c.id] || null;

    // Harmony keys, computed from the kindred + home-Moon tables (§5.2):
    // a Moon duets with its kindred Kinds and triads with its home Word;
    // a Word triads with its home Moon and that Moon's kindred Kinds;
    // a Kind duets with its kindred Moons and triads with their words.
    const byId = new Map(cards.map((c) => [c.id, c]));
    const homeWordByMoon = new Map(WORDS.map((w) => [w.homeMoon, "word-" + w.slug]));
    const landsByMoon = new Map();
    for (const c of cards) {
      if (c.set !== "lands") continue;
      if (!landsByMoon.has(c.moonAffinity[0])) landsByMoon.set(c.moonAffinity[0], []);
      landsByMoon.get(c.moonAffinity[0]).push(c.id);
    }
    for (const card of cards) {
      const keys = new Set();
      if (card.set === "moons") {
        const moon = MOONS[card.moonAffinity[0] - 1];
        for (const k of KINDRED[moon.element]) keys.add("kind-" + k);
        if (homeWordByMoon.has(moon.idx)) keys.add(homeWordByMoon.get(moon.idx));
        for (const landId of landsByMoon.get(moon.idx) || []) keys.add(landId);
      } else if (card.set === "words") {
        const moonIdx = card.moonAffinity[0];
        keys.add("moon-" + String(moonIdx).padStart(2, "0"));
        for (const k of KINDRED[MOONS[moonIdx - 1].element]) keys.add("kind-" + k);
      } else if (card.set === "kinds") {
        for (const m of card.moonAffinity) {
          keys.add("moon-" + String(m).padStart(2, "0"));
          if (homeWordByMoon.has(m)) keys.add(homeWordByMoon.get(m));
          for (const landId of landsByMoon.get(m) || []) keys.add(landId);
        }
      } else if (card.set === "lands") {
        // A Land duets with its home Moon and with its element's
        // Kinds — the Moon rule and the Kind rule in one card.
        keys.add("moon-" + String(card.moonAffinity[0]).padStart(2, "0"));
        for (const k of KINDRED[card.element]) keys.add("kind-" + k);
      }
      card.harmonyKeys = [...keys].filter((id) => byId.has(id)).sort();
    }

    return cards;
  }

  const REGISTRY = buildRegistry();
  const CARDS_BY_ID = new Map(REGISTRY.map((c) => [c.id, c]));

  function cardById(id) {
    return CARDS_BY_ID.get(id) || null;
  }

  // A triad closes when the three cards are a Moon, its home Word, and
  // one of its kindred Kinds — mechanically, each names the other two
  // among its harmony keys (design §5.2; the tests prove every triad
  // the table names actually closes).
  // A triad closes when the three cards are a Moon, its seat, and
  // one of its kindred Kinds — mechanically, each names the other two
  // among its harmony keys (design §5.2; the tests prove every triad
  // the table names actually closes). The seat is the Moon's home
  // Word — or, for the five Moons that hold no Word, that Moon's
  // Voice land, and only a Voice land (improved design §2).
  function seatForMoon(moonIdx) {
    const word = WORDS.find((w) => w.homeMoon === moonIdx);
    if (word) return "word-" + word.slug;
    const voice = REGISTRY.find((c) => c.set === "lands" && c.gameRole === "voice" && c.voiceFor === moonIdx);
    return voice ? voice.id : null;
  }

  // The Asking's vocabulary (the physical deck's game, Dec 1,
  // 2026): a Moon's Voice is its seat card — its Word, or, for the
  // five Word-less Moons, its Voice Land — named the way a player
  // asks for it ("Do you hold the Voice of Moon 8, enosh?"). A
  // Moon's Sounds are the Kinds kindred to its element, and its
  // own Ground Land when it has one. The game face names both in
  // words, so the deck's map reads off the card itself; the print
  // face is generated from this same function.
  function voiceAndSoundsForMoon(moonIdx) {
    const moon = MOONS[moonIdx - 1];
    if (!moon) return null;
    const voiceId = seatForMoon(moonIdx);
    const voiceCard = voiceId ? cardById(voiceId) : null;
    const voiceName = voiceCard
      ? (voiceCard.set === "words" ? voiceCard.word.translit : voiceCard.name)
      : null;
    const soundIds = [];
    const soundNames = [];
    for (const k of KINDRED[moon.element] || []) {
      const kind = KINDS.find((x) => x.id === k);
      soundIds.push("kind-" + k);
      if (kind) soundNames.push(kind.name);
    }
    const ground = REGISTRY.find((c) => c.set === "lands" && c.gameRole === "ground" && c.moonAffinity[0] === moonIdx);
    if (ground) { soundIds.push(ground.id); soundNames.push(ground.name); }
    return { voiceId, voiceName, soundIds, soundNames };
  }

  function triadCloses(moonId, wordId, kindId) {
    const moon = cardById(moonId), word = cardById(wordId), kind = cardById(kindId);
    if (!moon || !word || !kind) return false;
    if (moon.set !== "moons" || kind.set !== "kinds") return false;
    const seatOk = word.set === "words"
      || (word.set === "lands" && word.gameRole === "voice" && word.voiceFor === moon.moonAffinity[0]);
    if (!seatOk) return false;
    return moon.harmonyKeys.includes(wordId) && moon.harmonyKeys.includes(kindId)
      && word.harmonyKeys.includes(moonId) && word.harmonyKeys.includes(kindId)
      && kind.harmonyKeys.includes(moonId) && kind.harmonyKeys.includes(wordId);
  }

  function namedTriads() {
    const out = [];
    for (const word of WORDS) {
      const moonId = "moon-" + String(word.homeMoon).padStart(2, "0");
      for (const k of KINDRED[MOONS[word.homeMoon - 1].element]) {
        out.push({ moon: moonId, word: "word-" + word.slug, kind: "kind-" + k });
      }
    }
    // The Voice triads: the five Word-less Moons, seated by their lands.
    for (const land of REGISTRY) {
      if (land.set !== "lands" || land.gameRole !== "voice") continue;
      const moonId = "moon-" + String(land.voiceFor).padStart(2, "0");
      for (const k of KINDRED[MOONS[land.voiceFor - 1].element]) {
        out.push({ moon: moonId, word: land.id, kind: "kind-" + k, voice: true });
      }
    }
    return out;
  }

  /* ------------------------- the First Card ------------------------- */

  // The First Card (design §4.1): a special instance class, generated
  // from the keeper's real Spark record at the meeting. Deterministic —
  // the same record always derives the same First Card. Its seed parse
  // follows the passport family shape (spark1-<moon>-<patternDay>-
  // <kindIndex>-<check>); the companion core is the seed's authority,
  // this is a read-only derivation from the same string.
  const FIRST_CARD = {
    id: "first-card",
    set: "first",
    rarity: "earned-only",
    class: "first-card",
    tradable: false,
    giftOnly: false,
    edition: { ...EDITION },
    playCost: { light: 1 },
    gameRole: "keepsake"
  };

  function parseSparkSeed(seed) {
    if (typeof seed !== "string") return null;
    const parts = seed.split("-");
    if (parts.length < 5 || parts[0] !== "spark1") return null;
    const moon = Number(parts[1]);
    const patternDay = Number(parts[2]);
    const kindIndex = Number(parts[3]);
    if (!Number.isInteger(moon) || moon < 1 || moon > 13) return null;
    if (!Number.isInteger(patternDay) || patternDay < 1 || patternDay > 366) return null;
    if (!Number.isInteger(kindIndex) || kindIndex < 0 || kindIndex >= KINDS.length) return null;
    return { moon, patternDay, kindIndex };
  }

  function firstCardFor(record, sparkName) {
    if (!record || typeof record.seed !== "string") return null;
    const parsed = parseSparkSeed(record.seed);
    if (!parsed) return null;
    const kind = KINDS[parsed.kindIndex];
    const moon = MOONS[parsed.moon - 1];
    const instanceId = "first-" + hash36("first-card:" + record.seed);
    const found = { patternDay: parsed.patternDay, moon: parsed.moon, via: "the-meeting" };
    const headHash = hash36(canonical({ instance: instanceId, found, keepers: ["the-keeper"] }));
    return {
      designId: FIRST_CARD.id,
      class: FIRST_CARD.class,
      instanceId,
      name: "The First Card",
      sparkName: sparkName || null,
      kind: kind.id,
      kindName: kind.name,
      moon: parsed.moon,
      moonName: moon.name,
      patternDay: parsed.patternDay,
      hueRange: kind.hues,
      seedVariant: true,
      tradable: false,
      state: "held",
      lineage: { found, keepers: ["the-keeper"], headHash }
    };
  }

  /* ------------------------- the collection store ------------------------- */

  const STORE_PREFIX = "sof.cards.v1.";

  function keeperKeyForSeed(seed) {
    return seed ? "k" + hash36("keeper:" + seed) : "guest";
  }

  function emptyCollection() {
    return { counter: 0, copies: {}, byDesign: {}, copiesByDesign: {}, firstSeedPinned: null, firstCardAck: false, declined: {} };
  }

  // Storage is injected: anything with getItem/setItem (localStorage or
  // a test shim). The store is keyed per keeper (design §4).
  function createStore(storage, keeperKey) {
    const key = STORE_PREFIX + keeperKey;
    function load() {
      try {
        const raw = storage.getItem(key);
        if (!raw) return emptyCollection();
        const data = JSON.parse(raw);
        if (!data || typeof data !== "object" || !data.copies) return emptyCollection();
        return reindex(Object.assign(emptyCollection(), data));
      } catch {
        return emptyCollection();
      }
    }
    function save(data) {
      try { storage.setItem(key, JSON.stringify(data)); } catch { /* the album rests */ }
    }

    // Copies, by design (improved design §4): a design may stand in
    // more than one copy, separated by season. copiesByDesign lists
    // a design's instances in find order; byDesign keeps pointing at
    // the first HELD copy (or the first copy, when all have moved
    // on) so every standing reader — the album tile, the match
    // trail, the Whole Record — reads the same copy it always did.
    // Rebuilt from the copies themselves on every load: a save from
    // before seasons existed migrates losslessly, nothing renamed,
    // nothing dropped.
    function reindex(data) {
      const grouped = {};
      for (const copy of Object.values(data.copies)) {
        if (!copy || !copy.designId) continue;
        (grouped[copy.designId] = grouped[copy.designId] || []).push(copy.instanceId);
      }
      data.copiesByDesign = grouped;
      for (const designId of Object.keys(grouped)) {
        const ids = grouped[designId];
        const held = ids.find((id) => data.copies[id] && data.copies[id].state === "held");
        data.byDesign[designId] = held || ids[0];
      }
      return data;
    }

    // Would collect() mint a new copy? A design mints again only
    // when the find's season differs from every existing copy's —
    // you cannot farm copies faster than the year turns. Earned-only
    // designs (the Kinds) never duplicate, by class. Where the
    // calendar does not speak (no season key), the standing
    // one-copy behaviour holds exactly.
    function wouldMint(data, design, cycleKey) {
      if (!design) return false;
      const ids = (data.copiesByDesign || {})[design.id] || [];
      if (!ids.length) return true;
      if (design.rarity === "earned-only") return false;
      if (!cycleKey) return false;
      return !ids.some((id) => {
        const copy = data.copies[id];
        return copy && copy.lineage && copy.lineage.found && copy.lineage.found.cycle === cycleKey;
      });
    }

    function lineageHead(instanceId, found, keepers) {
      return hash36(canonical({ instance: instanceId, found, keepers }));
    }

    return {
      keeperKey,
      load,
      // Find a card (improved design §4 — the season rule replaces
      // the first slice's one-copy law): collecting a design whose
      // season you already hold returns that copy; a find in a new
      // season mints a new copy with its own lineage. Traded-away
      // copies stay as tombstones and are NOT silently re-minted by
      // a repeat find in the same season — a season's copy is of
      // that season, and the next year turns.
      collect(designId, found) {
        const design = cardById(designId);
        if (!design) return null;
        const data = load();
        const cycleKey = found && typeof found.cycle === "string" && found.cycle ? found.cycle : null;
        if (!wouldMint(data, design, cycleKey)) {
          if (cycleKey) {
            const ids = (data.copiesByDesign || {})[designId] || [];
            const sameSeason = ids
              .map((id) => data.copies[id])
              .filter((c) => c && c.lineage && c.lineage.found && c.lineage.found.cycle === cycleKey);
            const heldSame = sameSeason.find((c) => c.state === "held");
            if (heldSame) return heldSame;
            if (sameSeason.length) return sameSeason[0];
          }
          return data.copies[data.byDesign[designId]] || null;
        }
        data.counter += 1;
        const instanceId = "cx" + hash36(keeperKey + ":" + designId + ":" + data.counter);
        const foundRecord = {
          patternDay: found && Number.isInteger(found.patternDay) ? found.patternDay : null,
          moon: found && Number.isInteger(found.moon) ? found.moon : (design.home.moon || null),
          via: found && found.via ? String(found.via) : design.home.act,
          cycle: cycleKey
        };
        const copy = {
          designId,
          instanceId,
          state: "held",
          tradable: design.tradable,
          giftOnly: !!design.giftOnly,
          lineage: {
            found: foundRecord,
            keepers: ["the-keeper"],
            headHash: lineageHead(instanceId, foundRecord, ["the-keeper"])
          }
        };
        data.copies[instanceId] = copy;
        reindex(data);
        save(data);
        return copy;
      },
      // Every copy of a design, in find order (held and tombstoned).
      copiesFor(designId) {
        const data = load();
        return ((data.copiesByDesign || {})[designId] || [])
          .map((id) => data.copies[id])
          .filter(Boolean);
      },
      // True when a find in this season would mint a new copy.
      canCollect(designId, cycleKey) {
        const design = cardById(designId);
        if (!design) return false;
        return wouldMint(load(), design, typeof cycleKey === "string" && cycleKey ? cycleKey : null);
      },
      // A recorded transfer event (the local model of the trade
      // protocol's outcome): the chain extends, the head-hash changes,
      // the copy tombstones. The First Card and any never-tradable
      // class refuse by class.
      recordTransfer(instanceId, toKeeper) {
        const data = load();
        const copy = data.copies[instanceId];
        if (!copy || copy.state !== "held") return null;
        if (copy.tradable === false && !copy.giftOnly) return null;
        copy.lineage.keepers.push(String(toKeeper || "another-keeper"));
        copy.lineage.headHash = lineageHead(copy.instanceId, copy.lineage.found, copy.lineage.keepers);
        copy.state = "traded-away";
        copy.partedDay = null; // stamped by the layer with the real Pattern Day when known
        reindex(data);
        save(data);
        return copy;
      },
      heldCopies() {
        return Object.values(load().copies).filter((c) => c.state === "held");
      },
      tombstones() {
        return Object.values(load().copies).filter((c) => c.state === "traded-away");
      },
      copyFor(designId) {
        const data = load();
        const id = data.byDesign[designId];
        return id ? data.copies[id] || null : null;
      },
      pinFirstSeed(seed) {
        const data = load();
        if (!data.firstSeedPinned && seed) {
          data.firstSeedPinned = seed;
          save(data);
        }
        return data.firstSeedPinned;
      },
      pinnedFirstSeed() {
        return load().firstSeedPinned;
      },
      ackFirstCard() {
        const data = load();
        data.firstCardAck = true;
        save(data);
      },
      firstCardAcked() {
        return !!load().firstCardAck;
      },
      decline(designId) {
        const data = load();
        data.declined[designId] = true;
        save(data);
      },
      declined(designId) {
        return !!load().declined[designId];
      }
    };
  }

  /* ------------------------- the match foundation ------------------------- */

  // Match codes in the passport family (design §7.1): CDX1-<seed>-<two
  // check letters>. A mistyped code is refused whole.
  const MATCH_PREFIX = "CDX1";
  function matchCheckLetters(payload) {
    const h = hashString("match:" + payload);
    const a = String.fromCharCode(65 + (h % 26));
    const b = String.fromCharCode(65 + (Math.floor(h / 26) % 26));
    return a + b;
  }

  function makeMatchCode(seedNumber) {
    const payload = (seedNumber >>> 0).toString(36).toUpperCase();
    return MATCH_PREFIX + "-" + payload + "-" + matchCheckLetters(payload);
  }

  function parseMatchCode(code) {
    if (typeof code !== "string") return null;
    const parts = code.trim().toUpperCase().split("-");
    if (parts.length !== 3 || parts[0] !== MATCH_PREFIX) return null;
    if (matchCheckLetters(parts[1]) !== parts[2]) return null;
    const seed = parseInt(parts[1], 36);
    if (!Number.isFinite(seed)) return null;
    return { seed };
  }

  function collectionHash(cardIds) {
    return hash36("collection:" + [...cardIds].sort().join(","));
  }

  /* ----- the match, revised (design §5, the do-better pass) -----
   * Each keeper builds their OWN field toward full resonance; every
   * card played sounds into a SHARED SKY whose root Moon shifts with
   * what has been played, so a play changes the music the other side
   * must answer. Nothing is ever played into another's field. A
   * dissonant card hangs in the sky, and either keeper may GATHER it
   * by playing its re-tune — banked gathered dissonance is the only
   * currency that pays for a triad completed across two Moons. Every
   * fourth round the Moon turns: affinities rotate, announced ahead.
   * The First Card is each deck's heart: a wild harmony in its
   * Spark's kind, once per match, never dimmed or gathered. A match
   * NEVER moves an instance: win or lose, collections leave unchanged. */

  const DECK_MAX = 20;             // a match deck is at most 20 instances
  const GATHER_CAP = 3;            // the bank holds at most 3 gathered dissonance
  const SKY_SLOTS = 3;             // at most 3 dissonant cards hang in the sky
  const CROSS_TRIAD_COST = 2;      // gathered dissonance a cross-Moon triad costs
  const PLAYS_PER_MOON_TURN = 8;   // every fourth round (2 plays = a round)

  // Consonance class of a hum against any root (the registry's
  // resonance rule, generalized from the 432 Hz root).
  function consonanceClass(hz, rootHz) {
    if (!hz || !rootHz) return 0;
    let f = hz;
    while (f > rootHz * 1.5) f /= 2;
    while (f < rootHz * 0.75) f *= 2;
    const ratio = f / rootHz;
    const near = (target) => Math.abs(ratio - target) / target <= 0.015;
    if (near(1) || near(2)) return 3;
    if (near(1.5) || near(4 / 3)) return 2;
    if (near(1.25) || near(5 / 3)) return 1;
    return 0;
  }

  // M3 (improved design §3): the sky hears intervals. A frequency
  // card's sky-step is its consonance class against the sky's
  // current root — the registry's hums carry {hz}, never a `type`
  // field, so the old test fell through to the printed resonance
  // for every card and the sky turned at one deaf rate. Word cards
  // keep their letter class.
  function intervalClass(card, moonIndex) {
    const root = MOONS[moonIndex - 1];
    if (!root) return 0;
    if (card.hum && typeof card.hum.hz === "number") return consonanceClass(card.hum.hz, root.freq);
    return card.resonance; // word motifs contribute their letter class
  }

  // The Moon the table currently answers to: the sky's root Moon,
  // rotated by the Moon turns the match has lived through.
  function moonTurnOffset(state) { return Math.floor(state.plays / PLAYS_PER_MOON_TURN); }
  function effectiveMoon(state) {
    return ((state.sky.rootMoon - 1 + moonTurnOffset(state)) % 13) + 1;
  }
  function moonTurnInfo(state) {
    const into = state.plays % PLAYS_PER_MOON_TURN;
    return {
      offset: moonTurnOffset(state),
      effectiveMoon: effectiveMoon(state),
      playsUntilTurn: PLAYS_PER_MOON_TURN - into,
      // The Spark announces the turn one round (2 plays) ahead.
      announced: PLAYS_PER_MOON_TURN - into <= 2
    };
  }

  function harmonizesWith(card, moonIndex) {
    const moon = MOONS[moonIndex - 1];
    if (!moon) return false;
    if (card.set === "moons") return card.moonAffinity[0] === moonIndex || card.element === moon.element;
    if (card.set === "kinds") return (KINDRED[moon.element] || []).includes(card.kind.id);
    if (card.set === "words") return card.moonAffinity[0] === moonIndex;
    // A Land harmonizes under its home Moon or any Moon sharing its
    // element — the Moon rule and the Kind rule in one card.
    if (card.set === "lands") return card.moonAffinity[0] === moonIndex || card.element === moon.element;
    return false;
  }

  // The solo daily table: the same 12 cards for everyone on a Pattern
  // Day, drawn deterministically from the whole registry by the day.
  function dailyTable(patternDay) {
    const rand = mulberry32(hashString("daily-table:" + patternDay));
    const ids = REGISTRY.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids.slice(0, 12);
  }

  // The deterministic initial state (design §7.1): same code + same
  // decks in → the identical match out, on any two devices. A deck is
  // the keeper's own instances by design id (deck rules, design §5.7):
  // at most DECK_MAX, one entry per instance held. affinity:
  // { a: kindId, b: kindId } — each keeper's Spark kind.
  // opts.band (M5): an optional [low, high] target band — the solo
  // table steps its band with the Pattern Year. Without it the
  // standing 6–11 behaviour holds exactly (same seed draws, same
  // order), so every standing pin stands.
  function deriveMatch(code, collA, collB, affinity, opts) {
    const parsed = parseMatchCode(code);
    if (!parsed) return null;
    if (collA.length > DECK_MAX || collB.length > DECK_MAX) return null;
    const rand = mulberry32(hashString("match-state:" + code.toUpperCase()));
    const fieldMoon = 1 + Math.floor(rand() * 13);
    const band = opts && Array.isArray(opts.band) && opts.band.length === 2 ? opts.band : null;
    const targetResonance = band
      ? band[0] + Math.floor(rand() * (band[1] - band[0] + 1))
      : 6 + Math.floor(rand() * 6);
    function deal(ids) {
      // A deck derives from the sorted set, so the order a keeper's
      // album happens to list copies in can never change the match.
      const deck = [...ids].sort();
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return { hand: deck.slice(0, 5), deck: deck.slice(5) };
    }
    const a = deal(collA);
    const b = deal(collB);
    // The sky's refill stream: notes the sky sounds as dissonance is
    // gathered out of it, drawn from the match seed (§5.3).
    const skyStream = [];
    for (let i = 0; i < 32; i++) skyStream.push(1 + Math.floor(rand() * 13));
    return {
      v: 2,
      code: code.toUpperCase(),
      fieldMoon,
      rootHz: MOONS[fieldMoon - 1].freq,
      targetResonance,
      collections: { a: collectionHash(collA), b: collectionHash(collB) },
      affinity: { a: affinity && affinity.a || null, b: affinity && affinity.b || null },
      hearts: { a: { used: false }, b: { used: false } },
      hands: { a: a.hand, b: b.hand },
      decks: { a: a.deck, b: b.deck },
      fields: { a: [], b: [] },
      locked: { a: [], b: [] },
      lockedTriads: { a: [], b: [] },
      sky: { rootMoon: fieldMoon, shift: 0, dissonance: [], sounded: 0 },
      skyStream,
      skyStreamIndex: 0,
      gathered: { a: 0, b: 0 },
      resonanceBy: { a: 0, b: 0 },
      light: { a: 7, b: 7 },
      turn: "a",
      plays: 0,
      complete: false,
      winner: null
    };
  }

  // Sound a card into the sky: its interval steps advance the sky's
  // shift; a full scale of steps (7) turns the sky's root Moon.
  function soundIntoSky(next, card) {
    next.sky.sounded += 1;
    next.sky.shift += 1 + intervalClass(card, next.sky.rootMoon);
    while (next.sky.shift >= 7) {
      next.sky.shift -= 7;
      next.sky.rootMoon = (next.sky.rootMoon % 13) + 1;
    }
  }

  // Field consonance (M4, improved design §3): two cards standing
  // in one field are consonant when their hums answer each other —
  // two frequency hums at consonance class ≥ 2 against each other,
  // or a Word beside a card of its home Moon. The First Card stands
  // in its Spark's kind.
  function fieldCardFor(state, side, id) {
    if (id === "first-card") {
      const kindId = state.affinity && state.affinity[side];
      return kindId ? cardById("kind-" + kindId) : null;
    }
    return cardById(id);
  }

  function consonantPair(a, b) {
    if (!a || !b) return false;
    if (a.hum && typeof a.hum.hz === "number" && b.hum && typeof b.hum.hz === "number") {
      return consonanceClass(a.hum.hz, b.hum.hz) >= 2;
    }
    const word = a.set === "words" ? a : (b.set === "words" ? b : null);
    if (word) {
      const other = word === a ? b : a;
      return other.set !== "words" && (other.moonAffinity || []).includes(word.moonAffinity[0]);
    }
    return false;
  }

  // The field partner a card would sound beside, if any — the M4
  // lift, readable before the play is committed. The Table's
  // preview and the Tuner's ear both read it here; nothing
  // re-derives it downstream.
  function fieldConsonance(state, side, cardId) {
    const card = cardById(cardId);
    if (!card || !state || !state.fields) return null;
    for (const id of state.fields[side] || []) {
      if (consonantPair(card, fieldCardFor(state, side, id))) return id;
    }
    return null;
  }

  // What a plain sound of this card would score right now — the
  // note itself: printed resonance, the Spark-kind affinity, the
  // Call's double, the field's consonance +1. Duets and triads
  // answer on top of this and are not promised here.
  function soundingPreview(state, side, cardId, callMoon) {
    const card = cardById(cardId);
    if (!card || !state) return null;
    if (!harmonizesWith(card, effectiveMoon(state))) {
      return { harmonizes: false, gained: 0, consonanceWith: null };
    }
    let gained = card.resonance;
    if (card.set === "kinds" && state.affinity && state.affinity[side]
      && card.kind.id === state.affinity[side]) gained += 1;
    if (callMoon && card.moonAffinity[0] === callMoon) gained *= 2;
    const partner = fieldConsonance(state, side, cardId);
    if (partner) gained += 1;
    return { harmonizes: true, gained, consonanceWith: partner };
  }

  // Apply one play, §7.2 style: the acting side presents the hash of
  // the state it holds; if the hashes differ, the move is refused
  // whole — play stops honestly rather than drifting.
  function applyPlay(state, play) {
    if (!state || state.complete) return { ok: false, reason: "match-complete" };
    if (!play || stateHash(state) !== play.expectedHash) return { ok: false, reason: "state-mismatch" };
    const by = play.by;
    if (by !== "a" && by !== "b") return { ok: false, reason: "unknown-side" };
    if (state.turn !== by) return { ok: false, reason: "not-your-turn" };
    // A side to move that cannot move ends the match where it
    // stands: no light to sound with (every play costs one), or
    // no card in hand, nothing left to draw, and the heart spent.
    // The sky is scored as it stands — never a coin toss, never a
    // deadlock. (The Table's settleIfSpent spoke this law first,
    // one layer up; the strength harness found the deadlock it
    // was covering, and the engine owns the law now.)
    const cannotMove = state.light[by] <= 0
      || (state.hands[by].length === 0 && state.decks[by].length === 0 && state.hearts[by].used);
    if (cannotMove) {
      const ended = JSON.parse(JSON.stringify(state));
      ended.complete = true;
      ended.winner = ended.resonanceBy.a === ended.resonanceBy.b ? "draw"
        : (ended.resonanceBy.a > ended.resonanceBy.b ? "a" : "b");
      return {
        ok: true, state: ended, event: "ended-spent", gained: 0, triadMoon: null,
        detail: { base: null, affinity: false, callDoubled: false, callMoon: null, heldAtRim: false, consonanceWith: null, duet: false, triadMoon: null }
      };
    }

    const next = JSON.parse(JSON.stringify(state));
    let gained = 0;
    let event = "played";
    let triadMoon = null;
    // The play's accounts, named for the Table's log line: base
    // resonance, the affinity lift, the Call's double, the field
    // consonance partner (M4), the duet, the triad. Additive — the
    // standing return shape stands.
    const detail = {
      base: null, affinity: false, callDoubled: false, callMoon: null, heldAtRim: false,
      consonanceWith: null, duet: false, triadMoon: null
    };

    function finish() {
      next.resonanceBy[by] += gained;
      // The Call is answered, not obeyed: a called note swells the
      // sky but cannot fill it. A pure called sound that would
      // cross the rim rests one under it — the sky fills on a
      // keeper's own sound: a plain note, a duet, a triad, or the
      // heart. (The strength harness proved the burst line —
      // double everything, close in two plays — dominant until
      // the swell lost the right to close.)
      if (detail.callDoubled && !detail.duet && !triadMoon
        && next.resonanceBy[by] >= next.targetResonance) {
        next.resonanceBy[by] = next.targetResonance - 1;
        detail.heldAtRim = true;
      }
      if (next.resonanceBy[by] >= next.targetResonance) {
        next.complete = true;
        next.winner = by;
      }
      next.turn = by === "a" ? "b" : "a";
      // The incoming side draws back up to a hand of 4 (M7): a
      // fuller hand is a fuller choice — the strength harness
      // measures the difference.
      while (next.hands[next.turn].length < 4 && next.decks[next.turn].length) {
        next.hands[next.turn].push(next.decks[next.turn].shift());
      }
      if (!next.complete
        && ((next.light.a <= 0 && next.light.b <= 0)
          || (next.hands.a.length === 0 && next.hands.b.length === 0
            && next.decks.a.length === 0 && next.decks.b.length === 0))) {
        next.complete = true;
        next.winner = next.resonanceBy.a === next.resonanceBy.b ? "draw"
          : (next.resonanceBy.a > next.resonanceBy.b ? "a" : "b");
      }
      detail.triadMoon = triadMoon;
      return { ok: true, state: next, event, gained, triadMoon, detail };
    }

    // --- the heart: the First Card, played from beside the deck ---
    if (play.cardId === "first-card") {
      const kindId = next.affinity[by];
      if (!kindId) return { ok: false, reason: "no-heart" };
      if (next.hearts[by].used) return { ok: false, reason: "heart-spent" };
      const kind = KINDS.find((k) => k.id === kindId);
      next.hearts[by].used = true;
      next.light[by] -= 1;
      next.plays += 1;
      next.fields[by].push("first-card");
      // A wild harmony in its Spark's kind: resonance 2, +1 affinity.
      gained += 3;
      event = "heart";
      soundIntoSky(next, cardById("kind-" + kindId) || { resonance: 2, hum: null });
      checkTriad(next, by, kind);
      if (event === "heart" && triadMoon) event = "triad";
      return finish();
    }

    const card = cardById(play.cardId);
    if (!card) return { ok: false, reason: "unknown-card" };
    const handIndex = next.hands[by].indexOf(play.cardId);
    if (handIndex < 0) return { ok: false, reason: "card-not-in-hand" };

    // --- the gather: play a dimmed card's re-tune, bank its dissonance ---
    if (play.gather) {
      const target = cardById(play.gather);
      if (!target || !next.sky.dissonance.includes(play.gather)) return { ok: false, reason: "not-in-sky" };
      const shares = target.element === card.element
        || target.moonAffinity.some((m) => card.moonAffinity.includes(m));
      if (!shares) return { ok: false, reason: "not-its-retune" };
      if (next.gathered[by] >= GATHER_CAP) return { ok: false, reason: "bank-full" };
      next.hands[by].splice(handIndex, 1);
      next.light[by] -= 1;
      next.plays += 1;
      next.sky.dissonance = next.sky.dissonance.filter((id) => id !== play.gather);
      next.gathered[by] += 1;
      // The sky refills from the match seed: the next stream note sounds.
      if (next.skyStreamIndex < next.skyStream.length) {
        next.skyStreamIndex += 1;
        next.sky.shift += 1;
        while (next.sky.shift >= 7) {
          next.sky.shift -= 7;
          next.sky.rootMoon = (next.sky.rootMoon % 13) + 1;
        }
      }
      event = "gathered";
      return finish();
    }

    // --- an ordinary play, into the keeper's OWN field ---
    next.hands[by].splice(handIndex, 1);
    next.light[by] -= 1;
    next.plays += 1;
    const moonNow = effectiveMoon(next);
    const fieldBefore = [...next.fields[by]];

    if (harmonizesWith(card, moonNow)) {
      gained += card.resonance;
      detail.base = card.resonance;
      if (card.set === "kinds" && next.affinity[by] && card.kind.id === next.affinity[by]) {
        gained += 1;
        detail.affinity = true;
      }
      // The Call: name the Moon whose note the field needs; play that
      // note and its resonance doubles. A missed call costs nothing —
      // but a landed Call leans the sky: the root steps one Moon
      // toward the Moon called, for both sides. The double is never
      // free; it is answered by a sky that has moved. (The strength
      // harness proved the un-leaned Call a dominant line — always
      // call, always double, no decision. The lean makes it one.)
      let called = false;
      if (play.callMoon && card.moonAffinity[0] === play.callMoon) {
        gained *= 2;
        called = true;
        detail.callDoubled = true;
        detail.callMoon = play.callMoon;
      }
      // Field consonance (M4): the note answers a card already
      // standing in your field — +1, once per play, read against the
      // field as it stood before this card landed. The Call does not
      // double it; the heart never earns it.
      const consonanceWith = fieldConsonance(next, by, play.cardId);
      if (consonanceWith) {
        gained += 1;
        detail.consonanceWith = consonanceWith;
      }
      next.fields[by].push(play.cardId);
      event = called ? "called-and-sounded" : "sounded";
      soundIntoSky(next, card);
      if (called) {
        // The sky leans in answer: one Moon toward the Moon called.
        const lean = (play.callMoon - next.sky.rootMoon + 13) % 13;
        if (lean >= 1 && lean <= 6) next.sky.rootMoon = (next.sky.rootMoon % 13) + 1;
        else if (lean >= 7) next.sky.rootMoon = ((next.sky.rootMoon + 11) % 13) + 1;
      }
      // A duet with a partner already sounding in your own field
      // returns 1 light.
      const partnerPresent = fieldBefore.some((id) => {
        const c = id === "first-card" ? null : cardById(id);
        return c && card.harmonyKeys.includes(id);
      });
      if (partnerPresent) { next.light[by] += 1; event = "duet"; detail.duet = true; }
      checkTriad(next, by, null);
      if (triadMoon) { event = "triad"; detail.triadMoon = triadMoon; }
    } else {
      // Dissonance is material: the card hangs in the shared sky,
      // gatherable by either keeper. If the sky is full, its note
      // falls for this match — the instance itself is untouched.
      if (next.sky.dissonance.length < SKY_SLOTS) {
        next.sky.dissonance.push(play.cardId);
        event = "dimmed";
      } else {
        event = "fell-sky-full";
      }
    }
    return finish();

    // A triad standing in the keeper's own field locks as attuned.
    // On the Moon the table answers to, it is free; across two Moons
    // it costs gathered dissonance — the only thing that currency buys.
    function checkTriad(st, side, heartKind) {
      const field = st.fields[side];
      for (let m = 1; m <= 13; m++) {
        if (st.lockedTriads[side].includes(m)) continue;
        const moonId = "moon-" + String(m).padStart(2, "0");
        // The seat: the Moon's home Word — or its Voice land, for
        // the five Moons that hold no Word (improved design §2).
        const seatId = seatForMoon(m);
        if (!seatId || !field.includes(moonId) || !field.includes(seatId)) continue;
        const moonElement = MOONS[m - 1].element;
        let kindId = field.find((id) => {
          const c = cardById(id);
          return c && c.set === "kinds" && (KINDRED[moonElement] || []).includes(c.kind.id)
            && !st.locked[side].includes(id);
        });
        if (!kindId && heartKind && field.includes("first-card")
          && (KINDRED[moonElement] || []).includes(heartKind.id)) {
          kindId = "first-card";
        }
        if (!kindId) continue;
        const cost = m === effectiveMoon(st) ? 0 : CROSS_TRIAD_COST;
        if (st.gathered[side] < cost) { event = "triad-waits"; continue; }
        st.gathered[side] -= cost;
        st.lockedTriads[side].push(m);
        let chord = 0;
        for (const id of [moonId, seatId, kindId]) {
          chord += id === "first-card" ? 2 : cardById(id).resonance;
          st.locked[side].push(id);
        }
        gained += chord + 2;
        st.light[side] += 2;
        triadMoon = m;
        return;
      }
    }
  }

  // Solo: the field answers. Side b is the day itself; its play is a
  // pure function of the state (the Spark referees and voices it).
  // The field has a MANNER (M2, improved design §3), dealt by the
  // match code and named by the Spark at the table's opening — three
  // honest ways of playing, each beatable, none a pushover:
  //   the Gatherer banks dissonance first, then sounds its best;
  //   the Caller sounds its strongest card and Calls its home Moon;
  //   the Tuner plays toward the triad — the completing card first,
  //   then a duet partner, then its strongest sounding card.
  // fieldAnswer(state) with no manner derives it from the code, so
  // every standing caller keeps the same table.
  const MANNERS = [
    { id: "gatherer", name: "the Gatherer", line: "The field gathers first — it will bank the sky's dissonance before it sings." },
    { id: "caller", name: "the Caller", line: "The field calls its Moon — expect doubled notes, answered loud." },
    { id: "tuner", name: "the Tuner", line: "The field tunes toward the triad — it plays the card that completes the chord." }
  ];

  function mannerFor(code) {
    const parsed = parseMatchCode(code);
    if (!parsed) return MANNERS[0];
    return MANNERS[parsed.seed % MANNERS.length];
  }

  // The field's ear: it ranks sounding cards by what they would
  // actually gain — resonance, its affinity, and the consonance
  // of the field it has built — never by the printed number
  // alone. A field that ignored free consonance would be a
  // straw opponent, and the strength proof would prove nothing.
  function strongestSounding(state, side, ids, callMoon) {
    let best = null;
    let bestGain = -1;
    for (const id of ids) {
      const preview = soundingPreview(state, side, id, callMoon || null);
      if (!preview || !preview.harmonizes) continue;
      if (preview.gained > bestGain) { best = id; bestGain = preview.gained; }
    }
    return best;
  }

  // Would sounding this card now lock a triad for the side? Reads
  // the field as it would stand after the play — the Tuner's ear.
  function wouldLockTriad(state, side, cardId) {
    const field = [...(state.fields[side] || []), cardId];
    for (let m = 1; m <= 13; m++) {
      if ((state.lockedTriads[side] || []).includes(m)) continue;
      const moonId = "moon-" + String(m).padStart(2, "0");
      const seatId = seatForMoon(m);
      if (!seatId || !field.includes(moonId) || !field.includes(seatId)) continue;
      const moonElement = MOONS[m - 1].element;
      const hasKind = field.some((id) => {
        const c = cardById(id);
        return c && c.set === "kinds" && (KINDRED[moonElement] || []).includes(c.kind.id)
          && !(state.locked[side] || []).includes(id);
      });
      if (!hasKind) continue;
      const cost = m === effectiveMoon(state) ? 0 : CROSS_TRIAD_COST;
      if ((state.gathered[side] || 0) < cost) continue;
      return m;
    }
    return null;
  }

  function fieldAnswer(state, manner) {
    if (!state || state.complete || state.turn !== "b") return null;
    const hand = state.hands.b;
    if (!hand.length) return null;
    const m = manner && MANNERS.some((x) => x.id === manner) ? manner : mannerFor(state.code).id;
    const moonNow = effectiveMoon(state);
    const hash = stateHash(state);
    const sounding = hand.filter((id) => harmonizesWith(cardById(id), moonNow));

    // Answering the near-miss: when the keeper stands one under
    // the rim, the field stops playing its habits and plays to
    // close or to answer — the completing card first, else its
    // strongest plain sound (a called note cannot fill its sky
    // either). Any real opponent answers a near-miss; a field
    // that didn't would gift the race to whoever rushed first.
    if (state.resonanceBy.a >= state.targetResonance - 1) {
      const completing = sounding.find((id) => wouldLockTriad(state, "b", id));
      if (completing) return { by: "b", cardId: completing, expectedHash: hash };
      let best = null;
      let bestGain = -1;
      for (const id of sounding) {
        const preview = soundingPreview(state, "b", id, null);
        if (preview && preview.gained > bestGain) { best = id; bestGain = preview.gained; }
      }
      if (best) return { by: "b", cardId: best, expectedHash: hash };
    }

    if (m === "gatherer") {
      // Bank first: any card in hand that re-tunes a sky card.
      for (const skyId of state.sky.dissonance) {
        const target = cardById(skyId);
        if (!target) continue;
        const retune = hand.find((id) => {
          const c = cardById(id);
          return c && (target.element === c.element
            || target.moonAffinity.some((mm) => c.moonAffinity.includes(mm)));
        });
        if (retune && state.gathered.b < GATHER_CAP) {
          return { by: "b", cardId: retune, gather: skyId, expectedHash: hash };
        }
      }
      // Nothing to bank: sound the strongest card held.
      const best = strongestSounding(state, "b", hand);
      if (best) return { by: "b", cardId: best, expectedHash: hash };
    }

    if (m === "caller") {
      // The Caller ranks by the called gain — it knows its own trick.
      let best = null;
      let bestGain = -1;
      for (const id of hand) {
        const card = cardById(id);
        if (!card) continue;
        const preview = soundingPreview(state, "b", id, card.moonAffinity[0]);
        if (preview && preview.harmonizes && preview.gained > bestGain) { best = id; bestGain = preview.gained; }
      }
      if (best) {
        return { by: "b", cardId: best, callMoon: cardById(best).moonAffinity[0], expectedHash: hash };
      }
    }

    if (m === "tuner") {
      const completing = sounding.find((id) => wouldLockTriad(state, "b", id));
      if (completing) return { by: "b", cardId: completing, expectedHash: hash };
      const duetPartner = sounding.find((id) =>
        (state.fields.b || []).some((fid) => {
          const c = fid === "first-card" ? null : cardById(fid);
          return c && cardById(id).harmonyKeys.includes(fid);
        }));
      if (duetPartner) return { by: "b", cardId: duetPartner, expectedHash: hash };
      const best = strongestSounding(state, "b", hand);
      if (best) return { by: "b", cardId: best, expectedHash: hash };
    }

    // The standing manner (the Gatherer's fallback, and every
    // manner's last resort): sound a harmonizing card when one is
    // held, choosing by the day-seeded rotation. On a dead turn —
    // nothing held harmonizes — the field plays its heart before
    // it throws a card away: the First Card always sounds, and a
    // field that spent its heart only on silence would be a straw
    // opponent. (The strength harness's tuning pass found the
    // dead turns: whole matches where the field landed nothing
    // while its heart sat unplayed, and the always-call line
    // farmed them.)
    if (!sounding.length && state.hearts.b && !state.hearts.b.used
      && state.affinity && state.affinity.b) {
      return { by: "b", cardId: "first-card", expectedHash: hash };
    }
    const pool = sounding.length ? sounding : hand;
    const pick = pool[hashString("field-answer:" + state.code + ":" + state.plays) % pool.length];
    return { by: "b", cardId: pick, expectedHash: hash };
  }

  /* ------------------------- the artwork window ------------------------- */

  // Derived art for the card's artwork window (design §13: a card's
  // face is computed from the record, not a fixed image). Every card's
  // art is drawn from its own data — the element palette, the Moon and
  // its phase in the thirteen, the kind's hue range, the word itself —
  // by deterministic string building: the same card draws the same sky
  // on every device, and no external image is ever fetched. `dim`
  // draws the silhouette a missing card wears in the album.
  function artColors(card, dim) {
    if (dim) return { deep: "#0a0d18", accent: "#39415e", ivory: "#59617c", glow: "#232838" };
    const pal = (card && card.art && card.art.palette) || ["#0b1026", "#d99545"];
    return { deep: pal[0], accent: pal[1], ivory: "#f4f1e8", glow: pal[1] };
  }

  function starField(rand, n, color) {
    let s = "";
    for (let i = 0; i < n; i++) {
      s += '<circle cx="' + (rand() * 200).toFixed(1) + '" cy="' + (rand() * 100).toFixed(1)
        + '" r="' + (0.5 + rand() * 0.9).toFixed(2) + '" fill="' + color
        + '" opacity="' + (0.25 + rand() * 0.6).toFixed(2) + '"/>';
    }
    return s;
  }

  function dotRing(cx, cy, r, count, color, opacity, dotR) {
    let s = "";
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 - Math.PI / 2;
      s += '<circle cx="' + (cx + r * Math.cos(a)).toFixed(1) + '" cy="' + (cy + r * Math.sin(a)).toFixed(1)
        + '" r="' + dotR + '" fill="' + color + '" opacity="' + opacity + '"/>';
    }
    return s;
  }

  function orbArt(cx, cy, hue, colors, rand) {
    const gid = "orb" + Math.round(hue);
    let s = '<defs><radialGradient id="' + gid + '">'
      + '<stop offset="0%" stop-color="hsl(' + hue + ' 85% 74%)"/>'
      + '<stop offset="55%" stop-color="hsl(' + hue + ' 72% 48%)"/>'
      + '<stop offset="100%" stop-color="hsl(' + hue + ' 70% 40%)" stop-opacity="0"/></radialGradient></defs>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="42" fill="url(#' + gid + ')" opacity="0.5"/>';
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="23" fill="url(#' + gid + ')"/>';
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="54" ry="17" fill="none" stroke="' + colors.accent
      + '" stroke-width="1.2" opacity="0.65" transform="rotate(-18 ' + cx + ' ' + cy + ')"/>';
    for (let i = 0; i < 3; i++) {
      const a = rand() * Math.PI * 2;
      const ex = cx + 54 * Math.cos(a), ey = cy + 17 * Math.sin(a);
      const rx = ex - cx, ry = ey - cy;
      const ca = Math.cos(-18 * Math.PI / 180), sa = Math.sin(-18 * Math.PI / 180);
      s += '<circle cx="' + (cx + rx * ca - ry * sa).toFixed(1) + '" cy="' + (cy + rx * sa + ry * ca).toFixed(1)
        + '" r="2" fill="' + colors.ivory + '"/>';
    }
    return s;
  }

  function cardArtSVG(card, opts) {
    opts = opts || {};
    const dim = !!opts.dim;
    const colors = artColors(card, dim);
    const gid = "sky-" + String(card.id || "card").replace(/[^a-z0-9-]/g, "") + (dim ? "-dim" : "");
    const rand = mulberry32(hashString("art:" + card.id));
    let s = '<svg viewBox="0 0 200 140" role="img" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">';
    s += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="' + colors.deep + '"/>'
      + '<stop offset="100%" stop-color="' + colors.glow + '"/></linearGradient></defs>';
    s += '<rect width="200" height="140" fill="url(#' + gid + ')"/>';
    s += starField(rand, dim ? 8 : 16, colors.ivory);
    if (card.set === "moons") {
      const idx = card.moonAffinity[0];
      const lit = idx / 13; // the Moon's place in the thirteen reads as its phase
      s += dotRing(100, 64, 46, 28, colors.accent, dim ? 0.35 : 0.55, 1.3);
      s += '<circle cx="100" cy="64" r="27" fill="#10182e" stroke="' + colors.accent + '" stroke-width="1.2"/>';
      s += '<defs><clipPath id="' + gid + '-clip"><circle cx="100" cy="64" r="27"/></clipPath></defs>';
      s += '<g clip-path="url(#' + gid + '-clip)"><circle cx="100" cy="64" r="27" fill="' + colors.accent + '" opacity="' + (dim ? 0.25 : 0.9) + '"/>'
        + '<circle cx="' + (100 + (1 - 2 * lit) * 30).toFixed(1) + '" cy="58" r="24" fill="' + colors.deep + '" opacity="0.88"/></g>';
      s += '<path d="M0 128 Q100 112 200 128 L200 140 L0 140 Z" fill="' + colors.deep + '" opacity="0.75"/>';
    } else if (card.set === "words" && card.word) {
      s += dotRing(100, 62, 48, Math.max(card.hum.beats || 3, 3), colors.accent, dim ? 0.35 : 0.6, 1.8);
      s += '<text x="100" y="80" text-anchor="middle" font-family="serif" font-size="46" fill="' + colors.ivory + '">' + card.word.hebrew + "</text>";
      s += '<text x="100" y="112" text-anchor="middle" font-family="serif" font-size="11" letter-spacing="3" fill="' + colors.accent + '">' + card.word.translit.toUpperCase() + "</text>";
    } else if (card.set === "kinds" && card.kind) {
      const hue = opts.hue != null ? opts.hue : Math.round((card.art.hueRange[0] + card.art.hueRange[1]) / 2);
      s += orbArt(100, 66, hue, colors, rand);
    } else if (card.set === "lands") {
      // The horizon scene (design treatment, option A): the land's
      // own colour lying over its element's deep, one seeded
      // standing mark, and the thirteen-dot ring with the home
      // Moon's dot lit in ivory. A Voice land wears the open ring —
      // it can speak for its Moon.
      const landColor = (card.art && card.art.landColor) || colors.accent;
      s += '<path d="M0 96 Q60 84 110 94 T200 90 L200 140 L0 140 Z" fill="' + landColor + '" opacity="' + (dim ? 0.2 : 0.5) + '"/>';
      s += '<path d="M0 108 Q70 98 130 106 T200 104 L200 140 L0 140 Z" fill="' + colors.deep + '" opacity="0.8"/>';
      const markX = 34 + Math.floor(rand() * 132);
      s += '<rect x="' + (markX - 3) + '" y="66" width="6" height="30" fill="' + landColor + '" opacity="' + (dim ? 0.4 : 0.9) + '"/>';
      s += '<circle cx="' + markX + '" cy="60" r="4" fill="' + colors.ivory + '" opacity="' + (dim ? 0.4 : 0.9) + '"/>';
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * Math.PI * 2 - Math.PI / 2;
        const home = (i + 1) === card.moonAffinity[0];
        s += '<circle cx="' + (168 + 22 * Math.cos(a)).toFixed(1) + '" cy="' + (30 + 22 * Math.sin(a)).toFixed(1)
          + '" r="' + (home ? 3 : 1.6) + '" fill="' + (home ? colors.ivory : landColor)
          + '" opacity="' + (home ? 1 : 0.55) + '"/>';
      }
      if (card.gameRole === "voice") {
        s += '<circle cx="168" cy="30" r="26" fill="none" stroke="' + colors.ivory + '" stroke-width="1" opacity="0.7" stroke-dasharray="3 3"/>';
      }
    }
    s += "</svg>";
    return s;
  }

  // The First Card's art: its Spark's orb in the kind's hue, ringed by
  // the thirteen Moons it was met among. fc is a firstCardFor() result.
  function firstCardArtSVG(fc, opts) {
    opts = opts || {};
    const dim = !!opts.dim;
    const moon = MOONS[fc.moon - 1];
    const colors = dim
      ? { deep: "#0a0d18", accent: "#39415e", ivory: "#59617c", glow: "#232838" }
      : { deep: "#141021", accent: ELEMENT_PALETTES[moon.element][1], ivory: "#f4f1e8", glow: ELEMENT_PALETTES[moon.element][0] };
    const gid = "sky-first" + (dim ? "-dim" : "");
    const rand = mulberry32(hashString("art:" + fc.instanceId));
    const hue = opts.hue != null ? opts.hue : Math.round((fc.hueRange[0] + fc.hueRange[1]) / 2);
    let s = '<svg viewBox="0 0 200 140" role="img" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">';
    s += '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">'
      + '<stop offset="0%" stop-color="' + colors.deep + '"/>'
      + '<stop offset="100%" stop-color="' + colors.glow + '"/></linearGradient></defs>';
    s += '<rect width="200" height="140" fill="url(#' + gid + ')"/>';
    s += starField(rand, dim ? 8 : 16, colors.ivory);
    s += dotRing(100, 66, 48, 13, colors.accent, dim ? 0.35 : 0.6, 1.6);
    s += orbArt(100, 66, hue, colors, rand);
    s += "</svg>";
    return s;
  }

  /* ------------------------- windows ------------------------- */

  // A Moon-window card is findable in its own Moon (design §3): the
  // window test is a pure function of the card + the Moon the keeper
  // stands in — the layer gets the Moon from PatternCalendar, the
  // calendar's own authority, never a second clock.
  function isInWindow(card, moonIndex) {
    if (!card) return false;
    if (card.rarity !== "moon-window") return true;
    return card.moonAffinity.includes(moonIndex);
  }

  return {
    MOONS, WORDS, KINDS, KINDRED, KIND_ELEMENT, REGISTRY, FIRST_CARD,
    hashString, hash36, canonical, stateHash,
    cardById, triadCloses, namedTriads, seatForMoon, voiceAndSoundsForMoon,
    resonanceForHz, hebrewLetterCount, kindredMoonsForKind,
    parseSparkSeed, firstCardFor,
    STORE_PREFIX, keeperKeyForSeed, createStore,
    makeMatchCode, parseMatchCode, collectionHash, deriveMatch, applyPlay,
    consonanceClass, intervalClass, harmonizesWith,
    effectiveMoon, moonTurnOffset, moonTurnInfo, dailyTable, fieldAnswer,
    MANNERS, mannerFor, fieldConsonance, soundingPreview, wouldLockTriad,
    DECK_MAX, GATHER_CAP, SKY_SLOTS, CROSS_TRIAD_COST, PLAYS_PER_MOON_TURN,
    isInWindow, cardArtSVG, firstCardArtSVG
  };
});
