/**
 * The Sphere, phone-first — the prototype shell (Dec 15, 2026).
 *
 * This script drives ONLY the prototype page's own furniture:
 * the today strip and the Day sheet (read from PatternCalendar
 * and Grand13, the one authority, loaded as-is), the mode dock
 * (which drives the embedded standing page through its own
 * URL state and its own camera — the instrument is never
 * re-wired), the Atlas sheet's civil-date reading, and the
 * four sheets' opening and closing. It writes no record.
 *
 * THE SPHERE PROFILE — adopted Dec 15, 2026 (Aaron: "Adopt all
 * three," on the Living Day family adoption map). The level
 * mechanism below is the family's sphere profile, carried from
 * living-phone/modules/platform/sphere_profile.py (contract
 * 1.0.0) with its tables and its normalization kept whole: a
 * keeper's skill level and preferred depth map to presentation
 * parameters AS DATA — label density, the opening depth, the
 * day reading's depth, labels per day, guided hints. Levels
 * adapt presentation, never access: every sheet, every view,
 * and every mark stands at every level. Unknown values fall
 * back to the safest (beginner) presentation rather than
 * failing open — the family's rule, kept.
 */
(function () {
  "use strict";

  /* ── The family's sphere profile, as data (contract 1.0.0) ── */
  const SKILL_LEVELS = ["beginner", "intermediate", "advanced"];
  const PREFERRED_DEPTHS = ["day", "week", "moon", "pattern"];
  const LEVEL_PARAMS = {
    beginner: {
      labelDensity: "low", defaultZoom: "moon", dayDetailDepth: "summary",
      showPatternDay: true, showMoonIndex: true, showWeekdayNames: true,
      maxLabelsPerDay: 2, guidedHints: true,
    },
    intermediate: {
      labelDensity: "medium", defaultZoom: "week", dayDetailDepth: "schedule",
      showPatternDay: true, showMoonIndex: true, showWeekdayNames: true,
      maxLabelsPerDay: 5, guidedHints: true,
    },
    advanced: {
      labelDensity: "high", defaultZoom: "day", dayDetailDepth: "full",
      showPatternDay: true, showMoonIndex: true, showWeekdayNames: false,
      maxLabelsPerDay: 12, guidedHints: false,
    },
  };
  const DEPTH_ZOOM = { day: "day", week: "week", moon: "moon", pattern: "moon" };
  const PROFILE_KEY = "spp-sphere-profile";

  function normalizeProfile(value) {
    const v = value && typeof value === "object" ? value : {};
    let level = String(v.skillLevel || "").trim().toLowerCase();
    if (!SKILL_LEVELS.includes(level)) level = "beginner";
    let depth = String(v.preferredDepth || "").trim().toLowerCase();
    if (!PREFERRED_DEPTHS.includes(depth)) depth = "day";
    let anchor = typeof v.anchorTime === "string" ? v.anchorTime.trim() : null;
    if (anchor && (anchor.length !== 5 || anchor[2] !== ":")) anchor = null;
    return { skillLevel: level, preferredDepth: depth, anchorTime: anchor };
  }

  function sphereParameters(profile) {
    const user = normalizeProfile(profile);
    const params = { ...LEVEL_PARAMS[user.skillLevel] };
    // Preferred depth steers the default zoom unless the keeper
    // picked the shallowest (beginner) presentation, which stays
    // at moon — the family's rule, kept whole.
    if (user.skillLevel !== "beginner") {
      params.defaultZoom = DEPTH_ZOOM[user.preferredDepth];
    }
    if (user.anchorTime) params.dayAnchorTime = user.anchorTime;
    return {
      contractVersion: "1.0.0",
      kind: "sphere-presentation",
      profile: user,
      sphere: params,
    };
  }

  function loadProfile() {
    try {
      const raw = globalThis.localStorage
        ? globalThis.localStorage.getItem(PROFILE_KEY) : null;
      return normalizeProfile(raw ? JSON.parse(raw) : null);
    } catch {
      return normalizeProfile(null);
    }
  }

  function saveProfile(profile) {
    try {
      if (globalThis.localStorage) {
        globalThis.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      }
    } catch { /* the choice lives for this visit only */ }
  }

  let profile = loadProfile();
  let contract = sphereParameters(profile);

  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const frame = document.getElementById("spp-stage-frame");

  function summaryNow() {
    const now = new Date();
    return {
      summary: globalThis.PatternCalendar.fromCivilDate({ date: now, timeZone: tz }),
      turn: globalThis.Grand13.dayTurn({ date: now, timeZone: tz }),
      g13: globalThis.Grand13.grand13({ date: now, timeZone: tz }),
    };
  }

  /* The today strip: its fullness is the profile's label
   * density at work — the day's address itself never leaves. */
  function todayLine({ summary, turn, g13 }) {
    const p = contract.sphere;
    const parts = [];
    if (p.showWeekdayNames) {
      parts.push(new Intl.DateTimeFormat(undefined, { weekday: "long", timeZone: tz })
        .format(new Date()));
    }
    if (summary.isDayOutOfTime) {
      parts.push("The Day Out of Time");
    } else {
      if (p.showPatternDay) parts.push(`Pattern Day ${summary.dayOfPatternYear}`);
      if (p.showMoonIndex) parts.push(`Moon ${summary.moon} ${summary.moonName}, day ${summary.day}`);
      if (p.labelDensity !== "low") parts.push(`Week ${summary.weekOfYear} of 52`);
    }
    parts.push(`Day Turn hour ${turn.hour} of 13 · ${turn.hourName}`);
    if (p.labelDensity === "high" && g13 && g13.grand13) {
      parts.push(`hour ${g13.grand13.hourOfElderTurn.toLocaleString("en-US")} of the Elder Turn`);
    }
    return parts.join(" · ");
  }

  function fillToday() {
    const el = document.getElementById("spp-today");
    if (!el || !globalThis.PatternCalendar || !globalThis.Grand13) return;
    const state = summaryNow();
    el.textContent = todayLine(state);
    const { summary, turn, g13 } = state;
    const depth = contract.sphere.dayDetailDepth;

    const cal = document.getElementById("spp-day-calendar");
    if (cal) {
      cal.textContent = summary.isDayOutOfTime
        ? "The Day Out of Time — it belongs to no Moon and carries no number. The year rests here."
        : `Pattern Day ${summary.dayOfPatternYear} of 364 · Moon ${summary.moon} ${summary.moonName}, day ${summary.day} of 28 · Week ${summary.weekOfYear} of 52 · Pattern Year ${summary.patternYear}.`;
    }
    const sky = document.getElementById("spp-day-sky");
    if (sky) {
      const fmt = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", timeZone: tz });
      let text =
        `The day was born at the Turning (${fmt.format(turn.dayStart)}) and seals at ${fmt.format(turn.dayEnd)}. ` +
        `The standing hour is ${turn.hourName}, hour ${turn.hour} of 13.`;
      if (depth !== "summary" && g13 && g13.grand13) {
        text += ` In the Grand 13 count this is hour ${g13.grand13.hourOfElderTurn.toLocaleString("en-US")} of ${g13.grand13.hoursInElderTurn.toLocaleString("en-US")} in the Elder Turn.`;
      }
      sky.textContent = text;
    }
    const season = document.getElementById("spp-day-season");
    if (season && Array.isArray(summary.dayArchetype)) {
      season.textContent = depth === "summary"
        ? `${summary.dayArchetype[0]}. The almanac's standing for the valley stands in the Lore & Layers sheet, labelled lore.`
        : `${summary.dayArchetype[0]} — ${summary.dayArchetype[1]} The almanac's standing for the valley stands in the Lore & Layers sheet, labelled lore.`;
    }
  }

  /* ── The dock: it drives the stage it touches ─────────── */
  function stageUrl(view) {
    return `living-time-sphere.html?sofapp=1&view=${view}`;
  }

  function frameCamera() {
    try {
      return frame && frame.contentWindow
        ? frame.contentWindow.LivingTimeSphereCamera : null;
    } catch {
      return null;
    }
  }

  function enterOrrery() {
    const cam = frameCamera();
    if (cam && typeof cam.enterOrrery === "function") {
      const now = performance && performance.now ? performance.now() : Date.now();
      try { cam.enterOrrery(now, true); return true; } catch { /* fall through */ }
    }
    try {
      const doc = frame.contentDocument;
      const btn = doc && [...doc.querySelectorAll("button")]
        .find((b) => (b.textContent || "").trim() === "Orrery");
      if (btn) { btn.click(); return true; }
    } catch { /* the note below still stands */ }
    return false;
  }

  function exitOrrery() {
    const cam = frameCamera();
    if (cam && typeof cam.isOrreryActive === "function" && cam.isOrreryActive()
      && typeof cam.exitOrrery === "function") {
      try { cam.exitOrrery(performance.now ? performance.now() : Date.now()); } catch { /* no-op */ }
    }
  }

  function pressDock(view) {
    for (const b of document.querySelectorAll(".spp-dock button")) {
      b.setAttribute("aria-pressed", b.getAttribute("data-view") === view ? "true" : "false");
    }
  }

  function wireDock() {
    const buttons = [...document.querySelectorAll(".spp-dock button")];
    for (const btn of buttons) {
      btn.addEventListener("click", () => {
        pressDock(btn.getAttribute("data-view"));
        const view = btn.getAttribute("data-view");
        if (view === "orrery") {
          if (!enterOrrery()) {
            const note = document.getElementById("spp-dock-note");
            if (note) note.textContent = "The Orrery stands inside the stage's own mode road; while the stage is still loading, tap Orrery once it stands — or open the standing page and tap Orrery there.";
          }
          return;
        }
        exitOrrery();
        if (frame) frame.src = stageUrl(view);
      });
    }
  }

  /* The profile's default zoom chooses which standing view
   * the stage OPENS on. In the instrument itself the zoom is
   * the camera's own depth — protected ground; in this shell
   * it steers the opening view, and the dock remains the
   * keeper's live hand from there. */
  const ZOOM_VIEW = { day: "today", week: "passage", moon: "today", pattern: "pattern" };
  function applyOpeningView() {
    const view = ZOOM_VIEW[contract.sphere.defaultZoom] || "today";
    pressDock(view);
    if (frame) frame.src = stageUrl(view);
  }

  /* ── The sheets: one open at a time, each closing back ── */
  function wireSheets() {
    const buttons = [...document.querySelectorAll(".spp-sheets-bar button")];
    for (const btn of buttons) {
      btn.addEventListener("click", () => {
        const sheet = document.getElementById(`spp-sheet-${btn.getAttribute("data-sheet")}`);
        const opening = sheet && sheet.hidden;
        for (const b of buttons) {
          b.setAttribute("aria-expanded", "false");
          const s = document.getElementById(`spp-sheet-${b.getAttribute("data-sheet")}`);
          if (s) s.hidden = true;
        }
        if (sheet && opening) {
          sheet.hidden = false;
          btn.setAttribute("aria-expanded", "true");
        }
      });
    }
  }

  /* ── The Atlas sheet: a civil date, read by the reckoning ── */
  function wireAtlas() {
    const form = document.getElementById("spp-atlas-form");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const out = document.getElementById("spp-atlas-out");
      const input = document.getElementById("spp-atlas-date");
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((input && input.value) || "");
      if (!m || !out) return;
      const ms = globalThis.Grand13.wallTimeToInstantMs(
        Number(m[1]), Number(m[2]), Number(m[3]), 12, 0, tz);
      const summary = globalThis.PatternCalendar.fromCivilDate({ date: new Date(ms), timeZone: tz });
      out.textContent = summary.isDayOutOfTime
        ? `${m[1]}-${m[2]}-${m[3]} is the Day Out of Time — outside every count, at the Year Gate's seam.`
        : `${m[1]}-${m[2]}-${m[3]} is Pattern Day ${summary.dayOfPatternYear} of 364 · Moon ${summary.moon} ${summary.moonName}, day ${summary.day} · Week ${summary.weekOfYear} · Pattern Year ${summary.patternYear}.`;
    });
  }

  /* ── The profile at work in the shell ─────────────────── */
  const LEVEL_NAMES = {
    beginner: "First steps (beginner)",
    intermediate: "Settled (intermediate)",
    advanced: "Full depth (advanced)",
  };

  function applyProfile(reopenStage) {
    contract = sphereParameters(profile);
    const p = contract.sphere;
    // Guided hints stand under the dock while the profile says so.
    const hint = document.getElementById("spp-hint");
    if (hint) hint.hidden = !p.guidedHints;
    // The Lore sheet's list folds at the profile's label cap;
    // nothing is removed — the rest stands one tap deeper.
    const items = [...document.querySelectorAll(".spp-seeing li")];
    items.forEach((li, i) => { li.hidden = i >= p.maxLabelsPerDay; });
    const more = document.getElementById("spp-seeing-more");
    if (more) {
      more.hidden = items.length <= p.maxLabelsPerDay;
      more.setAttribute("aria-expanded", "false");
      more.textContent = "Show every mark";
      if (!more.dataset.wired) {
        more.dataset.wired = "1";
        more.addEventListener("click", () => {
          const open = more.getAttribute("aria-expanded") === "true";
          if (open) {
            applyProfile(false); // fold back to the profile's cap
          } else {
            items.forEach((li) => { li.hidden = false; });
            more.setAttribute("aria-expanded", "true");
            more.textContent = "Fold the list back";
          }
        });
      }
    }
    // The Instrument readout: the parameters, as data, in plain words.
    const readout = document.getElementById("spp-profile-readout");
    if (readout) {
      readout.textContent =
        `Level: ${LEVEL_NAMES[profile.skillLevel]} · preferred depth: ${profile.preferredDepth}` +
        ` → label density ${p.labelDensity}, opens at ${p.defaultZoom} depth, ` +
        `the day read at ${p.dayDetailDepth} depth, up to ${p.maxLabelsPerDay} labels standing, ` +
        `guided hints ${p.guidedHints ? "on" : "off"}` +
        (p.dayAnchorTime ? `, day anchored at ${p.dayAnchorTime}` : "") +
        `. Presentation only — every view, sheet, and mark stands at every level.`;
    }
    for (const b of document.querySelectorAll(".spp-level button")) {
      b.setAttribute("aria-pressed",
        b.getAttribute("data-level") === profile.skillLevel ? "true" : "false");
    }
    const depthSel = document.getElementById("spp-profile-depth");
    if (depthSel) depthSel.value = profile.preferredDepth;
    const anchorIn = document.getElementById("spp-profile-anchor");
    if (anchorIn) anchorIn.value = profile.anchorTime || "";
    fillToday();
    if (reopenStage) applyOpeningView();
  }

  function wireProfile() {
    for (const b of document.querySelectorAll(".spp-level button")) {
      b.addEventListener("click", () => {
        profile = normalizeProfile({ ...profile, skillLevel: b.getAttribute("data-level") });
        saveProfile(profile);
        applyProfile(true);
      });
    }
    const depthSel = document.getElementById("spp-profile-depth");
    if (depthSel) {
      depthSel.addEventListener("change", () => {
        profile = normalizeProfile({ ...profile, preferredDepth: depthSel.value });
        saveProfile(profile);
        applyProfile(true);
      });
    }
    const anchorIn = document.getElementById("spp-profile-anchor");
    if (anchorIn) {
      anchorIn.addEventListener("change", () => {
        profile = normalizeProfile({ ...profile, anchorTime: anchorIn.value || null });
        saveProfile(profile);
        applyProfile(false);
      });
    }
  }

  fillToday();
  wireDock();
  wireSheets();
  wireAtlas();
  wireProfile();
  applyProfile(true);
})();
