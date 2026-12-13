(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root && typeof root === "object") root.SphereGrand13 = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  /*
   * The Grand 13 seats on the Living Time Sphere page
   * (Build 5, Dec 8, 2026 — a NAMED protected R1.7 release,
   * additive only).
   *
   * Before this release the Sphere's Years view and year
   * spiral carried no Elder Turn grouping, and its day card
   * could not say the Day Turn. This module stands two new
   * DOM seats beside the instrument and changes nothing else:
   *   - an Elder Turn band strip: the 13 Pattern years of the
   *     current Elder Turn grouped as one edged band of year
   *     chips; touching the band or any chip names the band in
   *     the ruled short form ("Elder Turn {n} · years {a}–{b}
   *     of the count");
   *   - a day-card line: "Day Turn · hour {n} of 13" beside
   *     the Pattern day, for the day the temporal cursor
   *     stands on.
   * No Sphere geometry, rendering, camera, motion, selection,
   * or label code is touched; the seats read only through the
   * one authority (PatternCalendar via SOFTemporalCursor.
   * resolvePosition where the cursor stands, else
   * PatternCalendar.fromCivilDate) and the Grand13 derivation
   * layer over it. Nothing here reckons a day of its own.
   */

  const YEARS_PER_ELDER_TURN = 13;

  function bandFor(patternYear) {
    const g = root.Grand13;
    if (g && typeof g.elderTurnForYear === "function") {
      const e = g.elderTurnForYear(patternYear);
      return {
        elderTurn: e.elderTurn,
        yearWithinTurn: e.yearWithinTurn,
        firstYear: e.firstYear,
        lastYear: e.lastYear,
        label: e.bandLabel,
        years: Array.from({ length: YEARS_PER_ELDER_TURN },
          (_, i) => e.firstYear + i)
      };
    }
    const year = Math.trunc(Number(patternYear) || 1);
    const index = Math.floor((year - 1) / YEARS_PER_ELDER_TURN) + 1;
    const firstYear = YEARS_PER_ELDER_TURN * (index - 1) + 1;
    return {
      elderTurn: index,
      yearWithinTurn: year - YEARS_PER_ELDER_TURN * (index - 1),
      firstYear,
      lastYear: firstYear + YEARS_PER_ELDER_TURN - 1,
      label: `Elder Turn ${index} · years ${firstYear}–${firstYear + YEARS_PER_ELDER_TURN - 1} of the count`,
      years: Array.from({ length: YEARS_PER_ELDER_TURN },
        (_, i) => firstYear + i)
    };
  }

  function currentPosition() {
    try {
      const cursor = root.SOFTemporalCursor;
      if (cursor && typeof cursor.resolvePosition === "function") {
        const date = typeof cursor.getDate === "function"
          ? cursor.getDate() : new Date();
        const pos = cursor.resolvePosition(date);
        if (pos) return { pos, date };
      }
    } catch (_) { /* fall through to the authority directly */ }
    try {
      const cal = root.PatternCalendar;
      if (cal && typeof cal.fromCivilDate === "function") {
        const date = new Date();
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        return { pos: cal.fromCivilDate({ date, timeZone }), date };
      }
    } catch (_) { /* no authority, no seat reading */ }
    return { pos: null, date: new Date() };
  }

  function mount(doc) {
    if (!doc || typeof doc.createElement !== "function") return null;
    if (doc.getElementById("sphere-grand13")) return doc.getElementById("sphere-grand13");
    const anchor = doc.getElementById("sphere-mode-summary") ||
      doc.getElementById("sphere-what-am-i-seeing");
    if (!anchor || !anchor.parentNode) return null;

    const section = doc.createElement("section");
    section.id = "sphere-grand13";
    section.className = "sphere-grand13";
    section.setAttribute("aria-label", "The Grand 13: Elder Turn band and Day Turn reading");

    const band = doc.createElement("div");
    band.className = "sphere-grand13-band";
    band.id = "sphere-grand13-band";
    band.setAttribute("role", "group");
    band.setAttribute("aria-label", "Elder Turn band");

    const bandLabel = doc.createElement("p");
    bandLabel.className = "sphere-grand13-band-label";
    bandLabel.id = "sphere-grand13-band-label";
    bandLabel.setAttribute("aria-live", "polite");

    const chips = doc.createElement("div");
    chips.className = "sphere-grand13-chips";

    const dayLine = doc.createElement("p");
    dayLine.className = "sphere-grand13-dayturn";
    dayLine.id = "sphere-grand13-dayturn";
    dayLine.setAttribute("aria-live", "polite");

    band.appendChild(bandLabel);
    band.appendChild(chips);
    section.appendChild(band);
    section.appendChild(dayLine);
    anchor.parentNode.insertBefore(section, anchor.nextSibling);

    function render() {
      const { pos, date } = currentPosition();
      if (!pos || !Number.isFinite(Number(pos.patternYear))) {
        bandLabel.textContent = "Elder Turn band unavailable";
        dayLine.textContent = "";
        return;
      }
      const bandInfo = bandFor(pos.patternYear);
      bandLabel.textContent = bandInfo.label;
      band.setAttribute("aria-label", bandInfo.label);
      chips.textContent = "";
      for (const year of bandInfo.years) {
        const chip = doc.createElement("button");
        chip.type = "button";
        chip.className = "sphere-grand13-chip";
        chip.textContent = String(year);
        chip.dataset.patternYear = String(year);
        if (year === Number(pos.patternYear)) {
          chip.classList.add("is-current");
          chip.setAttribute("aria-current", "true");
        }
        chip.setAttribute("aria-label",
          `Pattern Year ${year} — ${bandInfo.label}`);
        chip.addEventListener("click", () => {
          bandLabel.textContent = bandInfo.label;
          band.classList.add("is-named");
        });
        chips.appendChild(chip);
      }
      band.onclick = () => {
        bandLabel.textContent = bandInfo.label;
        band.classList.add("is-named");
      };
      const g = root.Grand13;
      if (g && typeof g.dayTurn === "function" && pos.dayOfPatternYear != null) {
        try {
          const timeZone = pos.timeZone ||
            Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
          const turn = g.dayTurn({
            date,
            timeZone,
            boundaryMode: pos.boundaryMode || "sunset",
            sunsetTime: pos.sunsetTime || "18:00"
          });
          dayLine.textContent =
            `Pattern Day ${pos.dayOfPatternYear} of 364 · ${turn.shortForm} · ${turn.hourName}`;
        } catch (_) {
          dayLine.textContent = "";
        }
      } else if (pos.dayOfPatternYear == null) {
        dayLine.textContent =
          "This day stands outside the counted year; no turn claims it.";
      } else {
        dayLine.textContent = "";
      }
    }

    render();
    if (root && typeof root.addEventListener === "function") {
      root.addEventListener("sof:temporal-cursor-change", render);
      root.addEventListener("sof:selected-date-change", render);
    }
    return section;
  }

  if (typeof document !== "undefined" && document &&
      typeof document.getElementById === "function") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => mount(document));
    } else {
      mount(document);
    }
  }

  return Object.freeze({ bandFor, mount, version: "sphere-grand13/1.0.0" });
});
