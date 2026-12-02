(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SOFSphereOrreryMode = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /*
   * Orrery Mode for the Living Sphere (Dec 2, 2026, reworked
   * the same day on Aaron's verdict).
   *
   * THE VERDICT. The first build of this mode hid the actual
   * Sphere and drew a separate flat poster of it, under copy
   * that claimed "The Sphere seen from above". Aaron opened
   * the preview on his phone and ruled: "This doesn't make
   * sense to me. Can't it be the actual sphere but like how
   * it's viewed changes? And what's the point of this. Why
   * would I want to see this?" He is right: a drawing of the
   * instrument is not the instrument, and the one-instrument
   * law (Nov 23, 2026) says everything is viewed plainly on
   * the Sphere in one place. So the poster, its canvas, its
   * slider, its private picking and its private day card are
   * gone. What stands here instead:
   *
   *   - A VIEW. The camera module (protected, Aaron's grant)
   *     carries a named Orrery view on the P1 centre pattern:
   *     enterOrrery / exitOrrery save and restore the
   *     keeper's standing camera state whole, and turn the
   *     eye to the instrument's own straight-down limit. The
   *     Sphere on screen is the Sphere itself, turned to face
   *     the keeper. Mode off is the standard Sphere,
   *     behaviourally identical, because nothing about it was
   *     ever changed: the field group is removed from the
   *     scene, the camera state is restored whole, and the
   *     one renderer layer the view stands down is restored
   *     to the keeper's standing value.
   *
   *   - A FIELD. Aaron's direction (11:04 PST): "What if we
   *     thought torus field outside the sphere... We could
   *     use extra geometry to show things reasonable. The
   *     spiral, the torus, the sphere. Kind of like how a
   *     magnetic field would work." And his reference (11:06
   *     PST, the classic Sphere Torus wireframes, viewed
   *     before any drawing): two vortices meeting on the
   *     axis, lines pouring through the poles and wrapping
   *     the sphere, the axis column standing through the
   *     centre: "the sphere being the single year view
   *     inside this and this geometry is used to portray the
   *     years. Where the days in those years fall etc."
   *
   *     So the field drawn here, in the Sphere's own scene
   *     through the extension host (the sanctioned seam the
   *     Hearth and the Layered Years walk), is a sphere-torus
   *     field around the unchanged single-year instrument:
   *     streamlines born on the axis at the Hearth, out the
   *     top pole, around the outside, in through the bottom
   *     pole, and back up the axis. Each loop lies in a
   *     meridian plane, confined to the field's envelope
   *     sphere, with a gentle twist that peaks at the poles
   *     (the reference's vortex swirl) and vanishes at the
   *     equator. From above, the loops read as spokes and
   *     their equatorial crossings as rings; tilted by the
   *     keeper's own drag, the double vortex stands around
   *     the real instrument. The field is a SHOWING geometry,
   *     drawn from the Sphere's axis to carry what crowds the
   *     surface: and the page's framing copy says exactly
   *     that, in plain words: not a claim about physical
   *     fields.
   *
   *   - WHAT RIDES THE FIELD. The planet cycles ride its
   *     bands: Mercury, Venus, Earth and Mars each own a
   *     reach of the field; each planet's meridian loop is
   *     drawn stronger in the plane of its longitude, and its
   *     dot stands where that loop crosses the equator, at
   *     its true longitude (Mercury, Venus and Mars from
   *     LivingTimePlanetaryPositions, called, never edited;
   *     Earth by period motion, having no geocentric
   *     longitude in that layer). Cycles compared, not to
   *     scale. The same-day line reaches onto the field: the
   *     selected day's meridian loop stands gold, and the
   *     same Pattern day in other years (last, next, 5 on,
   *     10 on) stands as gold dots on faint loops of their
   *     own, placed by the placement law of the torus
   *     (Aaron's unified-geometry ruling, Dec 2, 2026, 11:25
   *     PST): wherever echo days or years are placed on the
   *     field, they are placed at the golden angle, 137.5
   *     degrees, along the flow, so no year ever sits
   *     directly behind another. The first reach of the
   *     years onto the torus; the full years portrayal is the
   *     programme's spiral stage, which inherits this
   *     geometry and this placement. A small Moon ring turns around the hub on
   *     the instrument's face, lit to the day-in-Moon. The
   *     Day Out of Time stands as an unnumbered dot at the
   *     Year Gate seam. Small pulses travel the loops in the
   *     field's own direction, slowly; under a still or
   *     reduced-motion reading they do not ride.
   *
   *   - ONE PLANET, ONE DRAWING. The renderer already draws
   *     the planets on a shared ecliptic rail. While the view
   *     stands, that layer is stood down through the
   *     renderer's own setLayerStates (the page UI's own
   *     road), and restored to the keeper's standing value on
   *     exit, so no planet is ever drawn twice.
   *
   *   - THE VISIBILITY BUDGET (Aaron, Dec 2, 2026, 11:36
   *     PST: "You have to think about how everything will be
   *     visible"). The view carries the Sphere, the field,
   *     the bands, the Moon ring and the same-day line at
   *     phone size, so strength is rationed, brightest
   *     first: the Hearth (the renderer's own, untouched by
   *     this layer); then the touched day and its gold line
   *     (the same-day loop at full strength, its echo dots
   *     near it); then the carriers at presence strength
   *     (planet loops and dots, the Moon ring's lit ticks,
   *     the axis column); the ambient field quietest of all,
   *     and the flow pulses small and soft. Nothing stands
   *     at full strength except the day the keeper is
   *     standing in, and nothing competes with the Hearth.
   *     The phone screenshot is the proof: if a viewer
   *     cannot say what they are looking at without the
   *     caption, the state fails.
   *
   *   - THE SPARK'S TINT. When the keeper's own record stands
   *     on the page, the field is tinted from their Spark's
   *     seed-born palette, read through the same public road
   *     the Hearth reads (SparkWholeRecord.readStored +
   *     parse, then SparkCompanion.generate(seed).palette),
   *     read-only, inside a try/catch. When no record stands,
   *     the field keeps its quiet slate and gold and nothing
   *     claims a tint. This layer writes NOTHING anywhere: no
   *     storage write, no record write, no selection write.
   *     Picks belong to the Sphere's own interaction now; the
   *     layer only reads the canonical cursor to know what
   *     the keeper is standing in.
   *
   * Time comes only from the canonical pipeline
   * (SOFTemporalCursor -> PatternCalendar -> Canonical Living
   * State -> LivingProjectionBus -> surfaces): the selected
   * day is read through SOFTemporalCursor.getDate and every
   * Pattern position resolved through
   * SOFTemporalCursor.resolvePosition. The layer carries no
   * calendar arithmetic of its own beyond reading a resolved
   * position's own fields. Interactions stay the Sphere's
   * own: drag turns, pinch travels, tap opens the day. The
   * zoom ruling stands untouched.
   *
   * The quiet sound toggle is the prototype's flourish,
   * carried because it carried working: off by default; while
   * the view stands with sound on, a change of the selected
   * day sounds one soft tone at the new Moon's frequency from
   * the calendar data. Plain WebAudio, no files. (The first
   * build's travel hum does not carry: a view has no travel.)
   *
   * THE FIX ROUND (Dec 2, 2026, 12:38 PST). Aaron opened
   * the rework's preview on his phone, tapped Orrery, and
   * sent the screenshot back: the framing card filled the
   * screen above a stack of button rows and the Sphere
   * itself was nowhere on it. His words: "This is all I
   * can do and can't see what else is going on. Why can't
   * the trust [the torus] always be visible? Can we make
   * this make more sense and also fix this mobile view?
   * You see there are buttons I can't even see. Make this
   * all make sense. Work on the geometry more." Three
   * changes, all his:
   *
   *   1. THE FIELD ALWAYS STANDS. The sphere-torus field
   *      joins the standard view at presence strength (the
   *      Visibility Doctrine's presence rung, PRESENCE of
   *      its full strength), so the Sphere always stands
   *      inside its field. This supersedes the rework's
   *      mode-off purity where the header above says the
   *      field group is removed when the view leaves: on
   *      Aaron's word the group now stands in both states.
   *      What still restores whole on exit is everything
   *      the keeper owns: the camera state, the planetary
   *      rail, the strengths. In the standard view the
   *      carriers rest: the planet bands and dots stand
   *      down (the renderer's own rail draws the planets
   *      there, one planet, one drawing), the echo loops
   *      and the Moon ring rest (they are the view's to
   *      summon), and what stands is the field itself: the
   *      axis, the ambient loops, the flow, and the touched
   *      day's gold loop at presence, so today stays tied
   *      to the field it stands in.
   *   2. THE EXPLANATION IS A LINE. The framing card is
   *      cut to two plain sentences seated with the toggle
   *      in the mode group, under the stage, never covering
   *      the instrument. Anything longer is the Spark's to
   *      say when asked.
   *   3. THE PHONE VIEW IS SPHERE-FIRST. With the card gone
   *      from above the stage, the stage stands first and
   *      dominant on a phone, and the sheet compacts the
   *      stage dock's dress at phone width so every control
   *      lands on the first screen under the stage.
   *
   * The camera is untouched by this round: the standard
   * view keeps its own eye, and the field, drawn at the
   * field's own reaches, pours past the frame's edges the
   * way field lines in Aaron's reference drawings do.
   */

  const VERSION = "orrery-mode/2.1.0-field-always-stands-2026-12-02";

  /* ── The field's measures (world units of the scene) ── */
  const ENVELOPE = 1.80;         // the field envelope's pole reach; every loop is confined inside it
  const TWIST = 0.38;            // radians of vortex twist at the poles; zero at the equator
  const DAY_LOOP_REACH = 1.75;   // the same-day loop, the outermost hero loop
  const PATTERN_RING_FALLBACK = 0.70;
  const BANDS = Object.freeze([
    Object.freeze({ id: "mercury", name: "Mercury", period: 88, reach: 1.24, color: 0xd8c3a5 }),
    Object.freeze({ id: "venus", name: "Venus", period: 225, reach: 1.40, color: 0xe8cf8f }),
    Object.freeze({ id: "earth", name: "Earth", period: 365.25, reach: 1.56, color: 0x8fc7e8 }),
    Object.freeze({ id: "mars", name: "Mars", period: 687, reach: 1.72, color: 0xe89a7a })
  ]);
  const AMBIENT_REACHES = Object.freeze([0.62, 0.88, 1.12, 1.34, 1.55, 1.74]);
  const AMBIENT_PLANES = 10;
  const ECHO_OFFS = Object.freeze([-1, 1, 5, 10]);
  const ECHO_THETA = Object.freeze([0.30, 0.45, 0.62, 0.79]); // fractions of PI down the outside arc
  const GOLDEN_ANGLE = (137.5 * Math.PI) / 180; // the golden angle, Aaron's stated figure: 137.5 degrees
  const GOLD = 0xf4c95d;
  const FIELD_BASE = 0x8fb4d9;
  const DAYMS = 86400000;
  const PULSE_PERIOD_MS = 26000;
  /* The Visibility Doctrine's presence rung: in the standard
   * view the field stands at this fraction of its Orrery
   * strength, present and quiet, never competing with the
   * Hearth or the day. */
  const PRESENCE = 0.35;

  /* ── Pure geometry (pinned by tests) ──────────────────── */

  // The one angle convention of the instrument (the
  // renderer's angleToXZ, the Layered Years' pointAtAngle):
  // angle 0 stands at the far side, growing clockwise seen
  // from above.
  function pointAtAngle(angleRad, radius, y) {
    return { x: Math.sin(angleRad) * radius, y: y || 0, z: -Math.cos(angleRad) * radius };
  }

  function angleForDay(day) {
    return ((Number(day) - 0.5) / 364) * Math.PI * 2;
  }

  function patternAngleRadians(day) {
    const d = Math.max(1, Math.min(364, Number(day) || 1));
    return angleForDay(d);
  }

  // One point of a sphere-torus streamline. theta: 0 at the
  // top pole, PI at the bottom pole, along the outside arc.
  // The arc's radius is reach * sin(theta) and its height is
  // ENVELOPE * cos(theta), so the point never leaves the
  // envelope sphere when reach <= ENVELOPE. The twist turns
  // the meridian plane by up to TWIST radians at the poles
  // and not at all at the equator, so a planet standing at
  // the equator stands at its true longitude.
  function loopPoint(reach, theta, azimuth) {
    const r = reach * Math.sin(theta);
    const y = ENVELOPE * Math.cos(theta);
    const c = Math.cos(theta);
    const az = azimuth + TWIST * c * c;
    return { x: r * Math.sin(az), y, z: -r * Math.cos(az) };
  }

  function loopArcPoints(reach, azimuth, samples) {
    const n = Math.max(8, samples || 40);
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(loopPoint(reach, (i / n) * Math.PI, azimuth));
    return pts;
  }

  /* The pole fade (graphics pass, Dec 2, 2026): every loop
   * in the field converges on the axis at its poles, and
   * sixty lines arriving at one point read as a knot, not
   * a field, at phone size. So each loop's colour fades
   * toward the poles and stands full at the equator, where
   * the rings and spokes the keeper reads actually form.
   * The profile depends only on the point's index along
   * the arc (its theta), never on the loop's placement, so
   * it is written once per geometry and the placements
   * stay pure position writes. Greyscale, so the material
   * colour (and the Spark tint that rides it) still rules
   * the hue. */
  function fadeAt(i, n) {
    const s = Math.sin((i / Math.max(1, n)) * Math.PI);
    return 0.22 + 0.78 * Math.pow(Math.max(0, s), 0.75);
  }

  function fadeProfile(count) {
    const out = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const f = fadeAt(i, count - 1);
      out[i * 3] = f; out[i * 3 + 1] = f; out[i * 3 + 2] = f;
    }
    return out;
  }

  // The whole streamline a pulse rides: born at the Hearth,
  // up the axis, out the top pole, around the outside, in at
  // the bottom pole, and back up the axis to the Hearth.
  function streamlinePoints(reach, azimuth) {
    const pts = [{ x: 0, y: 0, z: 0 }, { x: 0, y: ENVELOPE * 0.55, z: 0 }];
    const arc = loopArcPoints(reach, azimuth, 36);
    for (const p of arc) pts.push(p);
    pts.push({ x: 0, y: -ENVELOPE * 0.55, z: 0 }, { x: 0, y: 0, z: 0 });
    return pts;
  }

  function samplePath(pts, s) {
    if (!pts || !pts.length) return { x: 0, y: -999, z: 0 };
    const f = Math.max(0, Math.min(1, s)) * (pts.length - 1);
    const i = Math.floor(f);
    const j = Math.min(pts.length - 1, i + 1);
    const t = f - i;
    return {
      x: pts[i].x + (pts[j].x - pts[i].x) * t,
      y: pts[i].y + (pts[j].y - pts[i].y) * t,
      z: pts[i].z + (pts[j].z - pts[i].z) * t
    };
  }

  function bandFor(id) {
    for (const band of BANDS) if (band.id === id) return band;
    return null;
  }

  // The placement law of the torus (Aaron's unified-geometry
  // ruling, Dec 2, 2026, 11:25 PST): wherever echo days or
  // years are placed on the field, including where the
  // same-day line lands, they are placed at the golden angle
  // (137.5 degrees) along the flow, so no year ever sits
  // directly behind another. The selected day's own loop
  // stands at the day's true azimuth (step 0); echo year k
  // stands k golden angles along the flow from it.
  function echoAzimuth(dayAzimuth, step) {
    return dayAzimuth + step * GOLDEN_ANGLE;
  }

  /* ── The canonical road (read-only) ───────────────────── */

  function cursor() { return root.SOFTemporalCursor || null; }

  function resolvePosition(date, options) {
    const c = cursor();
    if (!c || typeof c.resolvePosition !== "function" || !date) return null;
    try { return c.resolvePosition(date, options || {}); } catch (e) { return null; }
  }

  function moonData(moon) {
    const data = root.PatternCalendarData;
    if (!data || !data.moons) return null;
    return data.moons[moon - 1] || null;
  }

  function moonFreq(moon) {
    const m = moonData(moon);
    if (!m || !m.freq) return 0;
    const n = parseFloat(String(m.freq));
    return isFinite(n) ? n : 0;
  }

  // The selected day, read from the pipeline and nothing
  // else. dayOfPatternYear is null on the intercalary days;
  // moon and moonDay are the resolved position's own fields
  // when it carries them, else read off the counted day by
  // the geometry module's own address arithmetic.
  function selectedInfo() {
    const c = cursor();
    if (!c || typeof c.getDate !== "function") return null;
    const date = c.getDate();
    if (!date) return null;
    const pos = resolvePosition(date);
    if (!pos) return null;
    const pd = Number(pos.dayOfPatternYear) || null;
    let moon = Number(pos.moon) || null;
    let moonDay = Number(pos.moonDay || pos.dayOfMoon) || null;
    if (pd && (!moon || !moonDay)) {
      moon = Math.floor((pd - 1) / 28) + 1;
      moonDay = ((pd - 1) % 28) + 1;
    }
    return {
      civilDate: date,
      patternYear: Number(pos.patternYear) || null,
      dayOfPatternYear: pd,
      isDayOutOfTime: !!pos.isDayOutOfTime,
      isDeepTimeDay: !!pos.isDeepTimeDay,
      moon,
      moonDay
    };
  }

  // Planet longitudes for a civil date. Mercury, Venus and
  // Mars come from the protected positions layer, called,
  // never edited. Earth has no geocentric longitude there,
  // so its band keeps the prototype's period motion.
  function earthLongitude(date) {
    const t = (date.getTime() - Date.UTC(2026, 0, 1, 12)) / DAYMS;
    return ((t / 365.25) * 360) % 360;
  }

  function planetsFor(date) {
    const out = {};
    if (!date) return out;
    try {
      const calc = root.LivingTimePlanetaryPositions && root.LivingTimePlanetaryPositions.calculate;
      if (typeof calc === "function") {
        const placements = calc(date) || [];
        for (const p of placements) {
          if (p && p.id && isFinite(Number(p.longitude))) {
            out[p.id] = ((Number(p.longitude) % 360) + 360) % 360;
          }
        }
      }
    } catch (e) { /* the bands stand empty rather than wrong */ }
    out.earth = ((earthLongitude(date) % 360) + 360) % 360;
    return out;
  }

  function patternRingRadius() {
    try {
      const r = Number(root.LivingTimeSphereM && root.LivingTimeSphereM.SIZES && root.LivingTimeSphereM.SIZES.patternRing);
      return isFinite(r) && r > 0 ? r : PATTERN_RING_FALLBACK;
    } catch (e) { return PATTERN_RING_FALLBACK; }
  }

  /* ── The Spark's tint (read-only, presence-gated) ─────── */

  // The keeper's Spark colours, through the same public road
  // the Hearth reads. Returns { body, glow, accent } CSS hsl
  // strings, or null when no record stands. Never writes.
  function sparkPalette() {
    try {
      const whole = root.SparkWholeRecord;
      const core = root.SparkCompanion;
      if (!whole || !core) return null;
      if (typeof whole.readStored !== "function" || typeof whole.parse !== "function") return null;
      if (typeof core.generate !== "function") return null;
      let store = null;
      try { store = root.localStorage || null; } catch (e) { store = null; }
      if (!store) return null;
      const text = whole.readStored(store);
      if (!text) return null;
      const record = whole.parse(text, core);
      const seed = record && record.seed;
      if (!seed) return null;
      const spec = core.generate(seed);
      if (!spec || !spec.palette) return null;
      return spec.palette;
    } catch (e) { return null; }
  }

  /* ── State ────────────────────────────────────────────── */

  const state = {
    on: false,
    sound: false,
    ctx: null,
    parts: null,
    sceneHost: null,
    key: "",
    targets: [],
    pulsePaths: [],
    dynPaths: [],
    railSaved: null,
    tint: null,
    tintText: null,
    tintKey: "plain",
    frame: 0,
    els: {},
    built: false,
    lastToneDay: ""
  };

  function stillMode(context) {
    if (context && context.reducedMotion === true) return true;
    if (context && context.motionMode === "still") return true;
    try {
      return typeof root.matchMedia === "function"
        && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch (e) { return false; }
  }

  function requestRender() {
    try { root.LivingTimeSphereAnimation && root.LivingTimeSphereAnimation.markDirty && root.LivingTimeSphereAnimation.markDirty(); } catch (e) {}
    try { state.ctx && state.ctx.requestRender && state.ctx.requestRender(); } catch (e) {}
  }

  /* ── Entering and leaving the view ────────────────────── */

  function extensionMounted() {
    try {
      const host = root.LivingTimeSphereExtensionHost;
      return !!(host && typeof host.isMounted === "function" && host.isMounted("orrery-mode"));
    } catch (e) { return false; }
  }

  function adoptOn(callCamera) {
    if (state.on) return true;
    if (!extensionMounted()) return false;
    if (callCamera) {
      const cam = root.LivingTimeSphereCamera;
      if (!cam || typeof cam.enterOrrery !== "function") return false;
      let entered = false;
      try { entered = cam.enterOrrery(root.performance && root.performance.now ? root.performance.now() : Date.now(), true); } catch (e) { entered = false; }
      if (!entered && !cam.isOrreryActive()) return false;
    }
    state.on = true;
    refreshTint();
    railStandoff();
    state.key = "";
    syncUi();
    requestRender();
    return true;
  }

  function adoptOff(callCamera) {
    if (!state.on) return;
    if (callCamera) {
      const cam = root.LivingTimeSphereCamera;
      try { cam && cam.exitOrrery && cam.exitOrrery(root.performance && root.performance.now ? root.performance.now() : Date.now()); } catch (e) {}
    }
    state.on = false;
    railRestore();
    state.key = "";
    syncUi();
    requestRender();
  }

  // The camera is the authority for the view (a deliberate
  // setMode or a centre entry ends it from inside the
  // camera); the layer follows what the camera holds.
  function syncFromCamera() {
    const cam = root.LivingTimeSphereCamera;
    if (!cam || typeof cam.isOrreryActive !== "function") return;
    const active = !!cam.isOrreryActive();
    if (active === state.on) return;
    if (active) adoptOn(false);
    else adoptOff(false);
  }

  /* The renderer's shared planetary rail stands down while
   * the view stands, through the renderer's own
   * setLayerStates: the road the page UI itself walks:
   * and is restored to the keeper's standing value on exit. */
  function railStandoff() {
    const r = root.LivingTimeSphereRenderer3d;
    if (!r || typeof r.setLayerStates !== "function") return;
    if (state.railSaved === null) {
      const layers = state.ctx && state.ctx.visibleLayers;
      state.railSaved = !layers || layers.planets !== false;
    }
    try { r.setLayerStates({ planets: false }); } catch (e) {}
  }

  function railRestore() {
    if (state.railSaved === null) return;
    const v = state.railSaved;
    const r = root.LivingTimeSphereRenderer3d;
    if (r && typeof r.setLayerStates === "function") {
      try { r.setLayerStates({ planets: v }); } catch (e) {}
    }
    state.railSaved = null;
  }

  function resolveTint() {
    const palette = sparkPalette();
    if (!palette) { state.tint = null; state.tintKey = "plain"; return; }
    state.tint = palette;
    state.tintKey = "spark:" + String(palette.glow || palette.body || "");
  }

  /* The field now stands in the standard view too, so the
   * tint is kept current outside the view as well: the
   * stored record's text is re-read on a selection change
   * (reconcile's keyed branch), and the palette is only
   * re-derived when that text actually changed. Read-only,
   * the same road as resolveTint. */
  function storedRecordText() {
    try {
      const whole = root.SparkWholeRecord;
      if (!whole || typeof whole.readStored !== "function") return null;
      let store = null;
      try { store = root.localStorage || null; } catch (e) { store = null; }
      if (!store) return null;
      return whole.readStored(store);
    } catch (e) { return null; }
  }

  function refreshTint() {
    const text = storedRecordText();
    if (text === state.tintText) return;
    state.tintText = text;
    resolveTint();
  }

  /* ── Sound (the prototype's flourish, off by default) ── */

  let AC = null;
  function ensureAudio() {
    if (AC) return;
    try { AC = new (root.AudioContext || root.webkitAudioContext)(); } catch (e) { AC = null; }
  }
  function playTone(freq) {
    if (!state.sound || !freq) return;
    ensureAudio();
    if (!AC) return;
    try {
      if (AC.state === "suspended") AC.resume();
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, AC.currentTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 1.4);
      o.connect(g); g.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + 1.5);
    } catch (e) { /* sound is a flourish, never a failure */ }
  }

  function onCursorChange() {
    if (!state.on) return;
    state.key = "";
    requestRender();
    if (!state.sound) return;
    const info = selectedInfo();
    if (!info) return;
    const dayKey = info.patternYear + ":" + (info.isDeepTimeDay ? "deep" : info.isDayOutOfTime ? "doot" : info.dayOfPatternYear);
    if (dayKey === state.lastToneDay) return;
    state.lastToneDay = dayKey;
    if (info.isDayOutOfTime || info.isDeepTimeDay) playTone(196);
    else if (info.moon) playTone(moonFreq(info.moon));
  }

  /* ── The field, built in the Sphere's own scene ───────── */

  /* A dynamic loop's geometry: the position buffer the
   * placements rewrite, plus the pole fade written once. */
  function loopGeometry(THREE) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(49 * 3), 3));
    geo.setAttribute("color", new THREE.BufferAttribute(fadeProfile(49), 3));
    return geo;
  }

  function lineSegmentsFrom(THREE, pointPairs, material, pairFades) {
    const positions = [];
    const colors = pairFades ? [] : null;
    for (let k = 0; k < pointPairs.length; k++) {
      const pair = pointPairs[k];
      positions.push(pair[0].x, pair[0].y, pair[0].z, pair[1].x, pair[1].y, pair[1].z);
      if (colors) {
        const f = pairFades[k];
        colors.push(f[0], f[0], f[0], f[1], f[1], f[1]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    if (colors) geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    return new THREE.LineSegments(geo, material);
  }

  function lineFrom(THREE, pts, material) {
    const positions = [];
    for (const p of pts) positions.push(p.x, p.y, p.z);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    return new THREE.Line(geo, material);
  }

  function setLinePoints(line, pts) {
    const attr = line.geometry.getAttribute("position");
    const arr = attr.array;
    for (let i = 0; i < pts.length; i++) {
      arr[i * 3] = pts[i].x; arr[i * 3 + 1] = pts[i].y; arr[i * 3 + 2] = pts[i].z;
    }
    attr.needsUpdate = true;
    line.geometry.setDrawRange(0, pts.length);
  }

  function fieldColor(THREE) {
    const base = new THREE.Color(FIELD_BASE);
    if (state.tint && state.tint.glow) {
      try {
        const tint = new THREE.Color(String(state.tint.glow));
        base.lerp(tint, 0.5);
      } catch (e) { /* the plain field stands */ }
    }
    return base;
  }

  function ensureGroup(context) {
    const THREE = context && context.THREE;
    const scene = context && context.scene;
    if (!THREE || !scene) return false;
    if (state.parts && state.sceneHost === scene) return true;
    teardownGroup();

    const group = new THREE.Group();
    group.name = "orrery-torus-field";
    group.renderOrder = -5;
    /* The field stands in both states (fix round): reconcile
     * governs the group's visibility from the selection, and
     * applyStrengths sets the rung, full in the view,
     * presence in the standard view. */
    group.visible = true;
    group.userData = { version: VERSION, semanticRole: "orrery-torus-field" };

    const parts = { group, planetLoops: {}, planetDots: {}, echoDots: [], echoLoops: [] };

    /* The axis column: two nested cylinders on the Sphere's
     * axis, pole to pole, through the Hearth at the centre. */
    const axisMat = new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.7, depthWrite: false });
    const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, ENVELOPE * 2, 8, 1, true), axisMat);
    axis.name = "orrery-axis-column";
    group.add(axis);
    const axisGlowMat = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.10, depthWrite: false });
    const axisGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, ENVELOPE * 2, 12, 1, true), axisGlowMat);
    axisGlow.name = "orrery-axis-glow";
    group.add(axisGlow);
    parts.axisMat = axisMat;

    /* The ambient sphere-torus: streamlines at six reaches
     * across ten meridian planes, one LineSegments for the
     * whole quiet field. */
    const pairs = [];
    const pairFades = [];
    const pulsePaths = [];
    for (const reach of AMBIENT_REACHES) {
      for (let p = 0; p < AMBIENT_PLANES; p++) {
        const az = (p / AMBIENT_PLANES) * Math.PI * 2;
        const arc = loopArcPoints(reach, az, 40);
        for (let i = 0; i < arc.length - 1; i++) {
          pairs.push([arc[i], arc[i + 1]]);
          pairFades.push([fadeAt(i, 40), fadeAt(i + 1, 40)]);
        }
        pulsePaths.push(streamlinePoints(reach, az));
      }
    }
    const ambientMat = new THREE.LineBasicMaterial({ color: FIELD_BASE, transparent: true, opacity: 0.20, depthWrite: false, vertexColors: true });
    const ambient = lineSegmentsFrom(THREE, pairs, ambientMat, pairFades);
    ambient.name = "orrery-field-loops";
    group.add(ambient);
    parts.ambientMat = ambientMat;
    state.pulsePaths = pulsePaths;

    /* The planet bands: one stronger loop and one dot per
     * planet, placed at rebuild from the day's longitudes. */
    for (const band of BANDS) {
      const mat = new THREE.LineBasicMaterial({ color: band.color, transparent: true, opacity: 0.45, depthWrite: false, vertexColors: true });
      const loop = new THREE.Line(loopGeometry(THREE), mat);
      loop.name = "orrery-band-" + band.id;
      loop.frustumCulled = false;
      group.add(loop);
      parts.planetLoops[band.id] = loop;

      const dotGroup = new THREE.Group();
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.028, 12, 12),
        new THREE.MeshBasicMaterial({ color: band.color, transparent: true, opacity: 0.92, depthWrite: false })
      );
      dot.name = "orrery-planet-" + band.id;
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.045, 0.0025, 6, 24),
        new THREE.MeshBasicMaterial({ color: band.color, transparent: true, opacity: 0.40, depthWrite: false })
      );
      halo.rotation.x = Math.PI / 2;
      dotGroup.add(dot); dotGroup.add(halo);
      group.add(dotGroup);
      parts.planetDots[band.id] = dotGroup;
    }

    /* The same-day loop, and one faint loop and dot per echo
     * year, placed at the golden angle along the flow. */
    const dayMat = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 1.0, depthWrite: false, vertexColors: true });
    const dayLoop = new THREE.Line(loopGeometry(THREE), dayMat);
    dayLoop.name = "orrery-same-day-loop";
    dayLoop.frustumCulled = false;
    group.add(dayLoop);
    parts.dayLoop = dayLoop;
    for (let i = 0; i < ECHO_OFFS.length; i++) {
      /* The echo marker wears the same halo as a planet
       * marker, so a gold year reads as a marker at a
       * glance, not as one more line crossing (graphics
       * pass, Dec 2, 2026). Dot and halo ride one group;
       * the reconcile places and hides the group as one. */
      const marker = new THREE.Group();
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 10, 10),
        new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.98, depthWrite: false })
      );
      dot.name = "orrery-echo-" + ECHO_OFFS[i];
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.034, 0.0045, 6, 24),
        new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.45, depthWrite: false })
      );
      halo.rotation.x = Math.PI / 2;
      marker.add(dot); marker.add(halo);
      group.add(marker);
      parts.echoDots.push(marker);
      const echoLoop = new THREE.Line(loopGeometry(THREE), new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.22, depthWrite: false, vertexColors: true }));
      echoLoop.name = "orrery-echo-loop-" + ECHO_OFFS[i];
      echoLoop.frustumCulled = false;
      group.add(echoLoop);
      parts.echoLoops.push(echoLoop);
    }

    /* The Moon ring on the instrument's face: a faint circle
     * and 28 ticks around the hub; the lit ticks and the day
     * dot are rebuilt with the selection. */
    const moonGroup = new THREE.Group();
    moonGroup.name = "orrery-moon-ring";
    const circlePts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      circlePts.push({ x: Math.sin(a) * 0.46, y: 0.014, z: -Math.cos(a) * 0.46 });
    }
    const circle = lineFrom(THREE, circlePts, new THREE.LineBasicMaterial({ color: FIELD_BASE, transparent: true, opacity: 0.32, depthWrite: false }));
    moonGroup.add(circle);
    const tickPairs = [];
    for (let d = 1; d <= 28; d++) {
      const a = ((d - 0.5) / 28) * Math.PI * 2;
      tickPairs.push([
        { x: Math.sin(a) * 0.432, y: 0.014, z: -Math.cos(a) * 0.432 },
        { x: Math.sin(a) * 0.488, y: 0.014, z: -Math.cos(a) * 0.488 }
      ]);
    }
    moonGroup.add(lineSegmentsFrom(THREE, tickPairs, new THREE.LineBasicMaterial({ color: FIELD_BASE, transparent: true, opacity: 0.35, depthWrite: false })));
    const litGeo = new THREE.BufferGeometry();
    litGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(28 * 2 * 3), 3));
    const litTicks = new THREE.LineSegments(litGeo, new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9, depthWrite: false }));
    litTicks.frustumCulled = false;
    moonGroup.add(litTicks);
    parts.moonLit = litTicks;
    const moonDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 10, 10),
      new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.98, depthWrite: false })
    );
    moonDot.name = "orrery-moon-dot";
    moonGroup.add(moonDot);
    parts.moonDot = moonDot;
    parts.moonGroup = moonGroup;
    group.add(moonGroup);

    /* The Day Out of Time: an unnumbered dot at the Year
     * Gate seam of the Pattern ring itself. */
    const doot = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xd9c9a8, transparent: true, opacity: 0.9, depthWrite: false })
    );
    const dootPos = pointAtAngle(angleForDay(365), patternRingRadius(), 0.012);
    doot.position.set(dootPos.x, dootPos.y, dootPos.z);
    doot.name = "orrery-day-out-of-time";
    parts.doot = doot;
    group.add(doot);

    /* The flow pulses: one Points cloud for the whole field,
     * one point per streamline, parked below the scene until
     * its path stands. */
    const pulseCount = AMBIENT_REACHES.length * AMBIENT_PLANES + BANDS.length + 1;
    const pulseGeo = new THREE.BufferGeometry();
    const pulseArr = new Float32Array(pulseCount * 3);
    for (let i = 0; i < pulseCount; i++) { pulseArr[i * 3 + 1] = -999; }
    pulseGeo.setAttribute("position", new THREE.Float32BufferAttribute(pulseArr, 3));
    const pulses = new THREE.Points(pulseGeo, new THREE.PointsMaterial({
      color: 0xffe9b0, size: 0.03, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false
    }));
    pulses.name = "orrery-flow-pulses";
    pulses.frustumCulled = false;
    group.add(pulses);
    parts.pulses = pulses;

    /* The strength registry: every material in the field,
     * with the full (Orrery view) opacity it was built at.
     * applyStrengths walks this list and nothing else, so
     * the visibility ladder the budget pins at build time is
     * the ladder both states are scaled from. */
    const strengths = [];
    const seenMats = new Set();
    group.traverse(function (obj) {
      if (obj.material && typeof obj.material.opacity === "number" && !seenMats.has(obj.material)) {
        seenMats.add(obj.material);
        strengths.push({ mat: obj.material, full: obj.material.opacity });
      }
    });
    parts.strengths = strengths;

    scene.add(group);
    state.parts = parts;
    state.sceneHost = scene;
    state.key = "";
    refreshTint();
    applyTintToMaterials();
    return true;
  }

  /* The rung the field stands at: full strength in the
   * Orrery view, PRESENCE in the standard view. One walk of
   * the registry, called whenever the view state or the
   * selection changes the key. */
  function applyStrengths() {
    const parts = state.parts;
    if (!parts || !parts.strengths) return;
    const f = state.on ? 1 : PRESENCE;
    for (const s of parts.strengths) s.mat.opacity = s.full * f;
  }

  function applyTintToMaterials() {
    const parts = state.parts;
    const THREE = state.ctx && state.ctx.THREE;
    if (!parts || !THREE) return;
    parts.ambientMat.color.copy(fieldColor(THREE));
    if (state.tint && state.tint.body) {
      try { parts.axisMat.color.set(String(state.tint.body)).lerp(new THREE.Color(0xffe9b0), 0.45); } catch (e) {}
    } else {
      parts.axisMat.color.set(0xffe9b0);
    }
  }

  function teardownGroup() {
    const parts = state.parts;
    if (!parts) return;
    try {
      if (parts.group.parent) parts.group.parent.remove(parts.group);
      parts.group.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    } catch (e) {}
    state.parts = null;
    state.sceneHost = null;
    state.key = "";
    state.targets = [];
    state.dynPaths = [];
  }

  /* Rebuild what the selection moves: the planet loops and
   * dots, the same-day loop and its echoes, the Moon ring's
   * lit ticks, the label targets, and the dynamic pulse
   * paths. Keyed on the selection so a standing frame costs
   * one string comparison. The field stands in both states
   * (fix round): the keyed branch sets the strength rung,
   * positions the same-day loop for either state, and then
   * either rests the carriers (standard view) or raises
   * them (the Orrery view). */
  function reconcile() {
    const parts = state.parts;
    if (!parts) return;
    const info = selectedInfo();
    if (!info || !info.patternYear) { parts.group.visible = false; return; }
    const key = [
      state.on ? "on" : "off",
      info.patternYear,
      info.isDeepTimeDay ? "deep" : info.isDayOutOfTime ? "doot" : info.dayOfPatternYear,
      info.civilDate ? info.civilDate.toISOString().slice(0, 10) : "",
      state.tintKey
    ].join("|");
    if (key === state.key) { parts.group.visible = true; return; }
    state.key = key;
    parts.group.visible = true;
    refreshTint();
    applyTintToMaterials();
    applyStrengths();

    /* The same-day line: the selected day's meridian loop,
     * positioned for both states. In the view it stands at
     * full strength, the field's hero; in the standard view
     * at presence, the touched day's tie to the field the
     * Sphere now always stands inside. On an intercalary
     * day the loop stands at the seam, at the Day Out of
     * Time's own angle. */
    const dayAz = info.dayOfPatternYear ? patternAngleRadians(info.dayOfPatternYear) : angleForDay(365);
    setLinePoints(parts.dayLoop, loopArcPoints(DAY_LOOP_REACH, dayAz, 48));
    parts.dayLoop.visible = true;
    const dynPaths = [streamlinePoints(DAY_LOOP_REACH, dayAz)];

    if (!state.on) {
      /* The standard view: the field itself stands, the
       * carriers rest. The planet bands and dots stand
       * down because the renderer's own rail draws the
       * planets here (one planet, one drawing); the echo
       * loops and dots and the Moon ring are the view's to
       * summon; the Day Out of Time dot rests with them,
       * the instrument marking the seam in its own way. */
      for (const band of BANDS) {
        parts.planetLoops[band.id].visible = false;
        parts.planetDots[band.id].visible = false;
      }
      for (const dot of parts.echoDots) dot.visible = false;
      for (const echoLoop of parts.echoLoops) echoLoop.visible = false;
      if (parts.moonGroup) parts.moonGroup.visible = false;
      if (parts.doot) parts.doot.visible = false;
      state.targets = [];
      state.dynPaths = dynPaths;
      return;
    }
    if (parts.moonGroup) parts.moonGroup.visible = true;
    if (parts.doot) parts.doot.visible = true;

    const longitudes = planetsFor(info.civilDate);
    const targets = [];

    for (const band of BANDS) {
      const lon = longitudes[band.id];
      const loop = parts.planetLoops[band.id];
      const dotGroup = parts.planetDots[band.id];
      if (lon == null || !isFinite(lon)) { loop.visible = false; dotGroup.visible = false; continue; }
      const az = (lon * Math.PI) / 180;
      setLinePoints(loop, loopArcPoints(band.reach, az, 48));
      loop.visible = true;
      const at = loopPoint(band.reach, Math.PI / 2, az);
      dotGroup.position.set(at.x, at.y, at.z);
      dotGroup.visible = true;
      dynPaths.push(streamlinePoints(band.reach, az));
      targets.push({
        id: "orrery-planet-" + band.id,
        label: band.name,
        detail: Math.round(band.period) + " days",
        kind: "orrery-planet",
        worldX: at.x, worldY: at.y + 0.06, worldZ: at.z,
        priority: 92, showDistance: 9.5, resetDistance: 10.5,
        pinned: false, selected: false
      });
    }

    /* The same-day line's echoes (its loop already stands,
     * positioned above for both states): the same Pattern
     * day in other years, on faint loops of their own, each
     * turned one golden angle along the flow from the year
     * before it, so no year sits directly behind another.
     * On an intercalary day there are no echoes: the day
     * outside the count has no counted echoes to stand. */
    const echoes = [];
    if (info.dayOfPatternYear) {
      for (let i = 0; i < ECHO_OFFS.length; i++) {
        const az = echoAzimuth(dayAz, i + 1);
        const at = loopPoint(DAY_LOOP_REACH, ECHO_THETA[i] * Math.PI, az);
        const dot = parts.echoDots[i];
        dot.position.set(at.x, at.y, at.z);
        dot.visible = true;
        const echoLoop = parts.echoLoops[i];
        setLinePoints(echoLoop, loopArcPoints(DAY_LOOP_REACH, az, 48));
        echoLoop.visible = true;
        echoes.push({ off: ECHO_OFFS[i], year: 2025 + info.patternYear + ECHO_OFFS[i], at });
      }
    } else {
      for (const dot of parts.echoDots) dot.visible = false;
      for (const echoLoop of parts.echoLoops) echoLoop.visible = false;
    }
    for (const e of echoes) {
      targets.push({
        id: "orrery-echo-" + e.year,
        label: String(e.year),
        detail: "the same Pattern day",
        kind: "orrery-echo",
        worldX: e.at.x, worldY: e.at.y + 0.05, worldZ: e.at.z,
        priority: 86, showDistance: 9.5, resetDistance: 10.5,
        pinned: false, selected: false
      });
    }

    /* The Moon ring's lit ticks: days 1..moonDay of the
     * shown Moon, at the angles those days hold on the year
     * ring itself, drawn small around the hub. */
    const moon = info.moon || 1;
    const moonDay = info.dayOfPatternYear ? (info.moonDay || 1) : 28;
    const litAttr = parts.moonLit.geometry.getAttribute("position");
    const litArr = litAttr.array;
    let w = 0;
    for (let d = 1; d <= moonDay && d <= 28; d++) {
      const a = patternAngleRadians((moon - 1) * 28 + d);
      litArr[w++] = Math.sin(a) * 0.432; litArr[w++] = 0.014; litArr[w++] = -Math.cos(a) * 0.432;
      litArr[w++] = Math.sin(a) * 0.488; litArr[w++] = 0.014; litArr[w++] = -Math.cos(a) * 0.488;
    }
    parts.moonLit.geometry.setDrawRange(0, moonDay * 2);
    litAttr.needsUpdate = true;
    const dotA = patternAngleRadians((moon - 1) * 28 + moonDay);
    parts.moonDot.position.set(Math.sin(dotA) * 0.46, 0.014, -Math.cos(dotA) * 0.46);

    state.targets = targets;
    state.dynPaths = dynPaths;
  }

  function stepPulses(nowMs) {
    const parts = state.parts;
    if (!parts || !parts.pulses) return;
    const still = stillMode(state.ctx);
    parts.pulses.visible = !still;
    if (still) return;
    const paths = state.pulsePaths.concat(state.dynPaths);
    const attr = parts.pulses.geometry.getAttribute("position");
    const arr = attr.array;
    const t = (nowMs || 0) / PULSE_PERIOD_MS;
    for (let i = 0; i < arr.length / 3; i++) {
      const path = paths[i];
      if (!path) { arr[i * 3 + 1] = -999; continue; }
      const pt = samplePath(path, (t + i * 0.61803) % 1);
      arr[i * 3] = pt.x; arr[i * 3 + 1] = pt.y; arr[i * 3 + 2] = pt.z;
    }
    attr.needsUpdate = true;
  }

  /* ── The extension contract ───────────────────────────── */

  const extension = {
    id: "orrery-mode",
    metadata: {
      version: VERSION,
      purpose: "Orrery view of the one Living Sphere: a sphere-torus field drawn in the Sphere's own scene around the unchanged single-year instrument, standing at presence strength in the standard view and at full strength, carrying the planet cycle bands and the same-day line, while the camera stands in its Orrery view"
    },
    mount(context) {
      state.ctx = context;
      ensureGroup(context);
      reconcile();
      noteMounted();
    },
    update(context) {
      state.ctx = context;
      ensureGroup(context);
      reconcile();
      noteMounted();
    },
    render(context, nowMs) {
      state.ctx = context;
      if (!state.parts) ensureGroup(context);
      syncFromCamera();
      if (state.parts) {
        /* The field stands in both states (fix round):
         * reconcile governs the group's visibility, the
         * strength rung and what each state carries, and
         * the pulses ride whenever the field stands. */
        reconcile();
        if (state.parts.group.visible) stepPulses(nowMs);
        if (state.on) {
          /* If a full page re-render restored the shared
           * planetary rail under the standing view, stand it
           * down again: one planet, one drawing. The call is
           * a no-op when the layer already stands as asked. */
          state.frame++;
          if (state.railSaved !== null && state.frame % 30 === 0) railStandoff();
        }
      }
    },
    semanticTargets() {
      return state.on ? state.targets : [];
    },
    dispose() {
      teardownGroup();
    }
  };

  function register() {
    try {
      return root.LivingTimeSphereExtensionHost && root.LivingTimeSphereExtensionHost.register
        ? root.LivingTimeSphereExtensionHost.register(extension)
        : false;
    } catch (e) { return false; }
  }

  /* ── The page layer ───────────────────────────────────── */

  function syncUi() {
    const doc = root.document;
    if (!doc) return;
    doc.documentElement.classList.toggle("sphere-orrery-on", state.on);
    const toggle = state.els.toggle;
    if (toggle) {
      toggle.setAttribute("aria-pressed", state.on ? "true" : "false");
      toggle.classList.toggle("is-active", state.on);
    }
    const caption = state.els.caption;
    if (caption) caption.hidden = !state.on;
    const soundBtn = state.els.soundBtn;
    if (soundBtn) {
      soundBtn.hidden = !state.on;
      soundBtn.textContent = state.sound ? "Sound: on" : "Sound: off";
    }
  }

  function build() {
    if (state.built) return true;
    const doc = root.document;
    if (!doc) return false;
    const controls = doc.querySelector(".sphere-mode-controls");
    if (!controls) return false;

    /* The mode toggle: seated beside the core mode buttons
     * with its own class, never the core's class (the core
     * wiring claims every .sphere-mode-btn). */
    const toggle = doc.createElement("button");
    toggle.type = "button";
    toggle.id = "sphere-mode-orrery";
    toggle.className = "sphere-orrery-toggle";
    toggle.textContent = "Orrery";
    toggle.setAttribute("aria-pressed", "false");
    toggle.setAttribute("aria-controls", "sphere-orrery-caption");
    toggle.disabled = true;
    toggle.title = "The Orrery view needs the 3D Sphere standing";
    toggle.addEventListener("click", function () {
      if (state.on) adoptOff(true);
      else adoptOn(true);
    });
    controls.appendChild(toggle);

    /* The framing line (fix round): the card that filled
     * Aaron's phone screen is cut to two plain sentences,
     * seated with the toggle itself in the mode group, so
     * it stands under the stage wherever the shell seats
     * the group, and never covers the instrument. Shown
     * only while the view stands. Anything longer is the
     * Spark's to say when asked. The sound toggle stands
     * as its own quiet pill beside the Orrery toggle; the
     * card's Leave button is gone, leaving the view being
     * the Orrery toggle's own act. */
    const caption = doc.createElement("span");
    caption.id = "sphere-orrery-caption";
    caption.className = "sphere-orrery-line";
    caption.setAttribute("aria-label", "About the Orrery view");
    caption.hidden = true;
    caption.innerHTML =
      '<span class="sphere-orrery-line-text">The Sphere, seen from above inside its field: the year, the Moon, and the planets\' turnings around the same Hearth. ' +
      "A way of showing those cycles, not a claim about physical fields; the bands are cycles compared, not to scale.</span>";
    controls.appendChild(caption);

    const soundBtn = doc.createElement("button");
    soundBtn.type = "button";
    soundBtn.className = "sphere-orrery-btn sphere-orrery-soundbtn";
    soundBtn.setAttribute("data-orrery-sound", "");
    soundBtn.textContent = "Sound: off";
    soundBtn.hidden = true;
    controls.insertBefore(soundBtn, caption);
    soundBtn.addEventListener("click", function () {
      state.sound = !state.sound;
      if (state.sound) { ensureAudio(); state.lastToneDay = ""; onCursorChange(); }
      syncUi();
    });

    state.els = { toggle, caption, soundBtn };
    state.built = true;
    syncUi();

    /* The toggle stands only when the extension stands: the
     * view lives in the 3D scene, and under a fallback
     * renderer there is no scene to carry the field. A
     * bounded readiness poll, the armillary layer's own road. */
    let tries = 0;
    const ready = root.setInterval(function () {
      tries++;
      if (extensionMounted()) {
        toggle.disabled = false;
        toggle.title = "See the Sphere from above, inside its field";
        root.clearInterval(ready);
      } else if (tries > 120) {
        root.clearInterval(ready);
      }
    }, 500);
    return true;
  }

  /* The extension stands: enable the toggle directly from
   * the mount road, so the keeper is never left with a
   * standing view and a sleeping control. */
  function noteMounted() {
    const toggle = state.els.toggle;
    if (toggle && toggle.disabled) {
      toggle.disabled = false;
      toggle.title = "See the Sphere from above, inside its field";
    }
  }

  function boot() {
    if (build()) return;
    /* The rebuilt shell can land late on a slow device: the
     * controls bar stays unpainted until it arrives, and the
     * cursor itself arrives on an idle phase. A short-fused
     * retry would strand the mode with no toggle at all, so
     * the watch stands until the build lands, with a long
     * leak-guard cap rather than a working deadline. */
    let tries = 0;
    const timer = root.setInterval(function () {
      tries++;
      if (build() || tries > 600) root.clearInterval(timer);
    }, 1000);
    const observer = new root.MutationObserver(function () {
      if (build()) observer.disconnect();
    });
    observer.observe(root.documentElement, { childList: true, subtree: true });
    root.setTimeout(function () { observer.disconnect(); }, 600000);
  }

  /* Browser boot only; under Node the module exports its
   * pure geometry and nothing else runs. */
  if (typeof root.document !== "undefined" && root.document && typeof root.addEventListener === "function") {
    register();
    const c = cursor();
    if (c && typeof c.addChangeListener === "function") {
      try { c.addChangeListener(onCursorChange); } catch (e) {}
    }
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }

  return {
    VERSION,
    ENVELOPE,
    TWIST,
    PRESENCE,
    DAY_LOOP_REACH,
    BANDS,
    AMBIENT_REACHES,
    ECHO_OFFS,
    ECHO_THETA,
    GOLDEN_ANGLE,
    echoAzimuth,
    pointAtAngle,
    angleForDay,
    patternAngleRadians,
    loopPoint,
    loopArcPoints,
    streamlinePoints,
    samplePath,
    bandFor,
    planetsFor,
    extension,
    register,
    enterView() { return adoptOn(true); },
    leaveView() { adoptOff(true); },
    isOn() { return state.on; },
    diagnostics() {
      return {
        version: VERSION,
        on: state.on,
        sound: state.sound,
        mounted: extensionMounted(),
        field: !state.parts ? "none" : state.on ? "full" : "presence",
        tint: state.tintKey,
        targets: state.targets.length,
        key: state.key
      };
    }
  };
});
