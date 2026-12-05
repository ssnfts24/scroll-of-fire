/*
 * The house's marks on the group Sphere — the marks layer
 * (Dec 5, 2026; the group Sphere design's stage 2, a named
 * protected release).
 *
 * Aaron's direction (Dec 4, 2026): when people schedule in the
 * Discord house, the meeting stands on the group's shared
 * Sphere by the same act, no second step. The bot writes the
 * marks feed (three fields per meeting: the Pattern day index,
 * the topic, the setter's colour, and the file's written time)
 * to the receiving address (netlify/functions/sphere-marks);
 * this module, loaded by the Discord bridge in Discord mode
 * only, reads that feed from the same origin and draws the
 * marks inside the scene.
 *
 * The laws this layer keeps:
 *
 *   - MARKS, NOT WORDS. The face carries a point of colour on
 *     the day, at presence strength. No topic ever stands
 *     written on the face.
 *   - EVERY MARK EXPLAINS ITSELF AT A TOUCH. A tap (the pick
 *     road) or a hover on approach (the semantic target road)
 *     speaks one line: the topic, and the day in both
 *     reckonings, Pattern and civil. Nothing more crosses,
 *     because nothing more is in the feed.
 *   - FAILURE IS SAID PLAINLY. When the feed cannot be read,
 *     or the file it carries has gone stale past an hour, the
 *     Sphere stands WITHOUT the house's marks and says so in
 *     one plain line in the framing. It never invents a mark
 *     and never shows a stale file as if it were fresh. The
 *     instrument itself is untouched by the feed either way.
 *   - DISCORD MODE ONLY. The bridge loads this module only
 *     inside the Activity; the module also checks the mode
 *     class itself and stands down anywhere else. The open
 *     web never fetches the feed and never sees the marks.
 *   - THE SANCTIONED SEAM ONLY. The marks stand in the scene
 *     through the Sphere's extension host, the seam the Hearth
 *     itself uses, as one extension ("discord-house-marks").
 *     No geometry, rendering, camera, motion, or selection
 *     code is touched; day seats come from the calendar
 *     geometry's own day angles and the materials' own
 *     pattern-ring radius, read at runtime.
 */
(function (global) {
  "use strict";

  /* ---------------------------------------------------------------
   * The pure core — pinned by tests.
   * --------------------------------------------------------------- */

  var ANCHOR_UTC = Date.UTC(2026, 3, 17); /* Moon 1 Day 1, PY 1 */
  var DAY_MS = 86400000;
  var STALE_MS = 3600000; /* one hour */
  var DAYS_IN_YEAR = 364;

  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May",
    "June", "July", "August", "September", "October", "November",
    "December"];

  function civilFromIndex(dayIndex) {
    return new Date(ANCHOR_UTC + Math.round(dayIndex) * DAY_MS);
  }

  function yearStartUtc(patternYear) {
    return Date.UTC(2025 + patternYear, 3, 17);
  }

  /* The Pattern reckoning for a day index, by the same fixed
   * arithmetic the bot's Sphere module runs (its fixtures are
   * the standing ones; this core is pinned against them). */
  function reckon(dayIndex) {
    var civil = civilFromIndex(dayIndex);
    var year = civil.getUTCFullYear();
    var startYear = civil >= new Date(Date.UTC(year, 3, 17))
      ? year : year - 1;
    var patternYear = startYear - 2026 + 1;
    var offset = Math.round(
      (civil.getTime() - yearStartUtc(patternYear)) / DAY_MS);
    if (offset < 0) {
      patternYear -= 1;
      offset = Math.round(
        (civil.getTime() - yearStartUtc(patternYear)) / DAY_MS);
    }
    var base = {
      dayIndex: Math.round(dayIndex),
      civil: civil,
      civilISO: civil.toISOString().slice(0, 10),
      patternYear: patternYear,
      /* The civil year whose Sphere model carries this Pattern
       * year: the year the Pattern year begins in. */
      modelYear: 2025 + patternYear
    };
    if (offset < DAYS_IN_YEAR) {
      var pd = offset + 1;
      return Object.assign(base, {
        kind: "day",
        patternDay: pd,
        moon: Math.floor((pd - 1) / 28) + 1,
        moonDay: ((pd - 1) % 28) + 1
      });
    }
    if (offset === DAYS_IN_YEAR) {
      return Object.assign(base, {
        kind: "out_of_time", patternDay: null, moon: null,
        moonDay: null
      });
    }
    return Object.assign(base, {
      kind: "deep_time", patternDay: null, moon: null,
      moonDay: null
    });
  }

  function civilWords(civil) {
    return WEEKDAYS[civil.getUTCDay()] + ", " +
      MONTHS[civil.getUTCMonth()] + " " + civil.getUTCDate() +
      ", " + civil.getUTCFullYear();
  }

  function patternWords(info) {
    if (info.kind === "day") {
      return "Pattern Day " + info.patternDay + ", Moon " +
        info.moon + " Day " + info.moonDay;
    }
    if (info.kind === "out_of_time") return "the Day Out of Time";
    return "the Deep Time Day";
  }

  /* The one line a mark speaks: the topic, and the day in both
   * reckonings. Nothing more, because the feed holds nothing
   * more. */
  function tellingFor(mark) {
    var info = reckon(mark.day);
    return String(mark.topic || "") + " · " + patternWords(info) +
      " · " + civilWords(info.civil);
  }

  /* The day's seat on the year ring: the calendar geometry's
   * own angle law ((day - 0.5) / 364 of the circle), the same
   * angle-to-XZ turn the renderer makes, at the pattern ring's
   * radius, lifted a breath above the day nodes. Unnumbered
   * days stand at the Year Gate, just outside the ring. */
  function seatFor(dayIndex, ringRadius) {
    var info = reckon(dayIndex);
    var r = Number(ringRadius) > 0 ? Number(ringRadius) : 0.7;
    var angle;
    var radius = r;
    if (info.kind === "day") {
      angle = ((info.patternDay - 0.5) / DAYS_IN_YEAR) * 360;
    } else {
      angle = 0;
      radius = r * 1.07;
    }
    var rad = ((angle - 90) * Math.PI) / 180;
    return {
      x: radius * Math.cos(rad),
      y: 0.014,
      z: radius * Math.sin(rad),
      angle: angle,
      radius: radius,
      kind: info.kind
    };
  }

  /* The feed's standing at a moment: fresh, stale, empty, or
   * (by the caller's word when the read itself failed) down. */
  function feedState(feed, nowMs) {
    if (!feed || !Array.isArray(feed.marks) || !feed.writtenAt) {
      return { state: "empty", ageMs: null };
    }
    var written = Date.parse(feed.writtenAt);
    if (!Number.isFinite(written)) {
      return { state: "empty", ageMs: null };
    }
    var age = Math.max(0, nowMs - written);
    return { state: age > STALE_MS ? "stale" : "fresh", ageMs: age };
  }

  /* The one plain line for a feed that is not standing fresh.
   * Fresh has no line: the marks stand, and that is the news. */
  function noteFor(state, ageMs) {
    if (state === "down") {
      return "The house's marks are not reaching this Sphere right now.";
    }
    if (state === "stale") {
      var hours = Math.floor((ageMs || 0) / STALE_MS);
      var when = hours >= 2 ? hours + " hours ago" : "over an hour ago";
      return "The house's marks were last written " + when +
        " and have gone stale, so they are not shown.";
    }
    if (state === "empty") {
      return "No house marks have been written yet.";
    }
    return null;
  }

  /* Marks standing on the shown model year, grouped by day so
   * a day's several marks can stand in a small radial row. */
  function marksForModelYear(feed, modelYear) {
    var out = [];
    if (!feed || !Array.isArray(feed.marks)) return out;
    var perDay = new Map();
    feed.marks.forEach(function (mark) {
      var info = reckon(mark.day);
      if (info.modelYear !== Number(modelYear)) return;
      var seen = perDay.get(info.dayIndex) || 0;
      perDay.set(info.dayIndex, seen + 1);
      out.push({ mark: mark, info: info, slot: seen });
    });
    return out;
  }

  var core = Object.freeze({
    ANCHOR_UTC: ANCHOR_UTC,
    STALE_MS: STALE_MS,
    reckon: reckon,
    civilFromIndex: civilFromIndex,
    tellingFor: tellingFor,
    seatFor: seatFor,
    feedState: feedState,
    noteFor: noteFor,
    marksForModelYear: marksForModelYear
  });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = core;
  }
  global.SphereDiscordMarksCore = core;

  /* ---------------------------------------------------------------
   * Browser layer — Discord mode only. Guarded so importing
   * this file in a test run touches no DOM.
   * --------------------------------------------------------------- */
  if (typeof document === "undefined" || typeof window === "undefined") return;
  if (!document.documentElement.classList.contains("sof-discord-mode")) return;

  var FEED_REFRESH_MS = 180000; /* every few minutes */

  var state = {
    feed: null,
    standing: "down", /* until a read says otherwise */
    ageMs: null,
    group: null,
    context: null,
    builtKey: "",
    noteEl: null,
    registered: false,
    disposed: false
  };

  function feedUrl() {
    try {
      var cfg = global.SphereDiscordMarksConfig;
      if (cfg && cfg.feedUrl) return String(cfg.feedUrl);
    } catch (e) { /* the default stands */ }
    return "/.netlify/functions/sphere-marks";
  }

  function ringRadius() {
    try {
      var sizes = global.LivingTimeSphereM &&
        global.LivingTimeSphereM.SIZES;
      if (sizes && Number(sizes.patternRing) > 0) {
        return Number(sizes.patternRing);
      }
    } catch (e) { /* the geometry's own default stands */ }
    return 0.7;
  }

  function noteElement() {
    if (state.noteEl && state.noteEl.isConnected) return state.noteEl;
    var wrap = document.querySelector(".sphere-canvas-wrap") ||
      document.querySelector(".sphere-stage") || document.body;
    if (!wrap) return null;
    var el = document.createElement("div");
    el.className = "sof-house-marks-note";
    el.setAttribute("role", "status");
    el.hidden = true;
    wrap.appendChild(el);
    state.noteEl = el;
    return el;
  }

  function showNote() {
    var el = noteElement();
    if (!el) return;
    var line = core.noteFor(state.standing, state.ageMs);
    if (line) {
      el.textContent = line;
      el.hidden = false;
    } else {
      el.textContent = "";
      el.hidden = true;
    }
  }

  function clearMarks() {
    if (!state.group) return;
    while (state.group.children.length) {
      state.group.remove(state.group.children[0]);
    }
    state.builtKey = "";
  }

  function buildMarks(context) {
    var THREE = context && context.THREE;
    if (!THREE || !state.group) return;
    var modelYear = Number(context.selectedYear) || null;
    var key = modelYear + "|" +
      (state.feed ? state.feed.writtenAt || "" : "") + "|" +
      state.standing;
    if (key === state.builtKey) return;
    state.builtKey = key;
    clearMarks();
    state.builtKey = key;
    if (state.standing !== "fresh" || !modelYear) return;
    var r = ringRadius();
    core.marksForModelYear(state.feed, modelYear).forEach(
      function (entry) {
        var seat = core.seatFor(entry.info.dayIndex, r);
        var lift = 1 + entry.slot * 0.05;
        var holder = new THREE.Group();
        holder.name = "house-mark";
        holder.position.set(seat.x * lift, seat.y, seat.z * lift);
        var color = new THREE.Color(entry.mark.color || "#FFD35C");
        var halo = new THREE.Mesh(
          new THREE.CircleGeometry(0.034, 24),
          new THREE.MeshBasicMaterial({
            color: color, transparent: true, opacity: 0.22,
            depthWrite: false
          }));
        halo.rotation.x = -Math.PI / 2;
        var disc = new THREE.Mesh(
          new THREE.CircleGeometry(0.02, 24),
          new THREE.MeshBasicMaterial({
            color: color, transparent: true, opacity: 0.95,
            depthWrite: false
          }));
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.001;
        holder.add(halo);
        holder.add(disc);
        holder.userData.houseMark = {
          day: entry.info.dayIndex,
          topic: entry.mark.topic,
          color: entry.mark.color,
          line: core.tellingFor(entry.mark)
        };
        state.group.add(holder);
      });
    if (context.requestRender) context.requestRender();
  }

  var extension = {
    id: "discord-house-marks",
    metadata: {
      version: "1.0.0",
      purpose: "the Discord house's meeting marks on the group Sphere, from the three-field marks feed"
    },

    mount: function (context) {
      state.context = context;
      state.disposed = false;
      var THREE = context && context.THREE;
      if (!THREE || !context.scene) return;
      if (!state.group) {
        state.group = new THREE.Group();
        state.group.name = "discord-house-marks";
      }
      if (!state.group.parent) context.scene.add(state.group);
      buildMarks(context);
    },

    update: function (context) {
      state.context = context;
      if (state.group && !state.group.parent && context.scene) {
        context.scene.add(state.group);
      }
      buildMarks(context);
    },

    pick: function (context) {
      if (!state.group || !context.raycaster) return null;
      var hits = context.raycaster.intersectObject(state.group, true);
      if (!hits.length) return null;
      var obj = hits[0].object;
      var data = null;
      while (obj) {
        if (obj.userData && obj.userData.houseMark) {
          data = obj.userData.houseMark;
          break;
        }
        obj = obj.parent;
      }
      if (!data) return null;
      return {
        handled: true,
        type: "discord-house-mark",
        label: data.topic,
        title: data.topic,
        summary: data.line,
        position: hits[0].point
          ? { x: hits[0].point.x, y: hits[0].point.y, z: hits[0].point.z }
          : null
      };
    },

    semanticTargets: function (context) {
      if (state.standing !== "fresh" || !state.feed) return [];
      var modelYear = Number(context && context.selectedYear) || null;
      if (!modelYear) return [];
      var r = ringRadius();
      return core.marksForModelYear(state.feed, modelYear).map(
        function (entry, i) {
          var seat = core.seatFor(entry.info.dayIndex, r);
          return {
            id: "house-mark-" + entry.info.dayIndex + "-" + i,
            label: entry.mark.topic,
            detail: core.tellingFor(entry.mark),
            kind: "discord-house-mark",
            worldX: seat.x, worldY: seat.y + 0.02, worldZ: seat.z,
            priority: 70,
            showDistance: 2.6, resetDistance: 3.0,
            detailDistance: 1.4,
            interactive: true
          };
        });
    },

    dispose: function () {
      state.disposed = true;
      clearMarks();
    }
  };

  function register() {
    if (state.registered) return;
    try {
      var host = global.LivingTimeSphereExtensionHost;
      if (host && typeof host.register === "function") {
        host.register(extension);
        state.registered = true;
      }
    } catch (e) { /* the instrument stands without the marks */ }
  }

  function applyFeed(feed) {
    var now = Date.now();
    var reading = core.feedState(feed, now);
    state.feed = reading.state === "empty" ? null : feed;
    state.standing = reading.state;
    state.ageMs = reading.ageMs;
    if (state.standing !== "fresh") clearMarks();
    state.builtKey = "";
    if (state.context) buildMarks(state.context);
    showNote();
  }

  function fetchFeed() {
    if (state.disposed) return;
    var url = feedUrl();
    fetch(url, { cache: "no-store", credentials: "same-origin" })
      .then(function (resp) {
        if (!resp.ok) throw new Error("feed " + resp.status);
        return resp.json();
      })
      .then(function (feed) { applyFeed(feed); })
      .catch(function () {
        state.standing = "down";
        state.ageMs = null;
        clearMarks();
        showNote();
      });
  }

  function scheduleMidnightFetch() {
    var now = new Date();
    var next = new Date(now.getFullYear(), now.getMonth(),
      now.getDate() + 1, 0, 0, 5);
    setTimeout(function () {
      fetchFeed();
      scheduleMidnightFetch();
    }, Math.max(1000, next.getTime() - now.getTime()));
  }

  register();
  window.addEventListener("livingtime:ready", register);
  fetchFeed();
  setInterval(fetchFeed, FEED_REFRESH_MS);
  scheduleMidnightFetch();

  /* The harness and the house's own proof read the layer's
   * standing here: what the feed said, what stands drawn. */
  global.SphereDiscordMarks = {
    core: core,
    extension: extension,
    standing: function () {
      return {
        state: state.standing,
        ageMs: state.ageMs,
        marksDrawn: state.group ? state.group.children.length : 0,
        feedMarks: state.feed ? state.feed.marks.length : 0
      };
    },
    refresh: fetchFeed
  };
})(typeof globalThis !== "undefined" ? globalThis : this);
