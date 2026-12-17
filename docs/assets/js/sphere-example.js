/**
 * The Example Sphere — the example layer (Dec 15, 2026).
 *
 * Draws the finished vision of the Sphere on the Year Gate,
 * Saturday April 17, 2027, with every pattern laid out at
 * once. The reckonings are the standing ones, loaded as-is
 * (PatternCalendar and Grand13): the Gate day's address, the
 * Moon names, the Day Turn hour names, and the Grand 13 count
 * all come from them — this layer only draws. Gold solid is
 * standing work; teal dashed is proposed (the design paper's
 * geometry additions G1–G10), and every mark carries the one
 * plain line it will speak. Nothing here writes a record.
 */
(function () {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const C = 400;
  const TAU = Math.PI * 2;
  const GOLD = "#d4af37";
  const TEAL = "#5eead4";
  const MOON_TONES = [144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111];

  const svg = document.getElementById("sex-face");
  const lineEl = document.getElementById("sex-line");
  if (!svg) return;

  function el(name, attrs, parent) {
    const node = document.createElementNS(SVGNS, name);
    for (const [k, v] of Object.entries(attrs || {})) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }
  function polar(r, a) {
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  }
  function arcPath(r, a0, a1) {
    const [x0, y0] = polar(r, a0);
    const [x1, y1] = polar(r, a1);
    const large = (a1 - a0) > Math.PI ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  }
  /* Pattern Day n (1–364) stands at this angle: day 1 at the
   * top, the days running clockwise, as the ring addresses them. */
  function dayAngle(n) {
    return -Math.PI / 2 + ((n - 1) / 364) * TAU;
  }
  function markGroup(id, line) {
    const g = el("g", { "data-mark-root": id }, svg);
    if (line) g.setAttribute("data-line", line);
    return g;
  }
  function speak(text, root) {
    if (lineEl) lineEl.textContent = text;
    for (const n of svg.querySelectorAll(".sex-lit")) n.classList.remove("sex-lit");
    if (root) root.classList.add("sex-lit");
  }

  /* ── The Gate day's true address, from the reckonings ── */
  const GATE_TZ = "America/Los_Angeles";
  const gateInstant = new Date("2027-04-17T19:00:00Z");
  let gate = null;
  let hourNames = [];
  if (globalThis.PatternCalendar && globalThis.Grand13) {
    gate = globalThis.PatternCalendar.fromCivilDate({ date: gateInstant, timeZone: GATE_TZ });
    const turn = globalThis.Grand13.dayTurn({ date: gateInstant, timeZone: GATE_TZ });
    for (let h = 0; h < 13; h += 1) {
      const mid = new Date(turn.dayStart.getTime()
        + ((h + 0.5) / 13) * (turn.dayEnd.getTime() - turn.dayStart.getTime()));
      hourNames.push(globalThis.Grand13.dayTurn({ date: mid, timeZone: GATE_TZ }).hourName);
    }
    const strip = document.getElementById("sex-strip");
    if (strip && gate) {
      strip.textContent =
        `EXAMPLE — the Year Gate, April 17, 2027 · Pattern Day ${gate.dayOfPatternYear} · ` +
        `${gate.moonName}, day ${gate.day} · the standing hour at the Turning: Still, hour 1 of 13`;
    }
  }
  const moonName = (m) => (globalThis.PatternCalendarData
    && globalThis.PatternCalendarData.moons[m - 1]
    ? globalThis.PatternCalendarData.moons[m - 1].name : `Moon ${m}`);

  /* ── Backdrop ─────────────────────────────────────────── */
  el("circle", { cx: C, cy: C, r: 396, class: "sex-face-bg" }, svg);

  /* ── 13 · The years spiral & Living Strata (standing) ── */
  const spiral = markGroup("mark-spiral",
    "The years spiral — past years as alive as the standing one; turn to any of them and it shows its full face.");
  {
    let d = "";
    const turns = 3;
    const steps = 240;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const a = -Math.PI / 2 + t * turns * TAU;
      const r = 60 + t * 316;
      const [x, y] = polar(r, a);
      d += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    el("path", { d, class: "sex-spiral" }, spiral);
    el("circle", { cx: C, cy: C, r: 330, class: "sex-strata" }, spiral);
    el("circle", { cx: C, cy: C, r: 344, class: "sex-strata" }, spiral);
  }

  /* ── The Age, drawn by count only (proposed hairline) ── */
  const age = markGroup("mark-age",
    "The Age, drawn by count only — 2,197 years in the Age, and this year stands near its beginning. Its name is Aaron's word, not the design's.");
  el("path", { d: arcPath(386, -Math.PI / 2, -Math.PI / 2 + 0.05), class: "sex-age" }, age);

  /* ── 11 · The Elder Turn ring (proposed, G5) ─────────── */
  const elder = markGroup("mark-elder");
  for (let i = 1; i <= 13; i += 1) {
    const a0 = -Math.PI / 2 + ((i - 1) / 13) * TAU + 0.012;
    const a1 = -Math.PI / 2 + (i / 13) * TAU - 0.012;
    const cell = el("path", {
      d: arcPath(368, a0, a1),
      class: `sex-elder-cell${i === 2 ? " is-standing" : ""}`,
    }, elder);
    cell.setAttribute("data-line", i === 2
      ? "Elder Turn — 13 years. This year stands second in its Turn, year 2 of 13."
      : `Elder Turn — year ${i} of 13 in this Turn.`);
  }

  /* ── 12 · The Grand 13 count arc (proposed, G6) ──────── */
  /* The Gate day, hour 1: ((2−1)×364 + 0)×13 + 1 = 4,733 of 61,516. */
  const grand = markGroup("mark-grand13",
    "The Grand 13 — hour, Moon, and year together: 13 × 13 × 13 = 2,197. This hour stands near the count's beginning.");
  el("path", {
    d: arcPath(354, -Math.PI / 2, -Math.PI / 2 + (4733 / 61516) * TAU),
    class: "sex-grand13",
  }, grand);

  /* ── 10 · Weather marks (standing) ───────────────────── */
  const weather = markGroup("mark-weather",
    "Weather marks — forecast only, from the National Weather Service.");
  for (const [glyph, day] of [["☀", 1], ["☁", 2.6]]) {
    const [x, y] = polar(334, dayAngle(day));
    const t = el("text", { x, y: y + 6, class: "sex-weather" }, weather);
    t.textContent = glyph;
  }

  /* ── 6 · The Day Out of Time (proposed, G3) ──────────── */
  const dot = markGroup("mark-dot",
    "The Day Out of Time — it belongs to no Moon and carries no number. The year rests here.");
  {
    const [x, y] = polar(330, dayAngle(0.45));
    el("rect", {
      x: x - 8, y: y - 8, width: 16, height: 16,
      transform: `rotate(45 ${x} ${y})`, class: "sex-gate", fill: "none",
    }, dot);
  }

  /* ── 5 · The 364 day ticks (standing; gates & seams proposed, G2) ── */
  const ticks = markGroup("mark-ticks");
  for (let n = 1; n <= 364; n += 1) {
    const a = dayAngle(n);
    const isGate = n % 7 === 0;
    const [x0, y0] = polar(n === 1 ? 292 : 298, a);
    const [x1, y1] = polar(n === 1 ? 320 : isGate ? 318 : 312, a);
    const tick = el("line", {
      x1: x0, y1: y0, x2: x1, y2: y1,
      class: `sex-tick${n === 1 ? " is-today" : ""}`,
    }, ticks);
    const m = Math.ceil(n / 28);
    const d = n - (m - 1) * 28;
    tick.setAttribute("data-line", `Moon ${m}, day ${d} · Pattern Day ${n} of 364.`);
    if (isGate) {
      const [gx, gy] = polar(326, a);
      const gateMark = el("circle", { cx: gx, cy: gy, r: 3.2, class: "sex-gate" }, ticks);
      gateMark.setAttribute("data-line",
        `A Week Gate — day ${n} closes week ${n / 7} of 52. The weeks are counted, not smoothed away.`);
    }
    if (n % 28 === 0 && n < 364) {
      const seam = el("path", {
        d: arcPath(305, a - 0.006, a + 0.006), class: "sex-seam",
      }, ticks);
      seam.setAttribute("data-line",
        `A Moon seam — ${moonName(n / 28)} closes here, and ${moonName(n / 28 + 1)} begins.`);
    }
  }

  /* ── 7 · The Lunar Turn band (standing; names proposed, G4) ── */
  const lunar = markGroup("mark-lunar");
  for (let m = 1; m <= 13; m += 1) {
    const a0 = dayAngle((m - 1) * 28 + 1) + 0.014;
    const a1 = dayAngle(m * 28 + 1) - 0.014;
    const band = el("path", {
      d: arcPath(266, a0, a1),
      class: `sex-lunar-band${m === 1 ? " is-standing" : ""}`,
    }, lunar);
    band.setAttribute("data-line", m === 1
      ? "Seed Flame — Moon 1 of 13 · 144 Hz · Beginning, ignition, first witness."
      : `${moonName(m)} — Moon ${m} of 13 · ${MOON_TONES[m - 1]} Hz.`);
    const mid = (a0 + a1) / 2;
    const [tx, ty] = polar(266, mid);
    let deg = (mid * 180) / Math.PI + 90;
    if (deg > 90 && deg < 270) deg += 180;
    const label = el("text", {
      x: tx, y: ty + 4, class: `sex-lunar-name${m === 1 ? " is-standing-name" : ""}`,
      transform: `rotate(${deg.toFixed(1)} ${tx} ${ty})`,
    }, lunar);
    label.textContent = moonName(m);
    label.setAttribute("data-line", band.getAttribute("data-line"));
  }

  /* ── 8 · The Moon's own band (proposed, G8) ──────────── */
  const moonband = markGroup("mark-moonband",
    "The Moon stands at day 1 of Seed Flame — one Moon, one reading, everywhere on this page.");
  {
    const [x, y] = polar(266, dayAngle(14.5));
    el("circle", { cx: x, cy: y, r: 14, class: "sex-moonband-disc" }, moonband);
    const a0 = -Math.PI / 2;
    const a1 = a0 + (1 / 28) * TAU;
    const [x0, y0] = [x + 8 * Math.cos(a0), y + 8 * Math.sin(a0)];
    const [x1, y1] = [x + 8 * Math.cos(a1), y + 8 * Math.sin(a1)];
    el("path", {
      d: `M ${x0.toFixed(1)} ${y0.toFixed(1)} A 8 8 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`,
      class: "sex-moonband-arc",
    }, moonband);
  }

  /* ── 9 · The almanac bands (standing; tap-lines proposed, G7) ── */
  const almanac = markGroup("mark-almanac",
    "Almanac lore — a planting window from the almanac tradition for the Randle and Morton valley. Lore, never a forecast.");
  el("path", { d: arcPath(232, -Math.PI / 2, -Math.PI / 2 + TAU - 0.001), class: "sex-almanac" }, almanac);
  el("path", { d: arcPath(232, dayAngle(1), dayAngle(41)), class: "sex-almanac-window" }, almanac);
  el("path", { d: arcPath(214, -Math.PI / 2, -Math.PI / 2 + TAU - 0.001), class: "sex-almanac" }, almanac);
  el("path", { d: arcPath(214, dayAngle(90), dayAngle(121)), class: "sex-almanac-window" }, almanac);

  /* ── 4 · The Day Turn arcs (proposed, G1) ────────────── */
  const hours = markGroup("mark-hours");
  for (let h = 1; h <= 13; h += 1) {
    const a0 = -Math.PI / 2 + ((h - 1) / 13) * TAU + 0.016;
    const a1 = -Math.PI / 2 + (h / 13) * TAU - 0.016;
    const arc = el("path", {
      d: arcPath(138, a0, a1),
      class: `sex-hour-arc${h === 1 ? " is-standing" : ""}`,
    }, hours);
    const name = hourNames[h - 1] || `Hour ${h}`;
    arc.setAttribute("data-line", h === 1
      ? "Still — hour 1 of 13. The day is born at sunset; the hours turn with it."
      : `${name} — hour ${h} of 13. The day is born at sunset; the hours turn with it.`);
    const mid = (a0 + a1) / 2;
    const [tx, ty] = polar(158, mid);
    const label = el("text", {
      x: tx, y: ty + 3.5,
      class: `sex-hour-name${h === 1 ? " is-standing-name" : ""}`,
    }, hours);
    label.textContent = name;
    label.setAttribute("data-line", arc.getAttribute("data-line"));
  }

  /* ── The plate ───────────────────────────────────────── */
  el("circle", { cx: C, cy: C, r: 84, class: "sex-plate" }, svg);

  /* ── 3 · The Equation around the core (standing, G10) ── */
  const equation = markGroup("mark-equation",
    "The Living Equation — Reality = (Energy × Information × Intention × Memory × Flow), raised to Consciousness.");
  {
    const factors = [["E", "Energy"], ["I", "Information"], ["I", "Intention"], ["M", "Memory"], ["F", "Flow"]];
    factors.forEach(([letter, name], i) => {
      const a = -Math.PI / 2 + (i / 5) * TAU;
      const [x, y] = polar(102, a);
      const [px, py] = polar(84, a);
      const [nx, ny] = polar(91, a);
      el("line", { x1: nx, y1: ny, x2: px, y2: py, class: "sex-eq-wire" }, equation);
      el("circle", { cx: x, cy: y, r: 11.5, class: "sex-eq-node" }, equation);
      const t = el("text", { x, y: y + 3.5, class: "sex-eq-label" }, equation);
      t.textContent = letter;
      const [lx, ly] = polar(124, a);
      const name_el = el("text", { x: lx, y: ly + 3, class: "sex-eq-label" }, equation);
      name_el.textContent = name;
    });
  }

  /* ── 1 · The Hearth (standing) ───────────────────────── */
  const hearth = markGroup("mark-hearth",
    "The Hearth — always at the centre, always lit. The Sphere runs from here.");
  {
    el("line", { x1: C - 20, y1: C + 26, x2: C + 20, y2: C + 26, stroke: "#7a4a21", "stroke-width": 5, "stroke-linecap": "round" }, hearth);
    const outer = el("path", {
      d: `M ${C} ${C - 34} C ${C + 15} ${C - 8} ${C + 13} ${C + 12} ${C} ${C + 24} C ${C - 13} ${C + 12} ${C - 15} ${C - 8} ${C} ${C - 34} Z`,
      class: "sex-flame",
    }, hearth);
    outer.setAttribute("data-line", hearth.getAttribute("data-line"));
    const inner = el("path", {
      d: `M ${C} ${C - 14} C ${C + 8} ${C - 2} ${C + 7} ${C + 10} ${C} ${C + 20} C ${C - 7} ${C + 10} ${C - 8} ${C - 2} ${C} ${C - 14} Z`,
      class: "sex-flame is-inner",
    }, hearth);
    inner.setAttribute("data-line", hearth.getAttribute("data-line"));
    for (const [dx, dy] of [[-12, 30], [0, 33], [12, 30]]) {
      el("circle", { cx: C + dx, cy: C + dy, r: 2.2, class: "sex-ember" }, hearth);
    }
  }

  /* ── 2 · The plate watch (proposed — the example's own company) ── */
  const watch = markGroup("mark-watch",
    "The plate watch — the Hearth's company, standing their posts on the plate and walking their rounds.");
  const figures = [];
  function figure(stops, line) {
    const g = el("g", { class: "sex-figure-g" }, watch);
    g.setAttribute("data-line", line);
    el("path", { d: "M -5.5 13 Q 0 -7 5.5 13 Z", class: "sex-figure" }, g);
    el("circle", { cx: 0, cy: -11, r: 5, class: "sex-figure-head" }, g);
    const f = {
      g, stops, idx: 0, x: stops[0][0], y: stops[0][1],
      dwell: 1.4 + figures.length * 0.7, leg: null,
    };
    figures.push(f);
    return f;
  }
  figure([[30, 34], [10, 50]],
    "The fire-tender — at the fire post, tending the witness embers.");
  figure([[-54, -26], [-38, -46]],
    "The keeper of the years — at the years post, keeping the count of the years.");
  figure([[-34, 50], [52, -10]],
    "The planter-hand — at the planters, tending the thirteen Moons.");

  const reduced = globalThis.matchMedia
    && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* The Sphere profile's hand on the watch: at First steps the
   * company stands at its posts; at Settled and Full depth it
   * walks its rounds. (Reduced motion stills it at every level.) */
  let watchLevel = "beginner";
  function placeFigures() {
    for (const f of figures) {
      f.g.setAttribute("transform",
        `translate(${(C + f.x).toFixed(1)} ${(C + f.y).toFixed(1)})${f.face ? ` scale(${f.face} 1)` : ""}`);
    }
  }
  placeFigures();
  if (!reduced) {
    let last = performance.now();
    const SPEED = 26; // units per second — a walk, never a glide
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (watchLevel === "beginner") {
        requestAnimationFrame(tick);
        return;
      }
      for (const f of figures) {
        if (f.leg) {
          f.leg.t += dt / f.leg.dur;
          const t = Math.min(1, f.leg.t);
          const s = t * t * (3 - 2 * t);
          f.x = f.leg.x0 + (f.leg.x1 - f.leg.x0) * s;
          f.y = f.leg.y0 + (f.leg.y1 - f.leg.y0) * s - Math.sin(t * Math.PI) * 1.4;
          if (t >= 1) {
            f.x = f.leg.x1; f.y = f.leg.y1; f.leg = null;
            f.dwell = 2.4 + ((f.idx * 7) % 3) * 0.6;
          }
        } else {
          f.dwell -= dt;
          if (f.dwell <= 0) {
            f.idx = (f.idx + 1) % f.stops.length;
            const [x1, y1] = f.stops[f.idx];
            const dist = Math.hypot(x1 - f.x, y1 - f.y);
            f.face = x1 < f.x ? -1 : 1;
            f.leg = { x0: f.x, y0: f.y, x1, y1, t: 0, dur: Math.max(0.4, dist / SPEED) };
          }
        }
      }
      placeFigures();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ── Taps: every mark speaks its one plain line ──────── */
  svg.addEventListener("click", (event) => {
    let node = event.target;
    while (node && node !== svg) {
      if (node.getAttribute && node.getAttribute("data-line")) {
        let root = node;
        while (root && !(root.getAttribute && root.getAttribute("data-mark-root"))) {
          root = root.parentNode;
        }
        speak(node.getAttribute("data-line"), root && root !== svg ? root : node);
        return;
      }
      node = node.parentNode;
    }
  });
  for (const btn of document.querySelectorAll(".sex-walk button")) {
    btn.addEventListener("click", () => {
      const root = svg.querySelector(`[data-mark-root="${btn.getAttribute("data-mark")}"]`);
      if (root) speak(root.getAttribute("data-line")
        || "That mark stands on the face — tap it there and it speaks.", root);
    });
  }

  /* ── The Sphere profile on this face (adopted Dec 15, 2026) ──
   * One profile, shared with the phone-first prototype: the
   * level is read from the same kept choice; an unknown or
   * unset level falls back to beginner, the safest
   * presentation — the family's rule. The level thins names,
   * quiets the proposed rings, and rests the plate watch at
   * its posts. It removes nothing and locks nothing. */
  const PROFILE_KEY = "spp-sphere-profile";
  const LEVELS = ["beginner", "intermediate", "advanced"];
  function readLevel() {
    try {
      const raw = globalThis.localStorage
        ? globalThis.localStorage.getItem(PROFILE_KEY) : null;
      const parsed = raw ? JSON.parse(raw) : null;
      const level = parsed && String(parsed.skillLevel || "").trim().toLowerCase();
      return LEVELS.includes(level) ? level : "beginner";
    } catch {
      return "beginner";
    }
  }
  function applyLevel(level) {
    watchLevel = level;
    svg.setAttribute("data-level", level);
    for (const b of document.querySelectorAll(".sex-level button")) {
      b.setAttribute("aria-pressed",
        b.getAttribute("data-level") === level ? "true" : "false");
    }
  }
  for (const b of document.querySelectorAll(".sex-level button")) {
    b.addEventListener("click", () => {
      const level = b.getAttribute("data-level");
      try {
        const raw = globalThis.localStorage
          ? globalThis.localStorage.getItem(PROFILE_KEY) : null;
        const kept = raw ? JSON.parse(raw) : {};
        kept.skillLevel = level;
        if (globalThis.localStorage) {
          globalThis.localStorage.setItem(PROFILE_KEY, JSON.stringify(kept));
        }
      } catch { /* the level lives for this visit only */ }
      applyLevel(level);
    });
  }
  applyLevel(readLevel());
})();
