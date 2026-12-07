(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let lastResult = null;
  // The saved profile whose reading is on screen (set when a reading
  // opens from a profile, and when a form reading runs with a Mirror
  // selection). renderDayMarks speaks about this profile.
  let lastOpenedProfile = null;

  function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value ?? "—";
  }

  function setStatus(message) {
    setText("status", message);
  }

  function safeJson(data) {
    return JSON.stringify(data, null, 2);
  }

  function formatResult(result) {
    return [
      result.quickSeal || `Quick Seal: ${result.patternPosition.moonName || "Outside"} · Day ${result.patternPosition.dayInMoon || "Outside"}`,
      `Tone ${result.coreSignature.tone} (${result.coreSignature.toneProfile?.name || ""})`,
      `Carrier ${result.coreSignature.carrier.hz} Hz`,
      `Name Resonance: ${result.relationships.nameToBirthResonance.classification}`
    ].join("\n");
  }

  function renderList(rootId, rows) {
    const node = document.getElementById(rootId);
    if (!node) return;
    node.innerHTML = "";
    rows.forEach(({ label, value, working }) => {
      const row = document.createElement("div");
      row.className = "kv";
      const key = document.createElement("strong");
      key.textContent = label;
      const val = document.createElement("span");
      val.textContent = value;
      row.append(key, val);
      /* The workings, one tap under the number (the Oracle
         Upgrade, Dec 6, 2026): a row that carries its working
         shows it under a tap, in place: the old Technical
         View's substance at the number itself, with the
         all-workings gathering at the reading's foot. */
      if (working) {
        const det = document.createElement("details");
        det.className = "kv-working";
        const sum = document.createElement("summary");
        sum.textContent = "Working";
        const body = document.createElement("p");
        body.textContent = working;
        det.append(sum, body);
        row.appendChild(det);
      }
      node.appendChild(row);
    });
  }

  function buildSealSvg(result, size = 320) {
    const moon = Number(result.patternPosition.moonNumber || 13);
    const day = Number(result.patternPosition.dayInMoon || 28);
    const tone = Number(result.coreSignature.tone || 13);
    const outside = !result.patternPosition.moonNumber || !result.patternPosition.dayInMoon;
    const sealLabel = outside ? `Outside · T${tone}` : `M${moon} · D${day} · T${tone}`;
    const sealAria = outside
      ? `Seal of Becoming derived from a day outside the counted 364-day year, Tone ${tone}`
      : `Seal of Becoming derived from Moon ${moon}, Day ${day}, Tone ${tone}`;
    const carrier = Number(result.coreSignature.carrier.hz || 432);
    const reduction = Number(result.nameSignature.fullNameReduction || 1);
    const center = size / 2;
    const radius = size * 0.36;
    const spokes = Math.max(6, (moon + tone) % 24 + 6);
    const stroke = 1 + (reduction % 4);

    const points = [];
    for (let i = 0; i < spokes; i += 1) {
      const angle = (Math.PI * 2 * i) / spokes;
      const mod = 0.72 + (((i + day + tone) % 5) * 0.06);
      const r = radius * mod;
      points.push(`${center + Math.cos(angle) * r},${center + Math.sin(angle) * r}`);
    }

    const hue = (carrier + day * 7 + moon * 11) % 360;

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${sealAria}">
  <defs>
    <radialGradient id="g" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="hsl(${hue}, 95%, 75%)" stop-opacity="0.95" />
      <stop offset="100%" stop-color="hsl(${(hue + 90) % 360}, 85%, 45%)" stop-opacity="0.2" />
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="#070a14" />
  <circle cx="${center}" cy="${center}" r="${radius + 8}" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1" />
  <polygon points="${points.join(" ")}" fill="url(#g)" stroke="hsl(${hue}, 95%, 75%)" stroke-width="${stroke}" />
  <circle cx="${center}" cy="${center}" r="${Math.max(8, day)}" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2" />
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#f5f1e8" font-family="Inter, sans-serif" font-size="14">${sealLabel}</text>
</svg>`;
  }

  function renderSeal(result) {
    const host = document.getElementById("sealCanvasWrap");
    if (!host) return;
    host.innerHTML = "";
    const svgMarkup = buildSealSvg(result);
    host.insertAdjacentHTML("beforeend", svgMarkup);
    setText("sealAlt", `Seal of Becoming: Moon ${result.patternPosition.moonNumber || "Outside"}, Day ${result.patternPosition.dayInMoon || "Outside"}, Tone ${result.coreSignature.tone}.`);
  }

  // ── Living Genesis Profile: opening a reading from a saved record ──
  // The birth reading renders from the STORED record — the inputs and
  // the calculated results the keeper saved, under the Oracle version
  // that produced them. Nothing here recalculates the birth signature:
  // a saved reading stands exactly as saved. Only the day-dependent
  // layers (the Daily Mirror and the current-day transit) are computed
  // fresh, because they belong to today by definition.

  const CIVIL_MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function civilDateLong(iso) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!match) return iso || "";
    return `${Number(match[3])} ${CIVIL_MONTHS[Number(match[2]) - 1] || ""} ${match[1]}`;
  }

  function resultFromProfile(profile) {
    if (!profile?.calculated?.patternPosition || !profile?.calculated?.coreSignature) return null;
    const reading = profile.interpretation?.reading || {};
    return {
      calendarVersion: profile.calendarVersion,
      oracleVersion: profile.oracleVersion,
      input: profile.input || {},
      patternPosition: profile.calculated.patternPosition,
      coreSignature: profile.calculated.coreSignature,
      nameSignature: profile.calculated.nameSignature,
      birthTimeLayer: profile.calculated.birthTimeLayer,
      relationships: profile.calculated.relationships || {},
      reading,
      quickSeal: reading.quickSeal || "",
      methods: profile.interpretation?.methods || {}
    };
  }

  function attachFreshMirror(result, profile) {
    try {
      const fresh = globalThis.GenesisOracleEngine.run({
        name: profile.input?.name || "",
        birthDate: profile.input?.birthDate || "",
        birthTime: profile.input?.birthTime || "",
        timeZone: profile.input?.timeZone || "UTC",
        boundaryMode: profile.input?.boundaryMode || "midnight",
        sunsetTime: profile.input?.sunsetTime || "18:00",
        selectedProfile: {
          patternPosition: profile.calculated.patternPosition,
          coreSignature: profile.calculated.coreSignature
        }
      });
      result.dailyMirror = fresh.dailyMirror;
      result.mirrorReading = fresh.mirrorReading;
      result.currentDayTransit = fresh.currentDayTransit;
    } catch {
      /* The saved reading stands on its own; today's mirror can be
       * run from the form whenever the engine is available. */
    }
    return result;
  }

  function fillFormFromProfile(profile) {
    const input = profile.input || {};
    if ($("#inName")) $("#inName").value = input.name || "";
    if ($("#inDate")) $("#inDate").value = input.birthDate || "";
    if ($("#inTime")) $("#inTime").value = input.birthTime || "";
    if ($("#inTZ")) $("#inTZ").value = input.timeZone || "America/Los_Angeles";
    if ($("#inBoundary")) $("#inBoundary").value = input.boundaryMode || "midnight";
    if ($("#inSunset")) $("#inSunset").value = input.sunsetTime || "18:00";
  }

  function openProfileReading(profile, { fromLoad = false } = {}) {
    const result = resultFromProfile(profile);
    if (!result) {
      setStatus("That profile has no Oracle 2.0 reading to open yet — recalculate it first.");
      return false;
    }
    fillFormFromProfile(profile);
    attachFreshMirror(result, profile);
    lastResult = result;
    lastOpenedProfile = profile;
    render(result);
    const name = profile.input?.name || "Unnamed";
    setStatus(fromLoad
      ? `Welcome back. Your Genesis profile (${name}) was saved once and is simply here — this reading opened from the saved record, under ${profile.oracleVersion || "Oracle 2.0"}.`
      : `Reading opened from the saved profile of ${name} — as saved, under ${profile.oracleVersion || "Oracle 2.0"}.`);
    return true;
  }

  function renderMyGenesisPanel() {
    const empty = document.getElementById("myGenesisEmpty");
    const emptyMsg = document.getElementById("myGenesisEmptyMsg");
    const content = document.getElementById("myGenesisContent");
    if (!empty || !content) return;

    const repo = globalThis.OracleProfileRepository;
    const state = repo?.getStatus();
    const mine = repo?.getMyGenesis() || null;

    if (!mine) {
      content.hidden = true;
      empty.hidden = false;
      if (emptyMsg) {
        if (!state || state.status === "loading") {
          emptyMsg.textContent = "Loading your saved profile…";
        } else if (state.status === "error") {
          emptyMsg.textContent = "Saved profiles could not be read on this address. Your profiles are stored per site address and have not been deleted — import a backup below, or retry from the Daily Mirror panel.";
        } else if ((state.profiles?.length || 0) + (state.legacyProfiles?.length || 0) > 0) {
          emptyMsg.textContent = "You have saved profiles below, but none is marked as your Genesis profile yet. Mark yours in Saved Profiles — it will greet you here, and the Daily Mirror will read through it.";
        } else {
          emptyMsg.textContent = "No Genesis profile yet. Read your birth below and choose Save Profile — the first profile you save becomes your Genesis profile, and it will be here when you return.";
        }
      }
      return;
    }

    empty.hidden = true;
    content.hidden = false;

    const result = resultFromProfile(mine);
    const sealHost = document.getElementById("myGenesisSeal");
    if (sealHost && result) {
      sealHost.innerHTML = buildSealSvg(result, 264);
      sealHost.setAttribute("aria-label",
        `Seal of Becoming: Moon ${result.patternPosition.moonNumber || "Outside"}, Day ${result.patternPosition.dayInMoon || "Outside"}, Tone ${result.coreSignature.tone}`);
    }

    const pos = mine.calculated.patternPosition;
    const core = mine.calculated.coreSignature;
    setText("myGenesisName", mine.input?.name || "Unnamed");
    setText("myGenesisLine",
      `Birth Moon ${pos.moonNumber || "Outside"} · ${pos.moonName || "Outside the counted year"} · Birth Day ${pos.dayInMoon || "Outside"} · Tone ${core.tone ?? "—"}${core.toneProfile?.name ? ` (${core.toneProfile.name})` : ""}`);
    setText("myGenesisCivil",
      `Civil birthday: ${civilDateLong(mine.input?.birthDate)} — the calendar date of birth, kept as its own day beside the Pattern birth position.`);
    const savedOn = (mine.createdAt || "").slice(0, 10);
    const currentVersion = globalThis.GenesisOracleVersion?.oracleVersion || "genesis-oracle/2.0.0";
    setText("myGenesisVersion",
      `Saved ${savedOn ? civilDateLong(savedOn) : "—"} · under ${mine.oracleVersion || "Oracle 2.0"} · ${mine.calendarVersion || ""}` +
      (mine.oracleVersion && mine.oracleVersion !== currentVersion
        ? ` A newer Oracle is current now (${currentVersion}); your saved reading stands exactly as saved — recalculate only if you choose, from Saved Profiles.`
        : ""));
  }

  // The two birthdays, kept distinct: the Pattern recurrence (birth
  // Moon and Day returning in the current Pattern year) and the civil
  // birthday (the calendar month/day of birth). Each is marked only
  // when today actually is that day.
  function renderDayMarks() {
    const el = document.getElementById("mirrorDayMarks");
    if (!el) return;
    const repo = globalThis.OracleProfileRepository;
    const profile = lastOpenedProfile || repo?.getSelectedProfile();
    const gate = (lastResult?.mirrorReading || lastResult?.dailyMirror)?.dailyGate;
    const birthPos = profile?.calculated?.patternPosition;
    if (!profile || !gate || !birthPos) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    const marks = [];
    if (gate.moon && birthPos.moonNumber && gate.moon === birthPos.moonNumber && gate.moonDay === birthPos.dayInMoon) {
      marks.push(`Today is your Pattern recurrence — your birth Moon and Day (Moon ${birthPos.moonNumber} · Day ${birthPos.dayInMoon}) return in the current Pattern year.`);
    }
    const birth = /^(\d{4})-(\d{2})-(\d{2})$/.exec(profile.input?.birthDate || "");
    const civil = /^(\d{4})-(\d{2})-(\d{2})/.exec(gate.civilDate || "");
    if (birth && civil && birth[2] === civil[2] && birth[3] === civil[3]) {
      marks.push("Today is your civil birthday — the calendar date of your birth, its own day beside the Pattern recurrence.");
    }
    el.hidden = marks.length === 0;
    el.textContent = marks.join(" ");
  }

  function download(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 250);
  }

  function exportReadingJson() {
    if (!lastResult) { setStatus("Run a reading first — this exports the current reading."); return; }
    if (!confirmPersonalExport()) return;
    download(
      `genesis-reading-${lastResult.input.birthDate}.json`,
      safeJson(lastResult),
      "application/json;charset=utf-8"
    );
    setStatus("Reading JSON exported.");
  }

  function exportReadingText() {
    if (!lastResult) { setStatus("Run a reading first — this exports the current reading."); return; }
    if (!confirmPersonalExport()) return;
    const lines = [
      "GENESIS ORACLE 2.0",
      `Name: ${lastResult.input.name || "Unnamed"}`,
      `Birth: ${lastResult.input.birthDate}${lastResult.input.birthTime ? " " + lastResult.input.birthTime : ""}`,
      `Pattern: Moon ${lastResult.patternPosition.moonNumber || "Outside"} · Day ${lastResult.patternPosition.dayInMoon || "Outside"} · Tone ${lastResult.coreSignature.tone}`,
      `Quick Seal: ${formatResult(lastResult).replace(/\n/g, " | ")}`,
      "",
      "Reflection:",
      `- Foundation: ${lastResult.reading.foundation}`,
      `- Practical Action: ${lastResult.reading.practicalAction}`,
      "",
      "Methods:",
      `- Calendar Version: ${lastResult.calendarVersion}`,
      `- Oracle Version: ${lastResult.oracleVersion}`
    ];
    download(
      `genesis-reading-${lastResult.input.birthDate}.txt`,
      lines.join("\n"),
      "text/plain;charset=utf-8"
    );
    setStatus("Reading text exported.");
  }

  function exportSealSvg() {
    if (!lastResult) { setStatus("Run a reading first — this exports the current reading."); return; }
    const svg = buildSealSvg(lastResult);
    download(`genesis-seal-${lastResult.input.birthDate}.svg`, svg, "image/svg+xml;charset=utf-8");
    setStatus("Seal SVG exported.");
  }

  function exportSealPng() {
    if (!lastResult) { setStatus("Run a reading first — this exports the current reading."); return; }
    const svg = buildSealSvg(lastResult, 800);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(file => {
        if (file) {
          download(`genesis-seal-${lastResult.input.birthDate}.png`, file, "image/png");
          setStatus("Seal PNG exported.");
        }
        URL.revokeObjectURL(url);
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setStatus("Could not render PNG. Export SVG instead.");
    };
    img.src = url;
  }

  function renderProfiles() {
    const body = document.getElementById("savedRows");
    const selectA = document.getElementById("compareA");
    const selectB = document.getElementById("compareB");
    if (!body || !selectA || !selectB) return;

    const repo = globalThis.OracleProfileRepository;
    const profiles = repo ? [...repo.listProfiles(), ...repo.listLegacyProfiles()] : [];

    body.innerHTML = "";
    selectA.innerHTML = "";
    selectB.innerHTML = "";

    if (!profiles.length) {
      const row = document.createElement("tr");
      row.innerHTML = `<td colspan="9">No saved profiles yet.</td>`;
      body.appendChild(row);
      return;
    }

    profiles.forEach(profile => {
      const row = document.createElement("tr");
      const legacy = profile.legacyRecord ? "legacy" : "v2";
      const values = [
        profile.input?.name || "Unnamed",
        profile.input?.birthDate || "",
        profile.calculated?.patternPosition?.moonName || profile.calculated?.moonName || "—",
        profile.calculated?.patternPosition?.dayInMoon || profile.calculated?.day || "—",
        profile.calculated?.coreSignature?.tone || profile.calculated?.tone || "—",
        profile.calendarVersion || "—",
        legacy
      ];
      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = String(value);
        row.appendChild(cell);
      });

      // My Genesis cell: the standing designation, or the door to it.
      const mineCell = document.createElement("td");
      if (profile.legacyRecord) {
        mineCell.textContent = "—";
      } else if (profile.myGenesis === true) {
        const badge = document.createElement("span");
        badge.className = "my-genesis-badge";
        badge.textContent = "★ My Genesis";
        mineCell.appendChild(badge);
      } else {
        const makeMine = document.createElement("button");
        makeMine.type = "button";
        makeMine.className = "btn compact";
        makeMine.dataset.profileAction = "mine";
        makeMine.dataset.profileId = profile.id || "";
        makeMine.textContent = "Make mine";
        mineCell.appendChild(makeMine);
      }
      row.appendChild(mineCell);

      // Actions cell: open the saved reading as saved; recalculate
      // only as a new entry beside the original.
      const actionsCell = document.createElement("td");
      const actionsWrap = document.createElement("div");
      actionsWrap.className = "row-actions";
      if (!profile.legacyRecord) {
        const open = document.createElement("button");
        open.type = "button";
        open.className = "btn compact";
        open.dataset.profileAction = "open";
        open.dataset.profileId = profile.id || "";
        open.textContent = "Open";
        const recalc = document.createElement("button");
        recalc.type = "button";
        recalc.className = "btn compact";
        recalc.dataset.profileAction = "recalc";
        recalc.dataset.profileId = profile.id || "";
        recalc.textContent = "Recalculate";
        actionsWrap.append(open, recalc);
      } else {
        const note = document.createElement("span");
        note.className = "muted";
        note.textContent = "Recalculate below";
        actionsWrap.appendChild(note);
      }
      actionsCell.appendChild(actionsWrap);
      row.appendChild(actionsCell);

      body.appendChild(row);

      // Use stable profile ID as the option value (not array index)
      const label = `${profile.input?.name || "Unnamed"} (${profile.input?.birthDate || ""})`;
      const optionA = document.createElement("option");
      optionA.value = profile.id || "";
      optionA.textContent = label;
      const optionB = optionA.cloneNode(true);
      selectA.appendChild(optionA);
      selectB.appendChild(optionB);
    });
  }

  function normalizeForCompare(profile) {
    if (!profile) return null;
    if (profile.calculated?.patternPosition && profile.calculated?.coreSignature) {
      return {
        patternPosition: profile.calculated.patternPosition,
        coreSignature: profile.calculated.coreSignature,
        nameSignature: profile.calculated.nameSignature
      };
    }
    return null;
  }

  function runCompare() {
    const repo = globalThis.OracleProfileRepository;
    const out = $("#compareResult");
    if (!out) return;
    if (!repo) {
      out.textContent = "Profile repository not available.";
      return;
    }

    const idA = $("#compareA")?.value;
    const idB = $("#compareB")?.value;
    const a = idA ? repo.getProfile(idA) : null;
    const b = idB ? repo.getProfile(idB) : null;

    if (!a || !b) {
      out.textContent = "Select two profiles to compare.";
      return;
    }

    const pa = normalizeForCompare(a);
    const pb = normalizeForCompare(b);
    if (!pa || !pb) {
      out.textContent = "Both profiles must be Oracle 2.0 recalculated profiles before comparison.";
      return;
    }

    const compared = globalThis.GenesisOracleEngine.compareProfiles(pa, pb);
    out.textContent = safeJson(compared);
  }

  function recalcLegacy() {
    const repo = globalThis.OracleProfileRepository;
    const legacySelector = $("#legacyRecalc");
    if (!legacySelector) return;

    const selectedId = legacySelector.value;
    if (!selectedId) {
      setStatus("Select a legacy profile first.");
      return;
    }

    if (!repo) {
      setStatus("Profile repository not available.");
      return;
    }

    try {
      const migrated = repo.migrateLegacyProfile(selectedId);
      renderProfiles();
      refreshLegacySelector();
      updateMirrorSealState(repo.getStatus());
      setStatus("Legacy profile recalculated with Oracle 2.0 and saved as a new versioned entry.");
    } catch (error) {
      setStatus(error.message || "Could not recalculate legacy profile.");
    }
  }

  function render(result) {
    setText("quickSeal", result.quickSeal || formatResult(result));

    renderList("coreSignature", [
      { label: "Moon Key", value: result.coreSignature.moonKey },
      { label: "Day Key", value: result.coreSignature.dayKey },
      { label: "Week Gate", value: result.coreSignature.weekGate },
      {
        label: "Tone",
        value: `${result.coreSignature.tone} · ${result.coreSignature.toneProfile?.name || ""}`,
        working: result.patternPosition?.dayOfPatternYear
          ? `Counted from the Pattern Day: Pattern Day ${result.patternPosition.dayOfPatternYear} gives Tone ${result.coreSignature.tone}, the tone being ((Pattern Day − 1) mod 13) + 1. ${result.methods?.toneResonant?.toneRole || ""}`.trim()
          : result.methods?.toneResonant?.toneRole || ""
      },
      {
        label: "Resonant Sum",
        value: String(result.coreSignature.resonantSum),
        working: result.methods?.toneResonant?.resonantSumRole || ""
      },
      {
        label: "Tone ↔ Resonant Relationship",
        value: `${result.methods?.toneResonant?.relationshipState || "—"} (Δ ${result.methods?.toneResonant?.delta ?? "—"})`,
        working: `Tone ${result.coreSignature.tone} against resonant sum ${result.coreSignature.resonantSum}: they stand Δ ${result.methods?.toneResonant?.delta ?? "—"} apart, which the reading calls ${result.methods?.toneResonant?.relationshipState || "—"}.`
      },
      { label: "Element", value: `${result.coreSignature.element.moonElement} × ${result.coreSignature.element.dayElement} (${result.coreSignature.element.relationship})` },
      {
        label: "Birth-Time Gate",
        value: result.input.timeKnown
          ? `${result.birthTimeLayer.gate} (${result.input.birthTime} ${result.birthTimeLayer.timezone})`
          : "unknown (birth time not provided; time-specific interpretation omitted)"
      },
      {
        label: "Carrier",
        value: `${result.coreSignature.carrier.hz} Hz`,
        working: "Chosen by tone and resonant sum together in the carrier table."
      },
      { label: "Living Law", value: `${result.coreSignature.livingLaw?.index}. ${result.coreSignature.livingLaw?.name}` },
      { label: "Flame Path", value: `${result.coreSignature.flamePath?.index}. ${result.coreSignature.flamePath?.name}` },
      { label: "Primary Archetype", value: result.coreSignature.primaryArchetype },
      { label: "Supporting Archetype", value: result.coreSignature.supportingArchetype },
      { label: "Challenge Archetype", value: result.coreSignature.challengeArchetype },
      { label: "Return Practice", value: result.coreSignature.returnPractice }
    ]);

    renderList("moonDayToneReading", [
      { label: "Foundation", value: result.reading.foundation },
      { label: "Natural Gift", value: result.reading.naturalGift },
      { label: "Tension", value: result.reading.tension },
      { label: "Development Path", value: result.reading.developmentPath },
      { label: "Witness Practice", value: result.reading.witnessPractice },
      { label: "Practical Action", value: result.reading.practicalAction }
    ]);

    renderList("nameSignature", [
      { label: "Latin-Pythagorean", value: `${result.nameSignature.latinPythagorean.sum} → ${result.nameSignature.latinPythagorean.reduction}` },
      { label: "A1–Z26", value: `${result.nameSignature.latinA1Z26.sum} → ${result.nameSignature.latinA1Z26.reduction}` },
      { label: "Hebrew", value: `${result.nameSignature.hebrew.sum} → ${result.nameSignature.hebrew.reduction} (${result.nameSignature.hebrew.mode})` },
      { label: "Covenant Seal", value: String(result.nameSignature.covenantSeal) },
      { label: "Vowel Total", value: String(result.nameSignature.vowelTotal) },
      { label: "Consonant Total", value: String(result.nameSignature.consonantTotal) },
      { label: "Initials Code", value: `${result.nameSignature.initialsCode.value} → ${result.nameSignature.initialsCode.reduction}` },
      { label: "Full-Name Reduction", value: String(result.nameSignature.fullNameReduction) },
      { label: "Dominant Number", value: String(result.nameSignature.dominantNumber || "—") },
      { label: "Missing Numbers", value: result.nameSignature.missingNumberPattern.join(", ") || "None" },
      {
        label: "Name-to-Birth Resonance",
        value: `${result.relationships.nameToBirthResonance.classification} (score ${result.relationships.nameToBirthResonance.score ?? 0}) — ${result.relationships.nameToBirthResonance.reason}`
      },
      {
        label: "Resonance Score Breakdown",
        value: safeJson(result.relationships.nameToBirthResonance.scoreBreakdown || {})
      }
    ]);

    renderList("lawFlame", [
      { label: "Living Law Meaning", value: result.coreSignature.livingLaw.conciseMeaning },
      { label: "Living Law Mature", value: result.coreSignature.livingLaw.matureExpression },
      { label: "Living Law Shadow", value: result.coreSignature.livingLaw.shadowExpression },
      { label: "Living Law Practice", value: result.coreSignature.livingLaw.dailyPractice },
      { label: "Flame Path Meaning", value: result.coreSignature.flamePath.conciseMeaning },
      { label: "Flame Path Mature", value: result.coreSignature.flamePath.matureExpression },
      { label: "Flame Path Shadow", value: result.coreSignature.flamePath.shadowExpression },
      { label: "Flame Path Practice", value: result.coreSignature.flamePath.dailyPractice }
    ]);

    const mirror = result.mirrorReading || result.dailyMirror || {};
    const dailyGate = mirror.dailyGate || {};
    const mirrorRows = [
      {
        label: "1. Daily Gate",
        value: [
          `${dailyGate.civilDate || "—"} → ${dailyGate.effectiveDate || "—"}`,
          `Pattern Year ${dailyGate.patternYear ?? "—"} · Moon ${dailyGate.moon ?? "Outside"} ${dailyGate.moonName || ""} · Day ${dailyGate.moonDay ?? "Outside"} · Day ${dailyGate.dayOf364 ?? "Outside"}/364`,
          `${dailyGate.weekGate || "Week Gate"} · ${dailyGate.dayArchetype || "Day Archetype"} · Tone ${dailyGate.tone ?? "—"}`,
          `${dailyGate.visibleLunarPhase || "Moon phase"} · ${dailyGate.shabbatState || "Ordinary Day"}`,
          `${dailyGate.timeZone || "UTC"} · ${dailyGate.boundaryMode || "midnight"}${dailyGate.manualSunset ? ` · ${dailyGate.manualSunset}` : ""} · ${dailyGate.astronomySource || "approximate-synodic-phase"}`
        ].join(" | ")
      },
      { label: "2. Opening", value: mirror.opening || "—" },
      { label: "3. Pattern", value: mirror.pattern || "—" },
      { label: "4. Tension", value: mirror.tension || "—" },
      { label: "5. Practice", value: mirror.practice || "—" },
      { label: "6. Witness Question", value: mirror.witnessQuestion || "—" },
      { label: "7. Closing Seal", value: mirror.closingSeal || "—" },
      {
        label: "Threefold Counsel (compact)",
        value: `Signal: ${mirror.threefoldCounsel?.signal || "—"} | Crossing: ${mirror.threefoldCounsel?.crossing || "—"} | Command: ${mirror.threefoldCounsel?.command || "—"}`
      }
    ];

    if (mirror.mirrorThroughMySeal) {
      renderMirrorSealContent(mirror.mirrorThroughMySeal);
    }

    renderList("todayTransit", mirrorRows);

    const methodSummary = [
      `${result.methods?.toneResonant?.toneRole || "Tone role unavailable."}`,
      `${result.methods?.toneResonant?.resonantSumRole || "Resonant Sum role unavailable."}`,
      `Relationship: ${result.methods?.toneResonant?.relationshipState || "unknown"} (Δ ${result.methods?.toneResonant?.delta ?? "—"})`,
      `Birth-Time Gate: ${result.input.timeKnown ? result.birthTimeLayer.gate : "unknown"}`
    ].join("\n");
    setText("methodsSummary", methodSummary);
    setText("methodsRaw", safeJson({
      ...result.methods,
      nameToBirthResonanceScore: result.relationships.nameToBirthResonance
    }));
    renderSeal(result);
    renderDayMarks();
    renderFivefold(result);
  }

  /* ── The Fivefold Reading and the kept readings ─────────────
   * The rework (Dec 1, 2026): the mirror laid out as the five
   * factors of the Living Equation, and readings the keeper can
   * keep, so the Spark remembers them and the Sphere remembers
   * them too. The log is GenesisOracleReadings' plain local
   * mirror, the same shape family as the signs log: additions
   * only, no erase road anywhere in it. */

  function readingsLog() {
    return globalThis.GenesisOracleReadings || null;
  }

  function signsMirror() {
    try {
      const parsed = JSON.parse(window.localStorage.getItem("sof.signs.v1") || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function todayTelling(result) {
    try {
      if (!globalThis.DayTelling?.tellForDate) return "";
      const t = globalThis.DayTelling.tellForDate(new Date(), {
        timeZone: result?.input?.timeZone || undefined
      });
      if (!t) return "";
      return t.reading || t.headline || "";
    } catch {
      return "";
    }
  }

  function renderFivefold(result) {
    const host = document.getElementById("fivefoldReading");
    if (!host || !globalThis.GenesisOracleFivefold) return;
    const log = readingsLog();
    const five = globalThis.GenesisOracleFivefold.compose({
      result,
      readings: log ? log.readLog(window.localStorage) : [],
      signs: signsMirror(),
      intention: $("#oracleIntention")?.value || "",
      telling: todayTelling(result)
    });
    if (!five) return;
    renderList("fivefoldReading", five.factors.map(f => ({
      label: f.name,
      value: f.depth ? `${f.line} ${f.depth}` : f.line
    })));
  }

  /* The keeping grows (the Oracle Upgrade, Dec 6, 2026):
     a kept birth reading accrues its returns inside the
     keeping itself: how many times the Pattern has come
     round to its day since the birth, how many of those
     returns have passed since the reading was kept, and
     when the next stands, reckoned fresh at the visit by
     the birthday record, and written nowhere: the keeping
     is additions-only, and a return is counted, never
     stored. */
  function keptReturnLine(entry) {
    const Birthday = globalThis.GenesisOracleBirthday;
    const cal = globalThis.PatternCalendar;
    if (!Birthday || typeof Birthday.countReturns !== "function" || !cal || typeof cal.fromCivilDate !== "function") return null;
    if (!entry || entry.kind !== "birth" || !entry.civilDate || !entry.patternDay) return null;
    const tzName = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    const today = cal.fromCivilDate({ date: new Date(), timeZone: tzName, boundaryMode: "midnight" });
    if (!today || !today.civilDate) return null;
    const life = Birthday.countReturns({
      calendar: cal, birthCivilISO: entry.civilDate, birthPatternDay: entry.patternDay,
      timeZone: tzName, todayISO: today.civilDate
    });
    if (!life) return null;
    let line = `Since the birth, the Pattern has come round to this day ${life.behind} ${life.behind === 1 ? "time" : "times"}`;
    if (entry.at) {
      const keptISO = entry.at.slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(keptISO) && keptISO > entry.civilDate && keptISO <= today.civilDate) {
        const atKeeping = Birthday.countReturns({
          calendar: cal, birthCivilISO: entry.civilDate, birthPatternDay: entry.patternDay,
          timeZone: tzName, todayISO: keptISO
        });
        if (atKeeping) line += `, ${life.behind - atKeeping.behind} of them since this reading was kept`;
      }
    }
    line += life.nextIsToday ? "; the next return stands today." : `; the next return stands on ${life.nextISO}.`;
    return line;
  }

  function renderKeptReadings() {
    const host = document.getElementById("keptReadings");
    const recHost = document.getElementById("keptRecurrences");
    if (!host) return;
    const log = readingsLog();
    const entries = log ? log.readLog(window.localStorage) : [];
    host.textContent = "";
    if (!entries.length) {
      const p = document.createElement("p");
      p.className = "muted";
      p.textContent = "No readings kept yet. When you keep a reading, it stands here, and your Spark and the Sphere remember it too.";
      host.appendChild(p);
      if (recHost) recHost.textContent = "";
      return;
    }
    const list = document.createElement("ul");
    list.className = "kept-readings-list";
    entries.slice().reverse().forEach(entry => {
      const li = document.createElement("li");
      const head = document.createElement("strong");
      head.textContent = entry.headline;
      li.appendChild(head);
      const bits = [];
      if (entry.civilDate) bits.push(entry.kind === "birth" ? `born ${entry.civilDate}` : entry.civilDate);
      if (entry.patternYear != null) bits.push(`Pattern Year ${entry.patternYear}`);
      if (entry.at) bits.push(`kept ${entry.at.slice(0, 10)}`);
      const meta = document.createElement("span");
      meta.className = "muted";
      meta.textContent = ` (${bits.join(" · ")})`;
      li.appendChild(meta);
      if (entry.intention) {
        const intent = document.createElement("div");
        intent.textContent = `Intention: "${entry.intention}"`;
        li.appendChild(intent);
      }
      const returns = keptReturnLine(entry);
      if (returns) {
        const grown = document.createElement("div");
        grown.className = "kept-returns";
        grown.textContent = returns;
        li.appendChild(grown);
      }
      list.appendChild(li);
    });
    host.appendChild(list);
    if (recHost) {
      const summary = log.summarize(entries);
      recHost.textContent = summary.recurrences.length
        ? `Patterns in your kept readings, counted plainly: ${summary.recurrences.map(r => r.text).join(" ")}`
        : "";
    }
  }

  function keepReading(kind) {
    const log = readingsLog();
    if (!log) { setStatus("The readings log could not be reached, so nothing was kept."); return; }
    if (!lastResult) { setStatus("Run a reading first. Keeping holds the reading that stands on the page."); return; }
    const entry = log.buildEntry({
      result: lastResult,
      kind,
      intention: $("#oracleIntention")?.value || "",
      now: new Date()
    });
    if (!entry) { setStatus("That reading could not be kept. Nothing was written."); return; }
    const kept = log.appendReading(window.localStorage, entry);
    if (!kept) { setStatus("The readings log could not be written, so nothing was kept."); return; }
    setStatus("Kept. Your Spark remembers this reading, and the Sphere will show it on its day.");
    renderKeptReadings();
    renderFivefold(lastResult);
  }

  function runReadingFromForm() {
    const selectedProfile = getSelectedMirrorProfile();
    const input = {
      name: $("#inName")?.value.trim() || "",
      birthDate: $("#inDate")?.value || "",
      birthTime: $("#inTime")?.value || "",
      timeZone: $("#inTZ")?.value.trim() || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      boundaryMode: $("#inBoundary")?.value || "midnight",
      sunsetTime: $("#inSunset")?.value || "18:00",
      selectedProfile
    };

    if (!input.birthDate) {
      setStatus("Birth date is required.");
      return null;
    }

    const result = globalThis.GenesisOracleEngine.run(input);
    lastResult = result;
    lastOpenedProfile = globalThis.OracleProfileRepository?.getSelectedProfile() || null;
    render(result);
    setStatus("Reading complete.");
    return result;
  }

  /* The Reading Modes died in the Oracle Upgrade (Aaron,
     Dec 6, 2026, 19:40 PST: the panel "needs to be rethought
     or gone away. It's getting in the way on mobile"). There
     are no modes: the reading stands as one unfolding column
     seal and heart first, then the strands; the workings
     stand one tap under each number and gathered at the
     reading's foot, the Daily Mirror is a return, and the
     Development Path is the keeping growing. Kept state or
     links that named a mode resolve to the one reading:
     nothing here hides a panel by mode any more. */

  function copyReading() {
    if (!lastResult) return;
    if (!confirmPersonalExport()) return;
    const text = [
      formatResult(lastResult),
      `Foundation: ${lastResult.reading.foundation}`,
      `Practical Action: ${lastResult.reading.practicalAction}`
    ].join("\n");
    const copy = globalThis.RemnantShare?.copyFullScroll
      ? globalThis.RemnantShare.copyFullScroll(text, copyShareLink({ silent: true }), [])
      : navigator.clipboard?.writeText(text);
    Promise.resolve(copy)
      .then(() => setStatus("Reading copied."))
      .catch(() => setStatus(text));
  }

  function copyShareLink({ silent = false } = {}) {
    const link = globalThis.RemnantShareUrl?.buildOracleShareLink
      ? globalThis.RemnantShareUrl.buildOracleShareLink({
        baseUrl: location.pathname,
        timeZone: $("#inTZ")?.value || "",
        boundaryMode: $("#inBoundary")?.value || "",
        sunsetTime: $("#inSunset")?.value || "",
        view: "quick",
        oracleVersion: globalThis.GenesisOracleVersion?.oracleVersion || "genesis-oracle/2.0.0",
        source: "oracle-quick-seal"
      })
      : `${location.origin}${location.pathname}`;
    if (silent) return link;
    const copy = globalThis.RemnantShare?.copyPermanentLink
      ? globalThis.RemnantShare.copyPermanentLink(link)
      : navigator.clipboard?.writeText(link);
    Promise.resolve(copy).then(() => setStatus("Share link copied.")).catch(() => setStatus(link));
    return link;
  }

  function initFromQuery() {
    const qs = new URLSearchParams(location.search);
    if (qs.get("tz") && $("#inTZ")) $("#inTZ").value = qs.get("tz");
    if (qs.get("boundary") && $("#inBoundary")) $("#inBoundary").value = qs.get("boundary");
    if (qs.get("sunset") && $("#inSunset")) $("#inSunset").value = qs.get("sunset");
  }

  function confirmPersonalExport() {
    const hasPersonalData = Boolean($("#inName")?.value || $("#inDate")?.value || $("#inTime")?.value);
    if (!hasPersonalData) return true;
    return window.confirm("Privacy warning: this export may include personal Oracle input (name or birth details). Continue?");
  }

  function bindEvents() {
    $("#keepMirrorReading")?.addEventListener("click", () => keepReading("mirror"));
    $("#keepBirthReading")?.addEventListener("click", () => keepReading("birth"));
    $("#oracleIntention")?.addEventListener("input", () => {
      if (lastResult) renderFivefold(lastResult);
    });
    $("#oracleForm")?.addEventListener("submit", event => {
      event.preventDefault();
      try {
        runReadingFromForm();
      } catch (error) {
        setStatus(error.message || "Could not complete reading.");
      }
    });

    $("#saveProfile")?.addEventListener("click", () => {
      try {
        const result = lastResult || runReadingFromForm();
        if (!result) return;
        const repo = globalThis.OracleProfileRepository;
        if (!repo) {
          setStatus("Profile repository not available.");
          return;
        }
        const saved = repo.saveProfile(result);
        renderProfiles();
        refreshLegacySelector();
        updateMirrorSealState(repo.getStatus());
        renderMyGenesisPanel();
        setStatus(saved?.myGenesis === true
          ? "Profile saved locally — and set as your Genesis profile. It will be here when you return."
          : "Profile saved locally.");
      } catch (error) {
        setStatus(error.message || "Could not save profile.");
      }
    });

    // Saved-profile row actions (delegated): open a reading as saved,
    // designate My Genesis, or recalculate as a new entry.
    document.getElementById("savedRows")?.addEventListener("click", event => {
      const btn = event.target.closest?.("[data-profile-action]");
      if (!btn) return;
      const repo = globalThis.OracleProfileRepository;
      if (!repo) { setStatus("Profile repository not available."); return; }
      const profile = repo.getProfile(btn.dataset.profileId || "");
      if (!profile) { setStatus("That profile could not be found."); return; }
      try {
        if (btn.dataset.profileAction === "open") {
          openProfileReading(profile);
        } else if (btn.dataset.profileAction === "mine") {
          repo.setMyGenesis(profile.id);
          renderProfiles();
          updateMirrorSealState(repo.getStatus());
          renderMyGenesisPanel();
          setStatus(`${profile.input?.name || "That profile"} is now your Genesis profile — this page opens on it, and the Daily Mirror reads through it.`);
        } else if (btn.dataset.profileAction === "recalc") {
          const fresh = repo.recalculateProfile(profile.id);
          renderProfiles();
          refreshLegacySelector();
          updateMirrorSealState(repo.getStatus());
          renderMyGenesisPanel();
          setStatus(`Recalculated under ${fresh.oracleVersion || "the current Oracle"} and saved as a new entry — the original reading of ${profile.input?.name || "that profile"} stands exactly as saved.`);
        }
      } catch (error) {
        setStatus(error.message || "That action could not be completed.");
      }
    });

    // Your Genesis Profile panel actions
    document.getElementById("openMyGenesis")?.addEventListener("click", () => {
      const repo = globalThis.OracleProfileRepository;
      const mine = repo?.getMyGenesis();
      if (mine) openProfileReading(mine);
    });
    document.getElementById("myGenesisMirrorBtn")?.addEventListener("click", () => {
      document.getElementById("dailyMirrorPanel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.getElementById("myGenesisManageBtn")?.addEventListener("click", () => {
      document.getElementById("savedRows")?.closest(".panel")?.scrollIntoView({ behavior: "smooth" });
    });

    $("#copyReading")?.addEventListener("click", copyReading);
    $("#shareLink")?.addEventListener("click", copyShareLink);
    $("#printReading")?.addEventListener("click", () => window.print());
    $("#exportJson")?.addEventListener("click", exportReadingJson);
    $("#exportText")?.addEventListener("click", exportReadingText);
    $("#exportSealSvg")?.addEventListener("click", exportSealSvg);
    $("#exportSealPng")?.addEventListener("click", exportSealPng);

    $("#clearSaved")?.addEventListener("click", () => {
      const repo = globalThis.OracleProfileRepository;
      if (repo && typeof localStorage !== "undefined") {
        localStorage.removeItem(repo.STORAGE_KEY_V2);
      }
      repo?.initialize().then(() => {
        renderProfiles();
        refreshLegacySelector();
      });
      setStatus("Saved Oracle 2.0 profiles cleared.");
    });

    $("#runCompare")?.addEventListener("click", runCompare);
    $("#runLegacyRecalc")?.addEventListener("click", recalcLegacy);

    // Profile picker dialog triggers
    function handleOpenPicker() { openProfilePicker(); }
    document.getElementById("profilePickerTrigger")?.addEventListener("click", handleOpenPicker);
    document.getElementById("profilePickerTrigger2")?.addEventListener("click", handleOpenPicker);
    document.getElementById("profilePickerClose")?.addEventListener("click", closeProfilePicker);
    document.getElementById("profilePickerDialog")?.addEventListener("click", e => {
      // Close on backdrop click
      if (e.target === e.currentTarget) closeProfilePicker();
    });
    document.getElementById("profilePickerDialog")?.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.preventDefault(); closeProfilePicker(); }
    });

    // Profile picker search
    document.getElementById("profilePickerSearch")?.addEventListener("input", e => {
      const repo = globalThis.OracleProfileRepository;
      const state = repo?.getStatus();
      _populateProfilePickerList(state?.profiles || [], state?.legacyProfiles || [], e.target.value);
    });

    // Profile picker manage / import
    document.getElementById("profilePickerManage")?.addEventListener("click", () => {
      closeProfilePicker();
      document.getElementById("savedRows")?.closest(".panel")?.scrollIntoView({ behavior: "smooth" });
    });
    document.getElementById("profilePickerImport")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file) return;
      file.text().then(raw => {
        try {
          const repo = globalThis.OracleProfileRepository;
          if (!repo) { setStatus("Profile repository not available."); return; }
          const result = repo.importProfiles(raw);
          renderProfiles();
          refreshLegacySelector();
          setStatus(`Imported ${result.imported} profile(s).`);
          updateMirrorSealState(repo.getStatus());
          // Repopulate picker list
          const state = repo.getStatus();
          _populateProfilePickerList(state.profiles, state.legacyProfiles, "");
        } catch (error) {
          setStatus(error.message || "Import failed.");
        }
      });
      event.target.value = "";
    });

    // Mirror retry
    document.getElementById("mirrorRetry")?.addEventListener("click", () => {
      globalThis.OracleProfileRepository?.initialize().then(state => {
        updateMirrorSealState(globalThis.OracleProfileRepository.getStatus());
      });
    });

    // Mirror import trigger (in empty state)
    document.getElementById("mirrorImportTrigger")?.addEventListener("click", () => {
      document.getElementById("profilePickerImport")?.click();
    });

    $("#importJson")?.addEventListener("change", event => {
      const file = event.target.files?.[0];
      if (!file) return;
      file.text().then(raw => {
        try {
          const repo = globalThis.OracleProfileRepository;
          if (!repo) { setStatus("Profile repository not available."); return; }
          const result = repo.importProfiles(raw);
          renderProfiles();
          refreshLegacySelector();
          updateMirrorSealState(repo.getStatus());
          setStatus(`Imported ${result.imported} profile(s).`);
        } catch (error) {
          setStatus(error.message || "Import failed.");
        }
      });
    });
  }

  function refreshLegacySelector() {
    const select = $("#legacyRecalc");
    if (!select) return;
    const repo = globalThis.OracleProfileRepository;
    const legacyProfiles = repo ? repo.listLegacyProfiles() : [];
    select.innerHTML = "";
    legacyProfiles.forEach(profile => {
      const option = document.createElement("option");
      option.value = profile.id || "";
      option.textContent = `${profile.input?.name || "Unnamed"} (${profile.input?.birthDate || ""})`;
      select.appendChild(option);
    });
  }

  function getSelectedMirrorProfile() {
    const repo = globalThis.OracleProfileRepository;
    if (!repo) return null;
    const profile = repo.getSelectedProfile();
    if (!profile) return null;
    if (!profile.calculated?.patternPosition || !profile.calculated?.coreSignature) return null;
    return {
      patternPosition: profile.calculated.patternPosition,
      coreSignature: profile.calculated.coreSignature
    };
  }

  // ── Origin isolation notice ──────────────────────────────────────────────────

  function checkOriginIsolation() {
    const notice = document.getElementById("mirrorOriginNotice");
    if (!notice) return;
    const hostname = location.hostname;
    const isProduction = hostname === "codexofreality.org" || hostname === "www.codexofreality.org";
    notice.hidden = isProduction;
  }

  // ── Profile picker (custom dialog replaces native <select>) ─────────────────

  function _buildProfilePickerItem(profile) {
    const li = document.createElement("li");
    li.setAttribute("role", "option");
    li.setAttribute("data-profile-id", profile.id);
    li.className = "profile-picker-item";
    if (profile.legacyRecord) li.classList.add("profile-picker-item--legacy");

    const repo = globalThis.OracleProfileRepository;
    const selectedId = repo?.getStatus().selectedProfileId;
    if (profile.id === selectedId) {
      li.setAttribute("aria-selected", "true");
      li.classList.add("profile-picker-item--selected");
    } else {
      li.setAttribute("aria-selected", "false");
    }

    const name = profile.input?.name || "Unnamed";
    const birthDate = profile.input?.birthDate || "";
    const moon = profile.calculated?.patternPosition?.moonName || "—";
    const day = profile.calculated?.patternPosition?.dayInMoon || "—";
    const oracleVer = profile.legacyRecord ? "Legacy" : "Oracle 2.0";

    // Build all child elements with textContent — never interpolate user data into innerHTML
    const nameSpan = document.createElement("span");
    nameSpan.className = "picker-item-name";
    nameSpan.textContent = name;

    const metaSpan = document.createElement("span");
    metaSpan.className = "picker-item-meta";
    metaSpan.textContent = `${birthDate} · ${moon} · Day ${day}`;

    const verSpan = document.createElement("span");
    verSpan.className = "picker-item-version";
    verSpan.textContent = oracleVer;
    if (profile.legacyRecord) {
      const badge = document.createElement("span");
      badge.className = "picker-legacy-badge";
      badge.setAttribute("aria-label", "Legacy profile");
      badge.textContent = "Legacy";
      verSpan.append(" ", badge);
    }

    li.append(nameSpan, metaSpan, verSpan);

    li.addEventListener("click", () => {
      if (profile.legacyRecord) {
        // Legacy profiles can't be used for Mirror Through My Seal without recalculating
        setStatus("Recalculate this legacy profile with Oracle 2.0 to use Mirror Through My Seal.");
        return;
      }
      repo?.selectProfile(profile.id);
      closeProfilePicker();
      if (lastResult) {
        try {
          const rerun = runReadingFromForm();
          if (rerun) lastResult = rerun;
        } catch (error) {
          setStatus(error.message || "Could not refresh Mirror Through My Seal.");
        }
      }
    });

    return li;
  }

  function _populateProfilePickerList(profiles, legacyProfiles, searchQuery) {
    const list = document.getElementById("profilePickerList");
    if (!list) return;
    list.innerHTML = "";

    const query = (searchQuery || "").toLowerCase().trim();
    const allProfiles = [...profiles, ...legacyProfiles];
    const filtered = query
      ? allProfiles.filter(p => {
          const name = (p.input?.name || "").toLowerCase();
          const date = (p.input?.birthDate || "").toLowerCase();
          return name.includes(query) || date.includes(query);
        })
      : allProfiles;

    if (!filtered.length) {
      const li = document.createElement("li");
      li.className = "profile-picker-empty";
      li.textContent = query ? "No profiles match your search." : "No saved profiles found.";
      list.appendChild(li);
      return;
    }

    filtered.forEach(profile => list.appendChild(_buildProfilePickerItem(profile)));

    // Show search input when there are several profiles
    const searchWrap = document.getElementById("profilePickerSearchWrap");
    if (searchWrap) searchWrap.hidden = allProfiles.length < 4;
  }

  let _pickerReturnFocus = null;

  function openProfilePicker() {
    const dialog = document.getElementById("profilePickerDialog");
    if (!dialog) return;

    _pickerReturnFocus = document.activeElement;

    const repo = globalThis.OracleProfileRepository;
    const state = repo?.getStatus();
    const profiles = state?.profiles || [];
    const legacyProfiles = state?.legacyProfiles || [];
    _populateProfilePickerList(profiles, legacyProfiles, "");

    const trigger1 = document.getElementById("profilePickerTrigger");
    const trigger2 = document.getElementById("profilePickerTrigger2");
    trigger1?.setAttribute("aria-expanded", "true");

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }

    // Move focus into dialog
    const closeBtn = document.getElementById("profilePickerClose");
    closeBtn?.focus();
  }

  function closeProfilePicker() {
    const dialog = document.getElementById("profilePickerDialog");
    if (!dialog) return;

    const trigger1 = document.getElementById("profilePickerTrigger");
    trigger1?.setAttribute("aria-expanded", "false");

    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
    }

    // Return focus to trigger
    if (_pickerReturnFocus && typeof _pickerReturnFocus.focus === "function") {
      _pickerReturnFocus.focus();
    }
    _pickerReturnFocus = null;
  }

  // ── Mirror Through My Seal state management ──────────────────────────────────

  function updateMirrorSealState(repoState) {
    const trigger = document.getElementById("profilePickerTrigger");
    const triggerLabel = document.getElementById("profilePickerLabel");
    const sealContent = document.getElementById("mirrorSealContent");
    const sealEmpty = document.getElementById("mirrorSealEmpty");
    const emptyMsg = document.getElementById("mirrorSealEmptyMsg");
    const mirrorRetry = document.getElementById("mirrorRetry");

    if (!repoState) return;

    const { status, selectedProfileId, legacyProfiles } = repoState;
    const hasLegacyOnly = repoState.profiles.length === 0 && legacyProfiles.length > 0;

    // Update trigger label
    if (triggerLabel) {
      if (status === "loading") {
        triggerLabel.textContent = "Loading saved profiles…";
      } else if (status === "error") {
        triggerLabel.textContent = "Could not load profiles";
      } else if (!selectedProfileId) {
        if (status === "empty") {
          triggerLabel.textContent = "No Oracle profiles saved on this address";
        } else if (hasLegacyOnly) {
          triggerLabel.textContent = "Legacy profiles found — recalculate to use Mirror";
        } else {
          triggerLabel.textContent = "Choose a saved Oracle profile";
        }
      } else {
        const profile = globalThis.OracleProfileRepository?.getProfile(selectedProfileId);
        if (profile) {
          const moon = profile.calculated?.patternPosition?.moonName || "—";
          const day = profile.calculated?.patternPosition?.dayInMoon || "—";
          triggerLabel.textContent = `${profile.input?.name || "Unnamed"} · ${moon} · Day ${day}`;
        } else {
          triggerLabel.textContent = "Profile selected";
        }
      }
    }

    // Enable/disable trigger based on state
    if (trigger) {
      trigger.disabled = status === "loading";
    }

    // Show/hide personalized content
    const hasSelection = Boolean(selectedProfileId);
    if (sealContent) sealContent.hidden = !hasSelection;
    if (sealEmpty) sealEmpty.hidden = hasSelection;

    // Update empty state message
    if (emptyMsg && !hasSelection) {
      if (status === "loading") {
        emptyMsg.textContent = "Loading saved Oracle profiles…";
      } else if (status === "error") {
        emptyMsg.textContent = "Saved profiles could not be read. Retry or import a profile backup.";
      } else if (status === "empty") {
        emptyMsg.textContent = "No Oracle profiles are saved on this site address.";
      } else if (hasLegacyOnly) {
        emptyMsg.textContent = "Legacy profiles were found. Recalculate one with Oracle 2.0 to use Mirror Through My Seal.";
      } else {
        emptyMsg.textContent = "Choose a saved Oracle profile to compare your Genesis signature with today's Pattern.";
      }
    }

    if (mirrorRetry) mirrorRetry.hidden = status !== "error";
  }

  function renderMirrorSealContent(mirrorThroughMySeal) {
    const grid = document.getElementById("mirrorSealGrid");
    const notice = document.getElementById("mirrorSymbolicNotice");
    if (!grid || !mirrorThroughMySeal) return;

    renderList("mirrorSealGrid", [
      { label: "Birth Moon × Current Moon", value: mirrorThroughMySeal.birthMoonVsCurrentMoon || "—" },
      { label: "Support", value: mirrorThroughMySeal.support || "—" },
      { label: "Friction", value: mirrorThroughMySeal.friction || "—" },
      { label: "Present Emphasis", value: mirrorThroughMySeal.presentEmphasis || "—" },
      { label: "Witness Question", value: mirrorThroughMySeal.witnessQuestion || "—" },
      { label: "Grounded Action", value: mirrorThroughMySeal.groundedAction || "—" }
    ]);

    if (notice) {
      notice.textContent = mirrorThroughMySeal.symbolicNotice || "Symbolic reflection, not prediction.";
    }
  }

  function init() {
    bindEvents();
    renderKeptReadings();
    checkOriginIsolation();

    const repo = globalThis.OracleProfileRepository;
    if (repo) {
      // Show loading state immediately before async init
      updateMirrorSealState({ status: "loading", profiles: [], legacyProfiles: [], selectedProfileId: null });
      renderMyGenesisPanel();

      repo.subscribe(state => {
        updateMirrorSealState(state);
        renderProfiles();
        refreshLegacySelector();
        renderMyGenesisPanel();
      });

      repo.initialize().then(() => {
        // The permanent profile, simply here: if the keeper has a
        // Genesis profile, its reading opens from the saved record —
        // no form to fill, no Oracle to re-run.
        const mine = repo.getMyGenesis();
        if (mine && !lastResult) openProfileReading(mine, { fromLoad: true });
      }).catch(() => {
        updateMirrorSealState(repo.getStatus());
      });
    } else {
      // Fallback: use legacy storage directly
      renderProfiles();
      refreshLegacySelector();
      updateMirrorSealState({ status: "ready", profiles: [], legacyProfiles: [], selectedProfileId: null });
      renderMyGenesisPanel();
    }

    initFromQuery();

    globalThis.GenesisOracle = {
      run: input => globalThis.GenesisOracleEngine.run(input),
      readProfiles: () => repo ? repo.listProfiles() : [],
      compare: (a, b) => globalThis.GenesisOracleEngine.compareProfiles(a, b),
      versions: {
        calendar: globalThis.GenesisOracleVersion?.calendarVersion,
        oracle: globalThis.GenesisOracleVersion?.oracleVersion
      }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
