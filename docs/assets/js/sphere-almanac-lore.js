/*
 * sphere-almanac-lore.js — the Almanac Lore on the Sphere,
 * stage two of the Sphere Layers paper (adopted by Aaron
 * Dec 3, 2026), the lore half of the Almanac layer. The
 * farm almanac (sphere-almanac.js) is the layer's RECORD
 * half and stands untouched; this layer is its LORE half:
 * the tradition's planting windows, frost dates, Moon lore,
 * and seasonal outlooks for the farm's place, in our own
 * words, from the pure core (sphere-almanac-lore-core.js).
 *
 * THE LABEL LAW IS ABSOLUTE. Every lore line carries its
 * label in its own words. Lore never stands where a fact
 * stands and the two never share a mark: the bands are
 * quiet pills behind the day labels, in the lore's own
 * dress — never the weather's drop, star, or flake — and
 * the day card keeps the Almanac block apart from the
 * Weather block, in its own words. The farm's own entries
 * are read from the record half's model (SphereAlmanac),
 * named as the farm's own record, and never written to.
 *
 * THE FACE WORK. Ring bands for the planting windows,
 * seated by the day labels' published geometry
 * ([data-semantic-id^="pattern-day-number-"]), the weather
 * marks' law: a band stands only for days whose labels
 * stand, in the face's own Pattern year — honest absence
 * when no label stands. The seasonal outlook tint is a
 * tint class on the same label seats, presence strength
 * only. No Sphere geometry, rendering, camera, motion,
 * selection, or label behaviour is touched (R1.7): the
 * bands and tint ride the labels' published geometry
 * exactly as the weather marks do.
 *
 * DATES. Every civil date this layer speaks of is turned
 * into a ring seat through the one calendar authority's
 * shape — PatternCalendar.fromCivilDate at local noon with
 * boundaryMode "midnight" — exactly as the weather layer's
 * patternStandingFor does. The Moon's standing for a day
 * comes from the ONE lunar authority (CodexLunarAuthority)
 * at the day's local midnight and is handed to the core;
 * the phase is never computed here or in the core.
 *
 * THE PROPOSAL ROAD. The Almanac proposes, the keeper
 * decides. An offer stands once per window per year; the
 * offer/decline state is kept in a named local hold
 * (sphere-almanac-lore-proposals-v1 — a hold, not a
 * record). Declined is never re-offered. A yes writes one
 * plan per named planting day through the one planner's
 * public face (CodexLivingPlanner.createPlan, category
 * "planting"), all carrying one shared set tag; "take off
 * the <crop> days" removes the set by its tag through
 * removePlan. No planner file is modified. This layer
 * never touches the Spark's Whole Record; its only writes
 * are those tagged planner plans and its own local hold.
 */
(function (global) {
  "use strict";
  if (global.__sphereAlmanacLore) return;
  global.__sphereAlmanacLore = true;

  var Core = global.SphereAlmanacLoreCore;
  /* The hold: the browser's keep of the proposal states —
   * offered, declined, kept — named a hold in this code,
   * never read as a record. */
  var HOLD_KEY = "sphere-almanac-lore-proposals-v1";
  var SOURCE = "From the almanac lore layer, on this device";

  /* ── the day, only from the published state ──────────── */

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
      patternYear: p && p.patternYear != null ? Number(p.patternYear) : null,
    };
  }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")
      + "-" + String(now.getDate()).padStart(2, "0");
  }

  /* A civil date's Pattern standing, by the calendar's own
   * conversion at the viewer's local midnight law — the
   * weather layer's patternStandingFor shape, word for
   * word. Null for the days outside the count: they wear
   * no band and no tint. */
  function patternStandingFor(iso) {
    var PC = global.PatternCalendar;
    if (!PC || typeof PC.fromCivilDate !== "function") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    var noon = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    var tz = "UTC";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
    var s = null;
    try { s = PC.fromCivilDate({ date: noon, timeZone: tz, boundaryMode: "midnight" }); }
    catch { return null; }
    if (!s || s.dayOfPatternYear == null) return null;
    return { patternDay: Number(s.dayOfPatternYear), patternYear: Number(s.patternYear) };
  }

  /* The face's Pattern year, read through the calendar
   * engine itself — the weather layer's settled shape, so
   * both sides of the gate speak one naming. */
  function facePatternYear() {
    var info = currentDayInfo || pickedDay();
    if (!info || !info.civilISO) return null;
    var standing = patternStandingFor(info.civilISO);
    return standing ? standing.patternYear : null;
  }

  /* ── the hold ────────────────────────────────────────── */

  function readHold() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(HOLD_KEY);
      if (!raw) return { version: 1, windows: {} };
      var hold = JSON.parse(raw);
      return hold && typeof hold === "object" && hold.windows ? hold : { version: 1, windows: {} };
    } catch { return { version: 1, windows: {} }; }
  }

  function writeHold(hold) {
    try { if (global.localStorage) global.localStorage.setItem(HOLD_KEY, JSON.stringify(hold)); }
    catch { /* a hold that cannot be kept is simply not kept */ }
  }

  var hold = readHold();
  var pendingOffer = null; /* {windowId, civilDate} */

  /* ── the farm's own record, read from the record half ── */

  function farmModel() {
    var almanac = global.SphereAlmanac;
    if (!almanac || typeof almanac.model !== "function") return null;
    try { return almanac.model(); } catch { return null; }
  }

  /* The farm's own seen first frost: the newest standing
   * entry whose words name a first frost. A record, never
   * lore; read only, never written. */
  function farmSeenFirstFrost() {
    var model = farmModel();
    if (!model || !model.loaded || model.read === "failed") return null;
    var best = null;
    (model.entries || []).forEach(function (e) {
      if (!e || e.damaged || !e.words || !e.civilDate) return;
      if (!/\bfirst frost\b/i.test(e.words)) return;
      if (!best || e.civilDate > best.civilDate) best = e;
    });
    return best ? { civilDate: best.civilDate } : null;
  }

  function farmEntriesForDayInOtherYears(iso) {
    var model = farmModel();
    if (!model || !model.loaded || model.read === "failed") return [];
    var md = String(iso || "").slice(5);
    return (model.entries || []).filter(function (e) {
      return e && !e.damaged && e.words && e.civilDate
        && e.civilDate !== iso && e.civilDate.slice(5) === md;
    }).map(function (e) { return { words: e.words, civilDate: e.civilDate }; });
  }

  /* The day's Moon standing, from the ONE lunar authority
   * at the day's local midnight, handed to the core as it
   * stands. Null when the authority is not standing — the
   * honest absence, and no Moon lore line is spoken. */
  function moonStandingFor(iso) {
    var Authority = global.CodexLunarAuthority;
    if (!Authority || typeof Authority.forInstant !== "function") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    var midnight = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0);
    var reading = null;
    try { reading = Authority.forInstant(midnight); } catch { return null; }
    if (!reading || typeof reading.ageDays !== "number") return null;
    return { waxing: reading.waxing === true, ageDays: reading.ageDays };
  }

  /* ── the face work: bands and tint ───────────────────── */

  var wrap = null;
  var layerEl = null;
  var legendEl = null;
  var legendTextEl = null;
  var legendFullEl = null;
  var legendDoorEl = null;
  var blockEl = null;
  var blockBodyEl = null;
  var blockKey = "";
  var legendKey = "";
  var labelEls = new Map();
  var labelLayerEl = null;
  var layerOffset = null;
  var wrapRect = null;
  var bandEls = new Map();
  var tintedEls = [];
  var tintKey = "";
  var currentKey = "";
  var currentDayInfo = null;
  var running = false;
  var visible = true;
  var lastWipeRender = 0;

  function ensureLayer() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!layerEl || !layerEl.isConnected || layerEl.parentElement !== wrap) {
      layerEl = document.createElement("div");
      layerEl.className = "sphere-almanac-lore-bands";
      layerEl.setAttribute("aria-hidden", "true");
      wrap.appendChild(layerEl);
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
    if (any && any.parentElement && labelLayerEl !== any.parentElement) {
      labelLayerEl = any.parentElement;
      layerOffset = null;
      measureWrap();
    }
  }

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
    /* Sphere cure (Dec 18, 2026 — Fault 4): a day plate's
     * left/top IS its centre (the plates ride
     * translate(-50%, -50%)), so the band centres on the plate
     * itself — the old seat stood at the plate's top-right
     * corner, and at far/medium pitch the offset bands tiled
     * into a second grid over the neighbours. The band is
     * sized to the plate it follows: its rendered width and
     * height ride back with the point, and positionBands sets
     * the band's own box from them instead of the fixed
     * 46×16 CSS seat. */
    return {
      x: layerOffset.x + cx,
      y: layerOffset.y + cy,
      w: w * zoom,
      h: h * zoom,
      scale: 1,
    };
  }

  /* The band gate (Sphere cure, Dec 18, 2026 — Fault 4): the
   * shape chosen is FACED MOON ONLY, MEDIUM/NEAR ONLY — the
   * least new machinery that kills the year-view double grid:
   * the semantic-zoom module's one pure gate
   * (almanacBandStands) reads the standing band from the label
   * layer's published dataset and the faced Moon from the
   * plates' published glide role ("center" is the label
   * manager's own mark for the faced Moon's plates). */
  function bandGate() {
    var band = null;
    var layer = document.querySelector(".sphere-semantic-label-layer");
    if (layer && layer.dataset) band = layer.dataset.band || null;
    var facedMoon = null;
    labelEls.forEach(function (el, patternDay) {
      if (facedMoon != null) return;
      if (el.dataset && el.dataset.glideRole === "center") {
        facedMoon = Math.floor((patternDay - 1) / 28) + 1;
      }
    });
    return { band: band, facedMoon: facedMoon };
  }

  function bandStandsFor(patternDay, label) {
    if (!label || !label.isConnected) return false;
    if (label.style.display === "none") return false;
    if (!label.offsetWidth || !label.offsetHeight) return false;
    var gate = bandGate();
    var moon = Math.floor((patternDay - 1) / 28) + 1;
    var Zoom = global.LivingTimeSphereSemanticZoom;
    if (Zoom && typeof Zoom.almanacBandStands === "function") {
      return Zoom.almanacBandStands({ band: gate.band, moon: moon, facedMoon: gate.facedMoon });
    }
    var b = String(gate.band || "").toLowerCase();
    return (b === "medium" || b === "near") && gate.facedMoon != null && moon === gate.facedMoon;
  }

  /* The wanted bands: patternDay -> {iso, windowId}. Every
   * civil date of every window in the civil years around
   * the faced year, turned through the one authority, kept
   * only where its Pattern year is the face's own. */
  function wantedBands() {
    var wanted = new Map();
    if (!Core) return wanted;
    var info = currentDayInfo || pickedDay();
    if (!info) return wanted;
    var faceYear = facePatternYear();
    if (faceYear == null) return wanted;
    var years = [info.year - 1, info.year, info.year + 1];
    Core.WINDOWS.forEach(function (w) {
      years.forEach(function (year) {
        Core.windowDatesForYear(w, year).forEach(function (iso) {
          var standing = patternStandingFor(iso);
          if (!standing || standing.patternYear !== faceYear) return;
          if (!wanted.has(standing.patternDay)) {
            wanted.set(standing.patternDay, { iso: iso, windowId: w.id });
          }
        });
      });
    });
    return wanted;
  }

  function renderBands() {
    if (!ensureLayer() || !Core) return;
    bandEls.forEach(function (rec) {
      if (rec.el.parentElement !== layerEl) layerEl.appendChild(rec.el);
    });
    var wanted = wantedBands();
    Array.from(bandEls.entries()).forEach(function (entry) {
      if (!wanted.has(entry[0])) { entry[1].el.remove(); bandEls.delete(entry[0]); }
    });
    wanted.forEach(function (want, patternDay) {
      var existing = bandEls.get(patternDay);
      if (existing && existing.windowId === want.windowId) return;
      var w = Core.windowById(want.windowId);
      var el = document.createElement("span");
      el.className = "sphere-almanac-lore-band";
      el.dataset.loreWindow = want.windowId;
      el.style.display = "none";
      var label = w ? Core.windowLine(w) : "";
      el.setAttribute("role", "img");
      el.setAttribute("aria-label", label);
      el.title = label;
      layerEl.appendChild(el);
      if (existing) existing.el.remove();
      bandEls.set(patternDay, { el: el, windowId: want.windowId, x: null, y: null, shown: false });
    });
  }

  function positionBands() {
    if (!bandEls.size) return;
    if (!wrapRect) measureWrap();
    if (!wrapRect) return;
    bandEls.forEach(function (rec, patternDay) {
      var label = labelEls.get(patternDay);
      /* The gate (Fault 4 cure): a band stands only for a day
       * whose plate stands, on the faced Moon, in medium/near —
       * a hidden, shed, or gated-away plate takes its band
       * with it, in the same frame. */
      var pt = label && bandStandsFor(patternDay, label) ? labelPoint(label) : null;
      if (pt && pt.hidden) pt = null;
      else if (!pt && label && label.isConnected && bandStandsFor(patternDay, label)) {
        var r = label.getBoundingClientRect();
        if (r.width) {
          pt = {
            x: r.left + r.width / 2 - wrapRect.left,
            y: r.top + r.height / 2 - wrapRect.top,
            w: r.width,
            h: r.height,
            scale: 1
          };
        }
      }
      if (!pt) {
        if (rec.shown) { rec.el.style.display = "none"; rec.shown = false; rec.x = null; }
        return;
      }
      var x = Math.round(pt.x);
      var y = Math.round(pt.y);
      /* Size to the plate (Fault 4 cure): the band's box is
       * the plate's own rendered box, so at any pitch it covers
       * its own seat and no neighbour's. */
      var bw = Math.max(1, Math.round(pt.w || 0));
      var bh = Math.max(1, Math.round(pt.h || 0));
      if (bw && (rec.w !== bw || rec.h !== bh)) {
        rec.el.style.width = bw + "px";
        rec.el.style.height = bh + "px";
        rec.w = bw; rec.h = bh;
      }
      if (rec.x !== x || rec.y !== y) {
        rec.el.style.transform = "translate(" + x + "px, " + y + "px) translate(-50%, -50%) scale(" + (Math.round(pt.scale * 100) / 100) + ")";
        rec.x = x; rec.y = y;
      }
      if (!rec.shown) { rec.el.style.display = ""; rec.shown = true; }
    });
  }

  /* The outlook tint: the picked day's season covers its
   * months; the labels of the days in those months carry
   * the tint class, presence strength only, on the same
   * label seats the bands ride. */
  function applyTint() {
    var info = currentDayInfo || pickedDay();
    if (!info || !Core) return;
    var season = Core.seasonForDate(info.civilISO);
    var key = (info.patternYear || "") + "|" + season + "|" + (facePatternYear() || "");
    if (key === tintKey) return;
    tintKey = key;
    tintedEls.forEach(function (el) { el.classList.remove("sphere-almanac-lore-tinted"); });
    tintedEls = [];
    if (!season) return;
    var faceYear = facePatternYear();
    if (faceYear == null) return;
    var months = Core.seasonMonths(season);
    var years = [info.year - 1, info.year, info.year + 1];
    var days = new Set();
    years.forEach(function (year) {
      months.forEach(function (month) {
        for (var d = 1; d <= 31; d++) {
          var iso = year + "-" + String(month).padStart(2, "0") + "-" + String(d).padStart(2, "0");
          var standing = patternStandingFor(iso);
          if (standing && standing.patternYear === faceYear) days.add(standing.patternDay);
        }
      });
    });
    days.forEach(function (patternDay) {
      var label = labelEls.get(patternDay);
      if (label && label.isConnected) {
        label.classList.add("sphere-almanac-lore-tinted");
        tintedEls.push(label);
      }
    });
  }

  /* ── the legend ──────────────────────────────────────── */

  function ensureLegend() {
    var w = document.querySelector(".sphere-canvas-wrap");
    if (!w || !w.parentElement) return null;
    if (!legendEl || !legendEl.isConnected) {
      legendEl = document.createElement("p");
      legendEl.className = "sphere-almanac-lore-legend";
      legendKey = "";
      legendTextEl = document.createElement("span");
      legendTextEl.className = "sphere-almanac-lore-legend-text";
      legendEl.appendChild(legendTextEl);
      legendEl.appendChild(document.createTextNode(" "));
      legendDoorEl = document.createElement("button");
      legendDoorEl.type = "button";
      legendDoorEl.className = "sphere-almanac-lore-legend-door";
      legendDoorEl.textContent = "What the lore holds";
      legendDoorEl.setAttribute("aria-expanded", "false");
      legendFullEl = document.createElement("span");
      legendFullEl.className = "sphere-almanac-lore-legend-full";
      legendFullEl.hidden = true;
      legendDoorEl.addEventListener("click", function () {
        var open = legendFullEl.hidden;
        legendFullEl.hidden = !open;
        legendDoorEl.setAttribute("aria-expanded", open ? "true" : "false");
      });
      legendEl.appendChild(legendDoorEl);
      legendEl.appendChild(legendFullEl);
      /* The legend stands beneath the stage, after the
       * weather legend when it stands, in the legends' own
       * order under the stage. */
      var weatherLegend = document.querySelector(".sphere-weather-legend");
      if (weatherLegend && weatherLegend.parentElement === w.parentElement) weatherLegend.after(legendEl);
      else w.after(legendEl);
    }
    return legendEl;
  }

  function renderLegend() {
    if (!ensureLegend() || !legendEl || !Core) return;
    if (legendKey === "standing") return;
    legendKey = "standing";
    legendTextEl.textContent = Core.legendStanding();
    legendFullEl.textContent = Core.legendFull();
  }

  /* ── the day's card ──────────────────────────────────── */

  function ensureBlock() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    if (!blockEl || !blockEl.isConnected || blockEl.parentElement !== section) {
      blockEl = document.createElement("div");
      blockEl.className = "sphere-almanac-lore-block";
      var title = document.createElement("p");
      title.className = "sphere-almanac-lore-block-heading";
      title.textContent = "The almanac on this day";
      blockEl.appendChild(title);
      blockBodyEl = document.createElement("div");
      blockBodyEl.className = "sphere-almanac-lore-block-body";
      blockEl.appendChild(blockBodyEl);
      /* The readings' order: the Almanac block seats in the
       * Day Desk after the Weather block when the weather
       * stands in this room, after the Sky block when only
       * the sky does, and in the room either way. */
      var weatherBlock = section.querySelector(".sphere-weather-block");
      var skyBlock = section.querySelector(".sphere-sky-phase-block");
      if (weatherBlock) weatherBlock.after(blockEl);
      else if (skyBlock) skyBlock.after(blockEl);
      else section.appendChild(blockEl);
      blockKey = "";
    }
    return blockEl;
  }

  function renderBlock() {
    if (!ensureBlock() || !blockBodyEl || !Core) return;
    var info = currentDayInfo || pickedDay();
    if (!info) return;
    var lines = Core.dayCardLines({
      civilDate: info.civilISO,
      moonStanding: moonStandingFor(info.civilISO),
      farmSeenFirstFrost: farmSeenFirstFrost(),
      otherYearEntries: farmEntriesForDayInOtherYears(info.civilISO)
    });
    var key = lines.join("\n");
    if (key === blockKey) return;
    blockKey = key;
    blockBodyEl.textContent = "";
    lines.forEach(function (line) {
      var p = document.createElement("p");
      p.className = "sphere-almanac-lore-block-line";
      p.textContent = line;
      blockBodyEl.appendChild(p);
    });
    blockEl.hidden = !lines.length;
  }

  /* ── the proposal road: the writing ──────────────────── */

  function planner() {
    var p = global.CodexLivingPlanner;
    return p && typeof p.createPlan === "function" && typeof p.removePlan === "function"
      && typeof p.allPlans === "function" ? p : null;
  }

  function acceptProposal(windowId, civilDate) {
    var w = Core.windowById(windowId);
    if (!w) return Promise.resolve(null);
    var p = parseInt(String(civilDate || "").slice(0, 4), 10);
    var year = isFinite(p) ? p : Number(todayISO().slice(0, 4));
    var days = Core.plantingDaysFor(w, civilDate || todayISO());
    var road = planner();
    if (!road) {
      return Promise.resolve({
        lines: ["The planner is not standing on this page, so I could not set the " + w.name + " days. Nothing was written."],
        spoken: ["The planner is not standing on this page, so nothing was written."],
        source: SOURCE
      });
    }
    var tag = Core.setTagFor(w.id, year);
    var writes = days.map(function (day) {
      return road.createPlan({
        title: Core.planTitleFor(w),
        category: "planting",
        date: day,
        allDay: true,
        notes: Core.windowLine(w) + " Set by the Almanac's proposal, with the keeper's yes, as one set tagged " + tag + ".",
        tags: [tag]
      });
    });
    return Promise.all(writes).then(function () {
      hold = Core.withProposalState(hold, w.id, year, "kept");
      writeHold(hold);
      pendingOffer = null;
      return { lines: [Core.proposalKeptLine(w, days)], spoken: [Core.proposalKeptLine(w, days)], source: SOURCE };
    }).catch(function () {
      return {
        lines: ["The planting days could not all be written just then. The set may stand part-written under the tag " + tag + "; say “take off the " + w.name + " days” to clear it whole."],
        spoken: ["The planting days could not all be written just then."],
        source: SOURCE
      };
    });
  }

  function removeProposal(windowId) {
    var w = Core.windowById(windowId);
    if (!w) return Promise.resolve(null);
    var road = planner();
    if (!road) {
      return Promise.resolve({
        lines: ["The planner is not standing on this page, so I could not read the calendar. Nothing was taken off."],
        spoken: ["The planner is not standing on this page."],
        source: SOURCE
      });
    }
    var prefix = "almanac-lore-" + w.id + "-";
    return road.allPlans().then(function (plans) {
      var mine = (Array.isArray(plans) ? plans : []).filter(function (plan) {
        return plan && Array.isArray(plan.tags) && plan.tags.some(function (t) {
          return String(t).indexOf(prefix) === 0;
        });
      });
      return Promise.all(mine.map(function (plan) { return road.removePlan(plan.id); }))
        .then(function () {
          return {
            lines: [Core.proposalRemovedLine(w, mine.length)],
            spoken: [Core.proposalRemovedLine(w, mine.length)],
            source: SOURCE
          };
        });
    }).catch(function () {
      return {
        lines: ["The set could not be taken off just then. It stands as it stood."],
        spoken: ["The set could not be taken off just then."],
        source: SOURCE
      };
    });
  }

  /* ── the askings ─────────────────────────────────────── */

  function ask(text) {
    if (!Core) return null;
    var intent = Core.parseLoreAsking(text);
    if (!intent) return null;
    var info = currentDayInfo || pickedDay();
    var civilDate = info ? info.civilISO : todayISO();

    if (intent.kind === "proposal-answer") {
      if (!pendingOffer) return null;
      var offered = pendingOffer;
      if (intent.answer === "yes") return acceptProposal(offered.windowId, offered.civilDate);
      var w = Core.windowById(offered.windowId);
      var year = Number(String(offered.civilDate).slice(0, 4));
      hold = Core.withProposalState(hold, offered.windowId, year, "declined");
      writeHold(hold);
      pendingOffer = null;
      var line = w ? Core.proposalDeclinedLine(w) : "Left unset, then.";
      return Promise.resolve({ lines: [line], spoken: [line], source: SOURCE });
    }
    if (intent.kind === "put-proposal") {
      return acceptProposal(intent.windowId, civilDate);
    }
    if (intent.kind === "remove-proposal") {
      return removeProposal(intent.windowId);
    }

    var answer = Core.answerAsking(intent, {
      civilDate: civilDate,
      moonStanding: moonStandingFor(civilDate),
      farmSeenFirstFrost: farmSeenFirstFrost(),
      hold: hold
    });
    if (!answer || !answer.lines || !answer.lines.length) return null;
    if (answer.offerWindowId) {
      pendingOffer = { windowId: answer.offerWindowId, civilDate: civilDate };
      hold = Core.withProposalState(hold, answer.offerWindowId, Number(civilDate.slice(0, 4)), "offered");
      writeHold(hold);
    }
    return Promise.resolve({
      lines: answer.lines,
      spoken: [answer.lines[0]],
      source: SOURCE
    });
  }

  /* ── the loop and the boot ───────────────────────────── */

  function recompute() {
    var picked = pickedDay();
    if (!picked) return;
    if (picked.civilISO === currentKey && currentDayInfo) return;
    currentKey = picked.civilISO;
    currentDayInfo = picked;
    tintKey = "";
    renderAll();
  }

  function renderAll() {
    renderBands();
    applyTint();
    renderLegend();
    renderBlock();
    positionBands();
  }

  /* Sphere cure (Dec 18, 2026 — Fault 4): the private
   * unthrottled rAF loop is DEAD. Band positioning now rides
   * the label manager's cadence — the manager calls
   * positionBands() once per track frame and syncBands() at
   * each layout pass (see the frozen face below) — and the
   * standing 1500 ms heal below re-syncs when the manager is
   * not the one driving (a page where it never stands).
   * syncBands is the full beat: labels re-read, bands rebuilt
   * against the plates that stand now, then positioned. */
  function syncBands() {
    if (!ensureLayer()) return;
    if ((layerEl && !layerEl.isConnected)
        || (blockEl && !blockEl.isConnected)
        || (legendEl && !legendEl.isConnected)) {
      var now = Date.now();
      if (now - lastWipeRender > 1000) {
        lastWipeRender = now;
        renderAll();
      }
    }
    if (document.hidden || !visible
        || document.documentElement.classList.contains("sphere-frozen")) return;
    rebuildLabels();
    renderBands();
    positionBands();
  }

  function startLoop() {
    if (running) return;
    if (!ensureLayer()) return;
    running = true;
    syncBands();
  }

  function observeVisibility() {
    if (!wrap || typeof IntersectionObserver !== "function") return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === wrap) visible = entry.isIntersecting;
      });
    }, { threshold: 0.02 }).observe(wrap);
  }

  function observeLabels() {
    if (typeof MutationObserver !== "function") return;
    var any = document.querySelector('[data-semantic-id^="pattern-day-number-"]');
    var host = any && any.parentElement ? any.parentElement : document.querySelector(".sphere-canvas-wrap");
    if (!host) return;
    /* Sphere cure (Dec 18, 2026 — Fault 4): the observer now
     * watches ATTRIBUTES as well as childList — a plate the
     * label manager hides or sheds changes its style (and its
     * glide role), not the child list, and the old childList-
     * only watch left bands standing over plates that were
     * already gone. Any plate visibility change rebuilds the
     * band state in the same beat. */
    new MutationObserver(function () { rebuildLabels(); tintKey = ""; renderBands(); applyTint(); positionBands(); })
      .observe(host, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["style", "class", "data-glide-role"]
      });
  }

  function boot() {
    recompute();
    renderAll();
    if (ensureLayer()) {
      rebuildLabels();
      measureWrap();
      startLoop();
      observeVisibility();
      observeLabels();
    }
    /* The standing heal, as the sibling layers keep: this
     * layer loads late, the cursor may stand after it, and
     * the farm's model may load after the first card. */
    setInterval(function () {
      recompute();
      renderBlock();
      if (running) syncBands();
      if (!running && ensureLayer()) {
        rebuildLabels();
        startLoop();
        observeVisibility();
        observeLabels();
      }
    }, 1500);
    global.addEventListener("resize", function () { wrapRect = null; layerOffset = null; measureWrap(); });
  }

  global.addEventListener("sof:temporal-cursor-ready", recompute);
  global.addEventListener("sof:temporal-cursor-change", recompute);
  global.addEventListener("sof:selected-date-change", recompute);

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
  }

  global.SphereAlmanacLore = Object.freeze({
    ask: ask,
    /* The label manager's cadence seats (Fault 4 cure). */
    syncBands: syncBands,
    positionBands: positionBands,
    hold: function () { return JSON.parse(JSON.stringify(hold)); },
    pendingOffer: function () { return pendingOffer ? { windowId: pendingOffer.windowId, civilDate: pendingOffer.civilDate } : null; }
  });
})(typeof window !== "undefined" ? window : globalThis);
