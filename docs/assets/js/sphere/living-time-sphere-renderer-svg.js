(() => {
  "use strict";

  // SVG renderer for the Living Time Sphere.
  // Takes a sphere model and layout, produces an SVG element string or live SVGElement.
  // Does not alter coordinates — always delegates to LivingTimeSphereLayout.

  function assertDeps() {
    if (!globalThis.LivingTimeSphereLayout) throw new Error("LivingTimeSphereRendererSvg: LivingTimeSphereLayout unavailable");
  }

  function esc(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function polarToXY(angle, r, cx, cy) {
    return globalThis.LivingTimeSphereLayout.polarToXY({ angle, r, cx, cy });
  }

  // Build an SVG arc path string.
  function arcPath(startAngle, endAngle, r, cx, cy) {
    const arc = globalThis.LivingTimeSphereLayout.buildPassageArc({ startAngle, endAngle, r, cx, cy });
    return `M ${arc.startX} ${arc.startY} A ${r} ${r} 0 ${arc.largeArcFlag} 1 ${arc.endX} ${arc.endY}`;
  }

  function _moonLabelMultiplier(distanceMode) {
    if (distanceMode === "tight") return 1.035;
    if (distanceMode === "wide") return 1.09;
    return 1.05;
  }

  function _shouldShowMoonLabel(viewMode, labelMode, moon, selected, today, equinoxMoon) {
    if (labelMode === "hidden") return false;
    if (labelMode === "all") return true;
    if (labelMode === "selected") return moon === selected?.moon;
    if (viewMode === "pattern") return true;
    if (viewMode === "passage") return moon === selected?.moon || moon === today?.moon || moon === equinoxMoon;
    return moon === selected?.moon || moon === today?.moon || moon === 1 || moon === 13 || Math.abs(moon - (selected?.moon || 0)) === 1;
  }

  function _moonLabelPriority(moon, selected, today, equinoxMoon) {
    if (moon === selected?.moon) return 100;
    if (moon === today?.moon) return 92;
    if (moon === equinoxMoon) return 84;
    if (moon === 1) return 76;
    if (moon === 13) return 72;
    if (selected?.moon && Math.abs(moon - selected.moon) === 1) return 64;
    return 40;
  }

  function _filterMoonLabelCollisions(candidates, width, height) {
    const placed = [];
    const visible = new Set();
    const w = Number(width) || 360;
    const h = Number(height) || 360;
    const compact = w < 430 || h < 430;
    for (const candidate of candidates.sort((a, b) => b.priority - a.priority || a.moon - b.moon)) {
      const text = `Moon ${candidate.moon}`;
      const estW = Math.max(42, text.length * (compact ? 5.6 : 6.1));
      const estH = compact ? 12 : 14;
      const box = {
        x1: candidate.x - estW / 2,
        y1: candidate.y - estH / 2,
        x2: candidate.x + estW / 2,
        y2: candidate.y + estH / 2,
      };
      const overlap = placed.some(prev =>
        box.x1 < prev.x2 && box.x2 > prev.x1 && box.y1 < prev.y2 && box.y2 > prev.y1
      );
      if (overlap && candidate.priority < 90) continue;
      placed.push(box);
      visible.add(candidate.moon);
    }
    return visible;
  }

  function _filterTextCollisions(candidates) {
    const placed = [];
    const visible = [];
    const sorted = candidates.slice().sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
    for (const candidate of sorted) {
      const overlap = placed.some(prev =>
        candidate.x1 < prev.x2 && candidate.x2 > prev.x1 && candidate.y1 < prev.y2 && candidate.y2 > prev.y1
      );
      if (overlap && candidate.priority < 95) continue;
      placed.push(candidate);
      visible.push(candidate);
    }
    return visible;
  }

  function renderMoonSectors(sectors, rings, cx, cy, options = {}) {
    const selected = options.model?.selectedPatternPosition || options.model?.todayPatternPosition || null;
    const today = options.model?.todayPatternPosition || null;
    const equinoxMoon = options.model?.sourceRecord?.equinox?.patternPosition?.moon || null;
    const labelRadius = rings.patternRing * _moonLabelMultiplier(options.moonLabelDistance);
    const band = options.semanticZoomState?.band || "medium";
    const compact = Number(options.width || 0) < 430;
    const labelCandidates = sectors.map(s => {
      const p = polarToXY((s.startAngle + s.endAngle) / 2, labelRadius, cx, cy);
      return {
        moon: s.moonNumber,
        x: p.x,
        y: p.y,
        priority: _moonLabelPriority(s.moonNumber, selected, today, equinoxMoon),
      };
    });
    let allowed = _filterMoonLabelCollisions(labelCandidates, options.width, options.height);
    if (band === "far") {
      allowed = new Set([...allowed].filter(moon => [selected?.moon, today?.moon, equinoxMoon, 1, 13].includes(moon)));
    } else if (band === "medium" && compact) {
      allowed = new Set([...allowed].filter(moon => {
        if (moon === selected?.moon || moon === today?.moon || moon === equinoxMoon) return true;
        return moon % 2 === 1;
      }));
    }
    return sectors.map(s => {
      const { x: x1, y: y1 } = polarToXY(s.startAngle, rings.moonSectors, cx, cy);
      const { x: x2, y: y2 } = polarToXY(s.endAngle,   rings.moonSectors, cx, cy);
      const { x: cx2, y: cy2 } = polarToXY((s.startAngle + s.endAngle) / 2, labelRadius, cx, cy);
      const large = (s.endAngle - s.startAngle) > 180 ? 1 : 0;
      const innerRadius = rings.patternRing * 0.3;
      const { x: ix1, y: iy1 } = polarToXY(s.startAngle, innerRadius, cx, cy);
      const { x: ix2, y: iy2 } = polarToXY(s.endAngle, innerRadius, cx, cy);
      const pathD = `M ${ix1} ${iy1} L ${x1} ${y1} A ${rings.moonSectors} ${rings.moonSectors} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerRadius} ${innerRadius} 0 ${large} 0 ${ix1} ${iy1} Z`;
      const fill  = s.active ? "var(--sphere-moon-active, rgba(220,160,80,0.25))" : "var(--sphere-moon-fill, rgba(255,255,255,0.04))";
      const stroke = "var(--sphere-moon-stroke, rgba(255,255,255,0.15))";
      const showLabel = allowed.has(s.moonNumber) && _shouldShowMoonLabel(options.viewMode, options.moonLabelMode || "contextual", s.moonNumber, selected, today, equinoxMoon);
      return `<path class="sphere-moon-sector${s.active ? " sphere-moon-active" : ""}" d="${esc(pathD)}" fill="${fill}" stroke="${stroke}" stroke-width="1" role="button" aria-label="Moon ${s.moonNumber}" tabindex="0" data-moon-sector="${s.moonNumber}">
        <title>Moon ${s.moonNumber}</title>
      </path>
      ${showLabel ? `<text class="sphere-moon-label" x="${cx2}" y="${cy2}" text-anchor="middle" dominant-baseline="middle" font-size="${s.active ? 10 : 9}" fill="${s.active ? "var(--sphere-selected, rgba(251,191,36,0.96))" : "var(--sphere-label, rgba(255,255,255,0.5))"}" pointer-events="none">Moon ${s.moonNumber}</text>` : ""}`;
    }).join("\n");
  }

  function renderPassageArc(passage, rings, cx, cy, visible) {
    if (!visible) return "";
    const d = arcPath(passage.startAngle, passage.endAngle, rings.passageArc, cx, cy);
    return `<path class="sphere-passage-arc" d="${esc(d)}" fill="none" stroke="var(--sphere-passage, rgba(251,191,36,0.8))" stroke-width="3" stroke-linecap="round" role="img" aria-label="Equinox Passage arc">
      <title>Equinox Passage: ${esc(String(passage.durationDays || 0))} days</title>
    </path>`;
  }

  function renderLunarOrbit(lunarAngle, rings, cx, cy, visible) {
    if (!visible) return "";
    const { x, y } = polarToXY(lunarAngle, rings.lunarOrbit, cx, cy);
    return `<circle class="sphere-lunar-orbit-ring" cx="${cx}" cy="${cy}" r="${rings.lunarOrbit}" fill="none" stroke="var(--sphere-lunar-ring, rgba(180,180,255,0.2))" stroke-width="1" />
    <circle class="sphere-lunar-marker" cx="${x}" cy="${y}" r="6" fill="var(--sphere-lunar, rgba(180,180,255,0.8))" stroke="var(--sphere-bg, #0a0a14)" stroke-width="1.5" role="img" aria-label="Lunar marker" tabindex="0">
      <title>Lunar cycle position</title>
    </circle>`;
  }

  function renderAnnualMarkers(spiral, rings, cx, cy, selectedYear, visible) {
    if (!visible || !spiral?.years) return "";
    return spiral.years.map(y => {
      const { x, y: yCoord } = polarToXY(y.equinoxMarkerAngle, rings.annualMarkers, cx, cy);
      const isSelected = y.year === selectedYear;
      const r = isSelected ? 6 : 4;
      const fill = isSelected ? "var(--sphere-selected, rgba(251,191,36,1))" : "var(--sphere-annual, rgba(255,255,255,0.5))";
      return `<circle class="sphere-annual-marker${isSelected ? " sphere-annual-selected" : ""}" cx="${x}" cy="${yCoord}" r="${r}" fill="${fill}" data-year="${y.year}" tabindex="0" role="button" aria-label="Year ${y.year} equinox marker" aria-pressed="${isSelected}">
        <title>${y.year}</title>
      </circle>`;
    }).join("\n");
  }

  function renderSpiralPath(spiral, rings, cx, cy, visible) {
    if (!visible || !spiral?.years?.length) return "";
    const pts = spiral.years.map(y => {
      const r = rings.spiralInner + (rings.spiralOuter - rings.spiralInner) * y.yearSpiralRadius;
      return polarToXY(y.yearSpiralAngle % 360, r, cx, cy);
    });
    const d = "M " + pts.map(p => `${p.x} ${p.y}`).join(" L ");
    return `<path class="sphere-spiral-path" d="${esc(d)}" fill="none" stroke="var(--sphere-spiral, rgba(100,200,180,0.4))" stroke-width="1.5" />`;
  }

  function renderEquinoxGate(model, rings, cx, cy) {
    const { x, y } = polarToXY(model.markers.equinoxGate.angle, rings.patternRing, cx, cy);
    return `<circle class="sphere-equinox-marker" cx="${x}" cy="${y}" r="7" fill="var(--sphere-equinox, rgba(251,191,36,0.9))" stroke="var(--sphere-bg, #0a0a14)" stroke-width="2" tabindex="0" role="button" aria-label="${esc(model.markers.equinoxGate.label)}">
      <title>${esc(model.markers.equinoxGate.label)}</title>
    </circle>`;
  }

  function renderYearGate(model, rings, cx, cy) {
    const { x, y } = polarToXY(model.markers.yearGate.angle, rings.patternRing, cx, cy);
    return `<circle class="sphere-year-gate-marker" cx="${x}" cy="${y}" r="7" fill="var(--sphere-yeargate, rgba(100,255,180,0.9))" stroke="var(--sphere-bg, #0a0a14)" stroke-width="2" tabindex="0" role="button" aria-label="${esc(model.markers.yearGate.label)}">
      <title>${esc(model.markers.yearGate.label)}</title>
    </circle>`;
  }

  function renderPatternRing(rings, cx, cy) {
    return `<circle class="sphere-pattern-ring" cx="${cx}" cy="${cy}" r="${rings.patternRing}" fill="none" stroke="var(--sphere-pattern-ring, rgba(255,255,255,0.2))" stroke-width="2" />`;
  }

  function renderWeekDividers(rings, cx, cy) {
    let out = "";
    for (let moon = 0; moon < 13; moon += 1) {
      [7, 14, 21].forEach(dayBoundary => {
        const dayOfYear = moon * 28 + dayBoundary;
        const angle = (dayOfYear / 364) * 360;
        const inner = polarToXY(angle, rings.patternRing * 0.82, cx, cy);
        const outer = polarToXY(angle, rings.patternRing * 1.02, cx, cy);
        out += `<line class="sphere-week-divider" x1="${inner.x}" y1="${inner.y}" x2="${outer.x}" y2="${outer.y}" stroke="rgba(143,201,214,0.55)" stroke-width="1.2" />`;
      });
    }
    return out;
  }

  function renderDayTicks(model, rings, cx, cy) {
    const selected = model?.selectedPatternPosition || model?.todayPatternPosition || null;
    const today = model?.todayPatternPosition || null;
    let output = "";
    for (let dayOfYear = 1; dayOfYear <= 364; dayOfYear += 1) {
      const day = ((dayOfYear - 1) % 28) + 1;
      const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfYear);
      const { x, y } = polarToXY(angle, rings.patternRing, cx, cy);
      const isSelected = selected?.dayOfPatternYear === dayOfYear;
      const isToday = today?.dayOfPatternYear === dayOfYear;
      const isMoonBoundary = day === 1;
      const isWeekGate = day % 7 === 0;
      const r = isSelected ? 2.4 : isToday ? 2.1 : isMoonBoundary ? 1.8 : isWeekGate ? 1.25 : 0.76;
      const fill = isSelected
        ? "var(--sphere-selected, rgba(251,191,36,1))"
        : isToday
          ? "var(--sphere-today, rgba(255,215,0,0.95))"
          : isMoonBoundary
            ? "rgba(196, 214, 245, 0.7)"
            : isWeekGate
              ? "rgba(133, 189, 198, 0.62)"
              : "rgba(232, 228, 217, 0.32)";
      output += `<circle class="sphere-day-tick${isSelected ? " is-selected" : ""}${isToday ? " is-today" : ""}" cx="${x}" cy="${y}" r="${r}" fill="${fill}" pointer-events="none" />`;
    }
    return output;
  }

  function renderDayPoints(model, rings, cx, cy, viewMode, width, dayLabelMode = "key", semanticZoomState = null) {
    const selected = model?.selectedPatternPosition || model?.todayPatternPosition || null;
    const today = model?.todayPatternPosition || null;
    const mobile = width < 420;
    const activeMoon = selected?.moon ?? today?.moon ?? null;
    const band = semanticZoomState?.band || "medium";
    const isFar = band === "far";
    const isDetail = band === "detail";
    const dayNeighborWindow = isDetail ? 4 : 2;
    let output = "";
    const dayLabels = [];
    for (let dayOfYear = 1; dayOfYear <= 364; dayOfYear += 1) {
      const moon = Math.floor((dayOfYear - 1) / 28) + 1;
      const day = ((dayOfYear - 1) % 28) + 1;
      const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfYear);
      const { x, y } = polarToXY(angle, rings.patternRing, cx, cy);
      const isSelected = selected?.dayOfPatternYear === dayOfYear;
      const isToday = today?.dayOfPatternYear === dayOfYear;
      const isShabbat = [2, 9, 16, 23].includes(day);
      const isWeekGate = day % 7 === 0;
      if (isFar && !isSelected && !isToday && day !== 1) continue;
      const selectedDelta = selected?.dayOfPatternYear != null ? Math.abs(selected.dayOfPatternYear - dayOfYear) : Infinity;
      const sameWeekAsSelected = selected?.day != null
        && selected?.moon === moon
        && Math.ceil(selected.day / 7) === Math.ceil(day / 7);
      const show = isSelected
        || isToday
        || (moon === activeMoon && (isDetail || sameWeekAsSelected || selectedDelta <= dayNeighborWindow))
        || (viewMode === "pattern" && band !== "far" && (!mobile || day % 2 === 1));
      if (!show) continue;
      const radius = isSelected ? 4.8 : isToday ? 3.8 : moon === activeMoon ? (isWeekGate ? 3 : 2.35) : isShabbat ? 2.3 : 1.7;
      const fill = isSelected
        ? "var(--sphere-selected, rgba(251,191,36,1))"
        : isToday
          ? "var(--sphere-today, rgba(255,215,0,0.95))"
          : moon === activeMoon
            ? "rgba(216, 232, 255, 0.85)"
          : isShabbat
            ? "rgba(125, 226, 209, 0.9)"
            : "rgba(232, 228, 217, 0.65)";
      const opacity = viewMode === "pattern" || isSelected || isToday || moon === activeMoon ? 1 : 0.52;
      output += `<circle class="sphere-day-point${isSelected ? " is-selected" : ""}" cx="${x}" cy="${y}" r="${radius}" fill="${fill}" opacity="${opacity}" role="button" tabindex="0" data-day-of-year="${dayOfYear}" data-moon="${moon}" data-day="${day}">
        <title>Moon ${moon} Day ${day} · Day ${dayOfYear}/364</title>
      </circle>`;
      if ((isSelected || isToday) && (viewMode !== "years")) {
        output += `<line class="sphere-day-guide${isSelected ? " is-selected" : ""}" x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="${isSelected ? "#fff1c2" : "rgba(255,215,0,0.76)"}" stroke-width="${isSelected ? 1.8 : 1.2}" stroke-dasharray="${isSelected ? "" : "4 4"}" />`;
        const labelRadius = rings.patternRing + (isSelected ? 18 : 12);
        const labelPoint = polarToXY(angle, labelRadius, cx, cy);
        const label = isSelected ? `Selected · ${moon}/${day}` : `Today · ${moon}/${day}`;
        const estW = Math.max(70, label.length * 5.7);
        const estH = 14;
        dayLabels.push({
          id: `${dayOfYear}-summary`,
          x: labelPoint.x,
          y: labelPoint.y,
          x1: labelPoint.x - estW / 2,
          x2: labelPoint.x + estW / 2,
          y1: labelPoint.y - estH / 2,
          y2: labelPoint.y + estH / 2,
          priority: isSelected ? 110 : 100,
          html: `<text x="${labelPoint.x}" y="${labelPoint.y}" text-anchor="middle" dominant-baseline="middle" font-size="${isSelected ? 11 : 10}" fill="${isSelected ? "#fff1c2" : "rgba(189,221,255,0.95)"}" class="sphere-day-label">${label}</text>`
        });
      }
      if (activeMoon === moon && viewMode !== "years" && dayLabelMode !== "hidden") {
        const shouldShowDayLabel = dayLabelMode === "all"
          || (dayLabelMode === "selected" && isSelected)
          // The Approach window (days-visibility law, Dec 6,
          // 2026): the still honours the same widening window
          // the 3D gate applies — circular distance around the
          // selected day, key days always standing.
          || (dayLabelMode === "window" && (isSelected || isToday || Math.min(selectedDelta, 364 - selectedDelta) <= (semanticZoomState?.dayLabelWindow ?? dayNeighborWindow)))
          || (dayLabelMode === "key" && (isSelected || isToday || sameWeekAsSelected || selectedDelta <= dayNeighborWindow || [1, 7, 14, 21, 28].includes(day)));
        if (shouldShowDayLabel) {
          const labelPoint = polarToXY(angle, rings.patternRing * 0.9, cx, cy);
          const labelText = isSelected ? `Day ${day}` : String(day);
          const estW = Math.max(10, labelText.length * (isSelected ? 5.8 : 4.8));
          const estH = isSelected ? 13 : 10;
          dayLabels.push({
            id: `${dayOfYear}-detail`,
            x: labelPoint.x,
            y: labelPoint.y,
            x1: labelPoint.x - estW / 2,
            x2: labelPoint.x + estW / 2,
            y1: labelPoint.y - estH / 2,
            y2: labelPoint.y + estH / 2,
            priority: isSelected ? 105 : isToday ? 96 : sameWeekAsSelected ? 84 : [1, 7, 14, 21, 28].includes(day) ? 74 : 62,
            html: `<text class="sphere-active-day-number${isSelected ? " is-selected" : ""}" x="${labelPoint.x}" y="${labelPoint.y}" text-anchor="middle" dominant-baseline="middle" font-size="${isSelected ? 11 : 8.5}" fill="${isSelected ? "#fff1c2" : "rgba(220,228,245,0.76)"}" pointer-events="none">${labelText}</text>`
          });
        }
      }
    }
    const visibleLabels = _filterTextCollisions(dayLabels);
    visibleLabels.forEach(label => { output += label.html; });
    return output;
  }

  function renderConnections(model, spiral, connectionRegistry, rings, cx, cy, semanticZoomState = null) {
    if (!Array.isArray(connectionRegistry) || !connectionRegistry.length) return "";
    const band = semanticZoomState?.band || "medium";
    const ordered = connectionRegistry
      .filter(connection => connection.visible !== false)
      .filter(connection => !connection.semanticBands || connection.semanticBands.includes(band))
      .sort((a, b) => (Number(b.priority || 0) - Number(a.priority || 0)) || String(a.id).localeCompare(String(b.id)));
    const limitedRegistry = semanticZoomState?.maxConnections
      ? ordered.slice(0, semanticZoomState.maxConnections)
      : ordered;
    const pointForId = (id) => {
      if (!id) return null;
      if (id === "core" || id === "passageMidpoint") return { x: cx, y: cy };
      if (id === "today") {
        const dayOfPatternYear = Number(model?.todayPatternPosition?.dayOfPatternYear);
        if (!Number.isFinite(dayOfPatternYear)) return null;
        return polarToXY(globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfPatternYear), rings.patternRing, cx, cy);
      }
      if (id === "yearGate") return polarToXY(model?.markers?.yearGate?.angle || 0, rings.patternRing, cx, cy);
      if (id === "equinox") return polarToXY(model?.markers?.equinoxGate?.angle || model?.passageStartAngle || 0, rings.patternRing, cx, cy);
      if (id === "lunar") return polarToXY(model?.lunarAngle || 0, rings.lunarOrbit, cx, cy);
      if (id === "lunar-selected") {
        const angle = model?.selectedPatternPosition?.lunarCyclePosition != null
          ? Number(model.selectedPatternPosition.lunarCyclePosition) * 360
          : model?.lunarAngle || 0;
        return polarToXY(angle, rings.lunarOrbit, cx, cy);
      }
      if (id === "solar-selected") {
        const angle = model?.selectedPatternPosition?.solar?.angle
          ?? model?.currentSeasonalProgressAngle
          ?? model?.currentSolarSeasonAngle
          ?? model?.solarSeasonAngle
          ?? 0;
        return polarToXY(angle, rings.solarAxis, cx, cy);
      }
      const weekGateMatch = /^weekgate-(\d+)$/.exec(id);
      if (weekGateMatch) return polarToXY((Number(weekGateMatch[1]) / 364) * 360, rings.patternRing * 1.03, cx, cy);
      const yearMatch = /^year-(\d+)$/.exec(id);
      if (yearMatch && Array.isArray(spiral?.years)) {
        const year = Number(yearMatch[1]);
        const yearRecord = spiral.years.find(entry => entry.year === year);
        if (yearRecord?.yearSpiralAngle != null && yearRecord?.yearSpiralRadius != null) {
          const r = rings.spiralInner + (rings.spiralOuter - rings.spiralInner) * yearRecord.yearSpiralRadius;
          return polarToXY(yearRecord.yearSpiralAngle % 360, r, cx, cy);
        }
      }
      const dayMatch = /^day-(\d+)$/.exec(id);
      if (dayMatch) return polarToXY(globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(Number(dayMatch[1])), rings.patternRing, cx, cy);
      return null;
    };
    return limitedRegistry.map(connection => {
      const from = pointForId(connection.sourceMarkerId);
      const to = pointForId(connection.targetMarkerId);
      if (!from || !to) return "";
      const style = connection.style || {};
      if (/^selected-today-/.test(String(connection.id || ""))) {
        const selectedDay = Number(/^day-(\d+)$/.exec(String(connection.sourceMarkerId || ""))?.[1]);
        const todayDay = Number(model?.todayPatternPosition?.dayOfPatternYear);
        const arc = globalThis.LivingTimeSphereTemporal?.comparisonArcSamples?.(selectedDay, todayDay);
        if (Array.isArray(arc?.samples) && arc.samples.length > 1) {
          const path = arc.samples.map((sample, index) => {
            const point = polarToXY(sample.angle, rings.patternRing * sample.radiusScale, cx, cy);
            return `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`;
          }).join(" ");
          return `<path class="sphere-connection-line sphere-connection-${esc(connection.type)} is-selected sphere-temporal-comparison-arc" d="${path}" fill="none" stroke="rgba(255,240,184,0.88)" stroke-width="${(style.thickness || 1.6) + 0.8}" stroke-dasharray="${style.strokeDasharray || ""}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
            <title>${esc(connection.label || connection.relationship || connection.id)}</title>
          </path>`;
        }
      }
      return `<line class="sphere-connection-line sphere-connection-${esc(connection.type)}${connection.selected ? " is-selected" : ""}" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="rgba(255,240,184,${connection.selected ? 0.88 : style.opacity || 0.5})" stroke-width="${connection.selected ? (style.thickness || 1.6) + 0.8 : style.thickness || 1.6}" stroke-dasharray="${style.strokeDasharray || ""}" pointer-events="none">
        <title>${esc(connection.label || connection.relationship || connection.id)}</title>
      </line>`;
    }).join("");
  }

  function renderYearLabels(spiral, rings, cx, cy, selectedYear, visible, viewMode) {
    if (!visible || viewMode !== "years" || !spiral?.years) return "";
    return spiral.years.map(year => {
      if (year.year !== selectedYear && year.year !== new Date().getUTCFullYear()) return "";
      const r = rings.spiralInner + (rings.spiralOuter - rings.spiralInner) * year.yearSpiralRadius;
      const { x, y } = polarToXY(year.yearSpiralAngle % 360, r + 18, cx, cy);
      const fill = year.year === selectedYear ? "#fff1c2" : "rgba(232,228,217,0.75)";
      return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" font-size="${year.year === selectedYear ? 12 : 10}" fill="${fill}" class="sphere-year-label">${year.year}</text>`;
    }).join("");
  }

  function renderSolarAxis(rings, cx, cy) {
    const { x: x1, y: y1 } = polarToXY(0,   rings.solarAxis, cx, cy);
    const { x: x2, y: y2 } = polarToXY(180, rings.solarAxis, cx, cy);
    return `<line class="sphere-solar-axis" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--sphere-solar, rgba(255,220,80,0.3))" stroke-width="1" stroke-dasharray="4 4" />`;
  }

  function renderSolarLayer(model, rings, cx, cy, semanticZoomState = null) {
    const band = semanticZoomState?.band || "medium";
    const anchorAngles = [0, 90, 180, 270];
    const anchorLabels = ["March Eq", "June Sol", "Sep Eq", "Dec Sol"];
    const selectedAngle = Number(model?.selectedPatternPosition?.solar?.angle ?? model?.currentSolarSeasonAngle ?? model?.solarSeasonAngle ?? 0);
    const todayAngle = Number(model?.currentSolarSeasonAngle ?? model?.solarSeasonAngle ?? 0);
    let out = "";
    anchorAngles.forEach((angle, index) => {
      const p = polarToXY(angle, rings.solarAxis, cx, cy);
      out += `<circle class="sphere-solar-anchor" cx="${p.x}" cy="${p.y}" r="${band === "far" ? 2.6 : 3.4}" fill="rgba(255,220,120,0.72)"><title>${anchorLabels[index]}</title></circle>`;
    });
    const start = polarToXY(todayAngle, rings.solarAxis, cx, cy);
    const end = polarToXY(selectedAngle, rings.solarAxis, cx, cy);
    out += `<line class="sphere-solar-progress" x1="${start.x}" y1="${start.y}" x2="${end.x}" y2="${end.y}" stroke="rgba(255,228,164,0.68)" stroke-width="1.6" stroke-dasharray="4 3" />`;
    out += `<circle class="sphere-solar-today" cx="${start.x}" cy="${start.y}" r="3.1" fill="rgba(255,240,172,0.92)"><title>Today seasonal position (approx.)</title></circle>`;
    out += `<circle class="sphere-solar-selected" cx="${end.x}" cy="${end.y}" r="3.7" fill="rgba(255,200,90,0.98)"><title>Selected seasonal position (approx.)</title></circle>`;
    return out;
  }

  function renderOuterBorder(rings, cx, cy) {
    return `<circle class="sphere-outer-border" cx="${cx}" cy="${cy}" r="${rings.outerBorder}" fill="var(--sphere-bg, #0a0a14)" stroke="var(--sphere-border, rgba(255,255,255,0.15))" stroke-width="1.5" />`;
  }

  function renderCenterPoint(cx, cy) {
    return `<circle class="sphere-center" cx="${cx}" cy="${cy}" r="4" fill="var(--sphere-center, rgba(255,255,255,0.6))" aria-hidden="true" />`;
  }

  function _hexToRgb(hex) {
    const n = Number(hex) || 0;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  /*
   * B7.61 — DATA-BOUND CLOUD VEIL (SVG fallback).
   *
   * The fallback renderer used to be cloud-blind. It now draws the same
   * data-bound sky the 3D renderer draws, in a flat dignified form: three
   * concentric bands whose opacity is the low/mid/high cover, a grey veil
   * when cover is heavy, and precipitation marks whose kind follows the
   * WMO weather_code (rain streaks / snow motes). The sky comes from the
   * same SofEnvironmentState snapshot as the ENV strip; with no snapshot
   * there is no veil — the honest unset state. Scatter positions are
   * deterministic (golden-angle), never random, so renders are stable.
   */
  function renderCloudVeil(rings, cx, cy, sky) {
    if (!sky?.hasData) return "";
    const { r, g, b } = _hexToRgb(sky.light.cloudColor);
    const colour = `rgba(${r},${g},${b},A)`;
    const parts = [`<g class="sphere-svg-clouds" data-light-mode="${esc(sky.light.mode)}" data-total-cover="${Math.round(sky.totalCover)}">`];
    if (sky.veilOpacity > 0.01) {
      parts.push(`<circle class="sphere-svg-cloud-veil" cx="${cx}" cy="${cy}" r="${rings.patternRing * 1.21}" fill="${colour.replace("A", String(sky.veilOpacity.toFixed(3)))}" />`);
    }
    const bandRadii = [1.1, 1.14, 1.18];
    sky.bands.forEach((band, index) => {
      if (!(band.cover > 0)) return;
      parts.push(`<circle class="sphere-svg-cloud-band sphere-svg-cloud-${band.level}" cx="${cx}" cy="${cy}" r="${(rings.patternRing * bandRadii[index]).toFixed(1)}" fill="none" stroke="${colour.replace("A", String((band.opacity * 0.55).toFixed(3)))}" stroke-width="${(4 + band.opacity * 14).toFixed(1)}" />`);
    });
    const precip = sky.precipitation;
    if (precip && precip.mode !== "none") {
      const count = Math.round(6 + precip.intensity * 22);
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i += 1) {
        const angle = i * golden;
        const radius = rings.patternRing * (1.02 + ((i * 37) % 20) / 100);
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        if (precip.mode === "snow") {
          parts.push(`<circle class="sphere-svg-precip-mote" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.4" fill="rgba(244,248,255,0.75)" />`);
        } else {
          parts.push(`<line class="sphere-svg-precip-streak" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + 1.2).toFixed(1)}" y2="${(y + 4.2).toFixed(1)}" stroke="rgba(141,220,255,0.7)" stroke-width="1" />`);
        }
      }
    }
    parts.push(`</g>`);
    return parts.join("\n");
  }

  // Build the complete SVG string for the sphere.
  function buildSvgString({ model, spiral, layout, visibleLayers, selectedYear, viewMode, moonLabelMode = "contextual", moonLabelDistance = "standard", dayLabelMode = "key", connectionRegistry = [], semanticZoomState = null, environmentSky = undefined } = {}) {
    assertDeps();

    const { w, h, cx, cy, rings } = layout;
    const vl = visibleLayers || {
      pattern: true, passage: true, lunar: true, solar: true,
      markers: true, recurrence: false, spiral: true
    };

    const semanticLayers = semanticZoomState?.visibility || {};
    const effectiveDayLabelMode = semanticZoomState?.dayLabelMode || dayLabelMode;
    const effectiveMoonLabelMode = semanticZoomState?.moonLabelMode || moonLabelMode;
    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="living-time-sphere-svg sphere-mode-${esc(viewMode || "today")}" role="img" aria-label="Living Time Sphere — ${esc(String(selectedYear || model?.year || ""))}">`,
      `<title>Living Time Sphere</title>`,
      `<desc>Interactive sphere showing 13 Moon Pattern structure and astronomical cycles.</desc>`,
      renderOuterBorder(rings, cx, cy),
      vl.pattern  ? renderPatternRing(rings, cx, cy) : "",
      vl.pattern  ? renderMoonSectors(model?.moonSectors || [], rings, cx, cy, { model, viewMode, moonLabelMode: effectiveMoonLabelMode, moonLabelDistance, semanticZoomState, width: w, height: h }) : "",
      vl.pattern && vl.weekGates !== false && semanticLayers.weekGates !== false ? renderWeekDividers(rings, cx, cy) : "",
      vl.exactDays !== false && semanticLayers.exactDays !== false && vl.pattern ? renderDayTicks(model, rings, cx, cy) : "",
      vl.pattern  ? renderDayPoints(model, rings, cx, cy, viewMode, w, effectiveDayLabelMode, semanticZoomState) : "",
      vl.solar    ? renderSolarAxis(rings, cx, cy) : "",
      vl.solar    ? renderSolarLayer(model, rings, cx, cy, semanticZoomState) : "",
      vl.spiral   ? renderSpiralPath(spiral, rings, cx, cy, vl.spiral) : "",
      vl.passage  ? renderPassageArc(model?.passage  || {}, rings, cx, cy, vl.passage) : "",
      vl.lunar    ? renderLunarOrbit(model?.lunarAngle || 0, rings, cx, cy, vl.lunar) : "",
      vl.connections !== false ? renderConnections(model, spiral, connectionRegistry, rings, cx, cy, semanticZoomState) : "",
      vl.markers  ? renderAnnualMarkers(spiral, rings, cx, cy, selectedYear, vl.markers) : "",
      vl.markers  ? renderYearLabels(spiral, rings, cx, cy, selectedYear, vl.markers, viewMode) : "",
      model        ? renderEquinoxGate(model, rings, cx, cy) : "",
      model        ? renderYearGate(model, rings, cx, cy) : "",
      vl.environment !== false ? renderCloudVeil(rings, cx, cy,
        environmentSky !== undefined
          ? environmentSky
          : globalThis.LivingTimeSphereSky?.skyFromSnapshot?.(globalThis.SofEnvironmentState?.getEnvironmentState?.())) : "",
      renderCenterPoint(cx, cy),
      `</svg>`
    ];

    return parts.filter(Boolean).join("\n");
  }

  // Render into a container DOM element.
  function renderInto(container, { model, spiral, layout, visibleLayers, selectedYear, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, semanticZoomState, environmentSky } = {}) {
    assertDeps();
    if (!container) return;
    const svg = buildSvgString({ model, spiral, layout, visibleLayers, selectedYear, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, semanticZoomState, environmentSky });
    const holder = document.createElement("div");
    holder.innerHTML = svg;
    const nextSvg = holder.querySelector("svg");
    if (!nextSvg) return;
    const currentSvg = container.querySelector(":scope > .living-time-sphere-svg");
    if (currentSvg && currentSvg.parentNode === container) {
      currentSvg.replaceWith(nextSvg);
    } else {
      const firstCanvas = container.querySelector(":scope > .living-time-sphere-3d-canvas, :scope > .living-time-sphere-canvas");
      if (firstCanvas && firstCanvas.parentNode === container) {
        container.insertBefore(nextSvg, firstCanvas);
      } else {
        container.prepend(nextSvg);
      }
    }
    container.querySelectorAll(":scope > .living-time-sphere-svg").forEach((node, index) => {
      if (index > 0) node.remove();
    });
    const renderRoot = nextSvg;

    // Wire marker click events.
    renderRoot.querySelectorAll("[data-year]").forEach(el => {
      el.addEventListener("click", () => {
        const y = Number(el.dataset.year);
        container.dispatchEvent(new CustomEvent("sphere:year-select", { detail: { year: y }, bubbles: true }));
      });
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          el.click();
        }
      });
    });

    renderRoot.querySelectorAll("[data-day-of-year]").forEach(el => {
      const selectDay = () => {
        container.dispatchEvent(new CustomEvent("sphere:marker-select", {
          detail: {
            type: "day",
            dayOfPatternYear: Number(el.dataset.dayOfYear),
            moon: Number(el.dataset.moon),
            day: Number(el.dataset.day),
          },
          bubbles: true
        }));
      };
      el.addEventListener("click", selectDay);
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectDay();
        }
      });
    });

    renderRoot.querySelectorAll("[data-moon-sector]").forEach(el => {
      const selectMoon = () => {
        container.dispatchEvent(new CustomEvent("sphere:marker-select", {
          detail: { type: "moon", moon: Number(el.dataset.moonSector), day: 1 },
          bubbles: true
        }));
      };
      el.addEventListener("click", selectMoon);
      el.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectMoon();
        }
      });
    });
  }

  globalThis.LivingTimeSphereRendererSvg = Object.freeze({ buildSvgString, renderInto, renderCloudVeil });
})();
