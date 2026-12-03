/*
 * sphere-equation-view.js — The Equation view (Sphere Evolution
 * Programme, the geometry stage after the sky; clarity paper §7).
 *
 * The Living Equation drawn as five forms around one centre:
 * the five Platonic solids stand for the Equation's five factors
 * on a crown above the ring, around a small bright core for
 * Consciousness, the power the five are raised to.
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
 *   - Default OFF, summoned only (Visibility Doctrine): nothing
 *     is drawn, no target stands, and no per-frame work runs
 *     beyond a visibility check until a keeper asks for it.
 *   - One centre: the crown turns around the Sphere's own axis,
 *     above the Hearth, and the core is a light, never a second
 *     Hearth.
 *   - Every form labelled with its job (clarity paper §5/§6):
 *     each factor's label names its solid and its plain job.
 *   - It draws through the renderer's extension host only: no
 *     calendar math, no protected file touched, and switching it
 *     off leaves the Sphere exactly as it stood.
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

  const VERSION = "sphere-equation-view/1.0.0";
  const EXTENSION_ID = "equation-view";

  // The five factors, in the Equation's written order, seated
  // clockwise from the Year Gate direction (angle 0), 72 degrees
  // apart — the golden angle's law governs the torus spacing;
  // five seats on a crown take even spacing, as a pentagon does.
  const FACTORS = Object.freeze([
    Object.freeze({ id: "energy", name: "Energy", solid: "Tetrahedron", geometry: "tetrahedron", color: 0xff9d5c, job: "what can be spent and changed" }),
    Object.freeze({ id: "information", name: "Information", solid: "Cube", geometry: "cube", color: 0x8fd0ff, job: "what can be known and carried" }),
    Object.freeze({ id: "intention", name: "Intention", solid: "Octahedron", geometry: "octahedron", color: 0xffd98f, job: "what you aim it at" }),
    Object.freeze({ id: "memory", name: "Memory", solid: "Dodecahedron", geometry: "dodecahedron", color: 0xb7a6ff, job: "what is kept" }),
    Object.freeze({ id: "flow", name: "Flow", solid: "Icosahedron", geometry: "icosahedron", color: 0x8fe3b0, job: "how it moves" }),
  ]);

  const CORE = Object.freeze({
    id: "consciousness",
    name: "Consciousness",
    job: "the power the five are raised to",
    color: 0xfff3c4,
  });

  const EQUATION_TEXT = "Reality = (Energy × Information × Intention × Memory × Flow)^Consciousness";

  const CROWN_RADIUS = 0.42;
  const CROWN_HEIGHT = 0.34;
  const SOLID_RADIUS = 0.085;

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

  const state = { on: false, group: null, solids: [], core: null, ring: null, button: null, factorList: null };

  function setOn(next) {
    state.on = !!next;
    if (state.group) state.group.visible = state.on;
    if (state.factorList) state.factorList.hidden = !state.on;
    if (state.button) {
      state.button.setAttribute("aria-pressed", state.on ? "true" : "false");
      state.button.textContent = state.on ? "Hide the Equation" : "Show the Equation";
    }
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
    // The pentagon thread: the five are one product, drawn as one
    // unbroken line through the seats.
    const pts = FACTORS.map((_, index) => {
      const seat = seatFor(index);
      return new THREE.Vector3(seat.x, seat.y, seat.z);
    });
    const ringGeo = new THREE.BufferGeometry().setFromPoints(pts);
    state.ring = new THREE.LineLoop(ringGeo, new THREE.LineBasicMaterial({
      color: 0xd8a44f, transparent: true, opacity: 0.45,
    }));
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
    group.visible = state.on;
    return group;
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
        <p class="sphere-equation-note">The five forms the year is made of, standing around the centre. Summon them onto the Sphere, or put them away; nothing else moves.</p>
      </div>
      <ul class="sphere-equation-factors" data-equation-factors hidden>${factorLines}</ul>
      <div class="sphere-equation-switches" role="group" aria-label="Equation view switch">
        <button type="button" class="sphere-equation-btn" data-equation-btn aria-pressed="false">Show the Equation</button>
      </div>`;
    // The panel stands at the caption's foot, below the standing
    // lines, and rests compact: the factor list opens only while
    // the view itself stands. A summoned layer's door never eats
    // the stage (the Nov 27 fit law: the caption yields first).
    caption.appendChild(section);
    state.button = section.querySelector("[data-equation-btn]");
    state.factorList = section.querySelector("[data-equation-factors]");
    state.button.addEventListener("click", () => setOn(!state.on));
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
    CROWN_RADIUS, CROWN_HEIGHT, SOLID_RADIUS,
    seatFor, isOn, setOn, extension, boot,
  });
});
