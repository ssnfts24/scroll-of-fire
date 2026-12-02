/*
 * sphere-oracle-markers.js, the kept Oracle readings on their
 * days, on the Sphere.
 *
 * Aaron, Dec 1, 2026: "The Spark should remember it, so the
 * Sphere should remember it too." The readings log (the
 * Genesis Oracle's kept readings, one entry per kept reading:
 * its Pattern coordinate computed at keeping, its headline in
 * plain words, and the keeper's named intention when one was
 * given) is kept by the Oracle page in the plain local mirror
 * "sof.oracle-readings.v1", the same shape family as the signs
 * log. This layer is the Sphere's read side of that log, built
 * on the sign markers' proven pattern and under their law:
 *
 *   1. A small true marker stands on the Sphere's face for
 *      every day that carries a kept reading, a moon silver
 *      star at the day plate's corner, with a count when the
 *      day holds more than one. No entry in the log, no
 *      marker: nothing is decorated, seeded, or invented. The
 *      log ships empty and this layer shows nothing until the
 *      keeper's own readings stand in the record.
 *
 *   2. The Selected day room shows the opened day's kept
 *      readings, their headlines, and the intention when one
 *      was named, in a small block at the foot of the Day
 *      Desk's room. A day with no kept readings shows no
 *      block.
 *
 * The record read, two roads, both read-only:
 *   - the Life Atlas repository, the same record the Calendar
 *     reads (CodexLifeAtlasRuntime), records whose subtype or
 *     tags name them oracle readings (subtype "oracle-reading"
 *     or the "oracle-reading" tag), their headline from the
 *     record's payload or title, their coordinate from the
 *     record's temporal block;
 *   - the plain local mirror "sof.oracle-readings.v1", an
 *     array of entries in the readings log's own shape (id,
 *     kind, civilDate, patternYear, patternDay, moon, moonDay,
 *     moonName, intercalary, headline, intention, at).
 * This layer creates, alters, and deletes no record, writes
 * no storage, and keeps no store of its own.
 *
 * The face work follows the sign markers' law (Nov 24, 2026):
 * markers stand in this layer's own element inside the canvas
 * wrap; a marker's place is read from its day label's
 * published geometry (inline left/top + transform), never a
 * per-frame layout read; the label set is rebuilt only when
 * the label container's children change; the loop sleeps when
 * the page is hidden, the stage is off-screen, or the Sphere
 * stands frozen. No protected file is touched.
 */
(function (global) {
  "use strict";
  if (global.__sphereOracleMarkers) return;
  global.__sphereOracleMarkers = true;

  var MIRROR_KEY = "sof.oracle-readings.v1";
  var MARKER_GLYPH = "✦";

  /* ── The record read ─────────────────────────────────────── */

  function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
  }
  function cleanInt(value) {
    var n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  /* One reading, normalized from either road. A reading with
   * no headline is no reading (the log's own rule); a reading
   * with no Pattern day cannot stand on the face, but its
   * headline can still stand in the day room when its civil
   * date is the opened day, so both keys are kept. */
  function normalizeReading(raw) {
    if (!raw || typeof raw !== "object") return null;
    var headline = cleanText(raw.headline);
    if (!headline) return null;
    var patternDay = cleanInt(raw.patternDay);
    if (patternDay != null && (patternDay < 1 || patternDay > 366)) patternDay = null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : null,
      kind: raw.kind === "birth" ? "birth" : "mirror",
      headline: headline,
      intention: cleanText(raw.intention) || null,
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

  function mirrorReadings() {
    try {
      var parsed = JSON.parse(global.localStorage.getItem(MIRROR_KEY) || "null");
      if (!Array.isArray(parsed)) return [];
      return parsed.map(normalizeReading).filter(Boolean);
    } catch { return []; }
  }

  function recordReading(record) {
    if (!record || typeof record !== "object") return null;
    var rawTemporal = record.temporal || {};
    var temporal = rawTemporal.remnant13Moons || rawTemporal;
    var payload = record.payload || {};
    return normalizeReading({
      id: record.id,
      headline: payload.headline || payload.text || record.title,
      intention: payload.intention || null,
      kind: payload.kind,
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

  function isReadingRecord(record) {
    if (!record || typeof record !== "object") return false;
    if (record.subtype === "oracle-reading") return true;
    if (Array.isArray(record.tags) && record.tags.includes("oracle-reading")) return true;
    return false;
  }

  /* The model: every kept reading the record holds, keyed both ways. */
  var model = { readings: [], byDay: new Map(), byCivil: new Map() };
  function setModel(readings) {
    var byDay = new Map();
    var byCivil = new Map();
    for (var i = 0; i < readings.length; i++) {
      var s = readings[i];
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
    model = { readings: readings, byDay: byDay, byCivil: byCivil };
    renderMarks();
    renderRoom();
  }

  var repoReadings = [];
  function refreshMirror() { setModel(repoReadings.concat(mirrorReadings())); }

  var repoTried = false;
  function readRepository() {
    var runtime = global.CodexLifeAtlasRuntime;
    if (!runtime || !runtime.ready || typeof runtime.ready.then !== "function") return;
    runtime.ready.then(function (repo) {
      if (!repo || typeof repo.query !== "function") return;
      var seen = new Map();
      var collect = function (records) {
        (records || []).forEach(function (record) {
          if (!isReadingRecord(record)) return;
          var sign = recordReading(record);
          if (sign) seen.set(sign.id || (sign.civilDate + "|" + sign.headline), sign);
        });
      };
      var queries = [];
      try { queries.push(repo.query({ subtype: "oracle-reading" })); } catch { /* one road is enough */ }
      try { queries.push(repo.query({ tag: "oracle-reading" })); } catch { /* one road is enough */ }
      return Promise.all(queries.map(function (q) { return Promise.resolve(q).catch(function () { return []; }); }))
        .then(function (results) {
          results.forEach(collect);
          repoReadings = Array.from(seen.values());
          repoTried = true;
          refreshMirror();
        });
    }).catch(function () { /* the mirror road still stands */ });
  }

  /* ── The face year ───────────────────────────────────────── */

  /* The published coordinate is a wrapper: the Pattern fields
   * live in its remnant13Moons member (the engine's flat
   * coordinate), with the civil date at gregorian.isoDate. Read
   * through the wrapper, the flat shape is accepted too, for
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
      layer.className = "sphere-oracle-marks";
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

  /* A day's kept readings standing in the face's year. */
  function faceReadings() {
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
    el.className = "sphere-oracle-mark";
    el.dataset.patternDay = String(patternDay);
    el.setAttribute("role", "img");
    var first = signs[0];
    el.setAttribute("aria-label", signs.length === 1
      ? "Oracle reading kept on this day: " + first.headline
      : signs.length + " Oracle readings kept on this day. First: " + first.headline);
    el.title = signs.length === 1 ? "Reading kept: " + first.headline : signs.length + " readings kept on this day";
    var glyph = document.createElement("span");
    glyph.className = "sphere-oracle-mark-glyph";
    glyph.setAttribute("aria-hidden", "true");
    glyph.textContent = MARKER_GLYPH;
    el.appendChild(glyph);
    if (signs.length > 1) {
      var count = document.createElement("span");
      count.className = "sphere-oracle-mark-count";
      count.setAttribute("aria-hidden", "true");
      count.textContent = String(signs.length);
      el.appendChild(count);
    }
    return el;
  }

  function renderMarks() {
    if (!ensureLayer()) return;
    marksYear = facePatternYear();
    var wanted = faceReadings();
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

  /* A mark's place, from its label's published geometry, the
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
      roomEl.className = "sphere-oracle-room";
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
    heading.className = "sphere-oracle-room-heading";
    heading.textContent = signs.length === 1 ? "An Oracle reading kept on this day" : signs.length + " Oracle readings kept on this day";
    room.appendChild(heading);
    var list = document.createElement("ul");
    list.className = "sphere-oracle-room-list";
    signs.forEach(function (sign) {
      var item = document.createElement("li");
      var words = document.createElement("span");
      words.className = "sphere-oracle-room-words";
      words.textContent = sign.headline;
      item.appendChild(words);
      if (sign.intention) {
        var intent = document.createElement("span");
        intent.className = "sphere-oracle-room-intention";
        intent.textContent = "Intention: \"" + sign.intention + "\"";
        item.appendChild(intent);
      }
      var line = coordinateLine(sign);
      if (line) {
        var coordEl = document.createElement("span");
        coordEl.className = "sphere-oracle-room-coordinate";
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
     * fresh event reaching it, so the loop itself notices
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
