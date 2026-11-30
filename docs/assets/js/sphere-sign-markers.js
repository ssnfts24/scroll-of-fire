/*
 * sphere-sign-markers.js — the signs on their days, on the Sphere.
 *
 * Aaron's direction (Nov 29, 2026): coincidences and
 * synchronicities are logged through the calendar, spoken or
 * typed to the Spark — Pattern coordinates + the sign — and
 * recurrences surface as observations, never verdicts. The
 * Living Day app carries the log (SignsLog, one record per
 * sign: the keeper's words verbatim, the day's Pattern
 * coordinates computed at logging). This layer is the site's
 * READ side of that same log:
 *
 *   1. A small true marker stands on the Sphere's face for
 *      every day that carries a sign — a gold diamond at the
 *      day plate's corner, with a count when the day holds
 *      more than one. No entry in the log, no marker: nothing
 *      is decorated, seeded, or invented. The log ships empty
 *      and this layer shows nothing until the keeper's own
 *      signs stand in the record.
 *
 *   2. The Selected day room shows the opened day's signs —
 *      the words verbatim, with the entry's own coordinate —
 *      in a small block at the foot of the Day Desk's room.
 *      A day with no signs shows no block.
 *
 * The record read, two roads, both read-only:
 *   - the Life Atlas repository — the same record the
 *     Calendar reads (CodexLifeAtlasRuntime) — records whose
 *     subtype or tags name them signs (subtype "sign" or the
 *     "sign" tag), their words from the record's payload or
 *     title, their coordinate from the record's temporal
 *     block;
 *   - the plain local mirror "sof.signs.v1", an array of
 *     entries in the exact SignsLog shape (id, civilDate,
 *     patternYear, patternDay, moon, moonDay, moonName,
 *     intercalary, words, at) — the shape the design names,
 *     for the day a write road lands on the site.
 * This layer creates, alters, and deletes no record, writes
 * no storage, and keeps no store of its own.
 *
 * The face work follows the schedule beacons' law (Nov 24,
 * 2026): markers stand in this layer's own element inside the
 * canvas wrap; a marker's place is read from its day label's
 * published geometry (inline left/top + transform), never a
 * per-frame layout read; the label set is rebuilt only when
 * the label container's children change; the loop sleeps
 * when the page is hidden, the stage is off-screen, or the
 * Sphere stands frozen. No protected file is touched.
 */
(function (global) {
  "use strict";
  if (global.__sphereSignMarkers) return;
  global.__sphereSignMarkers = true;

  var MIRROR_KEY = "sof.signs.v1";
  var MARKER_GLYPH = "◆";

  /* ── The record read ─────────────────────────────────────── */

  function cleanWords(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function cleanInt(value) {
    var n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  /* One sign, normalized from either road. A sign with no
   * words is no sign (the log's own rule); a sign with no
   * Pattern day cannot stand on the face, but its words can
   * still stand in the day room when its civil date is the
   * opened day — both keys are kept. */
  function normalizeSign(raw) {
    if (!raw || typeof raw !== "object") return null;
    var words = cleanWords(raw.words);
    if (!words) return null;
    var patternDay = cleanInt(raw.patternDay);
    if (patternDay != null && (patternDay < 1 || patternDay > 366)) patternDay = null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : null,
      words: words,
      civilDate: typeof raw.civilDate === "string" ? raw.civilDate : null,
      patternYear: cleanInt(raw.patternYear),
      patternDay: patternDay,
      moon: cleanInt(raw.moon),
      moonDay: cleanInt(raw.moonDay),
      moonName: typeof raw.moonName === "string" ? raw.moonName : null,
      intercalary: raw.intercalary === true,
      at: typeof raw.at === "string" ? raw.at : null,
    };
  }

  function mirrorSigns() {
    try {
      var parsed = JSON.parse(global.localStorage.getItem(MIRROR_KEY) || "null");
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeSign).filter(Boolean);
    } catch { return []; }
  }

  function recordSign(record) {
    if (!record || typeof record !== "object") return null;
    var rawTemporal = record.temporal || {};
    var temporal = rawTemporal.remnant13Moons || rawTemporal;
    var payload = record.payload || {};
    return normalizeSign({
      id: record.id,
      words: payload.words || payload.text || record.title,
      civilDate: rawTemporal.civilDate || (rawTemporal.gregorian && rawTemporal.gregorian.isoDate) || payload.civilDate,
      patternYear: temporal.patternYear,
      patternDay: temporal.patternDay,
      moon: temporal.moon,
      moonDay: temporal.moonDay,
      moonName: temporal.moonName || payload.moonName,
      intercalary: temporal.intercalary === true || temporal.isDayOutOfTime === true,
      at: payload.at || record.createdAt,
    });
  }

  function isSignRecord(record) {
    if (!record || typeof record !== "object") return false;
    if (record.subtype === "sign") return true;
    if (Array.isArray(record.tags) && record.tags.includes("sign")) return true;
    return false;
  }

  /* The model: every sign the record holds, keyed both ways. */
  var model = { signs: [], byDay: new Map(), byCivil: new Map() };
  function setModel(signs) {
    var byDay = new Map();
    var byCivil = new Map();
    for (var i = 0; i < signs.length; i++) {
      var s = signs[i];
      if (s.patternYear != null && s.patternDay != null) {
        var key = s.patternYear + ":" + s.patternDay;
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(s);
      }
      if (s.civilDate) {
        if (!byCivil.has(s.civilDate)) byCivil.set(s.civilDate, []);
        byCivil.get(s.civilDate).push(s);
      }
    }
    model = { signs: signs, byDay: byDay, byCivil: byCivil };
    renderMarks();
    renderRoom();
  }

  var repoSigns = [];
  function refreshMirror() { setModel(repoSigns.concat(mirrorSigns())); }

  var repoTried = false;
  function readRepository() {
    var runtime = global.CodexLifeAtlasRuntime;
    if (!runtime || !runtime.ready || typeof runtime.ready.then !== "function") return;
    runtime.ready.then(function (repo) {
      if (!repo || typeof repo.query !== "function") return;
      var seen = new Map();
      var collect = function (records) {
        (records || []).forEach(function (record) {
          if (!isSignRecord(record)) return;
          var sign = recordSign(record);
          if (sign) seen.set(sign.id || (sign.civilDate + "|" + sign.words), sign);
        });
      };
      var queries = [];
      try { queries.push(repo.query({ subtype: "sign" })); } catch { /* one road is enough */ }
      try { queries.push(repo.query({ tag: "sign" })); } catch { /* one road is enough */ }
      return Promise.all(queries.map(function (q) { return Promise.resolve(q).catch(function () { return []; }); }))
        .then(function (results) {
          results.forEach(collect);
          repoSigns = Array.from(seen.values());
          repoTried = true;
          refreshMirror();
        });
    }).catch(function () { /* the mirror road still stands */ });
  }

  /* ── The face year ───────────────────────────────────────── */

  /* The published coordinate is a wrapper: the Pattern fields
   * live in its remnant13Moons member (the engine's flat
   * coordinate), with the civil date at gregorian.isoDate. Read
   * through the wrapper — the flat shape is accepted too, for
   * any road that publishes it directly. */
  function patternOf(coord) {
    if (!coord) return null;
    return coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
  }
  function facePatternYear() {
    var p = patternOf(global.SOFCurrentTemporalCoordinate || null);
    if (p && p.patternYear != null) return Number(p.patternYear);
    return null;
  }
  function selectedCoordinate() {
    return global.SOFCurrentTemporalCoordinate || null;
  }

  /* ── The face markers ────────────────────────────────────── */

  var wrap = null;
  var layer = null;
  var markEls = new Map(); // patternDay -> { el, x, y, shown, count }
  var labelEls = new Map(); // patternDay -> element
  var labelLayerEl = null;
  var layerOffset = null;
  var wrapRect = null;
  var labelObserver = null;

  function ensureLayer() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div");
      layer.className = "sphere-sign-marks";
      wrap.appendChild(layer);
    }
    return true;
  }

  function measureWrap() {
    if (!wrap) return;
    var r = wrap.getBoundingClientRect();
    wrapRect = r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    if (wrapRect && labelLayerEl && labelLayerEl.isConnected) {
      var lr = labelLayerEl.getBoundingClientRect();
      layerOffset = { x: lr.left - r.left, y: lr.top - r.top };
    }
  }

  function rebuildLabels() {
    var next = new Map();
    var els = document.querySelectorAll('[data-semantic-id^="pattern-day-number-"]');
    for (var i = 0; i < els.length; i++) {
      var m = /pattern-day-number-(\d+)$/.exec(els[i].getAttribute("data-semantic-id") || "");
      if (m) next.set(Number(m[1]), els[i]);
    }
    labelEls = next;
    var any = next.values().next().value;
    if (any && any.parentElement) {
      if (labelLayerEl !== any.parentElement) {
        labelLayerEl = any.parentElement;
        layerOffset = null;
        measureWrap();
      }
      if (labelObserver) {
        labelObserver.disconnect();
        labelObserver.observe(any.parentElement, { childList: true });
      }
    }
  }

  /* A day's signs standing in the face's year. */
  function faceSigns() {
    var year = facePatternYear();
    var out = new Map();
    if (year == null) return out;
    model.byDay.forEach(function (signs, key) {
      var parts = key.split(":");
      if (Number(parts[0]) === year) out.set(Number(parts[1]), signs);
    });
    return out;
  }

  function markEl(patternDay, signs) {
    var el = document.createElement("span");
    el.className = "sphere-sign-mark";
    el.dataset.patternDay = String(patternDay);
    el.setAttribute("role", "img");
    var first = signs[0];
    el.setAttribute("aria-label", signs.length === 1
      ? "Sign noted on this day: " + first.words
      : signs.length + " signs noted on this day. First: " + first.words);
    el.title = signs.length === 1 ? "Sign noted: " + first.words : signs.length + " signs noted on this day";
    var glyph = document.createElement("span");
    glyph.className = "sphere-sign-mark-glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.textContent = MARKER_GLYPH;
    el.appendChild(glyph);
    if (signs.length > 1) {
      var count = document.createElement("span");
      count.className = "sphere-sign-mark-count";
      count.setAttribute("aria-hidden", "true");
      count.textContent = String(signs.length);
      el.appendChild(count);
    }
    return el;
  }

  function renderMarks() {
    if (!ensureLayer()) return;
    marksYear = facePatternYear();
    var wanted = faceSigns();
    for (var entry of Array.from(markEls.entries())) {
      if (!wanted.has(entry[0])) { entry[1].el.remove(); markEls.delete(entry[0]); }
    }
    wanted.forEach(function (signs, patternDay) {
      var existing = markEls.get(patternDay);
      if (existing && existing.count === signs.length) return;
      var el = markEl(patternDay, signs);
      el.style.display = "none";
      layer.appendChild(el);
      if (existing) existing.el.remove();
      markEls.set(patternDay, { el: el, x: null, y: null, shown: false, count: signs.length });
    });
  }

  /* A mark's place, from its label's published geometry — the
   * schedule beacons' arithmetic: the label's centre stands in
   * its inline left/top, its zoom in its inline transform. */
  function labelPoint(label) {
    if (!layerOffset) return null;
    var cx = parseFloat(label.style.left);
    var cy = parseFloat(label.style.top);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
    var w = label.offsetWidth;
    var h = label.offsetHeight;
    if (!w || !h) return { hidden: true };
    var zoom = 1;
    var m = /scale\(([\d.]+)\)/.exec(label.style.transform || "");
    if (m) zoom = parseFloat(m[1]) || 1;
    return {
      x: layerOffset.x + cx + (w * zoom) / 2,
      y: layerOffset.y + cy - (h * zoom) / 2,
      scale: Math.min(1.25, Math.max(0.8, (w * zoom) / 64)),
    };
  }

  function positionMarks() {
    if (!markEls.size) return;
    if (!wrapRect) measureWrap();
    if (!wrapRect) return;
    markEls.forEach(function (rec, patternDay) {
      var label = labelEls.get(patternDay);
      var pt = label && label.isConnected ? labelPoint(label) : null;
      if (pt && pt.hidden) pt = null;
      else if (!pt && label && label.isConnected) {
        var r = label.getBoundingClientRect();
        if (r.width) pt = { x: r.left + r.width - wrapRect.left, y: r.top - wrapRect.top, scale: Math.min(1.25, Math.max(0.8, r.width / 64)) };
      }
      if (!pt) {
        if (rec.shown) { rec.el.style.display = "none"; rec.shown = false; rec.x = null; }
        return;
      }
      var x = Math.round(pt.x);
      var y = Math.round(pt.y);
      if (rec.x !== x || rec.y !== y) {
        rec.el.style.transform = "translate(" + x + "px, " + y + "px) scale(" + (Math.round(pt.scale * 100) / 100) + ")";
        rec.x = x; rec.y = y;
      }
      if (!rec.shown) { rec.el.style.display = ""; rec.shown = true; }
    });
  }

  /* ── The day room block ──────────────────────────────────── */

  var roomEl = null;
  function ensureRoom() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    if (!roomEl || !roomEl.isConnected || roomEl.parentElement !== section) {
      roomEl = document.createElement("div");
      roomEl.className = "sphere-sign-room";
      roomEl.hidden = true;
      section.appendChild(roomEl);
    }
    return roomEl;
  }

  function coordinateLine(sign) {
    var parts = [];
    if (sign.moon != null && sign.moonDay != null) parts.push("Moon " + sign.moon + " · Day " + sign.moonDay + (sign.moonName ? " · " + sign.moonName : ""));
    if (sign.patternDay != null) parts.push("Pattern Day " + sign.patternDay);
    if (sign.patternYear != null) parts.push("Pattern Year " + sign.patternYear);
    if (sign.intercalary) parts.push("a day out of time");
    return parts.join(" · ");
  }

  function renderRoom() {
    var room = ensureRoom();
    if (!room) return;
    var coord = selectedCoordinate();
    var pattern = patternOf(coord);
    var signs = [];
    var patternDay = pattern ? (pattern.patternDay != null ? pattern.patternDay : pattern.dayOfPatternYear) : null;
    if (pattern && pattern.patternYear != null && patternDay != null) {
      signs = model.byDay.get(pattern.patternYear + ":" + patternDay) || [];
    }
    var civil = coord ? (coord.civilDate || (coord.gregorian && coord.gregorian.isoDate)) : null;
    if (!signs.length && civil) {
      signs = model.byCivil.get(civil) || [];
    }
    if (!signs.length) {
      if (!room.hidden) { room.hidden = true; room.textContent = ""; }
      return;
    }
    room.textContent = "";
    var heading = document.createElement("p");
    heading.className = "sphere-sign-room-heading";
    heading.textContent = signs.length === 1 ? "A sign noted on this day" : signs.length + " signs noted on this day";
    room.appendChild(heading);
    var list = document.createElement("ul");
    list.className = "sphere-sign-room-list";
    signs.forEach(function (sign) {
      var item = document.createElement("li");
      var words = document.createElement("span");
      words.className = "sphere-sign-room-words";
      words.textContent = sign.words;
      item.appendChild(words);
      var line = coordinateLine(sign);
      if (line) {
        var coordEl = document.createElement("span");
        coordEl.className = "sphere-sign-room-coordinate";
        coordEl.textContent = line;
        item.appendChild(coordEl);
      }
      list.appendChild(item);
    });
    room.appendChild(list);
    room.hidden = false;
  }

  /* ── The loop (the audit's law: it sleeps) ───────────────── */

  var stageVisible = true;
  var marksYear = null;
  function loop() {
    global.requestAnimationFrame(loop);
    if (document.hidden || !stageVisible) return;
    if (document.documentElement.classList.contains("sphere-frozen")) return;
    /* The marks render on cursor events too, but this layer
     * boots late (it rides the companion layer's road) and on
     * a slow device the day's coordinate can stand without a
     * fresh event reaching it — so the loop itself notices
     * the face's year arriving or turning, the same frame the
     * positioning pass runs. renderMarks is idempotent and
     * the sets it walks are the record's own signs only. */
    var year = facePatternYear();
    if (year != null && year !== marksYear) renderMarks();
    positionMarks();
  }

  function boot() {
    if (!document.querySelector(".sphere-canvas-wrap")) return;
    ensureLayer();
    rebuildLabels();
    labelObserver = new MutationObserver(function () { rebuildLabels(); });
    var anyLabel = document.querySelector('[data-semantic-id^="pattern-day-number-"]');
    if (anyLabel && anyLabel.parentElement) labelObserver.observe(anyLabel.parentElement, { childList: true });
    if ("IntersectionObserver" in global) {
      var io = new IntersectionObserver(function (entries) {
        stageVisible = entries.some(function (e) { return e.isIntersecting; });
        if (stageVisible) measureWrap();
      }, { threshold: 0.05 });
      var wrapEl = document.querySelector(".sphere-canvas-wrap");
      if (wrapEl) io.observe(wrapEl);
    }
    global.addEventListener("resize", measureWrap);
    refreshMirror();
    readRepository();
    renderRoom();
    global.requestAnimationFrame(loop);
  }

  /* Selection + record changes re-render the room and, when the
   * face's year turns, the marks. */
  var lastYear = null;
  function onCursor() {
    var year = facePatternYear();
    if (year !== lastYear) { lastYear = year; renderMarks(); }
    renderRoom();
  }
  global.addEventListener("sof:temporal-cursor-ready", onCursor);
  global.addEventListener("sof:temporal-cursor-change", onCursor);
  global.addEventListener("sof:selected-date-change", onCursor);
  global.addEventListener("sof:life-atlas-records-changed", function () { readRepository(); });
  global.addEventListener("storage", function (event) {
    if (event.key === MIRROR_KEY) refreshMirror();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
