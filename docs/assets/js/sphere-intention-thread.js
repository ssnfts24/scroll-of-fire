/*
 * The Intention Thread — the layer (Sphere Evolution
 * Programme, Stage 8, Direction 11).
 *
 * The pure core (sphere-intention-thread-core.js) holds
 * every word this layer can say and every span it can
 * draw; this layer holds the roads: one repository read
 * by the thread subtype (S1), the thread lines drawn in
 * its own SVG inside the canvas wrap under the house
 * sleeping-loop law, and the acts (set, note, close)
 * carried out through the repository's put on the same
 * record — notes only ever append, closing only ever
 * fills once, nothing is ever deleted.
 *
 * The fences stand in the core and are not re-decided
 * here: the drawing rule across years (P2-11), dated
 * notes (P2-12), the stated 12-open cap with the keeper's
 * choice (P2-13), and no prompts or statistics of any
 * kind (P2-14).
 *
 * Writes: Life Atlas records in the intention-thread
 * subtype only. This layer reads and writes no Spark
 * record and no Whole Record, and adds no field to
 * either.
 */
(function (global) {
  "use strict";
  if (global.__sphereIntentionThread) return;
  global.__sphereIntentionThread = true;

  var Core = global.SphereThreadCore;
  var SUBTYPE = "intention-thread";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var model = { loaded: false, read: "failed", threads: [] };
  var els = new Map();

  /* ── the day, only from the published state (P1-1) ───── */

  /* The published coordinate carries its civil date at
   * gregorian.isoDate (a top-level civilDate stands only
   * on some shapes) — read it the way the family layer
   * does, with the same fallbacks, or every act gates
   * itself shut on a null day. */
  function openedDay() {
    var coord = global.SOFCurrentTemporalCoordinate || null;
    if (!coord || typeof coord !== "object") return null;
    var p = coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
    var civil = coord.civilDate || (coord.gregorian && coord.gregorian.isoDate) || null;
    var patternDay = p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null);
    return {
      civilDate: typeof civil === "string" ? civil : null,
      patternYear: p.patternYear != null ? Number(p.patternYear) : null,
      patternDay: patternDay != null ? Number(patternDay) : null,
      moon: p.moon != null ? Number(p.moon) : null,
      moonDay: p.moonDay != null ? Number(p.moonDay) : null,
      isDayOutOfTime: p.isDayOutOfTime === true || coord.isDayOutOfTime === true
    };
  }

  function civilTodayIso() {
    var now = new Date();
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  function isoOf(year, month, day) {
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return year + "-" + pad(month) + "-" + pad(day);
  }

  /* ── the repository road ─────────────────────────────── */

  function resolveRepository() {
    var helpers = global.CodexRecordHelpers;
    if (!helpers || typeof helpers.createRepositoryResolver !== "function") return Promise.resolve(null);
    return helpers.createRepositoryResolver()().then(function (repo) {
      return repo && typeof repo.query === "function" && typeof repo.put === "function" ? repo : null;
    }).catch(function () { return null; });
  }

  function loadModel() {
    return resolveRepository().then(function (repo) {
      if (!repo) { model = { loaded: true, read: "failed", threads: [] }; return model; }
      return repo.query({ subtype: SUBTYPE }).then(function (rows) {
        var threads = [];
        var damaged = 0;
        (Array.isArray(rows) ? rows : []).forEach(function (row) {
          var thread = Core ? Core.threadFromRecord(row) : null;
          if (!thread) return;
          if (thread.damaged) damaged += 1;
          threads.push(thread);
        });
        model = { loaded: true, read: damaged ? "partial" : "ok", threads: threads };
        return model;
      }).catch(function () {
        model = { loaded: true, read: "failed", threads: [] };
        return model;
      });
    });
  }

  /* ── the day stamp road (the day-notes conversion) ───── */

  function stampForIso(iso) {
    var helpers = global.CodexRecordHelpers;
    var notes = global.CodexDayNotes;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!helpers || typeof helpers.temporalFromConversion !== "function" ||
        !notes || typeof notes.conversionForInstant !== "function" || !m) return null;
    try {
      var conversion = notes.conversionForInstant(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0, 0));
      return conversion ? helpers.temporalFromConversion(conversion) : null;
    } catch { return null; }
  }

  function notifyChanged(id) {
    var helpers = global.CodexRecordHelpers;
    if (helpers && typeof helpers.notifyRecordsChanged === "function" && id) {
      try { helpers.notifyRecordsChanged({ source: "sphere-intention-thread", recordId: id }); } catch { /* the reload still stands */ }
    }
  }

  /* The standing view for drawing: the faced day's year,
   * and today's ring position when that year is the live
   * one (an open thread has been lived to today, wherever
   * the keeper is looking). Cached per faced day — the
   * frame loop reads it every frame and the stamp road is
   * not a per-frame cost. */
  var viewCache = { key: "", at: 0, view: null };
  function standingView() {
    var day = openedDay();
    if (!day || typeof day.patternYear !== "number") return null;
    var key = day.civilDate + "|" + day.patternYear;
    var now = Date.now();
    if (viewCache.key === key && now - viewCache.at < 2000) return viewCache.view;
    var todayIso = civilTodayIso();
    var todayStamp = stampForIso(todayIso);
    var todayPos = null;
    if (todayStamp && todayStamp.patternYear === day.patternYear) {
      todayPos = Core.ringPosition(todayIso, typeof todayStamp.patternDay === "number" ? todayStamp.patternDay : null);
    }
    var view = { year: day.patternYear, todayPos: todayPos, day: day };
    viewCache = { key: key, at: now, view: view };
    return view;
  }

  /* ── the acts ────────────────────────────────────────── */

  function resolveSetDay(parsed, day) {
    if (!parsed.dayText) return { iso: day.civilDate };
    if (parsed.dayText.toLowerCase() === "today") return { iso: day.civilDate };
    var named = Core.parseNamedDate(parsed.dayText);
    if (!named) return { refusal: Core.LINES.noRoad };
    var year = named.year !== null ? named.year : Number(day.civilDate.slice(0, 4));
    var iso = isoOf(year, named.month, named.day);
    if (iso === day.civilDate) return { iso: iso };
    return { refusal: iso > day.civilDate ? Core.LINES.futureDay : Core.LINES.pastDay };
  }

  function actSet(parsed, day) {
    var target = resolveSetDay(parsed, day);
    if (target.refusal) return Promise.resolve({ state: "answer", lines: [target.refusal] });
    var open = Core.openThreads(model.threads);
    if (open.length >= Core.CAP_OPEN) {
      return Promise.resolve(Core.capAnswer(open.length, parsed.words));
    }
    var stamp = stampForIso(target.iso);
    if (!stamp) return Promise.resolve({ state: "answer", lines: [Core.LINES.noRoad] });
    return resolveRepository().then(function (repo) {
      if (!repo) return { state: "answer", lines: [Core.LINES.noRoad] };
      var record = {
        type: "journal",
        subtype: SUBTYPE,
        title: "Intention: " + parsed.words.slice(0, 60),
        summary: parsed.words,
        temporal: stamp,
        tags: [SUBTYPE],
        payload: {
          openingWords: parsed.words,
          startCivilDate: target.iso,
          notes: [],
          state: "open",
          closingWords: null,
          closingCivilDate: null,
          closingPatternYear: null,
          closingPatternDay: null
        },
        provenance: { sourceType: "sphere-intention-thread", sourceId: "living-time-sphere.html#intention-thread" },
        privacy: { visibility: "private", containsPersonalData: true }
      };
      return repo.put(record).then(function (saved) {
        notifyChanged(saved && saved.id);
        return loadModel().then(function () {
          return { state: "answer", lines: [Core.setConfirmation(target.iso, parsed.words), Core.LINES.keptWhere] };
        });
      }).catch(function () { return { state: "answer", lines: [Core.LINES.noRoad] }; });
    });
  }

  function actNote(parsed, day) {
    var matches = Core.matchThreads(Core.openThreads(model.threads), parsed.about);
    if (!matches.length) return Promise.resolve({ state: "answer", lines: [Core.LINES.notFoundOpen] });
    if (matches.length > 1) return Promise.resolve({ state: "answer", lines: [Core.ambiguousLine(matches)] });
    var thread = matches[0];
    return resolveRepository().then(function (repo) {
      if (!repo || !thread.record) return { state: "answer", lines: [Core.LINES.noRoad] };
      var payload = Object.assign({}, thread.record.payload, {
        notes: (Array.isArray(thread.record.payload.notes) ? thread.record.payload.notes : [])
          .concat([{ civilDate: day.civilDate, words: parsed.note }])
      });
      var next = Object.assign({}, thread.record, { payload: payload });
      return repo.put(next).then(function (saved) {
        notifyChanged(saved && saved.id);
        return loadModel().then(function () {
          return { state: "answer", lines: [Core.noteConfirmation(thread, day.civilDate, parsed.note)] };
        });
      }).catch(function () { return { state: "answer", lines: [Core.LINES.noRoad] }; });
    });
  }

  function actClose(parsed, day) {
    var all = Core.matchThreads(model.threads, parsed.about);
    if (!all.length) return Promise.resolve({ state: "answer", lines: [Core.LINES.noMatch] });
    if (all.length > 1) return Promise.resolve({ state: "answer", lines: [Core.ambiguousLine(all)] });
    var thread = all[0];
    if (thread.state === "closed") {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.alreadyClosed] });
    }
    if (!parsed.closing) {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.noClosingWords] });
    }
    return resolveRepository().then(function (repo) {
      if (!repo || !thread.record) return { state: "answer", lines: [Core.LINES.noRoad] };
      var payload = Object.assign({}, thread.record.payload, {
        state: "closed",
        closingWords: parsed.closing,
        closingCivilDate: day.civilDate,
        closingPatternYear: day.patternYear,
        closingPatternDay: day.patternDay
      });
      var next = Object.assign({}, thread.record, { payload: payload });
      return repo.put(next).then(function (saved) {
        notifyChanged(saved && saved.id);
        return loadModel().then(function () {
          return { state: "answer", lines: [Core.closeConfirmation(day.civilDate, parsed.closing)] };
        });
      }).catch(function () { return { state: "answer", lines: [Core.LINES.noRoad] }; });
    });
  }

  function act(text) {
    if (!Core) return Promise.resolve(null);
    var parsed = Core.parseActing(text);
    if (!parsed) return Promise.resolve(null);
    var day = openedDay();
    if (!day || !day.civilDate) {
      return Promise.resolve({ state: "answer", lines: [Core.LINES.noRoad] });
    }
    if (!model.loaded) {
      return loadModel().then(function () { return act(text); });
    }
    if (parsed.act === "set") return actSet(parsed, day);
    if (parsed.act === "note") return actNote(parsed, day);
    if (parsed.act === "close") return actClose(parsed, day);
    return Promise.resolve(null);
  }

  /* ── the askings and the day's place ─────────────────── */

  function ask(text) {
    if (!Core) return null;
    var intent = Core.parseAsking(text);
    if (!intent) return null;
    return Core.answerAsking(intent, {
      threads: model.threads,
      read: model.loaded ? model.read : "failed"
    });
  }

  function openItemsFor(day) {
    if (!Core || !day) return [];
    return Core.dayLines(model.threads, day).map(function (text) { return { text: text }; });
  }

  /* ── drawing the threads on the ring ─────────────────────
   * The house loop law, as the accretion layer keeps it: a
   * continuous rAF loop while the stage stands visible,
   * sleeping while the tab is hidden, the stage off-screen,
   * or the Sphere frozen; label centres cached and
   * refreshed when the label layer changes; path writes
   * gated on the drawn string actually changing. */

  var wrap = null;
  var threadSvg = null;
  var labelCache = new Map();
  var running = false;
  var stageVisible = true;

  function ensureFace() {
    if (!wrap || !wrap.isConnected) {
      wrap = document.querySelector(".sphere-canvas-wrap");
      threadSvg = null;
      els.clear();
    }
    if (!wrap) return false;
    if (!threadSvg || !threadSvg.isConnected) {
      threadSvg = document.createElementNS(SVG_NS, "svg");
      threadSvg.setAttribute("class", "sphere-thread-lines");
      threadSvg.setAttribute("aria-hidden", "true");
      wrap.appendChild(threadSvg);
      els.clear();
    }
    return true;
  }

  function refreshLabelCache() {
    var next = new Map();
    document.querySelectorAll('[data-semantic-id^="pattern-day-number-"]').forEach(function (el) {
      var match = /^pattern-day-number-(\d+)$/.exec(el.getAttribute("data-semantic-id") || "");
      if (match) next.set(Number(match[1]), el);
    });
    labelCache = next;
  }

  function labelCentre(day, wrapRect) {
    var el = labelCache.get(day);
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return null;
    return { x: r.left - wrapRect.left + r.width / 2, y: r.top - wrapRect.top + r.height / 2 };
  }

  function pointAt(pos, wrapRect) {
    var whole = Math.floor(pos);
    if (pos === whole) return labelCentre(whole, wrapRect);
    var a = labelCentre(whole, wrapRect);
    var b = labelCentre(whole === 364 ? 1 : whole + 1, wrapRect);
    if (!a || !b) return a || b;
    var f = pos - whole;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }

  function spanPoints(span, wrapRect) {
    var pts = [];
    var from = pointAt(span.from, wrapRect);
    if (from) pts.push(from);
    for (var d = Math.ceil(span.from); d <= Math.floor(span.to); d++) {
      var p = labelCentre(d, wrapRect);
      if (p) pts.push(p);
    }
    if (span.to !== Math.floor(span.to)) {
      var to = pointAt(span.to, wrapRect);
      if (to) pts.push(to);
    }
    return pts;
  }

  function isFaced(span, day) {
    if (!day || !day.civilDate) return false;
    var t = span.thread;
    if (t.startCivilDate === day.civilDate || t.closingCivilDate === day.civilDate) return true;
    if (span.carried && day.patternDay === 1) return true;
    return t.notes.some(function (n) { return n.civilDate === day.civilDate; });
  }

  function positionFace() {
    if (!ensureFace() || !Core) return;
    var wrapRect = wrap.getBoundingClientRect();
    if (wrapRect.width < 10 || wrapRect.height < 10) return;
    var view = standingView();
    if (!view) return;
    var spans = Core.spansForYear(model.threads, view.year, view.todayPos);
    threadSvg.setAttribute("viewBox", "0 0 " + Math.round(wrapRect.width) + " " + Math.round(wrapRect.height));
    threadSvg.setAttribute("width", String(Math.round(wrapRect.width)));
    threadSvg.setAttribute("height", String(Math.round(wrapRect.height)));
    var seen = new Set();
    var cx = wrapRect.width / 2; var cy = wrapRect.height / 2;
    spans.forEach(function (span, index) {
      if (!span.id) return;
      seen.add(span.id);
      var pts = spanPoints(span, wrapRect);
      if (!pts.length) return;
      var offset = (index % 4) * 3;
      var shifted = pts.map(function (p) {
        var dx = p.x - cx; var dy = p.y - cy;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        return { x: p.x + (dx / len) * offset, y: p.y + (dy / len) * offset };
      });
      var el = els.get(span.id);
      var faced = isFaced(span, view.day);
      if (shifted.length === 1 || span.from === span.to) {
        var dotKey = "dot:" + shifted[0].x.toFixed(1) + "," + shifted[0].y.toFixed(1) + ":" + faced;
        if (!el || el.tagName !== "circle") {
          if (el) el.remove();
          el = document.createElementNS(SVG_NS, "circle");
          el.setAttribute("class", "sphere-thread-dot");
          threadSvg.appendChild(el);
          els.set(span.id, el);
        }
        if (el.dataset.threadKey !== dotKey) {
          el.dataset.threadKey = dotKey;
          el.setAttribute("cx", shifted[0].x.toFixed(1));
          el.setAttribute("cy", shifted[0].y.toFixed(1));
          el.setAttribute("r", "4");
          el.classList.toggle("is-faced", faced);
        }
      } else {
        var d = "M" + shifted.map(function (p) { return p.x.toFixed(1) + "," + p.y.toFixed(1); }).join("L");
        var lineKey = d + ":" + faced;
        if (!el || el.tagName !== "path") {
          if (el) el.remove();
          el = document.createElementNS(SVG_NS, "path");
          el.setAttribute("class", "sphere-thread-line");
          threadSvg.appendChild(el);
          els.set(span.id, el);
        }
        if (el.dataset.threadKey !== lineKey) {
          el.dataset.threadKey = lineKey;
          el.setAttribute("d", d);
          el.classList.toggle("is-faced", faced);
        }
      }
    });
    els.forEach(function (el, key) {
      if (!seen.has(key)) { el.remove(); els.delete(key); }
    });
  }

  function frame() {
    if (!running) return;
    if (!document.hidden && stageVisible
        && !document.documentElement.classList.contains("sphere-frozen")) {
      positionFace();
    }
    requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running || !ensureFace()) return;
    running = true;
    refreshLabelCache();
    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.target === wrap) stageVisible = e.isIntersecting; });
      }).observe(wrap);
    }
    if (typeof MutationObserver === "function") {
      var pending = false;
      new MutationObserver(function () {
        if (pending) return;
        pending = true;
        requestAnimationFrame(function () { pending = false; refreshLabelCache(); });
      }).observe(wrap, { childList: true, subtree: true });
    }
    requestAnimationFrame(frame);
  }

  /* ── boot ────────────────────────────────────────────── */

  function boot() {
    loadModel().then(function () { startLoop(); });
    global.addEventListener("sof:life-atlas-records-changed", function () {
      loadModel();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }

  global.SphereThreads = Object.freeze({
    act: act,
    ask: ask,
    openItemsFor: openItemsFor,
    model: function () {
      return { loaded: model.loaded, read: model.read, threads: model.threads.slice() };
    }
  });
})(typeof window !== "undefined" ? window : globalThis);
