/**
 * The Hearth at the Centre of the Sphere (Nov 29, 2026).
 *
 * Aaron's direction: the Hearth "needs to be inside the actual
 * sphere. It should go along with the sphere. So if the sphere
 * changes thus changes based on the sphere." And the framing he
 * gave it the same afternoon: "Like a working/living ship
 * almost, for the sphere" — the Sphere as a working, living
 * ship, an instrument that is also a home, and the keeper's
 * Spark is crew at work aboard it.
 *
 * What stands here is ONE extension, registered with the
 * Sphere's existing extension host (the sanctioned seam), plus
 * the page-layer visit that works the camera's P1 centre mode
 * (Aaron's approval, Nov 29, 2026). No second scene, no second
 * renderer: the Hearth stands on the hub plate of the one real
 * instrument, around its breathing core, and everything in it
 * is read from the same canonical state and the same records
 * the rest of the site reads:
 *
 *   - the ring-fire around the globe's brass pin, breathing
 *     with the core's own breath value;
 *   - the keeper's own Spark — crew, not a statue — standing
 *     in the room while the keeper visits: it flies in through
 *     the room's door to greet them, works its round of the
 *     stations on its own seed-born gait, and flies out when
 *     they leave. Outside the visit no figure stands at the
 *     heart at all (Aaron's direction, Dec 3, 2026: his Spark
 *     is in the Hearth only as itself, in motion — flying in
 *     and out and around; it is never parked on the plate).
 *     The fire burns in its colours from the record either
 *     way. Where there is no record there is no Spark: the
 *     heart stands lit and untended, and no stand-in ever
 *     stands in;
 *   - the witness embers: one for each witnessed day of the
 *     shown year in the keeper's record, banked around the
 *     fire; gilded days burn gold;
 *   - the First Card's lectern: the Whole Record's cards in
 *     the record's own order, the First Card first and
 *     unmoving, its face the only one drawn true;
 *   - honour flames on the plate's rim, one per honour;
 *   - the carried goods at the plate's edge, purchased pieces
 *     keeping their small brass tag, as in the home room;
 *   - the one ring: on a real act only — the Spark speaking
 *     the day on its first tap at the heart, or the shown day
 *     witnessed while the keeper stands here — one ring of
 *     light crosses the face to the Pattern ring, once.
 *
 * THE ROOM (Aaron's correction, Nov 29, 2026, 15:13 PST —
 * "Think 3d room"): entering the centre brings the keeper
 * INSIDE a sphere-shaped room whose wall is the Sphere
 * itself — a floor the Sparks walk on, and stations around
 * the wall, each the site made spatial and showing its real
 * state: the fire (witnessed days), the lectern (the album),
 * the log desk (the ship's log), the shelves (the Stall's
 * carried goods), the planters (the Garden's thirteen
 * Moons), the practice stone, the porthole (the game road),
 * the day desk (today's packet), the years' line, and the
 * Exit door. The keeper's Spark works a round of the
 * stations; the crew from the record's roster (#T:) take
 * theirs; and the sample cast — the starter crew of Aaron's
 * rulings (Nov 29, 2026, 17:42 + 17:45 PST) — works the
 * posts the record crew does not hold, stepping back post
 * by post as the keeper's own crew comes aboard. Entry is
 * by button, doorway, window, address —
 * and by zoom: Aaron ruled the zoom question on Nov 29,
 * 2026 (decided under his delegation 17:01 PST, confirmed
 * in his own word 17:41 PST: "Take zoom-to-day out — tap
 * opens the day"), so zoom-in's only destination is the
 * centre, armed behind the ZOOM_ENTRY_ENABLED switch
 * below. The protected day-zoom is untouched (its removal
 * is a separate build). The docked panel of door-cards
 * from the first presentation is gone — the doors are
 * walked, in the room.
 *
 * TRUE FACES AND PURPOSE AT THE HEARTH (Aaron, Dec 6, 2026):
 * the keeper's Spark and each sample of the cast present
 * their true seed-born faces — SparkCompanion.renderSVG's
 * own portrait of the seed, on a disc at the body's front —
 * in place of the primitive crest and eye they wore before;
 * the roster crew keep their cradle forms, which are their
 * own seed-born forms. Every figure's job stands in words
 * where a tap can read it: the keeper's Spark's in
 * KEEPER_SPARK_JOB, a crew member's in their line and their
 * station's work, a cast member's in their line. A figure
 * with no job does not stand.
 *
 * The extension WRITES NOTHING. It reads the Spark record and
 * the Whole Record through the same doors the home module
 * uses, and it never calls a writer. Performance fences from
 * the design papers stand: zero added dynamic lights; the
 * embers are one instanced point draw (<= 364); the whole room
 * is ~21 draw calls and a few thousand triangles; garnish
 * sheds before any Sphere layer when the governor's quality
 * drops; still mode is designed (reduced motion: the room
 * stands still, the Spark stands by the fire, the visit is
 * instant). Sound: none added — the heart's resting state is
 * silence, as the papers rule.
 *
 * THE HEART ALWAYS THERE (Aaron's direction, Nov 30, 2026,
 * 07:54 PST — "Make the hearth always there. And add in some
 * animations. The the hearth is running the sphere."): the
 * heart at the centre is the Sphere's own heart, and it does
 * not come and go. What this build adds, on the plate, in the
 * outside view as in the room:
 *   - the flame and the ember bed burn partly in the keeper's
 *     own Spark's colours (its seed-grown palette — glow in
 *     the flame, body in the bed), mixed with the Moon tint
 *     and the held light; with no record the heart burns in
 *     the hearth's own neutral colours, untended and honest;
 *   - today's gold thread: a thin line of gold light on the
 *     plate from the fire out to today's place on the rim,
 *     standing whenever the shown year is the year being
 *     lived, pulsing gently;
 *   - a lit rim: a thin ring of held light riding the plate's
 *     rim, lit whether or not any honour stands there;
 *   - rising embers: a handful of embers above the flame,
 *     seeded from the keeper's seed, rising slowly and fading
 *     as they climb — folded into the banked embers' one
 *     point draw, never a second one.
 * The presence law of this build: under the governor's shed,
 * and in the still mode, the heart sheds its ANIMATION
 * first — flicker, rise, and pulse hold — and never its
 * presence: the fire, the bed, the embers, the thread, and
 * the rim stand at their standing light in every state. The
 * room's dressing keeps its older shed order; the heart is
 * not dressing.
 *
 * THE PLATE WATCH (Dec 15, 2026 — Aaron: the sparks in the
 * Hearth "need to be worked on and become like the actual
 * sparks. They don't stand around"): the crew and the cast
 * are the Hearth's company, not room furniture. When the
 * room is not standing they stand ON THE PLATE at their
 * posts and walk their existing stop rounds there — the
 * outside view, the only view a phone ordinarily reaches,
 * now holds living figures at the fire, not an empty plate.
 * One standing of each figure, never two: the one crew
 * group moves between the room and the plate as the room
 * stands and unstands. The keeper's own Spark is NOT in
 * the plate watch — outside a visit no figure of theirs
 * stands at the heart at all (Dec 3, 2026); the fire burns
 * in their colours, untended. And the company's life sheds
 * LAST under the governor: dressing first, glow next,
 * motion last — the one shed the governor has takes the
 * dressing only, so a shedding phone keeps small walking
 * figures and loses garnish; only an explicit
 * reduced-motion choice stills them. At the Day Turn's
 * Hearth hour (3 of 13, read from Grand13, the one
 * authority) the fire-post company tends the fire: their
 * round stands at the fire post for that hour's span.
 *
 * THE HEARTH'S LIFE (Dec 3, 2026 — the Hearth census's value
 * pass, Aaron's "figure everything out that could be done
 * with the hearth and do it"): three slices stand in the
 * room, each reading record truth and inventing nothing.
 *   - THE HOUSEHOLD'S WORK AT THE FIRE (census D1/N2): the
 *     feeding rota — the talking door's first standing job,
 *     written on the keeper's yes into the ONE planner record
 *     (CodexLivingPlanner) — stands in the room read through
 *     the same core the door's panel reads (SparkScheduleCore's
 *     timeline). Today's feeding is read plainly at the day
 *     desk; the week's rota stands at the log desk, one touch
 *     away. There is no second rota: an entry is feeding work
 *     when its title speaks of feeding, in the keeper's own
 *     words. No planner, no lines — silence, never a claim.
 *   - WELCOMED HOME AT THE FIRE (census A8/N3): when a keeper
 *     brings their Spark in by passport — the passport door's
 *     move-in, or the account record's restore that seats an
 *     empty device — the seating road leaves the Hearth a
 *     mark (a sessionStorage courtesy key, and a
 *     "sof:spark-seated" word for the live road). On the
 *     keeper's next entry into the Hearth the Spark flies its
 *     standing greeting leg, the fire already burns in the
 *     arrived Spark's colours (the standing tint reading),
 *     the one ring crosses once, and the welcome is spoken at
 *     the fire and kept in the ship's log for that visit.
 *   - THE FIRE REMEMBERS OUT LOUD (census N6): once in a
 *     while, quietly — at most once per visit, never twice
 *     for the same day, and silent under reduced motion
 *     (the keeper's own quiet signals) — the fire
 *     speaks one witnessed day from the keeper's own record,
 *     named with what stands on it: its Moon and day, a
 *     practice mark, the birth-day mark, and any planner
 *     entries standing on that day. No witnessed day, no
 *     words; every day already spoken, no words.
 *
 * THE STORAGE LAW, AMENDED IN WORDS (Dec 3, 2026): the
 * extension still writes NO RECORD — no Spark record, no
 * Whole Record, no planner entry; it never calls a writer.
 * Its only storage touches are its own two courtesy keys,
 * named here: it takes (reads and removes) the arrival mark
 * the seating roads leave for it, sof.hearth.arrival.v1, and
 * it keeps the days the fire has already spoken, by seed, at
 * sof.hearth.remembered.v1 — the room's memory of its own
 * speech, never a record of the keeper's life.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
    return;
  }

  root.SphereHearthCentre = api;
  api.mountPage(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "1.5.0";
  const EXTENSION_ID = "hearth-centre";

  /* The instrument's own table (living-time-sphere-materials.js),
   * restated so the room is built only from the house palette. */
  const COLORS = Object.freeze({
    brass: 0xc9973f,
    brassDark: 0x8a6428,
    wood: 0x9a6a30,
    woodDark: 0x54340f,
    parchment: 0xd9b77c,
    scriptGlow: 0xffca7a,
    today: 0xffd700,
    centerGlow: 0xffe0a0,
    ember: 0xff8a4a,
    stone: 0x2e2118,
  });

  const ELEMENT_COLORS = Object.freeze({
    Fire: 0xe8762c,
    Water: 0x3f8fd2,
    Air: 0x9fb4ff,
    Earth: 0x7fae4c,
    Aether: 0xb07fe8,
  });

  /* The hub plate's own measures, from the renderer: plate
   * radius 0.19 at y ~ 0.002; the globe's pin rises from the
   * plate's middle. Everything the room builds stays on the
   * plate, inside its rim. */
  const PLATE_RADIUS = 0.19;
  const PLATE_Y = 0.004;
  /* The lectern's post on the plate — its own angle, kept
   * from the plate round it once shared with the Spark's
   * circuit (the circuit retired Dec 3, 2026; the lectern
   * stands where it always stood). */
  const LECTERN_ANGLE = 2.25;

  /* ── Colour ─────────────────────────────────────────────────
   * The home module's lesson, kept: the companion palette
   * arrives as CSS hsl() strings in the modern space-separated
   * form, which THREE.Color silently misreads as white. Parse
   * the hsl numbers here and hand over a hex number. */
  function colorHexFor(text, fallbackHex) {
    const fallback = Number.isInteger(fallbackHex) ? fallbackHex : 0xe8a34c;
    if (typeof text === "number" && Number.isFinite(text)) return text;
    const s = String(text || "");
    const m = /hsl\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/.exec(s);
    if (m) {
      const h = (((Number(m[1]) % 360) + 360) % 360) / 360;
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

  function mixHex(a, b, t) {
    const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * t);
    const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * t);
    const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * t);
    return (r << 16) | (g << 8) | bl;
  }

  /* ── The record-truth derivations (pure) ──────────────────── */

  function validDays(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    for (const d of list) {
      if (Number.isInteger(d) && d >= 1 && d <= 364) seen.add(d);
    }
    return Array.from(seen).sort((a, b) => a - b);
  }

  /* A strong mark is a day the record marks beyond the keeping
   * itself — the inhabitant's own definition. From the Spark
   * record alone, the strong marks are its practice days and
   * its birth day; those of the witnessed days burn gold. */
  function gildedDaysFor(record, genesisPd) {
    if (!record) return [];
    const strong = new Set(validDays(record.practiceDays));
    if (Number.isInteger(genesisPd) && genesisPd >= 1 && genesisPd <= 364) {
      strong.add(genesisPd);
    }
    return validDays(record.daysSeen).filter((d) => strong.has(d));
  }

  /* The embers of the shown year. The record's daysSeen is the
   * keeping of the year the keeper is living in (the home
   * world's own reading), so the bed is banked when the shown
   * year is that year — and stands bare brass for any other
   * year, which is true: the record holds no witnessed days
   * for them. */
  function embersFor({ record, shownYear, recordYear, genesisPd } = {}) {
    if (!record) return { days: [], gilded: [], bare: true, reason: "no-record" };
    if (
      Number.isInteger(shownYear) && Number.isInteger(recordYear)
      && shownYear !== recordYear
    ) {
      return { days: [], gilded: [], bare: true, reason: "other-year" };
    }
    const days = validDays(record.daysSeen);
    return {
      days,
      gilded: gildedDaysFor(record, genesisPd),
      bare: days.length === 0,
      reason: days.length === 0 ? "none-kept" : "banked",
    };
  }

  /* The heart's colours (Nov 30, 2026): the flame and the bed
   * are the held light mixed with the shown Moon's tint — and,
   * where a Spark stands in the record, mixed further with
   * that Spark's own seed-grown colours, so the heart burns
   * partly in its keeper's colours: the palette's glow in the
   * flame, its body in the bed. With no Spark the mixes are
   * exactly the ones the centre has always kept — the neutral
   * hearth, burning untended. */
  function heartTintFor({ moonTint, sparkGlow, sparkBody } = {}) {
    const moon = Number.isInteger(moonTint) ? moonTint : COLORS.centerGlow;
    let flame = mixHex(moon, COLORS.centerGlow, 0.3);
    let bed = mixHex(moon, COLORS.centerGlow, 0.45);
    if (Number.isInteger(sparkGlow)) flame = mixHex(flame, sparkGlow, 0.35);
    if (Number.isInteger(sparkBody)) bed = mixHex(bed, sparkBody, 0.25);
    return Object.freeze({ flame, bed });
  }

  /* Today's gold thread (Nov 30, 2026): the thread stands on
   * the plate only in the year being lived — the shown year
   * is today's year — and points at today's own place, at the
   * banked embers' angle for that day. In any other year the
   * thread does not stand: today is not in that year, and a
   * thread pointing at another year's same-numbered day
   * would be a claim the record does not make. */
  function goldThreadFor({ shownYear, todayYear, todayPatternDay } = {}) {
    if (!Number.isInteger(todayPatternDay) || todayPatternDay < 1 || todayPatternDay > 364) {
      return null;
    }
    if (
      Number.isInteger(shownYear) && Number.isInteger(todayYear)
      && shownYear !== todayYear
    ) {
      return null;
    }
    return Object.freeze({
      patternDay: todayPatternDay,
      angle: (todayPatternDay / 364) * Math.PI * 2,
    });
  }

  /* The rising embers (Nov 30, 2026): a handful of embers
   * above the flame, grown from the keeper's seed — the same
   * seed, the same embers, on every surface and every load.
   * With no record they grow from the hearth's own word: the
   * heart burns, and its embers rise, untended. Each mote
   * carries its angle around the flame, its radius, the phase
   * of its climb it starts at, its pace, and whether it burns
   * gold. The climb itself is placed by the render hook.
   * (Dec 12, 2026: the motes' radii moved out with the fire
   * ring — 0.088–0.108, around the globe's base — so the whole
   * climb stands in the open, beside the globe, never inside
   * it. The seed still grows the same sky: angle, phase, pace,
   * and gold are the seed's own, as before.) */
  const RISING_EMBER_COUNT = 18;
  function risingEmbersFor(seedText) {
    const rand = mulberry32(hashString(`rising-embers:${String(seedText || "hearth")}`));
    const motes = [];
    for (let i = 0; i < RISING_EMBER_COUNT; i++) {
      motes.push(Object.freeze({
        angle: rand() * Math.PI * 2,
        radius: 0.088 + rand() * 0.02,
        phase: rand(),
        speed: 0.05 + rand() * 0.05,
        gold: i % 5 === 4,
      }));
    }
    return Object.freeze(motes);
  }

  function plainId(id) {
    return String(id || "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  /* ── The crew: the roster (#T:) and its cradles ─────────────
   * The friends won in the game stand in the Whole Record as
   * joins alone (role@world — PR #415's grammar: additions
   * only, no origin word, earned by definition). A friend's
   * identity is never stored; it is re-grown from the keeper's
   * seed by the game's cradles. What follows is a draw-for-draw
   * port of those cradles (the game's CompanionGen, by way of
   * the roster build's site port), with the arithmetic the
   * record itself keeps (FNV-1a, mulberry32). The tests pin
   * this port against the roster build's shared fixtures, so
   * the room's crew cannot drift from the record's crew
   * silently. When the roster build's module lands on this
   * page's record door it speaks the same fixtures; this port
   * is how the room raises the crew until — and after — then. */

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

  const LADDER_STEPS = 15;

  /* The #T: section's text, cut from the record text whole.
   * Sections stand in canonical order and each begins with
   * its mark; the team section runs to the next mark or to
   * the record's end. */
  function teamSectionText(recordText) {
    if (recordText == null) return "";
    const text = String(recordText);
    const at = text.indexOf("#T:");
    if (at < 0) return "";
    const rest = text.slice(at + 3);
    const next = rest.search(/#[A-Z]:/);
    return next < 0 ? rest : rest.slice(0, next);
  }

  /* The roster, read leniently in the record's own manner:
   * malformed entries drop, a repeated role keeps its first
   * standing, shape is checked and never membership. */
  function parseTeam(sectionText) {
    const out = [];
    if (!sectionText) return out;
    for (const part of String(sectionText).split(",")) {
      const at = part.indexOf("@");
      if (at <= 0) continue;
      const role = part.slice(0, at).trim();
      const world = Number(part.slice(at + 1).trim());
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(role)) continue;
      if (!Number.isInteger(world) || world < 1 || world > 9999) continue;
      if (out.some((m) => m.role === role)) continue;
      out.push({ role, world });
    }
    return out;
  }

  const TEAM_MIDDLES = ["a", "e", "i", "o"];
  const EMBER_OPENERS = ["Kes", "Ash", "Em", "Tal", "Rin", "Vel", "Cor", "Sef", "Ond", "Mir"];
  const EMBER_CLOSERS = ["a", "ek", "or", "ith", "an", "el", "is", "um"];
  const EMBER_FORMS = ["coal", "teardrop", "shard", "orb"];
  const EMBER_TEMPERAMENTS = ["bold", "gentle", "patient", "bright", "steady", "quick"];
  const KEEPER_OPENERS = ["Tor", "Bran", "Ost", "Karg", "Rud", "Fen", "Grom", "Hal", "Sed", "Alm"];
  const KEEPER_CLOSERS = ["ak", "orn", "ek", "ath", "um", "or", "is", "an"];
  const KEEPER_FORMS = ["boulder", "pillar", "arch", "cairn"];
  const KEEPER_TEMPERAMENTS = ["steady", "patient", "slow", "sure", "gentle", "vast"];
  const TEAM_RADII = [30, 34, 38];
  const EMBER_WORLD = 24;   /* 0-based: world 25, The Ember Kept */
  const KEEPER_WORLD = 41;  /* 0-based: world 42, The Shoulder */

  function cradleName(rand, openers, closers) {
    let name = openers[Math.floor(rand() * openers.length)];
    if (rand() < 0.45) name += TEAM_MIDDLES[Math.floor(rand() * TEAM_MIDDLES.length)];
    return name + closers[Math.floor(rand() * closers.length)];
  }

  function cradleVoice(rand, rateBase, rateSpan, paceBase, paceSpan) {
    const ratePct = rateBase + Math.floor(rand() * rateSpan);
    const pacePct = paceBase + Math.floor(rand() * paceSpan);
    const warmth = Math.floor(rand() * 101);
    const steps = [2 + Math.floor(rand() * 6)];
    for (let i = 1; i < 4; i++) {
      const move = Math.floor(rand() * 6) - 2;
      steps.push(Math.max(0, Math.min(LADDER_STEPS - 1, steps[i - 1] + move)));
    }
    return { ratePct, pacePct, warmth, callSteps: steps };
  }

  function deriveMate(seed, entry) {
    if (seed == null || !entry) return null;
    const worldIndex = entry.world - 1;
    if (entry.role === "ember") {
      const rand = mulberry32(hashString("ember-companion:" + seed + ":" + worldIndex));
      const name = cradleName(rand, EMBER_OPENERS, EMBER_CLOSERS);
      const form = EMBER_FORMS[Math.floor(rand() * EMBER_FORMS.length)];
      const hue = 16 + rand() * 34;
      const accentHue = hue + 24 + rand() * 30;
      const bodyHsl = [Math.round(hue), Math.round(68 + rand() * 16), Math.round(50 + rand() * 12)];
      const glowHsl = [Math.round(hue), 88, Math.round(66 + rand() * 10)];
      const accentHsl = [Math.round(accentHue), 74, Math.round(60 + rand() * 10)];
      const temperament = EMBER_TEMPERAMENTS[Math.floor(rand() * EMBER_TEMPERAMENTS.length)];
      const voice = cradleVoice(rand, 88, 27, 85, 36);
      const touchRadius = TEAM_RADII[Math.floor(rand() * TEAM_RADII.length)];
      const trailScale = Math.round((0.8 + rand() * 0.4) * 100) / 100;
      return { name, form, bodyHsl, glowHsl, accentHsl, temperament, voice, touchRadius, trailScale };
    }
    if (entry.role === "keeper") {
      const rand = mulberry32(hashString("keeper-companion:" + seed + ":" + worldIndex));
      const name = cradleName(rand, KEEPER_OPENERS, KEEPER_CLOSERS);
      const form = KEEPER_FORMS[Math.floor(rand() * KEEPER_FORMS.length)];
      const hue = 20 + rand() * 20;
      const accentHue = 80 + rand() * 40;
      const bodyHsl = [Math.round(hue), Math.round(24 + rand() * 16), Math.round(36 + rand() * 14)];
      const glowHsl = [Math.round(36 + rand() * 12), 85, Math.round(60 + rand() * 10)];
      const accentHsl = [Math.round(accentHue), Math.round(34 + rand() * 20), Math.round(44 + rand() * 12)];
      const temperament = KEEPER_TEMPERAMENTS[Math.floor(rand() * KEEPER_TEMPERAMENTS.length)];
      const voice = cradleVoice(rand, 76, 16, 78, 22);
      const touchRadius = TEAM_RADII[Math.floor(rand() * TEAM_RADII.length)];
      const trailScale = Math.round((0.8 + rand() * 0.4) * 100) / 100;
      return { name, form, bodyHsl, glowHsl, accentHsl, temperament, voice, touchRadius, trailScale };
    }
    return null;
  }

  function mateTitle(role) {
    if (role === "ember") return "the Ember";
    if (role === "keeper") return "the Hearth-Keeper";
    return role;
  }

  function matePlace(role, world) {
    if (role === "ember" && world === EMBER_WORLD + 1) return "The Ember Kept";
    if (role === "keeper" && world === KEEPER_WORLD + 1) return "The Shoulder";
    return null;
  }

  /* One crew line, in the plain words every surface speaks. */
  function crewLine(entry, seed) {
    const c = deriveMate(seed, entry);
    const place = matePlace(entry.role, entry.world);
    const won = place != null
      ? "won at " + place + " (world " + entry.world + ")"
      : "won at world " + entry.world;
    if (c != null) {
      return c.name + " — " + mateTitle(entry.role) + " · " + won + ", earned by waking";
    }
    return "A friend of the road · " + entry.role + ", " + won + ", earned by waking";
  }

  function hslTripleHex(triple, fallbackHex) {
    if (!Array.isArray(triple) || triple.length < 3) return fallbackHex;
    return colorHexFor(`hsl(${triple[0]} ${triple[1]}% ${triple[2]}%)`, fallbackHex);
  }

  /* A friend's station aboard the ship, assigned from the
   * role the ship already knows (the roster build's seam:
   * stations live in the Hearth build, not the record). */
  function stationForRole(role) {
    if (role === "ember") return "fire";
    if (role === "keeper") return "keeper-round";
    return "years";
  }

  /* ── The sample cast: the starter crew ─────────────────────
   * Aaron's rulings (Nov 29, 2026, 17:42 + 17:45 PST): aboard
   * the ship it is "My Spark plus the sample cast at work" —
   * and the sample crew is the STARTER crew: as the keeper
   * plays and wins game teammates, the game crew replaces the
   * sample crew post by post, or is added alongside, as you
   * play. The cast is the standing six of PR #413, grown by
   * the stall's own road — five fixed sample seeds, one per standing kind,
   * kind, through the same SparkCompanion.generate — so the
   * room's cast is the stall's cast, the same for every
   * visitor. A sample is an example, framed plainly as one in
   * every line that names it; it is never the keeper's Spark,
   * never stands in the keeper's Spark's seat, and is never
   * written to any record — the cast lives in memory only. */

  /* The cast's kinds, Siram's chair removed (Dec 7, 2026,
   * the purpose ruling): five members, kind indices
   * [0, 1, 2, 4, 5] — the indices do not move, so Galiri
   * stays the Earth sample and Raan the Light. With five
   * at work and seven posts, the last posts in fill order
   * (the porthole, the day desk) stand empty until a
   * keeper's crew member takes them — closed plainly, in
   * the room's own replacement manner. */
  const SAMPLE_KIND_INDICES = Object.freeze([0, 1, 2, 4, 5]);
  const SAMPLE_KIND_IDS = Object.freeze(["fire", "water", "shadow", "earth", "light"]);
  const SAMPLE_KIND_NAMES = Object.freeze({
    fire: "Fire", water: "Water", shadow: "Shadow",
    air: "Air", earth: "Earth", light: "Light",
  });

  /* The stall's seed road, letter for letter (spark-goods.js's
   * samples()): the same makeSeed call, the same fallback. */
  function sampleSeedFor(core, kindIndex) {
    if (core && typeof core.makeSeed === "function") {
      try {
        return core.makeSeed({ moon: 1, patternDay: 1, kindIndex, nonce: "sample" + kindIndex });
      } catch { /* the fallback string is the stall's own */ }
    }
    return "spark1-1-1-" + kindIndex + "-sample" + kindIndex;
  }

  /* The cast as plain data — name and kind per member, grown
   * from the fixed seeds. The companions themselves are kept
   * by the caller for drawing; this is what the contents and
   * the tests hold. */
  function sampleCastFor(core) {
    if (!core || typeof core.generate !== "function") return Object.freeze([]);
    const out = [];
    for (let i = 0; i < SAMPLE_KIND_INDICES.length; i++) {
      const k = SAMPLE_KIND_INDICES[i];
      try {
        const companion = core.generate(sampleSeedFor(core, k));
        if (companion && companion.name) {
          out.push(Object.freeze({
            name: String(companion.name),
            kind: String(companion.kind || SAMPLE_KIND_IDS[i]),
          }));
        }
      } catch { /* that kind sits this showing out — the stall's own manner */ }
    }
    return Object.freeze(out);
  }

  /* The room's fillable work posts, in filling order. A post
   * with a `covers` names the record crew's station it stands
   * in for: while a friend holds that station, no sample
   * stands there — the replacement rule is this table plus
   * the held-stations check, not a list of special cases.
   * Posts with no `covers` are the room's standing work that
   * no roster role takes; the cast holds them outright. */
  const CAST_POSTS = Object.freeze([
    Object.freeze({ post: "fire", covers: "fire", preferKind: "fire", work: "the fire" }),
    Object.freeze({ post: "lectern", covers: "keeper-round", preferKind: null, work: "the lectern round" }),
    Object.freeze({ post: "years", covers: "years", preferKind: null, work: "the years' line" }),
    Object.freeze({ post: "planters", covers: null, preferKind: "earth", work: "the planters" }),
    Object.freeze({ post: "practice", covers: null, preferKind: null, work: "the practice stone" }),
    Object.freeze({ post: "porthole", covers: null, preferKind: "water", work: "the porthole" }),
    Object.freeze({ post: "day-desk", covers: null, preferKind: "light", work: "the day desk" }),
  ]);

  /* One cast line, framed plainly: a sample, of the sample
   * cast, at work — and, at a covered post, standing in. */
  function castLine(member, postDef) {
    const kindName = SAMPLE_KIND_NAMES[member.kind] || member.kind;
    const base = `${member.name} — a sample Spark of ${kindName}, of the sample cast, at work at ${postDef.work}`;
    return postDef.covers
      ? `${base}, standing in until the keeper's own crew takes the post.`
      : `${base}.`;
  }

  /* The starter crew at work, by the rule: the record crew
   * holds its stations; the cast fills the posts that remain,
   * in post order, a post's natural kind preferred where one
   * stands free. A sample never stands in a held post: the
   * hand that is replaced steps back to the next empty post
   * while one stands, and once every post is held or filled,
   * each further arrival takes a sample out of the room's
   * work one for one — replaced post by post, as Aaron ruled. */
  function castAtWorkFor({ crew, cast } = {}) {
    const held = new Set((Array.isArray(crew) ? crew : []).map((c) => c.station));
    const free = (Array.isArray(cast) ? cast : []).slice();
    const out = [];
    for (const postDef of CAST_POSTS) {
      if (postDef.covers && held.has(postDef.covers)) continue;
      if (!free.length) break;
      let idx = postDef.preferKind
        ? free.findIndex((m) => m.kind === postDef.preferKind)
        : -1;
      if (idx < 0) idx = 0;
      const [member] = free.splice(idx, 1);
      out.push(Object.freeze({
        name: member.name,
        kind: member.kind,
        post: postDef.post,
        line: castLine(member, postDef),
      }));
    }
    return Object.freeze(out);
  }

  /* One station's work, in plain words, from the room's own
   * contents — what the record says that post is doing now.
   * This is what a tap on a crew Spark shows (the Universal
   * Spark, slice 1: tap a crew Spark and it shows its station's
   * work from the real record). Composed only from the frozen
   * contents and the shown day; where the record holds nothing
   * for a post, the line says the post's own work plainly and
   * invents no more. `station` takes a crew station (fire,
   * keeper-round, years) or a cast post (lectern is the
   * keeper-round's post; planters, practice, porthole and
   * day-desk are the room's standing posts). */
  function stationWorkFor(station, contents, shown) {
    const c = contents || {};
    const embers = c.embers || { count: 0, gildedCount: 0 };
    const cards = Array.isArray(c.cards) ? c.cards : [];
    const goods = Array.isArray(c.goods) ? c.goods : [];
    switch (station) {
      case "fire":
        return embers.count
          ? `At the fire: ${embers.count} witnessed day${embers.count === 1 ? "" : "s"} banked as embers in the fire${embers.gildedCount ? `, ${embers.gildedCount} of them gilded` : ""}. The fire is the keeper's witnessed days, and tending it is this post's work.`
          : "At the fire: the fire is the keeper's witnessed days. None stand banked yet, and tending the unlit count is this post's work.";
      case "keeper-round":
      case "lectern": {
        const cardLine = cards.length
          ? `${cards.length} card${cards.length === 1 ? "" : "s"} rest on the lectern, the First Card first.`
          : "The lectern stands ready for the First Card.";
        const goodsLine = goods.length
          ? `${goods.length} carried thing${goods.length === 1 ? "" : "s"} ${goods.length === 1 ? "rests" : "rest"} on the shelves.`
          : "The shelves stand empty.";
        return `On the lectern round: ${cardLine} ${goodsLine}`;
      }
      case "years": {
        const worlds = Array.isArray(c.roadWorlds) ? c.roadWorlds : [];
        return "At the years' line: keeping the line from a day to the same day in other years."
          + (worlds.length ? ` The road's worlds aboard: ${worlds.join(", ")}.` : "");
      }
      case "planters": {
        const m = c.todayMoon;
        return m && m.n
          ? `At the planters: the Garden's thirteen Moons stand in their rings. Today's Moon is ${m.n}${m.name ? ` · ${m.name}` : ""}${m.practice ? ` — its practice: ${m.practice}` : ""}.`
          : "At the planters: the Garden's thirteen Moons stand in their rings.";
      }
      case "practice":
        return c.practiceToday === true
          ? "At the practice stone: today stands in practice."
          : c.practiceToday === false
            ? "At the practice stone: no practice stands on today yet."
            : "At the practice stone: the keeper's practice days are kept here.";
      case "porthole": {
        const m = c.shownMoon;
        return m && m.n
          ? `At the porthole: the shown Moon stands there — Moon ${m.n}${m.name ? ` · ${m.name}` : ""}.`
          : "At the porthole: the Sphere itself, seen from inside.";
      }
      case "day-desk":
        return shown && shown.patternDay
          ? `At the day desk: the shown day stands open — Moon ${shown.moon} · Day ${shown.moonDay} · Pattern Day ${shown.patternDay}.`
          : "At the day desk: the day the Sphere shows stands open here.";
      default:
        return "At work at their post.";
    }
  }

  /* Everything the room holds, as plain data — the record's
   * contents and nothing else. The tests pin this shape: the
   * room is the record, so what is counted here is what stands
   * there. */
  function roomContentsFor({ sparkRecord, wholeRecord, genesisPd, shownYear, recordYear, team, seed, moonsData, todayMoon, shownMoon, todayPatternDay, cast, rota } = {}) {
    const embers = embersFor({ record: sparkRecord, shownYear, recordYear, genesisPd });
    const cards = wholeRecord && wholeRecord.cards ? Object.keys(wholeRecord.cards) : [];
    const goods = wholeRecord && wholeRecord.goods
      ? Object.entries(wholeRecord.goods).map(([id, origin]) => ({ id, origin }))
      : [];
    const honours = wholeRecord && Array.isArray(wholeRecord.honours)
      ? wholeRecord.honours.slice()
      : [];
    const wardrobe = wholeRecord && wholeRecord.wardrobe
      ? Object.keys(wholeRecord.wardrobe)
      : [];
    // The crew: the roster's joins, each friend re-grown from
    // the keeper's seed where a cradle knows its role. A role
    // with no cradle is carried whole and named in words —
    // never drawn, because a drawn figure would be invented.
    const crew = (Array.isArray(team) ? team : []).map((entry) => {
      const mate = deriveMate(seed != null ? seed : null, entry);
      return Object.freeze({
        role: entry.role,
        world: entry.world,
        title: mateTitle(entry.role),
        place: matePlace(entry.role, entry.world),
        station: stationForRole(entry.role),
        mate: mate ? Object.freeze(mate) : null,
        line: crewLine(entry, seed != null ? seed : null),
      });
    });
    const moonOf = (n) => {
      if (!Number.isInteger(n) || n < 1) return null;
      const rec = Array.isArray(moonsData) ? moonsData[n - 1] : null;
      return Object.freeze({
        n,
        name: rec && rec.name ? String(rec.name) : null,
        element: rec && rec.element ? String(rec.element) : null,
        practice: rec && rec.practice ? String(rec.practice) : null,
      });
    };
    const practiced = sparkRecord ? validDays(sparkRecord.practiceDays) : [];
    return Object.freeze({
      hasSpark: Boolean(sparkRecord),
      embers: Object.freeze({
        days: Object.freeze(embers.days.slice()),
        gilded: Object.freeze(embers.gilded.slice()),
        count: embers.days.length,
        gildedCount: embers.gilded.length,
        bare: embers.bare,
        reason: embers.reason,
      }),
      cards: Object.freeze(cards.slice()),
      firstCardId: cards.length ? cards[0] : null,
      honours: Object.freeze(honours),
      goods: Object.freeze(goods.map((g) => Object.freeze(g))),
      wardrobe: Object.freeze(wardrobe.slice()),
      crew: Object.freeze(crew),
      // The starter crew: the sample cast at the posts the
      // record crew does not hold (Aaron's rulings, Nov 29,
      // 2026). A separate company from the crew by design —
      // samples are never record, never crew, never the
      // keeper's Spark.
      cast: castAtWorkFor({ crew, cast }),
      roadWorlds: Object.freeze(crew.map((c) => c.world).sort((a, b) => a - b)),
      practiceToday: sparkRecord && Number.isInteger(todayPatternDay)
        ? practiced.includes(todayPatternDay)
        : null,
      // The household's work (Dec 3, 2026): the feeding rota
      // read from the one planner timeline, or null while the
      // planner has not been read — the desks speak of feeding
      // only from a read rota, never from an unread one.
      rota: rota || null,
      todayMoon: moonOf(todayMoon),
      shownMoon: moonOf(shownMoon),
    });
  }

  /* The ship's log, kept at the lectern (Aaron's adopted
   * ideas, Nov 29, 2026): the keeper's witnessed days and what
   * the record holds, in plain words. Read from the record
   * alone — a surface may show it, nothing here writes it. */
  function shipsLogFor({ sparkRecord, wholeRecord, sparkName } = {}) {
    if (!sparkRecord) {
      return ["The log stands unwritten — the hearth is lit, and waiting for its keeper."];
    }
    const lines = [];
    const kept = validDays(sparkRecord.daysSeen).length;
    const practiced = validDays(sparkRecord.practiceDays).length;
    lines.push(`${sparkName || "Your Spark"} stands aboard, crew of this ship.`);
    lines.push(kept === 1
      ? "1 day witnessed — 1 ember banked in the fire."
      : `${kept} days witnessed — ${kept} embers banked in the fire.`);
    if (practiced) {
      lines.push(practiced === 1 ? "1 day stood in practice." : `${practiced} days stood in practice.`);
    }
    if (sparkRecord.bornCivil) {
      lines.push(`Aboard since ${String(sparkRecord.bornCivil).slice(0, 10)} — the day this Spark was met.`);
    }
    const cards = wholeRecord && wholeRecord.cards ? Object.keys(wholeRecord.cards) : [];
    if (cards.length) {
      lines.push(cards.length === 1
        ? "1 card rests on the lectern — the First Card."
        : `${cards.length} cards rest on the lectern, the First Card first.`);
    }
    const honours = wholeRecord && Array.isArray(wholeRecord.honours) ? wholeRecord.honours : [];
    if (honours.length) {
      lines.push(`${honours.length} honour${honours.length === 1 ? "" : "s"} burn at the rim: ${honours.map(plainId).join(", ")}.`);
    }
    const goods = wholeRecord && wholeRecord.goods ? Object.keys(wholeRecord.goods) : [];
    if (goods.length) {
      lines.push(`${goods.length} carried thing${goods.length === 1 ? "" : "s"} rest at the plate's edge.`);
    }
    return lines;
  }

  /* ── The Hearth's life: the household's work, the welcome,
   * the remembering (Dec 3, 2026). Pure derivations, like
   * everything above: record in, plain words out. ─────────── */

  const ARRIVAL_KEY = "sof.hearth.arrival.v1";
  const REMEMBERED_KEY = "sof.hearth.remembered.v1";

  /* Civil-date arithmetic on ISO days, in UTC — the planner's
   * own day grain. */
  const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTH_NAMES = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];

  function parseIsoDay(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Number.isNaN(ms) ? null : ms;
  }

  function isoDay(ms) {
    return new Date(ms).toISOString().slice(0, 10);
  }

  function addDaysIso(iso, n) {
    const ms = parseIsoDay(iso);
    return ms == null ? null : isoDay(ms + n * 86400000);
  }

  /* "Friday, December 4" — the schedule core's civil words,
   * restated so these derivations stand alone in the proofs. */
  function civilLabelFor(iso) {
    const ms = parseIsoDay(iso);
    if (ms == null) return String(iso || "");
    const d = new Date(ms);
    return `${WEEKDAY_NAMES[d.getUTCDay()]}, ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCDate()}`;
  }

  /* An entry of the planner's timeline (the schedule core's
   * planLine shape: title, civilDate, time) is feeding work
   * when its title speaks of feeding — the rota is written in
   * the keeper's own words, and the door's proposal is titled
   * from them. "Feedback" is not feeding: the word must stand
   * whole. */
  function isFeedingEntry(entry) {
    if (!entry || entry.status === "cancelled") return false;
    return /\bfeed(ing)?\b/i.test(String(entry.title || ""));
  }

  function feedingEntryLine(entry) {
    const title = String(entry.title || "Untitled");
    return entry.time ? `${title} — ${entry.time}` : title;
  }

  /* The rota read from the ONE timeline: today's feeding, and
   * the week standing from today (today + six days), each day
   * named in civil words. Entries are the schedule core's
   * timeline entries — the same read the door's panel makes.
   * Days with no feeding written stand in the week as empty;
   * the words name only what stands. */
  function feedingRotaFor(entries, todayCivil) {
    if (!Array.isArray(entries) || !parseIsoDay(todayCivil)) return null;
    const feeding = entries.filter(isFeedingEntry);
    const byDay = new Map();
    for (const e of feeding) {
      if (!e.civilDate) continue;
      const list = byDay.get(e.civilDate) || [];
      list.push(Object.freeze({ title: String(e.title || "Untitled"), time: e.time || null }));
      byDay.set(e.civilDate, list);
    }
    const week = [];
    for (let i = 0; i < 7; i++) {
      const civilDate = addDaysIso(todayCivil, i);
      week.push(Object.freeze({
        civilDate,
        label: civilLabelFor(civilDate),
        // The timeline's own order stands — the rota re-sorts
        // nothing the one read already ordered.
        entries: Object.freeze((byDay.get(civilDate) || []).slice()),
      }));
    }
    const today = week[0].entries;
    return Object.freeze({
      todayCivil,
      today: Object.freeze(today.slice()),
      week: Object.freeze(week),
      weekCount: week.reduce((n, d) => n + d.entries.length, 0),
      daysWith: week.filter((d) => d.entries.length).length,
    });
  }

  /* Today's feeding, read plainly at the fire. */
  function feedingTodayLine(rota) {
    if (!rota) return null;
    if (!rota.today.length) return "No feeding stands written for today.";
    return `Today's feeding: ${rota.today.map(feedingEntryLine).join("; ")}.`;
  }

  /* The week's rota, as the log desk keeps it: one line per
   * day that carries feeding, in the day's own words. */
  function feedingWeekLines(rota) {
    if (!rota) return [];
    const lines = [];
    for (const day of rota.week) {
      if (!day.entries.length) continue;
      lines.push(`${day.label} — ${day.entries.map(feedingEntryLine).join("; ")}.`);
    }
    if (!lines.length) return ["The feeding rota stands empty this week — nothing written."];
    return [`The feeding rota, this week:`, ...lines];
  }

  /* The arrival mark, taken: the seating roads (the passport
   * door's move-in, the account record's restore) leave it in
   * the session store; the Hearth takes it only when its seed
   * is the seed of the Spark actually standing — a stale or
   * foreign mark is cleared silently and greets no one. The
   * take removes the key: the welcome is spent once. */
  function takeArrivalMark(store, seed) {
    if (!store || typeof store.getItem !== "function") return null;
    let raw = null;
    try { raw = store.getItem(ARRIVAL_KEY); } catch { return null; }
    if (!raw) return null;
    try { store.removeItem?.(ARRIVAL_KEY); } catch { /* the take stands */ }
    let mark = null;
    try { mark = JSON.parse(raw); } catch { return null; }
    if (!mark || !seed || mark.seed !== seed) return null;
    return Object.freeze({
      name: mark.name ? String(mark.name) : null,
      via: mark.via === "account" ? "account" : "passport",
    });
  }

  /* The welcome, spoken at the fire and kept in the log for
   * the visit. The fire's colours are the standing tint
   * reading of the record; the line names what already stands. */
  function welcomeLineFor({ name, via } = {}) {
    const who = name ? String(name) : "Your Spark";
    const road = via === "account"
      ? "was seated here from your account"
      : "came in by passport";
    return `Welcomed home at the fire: ${who} ${road}, whole, with everything it carries — the fire burns in its colours.`;
  }

  /* The days the fire has already spoken, by seed — the room's
   * memory of its own speech (see the storage law in the
   * header). A different Spark's spoken days are its own. */
  function spokenDaysFor(store, seed) {
    if (!store || typeof store.getItem !== "function" || !seed) return [];
    try {
      const all = JSON.parse(store.getItem(REMEMBERED_KEY) || "{}");
      return validDays(all && all[String(seed)]);
    } catch { return []; }
  }

  function markDaySpoken(store, seed, patternDay) {
    if (!store || typeof store.setItem !== "function" || !seed) return false;
    if (!Number.isInteger(patternDay) || patternDay < 1 || patternDay > 364) return false;
    try {
      const all = JSON.parse(store.getItem(REMEMBERED_KEY) || "{}") || {};
      const days = validDays(all[String(seed)]);
      if (!days.includes(patternDay)) days.push(patternDay);
      all[String(seed)] = days.slice(-364);
      store.setItem(REMEMBERED_KEY, JSON.stringify(all));
      return true;
    } catch { return false; }
  }

  /* The remembering's pick: one witnessed day from the
   * keeper's own record — never today, never a day already
   * spoken — chosen by the seeded rotation the room's other
   * growth uses (seed + the civil day), so the choice is
   * reproducible and declared, never dressed as knowledge.
   * No eligible day: null, and the fire says nothing. */
  function rememberingPickFor({ record, genesisPd, todayPatternDay, moonsData, spokenDays, seedText, todayCivil } = {}) {
    if (!record) return null;
    const spoken = new Set(Array.isArray(spokenDays) ? spokenDays : []);
    const days = validDays(record.daysSeen)
      .filter((d) => d !== todayPatternDay && !spoken.has(d));
    if (!days.length) return null;
    const rand = mulberry32(hashString(
      `hearth-remembering:${String(seedText || record.seed || "hearth")}:${String(todayCivil || "")}`));
    const patternDay = days[Math.floor(rand() * days.length) % days.length];
    const moon = Math.ceil(patternDay / 28);
    const moonDay = ((patternDay - 1) % 28) + 1;
    const rec = Array.isArray(moonsData) ? moonsData[moon - 1] : null;
    return Object.freeze({
      patternDay,
      moon,
      moonDay,
      moonName: rec && rec.name ? String(rec.name) : null,
      practice: validDays(record.practiceDays).includes(patternDay),
      birth: Number.isInteger(genesisPd) && genesisPd === patternDay,
    });
  }

  /* The remembering, in plain words: the day named, and what
   * stands on it — from the record alone. standingTitles are
   * the planner entries standing on that day, read by the
   * browser half through the same timeline as the rota. */
  function rememberingLineFor(pick, standingTitles) {
    if (!pick) return null;
    const moonWords = pick.moonName
      ? `Moon ${pick.moon} · ${pick.moonName}, Day ${pick.moonDay}`
      : `Moon ${pick.moon} · Day ${pick.moonDay}`;
    let line = `The fire remembers: Pattern Day ${pick.patternDay} — ${moonWords} — stands witnessed in your keeping.`;
    if (pick.practice) line += " Its ember burns gold — a practice day.";
    if (pick.birth) line += " It is the day this Spark was met.";
    const titles = (Array.isArray(standingTitles) ? standingTitles : [])
      .map((t) => String(t || "")).filter(Boolean);
    if (titles.length) line += ` Standing on it: ${titles.join("; ")}.`;
    return line;
  }

  function moonElementFor(moon, moonsData) {
    const list = Array.isArray(moonsData) ? moonsData : [];
    const rec = list[Number(moon) - 1];
    return rec && rec.element ? rec.element : null;
  }

  function moonTintHex(moon, moonsData) {
    const element = moonElementFor(moon, moonsData);
    const el = element && ELEMENT_COLORS[element] ? ELEMENT_COLORS[element] : null;
    if (!el) return COLORS.centerGlow;
    // The renderer's own measure: the held light leans 35%
    // toward the Moon's identity colour.
    return mixHex(0xffd080, el, 0.35);
  }

  /* ── The extension (browser half) ─────────────────────────── */

  const state = {
    context: null,
    group: null,
    parts: {},
    doors: { core: null, whole: null, cards: null, goodsNames: null },
    doorsPromise: null,
    sparkRecord: null,
    companion: null,
    stageIndex: 0,
    wholeRecord: null,
    genesisPd: null,
    contents: null,
    contentsKey: "",
    shownKey: "",
    shown: null,
    centreActive: false,
    marker: null,
    markerWrap: null,
    markerShown: false,
    markerX: null,
    markerY: null,
    sparkSpokenThisVisit: false,
    ring: { active: false, startedAt: 0 },
    roam: { leg: 0, from: null, to: null, startedAt: 0, legMs: 0, dwellUntil: 0, greeting: false },
    recordHandler: null,
    disposed: false,
    // The room (Aaron's correction, Nov 29, 2026): the roster
    // read from the record text, the room's standing, and the
    // crew's page-session seen-state — the arrival seam's
    // surface-local progress, held in memory only, because
    // this extension writes nothing.
    team: [],
    roomGroup: null,
    roomDyn: null,
    roomStanding: false,
    // The inside view (Dec 3, 2026): the camera's side of the
    // bars, watched in render(), and whether the zoom road —
    // not a door visit — is what stood the room this time.
    zoomInside: false,
    stoodByZoom: false,
    // The Spark's flight out (Dec 3, 2026): on leaving, the
    // figure walks one last leg to the room's door and is
    // gone; this flag is that leg's mark, read in updateRoam.
    sparkExit: false,
    seenCrew: new Set(),
    crewGroup: null,
    // The plate watch (Dec 15, 2026): the crew group's home
    // on the plate while the room is not standing. The one
    // crew group moves between this group and the room —
    // one standing of each figure, never two.
    plateCrewGroup: null,
    crewParts: [],
    cast: [],
    castCompanions: new Map(),
    arrivalsPending: [],
    settleTimer: null,
    // The Hearth's life (Dec 3, 2026): the household read
    // (the planner timeline + the rota derived from it, null
    // until read), the welcome waiting from a seating, the
    // welcome line the log keeps for the visit, this visit's
    // remembering spent or not, and the voice element the
    // fire speaks through (text only — the heart adds no
    // sound, as its papers rule).
    timeline: null,
    rota: null,
    householdPromise: null,
    arrivalWelcome: null,
    arrivalLogLine: null,
    rememberedThisVisit: false,
    voiceEl: null,
    voiceTimer: null,
    welcomeTimer: null,
    rememberTimer: null,
    seatedHandler: null,
  };

  /* The plate round is retired (Aaron's direction, Dec 3,
   * 2026). The keeper's Spark once roamed a small circuit of
   * the hub plate in the outside view — fire, lectern, rim —
   * and stood parked by the fire when motion was stilled.
   * That standing was a second, parked rendering of the
   * keeper's Spark living inside the Hearth, and it is gone:
   * the Spark stands at the heart only in the room, in
   * motion — in through the door, at work on the room's
   * round, and out again when the keeper leaves. The room's
   * door post (the crew's own arrival point, at the Exit
   * door's angle) is where its flights begin and end. */
  const ROOM_DOOR_WAYPOINT = Object.freeze(
    { name: "door", angle: 0, radius: 0.52, dwellMs: 0, face: "centre" });

  /* ── The room's shape (Aaron's correction) ────────────────
   * The floor stops inside the wooden band's inner rail
   * (0.615); the stations stand at 0.47; the planters ring
   * the floor's edge at 0.545; the keeper's Spark walks its
   * round just inside the stations, at 0.40. The eye settles
   * to standing height (phi 1.08) once the centre flight
   * lands. Zoom-to-centre entry is ARMED — Aaron ruled the
   * zoom question on Nov 29, 2026 (17:41 PST, confirming
   * the delegated call of 17:01 PST): zoom-to-day comes
   * out, tap opens the day, and zoom-in's only destination
   * is the centre. The arming below arms once the keeper
   * has stood at a normal distance (dist > 1.5) and opens
   * when they fly inside the centre distance (dist <=
   * 0.95): a drag never moves dist at all, and pinch travel
   * that stops at a normal viewing distance never reaches
   * the threshold. The switch stays as the one named place
   * the entry can be stood down from. Entries: the zoom,
   * the button, the Companions doorway and window, and the
   * address. */
  const ZOOM_ENTRY_ENABLED = true;
  const STANDING_PHI = 1.08;
  const ROOM_FLOOR_Y = 0.0012;
  const ROOM_FLOOR_R = 0.58;
  const ROOM_STATION_R = 0.47;
  const ROOM_PLANTER_R = 0.545;
  const ROOM_SPARK_R = 0.40;
  const ROOM_SPARK_SCALE = 1.9;

  const ROOM_STATIONS = Object.freeze([
    Object.freeze({ id: "lectern", name: "The lectern", angle: 2.25 }),
    Object.freeze({ id: "log-desk", name: "The log desk", angle: 2.95 }),
    Object.freeze({ id: "shelves", name: "The shelves", angle: 1.55 }),
    Object.freeze({ id: "planters", name: "The planters", angle: 3.85 }),
    Object.freeze({ id: "practice", name: "The practice stone", angle: 0.55 }),
    Object.freeze({ id: "porthole", name: "The porthole", angle: -0.35 }),
    Object.freeze({ id: "day-desk", name: "The day desk", angle: -1.15 }),
    Object.freeze({ id: "years", name: "The years' line", angle: 3.55 }),
    Object.freeze({ id: "exit", name: "The Exit door", angle: 0.0 }),
  ]);

  function roomStation(id) {
    return ROOM_STATIONS.find((s) => s.id === id) || null;
  }

  /* The keeper's Spark's round of the room: each stop stands
   * just inside its station, facing the work. */
  const ROOM_WAYPOINTS = [
    { name: "fire", angle: -0.7, radius: 0.10, dwellMs: 5200, face: "centre" },
    { name: "lectern", angle: 2.25, radius: ROOM_SPARK_R, dwellMs: 3600, face: "out" },
    { name: "log-desk", angle: 2.95, radius: ROOM_SPARK_R, dwellMs: 3200, face: "out" },
    { name: "shelves", angle: 1.55, radius: ROOM_SPARK_R, dwellMs: 3200, face: "out" },
    { name: "planters", angle: 3.85, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
    { name: "practice", angle: 0.55, radius: ROOM_SPARK_R, dwellMs: 2800, face: "out" },
    { name: "day-desk", angle: -1.15, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
    { name: "porthole", angle: -0.35, radius: ROOM_SPARK_R, dwellMs: 3400, face: "out" },
    { name: "years", angle: 3.55, radius: 0.44, dwellMs: 4200, face: "rim" },
  ];

  function storage(root) {
    try { return root.localStorage || null; } catch { return null; }
  }

  function loadScript(root, src, marker) {
    return new Promise((resolve) => {
      if (root.document.querySelector(`script[data-hearth-centre="${marker}"]`)) {
        resolve(true);
        return;
      }
      const s = root.document.createElement("script");
      s.src = src;
      s.async = false;
      s.setAttribute("data-hearth-centre", marker);
      s.onload = () => resolve(true);
      s.onerror = () => resolve(false);
      root.document.head.appendChild(s);
    });
  }

  /* The record doors, loaded by the module itself so the page
   * shell carries exactly one added line (P3): the Whole
   * Record port and the card registry are pure APIs, set on
   * the page the way the companion layer sets its families. */
  function ensureDoors(root) {
    if (state.doorsPromise) return state.doorsPromise;
    state.doorsPromise = (async () => {
      if (!root.SparkWholeRecord) {
        await loadScript(root, "assets/js/spark-whole-record.js?v=20261127-1", "whole-record");
      }
      if (!root.CodexCards) {
        await loadScript(root, "assets/js/codex-cards.js?v=20261129-1", "codex-cards");
      }
      state.doors.whole = root.SparkWholeRecord || null;
      state.doors.cards = root.CodexCards || null;
      /* The goods catalogue rides the packed road (the
       * Living Site strike, Dec 23, 2026): spark-goods has
       * stood in the packed store since the packing strike
       * (190,740 B plain, 131,110 B packed), and every other
       * reader of it — the shop, the shelves, the account
       * home — fetches through the packed client, which
       * falls back to the plain file on any refusal. This
       * centre fetched the plain file raw, the one bypass
       * left; it now loads the client the same on-demand
       * way it loads its other doors and fetches through
       * it, the plain road standing as the fallback it is
       * everywhere else. */
      if (!root.CodexPackedData) {
        await loadScript(root, "assets/js/packed-data.js", "packed-data");
      }
      try {
        const res = root.CodexPackedData
          ? await root.CodexPackedData.fetch("assets/data/spark-goods.json")
          : await root.fetch("assets/data/spark-goods.json");
        if (res && res.ok) {
          const data = await res.json();
          const names = new Map();
          for (const item of data.items || []) {
            if (item && item.id) names.set(item.id, item.name || item.id);
          }
          state.doors.goodsNames = names;
        }
      } catch { /* the ids themselves still speak */ }
      return state.doors;
    })();
    return state.doorsPromise;
  }

  function readRecords(root) {
    const Core = root.SparkCompanion || null;
    state.doors.core = Core;
    let sparkRecord = null;
    const store = storage(root);
    if (Core && store) {
      try {
        const raw = store.getItem(Core.STORAGE_KEY || "sof.spark.v1");
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && Core.parseSeed(parsed.seed)) {
          sparkRecord = typeof Core.normalizeRecord === "function"
            ? Core.normalizeRecord(parsed)
            : parsed;
        }
      } catch { sparkRecord = null; }
    }
    state.sparkRecord = sparkRecord;
    state.companion = sparkRecord && Core ? Core.generate(sparkRecord.seed) : null;
    // The sample cast, grown by the stall's road from the
    // fixed seeds — in memory only, never written anywhere.
    // The plain entries feed the contents; the companions are
    // kept by name for the drawing.
    state.cast = sampleCastFor(Core);
    state.castCompanions = new Map();
    if (Core && state.cast.length) {
      for (let k = 0; k < state.cast.length; k++) {
        try {
          const companion = Core.generate(sampleSeedFor(Core, SAMPLE_KIND_INDICES[k]));
          if (companion) state.castCompanions.set(state.cast[k].name, companion);
        } catch { /* that member is named in words, not drawn */ }
      }
    }
    if (sparkRecord && Core && state.companion) {
      const stage = Core.stageOf(sparkRecord, state.companion);
      state.stageIndex = stage && Number.isInteger(stage.index) ? stage.index : 0;
    } else {
      state.stageIndex = 0;
    }
    // The birth day's Pattern position, through the canonical
    // cursor — a reading only; the cursor is never moved.
    state.genesisPd = null;
    if (sparkRecord && sparkRecord.bornCivil && root.SOFTemporalCursor?.resolvePosition) {
      try {
        const pos = root.SOFTemporalCursor.resolvePosition(new Date(sparkRecord.bornCivil));
        const pd = Number(pos?.dayOfPatternYear || 0);
        if (pd >= 1 && pd <= 364) state.genesisPd = pd;
      } catch { state.genesisPd = null; }
    }
    let wholeRecord = null;
    let wholeText = null;
    if (state.doors.whole && store) {
      try {
        wholeText = state.doors.whole.readStored(store);
        if (wholeText) wholeRecord = state.doors.whole.parse(wholeText, Core);
      } catch { wholeRecord = null; wholeText = null; }
    }
    // The seal's law (PR #414): a record whose seal does not
    // check out is damaged, and damaged goods are never
    // presented as true. The centre furnishes nothing from a
    // damaged record — the fire and the Spark stand; the
    // lectern, honours, and goods wait for a whole record.
    // Legacy (unsealed) records are never refused.
    if (wholeRecord && wholeRecord.sealState === "damaged") {
      wholeRecord = null;
    }
    state.wholeRecord = wholeRecord;
    // The roster rides the record's own text (#T:), read only
    // once the record stands whole — a damaged sealed record
    // furnishes no crew, as it furnishes nothing at this door.
    state.team = wholeRecord && wholeText
      ? parseTeam(teamSectionText(wholeText))
      : [];
    // The welcome (Dec 3, 2026): a seating on another page
    // (the passport door's move-in, the account's restore)
    // leaves the Hearth a mark in the session store. It is
    // taken only when the Spark it names is the Spark
    // actually standing here, and it waits in the room until
    // the keeper next enters — the greeting is the Hearth's,
    // and it is spent nowhere else.
    if (sparkRecord && !state.arrivalWelcome) {
      try {
        const mark = takeArrivalMark(root.sessionStorage, sparkRecord.seed);
        if (mark) state.arrivalWelcome = mark;
      } catch { /* no session store — the live road still speaks */ }
    }
  }

  function shownFromContext(context) {
    const model = context?.model || {};
    const pos = model.selectedPatternPosition || model.todayPatternPosition || null;
    const today = model.todayPatternPosition || null;
    return {
      patternDay: Number(pos?.dayOfPatternYear || 0) || null,
      moon: Number(pos?.moon || 0) || null,
      moonDay: Number(pos?.day ?? pos?.moonDay ?? 0) || null,
      patternYear: Number(pos?.patternYear || context?.selectedYear || 0) || null,
      selectedYear: Number(context?.selectedYear || pos?.patternYear || 0) || null,
      todayPatternDay: Number(today?.dayOfPatternYear || 0) || null,
      todayMoon: Number(today?.moon || 0) || null,
      todayMoonDay: Number(today?.day ?? today?.moonDay ?? 0) || null,
      todayYear: Number(today?.patternYear || 0) || null,
      archetype: Array.isArray(pos?.dayArchetype) ? pos.dayArchetype : null,
      summary: pos,
    };
  }

  function refreshContents(root, context) {
    const shown = shownFromContext(context);
    state.shown = shown;
    const seed = state.wholeRecord && state.wholeRecord.seed
      ? state.wholeRecord.seed
      : (state.sparkRecord ? state.sparkRecord.seed : null);
    const contents = roomContentsFor({
      sparkRecord: state.sparkRecord,
      wholeRecord: state.wholeRecord,
      genesisPd: state.genesisPd,
      // The record's years are Pattern years. The renderer's
      // selectedYear is the civil year (2026 while the Pattern
      // year is 1 — proven in a real browser, Nov 30, 2026);
      // read against the record it never matched, and the
      // banked embers stood bare. The shown position's own
      // Pattern year is the record-facing year.
      shownYear: shown.patternYear || shown.selectedYear,
      recordYear: shown.todayYear,
      team: state.team,
      seed,
      cast: state.cast || [],
      rota: state.rota,
      moonsData: root.PatternCalendarData?.moons || null,
      todayMoon: shown.todayMoon,
      shownMoon: shown.moon,
      todayPatternDay: shown.todayPatternDay,
    });
    const key = [
      contents.hasSpark ? state.sparkRecord.seed : "none",
      contents.embers.days.join(","),
      contents.embers.gilded.join(","),
      contents.cards.join(","),
      contents.honours.join(","),
      contents.goods.map((g) => `${g.id}=${g.origin}`).join(","),
      contents.crew.map((c) => `${c.role}@${c.world}`).join(","),
      contents.cast.map((c) => `${c.name}@${c.post}`).join(","),
      contents.rota
        ? contents.rota.week.map((d) => `${d.civilDate}:${d.entries.map((e) => e.title).join(",")}`).join(";")
        : "rota-unread",
      contents.practiceToday === null ? "?" : contents.practiceToday ? "1" : "0",
      contents.todayMoon ? contents.todayMoon.n : 0,
      shown.selectedYear || 0,
      // Today's own coordinates: the gold thread is rebuilt
      // when the day itself turns over.
      shown.todayPatternDay || 0,
      shown.todayYear || 0,
    ].join("|");
    const changed = key !== state.contentsKey;
    state.contents = contents;
    state.contentsKey = key;
    return changed;
  }

  /* ── The household read (Dec 3, 2026) ─────────────────────── */

  /* Today, in the civil grain the planner keeps: the device's
   * day at local midnight (Aaron, Nov 26, 2026 — one day,
   * midnight, everywhere), read the way the schedule plane
   * reads it. */
  function todayCivil(root) {
    try {
      let timeZone = "UTC";
      try { timeZone = root.Intl?.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
      const s = root.PatternCalendar?.fromCivilDate?.({ date: new Date(), timeZone, boundaryMode: "sunset" });
      if (s && s.civilDate) return s.civilDate;
    } catch { /* fall through */ }
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /* The planner timeline, read through the same doors the
   * door's panel reads: CodexLivingPlanner's records through
   * SparkScheduleCore's timeline, the rota derived from that
   * one read. Fail-soft throughout — an unreadable planner is
   * an unread rota (null), never an empty one, and the desks
   * say nothing of feeding until a read lands. */
  function loadHousehold(root, force = false) {
    if (state.householdPromise && !force) return state.householdPromise;
    if (!root.document) return Promise.resolve();
    state.householdPromise = (async () => {
      try {
        if (!root.SparkScheduleCore) {
          await loadScript(root, "assets/js/spark-schedule-core.js?v=20261124-2", "schedule-core");
        }
        if (!root.CodexLivingPlanner) {
          await loadScript(root, "assets/js/life-atlas/life-atlas-planner.js?v=20260819-b750", "living-planner");
        }
        const SchedCore = root.SparkScheduleCore || null;
        const planner = root.CodexLivingPlanner || null;
        if (!SchedCore || !planner || typeof planner.allPlans !== "function") return;
        const plans = await planner.allPlans();
        const civil = todayCivil(root);
        const timeline = SchedCore.buildTimeline(plans || [], civil);
        state.timeline = timeline;
        state.rota = feedingRotaFor(timeline, civil);
        if (state.context && !state.disposed) {
          if (refreshContents(root, state.context)) rebuildDynamic(root, state.context);
        }
      } catch { /* the read lands when it lands; silence until then */ }
    })();
    return state.householdPromise;
  }

  /* ── The fire speaks (Dec 3, 2026) ──────────────────────────
   * A quiet line of text at the stage's edge, standing only
   * while the keeper stands in the Hearth. Text only — the
   * heart's resting state is silence, and no sound is added. */

  function ensureVoiceEl(root) {
    if (state.voiceEl) return state.voiceEl;
    const doc = root.document;
    if (!doc) return null;
    const wrap = doc.querySelector(".sphere-canvas-wrap");
    if (!wrap) return null;
    const el = doc.createElement("p");
    el.id = "hearth-centre-voice";
    el.className = "hearth-centre-voice";
    el.setAttribute("aria-live", "polite");
    el.hidden = true;
    wrap.appendChild(el);
    state.voiceEl = el;
    return el;
  }

  function speakAtFire(root, text, holdMs = 12000) {
    const el = ensureVoiceEl(root);
    if (!el || !text) return false;
    el.textContent = text;
    el.hidden = false;
    if (state.voiceTimer) { try { root.clearTimeout(state.voiceTimer); } catch { /* gone */ } }
    state.voiceTimer = root.setTimeout?.(() => {
      state.voiceTimer = null;
      if (state.voiceEl) state.voiceEl.hidden = true;
    }, holdMs) || null;
    return true;
  }

  function hushFire(root) {
    if (state.voiceTimer) {
      try { root.clearTimeout?.(state.voiceTimer); } catch { /* gone */ }
      state.voiceTimer = null;
    }
    if (state.voiceEl) state.voiceEl.hidden = true;
  }

  function clearVisitTimers(root) {
    for (const key of ["welcomeTimer", "rememberTimer"]) {
      if (state[key]) {
        try { root.clearTimeout?.(state[key]); } catch { /* gone */ }
        state[key] = null;
      }
    }
  }

  /* The visit's spoken life: a welcome waiting from a seating
   * is spoken as the greeting leg lands — the ring crosses
   * once, as on the standing law's other real acts — and the
   * line is kept for the ship's log. Otherwise, once the
   * keeper has dwelt a little, the fire may remember. */
  function armVisitSpeech(root) {
    clearVisitTimers(root);
    if (state.arrivalWelcome) {
      const wait = prefersReducedMotion(root) ? 300 : 1600;
      state.welcomeTimer = root.setTimeout?.(() => {
        state.welcomeTimer = null;
        if (!state.centreActive || !state.arrivalWelcome) return;
        const line = welcomeLineFor(state.arrivalWelcome);
        state.arrivalWelcome = null;
        state.arrivalLogLine = line;
        fireRing(root.performance?.now?.() || Date.now());
        speakAtFire(root, line);
      }, wait) || null;
      return;
    }
    state.rememberTimer = root.setTimeout?.(() => {
      state.rememberTimer = null;
      rememberOutLoud(root);
    }, 6000) || null;
  }

  function visitIsStill(root) {
    // The keeper's own quiet signals only: the host's
    // reduced-motion flag and the device's reduced-motion
    // choice. The renderer's motionMode is NOT read here:
    // it stands at "still" from load until the keeper
    // presses play, so reading it would mute the fire's
    // voice in the page's ordinary state — and the voice
    // is text, not motion.
    const ctx = state.context || {};
    return Boolean(ctx.reducedMotion)
      || prefersReducedMotion(root);
  }

  /* The fire remembers out loud (census N6): once per visit,
   * never the same day twice, silent under reduced motion —
   * and in a quiet visit nothing is marked spoken, so the
   * day keeps its turn for a livelier one. */
  function rememberOutLoud(root) {
    if (!state.centreActive || state.rememberedThisVisit) return;
    if (visitIsStill(root)) return;
    const record = state.sparkRecord;
    if (!record) return;
    const store = storage(root);
    const civil = todayCivil(root);
    const pick = rememberingPickFor({
      record,
      genesisPd: state.genesisPd,
      todayPatternDay: state.shown?.todayPatternDay,
      moonsData: root.PatternCalendarData?.moons || null,
      spokenDays: spokenDaysFor(store, record.seed),
      seedText: record.seed,
      todayCivil: civil,
    });
    if (!pick) return;
    // What stands on that day, from the same timeline the
    // rota is read from — the day's civil date by the core's
    // own road from the Pattern day.
    let titles = [];
    const SchedCore = root.SparkScheduleCore || null;
    if (SchedCore && Array.isArray(state.timeline)) {
      try {
        const anchor = SchedCore.anchorYearForCivil(civil);
        const dayCivil = anchor ? SchedCore.civilDateForPatternDay(anchor, pick.patternDay) : null;
        if (dayCivil) {
          titles = state.timeline
            .filter((e) => e.civilDate === dayCivil)
            .map((e) => e.title);
        }
      } catch { titles = []; }
    }
    const line = rememberingLineFor(pick, titles);
    if (!line) return;
    state.rememberedThisVisit = true;
    markDaySpoken(store, record.seed, pick.patternDay);
    speakAtFire(root, line, 14000);
  }

  /* The live road: a seating that lands while the keeper
   * stands on this page speaks its word at once (the seating
   * roads dispatch "sof:spark-seated" at their return
   * points) — the same welcome the session mark would have
   * brought after a reload. */
  function armSeatedWord(root) {
    if (state.seatedHandler || !root.addEventListener) return;
    state.seatedHandler = (event) => {
      if (state.disposed) return;
      const detail = event?.detail || {};
      readRecords(root);
      if (state.sparkRecord && detail.seed
        && detail.seed === state.sparkRecord.seed && !state.arrivalWelcome) {
        state.arrivalWelcome = Object.freeze({
          name: detail.name ? String(detail.name) : null,
          via: detail.via === "account" ? "account" : "passport",
        });
      }
      if (state.context && refreshContents(root, state.context)) {
        rebuildDynamic(root, state.context);
      }
      if (state.centreActive && state.arrivalWelcome) armVisitSpeech(root);
    };
    root.addEventListener("sof:spark-seated", state.seatedHandler);
  }

  /* ── Scene building ───────────────────────────────────────── */

  function lam(THREE, hex, extra = {}) {
    return new THREE.MeshStandardMaterial({
      color: hex, roughness: 0.55, metalness: 0.25, ...extra,
    });
  }

  function buildHearth(THREE) {
    const g = new THREE.Group();
    g.name = "hearth-centre-hearth";
    g.userData.hearthPick = { kind: "heart" };
    // THE FIRE STANDS AROUND THE GLOBE (Dec 12, 2026 — Aaron:
    // "The hearth is not properly showing... The hearth should
    // always just stay visible"). The fire used to burn at the
    // pin, in a cluster Ø ~0.06 under the centre globe: the
    // globe (radius 0.08, its underside ~0.039 above the plate
    // at the flame's radius) stood directly over it, so from
    // every camera the eye met a plain dome and only the
    // halo's spill showed around its base — the fire burned
    // and could not be seen. The hearth now rings the globe's
    // base on the plate: stone ring at 0.100, the ember bed an
    // annulus (0.080–0.118) whose inner edge is the globe's own
    // radius, the flames standing in it at 0.0965, the brass
    // ring at 0.117. No part of the fire stands under the
    // globe; the world-ball rests in a ring of fire at the
    // centre, lit in every state, as the law has always said.
    // The stone ring around the globe's base.
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.01, 8, 40),
      lam(THREE, COLORS.stone, { roughness: 0.9, metalness: 0.05 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = PLATE_Y + 0.002;
    g.add(ring);
    const brassRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.117, 0.004, 6, 40),
      lam(THREE, COLORS.brassDark, { metalness: 0.8, roughness: 0.4 })
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = PLATE_Y + 0.001;
    g.add(brassRing);
    // The ember bed, an annulus under the flames: the core's
    // held glow, emissive only — the heart adds no light of
    // its own.
    const bed = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.118, 40),
      new THREE.MeshBasicMaterial({ color: COLORS.centerGlow, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = PLATE_Y + 0.0015;
    // Occlusion treatment (Sphere cure, Dec 18, 2026, Fault 1):
    // the fire's transparent pieces carry standing render
    // orders above the hub plate, the globe, and the Moon
    // medallions, so the flame ring is drawn after them and
    // is never swallowed by their transparent-pass ordering;
    // depth testing itself stands, so the globe still truly
    // hides the ring's far side, as a ball in a fire should.
    bed.renderOrder = 8;
    g.add(bed);
    // Sphere polish (Nov 30, 2026): a soft pool of light under
    // the bed — the heart's glow spilled on the plate, additive
    // and faint, so the flame reads as the Sphere's lit heart
    // from across the room. One still disc; the breath ranges
    // below carry the motion.
    // Hearth presence (Dec 3, 2026): the pool is widened and
    // strengthened to do the job it was built for. Measured on
    // the standing page, the flame cluster (Ø ~0.06) stood
    // 4–8 px wide at the resting and far stops of a phone —
    // the fire was lost inside its own plate, and what read at
    // the centre was the globe and the Spark's glow, not the
    // fire. The pool now spans Ø 0.21 (inside the plate's rim
    // at 0.19 radius, inside the ember ring at 0.158) and
    // breathes with the heart in the render hook, so the fire
    // reads as a lit heart at every view and zoom stop.
    // (Dec 12, 2026: the pool widens again, to Ø 0.28 — it now
    // spills past the fire ring that stands around the globe's
    // base, so the ring of fire stands in its own pool of
    // light on the plate.)
    const halo = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 32),
      new THREE.MeshBasicMaterial({
        color: COLORS.centerGlow, transparent: true, opacity: 0.26,
        blending: THREE.AdditiveBlending, depthWrite: false
      })
    );
    halo.name = "hearth-centre-halo";
    halo.renderOrder = 9;
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = PLATE_Y + 0.0008;
    g.add(halo);
    // The flame: one instanced draw of cones, shaped by the
    // breath in the render hook. Thirteen flames stand in the
    // ring — one for each Moon the globe turns through — tall
    // enough (0.085) to lick up the globe's curve from the
    // plate and read as flames, not a rim of light, where
    // every camera can see them burn.
    const flameCount = 13;
    const flame = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.011, 0.085, 5),
      new THREE.MeshBasicMaterial({ color: COLORS.centerGlow, transparent: true, opacity: 0.9 }),
      flameCount
    );
    flame.name = "hearth-centre-flame";
    flame.renderOrder = 11;
    flame.material.depthWrite = false;
    flame.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(flame);
    return { group: g, bed, flame, flameCount, halo };
  }

  /* One mote's place on its climb: it leaves the flame,
   * spirals gently outward as it rises, and dims toward the
   * top of its climb before it begins again. rise is the
   * climb's fraction, 0 at the flame, 1 at the top. */
  function motePose(mote, rise) {
    const angle = mote.angle + rise * 0.9;
    const radius = mote.radius * (1 + rise * 0.35);
    return {
      x: Math.sin(angle) * radius,
      y: PLATE_Y + 0.02 + rise * 0.08,
      z: -Math.cos(angle) * radius,
      fade: 1 - rise * 0.72,
    };
  }

  function buildEmbers(THREE, contents, seedText) {
    const days = contents.embers.days;
    const gilded = new Set(contents.embers.gilded);
    // The rising embers ride in the same single point draw as
    // the banked ones — the draw count does not grow.
    const motes = risingEmbersFor(seedText);
    const total = days.length + motes.length;
    const positions = new Float32Array(total * 3);
    const colors = new Float32Array(total * 3);
    const emberCol = new THREE.Color(COLORS.ember);
    const goldCol = new THREE.Color(COLORS.today);
    days.forEach((day, i) => {
      // Banked in day order around the plate's edge, inside
      // the rim the renderer already draws at 0.19.
      const angle = (day / 364) * Math.PI * 2;
      const radius = 0.158 + ((day * 7) % 3) * 0.007;
      positions[i * 3] = Math.sin(angle) * radius;
      positions[i * 3 + 1] = PLATE_Y + 0.004;
      positions[i * 3 + 2] = -Math.cos(angle) * radius;
      const c = gilded.has(day) ? goldCol : emberCol;
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    });
    // The motes start at their still pose (each at its own
    // phase of the climb); the render hook walks them upward
    // from there, or holds them when the heart is still.
    const moteBase = new Float32Array(motes.length * 3);
    motes.forEach((mote, k) => {
      const i = days.length + k;
      const pose = motePose(mote, mote.phase);
      positions[i * 3] = pose.x;
      positions[i * 3 + 1] = pose.y;
      positions[i * 3 + 2] = pose.z;
      const c = mote.gold ? goldCol : emberCol;
      moteBase[k * 3] = c.r; moteBase[k * 3 + 1] = c.g; moteBase[k * 3 + 2] = c.b;
      colors[i * 3] = c.r * pose.fade;
      colors[i * 3 + 1] = c.g * pose.fade;
      colors[i * 3 + 2] = c.b * pose.fade;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.011, vertexColors: true, transparent: true, opacity: 0.95,
      sizeAttenuation: true, depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.name = "hearth-centre-embers";
    points.userData.hearthMotes = { banked: days.length, motes, base: moteBase, stillApplied: true };
    return points;
  }

  /* Walk the rising embers up their climbs (or set their
   * still pose, once, when the heart is holding still). Only
   * the mote slice of the one point draw moves; the banked
   * embers — the record — never drift. */
  function placeMotes(points, nowMs, still) {
    const data = points?.userData?.hearthMotes;
    if (!data || !data.motes.length) return;
    if (still && data.stillApplied) return;
    const pos = points.geometry.getAttribute("position");
    const col = points.geometry.getAttribute("color");
    if (!pos || !col) return;
    data.motes.forEach((mote, k) => {
      const i = data.banked + k;
      const rise = still
        ? mote.phase
        : (mote.phase + (nowMs / 1000) * mote.speed) % 1;
      const pose = motePose(mote, rise);
      pos.setXYZ(i, pose.x, pose.y, pose.z);
      col.setXYZ(
        i,
        data.base[k * 3] * pose.fade,
        data.base[k * 3 + 1] * pose.fade,
        data.base[k * 3 + 2] * pose.fade
      );
    });
    pos.needsUpdate = true;
    col.needsUpdate = true;
    data.stillApplied = still;
  }

  /* ── True seed faces at the Hearth (Aaron, Dec 6, 2026:
   * "For the hearth as well. Same thing. The sparks in the
   * hearth should be the same way. And have purpose.") ──
   * Every SparkCompanion Spark that stands in this room —
   * the keeper's own, and each of the sample cast — presents
   * its TRUE seed-born face: the one face
   * SparkCompanion.renderSVG draws from its seed, the same
   * rendering family the Oracle Room adopts, carried on a
   * small disc at the front of its room body. The room's
   * older primitive face (a cone crest, a white eye, a
   * pupil) was a stand-in: it said "a Spark" where the seed
   * itself says who. The portrait is the renderSVG figure
   * cropped to its head (the figure stands at (50, 52) in
   * its 100-box; the crop keeps the face, its markings, and
   * the crown of its bearing) and rasterized once per figure
   * into a canvas texture. The flame wrap is drawn with the
   * wrap lifted (renderSVG's wrap: 0): the keeper's figure
   * wears the room's own 3D flame, and one flame is drawn
   * once. The roster crew are not SparkCompanion companions:
   * their seed-born form is the game's cradle, re-grown draw
   * for draw in this file, and they keep it — it is their
   * true form, not a glyph. Purpose stands with every
   * figure: the keeper's Spark's job is named in
   * KEEPER_SPARK_JOB and spoken at its tap; a crew member's
   * line names their title and post, and a cast member's
   * line names their post's work — a figure with no job
   * does not stand, and none does. */
  const KEEPER_SPARK_JOB =
    "Its work at the heart: keeper of the day. It tends the fire, works the round of the stations, and speaks the day as it stands.";

  function buildTrueFace(THREE, root, companion, stage) {
    const Core = state.doors.core || root.SparkCompanion || null;
    if (!Core || typeof Core.renderSVG !== "function" || !companion) return null;
    let svg = "";
    /* The widened birth profile, worn here too (Dec 7, 2026,
     * the Oracle standard): the true face is the seed-born
     * face with its birth profile handed in, when the birth
     * module stands on the page. Without it, the drawing
     * stands exactly as it did before the widening. */
    let birth = null;
    try {
      birth = root.SparkBirth && typeof root.SparkBirth.birthFor === "function"
        ? root.SparkBirth.birthFor(companion.seed, Core) : null;
    } catch { birth = null; }
    /* The keeper's portrait wears the keeper's dress: the
     * attachment law (Dec 21, 2026) binds the Hearth centre
     * as it binds every other surface. The dress is derived
     * by the core's one gate from the centre's own sealed
     * whole record (state.wholeRecord — a damaged record
     * already stands null here and furnishes nothing), and
     * the gate itself refuses any companion whose seed is
     * not the record's own, so a cast member's portrait is
     * never dressed from the keeper's record. */
    let dress = null;
    try {
      if (state.wholeRecord && typeof Core.dressFor === "function") {
        dress = Core.dressFor({ whole: state.wholeRecord, seed: companion.seed });
      }
    } catch { dress = null; }
    try {
      svg = String(Core.renderSVG(companion, { stage: stage || 0, wrap: 0, birth, dress }) || "");
    } catch { return null; }
    const open = svg.indexOf(">");
    const close = svg.lastIndexOf("</svg>");
    if (open < 0 || close < 0 || close <= open) return null;
    const portrait =
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 22 60 60" width="256" height="256">`
      + svg.slice(open + 1, close)
      + "</svg>";
    let texture = null;
    let material = null;
    try {
      const cnv = root.document.createElement("canvas");
      cnv.width = 256;
      cnv.height = 256;
      const ctx = cnv.getContext("2d");
      if (!ctx) return null;
      texture = new THREE.CanvasTexture(cnv);
      material = new THREE.MeshBasicMaterial({
        map: texture, transparent: true, opacity: 0, depthWrite: false,
      });
      const img = new root.Image();
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0, 256, 256);
          texture.needsUpdate = true;
          material.opacity = 1;
        } catch { /* the body stands without the portrait rather than with a wrong one */ }
      };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(portrait);
    } catch { return null; }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.26, 28), material);
    disc.name = "hearth-true-face";
    return disc;
  }

  function buildSpark(THREE, root) {
    const Core = state.doors.core;
    const companion = state.companion;
    if (!companion || !Core) return null;
    const pal = companion.palette || { body: "#e8a34c", glow: "#ffd98f", accent: "#d86a3c" };
    const g = new THREE.Group();
    g.name = "hearth-centre-spark";
    const bodyHex = colorHexFor(pal.body, 0xe8a34c);
    const bodyColor = new THREE.Color(bodyHex);
    let bodyGeo;
    switch (companion.form) {
      case "shard": bodyGeo = new THREE.OctahedronGeometry(0.42); break;
      case "comet": bodyGeo = new THREE.SphereGeometry(0.4, 14, 12); break;
      case "sprout": bodyGeo = new THREE.SphereGeometry(0.38, 14, 12); break;
      case "wave": bodyGeo = new THREE.SphereGeometry(0.42, 14, 12); break;
      case "moth": bodyGeo = new THREE.SphereGeometry(0.36, 14, 12); break;
      default: bodyGeo = new THREE.SphereGeometry(0.4, 14, 12);
    }
    const body = new THREE.Mesh(bodyGeo, lam(THREE, bodyHex, {
      emissive: bodyColor.clone().multiplyScalar(0.38).getHex(),
    }));
    if (companion.form === "comet") body.scale.set(1, 0.85, 1.35);
    if (companion.form === "wave") body.scale.set(1.15, 0.72, 1);
    if (companion.form === "shard") body.scale.set(0.8, 1.25, 0.8);
    body.position.y = 0.55;
    g.add(body);
    if (companion.form === "sprout") {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 5), lam(THREE, 0x5f9c46));
      leaf.position.set(0.08, 1.05, 0);
      leaf.rotation.z = -0.4;
      g.add(leaf);
    }
    if (companion.form === "moth") {
      const wingMat = lam(THREE, colorHexFor(pal.accent, 0xd86a3c), {
        transparent: true, opacity: 0.75, side: THREE.DoubleSide,
      });
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), wingMat);
        wing.position.set(s * 0.36, 0.66, -0.05);
        wing.rotation.y = s * 0.7;
        g.add(wing);
      }
    }
    if (companion.form === "comet") {
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.7, 8),
        new THREE.MeshBasicMaterial({ color: colorHexFor(pal.glow, 0xffd98f), transparent: true, opacity: 0.55 })
      );
      tail.position.set(0, 0.55, -0.65);
      tail.rotation.x = Math.PI / 2 + 0.35;
      g.add(tail);
    }
    // The true seed-born face (Dec 6, 2026): the seed's own
    // renderSVG portrait on a disc at the body's front, in
    // place of the primitive crest and eye this figure used
    // to wear. It turns with the body, breathes with the
    // group's own motion, and is the same face the keeper
    // meets on every other surface.
    const face = buildTrueFace(THREE, root, companion, state.stageIndex);
    if (face) {
      face.position.set(0, 0.58, 0.30);
      g.add(face);
    }
    // Its glow: a soft radial sprite in its own glow colour —
    // the room's second (and last) canvas texture.
    let sprite = null;
    try {
      const cnv = root.document.createElement("canvas");
      cnv.width = cnv.height = 128;
      const ctx = cnv.getContext("2d");
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, String(pal.glow));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cnv), transparent: true, opacity: 0.5, depthWrite: false,
      }));
      sprite.scale.set(2.4, 2.4, 1);
      sprite.position.y = 0.55;
      g.add(sprite);
    } catch { sprite = null; }
    // The flame wrap, the core's own recipe: a ring of licks,
    // one instanced draw, in its glow and accent.
    let wrapMesh = null;
    const wrap = Core.wrapFor(state.sparkRecord) !== 0
      ? Core.flameWrapFor(companion, state.stageIndex)
      : null;
    if (wrap && Array.isArray(wrap.licks) && wrap.licks.length) {
      const licks = wrap.licks.slice(0, 16);
      wrapMesh = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.09, 0.3, 5),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: wrap.opacity }),
        licks.length
      );
      wrapMesh.name = "hearth-centre-wrap";
      const dummy = new THREE.Object3D();
      const glowHex = colorHexFor(pal.glow, 0xffd98f);
      const accentHex = colorHexFor(pal.accent, 0xd86a3c);
      const col = new THREE.Color();
      licks.forEach((lick, i) => {
        dummy.position.set(
          Math.sin(lick.angle) * 0.52,
          0.55 + Math.cos(lick.angle) * 0.52,
          -0.18
        );
        dummy.rotation.set(0, 0, -lick.angle * 0.35);
        const h = Math.max(0.35, lick.height / 30);
        dummy.scale.set(Math.max(0.5, lick.width / 4.4), h, 1);
        dummy.updateMatrix();
        wrapMesh.setMatrixAt(i, dummy.matrix);
        col.setHex(lick.color === "accent" ? accentHex : glowHex);
        wrapMesh.setColorAt(i, col);
      });
      if (wrapMesh.instanceColor) wrapMesh.instanceColor.needsUpdate = true;
      g.add(wrapMesh);
    }
    // The home module's own measure: size by the seed's shape,
    // grown by stage — re-based to stand in the room at the
    // room's own family measure (Dec 3, 2026). The old constant
    // (0.105) stood a grown Spark at 0.1355 on the plate and
    // 0.257 in the room: body Ø 0.206, glow Ø 0.617 — 3.4× the
    // scale of the sample cast drawn from this same geometry
    // in this same room (a fixed 0.075; crew stand ~0.09
    // tall). Aaron's word: "way too big." At the new constant
    // a first-standing Spark (size 1, stage 0) stands in the
    // room at 0.0775 — the cast's own measure — and full
    // growth (size 1, stage 2) reaches 0.118: a being visiting
    // the fire, senior to the cast, never a monument over it.
    const size = (companion.shape && companion.shape.size) || 1;
    const scale = size * (0.85 + state.stageIndex * 0.22) * 0.048;
    g.scale.setScalar(scale);
    g.userData.hearthPick = { kind: "spark" };
    return { group: g, wrapMesh };
  }

  function cardFaceTexture(THREE, root, contents) {
    // The room's first canvas texture (<= 512): the First
    // Card's face, from the album's own drawing when the card
    // registry is aboard; a parchment face with the card's
    // name, drawn plainly, when it is not.
    const cnv = root.document.createElement("canvas");
    cnv.width = 256; cnv.height = 352;
    const ctx = cnv.getContext("2d");
    const Cards = state.doors.cards;
    const firstId = contents.firstCardId;
    let cardName = firstId ? plainId(firstId) : "The First Card";
    let svg = null;
    try {
      if (Cards && firstId === "first-card" && state.sparkRecord) {
        const fc = Cards.firstCardFor(state.sparkRecord, sparkName(root));
        if (fc) { svg = Cards.firstCardArtSVG(fc); cardName = fc.name || cardName; }
      } else if (Cards && firstId) {
        const card = Cards.cardById(firstId);
        if (card) { svg = Cards.cardArtSVG(card, {}); cardName = card.name || cardName; }
      }
    } catch { svg = null; }
    const drawFallback = () => {
      ctx.fillStyle = "#d9b77c";
      ctx.fillRect(0, 0, 256, 352);
      ctx.strokeStyle = "#8a6428";
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, 236, 332);
      ctx.fillStyle = "#38220c";
      ctx.textAlign = "center";
      ctx.font = "600 25px Georgia, serif";
      const words = String(cardName).split(" ");
      let line = ""; let y = 140;
      for (const w of words) {
        if ((line + " " + w).trim().length > 14 && line) { ctx.fillText(line.trim(), 128, y); y += 32; line = ""; }
        line += " " + w;
      }
      if (line.trim()) ctx.fillText(line.trim(), 128, y);
      if (firstId === "first-card") {
        ctx.font = "italic 15px Georgia, serif";
        ctx.fillText("✦ Never tradable, never sold,", 128, 268);
        ctx.fillText("never reissued", 128, 290);
      }
    };
    drawFallback();
    const texture = new THREE.CanvasTexture(cnv);
    if (svg) {
      try {
        const img = new root.Image();
        const url = root.URL.createObjectURL(new root.Blob([svg], { type: "image/svg+xml" }));
        img.onload = () => {
          ctx.clearRect(0, 0, 256, 352);
          ctx.drawImage(img, 0, 0, 256, 352);
          texture.needsUpdate = true;
          root.URL.revokeObjectURL(url);
        };
        img.onerror = () => root.URL.revokeObjectURL(url);
        img.src = url;
      } catch { /* the parchment face stands */ }
    }
    return texture;
  }

  function sparkName(root) {
    const Core = state.doors.core;
    if (!Core || !state.sparkRecord) return null;
    try { return Core.displayName(state.sparkRecord, state.companion); } catch { return null; }
  }

  function buildLectern(THREE, root, contents) {
    if (!contents.cards.length) return null;
    const g = new THREE.Group();
    g.name = "hearth-centre-lectern";
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8 });
    const brass = lam(THREE, COLORS.brass, { metalness: 0.8, roughness: 0.4 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.016), wood);
    post.position.y = 0.028;
    g.add(post);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.006, 0.055), wood);
    desk.position.y = 0.058;
    desk.rotation.x = -0.42;
    g.add(desk);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.008, 0.006), brass);
    lip.position.set(0, 0.047, 0.026);
    g.add(lip);
    // The cards behind the First: parchment backs with brass
    // edges, one instanced draw — presence, counted honestly.
    const behind = Math.min(contents.cards.length - 1, 6);
    if (behind > 0) {
      const backs = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.046, 0.064, 0.0016),
        lam(THREE, COLORS.parchment, { roughness: 0.85 }),
        behind
      );
      const dummy = new THREE.Object3D();
      for (let i = 0; i < behind; i++) {
        dummy.position.set((i - (behind - 1) / 2) * 0.012, 0.092, -0.006 - i * 0.0022);
        dummy.rotation.set(-0.42, 0, (i - (behind - 1) / 2) * 0.09);
        dummy.updateMatrix();
        backs.setMatrixAt(i, dummy.matrix);
      }
      g.add(backs);
    }
    // The First Card's face — the only face drawn true.
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.046, 0.064),
      new THREE.MeshBasicMaterial({ map: cardFaceTexture(THREE, root, contents) })
    );
    face.position.set(0, 0.0935, 0.002);
    face.rotation.x = -0.42;
    face.userData.hearthPick = { kind: "first-card" };
    g.add(face);
    g.position.set(Math.sin(LECTERN_ANGLE) * 0.148, PLATE_Y, -Math.cos(LECTERN_ANGLE) * 0.148);
    g.rotation.y = LECTERN_ANGLE + Math.PI;
    g.userData.hearthPick = { kind: "lectern" };
    return g;
  }

  function buildHonours(THREE, contents) {
    if (!contents.honours.length) return null;
    const n = contents.honours.length;
    const g = new THREE.Group();
    g.name = "hearth-centre-honours";
    const cups = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.006, 0.004, 0.009, 8),
      lam(THREE, COLORS.brass, { metalness: 0.8, roughness: 0.4 }),
      n
    );
    const flames = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.0035, 0.014, 5),
      new THREE.MeshBasicMaterial({ color: COLORS.scriptGlow, transparent: true, opacity: 0.95 }),
      n
    );
    const dummy = new THREE.Object3D();
    contents.honours.forEach((id, i) => {
      const angle = Math.PI * 0.72 + (i / Math.max(1, n)) * Math.PI * 0.9;
      const x = Math.sin(angle) * 0.182;
      const z = -Math.cos(angle) * 0.182;
      dummy.position.set(x, PLATE_Y + 0.005, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      cups.setMatrixAt(i, dummy.matrix);
      dummy.position.y = PLATE_Y + 0.016;
      dummy.updateMatrix();
      flames.setMatrixAt(i, dummy.matrix);
    });
    g.add(cups);
    g.add(flames);
    g.userData.hearthPick = { kind: "honours" };
    return { group: g, flames };
  }

  function buildGoods(THREE, contents) {
    if (!contents.goods.length) return null;
    const n = Math.min(contents.goods.length, 24);
    const g = new THREE.Group();
    g.name = "hearth-centre-goods";
    const tokens = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.0075, 0),
      lam(THREE, COLORS.brass, { metalness: 0.6, roughness: 0.45 }),
      n
    );
    const purchasedIdx = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI * 0.85 + (i / Math.max(1, n - 1)) * Math.PI * 0.55;
      dummy.position.set(Math.sin(angle) * 0.138, PLATE_Y + 0.008, -Math.cos(angle) * 0.138);
      dummy.rotation.set(i * 0.7, i * 1.1, 0);
      dummy.updateMatrix();
      tokens.setMatrixAt(i, dummy.matrix);
      if (contents.goods[i].origin === "purchased") purchasedIdx.push(i);
    }
    g.add(tokens);
    if (purchasedIdx.length) {
      const tags = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.004, 0.006, 0.0012),
        new THREE.MeshBasicMaterial({ color: COLORS.brass }),
        purchasedIdx.length
      );
      purchasedIdx.forEach((gi, k) => {
        const angle = -Math.PI * 0.85 + (gi / Math.max(1, n - 1)) * Math.PI * 0.55;
        dummy.position.set(Math.sin(angle) * 0.138 + 0.006, PLATE_Y + 0.004, -Math.cos(angle) * 0.138 + 0.006);
        dummy.rotation.set(0, angle, 0);
        dummy.updateMatrix();
        tags.setMatrixAt(k, dummy.matrix);
      });
      g.add(tags);
    }
    g.userData.hearthPick = { kind: "goods" };
    return g;
  }

  function buildRing(THREE) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.052, 0.058, 64),
      new THREE.MeshBasicMaterial({
        color: COLORS.today, transparent: true, opacity: 0,
        side: THREE.DoubleSide, depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = PLATE_Y + 0.006;
    ring.visible = false;
    ring.name = "hearth-centre-one-ring";
    return ring;
  }

  /* The lit rim (Nov 30, 2026): a thin ring of held light
   * riding the plate's rim — gold warmed with the held glow.
   * It is the heart's own frame, not dressing: it is built
   * with the hearth, it is lit in every state (resting,
   * still, shed), and nothing ever turns it off. The honour
   * flames stand inside it when honours stand; the rim is
   * lit whether or not they do. */
  function buildLitRim(THREE) {
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(PLATE_RADIUS, 0.0016, 6, 72),
      new THREE.MeshBasicMaterial({
        color: mixHex(COLORS.today, COLORS.centerGlow, 0.5),
        transparent: true, opacity: 0.5, depthWrite: false,
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = PLATE_Y + 0.005;
    rim.name = "hearth-centre-lit-rim";
    return rim;
  }

  /* Today's gold thread (Nov 30, 2026): a thin line of gold
   * light laid on the plate from the fire's edge out to the
   * rim, at today's own angle — the day the keeper is living,
   * tied to the heart. It pulses gently in the render hook;
   * in the still mode and under the shed it holds steady. */
  function buildGoldThread(THREE, thread) {
    // From the fire's edge: since Dec 12, 2026 the fire rings
    // the globe's base, its brass ring standing at 0.117 — the
    // thread begins just outside it.
    const from = 0.125;
    const to = PLATE_RADIUS;
    const mid = (from + to) / 2;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.0035, 0.0012, to - from),
      new THREE.MeshBasicMaterial({
        color: COLORS.today, transparent: true, opacity: 0.55, depthWrite: false,
      })
    );
    mesh.position.set(
      Math.sin(thread.angle) * mid, PLATE_Y + 0.0025, -Math.cos(thread.angle) * mid);
    mesh.rotation.y = -thread.angle;
    mesh.name = "hearth-centre-gold-thread";
    return mesh;
  }

  /* The crew's stations, designed-in (Aaron's adopted ideas,
   * Nov 29, 2026): three plain brass posts stand in the room —
   * the fire's tended post, the lectern post, and the post by
   * the years' line. They are POPULATED when the team-roster
   * record build lands; no crew figures stand in this build,
   * and no fake work is shown aboard. */
  const STATIONS = Object.freeze([
    { name: "fire", angle: -0.7, radius: 0.104, label: "The fire post — the Ember's station, when it comes aboard: tending the fire that is the keeper's witnessed days." },
    { name: "lectern", angle: 2.5, radius: 0.128, label: "The lectern post — the Hearth-Keeper's station: the lectern, the ship's log, and the shelves where the carried things rest." },
    { name: "years", angle: 3.55, radius: 0.166, label: "The years'-line post — a Crossing friend's station: keeping the line from a day to the same day in other years." },
  ]);

  function buildStations(THREE) {
    const posts = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.005, 0.0065, 0.02, 8),
      lam(THREE, COLORS.brassDark, { metalness: 0.7, roughness: 0.45 }),
      STATIONS.length
    );
    const dummy = new THREE.Object3D();
    STATIONS.forEach((s, i) => {
      dummy.position.set(Math.sin(s.angle) * s.radius, PLATE_Y + 0.01, -Math.cos(s.angle) * s.radius);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      posts.setMatrixAt(i, dummy.matrix);
    });
    posts.name = "hearth-centre-stations";
    posts.userData.hearthPick = { kind: "stations" };
    return posts;
  }

  function disposeObject(obj) {
    if (!obj) return;
    obj.traverse?.((child) => {
      child.geometry?.dispose?.();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        if (m.map && m.map.isCanvasTexture) m.map.dispose?.();
        m.dispose?.();
      }
    });
    obj.parent?.remove?.(obj);
  }

  function waypointPosition(wp, out) {
    const y = ROOM_WAYPOINTS.includes(wp) || wp === ROOM_DOOR_WAYPOINT
      ? ROOM_FLOOR_Y : PLATE_Y;
    out.set(Math.sin(wp.angle) * wp.radius, y, -Math.cos(wp.angle) * wp.radius);
    return out;
  }

  /*
   * The edge marker's hand (see buildControls for its law). One
   * projection per render: the hearth's own centre, in stage
   * space. Inside the stage (with a small inset) or inside the
   * visit itself, the marker rests hidden — the Hearth needs no
   * signpost while it stands in view. Outside, the marker takes
   * the stage's edge along the line from the stage's centre to
   * the hearth's projection, inset by its own half-size and a
   * margin; a centre behind the camera answers at the bottom
   * edge's middle, the way home from a faced day.
   */
  const markerVec = { v: null };
  function updateHearthMarker(root, context) {
    const marker = state.marker;
    if (!marker) return;
    const THREE = context?.THREE;
    const camera = context?.camera;
    const canvas = context?.canvas;
    const wrap = state.markerWrap;
    if (!THREE || !camera || !canvas || !wrap || state.centreActive) {
      if (state.markerShown) { marker.hidden = true; state.markerShown = false; }
      return;
    }
    if (!markerVec.v) markerVec.v = new THREE.Vector3();
    const v = markerVec.v.set(0, PLATE_Y, 0).project(camera);
    const canvasRect = canvas.getBoundingClientRect();
    const wrapRect = wrap.getBoundingClientRect();
    if (!canvasRect.width || !wrapRect.width) return;
    const offX = canvasRect.left - wrapRect.left;
    const offY = canvasRect.top - wrapRect.top;
    const inset = 14;
    let show = false;
    let mx = 0;
    let my = 0;
    if (v.z > 1 || v.z < -1) {
      // The centre stands behind the eye: home is back out.
      show = true;
      mx = offX + canvasRect.width / 2;
      my = offY + canvasRect.height - inset - 16;
    } else {
      const px = offX + ((v.x + 1) / 2) * canvasRect.width;
      const py = offY + ((1 - v.y) / 2) * canvasRect.height;
      const inside = px >= offX + inset && px <= offX + canvasRect.width - inset
        && py >= offY + inset && py <= offY + canvasRect.height - inset;
      if (!inside) {
        show = true;
        const cx = offX + canvasRect.width / 2;
        const cy = offY + canvasRect.height / 2;
        let dx = px - cx;
        let dy = py - cy;
        const len = Math.hypot(dx, dy) || 1;
        dx /= len; dy /= len;
        const halfW = canvasRect.width / 2 - inset - 44;
        const halfH = canvasRect.height / 2 - inset - 16;
        const t = Math.min(
          dx !== 0 ? Math.abs(halfW / dx) : Infinity,
          dy !== 0 ? Math.abs(halfH / dy) : Infinity
        );
        mx = cx + dx * t;
        my = cy + dy * t;
      }
    }
    if (!show) {
      if (state.markerShown) { marker.hidden = true; state.markerShown = false; }
      return;
    }
    const rx = Math.round(mx);
    const ry = Math.round(my);
    if (!state.markerShown) { marker.hidden = false; state.markerShown = true; }
    if (state.markerX !== rx || state.markerY !== ry) {
      state.markerX = rx;
      state.markerY = ry;
      marker.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
    }
  }

  /* The Universal Spark, slice 1 (the tap): a tap on a Spark
   * in this room is announced on the document, and the tap
   * layer (sphere-spark-tap.js) opens its option card from
   * the announcement. The pick still returns its own detail
   * for the standing label road; the announcement is additive
   * and best-effort, and in a room with no document (the
   * tests) it simply does not happen. */
  function announceTap(detail) {
    try {
      const doc = globalThis.document;
      if (!doc || typeof doc.dispatchEvent !== "function") return;
      doc.dispatchEvent(new globalThis.CustomEvent("sphere:spark-tap", { detail }));
    } catch { /* the pick's own detail stands without the card */ }
  }

  const extension = {
    id: EXTENSION_ID,
    metadata: { version: VERSION, purpose: "the Hearth at the centre of the Sphere — the heart, tended by the keeper's own Spark" },

    async mount(context) {
      state.context = context;
      state.disposed = false;
      const root = globalThis;
      await ensureDoors(root);
      readRecords(root);
      loadHousehold(root);
      const THREE = context.THREE;
      if (!THREE || !context.scene) return;
      const group = new THREE.Group();
      group.name = "hearth-centre";
      state.group = group;
      const hearth = buildHearth(THREE);
      group.add(hearth.group);
      state.parts.hearth = hearth;
      state.parts.litRim = buildLitRim(THREE);
      group.add(state.parts.litRim);
      state.parts.ring = buildRing(THREE);
      group.add(state.parts.ring);
      context.scene.add(group);
      refreshContents(root, context);
      rebuildDynamic(root, context);
      applyMoonTint(context);
      if (!state.recordHandler) {
        state.recordHandler = () => {
          if (state.disposed || !state.context) return;
          const before = state.sparkRecord
            ? validDays(state.sparkRecord.daysSeen).join(",") : "";
          readRecords(globalThis);
          loadHousehold(globalThis, true);
          const after = state.sparkRecord
            ? validDays(state.sparkRecord.daysSeen).join(",") : "";
          if (refreshContents(globalThis, state.context)) {
            rebuildDynamic(globalThis, state.context);
          }
          // A real act landing while the keeper stands here:
          // the shown day newly witnessed — its ember banks
          // and the one ring returns across the face.
          const shownPd = state.shown?.patternDay;
          if (
            state.centreActive && shownPd
            && !before.split(",").includes(String(shownPd))
            && after.split(",").includes(String(shownPd))
          ) {
            fireRing(performance.now());
          }
        };
        root.addEventListener?.("sof:life-atlas-records-changed", state.recordHandler);
        root.addEventListener?.("storage", state.recordHandler);
      }
      // A keeper who arrived by the doorway comes in on mount.
      if (state.centreActive) enterCentreView(root, { instant: false });
      context.requestRender?.();
    },

    update(context) {
      state.context = context;
      const root = globalThis;
      const shown = shownFromContext(context);
      const shownKey = [
        shown.selectedYear || 0, shown.patternDay || 0, shown.moon || 0,
      ].join("|");
      if (shownKey !== state.shownKey) {
        state.shownKey = shownKey;
        applyMoonTint(context);
      }
      if (!state.doors.core && root.SparkCompanion) {
        // The companion core rides the page's late set; when it
        // lands after this extension mounted, take up the Spark.
        readRecords(root);
        if (refreshContents(root, context)) rebuildDynamic(root, context);
      } else if (refreshContents(root, context)) {
        rebuildDynamic(root, context);
      }
    },

    render(context, nowMs) {
      const parts = state.parts;
      if (!parts.hearth || state.disposed) return;
      updateHearthMarker(globalThis, context);
      // Zoom-to-centre entry, ARMED (Aaron's ruling,
      // Nov 29, 2026, 17:41 PST): zoom-to-day is out and
      // zoom-in's only destination is the centre. The visit
      // arms once the keeper has stood at a normal distance
      // (dist > 1.5), then opens when they fly inside the
      // centre distance (dist <= 0.95) — a deliberate
      // zoom-in to the heart. A drag changes theta/phi and
      // never dist, so it cannot fire this; pinch travel
      // that stops short of the heart never reaches the
      // threshold. The protected day-zoom is untouched.
      if (ZOOM_ENTRY_ENABLED) {
        const camDist = Number(context.cameraState?.dist);
        if (!state.centreActive && Number.isFinite(camDist)) {
          if (camDist > 1.5) state.zoomArmed = true;
          else if (state.zoomArmed && camDist <= 0.95) {
            state.zoomArmed = false;
            enterCentreView(globalThis);
          }
        }
      }
      // The inside view (Aaron, Dec 3, 2026): the zoom road
      // continues past the visit's threshold. Crossing the
      // room's bars (the camera's isInside: dist <= 0.585) the
      // keeper stands at the hook, and the room stands around
      // them even when no door visit is live — a flight or a
      // state set can cross without the visit's entry firing.
      // The zoom road remembers when IT stood the room:
      // crossing back out unstands only what the zoom road
      // stood, and never under a live door visit — the visit's
      // own leaving owns its room.
      {
        const cam = globalThis.LivingTimeSphereCamera;
        const insideNow = typeof cam?.isInside === "function" ? cam.isInside() : false;
        if (insideNow !== state.zoomInside) {
          state.zoomInside = insideNow;
          if (insideNow && !state.roomStanding) {
            state.stoodByZoom = true;
            setRoomStanding(globalThis, true);
          } else if (!insideNow && state.stoodByZoom && !state.centreActive) {
            state.stoodByZoom = false;
            setRoomStanding(globalThis, false);
          }
        }
      }
      const root = globalThis;
      const reduced = Boolean(context.reducedMotion)
        || String(context.motionMode || "") === "still";
      const shed = Boolean(context.quality && context.quality.breathing === false);
      // The governor sheds the room's dressing before the
      // instrument's own detail: ribs and latitude rings go
      // first, then the planter sprouts; the stations' cores,
      // the figures, and the fire shed last.
      if (state.parts.roomRibs) state.parts.roomRibs.visible = !shed;
      if (Array.isArray(state.parts.roomRings)) {
        for (const r of state.parts.roomRings) r.visible = !shed;
      }
      if (state.parts.planterSprouts) state.parts.planterSprouts.visible = !shed;
      const breath = !reduced && root.LivingTimeSphereAnimation?.breathValue
        ? root.LivingTimeSphereAnimation.breathValue()
        : 0.5;
      // The heart's presence law (Nov 30, 2026): in the still
      // mode and under the governor's shed, the heart sheds
      // its animation first — flicker, rise, and pulse hold
      // at the neutral breath — and never its presence: the
      // fire, the bed, the embers, the thread, and the rim
      // keep their standing light in every state.
      const heartStill = reduced || shed;
      const heartBreath = heartStill ? 0.5 : breath;
      // The distance law (Sphere cure, Dec 18, 2026, Fault 1):
      // the fire used to keep one size and one brightness at
      // every camera distance, so at Aaron's wide stops it
      // measured 4–8 px and read as no fire at all. No real
      // scene light is added — that step is held for Aaron's
      // word — instead the fire itself compensates: as the
      // camera pulls back, the flames, the bed, and the halo
      // pool grow (hearthScale / hearthTall) and the pool's
      // and bed's held brightness rises (hearthGlow), on a
      // ramp that is 1 at the centre-visit distances
      // (dist ≤ 1.2) and full at the far stops (dist ≥ 4.5).
      // At the distances the keeper actually rests at, the
      // ring of fire stands roughly half again as large and
      // its pool half again as bright as the old silence.
      const camDist = Number(context.cameraState?.dist)
        || (context.camera?.position ? context.camera.position.length() : 0);
      const farT = Math.min(1, Math.max(0, (camDist - 1.2) / 3.3));
      const hearthScale = 1 + 1.05 * farT;
      const hearthTall = 1 + 0.35 * farT;
      const hearthGlow = 1 + 0.55 * farT;
      // The flame, shaped by the core's breath.
      const flame = parts.hearth.flame;
      if (flame) {
        const dummy = renderDummy(context.THREE);
        const n = parts.hearth.flameCount;
        for (let i = 0; i < n; i++) {
          const angle = (i / n) * Math.PI * 2;
          const flicker = heartStill ? 1 : 0.82 + 0.3 * Math.sin(nowMs / 340 + i * 1.7) * breath + 0.18 * breath;
          dummy.position.set(Math.sin(angle) * 0.0965, PLATE_Y + 0.044, -Math.cos(angle) * 0.0965);
          dummy.scale.set(hearthScale, Math.max(0.4, flicker) * hearthTall, hearthScale);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          flame.setMatrixAt(i, dummy.matrix);
        }
        flame.instanceMatrix.needsUpdate = true;
        // Sphere polish (Nov 30, 2026): the breath's floors are
        // raised — the heart's held light never dims as far, so
        // it reads across the room; the peaks stand as they were.
        flame.material.opacity = 0.82 + 0.18 * heartBreath;
      }
      if (parts.hearth.bed) {
        parts.hearth.bed.material.opacity = Math.min(1, (0.7 + 0.28 * heartBreath) * (1 + 0.12 * farT));
        parts.hearth.bed.scale.set(hearthScale, hearthScale, 1);
      }
      // The light pool breathes with the heart on the same
      // ranges: in the still mode and under the shed it holds
      // at the neutral breath — presence first, as everywhere
      // in this room (Dec 3, 2026: the pool is what carries
      // the fire's reading to the resting distances).
      if (parts.hearth.halo) {
        parts.hearth.halo.material.opacity = Math.min(0.55, (0.20 + 0.12 * heartBreath) * hearthGlow);
        parts.hearth.halo.scale.set(hearthScale, hearthScale, 1);
      }
      if (parts.embers) {
        parts.embers.material.opacity = 0.76 + 0.24 * heartBreath;
        // The rising embers climb — or hold their still pose.
        placeMotes(parts.embers, nowMs, heartStill);
      }
      // Today's gold thread pulses gently with the breath of
      // the place; still, it holds its steady light.
      if (parts.goldThread) {
        parts.goldThread.material.opacity = heartStill
          ? 0.55
          : 0.42 + 0.3 * (0.5 + 0.5 * Math.sin(nowMs / 1500));
      }
      // The lit rim breathes low with the heart; still, it
      // holds. It is never turned off.
      if (parts.litRim) {
        parts.litRim.material.opacity = 0.42 + 0.16 * heartBreath;
      }
      if (parts.honourFlames) {
        parts.honourFlames.visible = !shed;
      }
      // The Spark at work: its round, on its own gait.
      if (parts.sparkGroup) {
        updateRoam(context, nowMs, reduced);
      }
      // The crew at work at their stations.
      if (state.crewParts.length) {
        updateCrew(context, nowMs, reduced);
      }
      // Life sheds last (Dec 15, 2026): the governor's shed
      // order for the Hearth's company follows the heart's
      // own presence order — the room's dressing goes first
      // (the ribs, rings, and sprouts above), the figures'
      // glow would go next, and their motion last of all.
      // The one shed this governor has takes the dressing
      // only, so the crew and cast keep their glow and keep
      // walking their rounds; only an explicit
      // reduced-motion choice stills them, in updateCrew.
      for (const part of state.crewParts) {
        if (part.glowSprite) part.glowSprite.visible = true;
      }
      // The one ring, while it crosses.
      if (state.ring.active && parts.ring) {
        const t = Math.min(1, (nowMs - state.ring.startedAt) / 1600);
        if (reduced) {
          parts.ring.scale.setScalar(12);
          parts.ring.material.opacity = 0.5 * (1 - t);
        } else {
          const eased = 1 - Math.pow(1 - t, 3);
          parts.ring.scale.setScalar(1 + eased * 11);
          parts.ring.material.opacity = 0.85 * (1 - t);
        }
        if (t >= 1) {
          state.ring.active = false;
          parts.ring.visible = false;
        }
      }
    },

    pick(context) {
      if (!state.group || !context.raycaster) return null;
      const targets = [];
      if (state.parts.hearth) targets.push(state.parts.hearth.group);
      if (state.parts.sparkGroup) targets.push(state.parts.sparkGroup);
      if (state.parts.lectern) targets.push(state.parts.lectern);
      if (state.parts.honours) targets.push(state.parts.honours);
      if (state.parts.goods) targets.push(state.parts.goods);
      if (state.parts.stations) targets.push(state.parts.stations);
      if (state.roomStanding && state.roomGroup) targets.push(state.roomGroup);
      // The plate watch (Dec 15, 2026): outside the visit the
      // crew stands on the plate, and a figure there answers
      // a tap with its own line, as in the room.
      if (!state.roomStanding && state.crewGroup) targets.push(state.crewGroup);
      if (!targets.length) return null;
      const hits = context.raycaster.intersectObjects(targets, true);
      if (!hits.length) return null;
      let obj = hits[0].object;
      let pickData = null;
      while (obj) {
        if (obj.userData?.hearthPick) { pickData = obj.userData.hearthPick; break; }
        obj = obj.parent;
      }
      if (!pickData) return null;
      if (pickData.kind === "heart") {
        return {
          handled: true,
          type: "hearth-centre-heart",
          label: "The Hearth",
          title: "HEARTH — the heart of the Sphere",
          summary: state.contents && state.contents.hasSpark
            ? "The fire at the centre of the instrument, tended by your own Spark. The rings around it are the Sphere itself, seen from inside."
            : "The fire at the centre of the instrument — lit, and waiting for its keeper. The rings around it are the Sphere itself, seen from inside.",
          position: hits[0].point
            ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
            : null,
        };
      }
      const shown = state.shown || {};
      const name = sparkName(globalThis);
      if (pickData.kind === "spark") {
        // The home room's first-tap law: the Spark speaks the
        // day as it stands. The first speaking of a visit is a
        // real act — the one ring answers it.
        if (state.centreActive && !state.sparkSpokenThisVisit) {
          state.sparkSpokenThisVisit = true;
          fireRing(performance.now());
        }
        const arch = shown.archetype
          ? ` The Codex names this day ${shown.archetype[0]}${shown.archetype[1] ? ` — ${shown.archetype[1]}` : ""}.`
          : "";
        // Its purpose, stated where it stands (Dec 6, 2026):
        // the keeper's Spark carries its one-line job in the
        // same card that speaks the day, the way a crew
        // member's card carries their post's work.
        const summary = shown.patternDay
          ? `${KEEPER_SPARK_JOB} Moon ${shown.moon} · Day ${shown.moonDay} · Pattern Day ${shown.patternDay} of 364.${arch}`
          : `${KEEPER_SPARK_JOB} The day as it stands.`;
        // The tap (Universal Spark, slice 1): the keeper's own
        // Spark was tapped in its room — the tap layer opens
        // its option card. The speaking above stands as it
        // always did; the card is beside it, not instead of it.
        announceTap({ who: "keeper", where: "hearth", name: name || null, summary });
        return {
          handled: true,
          type: "hearth-centre-spark",
          label: name ? `${name}, at work at the heart` : "Your Spark, at work at the heart",
          title: name || "Your Spark",
          summary,
          position: hits[0].point
            ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
            : null,
        };
      }
      if (pickData.kind === "crew" || pickData.kind === "cast") {
        // The tap (Universal Spark, slice 1): a crew Spark
        // shows its station's work from the real record. The
        // member's own line and the station's work are composed
        // from the room's frozen contents — nothing invented —
        // and the tap is announced so the tap layer can stand
        // its option card beside the detail.
        const c = state.contents || {};
        const pos = hits[0].point
          ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
          : null;
        if (pickData.kind === "crew") {
          const entry = (Array.isArray(c.crew) ? c.crew : []).find(
            (m) => m.role === pickData.role && m.world === pickData.world
          );
          const line = entry ? entry.line : `${pickData.name} — of the keeper's crew.`;
          const work = stationWorkFor(pickData.station, c, state.shown);
          announceTap({
            who: "crew",
            name: pickData.name || (entry && entry.mate ? entry.mate.name : null),
            station: pickData.station,
            line,
            work,
          });
          return {
            handled: true,
            type: "hearth-centre-crew",
            label: `${pickData.name}, of the crew`,
            title: pickData.name,
            summary: `${line} ${work}`,
            position: pos,
          };
        }
        const member = (Array.isArray(c.cast) ? c.cast : []).find(
          (m) => m.name === pickData.name && m.post === pickData.post
        );
        const line = member ? member.line : `${pickData.name} — of the sample cast.`;
        const work = stationWorkFor(pickData.post, c, state.shown);
        announceTap({
          who: "cast",
          name: pickData.name,
          station: pickData.post,
          line,
          work,
        });
        return {
          handled: true,
          type: "hearth-centre-cast",
          label: `${pickData.name}, of the sample cast`,
          title: pickData.name,
          summary: `${line} ${work}`,
          position: pos,
        };
      }
      if (pickData.kind === "first-card" || pickData.kind === "lectern") {
        return {
          handled: true,
          type: "hearth-centre-lectern",
          label: "The First Card's lectern",
          title: "The First Card",
          summary: "✦ Never tradable, never sold, never reissued. "
            + (state.contents && state.contents.cards.length > 1
              ? `${state.contents.cards.length} cards stand on the lectern, the First Card first; the rest stand as backs, counted honestly.`
              : "The First Card stands here, first and unmoving."),
          position: hits[0].point
            ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
            : null,
        };
      }
      if (pickData.kind === "honours") {
        return {
          handled: true,
          type: "hearth-centre-honours",
          label: "Honour flames",
          title: "Honours",
          summary: `${state.contents.honours.length} honour${state.contents.honours.length === 1 ? "" : "s"} burn at the heart: ${state.contents.honours.map(plainId).join(", ")}.`,
          position: null,
        };
      }
      if (pickData.kind === "stations") {
        const crew = state.contents && Array.isArray(state.contents.crew)
          ? state.contents.crew : [];
        const cast = state.contents && Array.isArray(state.contents.cast)
          ? state.contents.cast : [];
        let summary = STATIONS.map((s) => s.label).join(" ");
        if (crew.length) {
          summary += ` Aboard: ${crew.map((m) => m.line).join("; ")}.`;
        }
        if (cast.length) {
          summary += ` The sample cast stands in at the posts the crew has not taken: ${cast.map((m) => m.line).join("; ")}.`;
        }
        summary += (crew.length || cast.length)
          ? " Step inside the Hearth and you will find them at their work."
          : " The posts stand ready; the crew themselves come aboard as they are won in the game, by the record.";
        return {
          handled: true,
          type: "hearth-centre-stations",
          label: "The crew's stations",
          title: "Stations of the ship",
          summary,
          position: null,
        };
      }
      if (pickData.kind === "goods") {
        return {
          handled: true,
          type: "hearth-centre-goods",
          label: "What the Spark carries",
          title: "Carried things",
          summary: `${state.contents.goods.length} carried thing${state.contents.goods.length === 1 ? "" : "s"} at the plate's edge. Purchased pieces keep their small brass tag; earned pieces are never tagged.`,
          position: null,
        };
      }
      if (pickData.kind === "exit") {
        leaveCentreView(globalThis);
        return {
          handled: true,
          type: "hearth-centre-exit",
          label: "The Exit door",
          title: "Leaving the Hearth",
          summary: "You step back out to the whole Sphere — the room stays as you left it, and the fire stays lit.",
          position: null,
        };
      }
      if (pickData.kind === "station") {
        // Doors between stations are walked: the eye turns to
        // the station and the Spark walks to it.
        travelToStation(globalThis, pickData.station);
        const c = state.contents || {};
        const pos = hits[0].point
          ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
          : null;
        const base = { handled: true, position: pos };
        if (pickData.station === "lectern") {
          return {
            ...base,
            type: "hearth-centre-lectern",
            label: "The lectern",
            title: "The First Card",
            summary: "✦ Never tradable, never sold, never reissued. "
              + (c.cards && c.cards.length > 1
                ? `${c.cards.length} cards stand on the lectern, the First Card first; the rest stand as backs, counted honestly.`
                : c.cards && c.cards.length === 1
                  ? "The First Card stands here, first and unmoving."
                  : "The lectern stands ready. When your Spark carries cards, they stand here — the First Card first."),
          };
        }
        if (pickData.station === "log-desk") {
          const lines = shipsLogFor({
            sparkRecord: state.sparkRecord,
            wholeRecord: state.wholeRecord,
            sparkName: name,
          });
          // The log names this visit's arrivals, once read.
          if (state.arrivalsPending.length) {
            lines.push(`Newly aboard this visit: ${state.arrivalsPending.join(", ")}.`);
            state.arrivalsPending = [];
          }
          // The welcome, kept in the log for the visit that
          // heard it spoken (Dec 3, 2026).
          if (state.arrivalLogLine) {
            lines.push(state.arrivalLogLine);
            state.arrivalLogLine = null;
          }
          // The household's work, kept in the log: the week's
          // feeding rota, read from the one planner record.
          if (state.contents && state.contents.rota) {
            lines.push(...feedingWeekLines(state.contents.rota));
          }
          return {
            ...base,
            type: "hearth-centre-log",
            label: "The log desk",
            title: "The ship's log",
            summary: lines.join(" "),
          };
        }
        if (pickData.station === "shelves") {
          const goods = c.goods || [];
          return {
            ...base,
            type: "hearth-centre-shelves",
            label: "The shelves",
            title: "The Stall's shelves",
            summary: goods.length
              ? `${goods.length} carried thing${goods.length === 1 ? "" : "s"} stand on the shelves. Purchased pieces keep their small brass tag; earned pieces are never tagged.`
              : "The shelves stand empty, and say so plainly. What your Spark carries will stand here.",
          };
        }
        if (pickData.station === "planters") {
          const today = c.todayMoon;
          const shownM = c.shownMoon;
          return {
            ...base,
            type: "hearth-centre-planters",
            label: "The planters",
            title: "The Garden's thirteen Moons",
            summary: (today && today.name
              ? `Today's Moon is ${today.name}${today.element ? ` (${today.element})` : ""} — its planter blooms. `
              : "")
              + (shownM && shownM.name
                ? `The Moon on show, ${shownM.name}, wears the brass ring.`
                : "Thirteen planters, one for each Moon, ring the floor."),
          };
        }
        if (pickData.station === "practice") {
          const moon = c.todayMoon;
          return {
            ...base,
            type: "hearth-centre-practice",
            label: "The practice stone",
            title: "The day's practice",
            summary: c.practiceToday === true
              ? `Today's practice stands — the stone is lit.${moon && moon.practice ? ` ${moon.practice}` : ""}`
              : c.practiceToday === false
                ? `Today's practice has not been stood yet; the stone waits, unlit.${moon && moon.practice ? ` Today's practice: ${moon.practice}` : ""}`
                : "The stone waits for a record to speak for it.",
          };
        }
        if (pickData.station === "porthole") {
          const worlds = c.roadWorlds || [];
          return {
            ...base,
            type: "hearth-centre-porthole",
            label: "The porthole",
            title: "The road",
            summary: worlds.length
              ? `The road your Spark has walked: friends were won at world${worlds.length === 1 ? "" : "s"} ${worlds.join(", ")} — those resting places burn gold. The road beyond stands unlit, on its way.`
              : "The road stands at its beginning through this glass. Friends won along it will light their resting places gold.",
          };
        }
        if (pickData.station === "day-desk") {
          const moon = c.todayMoon;
          let summary = moon && moon.name && shown.todayPatternDay
            ? `Today: Moon ${moon.n} · ${moon.name}, Day ${shown.todayMoonDay || "—"} — Pattern Day ${shown.todayPatternDay}${shown.todayYear ? ` of Pattern Year ${shown.todayYear}` : ""}. The day desk keeps today where the keeper can see it.`
            : "The day desk keeps today's packet — today stands as the Sphere reads it.";
          // The household's work at the fire (Dec 3, 2026):
          // today's feeding, read plainly from the one rota —
          // and the week's rota one touch away, at the log
          // desk. An unread rota says nothing here.
          if (c.rota) {
            summary += ` ${feedingTodayLine(c.rota)}`;
            if (c.rota.weekCount) {
              summary += ` The week's rota stands at the log desk — feeding on ${c.rota.daysWith} of the next seven days.`;
            }
          }
          return {
            ...base,
            type: "hearth-centre-day-desk",
            label: "The day desk",
            title: "Today's packet",
            summary,
          };
        }
        if (pickData.station === "years") {
          const atYears = (c.crew || []).filter((m) => m.station === "years");
          return {
            ...base,
            type: "hearth-centre-years",
            label: "The years' line",
            title: "The years' line",
            summary: "From this post a line of light runs to the day on the ring — and from that day to the same day in other years, last year, next, and the long years back."
              + (atYears.length
                ? ` ${atYears.map((m) => (m.mate ? m.mate.name : m.title)).join(", ")} keep${atYears.length === 1 ? "s" : ""} this line.`
                : ""),
          };
        }
        return { ...base, type: "hearth-centre-station", label: "A station of the room", title: "The Hearth", summary: "A working place of the room." };
      }
      return null;
    },

    semanticTargets(context) {
      if (!state.group || !state.contents) return [];
      const targets = [{
        id: "hearth-centre-heart",
        label: "The Hearth",
        detail: state.contents.hasSpark
          ? "The heart of the Sphere — the fire your Spark tends"
          : "The heart of the Sphere — lit, and waiting for its keeper",
        kind: "hearth-centre",
        worldX: 0, worldY: 0.06, worldZ: 0,
        priority: 96,
        // Sphere cure (Dec 18, 2026, Fault 1): the Hearth names
        // itself at resting distance, not only inside 1.6 — the
        // show band now reaches the resting and far stops
        // (3.4, reset 3.7 by the standing hysteresis shape).
        showDistance: 3.4, resetDistance: 3.7, detailDistance: 1.0,
        interactive: false,
      }];
      if (state.parts.sparkGroup) {
        const p = state.parts.sparkGroup.position;
        targets.push({
          id: "hearth-centre-spark",
          label: sparkName(globalThis) || "Your Spark",
          detail: "At work at the heart — tap it and it speaks the day",
          kind: "hearth-centre-spark",
          worldX: p.x, worldY: p.y + 0.14, worldZ: p.z,
          priority: 94,
          showDistance: 1.6, resetDistance: 1.9, detailDistance: 1.0,
          interactive: true,
        });
      }
      if (state.parts.lectern && !state.roomStanding) {
        const p = state.parts.lectern.position;
        targets.push({
          id: "hearth-centre-lectern",
          label: "The First Card",
          detail: "On its lectern — never tradable, never sold, never reissued",
          kind: "hearth-centre-lectern",
          worldX: p.x, worldY: p.y + 0.12, worldZ: p.z,
          priority: 90,
          showDistance: 1.6, resetDistance: 1.9, detailDistance: 1.0,
          interactive: true,
        });
      }
      if (state.roomStanding) {
        // The room's stations stand as targets while the
        // keeper is inside — each one the site, made spatial.
        const details = {
          lectern: "The First Card — never tradable, never sold, never reissued",
          "log-desk": "The ship's log — signs and witnessed days, in plain words",
          shelves: "The Stall's shelves — what your Spark carries",
          planters: "The Garden's thirteen Moons, one planter each",
          practice: "The day's practice, standing or waiting",
          porthole: "The game road, as far as your record knows it",
          "day-desk": "Living Day — today's packet",
          years: "The line from a day to the same day in other years",
          exit: "Step back out to the whole Sphere",
        };
        for (const st of ROOM_STATIONS) {
          const p = stationPos(st.angle, st.id === "exit" ? 0.56 : st.id === "years" ? 0.52 : ROOM_STATION_R, ROOM_FLOOR_Y);
          targets.push({
            id: `hearth-room-${st.id}`,
            label: st.name,
            detail: details[st.id] || "A working place of the room",
            kind: "hearth-centre-station",
            worldX: p.x, worldY: p.y + 0.22, worldZ: p.z,
            priority: 88,
            showDistance: 1.6, resetDistance: 1.9, detailDistance: 1.0,
            interactive: true,
          });
        }
      }
      return targets;
    },

    dispose() {
      state.disposed = true;
      if (state.settleTimer) {
        try { clearTimeout(state.settleTimer); } catch { /* gone */ }
        state.settleTimer = null;
      }
      if (state.recordHandler) {
        globalThis.removeEventListener?.("sof:life-atlas-records-changed", state.recordHandler);
        globalThis.removeEventListener?.("storage", state.recordHandler);
        state.recordHandler = null;
      }
      if (state.seatedHandler) {
        globalThis.removeEventListener?.("sof:spark-seated", state.seatedHandler);
        state.seatedHandler = null;
      }
      clearVisitTimers(globalThis);
      hushFire(globalThis);
      disposeObject(state.group);
      state.group = null;
      state.parts = {};
    },
  };

  let _dummy = null;
  function renderDummy(THREE) {
    if (!_dummy) _dummy = new THREE.Object3D();
    return _dummy;
  }

  function fireRing(nowMs) {
    if (!state.parts.ring) return;
    state.ring.active = true;
    state.ring.startedAt = nowMs;
    state.parts.ring.visible = true;
    state.context?.requestRender?.();
  }

  function applyMoonTint(context) {
    if (!state.parts.hearth) return;
    const shown = shownFromContext(context);
    const moons = globalThis.PatternCalendarData?.moons || null;
    const tint = moonTintHex(shown.moon, moons);
    // The heart burns partly in the keeper's Spark's own
    // colours, where a Spark stands in the record (Nov 30,
    // 2026). The palette arrives as CSS colour strings; parse
    // them the house way, never through THREE.Color.
    const pal = state.companion?.palette || null;
    const heart = heartTintFor({
      moonTint: tint,
      sparkGlow: pal ? colorHexFor(pal.glow, COLORS.centerGlow) : null,
      sparkBody: pal ? colorHexFor(pal.body, COLORS.centerGlow) : null,
    });
    state.parts.hearth.bed.material.color.setHex(heart.bed);
    state.parts.hearth.flame.material.color.setHex(heart.flame);
    // The light pool is the fire's own spill: it takes the
    // heart's colour with the bed it lies under.
    if (state.parts.hearth.halo) {
      state.parts.hearth.halo.material.color.setHex(heart.bed);
    }
  }

  function rebuildDynamic(root, context) {
    const THREE = context.THREE;
    if (!THREE || !state.group) return;
    const parts = state.parts;
    // Embers. The point draw stands even when the bed is
    // bare: the rising embers ride in it, and the heart's
    // embers rise whether or not any day is banked yet.
    disposeObject(parts.embers);
    parts.embers = buildEmbers(
      THREE, state.contents, state.sparkRecord?.seed || "hearth");
    state.group.add(parts.embers);
    // Today's gold thread, in the year being lived.
    disposeObject(parts.goldThread);
    parts.goldThread = null;
    const thread = goldThreadFor({
      shownYear: state.shown?.patternYear || state.shown?.selectedYear,
      todayYear: state.shown?.todayYear,
      todayPatternDay: state.shown?.todayPatternDay,
    });
    if (thread) {
      parts.goldThread = buildGoldThread(THREE, thread);
      parts.goldThread.visible = !state.roomStanding;
      state.group.add(parts.goldThread);
    }
    // The Spark — raised only while the room stands (Dec 3,
    // 2026). Outside the visit the heart holds no figure: the
    // fire, the bed, the embers, the thread, and the rim are
    // the Hearth's standing, and the keeper's Spark is at the
    // centre only as itself in motion, in the room. A rebuild
    // supersedes any flight out still walking.
    disposeObject(parts.sparkGroup);
    parts.sparkGroup = null;
    parts.wrapMesh = null;
    state.sparkExit = false;
    if (state.contents.hasSpark && state.roomStanding) {
      const built = buildSpark(THREE, root);
      if (built) {
        parts.sparkGroup = built.group;
        parts.wrapMesh = built.wrapMesh;
        parts.sparkScale = built.group.scale.x;
        parts.sparkGroup.scale.setScalar(parts.sparkScale * ROOM_SPARK_SCALE);
        const start = waypointPosition(ROOM_WAYPOINTS[0], new THREE.Vector3());
        parts.sparkGroup.position.copy(start);
        state.roam = {
          leg: 0, from: start.clone(), to: start.clone(),
          startedAt: 0, legMs: 0, dwellUntil: 0, greeting: false,
        };
        state.group.add(parts.sparkGroup);
      }
    }
    // The lectern.
    disposeObject(parts.lectern);
    parts.lectern = buildLectern(THREE, root, state.contents);
    if (parts.lectern) state.group.add(parts.lectern);
    // Honours.
    disposeObject(parts.honours);
    parts.honours = null;
    parts.honourFlames = null;
    const honours = buildHonours(THREE, state.contents);
    if (honours) {
      parts.honours = honours.group;
      parts.honourFlames = honours.flames;
      state.group.add(parts.honours);
    }
    // Goods.
    disposeObject(parts.goods);
    parts.goods = buildGoods(THREE, state.contents);
    if (parts.goods) state.group.add(parts.goods);
    // The crew's stations stand whether or not the room is
    // furnished — posts, not people, until the roster lands.
    if (!parts.stations) {
      parts.stations = buildStations(THREE);
      state.group.add(parts.stations);
    }
    // The room (Aaron's correction): its bones stand once;
    // its furnishings are rebuilt with the record. The room
    // itself stands only while the keeper is inside it, and
    // while it stands the plate's own lectern, goods, and
    // station posts yield to their room-scale stations — one
    // standing of each truth, never two.
    if (!state.roomGroup) {
      const room = buildRoom(THREE);
      state.roomGroup = room.group;
      parts.roomRibs = room.ribs;
      parts.roomRings = room.rings;
      state.roomGroup.visible = state.roomStanding;
      state.group.add(state.roomGroup);
      state.roomDyn = new THREE.Group();
      state.roomDyn.name = "hearth-centre-room-dynamic";
      state.roomGroup.add(state.roomDyn);
    }
    if (state.roomDyn) {
      while (state.roomDyn.children.length) {
        const child = state.roomDyn.children[0];
        state.roomDyn.remove(child);
        disposeObject(child);
      }
      const c = state.contents;
      state.roomDyn.add(buildRoomLectern(THREE, c));
      state.roomDyn.add(buildLogDesk(THREE));
      state.roomDyn.add(buildShelves(THREE, c));
      const planters = buildPlanters(THREE, c, root.PatternCalendarData?.moons || null);
      parts.planterSprouts = planters.userData.sprouts || null;
      state.roomDyn.add(planters);
      state.roomDyn.add(buildPracticeStone(THREE, c));
      state.roomDyn.add(buildPorthole(THREE, c));
      state.roomDyn.add(buildDayDesk(THREE, c, state.shown));
      state.roomDyn.add(buildYearsPost(THREE));
      state.roomDyn.add(buildExitDoor(THREE));
      if (!state.crewGroup) {
        state.crewGroup = new THREE.Group();
        state.crewGroup.name = "hearth-centre-crew";
        state.roomGroup.add(state.crewGroup);
      }
      if (!state.plateCrewGroup) {
        state.plateCrewGroup = new THREE.Group();
        state.plateCrewGroup.name = "hearth-centre-plate-watch";
        state.group.add(state.plateCrewGroup);
      }
      placeCrewGroup();
      rebuildCrew(root, THREE);
    }
    if (parts.lectern) parts.lectern.visible = !state.roomStanding;
    if (parts.goods) parts.goods.visible = !state.roomStanding;
    if (parts.stations) parts.stations.visible = !state.roomStanding;
    if (parts.goldThread) parts.goldThread.visible = !state.roomStanding;
    // The heart's colours follow the record as it lands —
    // a Spark read late still reaches its flame.
    applyMoonTint(context);
    context.requestRender?.();
  }

  /* ── The room (Aaron's correction) ──────────────────────────
   * The room stands only while the keeper is inside it. Its
   * static bones (floor, ribs, rings) are built once; its
   * truth-bearing furnishings are rebuilt with the record, in
   * state.roomDyn, beside the plate's own dynamic parts. */

  function stationPos(angle, radius, y) {
    return { x: Math.sin(angle) * radius, y, z: -Math.cos(angle) * radius };
  }

  function faceCentre(angle) { return -angle; }

  function buildRoom(THREE) {
    const g = new THREE.Group();
    g.name = "hearth-centre-room";
    // The floor: a stone disc the Sparks walk on, stopping
    // inside the wooden band's inner rail.
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(ROOM_FLOOR_R, 48),
      lam(THREE, 0x2e2a33, { roughness: 0.95, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = ROOM_FLOOR_Y;
    g.add(floor);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(ROOM_FLOOR_R, 0.006, 8, 64),
      lam(THREE, COLORS.brass, { roughness: 0.35, metalness: 0.8 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = ROOM_FLOOR_Y + 0.002;
    g.add(rim);
    const walkway = new THREE.Mesh(
      new THREE.TorusGeometry(ROOM_SPARK_R, 0.0022, 6, 64),
      lam(THREE, COLORS.brassDim, { roughness: 0.5, metalness: 0.6 })
    );
    walkway.rotation.x = Math.PI / 2;
    walkway.position.y = ROOM_FLOOR_Y + 0.0015;
    g.add(walkway);
    // The wall's skeleton: ten brass meridian ribs (one
    // instanced draw) curving overhead — enough structure to
    // feel the sphere's shape, with the instrument itself
    // standing beyond them as the room's sky.
    const ribGeo = new THREE.TorusGeometry(0.585, 0.0035, 6, 40, Math.PI);
    const ribs = new THREE.InstancedMesh(ribGeo, lam(THREE, COLORS.brassDim, { roughness: 0.4, metalness: 0.75 }), 10);
    ribs.name = "hearth-room-ribs";
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    const zero = new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < 10; i++) {
      q.setFromAxisAngle(up, (i / 10) * Math.PI);
      m4.compose(zero, q, one);
      ribs.setMatrixAt(i, m4);
    }
    ribs.instanceMatrix.needsUpdate = true;
    g.add(ribs);
    // Two latitude rings on the same sphere.
    const rings = [];
    for (const [r, y] of [[0.502, 0.30], [0.334, 0.48]]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.0028, 6, 56),
        lam(THREE, COLORS.brassDim, { roughness: 0.4, metalness: 0.75 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      g.add(ring);
      rings.push(ring);
    }
    return { group: g, ribs, rings };
  }

  function pickable(group, pick) {
    group.userData.hearthPick = pick;
    group.traverse((o) => { o.userData.hearthPick = pick; });
    return group;
  }

  function buildRoomLectern(THREE, contents) {
    const st = roomStation("lectern");
    const g = new THREE.Group();
    g.name = "hearth-room-lectern";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 });
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.15, 0.045), wood);
    post.position.y = 0.075;
    g.add(post);
    const desk = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.11), wood);
    desk.position.set(0, 0.155, 0.01);
    desk.rotation.x = -0.42;
    g.add(desk);
    // The First Card's face, drawn true by the album's own
    // hand — the same canvas the plate lectern carries.
    const faceTex = contents.firstCardId ? cardFaceTexture(contents.firstCardId) : null;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(0.062, 0.086),
      faceTex
        ? new THREE.MeshBasicMaterial({ map: faceTex })
        : lam(THREE, 0x3a2c18, { roughness: 0.7 })
    );
    face.position.set(-0.032, 0.168, 0.016);
    face.rotation.x = -0.42;
    g.add(face);
    // The other cards stand as backs beside it, counted
    // honestly — the album's order, the First Card unmoving.
    const rest = Math.min(Math.max(contents.cards.length - 1, 0), 5);
    for (let i = 0; i < rest; i++) {
      const back = new THREE.Mesh(
        new THREE.PlaneGeometry(0.05, 0.07),
        lam(THREE, 0x2c2418, { roughness: 0.75 })
      );
      back.position.set(0.018 + i * 0.012, 0.163, 0.012 - i * 0.002);
      back.rotation.x = -0.42;
      back.rotation.z = 0.05 * i;
      g.add(back);
    }
    return pickable(g, { kind: "station", station: "lectern" });
  }

  function buildLogDesk(THREE) {
    const st = roomStation("log-desk");
    const g = new THREE.Group();
    g.name = "hearth-room-log-desk";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.012, 0.10), wood);
    top.position.y = 0.105;
    g.add(top);
    for (const sx of [-0.07, 0.07]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.105, 0.08), wood);
      leg.position.set(sx, 0.052, 0);
      g.add(leg);
    }
    // The ship's log, open on the desk.
    const pageMat = lam(THREE, 0xd8c9a3, { roughness: 0.9, metalness: 0.0 });
    for (const s of [-1, 1]) {
      const page = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.003, 0.082), pageMat);
      page.position.set(s * 0.029, 0.115, 0);
      page.rotation.z = s * 0.10;
      g.add(page);
    }
    return pickable(g, { kind: "station", station: "log-desk" });
  }

  function buildShelves(THREE, contents) {
    const st = roomStation("shelves");
    const g = new THREE.Group();
    g.name = "hearth-room-shelves";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 });
    for (const sx of [-0.105, 0.105]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.05), wood);
      post.position.set(sx, 0.12, 0);
      g.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.224, 0.014, 0.05), wood);
    lintel.position.y = 0.24;
    g.add(lintel);
    const boardY = [0.085, 0.165];
    for (const y of boardY) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.008, 0.055), wood);
      board.position.y = y;
      g.add(board);
    }
    // The carried goods stand on the shelves — the same
    // tokens as the plate's edge, purchased pieces keeping
    // their brass tags, earned never tagged.
    const shownGoods = contents.goods.slice(0, 16);
    if (shownGoods.length) {
      const geo = new THREE.SphereGeometry(0.0105, 10, 8);
      const inst = new THREE.InstancedMesh(geo, lam(THREE, 0xb9a06a, { roughness: 0.45, metalness: 0.5 }), shownGoods.length);
      const dummy = new THREE.Object3D();
      shownGoods.forEach((good, i) => {
        const row = i < 8 ? 0 : 1;
        const col = i % 8;
        dummy.position.set(-0.084 + col * 0.024, boardY[row] + 0.0145, 0);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
        if (good.origin === "purchased") {
          const tag = new THREE.Mesh(
            new THREE.BoxGeometry(0.006, 0.009, 0.0016),
            lam(THREE, COLORS.brass, { roughness: 0.3, metalness: 0.85 })
          );
          tag.position.set(-0.084 + col * 0.024 + 0.008, boardY[row] + 0.006, 0.006);
          g.add(tag);
        }
      });
      inst.instanceMatrix.needsUpdate = true;
      g.add(inst);
    }
    return pickable(g, { kind: "station", station: "shelves" });
  }

  function buildPlanters(THREE, contents, moonsData) {
    const g = new THREE.Group();
    g.name = "hearth-room-planters";
    const potGeo = new THREE.CylinderGeometry(0.017, 0.0125, 0.022, 8);
    const pots = new THREE.InstancedMesh(potGeo, lam(THREE, 0x5a4030, { roughness: 0.9, metalness: 0.05 }), 13);
    const sproutGeo = new THREE.ConeGeometry(0.008, 0.03, 6);
    const sprouts = new THREE.InstancedMesh(sproutGeo, new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.05 }), 13);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2;
      const p = stationPos(angle, ROOM_PLANTER_R, ROOM_FLOOR_Y);
      dummy.position.set(p.x, ROOM_FLOOR_Y + 0.011, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pots.setMatrixAt(i, dummy.matrix);
      const moon = Array.isArray(moonsData) ? moonsData[i] : null;
      const el = moon && moon.element ? moon.element : null;
      const hex = el && ELEMENT_COLORS[el] != null ? ELEMENT_COLORS[el] : 0x7fae5a;
      const isToday = contents.todayMoon && contents.todayMoon.n === i + 1;
      dummy.position.y = ROOM_FLOOR_Y + 0.022 + (isToday ? 0.026 : 0.015);
      dummy.scale.setScalar(isToday ? 1.7 : 1);
      dummy.updateMatrix();
      sprouts.setMatrixAt(i, dummy.matrix);
      color.set(hex);
      sprouts.setColorAt(i, color);
    }
    pots.instanceMatrix.needsUpdate = true;
    sprouts.instanceMatrix.needsUpdate = true;
    if (sprouts.instanceColor) sprouts.instanceColor.needsUpdate = true;
    g.add(pots);
    g.add(sprouts);
    // The shown Moon's planter wears a brass ring.
    if (contents.shownMoon) {
      const angle = ((contents.shownMoon.n - 1) / 13) * Math.PI * 2;
      const p = stationPos(angle, ROOM_PLANTER_R, ROOM_FLOOR_Y);
      const ringMark = new THREE.Mesh(
        new THREE.TorusGeometry(0.024, 0.0022, 6, 20),
        lam(THREE, COLORS.brass, { roughness: 0.3, metalness: 0.85 })
      );
      ringMark.rotation.x = Math.PI / 2;
      ringMark.position.set(p.x, ROOM_FLOOR_Y + 0.003, p.z);
      g.add(ringMark);
    }
    g.userData.sprouts = sprouts;
    return pickable(g, { kind: "station", station: "planters" });
  }

  function buildPracticeStone(THREE, contents) {
    const st = roomStation("practice");
    const g = new THREE.Group();
    g.name = "hearth-room-practice";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.062, 0.012, 18),
      lam(THREE, COLORS.stone, { roughness: 0.9, metalness: 0.05 })
    );
    stone.position.y = 0.006;
    g.add(stone);
    const lit = contents.practiceToday === true;
    const ringMat = new THREE.MeshStandardMaterial({
      color: lit ? COLORS.gold : 0x4a4438,
      emissive: lit ? COLORS.gold : 0x000000,
      emissiveIntensity: lit ? 0.85 : 0,
      roughness: 0.5, metalness: 0.4,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0028, 6, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0135;
    g.add(ring);
    return pickable(g, { kind: "station", station: "practice" });
  }

  function roadTexture(THREE, contents) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#0d1420";
      ctx.beginPath(); ctx.arc(128, 128, 126, 0, Math.PI * 2); ctx.fill();
      // The road: a rising arc of forty resting places.
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const t = i / 39;
        pts.push([26 + t * 204, 208 - Math.sin(t * Math.PI * 0.92) * 132 - t * 22]);
      }
      ctx.strokeStyle = "rgba(201,151,63,0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      pts.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
      ctx.stroke();
      const won = new Set(contents.roadWorlds || []);
      pts.forEach(([x, y], i) => {
        const litWorld = won.has(i + 1);
        ctx.fillStyle = litWorld ? "#ffd700" : "rgba(220,225,235,0.5)";
        ctx.beginPath(); ctx.arc(x, y, litWorld ? 5 : 3, 0, Math.PI * 2); ctx.fill();
      });
      return new THREE.CanvasTexture(canvas);
    } catch { return null; }
  }

  function buildPorthole(THREE, contents) {
    const st = roomStation("porthole");
    const g = new THREE.Group();
    g.name = "hearth-room-porthole";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.15, 0.03),
      lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 })
    );
    post.position.y = 0.075;
    g.add(post);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.009, 8, 36),
      lam(THREE, COLORS.brass, { roughness: 0.3, metalness: 0.85 })
    );
    ring.position.y = 0.185;
    g.add(ring);
    const tex = roadTexture(THREE, contents);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.074, 32),
      tex ? new THREE.MeshBasicMaterial({ map: tex }) : lam(THREE, 0x0d1420, { roughness: 0.9 })
    );
    disc.position.y = 0.185;
    disc.position.z = -0.002;
    g.add(disc);
    return pickable(g, { kind: "station", station: "porthole" });
  }

  function parchmentTexture(THREE, contents, shown) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#d9c9a3";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#3a2c18";
      ctx.textAlign = "center";
      ctx.font = "600 30px Georgia, serif";
      ctx.fillText("TODAY", 256, 62);
      ctx.font = "26px Georgia, serif";
      const moon = contents.todayMoon;
      const line1 = moon && moon.name
        ? `Moon ${moon.n} · ${moon.name}`
        : "The day stands unwritten";
      ctx.fillText(line1, 256, 116);
      ctx.font = "24px Georgia, serif";
      const line2 = shown && shown.todayMoonDay && shown.todayPatternDay
        ? `Day ${shown.todayMoonDay} — Pattern Day ${shown.todayPatternDay}`
        : "";
      if (line2) ctx.fillText(line2, 256, 158);
      const line3 = shown && shown.todayYear ? `Pattern Year ${shown.todayYear}` : "";
      if (line3) ctx.fillText(line3, 256, 198);
      return new THREE.CanvasTexture(canvas);
    } catch { return null; }
  }

  function buildDayDesk(THREE, contents, shown) {
    const st = roomStation("day-desk");
    const g = new THREE.Group();
    g.name = "hearth-room-day-desk";
    const p = stationPos(st.angle, ROOM_STATION_R, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.10), wood);
    top.position.y = 0.10;
    g.add(top);
    for (const sx of [-0.065, 0.065]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.10, 0.08), wood);
      leg.position.set(sx, 0.05, 0);
      g.add(leg);
    }
    const tex = parchmentTexture(THREE, contents, shown);
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(0.13, 0.065),
      tex ? new THREE.MeshBasicMaterial({ map: tex }) : lam(THREE, 0xd8c9a3, { roughness: 0.9 })
    );
    sheet.position.set(0, 0.115, 0.008);
    sheet.rotation.x = -0.5;
    g.add(sheet);
    return pickable(g, { kind: "station", station: "day-desk" });
  }

  function buildYearsPost(THREE) {
    const st = roomStation("years");
    const g = new THREE.Group();
    g.name = "hearth-room-years";
    const p = stationPos(st.angle, 0.52, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.008, 0.21, 8),
      lam(THREE, COLORS.brassDim, { roughness: 0.4, metalness: 0.75 })
    );
    post.position.y = 0.105;
    g.add(post);
    // The thread of light running out toward the Pattern ring.
    const thread = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0012, 0.0012, 0.34, 4),
      new THREE.MeshBasicMaterial({ color: COLORS.gold })
    );
    thread.position.set(Math.sin(st.angle) * 0.17, 0.26, -Math.cos(st.angle) * 0.17);
    thread.rotation.z = Math.PI / 2 - 0.5;
    thread.rotation.y = -st.angle;
    g.add(thread);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.009, 10, 8),
      new THREE.MeshBasicMaterial({ color: COLORS.gold })
    );
    knob.position.y = 0.215;
    g.add(knob);
    return pickable(g, { kind: "station", station: "years" });
  }

  function buildExitDoor(THREE) {
    const st = roomStation("exit");
    const g = new THREE.Group();
    g.name = "hearth-room-exit";
    const p = stationPos(st.angle, 0.56, ROOM_FLOOR_Y);
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = faceCentre(st.angle);
    const wood = lam(THREE, COLORS.woodDark, { roughness: 0.8, metalness: 0.05 });
    for (const sx of [-0.055, 0.055]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.24, 0.03), wood);
      post.position.set(sx, 0.12, 0);
      g.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.016, 0.03), wood);
    lintel.position.y = 0.245;
    g.add(lintel);
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.096, 0.225),
      new THREE.MeshBasicMaterial({ color: 0x36415a, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    glow.position.y = 0.118;
    g.add(glow);
    return pickable(g, { kind: "exit" });
  }

  /* ── The crew at work ───────────────────────────────────────
   * Each friend the record carries is re-grown from the
   * keeper's seed (the cradles above) and stands in the room
   * as a figure of its cradle form, in its cradle colours,
   * working the station its role assigns: the Ember tends
   * the fire, the Hearth-Keeper carries between the lectern
   * and the shelves, a friend of the road keeps the years'
   * line. A role with no cradle is never drawn — it is named
   * in words at the years'-line post instead. */

  function mateGlowSprite(THREE, root, hex) {
    try {
      const cnv = root.document.createElement("canvas");
      cnv.width = 128; cnv.height = 128;
      const ctx = cnv.getContext("2d");
      if (!ctx) return null;
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      const c = "#" + new THREE.Color(hex).getHexString();
      grad.addColorStop(0, c);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cnv), transparent: true, opacity: 0.55, depthWrite: false,
      }));
      sprite.scale.setScalar(0.16);
      return sprite;
    } catch { return null; }
  }

  function buildMateFigure(THREE, root, mate) {
    const g = new THREE.Group();
    g.name = "hearth-room-crew";
    const bodyHex = hslTripleHex(mate.bodyHsl, 0xb9a06a);
    const glowHex = hslTripleHex(mate.glowHsl, 0xffca7a);
    const accentHex = hslTripleHex(mate.accentHsl, 0x8a6a3a);
    const bodyMat = lam(THREE, bodyHex, { roughness: 0.5, metalness: 0.2 });
    let body = null;
    if (mate.form === "coal") {
      body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.030, 0), bodyMat);
      body.scale.y = 0.8; body.position.y = 0.026;
    } else if (mate.form === "teardrop") {
      body = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 10), bodyMat);
      body.scale.set(1, 1.35, 1); body.position.y = 0.036;
    } else if (mate.form === "shard") {
      body = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.078, 4), bodyMat);
      body.position.y = 0.039;
    } else if (mate.form === "boulder") {
      body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.034, 0), bodyMat);
      body.position.y = 0.030;
    } else if (mate.form === "pillar") {
      body = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.025, 0.088, 8), bodyMat);
      body.position.y = 0.044;
    } else if (mate.form === "arch") {
      body = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0115, 6, 12, Math.PI), bodyMat);
      body.position.y = 0.004;
    } else if (mate.form === "cairn") {
      body = new THREE.Group();
      let y = 0;
      for (const r of [0.030, 0.022, 0.014]) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bodyMat);
        s.scale.y = 0.72;
        s.position.y = y + r * 0.72;
        body.add(s);
        y += r * 1.15;
      }
    } else { // orb and anything unnamed: a plain orb, honestly
      body = new THREE.Mesh(new THREE.SphereGeometry(0.030, 12, 10), bodyMat);
      body.position.y = 0.032;
    }
    g.add(body);
    const accent = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 8, 6),
      lam(THREE, accentHex, { roughness: 0.35, metalness: 0.4 })
    );
    accent.position.set(0, 0.062, 0.020);
    g.add(accent);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.0055, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xfff6e0 })
    );
    eye.position.set(0, 0.048, 0.027);
    g.add(eye);
    const glow = mateGlowSprite(THREE, root, glowHex);
    if (glow) { glow.position.y = 0.045; g.add(glow); }
    g.scale.setScalar(0.9 * (mate.trailScale || 1));
    return { group: g, glowSprite: glow };
  }

  /* A sample's figure: its own companion, drawn the same
   * road as the keeper's Spark (its form, its palette, its
   * glow) but at crew scale and standing plain — no flame
   * wrap, no stage growth: a sample stands at stage 0, the
   * way the stall draws it. It is never the keeper's Spark's
   * figure: that one is built from the record's companion
   * alone, carries its wrap, and comes to the keeper. */
  function buildCastFigure(THREE, root, companion) {
    if (!companion) return null;
    const pal = companion.palette || { body: "#e8a34c", glow: "#ffd98f", accent: "#d86a3c" };
    const g = new THREE.Group();
    g.name = "hearth-room-cast";
    const bodyHex = colorHexFor(pal.body, 0xe8a34c);
    const bodyColor = new THREE.Color(bodyHex);
    let bodyGeo;
    switch (companion.form) {
      case "shard": bodyGeo = new THREE.OctahedronGeometry(0.42); break;
      default: bodyGeo = new THREE.SphereGeometry(0.4, 14, 12);
    }
    const body = new THREE.Mesh(bodyGeo, lam(THREE, bodyHex, {
      emissive: bodyColor.clone().multiplyScalar(0.38).getHex(),
    }));
    if (companion.form === "comet") body.scale.set(1, 0.85, 1.35);
    if (companion.form === "wave") body.scale.set(1.15, 0.72, 1);
    if (companion.form === "shard") body.scale.set(0.8, 1.25, 0.8);
    body.position.y = 0.55;
    g.add(body);
    if (companion.form === "sprout") {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 5), lam(THREE, 0x5f9c46));
      leaf.position.set(0.08, 1.05, 0);
      leaf.rotation.z = -0.4;
      g.add(leaf);
    }
    if (companion.form === "moth") {
      const wingMat = lam(THREE, colorHexFor(pal.accent, 0xd86a3c), {
        transparent: true, opacity: 0.75, side: THREE.DoubleSide,
      });
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), wingMat);
        wing.position.set(s * 0.36, 0.66, -0.05);
        wing.rotation.y = s * 0.7;
        g.add(wing);
      }
    }
    if (companion.form === "comet") {
      const tail = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.7, 8),
        new THREE.MeshBasicMaterial({ color: colorHexFor(pal.glow, 0xffd98f), transparent: true, opacity: 0.55 })
      );
      tail.position.set(0, 0.55, -0.65);
      tail.rotation.x = Math.PI / 2 + 0.35;
      g.add(tail);
    }
    // The true seed-born face (Dec 6, 2026), at stage 0 as
    // a sample stands: the seed's own renderSVG portrait on
    // a disc at the body's front, in place of the primitive
    // crest and eye — the same face the stall shows for
    // this same sample, from this same seed.
    const face = buildTrueFace(THREE, root, companion, 0);
    if (face) {
      face.position.set(0, 0.58, 0.30);
      g.add(face);
    }
    let sprite = null;
    try {
      const cnv = root.document.createElement("canvas");
      cnv.width = cnv.height = 128;
      const ctx = cnv.getContext("2d");
      const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      grad.addColorStop(0, String(pal.glow));
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(cnv), transparent: true, opacity: 0.5, depthWrite: false,
      }));
      sprite.scale.set(2.4, 2.4, 1);
      sprite.position.y = 0.55;
      g.add(sprite);
    } catch { sprite = null; }
    g.scale.setScalar(0.075);
    return { group: g, glowSprite: sprite };
  }

  /* A sample's working stops, from its post — a small round
   * of the post's own ground, in the crew's manner. */
  function castStopsFor(post) {
    if (post === "fire") return crewStopsFor("fire");
    if (post === "years") return crewStopsFor("years");
    if (post === "lectern") {
      return [
        { angle: 2.25, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
        { angle: 2.95, radius: ROOM_SPARK_R, dwellMs: 2800, face: "out" },
        { angle: 1.55, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
      ];
    }
    if (post === "planters") {
      return [
        { angle: 3.85, radius: ROOM_SPARK_R, dwellMs: 3400, face: "out" },
        { angle: 4.15, radius: ROOM_SPARK_R, dwellMs: 2600, face: "out" },
      ];
    }
    if (post === "practice") {
      return [
        { angle: 0.55, radius: ROOM_SPARK_R, dwellMs: 3200, face: "out" },
        { angle: 0.30, radius: ROOM_SPARK_R, dwellMs: 2400, face: "out" },
      ];
    }
    if (post === "porthole") {
      return [
        { angle: -0.35, radius: ROOM_SPARK_R, dwellMs: 3400, face: "out" },
        { angle: -0.62, radius: ROOM_SPARK_R, dwellMs: 2600, face: "out" },
      ];
    }
    // day-desk, and anything unnamed: the day desk's ground.
    return [
      { angle: -1.15, radius: ROOM_SPARK_R, dwellMs: 3200, face: "out" },
      { angle: -0.88, radius: ROOM_SPARK_R, dwellMs: 2400, face: "out" },
    ];
  }

  /* A friend's working stops, from its station. */
  function crewStopsFor(station) {
    if (station === "fire") {
      return [
        { angle: -0.55, radius: 0.085, dwellMs: 3800, face: "centre" },
        { angle: 1.15, radius: 0.155, dwellMs: 2600, face: "centre" },
      ];
    }
    if (station === "keeper-round") {
      return [
        { angle: 2.25, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
        { angle: 1.55, radius: ROOM_SPARK_R, dwellMs: 3000, face: "out" },
      ];
    }
    return [
      { angle: 3.55, radius: 0.44, dwellMs: 4200, face: "out" },
      { angle: 3.85, radius: ROOM_SPARK_R, dwellMs: 2600, face: "out" },
    ];
  }

  function stopPosition(THREE, stop) {
    return new THREE.Vector3(
      Math.sin(stop.angle) * stop.radius, ROOM_FLOOR_Y, -Math.cos(stop.angle) * stop.radius);
  }

  function rebuildCrew(root, THREE) {
    if (!state.crewGroup) return;
    while (state.crewGroup.children.length) {
      const child = state.crewGroup.children[0];
      state.crewGroup.remove(child);
      disposeObject(child);
    }
    state.crewParts = [];
    const crew = state.contents && Array.isArray(state.contents.crew)
      ? state.contents.crew : [];
    const nowMs = root.performance?.now?.() || Date.now();
    for (const entry of crew) {
      if (!entry.mate) continue; // no cradle — named in words, never drawn
      const built = buildMateFigure(THREE, root, entry.mate);
      if (!built) continue;
      const stops = crewStopsFor(entry.station);
      const key = `${entry.role}@${entry.world}`;
      const arriving = !state.seenCrew.has(key);
      state.seenCrew.add(key);
      let startPos;
      if (arriving) {
        // The arrival: in through the Exit door, then to work.
        startPos = stopPosition(THREE, { angle: 0, radius: 0.52 });
        state.arrivalsPending.push(entry.mate.name);
      } else {
        startPos = stopPosition(THREE, stops[0]);
      }
      built.group.position.copy(startPos);
      // The Universal Spark, slice 1: a crew Spark can be
      // tapped. The pick carries who they are; pick() answers
      // with their station's work from the record.
      pickable(built.group, {
        kind: "crew",
        station: entry.station,
        role: entry.role,
        world: entry.world,
        name: entry.mate.name,
      });
      state.crewGroup.add(built.group);
      state.crewParts.push({
        entry,
        group: built.group,
        glowSprite: built.glowSprite,
        stops,
        idx: 0,
        from: startPos.clone(),
        to: stopPosition(THREE, stops[0]),
        startedAt: nowMs,
        legMs: arriving ? 2600 : 0,
        dwellUntil: arriving ? 0 : nowMs + stops[0].dwellMs,
        arriving,
      });
    }
    // The starter crew: the sample cast at the posts the
    // record crew does not hold (the contents already applied
    // the rule). Samples are standing crew — they are already
    // aboard, so there is no arrival and no seen-state; they
    // simply stand at their posts and work their rounds, and
    // they step back post by post as the record crew grows
    // (a rebuild on changed contents is what moves them).
    const cast = state.contents && Array.isArray(state.contents.cast)
      ? state.contents.cast : [];
    for (const member of cast) {
      const companion = state.castCompanions
        ? state.castCompanions.get(member.name) : null;
      if (!companion) continue; // named in words, not drawn
      const built = buildCastFigure(THREE, root, companion);
      if (!built) continue;
      const stops = castStopsFor(member.post);
      const startPos = stopPosition(THREE, stops[0]);
      built.group.position.copy(startPos);
      // The Universal Spark, slice 1: a cast Spark can be
      // tapped too — framed as a sample in every line, as
      // everywhere else the cast is named.
      pickable(built.group, {
        kind: "cast",
        post: member.post,
        name: member.name,
      });
      state.crewGroup.add(built.group);
      state.crewParts.push({
        entry: Object.freeze({ cast: true, name: member.name, kind: member.kind, post: member.post }),
        group: built.group,
        glowSprite: built.glowSprite,
        stops,
        idx: 0,
        from: startPos.clone(),
        to: startPos.clone(),
        startedAt: nowMs,
        legMs: 0,
        dwellUntil: nowMs + stops[0].dwellMs,
        arriving: false,
      });
    }
  }

  /* The Hearth hour (Dec 15, 2026): at the Day Turn's
   * third hour — Hearth, 3 of 13 — the fire-post company
   * tends the fire: for that hour's span their round stands
   * at the fire post (their first stop) instead of walking
   * out to their farther stop, and a figure caught away
   * from the fire walks back to it. The hour is read from
   * Grand13, the one authority, at the visitor's own zone;
   * where the reckoning is absent the round walks as it
   * always has. This is scheduling of the existing stops,
   * not new behaviour. */
  function hearthHourStands() {
    try {
      const root = globalThis;
      if (!root.Grand13 || typeof root.Grand13.dayTurn !== "function") return false;
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const turn = root.Grand13.dayTurn({ date: new Date(), timeZone });
      return Boolean(turn && turn.hourName === "Hearth");
    } catch {
      return false;
    }
  }

  function isFirePost(part) {
    const entry = part.entry || {};
    return entry.station === "fire" || entry.post === "fire";
  }

  function updateCrew(context, nowMs, reduced) {
    const THREE = context.THREE;
    if (!THREE) return;
    for (const part of state.crewParts) {
      const g = part.group;
      if (reduced) {
        const home = stopPosition(THREE, part.stops[0]);
        g.position.copy(home);
        g.rotation.y = Math.atan2(-home.x, -home.z);
        continue;
      }
      if (part.legMs > 0) {
        const t = Math.min(1, (nowMs - part.startedAt) / part.legMs);
        const eased = t * t * (3 - 2 * t);
        g.position.lerpVectors(part.from, part.to, eased);
        g.position.y = ROOM_FLOOR_Y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.003;
        const dx = part.to.x - part.from.x;
        const dz = part.to.z - part.from.z;
        if (Math.abs(dx) + Math.abs(dz) > 0.001) g.rotation.y = Math.atan2(dx, dz);
        if (t >= 1) {
          part.legMs = 0;
          part.arriving = false;
          part.dwellUntil = nowMs + part.stops[part.idx].dwellMs;
        }
        continue;
      }
      g.position.y = ROOM_FLOOR_Y + Math.sin(nowMs / 1300 + part.idx) * 0.0012;
      const stop = part.stops[part.idx];
      if (stop.face === "centre") {
        g.rotation.y = Math.atan2(-g.position.x, -g.position.z);
      } else {
        g.rotation.y = Math.atan2(g.position.x, g.position.z);
      }
      if (nowMs >= part.dwellUntil) {
        // The Hearth hour: the fire-post company stands at
        // the fire for the hour's span — their next stop is
        // the fire post again, not the farther stop.
        const tendFire = part.stops.length > 1 && isFirePost(part) && hearthHourStands();
        part.idx = tendFire ? 0 : (part.idx + 1) % part.stops.length;
        part.from = g.position.clone();
        part.to = stopPosition(THREE, part.stops[part.idx]);
        const dist = part.from.distanceTo(part.to);
        part.legMs = Math.max(700, (dist / 0.045) * 1000);
        part.startedAt = nowMs;
      }
    }
  }

  /* The Spark's round of the room's stations, on its own
   * gait, dwelling at each. Its pace is the companion's own
   * (shape.pace from the seed). Under reduced motion or the
   * still tier it stands by the room's fire — the designed
   * still mode of the visit, not a degraded one. The figure
   * exists only in the room (Dec 3, 2026), so this round is
   * the one circuit; a flight out (state.sparkExit) walks
   * its last leg here and is gone at the door. */
  function updateRoam(context, nowMs, reduced) {
    const spark = state.parts.sparkGroup;
    if (!spark) return;
    const THREE = context.THREE;
    const circuit = ROOM_WAYPOINTS;
    const floorY = ROOM_FLOOR_Y;
    if (reduced) {
      if (state.sparkExit) {
        // In the still mode the leaving is instant, as the
        // visit is: no leg is walked, the figure is gone.
        state.sparkExit = false;
        disposeObject(spark);
        if (state.parts.sparkGroup === spark) state.parts.sparkGroup = null;
        state.parts.wrapMesh = null;
        state.context?.requestRender?.();
        return;
      }
      const fire = waypointPosition(circuit[0], new THREE.Vector3());
      spark.position.set(fire.x, fire.y, fire.z);
      spark.rotation.y = Math.atan2(-fire.x, -fire.z);
      return;
    }
    const roam = state.roam;
    const pace = Math.max(0.5, Math.min(2, state.companion?.shape?.pace || 1));
    if (!roam.from) {
      const start = waypointPosition(circuit[0], new THREE.Vector3());
      roam.from = start.clone(); roam.to = start.clone();
      roam.dwellUntil = nowMs + circuit[0].dwellMs;
      spark.position.copy(start);
    }
    if (roam.legMs > 0) {
      const t = Math.min(1, (nowMs - roam.startedAt) / roam.legMs);
      const eased = t * t * (3 - 2 * t);
      spark.position.lerpVectors(roam.from, roam.to, eased);
      // Bob as it travels — its own small gait bob.
      spark.position.y = floorY + Math.abs(Math.sin(t * Math.PI * 3)) * 0.006;
      const dx = roam.to.x - roam.from.x;
      const dz = roam.to.z - roam.from.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.001) {
        spark.rotation.y = Math.atan2(dx, dz);
      }
      if (t >= 1) {
        roam.legMs = 0;
        if (state.sparkExit) {
          // The flight out is done: the figure leaves the
          // scene at the door, and the heart stands untended
          // until the keeper's next visit.
          state.sparkExit = false;
          disposeObject(spark);
          if (state.parts.sparkGroup === spark) state.parts.sparkGroup = null;
          state.parts.wrapMesh = null;
          state.context?.requestRender?.();
          return;
        }
        const wp = roam.greeting ? null : circuit[roam.leg];
        roam.dwellUntil = nowMs + (roam.greeting ? 4200 : (wp ? wp.dwellMs : 3000));
        roam.greeting = false;
        // Facing the work: at a station it turns out to the
        // station it serves; at the rim it witnesses outward;
        // at the fire it faces the heart.
        const faceOut = wp && (wp.face === "rim" || wp.face === "out" || wp.name === "rim");
        if (faceOut) {
          spark.rotation.y = Math.atan2(spark.position.x, spark.position.z);
        } else {
          spark.rotation.y = Math.atan2(-spark.position.x, -spark.position.z);
        }
      }
      return;
    }
    // Dwelling; the wrap breathes (its own seed pace).
    spark.position.y = floorY + Math.sin(nowMs / 1100) * 0.0022;
    if (nowMs >= roam.dwellUntil) {
      const next = (roam.leg + 1) % circuit.length;
      roam.leg = next;
      roam.from = spark.position.clone();
      roam.to = waypointPosition(circuit[next], new THREE.Vector3());
      const dist = roam.from.distanceTo(roam.to);
      roam.legMs = Math.max(600, (dist / (0.055 * pace)) * 1000);
      roam.startedAt = nowMs;
    }
  }

  /* ── The visit (page layer) ─────────────────────────────── */

  function setCentreUi(root, active) {
    const doc = root.document;
    if (!doc) return;
    doc.documentElement.classList.toggle("hearth-centre-active", active);
    const enterBtn = doc.getElementById("hearth-centre-enter");
    const leaveBtn = doc.getElementById("hearth-centre-leave");
    if (enterBtn) enterBtn.hidden = active;
    if (leaveBtn) leaveBtn.hidden = !active;
  }


  /* The plate watch (Dec 15, 2026): the one crew group
   * stands in the room while the room stands, and on the
   * plate while it does not — the same figures at the same
   * stops (their stops already sit at plate radii, on the
   * plate's own plane), walking the same rounds. Moving the
   * one group between its two parents is what keeps the
   * rule the lectern and goods already keep: one standing
   * of each figure, never two. The keeper's own Spark is
   * never moved by this — its figure is raised and struck
   * by the visit alone (Dec 3, 2026). */
  function placeCrewGroup() {
    if (!state.crewGroup) return;
    const parent = state.roomStanding ? state.roomGroup : state.plateCrewGroup;
    if (parent && state.crewGroup.parent !== parent) parent.add(state.crewGroup);
  }

  /* The room stands while the keeper is inside it — and
   * while it stands, the plate's lectern, goods, and station
   * posts yield to their room-scale stations. The Spark's
   * comings and goings are flights, never appearances
   * (Dec 3, 2026): entering raises its figure at the room's
   * door — the crew's own arrival post — and the greeting leg
   * in enterCentreView carries it in to the keeper; leaving
   * walks it back to the door and it is gone, so no figure
   * ever stands at the heart outside the visit. */
  function setRoomStanding(root, standing) {
    state.roomStanding = standing;
    if (state.roomGroup) state.roomGroup.visible = standing;
    // The company follows the room's standing: into the
    // room as it stands, out onto the plate as it unstands.
    placeCrewGroup();
    const parts = state.parts;
    if (parts.lectern) parts.lectern.visible = !standing;
    if (parts.goods) parts.goods.visible = !standing;
    if (parts.stations) parts.stations.visible = !standing;
    if (parts.goldThread) parts.goldThread.visible = !standing;
    if (standing) {
      // A re-entry mid-flight-out calls the Spark back: the
      // exit is cancelled where it stands, and the greeting
      // leg in enterCentreView owns its next motion.
      state.sparkExit = false;
      let raised = false;
      if (!parts.sparkGroup && state.context) {
        rebuildDynamic(root, state.context);
        raised = Boolean(parts.sparkGroup);
      }
      if (parts.sparkGroup) {
        const THREE = state.context?.THREE;
        if (raised && THREE) {
          // Newly raised: it comes in through the door, not
          // from the fire — the greeting starts at the door.
          const door = waypointPosition(ROOM_DOOR_WAYPOINT, new THREE.Vector3());
          parts.sparkGroup.position.copy(door);
          state.roam = {
            leg: 0, from: door.clone(), to: door.clone(),
            startedAt: 0, legMs: 0, dwellUntil: 0, greeting: false,
          };
        } else {
          state.roam.legMs = 0;
          state.roam.greeting = false;
        }
      }
    } else if (parts.sparkGroup) {
      const THREE = state.context?.THREE;
      if (!THREE || prefersReducedMotion(root)) {
        // Under reduced motion the leaving is instant, as
        // the visit is.
        disposeObject(parts.sparkGroup);
        parts.sparkGroup = null;
        parts.wrapMesh = null;
        state.sparkExit = false;
      } else {
        // The flight out: one last leg to the door, walked
        // by updateRoam, which removes the figure at the
        // door. The greeting's own pace carries it.
        const roam = state.roam;
        roam.from = parts.sparkGroup.position.clone();
        roam.to = waypointPosition(ROOM_DOOR_WAYPOINT, new THREE.Vector3());
        const dist = roam.from.distanceTo(roam.to);
        roam.legMs = Math.max(500, (dist / 0.06) * 1000);
        roam.startedAt = root.performance?.now?.() || Date.now();
        roam.greeting = false;
        state.sparkExit = true;
      }
    }
  }

  function prefersReducedMotion(root) {
    try { return Boolean(root.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches); }
    catch { return false; }
  }

  function enterCentreView(root, { instant = false } = {}) {
    const cam = root.LivingTimeSphereCamera;
    if (!cam?.enterCentre) return false;
    const entered = cam.enterCentre(root.performance?.now?.() || Date.now(), !instant);
    state.centreActive = true;
    // A visit adopts the room however it came to stand: if the
    // zoom road stood it (the inside view), the visit owns its
    // standing from here and its own leaving unstands it.
    state.stoodByZoom = false;
    state.sparkSpokenThisVisit = false;
    state.rememberedThisVisit = false;
    if (!state.rota) loadHousehold(root);
    armVisitSpeech(root);
    setCentreUi(root, true);
    setRoomStanding(root, true);
    // Once the centre flight lands, the eye settles to
    // standing height — the camera's own moveTo, which does
    // not clear centre mode; leaving restores the saved
    // outside state whole, settle and all.
    if (state.settleTimer) { try { root.clearTimeout(state.settleTimer); } catch { /* gone */ } }
    state.settleTimer = root.setTimeout?.(() => {
      state.settleTimer = null;
      if (!state.centreActive) return;
      const camNow = root.LivingTimeSphereCamera;
      const s = camNow?.getState?.();
      if (!camNow?.moveTo || !s) return;
      camNow.moveTo({
        dist: s.dist, phi: STANDING_PHI,
        nowMs: root.performance?.now?.() || Date.now(),
        animated: !instant && !prefersReducedMotion(root),
        durationMs: 1100,
      });
    }, instant ? 40 : 940);
    // The Spark comes to the keeper: a greeting leg to the
    // room's near floor on the keeper's side, then its round
    // of the stations.
    if (state.parts.sparkGroup && cam.getState) {
      const theta = cam.getState().theta || 0;
      const THREE = state.context?.THREE;
      if (THREE) {
        const roam = state.roam;
        roam.from = state.parts.sparkGroup.position.clone();
        roam.to = new THREE.Vector3(Math.sin(theta) * 0.30, ROOM_FLOOR_Y, -Math.cos(theta) * 0.30);
        const dist = roam.from.distanceTo(roam.to);
        roam.legMs = Math.max(500, (dist / 0.06) * 1000);
        roam.startedAt = root.performance?.now?.() || Date.now();
        roam.greeting = true;
      }
    }
    try {
      const url = new root.URL(root.location.href);
      url.hash = "hearth-centre";
      root.history?.replaceState?.(null, "", url);
    } catch { /* the visit stands without the mark */ }
    return entered;
  }

  function leaveCentreView(root) {
    const cam = root.LivingTimeSphereCamera;
    cam?.exitCentre?.(root.performance?.now?.() || Date.now());
    state.centreActive = false;
    clearVisitTimers(root);
    hushFire(root);
    if (state.settleTimer) {
      try { root.clearTimeout(state.settleTimer); } catch { /* gone */ }
      state.settleTimer = null;
    }
    setRoomStanding(root, false);
    setCentreUi(root, false);
    try {
      const url = new root.URL(root.location.href);
      url.hash = "";
      root.history?.replaceState?.(null, "", url);
    } catch { /* the leaving stands without the mark */ }
  }

  /* Doors between stations are walked: tapping a station
   * turns the keeper's eye to face it (the camera's own
   * moveTo, the short way round, staying inside centre mode)
   * and sends the keeper's Spark walking to that station,
   * where its round resumes. */
  function travelToStation(root, stationId) {
    if (!state.centreActive) return;
    const st = roomStation(stationId);
    if (!st) return;
    const cam = root.LivingTimeSphereCamera;
    const s = cam?.getState?.();
    if (cam?.moveTo && s) {
      const target = st.angle + Math.PI;
      const twoPi = Math.PI * 2;
      const delta = ((target - s.theta) % twoPi + Math.PI * 3) % twoPi - Math.PI;
      cam.moveTo({
        dist: s.dist, phi: STANDING_PHI, theta: s.theta + delta,
        nowMs: root.performance?.now?.() || Date.now(),
        animated: !prefersReducedMotion(root),
        durationMs: 1100,
      });
    }
    const idx = ROOM_WAYPOINTS.findIndex((w) => w.name === stationId);
    const THREE = state.context?.THREE;
    if (idx >= 0 && state.parts.sparkGroup && THREE) {
      const roam = state.roam;
      roam.leg = idx;
      roam.from = state.parts.sparkGroup.position.clone();
      roam.to = waypointPosition(ROOM_WAYPOINTS[idx], new THREE.Vector3());
      const dist = roam.from.distanceTo(roam.to);
      const pace = Math.max(0.5, Math.min(2, state.companion?.shape?.pace || 1));
      roam.legMs = Math.max(600, (dist / (0.055 * pace)) * 1000);
      roam.startedAt = root.performance?.now?.() || Date.now();
      roam.greeting = false;
    }
  }

  function mountPage(root) {
    if (!root.document) return;
    const doc = root.document;
    // The module's own stylesheet, set on the page the way the
    // companion layer sets its families — the shell's only
    // change is this file's one script line (P3).
    if (!doc.querySelector('link[data-hearth-centre="css"]')) {
      const css = doc.createElement("link");
      css.rel = "stylesheet";
      css.href = "assets/css/sphere-hearth-centre.css?v=20261203-2&pl=20261130-polish";
      css.setAttribute("data-hearth-centre", "css");
      doc.head.appendChild(css);
    }
    root.LivingTimeSphereExtensionHost?.register?.(extension);
    armSeatedWord(root);

    const buildControls = () => {
      const wrap = doc.querySelector(".sphere-canvas-wrap");
      if (!wrap || doc.getElementById("hearth-centre-enter")) return Boolean(wrap);
      const bar = doc.createElement("div");
      bar.className = "hearth-centre-controls";
      const enter = doc.createElement("button");
      enter.type = "button";
      enter.id = "hearth-centre-enter";
      enter.className = "hearth-centre-btn";
      // Sphere cure (Dec 18, 2026, Fault 1): the pill is the
      // door, so it says so — "Go to the Hearth". The edge
      // marker and the bottom-nav tab keep their names;
      // making the Hearth itself the door is held for Aaron.
      enter.textContent = "Go to the Hearth";
      enter.addEventListener("click", () => enterCentreView(root));
      const leave = doc.createElement("button");
      leave.type = "button";
      leave.id = "hearth-centre-leave";
      leave.className = "hearth-centre-btn";
      leave.textContent = "See the whole Sphere";
      leave.hidden = true;
      leave.addEventListener("click", () => leaveCentreView(root));
      bar.appendChild(enter);
      bar.appendChild(leave);
      wrap.appendChild(bar);
      /*
       * The Hearth's edge marker (Dec 3, 2026 — Aaron's law is
       * the Hearth always visible; his close day-zoom screenshot
       * showed the centre gone from the frame with nothing
       * naming where it went). The marker is built here and
       * driven from this module's render pass: whenever the
       * hearth's projection falls outside the stage, the marker
       * stands at the stage's edge in the centre's direction,
       * and one tap flies home by the standing reset-view road.
       * When the hearth is in frame, no marker stands. The
       * protected day-zoom is untouched: this answers its
       * leaving, it does not change its road.
       */
      const marker = doc.createElement("button");
      marker.type = "button";
      marker.id = "hearth-centre-marker";
      marker.className = "hearth-centre-marker";
      marker.setAttribute("data-hearth-marker", "");
      marker.setAttribute("aria-label", "The Hearth — return to the centre of the Sphere");
      marker.innerHTML = `<svg class="hearth-centre-marker-flame" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c1.8 3.1 5.5 6.6 5.5 11a5.5 5.5 0 1 1-11 0c0-1.9.8-3.6 1.9-5.2.5 1 1.3 1.8 2.3 2.2C10.3 8.6 11 5.4 12 2.5z" fill="currentColor"/></svg><span>The Hearth</span>`;
      marker.hidden = true;
      marker.addEventListener("click", () => {
        try { root.LivingTimeSphereRenderer3d?.resetView?.(); } catch { /* best-effort, as every cross-module call here */ }
        try { root.LivingTimeSphereInteraction?.resetView?.(wrap); } catch { /* best-effort */ }
      });
      wrap.appendChild(marker);
      state.marker = marker;
      state.markerWrap = wrap;
      return true;
    };

    const armArrival = () => {
      // Arrival is signalled by the visit parameter (the
      // Companions doors) or by the hash (the mark the visit
      // itself leaves in the address on entry).
      const arrived = String(root.location?.hash || "").includes("hearth-centre")
        || String(root.location?.search || "").includes("visit=hearth-centre");
      if (!arrived) return;
      state.centreActive = true; // the extension enters on mount
      let tries = 0;
      const timer = root.setInterval(() => {
        tries += 1;
        const cam = root.LivingTimeSphereCamera;
        const ready = cam?.enterCentre
          && root.LivingTimeSphereExtensionHost?.isMounted?.(EXTENSION_ID);
        if (ready) {
          root.clearInterval(timer);
          enterCentreView(root);
        } else if (tries > 90) {
          root.clearInterval(timer);
          state.centreActive = false;
        }
      }, 400);
    };

    if (doc.readyState === "loading") {
      doc.addEventListener("DOMContentLoaded", () => { buildControls(); armArrival(); }, { once: true });
    } else {
      buildControls();
      armArrival();
    }
    // The wrap can arrive after this module (the rebuilt shell
    // arranges the stage): keep a short watch for it.
    let watch = 0;
    const watchTimer = root.setInterval(() => {
      watch += 1;
      if (buildControls() || watch > 40) root.clearInterval(watchTimer);
    }, 500);
  }

  return Object.freeze({
    VERSION,
    EXTENSION_ID,
    COLORS,
    ELEMENT_COLORS,
    colorHexFor,
    mixHex,
    validDays,
    gildedDaysFor,
    embersFor,
    heartTintFor,
    goldThreadFor,
    risingEmbersFor,
    RISING_EMBER_COUNT,
    roomContentsFor,
    shipsLogFor,
    isFeedingEntry,
    feedingRotaFor,
    feedingTodayLine,
    feedingWeekLines,
    takeArrivalMark,
    welcomeLineFor,
    spokenDaysFor,
    markDaySpoken,
    rememberingPickFor,
    rememberingLineFor,
    ARRIVAL_KEY,
    REMEMBERED_KEY,
    moonElementFor,
    moonTintHex,
    teamSectionText,
    parseTeam,
    deriveMate,
    crewLine,
    mateTitle,
    matePlace,
    stationForRole,
    sampleCastFor,
    castAtWorkFor,
    KEEPER_SPARK_JOB,
    stationWorkFor,
    CAST_POSTS,
    extension,
    enterCentreView,
    leaveCentreView,
    mountPage,
    diagnostics() {
      return Object.freeze({
        mounted: Boolean(state.group),
        centreActive: state.centreActive,
        hasSpark: Boolean(state.contents?.hasSpark),
        embers: state.contents?.embers.count || 0,
        risingEmbers: state.parts.embers?.userData?.hearthMotes?.motes.length || 0,
        goldThread: Boolean(state.parts.goldThread),
        litRim: Boolean(state.parts.litRim),
        cards: state.contents?.cards.length || 0,
        honours: state.contents?.honours.length || 0,
        goods: state.contents?.goods.length || 0,
        crew: state.contents?.crew.length || 0,
        cast: state.contents?.cast.length || 0,
      });
    },
  });
});
