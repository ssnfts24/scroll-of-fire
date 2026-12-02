/*
 * oracle-fivefold.js, the Fivefold Reading: the Daily Mirror
 * laid out as the five factors of the Living Equation.
 *
 * Aaron, Dec 1, 2026: the Oracle "could use way deeper
 * mechanics." The depth here is not new invention. A reading is
 * laid out the way the Codex itself is built, as Energy,
 * Information, Intention, Memory, and Flow, the five factors of
 * the Living Equation, Reality = (Energy x Information x
 * Intention x Memory x Flow) raised to Consciousness. Each
 * factor is computed from something real that already stands:
 *
 *   Energy, today's tone, and what that tone is for (the
 *     engine's own tone profile).
 *   Information, where today stands: its Moon, its day, its
 *     Pattern Day, and the day's telling, the site's own words
 *     for the day.
 *   Intention, the keeper's own named intention for this
 *     reading. No intention named, the factor says so plainly
 *     and the reading stands open. Nothing is invented for
 *     this seat.
 *   Memory, the keeper's own record, counted honestly:
 *     readings kept before this one, signs standing on this
 *     same Moon and day in other years, readings kept on this
 *     Pattern Day before. An empty record reads as a young
 *     record, never as an invented past.
 *   Flow, the road between the two days: how far around the
 *     364 day ring today stands from the birth day, which way
 *     the road runs, and what the two days share (the engine's
 *     own birth by today comparison).
 *
 * The rule of the house: a factor with no real input says so
 * in plain words. A factor never fills its seat with
 * decoration. Symbolic reflection only, not prediction, the
 * fence the Oracle has always kept.
 *
 * Pure: engine-shaped values and log entries in, five factors
 * out. Testable off the page.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GenesisOracleFivefold = api;
})(typeof window !== "undefined" ? window : null, function () {
  "use strict";

  function int(value) {
    const n = Number(value);
    return Number.isInteger(n) ? n : null;
  }

  function factor(id, name, codex, line, depth) {
    return { id, name, codex, line, depth: depth || "" };
  }

  function energyFactor(todayCore) {
    const tone = int(todayCore && todayCore.tone);
    const profile = (todayCore && todayCore.toneProfile) || {};
    if (tone == null) {
      return factor("energy", "Energy", "Energy",
        "Today stands outside the counted year, so no tone is claimed for it. The day still has its place, outside the count.",
        "");
    }
    const job = profile.function || "the work the day is for";
    return factor("energy", "Energy", "Energy",
      `Today carries Tone ${tone}${profile.name ? `, ${profile.name}` : ""}. In plain words, the day's job is this: ${job.charAt(0).toLowerCase()}${job.slice(1)}`,
      profile.witnessPrompt || "");
  }

  function informationFactor(gate, telling) {
    if (!gate) {
      return factor("information", "Information", "Information",
        "No reading of today stands yet. Run the Daily Mirror and this seat fills with where today stands.", "");
    }
    if (gate.moon == null || gate.dayOf364 == null) {
      return factor("information", "Information", "Information",
        `Today is a day outside the count${gate.civilDate ? ` (${gate.civilDate})` : ""}. It belongs to no Moon and holds no Pattern Day, and the reading says so plainly rather than inventing one.`,
        telling || "");
    }
    return factor("information", "Information", "Information",
      `Today stands in Moon ${gate.moon}${gate.moonName ? `, ${gate.moonName}` : ""}, on Day ${gate.moonDay} of the Moon, Pattern Day ${gate.dayOf364} of 364, in Pattern Year ${gate.patternYear}.`,
      telling || "");
  }

  function intentionFactor(intention) {
    const words = typeof intention === "string" ? intention.trim() : "";
    if (!words) {
      return factor("intention", "Intention", "Intention",
        "No intention is named for this reading yet. The reading stands open. When you keep it, you can name one line of intention and it will be kept with the reading, in your own words.", "");
    }
    return factor("intention", "Intention", "Intention",
      `Your named intention for this reading: "${words}" It is kept with the reading exactly as you wrote it.`, "");
  }

  function memoryFactor({ readings, signs, gate }) {
    const kept = Array.isArray(readings) ? readings.length : 0;
    let sameDaySigns = 0;
    let sameDayReadings = 0;
    if (gate && gate.moon != null && gate.moonDay != null) {
      for (const s of Array.isArray(signs) ? signs : []) {
        if (s && int(s.moon) === gate.moon && int(s.moonDay) === gate.moonDay && int(s.patternYear) !== gate.patternYear) sameDaySigns += 1;
      }
      for (const r of Array.isArray(readings) ? readings : []) {
        if (r && int(r.moon) === gate.moon && int(r.moonDay) === gate.moonDay && int(r.patternYear) !== gate.patternYear) sameDayReadings += 1;
      }
    }
    if (!kept && !sameDaySigns && !sameDayReadings) {
      return factor("memory", "Memory", "Memory",
        "Your record is young. No readings have been kept yet, and nothing stands on this day in your other years. Memory starts with the first reading you keep.", "");
    }
    const parts = [];
    if (kept) parts.push(`you have kept ${kept} reading${kept === 1 ? "" : "s"} so far`);
    if (sameDaySigns) parts.push(`${sameDaySigns} sign${sameDaySigns === 1 ? "" : "s"} stand${sameDaySigns === 1 ? "s" : ""} on this same Moon and day in your other years`);
    if (sameDayReadings) parts.push(`${sameDayReadings} earlier reading${sameDayReadings === 1 ? "" : "s"} stand${sameDayReadings === 1 ? "s" : ""} on this same Moon and day in other years`);
    if (!sameDaySigns && !sameDayReadings && gate && gate.moon != null) {
      parts.push("nothing stands on this Moon and day in your other years yet");
    }
    const line = parts.join("; ");
    return factor("memory", "Memory", "Memory",
      `From your own record: ${line.charAt(0).toUpperCase()}${line.slice(1)}.`, "");
  }

  function flowFactor(birthPos, gate, comparison) {
    const birthDay = int(birthPos && birthPos.dayOfPatternYear);
    const todayDay = gate ? int(gate.dayOf364) : null;
    if (birthDay == null || todayDay == null) {
      return factor("flow", "Flow", "Flow",
        "One of the two days stands outside the counted year, so no road around the ring is measured between them. The reading names the days as they are.", "");
    }
    const ahead = ((todayDay - birthDay) % 364 + 364) % 364;
    const behind = (364 - ahead) % 364;
    let road;
    if (ahead === 0) {
      road = "Today is your birth day itself, the same Pattern Day you were born under. The road comes all the way around and stands where it started.";
    } else if (ahead <= behind) {
      road = `Today stands ${ahead} day${ahead === 1 ? "" : "s"} forward around the ring from your birth day, a little under ${Math.round((ahead / 364) * 100)} percent of the year along the road.`;
    } else {
      road = `Today stands ${behind} day${behind === 1 ? "" : "s"} short of your birth day going forward, which is the same as ${ahead} days along the ring. The year is nearly home to your birth day.`;
    }
    const shared = [];
    if (comparison) {
      if (comparison.birthMoonVsCurrentMoon && String(comparison.birthMoonVsCurrentMoon).includes("→")) {
        const [b, t] = String(comparison.birthMoonVsCurrentMoon).split("→").map((x) => x.trim());
        shared.push(b === t ? `the two days share a Moon, ${b}` : `the Moons run ${b} to ${t}`);
      }
      if (comparison.birthToneVsCurrentTone) {
        const [b, t] = String(comparison.birthToneVsCurrentTone).split("→").map((x) => x.trim());
        if (b && t) shared.push(b === t ? `both days carry Tone ${b}` : `the tones run ${b} to ${t}`);
      }
    }
    return factor("flow", "Flow", "Flow", road, shared.length ? `Side by side: ${shared.join("; ")}.` : "");
  }

  /*
   * compose({ result, readings, signs, intention, telling })
   * result is the engine's own output for the keeper's birth
   * profile; the Daily Mirror inside it carries today.
   */
  function compose({ result, readings, signs, intention, telling }) {
    if (!result || typeof result !== "object") return null;
    const mirror = result.dailyMirror || result.mirrorReading || {};
    const gate = mirror.dailyGate || null;
    /* The engine's today tone profile rides the mirror's own
     * counsel fields (the threefold counsel is built from the
     * tone profile), so the Energy seat can be filled from the
     * mirror alone; where the full today core is available the
     * caller passes it as result.todayCore and it wins. */
    const todayCoreApprox = {
      tone: gate ? gate.tone : null,
      toneProfile: {
        function: (mirror.threefoldCounsel && mirror.threefoldCounsel.signal) || "",
        witnessPrompt: mirror.witnessQuestion || ""
      }
    };
    const todayCore = result.todayCore || todayCoreApprox;
    if (todayCore && todayCore.tone == null && gate) todayCore.tone = gate.tone;
    return {
      version: "fivefold-reading/1.0.0",
      symbolicNotice: "Symbolic reflection only. Not a prediction.",
      factors: [
        energyFactor(todayCore),
        informationFactor(gate, telling),
        intentionFactor(intention),
        memoryFactor({ readings: readings || [], signs: signs || [], gate }),
        flowFactor(result.patternPosition, gate, mirror.mirrorThroughMySeal || result.currentDayTransit)
      ]
    };
  }

  return Object.freeze({ compose });
});
