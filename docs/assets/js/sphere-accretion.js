/*
 * sphere-accretion.js — Accretion, the Sphere keeping what
 * was witnessed. Stage 2 of the Sphere Evolution Programme
 * (Aaron, Dec 2, 2026), built to the fail-proofed design
 * (Part I, P1-7 to P1-10) as amended by the Visibility
 * Doctrine: the glow and the bank stand at PRESENCE strength
 * by default; the glow of a faced day stands at full strength;
 * the bank stands at full strength in the Hearth's own opened
 * place.
 *
 * The mouth — the summary, the bank's adjudication, the four
 * askings and their plain words — is the pure core,
 * sphere-accretion-core.js (global SphereAccretionCore). This
 * layer is only the hands and eyes:
 *
 *   - It reads through the projection road and nothing else:
 *     the faced day from the published Canonical Living State
 *     coordinate (the one temporal pipeline, local sunset);
 *     the standing year from the cursor's own today resolution
 *     at a midnight boundary, the road the page's own panels
 *     use; the day-witness from the keeper's Spark record; the
 *     ember ledger and its checkpoint mirror from the Whole
 *     Record's own module. The Sphere stores nothing new, and
 *     this layer writes nothing, anywhere: accretion is read
 *     through the projection road, so a surface reset can
 *     never take the glow away.
 *   - The picture is computed once on a change — a record
 *     change, a faced-day change, a picked-year change — and
 *     never per frame (P1-7). A throttled fingerprint poll
 *     inside the sleeping frame loop notices a change the
 *     events missed; the summary itself is never recomputed
 *     per frame, per drag, or per cursor move.
 *   - The face is drawn in this layer's own elements inside
 *     the canvas wrap, under the companion-layer law the sign
 *     markers keep: positions read from the day labels'
 *     published geometry, transforms written only when a
 *     rounded position changed, and the loop asleep while the
 *     tab is hidden, the stage is off-screen, or the Sphere
 *     stands frozen.
 *   - The bank stands in the Day Desk's room, beside the
 *     day's signs and the Ask seat, in the room's own dress.
 *
 * The four askings are answered through the Stage 1 Ask seat:
 * the answering layer offers an asking it does not know to
 * this layer's frozen face (window.SphereAccretion.ask)
 * before its fallback line. One door, as the Spark-is-the-
 * interface law holds.
 */
(function (global) {
  "use strict";
  if (global.__sphereAccretion) return;
  global.__sphereAccretion = true;

  var Core = global.SphereAccretionCore || null;
  var SPARK_KEY_FALLBACK = "sof.spark.v1";
  var WHOLE_KEY_FALLBACK = "sof.spark.whole.v1";
  var MIRROR_KEY_FALLBACK = "sof.spark.embers.v1";

  /* ── the published state, read only ────────────────────── */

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

  /* Today's position, resolved the way the page's own panels
   * resolve it: the device's timezone at a midnight boundary,
   * never a sunset default. The position this road returns is
   * the engine's own shape, and one of its fields is a trap
   * this layer names rather than falls into: its patternYear
   * is the era index (1 for the first Pattern year), not the
   * civil anchor year the published coordinate carries. The
   * standing year is therefore read from the position's own
   * anchorDate — the pipeline's named anchor, April 17 of the
   * year's civil year — and from nothing else. */
  function todayPosition() {
    var cursor = global.SOFTemporalCursor;
    if (cursor && typeof cursor.resolvePosition === "function") {
      var timeZone = "UTC";
      try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
      try {
        var pos = cursor.resolvePosition(new Date(), { timeZone: timeZone, boundaryMode: "sunset" });
        if (pos) return pos;
      } catch { /* the faced day stands until today resolves */ }
    }
    return null;
  }

  function standingYear() {
    var p = todayPosition();
    if (p && p.anchorDate != null) {
      var anchor = new Date(p.anchorDate);
      if (!isNaN(anchor.getTime())) return anchor.getFullYear();
    }
    var day = openedDay();
    return day ? day.patternYear : null;
  }

  /* ── the record reads, through the sanctioned roads ────── */

  function readSparkWitness() {
    var out = { witnessedDays: [], closedDays: [] };
    try {
      var C = global.SparkCompanion || null;
      var raw = global.localStorage.getItem((C && C.STORAGE_KEY) || SPARK_KEY_FALLBACK);
      if (!raw) return out;
      var parsed = JSON.parse(raw);
      var record = C && typeof C.normalizeRecord === "function" ? C.normalizeRecord(parsed) : parsed;
      if (!record) return out;
      out.witnessedDays = Array.isArray(record.daysSeen) ? record.daysSeen : [];
      var lines = Array.isArray(record.lifeLines) ? record.lifeLines : [];
      lines.forEach(function (line) {
        if (line && line.line === "care-act" && line.kind === "close-day") {
          var m = /^pattern-day:(\d+)$/.exec(String(line.ref || ""));
          if (m) out.closedDays.push(Number(m[1]));
        }
      });
    } catch { /* an unreadable record reads as no witness, never as a claim */ }
    return out;
  }

  var SECTION_MARKS = ["#W:", "#G:", "#D:", "#C:", "#H:", "#V:", "#R:", "#S:", "#T:"];

  /* The raw count of entries standing in the record text's
   * ember section, before any parsing: when the parse holds
   * fewer, part of the record could not be read (P1-10). */
  function rawEmberCount(text) {
    if (!text) return 0;
    var start = text.indexOf("#E:");
    if (start === -1) return 0;
    var from = start + 3;
    var end = text.length;
    SECTION_MARKS.forEach(function (mark) {
      var i = text.indexOf(mark, from);
      if (i !== -1 && i < end) end = i;
    });
    return text.slice(from, end).split(",").filter(function (t) { return t.trim() !== ""; }).length;
  }

  function readLedger() {
    var out = { seal: "none", events: 0, rawEvents: 0, countedBalance: 0, mirror: null, anchors: {} };
    var Whole = global.SparkWholeRecord || null;
    if (!Whole) return out;
    var text = null;
    try { text = Whole.readStored(global.localStorage); } catch { /* no road, no claim */ }
    if (!text) return out;
    var rec = null;
    try { rec = Whole.parse(text, global.SparkCompanion || null); } catch { /* unreadable reads as none */ }
    if (!rec) return out;
    if (rec.sealState === "damaged") { out.seal = "damaged"; return out; }
    out.seal = "ok";
    var events = Array.isArray(rec.embers) ? rec.embers : [];
    out.events = events.length;
    out.rawEvents = rawEmberCount(text);
    /* The ledger port counts tenths (Dec 7, 2026, landed
     * with the ledger-port re-strike); this reader speaks
     * whole Embers — the mirror's unit — so the conversion
     * stands here, at the port's own boundary, exactly as
     * the port's mirror conversion stands in the record. */
    try { out.countedBalance = Math.trunc(Whole.emberBalance(events) / 10); } catch { /* the count stands at zero */ }
    events.forEach(function (raw) {
      var ev = null;
      try { ev = Whole.parseEmberEvent(raw); } catch { /* not an event */ }
      if (ev && ev.kind === "y") out.anchors[ev.year] = Math.trunc(ev.amount / 10);
    });
    try {
      var mirrorRaw = global.localStorage.getItem(Whole.EMBERS_MIRROR_KEY || MIRROR_KEY_FALLBACK);
      if (mirrorRaw) {
        var mirror = JSON.parse(mirrorRaw);
        if (mirror && typeof mirror === "object") out.mirror = mirror;
      }
    } catch { /* no checkpoint: the balance is counted instead */ }
    return out;
  }

  /* ── the summary, computed on change only (P1-7) ───────── */

  var summary = null;
  var summaryFingerprint = null;

  function cheapHash(text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return h;
  }

  function fingerprint() {
    var day = openedDay();
    var parts = [
      standingYear(),
      day ? day.patternYear : "",
      day ? day.patternDay : "",
      day && day.isDayOutOfTime ? "oot" : ""
    ];
    try {
      var C = global.SparkCompanion || null;
      var W = global.SparkWholeRecord || null;
      parts.push(cheapHash(global.localStorage.getItem((C && C.STORAGE_KEY) || SPARK_KEY_FALLBACK) || ""));
      parts.push(cheapHash(global.localStorage.getItem((W && W.RECORD_KEY) || WHOLE_KEY_FALLBACK) || ""));
      parts.push(global.localStorage.getItem((W && W.EMBERS_MIRROR_KEY) || MIRROR_KEY_FALLBACK) || "");
    } catch { /* the parts that stand are enough */ }
    return parts.join("|");
  }

  function recompute(force) {
    if (!Core) return;
    var fp = fingerprint();
    if (!force && fp === summaryFingerprint) return;
    summaryFingerprint = fp;
    var day = openedDay();
    var yearNow = standingYear();
    var witness = readSparkWitness();
    var ledger = readLedger();
    summary = Core.summarize({
      currentYear: yearNow,
      faceYear: day ? day.patternYear : yearNow,
      witnessedDays: witness.witnessedDays,
      closedDays: witness.closedDays,
      openedDay: day && day.patternDay != null ? day : null,
      anchors: ledger.anchors,
      bank: {
        seal: ledger.seal,
        events: ledger.events,
        rawEvents: ledger.rawEvents,
        countedBalance: ledger.countedBalance,
        mirror: ledger.mirror
      }
    });
    renderBank();
    syncGlow();
  }

  /* ── the bank, standing in the Day Desk's room ─────────── */

  var bankEl = null;
  var bankBodyEl = null;
  var bankLinesKey = "";

  function ensureBank() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    if (!bankEl || !bankEl.isConnected || bankEl.parentElement !== section) {
      bankEl = document.createElement("div");
      bankEl.className = "sphere-accretion-bank";
      var title = document.createElement("p");
      title.className = "sphere-accretion-bank-heading";
      title.textContent = "The ember bank";
      bankEl.appendChild(title);
      bankBodyEl = document.createElement("div");
      bankBodyEl.className = "sphere-accretion-bank-body";
      bankEl.appendChild(bankBodyEl);
      section.appendChild(bankEl);
      bankLinesKey = "";
    }
    return bankEl;
  }

  function renderBank() {
    if (!summary || !ensureBank() || !bankBodyEl) return;
    var lines = Core.standingLines(summary);
    var key = summary.bank.state + "\n" + lines.join("\n");
    if (key === bankLinesKey) return;
    bankLinesKey = key;
    bankEl.dataset.bankState = summary.bank.state;
    bankBodyEl.textContent = "";
    lines.forEach(function (line, index) {
      var p = document.createElement("p");
      p.className = index === 0
        ? "sphere-accretion-bank-line is-balance"
        : "sphere-accretion-bank-line";
      p.textContent = line;
      bankBodyEl.appendChild(p);
    });
  }

  /* ── the face: glow and thread in the canvas wrap ──────── */

  var SVG_NS = "http://www.w3.org/2000/svg";
  var wrap = null;
  var glowLayer = null;
  var threadSvg = null;
  var growingPath = null;
  var fullPath = null;
  var labelCache = new Map();
  var glowEls = new Map();
  var running = false;
  var visible = true;
  var pollCounter = 0;
  var lastThreadKey = "";

  function ensureFace() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!glowLayer || !glowLayer.isConnected) {
      glowLayer = document.createElement("div");
      glowLayer.className = "sphere-accretion-glow-layer";
      glowLayer.setAttribute("aria-hidden", "true");
      wrap.appendChild(glowLayer);
      glowEls = new Map();
    }
    if (!threadSvg || !threadSvg.isConnected) {
      threadSvg = document.createElementNS(SVG_NS, "svg");
      threadSvg.setAttribute("class", "sphere-accretion-thread");
      threadSvg.setAttribute("aria-hidden", "true");
      growingPath = document.createElementNS(SVG_NS, "path");
      growingPath.setAttribute("class", "sphere-accretion-thread-growing");
      fullPath = document.createElementNS(SVG_NS, "path");
      fullPath.setAttribute("class", "sphere-accretion-thread-full");
      threadSvg.appendChild(growingPath);
      threadSvg.appendChild(fullPath);
      wrap.appendChild(threadSvg);
      lastThreadKey = "";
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

  function syncGlow() {
    if (!ensureFace()) return;
    var want = new Set(summary ? summary.glowDays : []);
    glowEls.forEach(function (el, day) {
      if (!want.has(day)) { el.remove(); glowEls.delete(day); }
    });
    want.forEach(function (day) {
      if (!glowEls.has(day)) {
        var el = document.createElement("span");
        el.className = "sphere-accretion-glow";
        glowLayer.appendChild(el);
        glowEls.set(day, el);
      }
    });
    var opened = summary && summary.openedDay ? summary.openedDay : null;
    var openedFull = Boolean(opened && summary.glowYear != null
      && opened.patternYear === summary.glowYear && opened.patternDay != null);
    glowEls.forEach(function (el, day) {
      el.classList.toggle("is-open", openedFull && day === opened.patternDay);
    });
    lastThreadKey = "";
  }

  function labelCentre(day, wrapRect) {
    var el = labelCache.get(day);
    if (!el) return null;
    var rect = el.getBoundingClientRect();
    return {
      x: rect.left - wrapRect.left + rect.width / 2,
      y: rect.top - wrapRect.top + rect.height / 2
    };
  }

  function pathFromDays(days, wrapRect, close) {
    var points = [];
    days.forEach(function (day) {
      var centre = labelCentre(day, wrapRect);
      if (centre) points.push(centre.x.toFixed(1) + "," + centre.y.toFixed(1));
    });
    if (points.length < 2) return "";
    return "M" + points.join("L") + (close ? "Z" : "");
  }

  function positionFace() {
    if (!wrap || !glowLayer || !summary) return;
    var wrapRect = wrap.getBoundingClientRect();
    if (wrapRect.width < 10 || wrapRect.height < 10) return;

    glowEls.forEach(function (el, day) {
      var centre = labelCentre(day, wrapRect);
      if (!centre) {
        if (el.dataset.accretionPos !== "off") {
          el.dataset.accretionPos = "off";
          el.style.transform = "translate(-200px,-200px) translate(-50%,-50%)";
        }
        return;
      }
      var key = Math.round(centre.x * 2) + "," + Math.round(centre.y * 2);
      if (el.dataset.accretionPos !== key) {
        el.dataset.accretionPos = key;
        el.style.transform = "translate(" + centre.x.toFixed(1) + "px," + centre.y.toFixed(1) + "px) translate(-50%,-50%)";
      }
    });

    var growing = "";
    var full = "";
    if (summary.thread.kind === "growing" && summary.thread.points.length > 1) {
      growing = pathFromDays(summary.thread.points, wrapRect, false);
    } else if (summary.thread.kind === "full") {
      var days = Array.from(labelCache.keys()).sort(function (a, b) { return a - b; });
      if (days.length > 2) full = pathFromDays(days, wrapRect, true);
    }
    var threadKey = wrapRect.width + "x" + wrapRect.height + "|" + growing + "|" + full;
    if (threadKey !== lastThreadKey) {
      lastThreadKey = threadKey;
      threadSvg.setAttribute("viewBox", "0 0 " + wrapRect.width + " " + wrapRect.height);
      threadSvg.setAttribute("width", String(wrapRect.width));
      threadSvg.setAttribute("height", String(wrapRect.height));
      growingPath.setAttribute("d", growing);
      fullPath.setAttribute("d", full);
    }
  }

  function frame() {
    if (!running) return;
    if (!document.hidden && visible
        && !document.documentElement.classList.contains("sphere-frozen")) {
      positionFace();
      pollCounter += 1;
      if (pollCounter >= 45) {
        pollCounter = 0;
        recompute(false);
      }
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
    return Boolean(node && node.closest
      && node.closest(".sphere-accretion-glow-layer, .sphere-accretion-thread"));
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
        lastThreadKey = "";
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

  /* ── the askings, through the one door ─────────────────── */

  function ask(text) {
    if (!Core) return null;
    recompute(false);
    if (!summary) return null;
    var parsed = Core.parseAccretionAsking(text);
    if (!parsed) return null;
    var day = summary.openedDay;
    var context;
    if (day && day.moon != null) {
      context = { moon: day.moon, moonName: day.moonName, moonYear: day.patternYear };
    } else {
      var today = todayPosition();
      context = today
        ? {
            moon: today.moon != null ? Number(today.moon) : null,
            moonName: typeof today.moonName === "string" ? today.moonName : null,
            moonYear: standingYear()
          }
        : { moon: null, moonName: null, moonYear: null };
    }
    return Core.answerAccretion(parsed, summary, context);
  }

  /* ── boot and the change events ────────────────────────── */

  function boot() {
    if (!Core) return;
    recompute(true);
    if (ensureFace()) {
      startLoop();
      observeLabels();
      observeVisibility();
    }
    /* The standing heal: this layer loads late, and the
     * cursor may stand before its listeners are registered —
     * the change events would be missed, and the frame loop
     * sleeps while the page holds the Sphere frozen. A slow
     * fingerprint-gated pass heals the picture whenever the
     * cursor stands, whenever that is: the fingerprint is
     * checked, and the summary is recomputed only when it
     * moved (P1-7 holds — this is a change check, not a
     * per-frame computation). */
    setInterval(function () {
      recompute(false);
      if (!running && ensureFace()) {
        startLoop();
        observeLabels();
        observeVisibility();
      }
    }, 1500);
  }

  global.addEventListener("sof:temporal-cursor-ready", function () { recompute(false); });
  global.addEventListener("sof:temporal-cursor-change", function () { recompute(false); });
  global.addEventListener("sof:selected-date-change", function () { recompute(false); });
  global.addEventListener("sof:life-atlas-records-changed", function () { recompute(false); });
  global.addEventListener("storage", function (event) {
    if (!event.key || event.key === SPARK_KEY_FALLBACK || event.key === WHOLE_KEY_FALLBACK
        || event.key === MIRROR_KEY_FALLBACK) {
      recompute(false);
    }
  });

  global.SphereAccretion = Object.freeze({
    summary: function () { return summary; },
    ask: ask
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
