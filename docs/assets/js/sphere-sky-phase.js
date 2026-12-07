/*
 * sphere-sky-phase.js — the Sky over the farm, Stage 3 of the
 * Sphere Evolution Programme (Aaron, Dec 2, 2026), built to
 * the sky paper (sphere-evolution-sky-design-2026-12-02.md)
 * on its Fork B: Orrery Mode's rework has not landed on main,
 * so this stage stands as a proven prototype — the Moon piece
 * only, no planet work, no conditional touch — and completes
 * to Fork A shape in the same pull request when the rework
 * lands.
 *
 * The Moon's true phase rides the ring: a small Moon disc
 * stands just inside the ring at the picked day, drawn with
 * the day's true lit share; one sky line under the stage
 * carries the reading in plain words; the opened day's room
 * carries the full reading. The phase comes from the ONE
 * lunar authority (Dec 3, 2026) — CodexLunarAuthority, the
 * sky engine's computed phase — called once per picked-day
 * change, at the day's local midnight (the programme's
 * standing law: the day reads local midnight everywhere).
 * The calendar's synodic count (LunarAtEquinox) spoke here
 * until Dec 3, 2026 and disagreed with the sky line and Day
 * Details on the same screen; it no longer speaks on this
 * page. No fetched data, no place, no permission, no
 * storage: the layer reads the cursor and the authority and
 * writes nothing. If the authority is missing, the layer
 * shows nothing and says nothing — the honest absence the
 * sign markers keep.
 *
 * The pure helpers (the lit shape's geometry, the next
 * turn's arithmetic, the reading's lines) stand on the
 * frozen face, window.SphereSkyPhase, so the tests can pin
 * them without a browser. The browser part below them is
 * only hands and eyes.
 *
 * Two bench decisions, named in the build log: the sky line
 * stands in the layer's own element directly beneath the
 * canvas wrap (no standing caption element on this branch
 * takes another layer's line; the seat is re-takable at
 * Fork A), and the disc's position follows its day label
 * under the sleeping-loop law the companion layers keep,
 * while the phase itself is computed once per change,
 * never per frame.
 */
(function (global) {
  "use strict";
  if (global.__sphereSkyPhase) return;
  global.__sphereSkyPhase = true;

  var SYNODIC = 29.530588853;
  var SOURCE_LINE = "Worked out on this device from the computed sky: the Moon's true place against the Sun at the day's local midnight. The one reckoning every panel on this page reads.";
  var NORTHERN_LINE = "The lit side is drawn as it is seen from here, in the northern view: lit on the right while the Moon grows, on the left while it shrinks.";
  var OUT_OF_TIME_LINE = "This day stands outside the count. The sky still turns over it.";

  var buildCalls = 0;

  /* ── the pure helpers ──────────────────────────────────── */

  /* One authority call, counted: the stage's cost proof is
   * this number moving by exactly one per picked-day change.
   * The reckoning is the ONE lunar authority (Dec 3, 2026):
   * the sky engine's computed phase at the instant it is
   * given — the caller passes the picked day's local midnight,
   * the site's standing day law. The calendar's synodic count
   * no longer speaks here. */
  function shapeOf(reading) {
    if (!reading) return null;
    return {
      phaseName: reading.name,
      illumination: reading.illumination,
      illuminationPercent: reading.illuminationPercent,
      ageDays: reading.ageDays,
      cyclePosition: reading.cyclePosition,
      waxing: reading.waxing
    };
  }

  function phaseReading(instant) {
    var Authority = global.CodexLunarAuthority || null;
    if (!Authority || typeof Authority.forInstant !== "function") return null;
    buildCalls += 1;
    return shapeOf(Authority.forInstant(instant));
  }

  /* The page's own zone, from the standing sources in their
   * own order: the observatory state's word (the one the
   * temporal cursor itself prefers), the URL's tz (the zone
   * the page's state round-trips), then the state module's
   * default — the same zone Day Details, the Today panel and
   * the live snapshot reckon the day in. */
  function pageZone() {
    var z = null;
    try { z = global.SOFObservatoryState && global.SOFObservatoryState.timezone; } catch (e) { z = null; }
    if (!z) {
      try { z = new URLSearchParams(global.location ? global.location.search : "").get("tz"); } catch (e) { z = null; }
    }
    if (!z) {
      try {
        var st = global.LivingTimeSphereState;
        if (st && typeof st.createState === "function") z = st.createState().timeZone;
      } catch (e) { z = null; }
    }
    return z || null;
  }

  /* The picked day's reading through the authority's own
   * zone-aware door (Dec 6, 2026 — the last cross-zone rival
   * closed): this layer used to reckon midnight in the
   * DEVICE's zone while every other panel reckons the day in
   * the page's zone, so a screen whose device stood in
   * another zone could show two Moons at once — measured in
   * the programme's browser pass (the sky line's "Waning
   * Crescent, 4% lit" beside the observatory's "New Moon").
   * One authority, one zone, one midnight: the reading is
   * now the authority's forDay in the page's zone, the same
   * call the live snapshot makes. The device-midnight road
   * below stands only where no page zone can be read. */
  function phaseReadingForDay(iso, zone) {
    var Authority = global.CodexLunarAuthority || null;
    if (!Authority || typeof Authority.forDay !== "function" || !iso || !zone) return null;
    buildCalls += 1;
    return shapeOf(Authority.forDay(iso, zone));
  }

  /* The next named turn, by plain arithmetic on the cycle:
   * the distance from the Moon's age to the next quarter
   * point, always spoken with "about" (the source itself is
   * labelled approximate). */
  function nextTurn(ageDays) {
    var points = [
      { age: 0, name: "New Moon" },
      { age: SYNODIC / 4, name: "First Quarter" },
      { age: SYNODIC / 2, name: "Full Moon" },
      { age: (3 * SYNODIC) / 4, name: "Last Quarter" },
      { age: SYNODIC, name: "New Moon" }
    ];
    var age = Number(ageDays) || 0;
    for (var i = 0; i < points.length; i++) {
      if (points[i].age > age + 1e-9) {
        return { name: points[i].name, inDays: points[i].age - age };
      }
    }
    return { name: "New Moon", inDays: SYNODIC - age };
  }

  function turnLine(ageDays) {
    var turn = nextTurn(ageDays);
    if (turn.inDays < 1) return turn.name + " is today.";
    var days = Math.round(turn.inDays);
    return turn.name + " in about " + days + (days === 1 ? " day." : " days.");
  }

  /* The lit shape, drawn: the outer semicircle on the lit
   * side, the terminator a half-ellipse whose width is the
   * day's own geometry (r · |1 − 2 · lit share|). Lit on the
   * right while the Moon grows, on the left while it
   * shrinks — the northern view. */
  function litPathD(illumination, waxing, r) {
    var illum = Math.min(1, Math.max(0, Number(illumination) || 0));
    var radius = Number(r) || 13;
    function n(v) { return Math.round(v * 100) / 100; }
    if (illum <= 0.001) return "";
    if (illum >= 0.999) {
      return "M 0 " + n(-radius)
        + " A " + n(radius) + " " + n(radius) + " 0 1 1 0 " + n(radius)
        + " A " + n(radius) + " " + n(radius) + " 0 1 1 0 " + n(-radius) + " Z";
    }
    var outerSweep = waxing ? 1 : 0;
    var termSweep = (waxing === (illum >= 0.5)) ? 1 : 0;
    var rx = radius * Math.abs(1 - 2 * illum);
    var terminator = rx < 0.01
      ? " L 0 " + n(-radius)
      : " A " + n(rx) + " " + n(radius) + " 0 0 " + termSweep + " 0 " + n(-radius);
    return "M 0 " + n(-radius)
      + " A " + n(radius) + " " + n(radius) + " 0 0 " + outerSweep + " 0 " + n(radius)
      + terminator + " Z";
  }

  function skyLine(reading) {
    if (!reading) return "";
    return "Moon: " + reading.phaseName + ", "
      + Math.round(reading.illuminationPercent) + "% lit.";
  }

  /* The opened day's full reading, in the paper's order. */
  function readingLines(reading, opts) {
    if (!reading) return [];
    var lines = [
      reading.phaseName + ".",
      Math.round(reading.illuminationPercent) + "% of the Moon is lit.",
      reading.waxing ? "The lit part is growing." : "The lit part is shrinking.",
      "The Moon is " + Number(reading.ageDays).toFixed(1) + " days into its cycle.",
      turnLine(reading.ageDays)
    ];
    if (opts && opts.isDayOutOfTime) lines.push(OUT_OF_TIME_LINE);
    lines.push(SOURCE_LINE);
    lines.push(NORTHERN_LINE);
    return lines;
  }

  function normalizeAsking(text) {
    return String(text == null ? "" : text)
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?.!\s]+$/, "");
  }

  function parseSkyAsking(text) {
    var t = normalizeAsking(text);
    if (!t || !/\bmoon\b/.test(t)) return null;
    if (/\bphase\b/.test(t) || /\bdoing\b/.test(t) || /\blit\b/.test(t)
        || /\blook like\b/.test(t) || /\btonight\b/.test(t)) {
      return { kind: "moon" };
    }
    return null;
  }

  /* ── the browser part: hands and eyes only ─────────────── */

  var currentKey = "";
  var currentReading = null;
  var currentDayInfo = null;

  function patternOf(coord) {
    if (!coord) return null;
    return coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
  }

  function pickedDay() {
    var cursor = global.SOFTemporalCursor;
    if (!cursor || typeof cursor.getDate !== "function") return null;
    var date = null;
    try { date = cursor.getDate(); } catch { /* the cursor stands when it stands */ }
    if (!date || isNaN(date.getTime())) return null;
    var p = patternOf(global.SOFCurrentTemporalCoordinate || null);
    var patternDay = p
      ? (p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null))
      : null;
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
      civilISO: date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0")
        + "-" + String(date.getDate()).padStart(2, "0"),
      patternDay: patternDay != null ? Number(patternDay) : null,
      isDayOutOfTime: Boolean(p && (p.isDayOutOfTime === true || p.intercalary === true) && patternDay == null)
    };
  }

  function recompute() {
    var picked = pickedDay();
    if (!picked) return;
    if (picked.civilISO === currentKey && currentReading) return;
    var reading = phaseReadingForDay(picked.civilISO, pageZone());
    if (!reading) {
      var midnight = new Date(picked.year, picked.month, picked.day, 0, 0, 0);
      reading = phaseReading(midnight);
    }
    currentKey = picked.civilISO;
    currentDayInfo = picked;
    currentReading = reading;
    renderLine();
    renderBlock();
    renderDiscShape();
  }

  function ask(text) {
    var parsed = parseSkyAsking(text);
    if (!parsed) return null;
    recompute();
    if (!currentReading) return null;
    var lines = readingLines(currentReading, {
      isDayOutOfTime: Boolean(currentDayInfo && currentDayInfo.isDayOutOfTime)
    });
    return { lines: lines, spoken: [skyLine(currentReading)] };
  }

  global.SphereSkyPhase = Object.freeze({
    reading: function () { return currentReading; },
    buildCalls: function () { return buildCalls; },
    ask: ask,
    phaseReading: phaseReading,
    litPathD: litPathD,
    nextTurn: nextTurn,
    readingLines: readingLines,
    skyLine: skyLine,
    parseSkyAsking: parseSkyAsking
  });

  if (typeof document === "undefined") return;

  var DISC_R = 13;
  var wrap = null;
  var discEl = null;
  var litPathEl = null;
  var lineEl = null;
  var blockEl = null;
  var blockBodyEl = null;
  var blockKey = "";
  var running = false;
  var visible = true;
  var pollCounter = 0;

  function ensureDisc() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!discEl || !discEl.isConnected) {
      discEl = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      discEl.setAttribute("class", "sphere-sky-phase-disc");
      discEl.setAttribute("viewBox", "-16 -16 32 32");
      discEl.setAttribute("aria-hidden", "true");
      var dark = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      dark.setAttribute("class", "sphere-sky-phase-dark");
      dark.setAttribute("r", String(DISC_R));
      discEl.appendChild(dark);
      litPathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
      litPathEl.setAttribute("class", "sphere-sky-phase-lit");
      discEl.appendChild(litPathEl);
      wrap.appendChild(discEl);
      renderDiscShape();
    }
    return true;
  }

  function renderDiscShape() {
    if (!litPathEl) return;
    if (!currentReading) {
      litPathEl.setAttribute("d", "");
      return;
    }
    litPathEl.setAttribute("d",
      litPathD(currentReading.illumination, currentReading.waxing, DISC_R));
  }

  function ensureLine() {
    var w = document.querySelector(".sphere-canvas-wrap");
    if (!w || !w.parentElement) return null;
    // One line, ever (load-in fix, Dec 6, 2026): the frame systems
    // relocate the canvas wrap and this line during the boot, and
    // the old seat check then minted a SECOND line element instead
    // of re-seating the first — two identical Moon lines stacked in
    // the caption, the page stating the Moon twice on one screen.
    // Adopt the standing line wherever it currently sits and move
    // it home; only a page with no line at all mints one.
    if (!lineEl || !lineEl.isConnected) {
      lineEl = document.querySelector(".sphere-sky-phase-line");
    }
    if (!lineEl) {
      lineEl = document.createElement("p");
      lineEl.className = "sphere-sky-phase-line";
    }
    if (lineEl.previousElementSibling !== w) w.after(lineEl);
    return lineEl;
  }

  function renderLine() {
    if (!ensureLine() || !lineEl) return;
    var text = currentReading ? skyLine(currentReading) : "";
    if (lineEl.textContent !== text) lineEl.textContent = text;
    lineEl.hidden = !text;
  }

  function ensureBlock() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    // The same one-element law as the line (Dec 6, 2026): adopt and
    // re-seat the standing block rather than minting a twin when a
    // relocation moves its parent.
    if (!blockEl || !blockEl.isConnected) {
      blockEl = section.querySelector(".sphere-sky-phase-block");
      if (blockEl) {
        blockBodyEl = blockEl.querySelector(".sphere-sky-phase-block-body");
        blockKey = "";
      }
    }
    if (!blockEl || blockEl.parentElement !== section) {
      if (!blockEl) {
        blockEl = document.createElement("div");
        blockEl.className = "sphere-sky-phase-block";
      } else {
        section.appendChild(blockEl);
        return blockEl;
      }
      var title = document.createElement("p");
      title.className = "sphere-sky-phase-block-heading";
      title.textContent = "The sky over this day";
      blockEl.appendChild(title);
      blockBodyEl = document.createElement("div");
      blockBodyEl.className = "sphere-sky-phase-block-body";
      blockEl.appendChild(blockBodyEl);
      section.appendChild(blockEl);
      blockKey = "";
    }
    return blockEl;
  }

  function renderBlock() {
    if (!ensureBlock() || !blockBodyEl) return;
    var lines = currentReading
      ? readingLines(currentReading, {
          isDayOutOfTime: Boolean(currentDayInfo && currentDayInfo.isDayOutOfTime)
        })
      : [];
    var key = lines.join("\n");
    if (key === blockKey) return;
    blockKey = key;
    blockBodyEl.textContent = "";
    lines.forEach(function (line) {
      var p = document.createElement("p");
      p.className = "sphere-sky-phase-block-line";
      p.textContent = line;
      blockBodyEl.appendChild(p);
    });
    blockEl.hidden = !lines.length;
  }

  function positionDisc() {
    if (!discEl || !wrap || !currentReading || !currentDayInfo) return;
    var wrapRect = wrap.getBoundingClientRect();
    if (wrapRect.width < 10 || wrapRect.height < 10) return;
    discEl.classList.toggle("is-small", wrapRect.width < 300);
    /* The far-zoom scale (Dec 3, 2026 — the detail pass at the
     * Years stop): the disc stands at a fixed 2rem wherever it
     * rides, so at the far stop it looms against a Sphere that
     * distance has shrunk, sitting large on the rings. At the
     * years band it takes the instrument's own presence
     * discipline and steps down a size — the same law the
     * shells and the Equation solids keep at that stop. The
     * sky line carries the reading in words at every size, so
     * nothing is lost when the picture steps down. */
    var camDist = global.LivingTimeSphereCamera?.getState?.()?.dist;
    discEl.classList.toggle("is-far", Number.isFinite(camDist) && camDist >= 4.25);
    var day = currentDayInfo.patternDay;
    if (day == null) {
      discEl.style.transform = "translate(-200px,-200px)";
      discEl.dataset.skyPos = "off";
      return;
    }
    var label = document.querySelector('[data-semantic-id="pattern-day-number-' + day + '"]');
    if (!label) {
      discEl.style.transform = "translate(-200px,-200px)";
      discEl.dataset.skyPos = "off";
      return;
    }
    var rect = label.getBoundingClientRect();
    var lx = rect.left - wrapRect.left + rect.width / 2;
    var ly = rect.top - wrapRect.top + rect.height / 2;
    var cx = wrapRect.width / 2;
    var cy = wrapRect.height / 2;
    var dx = cx - lx;
    var dy = cy - ly;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var step = dist > 1 ? Math.min(32, dist * 0.45) : 0;
    var x = dist > 1 ? lx + (dx / dist) * step : lx;
    var y = dist > 1 ? ly + (dy / dist) * step : ly;
    /* Layout fix (Dec 3, 2026 — Aaron, on the #449 preview):
     * the disc's seat can land on the faced Moon's name pill or
     * on the pinned year card, the crescent covering their
     * words (his screenshot: the disc over "Moon 9 ·" and over
     * the year card's first letter). While the disc's box would
     * cover either, step it further along the same line toward
     * the centre in small strides — the disc still stands
     * inside the ring at the picked day's bearing, just clear
     * of the words — and keep it inside the stage. */
    if (dist > 1) {
      var coversWord = function (px, py) {
        var half = 17;
        var words = wrap.querySelectorAll(
          ".sphere-moon-label.is-selected, .sphere-semantic-label.is-pinned");
        for (var i = 0; i < words.length; i++) {
          var tr = words[i].getBoundingClientRect();
          if (!tr.width || !tr.height) continue;
          var tl = tr.left - wrapRect.left;
          var tt = tr.top - wrapRect.top;
          if (px - half < tl + tr.width && px + half > tl
              && py - half < tt + tr.height && py + half > tt) return true;
        }
        return false;
      };
      var strides = 0;
      while (coversWord(x, y) && strides < 24) {
        x += (dx / dist) * 8;
        y += (dy / dist) * 8;
        strides += 1;
      }
      /* The plate guard (Dec 3, 2026): the step-clear road leads
       * toward the centre, and the centre is the Hearth's plate.
       * A disc that has cleared the words can still land on the
       * plate itself (Aaron's whole-Sphere screenshot: the disc
       * standing over the plate, the fire's own ground). If the
       * disc's box would cover the plate's circle, it steps back
       * out along the same line to the circle's edge; if that
       * ground is a word's, it tries either side of the line;
       * if every road is a word's, the words win, as the standing
       * law above has it, and the disc keeps the word-cleared
       * seat. The stride budget also rose (8 → 24): a wide year
       * card is wider than the old 64px of road. */
      var pdx = x - cx;
      var pdy = y - cy;
      var pdist = Math.sqrt(pdx * pdx + pdy * pdy);
      var guard = 52 + 17;
      if (pdist > 0.01 && pdist < guard) {
        var outX = cx + (pdx / pdist) * guard;
        var outY = cy + (pdy / pdist) * guard;
        if (!coversWord(outX, outY)) {
          x = outX; y = outY;
        } else {
          var perpX = -(pdy / pdist);
          var perpY = pdx / pdist;
          var sideAx = outX + perpX * 36;
          var sideAy = outY + perpY * 36;
          var sideBx = outX - perpX * 36;
          var sideBy = outY - perpY * 36;
          if (!coversWord(sideAx, sideAy)) { x = sideAx; y = sideAy; }
          else if (!coversWord(sideBx, sideBy)) { x = sideBx; y = sideBy; }
        }
      }
      x = Math.max(18, Math.min(wrapRect.width - 18, x));
      y = Math.max(18, Math.min(wrapRect.height - 18, y));
    }
    var key = Math.round(x * 2) + "," + Math.round(y * 2);
    if (discEl.dataset.skyPos !== key) {
      discEl.dataset.skyPos = key;
      discEl.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%)";
    }
  }

  function frame() {
    if (!running) return;
    if (!document.hidden && visible
        && !document.documentElement.classList.contains("sphere-frozen")) {
      positionDisc();
      pollCounter += 1;
      if (pollCounter >= 45) {
        pollCounter = 0;
        recompute();
      }
    }
    requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running) return;
    if (!ensureDisc()) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function observeVisibility() {
    if (!wrap || typeof IntersectionObserver !== "function") return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === wrap) visible = entry.isIntersecting;
      });
    }, { threshold: 0.02 }).observe(wrap);
  }

  function boot() {
    recompute();
    renderLine();
    renderBlock();
    if (ensureDisc()) {
      startLoop();
      observeVisibility();
    }
    /* The standing heal, as the accretion layer keeps: this
     * layer loads late and the cursor may stand after it; a
     * slow pass re-checks the picked day, and recompute
     * itself stands down when the day has not changed — the
     * phase is still computed once per change, never on a
     * timer. */
    setInterval(function () {
      recompute();
      renderLine();
      renderBlock();
      if (!running && ensureDisc()) {
        startLoop();
        observeVisibility();
      }
    }, 1500);
  }

  global.addEventListener("sof:temporal-cursor-ready", recompute);
  global.addEventListener("sof:temporal-cursor-change", recompute);
  global.addEventListener("sof:selected-date-change", recompute);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
