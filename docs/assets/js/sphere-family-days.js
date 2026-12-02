/*
 * sphere-family-days.js — Family Days, the hands and eyes.
 *
 * Sphere Evolution Programme, Stage 6 (Direction 10), built
 * to the settled design as changed by the fail-proofing
 * pass Part II, section 1 (P2-1 to P2-5) and S1 to S4. The
 * mouth — the mapping, the naming, the askings, the caps —
 * is the pure core, sphere-family-days-core.js (global
 * SphereFamilyDaysCore). This layer is only the record and
 * the drawing:
 *
 *   - It reads the keeper's family days through the Life
 *     Atlas repository, one query by their own subtype
 *     (S1: the kind is read as its own kind, never by
 *     scanning signs or notes), and keeps the model.
 *   - It writes through the repository's own put, on the
 *     day-notes road: a family day is a Life Atlas record,
 *     type "milestone", subtype "family-day", stamped with
 *     its own date by the standing builders. Additions and
 *     keeper-word updates only; nothing is ever deleted,
 *     and a failed road writes nothing and says so.
 *   - It draws one family light per family day on the
 *     faced year's ring, in its own elements inside the
 *     canvas wrap, under the companion-layer law the sign
 *     markers and the accretion glow keep: positions read
 *     from the day labels' published geometry, transforms
 *     written only when a rounded position changed, the
 *     loop asleep while the tab is hidden, the stage is
 *     off-screen, or the Sphere stands frozen. Presence
 *     strength by default; the opened day's light at full.
 *   - It surfaces nothing unasked (P2-1). The opened day
 *     names its family days, and the P2-2 near-day line,
 *     through the answering layer's open items; the askings
 *     and the keeping acts are carried through the Stage 1
 *     Ask seat. One door.
 *
 * Nothing enters the Whole Record: this layer never reads
 * or writes the Spark record or the Whole Record, and its
 * tests guard that by source and by act.
 */
(function (global) {
  "use strict";
  if (global.__sphereFamilyDays) return;
  global.__sphereFamilyDays = true;

  var Core = global.SphereFamilyDaysCore || null;
  var Helpers = global.CodexRecordHelpers || null;
  var resolveRepository = Helpers && typeof Helpers.createRepositoryResolver === "function"
    ? Helpers.createRepositoryResolver()
    : function () { return Promise.resolve(null); };

  var SUBTYPE = "family-day";
  var SOURCE_ID = "living-time-sphere.html#family-days";

  /* ── the opened and faced day, from the published state ── */

  function patternOf(coord) {
    if (!coord) return null;
    return coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
  }

  function openedDay() {
    var coord = global.SOFCurrentTemporalCoordinate || null;
    var p = patternOf(coord);
    if (!p) return null;
    var civil = coord.civilDate || (coord.gregorian && coord.gregorian.isoDate) || null;
    var patternDay = p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null);
    return {
      civilDate: civil,
      patternYear: p.patternYear != null ? Number(p.patternYear) : null,
      patternDay: patternDay != null ? Number(patternDay) : null,
      moon: p.moon != null ? Number(p.moon) : null,
      moonDay: p.moonDay != null ? Number(p.moonDay) : null,
      moonName: typeof p.moonName === "string" ? p.moonName : null,
      isDayOutOfTime: p.isDayOutOfTime === true || p.intercalary === true && patternDay == null,
      intercalary: p.intercalary === true
    };
  }

  /* ── the model ─────────────────────────────────────────── */

  var model = { entries: [], rawById: new Map(), read: "ok", loaded: false };
  var modelPromise = null;

  function loadModel() {
    if (modelPromise) return modelPromise;
    modelPromise = resolveRepository().then(function (repo) {
      if (!repo || typeof repo.query !== "function") {
        model = { entries: [], rawById: new Map(), read: "failed", loaded: true };
        return model;
      }
      return Promise.resolve(repo.query({ subtype: SUBTYPE })).then(function (rows) {
        var entries = [];
        var rawById = new Map();
        var damaged = 0;
        (rows || []).forEach(function (record) {
          var entry = Core ? Core.entryFromRecord(record) : null;
          if (!entry) return;
          entries.push(entry);
          if (entry.id) rawById.set(entry.id, record);
          if (entry.damaged) damaged++;
        });
        model = {
          entries: entries,
          rawById: rawById,
          read: damaged ? "partial" : "ok",
          loaded: true
        };
        syncLights();
        return model;
      });
    }).catch(function () {
      model = { entries: [], rawById: new Map(), read: "failed", loaded: true };
      return model;
    }).then(function (m) {
      modelPromise = null;
      return m;
    });
    return modelPromise;
  }

  function reload() {
    modelPromise = null;
    return loadModel();
  }

  /* ── the record building (the day-notes road) ──────────── */

  /* The Atlas stamp for a civil date, through the standing
   * day-notes conversion at local noon. The payload's
   * month/day is the truth the layer reads; the stamp is
   * the Atlas's index shape only. */
  function stampFor(civilIso) {
    var DN = global.CodexDayNotes || null;
    var HelpersNow = global.CodexRecordHelpers || null;
    if (!DN || typeof DN.conversionForInstant !== "function" ||
        !HelpersNow || typeof HelpersNow.temporalFromConversion !== "function") {
      return null;
    }
    var p = Core.parseIso(civilIso);
    if (!p) return null;
    var instant = new Date(p.year, p.month - 1, p.day, 12, 0, 0);
    var conversion = DN.conversionForInstant(instant);
    if (!conversion) return null;
    return HelpersNow.temporalFromConversion(conversion, instant);
  }

  /* The civil date a new entry is stamped with: its own
   * date when it has a year; otherwise this year's
   * occurrence (Feb 29 kept on Feb 28 in a short year). */
  function stampCivilDate(entry, now) {
    if (entry.year != null) return Core.isoOf(entry.year, entry.month, entry.day);
    var occ = Core.occurrenceInYear(entry, now.getFullYear());
    return occ ? occ.civilDate : null;
  }

  function buildRecord(entry, now) {
    var civil = stampCivilDate(entry, now || new Date());
    if (!civil) return null;
    var temporal = stampFor(civil);
    if (!temporal) return null;
    return {
      type: "milestone",
      subtype: SUBTYPE,
      title: entry.name + "'s " + entry.kind,
      summary: entry.name + "'s " + entry.kind + ", " +
        (entry.year != null ? Core.civilWords(civil) : Core.monthDayWords(entry.month, entry.day)) + ".",
      temporal: temporal,
      tags: [SUBTYPE],
      payload: {
        name: entry.name,
        kind: entry.kind,
        month: entry.month,
        day: entry.day,
        year: entry.year,
        retired: entry.retired === true
      },
      provenance: {
        sourceType: "sphere-family-days",
        sourceId: SOURCE_ID,
        calculationAuthority: "PatternCalendar"
      },
      privacy: { visibility: "private", containsPersonalData: true }
    };
  }

  function notifyChanged(recordId) {
    var H = global.CodexRecordHelpers || null;
    if (H && typeof H.notifyRecordsChanged === "function") {
      H.notifyRecordsChanged({ source: "sphere-family-days", recordId: recordId || null });
    }
  }

  /* ── the acts (keeper-word keeping, through the Ask seat) ── */

  function answer(lines, state) {
    return { state: state || "ok", lines: lines, spoken: lines.slice() };
  }

  function resolveNamed(entries, name) {
    var matches = Core.findByName(entries, name, { standingOnly: false });
    var standing = matches.filter(function (e) { return !e.retired; });
    return { matches: matches, standing: standing };
  }

  function actAdd(parsed) {
    var name = parsed.name ? parsed.name.trim() : "";
    var date = parsed.dateText ? Core.parseNamedDate(parsed.dateText) : null;
    var kind = parsed.kindWord || null;
    if (!name || !date || !kind) {
      return Promise.resolve(answer([Core.LINES.addUnclear], "ask"));
    }
    var candidate = { name: name, kind: kind, month: date.month, day: date.day, year: date.year, retired: false };
    return loadModel().then(function (m) {
      if (m.read === "failed") return answer([Core.LINES.noRoad], "failed");
      if (Core.findDuplicate(m.entries, candidate)) {
        return answer([Core.LINES.duplicate], "ok");
      }
      if (Core.dayCount(m.entries, candidate.month, candidate.day) >= Core.CAP_PER_DAY) {
        return answer([Core.LINES.dayFull], "ask");
      }
      if (Core.standingEntries(m.entries).length >= Core.CAP_STANDING) {
        return answer([Core.LINES.recordFull], "ask");
      }
      return resolveRepository().then(function (repo) {
        if (!repo || typeof repo.put !== "function") return answer([Core.LINES.noRoad], "failed");
        var record = buildRecord(candidate, new Date());
        if (!record) return answer([Core.LINES.noRoad], "failed");
        return Promise.resolve(repo.put(record)).then(function (saved) {
          notifyChanged(saved && saved.id);
          return reload().then(function () {
            return answer([Core.addConfirmation(candidate)], "ok");
          });
        }).catch(function () { return answer([Core.LINES.noRoad], "failed"); });
      });
    });
  }

  function actOnNamed(parsed, apply) {
    return loadModel().then(function (m) {
      if (m.read === "failed") return answer([Core.LINES.noRoad], "failed");
      var found = resolveNamed(m.entries, parsed.name || parsed.from || "");
      var pool = parsed.act === "restore" ? found.matches.filter(function (e) { return e.retired; }) : found.standing;
      if (!pool.length) return answer([Core.LINES.notFound], "ask");
      if (pool.length > 1) return answer([Core.LINES.ambiguous], "ask");
      var entry = pool[0];
      var raw = m.rawById.get(entry.id);
      if (!raw) return answer([Core.LINES.noRoad], "failed");
      return resolveRepository().then(function (repo) {
        if (!repo || typeof repo.put !== "function") return answer([Core.LINES.noRoad], "failed");
        var next = apply(entry, raw);
        if (!next || !next.record) return answer([next && next.line ? next.line : Core.LINES.noRoad], "ask");
        return Promise.resolve(repo.put(next.record)).then(function (saved) {
          notifyChanged(saved && saved.id);
          return reload().then(function () { return answer([next.line], "ok"); });
        }).catch(function () { return answer([Core.LINES.noRoad], "failed"); });
      });
    });
  }

  function act(text) {
    if (!Core) return Promise.resolve(null);
    var parsed = Core.parseActing(text);
    if (!parsed) return Promise.resolve(null);
    switch (parsed.act) {
      case "add":
        return actAdd(parsed);
      case "change-date":
        return actOnNamed(parsed, function (entry, raw) {
          var date = Core.parseNamedDate(parsed.dateText || "");
          if (!date) {
            return { line: "I could not read that date. Name it like December 2, 2016, and I will change it. Nothing was changed." };
          }
          var candidate = { name: entry.name, kind: entry.kind, month: date.month, day: date.day, year: date.year, retired: false };
          var dup = Core.findDuplicate(model.entries.filter(function (e) { return e.id !== entry.id; }), candidate);
          if (dup) return { line: Core.LINES.duplicate };
          var record = Object.assign({}, raw, {
            payload: Object.assign({}, raw.payload, { month: date.month, day: date.day, year: date.year })
          });
          var when = date.year != null
            ? (Core.civilWords(Core.isoOf(date.year, date.month, date.day)) || "")
            : Core.monthDayWords(date.month, date.day);
          return { record: record, line: "Changed: " + entry.name + "'s " + entry.kind + " now stands on " + when + "." };
        });
      case "rename":
        return actOnNamed(parsed, function (entry, raw) {
          var to = String(parsed.to || "").trim();
          if (!to) return { line: Core.LINES.notFound };
          var record = Object.assign({}, raw, {
            title: to + "'s " + entry.kind,
            payload: Object.assign({}, raw.payload, { name: to })
          });
          return { record: record, line: "Renamed: the family day now stands under " + to + "'s name." };
        });
      case "retire":
        return actOnNamed(parsed, function (entry, raw) {
          var record = Object.assign({}, raw, {
            payload: Object.assign({}, raw.payload, { retired: true })
          });
          return { record: record, line: "Retired: " + entry.name + "'s " + entry.kind + " no longer stands lit. The entry stays in your record, as retired." };
        });
      case "restore":
        return actOnNamed(parsed, function (entry, raw) {
          var record = Object.assign({}, raw, {
            payload: Object.assign({}, raw.payload, { retired: false })
          });
          return { record: record, line: "Brought back: " + entry.name + "'s " + entry.kind + " stands lit again." };
        });
      default:
        return Promise.resolve(null);
    }
  }

  /* ── the askings, through the one door ─────────────────── */

  function ask(text) {
    if (!Core) return null;
    var parsed = Core.parseAsking(text);
    if (!parsed) return null;
    if (!model.loaded) { void loadModel(); return answer(["Your family days are still being read. Ask me again in a moment."], "ask"); }
    return Core.answerAsking(parsed, { entries: model.entries, read: model.read, day: openedDay() });
  }

  /* The opened day's family lines, for the answering
   * layer's day answer: whose day it is, and P2-2's
   * near-day line. Nothing here is spoken unasked; these
   * lines stand inside a day the keeper opened. */
  function openItemsFor(day) {
    if (!Core || !day || !model.loaded) return [];
    var items = [];
    Core.linesForOpenedDay(model.entries, day).forEach(function (line) { items.push({ text: line }); });
    Core.nearLines(model.entries, day).forEach(function (line) { items.push({ text: line }); });
    return items;
  }

  /* ── the face: one light per family day on the ring ────── */

  var wrap = null;
  var lightLayer = null;
  var labelCache = new Map();
  var lightEls = new Map();
  var running = false;
  var visible = true;

  function ensureFace() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!lightLayer || !lightLayer.isConnected) {
      lightLayer = document.createElement("div");
      lightLayer.className = "sphere-family-days-layer";
      lightLayer.setAttribute("aria-hidden", "true");
      wrap.appendChild(lightLayer);
      lightEls = new Map();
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

  function syncLights() {
    if (!ensureFace()) return;
    var day = openedDay();
    var want = new Map();
    if (day && day.patternYear != null && model.loaded) {
      var map = Core.buildYearMap(model.entries, day.patternYear);
      map.lights.forEach(function (entries, patternDay) { want.set(patternDay, entries); });
    }
    lightEls.forEach(function (el, patternDay) {
      if (!want.has(patternDay)) { el.remove(); lightEls.delete(patternDay); }
    });
    want.forEach(function (entries, patternDay) {
      if (!lightEls.has(patternDay)) {
        var el = document.createElement("span");
        el.className = "sphere-family-days-light";
        lightLayer.appendChild(el);
        lightEls.set(patternDay, el);
      }
    });
    var opened = day && day.patternDay != null ? day.patternDay : null;
    lightEls.forEach(function (el, patternDay) {
      el.classList.toggle("is-open", opened != null && patternDay === opened);
    });
  }

  function labelCentre(patternDay, wrapRect) {
    var el = labelCache.get(patternDay);
    if (!el) return null;
    var rect = el.getBoundingClientRect();
    return {
      x: rect.left - wrapRect.left + rect.width / 2,
      y: rect.top - wrapRect.top + rect.height / 2
    };
  }

  function positionFace() {
    if (!wrap || !lightLayer) return;
    var wrapRect = wrap.getBoundingClientRect();
    if (wrapRect.width < 10 || wrapRect.height < 10) return;
    lightEls.forEach(function (el, patternDay) {
      var centre = labelCentre(patternDay, wrapRect);
      if (!centre) {
        if (el.dataset.familyPos !== "off") {
          el.dataset.familyPos = "off";
          el.style.transform = "translate(-200px,-200px) translate(-50%,-50%)";
        }
        return;
      }
      var key = Math.round(centre.x * 2) + "," + Math.round(centre.y * 2);
      if (el.dataset.familyPos !== key) {
        el.dataset.familyPos = key;
        el.style.transform = "translate(" + centre.x.toFixed(1) + "px," + centre.y.toFixed(1) + "px) translate(-50%,-50%)";
      }
    });
  }

  function frame() {
    if (!running) return;
    if (!document.hidden && visible
        && !document.documentElement.classList.contains("sphere-frozen")) {
      positionFace();
    }
    requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running || !ensureFace()) return;
    running = true;
    refreshLabelCache();
    requestAnimationFrame(frame);
  }

  function mutationIsOurs(mutation) {
    var node = mutation.target;
    return Boolean(node && node.closest && node.closest(".sphere-family-days-layer"));
  }

  function observeLabels() {
    var box = document.querySelector(".sphere-label-layer, .sphere-day-labels, .sphere-canvas-wrap");
    if (!box || typeof MutationObserver !== "function") return;
    var pending = false;
    var observer = new MutationObserver(function (mutations) {
      if (pending) return;
      if (mutations.every(mutationIsOurs)) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        refreshLabelCache();
      });
    });
    observer.observe(box, { childList: true, subtree: true });
  }

  function observeVisibility() {
    if (!wrap || typeof IntersectionObserver !== "function") return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === wrap) visible = entry.isIntersecting;
      });
    }, { threshold: 0.02 }).observe(wrap);
  }

  /* ── boot and the change events ────────────────────────── */

  function boot() {
    if (!Core) return;
    void loadModel().then(function () { syncLights(); });
    if (ensureFace()) {
      startLoop();
      observeLabels();
      observeVisibility();
    }
    /* The standing heal, as the other companion layers
     * keep: this layer loads late, and its face and model
     * stand whenever their roads arrive. */
    setInterval(function () {
      if (!model.loaded) void loadModel();
      syncLights();
      if (!running && ensureFace()) {
        startLoop();
        observeLabels();
        observeVisibility();
      }
    }, 1500);
  }

  global.addEventListener("sof:temporal-cursor-ready", syncLights);
  global.addEventListener("sof:temporal-cursor-change", syncLights);
  global.addEventListener("sof:selected-date-change", syncLights);
  global.addEventListener("sof:life-atlas-records-changed", function () { void reload(); });

  global.SphereFamilyDays = Object.freeze({
    act: act,
    ask: ask,
    openItemsFor: openItemsFor,
    model: function () { return model; }
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
