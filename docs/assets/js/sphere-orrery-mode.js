/*
 * Orrery Mode for the Living Sphere (Dec 2, 2026).
 *
 * Aaron's word (Dec 2, 2026, 10:03 PST), on the held Orrery
 * Mode item from the Orrery line: "Go ahead and touch any
 * protected files." The prototype this builds for real is
 * ~/workspace/your_files/orrery-line-2026-12-02/orrery-mode/
 * (index.html + RECORD.md): the Sphere seen from above, the
 * Hearth at the centre, one year walking around it.
 *
 * This module is a COMPANION LAYER, the house pattern (the
 * companion layer, layered years, deep time): an overlay
 * beside the instrument. It never reaches into the Sphere's
 * engine, geometry, camera, motion, picking, or labels, and
 * it carries no calendar arithmetic of its own. Time comes
 * only from the canonical pipeline:
 *
 *   SOFTemporalCursor -> PatternCalendar -> Canonical
 *   Living State -> LivingProjectionBus -> surfaces
 *
 *   - the selected day is read through SOFTemporalCursor
 *     (getDate) and every Pattern position is resolved
 *     through SOFTemporalCursor.resolvePosition, the
 *     contract's gateway, never by calling PatternCalendar
 *     directly for a conversion;
 *   - a keeper's pick commits through
 *     SOFTemporalCursor.setDate, the same road every other
 *     door on the page walks;
 *   - Moon names, essences, practices, frequencies and the
 *     day archetypes are read live from PatternCalendarData;
 *   - planet dots for Mercury, Venus and Mars take their
 *     angles from LivingTimePlanetaryPositions, the
 *     protected companion layer that already computes
 *     positions in this tree. Earth has no geocentric
 *     longitude in that layer, so its ring keeps the
 *     prototype's period motion. The rings are drawn close
 *     together so they can be compared: cycles compared,
 *     not to scale.
 *
 * What the mode is: a toggle in the page's Viewing mode
 * group and a panel that seats at the head of the stage
 * column (.sphere-wrapper). While the mode stands open the
 * root carries `sphere-orrery-on` and this layer's own
 * stylesheet steps the instrument wrap aside; the panel
 * stands where the instrument stood. The shell's stage
 * dock (which carries the mode group itself) steps aside
 * with it, since the dock floats over the stage's lower
 * face and would eat the ring's taps; the panel's own
 * "Back to the Sphere" button is the way home. Closing the
 * mode removes the class and the instrument is exactly as
 * it was: nothing in it was touched, moved, or re-read.
 *
 * Travel (the prototype's play) is mode-local: the marker
 * walks the ring and the card follows, but the shared
 * cursor is written only on a keeper's pick (a tap, the
 * slider released, Go to today, Day Out of Time) or when
 * travel pauses on a day. While the mode stands open and
 * is not travelling it follows sof:temporal-cursor-change,
 * so the orrery and the rest of the page never disagree
 * about the selected day. No zoom behaviour is added: a
 * tap picks a day, it does not zoom, and the Sphere's own
 * zoom ruling stands untouched.
 *
 * The quiet sound toggle is the prototype's flourish,
 * carried because the prototype carries it working: off by
 * default; a pick plays one soft tone at the picked Moon's
 * frequency from the calendar data; the Hearth hums very
 * quietly while the year travels with sound on. Plain
 * WebAudio, no files, no libraries.
 *
 * Under a reduced-motion reading the year starts paused;
 * the travel is one tap away. (The prototype, a standalone
 * sketch, had no accessibility context to answer to; the
 * real page does.)
 */
(function () {
  "use strict";

  var root = document.documentElement;
  if (!root || root.hasAttribute("data-sphere-orrery-booted")) return;
  root.setAttribute("data-sphere-orrery-booted", "");

  var DAYMS = 86400000;
  var YEAR_OFFS = [-1, 1, 5, 10];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var PLANETS = [
    { id: "mercury", name: "Mercury", period: 88, r: 0.665, color: "#c9b8a3" },
    { id: "venus", name: "Venus", period: 225, r: 0.745, color: "#e8cf8f" },
    { id: "earth", name: "Earth", period: 365.25, r: 0.825, color: "#8fc7e8" },
    { id: "mars", name: "Mars", period: 687, r: 0.905, color: "#e89a7a" }
  ];

  /* ── The canonical road ─────────────────────────────── */
  function cursor() { return window.SOFTemporalCursor || null; }
  function resolvePosition(date, options) {
    var c = cursor();
    if (!c || typeof c.resolvePosition !== "function") return null;
    try { return c.resolvePosition(date, options || {}); } catch (e) { return null; }
  }
  function moonData(moon) {
    var data = window.PatternCalendarData;
    if (!data || !data.moons) return null;
    return data.moons[moon - 1] || null;
  }
  function archetype(day) {
    var data = window.PatternCalendarData;
    if (!data || !data.dayArchetypes) return null;
    return data.dayArchetypes[day - 1] || null;
  }
  function moonFreq(moon) {
    var m = moonData(moon);
    if (!m || !m.freq) return 0;
    var n = parseFloat(String(m.freq));
    return isFinite(n) ? n : 0;
  }
  /* The engine's own epoch for a Pattern year: April 17 of
     civil year 2025 + patternYear, at UTC noon. Used only to
     step civil dates for display and for picks; every
     Pattern position is resolved through the cursor. */
  function epochForPatternYear(patternYear) {
    var pc = window.PatternCalendar;
    if (pc && typeof pc.epochForYear === "function") return pc.epochForYear(2025 + patternYear);
    return new Date(Date.UTC(2025 + patternYear, 3, 17, 12, 0, 0));
  }
  function civilForPD(patternYear, pd) {
    /* pd 1..364 counted; 365 Day Out of Time; 366 Deep Time Day */
    return new Date(epochForPatternYear(patternYear).getTime() + (pd - 1) * DAYMS);
  }
  function fmtCivilUTC(d) { return MONTHS[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear(); }
  function fmtCivilKey(key) {
    var parts = String(key || "").split("-");
    if (parts.length !== 3) return "";
    var d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0));
    return isNaN(d.getTime()) ? "" : fmtCivilUTC(d);
  }

  /* ── State ──────────────────────────────────────────── */
  var state = {
    on: false,
    playing: false,
    sound: false,
    patternYear: 1,
    selected: 230,
    floatDay: 230,
    doot: false,
    deep: false,
    lastTs: null,
    raf: 0,
    committing: false,
    planetAngles: null,
    planetKey: ""
  };

  function todayPosition() { return resolvePosition(new Date()); }

  function adoptFromCursor() {
    var c = cursor();
    if (!c || typeof c.getDate !== "function") return false;
    var pos = resolvePosition(c.getDate());
    if (!pos) return false;
    state.patternYear = pos.patternYear;
    if (pos.isDayOutOfTime || pos.isDeepTimeDay) {
      state.doot = true;
      state.deep = !!pos.isDeepTimeDay;
      state.floatDay = 364;
    } else if (pos.dayOfPatternYear) {
      state.doot = false;
      state.deep = false;
      state.selected = pos.dayOfPatternYear;
      state.floatDay = pos.dayOfPatternYear;
    }
    state.planetKey = "";
    return true;
  }

  function selectedCivil() {
    if (state.doot) return civilForPD(state.patternYear, state.deep ? 366 : 365);
    return civilForPD(state.patternYear, state.selected);
  }
  function selectedPosition() { return resolvePosition(selectedCivil()); }

  function commit() {
    var c = cursor();
    if (!c || typeof c.setDate !== "function") return;
    state.committing = true;
    try {
      c.setDate(selectedCivil(), { source: "sphere-orrery-mode", reason: "orrery-pick" });
    } catch (e) { /* the cursor keeps its own truth */ }
    state.committing = false;
    /* The pipeline is the authority: read back what it holds
       (a locked cursor, for one, will not have moved). */
    adoptFromCursor();
  }

  /* ── Sound (the prototype's flourish, off by default) ── */
  var AC = null, humOsc = null, humGain = null;
  function ensureAudio() {
    if (AC) return;
    try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; }
  }
  function playTone(freq) {
    if (!state.sound || !freq) return;
    ensureAudio();
    if (!AC) return;
    if (AC.state === "suspended") AC.resume();
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.12, AC.currentTime + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 1.4);
    o.connect(g); g.connect(AC.destination);
    o.start(); o.stop(AC.currentTime + 1.5);
  }
  function setHum(on) {
    if (!AC) return;
    if (on && state.sound && state.playing) {
      if (!humOsc) {
        humOsc = AC.createOscillator(); humGain = AC.createGain();
        humOsc.type = "triangle"; humOsc.frequency.value = 72;
        humGain.gain.value = 0.0;
        humOsc.connect(humGain); humGain.connect(AC.destination);
        humOsc.start();
      }
      humGain.gain.linearRampToValueAtTime(0.015, AC.currentTime + 0.6);
    } else if (humGain) {
      humGain.gain.linearRampToValueAtTime(0.0, AC.currentTime + 0.3);
    }
  }

  /* ── Build ──────────────────────────────────────────── */
  var els = {};
  function build() {
    var wrapper = document.querySelector(".sphere-wrapper");
    var wrap = document.querySelector(".sphere-canvas-wrap");
    var modeGroup = document.querySelector(".sphere-mode-controls");
    if (!wrapper || !wrap || !modeGroup) return false;
    if (document.querySelector("[data-sphere-orrery]")) return true;

    var toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "sphere-orrery-toggle";
    toggle.id = "sphere-mode-orrery";
    toggle.setAttribute("aria-pressed", "false");
    toggle.textContent = "Orrery";
    modeGroup.appendChild(toggle);

    var panel = document.createElement("section");
    panel.className = "sphere-orrery";
    panel.setAttribute("data-sphere-orrery", "");
    panel.setAttribute("aria-label", "Orrery Mode");
    panel.hidden = true;
    panel.innerHTML =
      "<div class='sphere-orrery-head'>" +
        "<h2 class='sphere-orrery-title'>Orrery Mode</h2>" +
        "<p class='sphere-orrery-sub'>The Sphere seen from above. The Hearth sits at the centre. One year walks around it. Tap any day to open it.</p>" +
      "</div>" +
      "<div class='sphere-orrery-stage'><canvas class='sphere-orrery-canvas' width='900' height='900' aria-label='Orrery drawing of the Pattern year around the Hearth'></canvas></div>" +
      "<div class='sphere-orrery-controls'>" +
        "<button type='button' class='sphere-orrery-btn' data-orrery-play>Pause</button>" +
        "<button type='button' class='sphere-orrery-btn' data-orrery-today>Go to today</button>" +
        "<button type='button' class='sphere-orrery-btn' data-orrery-doot>Day Out of Time</button>" +
        "<button type='button' class='sphere-orrery-btn' data-orrery-sound>Sound: off</button>" +
        "<button type='button' class='sphere-orrery-btn' data-orrery-close>Back to the Sphere</button>" +
      "</div>" +
      "<div class='sphere-orrery-slider-row'>" +
        "<label for='sphere-orrery-slider'>Travel the year</label>" +
        "<input id='sphere-orrery-slider' type='range' min='1' max='364' step='1' value='230'>" +
      "</div>" +
      "<div class='sphere-orrery-card' data-orrery-card aria-live='polite'></div>" +
      "<p class='sphere-orrery-note'>The rings outside the year are planet cycles, drawn close together so they can be compared. Cycles compared, not to scale. Mercury takes about 88 days to go round once. Venus takes about 225 days. Earth takes about 365 days. Mars takes about 687 days.</p>" +
      "<p class='sphere-orrery-note'>The straight gold line is the same day line. It reaches from the day you picked to the same Pattern day in other years: last year, next year, five years on, and ten years on. The Day Out of Time stands outside the count and is never numbered. In a leap span one more day appears beside it, the Deep Time Day.</p>" +
      "<div class='sphere-orrery-test' data-orrery-test>Checking the calendar fixtures...</div>";
    wrapper.insertBefore(panel, wrap);

    els.toggle = toggle;
    els.panel = panel;
    els.canvas = panel.querySelector(".sphere-orrery-canvas");
    els.ctx = els.canvas.getContext("2d");
    els.card = panel.querySelector("[data-orrery-card]");
    els.slider = panel.querySelector("#sphere-orrery-slider");
    els.playBtn = panel.querySelector("[data-orrery-play]");
    els.soundBtn = panel.querySelector("[data-orrery-sound]");
    els.testOut = panel.querySelector("[data-orrery-test]");

    toggle.addEventListener("click", function () { setMode(!state.on); });
    panel.querySelector("[data-orrery-close]").addEventListener("click", function () { setMode(false); });
    els.playBtn.addEventListener("click", function () {
      if (state.playing) { pauseTravel(true); }
      else {
        if (state.doot) { state.doot = false; state.deep = false; }
        state.playing = true;
        els.playBtn.textContent = "Pause";
        setHum(true);
      }
    });
    panel.querySelector("[data-orrery-today]").addEventListener("click", function () {
      var pos = todayPosition();
      if (!pos) return;
      pauseTravel(false);
      state.patternYear = pos.patternYear;
      if (pos.isDayOutOfTime || pos.isDeepTimeDay) {
        state.doot = true; state.deep = !!pos.isDeepTimeDay; state.floatDay = 364;
      } else if (pos.dayOfPatternYear) {
        select(pos.dayOfPatternYear, { chime: false });
      }
      commit();
      renderCard(true);
      draw(performance.now());
    });
    panel.querySelector("[data-orrery-doot]").addEventListener("click", function () {
      pauseTravel(false);
      selectDOOT();
      commit();
      draw(performance.now());
    });
    els.soundBtn.addEventListener("click", function () {
      state.sound = !state.sound;
      els.soundBtn.textContent = state.sound ? "Sound: on" : "Sound: off";
      els.soundBtn.classList.toggle("on", state.sound);
      if (state.sound) { ensureAudio(); renderCard(true); setHum(state.playing); }
      else setHum(false);
    });
    els.slider.addEventListener("input", function () {
      pauseTravel(false);
      select(Number(els.slider.value), { chime: false });
      draw(performance.now());
    });
    els.slider.addEventListener("change", function () {
      commit();
      renderCard(true);
    });
    els.canvas.addEventListener("click", onCanvasClick);

    window.addEventListener("sof:temporal-cursor-change", function () {
      if (!state.on || state.playing || state.committing) return;
      if (adoptFromCursor()) {
        els.slider.value = state.doot ? 364 : state.selected;
        renderCard(false);
        draw(performance.now());
      }
    });
    /* The cursor lands on an idle phase, after this layer may
       already stand built: when it announces itself, run the
       fixture line that was waiting for it. */
    window.addEventListener("sof:temporal-cursor-ready", runFixtureLine);

    runFixtureLine();
    return true;
  }

  /* ── Selection ──────────────────────────────────────── */
  function select(pd, opts) {
    opts = opts || {};
    state.doot = false;
    state.deep = false;
    state.selected = Math.max(1, Math.min(364, Math.round(pd)));
    state.floatDay = state.selected;
    els.slider.value = state.selected;
    state.planetKey = "";
    renderCard(opts.chime !== false);
  }
  function selectDOOT() {
    state.doot = true;
    state.deep = false;
    state.planetKey = "";
    renderCard(false);
    if (state.sound) playTone(196);
  }
  function pauseTravel(commitDay) {
    if (!state.playing) return;
    state.playing = false;
    els.playBtn.textContent = "Play";
    setHum(false);
    if (commitDay) {
      state.selected = Math.max(1, Math.min(364, Math.floor(state.floatDay) || 1));
      state.doot = false;
      state.deep = false;
      els.slider.value = state.selected;
      state.planetKey = "";
      commit();
      renderCard(false);
    }
  }

  /* ── The day card ───────────────────────────────────── */
  function renderCard(chime) {
    var pos = selectedPosition();
    var civil = selectedCivil();
    if (!pos) { els.card.innerHTML = ""; return; }
    if (state.doot) {
      var leapNote = pos.countedYearLength === 366
        ? " This span is a leap span, so the Deep Time Day stands beside it, also outside the count."
        : "";
      var title = state.deep ? "Deep Time Day" : "Day Out of Time";
      els.card.innerHTML = "<h3>" + title + "</h3>" +
        "<div class='big'>" + fmtCivilUTC(civil) + "</div>" +
        "<div class='small'>This day stands outside the count. It has no Pattern number and no Moon. The year rests here before Moon 1 begins again." + leapNote + "</div>";
      return;
    }
    var m = moonData(pos.moon);
    var a = archetype(pos.day);
    var years = "";
    YEAR_OFFS.forEach(function (off) {
      var y = state.patternYear + off;
      if (y < 0) return;
      var c = civilForPD(y, state.selected);
      var label = off === -1 ? "Last year" : off === 1 ? "Next year" : off === 5 ? "Five years on" : "Ten years on";
      years += "<div><b>" + label + ":</b> " + fmtCivilUTC(c) + " (Pattern Year " + y + ")</div>";
    });
    els.card.innerHTML = "<h3>Pattern Day " + pos.dayOfPatternYear + "</h3>" +
      "<div class='big'>Moon " + pos.moon + (m ? ", " + m.name : "") + " · Day " + pos.day + " of the Moon</div>" +
      "<div class='big'>" + (fmtCivilKey(pos.civilDate) || fmtCivilUTC(civil)) + "</div>" +
      (a ? "<div class='small'>Day word: " + a[0] + ". " + a[1] + "</div>" : "") +
      (m ? "<div class='small'>Moon heart: " + m.essence + ". Practice: " + m.practice + "</div>" : "") +
      "<div class='years'><div><b>The same day in other years</b></div>" + years + "</div>";
    if (chime && m) playTone(moonFreq(pos.moon));
  }

  /* ── Planet angles, from the protected positions layer ── */
  function planetAngleFor(p, civil) {
    if (p.id === "earth") {
      var days = (civil.getTime() - epochForPatternYear(1).getTime()) / DAYMS;
      return -Math.PI / 2 + (days / p.period) * Math.PI * 2;
    }
    var layer = window.LivingTimePlanetaryPositions;
    if (layer && typeof layer.calculatePlanet === "function") {
      var placed = layer.calculatePlanet(p.id, civil);
      if (placed && isFinite(placed.longitude)) return -Math.PI / 2 + placed.longitude * Math.PI / 180;
    }
    var daysE = (civil.getTime() - epochForPatternYear(1).getTime()) / DAYMS;
    return -Math.PI / 2 + (daysE / p.period) * Math.PI * 2;
  }
  function planetAngles(civil) {
    var key = civil.getTime();
    if (state.planetKey === key && state.planetAngles) return state.planetAngles;
    var out = {};
    PLANETS.forEach(function (p) { out[p.id] = planetAngleFor(p, civil); });
    state.planetAngles = out;
    state.planetKey = key;
    return out;
  }

  /* ── Drawing (the prototype's, part for part) ───────── */
  function angForPD(pd) { return -Math.PI / 2 + ((pd - 1) / 364) * Math.PI * 2; }

  function draw(now) {
    if (!els.ctx) return;
    var cv = els.canvas, ctx = els.ctx;
    var W = cv.width, H = cv.height, cx = W / 2, cy = H / 2, R = W / 2 - 14;
    ctx.clearRect(0, 0, W, H);
    var t = now / 1000;
    var civil = selectedCivil();
    var angles = planetAngles(civil);
    var today = todayPosition();
    var todayPD = today && !today.isDayOutOfTime && !today.isDeepTimeDay && today.patternYear === state.patternYear
      ? today.dayOfPatternYear : null;

    /* planet rings */
    PLANETS.forEach(function (p) {
      ctx.beginPath(); ctx.arc(cx, cy, R * p.r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(120,140,190,0.28)"; ctx.lineWidth = 1.5; ctx.stroke();
      var a = angles[p.id];
      var x = cx + Math.cos(a) * R * p.r, y = cy + Math.sin(a) * R * p.r;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fillStyle = p.color; ctx.fill();
      ctx.fillStyle = "rgba(220,226,245,0.85)"; ctx.font = "19px Georgia";
      var label = p.name + " · " + (p.period === 365.25 ? "365" : p.period) + " days";
      if (x > W * 0.72) { ctx.textAlign = "right"; ctx.fillText(label, x - 12, y - 10); }
      else { ctx.textAlign = "left"; ctx.fillText(label, x + 12, y - 10); }
    });
    /* same day echo rings */
    var echoR = [0.415, 0.475, 0.535, 0.595];
    echoR.forEach(function (rr) {
      ctx.beginPath(); ctx.arc(cx, cy, R * rr, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(244,201,93,0.13)"; ctx.lineWidth = 1; ctx.stroke();
    });
    /* year ring */
    var yr = 0.345;
    ctx.beginPath(); ctx.arc(cx, cy, R * yr, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(160,175,220,0.4)"; ctx.lineWidth = 2; ctx.stroke();
    for (var moon = 0; moon < 13; moon++) {
      var a0 = angForPD(moon * 28 + 1), a1 = angForPD(moon * 28 + 28) + (Math.PI * 2 / 364);
      ctx.beginPath(); ctx.arc(cx, cy, R * yr, a0, a1);
      ctx.strokeStyle = moon % 2 ? "rgba(244,201,93,0.20)" : "rgba(143,199,232,0.20)"; ctx.lineWidth = 13; ctx.stroke();
      var am = (a0 + a1) / 2;
      ctx.fillStyle = "rgba(230,234,248,0.9)"; ctx.font = "17px Georgia"; ctx.textAlign = "center";
      ctx.fillText(String(moon + 1), cx + Math.cos(am) * R * (yr + 0.045), cy + Math.sin(am) * R * (yr + 0.045) + 6);
    }
    for (var pd = 1; pd <= 364; pd++) {
      var a2 = angForPD(pd), x2 = cx + Math.cos(a2) * R * yr, y2 = cy + Math.sin(a2) * R * yr;
      ctx.beginPath(); ctx.arc(x2, y2, pd % 28 === 1 ? 3.4 : 2, 0, Math.PI * 2);
      ctx.fillStyle = pd === todayPD ? "#f4c95d" : "rgba(210,218,240,0.65)"; ctx.fill();
    }
    /* Day Out of Time dot, just past Pattern Day 364 */
    var da = angForPD(364) + (Math.PI * 2 / 364) * 1.6;
    var dx = cx + Math.cos(da) * R * yr, dy = cy + Math.sin(da) * R * yr;
    ctx.beginPath(); ctx.arc(dx, dy, state.doot ? 9 : 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#f4c95d"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = "rgba(244,201,93,0.9)"; ctx.font = "15px Georgia"; ctx.textAlign = "left";
    ctx.fillText("Day Out of Time", dx + 12, dy + 5);
    /* same day line and echoes */
    var sa = state.doot ? da : angForPD(state.selected);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(sa) * R * 0.10, cy + Math.sin(sa) * R * 0.10);
    ctx.lineTo(cx + Math.cos(sa) * R * 0.615, cy + Math.sin(sa) * R * 0.615);
    ctx.strokeStyle = "rgba(244,201,93,0.85)"; ctx.lineWidth = 2.4; ctx.stroke();
    YEAR_OFFS.forEach(function (off, i) {
      var y = state.patternYear + off;
      if (y < 0) return;
      var x = cx + Math.cos(sa) * R * echoR[i], yy = cy + Math.sin(sa) * R * echoR[i];
      ctx.beginPath(); ctx.arc(x, yy, 6, 0, Math.PI * 2); ctx.fillStyle = "#f4c95d"; ctx.fill();
      ctx.fillStyle = "rgba(242,236,217,0.95)"; ctx.font = "16px Georgia"; ctx.textAlign = "center";
      ctx.fillText(String(2025 + y), x + Math.cos(sa + Math.PI / 2) * 20, yy + Math.sin(sa + Math.PI / 2) * 20 + 5);
    });
    /* Moon ring, 28 ticks */
    var mr = 0.235;
    ctx.beginPath(); ctx.arc(cx, cy, R * mr, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(160,175,220,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
    var curDay = state.doot ? null : ((state.selected - 1) % 28) + 1;
    for (var d = 1; d <= 28; d++) {
      var a3 = -Math.PI / 2 + ((d - 1) / 28) * Math.PI * 2;
      var x3 = cx + Math.cos(a3) * R * mr, y3 = cy + Math.sin(a3) * R * mr;
      var lit = !state.doot && curDay && d <= curDay;
      ctx.beginPath(); ctx.arc(x3, y3, d === curDay ? 5 : 3, 0, Math.PI * 2);
      ctx.fillStyle = lit ? "#8fc7e8" : "rgba(190,200,230,0.4)"; ctx.fill();
    }
    ctx.fillStyle = "rgba(220,226,245,0.8)"; ctx.font = "15px Georgia"; ctx.textAlign = "center";
    ctx.fillText("Moon ring, 28 days", cx, cy + R * mr + 30);
    /* travelling today marker */
    var ta = angForPD(state.doot ? 364 : state.floatDay);
    var tx = cx + Math.cos(ta) * R * yr, ty = cy + Math.sin(ta) * R * yr;
    var pulse = 3 + Math.sin(t * 2.4) * 1.2;
    ctx.beginPath(); ctx.arc(tx, ty, 10 + pulse, 0, Math.PI * 2); ctx.fillStyle = "rgba(244,201,93,0.25)"; ctx.fill();
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fillStyle = "#f4c95d"; ctx.fill();
    ctx.strokeStyle = "#fff3d0"; ctx.lineWidth = 2; ctx.stroke();
    /* Hearth at the centre */
    var flick = 1 + Math.sin(t * 3.1) * 0.05 + Math.sin(t * 7.3) * 0.02;
    var grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, R * 0.13 * flick);
    grad.addColorStop(0, "rgba(255,214,120,0.95)");
    grad.addColorStop(0.45, "rgba(255,154,60,0.55)");
    grad.addColorStop(1, "rgba(255,154,60,0)");
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.13 * flick, 0, Math.PI * 2); ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.045, 0, Math.PI * 2); ctx.fillStyle = "#ffd873"; ctx.fill();
    ctx.fillStyle = "#2a1c05"; ctx.font = "bold 15px Georgia"; ctx.textAlign = "center";
    ctx.fillText("The Hearth", cx, cy + R * 0.085 + 14);
    /* ring captions */
    ctx.fillStyle = "rgba(220,226,245,0.75)"; ctx.font = "15px Georgia"; ctx.textAlign = "left";
    ctx.fillText("Year ring, 364 days, 13 Moons", 16, 26);
    ctx.fillText("Gold dots on the line: the same Pattern day in other years", 16, 48);
  }

  function frame(ts) {
    if (!state.on) { state.raf = 0; return; }
    if (state.lastTs === null) state.lastTs = ts;
    var dt = (ts - state.lastTs) / 1000;
    state.lastTs = ts;
    if (state.playing && !state.doot) {
      state.floatDay += dt * 1.4; /* gentle: about one Pattern day every 0.7 seconds */
      if (state.floatDay > 364) state.floatDay -= 364;
      var pd = Math.floor(state.floatDay);
      if (pd !== state.selected && pd >= 1) {
        state.selected = pd;
        els.slider.value = pd;
        state.planetKey = "";
        renderCard(false);
      }
    }
    draw(ts);
    state.raf = requestAnimationFrame(frame);
  }

  function onCanvasClick(ev) {
    var cv = els.canvas;
    var rect = cv.getBoundingClientRect();
    var x = (ev.clientX - rect.left) * (cv.width / rect.width);
    var y = (ev.clientY - rect.top) * (cv.height / rect.height);
    var cx = cv.width / 2, cy = cv.height / 2, R = cv.width / 2 - 14;
    var best = null, bestDist = 1e9;
    for (var pd = 1; pd <= 364; pd++) {
      var a = angForPD(pd), px = cx + Math.cos(a) * R * 0.345, py = cy + Math.sin(a) * R * 0.345;
      var dist = Math.hypot(x - px, y - py);
      if (dist < bestDist) { bestDist = dist; best = pd; }
    }
    var da = angForPD(364) + (Math.PI * 2 / 364) * 1.6;
    var ddx = cx + Math.cos(da) * R * 0.345, ddy = cy + Math.sin(da) * R * 0.345;
    if (Math.hypot(x - ddx, y - ddy) < 26 && Math.hypot(x - ddx, y - ddy) <= bestDist + 8) {
      pauseTravel(false);
      selectDOOT();
      commit();
      draw(performance.now());
      return;
    }
    if (bestDist < 34) {
      pauseTravel(false);
      select(best);
      commit();
      draw(performance.now());
    }
  }

  /* ── The fixture line, checked through the cursor ───── */
  function runFixtureLine() {
    if (!els.testOut) return;
    var c = cursor();
    if (!c || typeof c.resolvePosition !== "function") return; /* stays on "Checking..." until the cursor lands */
    var opts = { timeZone: "UTC", boundaryMode: "midnight" };
    function chk(label, date, exp) {
      var r = resolvePosition(date, opts);
      if (!r) return null;
      var ok = (exp.pd === undefined || r.dayOfPatternYear === exp.pd) &&
        (exp.moon === undefined || r.moon === exp.moon) &&
        (exp.day === undefined || r.day === exp.day) &&
        (exp.doot === undefined || r.isDayOutOfTime === exp.doot) &&
        (exp.deep === undefined || r.isDeepTimeDay === exp.deep);
      return { label: label, ok: ok };
    }
    var tests = [
      chk("Pattern Day 1 is April 17, 2026, Moon 1 Day 1", new Date(Date.UTC(2026, 3, 17, 12)), { pd: 1, moon: 1, day: 1 }),
      chk("Pattern Day 92 is Moon 4 Day 8", new Date(Date.UTC(2026, 6, 17, 12)), { pd: 92, moon: 4, day: 8 }),
      chk("Pattern Day 152 is Moon 6 Day 12", new Date(Date.UTC(2026, 8, 15, 12)), { pd: 152, moon: 6, day: 12 }),
      chk("December 2, 2026 is Pattern Day 230, Moon 9 Day 6", new Date(Date.UTC(2026, 11, 2, 12)), { pd: 230, moon: 9, day: 6 }),
      chk("Pattern Day 364 is Moon 13 Day 28", new Date(Date.UTC(2027, 3, 15, 12)), { pd: 364, moon: 13, day: 28 }),
      chk("Day Out of Time, April 16, 2027, is unnumbered", new Date(Date.UTC(2027, 3, 16, 12)), { pd: null, doot: true }),
      chk("Deep Time Day appears in the leap span ending April 2028", new Date(Date.UTC(2028, 3, 16, 12)), { deep: true }),
      chk("No Deep Time Day in a plain span", new Date(Date.UTC(2027, 3, 16, 12)), { deep: false })
    ];
    if (tests.some(function (x) { return x === null; })) return; /* the cursor is still landing; the ready event re-runs this */
    var pass = tests.filter(function (x) { return x.ok; }).length;
    els.testOut.innerHTML = "Calendar fixtures, checked in this page through the Sphere's own cursor at the midnight reading: " +
      tests.map(function (x) {
        return "<span class='" + (x.ok ? "pass" : "") + "'>" + (x.ok ? "PASS" : "FAIL") + "</span> " + x.label;
      }).join(" · ") + " · " + pass + " of " + tests.length + " passed.";
  }

  /* ── Mode on and off ────────────────────────────────── */
  function setMode(on) {
    if (!els.panel) return;
    state.on = !!on;
    els.toggle.setAttribute("aria-pressed", state.on ? "true" : "false");
    els.toggle.classList.toggle("on", state.on);
    root.classList.toggle("sphere-orrery-on", state.on);
    els.panel.hidden = !state.on;
    if (state.on) {
      runFixtureLine();
      adoptFromCursor();
      els.slider.value = state.doot ? 364 : state.selected;
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      state.playing = !reduced;
      els.playBtn.textContent = state.playing ? "Pause" : "Play";
      renderCard(false);
      state.lastTs = null;
      if (!state.raf) state.raf = requestAnimationFrame(frame);
    } else {
      if (state.playing) pauseTravel(true);
      state.playing = false;
      setHum(false);
      if (state.raf) cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  window.SOFSphereOrreryMode = { name: "orrery-mode", version: "1", setMode: setMode };

  /* ── Boot, late-safe like every companion layer ─────── */
  if (!build()) {
    var waiter = new MutationObserver(function () {
      if (build()) waiter.disconnect();
    });
    if (document.body) waiter.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", function () {
      if (build()) waiter.disconnect();
    });
  }
})();
