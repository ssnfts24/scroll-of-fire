(() => {
  "use strict";

  // Living Time Sphere Accessibility — generates accessible text descriptions
  // and manages ARIA live region updates.

  function buildYearDescription({ model, comparisonRecord, previousYearRecord } = {}) {
    if (!model) return "No sphere model loaded.";

    const pos   = model.sourceRecord?.equinox?.patternPosition || {};
    const offs  = model.sourceRecord?.offsets                   || {};
    // The marker's words come from the ONE lunar authority
    // (Dec 3, 2026), reckoned at the record's own equinox
    // instant — the layer's synodic words no longer speak.
    const lunarWords = model.sourceRecord?.equinox?.utcInstant && globalThis.CodexLunarAuthority?.forInstant
      ? globalThis.CodexLunarAuthority.forInstant(new Date(model.sourceRecord.equinox.utcInstant))
      : null;
    const lunar_pct = lunarWords ? `${lunarWords.illuminationPercent}%` : "unknown";

    // Detailing (Dec 6, 2026): the year in words names what
    // each figure measures. The Passage is the stretch from
    // the equinox to the Year Gate, rounded the way a reader
    // can use it (about a tenth of a day, whole hours) — the
    // hundredths stood here before and served no one. The
    // lunar line is the Moon AT THE EQUINOX MOMENT, and now
    // says so: unmarked, it read as today's Moon and
    // contradicted the today line below it.
    const passageDays = offs.equinoxToYearGateDays || 0;
    const lines = [
      `Selected year ${model.year}.`,
      pos.moon != null
        ? `Equinox entered at Moon ${pos.moon} (${pos.moonName}), Day ${pos.day}.`
        : `Equinox fell outside the 364-day count.`,
      `The Passage — the stretch from the equinox to the Year Gate, where the Pattern year begins — lasted about ${Number(passageDays.toFixed(1))} days (${Math.round(passageDays * 24)} hours).`,
      `At the equinox moment, the Moon stood at ${lunarWords ? lunarWords.name : "an unknown phase"}, about ${lunar_pct} lit.`,
      pos.weekGate ? `Week Gate: ${pos.weekGate}.` : "",
      pos.archetype ? `Archetype: ${pos.archetype}.` : ""
    ].filter(Boolean);

    if (previousYearRecord) {
      const prevOffs = previousYearRecord.offsets || {};
      const diffMs   = (offs.equinoxToYearGateMilliseconds || 0) - (prevOffs.equinoxToYearGateMilliseconds || 0);
      const diffHrs  = Math.round(diffMs / 3600000);
      lines.push(diffHrs === 0
        ? `Compared with ${previousYearRecord.year}, the Passage lasted the same length.`
        : `Compared with ${previousYearRecord.year}, the Passage lasted about ${Math.abs(diffHrs)} hours ${diffHrs > 0 ? "longer" : "shorter"}.`);
    }

    return lines.join("\n");
  }

  function buildTodayDescription(model) {
    if (!model) return "No sphere model loaded.";
    // Today's own Moon, from the ONE lunar authority
    // (Dec 3, 2026) — the same reading every panel shows.
    // Until today this text carried only the year's equinox
    // marker, so the day in words read a different Moon from
    // the rest of the page.
    const tp = model.todayPatternPosition || {};
    const dayKey = tp.effectiveDate || tp.civilDate || null;
    const authority = globalThis.CodexLunarAuthority;
    const reading = authority && typeof authority.forDay === "function" && dayKey
      ? authority.forDay(dayKey, model.timeZone)
      : null;
    return [
      `Living Time Sphere — Today view.`,
      buildYearDescription({ model }),
      reading
        ? `The Moon today: ${reading.name}, ${reading.illuminationPercent}% lit.`
        : `The Moon today: unavailable.`,
      `The day stands at ${(model.currentPatternAngle || 0).toFixed(1)}° on the ring, measured clockwise from the top, where the Year Gate stands.`
    ].join("\n");
  }

  function buildPassageDescription(model) {
    if (!model) return "No sphere model loaded.";
    const offs = model.sourceRecord?.offsets || {};
    return [
      `Living Time Sphere — Passage view for ${model.year}.`,
      `The Passage begins at ${model.passageStartAngle.toFixed(1)}° on the ring, the equinox's place, measured clockwise from the top.`,
      `The Year Gate stands at the top of the ring (${model.passageEndAngle.toFixed(1)}°).`,
      `The Passage arc spans about ${model.passage?.durationHours != null ? Math.round(model.passage.durationHours) : "—"} hours.`,
      buildYearDescription({ model })
    ].join("\n");
  }

  function buildSpiralDescription(spiral) {
    if (!spiral?.years) return "No spiral model loaded.";
    const list = spiral.years.map(y =>
      `Year ${y.year}: spiral angle ${y.yearSpiralAngle.toFixed(1)}° clockwise from the top, depth ${y.yearSpiralRadius.toFixed(3)} (0 at the centre, 1 at the rim).`
    ).join("\n");
    return `13-year spiral summary:\n${list}`;
  }

  function buildMarkerDescription(markerType, data) {
    switch (markerType) {
      case "year":
        return `Year ${data.year} equinox marker selected.`;
      case "equinox":
        return `Equinox Gate: ${data.detail || ""}`;
      case "yearGate":
        return `Year Gate (Moon 1, Day 1): ${data.detail || ""}`;
      case "lunar":
        return `Lunar marker: ${data.label || ""}. ${data.detail || ""}`;
      default:
        return `Marker selected: ${data.label || ""}`;
    }
  }

  // Announce a message to screen readers via an ARIA live region.
  function announce(message, { politeness = "polite" } = {}) {
    if (typeof document === "undefined") return;
    let region = document.getElementById("sphere-live-region");
    if (!region) {
      region = document.createElement("div");
      region.id = "sphere-live-region";
      region.setAttribute("role", "status");
      region.setAttribute("aria-live", politeness);
      region.setAttribute("aria-atomic", "true");
      region.className = "visually-hidden";
      document.body.appendChild(region);
    }
    region.setAttribute("aria-live", politeness);
    // Brief delay so screen readers register the change.
    setTimeout(() => { region.textContent = message; }, 50);
  }

  // Populate the accessible text model panel.
  function populateTextModel(containerId, description) {
    if (typeof document === "undefined") return;
    const el = document.getElementById(containerId);
    if (!el) return;
    el.textContent = description;
  }

  globalThis.LivingTimeSphereAccessibility = Object.freeze({
    buildYearDescription,
    buildTodayDescription,
    buildPassageDescription,
    buildSpiralDescription,
    buildMarkerDescription,
    announce,
    populateTextModel
  });
})();
