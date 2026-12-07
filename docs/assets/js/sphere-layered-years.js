(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.LivingTimeSphereLayeredYears = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /*
   * Layered Years — Stage 1 prototype (Nov 30, 2026).
   *
   * Design: ~/workspace/your_files/sphere-layered-years-design-2026-11-29.md
   * Aaron's direction (Nov 29, 2026, 15:25 PST): at whole-year view the
   * years stand as full designs on concentric shells — scroll left moves
   * the year up, scroll right moves it down, pinch adds and removes
   * layers, and the lines that already connect things (the same-day
   * corridor, the equinox thread) run visibly through the layers.
   * Aaron's gate word for this stage (Nov 30, 2026, 07:58 PST):
   * "Do all of that."
   *
   * This module lives BESIDE the instrument, on the extension road the
   * temporal-strata module already walks. It never reaches into the
   * Sphere's engine, geometry, camera, motion, picking, or labels:
   *   - shells are built by CALLING the one design's geometry
   *     (LivingTimeSphereCalendarGeometry) per year, never by forking it;
   *   - placement reuses the strata module's radius law over a literal
   *     three-year window (the focused year at the reference radius,
   *     one even step per year);
   *   - the focused year itself is drawn by the Sphere, as always —
   *     this module draws only the standing neighbour shells;
   *   - focus travel asks the page's own year navigator to move
   *     (the keeper's own buttons), exactly as a tap there does.
   *     Mounting, and adding or removing layers, never moves the year.
   *
   * Threads are drawn only from computed or recorded paths (the
   * design's law of threads). Stage 1 read the equinox point of a
   * year from the same AlignmentLedgerData record the strata
   * evidence markers read — a copied table of 14 March equinoxes,
   * civil 2014–2027, and nothing beyond it.
   *
   * EQUINOX MADE BETTER (Nov 30, 2026, follow-on; Aaron's delegation:
   * "Do what's best with the equinox. You can make the way better."):
   * the threads' source is no longer the copied table alone. The
   * sibling LivingTimeSphereCrossings module COMPUTES all four
   * crossings of the year — both equinoxes and both solstices — for
   * any year, and each thread point is the crossing's true Pattern
   * coordinate down the same canonical road the table records used,
   * so the table's 2027 edge is gone: a thread exists for any year
   * the Sphere can stand a shell for. When the crossings module is
   * absent, the March thread falls back to the Stage 1 ledger source
   * and the other crossings simply do not draw — no point is faked.
   * The day room names a crossing day in plain words (the fact, its
   * Moon and Day, and its evidence — "checked against the table"
   * inside 2014–2027, "computed" beyond) through the seat the page
   * keeps for it (#sphere-layered-crossing-line). Threads honour the
   * same still mode and tier shed as Stage 1: they follow the
   * shells' live radii and are never shed.
   *
   * Witnessed light is read from the keeper's own record the way the
   * Hearth reads it: the record's daysSeen is the keeping of the
   * current Pattern year only, so only that year's shell carries
   * witnessed light; every other shell stands honest and unlit.
   */

  const VERSION = "layered-years/0.2.0-equinox-made-better+polish-2026-11-30";
  const REFERENCE_RADIUS = 1.24; // the strata law's reference radius, kept
  const FUTURE_STEP = 0.82; // the strata law's future-side step factor, kept
  const DEFAULT_DEPTH = 0.22;
  const EPOCH_CIVIL_YEAR = 2026; // Pattern year 1 begins Apr 17, 2026
  const FALLBACK_SUPPORTED = Object.freeze([2014, 2027]); // study-range edges

  // Shell palette — the strata membrane family, so the graft and the
  // onion read as one instrument.
  const COLOUR_PAST = 0x7191aa;
  const COLOUR_FUTURE = 0x58b9ac;
  const COLOUR_WITNESSED = 0xffdf8a;
  const COLOUR_TODAY = 0xffd477;
  const COLOUR_EQUINOX = 0xe8b759;
  const COLOUR_EQUINOX_POINT = 0xffd477;
  // The four crossings (Equinox Made Better): the March thread keeps
  // the Stage 1 colour; each other crossing carries its own, drawn
  // the same quiet way — June pale gold, September amber, December
  // pale blue.
  const CROSSING_KINDS = Object.freeze([
    Object.freeze({ id: "march-equinox", colour: COLOUR_EQUINOX, pointColour: COLOUR_EQUINOX_POINT }),
    Object.freeze({ id: "june-solstice", colour: 0xffe9a8, pointColour: 0xfff3c4 }),
    Object.freeze({ id: "september-equinox", colour: 0xd9905f, pointColour: 0xeab98a }),
    Object.freeze({ id: "december-solstice", colour: 0x9fc3e8, pointColour: 0xcfe4f7 })
  ]);
  const COLOUR_CORRIDOR = 0xf3cf72;

  // Sphere polish (Nov 30, 2026): the neighbour shells stand one
  // step closer to the focused year (0.62 → 0.72) so the layered
  // years read vividly as one instrument of light; the focus
  // still leads. Presentation only — no geometry moves.
  const NEIGHBOUR_STRENGTH = 0.72; // one step dimmer than the focused year (§2.1)

  const state = {
    enabled: true,
    standing: 3 // 1 = the focused year alone; 3 = focus ± 1 standing full
  };

  /* ── Pure helpers (pinned by tests/sphere-layered-years.test.js) ── */

  function clampDepth(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return DEFAULT_DEPTH;
    return Math.max(0.12, Math.min(0.36, n));
  }

  function supportedYears() {
    try {
      const years = root.AlignmentLedgerData?.listSupportedYears?.();
      if (Array.isArray(years) && years.length) {
        return years.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
      }
    } catch (_) { /* fall through to the study-range edges */ }
    const [lo, hi] = FALLBACK_SUPPORTED;
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }

  function clampFocus(year, supported) {
    const y = Math.trunc(Number(year) || EPOCH_CIVIL_YEAR);
    if (supported.includes(y)) return y;
    if (y < supported[0]) return supported[0];
    if (y > supported[supported.length - 1]) return supported[supported.length - 1];
    // Inside the span but not listed (the supported list is consecutive
    // in the record as shipped; if it ever is not, take the nearest).
    let best = supported[0];
    for (const s of supported) if (Math.abs(s - y) < Math.abs(best - y)) best = s;
    return best;
  }

  // The standing window: the focus and its immediate neighbours that
  // exist in the supported years. At the record's edge fewer stand —
  // the stack is focus-anchored and never re-centres itself.
  function layerWindow(focusYear, supported) {
    const focus = clampFocus(focusYear, supported);
    const years = [focus - 1, focus, focus + 1].filter((y) => supported.includes(y));
    return Object.freeze({
      focus,
      years: Object.freeze(years),
      neighbours: Object.freeze(years.filter((y) => y !== focus)),
      start: years[0],
      end: years[years.length - 1],
      count: years.length
    });
  }

  // The strata radius law over the layered window: the focused year at
  // the reference radius; past years step inward, future years
  // outward, one even step per year. Identical formula to
  // LivingTimeSphereTemporalStrata.radiusForYear with the literal
  // three-year window — the tests pin the two together.
  function layerRadius(year, window, depth = DEFAULT_DEPTH) {
    const d = clampDepth(depth);
    const y = Number(year);
    const ref = window.focus;
    if (y === ref) return REFERENCE_RADIUS;
    if (y < ref) {
      const pastCount = Math.max(1, ref - window.start);
      const t = (ref - y) / pastCount;
      return REFERENCE_RADIUS - d * t;
    }
    const futureCount = Math.max(1, window.end - ref);
    const t = (y - ref) / futureCount;
    return REFERENCE_RADIUS + d * FUTURE_STEP * t;
  }

  function patternAngleRadians(dayOfPatternYear) {
    const day = Math.max(1, Math.min(364, Number(dayOfPatternYear) || 1));
    return ((day - 0.5) / 364) * Math.PI * 2;
  }

  function pointAtAngle(angle, radius, y = 0) {
    return { x: Math.sin(angle) * radius, y, z: -Math.cos(angle) * radius };
  }

  // The shell's day band derives from the one design's own lanes:
  // calendarCell radial factors run 1.298 (week 1) to 1.388 (week 4);
  // mapped onto a quiet band around the shell radius so a shell is a
  // placement of the design, not a rebuild of it.
  function laneFactor(dayOfPatternYear, geometry) {
    if (!geometry?.calendarCell) return 1;
    const cell = geometry.calendarCell(dayOfPatternYear);
    const first = geometry.calendarCell(1); // week 1 of Moon 1
    const last = geometry.calendarCell(22); // week 4 of Moon 1
    const lo = Number(first?.radialFactor);
    const hi = Number(last?.radialFactor);
    const rf = Number(cell?.radialFactor);
    if (![lo, hi, rf].every(Number.isFinite) || hi <= lo) return 1;
    const f = Math.max(0, Math.min(1, (rf - lo) / (hi - lo)));
    return 0.972 + f * 0.056;
  }

  function dayPoint(dayOfPatternYear, baseRadius, geometry) {
    const angle = patternAngleRadians(dayOfPatternYear);
    return pointAtAngle(angle, baseRadius * laneFactor(dayOfPatternYear, geometry), 0.012);
  }

  // Low-tier shed (design §8, Stage 1 form): Moon plates shed first,
  // then neighbour day cells thin to the week anchors. The focused
  // year and the threads are never shed by this module.
  function shedForTier(tier) {
    return tier === "low"
      ? Object.freeze({ arcs: false, anchorDays: true })
      : Object.freeze({ arcs: true, anchorDays: false });
  }

  function isAnchorDay(dayOfPatternYear) {
    return (Math.max(1, Math.min(364, Math.round(Number(dayOfPatternYear) || 1))) - 1) % 7 === 0;
  }

  function validDays(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    for (const d of list) {
      if (Number.isInteger(d) && d >= 1 && d <= 364) seen.add(d);
    }
    return Array.from(seen).sort((a, b) => a - b);
  }

  // The equinox's Pattern day for a year, from the ledger record —
  // the same fields the strata module's evidence points read.
  function equinoxDayForRecord(record) {
    const day = Number(record?.patternPosition?.dayOfPatternYear || record?.equinox?.patternPosition?.dayOfPatternYear);
    return Number.isFinite(day) && day >= 1 && day <= 364 ? day : null;
  }

  function equinoxPoint(year, window, depth, getRecord) {
    let record = null;
    try { record = getRecord ? getRecord(year) : null; } catch (_) { record = null; }
    const day = equinoxDayForRecord(record);
    if (day == null) return null;
    const r = layerRadius(year, window, depth) + 0.012;
    const p = pointAtAngle(patternAngleRadians(day), r, 0);
    return Object.freeze({ year, day, ...p });
  }

  // The crossings module, when it stands (Equinox Made Better): the
  // four crossings of a year, computed, with each crossing's Pattern
  // coordinate taken down the canonical road.
  function crossingsModule() {
    const mod = root?.LivingTimeSphereCrossings;
    return mod && typeof mod.crossingDay === "function" ? mod : null;
  }

  /*
   * A crossing's Pattern day for a year. The computed road first —
   * it answers for any year; the March crossing falls back to the
   * Stage 1 ledger record when the crossings module is absent, so
   * the thread Stage 1 drew never regresses.
   */
  function dayForCrossing(year, crossingId) {
    const mod = crossingsModule();
    if (mod) {
      try {
        const day = mod.crossingDay(year, crossingId);
        if (day != null) return day;
      } catch (_) { /* fall through to the ledger source */ }
    }
    if (crossingId === "march-equinox") {
      return equinoxDayForRecord(ledgerRecord(year));
    }
    return null;
  }

  // A thread point for any crossing, from a day source — the shape
  // equinoxPoint established, generalised (Equinox Made Better).
  function crossingPoint(year, window, depth, getDay) {
    let day = null;
    try { day = getDay ? getDay(year) : null; } catch (_) { day = null; }
    day = Number(day);
    if (!Number.isFinite(day) || day < 1 || day > 364) return null;
    const r = layerRadius(year, window, depth) + 0.012;
    const p = pointAtAngle(patternAngleRadians(day), r, 0);
    return Object.freeze({ year, day, ...p });
  }

  // Pattern year count from the epoch (civil 2026 = Pattern year 1).
  function patternYearCount(civilYear) {
    return Math.trunc(Number(civilYear) || EPOCH_CIVIL_YEAR) - (EPOCH_CIVIL_YEAR - 1);
  }

  function patternYearWording(civilYear) {
    const count = patternYearCount(civilYear);
    if (count >= 1) return `Pattern year ${count}`;
    const before = 1 - count;
    return `${before} year${before === 1 ? "" : "s"} before Pattern year 1`;
  }

  function plateDetail(window) {
    const span = window.count > 1 ? ` · ${window.start}–${window.end}` : "";
    const standing = window.count > 1 ? `${window.count} years standing` : "the focused year alone";
    return `${patternYearWording(window.focus)} · ${standing}${span}`;
  }

  // Gesture decisions (pure; the bindings below only feed them).
  // Scroll left (deltaX < 0) moves the year up (+1); scroll right
  // moves it down (−1) — Aaron's reading, design §3.
  function wheelStepDirection(accumulatedDeltaX) {
    const d = Number(accumulatedDeltaX) || 0;
    if (d <= -40) return 1;
    if (d >= 40) return -1;
    return 0;
  }

  const PINCH_OPEN_RATIO = 1.18;
  const PINCH_CLOSE_RATIO = 0.85;

  function pinchDecision(startDistance, distance, standing) {
    const start = Number(startDistance);
    const now = Number(distance);
    if (!Number.isFinite(start) || !Number.isFinite(now) || start <= 0) return null;
    const ratio = now / start;
    if (ratio >= PINCH_OPEN_RATIO && standing < 3) return "open";
    if (ratio <= PINCH_CLOSE_RATIO && standing > 1) return "close";
    return null;
  }

  // The road onward (Dec 1, 2026 — Aaron's tablet: "I'm unable to
  // zoom all the way in"). A far-band pinch belongs to the years
  // only until its one act is decided — or until it is plain no
  // act can come of it: a spread at standing 3, a close at
  // standing 1, the very nulls pinchDecision returns, whose test
  // has always named the road onward "the camera's". This route
  // names that moment: "open" / "close" (the years act, then hand
  // over), "camera" (hand over now), or null (still undecided —
  // the years keep the hand a little longer).
  function pinchRoute(startDistance, distance, standing) {
    const decision = pinchDecision(startDistance, distance, standing);
    if (decision) return decision;
    const start = Number(startDistance);
    const now = Number(distance);
    if (!Number.isFinite(start) || !Number.isFinite(now) || start <= 0) return null;
    const ratio = now / start;
    if (ratio >= PINCH_OPEN_RATIO && standing >= 3) return "camera";
    if (ratio <= PINCH_CLOSE_RATIO && standing <= 1) return "camera";
    return null;
  }

  // The designed still mode for the layer motion: when the keeper or
  // the system asks for stillness, re-spacing snaps — full strength,
  // no glide, no fade.
  function stillMode(context) {
    if (context?.reducedMotion === true) return true;
    if (context?.motionMode === "still") return true;
    try {
      return typeof root.matchMedia === "function"
        && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (_) { return false; }
  }

  /* ── Record reading (the keeper's own record, read honestly) ── */

  function readRecordDays() {
    try {
      const store = root.localStorage;
      if (!store) return [];
      const key = root.SparkCompanion?.STORAGE_KEY || "sof.spark.v1";
      const raw = store.getItem(key);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return validDays(parsed?.daysSeen);
    } catch (_) { return []; }
  }

  function ledgerRecord(year) {
    try { return root.AlignmentLedgerData?.getRecord?.({ year }) || null; }
    catch (_) { return null; }
  }

  // The house today read (the day-align law, as everywhere on this
  // page): the device's own zone, the midnight boundary — never a
  // bare call. Used only as the fallback behind the model's own
  // today position.
  function houseToday() {
    try {
      return root.PatternCalendar?.fromCivilDate?.({
        date: new Date(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        boundaryMode: "midnight"
      }) || null;
    } catch (_) { return null; }
  }

  // The civil year whose Year Gate opened the Pattern year now
  // running — the year the record's daysSeen belongs to. Read from
  // the Sphere's own today position first (the live instrument's
  // civil-alignment vocabulary, as the Hearth reads it), then from
  // PatternCalendar, then from the civil date and the Apr 17 gate.
  function recordYearFor(context) {
    const fromModel = Number(context?.model?.todayPatternPosition?.patternYear);
    if (Number.isFinite(fromModel) && fromModel >= 1900) return Math.trunc(fromModel);
    const pc = houseToday();
    const count = Number(pc?.patternYear);
    if (Number.isFinite(count)) return count + (EPOCH_CIVIL_YEAR - 1);
    const now = new Date();
    const y = now.getFullYear();
    const pastGate = now.getMonth() > 3 || (now.getMonth() === 3 && now.getDate() >= 17);
    return pastGate ? y : y - 1;
  }

  function todayFor(context) {
    const tp = context?.model?.todayPatternPosition;
    const day = Number(tp?.dayOfPatternYear);
    const year = Number(tp?.patternYear);
    if (Number.isFinite(day) && day >= 1 && day <= 364 && Number.isFinite(year) && year >= 1900) {
      return { day: Math.round(day), year: Math.trunc(year) };
    }
    const pc = houseToday();
    if (pc && Number.isFinite(Number(pc.dayOfPatternYear))) {
      return {
        day: Math.round(Number(pc.dayOfPatternYear)),
        year: Number(pc.patternYear) + (EPOCH_CIVIL_YEAR - 1)
      };
    }
    return null;
  }

  function selectedDayFor(context) {
    const raw = Number(
      context?.model?.selectedPatternPosition?.dayOfPatternYear
      ?? context?.model?.todayPatternPosition?.dayOfPatternYear
      ?? 1
    );
    return Math.max(1, Math.min(364, Number.isFinite(raw) ? Math.round(raw) : 1));
  }

  function currentDepth() {
    let base = DEFAULT_DEPTH;
    try {
      const d = root.LivingTimeSphereTemporalStrata?.state?.depth;
      if (Number.isFinite(Number(d))) base = clampDepth(d);
    } catch (_) { /* fall through */ }
    /*
     * R10 — Deep Far growth (days-visibility law, Dec 6,
     * 2026): past the years distance (4.6) the shells' spread
     * steps outward as the camera recedes, reaching the
     * depth law's full spread at the far stop (10), so the
     * years separate at the stop built for reading them
     * apart. The growth is quantized to 0.02 steps: reconcile
     * keys on depth, and the shells' own scale easing smooths
     * between steps, so a zoom-out re-seats the shells a
     * handful of times instead of rebuilding every frame.
     */
    try {
      const dist = Number(root.LivingTimeSphereCamera?.getState?.()?.dist);
      if (Number.isFinite(dist) && dist > 4.6) {
        const t = Math.min(1, (dist - 4.6) / (10 - 4.6));
        const grown = base + (0.36 - base) * t;
        return clampDepth(Math.round(grown / 0.02) * 0.02);
      }
    } catch (_) { /* fall through */ }
    return base;
  }

  /* ── Scene state ── */

  let rootGroup = null;
  let sceneHost = null;
  const shells = new Map(); // year -> shell entry
  // One { line, points } pair per crossing kind, keyed by crossing id
  // (Equinox Made Better — Stage 1 kept a single equinox pair).
  const threadObjects = new Map();
  let corridorLine = null;
  let lastKey = "";
  let lastCrossingKey = "";
  let appliedEnabled = null;
  let appliedStanding = null;
  let lastContext = null;
  let lastRenderMs = 0;
  let uiBound = false;
  let gesturesBound = false;

  function disposeObject(obj) {
    if (!obj) return;
    obj.geometry?.dispose?.();
    if (Array.isArray(obj.material)) obj.material.forEach((m) => m?.dispose?.());
    else obj.material?.dispose?.();
  }

  function disposeShell(entry) {
    if (!entry) return;
    entry.group?.parent?.remove(entry.group);
    entry.objects.forEach(disposeObject);
  }

  function disposeThreads() {
    for (const entry of threadObjects.values()) {
      disposeObject(entry.line);
      disposeObject(entry.points);
    }
    threadObjects.clear();
  }

  function disposeAll() {
    for (const entry of shells.values()) disposeShell(entry);
    shells.clear();
    disposeThreads();
    disposeObject(corridorLine);
    corridorLine = null;
    if (rootGroup?.parent) rootGroup.parent.remove(rootGroup);
    rootGroup = null;
    sceneHost = null;
    lastKey = "";
    lastCrossingKey = "";
    appliedEnabled = null;
    appliedStanding = null;
  }

  function makePoints(THREE, positions, color, size, opacity, name) {
    if (!positions.length) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color,
      size,
      sizeAttenuation: true,
      transparent: true,
      opacity,
      depthWrite: false
    });
    const points = new THREE.Points(geometry, material);
    points.name = name;
    points.renderOrder = 6;
    return points;
  }

  function buildShell(THREE, plan) {
    const geometry = root.LivingTimeSphereCalendarGeometry || null;
    const group = new THREE.Group();
    group.name = `layered-years-shell-${plan.year}`;
    group.userData = { semanticRole: "layered-year-shell", year: plan.year, fullDesign: true };
    const objects = [];
    const mats = [];
    const colour = plan.year < plan.focus ? COLOUR_PAST : COLOUR_FUTURE;
    const strength = NEIGHBOUR_STRENGTH;

    // All 364 Pattern days at their canonical angles, in the design's
    // own week lanes — or, at the low tier, the week anchors only.
    const dayPositions = [];
    for (let day = 1; day <= 364; day += 1) {
      if (plan.shed.anchorDays && !isAnchorDay(day)) continue;
      const p = dayPoint(day, REFERENCE_RADIUS, geometry);
      dayPositions.push(p.x, p.y, p.z);
    }
    const days = makePoints(THREE, dayPositions, colour, plan.tier === "low" ? 0.0125 : 0.0155, 0.8 * strength, `layered-years-days-${plan.year}`);
    if (days) { group.add(days); objects.push(days); mats.push({ mat: days.material, base: 0.8 * strength }); }

    // Witnessed light — only the record's own year carries it.
    if (plan.witnessed.length) {
      const positions = [];
      for (const day of plan.witnessed) {
        const p = dayPoint(day, REFERENCE_RADIUS, geometry);
        positions.push(p.x, p.y, p.z);
      }
      const lit = makePoints(THREE, positions, COLOUR_WITNESSED, 0.02, 0.95, `layered-years-witnessed-${plan.year}`);
      if (lit) { group.add(lit); objects.push(lit); mats.push({ mat: lit.material, base: 0.95 }); }
    }

    // Today stands only on today's own shell.
    if (plan.todayDay != null) {
      const p = dayPoint(plan.todayDay, REFERENCE_RADIUS, geometry);
      const today = makePoints(THREE, [p.x, p.y, p.z], COLOUR_TODAY, 0.024, 1, `layered-years-today-${plan.year}`);
      if (today) { group.add(today); objects.push(today); mats.push({ mat: today.material, base: 1 }); }
    }

    // The selected day's mark on this shell — the corridor's point of
    // light here (design §5.1). Its witnessed lighting across years
    // (§5.5) is Stage 2; Stage 1 draws the corridor's marks evenly.
    {
      const p = dayPoint(plan.selectedDay, REFERENCE_RADIUS, geometry);
      const mark = makePoints(THREE, [p.x, p.y, p.z], COLOUR_CORRIDOR, 0.02, 0.95, `layered-years-corridor-point-${plan.year}`);
      if (mark) { group.add(mark); objects.push(mark); mats.push({ mat: mark.material, base: 0.95 }); }
    }

    // The thirteen Moon plates: a sector arc and its opening spoke,
    // at the shell's radius, from the one design's Moon addresses.
    if (plan.shed.arcs) {
      const positions = [];
      for (let moon = 1; moon <= 13; moon += 1) {
        const addr = geometry?.moonAddress?.(moon);
        const startDeg = Number(addr?.sectorStart ?? (moon - 1) * (360 / 13));
        const endDeg = Number(addr?.sectorEnd ?? moon * (360 / 13));
        const a0 = (startDeg * Math.PI) / 180;
        const a1 = (endDeg * Math.PI) / 180;
        const steps = 8;
        let prev = pointAtAngle(a0, REFERENCE_RADIUS, 0.006);
        for (let i = 1; i <= steps; i += 1) {
          const p = pointAtAngle(a0 + ((a1 - a0) * i) / steps, REFERENCE_RADIUS, 0.006);
          positions.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
          prev = p;
        }
        const inner = pointAtAngle(a0, REFERENCE_RADIUS * 0.962, 0.006);
        const outer = pointAtAngle(a0, REFERENCE_RADIUS * 1.038, 0.006);
        positions.push(inner.x, inner.y, inner.z, outer.x, outer.y, outer.z);
      }
      if (positions.length) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        const mat = new THREE.LineBasicMaterial({ color: colour, transparent: true, opacity: 0.38 * strength, depthWrite: false });
        const plates = new THREE.LineSegments(geo, mat);
        plates.name = `layered-years-moon-plates-${plan.year}`;
        plates.renderOrder = 5;
        group.add(plates);
        objects.push(plates);
        mats.push({ mat, base: 0.38 * strength });
      }
    }

    return { group, objects, mats };
  }

  function makeDynamicLine(THREE, color, opacity, name, order) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6 * 3), 3));
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
    const line = new THREE.Line(geometry, material);
    line.name = name;
    line.renderOrder = order;
    line.frustumCulled = false;
    return line;
  }

  function setLinePoints(line, points) {
    if (!line) return;
    const attr = line.geometry.getAttribute("position");
    const n = Math.min(points.length, attr.count);
    for (let i = 0; i < n; i += 1) {
      attr.setXYZ(i, points[i].x, points[i].y, points[i].z);
    }
    line.geometry.setDrawRange(0, n);
    attr.needsUpdate = true;
    line.visible = n >= 2;
  }

  function reconcile(context) {
    const THREE = context.THREE;
    const supported = supportedYears();
    const focus = clampFocus(context.selectedYear, supported);
    const win = layerWindow(focus, supported);
    const depth = currentDepth();
    const tier = context.tier || context.quality?.tier || "high";
    const shed = shedForTier(tier);
    const selectedDay = selectedDayFor(context);
    const recordYear = recordYearFor(context);
    const recordDays = readRecordDays();
    const today = todayFor(context);
    const active = state.enabled && state.standing >= 3 && win.neighbours.length > 0;

    const key = [
      active, focus, win.neighbours.join(","), tier, selectedDay,
      recordYear, recordDays.join(","), today ? `${today.year}:${today.day}` : "none",
      depth
    ].join("|");
    lastContext = { context, focus, win, depth, tier, selectedDay, today, active };
    appliedEnabled = state.enabled;
    appliedStanding = state.standing;
    if (key === lastKey && rootGroup) { syncUi(); return; }
    lastKey = key;

    if (!rootGroup) {
      rootGroup = new THREE.Group();
      rootGroup.name = "layered-years-shells";
      rootGroup.renderOrder = -6;
      rootGroup.userData = { version: VERSION, semanticRole: "layered-years" };
    }
    if (sceneHost !== context.scene) {
      if (rootGroup.parent) rootGroup.parent.remove(rootGroup);
      context.scene.add(rootGroup);
      sceneHost = context.scene;
    }
    rootGroup.visible = active;

    const still = stillMode(context);
    const wanted = new Set(active ? win.neighbours : []);
    for (const [year, entry] of Array.from(shells.entries())) {
      if (!wanted.has(year)) {
        entry.leaving = true;
        entry.targetFade = 0;
        if (still || entry.fade <= 0.02) { disposeShell(entry); shells.delete(year); }
      }
    }
    if (active) {
      for (const year of win.neighbours) {
        const contentKey = [year, tier, selectedDay, year === recordYear ? recordDays.join(",") : "", today && today.year === year ? today.day : ""].join("|");
        const targetScale = layerRadius(year, win, depth) / REFERENCE_RADIUS;
        let entry = shells.get(year);
        if (entry && entry.contentKey !== contentKey) {
          disposeShell(entry);
          shells.delete(year);
          entry = null;
        }
        if (!entry) {
          const built = buildShell(THREE, {
            year,
            focus,
            tier,
            shed,
            selectedDay,
            witnessed: year === recordYear ? recordDays : [],
            todayDay: today && today.year === year && year !== focus ? today.day : null
          });
          entry = {
            ...built,
            contentKey,
            scale: still ? targetScale : targetScale * 0.985,
            fade: still ? 1 : 0,
            targetScale,
            targetFade: 1,
            leaving: false
          };
          entry.group.scale.setScalar(entry.scale);
          shells.set(year, entry);
          rootGroup.add(entry.group);
        } else {
          entry.targetScale = targetScale;
          entry.targetFade = 1;
          entry.leaving = false;
          if (still) { entry.scale = targetScale; entry.fade = 1; }
        }
        entry.group.visible = entry.fade > 0.02;
        for (const m of entry.mats) m.mat.opacity = m.base * entry.fade;
        entry.group.scale.setScalar(entry.scale);
      }
    }

    // The crossing threads and the same-day corridor are drawn through
    // the standing shells — positions follow the shells' live radii
    // in render(); here we only ensure the objects exist. One line +
    // points pair per crossing kind (Equinox Made Better; the March
    // pair keeps the Stage 1 object names).
    if (active) {
      for (const kind of CROSSING_KINDS) {
        if (threadObjects.has(kind.id)) continue;
        const line = makeDynamicLine(
          THREE,
          kind.colour,
          0.85,
          kind.id === "march-equinox"
            ? "layered-years-equinox-thread"
            : `layered-years-${kind.id}-thread`,
          7
        );
        rootGroup.add(line);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(3 * 3), 3));
        const mat = new THREE.PointsMaterial({
          color: kind.pointColour,
          size: 0.018,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.94,
          depthWrite: false
        });
        const points = new THREE.Points(geo, mat);
        points.name = kind.id === "march-equinox"
          ? "layered-years-equinox-points"
          : `layered-years-${kind.id}-points`;
        points.renderOrder = 7;
        points.frustumCulled = false;
        rootGroup.add(points);
        threadObjects.set(kind.id, { line, points });
      }
      if (!corridorLine) {
        corridorLine = makeDynamicLine(THREE, COLOUR_CORRIDOR, 0.9, "layered-years-selected-day-corridor", 7);
        rootGroup.add(corridorLine);
      }
    } else {
      for (const entry of threadObjects.values()) {
        if (entry.line) entry.line.visible = false;
        if (entry.points) entry.points.visible = false;
      }
      if (corridorLine) corridorLine.visible = false;
    }
    syncUi();
  }

  function currentRadius(year) {
    const entry = shells.get(year);
    if (entry) return REFERENCE_RADIUS * entry.scale;
    return REFERENCE_RADIUS; // the focused year stands at the reference radius
  }

  function updateThreads() {
    const lc = lastContext;
    if (!lc?.active) return;
    const { win, depth, selectedDay } = lc;
    // Each crossing kind threads its own day through the standing
    // shells, the way the corridor family draws (Equinox Made
    // Better — Stage 1 threaded the March equinox alone).
    for (const kind of CROSSING_KINDS) {
      const entry = threadObjects.get(kind.id);
      if (!entry) continue;
      const points = [];
      for (const year of win.years) {
        const cp = crossingPoint(year, win, depth, (y) => dayForCrossing(y, kind.id));
        if (!cp) continue;
        const r = currentRadius(year) + 0.012;
        points.push(pointAtAngle(patternAngleRadians(cp.day), r, 0));
      }
      if (entry.line) setLinePoints(entry.line, points);
      if (entry.points) {
        const attr = entry.points.geometry.getAttribute("position");
        const n = Math.min(points.length, attr.count);
        for (let i = 0; i < n; i += 1) attr.setXYZ(i, points[i].x, points[i].y, points[i].z);
        entry.points.geometry.setDrawRange(0, n);
        attr.needsUpdate = true;
        entry.points.visible = n > 0;
      }
    }
    if (corridorLine) {
      const radii = win.years.map((y) => currentRadius(y));
      const inner = Math.min(...radii) - 0.025;
      const outer = Math.max(...radii) + 0.035;
      const angle = patternAngleRadians(selectedDay);
      setLinePoints(corridorLine, [
        pointAtAngle(angle, inner, 0.008),
        pointAtAngle(angle, outer, 0.008)
      ]);
    }
  }

  function render(context, nowMs) {
    if (!rootGroup || !lastContext) return;
    // The module's own controls (panel, pinch) change its state
    // without a renderer refresh; reconcile here so a keeper's act
    // on the layered view itself takes effect on the next frame,
    // not whenever the renderer next happens to refresh.
    if (appliedEnabled !== state.enabled || appliedStanding !== state.standing) {
      reconcile(context);
    }
    const now = Number(nowMs) || 0;
    const dt = lastRenderMs ? Math.min(100, Math.max(0, now - lastRenderMs)) : 16;
    lastRenderMs = now;
    const still = stillMode(context);
    const k = still ? 1 : 1 - Math.exp(-dt / 150);
    let animating = false;
    for (const [year, entry] of Array.from(shells.entries())) {
      entry.scale += (entry.targetScale - entry.scale) * k;
      entry.fade += (entry.targetFade - entry.fade) * k;
      if (Math.abs(entry.targetScale - entry.scale) > 0.0005 || Math.abs(entry.targetFade - entry.fade) > 0.005) animating = true;
      if (entry.leaving && entry.fade <= 0.02) {
        disposeShell(entry);
        shells.delete(year);
        continue;
      }
      entry.group.visible = entry.fade > 0.02;
      entry.group.scale.setScalar(entry.scale);
      for (const m of entry.mats) m.mat.opacity = m.base * entry.fade;
    }
    updateThreads();
    if (animating) context.requestRender?.();
  }

  /* ── Panel UI (the DOM is the declarative default, as strata) ── */

  /*
   * The day room's crossing line (Equinox Made Better): when the
   * selected day in the focused year is one of the year's four
   * crossing days, the seat in the Selected day room names it in
   * plain words — the fact, its Moon and Day, and its evidence.
   * Otherwise the seat stays hidden and empty. The line belongs to
   * this module's surfaces: with layered years off, it clears.
   */
  function syncCrossingLine() {
    if (typeof document === "undefined") return;
    const el = document.getElementById("sphere-layered-crossing-line");
    if (!el) return;
    const lc = lastContext;
    const focus = Number(lc?.focus);
    const day = Number(lc?.selectedDay);
    const key = `${state.enabled ? 1 : 0}:${focus}:${day}`;
    if (key === lastCrossingKey) return;
    lastCrossingKey = key;
    let line = null;
    const mod = crossingsModule();
    if (state.enabled && mod && Number.isFinite(focus) && Number.isFinite(day)) {
      try { line = mod.crossingLine(focus, day); } catch (_) { line = null; }
    }
    if (line) {
      el.textContent = line.text;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function syncUi() {
    if (typeof document === "undefined") return;
    syncCrossingLine();
    const status = document.getElementById("sphere-layered-status");
    if (!status) return;
    const lc = lastContext;
    if (!state.enabled) {
      status.textContent = "Layered years are off. The Sphere stands as it stands today.";
      return;
    }
    if (state.standing < 3) {
      status.textContent = "One year standing — the Sphere as it stands today. Stand three years to see the neighbours whole.";
      return;
    }
    if (!lc) {
      status.textContent = "Three years standing around the focused year.";
      return;
    }
    const { win, depth } = lc;
    const threadYears = win.years.filter((y) => dayForCrossing(y, "march-equinox") != null);
    const threadText = threadYears.length >= 2
      ? `the equinox and solstice threads run through ${threadYears.join(", ")}`
      : "the crossing threads need two standing years — they are not drawn here";
    const neighbours = win.neighbours.length
      ? `${win.neighbours.join(" and ")} stand${win.neighbours.length === 1 ? "s" : ""} full around it`
      : "no neighbour year stands in the records";
    status.textContent = `${win.focus} stands at the centre · ${neighbours} · ${threadText}.`;
  }

  function bindUi() {
    if (uiBound || typeof document === "undefined") return;
    uiBound = true;
    const enabled = document.getElementById("sphere-layered-enabled");
    const standing = document.getElementById("sphere-layered-standing");
    const prev = document.getElementById("sphere-layered-prev");
    const next = document.getElementById("sphere-layered-next");
    if (enabled) state.enabled = !!enabled.checked;
    if (standing) state.standing = Number(standing.value) >= 3 ? 3 : 1;
    const changed = () => {
      if (enabled) state.enabled = !!enabled.checked;
      if (standing) state.standing = Number(standing.value) >= 3 ? 3 : 1;
      lastKey = "";
      root.LivingTimeSphereAnimation?.markDirty?.();
      try { root.dispatchEvent?.(new CustomEvent("living-time:layered-years-change", { detail: { ...state } })); } catch (_) { /* optional */ }
      syncUi();
    };
    enabled?.addEventListener("change", changed);
    standing?.addEventListener("change", changed);
    prev?.addEventListener("click", () => stepYear(-1));
    next?.addEventListener("click", () => stepYear(1));
  }

  /* ── Focus travel: the page's own year navigator ── */

  function stepYear(delta) {
    if (typeof document === "undefined") return false;
    const btn = document.getElementById(delta > 0 ? "sphere-year-next" : "sphere-year-prev");
    if (btn) { btn.click(); return true; }
    const sel = document.getElementById("sphere-year-nav-select") || document.getElementById("sphere-year-select");
    if (sel) {
      const options = Array.from(sel.options || []).map((o) => Number(o.value)).filter(Number.isFinite).sort((a, b) => a - b);
      const current = Number(sel.value);
      const idx = options.indexOf(current);
      const nextIdx = Math.max(0, Math.min(options.length - 1, (idx < 0 ? 0 : idx) + delta));
      if (options.length && options[nextIdx] !== current) {
        sel.value = String(options[nextIdx]);
        sel.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      }
    }
    return false;
  }

  /* ── Gestures: horizontal scroll turns the years; pinch at the
   *    whole-year view adds and removes the pair. Both live only in
   *    the far band; inside it, pinch remains the road to the centre
   *    and drag remains the turn, exactly as shipped. And since
   *    Dec 1, 2026 the far-band pinch itself travels on: once the
   *    years have acted — or plainly cannot — the same gesture is
   *    handed to the camera mid-flight (pinchRoute above), so the
   *    road to the centre starts from the far view too.
   *
   *    The drag road (Live Play build, Dec 6, 2026 — Aaron: "And
   *    rotating the sphere left and right didn't change years"):
   *    in the far band, a sideways drag on the instrument itself
   *    turns the years continuously — the primary road, matching
   *    the app, where rotate-to-change-years already lives. The
   *    drag claims the gesture the pinch's way (capture-phase
   *    shield, below) once its travel is plainly sideways; every
   *    DRAG_YEAR_PX of travel steps one year through the page's
   *    own year navigator, so the keeper's day is carried across
   *    by the navigator's own law and the days scroll as the
   *    years turn. Drag left = year up, drag right = year down —
   *    the wheel's standing direction. Outside the far band the
   *    drag is the camera's, exactly as before: at working
   *    distance a sideways drag is how you face a Moon, and this
   *    road does not steal the instrument's first gesture. ── */

  const DRAG_CLAIM_PX = 14; // sideways travel before the years claim the drag
  const DRAG_YEAR_PX = 72; // sideways travel per year stepped

  // Whole years for an accumulated drag travel, and the travel
  // left over — the wheel's sign law: negative travel (leftward)
  // steps the year up. Pure; pinned by tests.
  function dragYearsFor(accumulatedDx) {
    const acc = Number(accumulatedDx) || 0;
    const years = -Math.trunc(acc / DRAG_YEAR_PX);
    return { years, rest: acc + years * DRAG_YEAR_PX };
  }

  const gesture = {
    wheelAcc: 0,
    wheelQuietAt: 0,
    wheelCooldownUntil: 0,
    pointers: new Map(),
    capturing: false,
    pinchStart: 0,
    pinchFired: false,
    handedOff: false,
    dragId: null,
    dragStartX: 0,
    dragStartY: 0,
    dragLastX: 0,
    dragAcc: 0,
    dragClaimed: false
  };

  function currentBand(container) {
    try {
      const cam = root.LivingTimeSphereCamera?.getState?.();
      const dist = Number(cam?.dist);
      if (Number.isFinite(dist) && root.LivingTimeSphereSemanticZoom?.resolveBand) {
        return root.LivingTimeSphereSemanticZoom.resolveBand({
          distance: dist,
          screenWidth: container?.clientWidth || root.innerWidth || 1024
        });
      }
    } catch (_) { /* fall through */ }
    return lastContext?.context?.semanticZoomState?.band || "medium";
  }

  function onStage(event, container) {
    const target = event?.target;
    if (!target?.closest) return true;
    return !!target.closest(".sphere-canvas-wrap, .living-time-sphere-canvas, .living-time-sphere-svg, canvas");
  }

  function bindGestures(container) {
    if (gesturesBound || !container?.addEventListener) return;
    gesturesBound = true;

    container.addEventListener("wheel", (e) => {
      if (!state.enabled || state.standing < 1) return;
      if (!onStage(e, container)) return;
      if (currentBand(container) !== "far") return;
      const dx = Number(e.deltaX) || 0;
      const dy = Number(e.deltaY) || 0;
      if (Math.abs(dx) <= Math.abs(dy) || Math.abs(dx) < 4) return;
      e.preventDefault();
      const now = performance.now();
      if (now - gesture.wheelQuietAt > 250) gesture.wheelAcc = 0;
      gesture.wheelQuietAt = now;
      gesture.wheelAcc += dx;
      if (now < gesture.wheelCooldownUntil) return;
      const dir = wheelStepDirection(gesture.wheelAcc);
      if (dir !== 0) {
        gesture.wheelAcc = 0;
        gesture.wheelCooldownUntil = now + 300;
        stepYear(dir);
      }
    }, { passive: false });

    container.addEventListener("pointerdown", (e) => {
      gesture.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // The drag road arms on a lone touch in the far band; a
      // second finger hands the gesture to the pinch, as always.
      if (gesture.pointers.size === 1 && state.enabled && currentBand(container) === "far" && onStage(e, container)) {
        gesture.dragId = e.pointerId;
        gesture.dragStartX = e.clientX;
        gesture.dragStartY = e.clientY;
        gesture.dragLastX = e.clientX;
        gesture.dragAcc = 0;
        gesture.dragClaimed = false;
      } else if (gesture.pointers.size !== 1) {
        gesture.dragId = null;
        gesture.dragClaimed = false;
      }
      if (gesture.pointers.size === 2 && state.enabled && currentBand(container) === "far" && onStage(e, container)) {
        const [a, b] = Array.from(gesture.pointers.values());
        gesture.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
        gesture.pinchFired = false;
        gesture.handedOff = false;
        gesture.capturing = gesture.pinchStart > 0;
        if (gesture.capturing) e.stopPropagation();
      }
    }, true);

    container.addEventListener("pointermove", (e) => {
      if (!gesture.pointers.has(e.pointerId)) return;
      gesture.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // The drag road: a lone far-band pointer whose travel is
      // plainly sideways claims the gesture for the years. Until
      // the claim, every move still reaches the renderer, so a
      // tap or a vertical pull is never stolen; from the claim
      // on, the capture shield stays up, as it does for pinch.
      if (gesture.dragId === e.pointerId && !gesture.capturing) {
        if (gesture.pointers.size !== 1) {
          gesture.dragId = null;
          gesture.dragClaimed = false;
        } else {
          const dx = e.clientX - gesture.dragLastX;
          gesture.dragLastX = e.clientX;
          gesture.dragAcc += dx;
          const totalDx = e.clientX - gesture.dragStartX;
          const totalDy = e.clientY - gesture.dragStartY;
          if (!gesture.dragClaimed) {
            if (Math.abs(totalDx) >= DRAG_CLAIM_PX && Math.abs(totalDx) > 1.2 * Math.abs(totalDy)) {
              gesture.dragClaimed = true;
            } else if (Math.abs(totalDy) >= 24 && Math.abs(totalDy) > Math.abs(totalDx)) {
              gesture.dragId = null; // a vertical gesture is the camera's
            }
          }
          if (gesture.dragClaimed) {
            e.stopPropagation();
            const { years, rest } = dragYearsFor(gesture.dragAcc);
            if (years !== 0) {
              // At most three steps ride one move; a fling's
              // leftover travel is forgiven, never queued, so
              // the years never run away from the hand.
              const steps = Math.max(-3, Math.min(3, years));
              gesture.dragAcc = years === steps ? rest : 0;
              for (let i = 0; i < Math.abs(steps); i += 1) stepYear(Math.sign(steps));
            }
            return;
          }
        }
      }
      if (!gesture.capturing) return;
      e.stopPropagation();
      if (gesture.pointers.size !== 2) return;
      const [a, b] = Array.from(gesture.pointers.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (gesture.handedOff) {
        // The rest of this gesture is the camera's own pinch,
        // driven through its pinch API (Dec 1, 2026): the hand
        // that opened or closed the years — or plainly could
        // not — travels on to the centre in the same motion.
        // The capture shield stays up throughout, so the
        // renderer's one-pointer state never misreads the
        // handed-over hand as a drag.
        root.LivingTimeSphereCamera?.onPinchMove?.(dist);
        return;
      }
      if (gesture.pinchFired) return;
      const route = pinchRoute(gesture.pinchStart, dist, state.standing);
      if (!route) return;
      if (route === "open" || route === "close") {
        gesture.pinchFired = true;
        setStanding(route === "open" ? 3 : 1);
      }
      gesture.handedOff = true;
      root.LivingTimeSphereCamera?.onPinchStart?.(dist);
    }, true);

    const endPointer = (e) => {
      // A claimed drag ends under the same shield it travelled
      // under: the renderer never completes a gesture it did
      // not witness, so the day the years carried stays carried.
      if (e.pointerId === gesture.dragId) {
        if (gesture.dragClaimed) e.stopPropagation();
        gesture.dragId = null;
        gesture.dragClaimed = false;
        gesture.dragAcc = 0;
      }
      gesture.pointers.delete(e.pointerId);
      if (gesture.pointers.size < 2) {
        if (gesture.handedOff) {
          gesture.handedOff = false;
          root.LivingTimeSphereCamera?.onPinchEnd?.();
        }
        gesture.capturing = false;
      }
    };
    container.addEventListener("pointerup", endPointer, true);
    container.addEventListener("pointercancel", endPointer, true);
  }

  function setStanding(value) {
    state.standing = value >= 3 ? 3 : 1;
    if (typeof document !== "undefined") {
      const sel = document.getElementById("sphere-layered-standing");
      if (sel) sel.value = String(state.standing);
    }
    lastKey = "";
    root.LivingTimeSphereAnimation?.markDirty?.();
    syncUi();
  }

  /* ── Extension contract ── */

  const extension = {
    id: "layered-years",
    metadata: {
      version: VERSION,
      purpose: "full year-spheres standing on concentric shells around the focused year, with the same-day corridor and the four crossing threads — both equinoxes and both solstices, computed — drawn through them"
    },
    mount(context) {
      bindUi();
      bindGestures(context.container);
      lastKey = "";
      reconcile(context);
    },
    update(context) {
      bindUi();
      bindGestures(context.container);
      reconcile(context);
    },
    render(context, nowMs) {
      render(context, nowMs);
    },
    semanticTargets(context) {
      if (!state.enabled || state.standing < 3) return [];
      const supported = supportedYears();
      const win = layerWindow(clampFocus(context.selectedYear, supported), supported);
      if (win.count < 2) return [];
      const p = pointAtAngle(patternAngleRadians(1), REFERENCE_RADIUS + 0.03, 0.06);
      return [{
        id: "layered-years-focus",
        label: String(win.focus),
        detail: plateDetail(win),
        kind: "temporal-year",
        worldX: p.x,
        worldY: p.y,
        worldZ: p.z,
        priority: 90,
        showDistance: 2.8,
        resetDistance: 3.25,
        pinned: true,
        selected: true
      }];
    },
    dispose() {
      disposeAll();
    }
  };

  function register() {
    return root.LivingTimeSphereExtensionHost?.register?.(extension) ?? false;
  }

  if (root.LivingTimeSphereExtensionHost) register();

  function diagnostics() {
    return {
      version: VERSION,
      enabled: state.enabled,
      standing: state.standing,
      focus: lastContext?.focus ?? null,
      years: lastContext?.win?.years ?? [],
      shells: Array.from(shells.entries()).map(([year, entry]) => ({
        year,
        radius: Number((REFERENCE_RADIUS * entry.scale).toFixed(4)),
        targetRadius: Number((REFERENCE_RADIUS * entry.targetScale).toFixed(4)),
        fade: Number(entry.fade.toFixed(3))
      }))
    };
  }

  return Object.freeze({
    VERSION,
    REFERENCE_RADIUS,
    state,
    clampDepth,
    supportedYears,
    clampFocus,
    layerWindow,
    layerRadius,
    patternAngleRadians,
    pointAtAngle,
    laneFactor,
    dayPoint,
    shedForTier,
    isAnchorDay,
    validDays,
    equinoxDayForRecord,
    equinoxPoint,
    CROSSING_KINDS,
    crossingPoint,
    dayForCrossing,
    patternYearCount,
    patternYearWording,
    plateDetail,
    wheelStepDirection,
    dragYearsFor,
    pinchDecision,
    pinchRoute,
    stillMode,
    setStanding,
    stepYear,
    diagnostics,
    register
  });
});
