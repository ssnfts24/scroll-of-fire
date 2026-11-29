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
 *   - the keeper's own Spark — crew, not a statue — roaming
 *     its small round on the plate (the fire, the lectern, the
 *     rim), tending and witnessing on its own seed-born gait,
 *     and coming to the keeper when the keeper enters. Where
 *     there is no record there is no Spark: the heart stands
 *     lit and untended, and no stand-in ever stands in;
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

  const VERSION = "1.0.0";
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

  function plainId(id) {
    return String(id || "").replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }

  /* Everything the room holds, as plain data — the record's
   * contents and nothing else. The tests pin this shape: the
   * room is the record, so what is counted here is what stands
   * there. */
  function roomContentsFor({ sparkRecord, wholeRecord, genesisPd, shownYear, recordYear } = {}) {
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
    sparkSpokenThisVisit: false,
    ring: { active: false, startedAt: 0 },
    roam: { leg: 0, from: null, to: null, startedAt: 0, legMs: 0, dwellUntil: 0, greeting: false },
    recordHandler: null,
    disposed: false,
  };

  const WAYPOINTS = [
    { name: "fire", angle: -0.7, radius: 0.082, dwellMs: 5200 },
    { name: "lectern", angle: 2.25, radius: 0.118, dwellMs: 3400 },
    { name: "rim", angle: 0.9, radius: 0.163, dwellMs: 4200 },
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
      try {
        const res = await root.fetch("assets/data/spark-goods.json");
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
    if (state.doors.whole && store) {
      try {
        const text = state.doors.whole.readStored(store);
        if (text) wholeRecord = state.doors.whole.parse(text, Core);
      } catch { wholeRecord = null; }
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
      todayYear: Number(today?.patternYear || 0) || null,
      archetype: Array.isArray(pos?.dayArchetype) ? pos.dayArchetype : null,
      summary: pos,
    };
  }

  function refreshContents(root, context) {
    const shown = shownFromContext(context);
    state.shown = shown;
    const contents = roomContentsFor({
      sparkRecord: state.sparkRecord,
      wholeRecord: state.wholeRecord,
      genesisPd: state.genesisPd,
      shownYear: shown.selectedYear,
      recordYear: shown.todayYear,
    });
    const key = [
      contents.hasSpark ? state.sparkRecord.seed : "none",
      contents.embers.days.join(","),
      contents.embers.gilded.join(","),
      contents.cards.join(","),
      contents.honours.join(","),
      contents.goods.map((g) => `${g.id}=${g.origin}`).join(","),
      shown.selectedYear || 0,
    ].join("|");
    const changed = key !== state.contentsKey;
    state.contents = contents;
    state.contentsKey = key;
    return changed;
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
    // The stone ring around the pin's base.
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.037, 0.0085, 8, 28),
      lam(THREE, COLORS.stone, { roughness: 0.9, metalness: 0.05 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = PLATE_Y + 0.002;
    g.add(ring);
    const brassRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.049, 0.0035, 6, 28),
      lam(THREE, COLORS.brassDark, { metalness: 0.8, roughness: 0.4 })
    );
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = PLATE_Y + 0.001;
    g.add(brassRing);
    // The ember bed inside the ring: the core's held glow,
    // emissive only — the heart adds no light of its own.
    const bed = new THREE.Mesh(
      new THREE.CircleGeometry(0.034, 24),
      new THREE.MeshBasicMaterial({ color: COLORS.centerGlow, transparent: true, opacity: 0.85 })
    );
    bed.rotation.x = -Math.PI / 2;
    bed.position.y = PLATE_Y + 0.0015;
    g.add(bed);
    // The flame: one instanced draw of small cones, shaped by
    // the breath in the render hook.
    const flameCount = 9;
    const flame = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.006, 0.03, 5),
      new THREE.MeshBasicMaterial({ color: COLORS.centerGlow, transparent: true, opacity: 0.9 }),
      flameCount
    );
    flame.name = "hearth-centre-flame";
    flame.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    g.add(flame);
    return { group: g, bed, flame, flameCount };
  }

  function buildEmbers(THREE, contents) {
    const days = contents.embers.days;
    const gilded = new Set(contents.embers.gilded);
    const positions = new Float32Array(days.length * 3);
    const colors = new Float32Array(days.length * 3);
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
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.011, vertexColors: true, transparent: true, opacity: 0.95,
      sizeAttenuation: true, depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    points.name = "hearth-centre-embers";
    return points;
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
    const crest = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.34, 6),
      new THREE.MeshBasicMaterial({ color: colorHexFor(pal.accent, 0xd86a3c) })
    );
    crest.position.y = 1.02;
    g.add(crest);
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }));
    eyeW.position.set(0, 0.62, 0.33);
    g.add(eyeW);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x1a1410 }));
    pupil.position.set(0, 0.62, 0.45);
    g.add(pupil);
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
    // grown by stage — then the whole figure is scaled to stand
    // on the hub plate beside the fire.
    const size = (companion.shape && companion.shape.size) || 1;
    const scale = size * (0.85 + state.stageIndex * 0.22) * 0.105;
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
    const wp = WAYPOINTS[1];
    g.position.set(Math.sin(wp.angle) * 0.148, PLATE_Y, -Math.cos(wp.angle) * 0.148);
    g.rotation.y = wp.angle + Math.PI;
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
    out.set(Math.sin(wp.angle) * wp.radius, PLATE_Y, -Math.cos(wp.angle) * wp.radius);
    return out;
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
      const THREE = context.THREE;
      if (!THREE || !context.scene) return;
      const group = new THREE.Group();
      group.name = "hearth-centre";
      state.group = group;
      const hearth = buildHearth(THREE);
      group.add(hearth.group);
      state.parts.hearth = hearth;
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
      // Aaron's shape: entering by zoom stands beside entering
      // by the button. A keeper who flies the camera in close
      // to the heart (inside the centre distance, having first
      // stood at a normal viewing distance) has arrived — the
      // visit opens, and Exit restores where they were.
      const camDist = Number(context.cameraState?.dist);
      if (!state.centreActive && Number.isFinite(camDist)) {
        if (camDist > 1.5) state.zoomArmed = true;
        else if (state.zoomArmed && camDist <= 0.95) {
          state.zoomArmed = false;
          enterCentreView(globalThis);
        }
      }
      const root = globalThis;
      const reduced = Boolean(context.reducedMotion)
        || String(context.motionMode || "") === "still";
      const shed = Boolean(context.quality && context.quality.breathing === false);
      const breath = !reduced && root.LivingTimeSphereAnimation?.breathValue
        ? root.LivingTimeSphereAnimation.breathValue()
        : 0.5;
      // The flame, shaped by the core's breath.
      const flame = parts.hearth.flame;
      if (flame) {
        const dummy = renderDummy(context.THREE);
        const n = parts.hearth.flameCount;
        for (let i = 0; i < n; i++) {
          const angle = (i / n) * Math.PI * 2;
          const flicker = reduced ? 1 : 0.82 + 0.3 * Math.sin(nowMs / 340 + i * 1.7) * breath + 0.18 * breath;
          dummy.position.set(Math.sin(angle) * 0.024, PLATE_Y + 0.016, -Math.cos(angle) * 0.024);
          dummy.scale.set(1, Math.max(0.4, flicker), 1);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          flame.setMatrixAt(i, dummy.matrix);
        }
        flame.instanceMatrix.needsUpdate = true;
        flame.material.opacity = shed ? 0.55 : 0.75 + 0.25 * breath;
      }
      if (parts.hearth.bed) {
        parts.hearth.bed.material.opacity = reduced ? 0.7 : 0.6 + 0.3 * breath;
      }
      if (parts.embers) {
        parts.embers.material.opacity = shed ? 0.4 : 0.7 + 0.3 * breath;
      }
      if (parts.honourFlames) {
        parts.honourFlames.visible = !shed;
      }
      // The Spark at work: its round, on its own gait.
      if (parts.sparkGroup) {
        updateRoam(context, nowMs, reduced);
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
        return {
          handled: true,
          type: "hearth-centre-spark",
          label: name ? `${name}, at work at the heart` : "Your Spark, at work at the heart",
          title: name || "Your Spark",
          summary: shown.patternDay
            ? `Moon ${shown.moon} · Day ${shown.moonDay} · Pattern Day ${shown.patternDay} of 364.${arch}`
            : "The day as it stands.",
          position: hits[0].point
            ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
            : null,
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
        return {
          handled: true,
          type: "hearth-centre-stations",
          label: "The crew's stations",
          title: "Stations of the ship",
          summary: STATIONS.map((s) => s.label).join(" ")
            + " The posts stand ready; the crew themselves come aboard as they are won in the game, by the record.",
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
        showDistance: 1.6, resetDistance: 1.9, detailDistance: 1.0,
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
      if (state.parts.lectern) {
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
      return targets;
    },

    dispose() {
      state.disposed = true;
      if (state.recordHandler) {
        globalThis.removeEventListener?.("sof:life-atlas-records-changed", state.recordHandler);
        globalThis.removeEventListener?.("storage", state.recordHandler);
        state.recordHandler = null;
      }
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
    state.parts.hearth.bed.material.color.setHex(mixHex(tint, COLORS.centerGlow, 0.45));
    state.parts.hearth.flame.material.color.setHex(mixHex(tint, COLORS.centerGlow, 0.3));
  }

  function rebuildDynamic(root, context) {
    const THREE = context.THREE;
    if (!THREE || !state.group) return;
    const parts = state.parts;
    // Embers.
    disposeObject(parts.embers);
    parts.embers = null;
    if (state.contents.embers.count) {
      parts.embers = buildEmbers(THREE, state.contents);
      state.group.add(parts.embers);
    }
    // The Spark.
    disposeObject(parts.sparkGroup);
    parts.sparkGroup = null;
    parts.wrapMesh = null;
    if (state.contents.hasSpark) {
      const built = buildSpark(THREE, root);
      if (built) {
        parts.sparkGroup = built.group;
        parts.wrapMesh = built.wrapMesh;
        const start = waypointPosition(WAYPOINTS[0], new THREE.Vector3());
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
    context.requestRender?.();
  }

  /* The Spark's round, on its own gait: fire → lectern → rim
   * → fire, dwelling at each. Its pace is the companion's own
   * (shape.pace from the seed). Under reduced motion or the
   * still tier it stands by the fire — the designed still
   * mode, not a degraded one. */
  function updateRoam(context, nowMs, reduced) {
    const spark = state.parts.sparkGroup;
    if (!spark) return;
    const THREE = context.THREE;
    if (reduced) {
      const fire = waypointPosition(WAYPOINTS[0], new THREE.Vector3());
      spark.position.set(fire.x, fire.y, fire.z);
      spark.rotation.y = Math.atan2(-fire.x, -fire.z);
      return;
    }
    const roam = state.roam;
    const pace = Math.max(0.5, Math.min(2, state.companion?.shape?.pace || 1));
    if (!roam.from) {
      const start = waypointPosition(WAYPOINTS[0], new THREE.Vector3());
      roam.from = start.clone(); roam.to = start.clone();
      roam.dwellUntil = nowMs + WAYPOINTS[0].dwellMs;
      spark.position.copy(start);
    }
    if (roam.legMs > 0) {
      const t = Math.min(1, (nowMs - roam.startedAt) / roam.legMs);
      const eased = t * t * (3 - 2 * t);
      spark.position.lerpVectors(roam.from, roam.to, eased);
      // Bob as it travels — its own small gait bob.
      spark.position.y = PLATE_Y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.006;
      const dx = roam.to.x - roam.from.x;
      const dz = roam.to.z - roam.from.z;
      if (Math.abs(dx) + Math.abs(dz) > 0.001) {
        spark.rotation.y = Math.atan2(dx, dz);
      }
      if (t >= 1) {
        roam.legMs = 0;
        const wp = roam.greeting ? null : WAYPOINTS[roam.leg];
        roam.dwellUntil = nowMs + (roam.greeting ? 4200 : (wp ? wp.dwellMs : 3000));
        roam.greeting = false;
        // At the rim it witnesses: it faces outward, to the ring.
        if (wp && wp.name === "rim") {
          spark.rotation.y = Math.atan2(spark.position.x, spark.position.z);
        } else {
          spark.rotation.y = Math.atan2(-spark.position.x, -spark.position.z);
        }
      }
      return;
    }
    // Dwelling; the wrap breathes (its own seed pace).
    spark.position.y = PLATE_Y + Math.sin(nowMs / 1100) * 0.0022;
    if (nowMs >= roam.dwellUntil) {
      const next = (roam.leg + 1) % WAYPOINTS.length;
      roam.leg = next;
      roam.from = spark.position.clone();
      roam.to = waypointPosition(WAYPOINTS[next], new THREE.Vector3());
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
    const place = doc.getElementById("hearth-centre-place");
    if (place) place.hidden = !active;
    if (active) refreshPlaceTruth(root);
  }

  /* The place speaks only what the record says, at the moment
   * the keeper enters: the ship's log at the lectern, and the
   * Stall door carrying the count of what the Spark holds —
   * the living doors' site-side truth. */
  function refreshPlaceTruth(root) {
    const doc = root.document;
    if (!state.contents) {
      try { readRecords(root); } catch { /* the log says what it can */ }
    }
    const logEl = doc.getElementById("hearth-centre-log");
    if (logEl) {
      const lines = shipsLogFor({
        sparkRecord: state.sparkRecord,
        wholeRecord: state.wholeRecord,
        sparkName: sparkName(root),
      });
      logEl.innerHTML = "";
      for (const line of lines) {
        const li = doc.createElement("li");
        li.textContent = line;
        logEl.appendChild(li);
      }
    }
    const stallNote = doc.getElementById("hearth-door-stall-note");
    if (stallNote && state.contents) {
      const n = state.contents.goods.length;
      stallNote.textContent = n
        ? `What your Spark can carry — the shop, kept presence-only. Your Spark already carries ${n} thing${n === 1 ? "" : "s"}.`
        : "What your Spark can carry — the shop, kept presence-only.";
    }
  }

  /* The Hearth as its own place (Aaron's shape, Nov 29, 2026,
   * 14:19 PST): entering brings the keeper to the Hearth — its
   * own room with its own address (#hearth-centre) — whose sky
   * is the Sphere seen from inside, and from which the keeper
   * goes out to everything the Hearth ties into. The place is
   * a VIEW on the one instrument, not a second page with a
   * second Sphere: a separate page would have to boot a second
   * scene, and then the sky would be a copy, not the Sphere.
   * The room docks below the stage (Uncovered Sphere law). */
  function buildPlace(root) {
    const doc = root.document;
    if (doc.getElementById("hearth-centre-place")) return;
    const wrap = doc.querySelector(".sphere-canvas-wrap");
    if (!wrap || !wrap.parentElement) return;
    const place = doc.createElement("section");
    place.id = "hearth-centre-place";
    place.className = "hearth-centre-place";
    place.hidden = !state.centreActive;
    place.setAttribute("aria-label", "The Hearth — the inner world at the centre of the Sphere");
    const doors = [
      { href: "companions.html#spark-stall", label: "The Stall", note: "What your Spark can carry — the shop, kept presence-only.", noteId: "hearth-door-stall-note" },
      { href: "downloads.html", label: "Spark. Living Day — the app", note: "The day instrument for your phone; your Spark travels with you." },
      { href: "card-album.html", label: "The Card Album", note: "The cards your Spark carries, the First Card first." },
      { href: "companions.html", label: "Companions", note: "Your Spark's home room on the site." },
    ];
    place.innerHTML = `
      <h2>The Hearth</h2>
      <p>You are at the heart of the Sphere. The rings around you are the Sphere itself,
      seen from inside — turn, and the Moons and days turn with you. Change the day,
      and what stands at this fire answers: the embers of the year, the First Card on
      its lectern, the honours that burn here are your record's own.</p>
      <p>From the Hearth you can go out to everything it ties into:</p>
      <ul class="hearth-centre-doors">
        ${doors.map((d) => `<li><a href="${d.href}">${d.label}<span class="hearth-door-note"${d.noteId ? ` id="${d.noteId}"` : ""}>${d.note}</span></a></li>`).join("")}
        <li><span class="hearth-door-soon">SPARK! Wake the World — the game<span class="hearth-door-note">On its way — the road is still being woken. Your Spark and its teammates will stand aboard here when it lands.</span></span></li>
      </ul>
      <h3 class="hearth-centre-log-title">The ship's log</h3>
      <p>Kept at the lectern, in plain words — your witnessed days and what your Spark carries, read from your own record.</p>
      <ul class="hearth-centre-log" id="hearth-centre-log"></ul>`;
    const exit = doc.createElement("button");
    exit.type = "button";
    exit.className = "hearth-centre-btn hearth-centre-exit";
    exit.textContent = "Exit — back to the whole Sphere";
    exit.addEventListener("click", () => leaveCentreView(root));
    place.appendChild(exit);
    wrap.parentElement.insertBefore(place, wrap.nextSibling);
  }

  function enterCentreView(root, { instant = false } = {}) {
    const cam = root.LivingTimeSphereCamera;
    if (!cam?.enterCentre) return false;
    const entered = cam.enterCentre(root.performance?.now?.() || Date.now(), !instant);
    state.centreActive = true;
    state.sparkSpokenThisVisit = false;
    setCentreUi(root, true);
    // The Spark comes to the keeper: a greeting leg to the
    // plate's edge on the keeper's side, then its round.
    if (state.parts.sparkGroup && cam.getState) {
      const theta = cam.getState().theta || 0;
      const THREE = state.context?.THREE;
      if (THREE) {
        const roam = state.roam;
        roam.from = state.parts.sparkGroup.position.clone();
        roam.to = new THREE.Vector3(Math.sin(theta) * 0.13, PLATE_Y, -Math.cos(theta) * 0.13);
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
    setCentreUi(root, false);
    try {
      const url = new root.URL(root.location.href);
      url.hash = "";
      root.history?.replaceState?.(null, "", url);
    } catch { /* the leaving stands without the mark */ }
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
      css.href = "assets/css/sphere-hearth-centre.css?v=20261129-1";
      css.setAttribute("data-hearth-centre", "css");
      doc.head.appendChild(css);
    }
    root.LivingTimeSphereExtensionHost?.register?.(extension);

    const buildControls = () => {
      const wrap = doc.querySelector(".sphere-canvas-wrap");
      if (!wrap || doc.getElementById("hearth-centre-enter")) return Boolean(wrap);
      const bar = doc.createElement("div");
      bar.className = "hearth-centre-controls";
      const enter = doc.createElement("button");
      enter.type = "button";
      enter.id = "hearth-centre-enter";
      enter.className = "hearth-centre-btn";
      enter.textContent = "The Hearth";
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
      buildPlace(root);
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
    roomContentsFor,
    shipsLogFor,
    moonElementFor,
    moonTintHex,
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
        cards: state.contents?.cards.length || 0,
        honours: state.contents?.honours.length || 0,
        goods: state.contents?.goods.length || 0,
      });
    },
  });
});
