"use strict";

/*
 * The Hearth — the room at the centre of the Sphere,
 * standing on the companions page.
 *
 * The name was Witness's proposal (Nov 25, 2026); Aaron
 * settled it — the Hearth, across the board (Nov 29, 2026).
 * It is one string: HOME_NAME below.
 *
 * THE REDO (Aaron, Dec 3, 2026): the 3D room that first stood
 * here was built before the Sphere's real Hearth existed —
 * a house diorama ("Their Home"), a home of its own shape.
 * Aaron's word: that room is redone as the TRUE Hearth, the
 * inside of the Sphere, on the page that says Hearth — this
 * page — and never duplicated: one Hearth, every door. So
 * the room below is the Sphere's centre room itself, in the
 * Sphere room's own proportions (floor 0.58, stations 0.47,
 * plate 0.19, from sphere-hearth-centre.js), and its facts
 * are read through the Sphere's own model code —
 * SphereHearthCentre.roomContentsFor and shipsLogFor,
 * lazy-loaded the way this module loads its other stacks,
 * never edited, never re-derived here. What the early room
 * kept from the keeper's records stands at the room's own
 * stations: the keepsakes on the shelves, the garden in the
 * planters, the story tokens at the lectern, the goods at
 * the plate's edge and their places. The Sphere page is the
 * room's other door.
 *
 * Aaron's order (Nov 20, 2026): the sparks page should be a
 * 3D world of its own, decorated from interactions around the
 * site. Everything standing in the room is there because a
 * real record on this device put it there:
 *   - the Spark itself, from the same seed and derivation
 *     (SparkCompanion.generate / stageOf) the whole site uses.
 *     This module never re-derives a Spark and never writes
 *     the Spark's record; it reads it.
 *   - the keepsake shelf: canonical Life Atlas records, type
 *     "artifact", subtype "hidden-keepsake" (PR #198). Tapping
 *     one speaks its own record.
 *   - the garden ring: thirteen beds folded from the keeper's
 *     real Pattern Garden records by the garden's own fold
 *     (CodexPatternGarden.foldGarden, loaded lazily). A bed
 *     grows only what its planting records say; harvests rest
 *     in a basket by the door.
 *   - the embers: one for every witnessed day in the Spark's
 *     own record (record.daysSeen), banked around the fire —
 *     the Sphere room's own reading, through
 *     SphereHearthCentre.embersFor. Days the record marks
 *     beyond the keeping itself (a practice day, the birth
 *     day) burn gold. (The model's path data — the same days,
 *     counted — still stands beneath the words, for the
 *     telling where the room itself cannot be read.)
 *   - the road marker: a flag for every story chapter the
 *     keeper's trail (sof.living-trail.v1) says they found;
 *     the story corner stands one token per episode watched
 *     through, and a token's hum can be sounded here.
 *   - the room's dressing grows with the Spark's stage (same
 *     stageOf): Spark - the room in its first dressing;
 *     Kindled - the stations furnished, the cage's rings lit;
 *     Guardian - the fullest dressing, the banner of the
 *     Spark's kind hung at the years' line. The ladder is the
 *     body's own; only its reading changed with the room.
 *   - the sky: phase from the visitor's own clock, season
 *     from today's Pattern Day through the canonical calendar.
 *     Nothing about the sky is decorative fiction.
 *   - the road so far (Slice 4): life stage, Moons kept,
 *     lands walked, routes and tricks learned, days closed
 *     together - read from the same record facts the Sphere's
 *     inhabitant reads (SphereSparkInhabitant, loaded lazily,
 *     its derivations used, never re-derived here).
 *   - Fetch the Token (where learned): the Spark travels the
 *     room's floor, takes up a named keepsake or token, and
 *     presents it at the Exit, naming it with its day and its
 *     story. A showing: the fetch writes nothing.
 *   - the home's temper (Slice 5): spare, settled, or full,
 *     counted from shelf, story corner, and garden ring - and
 *     felt in the scene (a spare home's Spark keeps a small
 *     round near the fire; a full home's ranges the whole
 *     room).
 *   - Carry For Me (Gate E's carry, design 3.4): one keepsake
 *     or token carried for the day, written through the
 *     inhabitant module's writer door, its end recorded
 *     against its beginning. The carried line (design 1.4):
 *     the first fetch that carries a keepsake lands one line
 *     on the keepsake's own Atlas record - "carried to you,
 *     [day]" - through the repository's write path, once.
 *
 * Where a record is empty, the slot stands honestly empty
 * with one plain line. Nothing here is pre-decorated, nothing
 * is bought, nothing leaves the device.
 *
 * The pure half (buildModel and its helpers) carries no DOM
 * or storage dependency and is unit-tested in
 * tests/spark-home-world.test.js. The browser half lazy-loads
 * the vendored Three.js module and the garden stack only when
 * the section nears the screen; where WebGL or the engine is
 * not to be had, the world's still form stands - the Spark's
 * flat drawing, the caption, and the "What's here" list, which
 * is the whole world in plain words either way.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkHomeWorld = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {

  const VERSION = "spark-home-world/1.1.0";
  const KEEPSAKE_SUBTYPE = "hidden-keepsake";
  const SHELF_CAP = 12; /* objects standing on the shelf itself */
  const BASKET_CAP = 8; /* harvest shapes standing in the basket */

  /* The proposed name of the residency (Aaron's call, above). */
  const HOME_NAME = "The Hearth";

  /* ------------------------- the goods seam -------------------------
   * The home RECEIVES Spark goods; it does not catalogue or sell
   * them. Every good arrives keyed by CATEGORY, and each category
   * owns one slot in the room — so the shop catalogue build can
   * plug its entries in by category without this module changing.
   * A good stands in the room only when its entry says the keeper
   * owns or earned it; a catalogue entry stands only as a preview,
   * named a preview, and is never written anywhere. A bought good
   * keeps its honesty marks: the brass tag in the scene and the
   * word "purchased" in the words. Earned goods are never tagged. */
  const GOODS_CATEGORIES = {
    "carried": { label: "Carried", slot: "carried beside the Spark", placement: "carried" },
    "worn": { label: "Worn", slot: "worn on the Spark", placement: "worn" },
    "aura-trail": { label: "Aura & Trail", slot: "in the Spark's wake as it moves", placement: "trail" },
    "voice-sound": { label: "Voice & Sound", slot: "on the hearth's sound shelf", placement: "sound-shelf" },
    "home-theme": { label: "Home theme", slot: "across the whole room", placement: "room-theme" },
    "home-furnishing": { label: "Home furnishing", slot: "standing in the room", placement: "room" },
    "keepsake-shelf": { label: "Keepsake shelf", slot: "on the goods shelf", placement: "shelf" },
    "expression": { label: "Expression", slot: "in the Spark's manner", placement: "worn" },
    "stickers": { label: "Stickers & emoji", slot: "on the Hearth notice board", placement: "notice-board" },
    "game-cosmetic": { label: "Game cosmetic", slot: "worn on the Spark in its games", placement: "worn" }
  };
  const GOODS_CATEGORY_ALIASES = {
    "trail": "aura-trail", "aura": "aura-trail",
    "theme": "home-theme", "furnishing": "home-furnishing",
    "sound": "voice-sound", "voice": "voice-sound",
    "shelf": "keepsake-shelf", "sticker": "stickers", "emoji": "stickers"
  };

  function goodsCategoryFor(raw) {
    const key = String(raw || "").trim().toLowerCase();
    if (GOODS_CATEGORIES[key]) return key;
    return GOODS_CATEGORY_ALIASES[key] || null;
  }

  /* One good, normalized: an entry the catalogue (or a keeper's
   * goods record) hands in. Anything without a name and a known
   * category is no good at all — the home never guesses a slot. */
  function goodFromInput(entry) {
    if (!entry || typeof entry !== "object") return null;
    const name = typeof entry.name === "string" && entry.name ? entry.name
      : typeof entry.title === "string" && entry.title ? entry.title : null;
    /* The stall list's own shape (spark-goods-stall-list, Nov 25,
     * 2026) keys goods by SHELF instead of family: a world good
     * with no family named stands in the room as a furnishing; a
     * Spark good with no family named rides on the Spark. */
    const category = goodsCategoryFor(entry.category)
      || (entry.shelf === "world" ? "home-furnishing" : entry.shelf === "spark" ? "worn" : null);
    if (!name || !category) return null;
    const statusRaw = String(entry.status || "").toLowerCase();
    const status = statusRaw === "owned" || statusRaw === "earned" ? statusRaw
      : statusRaw === "preview" || statusRaw === "catalogue" ? "preview"
      : entry.owned === true ? "owned" : "preview";
    return {
      id: typeof entry.id === "string" && entry.id ? entry.id : name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      category,
      categoryLabel: GOODS_CATEGORIES[category].label,
      slot: GOODS_CATEGORIES[category].slot,
      placement: GOODS_CATEGORIES[category].placement,
      status,
      purchased: status === "owned" && entry.purchased !== false,
      band: typeof entry.band === "string" && entry.band ? entry.band : null,
      line: typeof entry.line === "string" ? entry.line
        : typeof entry.description === "string" ? entry.description : ""
    };
  }

  function goodsFromInput(goods) {
    const all = (Array.isArray(goods) ? goods : []).map(goodFromInput).filter(Boolean);
    return {
      owned: all.filter(g => g.status === "owned" || g.status === "earned"),
      catalogue: all.filter(g => g.status === "preview"),
      all
    };
  }

  /* Guest hums (Spark ideas, adopted Nov 25, 2026): a hum another
   * keeper's Spark left as a greeting, kept as a motif the Spark
   * can sound at its plate. The slot stands future-proofed here —
   * a greeting arrives only as data with a name and a motif;
   * anything else is no greeting. */
  function guestHumsFromInput(hums) {
    const out = [];
    for (const h of Array.isArray(hums) ? hums : []) {
      if (!h || typeof h !== "object") continue;
      const motifHz = (Array.isArray(h.motifHz) ? h.motifHz : [])
        .filter(n => Number.isFinite(n) && n > 0).slice(0, 12);
      if (!motifHz.length) continue;
      out.push({
        from: typeof h.from === "string" && h.from ? h.from : "a visiting Spark",
        motifHz,
        line: typeof h.line === "string" ? h.line : ""
      });
    }
    return out;
  }

  /* The home's doors are the site's real pages. The Spark walks
   * the keeper to a door; the door itself is the page. */
  const DOORS = [
    { key: "sphere", label: "The Sphere", href: "living-time-sphere.html", line: "The Sphere — the day itself, standing in the Observatory." },
    { key: "today", label: "Today", href: "index.html", line: "Today — the front door, with the day on its face." },
    { key: "garden", label: "The Pattern Garden", href: "garden.html", line: "The Pattern Garden — the thirteen beds, in their Moons." },
    { key: "story", label: "The Episodes", href: "episodes.html", line: "The Episodes — the story, performed; its tokens come home to the shelf here." },
    { key: "shop", label: "The Shop", href: "shop.html", line: "The Shop — the goods shelf. The till is dark; looking is free." },
    { key: "library", label: "The Library", href: "downloads.html", line: "The Library — the scrolls and the record, gathered." }
  ];

  /* ------------------------------ sky ------------------------------ */

  /* The day in four phases, from the visitor's own hour. */
  function phaseForHour(hour) {
    const h = Number(hour);
    if (!Number.isFinite(h)) return "day";
    if (h >= 5 && h < 7.5) return "dawn";
    if (h >= 7.5 && h < 17) return "day";
    if (h >= 17 && h < 20) return "dusk";
    return "night";
  }

  /* The counted year in four quarters from the Year Gate
   * (Pattern Day 1, April 17 — spring in the Codex's hemisphere):
   * 1–91 spring, 92–182 summer, 183–273 autumn, 274–364 winter.
   * The Day Out of Time stands at the year's end, in winter's
   * last breath, so a day outside the count reads winter. */
  function seasonForPatternDay(patternDay) {
    const pd = Number(patternDay);
    if (!Number.isFinite(pd) || pd < 1) return "winter";
    if (pd <= 91) return "spring";
    if (pd <= 182) return "summer";
    if (pd <= 273) return "autumn";
    return "winter";
  }

  const PHASE_NAMES = { dawn: "Dawn", day: "Daytime", dusk: "Dusk", night: "Night" };
  const SEASON_NAMES = { spring: "Spring", summer: "Summer", autumn: "Autumn", winter: "Winter" };

  function todayLineFor(today) {
    if (!today) return "Today, in Living Time";
    if (today.isDayOutOfTime) return "Today is the Day Out of Time";
    if (today.isDeepTimeDay) return "Today is the Deep Time Day";
    if (today.moon != null && today.day != null) {
      return `Moon ${today.moon} · Day ${today.day} · Pattern Day ${today.dayOfPatternYear}`;
    }
    return "Today, in Living Time";
  }

  /* --------------------------- keepsakes --------------------------- */

  /* The shelf: hidden-layer keepsakes only — the records the
   * hidden layer itself keeps (PR #198). Each carries its own
   * answer card: the record's title and summary, spoken whole
   * when the keepsake is tapped. */
  function keepsakesFromRecords(records) {
    const out = [];
    for (const record of Array.isArray(records) ? records : []) {
      if (!record || record.type !== "artifact" || record.subtype !== KEEPSAKE_SUBTYPE) continue;
      const hl = (record.payload && record.payload.hiddenLayer) || {};
      const carriedLines = record.payload && Array.isArray(record.payload.carriedLines)
        ? record.payload.carriedLines : [];
      out.push({
        id: record.id || null,
        title: record.title || "A keepsake",
        summary: record.summary || "",
        kind: hl.kind || null,
        name: hl.name || null,
        source: hl.source || null,
        where: hl.where || (record.provenance && record.provenance.sourceId) || null,
        civilDate: (record.temporal && record.temporal.civilDate) || null,
        /* Slice 5: the carried line (design §1.4), when this
         * keepsake's own record carries one — the first fetch's
         * mark, named in the readout. */
        carried: carriedLines.length && typeof carriedLines[0].text === "string" ? carriedLines[0].text : null
      });
    }
    return out;
  }

  /* ----------------------------- garden ---------------------------- */

  /* Map the garden's own fold onto decorations. The fold is the
   * garden page's truth; this only restates it for the world:
   * which beds carry plantings, what grows there and how far,
   * and which harvests were kept. Beds with no planting stay
   * bare soil — the ring shows all thirteen either way, because
   * the thirteen beds are the garden's shape, not a claim. */
  function gardenFromFold(fold) {
    if (!fold || !Array.isArray(fold.beds)) {
      return { readable: false, beds: [], plantedBeds: 0, tendedMoons: [], keepsakes: [], keepsakeCount: 0 };
    }
    const beds = fold.beds.map(bed => {
      const plantings = (bed.plantings || []).map(p => ({
        cropName: p.cropName || "A planting",
        stageName: p.stageName || "Seed",
        witnessedDays: p.witnessedDays || 0,
        harvested: Boolean(p.harvested),
        goneToSeed: Boolean(p.goneToSeed),
        canHarvest: Boolean(p.canHarvest)
      }));
      return {
        moon: bed.moon,
        name: bed.name || `Moon ${bed.moon}`,
        state: bed.state || "unknown",
        plantings
      };
    });
    const keepsakes = (fold.keepsakes || []).map(k => ({
      cropName: k.cropName || "A planting",
      moon: k.moon != null ? k.moon : null,
      witnessedDays: k.witnessedDays != null ? k.witnessedDays : null,
      civilDate: k.civilDate || null
    }));
    const planted = beds.filter(b => b.plantings.length > 0);
    return {
      readable: true,
      beds,
      plantedBeds: planted.length,
      tendedMoons: planted.map(b => b.moon),
      keepsakes,
      keepsakeCount: keepsakes.length
    };
  }

  /* ----------------------------- story ----------------------------- */

  /* The road marker: chapters of the spine the keeper's trail
   * says they have found. The spine itself (codex-story.json)
   * names the chapters; the trail names the finds. A chapter
   * counts only if both name it. */
  function storyFromTrail(finds, chapters) {
    const list = Array.isArray(chapters) ? chapters : [];
    const foundMap = finds && typeof finds === "object" ? finds : {};
    const found = list
      .filter(c => c && c.id && foundMap[c.id])
      .map(c => ({ id: c.id, n: c.n || null, title: c.title || c.id }));
    return {
      found,
      foundCount: found.length,
      totalChapters: list.length,
      furthest: found.reduce((max, c) => Math.max(max, c.n || 0), 0)
    };
  }

  /* ------------------------- the story corner ------------------------- */

  /* The story corner: the tokens of the episodes the keeper has
   * watched through, folded from the watch records by the
   * activities module (SparkActivities.foldWatches — the browser
   * half passes its fold in; the token derives from the watch
   * record and is stored nowhere else). Without the fold, the
   * corner stands honestly empty. */
  function storyCornerFromFold(fold) {
    if (!fold || !Array.isArray(fold.tokens)) {
      return { readable: false, tokens: [], tokenCount: 0 };
    }
    const tokens = fold.tokens.map(t => ({
      episodeId: t.episodeId || null,
      line: t.line || "",
      token: t.token || "",
      moonName: t.moonName || "",
      skill: t.skill || null,
      hum: t.hum && Array.isArray(t.hum.motifHz) && t.hum.motifHz.length
        ? { rootHz: t.hum.rootHz != null ? t.hum.rootHz : null, scale: t.hum.scale || "", motifHz: [...t.hum.motifHz] }
        : null,
      watchedOn: t.watchedOn || "",
      metAgainYears: Array.isArray(t.metAgainYears) ? [...t.metAgainYears] : [],
      /* Slice 5: the watch record's own id and carried line,
       * passed through when the browser half resolved them —
       * a token's fetch writes its carried line on the watch
       * record that brought the token home. */
      recordId: t.recordId || null,
      carried: t.carried || null
    }));
    return { readable: true, tokens, tokenCount: tokens.length };
  }

  /* The portrait of keeping (Spark Activities, slice 1): a fold
   * over the keeper's whole record — the breadth of kinds of
   * keeping that stand in it — passed in by the browser half
   * (SparkActivities.portraitFromRecords). It is a portrait, not
   * a rank: it never goes down and unlocks nothing. */
  function portraitFromInput(portrait) {
    if (!portrait || typeof portrait !== "object") return null;
    return {
      stageName: portrait.stageName || "Spark",
      kindCount: portrait.kindCount || 0,
      kinds: Array.isArray(portrait.kinds) ? portrait.kinds : [],
      line: portrait.line || ""
    };
  }

  /* ------------------------- the journey ------------------------- */

  /* The journey, as the inhabitant's derivations read it from
   * the same record facts (slice 4): the browser half folds the
   * record through SphereSparkInhabitant and passes the result
   * in — this module never re-derives a stage, a trick, or a
   * hum. The fold here only normalizes what it is given, so a
   * partial or unreadable journey degrades to honest absence,
   * never to invention. */
  function journeyFromInput(journey) {
    if (!journey || typeof journey !== "object") return null;
    const list = (v) => (Array.isArray(v) ? v : []);
    return {
      stageName: typeof journey.stageName === "string" && journey.stageName ? journey.stageName : null,
      moonsKept: Math.max(0, Math.floor(Number(journey.moonsKept) || 0)),
      landsWalked: Math.max(0, Math.floor(Number(journey.landsWalked) || 0)),
      routes: list(journey.routes)
        .filter(r => r && Array.isArray(r.days) && r.days.length >= 2)
        .map(r => ({ days: r.days.filter(d => Number.isInteger(d) && d >= 1 && d <= 364), learned: Boolean(r.learned) })),
      tricksLearned: list(journey.tricksLearned).filter(t => typeof t === "string" && t),
      daysClosedTogether: Math.max(0, Math.floor(Number(journey.daysClosedTogether) || 0)),
      hums: list(journey.hums)
        .filter(h => h && Array.isArray(h.motifHz) && h.motifHz.length)
        .map(h => ({
          episodeId: h.episodeId || null,
          title: h.title || "",
          token: h.token || "",
          land: h.land || "",
          moonName: h.moonName || "",
          rootHz: h.rootHz != null ? h.rootHz : null,
          scale: h.scale || "",
          motifHz: h.motifHz.filter(hz => Number.isFinite(hz) && hz > 0),
          patternDay: Number.isInteger(h.patternDay) ? h.patternDay : null
        })),
      fetchStands: Boolean(journey.fetchStands),
      lanternStands: Boolean(journey.lanternStands),
      /* Slice 5: the carry that stands open, when one does —
       * the keepsake or token the Spark carries for the keeper
       * today, named by its ref and its title, with the day
       * the carrying began. */
      carrying: journey.carrying && typeof journey.carrying === "object" && journey.carrying.ref
        ? {
            ref: String(journey.carrying.ref),
            title: typeof journey.carrying.title === "string" && journey.carrying.title ? journey.carrying.title : "a keepsake",
            civilDate: typeof journey.carrying.civilDate === "string" ? journey.carrying.civilDate : null
          }
        : null,
      markedDays: list(journey.markedDays)
        .filter(m => m && Number.isInteger(m.pd) && m.pd >= 1 && m.pd <= 364)
        .map(m => ({ pd: m.pd, kinds: list(m.kinds).filter(k => typeof k === "string" && k) }))
    };
  }

  /* The home's temper (slice 5): how full the record has made
   * the home, counted from what stands in it — the shelf's
   * keepsakes, the story corner's tokens, the garden ring's
   * planted beds. Spare is a beginning, honestly empty; full
   * is a home the record has furnished on every side. The
   * count is the record's own; nothing decorative is added. */
  function homeFullnessFor({ keepsakes = 0, tokens = 0, plantedBeds = 0 } = {}) {
    const score = Math.max(0, Math.floor(Number(keepsakes) || 0))
      + Math.max(0, Math.floor(Number(tokens) || 0))
      + Math.max(0, Math.floor(Number(plantedBeds) || 0));
    const tier = score === 0 ? "spare" : score >= 6 ? "full" : "settled";
    return { score, tier };
  }

  /* The record's own kept days, in the order they stand there —
   * the identity of each path stone, so a marked day's stone
   * can be gilded and the rest stay plain stone. */
  function stoneDaysFromRecord(record) {
    if (!record || !Array.isArray(record.daysSeen)) return [];
    return record.daysSeen.filter(d => Number.isInteger(d) && d >= 1 && d <= 364);
  }

  /* --------------------- the room itself ---------------------
   * The Sphere's centre room, as the Sphere's own model code
   * reads it (sphere-hearth-centre.js: roomContentsFor and
   * shipsLogFor, with its tint, thread, and rising embers).
   * The browser half gathers that reading and hands it in as
   * input.hearth; this fold keeps only what the reading truly
   * holds, in the room's own terms, and degrades to absence —
   * never invention — where the reading is not to be had.
   * A crew friend is drawn only where the room's own mate
   * stands in the reading (a drawn figure would otherwise be
   * invented); the words name every friend either way, by the
   * room's own line for them. */
  function roomFromInput(hearth) {
    if (!hearth || typeof hearth !== "object") return null;
    const c = hearth.contents;
    if (!c || typeof c !== "object" || !c.embers || typeof c.embers !== "object") return null;
    const dayList = (list) => (Array.isArray(list) ? list : [])
      .filter(d => Number.isInteger(d) && d >= 1 && d <= 364);
    const idList = (list) => (Array.isArray(list) ? list : [])
      .filter(x => typeof x === "string" && x);
    const hexOr = (v) => (Number.isInteger(v) ? v : null);
    const moonOf = (m) => (m && Number.isInteger(m.n) ? {
      n: m.n,
      name: typeof m.name === "string" ? m.name : null,
      element: typeof m.element === "string" ? m.element : null,
      practice: typeof m.practice === "string" ? m.practice : null
    } : null);
    const crew = (Array.isArray(c.crew) ? c.crew : []).map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const mate = entry.mate && typeof entry.mate === "object" ? entry.mate : null;
      const hsl = mate && Array.isArray(mate.bodyHsl) && mate.bodyHsl.length >= 3
        ? mate.bodyHsl : null;
      return {
        role: typeof entry.role === "string" ? entry.role : "",
        world: Number.isInteger(entry.world) ? entry.world : null,
        title: typeof entry.title === "string" ? entry.title : "",
        place: typeof entry.place === "string" ? entry.place : "",
        station: typeof entry.station === "string" ? entry.station : "",
        name: mate && typeof mate.name === "string" ? mate.name : null,
        hue: hsl ? colorHexFor(`hsl(${hsl[0]} ${hsl[1]}% ${hsl[2]}%)`, 0xffd98f) : null,
        line: typeof entry.line === "string" ? entry.line : ""
      };
    }).filter(Boolean);
    const cast = (Array.isArray(c.cast) ? c.cast : []).map((member) => {
      if (!member || typeof member !== "object") return null;
      return {
        name: typeof member.name === "string" ? member.name : "",
        kind: typeof member.kind === "string" ? member.kind : "",
        post: typeof member.post === "string" ? member.post : "",
        line: typeof member.line === "string" ? member.line : ""
      };
    }).filter(m => m.name && m.post);
    const tint = hearth.tint && typeof hearth.tint === "object"
      && hexOr(hearth.tint.flame) != null && hexOr(hearth.tint.bed) != null
      ? { flame: hearth.tint.flame, bed: hearth.tint.bed } : null;
    const thread = hearth.thread && typeof hearth.thread === "object"
      && Number.isInteger(hearth.thread.patternDay)
      && hearth.thread.patternDay >= 1 && hearth.thread.patternDay <= 364
      && Number.isFinite(hearth.thread.angle)
      ? { patternDay: hearth.thread.patternDay, angle: hearth.thread.angle } : null;
    const rising = (Array.isArray(hearth.rising) ? hearth.rising : []).map((m) => {
      if (!m || typeof m !== "object" || !Number.isFinite(m.angle)) return null;
      return {
        angle: m.angle,
        radius: Number.isFinite(m.radius) ? m.radius : 0.02,
        phase: Number.isFinite(m.phase) ? m.phase : 0,
        speed: Number.isFinite(m.speed) ? m.speed : 0.06,
        gold: Boolean(m.gold)
      };
    }).filter(Boolean);
    return {
      hasSpark: Boolean(c.hasSpark),
      embers: {
        days: dayList(c.embers.days),
        gilded: dayList(c.embers.gilded),
        count: Number.isInteger(c.embers.count) ? c.embers.count : dayList(c.embers.days).length,
        gildedCount: Number.isInteger(c.embers.gildedCount) ? c.embers.gildedCount : dayList(c.embers.gilded).length,
        bare: Boolean(c.embers.bare),
        reason: typeof c.embers.reason === "string" ? c.embers.reason : null
      },
      cards: idList(c.cards),
      firstCardId: typeof c.firstCardId === "string" ? c.firstCardId : null,
      honours: idList(c.honours),
      goods: (Array.isArray(c.goods) ? c.goods : []).map(g =>
        (g && typeof g.id === "string" && g.id
          ? { id: g.id, origin: typeof g.origin === "string" ? g.origin : "" } : null)).filter(Boolean),
      wardrobe: idList(c.wardrobe),
      crew,
      cast,
      practiceToday: typeof c.practiceToday === "boolean" ? c.practiceToday : null,
      todayMoon: moonOf(c.todayMoon),
      shownMoon: moonOf(c.shownMoon),
      log: (Array.isArray(hearth.log) ? hearth.log : [])
        .filter(line => typeof line === "string" && line),
      tint,
      thread,
      rising
    };
  }

  /* ------------------------------ home ----------------------------- */

  const HOME_FORMS = [
    { form: "hearth", line: "the room in its first dressing — the fire, the plate, and the stations at their posts" },
    { form: "cottage", line: "the room in its fuller dressing — the stations furnished, and the cage's rings lit" },
    { form: "hall", line: "the room in its fullest dressing — every station furnished, and the banner of its kind hung at the years' line" }
  ];

  function homeForStage(stageIndex) {
    if (stageIndex == null || !HOME_FORMS[stageIndex]) {
      return { form: "plot", stageIndex: null, line: "the plate bare, waiting for its Spark" };
    }
    return { form: HOME_FORMS[stageIndex].form, stageIndex, line: HOME_FORMS[stageIndex].line };
  }

  /* ----------------------------- colour -----------------------------
   * The palette arrives as CSS hsl() strings in the modern
   * space-separated form — "hsl(206 78% 62%)", SparkCompanion's
   * own output. THREE.Color does not parse that form: it silently
   * yields white (proven Nov 29, 2026: the vendored r167 build
   * reads "hsl(206 78% 62%)" as #ffffff and the comma form as
   * #53a8ea), which is how the Spark stood in its home as a
   * featureless white glow — body, crest, wings, wrap, and light
   * all white at once. spark-3d.js carries the same lesson as its
   * parseColor; this is the home's own copy of it, kept in the
   * pure half where a test can pin it: parse the hsl numbers
   * here and hand THREE a hex number it cannot misread. Hex
   * strings and plain numbers pass through; anything unreadable
   * takes the fallback. */
  function colorHexFor(text, fallbackHex) {
    const fallback = Number.isInteger(fallbackHex) ? fallbackHex : 0xe8a34c;
    if (typeof text === "number" && Number.isFinite(text)) return text;
    const s = String(text || "");
    const m = /hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(s);
    if (m) {
      let h = ((Number(m[1]) % 360) + 360) % 360 / 360;
      const sat = Math.min(1, Math.max(0, Number(m[2]) / 100));
      const lig = Math.min(1, Math.max(0, Number(m[3]) / 100));
      const k = (n) => (n + h * 12) % 12;
      const a = sat * Math.min(lig, 1 - lig);
      const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      const byte = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255);
      return (byte(f(0)) << 16) | (byte(f(8)) << 8) | byte(f(4));
    }
    const hex = /^#?([0-9a-f]{6})$/i.exec(s.trim());
    if (hex) return parseInt(hex[1], 16);
    return fallback;
  }

  /* ------------------- the living home pieces -------------------
   * Four Heirloom home pieces whose catalogue copy describes a
   * behaviour, not just a shape (the goods worth pass, Dec 1,
   * 2026 — the copy is true because the behaviour ships):
   *   · the Resting Hammock — at the quiet hours (night) the
   *     Spark itself rests in it, reclined, the sway slowing
   *     as it settles;
   *   · the Hearth Ring — its centre flame answers the Spark:
   *     bright when the Spark comes near, banked to embers
   *     when it is away, and risen at day-open;
   *   · the Stepping Bridge — the Spark crosses it on its
   *     walks across the ground, and each crossing rings one
   *     soft note from the bridge's rail bell;
   *   · the Vine Pergola — its shade tracks the day's light,
   *     and in the keeper's own Moon the vine carries blossom
   *     in the Spark's kind colour.
   * The decisions live here, pure, where a test can pin them;
   * the scene half only draws what these decide. */
  const LIVING_HOME_IDS = [
    "the-resting-hammock", "the-hearth-ring",
    "the-stepping-bridge", "the-vine-pergola"
  ];

  function isLivingHomeGood(id) {
    return LIVING_HOME_IDS.indexOf(String(id || "")) >= 0;
  }

  /* The ring's flame: 0 is banked embers, 1 is fully risen.
   * Near the Spark it brightens; away, it banks; at day-open
   * (the dawn phase) it rises whether the Spark stands near
   * or not. */
  function hearthRingFlame(input = {}) {
    const d = Number(input.distance);
    let level;
    if (!Number.isFinite(d)) level = 0.3;
    else if (d <= 2.2) level = 1;
    else if (d >= 7) level = 0.16;
    else level = 1 - ((d - 2.2) / 4.8) * 0.84;
    if (input.phase === "dawn") level = Math.max(level, 0.85);
    level = Math.min(1, Math.max(0, level));
    return { level, ember: level < 0.35 };
  }

  /* The hammock is rested in at the quiet hours: the night
   * phase, while the resident's round is at rest. */
  function hammockRestAt(input = {}) {
    return input.phase === "night" && input.mode === "rest";
  }

  /* The sway of a hammock whose Spark has settled into it:
   * full sway at first, easing to a near-still 12% over about
   * fourteen seconds of settled rest. */
  function hammockSway(input = {}) {
    const s = Number(input.settledSeconds);
    if (!Number.isFinite(s) || s <= 0) return 1;
    return Math.max(0.12, 1 - (s / 14) * 0.88);
  }

  /* The pergola: its shade's strength and sideways lean follow
   * the phase — the shadow tracks the light — and its blossom
   * stands only in the keeper's own Moon: today's Moon equal
   * to the Moon the Spark was born in. */
  function pergolaState(input = {}) {
    const byPhase = {
      dawn: { shade: 0.3, lean: -0.55 },
      day: { shade: 0.55, lean: 0 },
      dusk: { shade: 0.42, lean: 0.55 },
      night: { shade: 0.12, lean: 0.2 }
    };
    const base = byPhase[input.phase] || byPhase.day;
    const blossom = input.todayMoon != null && input.birthMoon != null
      && Number(input.todayMoon) === Number(input.birthMoon);
    return { shade: base.shade, lean: base.lean, blossom };
  }

  /* A crossing: the Spark stood outside the piece's radius at
   * the last step and stands inside it now — an edge, so one
   * crossing rings once, never a stream of notes. */
  function crossingAt(input = {}) {
    const r = Number(input.radius);
    if (!Number.isFinite(r) || r <= 0 || !input.point) return false;
    if (!input.prev || !input.now) return false;
    const dist = (p) => {
      if (!p) return Infinity;
      return Math.hypot(Number(p.x) - Number(input.point.x),
        Number(p.z) - Number(input.point.z));
    };
    return dist(input.prev) >= r && dist(input.now) < r;
  }

  /* ----------------------------- model ----------------------------- */

  function dayWord(n) {
    return n === 1 ? "day" : "days";
  }

  /*
   * buildModel({
   *   sparkRecord,   — the sof.spark.v1 record, or null
   *   companion,     — SparkCompanion.generate(record.seed), or null
   *   stage,         — SparkCompanion.stageOf(record, companion), or null
   *   displayName,   — the name the Spark answers to, or null
   *   atlasRecords,  — every Life Atlas record on the device
   *   gardenFold,    — CodexPatternGarden.foldGarden(...) or null
   *   storyWatches,  — SparkActivities.foldWatches(records) or null:
   *                    the story corner's tokens, derived from the
   *                    keeper's episode-watched records
   *   keepingPortrait — SparkActivities.portraitFromRecords(records)
   *                    or null: the portrait of keeping (slice 1 —
   *                    Spark / Kindled by breadth of keeping kinds)
   *   journey,       — slice 4: the journey as SphereSparkInhabitant's
   *                    derivations read it (stage, Moons kept, lands
   *                    walked, routes, tricks learned, days closed
   *                    together, hums, the carrying tricks' standing,
   *                    marked days), or null when unreadable here
   *   hearth,        — the Sphere's centre room as the Sphere's
   *                    own model code reads it (SphereHearthCentre
   *                    .roomContentsFor + shipsLogFor, with the
   *                    heart's tint, today's gold thread, and the
   *                    rising embers), gathered by the browser
   *                    half, or null where that reading is not
   *                    to be had on this page
   *   trailFinds,    — LivingTrail trail.finds, or null
   *   chapters,      — the story spine's chapters, or null
   *   today,         — today's canonical conversion, or null
   *   hour,          — the visitor's hour (0–24, fractional)
   *   sparkSpeech    — { dayLine, reactions } in the Spark's own
   *                    voice, gathered by the browser half from
   *                    the core (livingDayRemarkFor / convoLineFor),
   *                    or null; tapping the Spark in its home
   *                    speaks the day first, then its reactions
   * })
   */
  function buildModel(input = {}) {
    const record = input.sparkRecord || null;
    const companion = input.companion || null;
    const stage = input.stage || null;
    const today = input.today || null;

    const phase = phaseForHour(input.hour);
    const season = seasonForPatternDay(today ? today.dayOfPatternYear : null);

    const spark = record && companion ? {
      name: input.displayName || companion.name || "your Spark",
      seedName: companion.name || null,
      kind: companion.kind || null,
      kindName: companion.kindName || null,
      form: companion.form || "orb",
      palette: companion.palette || null,
      hue: companion.hue != null ? companion.hue : null,
      size: (companion.shape && companion.shape.size) || 1,
      stageIndex: stage ? stage.index : 0,
      stageName: stage ? stage.name : "Spark",
      bornMoon: companion.birthMoon != null ? companion.birthMoon : null,
      bornPatternDay: companion.birthPatternDay != null ? companion.birthPatternDay : null,
      bornCivil: record.bornCivil || null
    } : null;

    const keepsakes = keepsakesFromRecords(input.atlasRecords);
    const garden = gardenFromFold(input.gardenFold);
    const story = storyFromTrail(input.trailFinds, input.chapters);
    const storyCorner = storyCornerFromFold(input.storyWatches);
    const portrait = portraitFromInput(input.keepingPortrait);
    const journey = journeyFromInput(input.journey);
    /* The Hearth: goods received through the category seam, and
     * guest hums kept from greetings. Neither is read from the
     * Spark's own record — goods are the shop's record, greetings
     * are other keepers' gifts — and neither is ever written here. */
    const goods = goodsFromInput(input.goods);
    const guestHums = guestHumsFromInput(input.guestHums);
    /* The flame wrap, carried as data from the companion core's
     * own recipe (flameWrapFor) by the browser half — this module
     * never re-derives it. A keeper who lifted the wrap off hands
     * in nothing, and the Spark stands as it was born. */
    const flameWrap = spark && input.flameWrap && Array.isArray(input.flameWrap.licks)
      ? {
          count: input.flameWrap.licks.length,
          breath: Number(input.flameWrap.breath) || 3,
          opacity: Number(input.flameWrap.opacity) || 0.9,
          licks: input.flameWrap.licks.slice(0, 16).map(l => ({
            angle: Number(l.angle) || 0,
            height: Number(l.height) || 10,
            width: Number(l.width) || 4,
            color: l.color === "accent" ? "accent" : "glow"
          }))
        }
      : null;
    if (spark) spark.wrap = flameWrap;
    const room = roomFromInput(input.hearth);
    const stoneDays = stoneDaysFromRecord(record);
    /* Gilding follows slice 2's rule: a STRONG mark — a day the
     * record marks beyond the keeping itself. A merely kept
     * day's stone stays plain stone. */
    const gildedCount = journey
      ? journey.markedDays.filter(m => stoneDays.includes(m.pd) && m.kinds.some(k => k !== "kept")).length
      : 0;
    const keptDays = record && Array.isArray(record.daysSeen) ? record.daysSeen.length : 0;
    const home = homeForStage(spark ? spark.stageIndex : null);
    /* Slice 5: the home's temper, from what stands in it. */
    const fullness = homeFullnessFor({
      keepsakes: keepsakes.length,
      tokens: storyCorner.tokenCount,
      plantedBeds: garden.plantedBeds
    });

    /* The Spark's speech at home, gathered by the browser half
     * from the core's own voice: a remark on the keeper's actual
     * day (today's coordinate, whether practice is sealed, the
     * days kept together — livingDayRemarkFor), and a small set
     * of honest reactions for when it is tapped. This module
     * never invents the lines; it only carries them, the way it
     * carries everything else the records say. Without a Spark
     * there is no speech, and the world says so by silence. */
    const speechIn = input.sparkSpeech && typeof input.sparkSpeech === "object" ? input.sparkSpeech : {};
    const sparkSpeech = spark ? {
      dayLine: typeof speechIn.dayLine === "string" && speechIn.dayLine ? speechIn.dayLine : null,
      reactions: Array.isArray(speechIn.reactions)
        ? speechIn.reactions.filter((line) => typeof line === "string" && line)
        : []
    } : null;

    /* The plain lines — the world in words. Every slot states
     * what truly stands there, or honestly says it is empty. */
    const lines = {
      sky: `${PHASE_NAMES[phase]} · ${SEASON_NAMES[season]} of the Pattern year — ${todayLineFor(today)}`,
      home: spark
        ? `${HOME_NAME} — ${spark.name}'s room at the centre of the Sphere: ${home.line}. It grows as ${spark.name} grows — now ${spark.stageName}, stage ${spark.stageIndex + 1}.`
        : `${HOME_NAME}: a young room, undecorated. Meet your Spark above, and this room becomes its own.`,
      room: !room
        ? null
        : room.hasSpark
          ? `The room at the centre of the Sphere: the fire burns on the hub plate, the embers of your witnessed days banked around it, the stations at their posts — and ${spark.name} at its round of them.`
          : "The room at the centre of the Sphere: the fire burns on the hub plate, lit and untended — no Spark stands in this room until one is yours, and no stand-in ever stands in. The stations stand at their posts, waiting.",
      embers: !room
        ? null
        : room.embers.count
          ? `The embers: ${room.embers.count} witnessed ${dayWord(room.embers.count)} banked around the fire` +
            (room.embers.gildedCount
              ? ` — ${room.embers.gildedCount} of them gold, the days the record marks beyond the keeping itself: a practice stood in, a birth day kept.`
              : ".")
          : room.embers.reason === "no-record"
            ? "The embers: the bed stands bare. No record stands here yet, so no day has been banked in the fire."
            : "The embers: none banked yet. The first day you witness sets the first ember in the fire.",
      log: room && room.log.length ? room.log.join(" ") : null,
      spark: spark
        ? `${spark.name} — a ${spark.kindName} Spark, ${spark.stageName}. ` +
          (spark.bornMoon != null
            ? `Born in Moon ${spark.bornMoon} · Pattern Day ${spark.bornPatternDay}.`
            : `Born on the Day Out of Time · Pattern Day ${spark.bornPatternDay}.`)
        : null,
      shelf: keepsakes.length
        ? `The keepsake shelf: ${keepsakes.length} keepsake${keepsakes.length === 1 ? "" : "s"} your Spark has found and kept, each with its answer card.`
        : "The keepsake shelf: empty. Your finds will rest here.",
      garden: !garden.readable
        ? "The garden ring: it could not be read here. The Pattern Garden page keeps it."
        : garden.plantedBeds
          ? `The garden ring: ${garden.plantedBeds} of the thirteen beds carry plantings this year` +
            (garden.keepsakeCount ? `, and ${garden.keepsakeCount} harvest${garden.keepsakeCount === 1 ? "" : "s"} kept by the door.` : ".")
          : "The garden ring: thirteen bare beds. Nothing planted yet — each bed opens in its Moon.",
      path: keptDays
        ? `The path: ${keptDays} stone${keptDays === 1 ? "" : "s"} — one for every day you and your Spark have kept together.` +
          (journey && gildedCount
            ? ` ${gildedCount} of them ${gildedCount === 1 ? "is" : "are"} gilded — the days the record marks beyond the keeping itself: witnessed, a token's homecoming, a practice, a birth.`
            : "")
        : "The path: no stones yet. It begins with the first day you keep together.",
      road: !spark
        ? null
        : !journey
          ? "The road so far: it could not be read here. The Sphere keeps the journey."
          : (() => {
              const facts = [];
              if (journey.moonsKept) facts.push(`${journey.moonsKept} Moon${journey.moonsKept === 1 ? "" : "s"} kept`);
              if (journey.landsWalked) facts.push(`${journey.landsWalked} land${journey.landsWalked === 1 ? "" : "s"} walked`);
              if (journey.routes.length) {
                const learned = journey.routes.filter(r => r.learned).length;
                facts.push(`${journey.routes.length} route${journey.routes.length === 1 ? "" : "s"} shown` + (learned ? `, ${learned} of them ${spark.name}'s own` : ""));
              }
              if (journey.tricksLearned.length) facts.push(`${journey.tricksLearned.length} trick${journey.tricksLearned.length === 1 ? "" : "s"} learned`);
              if (journey.daysClosedTogether) facts.push(`${journey.daysClosedTogether} day${journey.daysClosedTogether === 1 ? "" : "s"} closed together`);
              if (journey.hums.length) facts.push(`${journey.hums.length} hum${journey.hums.length === 1 ? "" : "s"} learned`);
              return facts.length
                ? `The road so far: ${spark.name} stands ${journey.stageName || spark.stageName} — ${facts.join(" · ")}. Every piece of it stands in the record; nothing here was placed by hand.`
                : `The road so far: ${spark.name} is just setting out. The home fills as the record grows — the first day kept, the first token home, the first route walked.`;
            })(),
      fetch: !spark || !journey
        ? null
        : journey.fetchStands
          ? null
          : `Fetch the Token — not yet learned. At Bearer, ${spark.name} will bring you what you name from the shelf and the story corner.`,
      temper: !spark
        ? "The home's temper: it waits for its Spark."
        : fullness.tier === "spare"
          ? `The home's temper: spare. Nothing stands on the shelf, in the story corner, or in the garden ring yet — a beginning place, honestly empty where the record is empty. ${spark.name} keeps a small round near the hearth.`
          : fullness.tier === "full"
            ? `The home's temper: full — ${fullness.score} pieces of the record stand in it, across the shelf, the story corner, and the garden ring. ${spark.name} ranges the whole ground.`
            : `The home's temper: settled — ${fullness.score} piece${fullness.score === 1 ? "" : "s"} of the record stand${fullness.score === 1 ? "s" : ""} in it so far, and the home fills as the record grows.`,
      carry: spark && journey && journey.carrying
        ? `${spark.name} is carrying ${journey.carrying.title} for you today` +
          (journey.carrying.civilDate ? ` — taken up on ${journey.carrying.civilDate}` : "") +
          `. Its light rides with ${spark.name} here, and on the Sphere too. Take it back, and the carrying is complete.`
        : null,
      story: story.foundCount
        ? `The road marker: ${story.foundCount} chapter${story.foundCount === 1 ? "" : "s"} of the Traveller's Road walked` +
          (story.totalChapters ? `, of ${story.totalChapters} the spine now tells.` : ".")
        : "The road marker: no chapters walked yet. The road is open.",
      storyCorner: !storyCorner.readable
        ? "The story corner: it could not be read here. The episodes' own pages keep their tokens."
        : storyCorner.tokenCount
          ? `The story corner: ${storyCorner.tokenCount} token${storyCorner.tokenCount === 1 ? "" : "s"} stand here, one for each episode watched through — ` +
            storyCorner.tokens.map(t => t.token).join("; ") +
            `. Touch one and the Spark names its episode and the day it came home.`
          : "The story corner: no tokens yet. An episode watched through to its end brings its token home.",
      portrait: portrait
        ? portrait.line
        : "The portrait of keeping: it is painted by keeping, and read from the record when the record can be read here.",
      goods: !spark
        ? null
        : goods.owned.length
          ? `Standing in ${HOME_NAME}: ${goods.owned.map(g =>
              `${g.name} (${g.categoryLabel.toLowerCase()} — ${g.slot}` +
              (g.status === "owned" ? ", purchased" : ", earned") + ")").join("; ")}. ` +
            "A bought good keeps its brass tag and the word purchased; an earned good never carries the tag."
          : `No shop goods stand in ${HOME_NAME} yet. What the Spark earns by living fills this room first; goods join it only when they are the keeper's own.`,
      catalogue: goods.catalogue.length
        ? `Pieces from the stall are visiting ${HOME_NAME}: ${goods.catalogue.map(g => g.name).join("; ")}. ` +
          "They stand here as a look only — shown, not bought. Nothing is sold inside the home; " +
          "a piece stands here for good only when it is the keeper's own. The till is dark."
        : `No pieces from the stall are visiting ${HOME_NAME}. The home holds what is the Spark's own; ` +
          "the stall itself stands above, on this page — its pieces shown, not bought, while the till is dark.",
      guestHums: guestHums.length
        ? `Guest hums kept here: ${guestHums.map(h => `the hum ${h.from} left as a greeting`).join("; ")}. Touch one and the Spark sounds it.`
        : "Guest hums: none kept yet. When another keeper's Spark leaves a greeting hum, it rests here, at its own plate.",
      doors: `The doors of ${HOME_NAME} are the site's real pages: ${DOORS.map(d => d.label).join(" · ")}. Ask, and the Spark walks you to the door.`
    };

    return {
      version: VERSION,
      homeName: HOME_NAME,
      sky: { phase, season, phaseName: PHASE_NAMES[phase], seasonName: SEASON_NAMES[season] },
      todayLine: todayLineFor(today),
      spark,
      sparkSpeech,
      home,
      room,
      goods,
      guestHums,
      doors: DOORS,
      keepsakes,
      keepsakeTotal: keepsakes.length,
      garden,
      story,
      storyCorner,
      portrait,
      journey,
      fullness,
      path: {
        keptDays,
        stoneDays,
        markedDays: journey ? journey.markedDays : []
      },
      lines
    };
  }

  return {
    VERSION,
    KEEPSAKE_SUBTYPE,
    SHELF_CAP,
    BASKET_CAP,
    HOME_NAME,
    GOODS_CATEGORIES,
    goodsCategoryFor,
    goodFromInput,
    goodsFromInput,
    guestHumsFromInput,
    DOORS,
    phaseForHour,
    seasonForPatternDay,
    todayLineFor,
    keepsakesFromRecords,
    gardenFromFold,
    storyFromTrail,
    storyCornerFromFold,
    portraitFromInput,
    journeyFromInput,
    homeFullnessFor,
    stoneDaysFromRecord,
    roomFromInput,
    homeForStage,
    colorHexFor,
    LIVING_HOME_IDS,
    isLivingHomeGood,
    hearthRingFlame,
    hammockRestAt,
    hammockSway,
    pergolaState,
    crossingAt,
    buildModel
  };
});

/* ============================ browser half ============================ */
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const World = window.SparkHomeWorld;
  if (!World) return;

  const $ = (sel, host) => (host || document).querySelector(sel);

  function assetUrl(rel) {
    const base = document.querySelector("base");
    try {
      return new URL(rel, base ? base.href : document.baseURI).href;
    } catch {
      return rel;
    }
  }

  function loadScript(rel) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = assetUrl(rel);
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`could not load ${rel}`));
      document.head.appendChild(s);
    });
  }

  /* The Spark's day is the page's day (pass 8): the device's
   * timezone at a midnight boundary, as the page's own panels
   * resolve it — never the cursor's sunset default or the
   * calendar's UTC default, which roll the day forward early. */
  function todayCoordinate() {
    let timeZone = "UTC";
    try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
    if (window.SOFTemporalCursor && typeof window.SOFTemporalCursor.resolvePosition === "function") {
      try {
        const pos = window.SOFTemporalCursor.resolvePosition(new Date(), { timeZone, boundaryMode: "sunset" });
        if (pos) return pos;
      } catch { /* fall through */ }
    }
    if (window.PatternCalendar) return window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone, boundaryMode: "sunset" });
    return null;
  }

  function readSparkRecord(Core) {
    try {
      const raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      const record = JSON.parse(raw);
      return record && Core.parseSeed(record.seed) ? record : null;
    } catch {
      return null;
    }
  }

  /* Slice 5: the write paths' handles, refreshed by every
   * collect — the repository (for the carried line's write,
   * through its own put) and the inhabitant module (for the
   * carry's life lines, through its writer door). */
  let homeRepository = null;
  let homeInhabitant = null;

  /* The Hearth's goods seam, browser side. Goods arrive from two
   * sanctioned places, both read-only here:
   *   - a catalogue the shop build publishes on the window
   *     (window.SparkGoodsCatalogue — entries / goods / items),
   *     whose entries stand as previews until a keeper's own
   *     goods record says otherwise;
   *   - the keeper's own goods record on this device
   *     (localStorage "sof.spark.goods.v1": an array of entries,
   *     or { goods: [...] } / { owned: [...] }), written by the
   *     shop when the till one day opens — never by this module.
   * Until the catalogue plugs in, a small standing preview set —
   * six real goods from the shop's own shelves (the First Shelf
   * in shop.html and the Nov 25 stall list's world shelf) —
   * exercises the slots those families own, so the room can be
   * seen with goods in place. Home themes, shelf goods,
   * expressions and sticker packs arrive by the same categories
   * when the catalogue carries them. */
  const GOODS_STORE_KEY = "sof.spark.goods.v1";
  const GUEST_HUM_STORE_KEY = "sof.spark.guest-hums.v1";
  const STANDING_PREVIEW_GOODS = [
    { id: "kind-scarf", name: "The Kind Scarf", category: "worn", band: "Keeper · $7", status: "preview",
      line: "A soft woven scarf looped around the lower core, woven in the kind's own colours." },
    { id: "wayfarers-lantern", name: "The Wayfarer's Lantern", category: "carried", band: "Keeper · $7", status: "preview",
      line: "A brass-and-glass lantern with a warm candle-glow, carried on a short cord; its glass takes a tint of the Spark's kind." },
    { id: "ember-motes", name: "Ember Motes", category: "aura-trail", band: "Pocket · $2", status: "preview",
      line: "A trail of tiny warm sparks shed gently behind the Spark as it moves, burning in the kind's colour at ember size." },
    { id: "chime-set-hearth-copper", name: "Chime Set — Hearth & Copper", category: "voice-sound", band: "Keeper · $7", status: "preview",
      line: "The Spark's small sounds struck on copper bowls and hearth tones. Sound only — never what the Spark says." },
    { id: "keepers-bench", name: "The Keeper's Bench", category: "home-furnishing", band: "Keeper · $7", status: "preview",
      line: "A bench on your own ground, where a walk can pause." },
    { id: "clearing-lamp", name: "The Clearing Lamp", category: "home-furnishing", band: "Keeper · $7", status: "preview",
      line: "A warm lamp to look at when evening comes to your ground." }
  ];

  function collectGoods() {
    let entries = [];
    try {
      const cat = window.SparkGoodsCatalogue || window.SparkShopCatalogue || null;
      if (cat) {
        const list = cat.entries || cat.goods || cat.items || [];
        if (Array.isArray(list)) entries = entries.concat(list);
      }
    } catch { /* a broken catalogue plugs nothing in */ }
    if (!entries.length) entries = entries.concat(STANDING_PREVIEW_GOODS);
    try {
      const raw = window.localStorage.getItem(GOODS_STORE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const owned = Array.isArray(parsed) ? parsed
          : (parsed && (parsed.goods || parsed.owned)) || [];
        if (Array.isArray(owned)) {
          entries = entries.concat(owned.map(g => ({ ...g, status: g && g.status ? g.status : "owned" })));
        }
      }
    } catch { /* no goods record: the room stands on lived things alone */ }
    return entries;
  }

  function collectGuestHums() {
    try {
      const raw = window.localStorage.getItem(GUEST_HUM_STORE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  /* Read the world's facts from the records the site already
   * keeps. Nothing here writes anything: the companions page
   * glue records today's visit itself; this mirrors that visit
   * in memory only, so the world never lags a day behind the
   * card above it. */
  async function collectModel() {
    const Core = window.SparkCompanion || null;
    const today = todayCoordinate();
    let record = Core ? readSparkRecord(Core) : null;
    let companion = null;
    let stage = null;
    let displayName = null;
    if (Core && record) {
      record = Core.recordVisit(record, {
        patternDay: today ? today.dayOfPatternYear : null,
        page: "companions.html"
      });
      companion = Core.generate(record.seed);
      stage = companion ? Core.stageOf(record, companion) : null;
      displayName = companion ? Core.displayName(record, companion) : null;
    }

    /* The garden stack loads the way the Sphere's engine does —
     * when it is needed, not in the standing page. */
    let repository = null;
    let atlasRecords = [];
    let gardenFold = null;
    try {
      if (!window.CodexRecordHelpers) {
        await loadScript("assets/js/life-atlas/record-helpers.js");
      }
      if (!window.CodexPatternGarden) {
        await loadScript("assets/js/pattern-garden.js");
      }
      const Helpers = window.CodexRecordHelpers;
      if (Helpers) repository = await Helpers.createRepositoryResolver()();
      if (!repository && window.CodexLifeAtlasRuntime) {
        repository = await window.CodexLifeAtlasRuntime.ready;
      }
      if (repository) atlasRecords = await repository.query({});
      homeRepository = repository;
    } catch {
      atlasRecords = [];
      gardenFold = null;
    }
    if (repository && window.CodexPatternGarden && window.PatternCalendarData) {
      try {
        const keptDates = [...new Set(atlasRecords.map(r => r?.temporal?.civilDate).filter(Boolean))];
        gardenFold = window.CodexPatternGarden.foldGarden({
          records: atlasRecords,
          keptDates,
          today: window.CodexPatternGarden.coordinateForInstant(new Date()),
          moonNames: window.PatternCalendarData.moons.map(m => m?.name || null)
        });
      } catch {
        gardenFold = null;
      }
    }

    /* The story corner and the portrait of keeping ride the
     * activities module's folds over the same records — loaded
     * lazily the same way, and read-only here as everywhere. */
    let storyWatches = null;
    let keepingPortrait = null;
    try {
      if (!window.SparkActivities) {
        await loadScript("assets/js/spark-activities.js");
      }
      if (window.SparkActivities) {
        storyWatches = window.SparkActivities.foldWatches(atlasRecords);
        keepingPortrait = window.SparkActivities.portraitFromRecords(atlasRecords);
      }
      /* Slice 5: resolve each token's watch record — its id,
       * for the carried line's write path, and the carried
       * line itself when one already stands on it. */
      if (storyWatches && Array.isArray(storyWatches.tokens)) {
        for (const t of storyWatches.tokens) {
          /* The watch record's own shape (SparkActivities'):
           * an event, subtype episode-watched, its facts under
           * payload.sparkActivities; the token's home record is
           * the one whose action is the watch itself. */
          const isFor = (r) => r && r.type === "event" && r.subtype === "episode-watched"
            && r.payload && r.payload.sparkActivities
            && r.payload.sparkActivities.episodeId === t.episodeId;
          const rec = atlasRecords.find(r => isFor(r) && r.payload.sparkActivities.action === "watch")
            || atlasRecords.find(isFor);
          if (rec) {
            t.recordId = rec.id || null;
            const cl = rec.payload && Array.isArray(rec.payload.carriedLines) ? rec.payload.carriedLines : [];
            t.carried = cl.length && typeof cl[0].text === "string" ? cl[0].text : null;
          }
        }
      }
    } catch {
      storyWatches = null;
      keepingPortrait = null;
    }

    /* Slice 4: the journey, folded by the inhabitant module's
     * own derivations over the same records — the life stage,
     * the breadth (Moons kept, lands walked, marked days), the
     * routes, the tricks learned, the days closed together,
     * the hums, and whether the carrying tricks stand. The
     * module is lazy-loaded the same way as the others; its
     * mount looks for the Sphere's stage, finds none here, and
     * stands down. Read-only, like everything gathered here. */
    let journey = null;
    try {
      if (!window.SphereSparkInhabitant) {
        await loadScript("assets/js/sphere-spark-inhabitant.js");
      }
      const Inh = window.SphereSparkInhabitant;
      if (Inh && record) {
        const facts = Inh.lifeFactsFromRecords(atlasRecords, record);
        const lines = Inh.lifeLinesOf(record);
        const stageId = Inh.lifeStageFromFacts(facts);
        const derived = Inh.derivedTricks({
          kind: companion ? companion.kind : null, stage: stageId, facts, lines, record
        });
        const derivedIds = new Set(derived.map(d => d.trick));
        const learnedIds = new Set(lines.filter(l => l.line === "trick-learned").map(l => l.trick));
        /* Slice 5: the carry that stands open, with the name
         * of what is carried — a keepsake by its Atlas id, a
         * token by its episode. */
        const openCarry = Inh.openCarryFromLines(lines);
        let carrying = null;
        if (openCarry && openCarry.ref) {
          let title = "a keepsake";
          if (openCarry.ref.startsWith("keepsake:")) {
            const rec = atlasRecords.find(r => r && r.id === openCarry.ref.slice("keepsake:".length));
            if (rec) title = rec.title || title;
          } else if (openCarry.ref.startsWith("token:")) {
            const tok = storyWatches && Array.isArray(storyWatches.tokens)
              ? storyWatches.tokens.find(t => t.episodeId === openCarry.ref.slice("token:".length)) : null;
            if (tok) title = tok.token || tok.line || title;
          }
          carrying = { ref: openCarry.ref, title, civilDate: openCarry.civilDate || null };
        }
        homeInhabitant = Inh;
        let genesisPd = null;
        try { genesisPd = Inh.genesisPatternDayFromRaw(window.localStorage.getItem("sofGenesisProfilesV2")); }
        catch { genesisPd = null; }
        const breadth = Inh.breadthFromSources({
          record,
          witnessedPds: facts.witnessedDays,
          genesisPd,
          tokenInfo: Inh.tokenDaysFromRecords(atlasRecords)
        });
        journey = {
          stageName: Inh.LIFE_STAGE_NAMES[stageId] || "Spark",
          moonsKept: breadth.moonsKept,
          landsWalked: breadth.lands,
          routes: Inh.routeDemosFromLines(lines).map(d => ({
            days: d.days,
            learned: Boolean(Inh.routeLearningFor(lines, d))
          })),
          /* Slice 5 — the union, as the Sphere's book reads
           * it: a trick stands learned when a line witnesses
           * it OR the derivation stands (the unified path
           * included). Slice 4 read the lines alone here while
           * the fetch's standing read the union; the road's
           * count now reads the same union. */
          tricksLearned: [...new Set([
            ...lines.filter(l => l.line === "trick-learned").map(l => l.trick),
            ...derived.map(d => d.trick)
          ])].map(id => Inh.TRICK_NAMES[id] || id),
          daysClosedTogether: lines.filter(l => l.line === "care-act" && l.kind === "close-day").length,
          hums: Inh.humRepertoireFromFacts(facts),
          carrying,
          fetchStands: derivedIds.has("fetch-the-token") || learnedIds.has("fetch-the-token"),
          lanternStands: derivedIds.has("carry-the-lantern") || learnedIds.has("carry-the-lantern"),
          /* Strong marks only — the days the record marks
           * beyond the keeping itself (slice 2's own rule). */
          markedDays: (breadth.strongMarkedDays || []).map(pd => ({ pd, kinds: (breadth.marks || {})[pd] || [] }))
        };
      }
    } catch {
      journey = null;
    }

    /* The room itself, read through the Sphere's own model
     * code (the redo, Dec 3, 2026): sphere-hearth-centre.js,
     * lazy-loaded the way this module loads its other stacks.
     * Its page mount stands down on this page — no Sphere
     * stage, no extension host stands here — and its pure
     * half reads the same records through the same doors its
     * own room reads, mirrored from its own reading: the
     * Spark record; the Whole Record, with a damaged sealed
     * record furnishing nothing (the seal's law, PR #414);
     * the roster in the record's own text; the genesis day
     * through the canonical cursor; the moons from the
     * calendar's own data. The shown year is the year being
     * lived — this room shows the keeper's own year, the way
     * its window onto the centre does. */
    let hearth = null;
    try {
      if (!window.SphereHearthCentre) {
        await loadScript("assets/js/sphere-hearth-centre.js");
      }
      const Hearth = window.SphereHearthCentre;
      if (Hearth) {
        let genesisPd = null;
        if (record && record.bornCivil && window.SOFTemporalCursor
          && typeof window.SOFTemporalCursor.resolvePosition === "function") {
          try {
            const pos = window.SOFTemporalCursor.resolvePosition(new Date(record.bornCivil));
            const pd = Number((pos && pos.dayOfPatternYear) || 0);
            if (pd >= 1 && pd <= 364) genesisPd = pd;
          } catch { genesisPd = null; }
        }
        let wholeRecord = null;
        let wholeText = null;
        try {
          if (window.SparkWholeRecord) {
            wholeText = window.SparkWholeRecord.readStored(window.localStorage);
            if (wholeText) wholeRecord = window.SparkWholeRecord.parse(wholeText, Core);
          }
        } catch { wholeRecord = null; wholeText = null; }
        if (wholeRecord && wholeRecord.sealState === "damaged") wholeRecord = null;
        const team = wholeRecord && wholeText
          ? Hearth.parseTeam(Hearth.teamSectionText(wholeText))
          : [];
        const moonsData = window.PatternCalendarData ? window.PatternCalendarData.moons : null;
        const livedYear = today ? today.patternYear : null;
        const contents = Hearth.roomContentsFor({
          sparkRecord: record,
          wholeRecord,
          genesisPd,
          shownYear: livedYear,
          recordYear: livedYear,
          team,
          seed: (wholeRecord && wholeRecord.seed) || (record ? record.seed : null),
          cast: Hearth.sampleCastFor(Core),
          moonsData,
          todayMoon: today ? today.moon : null,
          shownMoon: today ? today.moon : null,
          todayPatternDay: today ? today.dayOfPatternYear : null
        });
        const pal = companion ? companion.palette : null;
        hearth = {
          contents,
          log: Hearth.shipsLogFor({
            sparkRecord: record,
            wholeRecord,
            sparkName: displayName
          }),
          tint: Hearth.heartTintFor({
            moonTint: Hearth.moonTintHex(today ? today.moon : null, moonsData),
            sparkGlow: pal ? World.colorHexFor(pal.glow, 0xffe0a0) : null,
            sparkBody: pal ? World.colorHexFor(pal.body, 0xffe0a0) : null
          }),
          thread: Hearth.goldThreadFor({
            shownYear: livedYear,
            todayYear: livedYear,
            todayPatternDay: today ? today.dayOfPatternYear : null
          }),
          rising: Hearth.risingEmbersFor(record ? record.seed : "hearth")
        };
      }
    } catch {
      hearth = null;
    }

    let trailFinds = null;
    try {
      if (window.LivingTrail) trailFinds = window.LivingTrail.load().finds || {};
    } catch { /* the trail is the keeper's; silence is honest */ }

    let chapters = null;
    try {
      /* The story file rides the packed road (the Living
       * Site strike, Dec 23, 2026): codex-story stands in
       * the packed store; the packed client loads by this
       * module's own script road and falls back to the
       * plain file on any refusal. */
      if (!window.CodexPackedData) {
        try { await loadScript("assets/js/packed-data.js"); } catch { /* the plain road stands */ }
      }
      const response = await (window.CodexPackedData
        ? window.CodexPackedData.fetch(assetUrl("assets/data/codex-story.json"))
        : fetch(assetUrl("assets/data/codex-story.json")));
      if (response.ok) {
        const story = await response.json();
        chapters = Array.isArray(story?.chapters) ? story.chapters : null;
      }
    } catch { /* the road stands without its names */ }
    if (!chapters && trailFinds) {
      chapters = Object.keys(trailFinds).map(id => ({ id, n: null, title: id }));
    }

    const now = new Date();

    /* What the Spark can honestly say at home today, from the
     * core's own voice: the day remark (the coordinate, practice
     * sealed or not, the days kept together, and the garden's
     * readiness when the fold could be read), and its reactions.
     * Read-only, like everything this module gathers. */
    let sparkSpeech = null;
    if (Core && record && companion) {
      let ready = 0;
      if (gardenFold && Array.isArray(gardenFold.beds)) {
        for (const bed of gardenFold.beds) {
          for (const p of bed.plantings || []) if (p.canHarvest) ready += 1;
        }
      }
      const farmNote = ready > 0
        ? `${ready} planting${ready === 1 ? "" : "s"} ready to harvest in the garden ring`
        : "";
      const remark = Core.livingDayRemarkFor({
        record,
        companion,
        today,
        hour: now.getHours(),
        farmNote
      });
      const reactions = ["pet", "poke", "play", "greet"]
        .map((beat) => Core.convoLineFor({ companion, beat }))
        .filter(Boolean);
      sparkSpeech = {
        dayLine: remark && remark.line ? remark.line : null,
        reactions
      };
    }

    const model = World.buildModel({
      sparkRecord: record,
      companion,
      stage,
      displayName,
      atlasRecords,
      gardenFold,
      storyWatches,
      keepingPortrait,
      journey,
      trailFinds,
      chapters,
      goods: collectGoods(),
      guestHums: collectGuestHums(),
      hearth,
      flameWrap: Core && companion && stage && Core.wrapFor(record) !== 0
        ? Core.flameWrapFor(companion, stage.index)
        : null,
      today,
      sparkSpeech,
      hour: now.getHours() + now.getMinutes() / 60
    });
    return { model, companion, stage, record };
  }

  /* The Spark's voice, sounding a learned hum's own motif —
   * the episode's measured notes, in the house's sound
   * discipline (a sine tone, a soft attack, a falling decay;
   * the keeper's sound setting honoured, the way the Sphere's
   * presence reads it). Sound is a grace: any failure is
   * silence, never an error. */
  let humAudioCtx = null;
  function soundMotifHz(motifHz) {
    try {
      if (window.localStorage.getItem("sof.spark.sound") === "off") return;
      const notes = (Array.isArray(motifHz) ? motifHz : []).filter(hz => Number.isFinite(hz) && hz > 0).slice(0, 12);
      if (!notes.length) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      humAudioCtx = humAudioCtx || new AC();
      if (humAudioCtx.state === "suspended") humAudioCtx.resume();
      const ctx = humAudioCtx;
      notes.forEach((hz, i) => {
        const t = ctx.currentTime + 0.03 + i * 0.42;
        const dur = 0.5;
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = hz;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.12, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.05);
      });
    } catch { /* the voice is a grace, not a gate */ }
  }

  /* ------------------------- the world in words ------------------------- */

  /* The home's doors, as real links in the words. A click asks
   * the scene's Spark to walk the keeper to the door first (the
   * scene answers through actions.walkToDoor); where no scene
   * stands, the link simply goes, the way links do. */
  function renderDoors(model, host, say, actions) {
    const box = $("#spark-home-doors", host);
    if (!box) return;
    box.replaceChildren();
    for (const door of model.doors || []) {
      const a = document.createElement("a");
      a.className = "spark-home-door";
      a.href = door.href;
      const strong = document.createElement("strong");
      strong.textContent = door.label;
      const span = document.createElement("span");
      span.textContent = door.line;
      a.append(strong, span);
      a.addEventListener("click", (ev) => {
        if (actions && typeof actions.walkToDoor === "function") {
          ev.preventDefault();
          say(`${model.spark ? model.spark.name : "The Spark"} walks you to the door — ${door.label}.`);
          actions.walkToDoor(door, () => { window.location.href = door.href; });
        }
      });
      box.appendChild(a);
    }
  }

  function renderWords(model, host, say, actions) {
    const caption = $("#spark-home-caption", host);
    if (caption) caption.textContent = model.lines.sky;
    renderDoors(model, host, say, actions);
    const list = $("#spark-home-list", host);
    if (!list) return;
    list.replaceChildren();
    const items = [];
    items.push({ key: "home", label: "The home", line: model.lines.home });
    if (model.lines.room) items.push({ key: "room", label: "The room", line: model.lines.room });
    if (model.lines.embers) items.push({ key: "embers", label: "The embers", line: model.lines.embers });
    if (model.lines.log) items.push({ key: "log", label: "The log desk — the room's log", line: model.lines.log });
    if (model.room) {
      for (const c of model.room.crew) {
        if (c.line) items.push({ key: "crew", label: c.name || c.title || "A friend of the road", line: c.line });
      }
      for (const m of model.room.cast) {
        if (m.line) items.push({ key: "cast", label: m.name, line: m.line });
      }
    }
    items.push({ key: "temper", label: "The home's temper", line: model.lines.temper });
    if (model.lines.carry) {
      items.push({ key: "carry", label: "Carried today", line: model.lines.carry, takeBack: true });
    }
    const canCarry = Boolean(model.journey && model.journey.fetchStands && model.spark && !model.journey.carrying);
    if (model.lines.spark) items.push({ key: "spark", label: model.spark.name, line: model.lines.spark });
    if (model.spark && model.sparkSpeech && model.sparkSpeech.dayLine) {
      items.push({ key: "day", label: `${model.spark.name} on today`, line: model.sparkSpeech.dayLine });
    }
    const sparkName = model.spark ? model.spark.name : "The Spark";
    const fetchOk = Boolean(model.journey && model.journey.fetchStands && model.spark);
    items.push({ key: "shelf", label: "The shelves — the keepsake shelf", line: model.lines.shelf });
    for (const k of model.keepsakes.slice(0, World.SHELF_CAP)) {
      items.push({
        key: "keepsake", label: k.title, line: `${k.title} — ${k.summary}`,
        fetch: fetchOk ? {
          kind: "keepsake", id: k.id, recordId: k.id,
          presentLine: `${sparkName} brings you ${k.title} — ${k.summary}` +
            (k.civilDate ? ` It came to the shelf on ${k.civilDate}.` : "") +
            /* Slice 5: the carried line, named when it stands
             * on the keepsake's own record. */
            (k.carried ? ` ${k.carried.charAt(0).toUpperCase()}${k.carried.slice(1)}.` : "")
        } : null,
        carry: canCarry && k.id ? { ref: `keepsake:${k.id}`, title: k.title } : null
      });
    }
    if (model.keepsakeTotal > World.SHELF_CAP) {
      items.push({
        key: "shelf",
        label: "And more",
        line: `${model.keepsakeTotal - World.SHELF_CAP} more keepsakes rest in your Life Atlas, too many for one shelf to hold.`
      });
    }
    items.push({ key: "garden", label: "The planters — the garden ring", line: model.lines.garden });
    for (const bed of model.garden.beds) {
      if (!bed.plantings.length) continue;
      items.push({
        key: "bed",
        label: bed.name,
        line: bed.plantings.map(p =>
          `${p.cropName} — ${p.stageName.toLowerCase()}, witnessed ${p.witnessedDays} ${p.witnessedDays === 1 ? "day" : "days"}` +
          (p.harvested ? "; harvested, its keepsake by the door" : p.goneToSeed ? "; gone to seed" : "")
        ).join("; ") + "."
      });
    }
    /* The kept days stand in the room as the embers now; the
     * path's telling stands only where the room itself could
     * not be read, so the days are never told twice. */
    if (!model.room) items.push({ key: "path", label: "The path", line: model.lines.path });
    if (model.lines.road) items.push({ key: "road", label: "The road so far", line: model.lines.road });
    items.push({ key: "story", label: "The road marker", line: model.lines.story });
    items.push({ key: "story-corner", label: "The story corner", line: model.lines.storyCorner });
    for (const t of model.storyCorner.tokens) {
      items.push({
        key: "story-token",
        label: t.token || "A token",
        line: `${t.line} — watched through on ${t.watchedOn}. Its token stands here.` +
          (t.metAgainYears.length ? ` Met again in its own Moon in ${t.metAgainYears.join(", ")}.` : "") +
          (t.skill ? ` The skill it teaches, ${t.skill.name}, is marked met.` : ""),
        fetch: fetchOk ? {
          kind: "token", id: t.episodeId, recordId: t.recordId,
          presentLine: `${sparkName} brings you ${t.token || "a token"} — ${t.line}, watched through on ${t.watchedOn}.` +
            (t.carried ? ` ${t.carried.charAt(0).toUpperCase()}${t.carried.slice(1)}.` : "")
        } : null,
        carry: canCarry && t.episodeId ? { ref: `token:${t.episodeId}`, title: t.token || t.line || "a token" } : null
      });
    }
    if (model.journey) {
      for (const h of model.journey.hums) {
        items.push({
          key: "hum",
          label: `The hum of ${h.title || "an episode"}`,
          hum: h,
          line: `The hum of ${h.title || "an episode watched through"}` +
            (h.land ? ` — of ${h.land}` : "") + (h.moonName ? `, under ${h.moonName}` : "") +
            `. ${sparkName} learned it watching the episode through` +
            (h.patternDay ? `; its token came home on Pattern Day ${h.patternDay}` : "") +
            `. Touch again to hear it sounded.`
        });
      }
    }
    /* Guest hums: performable at their plate, like the hums the
     * Spark learned itself — the motif sounds, in the house's
     * sound discipline, and nothing is written. */
    for (const h of model.guestHums || []) {
      items.push({
        key: "guest-hum",
        label: `A guest hum — ${h.from}`,
        hum: h,
        line: `A guest hum, left as a greeting by ${h.from}. It rests at its plate in ${World.HOME_NAME}. Touch again to hear it sounded.`
      });
    }
    /* Goods the keeper owns or earned stand in the room; each
     * names its slot and, when bought, its honesty marks. */
    if (model.lines.goods) items.push({ key: "goods", label: "Standing in the home", line: model.lines.goods });
    for (const g of (model.goods && model.goods.owned) || []) {
      items.push({
        key: "good",
        label: g.name,
        line: `${g.name} — ${g.categoryLabel.toLowerCase()}, ${g.slot}. ` +
          (g.status === "owned" ? "Purchased — it carries the brass tag, here and in its record." : "Earned — it carries no tag; earned things never do.") +
          (g.line ? ` ${g.line}` : "")
      });
    }
    /* Catalogue goods: visiting from the stall — shown, not bought. */
    items.push({ key: "catalogue", label: "The stall's pieces, visiting", line: model.lines.catalogue });
    for (const g of (model.goods && model.goods.catalogue) || []) {
      items.push({
        key: "catalogue-good",
        label: g.name,
        line: `${g.name} — ${g.categoryLabel.toLowerCase()}, ${g.slot}. ` +
          (g.band ? `${g.band}. ` : "") +
          "A preview: it stands in the room so you can see it in place. It is not bought, and nothing is written. The till is dark." +
          (g.line ? ` ${g.line}` : ""),
        previewGood: g
      });
    }
    items.push({ key: "portrait", label: "The portrait of keeping", line: model.lines.portrait });
    if (model.lines.fetch) items.push({ key: "fetch", label: "Fetch the Token", line: model.lines.fetch });
    for (const item of items) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "spark-home-item";
      const strong = document.createElement("strong");
      strong.textContent = item.label;
      const span = document.createElement("span");
      span.textContent = item.line;
      button.append(strong, span);
      button.addEventListener("click", () => {
        say(item.line);
        if (item.hum) soundMotifHz(item.hum.motifHz);
      });
      li.appendChild(button);
      if (item.fetch) {
        /* Fetch the Token, on its true stage: the keeper names
         * the keepsake, the Spark carries it. When the 3D world
         * stands, the scene performs the fetch; where it cannot
         * (the still form, or a keepsake beyond the shelf), the
         * Spark names it with its day and its story from where
         * it stands — the naming is never faked as a journey. */
        const fetchBtn = document.createElement("button");
        fetchBtn.type = "button";
        fetchBtn.className = "spark-home-item spark-home-fetch-btn";
        const fStrong = document.createElement("strong");
        fStrong.textContent = `Ask ${sparkName} to fetch it`;
        const fSpan = document.createElement("span");
        fSpan.textContent = "Fetch the Token — the Spark brings it to you and names it with its day and its story.";
        fetchBtn.append(fStrong, fSpan);
        fetchBtn.addEventListener("click", () => {
          if (actions && typeof actions.fetch === "function" && actions.fetch(item.fetch)) return;
          say(item.fetch.presentLine);
        });
        li.appendChild(fetchBtn);
      }
      if (item.previewGood) {
        /* A look, not a sale: the scene stands the stall's good
         * in its slot so the keeper can see it in place —
         * clearly a visit in the readout, removed by a second
         * tap or by looking at another. Where the 3D cannot
         * stand, the words carry the look: the good is
         * described in place, and nothing pretends. */
        const tryBtn = document.createElement("button");
        tryBtn.type = "button";
        tryBtn.className = "spark-home-item spark-home-fetch-btn spark-home-preview-btn";
        const tStrong = document.createElement("strong");
        tStrong.textContent = `See ${item.previewGood.name} standing in ${World.HOME_NAME}`;
        const tSpan = document.createElement("span");
        tSpan.textContent = "Visiting from the stall — a look only: shown, not bought. The till is dark.";
        tryBtn.append(tStrong, tSpan);
        tryBtn.addEventListener("click", () => {
          if (actions && typeof actions.preview === "function" && actions.preview(item.previewGood)) return;
          say(`${item.previewGood.name} — picture it ${item.previewGood.slot}. Visiting from the stall, in words: shown, not bought. The till is dark.`);
        });
        li.appendChild(tryBtn);
      }
      if (item.carry) {
        /* Slice 5 — Carry For Me: one keepsake at a time,
         * carried for the day. The act writes through the
         * inhabitant's writer door (boot wires it); the words
         * refresh to name the carrying while it stands. */
        const carryBtn = document.createElement("button");
        carryBtn.type = "button";
        carryBtn.className = "spark-home-item spark-home-fetch-btn spark-home-carry-btn";
        const cStrong = document.createElement("strong");
        cStrong.textContent = `Ask ${sparkName} to carry this today`;
        const cSpan = document.createElement("span");
        cSpan.textContent = "Carry For Me — the Spark carries it with them for the day, and its light rides with them here and on the Sphere.";
        carryBtn.append(cStrong, cSpan);
        carryBtn.addEventListener("click", () => {
          if (actions && typeof actions.carry === "function") actions.carry(item.carry);
        });
        li.appendChild(carryBtn);
      }
      if (item.takeBack) {
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "spark-home-item spark-home-fetch-btn spark-home-carry-btn";
        const bStrong = document.createElement("strong");
        bStrong.textContent = "Take it back";
        const bSpan = document.createElement("span");
        bSpan.textContent = "The carrying is complete — its end stands in the record against its beginning.";
        backBtn.append(bStrong, bSpan);
        backBtn.addEventListener("click", () => {
          if (actions && typeof actions.takeBack === "function") actions.takeBack();
        });
        li.appendChild(backBtn);
      }
      list.appendChild(li);
    }
  }

  function stillFallback(model, companion, stage, host, record) {
    const stage3d = $("#spark-home-stage", host);
    if (!stage3d) return;
    stage3d.classList.add("is-still");
    const Core = window.SparkCompanion;
    if (model.spark && Core && companion) {
      /* The still figure stands at its Whole Record's growth
       * stage — the same stage it stands at everywhere
       * (Spark Visual Standard §5, the site sweep). The room's
       * own dressing keeps the local ladder's derivation, as
       * designed; the figure answers to the record. Any
       * failure along the read gives the born stage. */
      let figStage = 0;
      let figDress = null;
      try {
        if (typeof Core.visualGrowthFor === "function") {
          let whole = null;
          const W = window.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
            const text = W.readStored(window.localStorage);
            whole = text ? W.parse(text, Core) : null;
          }
          const t = todayCoordinate();
          figStage = Core.visualGrowthFor({
            whole, seed: record ? record.seed : null,
            patternDayNow: t ? t.dayOfPatternYear : null
          }).stage;
          /* And it wears what its record says it wears
           * (the attachment law, Dec 21, 2026), from the
           * same whole. */
          if (typeof Core.dressFor === "function") {
            figDress = Core.dressFor({ whole, seed: record ? record.seed : null });
          }
        } else {
          figStage = stage ? stage.index : 0;
        }
      } catch { figStage = 0; figDress = null; }
      const art = document.createElement("div");
      art.className = "spark-home-still-art";
      art.innerHTML = Core.renderSVG(companion, { stage: figStage, wrap: Core.wrapFor(record), dress: figDress });
      stage3d.appendChild(art);
    }
    const note = document.createElement("p");
    note.className = "spark-home-still-note";
    note.textContent = model.spark
      ? `The 3D room could not stand on this device, so ${World.HOME_NAME} rests in its still form — everything in it is listed below, in plain words.`
      : "The 3D room could not stand on this device. When you meet your Spark, its room will be described here in plain words, as it is below.";
    stage3d.appendChild(note);
  }

  /* ------------------------------ the scene ------------------------------ */

  const PHASE_LIGHT = {
    night: { bg: 0x0a1128, hemiSky: 0x36466a, hemiGround: 0x191411, hemi: 0.55, dir: 0x9db8ff, dirI: 0.3, stars: 0.95, body: 0x8fa8d8, bodyPos: [-9, 11, -14] },
    dawn: { bg: 0xbb8a68, hemiSky: 0xd8a37a, hemiGround: 0x3a2c22, hemi: 0.75, dir: 0xffb37a, dirI: 0.7, stars: 0.25, body: 0xffc98a, bodyPos: [13, 3.5, -6] },
    day: { bg: 0x9ec7e8, hemiSky: 0xcfe6ff, hemiGround: 0x4a5a3a, hemi: 1.0, dir: 0xfff2d8, dirI: 0.95, stars: 0, body: 0xffe9a8, bodyPos: [8, 13, -4] },
    dusk: { bg: 0x7a5570, hemiSky: 0xb98a7a, hemiGround: 0x2e2118, hemi: 0.7, dir: 0xff9a5e, dirI: 0.55, stars: 0.45, body: 0xffa26a, bodyPos: [-13, 3, -6] }
  };
  const SEASON_GROUND = { spring: 0x4d7f3e, summer: 0x59873c, autumn: 0x7d6c38, winter: 0xa8bcc2 };

  /* The hearth fire answers the same phase the sky reads
   * (Aaron, Nov 29, 2026 — the Hearth becoming the heart of
   * the house): under the day's sun the fire rests low and
   * pale; at night it deepens and carries the room. The
   * flicker in the tick rides on the phase's base, and the
   * base itself is set at the build, so a still room (reduced
   * motion) still keeps the right fire for the hour. */
  const FIRE_BY_PHASE = {
    night: { color: 0xff7a2e, base: 1.35 },
    dawn: { color: 0xff9a3c, base: 1.05 },
    day: { color: 0xffa64d, base: 0.8 },
    dusk: { color: 0xff8438, base: 1.2 }
  };

  function hash01(text) {
    let h = 0x811c9dc5;
    const s = String(text);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return ((h >>> 0) % 10000) / 10000;
  }

  async function startScene(model, host, say) {
    const THREE = await import(assetUrl("assets/vendor/three/three.module.min.js"));
    const stageEl = $("#spark-home-stage", host);
    if (!stageEl) throw new Error("no stage");
    const W = stageEl.clientWidth || 640;
    const H = stageEl.clientHeight || 400;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    /* The frame budget starts here: the room never asks a phone
     * for more than 1.5 device pixels per point, and steps down
     * from there when the frames say so. */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(W, H);
    stageEl.appendChild(renderer.domElement);

    const phase = PHASE_LIGHT[model.sky.phase] || PHASE_LIGHT.day;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(phase.bg);
    scene.fog = new THREE.Fog(phase.bg, 24, 55);
    const camera = new THREE.PerspectiveCamera(46, W / H, 0.1, 120);

    scene.add(new THREE.HemisphereLight(phase.hemiSky, phase.hemiGround, phase.hemi));
    /* A room holds its own light: a low warm fill, so the walls
     * and the Spark read at every phase — the window still tells
     * the day's hour, and night is still night, only legible. */
    scene.add(new THREE.AmbientLight(0xffe0b8, 0.28));
    const dir = new THREE.DirectionalLight(phase.dir, phase.dirI);
    dir.position.set(phase.bodyPos[0], phase.bodyPos[1], phase.bodyPos[2]);
    scene.add(dir);

    const pickables = [];
    function pickable(obj, text) {
      obj.userData.say = text;
      pickables.push(obj);
      return obj;
    }
    /* Slice 4: the fetchable things, by the key the words list
     * names them with — shelf keepsakes and story-corner tokens. */
    const fetchTargets = new Map();
    const lam = (color, opts) => new THREE.MeshLambertMaterial({ color, ...(opts || {}) });

    /* ---- the room: a round floor, and the Sphere for a wall ----
     * The Hearth is the inside of the Sphere (the redo, Dec 3,
     * 2026): a round floor the Sparks walk on, and for a wall
     * the Sphere itself — its cage of meridian ribs and
     * latitude rings, with the day's sky beyond it, the same
     * phase the calendar reads. The room stands in the Sphere
     * room's own proportions, scaled to the stage (×14):
     * floor 0.58, stations 0.47, planters 0.545, plate 0.19 —
     * sphere-hearth-centre.js's measures, and its station
     * angles, in its own convention: a station at angle a
     * stands at (sin a, −cos a) times its radius. The garden
     * and the road live in this room as planters and the
     * years' line: the records are unchanged, the room
     * holds them. */
    const ROOM_SCALE = 14;
    const FLOOR_R = 0.58 * ROOM_SCALE;
    const STATION_R = 0.47 * ROOM_SCALE;
    const PLANTER_R = 0.545 * ROOM_SCALE;
    const PLATE_R = 0.19 * ROOM_SCALE;
    const stationPos = (angle, r) => ({ x: Math.sin(angle) * r, z: -Math.cos(angle) * r });
    const roomGroup = new THREE.Group();
    scene.add(roomGroup);
    const wood = lam(0x8a6844);
    const darkWood = lam(0x5a3d2c);
    const stoneMat = lam(0x9a958c);
    const wallMat = lam(0x8a6a3a);
    const floorMat = lam(0x35313e);
    const roomMats = { wall: wallMat, floor: floorMat };
    const floor = new THREE.Mesh(new THREE.CircleGeometry(FLOOR_R, 48), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    roomGroup.add(floor);
    const floorRim = new THREE.Mesh(new THREE.TorusGeometry(FLOOR_R, 0.05, 8, 64),
      new THREE.MeshBasicMaterial({ color: 0xc9973f }));
    floorRim.rotation.x = Math.PI / 2;
    floorRim.position.y = 0.03;
    roomGroup.add(floorRim);
    /* the cage: five arches — ten meridian ribs — and two
     * latitude rings; at the room's fuller dressings the
     * rings stand lit, the way its ladder reads them */
    const cage = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(FLOOR_R, 0.035, 6, 64, Math.PI), wallMat);
      rib.rotation.y = (i / 5) * Math.PI;
      cage.add(rib);
    }
    const cageRingMat = model.home.form === "hearth"
      ? wallMat
      : new THREE.MeshBasicMaterial({ color: 0xc9973f });
    for (const phi of [0.45, 0.9]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(FLOOR_R * Math.cos(phi), 0.03, 6, 64), cageRingMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = FLOOR_R * Math.sin(phi);
      cage.add(ring);
    }
    roomGroup.add(cage);
    pickable(cage, "The Sphere itself, for a wall — its cage of ribs and rings, and the sky beyond it. This room is the inside of the Sphere.");
    if (model.home.form === "hall") {
      const bannerColor = model.spark && model.spark.palette ? model.spark.palette.accent : "#d8a03c";
      const banner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.05),
        new THREE.MeshBasicMaterial({ color: World.colorHexFor(bannerColor, 0xd8a03c) }));
      const bp = stationPos(3.55, FLOOR_R - 0.6);
      banner.position.set(bp.x, 3.6, bp.z);
      banner.rotation.y = -3.55;
      roomGroup.add(banner);
      const skyDisc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24),
        new THREE.MeshBasicMaterial({ color: phase.body }));
      const sp = stationPos(2.6, FLOOR_R - 0.4);
      skyDisc.position.set(sp.x, 4.6, sp.z);
      skyDisc.rotation.y = -2.6;
      roomGroup.add(skyDisc);
    }
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 28),
      lam(model.home.form === "hall" ? 0x7d3b3b : 0x74553a));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-2.2, 0.012, -3.9);
    roomGroup.add(rug);
    const playRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.045, 8, 36),
      new THREE.MeshBasicMaterial({ color: 0xd8a03c }));
    playRing.rotation.x = Math.PI / 2;
    playRing.position.set(2.1, 0.03, 1.1);
    roomGroup.add(playRing);
    pickable(rug, "The rug by the fire — the Spark's resting place, at the plate's edge.");
    pickable(playRing, "The play ring — where the Spark plays, on the room's floor.");

    /* the porthole: a round eye in the cage at its station,
     * and in it the day itself — the sun or moon of the
     * phase, and its stars */
    const windowGroup = new THREE.Group();
    const windowAt = stationPos(-0.35, FLOOR_R - 0.12);
    windowGroup.position.set(windowAt.x, 3.1, windowAt.z);
    windowGroup.rotation.y = 0.35;
    const windowFrame = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.09, 8, 28), darkWood);
    windowGroup.add(windowFrame);
    const windowPane = new THREE.Mesh(new THREE.CircleGeometry(1.02, 28),
      new THREE.MeshBasicMaterial({ color: phase.bg }));
    windowPane.position.z = -0.02;
    windowGroup.add(windowPane);
    const skyBody = new THREE.Mesh(
      new THREE.SphereGeometry(model.sky.phase === "night" ? 0.3 : 0.42, 12, 12),
      new THREE.MeshBasicMaterial({ color: phase.body })
    );
    skyBody.position.set(phase.bodyPos[0] * 0.04, phase.bodyPos[1] * 0.03, 0.05);
    windowGroup.add(skyBody);
    const starGeo = new THREE.BufferGeometry();
    {
      const pts = [];
      for (let i = 0; i < 90; i++) {
        const a = hash01(`star-a-${i}`) * Math.PI * 2;
        const r = Math.sqrt(hash01(`star-r-${i}`)) * 0.92;
        pts.push(Math.cos(a) * r, Math.sin(a) * r, 0.04);
      }
      starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    }
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xdfe8ff, size: 0.05, transparent: true, opacity: phase.stars, fog: false
    }));
    windowGroup.add(stars);
    const windowBarV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 0.04), darkWood);
    windowBarV.position.z = 0.03;
    windowGroup.add(windowBarV);
    const windowBarH = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 0.04), darkWood);
    windowBarH.position.z = 0.03;
    windowGroup.add(windowBarH);
    pickable(windowGroup, `The porthole — the sky of today: ${model.lines.sky}. The Sphere keeps the whole sky; this is its face in the room.`);
    roomGroup.add(windowGroup);

    /* ---- the centre: the hub plate, the globe on its pin,
     * and the ring-fire in the Spark's own colours ----
     * The room's heart, as it stands at the Sphere's centre:
     * the plate, its lit rim, the brass pin and the globe it
     * carries, and the ring-fire around the pin's base. The
     * fire answers the same phase the sky reads (the becoming
     * law, Nov 29, 2026): low and pale under the sun, deep at
     * night — and it burns in the keeper's own Spark's
     * colours where the room's reading holds them (the heart
     * tint, from the Sphere's own heartTintFor), the phase's
     * fire where it does not. The flicker in the tick rides
     * on the phase's base, so a still room keeps the right
     * fire for the hour. */
    const homeGroup = new THREE.Group();
    scene.add(homeGroup);
    const fireSpec = FIRE_BY_PHASE[model.sky.phase] || FIRE_BY_PHASE.day;
    const heartTint = model.room && model.room.tint ? model.room.tint : null;
    const fireLight = new THREE.PointLight(fireSpec.color, fireSpec.base, 7);
    fireLight.position.set(0, 1.6, 0);
    homeGroup.add(fireLight);
    {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(PLATE_R, PLATE_R * 1.06, 0.22, 40), stoneMat);
      plate.position.y = 0.11;
      homeGroup.add(plate);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(PLATE_R, 0.045, 8, 48),
        new THREE.MeshBasicMaterial({ color: 0xffca7a }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.23;
      homeGroup.add(rim);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8),
        new THREE.MeshBasicMaterial({ color: 0xc9973f }));
      pin.position.y = 0.95;
      homeGroup.add(pin);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12),
        lam(0x3f6d9e, { emissive: 0x1d3a55 }));
      globe.position.y = 1.9;
      homeGroup.add(globe);
      const bed = new THREE.Mesh(new THREE.CircleGeometry(PLATE_R * 0.62, 32),
        new THREE.MeshBasicMaterial({ color: heartTint ? heartTint.bed : 0xb85c2a }));
      bed.rotation.x = -Math.PI / 2;
      bed.position.y = 0.225;
      homeGroup.add(bed);
      const fire = new THREE.Group();
      fire.name = "home-fire";
      const flameColor = heartTint ? heartTint.flame : fireSpec.color;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 7),
          new THREE.MeshBasicMaterial({ color: flameColor }));
        cone.position.set(Math.sin(a) * 0.42, 0.52, -Math.cos(a) * 0.42);
        fire.add(cone);
      }
      homeGroup.add(fire);
    }
    pickable(homeGroup, model.lines.room || model.lines.home);

    /* The rising embers' draw, filled by the centre's embers
     * below and climbed by the tick. */
    let risingPts = null;
    const risingBase = [];

    /* ---- the embers of the witnessed days, banked on the
     * plate around the fire — one for each day in the record,
     * at its own place on the year's round; the days the
     * record marks beyond the keeping itself burn gold. The
     * reading is the Sphere room's own (embersFor, folded
     * into the model); where that reading is not to be had,
     * the model's counted days stand in its place, with the
     * inhabitant's strong marks for the gold. ---- */
    const emberDays = model.room ? model.room.embers.days : (model.path.stoneDays || []);
    const emberGold = new Set(model.room ? model.room.embers.gilded
      : (model.path.markedDays || [])
        .filter(m => (m.kinds || []).some(k => k !== "kept"))
        .map(m => m.pd));
    if (emberDays.length) {
      const emberGeo = new THREE.SphereGeometry(0.09, 8, 6);
      const embers = new THREE.InstancedMesh(emberGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff }), emberDays.length);
      const m4 = new THREE.Matrix4();
      const emberGoldColor = new THREE.Color(0xffd700);
      const emberPlainColor = new THREE.Color(0xff8a4a);
      emberDays.forEach((d, i) => {
        const p = stationPos((d / 364) * Math.PI * 2, PLATE_R * 0.8);
        m4.makeTranslation(p.x, 0.27, p.z);
        embers.setMatrixAt(i, m4);
        embers.setColorAt(i, emberGold.has(d) ? emberGoldColor : emberPlainColor);
      });
      if (embers.instanceColor) embers.instanceColor.needsUpdate = true;
      pickable(embers, model.lines.embers || model.lines.path);
      homeGroup.add(embers);
    }

    /* Today's gold thread: a thin line of gold light from the
     * fire out to today's place at the rim — standing only in
     * the year being lived, by the room's own rule. */
    if (model.room && model.room.thread) {
      const th = model.room.thread;
      const from = stationPos(th.angle, PLATE_R * 0.7);
      const to = stationPos(th.angle, FLOOR_R - 0.4);
      const threadGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(from.x, 0.24, from.z),
        new THREE.Vector3(to.x, 0.04, to.z)
      ]);
      const thread = new THREE.Line(threadGeo,
        new THREE.LineBasicMaterial({ color: 0xffd700 }));
      pickable(thread, `Today's gold thread — from the fire out to today's place at the rim, Pattern Day ${th.patternDay}.`);
      scene.add(thread);
    }

    /* The honour flames: one small flame at the plate's rim
     * for each honour the record holds. */
    if (model.room && model.room.honours.length) {
      const flames = new THREE.Group();
      const shown = Math.min(model.room.honours.length, 12);
      for (let i = 0; i < shown; i++) {
        const a = (i / shown) * Math.PI * 2 + 0.26;
        const f = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7),
          new THREE.MeshBasicMaterial({ color: 0xffca7a }));
        const p = stationPos(a, PLATE_R - 0.18);
        f.position.set(p.x, 0.42, p.z);
        flames.add(f);
      }
      pickable(flames, `The honour flames — ${model.room.honours.length} honour${model.room.honours.length === 1 ? "" : "s"} burn at the plate's rim, one for each the record holds. The log desk names them.`);
      homeGroup.add(flames);
    }

    /* The rising embers: a handful above the flame, grown
     * from the keeper's own seed by the room's own growing
     * (risingEmbersFor) — the same embers on every load. The
     * tick climbs them; a still room holds them at their
     * standing heights. */
    if (model.room && model.room.rising.length) {
      const pts = [];
      for (const m of model.room.rising) {
        risingBase.push(m);
        const p = stationPos(m.angle, 0.3 + m.radius * 8);
        pts.push(p.x, 0.6 + m.phase * 1.9, p.z);
      }
      const risingGeo = new THREE.BufferGeometry();
      risingGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      risingPts = new THREE.Points(risingGeo, new THREE.PointsMaterial({
        color: 0xffca7a, size: 0.12, transparent: true, opacity: 0.85
      }));
      homeGroup.add(risingPts);
    }

    /* ---- the shelves station: the keepsake shelf, standing
     * on the floor at its post, facing the fire ---- */
    const shelf = new THREE.Group();
    const shelfAt = stationPos(1.55, STATION_R - 0.3);
    shelf.position.set(shelfAt.x, 0, shelfAt.z);
    shelf.rotation.y = -1.55;
    for (const px of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), darkWood);
      post.position.set(px, 0.62, 0);
      shelf.add(post);
    }
    for (const py of [0.55, 1.05]) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 0.5), wood);
      plank.position.y = py;
      shelf.add(plank);
    }
    const KIND_SHAPES = {
      "tone-fragment": () => new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x7ae0d4 })),
      "tone-kept": () => new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: 0x7ae0d4 })),
      word: () => new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.05), lam(0xf2ead2)),
      "pressed-leaf": () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), lam(0x69a84f)); m.scale.set(1, 0.3, 1.4); return m; },
      "smooth-stone": () => new THREE.Mesh(new THREE.DodecahedronGeometry(0.15), lam(0x8d9299)),
      "day-marker": () => new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, 0.06), stoneMat)
    };
    model.keepsakes.slice(0, World.SHELF_CAP).forEach((k, i) => {
      const make = KIND_SHAPES[k.kind] || (() => new THREE.Mesh(new THREE.IcosahedronGeometry(0.14), lam(0xd8a03c)));
      const obj = make();
      const row = i < 6 ? 0 : 1;
      obj.position.set(-0.8 + (i % 6) * 0.32, (row === 0 ? 0.55 : 1.05) + 0.2, 0);
      pickable(obj, `${k.title} — ${k.summary}`);
      if (k.id) fetchTargets.set(`keepsake:${k.id}`, obj);
      shelf.add(obj);
    });
    pickable(shelf, model.lines.shelf);
    scene.add(shelf);

    /* ---- the planters: the garden ring, standing in a row
     * of planters along the room's rim at their station ----
     * The thirteen beds stand in planters under the room's
     * light — the garden's own fold, unchanged: a bed grows
     * only what its planting records say, and a bare planter
     * is bare soil, honestly. */
    const gardenGroup = new THREE.Group();
    const swayers = [];
    const soilMat = lam(0x5a4230);
    const stemMat = lam(0x4d7d3c);
    const STAGE_GROWTH = { Seed: 0.22, Sprout: 0.4, Leafing: 0.65, Flowering: 0.85, Ready: 1.0 };
    model.garden.beds.forEach((bed, i) => {
      const bedGroup = new THREE.Group();
      const bedAngle = 3.85 + (i - 6) * 0.088;
      const bedAt = stationPos(bedAngle, PLANTER_R);
      bedGroup.position.set(bedAt.x, 0, bedAt.z);
      bedGroup.rotation.y = -bedAngle;
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 10), soilMat);
      soil.position.y = 0.15;
      bedGroup.add(soil);
      bed.plantings.slice(0, 3).forEach((p, j) => {
        const plant = new THREE.Group();
        plant.scale.setScalar(0.55);
        const off = (j - (Math.min(bed.plantings.length, 3) - 1) / 2) * 0.42;
        plant.position.set(off * 0.55, 0.28, (j % 2 ? -0.1 : 0.1));
        const g = STAGE_GROWTH[p.stageName] || 0.3;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.7 * g + 0.15, 5), stemMat);
        stem.position.y = (0.7 * g + 0.15) / 2;
        plant.add(stem);
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 * g + 0.08, 0),
          lam(p.goneToSeed ? 0x9a8a5e : 0x5f9c46));
        crown.position.y = 0.7 * g + 0.3;
        plant.add(crown);
        if (p.stageName === "Flowering" || p.stageName === "Ready") {
          const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6),
            new THREE.MeshBasicMaterial({ color: 0xf2b8d0 }));
          bloom.position.y = crown.position.y + 0.18;
          plant.add(bloom);
        }
        swayers.push({ obj: plant, phase: hash01(`bed-${bed.moon}-${j}`) * 6.28 });
        bedGroup.add(plant);
      });
      const line = bed.plantings.length
        ? `${bed.name} — ` + bed.plantings.map(p =>
            `${p.cropName}, ${p.stageName.toLowerCase()}, witnessed ${p.witnessedDays} ${p.witnessedDays === 1 ? "day" : "days"}` +
            (p.harvested ? ", harvested" : p.goneToSeed ? ", gone to seed" : "")).join("; ") + "."
        : `${bed.name} — bare soil. This bed opens in its Moon.`;
      pickable(bedGroup, line);
      gardenGroup.add(bedGroup);
    });
    pickable(gardenGroup, model.lines.garden);
    scene.add(gardenGroup);

    /* the harvest basket by the planters */
    if (model.garden.keepsakeCount > 0) {
      const basket = new THREE.Group();
      const basketAt = stationPos(4.55, STATION_R + 0.3);
      basket.position.set(basketAt.x, 0, basketAt.z);
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.34, 9, 1, true), darkWood);
      tub.position.y = 0.17;
      basket.add(tub);
      const produceCols = [0xd86a3c, 0xc94f4f, 0x7fae4c, 0xe0b84f];
      for (let i = 0; i < Math.min(model.garden.keepsakeCount, World.BASKET_CAP); i++) {
        const item = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), lam(produceCols[i % produceCols.length]));
        const a = (i / Math.max(1, Math.min(model.garden.keepsakeCount, World.BASKET_CAP))) * Math.PI * 2;
        item.position.set(Math.cos(a) * 0.2, 0.36, Math.sin(a) * 0.2);
        basket.add(item);
      }
      pickable(basket, `The harvest basket: ${model.garden.keepsakeCount} harvest${model.garden.keepsakeCount === 1 ? "" : "s"} kept in the Pattern Garden, resting by the planters.`);
      scene.add(basket);
    }

    /* ---- the years' line: the room's post at its station,
     * with a flag for every chapter of the road found ---- */
    const marker = new THREE.Group();
    const markerAt = stationPos(3.55, STATION_R);
    marker.position.set(markerAt.x, 0, markerAt.z);
    marker.rotation.y = -3.55;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.9, 7), darkWood);
    post.position.y = 0.95;
    marker.add(post);
    const yearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd700 }));
    yearKnob.position.y = 1.98;
    marker.add(yearKnob);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.06), wood);
    board.position.set(0.4, 1.62, 0);
    board.rotation.y = 0.4;
    marker.add(board);
    const found = Math.min(model.story.foundCount, 24);
    if (found > 0) {
      const flagGeo = new THREE.ConeGeometry(0.1, 0.42, 4);
      const flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshBasicMaterial({ color: 0xe0b84f }), found);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < found; i++) {
        m4.makeTranslation(-0.8 + (i % 8) * 0.24, 0.5 + Math.floor(i / 8) * 0.1, 0.55 + Math.floor(i / 8) * 0.3);
        flags.setMatrixAt(i, m4);
      }
      marker.add(flags);
    }
    pickable(marker, model.lines.story);
    scene.add(marker);

    /* ---- the lectern and the log desk ----
     * The lectern holds the record's cards — the First Card
     * first, its face turned to the room, the rest at its
     * back — and the log desk keeps the room's log, in plain
     * words. The counts are the room reading's own. */
    {
      const lectern = new THREE.Group();
      const lecternAt = stationPos(2.25, STATION_R);
      lectern.position.set(lecternAt.x, 0, lecternAt.z);
      lectern.rotation.y = -2.25;
      const lecternStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), darkWood);
      lecternStand.position.y = 0.52;
      lectern.add(lecternStand);
      const lecternDesk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.9), wood);
      lecternDesk.position.y = 1.08;
      lecternDesk.rotation.x = -0.5;
      lectern.add(lecternDesk);
      const roomCards = model.room ? model.room.cards.length : 0;
      if (roomCards > 1) {
        const backCard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.74, 0.03),
          new THREE.MeshBasicMaterial({ color: 0xd9b77c }));
        backCard.position.set(-0.14, 1.32, 0.1);
        backCard.rotation.x = -0.5;
        lectern.add(backCard);
      }
      if (roomCards >= 1) {
        const faceCard = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.74, 0.03),
          new THREE.MeshBasicMaterial({ color: 0xe8cf9a }));
        faceCard.position.set(0.08, 1.34, 0.14);
        faceCard.rotation.x = -0.5;
        lectern.add(faceCard);
      }
      pickable(lectern, roomCards
        ? `The lectern: ${roomCards} card${roomCards === 1 ? "" : "s"} rest here, the First Card first — the album's own order, read from the record.`
        : "The lectern: the album's place. Cards are earned by living; when the First Card comes, it rests here first.");
      scene.add(lectern);
      const logDesk = new THREE.Group();
      const logAt = stationPos(2.95, STATION_R);
      logDesk.position.set(logAt.x, 0, logAt.z);
      logDesk.rotation.y = -2.95;
      const logStand = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.16), darkWood);
      logStand.position.y = 0.47;
      logDesk.add(logStand);
      for (const s of [-1, 1]) {
        const page = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.62),
          lam(0xd8c9a3));
        page.position.set(s * 0.22, 1.0, 0);
        page.rotation.z = s * -0.18;
        logDesk.add(page);
      }
      pickable(logDesk, model.lines.log
        ? `The log desk — the room's log: ${model.lines.log}`
        : "The log desk: the room's log is kept here, in plain words — and in the list below.");
      scene.add(logDesk);
      /* the practice stone: a flat stone at its post; its
       * ring stands lit on the days today's practice stands */
      const stoneGroup = new THREE.Group();
      const stoneAt = stationPos(0.55, STATION_R);
      stoneGroup.position.set(stoneAt.x, 0, stoneAt.z);
      const stoneDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.14, 14), stoneMat);
      stoneDisc.position.y = 0.07;
      stoneGroup.add(stoneDisc);
      const stoneRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 24),
        new THREE.MeshBasicMaterial({
          color: model.room && model.room.practiceToday ? 0xffd700 : 0x8a7a52
        }));
      stoneRing.rotation.x = Math.PI / 2;
      stoneRing.position.y = 0.15;
      stoneGroup.add(stoneRing);
      pickable(stoneGroup, model.room && model.room.practiceToday
        ? "The practice stone: today's practice stands — the stone's ring is lit."
        : "The practice stone: a flat stone for the day's practice. Its ring lights on the days practice stands.");
      scene.add(stoneGroup);
    }

    /* ---- the story corner, standing at the lectern's side
     * (slice 4) ----
     * One standing token for each episode watched through, on
     * the token shelf at the lectern's side. The
     * tokens are the watch records' own, folded by the
     * activities module — a token stands here only because an
     * episode was watched through, and each names its episode,
     * its land and the day it came home when touched. */
    const cornerTokens = model.storyCorner.tokens.slice(0, 17);
    if (cornerTokens.length) {
      const corner = new THREE.Group();
      const cornerAt = stationPos(1.95, STATION_R);
      corner.position.set(cornerAt.x, 0, cornerAt.z);
      corner.rotation.y = -1.95;
      const tokenShelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.5), wood);
      tokenShelf.position.set(0, 0.78, 0);
      corner.add(tokenShelf);
      const tokenShelfTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.5), wood);
      tokenShelfTop.position.set(0, 1.62, 0);
      corner.add(tokenShelfTop);
      cornerTokens.forEach((t, i) => {
        const row = i < 9 ? 0 : 1;
        const bx = -1.45 + (i % 9) * 0.36;
        const bz = 0;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 8), stoneMat);
        base.position.set(bx, (row === 0 ? 0.82 : 1.66) + 0.03, bz);
        corner.add(base);
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.28, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hash01(`token-${t.episodeId || i}`), 0.55, 0.55) })
        );
        disc.position.set(bx, (row === 0 ? 0.82 : 1.66) + 0.2, bz);
        pickable(disc, `${t.line} — watched through on ${t.watchedOn}. Its token stands here.` +
          (t.skill ? ` The skill it teaches, ${t.skill.name}, is marked met.` : ""));
        if (t.episodeId) fetchTargets.set(`token:${t.episodeId}`, disc);
        corner.add(disc);
      });
      pickable(corner, model.lines.storyCorner);
      scene.add(corner);
    }

    /* ---- the doors: the site's real pages, standing around
     * the rim ----
     * Door frames set into the cage at their own places on the
     * round, the Exit door at the room's first post among
     * them. Each names its page; the words below carry the
     * working links, and the Spark walks the keeper to a door
     * when one is chosen there. A door here opens nothing
     * fake — the page is the room beyond it. */
    const doorPositions = {};
    {
      const doorAt = [
        ["exit", 0], ["sphere", 0.62], ["today", 1.12], ["garden", 4.35],
        ["story", 4.95], ["shop", 5.5], ["library", 6.0]
      ];
      for (const [key, a] of doorAt) {
        const door = new THREE.Group();
        const at = stationPos(a, FLOOR_R - 0.35);
        door.position.set(at.x, 0, at.z);
        door.rotation.y = -a;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.3, 0.1), darkWood);
        frame.position.y = 1.15;
        door.add(frame);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.02, 0.06),
          new THREE.MeshBasicMaterial({ color: 0x2c2118 }));
        panel.position.set(0, 1.08, 0.04);
        door.add(panel);
        const glow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.05),
          new THREE.MeshBasicMaterial({ color: 0xffca7a }));
        glow.position.set(0, 1.86, 0.08);
        door.add(glow);
        const info = (model.doors || []).find(d => d.key === key);
        if (info) pickable(door, `${info.label} — ${info.line} The working door stands in the words below; ask there, and the Spark walks you to it.`);
        else if (key === "exit") pickable(door, "The way out — back to this page itself. Every other door in this room is one of the site's real pages, listed below, and each one works.");
        const inner = stationPos(a, FLOOR_R - 1.6);
        doorPositions[key] = { x: inner.x, z: inner.z };
        scene.add(door);
      }
    }

    /* ---- the day desk: where sticker and expression goods
     * would hang, and where guest hums rest at their plate ---- */
    {
      const board = new THREE.Group();
      const boardAt = stationPos(-1.15, STATION_R);
      board.position.set(boardAt.x, 1.5, boardAt.z);
      board.rotation.y = 1.15;
      const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.3, 0.06), darkWood);
      board.add(boardMesh);
      (model.guestHums || []).slice(0, 4).forEach((h, i) => {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10),
          new THREE.MeshBasicMaterial({ color: 0x7ae0d4 }));
        plate.rotation.x = Math.PI / 2;
        plate.position.set(-0.8 + i * 0.5, 0.25, 0.06);
        pickable(plate, `A guest hum — left as a greeting by ${h.from}. Its plate stands in the words below, where the Spark can sound it.`);
        board.add(plate);
      });
      pickable(board, model.lines.guestHums || "The day desk — guest hums and small bright things rest here.");
      scene.add(board);
    }

    /* ---- the crew and the cast, standing at their posts ----
     * The keeper's own crew stand at the stations the room
     * reading assigns them — the mate by name, in the mate's
     * own colours; the rest of the crew keep to the words
     * below until the record names them. The standing cast
     * keep their posts as the Sphere room keeps them, each
     * with its one line. Nothing here is invented: a figure
     * stands only where the reading puts one. */
    if (model.room) {
      const POST_ANGLE = {
        fire: -0.7, lectern: 2.25, "log-desk": 2.95, shelves: 1.55,
        planters: 3.85, practice: 0.55, porthole: -0.35, "day-desk": -1.15,
        years: 3.55, exit: 0
      };
      const KIND_COLORS = {
        fire: 0xe8762c, water: 0x3f8fd2, shadow: 0x8a7fd2,
        air: 0x9fb4ff, earth: 0x7fae4c, light: 0xffd98f
      };
      const makeOrb = (colorHex, r) => {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12),
          lam(colorHex, { emissive: colorHex, emissiveIntensity: 0.35 }));
        body.position.y = r + 0.25;
        g.add(body);
        const halo = new THREE.Mesh(new THREE.SphereGeometry(r * 1.7, 12, 10),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.16 }));
        halo.position.y = r + 0.25;
        g.add(halo);
        return g;
      };
      for (const c of model.room.crew) {
        if (!c.name || c.hue == null) continue;
        if (c.station === "keeper-round") continue;
        const a = POST_ANGLE[c.station] != null ? POST_ANGLE[c.station] : 2.25;
        const rr = c.station === "fire" ? 3.3 : STATION_R - 0.7;
        const at = stationPos(a, rr);
        const orb = makeOrb(c.hue, 0.34);
        orb.position.set(at.x, 0, at.z);
        pickable(orb, c.line);
        scene.add(orb);
      }
      for (const m of model.room.cast) {
        const a = POST_ANGLE[m.post];
        if (a == null) continue;
        const rr = m.post === "fire" ? 3.3 : STATION_R - 0.7;
        const at = stationPos(a, rr);
        const orb = makeOrb(KIND_COLORS[m.kind] || 0xd8c9a3, 0.3);
        orb.position.set(at.x, 0, at.z);
        pickable(orb, m.line);
        scene.add(orb);
      }
    }

    /* ---- the Spark itself ---- */
    let sparkGroup = null;
    let carriedLightMesh = null;
    let carryingNow = false;
    const sparkPos = new THREE.Vector3(1.5, 0, 3);
    if (model.spark) {
      const pal = model.spark.palette || { body: "#e8a34c", glow: "#ffd98f", accent: "#d86a3c" };
      sparkGroup = new THREE.Group();
      const bodyColor = new THREE.Color(World.colorHexFor(pal.body, 0xe8a34c));
      let bodyGeo;
      switch (model.spark.form) {
        case "shard": bodyGeo = new THREE.OctahedronGeometry(0.42); break;
        case "comet": bodyGeo = new THREE.SphereGeometry(0.4, 14, 12); break;
        case "sprout": bodyGeo = new THREE.SphereGeometry(0.38, 14, 12); break;
        case "wave": bodyGeo = new THREE.SphereGeometry(0.42, 14, 12); break;
        case "moth": bodyGeo = new THREE.SphereGeometry(0.36, 14, 12); break;
        default: bodyGeo = new THREE.SphereGeometry(0.4, 14, 12);
      }
      const body = new THREE.Mesh(bodyGeo, lam(bodyColor.getHex(), {
        emissive: bodyColor.clone().multiplyScalar(0.38).getHex()
      }));
      if (model.spark.form === "comet") body.scale.set(1, 0.85, 1.35);
      if (model.spark.form === "wave") body.scale.set(1.15, 0.72, 1);
      if (model.spark.form === "shard") body.scale.set(0.8, 1.25, 0.8);
      body.position.y = 0.55;
      sparkGroup.add(body);
      if (model.spark.form === "sprout") {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 5), lam(0x5f9c46));
        leaf.position.set(0.08, 1.05, 0);
        leaf.rotation.z = -0.4;
        sparkGroup.add(leaf);
      }
      if (model.spark.form === "moth") {
        const wingMat = lam(World.colorHexFor(pal.accent, 0xd86a3c), { transparent: true, opacity: 0.75, side: THREE.DoubleSide });
        for (const s of [-1, 1]) {
          const wing = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), wingMat);
          wing.position.set(s * 0.36, 0.66, -0.05);
          wing.rotation.y = s * 0.7;
          sparkGroup.add(wing);
        }
      }
      if (model.spark.form === "comet") {
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 8),
          new THREE.MeshBasicMaterial({ color: World.colorHexFor(pal.glow, 0xffd98f), transparent: true, opacity: 0.55 }));
        tail.position.set(0, 0.55, -0.65);
        tail.rotation.x = Math.PI / 2 + 0.35;
        sparkGroup.add(tail);
      }
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6),
        new THREE.MeshBasicMaterial({ color: World.colorHexFor(pal.accent, 0xd86a3c) }));
      crest.position.y = 1.02;
      sparkGroup.add(crest);
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eyeW.position.set(0, 0.62, 0.33);
      sparkGroup.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1a1410 }));
      pupil.position.set(0, 0.62, 0.45);
      sparkGroup.add(pupil);
      /* its glow: a soft radial sprite in its own glow colour */
      const cnv = document.createElement("canvas");
      cnv.width = cnv.height = 128;
      const ctx = cnv.getContext("2d");
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      const glowCss = pal.glow;
      grad.addColorStop(0, glowCss);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cnv), transparent: true, opacity: 0.55, depthWrite: false
      }));
      sprite.scale.set(2.4, 2.4, 1);
      sprite.position.y = 0.55;
      sparkGroup.add(sprite);
      const light = new THREE.PointLight(World.colorHexFor(pal.glow, 0xffd98f), 0.85, 6.5);
      light.position.y = 0.7;
      sparkGroup.add(light);
      /* Slice 5: the carried keepsake's light — a small steady
       * light riding above the Spark while a carry stands open
       * in the record, the same place the fetch's carried light
       * rides. It stands from the model's own carrying, and the
       * boot's refresh turns it as the record turns. */
      carriedLightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd98f })
      );
      carriedLightMesh.position.set(0, 1.35, 0);
      carriedLightMesh.visible = Boolean(model.journey && model.journey.carrying);
      carryingNow = carriedLightMesh.visible;
      sparkGroup.add(carriedLightMesh);
      /* Its flame wrap, alive in the room: the core's own recipe,
       * carried in the model — a ring of licks behind the body,
       * in its glow and accent, breathing at its own pace. */
      if (model.spark.wrap && model.spark.wrap.licks.length) {
        const wrapGroup = new THREE.Group();
        wrapGroup.name = "flame-wrap";
        const glowMat = new THREE.MeshBasicMaterial({ color: World.colorHexFor(pal.glow, 0xffd98f), transparent: true, opacity: model.spark.wrap.opacity });
        const accentMat = new THREE.MeshBasicMaterial({ color: World.colorHexFor(pal.accent, 0xd86a3c), transparent: true, opacity: model.spark.wrap.opacity });
        for (const lick of model.spark.wrap.licks) {
          const h = Math.max(0.08, lick.height * 0.02);
          const lickMesh = new THREE.Mesh(new THREE.ConeGeometry(Math.max(0.03, lick.width * 0.014), h, 5),
            lick.color === "accent" ? accentMat : glowMat);
          lickMesh.position.set(Math.sin(lick.angle) * 0.52, 0.55 + Math.cos(lick.angle) * 0.52, -0.18);
          lickMesh.rotation.z = -lick.angle * 0.35;
          wrapGroup.add(lickMesh);
        }
        sparkGroup.add(wrapGroup);
      }
      const scale = (model.spark.size || 1) * (0.85 + model.spark.stageIndex * 0.22);
      sparkGroup.scale.setScalar(scale);
      sparkGroup.position.copy(sparkPos);
      pickable(sparkGroup, model.lines.spark);
      sparkGroup.userData.isSpark = true;
      scene.add(sparkGroup);
    }

    /* ---- goods in the room ----
     * A good's mesh is grown from its category's slot, never from
     * a picture of the good: worn rides the Spark, carried rides
     * beside it, a trail streams in its wake, a sound good rests
     * on the hearth's sound shelf, a furnishing stands in the
     * room, a theme washes the walls. A purchased good carries a
     * small brass tag in the scene, the way its record carries
     * the word. Previews wear a pale ring at their base and are
     * named previews when touched. */
    const kindColorHex = model.spark && model.spark.palette
      ? World.colorHexFor(model.spark.palette.accent, 0xd8a03c) : 0xd8a03c;
    function brassTag(parent) {
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xc9a24b }));
      tag.position.set(0.2, 0.12, 0.14);
      parent.add(tag);
    }
    /* The living home pieces (worth pass, Dec 1, 2026): the four
     * Heirloom furnishings whose copy describes a behaviour get
     * their own shapes here — a hammock with a cloth that sways,
     * a stone ring with a flame of its own, an arched bridge with
     * a rail bell, a pergola with a shade and a vine. The tick
     * animates them from the pure half's decisions (SparkHomeWorld
     * .hearthRingFlame / .hammockRestAt / .hammockSway /
     * .pergolaState / .crossingAt); the shapes only carry the
     * named parts those decisions move. */
    function buildLivingPiece(g, good) {
      g.userData.livingId = good.id;
      if (good.id === "the-resting-hammock") {
        for (const px of [-0.95, 0.95]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.1, 7), darkWood);
          post.position.set(px, 0.55, 0);
          g.add(post);
        }
        const cloth = new THREE.Group();
        cloth.name = "hammock-cloth";
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.05, 0.62), lam(0x3f7d8c));
        bed.position.y = 0.52;
        cloth.add(bed);
        for (const ex of [-0.82, 0.82]) {
          const end = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.62), lam(0x3f7d8c));
          end.position.set(ex, 0.6, 0);
          end.rotation.z = ex < 0 ? 0.5 : -0.5;
          cloth.add(end);
        }
        g.add(cloth);
      } else if (good.id === "the-hearth-ring") {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          const stone = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 6), stoneMat);
          stone.position.set(Math.cos(a) * 0.55, 0.06, Math.sin(a) * 0.55);
          g.add(stone);
        }
        const flame = new THREE.Group();
        flame.name = "ring-flame";
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.52, 8),
          new THREE.MeshBasicMaterial({ color: 0xffb45e }));
        cone.name = "ring-flame-cone";
        cone.position.y = 0.3;
        flame.add(cone);
        const glow = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xffca7a, transparent: true, opacity: 0.25 }));
        glow.name = "ring-flame-glow";
        glow.position.y = 0.28;
        flame.add(glow);
        g.add(flame);
      } else if (good.id === "the-stepping-bridge") {
        for (let i = 0; i < 5; i++) {
          const fx = -0.8 + i * 0.4;
          const fy = 0.16 + Math.cos((i - 2) / 2 * Math.PI / 2) * 0.14;
          const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.7), wood);
          plank.position.set(fx, fy, 0);
          plank.rotation.z = Math.sin((i - 2) / 2 * Math.PI / 2) * -0.35;
          g.add(plank);
        }
        for (const rz of [-0.36, 0.36]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.05), darkWood);
          rail.position.set(0, 0.62, rz);
          g.add(rail);
          for (const px of [-0.8, 0.8]) {
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), darkWood);
            post.position.set(px, 0.38, rz);
            g.add(post);
          }
        }
        const bell = new THREE.Group();
        bell.name = "bridge-bell";
        const bellCone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.15, 8),
          new THREE.MeshBasicMaterial({ color: 0xc9a24b }));
        bellCone.position.y = -0.08;
        bell.add(bellCone);
        bell.position.set(0, 0.62, 0.36);
        g.add(bell);
      } else if (good.id === "the-vine-pergola") {
        for (const px of [-1.1, 1.1]) for (const pz of [-0.8, 0.8]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 7), darkWood);
          post.position.set(px, 1.0, pz);
          g.add(post);
        }
        for (const pz of [-0.8, 0.8]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.07, 0.09), wood);
          beam.position.set(0, 2.0, pz);
          g.add(beam);
        }
        for (const px of [-0.7, 0, 0.7]) {
          const cross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 1.8), wood);
          cross.position.set(px, 2.06, 0);
          g.add(cross);
        }
        const vineMat = lam(0x3f7d3a);
        for (let i = 0; i < 14; i++) {
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), vineMat);
          leaf.position.set(-1.05 + (i % 7) * 0.35, 2.1, i < 7 ? -0.8 : 0.8);
          g.add(leaf);
        }
        const shade = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.7),
          new THREE.MeshBasicMaterial({ color: 0x060a06, transparent: true, opacity: 0.25, depthWrite: false }));
        shade.name = "pergola-shade";
        shade.rotation.x = -Math.PI / 2;
        shade.position.y = 0.02;
        g.add(shade);
        const blossom = new THREE.Group();
        blossom.name = "pergola-blossom";
        const blossomMat = new THREE.MeshBasicMaterial({ color: kindColorHex });
        for (let i = 0; i < 10; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), blossomMat);
          b.position.set(-1.0 + (i % 5) * 0.5, 2.02, i < 5 ? -0.8 : 0.8);
          blossom.add(b);
        }
        blossom.visible = false;
        g.add(blossom);
      }
    }
    function makeGoodMesh(good) {
      const g = new THREE.Group();
      const mat = lam(kindColorHex);
      if (good.placement === "worn") {
        const isCirclet = /circlet/i.test(good.name);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(isCirclet ? 0.3 : 0.45, isCirclet ? 0.035 : 0.085, 8, 22), mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = isCirclet ? 1.06 : 0.34;
        g.add(ring);
      } else if (good.placement === "carried") {
        if (/lantern/i.test(good.name)) {
          const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 8),
            new THREE.MeshBasicMaterial({ color: 0xffca7a }));
          lampGlass.position.set(0.58, 0.34, 0.28);
          g.add(lampGlass);
          const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.1, 8), darkWood);
          lampCap.position.set(0.58, 0.52, 0.28);
          g.add(lampCap);
        } else {
          const pack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.36, 0.18), mat);
          pack.position.set(0.55, 0.32, 0.15);
          g.add(pack);
        }
      } else if (good.placement === "trail") {
        for (let i = 0; i < 9; i++) {
          const mote = new THREE.Mesh(new THREE.SphereGeometry(0.055 - i * 0.003, 6, 6),
            new THREE.MeshBasicMaterial({ color: kindColorHex, transparent: true, opacity: 0.75 - i * 0.06 }));
          mote.position.set(Math.sin(i * 1.3) * 0.09, 0.42 + Math.sin(i * 0.9) * 0.05, -0.55 - i * 0.17);
          g.add(mote);
        }
      } else if (good.placement === "sound-shelf") {
        const bell = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 10),
          new THREE.MeshBasicMaterial({ color: 0xc9a24b }));
        bell.position.y = 0.12;
        g.add(bell);
        const bellBall = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0x8a6a2f }));
        bellBall.position.y = 0.0;
        g.add(bellBall);
      } else if (good.placement === "room" && World.isLivingHomeGood(good.id)) {
        buildLivingPiece(g, good);
      } else if (good.placement === "room") {
        if (/lamp/i.test(good.name)) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 8), darkWood);
          pole.position.y = 0.75;
          g.add(pole);
          const lampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xffca7a }));
          lampGlow.position.y = 1.6;
          g.add(lampGlow);
        } else if (/fountain/i.test(good.name)) {
          const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.4, 12), stoneMat);
          basin.position.y = 0.2;
          g.add(basin);
          const water = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 12),
            new THREE.MeshBasicMaterial({ color: 0x7ae0d4 }));
          water.position.y = 0.42;
          g.add(water);
        } else {
          const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 0.45), wood);
          seat.position.y = 0.48;
          g.add(seat);
          for (const lx of [-0.62, 0.62]) {
            const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.48, 0.4), darkWood);
            leg.position.set(lx, 0.24, 0);
            g.add(leg);
          }
        }
      } else if (good.placement === "shelf") {
        const obj = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13), mat);
        obj.position.y = 0.1;
        g.add(obj);
      } else if (good.placement === "notice-board") {
        for (let i = 0; i < 3; i++) {
          const sq = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.03),
            new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL((hash01(`good-${good.id}-${i}`) + i * 0.2) % 1, 0.6, 0.6) }));
          sq.position.set(-0.25 + i * 0.25, -0.3, 0.05);
          g.add(sq);
        }
      }
      if (good.purchased) brassTag(g);
      pickable(g, `${good.name} — ${good.slot}. ` +
        (good.status === "preview" ? "Visiting from the stall: shown, not bought. The till is dark."
          : good.purchased ? "Purchased — the brass tag stands on it, here and in its record."
          : "Earned — it carries no tag."));
      return g;
    }
    function placeGood(mesh, good, slotIndex) {
      if (!mesh) return;
      if (good.placement === "worn" || good.placement === "carried" || good.placement === "trail") {
        if (sparkGroup) sparkGroup.add(mesh);
        return;
      }
      if (good.placement === "sound-shelf") {
        const at = stationPos(2.62 + slotIndex * 0.07, STATION_R - 0.5);
        mesh.position.set(at.x, 1.0, at.z);
        scene.add(mesh);
        return;
      }
      if (good.placement === "room") {
        const spots = [[5.7, 0, -1.6], [-5.9, 0, 2.6], [4.9, 0, 3.2], [-4.4, 0, -4.9]];
        const [gx, , gz] = spots[slotIndex % spots.length];
        mesh.position.set(gx, 0, gz);
        mesh.rotation.y = Math.atan2(-gx, -gz);
        scene.add(mesh);
        return;
      }
      if (good.placement === "shelf") {
        mesh.position.set(-0.8 + (slotIndex % 6) * 0.32, 1.32, 0);
        shelf.add(mesh);
        return;
      }
      if (good.placement === "notice-board") {
        const at = stationPos(-1.15 + ((slotIndex % 3) - 1) * 0.05, STATION_R);
        mesh.position.set(at.x, 1.5, at.z);
        scene.add(mesh);
        return;
      }
      scene.add(mesh);
    }
    function applyTheme(goodId) {
      const id = String(goodId || "");
      if (/moon|night|star/i.test(id)) { roomMats.wall.color.setHex(0x2e3a55); roomMats.floor.color.setHex(0x3c4658); }
      else if (/garden|leaf|spring|season/i.test(id)) { roomMats.wall.color.setHex(0x39503a); roomMats.floor.color.setHex(0x5a4632); }
      else { roomMats.wall.color.setHex(0x5a3a24); roomMats.floor.color.setHex(0x74553a); }
    }
    let roomSlot = 0;
    let soundSlot = 0;
    let shelfSlot = 0;
    /* The living pieces among the owned goods, by id — the tick
     * animates these from the pure half's decisions. Only owned
     * pieces register: a preview shows the shape, and the Spark
     * is never rested, rung for, or answered by a visitor. */
    const livingPieces = {};
    for (const good of (model.goods && model.goods.owned) || []) {
      if (good.placement === "room-theme") { applyTheme(good.id); continue; }
      const mesh = makeGoodMesh(good);
      const idx = good.placement === "room" ? roomSlot++
        : good.placement === "sound-shelf" ? soundSlot++
        : good.placement === "shelf" ? shelfSlot++ : 0;
      placeGood(mesh, good, idx);
      if (mesh.userData.livingId) livingPieces[good.id] = mesh;
    }
    /* Previews: one at a time, in place, and gone on a second
     * asking. A preview writes nothing and buys nothing. */
    let previewMesh = null;
    let previewThemeBefore = null;
    let previewCurrent = null;
    function clearPreview() {
      if (previewMesh) { previewMesh.removeFromParent(); previewMesh = null; }
      if (previewThemeBefore) {
        roomMats.wall.color.setHex(previewThemeBefore.wall);
        roomMats.floor.color.setHex(previewThemeBefore.floor);
        previewThemeBefore = null;
      }
      previewCurrent = null;
    }
    function previewGood(good) {
      if (!good) return null;
      if (previewCurrent && previewCurrent.id === good.id) {
        clearPreview();
        return `${good.name} — the preview steps back out of the room. Nothing was bought, and nothing was written.`;
      }
      clearPreview();
      previewCurrent = good;
      if (good.placement === "room-theme") {
        previewThemeBefore = { wall: roomMats.wall.color.getHex(), floor: roomMats.floor.color.getHex() };
        applyTheme(good.id);
        return `${good.name} washes over the room — a preview in place. Shown, not bought: the till is dark, and nothing was written.`;
      }
      previewMesh = makeGoodMesh({ ...good, status: "preview", purchased: false });
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 6, 24),
        new THREE.MeshBasicMaterial({ color: 0xf4f1e8, transparent: true, opacity: 0.65 }));
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.02;
      if (good.placement === "room") previewMesh.add(baseRing);
      placeGood(previewMesh, good, 1);
      return `${good.name} stands ${good.slot} — a preview in place. Shown, not bought: the till is dark, and nothing was written.`;
    }

    /* Slice 5, in the room: the wander follows the home's temper
     * — a spare home's Spark keeps a small round near the fire;
     * a settled home's keeps the round of the room; a full
     * home's ranges nearly to the rim. All rounds stay inside
     * the cage. */
    const WANDER_BY_TIER = {
      spare: { cx: -1.1, cz: -1.3, rx: 1.7, rz: 1.3 },
      settled: { cx: 0, cz: 0, rx: 4.4, rz: 4.4 },
      full: { cx: 0, cz: 0, rx: 5.5, rz: 5.5 }
    };
    const wanderSpec = WANDER_BY_TIER[model.fullness ? model.fullness.tier : "settled"] || WANDER_BY_TIER.settled;
    /* Where the Spark rests: on the rug, in the fire's light. */
    const REST_AT = new THREE.Vector3(-2.2, 0, -3.9);
    /* The Stepping Bridge stands on the Spark's own round, so
     * its walks cross it: set it on the wander ellipse, facing
     * along the walk. (Placed here, not in placeGood, because
     * the ellipse is only known once the temper is read.) */
    const bridgeMesh = livingPieces["the-stepping-bridge"];
    if (bridgeMesh) {
      const ba = 2.2;
      bridgeMesh.position.set(
        wanderSpec.cx + Math.cos(ba) * wanderSpec.rx, 0,
        wanderSpec.cz + Math.sin(ba) * wanderSpec.rz);
      bridgeMesh.rotation.y = Math.atan2(
        -(Math.cos(ba) * wanderSpec.rz), -(Math.sin(ba) * wanderSpec.rx));
    }
    const PLAY_AT = new THREE.Vector3(2.1, 0, 1.1);

    /* ---- motes: pollen by day, fireflies by night ---- */
    const MOTES = 28;
    const moteGeo = new THREE.BufferGeometry();
    const moteBase = [];
    {
      const pts = [];
      for (let i = 0; i < MOTES; i++) {
        const x = (hash01(`mote-x-${i}`) - 0.5) * 34;
        const y = 0.4 + hash01(`mote-y-${i}`) * 3.0;
        const z = (hash01(`mote-z-${i}`) - 0.5) * 34;
        moteBase.push([x, y, z]);
        pts.push(x, y, z);
      }
      moteGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    }
    const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
      color: model.sky.phase === "day" || model.sky.phase === "dawn" ? 0xfff6d8 : 0xffca7a,
      size: 0.13, transparent: true, opacity: 0.8
    }));
    scene.add(motes);

    /* ------------------------- camera & touch -------------------------
     * The camera looks to the room's centre — the fire, the
     * globe, the plate — and its swing is fenced wide enough
     * to take in the round of the room, never so wide that
     * the cage swallows the scene. */
    const target = new THREE.Vector3(0, 1.1, 0);
    let azimuth = 0.32;
    let polar = 1.02;
    let radius = 12.5;
    let lastTouch = 0;
    let cameraSway = 0;
    const AZ_MIN = -0.95, AZ_MAX = 0.95, POL_MIN = 0.74, POL_MAX = 1.30;
    function placeCamera() {
      const az = azimuth + cameraSway;
      camera.position.set(
        target.x + radius * Math.sin(polar) * Math.sin(az),
        target.y + radius * Math.cos(polar),
        target.z + radius * Math.sin(polar) * Math.cos(az)
      );
      camera.lookAt(target);
    }
    placeCamera();

    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downAt = null;
    let pulse = null;
    /* The Spark answers its own taps in person: the first tap
     * speaks the day as it stands, later taps answer in its own
     * voice — and it hops, the way a small living thing does. */
    let sparkTaps = 0;
    let sparkHop = null;
    function nextSparkLine() {
      const speech = model.sparkSpeech;
      sparkTaps += 1;
      if (sparkTaps === 1 && speech && speech.dayLine) return speech.dayLine;
      if (speech && speech.reactions.length) {
        return speech.reactions[(sparkTaps - 1) % speech.reactions.length];
      }
      return model.lines.spark;
    }
    const el = renderer.domElement;
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", e => {
      downAt = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() };
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (!downAt) return;
      const dx = e.clientX - downAt.lx;
      const dy = e.clientY - downAt.ly;
      downAt.lx = e.clientX;
      downAt.ly = e.clientY;
      if (Math.abs(e.clientX - downAt.x) + Math.abs(e.clientY - downAt.y) > 7) downAt.moved = true;
      if (!downAt.moved) return;
      azimuth = Math.min(AZ_MAX, Math.max(AZ_MIN, azimuth - dx * 0.0052));
      polar = Math.min(POL_MAX, Math.max(POL_MIN, polar - dy * 0.004));
      lastTouch = performance.now();
      placeCamera();
      if (reducedMotion) renderer.render(scene, camera);
    });
    el.addEventListener("pointerup", e => {
      const wasTap = downAt && !downAt.moved && performance.now() - downAt.t < 450;
      downAt = null;
      lastTouch = performance.now();
      if (!wasTap) return;
      const rect = el.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(pickables, true);
      for (const hit of hits) {
        let node = hit.object;
        while (node && !node.userData.say) node = node.parent;
        if (node) {
          if (node.userData.isSpark) {
            say(nextSparkLine());
            sparkHop = { t0: performance.now() };
          } else {
            say(node.userData.say);
            pulse = { obj: node, t0: performance.now() };
          }
          break;
        }
      }
    });
    el.addEventListener("wheel", e => {
      e.preventDefault();
      radius = Math.min(16, Math.max(8.5, radius + Math.sign(e.deltaY) * 1.2));
      lastTouch = performance.now();
      placeCamera();
      if (reducedMotion) renderer.render(scene, camera);
    }, { passive: false });

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    let disposed = false;
    const io = new IntersectionObserver(entries => {
      visible = entries.some(en => en.isIntersecting);
    }, { threshold: 0.05 });
    io.observe(stageEl);

    new ResizeObserver(() => {
      const w = stageEl.clientWidth || W;
      const h = stageEl.clientHeight || H;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (reducedMotion) renderer.render(scene, camera);
    }).observe(stageEl);

    /* ---- Fetch the Token (slice 4) ----
     * The keeper names a keepsake or a token; the Spark travels
     * the home ground to it, takes it up (a small carried light
     * in its place above the Spark), carries it to the path by
     * the gate, and presents it — the readout names it with its
     * day and its story — then returns it to its place and
     * wanders on. A showing: the fetch writes nothing, moves
     * nothing permanently, and a second naming while one runs
     * is refused. Under reduced motion there is no travel: the
     * Spark names the keepsake from where it stands. */
    let fetchAnim = null;
    const PRESENT_AT = new THREE.Vector3(0.6, 0, 5.6);

    /* ---- the Spark walks the keeper to a door ----
     * A chosen door in the words sends the Spark across the room
     * to that door's frame; when it arrives, the keeper's own
     * click continues to the page. Under reduced motion there is
     * no walk — the caller goes at once. */
    let doorAnim = null;
    function walkToDoor(door, go) {
      if (!sparkGroup || !door || reducedMotion) return false;
      const at = doorPositions[door.key];
      if (!at) return false;
      doorAnim = { to: new THREE.Vector3(at.x, 0, at.z), from: null, endsAt: 0, stepMs: 0, go };
      return true;
    }
    function driveDoor(now) {
      if (!doorAnim.from) {
        doorAnim.from = sparkGroup.position.clone();
        doorAnim.stepMs = 1400;
        doorAnim.endsAt = now + doorAnim.stepMs;
      }
      const k = Math.min(1, Math.max(0, (now - (doorAnim.endsAt - doorAnim.stepMs)) / doorAnim.stepMs));
      sparkGroup.position.lerpVectors(doorAnim.from, doorAnim.to, k);
      sparkGroup.position.y = Math.sin(k * Math.PI) * 0.4;
      const dx = doorAnim.to.x - doorAnim.from.x;
      const dz = doorAnim.to.z - doorAnim.from.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.01) sparkGroup.rotation.y = Math.atan2(dx, dz);
      if (k >= 1) {
        const go = doorAnim.go;
        doorAnim = null;
        sparkGroup.position.y = 0;
        if (typeof go === "function") go();
      }
    }

    /* ---- the resident's round: rest, roam, play ----
     * The Spark LIVES here, in a slow round the keeper can read:
     * it rests by the hearth (low, steady), roams the room's
     * round (the temper's ellipse), and plays at the play ring
     * (a small quick circle with hops). The round is a cycle of
     * the room's own clock; a fetch or a door-walk steps out of
     * it and hands back. A capture or a keeper's tool may pin
     * the mode through the scene's hooks — the round itself
     * never writes anything. */
    let residentModePinned = null;
    function residentModeAt(t) {
      if (residentModePinned) return residentModePinned;
      const c = t % 42;
      if (c < 12) return "rest";
      if (c < 32) return "roam";
      return "play";
    }
    function fetchKeepsake(target) {
      if (!sparkGroup || !target) return false;
      if (fetchAnim) return false;
      const obj = fetchTargets.get(`${target.kind}:${target.id}`);
      if (!obj) return false;
      if (reducedMotion) {
        say(target.presentLine);
        return true;
      }
      const dest = new THREE.Vector3();
      obj.updateWorldMatrix(true, false);
      obj.getWorldPosition(dest);
      const carried = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd98f })
      );
      carried.position.set(0, 1.35, 0);
      carried.visible = false;
      sparkGroup.add(carried);
      fetchAnim = {
        steps: [
          { to: dest.clone(), ms: 1500 },
          { pause: 450 },
          { to: PRESENT_AT.clone(), ms: 1600, carry: true },
          { sayLine: target.presentLine, pause: 2800 },
          { to: dest.clone(), ms: 1500, carry: true },
          { pause: 350 }
        ],
        idx: 0, from: null, endsAt: 0, stepMs: 0, carried
      };
      return true;
    }

    function driveFetch(now) {
      const step = fetchAnim.steps[fetchAnim.idx];
      if (!step) {
        fetchAnim.carried.removeFromParent();
        fetchAnim = null;
        return;
      }
      if (!fetchAnim.from) {
        fetchAnim.from = sparkGroup.position.clone();
        fetchAnim.stepMs = step.ms || step.pause || 1;
        fetchAnim.endsAt = now + fetchAnim.stepMs;
        fetchAnim.carried.visible = Boolean(step.carry);
        if (step.sayLine) say(step.sayLine);
      }
      const k = Math.min(1, Math.max(0, (now - (fetchAnim.endsAt - fetchAnim.stepMs)) / fetchAnim.stepMs));
      if (step.to) {
        sparkGroup.position.lerpVectors(fetchAnim.from, step.to, k);
        sparkGroup.position.y = Math.sin(k * Math.PI) * 0.5;
        const dx = step.to.x - fetchAnim.from.x;
        const dz = step.to.z - fetchAnim.from.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.01) sparkGroup.rotation.y = Math.atan2(dx, dz);
      }
      if (k >= 1) {
        fetchAnim.idx += 1;
        fetchAnim.from = null;
      }
    }

    const wrapGroupRef = sparkGroup ? sparkGroup.getObjectByName("flame-wrap") : null;
    const clock = new THREE.Clock();
    let frames = 0;
    let slowTime = 0;
    let prLevel = 0;
    /* The frame budget, kept honestly: the room aims to hold
     * 30 frames a second on a throttled phone-class core. Render
     * time is measured around the draw itself, and the scene's
     * perf() hook reports what the room actually did. */
    let perfFrames = 0;
    let perfRenderMs = 0;
    let residentModeNow = "rest";
    /* The living pieces' frame state: where the Spark stood a
     * step ago (crossings are edges), how long it has settled
     * in the hammock, when the rail bell last swung, and how
     * many crossings have rung — the last is read by the
     * scene's livingState() measuring hook. */
    let prevSparkPos = null;
    let hammockSettled = 0;
    let bellSwungAt = -1;
    let bridgeCrossings = 0;
    const livingNow = { ringLevel: null, hammockResting: false, pergolaBlossom: false };
    const ringEmberColor = new THREE.Color(0xb84a1e);
    const ringBrightColor = new THREE.Color(0xffca7a);
    const todayPosForPergola = todayCoordinate();
    const todayMoonForPergola = todayPosForPergola && todayPosForPergola.moon != null
      ? todayPosForPergola.moon : null;
    function updateLivingPieces(t, dt) {
      if (!sparkGroup) return;
      const phase = model.sky.phase;
      const sp = sparkGroup.position;
      /* The Hearth Ring: its flame answers the Spark's nearness,
       * banks away, and rises at day-open — the pure half's
       * level, drawn as scale and colour. */
      const ring = livingPieces["the-hearth-ring"];
      if (ring) {
        const flame = ring.getObjectByName("ring-flame");
        const cone = ring.getObjectByName("ring-flame-cone");
        if (flame && cone) {
          const d = Math.hypot(sp.x - ring.position.x, sp.z - ring.position.z);
          const f = World.hearthRingFlame({ distance: d, phase });
          livingNow.ringLevel = f.level;
          const flick = 1 + Math.sin(t * 9.1) * 0.05 * (0.4 + f.level);
          const s = (0.3 + 0.95 * f.level) * flick;
          flame.scale.set(s, (0.35 + 1.05 * f.level) * flick, s);
          cone.material.color.lerpColors(ringEmberColor, ringBrightColor, f.level);
        }
      }
      /* The hammock: sway while it stands empty; at the quiet
       * hours, with the Spark settled in it, the sway slows and
       * the Spark lies reclined. The recline eases back the
       * moment the rest ends, whatever the Spark does next. */
      const hammock = livingPieces["the-resting-hammock"];
      let restingInHammock = false;
      if (hammock) {
        if (World.hammockRestAt({ phase, mode: residentModeNow }) && !fetchAnim && !doorAnim) {
          const d = Math.hypot(sp.x - hammock.position.x, sp.z - hammock.position.z);
          restingInHammock = d < 0.4;
        }
        if (restingInHammock) hammockSettled += dt; else hammockSettled = 0;
        livingNow.hammockResting = restingInHammock;
        const cloth = hammock.getObjectByName("hammock-cloth");
        if (cloth) {
          const sway = restingInHammock
            ? World.hammockSway({ settledSeconds: hammockSettled }) : 1;
          cloth.rotation.z = Math.sin(t * 1.25) * 0.055 * sway;
        }
      }
      const tilt = restingInHammock ? -0.5 : 0;
      sparkGroup.rotation.x += (tilt - sparkGroup.rotation.x) * Math.min(1, dt * 3);
      /* The bridge: a crossing rings one soft note from the rail
       * bell, and the bell swings. One note per crossing — the
       * pure half's edge, never a stream. */
      const bridge = livingPieces["the-stepping-bridge"];
      if (bridge) {
        const now = { x: sp.x, z: sp.z };
        if (prevSparkPos && World.crossingAt({
          prev: prevSparkPos, now,
          point: { x: bridge.position.x, z: bridge.position.z }, radius: 0.95
        })) {
          bridgeCrossings += 1;
          bellSwungAt = performance.now();
          soundMotifHz([1318.5]);
        }
        const bell = bridge.getObjectByName("bridge-bell");
        if (bell) {
          const k = bellSwungAt > 0 ? (performance.now() - bellSwungAt) / 1200 : 1;
          bell.rotation.x = k >= 1 ? 0 : Math.sin(k * Math.PI * 4) * 0.5 * (1 - k);
        }
      }
      /* The pergola: the shade tracks the light, and the vine
       * blossoms in the keeper's own Moon. */
      const pergola = livingPieces["the-vine-pergola"];
      if (pergola) {
        const st = World.pergolaState({
          phase, todayMoon: todayMoonForPergola,
          birthMoon: model.spark ? model.spark.bornMoon : null
        });
        livingNow.pergolaBlossom = st.blossom;
        const shade = pergola.getObjectByName("pergola-shade");
        if (shade) {
          shade.material.opacity = st.shade * 0.5;
          shade.position.x = st.lean * 0.5;
        }
        const blossom = pergola.getObjectByName("pergola-blossom");
        if (blossom) blossom.visible = st.blossom;
      }
      prevSparkPos = { x: sp.x, z: sp.z };
    }
    function tick() {
      if (disposed) return;
      requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      /* Reduced motion still gets the living pieces' settled
       * states — the ring's level, the pergola's shade and
       * blossom are states, not motion. (No bell can ring:
       * there is no previous step to cross from.) */
      if (reducedMotion) updateLivingPieces(t, dt);
      if (!reducedMotion) {
        if (performance.now() - lastTouch > 6000) cameraSway = Math.sin(t * 0.07) * 0.045;
        placeCamera();
        for (const s of swayers) s.obj.rotation.z = Math.sin(t * 1.1 + s.phase) * 0.045;
        const fire = homeGroup.getObjectByName("home-fire");
        if (fire) {
          const f = 0.9 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23.7) * 0.05;
          fire.scale.set(f, 0.92 + Math.sin(t * 9.3) * 0.12, f);
          fireLight.intensity = fireSpec.base + Math.sin(t * 13.7) * 0.18;
        }
        if (sparkGroup) {
          if (fetchAnim) {
            driveFetch(performance.now());
          } else if (doorAnim) {
            driveDoor(performance.now());
          } else {
            /* The resident's round: rest by the hearth, roam the
             * temper's ellipse, play at the ring. The Spark drifts
             * toward each mode's place rather than being placed on
             * it, so a fetch or a door-walk hands back smoothly,
             * from wherever the Spark stands. */
            residentModeNow = residentModeAt(t);
            let wx, wz, ease = Math.min(1, dt * 1.6), bob = Math.sin(t * 1.7) * 0.09;
            if (residentModeNow === "rest") {
              wx = REST_AT.x; wz = REST_AT.z;
              /* The hammock at the quiet hours: the rest is taken
               * in the hammock itself when it stands in the room
               * (the pure half decides the hours). */
              const hammockMesh = livingPieces["the-resting-hammock"];
              if (hammockMesh && World.hammockRestAt({ phase: model.sky.phase, mode: "rest" })) {
                wx = hammockMesh.position.x; wz = hammockMesh.position.z;
              }
              ease = Math.min(1, dt * 1.1);
              bob = Math.sin(t * 0.9) * 0.03;
            } else if (residentModeNow === "play") {
              const pa = t * 0.85;
              wx = PLAY_AT.x + Math.cos(pa) * 0.95;
              wz = PLAY_AT.z + Math.sin(pa) * 0.95;
              ease = Math.min(1, dt * 3.2);
              bob = Math.abs(Math.sin(t * 3.4)) * 0.22;
            } else {
              const a = t * 0.11;
              wx = wanderSpec.cx + Math.cos(a) * wanderSpec.rx;
              wz = wanderSpec.cz + Math.sin(a) * wanderSpec.rz;
            }
            const dx = wx - sparkGroup.position.x;
            const dz = wz - sparkGroup.position.z;
            sparkGroup.position.x += dx * ease;
            sparkGroup.position.z += dz * ease;
            sparkGroup.position.y = bob;
            if (Math.abs(dx) + Math.abs(dz) > 0.0005) {
              sparkGroup.rotation.y = Math.atan2(dx, dz);
            }
          }
          if (wrapGroupRef) {
            const breath = 1 + Math.sin(t * (Math.PI * 2 / ((model.spark && model.spark.wrap && model.spark.wrap.breath) || 3))) * 0.05;
            wrapGroupRef.scale.set(breath, breath, 1);
          }
          sparkGroup.rotation.z = Math.sin(t * 2.2) * 0.04;
          if (sparkHop) {
            const k = (performance.now() - sparkHop.t0) / 550;
            if (k >= 1) sparkHop = null;
            else sparkGroup.position.y += Math.sin(k * Math.PI) * 0.45;
          }
        }
        const posAttr = moteGeo.getAttribute("position");
        for (let i = 0; i < MOTES; i++) {
          const [bx, by, bz] = moteBase[i];
          posAttr.setXYZ(i,
            bx + Math.sin(t * 0.24 + i * 1.7) * 0.7,
            by + Math.sin(t * 0.5 + i * 2.3) * 0.3,
            bz + Math.cos(t * 0.19 + i) * 0.7);
        }
        posAttr.needsUpdate = true;
        /* The rising embers climb above the flame and begin
         * again — each at its own pace, from the room's own
         * growing of them. */
        if (risingPts) {
          const rAttr = risingPts.geometry.getAttribute("position");
          for (let i = 0; i < risingBase.length; i++) {
            const m = risingBase[i];
            rAttr.setY(i, 0.6 + ((m.phase + t * m.speed) % 1) * 1.9);
          }
          rAttr.needsUpdate = true;
        }
        updateLivingPieces(t, dt);
      }
      if (pulse) {
        const k = (performance.now() - pulse.t0) / 450;
        if (k >= 1) {
          pulse.obj.scale.setScalar(pulse.base || 1);
          pulse = null;
        } else {
          if (pulse.base == null) pulse.base = pulse.obj.scale.x;
          pulse.obj.scale.setScalar(pulse.base * (1 + Math.sin(k * Math.PI) * 0.06));
        }
      }
      const renderT0 = performance.now();
      renderer.render(scene, camera);
      perfRenderMs += performance.now() - renderT0;
      perfFrames += 1;
      /* step the quality down on a slow device, never up: the
       * budget is a 33 ms frame on a throttled core */
      frames += 1;
      slowTime += dt;
      if (frames >= 60 && prLevel < 2) {
        const avg = slowTime / frames;
        if (avg > 0.033) {
          prLevel += 1;
          renderer.setPixelRatio(prLevel === 1 ? 1.25 : 1);
        }
        frames = 0;
        slowTime = 0;
      }
    }
    if (reducedMotion) {
      renderer.render(scene, camera);
    } else {
      tick();
    }
    return {
      dispose() {
        disposed = true;
        io.disconnect();
        renderer.dispose();
        el.remove();
      },
      /* Slice 4: the fetch, and two small measuring hooks the
       * capture harness reads (where the Spark stands; where a
       * fetchable thing stands). Keepers never see them. */
      fetch: fetchKeepsake,
      fetching() { return Boolean(fetchAnim); },
      /* The Hearth: previews in place, the door-walk, the
       * resident's mode, and the frame budget's own numbers —
       * the same measuring honesty, for the same harness. */
      previewGood,
      walkToDoor,
      residentMode() { return residentModeNow; },
      setResidentMode(mode) {
        residentModePinned = ["rest", "roam", "play"].includes(mode) ? mode : null;
        return residentModePinned;
      },
      perf() {
        return {
          frames: perfFrames,
          avgRenderMs: perfFrames ? Math.round((perfRenderMs / perfFrames) * 100) / 100 : 0,
          pixelRatio: renderer.getPixelRatio(),
          qualityLevel: prLevel,
          budget: "hold 30 fps (33 ms frame) on a throttled phone-class core; pixel ratio capped at 1.5, stepping down to 1.25 then 1"
        };
      },
      /* Slice 5: the wander the temper walks, and the carried
       * light's switch — the same measuring honesty as the
       * hooks above; the boot's refresh turns the light as the
       * record's carry opens and closes. */
      wanderSpec() { return { ...wanderSpec }; },
      setCarrying(on) {
        carryingNow = Boolean(on);
        if (carriedLightMesh) carriedLightMesh.visible = carryingNow;
      },
      carrying() { return carryingNow; },
      sparkPosition() {
        return sparkGroup ? { x: sparkGroup.position.x, z: sparkGroup.position.z } : null;
      },
      /* The living pieces, measured the same way: which stand
       * in the room, the ring flame's current level, whether
       * the Spark rests in the hammock, whether the pergola
       * blossoms, and how many bridge crossings have rung. */
      livingState() {
        return {
          pieces: Object.keys(livingPieces),
          ringLevel: livingNow.ringLevel,
          hammockResting: livingNow.hammockResting,
          pergolaBlossom: livingNow.pergolaBlossom,
          bridgeCrossings
        };
      },
      pointFor(kind, id) {
        const obj = fetchTargets.get(`${kind}:${id}`);
        if (!obj) return null;
        const v = new THREE.Vector3();
        obj.updateWorldMatrix(true, false);
        obj.getWorldPosition(v);
        return { x: v.x, z: v.z };
      }
    };
  }

  /* ------------------------------- boot ------------------------------- */

  let booted = false;
  let homeSection = null;
  let homeSay = null;
  let homeSceneApi = null;

  /* Slice 5 — re-read the world after a write lands (a carry
   * opened or closed, a carried line written): the words are
   * re-rendered from a fresh collect, and the scene's carried
   * light follows the record. The scene itself is not rebuilt
   * — the Spark does not leave its ground for a refresh. */
  async function refreshHome() {
    if (!homeSection || !homeSay) return;
    let collected;
    try {
      collected = await collectModel();
    } catch {
      return;
    }
    renderWords(collected.model, homeSection, homeSay, homeActions);
    if (homeSceneApi && typeof homeSceneApi.setCarrying === "function") {
      homeSceneApi.setCarrying(Boolean(collected.model.journey && collected.model.journey.carrying));
    }
  }

  /* Slice 5 — the carried line (design §1.4): at a keepsake's
   * first fetch, one line lands on the keepsake's own Atlas
   * record — "carried to you, [day]" — through the repository's
   * own put. The record itself is the guard: a record already
   * carrying a line is never written twice (the inhabitant's
   * carriedLineForRecord returns null), so a second fetch
   * writes nothing. The fetch's life lines stay unwritten, as
   * they always have been. */
  async function writeCarriedLineOnce(target) {
    try {
      const Inh = homeInhabitant || window.SphereSparkInhabitant;
      const repo = homeRepository;
      if (!Inh || !repo || !target || !target.recordId) return;
      const records = await repo.query({});
      const rec = records.find(r => r && r.id === target.recordId);
      if (!rec) return;
      const pos = todayCoordinate();
      const result = Inh.carriedLineForRecord(rec, {
        civilDate: (pos && pos.civilDate) || new Date().toISOString().slice(0, 10),
        patternDay: pos && pos.dayOfPatternYear != null ? pos.dayOfPatternYear : null
      });
      if (!result) return;
      await repo.put(result.record);
      void refreshHome();
    } catch { /* a failed write is no write; the fetch still stands */ }
  }

  const homeActions = { fetch: null, carry: null, takeBack: null, preview: null, walkToDoor: null };

  async function boot(section) {
    if (booted) return;
    booted = true;
    homeSection = section;
    const readout = $("#spark-home-readout", section);
    const say = text => {
      if (readout && text) readout.textContent = text;
    };
    homeSay = say;
    let collected;
    try {
      collected = await collectModel();
    } catch {
      collected = { model: World.buildModel({}), companion: null, stage: null, record: null };
    }
    const { model, companion, stage, record } = collected;
    const actions = homeActions;
    renderWords(model, section, say, actions);
    say(`${model.lines.sky}. ${model.lines.home}`);

    /* The account door inside the hearth (Dec 3, 2026):
     * sign-in reachable in one plain step from inside the
     * room — the standing account door, named plainly in the
     * section's own HTML, and the keeper's standing spoken as
     * it is on this device: where a session stands, the line
     * says so and the step leads to the account itself. The
     * static words already carry the signed-out step, so
     * nothing here is a gate. */
    try {
      const acctLine = $("#spark-home-account-line", section);
      const acctGo = $("#spark-home-account-go", section);
      const acct = window.SparkAccount;
      if (acctLine && acctGo && acct && typeof acct.session === "function" && acct.session()) {
        acctLine.textContent = "You are signed in on this device. Your account holds your Spark's whole record, sealed, and carries it between this page and the app — and signing out never deletes it.";
        acctGo.textContent = "Your account";
      }
    } catch { /* the static words stand: one plain step, either way */ }

    /* Slice 5 — Carry For Me and its end, written through the
     * inhabitant module's writer door: the site's one life-line
     * writer, the same store, the same refusal rules. One carry
     * at a time; the end names its beginning's line id. */
    const freshLines = () => {
      const Core = window.SparkCompanion;
      const rec = Core ? readSparkRecord(Core) : null;
      const Inh = homeInhabitant || window.SphereSparkInhabitant;
      return { rec, Inh, lines: Inh && rec ? Inh.lifeLinesOf(rec) : [] };
    };
    actions.carry = (carry) => {
      const { rec, Inh, lines } = freshLines();
      const name = rec && rec.name ? rec.name : "The Spark";
      if (!Inh || !rec) { say("The carrying could not be written just now — nothing was written."); return; }
      if (Inh.openCarryFromLines(lines)) {
        say(`${name} is already carrying something for you today — one carry at a time. Take it back first.`);
        return;
      }
      const line = Inh.appendLifeLineViaRoot(window, "care-act", { kind: "carry", ref: carry.ref });
      if (!line) { say("The record would not take the carrying just now — nothing was written."); return; }
      say(`${name} takes up ${carry.title} — carrying it for you today.`);
      void refreshHome();
    };
    actions.takeBack = () => {
      const { rec, Inh, lines } = freshLines();
      const name = rec && rec.name ? rec.name : "The Spark";
      if (!Inh || !rec) { say("The carrying's end could not be written just now — nothing was written."); return; }
      const open = Inh.openCarryFromLines(lines);
      if (!open) { say("No carrying stands open."); return; }
      const line = Inh.appendLifeLineViaRoot(window, "care-act", { kind: "carry-end", ref: open.id });
      if (!line) { say("The record would not take the carrying's end just now — nothing was written."); return; }
      say(`${name} sets it down — the carrying is complete, and its end stands in the record against its beginning.`);
      void refreshHome();
    };

    try {
      const sceneApi = await startScene(model, section, say);
      section.__sparkHomeScene = sceneApi;
      homeSceneApi = sceneApi;
      actions.fetch = (target) => {
        /* A fetch already running refuses a second naming —
         * and writes nothing for it. Otherwise the carried
         * line's write rides along with the fetch itself. */
        if (typeof sceneApi.fetching === "function" && sceneApi.fetching()) return false;
        void writeCarriedLineOnce(target);
        return sceneApi.fetch(target);
      };
      /* A look from the stall: the scene stands the catalogue
       * good in its slot as a visit and says so. A visit writes
       * nothing, buys nothing, and leaves with a second tap. */
      actions.preview = (good) => {
        if (typeof sceneApi.previewGood !== "function") return false;
        const line = sceneApi.previewGood(good);
        if (line) say(line);
        return Boolean(line);
      };
      /* The Spark walks the keeper to the door; the door's own
       * page does the rest. Under reduced motion the scene walks
       * nobody — it names the door and the link goes at once. */
      actions.walkToDoor = (door, go) => {
        if (typeof sceneApi.walkToDoor === "function" && sceneApi.walkToDoor(door, go)) return;
        go();
      };
      section.classList.add("is-live");
    } catch {
      /* The still form: a fetch here is the naming alone (the
       * words list's own fallback), and the carried line still
       * lands — the naming IS the fetch on this form. */
      actions.fetch = (target) => {
        void writeCarriedLineOnce(target);
        return false;
      };
      stillFallback(model, companion, stage, section, record);
    }
  }

  function init() {
    const section = document.getElementById("spark-home");
    if (!section) return;
    if (!("IntersectionObserver" in window)) {
      void boot(section);
      return;
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        void boot(section);
      }
    }, { rootMargin: "240px" });
    io.observe(section);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
