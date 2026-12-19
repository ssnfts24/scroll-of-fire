/*
 * sphere-equation-view.js — The Equation view (Sphere Evolution
 * Programme, the geometry stage after the sky; clarity paper §7).
 *
 * The Living Equation drawn as five forms around one centre:
 * the five Platonic solids stand for the Equation's five factors
 * on a crown above the ring, around a small bright core for
 * Consciousness, the power the five factors are raised to.
 *
 *   Reality = (Energy × Information × Intention × Memory × Flow)^Consciousness
 *
 * The factor-to-solid seating is this build's reading, chosen by
 * each solid's own character: the tetrahedron for Energy (fire,
 * the spark's shape), the cube for Information (structure, the
 * record's grid), the octahedron for Intention (the doubled
 * pyramid, aim), the dodecahedron for Memory (the storehouse),
 * the icosahedron for Flow (the most faces, the most fluid).
 * It is a presentation seating, reversible on Aaron's word; the
 * Equation itself is the settled root form (Aaron, Nov 28, 2026).
 *
 * Laws it is built under:
 *   - Always standing (Aaron, Dec 3, 2026: "The equation and the
 *     hearth should always be made visible. Not click able on and
 *     off"). The view stands on the Sphere at all times, as the
 *     Hearth does; there is no switch. This layer alone stands
 *     outside the Visibility Doctrine's summoning rule, on
 *     Aaron's word; the doctrine stands everywhere else.
 *   - One centre, one system: the crown is drawn as one ring in
 *     the Sphere's own ring language, one spoke joins each form
 *     to the core, and a thread joins the core down the Sphere's
 *     axis toward the Hearth plate, stopping above it. The core
 *     is a light, never a second Hearth.
 *   - A designed distance from the Hearth: the crown's seat
 *     (radius 0.36, height 0.68) was chosen by measurement, not
 *     by eye — at the standing stops no form's projection falls
 *     on the plate's screen disc (the audit's before/after table
 *     stands in the build checkpoint, Dec 3, 2026; a first
 *     re-seat at height 0.55 still grazed, and the number was
 *     raised until every stop cleared). The seat it replaces
 *     (0.42 / 0.34) let the far forms hang over the plate in
 *     projection.
 *   - Every form labelled with its job (clarity paper §5/§6):
 *     each form carries its own label plate, projected by this
 *     module at the working distances, naming the form, its
 *     solid, and its plain job; the panel under the stage
 *     carries the same six lines in its full dress, and rests
 *     slim on a phone (the fit law), where the plates are the
 *     labels. The floating card budget is not this layer's
 *     road: it is spent by the keeper's own cards first, and
 *     six forms cannot ride it.
 *   - It draws through the renderer's extension host only: no
 *     calendar math, no protected file touched.
 */
(function (root, factory) {
  "use strict";
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SphereEquationViewCore = api;

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    api.boot();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "sphere-equation-view/1.1.0";
  const EXTENSION_ID = "equation-view";

  // The five factors, in the Equation's written order, seated
  // clockwise from the Year Gate direction (angle 0), 72 degrees
  // apart — the golden angle's law governs the torus spacing;
  // five seats on a crown take even spacing, as a pentagon does.
  const FACTORS = Object.freeze([
    Object.freeze({ id: "energy", name: "Energy", solid: "Tetrahedron", geometry: "tetrahedron", color: 0xff9d5c, job: "what can be spent and changed" }),
    Object.freeze({ id: "information", name: "Information", solid: "Cube", geometry: "cube", color: 0x8fd0ff, job: "what can be known and carried" }),
    Object.freeze({ id: "intention", name: "Intention", solid: "Octahedron", geometry: "octahedron", color: 0xffd98f, job: "the aim you set for the rest" }),
    Object.freeze({ id: "memory", name: "Memory", solid: "Dodecahedron", geometry: "dodecahedron", color: 0xb7a6ff, job: "what is kept" }),
    Object.freeze({ id: "flow", name: "Flow", solid: "Icosahedron", geometry: "icosahedron", color: 0x8fe3b0, job: "how everything moves" }),
  ]);

  const CORE = Object.freeze({
    id: "consciousness",
    name: "Consciousness",
    job: "the power the five factors are raised to",
    color: 0xfff3c4,
  });

  const EQUATION_TEXT = "Reality = (Energy × Information × Intention × Memory × Flow)^Consciousness";

  // The crown's seat, re-designed by measurement (Dec 3, 2026 —
  // see the header law): radius 0.42 → 0.36, height 0.34 → 0.68,
  // so no form's projection lies across the hearth plate at the
  // standing stops, and the ring reads as a crown above the fire
  // rather than a belt around the disc's middle.
  const CROWN_RADIUS = 0.36;
  const CROWN_HEIGHT = 0.68;
  const SOLID_RADIUS = 0.085;
  // The axis thread runs from the core down toward the plate and
  // stops here, above the flame cluster (h ≈ 0.05): a thread to
  // the Hearth, never into the fire.
  const THREAD_FOOT = 0.10;

  // The scene's own angle law (the renderer's angleToXZ): degrees
  // clockwise from the top; 0 stands at the Year Gate.
  function seatFor(index) {
    const angleDeg = index * 72;
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      angleDeg,
      x: CROWN_RADIUS * Math.cos(rad),
      y: CROWN_HEIGHT,
      z: CROWN_RADIUS * Math.sin(rad),
    };
  }

  /* ── Browser wiring ─────────────────────────────────────────── */

  const state = {
    on: true, group: null, solids: [], core: null, ring: null,
    spokes: null, thread: null, plateLayer: null, plates: [],
    farApplied: false,
    // Fade-in on settle (Fault 5 cure): travel rests the
    // plates; the first settled layout stamps settleStart
    // and the plates fade in over ~350ms instead of popping.
    plateOpacity: 1, travelSeen: false, settleStart: 0,
  };

  function setOn(next) {
    state.on = !!next;
    if (state.group) state.group.visible = state.on;
    if (state.plateLayer) state.plateLayer.style.display = state.on ? "" : "none";
    try {
      window.dispatchEvent(new CustomEvent("sof:equation-view", { detail: { on: state.on } }));
    } catch { /* the event is a courtesy, never a dependency */ }
  }

  function isOn() { return state.on; }

  function geometryFor(THREE, kind, radius) {
    switch (kind) {
      case "tetrahedron": return new THREE.TetrahedronGeometry(radius);
      case "cube": return new THREE.BoxGeometry(radius * 1.5, radius * 1.5, radius * 1.5);
      case "octahedron": return new THREE.OctahedronGeometry(radius);
      case "dodecahedron": return new THREE.DodecahedronGeometry(radius);
      case "icosahedron": return new THREE.IcosahedronGeometry(radius);
      default: return new THREE.SphereGeometry(radius, 12, 8);
    }
  }

  function buildGroup(THREE) {
    const group = new THREE.Group();
    group.name = "equation-view";
    state.solids = FACTORS.map((factor, index) => {
      const seat = seatFor(index);
      const holder = new THREE.Group();
      holder.position.set(seat.x, seat.y, seat.z);
      const geo = geometryFor(THREE, factor.geometry, SOLID_RADIUS);
      const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        color: factor.color, transparent: true, opacity: 0.16, depthWrite: false,
      }));
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: factor.color, transparent: true, opacity: 0.9 })
      );
      holder.add(fill);
      holder.add(edges);
      group.add(holder);
      return holder;
    });
    // The crown ring: one true circle through the five seats, in
    // the Sphere's own ring language (its rings are circles), so
    // the crown reads as part of the instrument. It replaces the
    // pentagon thread of the first build: the circle passes
    // through every seat, so the seat-to-seat bond stands, and
    // the form is the instrument's own.
    const ringPts = [];
    for (let i = 0; i < 72; i += 1) {
      const a = (i / 72) * Math.PI * 2;
      ringPts.push(new THREE.Vector3(
        CROWN_RADIUS * Math.cos(a), CROWN_HEIGHT, CROWN_RADIUS * Math.sin(a)
      ));
    }
    state.ring = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0xd8a44f, transparent: true, opacity: 0.5 })
    );
    state.ring.name = "equation-crown-ring";
    group.add(state.ring);
    // The core: Consciousness, a small bright light at the centre
    // of the crown — the exponent, seated where the Hearth's axis
    // rises. It is a light, not a second Hearth.
    const core = new THREE.Group();
    core.position.set(0, CROWN_HEIGHT, 0);
    const coreBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 18, 12),
      new THREE.MeshBasicMaterial({ color: CORE.color })
    );
    const coreHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 18, 12),
      new THREE.MeshBasicMaterial({ color: CORE.color, transparent: true, opacity: 0.16, depthWrite: false })
    );
    core.add(coreBall);
    core.add(coreHalo);
    group.add(core);
    state.core = core;
    // The spokes: one line from each form to the core, in the
    // form's own colour — the five are raised to the one power,
    // and the drawing says so: every form visibly feeds the core.
    const spokePts = [];
    FACTORS.forEach((factor, index) => {
      const seat = seatFor(index);
      spokePts.push(
        new THREE.Vector3(seat.x, seat.y, seat.z),
        new THREE.Vector3(0, CROWN_HEIGHT, 0)
      );
    });
    state.spokes = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(spokePts),
      new THREE.LineBasicMaterial({ color: 0xe8cf9a, transparent: true, opacity: 0.42 })
    );
    state.spokes.name = "equation-spokes";
    group.add(state.spokes);
    // The axis thread: from the core straight down the Sphere's
    // own axis toward the Hearth plate, stopping above the fire —
    // the crown is tied to the Hearth below it, as the Sphere's
    // axis already ties the ring to the centre.
    state.thread = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, CROWN_HEIGHT, 0),
        new THREE.Vector3(0, THREAD_FOOT, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.38 })
    );
    state.thread.name = "equation-axis-thread";
    group.add(state.thread);
    group.visible = state.on;
    return group;
  }

  /* ── The label plates ─────────────────────────────────────────
   * Each form's own plate, projected by this module from the
   * render context's camera: name, solid, and job in one small
   * card standing off its form, clamped inside the stage. The
   * plates stand across the widened reveal band (camera
   * distance 1.3 to 4.6, while the crown's projected ring is
   * wide enough to carry them, radius 28px and up); inside
   * the Hearth visit they step down — and the panel under
   * the stage carries the same six lines in its full dress,
   * so the jobs are always one glance below the stage. */

  const PLATE_MIN_DIST = 1.3;
  const PLATE_MIN_RING_PX = 28;
  /* The proximity law (Aaron, Dec 5, 2026), widened by the
   * Sphere cure (Dec 18, 2026, Fault 5): the crown's plates
   * stood only between 2.0 and 3.2, never while travelling,
   * so at Aaron's resting and near stops the five factors
   * stood unlabelled. One gate set now serves the crown
   * across this module and geometry's plates: the reveal
   * band runs from near (1.3) through the resting stops to
   * 4.6, each solid's own projected size floor drops to
   * 10px, the ring floor to 28px, and the not-while-animating
   * gate is replaced by a fade-in on settle (layoutPlates).
   * A plate still seats only within PLATE_TIE_PX of its
   * form's seat, so a name never stands exiled from the
   * thing it names. The solids themselves stand at every
   * distance, as the always-visible law holds; only their
   * names catch up. */
  const PLATE_MAX_DIST = 4.6;
  const PLATE_MIN_SOLID_PX = 10;
  const PLATE_TIE_PX = 190;

  function plateText(factor) {
    return { title: `${factor.name} · ${factor.solid}`, job: factor.job };
  }

  function buildPlates(container) {
    if (state.plateLayer || !container || typeof document === "undefined") return;
    const layer = document.createElement("div");
    layer.className = "equation-plate-layer";
    layer.setAttribute("data-equation-plates", "");
    layer.setAttribute("aria-hidden", "true");
    const mk = (title, job, colorCss) => {
      const el = document.createElement("div");
      el.className = "equation-plate";
      el.innerHTML = `<span class="equation-plate-dot" style="background:${colorCss}"></span>`
        + `<span class="equation-plate-words"><strong>${title}</strong><span>${job}</span></span>`;
      el.style.display = "none";
      layer.appendChild(el);
      return { el, x: null, y: null, w: 0, h: 0 };
    };
    const css = (hex) => `#${hex.toString(16).padStart(6, "0")}`;
    state.plates = FACTORS.map((factor) => {
      const t = plateText(factor);
      return { ...mk(t.title, t.job, css(factor.color)), factor };
    });
    state.plates.push({ ...mk(CORE.name, CORE.job, css(CORE.color)), factor: null });
    container.appendChild(layer);
    state.plateLayer = layer;
    // Stage-fit pass: when the webfonts land, a cached plate
    // size measured against the fallback font is stale — drop
    // the caches so the next layout measures the true box.
    if (typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        for (const p of state.plates || []) { p.w = 0; p.wFor = -1; }
      }).catch(() => { /* the width-change re-measure still stands */ });
    }
  }

  /* Obstacle cache (sphere performance pass, Dec 5, 2026):
   * see the note at the sweep's home in layoutPlates. */
  let obstacleCache = null;
  let obstacleStale = true;
  let obstacleListenersArmed = false;
  function armObstacleListeners() {
    if (obstacleListenersArmed) return;
    obstacleListenersArmed = true;
    const invalidate = () => { obstacleStale = true; };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("resize", invalidate, { passive: true });
      window.addEventListener("scroll", invalidate, { capture: true, passive: true });
    }
    try {
      document.fonts?.ready?.then(invalidate).catch(() => {});
    } catch { /* no font promise: the canaries still witness size changes */ }
  }
  function obstacleClassOf(el) {
    const c = el.className;
    return c && c.baseVal !== undefined ? c.baseVal : String(c || "");
  }
  const OBSTACLE_SELECTOR =
    ".sphere-moon-label, .sphere-semantic-label, .sphere-sky-phase-disc, .sphere-sky-phase-line, .sphere-moon-pill, .sphere-play-bar, .geometry-plate, #hearth-centre-enter, #hearth-centre-leave, .dw-chip";
  function sweepObstacles(canvasRect, layerRect, offX, offY, els) {
    const obstacles = [];
    const wordObstacles = [];
    if (document.documentElement?.classList?.contains("sof-discord-mode")) {
      /* Discord's reserved corner (labels overhaul, Dec 4,
       * 2026): the client's preview tile floats over the
       * frame's top-right — not a DOM element this pass can
       * see — so the region is an obstacle by rule in this
       * mode only, measured from Aaron's shot (roughly the
       * top-right 38% × 30% of the frame). */
      obstacles.push({
        x: offX + canvasRect.width * 0.62,
        y: offY,
        w: canvasRect.width * 0.38,
        h: canvasRect.height * 0.3,
      });
    }
    /* One shared ground (labels overhaul, Dec 4, 2026): the
     * geometry plates and the stage's own controls — the
     * Hearth doors and the day-world chip — are obstacles
     * here too, as this layer's plates already are in the
     * geometry pass. Neither explainer stands on the other,
     * and neither stands on a control. The Return Path chip
     * (.sphere-moon-pill) joins the selector in the
     * proximity pass (Dec 5, 2026): it was missing here, so
     * an Equation plate could stand on the chip the geometry
     * pass already yields to. */
    for (const el of els) {
      if (el.closest("[data-equation-plates]")) continue;
      // The yield protects words: Moon names, the keeper's
      // cards, the sky line, the disc. A bare day-numeral disc
      // is a mark, not a word — a plate's corner may share its
      // edge of ground, as the Sphere's own marks share ground
      // everywhere; it may never cover a name or a sentence.
      // The proximity pass (Dec 5, 2026) narrows that
      // exemption by Aaron's law: a numeral may share the
      // plate's corner, never its WORDS — so numerals are
      // swept as word-obstacles, tested against each plate's
      // words box alone, not exempted outright.
      const kind = el.getAttribute("data-semantic-kind") || "";
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const cs = typeof getComputedStyle === "function" ? getComputedStyle(el) : null;
      if (cs && (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity || 1) <= 0.05)) continue;
      const box = {
        x: r.left - layerRect.left, y: r.top - layerRect.top, w: r.width, h: r.height,
      };
      if (kind === "pattern-day-number" || kind === "intercalary-day-number") {
        wordObstacles.push(box);
      } else {
        obstacles.push(box);
      }
    }
    return { full: obstacles, words: wordObstacles };
  }
  function obstaclesFor(camera, canvasRect, layerRect, offX, offY) {
    if (typeof document === "undefined") return [];
    armObstacleListeners();
    const els = [...document.querySelectorAll(OBSTACLE_SELECTOR)];
    const p = camera.position;
    const m = camera.matrixWorld?.elements;
    const cam = m
      ? [p.x, p.y, p.z, m[0], m[5], m[10]].map((v) => v.toFixed(4)).join(",")
      : [p.x, p.y, p.z].map((v) => v.toFixed(4)).join(",");
    const parts = [
      cam,
      [canvasRect.left, canvasRect.top, canvasRect.width, canvasRect.height]
        .map((v) => Math.round(v)).join(","),
      [layerRect.left, layerRect.top, layerRect.width, layerRect.height]
        .map((v) => Math.round(v)).join(","),
      document.querySelector(".sphere-semantic-label-layer")?.dataset?.band || "",
      String(globalThis.LivingTimeSphereQualityGovernor?.tier?.() ?? ""),
      document.documentElement?.classList?.contains("sof-discord-mode") ? "discord" : "web",
    ];
    let canarySemantic = null;
    let canaryMoon = null;
    for (const el of els) {
      if (!canarySemantic && el.classList?.contains?.("sphere-semantic-label")) canarySemantic = el;
      if (!canaryMoon && el.classList?.contains?.("sphere-moon-label")) canaryMoon = el;
      parts.push(
        el.style?.cssText || "",
        obstacleClassOf(el),
        el.getAttribute?.("data-semantic-kind") || "",
        el.closest?.("[data-equation-plates]") ? "in" : "out",
        el.textContent || "",
      );
    }
    parts.push(
      canarySemantic ? `${canarySemantic.offsetWidth}x${canarySemantic.offsetHeight}` : "-",
      canaryMoon ? `${canaryMoon.offsetWidth}x${canaryMoon.offsetHeight}` : "-",
    );
    const key = parts.join("\u0001");
    if (!obstacleStale && obstacleCache && obstacleCache.key === key) {
      return { full: obstacleCache.full.slice(), words: obstacleCache.words.slice() };
    }
    const ground = sweepObstacles(canvasRect, layerRect, offX, offY, els);
    obstacleCache = { key, full: ground.full, words: ground.words };
    obstacleStale = false;
    return { full: ground.full.slice(), words: ground.words.slice() };
  }

  function layoutPlates(context, nowMs) {
    const layer = state.plateLayer;
    if (!layer || !state.on) return;
    const THREE = context?.THREE;
    const camera = context?.camera;
    const canvas = context?.canvas;
    if (!THREE || !camera || !canvas) return;
    const inVisit = typeof document !== "undefined"
      && document.documentElement?.classList?.contains("hearth-centre-active");
    const dist = camera.position ? camera.position.length() : 0;
    const canvasRect = canvas.getBoundingClientRect();
    const layerRect = layer.getBoundingClientRect();
    /* The stated step-downs (labels overhaul, Dec 4, 2026),
     * shared with the geometry plates: the plates rest in the
     * Years view (the years carry their own labels; the six
     * lines stand in the panel below at every width). Travel
     * still rests them, but the old not-while-animating gate
     * no longer decides whether they may stand at all
     * (Sphere cure, Dec 18, 2026, Fault 5): on settle they
     * fade in over ~350ms. The solids themselves stand at
     * every distance, as the always-visible law holds; only
     * their name plates step down, by rule, in the open. */
    const yearsView = typeof document !== "undefined"
      && document.querySelector("#sphere-mode-years")
        ?.getAttribute("aria-pressed") === "true";
    const travelling =
      globalThis.LivingTimeSphereCamera?.isAnimating?.() === true;
    const now = Number(nowMs) || (typeof performance !== "undefined" ? performance.now() : 0);
    if (travelling) {
      state.travelSeen = true;
      state.plateOpacity = 0;
    } else if (state.travelSeen) {
      state.travelSeen = false;
      state.settleStart = now;
      state.plateOpacity = 0;
    } else if (state.settleStart) {
      state.plateOpacity = Math.min(1, Math.max(0, (now - state.settleStart) / 350));
    } else {
      state.plateOpacity = 1;
    }
    if (!canvasRect.width || !layerRect.width || inVisit || dist < PLATE_MIN_DIST || dist > PLATE_MAX_DIST || yearsView || travelling) {
      for (const p of state.plates) if (p.el.style.display !== "none") p.el.style.display = "none";
      return;
    }
    const offX = canvasRect.left - layerRect.left;
    const offY = canvasRect.top - layerRect.top;
    const v = new THREE.Vector3();
    const project = (x, y, z) => {
      v.set(x, y, z).project(camera);
      if (v.z > 1 || v.z < -1) return null;
      return {
        x: offX + ((v.x + 1) / 2) * canvasRect.width,
        y: offY + ((1 - v.y) / 2) * canvasRect.height,
      };
    };
    const centre = project(0, CROWN_HEIGHT, 0);
    if (!centre) return;
    const seat0 = seatFor(0);
    const seat0Px = project(seat0.x, seat0.y, seat0.z);
    const ringPx = seat0Px ? Math.hypot(seat0Px.x - centre.x, seat0Px.y - centre.y) : 0;
    if (ringPx < PLATE_MIN_RING_PX) {
      for (const p of state.plates) if (p.el.style.display !== "none") p.el.style.display = "none";
      return;
    }
    /*
     * The yield (the labeling law, applied to this layer too):
     * a plate never covers another label's words. The standing
     * Moon pills, the keeper's semantic cards, and the sky-phase
     * disc are read once per layout as obstacles, in layer
     * space; a plate whose seat is taken steps further out along
     * its own ray, then to either side, and if no ground is
     * clear it steps down for that frame — a hidden plate beats
     * a covered word, and the panel still carries its line.
     *
     * Obstacle cache (sphere performance pass, Dec 5, 2026 —
     * the same cut as the geometry pass's ground cache): the
     * sweep under this comment used to re-read every obstacle's
     * rect, and a computed style per obstacle, on EVERY layout
     * — the same 100+ layout reads per frame at tablet width.
     * The obstacles are now re-read only when something that
     * can move them has moved, under the same key discipline
     * as the geometry pass (camera signature, both reference
     * rects, the semantic band, the governor tier, canary
     * sizes, and a fingerprint of each obstacle's inline
     * style, class, kind and words — the drivers of its rect
     * and of this pass's skip rules), with resize, scroll and
     * the fonts' arrival invalidating outright. The values
     * served are the values the live sweep returned; only the
     * reading is saved. Placement still pushes its own boxes
     * into a per-call copy, never the cache.
     */
    const ground = obstaclesFor(camera, canvasRect, layerRect, offX, offY);
    const obstacles = ground.full;
    const wordObstacles = ground.words;
    const hits = (cx, cy, w, h, words) => {
      const x = cx - w / 2;
      const y = cy - h / 2;
      if (obstacles.some((o) => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y)) return true;
      /* The words test (proximity pass, Dec 5, 2026): the
       * bare day numerals are obstacles to the plate's WORDS
       * alone. A numeral under the plate's corner stands; a
       * numeral under its name or its job does not. */
      if (words && wordObstacles.length) {
        const wx = x + words.dx;
        const wy = y + words.dy;
        return wordObstacles.some(
          (o) => wx < o.x + o.w && wx + words.w > o.x && wy < o.y + o.h && wy + words.h > o.y,
        );
      }
      return false;
    };
    /* The portrayal tie (proximity law): the gap between the
     * form's own projected seat and the plate's box must stay
     * within PLATE_TIE_PX, or the seat is not offered. */
    const tieClear = (anchor, cx, cy, w, h) => {
      const dx = Math.max(cx - w / 2 - anchor.x, 0, anchor.x - (cx + w / 2));
      const dy = Math.max(cy - h / 2 - anchor.y, 0, anchor.y - (cy + h / 2));
      return Math.hypot(dx, dy) <= PLATE_TIE_PX;
    };
    const place = (plate, anchor, dx, dy, dirX, dirY, under) => {
      if (!anchor) { if (plate.el.style.display !== "none") plate.el.style.display = "none"; return; }
      /* Stage-fit pass (Dec 3, 2026): the size cache used to be
       * measured once, at the first layout — before the page's
       * fonts settled and at whatever width the stage then had —
       * so the clamp below fenced a smaller box than the plate
       * truly stands in, and a plate at the stage's edge was cut
       * by the frame ("Intention · Octahedro—" in Aaron's
       * screenshots and in this build's before render). The size
       * is re-measured whenever the stage's width changes, and
       * buildPlates drops the caches when the fonts arrive. */
      if (!plate.w || plate.wFor !== canvasRect.width) {
        plate.el.style.display = "";
        plate.w = plate.el.offsetWidth || 120;
        plate.h = plate.el.offsetHeight || 34;
        plate.wFor = canvasRect.width;
        // The words' own box inside the plate, measured the
        // same moment (the difference of the two rects
        // cancels the plate's standing translate): the bare
        // day numerals must clear THIS box.
        const wordsEl = plate.el.querySelector(".equation-plate-words");
        if (wordsEl) {
          const pr = plate.el.getBoundingClientRect();
          const wr = wordsEl.getBoundingClientRect();
          plate.words = {
            dx: wr.left - pr.left,
            dy: wr.top - pr.top,
            w: wr.width,
            h: wr.height,
          };
        }
      }
      const pad = 6;
      const minX = offX + pad + plate.w / 2;
      const maxX = offX + canvasRect.width - pad - plate.w / 2;
      const minY = offY + pad + plate.h / 2;
      const maxY = offY + canvasRect.height - pad - plate.h / 2;
      const clampC = (cx, cy) => ({
        x: Math.min(Math.max(cx, minX), Math.max(minX, maxX)),
        y: Math.min(Math.max(cy, minY), Math.max(minY, maxY)),
      });
      const base = clampC(anchor.x + dx, anchor.y + dy);
      const tries = [base];
      if (dirX || dirY) {
        for (const step of [16, 32, 48]) {
          tries.push(clampC(base.x + dirX * step, base.y + dirY * step));
        }
        const side = Math.max(plate.w, plate.h) * 0.75;
        tries.push(clampC(base.x - dirY * side, base.y + dirX * side));
        tries.push(clampC(base.x + dirY * side, base.y - dirX * side));
      }
      /* The under-crown seats (Sphere cure, Dec 18, 2026,
       * Fault 5): when the top edge is crowded — the failure
       * in Aaron's shots, where every outward seat was taken
       * and the plates simply rested — a plate may re-seat
       * under the crown instead of resting: below its form,
       * and below the crown's centre on its own ray. The tie
       * and the ground still decide, as everywhere here. */
      if (under) {
        tries.push(clampC(under.x, under.y));
        const halfW = (plate.w || 120) * 0.6;
        tries.push(clampC(under.x + halfW, under.y));
        tries.push(clampC(under.x - halfW, under.y));
      }
      /* The corner seats the overhaul added are withdrawn
       * (proximity law, Dec 5, 2026): a plate exiled to a
       * corner is not visibly tied to its form — the very
       * failure in Aaron's shot. A seat must clear the ground
       * AND stand within the tie of the form's own seat; if
       * none does, the plate rests and its line stands in
       * the panel below, where it stands at every width. */
      const chosen = tries.find(
        (c) => tieClear(anchor, c.x, c.y, plate.w, plate.h)
          && !hits(c.x, c.y, plate.w, plate.h, plate.words),
      );
      if (!chosen) {
        if (plate.el.style.display !== "none") plate.el.style.display = "none";
        plate.x = null; plate.y = null;
        return;
      }
      // A placed plate becomes ground its siblings must clear:
      // plates never cover each other either.
      obstacles.push({
        x: chosen.x - plate.w / 2, y: chosen.y - plate.h / 2, w: plate.w, h: plate.h,
      });
      const rx = Math.round(chosen.x - plate.w / 2);
      const ry = Math.round(chosen.y - plate.h / 2);
      if (plate.x !== rx || plate.y !== ry) {
        plate.x = rx; plate.y = ry;
        plate.el.style.transform = `translate(${rx}px, ${ry}px)`;
      }
      // The settle fade rides every placed plate, even one
      // whose seat did not move this frame.
      plate.el.style.opacity = String(state.plateOpacity ?? 1);
      if (plate.el.style.display === "none") plate.el.style.display = "";
    };
    FACTORS.forEach((factor, index) => {
      const plate = state.plates[index];
      const seat = seatFor(index);
      const sp = project(seat.x, seat.y, seat.z);
      if (!sp) { place(plate, null, 0, 0, 0, 0); return; }
      /* The form's own size (proximity law): the solid's
       * projected reach from its seat must be readable —
       * PLATE_MIN_SOLID_PX and up — or its plate waits,
       * whatever room the stage has. */
      let solidPx = 0;
      for (const off of [
        [SOLID_RADIUS, 0, 0],
        [0, SOLID_RADIUS, 0],
        [0, 0, SOLID_RADIUS],
      ]) {
        const q = project(seat.x + off[0], seat.y + off[1], seat.z + off[2]);
        if (q) solidPx = Math.max(solidPx, Math.hypot(q.x - sp.x, q.y - sp.y));
      }
      if (solidPx < PLATE_MIN_SOLID_PX) { place(plate, null, 0, 0, 0, 0); return; }
      let dx = sp.x - centre.x;
      let dy = sp.y - centre.y;
      const len = Math.hypot(dx, dy) || 1;
      dx /= len; dy /= len;
      // Two staggered reaches, alternating by seat, the way a
      // labelled diagram stands its names around a small centre:
      // the crown's projected ring is narrower than six plates,
      // so the even seats' plates stand at the near reach and
      // the odd seats' at the far one, and the ring of names
      // reads as two rings, each plate still on its own form's
      // ray from the centre.
      const reach = (Math.max(plate.w || 120, plate.h || 34) / 2) + 20
        + (index % 2) * 54;
      const under = {
        x: centre.x + dx * ringPx * 0.6,
        y: centre.y + ringPx + ((plate.h || 34) / 2) + 18,
      };
      place(plate, sp, dx * reach, dy * reach, dx, dy, under);
    });
    // The core's plate stands above the core itself.
    const corePlate = state.plates[state.plates.length - 1];
    place(corePlate, centre, 0, -(((corePlate.h || 34) / 2) + 22), 0, -1, {
      x: centre.x,
      y: centre.y + ringPx + ((corePlate.h || 34) / 2) + 18,
    });
  }

  const extension = {
    id: EXTENSION_ID,
    metadata: { name: "The Equation view", version: VERSION },
    mount(context) {
      const THREE = context?.THREE;
      if (!THREE || !context.scene) return;
      if (!state.group) state.group = buildGroup(THREE);
      if (!state.group.parent) context.scene.add(state.group);
      state.group.visible = state.on;
      if (context.container) buildPlates(context.container);
    },
    render(context, nowMs) {
      if (!state.group) return;
      state.group.visible = state.on;
      if (!state.on) return;
      if (!context?.reducedMotion) {
        // Each form turns slowly on its own axis, at its own
        // seat: the crown itself never travels, so a label's
        // seat is always the form's seat.
        for (let i = 0; i < state.solids.length; i += 1) {
          state.solids[i].rotation.y = (Number(nowMs) || 0) * 0.00021 + i * 1.3;
        }
      }
      /*
       * The far presence (Dec 3, 2026 — the detail pass at the
       * Years stop): the solids STAND at every distance (the
       * always-visible law — they do not come off), but at the
       * years band their near dress reads as tiny clutter
       * inside the disc. There they quiet to the ring-and-core
       * essence: the translucent fills step down to a breath,
       * the edges and spokes dim toward lines, and the ring,
       * the core light, and the axis thread carry the crown —
       * the same presence discipline the shells received at
       * that stop. Inside the years band the full dress
       * returns, unchanged. (From the inside view the camera
       * stands at the centre, well inside the band, so the
       * crown reads from below in its full dress.)
       */
      const camDist = context.camera?.position ? context.camera.position.length() : 0;
      const far = camDist >= 4.25;
      if (far !== state.farApplied) {
        state.farApplied = far;
        for (const holder of state.solids) {
          const fill = holder.children[0];
          const edges = holder.children[1];
          if (fill?.material) fill.material.opacity = far ? 0.045 : 0.16;
          if (edges?.material) edges.material.opacity = far ? 0.5 : 0.9;
        }
        if (state.spokes?.material) state.spokes.material.opacity = far ? 0.22 : 0.42;
        if (state.thread?.material) state.thread.material.opacity = far ? 0.2 : 0.38;
        const halo = state.core?.children?.[1];
        if (halo?.material) halo.material.opacity = far ? 0.1 : 0.16;
      }
      layoutPlates(context, nowMs);
    },
    semanticTargets() {
      if (!state.on) return [];
      const targets = FACTORS.map((factor, index) => {
        const seat = seatFor(index);
        return {
          id: `equation-${factor.id}`,
          label: `${factor.name} · ${factor.solid}`,
          detail: factor.job,
          kind: "equation-factor",
          worldX: seat.x, worldY: seat.y, worldZ: seat.z,
          priority: 60, showDistance: 7, resetDistance: 7.6, detailDistance: 3.4,
          interactive: false,
        };
      });
      targets.push({
        id: "equation-consciousness",
        label: CORE.name,
        detail: CORE.job,
        kind: "equation-core",
        worldX: 0, worldY: CROWN_HEIGHT, worldZ: 0,
        priority: 63, showDistance: 7, resetDistance: 7.6, detailDistance: 3.4,
        interactive: false,
      });
      return targets;
    },
    dispose() {
      if (state.group?.parent) state.group.parent.remove(state.group);
      state.group = null;
      state.solids = [];
      state.core = null;
      state.ring = null;
      state.spokes = null;
      state.thread = null;
      if (state.plateLayer?.parentNode) state.plateLayer.parentNode.removeChild(state.plateLayer);
      state.plateLayer = null;
      state.plates = [];
    },
  };

  function buildPanel(caption) {
    const section = document.createElement("section");
    section.className = "sphere-equation-view";
    section.setAttribute("data-sphere-equation-view", "");
    section.setAttribute("aria-label", "The Equation view — the five forms of the Living Equation");
    const factorLines = FACTORS.map((f) => `<li><strong>${f.name}</strong> · ${f.solid} · ${f.job}</li>`).join("");
    section.innerHTML = `
      <div class="sphere-equation-head">
        <p class="sphere-equation-title">The Equation</p>
        <p class="sphere-equation-line">Reality = (Energy × Information × Intention × Memory × Flow)<sup>Consciousness</sup></p>
        <p class="sphere-equation-note">The five forms the year is made of, standing around the centre, each one joined to the core that raises it, and the core tied down the axis to the Hearth. They stand on the Sphere always, as the Hearth does.</p>
      </div>
      <ul class="sphere-equation-factors" data-equation-factors>${factorLines}</ul>`;
    // The panel stands at the caption's foot, below the standing
    // lines, and carries the six label lines in its full dress:
    // the on-Sphere plates step down at the closest and furthest
    // stops, and these words are the labels that never leave.
    // On a phone the panel rests slim (its stylesheet's fit
    // law) and the plates carry the jobs on the Sphere itself.
    caption.appendChild(section);
  }

  function boot() {
    try {
      globalThis.LivingTimeSphereExtensionHost?.register?.(extension);
    } catch { /* the host may not be ready; the panel still stands */ }
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (mountPanel() || tries > 40) window.clearInterval(timer);
    }, 250);
    mountPanel();

    function mountPanel() {
      const caption = document.querySelector(".sphere-rebuild-caption");
      if (!caption) return false;
      if (document.querySelector("[data-sphere-equation-view]")) return true;
      buildPanel(caption);
      return true;
    }
  }

  return Object.freeze({
    VERSION, EXTENSION_ID, FACTORS, CORE, EQUATION_TEXT,
    CROWN_RADIUS, CROWN_HEIGHT, SOLID_RADIUS, THREAD_FOOT,
    seatFor, isOn, setOn, extension, boot,
  });
});
