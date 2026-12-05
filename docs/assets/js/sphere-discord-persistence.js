/*
 * The Sphere as a Discord Activity — standing that survives
 * (Dec 5, 2026). A companion to the bridge
 * (sphere-discord-activity.js), loaded by it only in Discord
 * mode; on the open web this file is never fetched.
 *
 * Aaron's report (Dec 5, 2026): "When I exit out the discord
 * screen the sphere goes away." The split, honestly:
 *   - Discord ends an Activity session when its host leaves
 *     the voice channel, closes the Activity, or leaves the
 *     app — that is the platform's lifecycle, not ours.
 *   - But a relaunch always opened the Sphere at its defaults
 *     (the page mounts mode "today" and reads standing only
 *     from its URL, and Discord's launch params carry none),
 *     and nothing presented a face while the surface was
 *     paused — so the Sphere he came back to was never the
 *     Sphere he left, and the voice tile showed black. That
 *     half is ours, and this module is the fix.
 *
 * What it does, all inside Discord mode:
 *   1. KEEPS THE STANDING. On a slow beat, and again the
 *      moment the document hides or unloads, it reads the
 *      standing through the page's own public surfaces —
 *      LivingTimeSphereUi.getState() for the year, view,
 *      selected day and marker, motion, and whether time is
 *      playing; LivingTimeSphereCamera.getState() for the
 *      camera — and keeps it in local storage on the
 *      Activity's own origin under one key. Nothing else is
 *      stored; no keeper record is read or carried (the
 *      proxied origin holds none in any case).
 *   2. RESTORES IT WHOLE. On a fresh launch, once the
 *      instrument stands, a saved standing is put back
 *      through the same public roads the keeper's own hands
 *      use: the view's own mode button, the UI's public
 *      selectDay, the camera's setState, the temporal Play
 *      button. A return feels like the Sphere waited.
 *   3. SHOWS A FACE WHILE PAUSED. While visible, the module
 *      keeps a still of the stage as it stands (the WebGL
 *      canvas read back in-frame, or the fallback renderer's
 *      SVG serialised — whichever surface is live). When the
 *      document hides, unloads, or the stage's WebGL context
 *      is lost, the still stands full-frame in the mode's own
 *      overlay seat instead of a black surface; when the
 *      instrument paints again, the still lifts.
 *
 * Bounds: this module never touches geometry, rendering,
 * camera, motion, selection, or label code. It calls only
 * the public surfaces named above and the page's own
 * controls. Any failure anywhere stands down quietly and
 * leaves the instrument exactly as it stands on the open
 * web.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  if (!root.classList.contains("sof-discord-mode")) return;

  var KEY = "sof.sphere.discord.standing.v1";
  var VIEW_MODES = ["today", "passage", "years", "pattern"];
  var CAPTURE_BEAT_MS = 1500;
  var STILL_BEAT_MS = 3000;
  var RESTORE_SETTLE_MS = 700;
  var WAIT_LIMIT_MS = 45000;

  var startedAt = Date.now();
  var instrumentReady = false;
  var restoreDone = false;
  var lastWritten = "";
  var lastStill = null; /* {src, w, h} — an <img>-ready URL */
  var faceShown = false;

  function now() { return Date.now(); }

  /* ── The standing: read, validate, write ───────────────── */

  function readStanding() {
    try {
      var ui = window.LivingTimeSphereUi;
      var cam = window.LivingTimeSphereCamera;
      if (!ui || typeof ui.getState !== "function") return null;
      var s = ui.getState() || {};
      var c = null;
      if (cam && typeof cam.getState === "function") {
        try { c = cam.getState(); } catch (e) { c = null; }
      }
      var day = Number(s.selectedDayOfYear);
      return {
        v: 1,
        savedAt: now(),
        year: Number(s.year) || null,
        viewMode: VIEW_MODES.indexOf(s.viewMode) >= 0 ? s.viewMode : null,
        selectedDayOfYear: isFinite(day) && day >= 1 && day <= 366 ? Math.round(day) : null,
        selectedMarker: typeof s.selectedMarker === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(s.selectedMarker)
          ? s.selectedMarker : null,
        motionMode: typeof s.motionMode === "string" ? s.motionMode : null,
        playing: s.temporalPlaybackActive === true,
        camera: c && isFinite(c.dist) && isFinite(c.phi) && isFinite(c.theta)
          ? {
              dist: c.dist,
              phi: c.phi,
              theta: c.theta,
              driftEnabled: c.driftEnabled === true,
            }
          : null,
      };
    } catch (e) {
      return null;
    }
  }

  function validateStanding(rec) {
    if (!rec || typeof rec !== "object" || rec.v !== 1) return null;
    var out = {
      v: 1,
      savedAt: Number(rec.savedAt) || 0,
      year: Number(rec.year) || null,
      viewMode: VIEW_MODES.indexOf(rec.viewMode) >= 0 ? rec.viewMode : null,
      selectedDayOfYear: null,
      selectedMarker: null,
      motionMode: typeof rec.motionMode === "string" ? rec.motionMode : null,
      playing: rec.playing === true,
      camera: null,
    };
    var day = Number(rec.selectedDayOfYear);
    if (isFinite(day) && day >= 1 && day <= 366) out.selectedDayOfYear = Math.round(day);
    if (typeof rec.selectedMarker === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(rec.selectedMarker)) {
      out.selectedMarker = rec.selectedMarker;
    }
    var c = rec.camera;
    if (c && isFinite(c.dist) && isFinite(c.phi) && isFinite(c.theta)
        && c.dist >= 0.5 && c.dist <= 10.5
        && c.phi >= -0.25 && c.phi <= Math.PI + 0.25
        && c.theta >= -Math.PI * 4 - 0.25 && c.theta <= Math.PI * 4 + 0.25) {
      out.camera = {
        dist: c.dist, phi: c.phi, theta: c.theta,
        driftEnabled: c.driftEnabled === true,
      };
    }
    if (!out.viewMode && out.selectedDayOfYear == null && !out.camera) return null;
    return out;
  }

  function loadStanding() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      return validateStanding(JSON.parse(raw));
    } catch (e) {
      return null;
    }
  }

  function saveStanding() {
    try {
      var rec = readStanding();
      if (!rec) return false;
      var body = JSON.stringify(rec);
      /* The savedAt stamp changes every read; compare the
         standing itself so an idle Sphere is not rewritten
         on every beat. */
      var stamp = rec.savedAt;
      rec.savedAt = 0;
      var key = JSON.stringify(rec);
      rec.savedAt = stamp;
      if (key === lastWritten) return false;
      lastWritten = key;
      window.localStorage.setItem(KEY, body);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── The instrument's public roads ─────────────────────── */

  function instrumentStands() {
    try {
      var ui = window.LivingTimeSphereUi;
      var container = document.getElementById("sphere-container");
      if (!ui || typeof ui.getState !== "function" || !container) return false;
      var stage = container.querySelector("canvas, svg");
      if (!stage) return false;
      var r = container.getBoundingClientRect();
      return r.height > 40 && stage.getBoundingClientRect().height > 20;
    } catch (e) {
      return false;
    }
  }

  function clickById(id) {
    var el = document.getElementById(id);
    if (el && typeof el.click === "function") { el.click(); return true; }
    return false;
  }

  function applyStanding(rec) {
    var applied = [];
    try {
      var ui = window.LivingTimeSphereUi;
      var cam = window.LivingTimeSphereCamera;
      var before = (ui && ui.getState && ui.getState()) || {};

      /* The view first: the day and camera seats are read
         against the view that holds them. */
      if (rec.viewMode && rec.viewMode !== before.viewMode) {
        if (clickById("sphere-mode-" + rec.viewMode)) applied.push("view");
      }

      if (rec.selectedDayOfYear != null && ui && typeof ui.selectDay === "function") {
        var opts = { source: "discord-standing-restore" };
        if (rec.year) opts.year = rec.year;
        if (rec.selectedMarker) opts.marker = rec.selectedMarker;
        if (ui.selectDay(rec.selectedDayOfYear, opts)) applied.push("day");
      }

      if (rec.camera && cam && typeof cam.setState === "function") {
        cam.setState({
          dist: rec.camera.dist,
          phi: rec.camera.phi,
          theta: rec.camera.theta,
        });
        applied.push("camera");
        if (rec.camera.driftEnabled && typeof cam.startDrift === "function") {
          try { cam.startDrift(performance.now()); applied.push("drift"); } catch (e) { /* still */ }
        }
      }

      /* Playing is resumed last, once the day it steps from
         stands. The page stops playback itself when the
         document hides; the Play button is its own road
         back, pressed only if it is not already playing. */
      if (rec.playing) {
        var state = (ui && ui.getState && ui.getState()) || {};
        if (state.temporalPlaybackActive !== true) {
          if (clickById("sphere-temporal-play")) applied.push("play");
        } else {
          applied.push("play");
        }
      }
    } catch (e) { /* a partial restore still stands */ }
    return applied;
  }

  function restoreOnce() {
    if (restoreDone) return;
    restoreDone = true;
    var rec = loadStanding();
    if (!rec) {
      root.dataset.discordStanding = "none-saved";
      saveStanding();
      return;
    }
    var applied = applyStanding(rec);
    root.dataset.discordStanding = "restored";
    root.dataset.discordStandingApplied = applied.join(",");
    try {
      console.info("[sphere-discord] standing restored:", applied.join(", ") || "nothing to change");
    } catch (e) { /* quiet */ }
    /* The restored standing is the standing now; keep the
       record fresh from here. */
    lastWritten = "";
    saveStanding();
  }

  /* ── The still face ────────────────────────────────────── */

  var faceEl = null;
  var faceImg = null;

  function ensureFace() {
    if (faceEl) return faceEl;
    try {
      faceEl = document.createElement("div");
      faceEl.className = "sof-discord-stillface";
      faceEl.setAttribute("aria-hidden", "true");
      faceEl.hidden = true;
      faceImg = document.createElement("img");
      faceImg.alt = "";
      faceImg.draggable = false;
      faceEl.appendChild(faceImg);
      document.body.appendChild(faceEl);
    } catch (e) {
      faceEl = null;
    }
    return faceEl;
  }

  function showFace() {
    if (!lastStill) return;
    var el = ensureFace();
    if (!el || !faceImg) return;
    try {
      if (faceImg.getAttribute("src") !== lastStill.src) {
        faceImg.src = lastStill.src;
      }
      el.hidden = false;
      /* A frame for the class to land before the fade reads. */
      requestAnimationFrame(function () {
        if (faceEl) faceEl.classList.add("is-shown");
      });
      faceShown = true;
    } catch (e) { /* the instrument's own face stands */ }
  }

  function hideFace() {
    if (!faceEl) { faceShown = false; return; }
    try {
      faceEl.classList.remove("is-shown");
      faceEl.hidden = true;
    } catch (e) { /* quiet */ }
    faceShown = false;
  }

  var scratch = null;
  function canvasLooksAlive(ctx2d, w, h) {
    /* A cleared or never-painted buffer reads as one flat
       colour (or full transparency). Sample a coarse grid:
       a living Sphere never agrees with itself everywhere. */
    try {
      var data = ctx2d.getImageData(0, 0, w, h).data;
      var first = null;
      var varied = 0;
      for (var i = 0; i < data.length; i += 4 * 7) {
        var px = data[i] + "," + data[i + 1] + "," + data[i + 2] + "," + data[i + 3];
        if (first === null) { first = px; continue; }
        if (px !== first) { varied++; if (varied >= 3) return true; }
      }
      return false;
    } catch (e) {
      return false;
    }
  }

  function captureStill() {
    if (document.hidden) return;
    try {
      var container = document.getElementById("sphere-container");
      if (!container) return;
      var canvas = container.querySelector("canvas");
      if (canvas && canvas.width > 40 && canvas.height > 40) {
        /* Read back inside a frame callback: with no
           preserved drawing buffer, the canvas only reads
           truly between its paint and the compositor. */
        requestAnimationFrame(function () {
          try {
            if (document.hidden) return;
            if (!scratch) scratch = document.createElement("canvas");
            var w = 96, h = Math.max(24, Math.round(96 * canvas.height / canvas.width));
            scratch.width = w; scratch.height = h;
            var ctx = scratch.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(canvas, 0, 0, w, h);
            if (!canvasLooksAlive(ctx, w, h)) return;
            var url = canvas.toDataURL("image/jpeg", 0.72);
            if (url && url.length > 200) {
              lastStill = { src: url, w: canvas.width, h: canvas.height };
            }
          } catch (e) { /* a tainted or lost canvas keeps the last still */ }
        });
        return;
      }
      var svg = container.querySelector("svg");
      if (svg) {
        var xml = new XMLSerializer().serializeToString(svg);
        if (xml && xml.length > 200) {
          var url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
          if (!lastStill || lastStill.src !== url) {
            lastStill = { src: url, w: svg.clientWidth || 0, h: svg.clientHeight || 0 };
          }
        }
      }
    } catch (e) { /* the last still stands */ }
  }

  /* ── Lifecycle wiring ──────────────────────────────────── */

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      saveStanding();
      showFace();
    } else {
      /* The instrument repaints on its own beat; give it two
         frames and a breath, then lift the still. */
      setTimeout(function () {
        requestAnimationFrame(function () {
          requestAnimationFrame(hideFace);
        });
      }, 160);
    }
  });

  window.addEventListener("pagehide", function () {
    saveStanding();
    showFace();
  });

  window.addEventListener("beforeunload", function () {
    saveStanding();
  });

  /* A lost WebGL context is the other black surface: the
     still stands in its seat until the context returns. We
     only listen — the context and its recovery stay the
     renderer's own. */
  document.addEventListener("webglcontextlost", function () {
    showFace();
  }, true);
  document.addEventListener("webglcontextrestored", function () {
    setTimeout(hideFace, 240);
  }, true);

  /* ── Boot: wait for the instrument, restore, then keep ── */

  var beat = setInterval(function () {
    if (!instrumentReady) {
      if (instrumentStands()) {
        instrumentReady = true;
        setTimeout(restoreOnce, RESTORE_SETTLE_MS);
      } else if (now() - startedAt > WAIT_LIMIT_MS) {
        /* The instrument never stood (a hard failure above
           us): stand down rather than beat forever. */
        clearInterval(beat);
        root.dataset.discordStanding = "no-instrument";
      }
      return;
    }
    saveStanding();
  }, CAPTURE_BEAT_MS);

  var stillBeat = setInterval(function () {
    if (instrumentReady && !document.hidden) captureStill();
  }, STILL_BEAT_MS);

  window.SphereDiscordPersistence = {
    version: 1,
    key: KEY,
    readStanding: readStanding,
    loadStanding: loadStanding,
    saveStanding: saveStanding,
    captureStill: captureStill,
    hasStill: function () { return !!lastStill; },
    faceShown: function () { return faceShown; },
    restored: function () { return restoreDone; },
  };
})();
