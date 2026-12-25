"use strict";

/*
 * The Spark's tours (Aaron, Nov 26, 2026 — corrected in his
 * own words at 16:13, after the first build put a guide's
 * walk before the meeting; and again at 17:04, deeper):
 *
 *   "All that should be done without all the pop up windows
 *    though. I wanted the actual spark to just come up in a
 *    way and start with all that — or the spark moves around
 *    the screen in certain ways and brings you to things in
 *    a way where it can even scroll through the pages and
 *    show you different things if you wanted."
 *
 * So the tour is not a window. There is no card, no modal,
 * no button row. The tour is the keeper's own Spark, loose
 * on the page:
 *
 *   1. First page, first time: the visitor is offered to
 *      ADOPT a Spark — the meeting, which likewise stands
 *      unboxed now (see the presence). No tour stands
 *      before the meeting; this module runs nothing for a
 *      visitor who has no Spark.
 *   2. After adopting, the keeper's OWN Spark leaves its
 *      corner, comes up onto the page in its seed's gait,
 *      and OFFERS the tour — its words beside itself, its
 *      choices as tappable words travelling with it. A tap
 *      on the Spark, and it gives a QUICK tour: six short
 *      stops, each a thing the Spark does, done.
 *   3. Every room has the same free walk: the Spark travels
 *      across the screen to the thing it is showing, the
 *      page scrolls with it so the thing comes into view
 *      with the Spark beside it, and the Spark gestures —
 *      speaks, points, travels, delights, breathes, kindles,
 *      hums — a different animation at different stops,
 *      because the animation IS the demonstration. The
 *      Sphere stage's tour rides this overlay alone; no
 *      protected Sphere file is touched.
 *   4. The pacing is the keeper's, without buttons: tap the
 *      Spark to go on. The page stays live underneath the
 *      whole walk — no overlay, no dim, no cage. Scrolling
 *      away, tapping a link, or letting the Spark rest ends
 *      the walk, and the Spark glides home to its corner.
 *
 * And at 17:31, with his phone in his hand: "he should
 * come up from wherever the spark is on the page. Make
 * the reading better somehow." So the rise starts at the
 * Spark's measured seat — the walker's own button, the
 * stage figure, the ember — and its words carry a soft
 * pool of shadow that hugs them (the styles), while the
 * Spark itself settles, at every stop, on the calmest
 * ground nearby: the page's own words weighed, the
 * quietest stand taken.
 *
 * This module never creates or alters a Spark record; the
 * meeting is not its business. Its marks are its own: the
 * introductory's seen/offered flags, and one seen/rest mark
 * per page tour.
 *
 * And Nov 28, 2026: "the spark shouldn't introduce the page
 * everytime. Only first time." So a room's introduction —
 * the per-room offer above — is made on the keeper's first
 * visit to that room and marked offered the moment it is
 * shown; later visits the Spark is simply present, and the
 * walk stands one tap away — the Spark's own conversation,
 * where "Show me around" is the standing way back to it
 * (the launcher dock that once carried the Tour door is
 * gone — the makeover, Dec 12, 2026).
 *
 * And Nov 30, 2026 — the Spark's manners: the per-room offer
 * itself now stands only where a greeting belongs, the
 * Sphere room and Companions. Everywhere else the Spark does
 * not rise to offer at all; the walk stays one tap away in
 * its conversation, the keeper's own act.
 */
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const Core = window.SparkCompanion;
  if (!Core) return;

  const INTRO_KEY = "sof.spark.intro.v1";
  const TOURS_KEY = "sof.spark.tours.v1";
  const PAGE_REST_MS = 28 * 24 * 60 * 60 * 1000; // a "not now" rests a Moon
  const ROAM_REST_MS = 30000; // let the Spark rest, and the walk is over
  const OFFER_REST_MS = 20000; // an unanswered offer settles home on its own

  function pageKey() {
    const path = window.location.pathname.replace(/\/+$/, "");
    const last = path.split("/").pop() || "index.html";
    return last === "" ? "index.html" : last;
  }

  function scriptBase() {
    const el = document.querySelector('script[src*="spark-intro.js"]');
    if (el && el.src) return el.src.split("spark-intro.js")[0];
    return "assets/js/";
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function readRecord() {
    try {
      const raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      const record = JSON.parse(raw);
      return record && record.seed ? record : null;
    } catch {
      return null;
    }
  }

  /* ---- the introductory's own marks ---- */
  function introFlags() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(INTRO_KEY) || "null");
      if (!raw) return { keeper: false, offered: false };
      /* The first build's single mark ({ seen: true }) and its
       * guide/keeper split both read the same way here: the
       * keeper's walk was seen. Nobody already walked is ever
       * toured twice. */
      return { keeper: !!(raw.keeper || raw.seen), offered: !!raw.offered };
    } catch {
      return { keeper: false, offered: false };
    }
  }

  function writeIntroFlags(patch) {
    try {
      const flags = { ...introFlags(), ...patch, at: Date.now() };
      window.localStorage.setItem(INTRO_KEY, JSON.stringify(flags));
    } catch { /* the marks rest */ }
  }

  /* ---- one seen/rest mark per page tour ---- */
  function tourMarks() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(TOURS_KEY) || "null");
      return raw && raw.pages ? raw.pages : {};
    } catch {
      return {};
    }
  }

  function writeTourMark(page, patch) {
    try {
      const pages = tourMarks();
      pages[page] = { ...(pages[page] || {}), ...patch };
      window.localStorage.setItem(TOURS_KEY, JSON.stringify({ pages }));
    } catch { /* the marks rest */ }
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
    if (window.PatternCalendar) {
      try { return window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone, boundaryMode: "sunset" }); } catch { return null; }
    }
    return null;
  }

  async function ensureCalendar() {
    if (todayCoordinate()) return true;
    const base = scriptBase();
    const files = [
      "calendar/pattern-calendar-version.js?v=20260722-4",
      "calendar/pattern-calendar-data.js?v=20260722-4",
      "calendar/pattern-calendar-format.js?v=20260722-4",
      "calendar/pattern-calendar-boundary.js?v=20260722-4",
      "calendar/pattern-calendar.js?v=20260722-4"
    ];
    try {
      for (const f of files) await loadScript(base + f);
      return !!todayCoordinate();
    } catch {
      return false;
    }
  }

  /* ---- the voice: the Spark speaks in its seed voice ---- */
  async function ensureVoice() {
    if (window.SparkVoice) return true;
    try {
      await loadScript(scriptBase() + "spark-voice.js?v=20261126-1");
      return !!window.SparkVoice;
    } catch {
      return false;
    }
  }

  function speak(companion, text) {
    try {
      if (!window.speechSynthesis || !window.SparkVoice) return;
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      const profile = window.SparkVoice.profileFor({
        seed: companion.seed,
        temperament: companion.temperament,
        voices
      });
      if (!profile) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voice = voices.find((v) => v.voiceURI === profile.voiceURI || v.name === profile.voiceName);
      if (voice) u.voice = voice;
      u.pitch = profile.pitch;
      u.rate = profile.rate;
      window.speechSynthesis.speak(u);
    } catch { /* the words are on screen regardless */ }
  }

  /* Plain speech (Aaron, Dec 11, 2026, carried into the makeover's
   * intro by the #569 re-strike): the Spark talks like a person, a
   * human assistant, and nothing that looks like AI stands in
   * his lines — above all the em dash. Every line the Ask face
   * shows or speaks passes through here: an em dash becomes a
   * comma's pause or a sentence's end, and the words stand as
   * a person would say them. */
  function plainSpeech(text) {
    if (typeof text !== "string") return text;
    return text
      .replace(/\s+—\s+/g, ", ")
      .replace(/—/g, ", ")
      .replace(/,\s*,/g, ",")
      .replace(/,\s*([.!?])/g, "$1")
      .replace(/\s{2,}/g, " ");
  }

  function stopSpeaking() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch { /* rests */ }
  }

  /* ---- a small tone, for the card scene ---- */
  function tone(hz, seconds) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !hz) return;
    try {
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + seconds + 0.05);
    } catch { /* the card rests */ }
  }

  function sleep(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, ms));
  }

  function reducedMotion() {
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  }

  /* The meeting owns the screen while it stands (Aaron's
   * ruling, Nov 19, 2026): no tour ever stacks over it. A
   * manual start first puts the meeting gently aside the
   * meeting's own way — its "Not now", so the same Spark waits
   * on as an ember — and while a meeting is mid-celebration
   * (an adoption being named), the tour waits for the meeting
   * to finish before the Spark comes up. */
  async function yieldToMeeting() {
    const meeting = document.querySelector(".spark-encounter");
    if (!meeting) return true;
    if (!meeting.classList.contains("is-celebrating")) {
      const later = meeting.querySelector(".spark-encounter-later");
      if (later) later.click();
    }
    const deadline = Date.now() + 20000;
    while (document.querySelector(".spark-encounter") && Date.now() < deadline) {
      await sleep(250);
    }
    return !document.querySelector(".spark-encounter");
  }

  /* The greeting figure's growth, from the Whole Record this
   * device holds for this Spark (Spark Visual Standard §5) —
   * the same stage the Spark stands at everywhere. Read
   * through the whole record module's own road; any failure
   * gives the born growth. */
  function storedVisualGrowth(record) {
    const seed = record ? record.seed : null;
    let patternDayNow = null;
    try {
      const t = todayCoordinate();
      patternDayNow = t ? t.dayOfPatternYear : null;
    } catch { patternDayNow = null; }
    try {
      const W = window.SparkWholeRecord;
      if (!W || typeof W.readStored !== "function" || typeof W.parse !== "function") {
        return Core.visualGrowthFor({ whole: null, seed, patternDayNow });
      }
      const text = W.readStored(window.localStorage);
      const whole = text ? W.parse(text, Core) : null;
      return Core.visualGrowthFor({ whole, seed, patternDayNow });
    } catch {
      return Core.visualGrowthFor({ whole: null, seed, patternDayNow });
    }
  }

  /* The keeper's dress, from the Whole Record this device
   * holds for this Spark — the core's one gate, mirrored from
   * spark-presence.js's storedDress (the house convention).
   * The intro at the door drew the keeper's figure bare while
   * every seat around it dressed him (named in the dress kit's
   * site entry, Dec 23, 2026); the One Massive Update's
   * website strike (Dec 24, 2026) closes it here. */
  function storedDress(record) {
    try {
      const W = window.SparkWholeRecord;
      if (!W || typeof W.readStored !== "function" || typeof W.parse !== "function"
          || typeof Core.dressFor !== "function") return null;
      const text = W.readStored(window.localStorage);
      const whole = text ? W.parse(text, Core) : null;
      return Core.dressFor({ whole, seed: record ? record.seed : null });
    } catch {
      return null;
    }
  }

  function keeperFigure(record, companion, opts) {
    return Core.renderSVG(companion, {
      stage: storedVisualGrowth(record).stage,
      revealed: Core.revealsFor({ record, companion }).revealed,
      wrap: Core.wrapFor(record),
      dress: storedDress(record),
      ...(opts || {})
    });
  }

  /* ============ THE ROAMING SPARK ============
   * One loose Spark, shared by the offer and both walks: the
   * keeper's own figure, its words beside it, nothing boxed.
   * It stands where it is put by the centre of its figure;
   * it travels with a glide, wearing its seed's gait while
   * it moves; and when it is done it glides home to the
   * corner seat it left — which stands empty (its furniture
   * hidden) the whole while the Spark is out. */

  /* The Spark's seat: where its figure actually stands on
   * this page, measured — the walker's own button wherever
   * it has wandered to, the stage figure on its home page,
   * the waiting ember, the meeting's figure. (Earlier passes
   * read the presence host, but the host is the whole
   * screen, so the Spark "rose" from mid-air. Aaron, Nov 26,
   * 2026, 17:31: "he should come up from wherever the spark
   * is on the page.") The rise starts here, and home is
   * here: the keeper watches his own Spark leave its place. */
  function cornerPoint() {
    /* In the Spark's own order: its drawn figure first —
     * in the walker's button, on its home stage, in the
     * ember, in the meeting — then the furniture around
     * the figure, then the corner it has always kept. */
    const selectors = [
      ".spark-presence-art", "#spark-big-art", ".spark-ember-art",
      ".spark-encounter-art", ".spark-presence-button", ".spark-ember",
      ".spark-encounter-artbtn", ".spark-walker"
    ];
    for (const sel of selectors) {
      const seat = document.querySelector(sel);
      if (!seat) continue;
      const r = seat.getBoundingClientRect();
      if (r.width) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return { x: window.innerWidth - 48, y: window.innerHeight - 54 };
  }

  function createRoamer(record, companion, figureHTML, fill) {
    const gait = companion.shape ? companion.shape.gait : "stroll";
    const el = document.createElement("div");
    el.className = "spark-roam";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Your Spark, out on the page");
    el.innerHTML =
      `<div class="spark-roam-stand">
         <div class="spark-roam-visual" hidden></div>
         <button type="button" class="spark-roam-figure" data-gait="${gait}">
           <span class="spark-roam-art">${figureHTML}</span>
         </button>
       </div>
       <div class="spark-roam-speech">
         <p class="spark-roam-who"></p>
         <p class="spark-roam-text" aria-live="polite"></p>
         <div class="spark-roam-choices" hidden></div>
         <button type="button" class="spark-roam-skip" hidden>Skip the walk</button>
         <p class="spark-roam-hint"></p>
       </div>`;
    document.body.appendChild(el);
    document.body.classList.add("spark-roam-open");
    const roam = {
      el,
      figureBtn: el.querySelector(".spark-roam-figure"),
      speechEl: el.querySelector(".spark-roam-speech"),
      visualEl: el.querySelector(".spark-roam-visual"),
      whoEl: el.querySelector(".spark-roam-who"),
      textEl: el.querySelector(".spark-roam-text"),
      choicesEl: el.querySelector(".spark-roam-choices"),
      skipBtn: el.querySelector(".spark-roam-skip"),
      hintEl: el.querySelector(".spark-roam-hint"),
      flipped: false,
      gone: false
    };
    /* The words are laid in before the first placement:
     * the speech grows the cluster downward from a fixed
     * top, so a Spark placed before its words arrive would
     * sink as they land. Filled first, it stands on its
     * seat from the first frame. */
    if (fill) fill(roam);
    /* It rises from the seat it left: placed there without
     * a glide, then it comes up. The seat is remembered —
     * the presence underneath may wander on while hidden,
     * but home is the place the keeper saw it leave, and
     * that is where it glides back to. */
    roam.home = cornerPoint();
    placeRoam(roam, roam.home, true, { ceil: 4 });
    watchRoamGround(roam);
    window.requestAnimationFrame(() => el.classList.add("is-here"));
    return roam;
  }

  /* Put the Spark's figure-centre on the point (cx, cy),
   * clamped so the whole cluster — figure and speech —
   * stays on the screen. The speech changes sides when the
   * Spark stands in the right of the screen, so its words
   * never run off the edge. A stop's placement keeps a
   * floor reserve: the house's rooms carry their own fixed
   * bars along the bottom (the homepage's rail, the Sphere's
   * tabs), and the Spark stands above them, never on them;
   * only the glide home may settle to the very corner. It
   * keeps a ceiling reserve too (Nov 29, 2026): the fixed
   * travel bar along the top is measured live, and no
   * stop's words may stand over it. */
  /* The figure's centre within the cluster, measured from
   * the live layout — never reckoned from the cluster's
   * size, because the speech grows after the Spark first
   * stands, and a reckoned centre sinks as the words
   * arrive. Measured, the figure lands on its point
   * whatever the words are doing. */
  function figureOffset(roam) {
    const er = roam.el.getBoundingClientRect();
    const fr = roam.figureBtn.getBoundingClientRect();
    if (!er.width || !fr.width) return { dx: 50, dy: (roam.el.offsetHeight || 170) - 50 };
    return {
      dx: fr.left + fr.width / 2 - er.left,
      dy: fr.top + fr.height / 2 - er.top
    };
  }

  /* The ceiling reserve, the floor reserve's mirror: the
   * height of the page's fixed top bar (the travel bar),
   * measured live, plus a breath. A stop's speech may
   * never stand over the bar — Aaron's phone, Nov 29,
   * 2026: the Spark's words over the nav row. Where no
   * bar stands, the old 4px edge holds. */
  function topReserve() {
    const nav = document.querySelector(".living-nav");
    if (!nav) return 4;
    const r = nav.getBoundingClientRect();
    if (!r.height || r.top > 0 || r.bottom <= 0) return 4;
    return Math.ceil(r.bottom) + 8;
  }

  /* Where the cluster would stand if its figure-centre
   * were put on the point: the box it would occupy, and
   * which side its speech would take. placeRoam applies
   * it; the calm sense below compares candidates with it. */
  /* The cluster's box with the speech held on one named
   * side: the figure-centre put on the point, clamped to
   * the screen and the reserves, the words on the side the
   * flip names. roamBox chooses between the two sides; the
   * calm sense below weighs each side on its own. */
  function boxForFlip(roam, point, opts, flip) {
    const el = roam.el;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = el.offsetWidth || 340;
    const h = el.offsetHeight || 170;
    const fig = figureOffset(roam);
    const floor = opts && opts.floor != null ? opts.floor : vh - 4;
    const ceil = opts && opts.ceil != null ? opts.ceil : topReserve();
    const y = Math.max(ceil, Math.min(point.y - fig.dy, floor - h));
    const cx = flip ? w - fig.dx : fig.dx;
    const x = Math.max(4, Math.min(point.x - cx, vw - w - 4));
    return { flip, w, h, x, y };
  }

  function roamBox(roam, point, opts) {
    /* The Spark can stand with its words on either side of
     * it, and on a phone's width the two stands land its
     * figure in different places. It takes the stand that
     * lands its figure nearer the point it was given — so
     * a rise begins as close to its seat as its words
     * allow, and a stop stands as close to its subject as
     * it can. (In the layout as it stands the figure may
     * sit on the other side; mirrored, its distance from
     * the cluster's far edge is the same measure.) */
    const order = roam.flipped ? [true, false] : [false, true];
    let best = null;
    for (const flip of order) {
      const box = boxForFlip(roam, point, opts, flip);
      const fig = figureOffset(roam);
      const cx = flip ? box.w - fig.dx : fig.dx;
      const miss = Math.abs(box.x + cx - point.x);
      if (!best || miss < best.miss) best = { ...box, miss };
    }
    return best;
  }

  /* ---- the calm sense ----
   * The Spark settles where the ground is quietest — and,
   * since Aaron's photographs of Nov 29, 2026 (the room-walk
   * offer printed across the Companions room's own words;
   * a chapter tour's speech across the episode's caption),
   * quiet is ENFORCED, not merely preferred: the speech may
   * not settle over another text block or a control at all.
   * The weighing is the presence name's proven weighing,
   * widened: the page's words are weighed as LINES (a stand
   * between a paragraph's lines is calmer than one across
   * its letters), and the page's controls and pictures are
   * weighed too — a chip, a button, an episode's image are
   * ground the words must not cover, controls heaviest of
   * all, because covered they cannot be seen or tapped.
   * What is scored is the SPEECH's own ground — the words,
   * and whatever the Spark holds up above them — and the
   * figure's own ground against the page's words. The
   * figure may still stand over the stage and its pictures,
   * where it belongs, but it may not cover the page's text.
   * And when no stand near the mark is quiet, the sense
   * escalates through the house's standing behaviours: a
   * wider travel, a short ease of the page, the reserved
   * clear band — before the pool is asked to carry anything.
   * Aaron, Nov 26, 2026, 17:31: "Make the reading better
   * somehow"; Nov 29, 2026: "more stylized and easier to
   * read just a little bit." */
  const BUSY_TEXT_SEL = "h1, h2, h3, h4, h5, h6, p, li, blockquote, figcaption, td, th, label, summary, dt, dd";
  const BUSY_MEDIA_SEL = "img, video, figure, canvas";
  const BUSY_CTRL_SEL = "button, a, input, select, textarea, [role='button']";
  const CALM_EPS = 8; // weighted px² — a hair of a line's edge, no more

  function busyRects() {
    const out = [];
    const range = document.createRange();
    const inSpark = (el) => el.closest(".spark-roam, .spark-presence, .spark-encounter-host, .spark-ember-host");
    const onScreen = (r) => !(r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth);
    for (const el of document.querySelectorAll(BUSY_TEXT_SEL)) {
      if (inSpark(el)) continue;
      range.selectNodeContents(el);
      for (const r of range.getClientRects()) {
        if (r.width < 4 || r.height < 4 || !onScreen(r)) continue;
        out.push({ r, w: 1, kind: "text" });
        if (out.length >= 700) return out;
      }
    }
    for (const el of document.querySelectorAll(BUSY_MEDIA_SEL)) {
      if (inSpark(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || !onScreen(r)) continue;
      out.push({ r, w: 2, kind: "media" });
      if (out.length >= 900) return out;
    }
    for (const el of document.querySelectorAll(BUSY_CTRL_SEL)) {
      if (inSpark(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || !onScreen(r)) continue;
      out.push({ r, w: 4, kind: "control" });
      if (out.length >= 1100) return out;
    }
    return out;
  }

  /* The ground the words themselves would cover at a stand,
   * measured as the words' own lines — the name's line, the
   * text's lines, the hint's line, the choice words' boxes —
   * never the speech block's whole rectangle: a stand whose
   * block crosses a paragraph but whose GLYPHS thread clear
   * of every page line is calm ground, and one whose glyphs
   * touch a single page letter is not. The lines are
   * measured once per settling, relative to the speech's
   * own corner (its width — and so its wrapping — is the
   * same on either side), then carried to each candidate
   * stand. Plus, when the Spark holds something up, the
   * held thing's ground above the figure. */
  function speechTemplate(roam) {
    const el = roam.speechEl;
    if (!el) return null;
    const sw = el.offsetWidth;
    const sh = el.offsetHeight;
    if (!sw || !sh) return null;
    const base = el.getBoundingClientRect();
    const parts = [];
    const range = document.createRange();
    for (const part of [roam.whoEl, roam.textEl, roam.hintEl]) {
      if (!part || part.hidden || !part.textContent.trim()) continue;
      range.selectNodeContents(part);
      for (const r of range.getClientRects()) {
        const x = Math.max(0, r.left - base.left - 2);
        const y = Math.max(0, r.top - base.top - 2);
        const w = Math.min(sw - x, r.width + 4);
        const h = Math.min(sh - y, r.height + 4);
        if (w > 2 && h > 2) parts.push({ dx: x, dy: y, w, h });
      }
    }
    if (roam.choicesEl && !roam.choicesEl.hidden) {
      for (const choice of roam.choicesEl.children) {
        const r = choice.getBoundingClientRect();
        const x = Math.max(0, r.left - base.left - 2);
        const y = Math.max(0, r.top - base.top - 2);
        const w = Math.min(sw - x, r.width + 4);
        const h = Math.min(sh - y, r.height + 4);
        if (w > 2 && h > 2) parts.push({ dx: x, dy: y, w, h });
      }
    }
    if (!parts.length) parts.push({ dx: 0, dy: 0, w: sw, h: sh });
    return { sw, sh, parts };
  }

  /* The pool's measure (the Unification, Dec 24, 2026):
   * the speech's pool of shadow bleeds 44px past the words
   * on every side (spark-intro.css, .spark-roam-speech::
   * before, inset: -44px), and the visual it holds up wears
   * the same pool. The calm sense once weighed only the
   * words' own boxes, so a stand could score quiet while
   * the pool's dense heart lay across the page's headline —
   * Aaron's SPATT screenshot: the H1 under the pool's upper
   * reach. Every scored box now carries the pool with it:
   * the stand is weighed as the page actually receives it.
   * If the CSS inset ever changes, this number changes
   * with it — they are one measure in two files. */
  const POOL_PAD = 44;
  function speechBoxes(roam, box, tpl) {
    tpl = tpl || speechTemplate(roam);
    if (!tpl) return [{ x: box.x, y: box.y, w: box.w, h: box.h }];
    const ox = box.flip ? box.x : box.x + box.w - tpl.sw;
    const oy = box.y + box.h - tpl.sh;
    const out = tpl.parts.map((p) => ({ x: ox + p.dx - POOL_PAD, y: oy + p.dy - POOL_PAD, w: p.w + POOL_PAD * 2, h: p.h + POOL_PAD * 2 }));
    if (roam.visualEl && !roam.visualEl.hidden) {
      const vw2 = roam.visualEl.offsetWidth || 148;
      const vh2 = roam.visualEl.offsetHeight || 0;
      if (vh2 > 4) {
        const fig = figureOffset(roam);
        const btnH = roam.figureBtn ? roam.figureBtn.offsetHeight || 100 : 100;
        const bottom = box.y + fig.dy - btnH / 2 - 4;
        out.push({ x: box.x + fig.dx - vw2 / 2 - POOL_PAD, y: bottom - vh2 - POOL_PAD, w: vw2 + POOL_PAD * 2, h: vh2 + POOL_PAD * 2 });
      }
    }
    return out;
  }

  function scoreParts(boxes, rects) {
    let total = 0;
    let ctrl = 0;
    for (const b of Array.isArray(boxes) ? boxes : [boxes]) {
      for (const { r, w } of rects) {
        const ox = Math.min(b.x + b.w, r.right) - Math.max(b.x, r.left);
        const oy = Math.min(b.y + b.h, r.bottom) - Math.max(b.y, r.top);
        if (ox > 0 && oy > 0) {
          total += ox * oy * w;
          if (w >= 4) ctrl += ox * oy;
        }
      }
    }
    return { total, ctrl };
  }

  function calmScore(box, rects) {
    return scoreParts(box, rects).total;
  }

  /* The figure's own ground, measured once for a settling.
   * The figure is welcome on the stage and over its pictures;
   * page text is different. Aaron's Sphere photograph showed
   * the figure's seat standing on the Almanac lore paragraph,
   * because the calm sense once weighed only the speech. */
  function figureGround(roam) {
    if (!roam || !roam.figureBtn) return null;
    const fig = figureOffset(roam);
    const r = roam.figureBtn.getBoundingClientRect();
    const w = r.width || roam.figureBtn.offsetWidth || 88;
    const h = r.height || roam.figureBtn.offsetHeight || 88;
    if (!w || !h) return null;
    return { dx: fig.dx, dy: fig.dy, w, h };
  }

  function figureTextScore(ground, box, rects) {
    if (!ground) return 0;
    const cx = box.flip ? box.w - ground.dx : ground.dx;
    const left = box.x + cx - ground.w / 2;
    const right = left + ground.w;
    const top = box.y + ground.dy - ground.h / 2;
    const bottom = top + ground.h;
    let total = 0;
    for (const entry of rects) {
      if (entry.kind !== "text" && !(entry.kind == null && entry.w === 1)) continue;
      const r = entry.r;
      const ox = Math.min(right, r.right) - Math.max(left, r.left);
      const oy = Math.min(bottom, r.bottom) - Math.max(top, r.top);
      if (ox > 0 && oy > 0) total += ox * oy * entry.w;
    }
    return total;
  }

  function standScore(roam, box, tpl, rects, ground) {
    const parts = scoreParts(speechBoxes(roam, box, tpl), rects);
    const figure = figureTextScore(ground, box, rects);
    return { total: parts.total + figure, ctrl: parts.ctrl, figure };
  }

  /* Every stand the sense will consider near a point: the
   * point itself, then two rings of short steps — each on
   * both speech sides. The first wholly quiet stand wins;
   * otherwise the quietest going is remembered. */
  const CALM_STEPS = [
    [0, 0],
    [0, -28], [0, 28], [-32, 0], [32, 0],
    [0, -56], [0, 56], [-64, 0], [64, 0],
    [0, -84], [0, 84], [-96, 0], [96, 0],
    [-96, -84], [96, -84], [-96, 84], [96, 84],
    [0, -168], [0, 168], [-192, 0], [192, 0],
    [-192, -168], [192, -168], [-192, 168], [192, 168],
    [0, -252], [0, 252], [-288, 0], [288, 0]
  ];

  /* The wide travel — "travel to a calmer seat", the last
   * of the standing behaviours: when no stand near the mark
   * is quiet, the whole screen in view is weighed on a
   * coarse lattice, and the Spark travels to the calmest
   * seat on it. Controls are a hard fence here: a stand
   * that touches no control is always preferred over one
   * that does, however quiet its words. Only stage-like
   * stands travel wide — a tour stop's speech stays near
   * the thing it names (its callers fence this off). */
  function wideStand(roam, opts, rects) {
    const tpl = speechTemplate(roam);
    const ground = figureGround(roam);
    const fig = figureOffset(roam);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const h = roam.el.offsetHeight || 170;
    const floor = opts && opts.floor != null ? opts.floor : vh - 4;
    const ceil = opts && opts.ceil != null ? opts.ceil : topReserve();
    let bestFree = null;
    let bestAny = null;
    let bestClear = null;
    for (let fy = ceil + fig.dy + 10; fy <= floor - h + fig.dy; fy += 20) {
      for (let fx = 36; fx <= vw - 36; fx += 20) {
        for (const flip of [false, true]) {
          const box = boxForFlip(roam, { x: fx, y: fy }, opts, flip);
          const parts = standScore(roam, box, tpl, rects, ground);
          if (!bestAny || parts.total < bestAny.score) bestAny = { box, score: parts.total };
          if (parts.ctrl === 0 && (!bestFree || parts.total < bestFree.score)) bestFree = { box, score: parts.total };
          if (parts.figure === 0 && (!bestClear || parts.total < bestClear.score)) {
            bestClear = { box, score: parts.total, figure: 0 };
          }
        }
      }
    }
    const chosen = bestFree || bestAny;
    if (chosen) chosen.figureClear = bestClear;
    return chosen;
  }

  function calmStand(roam, point, opts, rects) {
    const tpl = speechTemplate(roam);
    const ground = figureGround(roam);
    let best = null;
    for (const [dx, dy] of CALM_STEPS) {
      const t = { x: point.x + dx, y: point.y + dy };
      for (const flip of [roam.flipped, !roam.flipped]) {
        const box = boxForFlip(roam, t, opts, flip);
        const scored = standScore(roam, box, tpl, rects, ground);
        const s = scored.total;
        if (!best || s < best.score) best = { point: t, box, score: s, figure: scored.figure };
        if (s <= CALM_EPS) return best;
      }
    }
    return best;
  }

  /* The calmest stand near the point the Spark was headed
   * for — kept for the callers that only need the point. */
  function calmPoint(roam, point, opts) {
    const rects = busyRects();
    if (!rects.length) return point;
    const stand = calmStand(roam, point, opts, rects);
    return stand ? stand.point : point;
  }

  function placeBox(roam, box, instant) {
    const el = roam.el;
    if (box.flip !== roam.flipped) {
      roam.flipped = box.flip;
      el.classList.toggle("is-flipped", box.flip);
    }
    if (instant) el.classList.add("no-glide");
    el.style.transform = `translate(${Math.round(box.x)}px, ${Math.round(box.y)}px)`;
    if (instant) {
      void el.offsetWidth;
      el.classList.remove("no-glide");
    } else {
      el.classList.add("is-travelling");
      window.setTimeout(() => el.classList.remove("is-travelling"), 980);
    }
  }

  /* Settle the Spark's speech on enforced-calm ground near
   * the point: the ring search first; if nowhere near the
   * mark is quiet, the page eases a short scroll and the
   * search runs again on the moved ground; if it is still
   * not quiet, the reserved clear band — the stage mark the
   * house keeps for a stand of the Spark's own — is weighed
   * and taken when it is calmer; and a stage-like stand may
   * travel wide to the calmest seat in view when that seat
   * is plainly calmer than everything near the mark. Only
   * then does the best stand going stand, with the
   * strengthened pool carrying what is left. opts.easeMax
   * caps the page ease (the Ask ends if its keeper scrolls
   * far, so its ease stays short); opts.noEase, opts.noBand
   * and opts.noWide fence the steps. */
  function settleCalm(roam, point, instant, opts) {
    opts = opts || {};
    /* A mark far off the screen — the Spark's seat is down
     * the page while the keeper stands here — would clamp
     * every candidate onto the same screen edge and blind
     * the search. The mark is first drawn to the nearest
     * ground inside the screen, and the search walks from
     * there. */
    const vw0 = window.innerWidth;
    const vh0 = window.innerHeight;
    const ceil0 = opts.ceil != null ? opts.ceil : topReserve();
    const floor0 = opts.floor != null ? opts.floor : vh0 - 4;
    point = {
      x: Math.min(Math.max(point.x, 28), vw0 - 28),
      y: Math.min(Math.max(point.y, ceil0 + 56), floor0 - 56)
    };
    const rects = busyRects();
    if (!rects.length) { placeRoam(roam, point, instant, opts); return { score: 0, eased: 0 }; }
    let stand = calmStand(roam, point, opts, rects);
    if (stand.score <= CALM_EPS) { placeBox(roam, stand.box, instant); return { score: stand.score, eased: 0 }; }
    let eased = 0;
    if (!opts.noEase) {
      const maxEase = opts.easeMax != null ? opts.easeMax : 260;
      const startY = window.scrollY;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      for (const dy of [140, -140, 260, -260]) {
        if (Math.abs(dy) > maxEase) continue;
        const to = Math.max(0, Math.min(maxScroll, startY + dy));
        if (to === startY) continue;
        window.scrollTo(0, to);
        const moved = calmStand(roam, point, opts, busyRects());
        if (moved.score < stand.score) { stand = moved; eased = to - startY; }
        if (stand.score <= CALM_EPS) break;
        window.scrollTo(0, startY + eased);
      }
    }
    if (stand.score > CALM_EPS && !opts.noBand) {
      const band = calmStand(roam, stagePoint(0.5, 0.66), opts, busyRects());
      /* A band stand that keeps the figure itself clear of
       * the page's words is taken even when its speech
       * weighs a little more: the figure standing on prose
       * is the defect this sense exists to end. */
      if (band && (band.score < stand.score || (stand.figure > 0 && band.figure === 0))) stand = band;
    }
    if (stand.score > CALM_EPS && !opts.noWide) {
      const wide = wideStand(roam, opts, busyRects());
      if (wide && stand.figure > 0 && wide.figureClear) stand = wide.figureClear;
      else if (wide && wide.score < stand.score * 0.45) stand = wide;
    }
    placeBox(roam, stand.box, instant);
    return { score: stand.score, eased };
  }

  /* Weigh a standing Spark's ground once more, a breath
   * later: pages finish moving and rendering after a stand
   * is chosen — a tour's scroll is still gliding, a room's
   * cards are still arriving — and ground that was quiet
   * when it was weighed can be busy by the time the keeper
   * reads. If it has gone busy, the Spark steps to the calm
   * stand nearby. A local correction only: the reserved
   * band is never taken from a re-weigh, and the guard —
   * the caller's own still-standing check — runs first. */
  function reweigh(roam, opts, guard, tries) {
    window.setTimeout(() => {
      if (roam.gone) return;
      if (guard && !guard()) return;
      const r0 = roam.el.getBoundingClientRect();
      if (!r0.width) return;
      const fig0 = figureOffset(roam);
      const settled = settleCalm(roam, { x: r0.left + fig0.dx, y: r0.top + fig0.dy }, false,
        { ...(opts || {}), noBand: true });
      /* If the ground is still busy — the page was still
       * moving when it was weighed — weigh again, a breath
       * apart, up to twice more, before letting the stand
       * be. */
      if (settled.score > CALM_EPS && (tries || 0) < 2) { reweigh(roam, opts, guard, (tries || 0) + 1); return; }
      /* Bounds are re-weighed on their own count (Aaron,
       * Dec 18, 2026, his phone: the Spark stood half cut
       * off at the right edge of the footer's Email
       * button). A stand is clamped with the cluster's
       * measure at the moment it is chosen — but the
       * cluster can still grow afterwards (the page's
       * type arriving late widens the words), and then
       * the calm score is content while the figure
       * itself stands past the screen's edge. If any
       * part of the cluster lies outside the screen,
       * weigh again on the same retry count, however
       * calm the ground scored. */
      const r1 = roam.el.getBoundingClientRect();
      const outside = r1.left < 2 || r1.top < 2 ||
        r1.right > window.innerWidth - 2 || r1.bottom > window.innerHeight - 2;
      if (outside && (tries || 0) < 2) reweigh(roam, opts, guard, (tries || 0) + 1);
    }, tries ? 900 : 1100);
  }

  /* The ground can change under a standing Spark long
   * after its stand was weighed: a card the page opens on
   * its own errand — the glint card on the Companions
   * page — can rise beneath a roam that settled minutes
   * earlier, and its buttons end up under the Spark's
   * words (the Unification, Dec 24, 2026; Aaron's World
   * Gate screenshot is the same defect on the walker's
   * face). The presence walker re-weighs its rest on a
   * slow beat; the roam now keeps the same watch: while
   * it stands, its ground is re-weighed every few
   * seconds, and reweigh steps it to calm ground nearby
   * when the ground has gone busy. The watch ends with
   * the roam, and never fires while it travels. */
  function watchRoamGround(roam) {
    const timer = window.setInterval(() => {
      if (roam.gone) { window.clearInterval(timer); return; }
      if (document.hidden) return;
      if (!roam.el.classList.contains("is-here")) return;
      if (roam.el.classList.contains("is-leaving") || roam.el.classList.contains("is-travelling")) return;
      reweigh(roam, { floor: window.innerHeight - 88 }, () => !roam.gone);
    }, 2800);
  }

  function placeRoam(roam, point, instant, opts) {
    placeBox(roam, roamBox(roam, point, opts), instant);
  }

  /* A stage point, in fractions of the screen, for a stop
   * that shows the Spark itself rather than a thing on the
   * page. */
  function stagePoint(fx, fy) {
    return { x: Math.round(window.innerWidth * fx), y: Math.round(window.innerHeight * fy) };
  }

  /* The Spark goes home: it glides back to its corner, fades
   * as it settles, and the corner seat is its own again. */
  function sendHome(roam, done) {
    if (roam.gone) return;
    roam.gone = true;
    stopSpeaking();
    placeRoam(roam, roam.home || cornerPoint(), false, { ceil: 4 });
    roam.el.classList.add("is-leaving");
    window.setTimeout(() => {
      roam.el.remove();
      if (!document.querySelector(".spark-roam")) {
        document.body.classList.remove("spark-roam-open");
      }
      if (done) done();
    }, 1000);
  }

  function removeRoam(roam) {
    if (!roam || roam.gone) return;
    roam.gone = true;
    roam.el.remove();
    if (!document.querySelector(".spark-roam")) {
      document.body.classList.remove("spark-roam-open");
    }
  }

  /* ============ THE WALK ============
   * The engine of both tours. A walk is a list of stops; at
   * each stop the Spark travels to its place — beside the
   * thing it names, the page scrolling to bring that thing
   * into view first — speaks its words beside itself, and
   * waits. Tap the Spark to go on. Wander off — scroll away,
   * tap a link, touch the page elsewhere — or let it rest,
   * and the walk is over and the Spark goes home. */

  function runWalk({ record, companion, stops, onEnd, sphereWalk }) {
    const name = Core.displayName(record, companion);
    const roam = createRoamer(record, companion, keeperFigure(record, companion));
    roam.el.classList.add("is-tour");
    const smooth = !reducedMotion();
    let at = -1;
    let over = false;
    let spotted = null;
    let walkToken = 0;
    let restTimer = null;
    let stopY = window.scrollY;
    let tourScrollUntil = 0;

    function clearSpot() {
      if (spotted) { spotted.classList.remove("spark-tour-spot"); spotted = null; }
    }

    /* The Sphere walk's closing discipline (Part D): every
     * exit — the skip button, Escape, an outside tap, a scroll
     * away, the rest — lands in the SAME closing state, with
     * the same line naming what was not seen. */
    let closingShown = false;
    let closingTimer = null;
    let restStage = 0;
    let lastSpoke = false;

    function runIds() { return sphereWalk ? sphereWalk.ids : []; }
    function allRunSeen() {
      return runIds().every((id) => sphereWalkState().segments[id] === "seen");
    }

    function presentClosing(short) {
      closingShown = true;
      window.clearTimeout(restTimer);
      const unseen = sphereSegmentUnseen(runIds());
      for (const seg of unseen) markSphereSegment(seg.id, "skipped");
      const state = sphereWalkState();
      roam.textEl.textContent = short ? SPHERE_REST_LINE : sphereSkipLine(unseen, state);
      if (!state.overviewSuggested) writeSphereWalkState({ overviewSuggested: true });
      roam.hintEl.textContent = "Tap me, and I'll go home.";
      roam.choicesEl.hidden = true;
      roam.choicesEl.innerHTML = "";
      if (roam.skipBtn) roam.skipBtn.hidden = true;
      if (lastSpoke) speak(companion, roam.textEl.textContent);
      closingTimer = window.setTimeout(() => end(), 25000);
    }

    function armRest() {
      window.clearTimeout(restTimer);
      if (!sphereWalk) {
        restTimer = window.setTimeout(end, ROAM_REST_MS);
        return;
      }
      /* Two-step rest (design §12): at 45 seconds the Spark
       * asks; 45 more of silence, and it rests in words. */
      restStage = 0;
      restTimer = window.setTimeout(() => {
        if (over || closingShown) return;
        restStage = 1;
        roam.hintEl.textContent = "Shall I wait here, or rest?";
        roam.choicesEl.hidden = false;
        roam.choicesEl.innerHTML = "";
        const mk = (label, fn) => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "spark-roam-choice";
          b.textContent = label;
          b.addEventListener("click", fn);
          roam.choicesEl.appendChild(b);
        };
        mk("Wait here", () => {
          roam.choicesEl.hidden = true;
          roam.choicesEl.innerHTML = "";
          armRest();
        });
        mk("Rest", () => end("rest"));
        window.clearTimeout(restTimer);
        restTimer = window.setTimeout(() => end("rest"), WALK_REST_SECOND_MS);
      }, WALK_REST_FIRST_MS);
    }

    function end(reason) {
      if (over) return;
      if (sphereWalk && !closingShown &&
          (reason === "skip" || reason === "rest" || !allRunSeen())) {
        presentClosing(reason === "rest");
        return;
      }
      over = true;
      walkToken += 1;
      window.clearTimeout(restTimer);
      window.clearTimeout(closingTimer);
      document.removeEventListener("pointerdown", onOutside, true);
      window.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("keydown", onKey, true);
      clearSpot();
      const stop = stops[at];
      if (stop && stop.cleanup) { try { stop.cleanup(); } catch { /* the page stands */ } }
      if (onEnd) onEnd();
      sendHome(roam);
    }

    function onOutside(e) {
      if (e.target.closest && e.target.closest(".spark-roam")) return;
      end(); // the keeper has turned back to the page
    }

    function onScroll() {
      if (Date.now() < tourScrollUntil) return; // the walk's own scrolling
      if (Math.abs(window.scrollY - stopY) > 120) end(); // scrolled away
    }

    function onKey(e) {
      if (e.key === "Escape") end();
    }

    document.addEventListener("pointerdown", onOutside, true);
    window.addEventListener("scroll", onScroll, true);
    document.addEventListener("keydown", onKey, true);

    async function show(i) {
      const token = ++walkToken;
      tourScrollUntil = Date.now() + 1500; // the walk's own scrolling, from the first beat
      at = i;
      const stop = stops[i];
      roam.figureBtn.className = "spark-roam-figure anim-" + stop.anim;
      roam.figureBtn.setAttribute("data-gait", companion.shape ? companion.shape.gait : "stroll");
      roam.figureBtn.setAttribute("aria-label",
        stop.final ? `You are listening to ${name}. Tap the Spark to finish.` : `You are listening to ${name}. Tap the Spark to go on.`);
      /* The stop's choices are built before its words are
       * set and its stand is settled: they are part of the
       * cluster, and a stand clamped for a cluster without
       * them is too small once they arrive — the cluster
       * grows past the screen's edge with the figure on it
       * (Aaron's phone, Dec 18, 2026). Measured whole, the
       * stand is chosen whole. */
      roam.choicesEl.hidden = true;
      roam.choicesEl.innerHTML = "";
      if (stop.choices) {
        roam.choicesEl.hidden = false;
        for (const choice of stop.choices) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "spark-roam-choice";
          b.textContent = choice.label;
          b.addEventListener("click", () => choice.go({ advance, showIndex: (i) => show(i) }));
          roam.choicesEl.appendChild(b);
        }
      }
      roam.whoEl.textContent = name;
      roam.textEl.textContent = stop.text;
      roam.hintEl.textContent = stop.final
        ? "Tap me, and I'll go home."
        : i === 0
          ? "Tap me to go on — or wander off, and I'll go home on my own."
          : `Tap me to go on · ${i + 1} of ${stops.length}`;
      roam.visualEl.hidden = !stop.visual;
      roam.visualEl.innerHTML = "";
      roam.visualEl.className = "spark-roam-visual" + (stop.visual ? " is-" + stop.visual : "");
      if (stop.visual === "sphere") {
        const today = stop.today;
        roam.visualEl.innerHTML = sphereSceneSVG(today && today.day ? today.day : 1);
      } else if (stop.visual === "day" && stop.today && stop.today.moon != null) {
        const today = stop.today;
        roam.visualEl.innerHTML =
          `<div class="tour-day-disc"><strong>Moon ${today.moon}</strong><span>Day ${today.day}</span><em>Pattern Day ${today.dayOfPatternYear}</em></div>`;
      } else if (stop.visual === "card") {
        roam.visualEl.innerHTML =
          `<div class="tour-card"><strong>The First Card</strong><span>✦</span><em>never tradable</em></div>`;
      }
      clearSpot();
      const target = stop.targetEl || (stop.target ? document.querySelector(stop.target) : null);
      if (target) {
        tourScrollUntil = Date.now() + 1500;
        target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
        await sleep(smooth ? 560 : 60);
        if (token !== walkToken || over) return;
        const r = target.getBoundingClientRect();
        const vh = window.innerHeight;
        let cy;
        const cx = Math.max(76, Math.min(r.left + Math.min(r.width / 2, 130), window.innerWidth - 76));
        if (r.height > vh * 0.9) {
          /* A thing taller than the screen: stand near the
           * foot of the part of it that is showing. */
          cy = Math.min(r.bottom, vh) - 150;
        } else {
          /* Above the thing, or below it — the standing
           * preference holds, unless the other side is
           * plainly calmer ground for the words. */
          const above = r.top > 230;
          const cyPref = above ? r.top - 96 : r.bottom + 96;
          const cyAlt = above ? r.bottom + 96 : r.top - 96;
          const rects = busyRects();
          const tpl = speechTemplate(roam);
          const scoreAt = (cyv) => Math.min(
            calmScore(speechBoxes(roam, boxForFlip(roam, { x: cx, y: cyv }, { floor: vh - 88 }, false), tpl), rects),
            calmScore(speechBoxes(roam, boxForFlip(roam, { x: cx, y: cyv }, { floor: vh - 88 }, true), tpl), rects)
          );
          const sPref = scoreAt(cyPref);
          const sAlt = scoreAt(cyAlt);
          cy = sAlt < sPref * 0.7 ? cyAlt : cyPref;
        }
        /* The chosen side is only a heading: the stand itself
         * is settled on enforced-calm ground near it, so the
         * words never lie across the thing they name — nor
         * across its caption, its controls, or its picture.
         * A target stop never travels wide: its words stay
         * near the thing they are about. */
        settleCalm(roam, { x: cx, y: cy }, false, { floor: vh - 88, noWide: true });
        reweigh(roam, { floor: vh - 88, noWide: true }, () => {
          if (token !== walkToken || over) return false;
          tourScrollUntil = Date.now() + 1200; // the re-weigh's own ease is the walk's scrolling
          return true;
        });
        spotted = target;
        window.setTimeout(() => { if (spotted === target && !over) target.classList.add("spark-tour-spot"); }, 520);
        tourScrollUntil = Date.now() + 1200;
      } else {
        /* A stage stop: the Spark stands for itself, and
         * settles on enforced-calm ground near its mark. */
        settleCalm(roam, stop.place || stagePoint(0.5, 0.66), false, { floor: window.innerHeight - 88 });
        reweigh(roam, { floor: window.innerHeight - 88 }, () => {
          if (token !== walkToken || over) return false;
          tourScrollUntil = Date.now() + 1200;
          return true;
        });
      }
      if (roam.skipBtn) roam.skipBtn.hidden = !sphereWalk || !!stop.closing;
      if (stop.segmentId) markSphereSegment(stop.segmentId, "seen");
      if (stop.closing && sphereWalk && !sphereWalkState().overviewSuggested) {
        writeSphereWalkState({ overviewSuggested: true });
      }
      lastSpoke = !!stop.speak;
      await sleep(smooth ? 500 : 40);
      if (token !== walkToken || over) return;
      stopY = window.scrollY;
      armRest();
      if (stop.anim === "hum" || stop.visual === "card") tone(432, 1.6);
      if (stop.speak) speak(companion, stop.text);
      else stopSpeaking();
      if (stop.act) {
        try { stop.act({ advance, showIndex: (i) => show(i) }); } catch { /* the segment stands */ }
      }
    }

    function advance() {
      if (over) return;
      if (closingShown) { end(); return; }
      const stop = stops[at];
      if (stop && stop.cleanup) { try { stop.cleanup(); } catch { /* the page stands */ } }
      if (stop && stop.actOnAdvance) { try { stop.actOnAdvance(); } catch { /* the page stands */ } }
      if (stop && stop.final) { end(); return; }
      if (at + 1 < stops.length) show(at + 1);
      else end();
    }

    roam.figureBtn.addEventListener("click", advance);
    if (sphereWalk && roam.skipBtn) {
      roam.skipBtn.addEventListener("click", () => end("skip"));
    }
    show(0);
    return { end };
  }

  /* ============ THE QUICK TOUR (the introductory) ============ */

  function sphereSceneSVG(litDay) {
    let moons = "";
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 - Math.PI / 2;
      moons += `<circle cx="${(90 + 74 * Math.cos(a)).toFixed(1)}" cy="${(90 + 74 * Math.sin(a)).toFixed(1)}" r="4.5" fill="#39415e"/>`;
    }
    let days = "";
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
      const lit = i + 1 === litDay;
      days += `<circle cx="${(90 + 52 * Math.cos(a)).toFixed(1)}" cy="${(90 + 52 * Math.sin(a)).toFixed(1)}" r="${lit ? 5 : 2.6}" fill="${lit ? "#f3c97a" : "#59617c"}"${lit ? ' class="tour-lit-day"' : ""}/>`;
    }
    return `<svg viewBox="0 0 180 180" role="img" aria-label="The Sphere, with one day lit">
      <circle cx="90" cy="90" r="86" fill="#0b1026"/>
      <circle cx="90" cy="90" r="63" fill="none" stroke="#2a3342"/>
      ${moons}${days}
      <circle cx="90" cy="90" r="17" fill="#141021" stroke="#d99545"/>
    </svg>`;
  }

  /* Six stops. Quick means quick. Each stop is one of the
   * Spark's abilities, done — and the Spark animates a
   * different way at each, because the animation is the
   * demonstration: it speaks, it points, it travels, it
   * delights, it breathes, it kindles. The stops carry stage
   * points, not page targets, so the quick tour can be given
   * on whatever page the adoption completed on. */
  function quickScenes(record, companion, today) {
    const name = Core.displayName(record, companion);
    const scenes = [
      {
        anim: "speak", who: name, speak: true, place: stagePoint(0.5, 0.36),
        text: `I am ${name}, your Spark. This is my voice — it grows from my seed, so it is mine on every device that ever carries me, and no other Spark sounds quite like me.`
      },
      {
        anim: "point", who: name, visual: "day", today, place: stagePoint(0.32, 0.44),
        text: today && today.moon != null
          ? `You are standing in Moon ${today.moon} · Day ${today.day} — Pattern Day ${today.dayOfPatternYear}. I read the day from the same calendar the whole house keeps, so I always know where we are standing.`
          : `I read the day from the same calendar the whole house keeps, so I always know where we are standing.`
      },
      {
        anim: "travel", who: name, visual: "sphere", today, place: stagePoint(0.68, 0.38),
        text: `And I travel — across this screen, across the site, and onto your phone when the door is open, and I am still me. This is the Sphere: every day of the year standing in its ring. Watch — I light the day we are standing in.`
      },
      {
        anim: "delight", who: name, visual: "card", place: stagePoint(0.32, 0.44),
        text: `Cards are found by doing the work, and each one sounds its own tone. Hear this one — that is the Moon it belongs to, sounding.`
      },
      {
        anim: "breathe", who: name, place: stagePoint(0.68, 0.44),
        text: `I have a home — the Hearth — and shelves of things I can wear and carry. What I wear, you will see me wearing, here and everywhere.`
      },
      {
        anim: "kindle", who: name, final: true, place: stagePoint(0.5, 0.4),
        text: `Down the road, honestly labelled: Spark. Living Day, my app, is on its way. SPARK! Wake the World, the game, is on its way. PayBack, the first Living Tool, is on its way. Nothing here pretends to be more than it is. That is the shape of it — I will be in the rooms you walk, quiet until something matters.`
      }
    ];
    return scenes;
  }

  let tourStarting = false;

  async function startQuickTour() {
    if (tourStarting || document.querySelector(".spark-roam.is-tour")) return;
    tourStarting = true;
    try {
      dismissOffer();
      if (!(await yieldToMeeting())) return;
      const record = readRecord();
      if (!record) { bringMeeting(); return; }
      if (document.querySelector(".spark-roam.is-tour")) return;
      await runQuickTour(record);
    } finally {
      tourStarting = false;
    }
  }

  async function runQuickTour(record) {
    await ensureCalendar();
    await ensureVoice();
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const today = todayCoordinate();
    const scenes = quickScenes(record, companion, today);
    runWalk({
      record, companion, stops: scenes,
      onEnd: () => writeIntroFlags({ keeper: true })
    });
  }

  /* ============ THE SPHERE WALK (Part D, Dec 2, 2026) ============
   * One walk on the runWalk engine, replacing the Sphere page's
   * old four-stop tour, the retired Evolution film, and the
   * retired guided intro card. The Spark moves the Sphere as it
   * teaches — through the companion layer's frozen public trips
   * (window.SphereGuideTrips) and the camera's public faces
   * only. Segments are a versioned registry: each carries an
   * id, its ask-names, the programme stage it landed in, and
   * its run. The skip, rest, resume, and closing laws are
   * stated over the registry, so a later stage adds a segment
   * by registering it and nothing else changes.
   * State is per segment, in the walk's own namespace —
   * surface progress only, NEVER in the Whole Record. */

  const SPHERE_WALK_KEY = "sof.spark.sphereWalk.v1";
  const SPHERE_WALK_VERSION = 1;
  const WALK_REST_FIRST_MS = 45000;  // then the Spark asks
  const WALK_REST_SECOND_MS = 45000; // then it rests, in words
  const OVERVIEW_SENTENCE =
    "Ask me 'what can I do here' and I will bring up everything you can do with the Sphere and with me.";

  function sphereWalkState() {
    try {
      const raw = JSON.parse(window.localStorage.getItem(SPHERE_WALK_KEY) || "null");
      if (raw && raw.segments) {
        return {
          version: raw.version || SPHERE_WALK_VERSION,
          segments: raw.segments || {},
          overviewSuggested: !!raw.overviewSuggested,
          updatedAt: raw.updatedAt || 0
        };
      }
    } catch { /* the state rests */ }
    return { version: SPHERE_WALK_VERSION, segments: {}, overviewSuggested: false, updatedAt: 0 };
  }

  function writeSphereWalkState(patch) {
    try {
      const state = { ...sphereWalkState(), ...patch, version: SPHERE_WALK_VERSION, updatedAt: Date.now() };
      window.localStorage.setItem(SPHERE_WALK_KEY, JSON.stringify(state));
      return state;
    } catch { return sphereWalkState(); }
  }

  function markSphereSegment(id, status) {
    if (!id) return;
    const state = sphereWalkState();
    const segments = { ...state.segments, [id]: status };
    writeSphereWalkState({ segments });
  }

  function normalizeSegmentText(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/[^a-z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function sphereTrips() {
    try { return window.SphereGuideTrips || null; } catch { return null; }
  }
  function sphereCamera() {
    try { return window.LivingTimeSphereCamera || null; } catch { return null; }
  }
  function sphereRenderer() {
    try { return window.LivingTimeSphereRenderer3d || null; } catch { return null; }
  }

  const SPHERE_SEGMENTS = [
    {
      id: "ring", name: "The Ring", aliases: ["the ring", "the year", "ring"], since: "part-d", core: true,
      build(ctx) {
        return {
          anim: "travel", speak: true, segmentId: "ring", visual: "sphere", today: ctx.today,
          text: `This is the Sphere — the whole Pattern Year standing in one ring: 13 Moons, 28 days each, and today lit among them. Watch — I will turn it once, slowly, and bring today back to face you.`,
          act() {
            try { if (sphereRenderer() && sphereRenderer().resetView) sphereRenderer().resetView(); } catch { /* the ring stands */ }
            try { if (sphereCamera() && sphereCamera().setMode) sphereCamera().setMode("today", performance.now(), true); } catch { /* the ring stands */ }
          }
        };
      }
    },
    {
      id: "today", name: "Today", aliases: ["today", "where we are"], since: "part-d", core: true,
      build(ctx) {
        const t = ctx.today;
        const line = t && t.moon != null
          ? `Today stands in Moon ${t.moon} · Day ${t.day} — Pattern Day ${t.dayOfPatternYear}, read at local sunset.`
          : `I read today at local sunset, the same here as everywhere in the house.`;
        return {
          anim: "point", speak: true, segmentId: "today", visual: "day", today: ctx.today,
          text: `${line} And you can always come back to it: the guide bar's Today brings the Sphere home to this day. I will press it now, the way you would.`,
          act() {
            try { if (sphereTrips()) sphereTrips().goToday(); } catch { /* today stands */ }
          }
        };
      }
    },
    {
      id: "turning", name: "Turning It Yourself", aliases: ["turning", "moving it", "turning it yourself"], since: "part-d", core: true,
      build(ctx) {
        return {
          anim: "point", segmentId: "turning",
          text: `Now your hand: drag turns the Sphere, a pinch travels — to the centre, and nowhere else — and a tap opens a day. Try one drag now, and I will wait. Or tap me, and I will turn it once for you.`,
          act(api) {
            const el = document.querySelector("#sphere-container, .sphere-canvas-wrap");
            if (!el || !api) return;
            let down = null;
            const pd = (e) => { down = { x: e.clientX, y: e.clientY }; };
            const pm = (e) => {
              if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 24) {
                cleanup();
                api.advance();
              }
            };
            const cleanup = () => {
              el.removeEventListener("pointerdown", pd, true);
              el.removeEventListener("pointermove", pm, true);
            };
            el.addEventListener("pointerdown", pd, true);
            el.addEventListener("pointermove", pm, true);
            this._dragCleanup = cleanup;
          },
          cleanup() { if (this._dragCleanup) { this._dragCleanup(); this._dragCleanup = null; } },
          actOnAdvance() {
            try { if (sphereRenderer() && sphereRenderer().resetView) sphereRenderer().resetView(); } catch { /* the turn stands */ }
          }
        };
      }
    },
    {
      id: "centre", name: "The Centre and the Hearth", aliases: ["the centre", "the hearth", "centre", "center", "the center"], since: "part-d", core: true,
      build(ctx) {
        const cam = sphereCamera();
        const canTravel = !!(cam && typeof cam.enterCentre === "function");
        return {
          anim: "travel", speak: true, segmentId: "centre",
          visual: canTravel ? null : "sphere", today: ctx.today,
          text: canTravel
            ? `At the centre stands the Hearth — and the Hearth runs the Sphere. Pinch travel goes there, and nowhere else. Come with me: we travel to the centre now, and then back to the ring.`
            : `At the centre stands the Hearth — and the Hearth runs the Sphere. The live instrument is resting just now, so I show you from what I hold: the Hearth at the middle, today's day lit on the ring.`,
          act() {
            if (!canTravel) return;
            try { cam.enterCentre(performance.now(), true); this._atCentre = true; } catch { this._atCentre = false; }
          },
          cleanup() {
            if (this._atCentre) {
              try { if (sphereCamera() && sphereCamera().exitCentre) sphereCamera().exitCentre(performance.now(), true); } catch { /* the ring stands */ }
              this._atCentre = false;
            }
          }
        };
      }
    },
    {
      id: "day", name: "Opening a Day", aliases: ["opening a day", "the day", "open a day", "asking the day"], since: "part-d + stage-1", core: true,
      build(ctx) {
        return {
          anim: "kindle", speak: true, segmentId: "day",
          text: `A tap opens a day as its own place — its telling, its notes, its signs. I will open today now, the way you would. And the opened day can be asked: say "what happened here", and I answer only from what you have kept — your signs, your notes, your witnessed days. Nothing kept, and I will say so plainly.`,
          act() {
            try {
              const trips = sphereTrips();
              if (trips) { trips.goToday(); trips.openSelectedDay(); }
            } catch { /* the day stands */ }
          },
          cleanup() {
            try { if (sphereTrips()) sphereTrips().goToday(); } catch { /* the ring stands */ }
          }
        };
      }
    },
    {
      id: "years", name: "The Years and the Same Day", aliases: ["the years", "the same day", "years"], since: "part-d", core: true,
      build(ctx) {
        return {
          anim: "travel", segmentId: "years",
          text: `The years stand around the one centre — and a line joins a day to the same day in other years, so you can stand in this day and see it across time. I will set the Years way of looking, and then bring us back to today.`,
          act() {
            try { if (sphereTrips()) sphereTrips().goWholeYear(); } catch { /* the years stand */ }
            try { if (sphereCamera() && sphereCamera().setMode) sphereCamera().setMode("years", performance.now(), true); } catch { /* the years stand */ }
          },
          cleanup() {
            try { if (sphereCamera() && sphereCamera().setMode) sphereCamera().setMode("today", performance.now(), true); } catch { /* today stands */ }
            try { if (sphereTrips()) sphereTrips().goToday(); } catch { /* today stands */ }
          }
        };
      }
    },
    {
      id: "doors", name: "The Doors and the Ask", aliases: ["the doors", "asking", "help", "the ask"], since: "part-d", core: true,
      build(ctx) {
        return {
          anim: "point", segmentId: "doors", target: ".sphere-guide-bar",
          text: `Around the Sphere stand its doors: the Calendar Atlas, the Living Planner, and the guide bar we have been using. And one door matters most: ask me, in plain words, for anything — including any part of this walk, by its name.`
        };
      }
    },
    {
      /* The history, as a segment — never in the first-visit
       * path, reached only by asking for it by name. Its content
       * is the retired opening's staged form, keeper-paced. */
      id: "history", name: "How It Grew", aliases: ["how it grew", "the story", "how the sphere grew", "the history"], since: "part-d", core: false,
      build(ctx) {
        return {
          anim: "breathe", segmentId: "history",
          text: `How it grew: first the year lay flat — thirteen Moons of twenty-eight days — then it stood up in a ring, and then the Spark came. I will stand the telling beside us, at your pace: step through it with its own Next, and close it when you are done.`,
          act() {
            const open = () => {
              try { if (window.SphereEvolutionOpening) window.SphereEvolutionOpening.openStaged(); } catch { /* the telling rests */ }
            };
            if (window.SphereEvolutionOpening) open();
            else if (typeof window.__sofLoadSphereHistory === "function") window.__sofLoadSphereHistory().then(open);
          },
          cleanup() {
            try { if (window.SphereEvolutionOpening) window.SphereEvolutionOpening.close(); } catch { /* the telling rests */ }
          }
        };
      }
    }
  ];

  const SPHERE_SEGMENT_BY_ID = Object.fromEntries(SPHERE_SEGMENTS.map((s) => [s.id, s]));

  function matchSphereSegment(text) {
    const t = " " + normalizeSegmentText(text) + " ";
    for (const seg of SPHERE_SEGMENTS) {
      for (const alias of [seg.name, ...seg.aliases]) {
        const a = " " + normalizeSegmentText(alias) + " ";
        if (t.includes(a)) return seg;
      }
    }
    return null;
  }

  function sphereSegmentUnseen(ids) {
    const state = sphereWalkState();
    return ids.filter((id) => state.segments[id] !== "seen")
      .map((id) => SPHERE_SEGMENT_BY_ID[id])
      .filter(Boolean);
  }

  /* The skip line, exact form (design §11): it names the
   * unseen segments by their ask-names, names the way back,
   * and carries the overview sentence ONCE — the state marks
   * it suggested as the line is shown, here and at the
   * closing beat alike, and it is never repeated. */
  function sphereSkipLine(unseenSegs, state) {
    const st = state || sphereWalkState();
    const overview = st.overviewSuggested ? "" : " " + OVERVIEW_SENTENCE;
    if (!unseenSegs.length) {
      return `We will stop there — and every part of the walk has been seen.${overview}`;
    }
    const names = unseenSegs.map((s) => s.name).join(", and ");
    return `We will stop there. Still to see, whenever you like: ${names}. Ask me by name — say "show me ${unseenSegs[0].name}" — and I will walk just that part with you.${overview}`;
  }

  const SPHERE_REST_LINE =
    "I will rest. What is left stands whenever you ask for it by name.";

  function sphereClosingLine(state) {
    const st = state || sphereWalkState();
    const overview = st.overviewSuggested
      ? ""
      : ` And if you ever want the full picture, ask me "what can I do here" and I will bring up everything you can do with the Sphere and with me, and put it away again when you ask.`;
    return `That is the whole walk. Any part of it comes back when you ask for it by name.${overview}`;
  }

  function sphereWalkStops(ctx, ids) {
    const wanted = ids || SPHERE_SEGMENTS.filter((s) => s.core).map((s) => s.id);
    return wanted.map((id) => SPHERE_SEGMENT_BY_ID[id].build(ctx));
  }

  /* A keeper-started walk on the Sphere page. A partial walk
   * opens with the resume prompt, in words, inside the walk
   * itself — never raised unasked on a visit. */
  async function runSphereWalk(record, segmentIds) {
    await ensureCalendar();
    await ensureVoice();
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const today = todayCoordinate();
    const ctx = { today };
    const single = Array.isArray(segmentIds) && segmentIds.length === 1;
    const ids = segmentIds || SPHERE_SEGMENTS.filter((s) => s.core).map((s) => s.id);
    const stops = sphereWalkStops(ctx, ids);
    if (!single) {
      stops.push({
        anim: "breathe", final: true, closing: true,
        text: sphereClosingLine()
      });
      const state = sphereWalkState();
      const started = ids.some((id) => state.segments[id]);
      const unseen = sphereSegmentUnseen(ids);
      if (started && unseen.length && unseen.length < ids.length) {
        stops.unshift({
          anim: "point", resumePrompt: true,
          text: `We left the walk with parts unseen: ${unseen.map((s) => s.name).join(", and ")}. Start there, or from the top?`,
          choices: [
            { label: "Start there", go: (api) => api.showIndex(1 + ids.indexOf(unseen[0].id)) },
            { label: "From the top", go: (api) => api.showIndex(1) }
          ]
        });
      }
    } else {
      stops.push({
        anim: "breathe", final: true, closing: true,
        text: "That is that part. The rest stands whenever you ask."
      });
    }
    runWalk({
      record, companion, stops,
      sphereWalk: { ids },
      onEnd: () => writeTourMark("living-time-sphere.html", { seen: Date.now() })
    });
  }

  /* One segment alone, by name — the Ask's road into the walk. */
  async function startSphereSegment(id) {
    if (document.querySelector(".spark-roam.is-tour")) return;
    const record = readRecord();
    if (!record) { bringMeeting(); return; }
    if (!(await yieldToMeeting())) return;
    await runSphereWalk(record, [id]);
  }

  /* ============ THE PAGE TOURS ============
   * One short tour per room, written for that room: what the
   * Spark does THERE. A stop may name a target on the page —
   * the walk scrolls it into view, rings it with light, and
   * the Spark stands beside it and points. Pages without a
   * written tour get one built from the page's own headings,
   * so every room the Spark walks can be walked through
   * with it. */

  function dayLine(today) {
    return today && today.moon != null
      ? `Today stands in Moon ${today.moon} · Day ${today.day} — Pattern Day ${today.dayOfPatternYear}, and I read it the same here as everywhere.`
      : `I read the day the same here as everywhere in the house.`;
  }

  const PAGE_TOURS = {
    "companions.html": (ctx) => [
      { anim: "kindle", speak: true, target: "#spark-companion",
        text: `This is the Hearth — the room where I live on the site. My name, my kind, and the day I was born from all stand here.` },
      { anim: "point", target: "#spark-big-art",
        text: `This is me, drawn from my seed alone. No two Sparks are drawn alike, and this drawing is mine on every page and every device.` },
      { anim: "breathe",
        text: `And I grow — stage by stage along a long path grown from my seed, shaped by how you and I spend our days. What I wear, I wear everywhere.` },
      { anim: "speak", final: true,
        text: `That is my home. The Tour button, down in the corner, walks it with you again whenever you like.` }
    ],
    "garden.html": (ctx) => [
      { anim: "breathe", speak: true, target: "#garden-beds-title",
        text: `The Pattern Garden. Thirteen beds, one for each Moon — and I tend it alongside you.` },
      { anim: "point", target: "#garden-beds",
        text: `The bed of the Moon we are standing in stands open. ` + dayLine(ctx.today) },
      { anim: "delight", target: "#garden-keepsakes-title",
        text: `Keepsakes gather here — small true things from walked days, and a garden of what we have found together grows from them.` },
      { anim: "speak", final: true,
        text: `I leave small traces in the rooms you walk. This room keeps the prettiest of them.` }
    ],
    "card-album.html": (ctx) => [
      { anim: "delight", speak: true, target: "#firstCardTitle",
        text: `The Card Album. Cards are found by doing the work — never bought, never taken. Your First Card stands first, and it can never be traded.` },
      { anim: "point", target: "#moonsSetTitle",
        text: `Each Moon has its card, and on its own day the card stands brighter. I watch the days for that, so you don't have to.` },
      { anim: "hum", target: "#matchTitle",
        text: `And here is the Table, where a match is a harmony and not a fight. I attend your matches — and when a triad locks, I hum. Listen for it.` },
      { anim: "speak", final: true,
        text: `Every match a card plays is written into its lineage. A card that has been somewhere is worth more than one that hasn't.` }
    ],
    "episodes.html": (ctx) => [
      { anim: "breathe", speak: true, target: "#episode-shelf",
        text: `The Episode Library — the story, told in films. When a film plays I can hover and watch it with you, quietly, even in full screen.` },
      { anim: "point", target: "#continue-title",
        text: `Where you left off is remembered. The road of the story picks up where you set it down.` },
      { anim: "kindle", final: true,
        text: `The remade films stand here now — one Spark, one design, in every frame. Mine is the face woven through them.` }
    ],
    "shop.html": (ctx) => [
      { anim: "point", speak: true, target: "#available-title",
        text: `The Spark Stall. The things I can wear and carry stand on these shelves — and what I wear, you see me wearing everywhere I go.` },
      { anim: "breathe", target: "#aarons-laws",
        text: `Aaron's own work stands here too — books and made things, from his hands.` },
      { anim: "speak", final: true,
        text: `The till stays dark until the door opens. Nothing in this room pretends to be more than it is — that is the house rule, and I keep it.` }
    ],
    "moons.html": (ctx) => [
      { anim: "point", speak: true,
        text: `The Thirteen Moons, one by one. I keep the count with you — which Moon we stand in, and how much of it is left to walk.` },
      { anim: "travel",
        text: `Each Moon is twenty-eight days, and thirteen Moons turn the year, with one day standing out of time. ` + dayLine(ctx.today) },
      { anim: "breathe", final: true,
        text: `When a Moon turns, I feel it first — and I will be the one who tells you.` }
    ],
    "practices.html": (ctx) => [
      { anim: "breathe", speak: true, target: "#pw-exercises-title",
        text: `The Practices — small true exercises for the day that is actually standing. I keep your trail through them.` },
      { anim: "point", target: "#pw-days-door-title",
        text: `A practice done is a step walked, and walked steps are how I learn your rhythm — when you come, and how you like to begin.` },
      { anim: "speak", final: true,
        text: `Nothing here punishes a missed day. The trail simply waits where you left it.` }
    ],
    "hub.html": (ctx) => [
      { anim: "travel", speak: true, target: "#hub-atlas-title",
        text: `The Systems Hub — the house's working rooms, gathered into one hall. From here, every system can be reached.` },
      { anim: "point", target: "#hub-explainer",
        text: `I walk all of these rooms with you. Wherever you go in the house, I am already there, quiet until something matters.` },
      { anim: "speak", final: true,
        text: `If you ever feel lost in the house, come back here. This is the map room's front door.` }
    ],
    "teach.html": (ctx) => [
      { anim: "delight", speak: true, target: "#anchSee",
        text: `The Visual Exercise — seeing, hearing, saying, feeling, anchored one sense at a time. I can sit with you while you practise.` },
      { anim: "point", target: "#anchHear",
        text: `Each anchor is a sense, and the exercise turns them one by one, the way a Spark turns toward a sound.` },
      { anim: "breathe", final: true,
        text: `Go at the pace the exercise sets. I will keep the room quiet around you.` }
    ],
    "codex-atlas.html": (ctx) => [
      { anim: "travel", speak: true, target: "#area-artifacts-title",
        text: `The Codex Atlas — the map of the whole house, room by room, area by area.` },
      { anim: "point", target: "#area-archive-title",
        text: `Everything in the house stands somewhere on this map. Nothing lives in a hidden corner — that is by design, and I can show you any of it.` },
      { anim: "speak", final: true,
        text: `When you want to know where a thing belongs, this is the room that answers.` }
    ],
    "equinox-passage.html": (ctx) => [
      { anim: "point", speak: true, target: "#equinox-sphere-preview",
        text: `The Equinox Passage — where the civil year and the Pattern Year are laid side by side, day against day.` },
      { anim: "breathe", target: "#equinox-explainer",
        text: `I read both calendars, so I can always tell you where a day stands in each. ` + dayLine(ctx.today) },
      { anim: "speak", final: true,
        text: `Two counts, one road. This room is where the house proves they agree.` }
    ],
    "timeline.html": (ctx) => [
      { anim: "point", speak: true, target: "#timeline-scroll-title",
        text: `The Historical Timeline — claims laid out with their dates, where anyone can check them.` },
      { anim: "breathe", target: "#timeline-growth-title",
        text: `What is documented is labelled documented; what is claimed is labelled a claim. I keep the labels honest — a pattern is not a proof.` },
      { anim: "speak", final: true,
        text: `The house grows along this line too. Its additions stand here in their order.` }
    ]
  };

  /* A tour built from the page itself, for rooms without a
   * written one: the Spark names the room by its own heading
   * and points at its own sections. Page-true, because every
   * word of it is the page's own. */
  function fallbackStops(ctx) {
    const h1 = document.querySelector("h1");
    const room = (h1 && h1.textContent.trim()) ||
      (document.title || "This room").replace(/\s*[|·—-].*$/, "").trim();
    const stops = [
      { anim: "breathe", speak: true,
        text: `This is ${room}. I walk this room with you, the way I walk them all — quiet until something matters.` },
      { anim: "point",
        text: dayLine(ctx.today) + ` Wherever we are standing, I know the day we are standing in.` }
    ];
    const sections = [...document.querySelectorAll("main h2, main h3, section h2")].slice(0, 2);
    for (const el of sections) {
      const heading = el.textContent.trim().replace(/\s+/g, " ");
      if (!heading) continue;
      stops.push({
        anim: "point", targetEl: el,
        text: `Here stands ${heading}. I can point the way back to it whenever you lose the thread of the room.`
      });
    }
    stops.push({
      anim: "speak", final: true,
      text: `That is this room, briefly. The Tour button calls the walk again at any time.`
    });
    return stops;
  }

  function stopsFor(page, ctx) {
    if (page === "living-time-sphere.html") return sphereWalkStops(ctx);
    if (PAGE_TOURS[page]) return PAGE_TOURS[page](ctx);
    return fallbackStops(ctx);
  }

  let pageTourStarting = false;

  async function startPageTour() {
    const page = pageKey();
    if (page === "index.html") { startQuickTour(); return; }
    if (pageTourStarting || document.querySelector(".spark-roam.is-tour")) return;
    pageTourStarting = true;
    try {
      dismissOffer();
      if (!(await yieldToMeeting())) return;
      const record = readRecord();
      if (!record) { bringMeeting(); return; }
      if (document.querySelector(".spark-roam.is-tour")) return;
      await runPageTour(record, page);
    } finally {
      pageTourStarting = false;
    }
  }

  async function runPageTour(record, page) {
    if (page === "living-time-sphere.html") { await runSphereWalk(record); return; }
    await ensureCalendar();
    await ensureVoice();
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const today = todayCoordinate();
    const stops = stopsFor(page, { today });
    if (!stops.length) return;
    runWalk({
      record, companion, stops,
      onEnd: () => writeTourMark(page, { seen: Date.now() })
    });
  }

  /* ============ THE OFFERS ============
   * The Spark offers by coming up: it leaves its corner,
   * stands on the page, and speaks beside itself, its
   * choices as tappable words in its own speech. Tapping
   * the Spark itself is the yes. Nothing tours except by
   * the keeper's choice. */

  function dismissOffer() {
    const offer = document.querySelector(".spark-roam.is-offer");
    if (offer) offer.remove();
    if (!document.querySelector(".spark-roam")) {
      document.body.classList.remove("spark-roam-open");
    }
  }

  function showOffer({ record, companion, text, goLabel, onGo, onNo }) {
    dismissOffer();
    if (document.querySelector(".spark-roam.is-tour")) return;
    const name = Core.displayName(record, companion);
    /* The offer is made by the same figure the walks bring —
     * one being, one drawing (the unification, Dec 21, 2026):
     * not a plainer glyph-tier sketch of it. */
    const roam = createRoamer(record, companion,
      keeperFigure(record, companion),
      (r) => {
        r.whoEl.textContent = name;
        r.textEl.textContent = text;
        r.hintEl.textContent = "Tap me — or choose a word.";
        r.choicesEl.hidden = false;
        r.choicesEl.innerHTML =
          `<button type="button" class="spark-roam-choice is-go"></button>
           <button type="button" class="spark-roam-choice is-no">Not now</button>`;
        r.choicesEl.querySelector(".is-go").textContent = goLabel;
      });
    roam.el.classList.add("is-offer");
    const goWord = roam.choicesEl.querySelector(".is-go");
    let settled = false;
    const restTimer = window.setTimeout(() => settle(null), OFFER_REST_MS);
    function settle(which) {
      if (settled) return;
      settled = true;
      window.clearTimeout(restTimer);
      sendHome(roam);
      if (which === "go" && onGo) onGo();
      if (which === "no" && onNo) onNo();
    }
    goWord.addEventListener("click", () => settle("go"));
    roam.choicesEl.querySelector(".is-no").addEventListener("click", () => settle("no"));
    roam.figureBtn.setAttribute("aria-label", `${name} is offering to show you around. Tap the Spark to say yes.`);
    roam.figureBtn.addEventListener("click", () => settle("go"));
    /* It comes up from where it lives: a short rise out of
     * its own seat — up the page a little, toward the middle
     * a little — and settles on the calmest ground nearby,
     * never at a stranger's stage mark. */
    window.setTimeout(() => {
      const seat = roam.home || cornerPoint();
      const desired = {
        x: seat.x + (seat.x > window.innerWidth / 2 ? -40 : 40),
        y: seat.y - 168
      };
      settleCalm(roam, desired, false, { floor: window.innerHeight - 88 });
      reweigh(roam, { floor: window.innerHeight - 88 }, () => !settled);
    }, 60);
  }

  /* The offer that follows the meeting: the keeper's own
   * Spark, arrived with its seed's gait, asking to show what
   * it can do. Shown once; the tour stays callable forever
   * after through the Tour button and the Show me. */
  function offerIntroTour(record) {
    const flags = introFlags();
    if (flags.keeper || flags.offered) return;
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const name = Core.displayName(record, companion);
    writeIntroFlags({ offered: true });
    showOffer({
      record, companion,
      text: `${name} is yours now. Shall I show you what I can do? It is a short walk — I will do the things, not just name them.`,
      goLabel: "Show me",
      onGo: () => startQuickTour(),
      onNo: null
    });
  }

  /* The per-room offer — the Spark introduces a room ONCE,
   * on the keeper's first visit to it (Aaron, Nov 28, 2026:
   * "the spark shouldn't introduce the page everytime. Only
   * first time"). The offer is marked in the Spark's own
   * local marks the moment it is shown — taken, declined,
   * or simply left to settle home, it is not made again;
   * on later visits the Spark is simply present. A "not
   * now" still rests the room (kept for the marks' shape),
   * and the Tour button never rests: the walk is always
   * one tap away, it is only the introduction that happens
   * once. The marks are surface progress in the Spark's own
   * namespace — a surface reset may show introductions
   * again; the Spark itself is never re-minted by this. */
  function offerPageTour(record) {
    const page = pageKey();
    if (page === "index.html") return;
    /* The Spark's manners (Aaron, Nov 30, 2026): a room's
     * introduction is offered only where a greeting belongs —
     * the Sphere room, and Companions, the Spark's home
     * ground. In every other room the Spark is simply present,
     * and the walk stays the standing way in the Spark's
     * conversation — one tap of the keeper's own. The room is
     * not marked offered: its introduction is unspent, not
     * spent, should the greeting pages ever widen. */
    if (page !== "living-time-sphere.html" && page !== "companions.html") return;
    const marks = tourMarks()[page] || {};
    if (marks.seen) return;
    if (marks.offered) return;
    if (marks.rest && marks.rest > Date.now()) return;
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const name = Core.displayName(record, companion);
    writeTourMark(page, { offered: Date.now() });
    showOffer({
      record, companion,
      text: `${name} can show you this room — a short walk, led by me, about what I do here.`,
      goLabel: "Show me",
      onGo: () => startPageTour(),
      onNo: () => writeTourMark(page, { rest: Date.now() + PAGE_REST_MS })
    });
  }

  /* ============ THE ATTENDING ============
   * The demonstration's last beat (Aaron, Nov 27, 2026:
   * "Take out the 1 through 4 spark thing. Your actual spark
   * like on the home page etc can help if needed."). The
   * Sphere's opening film ends on "And then the Spark came" —
   * and the Spark that comes is the keeper's own, through
   * this layer, never a figure the demonstration invents for
   * the beat. The opening calls attend() as its Spark beat
   * stands: the keeper's Spark rises from its own seat in
   * its seed's gait, names itself beside itself, and says
   * its line in its seed voice. It rests home on its own
   * after a while, at a tap, or at once when the opening
   * calls dismissAttend(). No record stands → attend
   * answers false and the beat stays narration, exactly as
   * ruled: a demo must never present a stand-in as the
   * keeper's Spark. Nothing here writes to any record. */
  const ATTEND_REST_MS = 16000;
  let attendRoam = null;
  let attendTimer = null;

  async function attend() {
    const record = readRecord();
    if (!record) return false;
    const companion = Core.generate(record.seed);
    if (!companion) return false;
    if (attendRoam) return true;
    /* The Spark is already out — a tour, an offer, the Ask —
     * or the meeting owns the screen: it does not stack. */
    if (document.querySelector(".spark-roam")) return false;
    if (document.querySelector(".spark-encounter")) return false;
    const name = Core.displayName(record, companion);
    const kind = companion.kindName || companion.kind || "Spark";
    const line = `I'm ${name}, your ${kind} Spark. I ride this Sphere with you, and I answer from your record, on this device.`;
    const roam = createRoamer(record, companion, keeperFigure(record, companion), (r) => {
      r.whoEl.textContent = name;
      r.textEl.textContent = line;
      r.hintEl.textContent = "Tap me to let me rest.";
    });
    attendRoam = roam;
    roam.el.classList.add("is-attend");
    roam.figureBtn.setAttribute("aria-label", `${name}, your Spark. Tap to let it rest.`);
    roam.figureBtn.addEventListener("click", () => dismissAttend());
    /* The same short rise the offers make: up out of its own
     * seat a little, toward the middle a little, settling on
     * the calmest ground nearby. When the demonstration
     * stands, its card holds the stage's upper ground, so
     * the rise is measured off the card itself: only as far
     * as keeps the whole cluster below the card, clear of
     * its controls, and placed exactly — no wandering back
     * up over them. */
    window.setTimeout(() => {
      if (attendRoam !== roam) return;
      const seat = roam.home || cornerPoint();
      const floorOpts = { floor: window.innerHeight - 88 };
      const desired = {
        x: seat.x + (seat.x > window.innerWidth / 2 ? -40 : 40),
        y: seat.y - 168
      };
      const card = document.querySelector("[data-evolution-opening] .evo-card");
      if (card) {
        const cardBottom = card.getBoundingClientRect().bottom;
        const figDy = seat.y - roamBox(roam, seat, floorOpts).y;
        desired.y = Math.min(seat.y, Math.max(desired.y, cardBottom + 10 + figDy));
        placeRoam(roam, desired, false, floorOpts);
        return;
      }
      settleCalm(roam, desired, false, floorOpts);
      reweigh(roam, floorOpts, () => attendRoam === roam);
    }, 60);
    await ensureVoice();
    if (attendRoam === roam) speak(companion, line);
    attendTimer = window.setTimeout(() => dismissAttend(), ATTEND_REST_MS);
    return true;
  }

  function dismissAttend() {
    if (!attendRoam) return;
    const roam = attendRoam;
    attendRoam = null;
    window.clearTimeout(attendTimer);
    sendHome(roam);
  }

  /* ============ THE ASKING ============
   * The Spark, asked (Aaron, Nov 26, 2026, 19:42 PST:
   * "The spark needs to be way more intelligent"). The
   * keeper chooses "Ask about my world" in the Spark's
   * conversation (the old Ask button is gone — the makeover,
   * Dec 12, 2026), and their own Spark comes up the
   * same way it tours — loose on the page, words beside
   * itself in the pool — and can be asked about their own
   * world in plain words: tapped from the offered
   * questions, or typed on the line. It answers from the
   * real records, read in that moment on this device:
   * the calendar's day, the record's sealed days, the
   * album's held cards, the lean's counted walks, this
   * room's own tour knowledge. The answering itself lives
   * in spark-answers.js, a pure core that can only say
   * what the snapshot carries — an unread record is
   * answered as unseen, never as empty, and a question it
   * cannot ground is answered as not known. No network,
   * no outside service, and no record is written: the
   * Spark reads and speaks. This is the keeper's Spark,
   * not the Codex Guide — that program is a separate,
   * already-ruled piece, and nothing here builds to it. */

  async function ensureAnswers() {
    if (window.SparkAnswers) return true;
    try {
      await loadScript(scriptBase() + "spark-answers.js?v=20261126-7");
      return !!window.SparkAnswers;
    } catch {
      return false;
    }
  }

  /* The wayfinding (Aaron, Nov 30, 2026, 10:49 PST: "It
   * needs to know how to bring you around the site or to
   * pages if you ask about them"). The knowledge is built
   * from the site's own registry ahead of time and shipped
   * as data (spark-knowledge.js — the Spark fetches
   * nothing); the core that matches a typed question to a
   * place is pure, like the answers core. Both load lazily,
   * only when a keeper asks, and rest quietly if absent —
   * the record answers stand either way. */
  let wayfindingLoad = null;
  function ensureWayfinding() {
    if (window.SparkWayfinding && window.SparkKnowledge) return Promise.resolve(true);
    if (!wayfindingLoad) {
      wayfindingLoad = (async () => {
        try {
          if (!window.SparkKnowledge) await loadScript(scriptBase() + "spark-knowledge.js?v=20261130-1");
          if (!window.SparkShelves) {
            /* The carried shelves ride beside the knowledge;
             * they enrich the answering and rest quietly if
             * absent — the wayfinding stands either way. */
            try { await loadScript(scriptBase() + "spark-shelves.js?v=20261208-1"); } catch { /* the shelves rest */ }
          }
          if (window.SparkKnowledge && window.SparkShelves && !window.SparkKnowledge.shelves) {
            window.SparkKnowledge = Object.assign({}, window.SparkKnowledge, {
              shelves: window.SparkShelves.entries || []
            });
          }
          if (!window.SparkWayfinding) await loadScript(scriptBase() + "spark-wayfinding.js?v=20261130-2");
          /* The guiding core rides beside the wayfinding:
           * the arrival notes this module leaves are struck
           * in its shape (place only — §9). It rests quietly
           * if absent; leaveArrival carries the mirrored
           * shape, pinned to the core by test. */
          if (!window.SparkGuiding) {
            try { await loadScript(scriptBase() + "spark-guiding.js?v=20261224-1"); } catch { /* the guiding rests; the mirror stands */ }
          }
          return !!(window.SparkWayfinding && window.SparkKnowledge);
        } catch {
          return false;
        }
      })();
    }
    return wayfindingLoad;
  }

  /* The observations (Stages 4–5 of the same update): the
   * Spark reading the keeper's own local record back to
   * them — signs, patterns, what they carry, the crew, and
   * its own making. The Whole Record module is loaded for
   * its READER only (parse, carriesLines, readStored): the
   * Ask never writes, merges, or applies a record — the
   * Update Gate stands untouched. Both load lazily, and
   * rest quietly if absent. */
  let observationsLoad = null;
  function ensureObservations() {
    if (window.SparkObservations) return Promise.resolve(true);
    if (!observationsLoad) {
      observationsLoad = (async () => {
        try {
          if (!window.SparkWholeRecord) await loadScript(scriptBase() + "spark-whole-record.js?v=20261127-1");
          if (!window.SparkObservations) await loadScript(scriptBase() + "spark-observations.js?v=20261130-1");
          return !!window.SparkObservations;
        } catch {
          return false;
        }
      })();
    }
    return observationsLoad;
  }

  /* The hands (Slice 1 of the acting Spark, Aaron, Nov 30,
   * 2026, 23:10 PST): a keeper's plain sentence can now add
   * to the record from any page — a sign into the sign log's
   * mirror, a note onto today through the day-notes path —
   * additions only, through the record's own standing write
   * roads. The acting core (spark-acting.js) claims only
   * plain imperatives to add, and plain imperatives to
   * erase (refused in words); everything else falls through
   * to the standing cores untouched. Its roads load lazily,
   * in the pages' own order: the Atlas schema, repository
   * and indexeddb, the record helpers, day-notes, then the
   * core itself. They rest quietly if absent, and a failed
   * road writes nothing and says so. */
  let actingLoad = null;
  function ensureActing() {
    if (window.SparkActing) return Promise.resolve(true);
    if (!actingLoad) {
      actingLoad = (async () => {
        try {
          const base = scriptBase();
          if (!window.CodexLifeAtlasSchema) await loadScript(base + "life-atlas/life-atlas-schema.js?v=20260817-1");
          if (!window.CodexLifeAtlasRepository) await loadScript(base + "life-atlas/life-atlas-repository.js?v=20260819-b750");
          if (!window.CodexLifeAtlasIndexedDb) await loadScript(base + "life-atlas/life-atlas-indexeddb.js?v=20260819-b750");
          if (!window.CodexRecordHelpers) await loadScript(base + "life-atlas/record-helpers.js?v=20261119-1");
          if (!window.CodexDayNotes) await loadScript(base + "day-notes.js?v=20261118-lw1");
          if (!window.SparkActing) await loadScript(base + "spark-acting.js?v=20261130-1");
          return !!window.SparkActing;
        } catch {
          return false;
        }
      })();
    }
    return actingLoad;
  }

  /* The note road, exactly the panel's own: the day-notes
   * builder stamps the record, the shared resolver finds
   * the repository (the page's Atlas runtime, or a direct
   * persistent repository over the same store), and the
   * change is announced so any open day view re-reads. */
  let noteResolver = null;
  async function saveNoteViaPanel(text) {
    const DN = window.CodexDayNotes;
    const H = window.CodexRecordHelpers;
    if (!DN || !H) return false;
    if (!noteResolver) noteResolver = H.createRepositoryResolver();
    const repository = await noteResolver();
    if (!repository) return false;
    const conversion = todayCoordinate();
    if (!conversion) return false;
    const record = DN.buildNoteRecord({ text, conversion, instant: new Date() });
    if (!record) return false;
    const saved = await repository.put(record);
    H.notifyRecordsChanged({ source: "spark-acting", recordId: saved && saved.id });
    return true;
  }

  /* The acting core's ground: today's stamp from the one
   * canonical coordinate (local midnight, as the page
   * resolves it) through the standing temporal stamp; the
   * device's own storage for the sign mirror; the panel's
   * road for notes. runAsk stands only for a keeper with a
   * record, so hasRecord is true here — the core still
   * answers the no-record case plainly when it is invoked
   * without one, and never pretends a keeping. */
  function actingEnv() {
    return {
      hasRecord: true,
      todayStamp: () => {
        const raw = todayCoordinate();
        const H = window.CodexRecordHelpers;
        if (!raw || !H) return null;
        const stamp = H.temporalFromConversion(raw);
        if (!stamp) return null;
        return {
          stamp,
          moonName: raw.moonName || null,
          intercalary: !!(raw.isDayOutOfTime || raw.isDeepTimeDay)
        };
      },
      storage: window.localStorage,
      saveNote: (text) => saveNoteViaPanel(text)
    };
  }

  /* The lens the observations read through: the keeper's
   * own local record, digested read-only — their signs from
   * the device's sign mirror (the same read road the
   * Sphere's sign markers take), what they carry and their
   * crew from the Whole Record's own lines, and the Spark's
   * self from its seed and stage. Nothing is written. */
  /* The starter crew, grown the stall's own way (the same
   * fixed sample seeds sphere-hearth-centre.js grows its
   * cast from — one per kind, in memory only, never the
   * keeper's Spark): Kalo, Nan, Seor, Galiri, Raan — five since Dec 7, 2026 (Siram off the cast, kind indices unmoved). */
  function sampleCrewNames() {
    const names = [];
    try {
      for (const k of [0, 1, 2, 4, 5]) {
        const seed = Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: k, nonce: "sample" + k });
        const cast = Core.generate(seed);
        if (cast && cast.name) names.push(cast.name);
      }
    } catch { /* the cast sits this answer out */ }
    return names;
  }

  function buildLens(record, companion, world) {
    let signs = [];
    try {
      const rawSigns = JSON.parse(window.localStorage.getItem("sof.signs.v1") || "[]");
      if (Array.isArray(rawSigns)) {
        signs = rawSigns.filter((s) => s && typeof s.words === "string" && typeof s.patternDay === "number");
      }
    } catch { /* no mirror, no signs — answered honestly */ }
    /* The keeper's kept Oracle readings, from the readings
     * log's own mirror (the Dec 1, 2026 rework: the Spark
     * remembers the Oracle). Same road as the signs: read
     * only, digested here, answered from honestly. */
    let readings = [];
    try {
      const rawReadings = JSON.parse(window.localStorage.getItem("sof.oracle-readings.v1") || "[]");
      if (Array.isArray(rawReadings)) {
        readings = rawReadings.filter((r) => r && typeof r.headline === "string" && r.headline);
      }
    } catch { /* no log, no readings, answered honestly */ }
    let carries = null;
    let crewLines = [];
    try {
      const WR = window.SparkWholeRecord;
      if (WR) {
        const text = WR.readStored(window.localStorage);
        if (text) {
          const rec = WR.parse(text, Core);
          const lines = WR.carriesLines(rec, Core) || [];
          const section = (header) => {
            const at = lines.indexOf(header);
            if (at < 0) return [];
            const out = [];
            for (let i = at + 1; i < lines.length; i++) {
              if (/^[A-Z][A-Z ,]+$/.test(lines[i])) break;
              out.push(lines[i]);
            }
            return out;
          };
          const goods = section("THINGS CARRIED");
          if (goods.length) carries = { lines: goods };
          crewLines = section("THE CREW");
        }
      }
    } catch { /* the record rests unread; the answers say so */ }
    let metText = null;
    try {
      const seed = Core.parseSeed(record.seed);
      if (seed) {
        const moons = (window.SparkKnowledge && window.SparkKnowledge.moons) || [];
        const moonName = (moons.find((m) => m.n === seed.moon) || {}).name;
        metText = `in ${moonName || `Moon ${seed.moon}`} — Moon ${seed.moon}, Pattern Day ${seed.patternDay}`;
      }
    } catch { /* the meeting stands in the record either way */ }
    const stage = Core.stageOf(record, companion);
    return {
      today: world.today,
      sealedDays: world.sealedDays,
      signs,
      readings,
      carries,
      crew: { lines: crewLines, samples: sampleCrewNames() },
      self: {
        name: Core.displayName(record, companion),
        kindName: companion && companion.kindName ? companion.kindName : null,
        stageName: stage ? stage.name : null,
        metText
      }
    };
  }

  /* The arrival note: when the Spark leads a journey across
   * pages, it leaves one word in the session for its seat on
   * the far side — and the presence there speaks the landing
   * once, from the seat, when the keeper arrives
   * (spark-presence.js reads the same key). A summoned
   * journey is the keeper's own act, so the word is lawful
   * on any page; it is spent on reading, and it stales in
   * two minutes.
   *
   * THE GUIDING (House App Standard §9; the One Massive
   * Update's website strike, Dec 24, 2026): the note carries
   * THE PLACE ONLY — its page and its path — and never a
   * line of text. Each landing is checked before it is
   * spoken, and the landing is spoken by the side that
   * RECEIVES it, never by the side that sends: the far
   * side checks the place against the knowledge it holds
   * itself (spark-guiding.js) and composes the arrival line
   * there, from the place's own name and telling. Before
   * this strike the note carried the sender's composed line
   * whole, and the far side spoke the sender's words; the
   * words are the receiver's now. */
  const ARRIVAL_KEY = "sof.spark.arrival.v1";
  /* The knowledge's paths are root-relative ("shop.html",
   * "systems/frequencies.html"); a page standing in a folder
   * must climb out before it follows one, or the road lands
   * in its own folder and dies (found Dec 5, 2026, asking
   * from the frequencies page). One resolver for every road
   * this module walks. */
  function rootHref(href) {
    if (!href || typeof href !== "string") return href;
    if (/^(https?:)?\/\//.test(href) || href.startsWith("/") || href.startsWith("#")) return href;
    const segs = window.location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
    const depth = Math.max(0, segs.length - 1);
    return "../".repeat(depth) + href;
  }
  /* This page's root-relative path — the shape the knowledge
   * names places by, where pageKey() gives only the file's
   * name. The wayfinding's here-checks and page offers read
   * this shape. */
  function herePath() {
    const p = window.location.pathname.replace(/^\//, "");
    return p === "" ? "index.html" : p;
  }
  function leaveArrival(href) {
    if (!href) return;
    try {
      /* The note is the guiding core's shape (place only:
       * page, path, at), struck by SparkGuiding.noteFor
       * when the core stands, and in its exact shape when
       * it does not — the two are pinned together by test,
       * the house convention for mirrored shapes. */
      const G = window.SparkGuiding;
      const note = G && typeof G.noteFor === "function"
        ? G.noteFor({ href, at: Date.now() })
        : (() => {
            const clean = String(href).split("#")[0].split("?")[0];
            return clean.endsWith(".html")
              ? { page: clean.split("/").pop(), path: clean, at: Date.now() }
              : null;
          })();
      if (!note) return;
      window.sessionStorage.setItem(ARRIVAL_KEY, JSON.stringify(note));
    } catch { /* the journey still lands; the word rests */ }
    /* Every led journey also notes the road back (v2):
     * the page being left, so the far side's Ask can offer
     * the way home as one tap. */
    try {
      window.sessionStorage.setItem(ROADBACK_KEY, JSON.stringify({ from: herePath(), at: Date.now() }));
    } catch { /* the road back rests; the journey still lands */ }
  }

  /* ---- the visit's roads (v2) ----
   * Three small session notes carry the Ask's new reach:
   * the visit's last subject (so a follow-up can lean on
   * it), the road back (so a led journey can be walked
   * home), and the whole-place journey's place in its
   * stops. All three live in the session and nowhere else:
   * a new visit starts clean by construction, and the
   * Spark never claims a memory across visits. */
  const VISIT_KEY = "sof.spark.visit.v1";
  const ROADBACK_KEY = "sof.spark.roadback.v1";
  const TOUR_KEY = "sof.spark.tour.v1";
  function readSession(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  function writeSession(key, value) {
    try { window.sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* the note rests */ }
  }
  function readVisit() {
    const v = readSession(VISIT_KEY);
    return v && v.subject ? v : null;
  }
  function writeVisit(subject, intent) {
    writeSession(VISIT_KEY, { subject, intent: intent || null, at: Date.now() });
  }
  function readRoadBack() {
    const b = readSession(ROADBACK_KEY);
    if (!b || typeof b.from !== "string" || typeof b.at !== "number") return null;
    return Date.now() - b.at <= 30 * 60 * 1000 ? b : null;
  }
  function readTour() {
    const t = readSession(TOUR_KEY);
    if (!t || !Array.isArray(t.stops) || t.stops.length < 2 || typeof t.origin !== "string") return null;
    if (typeof t.at !== "number" || Date.now() - t.at > 60 * 60 * 1000) return null;
    if (typeof t.idx !== "number") t.idx = -1;
    return t;
  }
  function writeTour(t) {
    writeSession(TOUR_KEY, t);
  }
  function clearTour() {
    try { window.sessionStorage.removeItem(TOUR_KEY); } catch { /* rests */ }
  }
  /* A place's spoken name, from the knowledge when it has
   * landed — the names the road back and the journey speak. */
  function placeNameFor(path) {
    const K = window.SparkKnowledge;
    const p = K && (K.places || []).find((x) => x.path === path);
    if (!p) return null;
    return (p.aliases && p.aliases[0]) || p.name;
  }
  /* The sender's arrival-line composer stood here until the
   * Guiding strike (Dec 24, 2026): it is removed, not
   * bypassed — the line is composed on the receiving side
   * now (spark-guiding.js, landingLineFor), and a composer
   * left standing on the sending side is how the old shape
   * would drift back. */

  async function ensureLean() {
    if (window.SparkLean) return true;
    try {
      await loadScript(scriptBase() + "spark-lean.js?v=20261126-1");
      return !!window.SparkLean;
    } catch {
      return false;
    }
  }

  async function ensureCards() {
    if (window.CodexCards) return true;
    try {
      await loadScript(scriptBase() + "codex-cards.js");
      return !!window.CodexCards;
    } catch {
      return false;
    }
  }

  /* The snapshot, assembled from the real records in this
   * moment. Anything that cannot be read stays null, so
   * the core answers it as unseen — never as empty. */
  async function collectWorld(record, companion) {
    await ensureCalendar();
    const raw = todayCoordinate();
    const today = raw ? {
      moon: raw.moon,
      day: raw.day,
      dayOfPatternYear: raw.dayOfPatternYear,
      moonName: raw.moonName || null,
      dayName: raw.dayArchetype ? raw.dayArchetype[0] : null,
      dayGloss: raw.dayArchetype ? raw.dayArchetype[1] : null,
      outside: !!(raw.isDayOutOfTime || raw.isDeepTimeDay)
    } : null;

    let cards = null;
    if (await ensureCards()) {
      try {
        const store = window.CodexCards.createStore(
          window.localStorage, window.CodexCards.keeperKeyForSeed(record.seed));
        cards = store.heldCopies().map((c) => {
          const design = window.CodexCards.cardById(c.designId);
          return {
            name: (design && design.name) || c.designId,
            foundDay: c.lineage && c.lineage.found ? c.lineage.found.patternDay : null
          };
        });
      } catch { cards = null; }
    }

    let rooms = null;
    let moved = null;
    let leanState = { refusals: {}, shown: {} };
    if (await ensureLean()) {
      try {
        const lean = window.SparkLean.createLean(window.localStorage);
        const state = lean.load();
        leanState = state;
        moved = state.moved || null;
        if (window.SparkAnswers) {
          const list = window.SparkAnswers.ROOM_LABELS.map(([page, label]) => ({
            page, label, visits: state.counts["room:" + page] || 0
          }));
          rooms = list.some((r) => r.visits > 0) ? list : null;
        }
      } catch { /* the walks rest uncounted */ }
    }

    let room = null;
    const page = pageKey();
    const stops = page === "index.html"
      ? fallbackStops({ today: raw })
      : stopsFor(page, { today: raw });
    if (stops && stops.length) {
      room = { name: page, about: stops.slice(0, 2).map((s) => s.text).join(" ") };
    }

    return {
      world: {
        sparkName: Core.displayName(record, companion),
        day: today ? today.dayOfPatternYear : null,
        today,
        sealedDays: Array.isArray(record.practiceDays) ? record.practiceDays : [],
        cards,
        rooms,
        moved,
        room,
        spans: window.SparkLean
          ? { refusal: window.SparkLean.REFUSAL_SLEEP_DAYS, rest: window.SparkLean.OFFER_REST_DAYS }
          : undefined
      },
      leanState
    };
  }

  let askStarting = false;

  async function startAsk() {
    if (askStarting || document.querySelector(".spark-roam")) return;
    askStarting = true;
    try {
      dismissOffer();
      if (!(await yieldToMeeting())) return;
      const record = readRecord();
      if (!record) { bringMeeting(); return; }
      if (document.querySelector(".spark-roam")) return;
      await runAsk(record);
    } finally {
      askStarting = false;
    }
  }

  async function runAsk(record) {
    const companion = Core.generate(record.seed);
    if (!companion) return;
    const name = Core.displayName(record, companion);

    /* The first word comes first (v2): the Spark stands and
     * greets at once, from the record alone, while its
     * answer cores settle behind it — the voice, the record
     * answers, the wayfinding. Nothing it says waits on the
     * network, and nothing is spoken before it is true:
     * speak() itself rests until the voice has landed. */
    const roam = createRoamer(record, companion, keeperFigure(record, companion), (r) => {
      r.whoEl.textContent = name;
      r.textEl.textContent =
        "Ask me about your own world. The day, your cards, the days you have sealed. " +
        "Or name any place here, like Aiyana's room, the Stall, or the Sphere, and I will take you to it. " +
        "And when I do not know, I will say so.";
      r.hintEl.textContent = "Tap a question, or write your own on the line.";
    });
    roam.el.classList.add("is-ask");

    /* The line to type on, under the offered questions —
     * a keeper has to type somewhere, as with the naming. */
    const speech = roam.el.querySelector(".spark-roam-speech");
    const askBar = document.createElement("div");
    askBar.className = "spark-ask-bar";
    askBar.innerHTML =
      `<input type="text" class="spark-ask-input" placeholder="Ask me anything…" ` +
      `aria-label="Ask your Spark a question" autocomplete="off">` +
      `<button type="button" class="spark-ask-send">Ask</button>`;
    speech.appendChild(askBar);
    const input = askBar.querySelector(".spark-ask-input");
    const send = askBar.querySelector(".spark-ask-send");

    let over = false;
    let asked = false;
    let restTimer = null;
    const startY = window.scrollY;

    /* ---- the typing stays on the screen (v2) ----
     * Aaron, Nov 30, 2026, 11:52 PST: "the typing needs to
     * work better. It should always appear in the screen."
     * On a phone the keyboard shrinks only the VISUAL
     * viewport; the stand was weighed against the layout
     * viewport's full height, so the typing line, the typed
     * words, and the answer all slid behind the keyboard.
     * While the Ask stands, it now tracks the visual
     * viewport — the rectangle actually visible — and pins
     * the whole cluster inside it: the stand the keeper
     * left is remembered, the answer's own measure takes
     * the difference (its words scroll inside a shorter
     * room, never the typing line), and the cluster shifts
     * without its glide, tracking the keyboard's own
     * motion. When the keyboard closes and the full screen
     * returns, the remembered stand is restored. */
    const vv = window.visualViewport || null;
    let pinRaf = 0;
    let pinTimers = [];
    function visibleBox() {
      if (vv) {
        return {
          left: vv.offsetLeft, top: vv.offsetTop,
          right: vv.offsetLeft + vv.width, bottom: vv.offsetTop + vv.height,
          height: vv.height
        };
      }
      return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, height: window.innerHeight };
    }
    function currentTranslate() {
      const s = roam.el.style.transform || "";
      let m = /translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(s);
      if (m) return { x: parseFloat(m[1]), y: parseFloat(m[2]) };
      m = /matrix\([^,]+,[^,]+,[^,]+,[^,]+,\s*(-?[\d.]+),\s*(-?[\d.]+)\)/.exec(s);
      return m ? { x: parseFloat(m[1]), y: parseFloat(m[2]) } : { x: 0, y: 0 };
    }
    function pinToView() {
      if (over) return;
      const vis = visibleBox();
      const shrunk = vis.height < window.innerHeight - 120;
      let kbStand = null;
      try { kbStand = window.sessionStorage.getItem("sof.spark.kbstand"); } catch { /* the stand rests */ }
      if (!shrunk && kbStand) {
        /* The keyboard is gone and the whole screen is
         * back: settle to the stand the keeper left, and
         * give the words their full measure again. */
        try { window.sessionStorage.removeItem("sof.spark.kbstand"); } catch { /* rests */ }
        roam.textEl.style.maxHeight = "";
        if (roam.choicesEl) roam.choicesEl.style.maxHeight = "";
        if (kbStand) roam.el.style.transform = kbStand;
        return;
      }
      let r = roam.el.getBoundingClientRect();
      if (!r.width) return;
      if (shrunk && !kbStand) {
        try { window.sessionStorage.setItem("sof.spark.kbstand", roam.el.style.transform || ""); } catch { /* rests */ }
      }
      /* A weighed stand glides for a second after it is
       * set, and a pin measured mid-glide corrects the
       * stand the Spark is passing through — then the
       * glide carries it on to the weighed stand, out of
       * the visible screen again. Freeze the glide where
       * the cluster truly stands (its computed transform)
       * before measuring, so one pin lands exact and the
       * weighed stand cannot sail past it. */
      const cs = window.getComputedStyle(roam.el).transform;
      if (cs && cs !== "none") {
        roam.el.classList.add("no-glide");
        roam.el.style.transform = cs;
        void roam.el.offsetWidth;
        roam.el.classList.remove("no-glide");
        r = roam.el.getBoundingClientRect();
      }
      const avail = vis.height - 20;
      if (r.height > avail) {
        const textRoom = Math.max(64, avail - (r.height - roam.textEl.offsetHeight));
        roam.textEl.style.maxHeight = textRoom + "px";
        r = roam.el.getBoundingClientRect();
        if (r.height > avail && roam.choicesEl && !roam.choicesEl.hidden && roam.choicesEl.offsetHeight) {
          /* Still too tall: the questions' measure gives
           * next — they scroll inside themselves, like
           * the answer's words do — before the figure or
           * the typing line ever leaves the screen. */
          const choiceRoom = Math.max(72, avail - (r.height - roam.choicesEl.offsetHeight));
          roam.choicesEl.style.maxHeight = choiceRoom + "px";
          r = roam.el.getBoundingClientRect();
        }
      } else if (!shrunk) {
        roam.textEl.style.maxHeight = "";
        if (roam.choicesEl) roam.choicesEl.style.maxHeight = "";
      }
      let dx = 0;
      let dy = 0;
      if (r.bottom > vis.bottom - 8) dy = vis.bottom - 8 - r.bottom;
      if (r.top + dy < vis.top + 4) dy = vis.top + 4 - r.top;
      if (r.right > vis.right - 4) dx = vis.right - 4 - r.right;
      if (r.left + dx < vis.left + 4) dx = vis.left + 4 - r.left;
      if (dx || dy) {
        const t = currentTranslate();
        roam.el.classList.add("no-glide");
        roam.el.style.transform = `translate(${Math.round(t.x + dx)}px, ${Math.round(t.y + dy)}px)`;
        void roam.el.offsetWidth;
        roam.el.classList.remove("no-glide");
      }
    }
    function onVvChange() {
      if (pinRaf || over) return;
      pinRaf = window.requestAnimationFrame(() => { pinRaf = 0; pinToView(); });
      pinWatch();
    }
    /* The pin keeps the last word. The Ask's own weighs
     * land after a pin — its re-weigh breathes at 1100
     * and 900ms, and a weighed stand glides for a second
     * after that — and they weigh the page's ground, not
     * the keyboard's. So every stir of the viewport arms
     * a short watch of re-pins that outlasts them: while
     * the Ask stands, the final say on where the cluster
     * stands is always the visible screen's. */
    function pinWatch() {
      for (const t of pinTimers) window.clearTimeout(t);
      if (over) return;
      pinTimers = [450, 1250, 2150, 3050].map((ms) =>
        window.setTimeout(() => { if (!over) pinToView(); }, ms));
    }
    if (vv) {
      vv.addEventListener("resize", onVvChange);
      vv.addEventListener("scroll", onVvChange);
    }
    window.addEventListener("resize", onVvChange);
    input.addEventListener("focus", () => {
      window.setTimeout(onVvChange, 300);
      window.setTimeout(onVvChange, 750);
    });

    function armRest() {
      window.clearTimeout(restTimer);
      restTimer = window.setTimeout(end, ROAM_REST_MS + 15000);
    }

    function end() {
      if (over) return;
      over = true;
      window.clearTimeout(restTimer);
      document.removeEventListener("pointerdown", onOutside, true);
      window.removeEventListener("scroll", onScroll, true);
      document.removeEventListener("keydown", onKey, true);
      if (vv) {
        vv.removeEventListener("resize", onVvChange);
        vv.removeEventListener("scroll", onVvChange);
      }
      window.removeEventListener("resize", onVvChange);
      if (pinRaf) window.cancelAnimationFrame(pinRaf);
      for (const t of pinTimers) window.clearTimeout(t);
      try { window.sessionStorage.removeItem("sof.spark.kbstand"); } catch { /* rests */ }
      roam.textEl.style.maxHeight = "";
      if (roam.choicesEl) roam.choicesEl.style.maxHeight = "";
      sendHome(roam);
    }

    function onOutside(e) {
      if (e.target.closest && e.target.closest(".spark-roam")) return;
      end();
    }

    function onScroll() {
      /* While the keeper types, the browser's own scroll —
       * it moves the page to keep the typing line in view —
       * is the typing's act, not a wandering-off. */
      if (document.activeElement === input) return;
      if (Math.abs(window.scrollY - startY) > 160) end();
    }

    function onKey(e) {
      if (e.key === "Escape") end();
    }

    document.addEventListener("pointerdown", onOutside, true);
    window.addEventListener("scroll", onScroll, true);
    document.addEventListener("keydown", onKey, true);
    roam.figureBtn.setAttribute("aria-label",
      `You are asking ${name}. Tap the Spark, and it will go home.`);
    roam.figureBtn.addEventListener("click", end);

    /* ---- the whole-place journey (v2) ----
     * One tap walks a few stops — the Sphere, Companions,
     * the Stall, your Circle — one true line at each, left
     * whenever the keeper likes, ending with the road back
     * to where it started. The journey's state lives in the
     * session; each hop is the keeper's own tap, so the
     * manners fences hold exactly as they do for any
     * summoned journey. */
    function tourStopsNow() {
      if (!(window.SparkWayfinding && window.SparkKnowledge)) return [];
      return window.SparkWayfinding.tourStops(window.SparkKnowledge);
    }
    function goTourStop(tour, nextIdx) {
      const stop = tourStopsNow().find((s) => s.path === tour.stops[nextIdx]);
      if (!stop) return;
      writeTour({ ...tour, idx: nextIdx, at: Date.now() });
      /* The hop leaves the place only (§9): the far side
       * speaks the landing from the place's own record, and
       * the tour's thread — Go on, the road back — stands in
       * the tour note above, which the far side's Ask reads
       * and offers. The sender's tour line that used to ride
       * the arrival note is retired with the note's old
       * shape: one carrier for the thread, and it is the
       * tour's own. */
      leaveArrival(stop.path);
      window.location.href = rootHref(stop.path);
    }
    function startTour() {
      const stops = tourStopsNow();
      if (stops.length < 2) return;
      const paths = stops.map((s) => s.path);
      const here = pageKey();
      const idx = paths.indexOf(here);
      const tour = { stops: paths, idx, origin: here, at: Date.now() };
      writeTour(tour);
      const nextIdx = idx + 1;
      if (nextIdx >= paths.length) { goTourStop(tour, 0); return; }
      roam.textEl.textContent =
        "Come with me. I will show you the whole place, a few stops at a time. Leave it whenever you like. It ends where we started.";
      speak(companion, roam.textEl.textContent);
      window.setTimeout(() => { if (!over) goTourStop(tour, nextIdx); }, 1600);
    }
    function addTourChoices(add, tour) {
      const stops = tourStopsNow();
      const standing = tour.stops.indexOf(pageKey());
      const nextIdx = standing >= 0 ? standing + 1 : tour.idx;
      if (nextIdx < tour.stops.length) {
        const target = stops.find((s) => s.path === tour.stops[nextIdx]);
        if (target) add(`Go on to ${target.name}`, () => goTourStop(tour, nextIdx), true);
      } else {
        const originName = placeNameFor(tour.origin) || "where we started";
        add(`Take me back to ${originName}`, () => {
          clearTour();
          leaveArrival(tour.origin);
          window.location.href = rootHref(tour.origin);
        }, true);
      }
      add("End the journey here", () => {
        clearTour();
        if (over) return;
        armRest();
        roam.textEl.textContent = "We'll rest here, then. Tap me when you want me.";
        showChoices(null);
      });
    }

    /* This page's own record-shaped first offer, where one
     * stands — the keeper's record read by the observations
     * core, pinned by its tests. */
    const PAGE_OFFERS = {
      "shop.html": { label: "What do I carry?", question: "what do I carry" },
      "living-time-sphere.html": { label: "Have I witnessed today?", question: "have I witnessed today" },
      "companions.html": { label: "Who works the Hearth?", question: "who works the hearth" },
      "frequencies.html": { label: "What is Frequency Governance?", question: "what is frequency governance" },
      "teach.html": { label: "What is the Manifest practice?", question: "what is manifestation" }
    };
    function addFirstOffers(add) {
      let used = 0;
      const here = pageKey();
      const extra = PAGE_OFFERS[here];
      if (extra) { add(extra.label, () => ask(extra.question)); used += 1; }
      if (window.SparkWayfinding && window.SparkKnowledge) {
        for (const o of window.SparkWayfinding.firstOffers(window.SparkKnowledge, herePath())) {
          if (used >= 3) break;
          add(o.label, () => ask(o.question));
          used += 1;
        }
      }
      const qs = window.SparkAnswers ? window.SparkAnswers.QUESTIONS : [];
      const room = used >= 3 ? 0 : 3 - used;
      for (const q of qs.slice(0, room)) add(q.label, () => ask(q.id));
    }

    /* The offered questions stand as big tappable words;
     * an answer that names a road adds its word beside
     * them, gold, the way the Spark offers on a tour. */
    function showChoices(extra) {
      roam.choicesEl.hidden = false;
      roam.choicesEl.innerHTML = "";
      const add = (label, fn, go) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "spark-roam-choice" + (go ? " is-go" : "");
        b.textContent = label;
        b.addEventListener("click", fn);
        roam.choicesEl.appendChild(b);
      };
      const tour = readTour();
      if (tour) addTourChoices(add, tour);
      /* The walk's roads: a named segment runs alone, and the
       * picker names the unseen parts as tappable words. */
      if (extra && extra.walkSegment) {
        const segId = extra.walkSegment;
        add("Walk that part with me", () => { end(); startSphereSegment(segId); }, true);
      }
      if (extra && extra.walkPicker) {
        for (const seg of SPHERE_SEGMENTS) {
          add(seg.name, () => { end(); startSphereSegment(seg.id); });
        }
      }
      /* The road back: while the keeper stands on a page a
       * journey brought them to, the way home stands as one
       * gold tap. A walking journey speaks for itself, so
       * the plain road back rests while one is under way. */
      const back = tour ? null : readRoadBack();
      if (back && back.from !== herePath()) {
        const nm = placeNameFor(back.from) || "where you were";
        add(`Take me back to ${nm}`, () => {
          leaveArrival(back.from);
          window.location.href = rootHref(back.from);
        }, true);
      }
      /* After an answer, its true next questions — each one
       * a question the core can answer — take the standing
       * offers' place; before any answer, this page's own
       * first offers stand. */
      const onward = extra && extra.next ? extra.next : null;
      if (onward && onward.length) {
        for (const n of onward) add(n.label, () => ask(n.question));
      } else if (!extra) {
        addFirstOffers(add);
      } else if (window.SparkAnswers) {
        for (const q of window.SparkAnswers.QUESTIONS.slice(0, 3)) {
          add(q.label, () => ask(q.id));
        }
      }
      add("What is this room?", () => ask("room"));
      add("What should I do next?", () => ask("next"));
      if (!tour) add("Show me the whole place", () => startTour());
      add("Take me somewhere…", () => {
        input.placeholder = "Name a place: Aiyana's room, the Stall, the Sphere…";
        input.focus();
      });
      /* Kind failure: when nothing could be grounded, the
       * words themselves are offered again — try it in
       * other words, with the line held open. */
      if (extra && extra.unknown) {
        add("Ask in other words", () => {
          input.placeholder = "Try it another way: a place, a day, what you carry…";
          input.focus();
        });
      }
      /* The roads an answer names: gold, and each carries
       * its arrival word for the far side's seat. */
      const roads = extra && extra.roads ? extra.roads : (extra && extra.href ? [extra] : []);
      for (const road of roads) {
        if (!road || !road.href) continue;
        add(road.label || "Go", () => {
          leaveArrival(road.href);
          window.location.href = rootHref(road.href);
        }, true);
      }
      /* Depth on a follow-up tap: short first, then more. */
      if (extra && extra.more) {
        add("Tell me more", () => {
          if (over) return;
          armRest();
          roam.textEl.textContent = plainSpeech(extra.more);
          speak(companion, plainSpeech(extra.more));
          showChoices({ roads });
        });
      }
      window.requestAnimationFrame(pinToView);
    }

    /* A typed question is met by the wayfinding first when
     * it grounds a place or a topic — a place question is a
     * place question, whoever asks it — and by the record
     * core for everything else, exactly as before. When
     * neither can ground it, the wayfinding's honest
     * not-known (with the nearest places offered as roads)
     * stands over the record core's, because a keeper who
     * named a place deserves the nearest doors. A journey
     * the keeper's own words asked for ("take me…") is led,
     * not just offered: the Spark speaks, leaves its arrival
     * word, and brings them. Within a visit, a typed
     * question also carries the visit's last subject, so
     * "and the game?" chains from the app (v2). */
    async function askInner(question) {
      if (over) return;
      asked = true;
      armRest();
      await ensureAnswers();
      const Answers = window.SparkAnswers;
      /* A walking journey hears "go on" before any core. */
      const tourNow = readTour();
      if (tourNow && typeof question === "string" && window.SparkWayfinding &&
          /^(go on|continue|next stop|walk on)$/.test(window.SparkWayfinding.normalize(question))) {
        const standing = tourNow.stops.indexOf(pageKey());
        const nIdx = standing >= 0 ? standing + 1 : tourNow.idx;
        if (nIdx < tourNow.stops.length) { goTourStop(tourNow, nIdx); return; }
        clearTour();
      }
      const { world, leanState } = await collectWorld(record, companion);
      if (over) return;
      let a = null;
      /* A typed question is the keeper's own words, as against
       * a tapped offered question (its id). Declared here, before
       * every core that reads it — the Sphere walk below first.
       * (Dec 5, 2026: this declaration once stood below the walk
       * block, and every ask died on it in silence.) */
      const typed = typeof question === "string" && !(Answers && Answers.QUESTIONS.some((q) => q.id === question));
      /* The Sphere walk, by name (Part D): asking for a part
       * of the walk runs that segment alone; asking for the
       * walk or what was missed names the unseen parts as
       * tappable words; a walk-shaped name that matches
       * nothing gets the honest answer, with the segment
       * names offered as the nearest roads. Only on the
       * Sphere page, where the walk lives. */
      if (typed && !a && pageKey() === "living-time-sphere.html") {
        const norm = normalizeSegmentText(question);
        const coreIds = SPHERE_SEGMENTS.filter((x) => x.core).map((x) => x.id);
        if (/^(what did i miss|show me the walk|show me the tour|the walk|the tour|walk me through)/.test(norm) ||
            norm === "what did i miss") {
          const unseen = sphereSegmentUnseen(coreIds);
          a = unseen.length
            ? { text: `${unseen.length === coreIds.length ? "The whole walk stands unseen" : "Parts of the walk stand unseen"}: ${unseen.map((x) => x.name).join(", and ")}. Tap one, or name any part, and I will walk it with you.`, walkPicker: true }
            : { text: "You have seen the whole walk. Name any part — " + SPHERE_SEGMENTS.filter((x) => x.core).map((x) => x.name).join(", ") + " — and I will walk it with you again.", walkPicker: true };
        } else {
          const seg = matchSphereSegment(question);
          const showVerb = /\b(show|walk|take|open|see|again|part|segment|tour)\b/.test(norm) ||
            SPHERE_SEGMENTS.some((x) => [x.name, ...x.aliases].some((al) => norm === normalizeSegmentText(al)));
          if (seg && showVerb) {
            a = { text: `${seg.name} — I will walk just that part with you.`, walkSegment: seg.id };
          } else if (/^(show me|walk me|take me|the part about)/.test(norm)) {
            a = {
              text: `I don't know a part of the walk by that name. The parts are: ${SPHERE_SEGMENTS.map((x) => x.name).join(", ")}. Name one, and I will walk it with you.`,
              unknown: true, walkPicker: true
            };
          }
        }
      }
      /* `typed` is declared above, before the Sphere walk. */
      let wf = null;
      /* The acting claim stands before every answering
       * core: a plain sentence asking the Spark to add a
       * sign or a note — or to erase, which it refuses in
       * words — is carried out, not answered about. It
       * claims nothing else; questions and all other
       * sentences fall through exactly as before. After a
       * sign lands, the mirror's own change notice is
       * sounded, so a Sphere standing on this page wears
       * the new mark without waiting for a reload. */
      if (typed && (await ensureActing())) {
        if (over) return;
        try {
          a = await window.SparkActing.act(question, actingEnv());
        } catch { a = null; }
        if (a && a.wrote === "sign") {
          try {
            window.dispatchEvent(new StorageEvent("storage", { key: window.SparkActing.MIRROR_KEY }));
          } catch { /* the mark stands at the next read */ }
        }
      }
      if (!a && typed && (await ensureWayfinding())) {
        if (over) return;
        wf = window.SparkWayfinding.answer(question, window.SparkKnowledge, {
          here: herePath(),
          today: world.today,
          last: readVisit()
        });
      }
      /* The observations stand first among the typed
       * answers: their territories are the keeper's own
       * record (signs, patterns, carrying, the crew, the
       * Spark itself, today's witnessing), claimed narrowly
       * and record-shaped, so a general question still
       * falls through to the wayfinding and the record
       * core exactly as before. */
      if (!a && typed && (await ensureObservations())) {
        if (over) return;
        const ob = window.SparkObservations.answer(question, buildLens(record, companion, world));
        if (ob) a = ob;
      }
      if (!a && wf && wf.kind !== "unknown-place") a = wf;
      if (!a) {
        if (Answers) {
          const r = Answers.answer(question, world, leanState);
          a = r.id === "unknown" && wf ? wf : { text: r.text, href: r.href, label: r.label, unknown: r.id === "unknown" };
        } else if (wf) {
          a = wf;
        } else {
          a = { text: "I can't reach my answers just now. Give me a moment, and ask me again.", unknown: true };
        }
      }
      if (a && a.kind === "unknown-place") a.unknown = true;
      /* The visit remembers what this answer grounded —
       * the session only, so a new visit starts clean, and
       * nothing here is ever spoken of as a memory. And
       * the answer's true next questions are gathered from
       * the same ground it stood on. */
      if (typed && a && (a.place || a.topic)) {
        const subject = a.place
          ? { type: "place", path: a.place.path }
          : { type: "topic", id: a.topic.id };
        writeVisit(subject, window.SparkWayfinding ? window.SparkWayfinding.intentOf(question) : null);
        if (window.SparkWayfinding && window.SparkKnowledge) {
          a.next = window.SparkWayfinding.nextQuestions(window.SparkKnowledge, subject);
        }
      }
      roam.textEl.textContent = plainSpeech(a.text);
      roam.hintEl.textContent = a.unknown
        ? "Try it in other words, or tap one of these."
        : "Ask me another, or tap me and I will go home.";
      showChoices(a);
      if (a.lead && a.href) {
        window.setTimeout(() => {
          if (over) return;
          leaveArrival(a.href);
          window.location.href = rootHref(a.href);
        }, 2800);
      }
      /* The answer's words are longer or shorter than the
       * question's: once they are laid in, the stand is
       * weighed again, so an answer never grows down over
       * the page's own words — and the pin is checked, so
       * the words stand inside the visible screen. */
      window.requestAnimationFrame(() => {
        if (over) return;
        const r = roam.el.getBoundingClientRect();
        const fig = figureOffset(roam);
        settleCalm(roam, { x: r.left + fig.dx, y: r.top + fig.dy }, false,
          { floor: window.innerHeight - 88, easeMax: 120 });
        pinToView();
        pinWatch();
      });
      speak(companion, plainSpeech(a.text));
    }

    /* The asking never fails silently (Aaron's report, Dec 5,
     * 2026: he typed, clicked Ask, and heard nothing back).
     * Any stumble inside a core lands here and is spoken
     * plainly — what happened, and what the Spark can still
     * do — with the offered questions standing again. */
    async function ask(question) {
      try {
        await askInner(question);
      } catch {
        if (over) return;
        roam.textEl.textContent =
          "Something in me stumbled over that one, and I would rather say so than leave you silence. " +
          "I can still take you to a place by name, and answer about your day, your cards, and the days you have sealed. Or tap one of these.";
        roam.hintEl.textContent = "Tap a question, or write it in other words.";
        showChoices({ unknown: true });
      }
    }

    send.addEventListener("click", () => {
      const text = input.value.trim();
      if (text) { input.value = ""; ask(text); }
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const text = input.value.trim();
        if (text) { input.value = ""; ask(text); }
      }
      e.stopPropagation();
    });
    input.addEventListener("pointerdown", (e) => e.stopPropagation());

    /* The greeting already stands; the first offers land
     * as their cores do — the record answers first, then
     * the wayfinding's page offers join them, until the
     * keeper asks something of their own. */
    ensureVoice();
    ensureAnswers().then((ok) => { if (ok && !over && !asked) showChoices(null); });
    ensureWayfinding().then(() => { if (!over && !asked) showChoices(null); });
    armRest();
    /* It comes up from its seat, as on a tour: a short
     * rise, settled on enforced-calm ground nearby. Its
     * page ease stays short — a keeper who scrolls far
     * ends the Ask, and the ease must never read as that. */
    window.setTimeout(() => {
      if (over) return;
      const seat = roam.home || cornerPoint();
      const desired = {
        x: seat.x + (seat.x > window.innerWidth / 2 ? -40 : 40),
        y: seat.y - 168
      };
      settleCalm(roam, desired, false, { floor: window.innerHeight - 88, easeMax: 120 });
      reweigh(roam, { floor: window.innerHeight - 88, easeMax: 120 }, () => !over);
      pinToView();
      pinWatch();
    }, 60);
  }

  /* ============ THE DOORS' NEW HOME (the makeover, Dec 12, 2026) ============
   * The launcher dock is gone: the Tour and Ask buttons that
   * hovered at the bottom-right corner of every room are off
   * the site, by Aaron's word — "get rid of the Tour and Ask
   * buttons", and the Spark's boxes rebuilt whole under one
   * law: everything purposeful. The doors themselves did not
   * die: they stand now as plain choices inside the Spark's
   * own conversation — tap the Spark, and "Show me around"
   * calls the same walks this module has always led (the
   * quick tour on the first page, the room's guided tour
   * elsewhere), and "Ask about my world" opens the same
   * asking, through the SparkIntro.ask road below. Nothing
   * hovers; nothing pops up unasked; the Spark alone is the
   * way in. */


  /* No Spark yet: every road in this module leads back to
   * the meeting — adoption first, always. If the meeting is
   * standing, it already owns the screen; if the Spark waits
   * as an ember, one tap on the ember brings the meeting
   * back; the meeting's home is the companions page. */
  function bringMeeting() {
    if (document.querySelector(".spark-encounter")) return;
    const ember = document.querySelector(".spark-ember");
    if (ember) { ember.click(); return; }
    if (!window.location.pathname.endsWith("companions.html")) {
      window.location.href = rootHref("companions.html#spark-meet");
    }
  }

  /* Watch for the meeting completing on this page: boot saw
   * no record, and a record stands now — an adoption just
   * happened here, and the introductory is owed, offered by
   * the keeper's own Spark. */
  function watchForAdoption() {
    let watched = 0;
    const timer = window.setInterval(() => {
      watched += 1;
      const record = readRecord();
      if (record) {
        window.clearInterval(timer);
        dismissOffer();
        window.setTimeout(() => offerIntroTour(record), 1200);
        return;
      }
      if (watched > 120) window.clearInterval(timer);
    }, 1500);
  }

  function boot() {
    const showBtn = document.querySelector("#spark-intro-show");
    if (showBtn) {
      showBtn.hidden = false;
      showBtn.addEventListener("click", () => {
        if (!readRecord()) { bringMeeting(); return; }
        if (pageKey() === "index.html") startQuickTour();
        else startPageTour();
      });
    }
    const record = readRecord();
    if (!record) {
      /* A visitor: no tour, no guide, no invitation from this
       * module. The offer they meet is the meeting itself. */
      watchForAdoption();
      return;
    }
    if (pageKey() === "index.html") {
      /* A keeper on the first page who has not yet walked the
       * introductory is offered it — once — by their own Spark. */
      if (!introFlags().keeper && !introFlags().offered) {
        window.setTimeout(() => offerIntroTour(record), 2500);
      }
      return;
    }
    window.setTimeout(() => offerPageTour(record), 3500);
  }

  window.SparkIntro = { start: startQuickTour, startPageTour, offerIntroTour, ask: startAsk, attend, dismissAttend };
  window.SparkSphereWalk = Object.freeze({
    KEY: SPHERE_WALK_KEY,
    VERSION: SPHERE_WALK_VERSION,
    SEGMENTS: SPHERE_SEGMENTS.map((s) => Object.freeze({
      id: s.id, name: s.name, aliases: Object.freeze([...s.aliases]), since: s.since, core: s.core
    })),
    matchSegment: matchSphereSegment,
    state: sphereWalkState,
    skipLine: sphereSkipLine,
    closingLine: sphereClosingLine,
    startSegment: startSphereSegment,
    OVERVIEW_SENTENCE,
    REST_LINE: SPHERE_REST_LINE
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
