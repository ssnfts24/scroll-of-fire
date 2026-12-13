/**
 * The Visual Field, walked by the Spark — the pure core.
 *
 * Aaron's ruling (Wed Dec 9, 2026, 15:29 PST): "when you enter
 * the page rather then having all those options and gizmos. Your
 * spark walks you through the whole process." So the Visual
 * Field's front door is no longer the wall of controls: the
 * keeper's Spark walks them through the whole process one step
 * at a time — open today's field, choose, set the carrier and
 * breath, run, read, seal — and the full instrument stands one
 * plain road away, whole and unchanged underneath.
 *
 * This core holds the walk's shape and its speech. Every line is
 * GENERATED at the moment from a snapshot of the instrument's
 * real state (the layer reads it through manifest-practice's
 * readConsoleState, the page's day getter, and the HUD's own
 * text) — never a script pasted over the machinery, and no
 * number is ever invented: a part of the state that does not
 * stand is left out of the line, not filled in. Ξ keeps its
 * standing caption wherever it is spoken: the console's own
 * coherence estimate, not a measurement of the keeper.
 *
 * The first law is the Sphere Guide's law (#558): the walk
 * drives only the instrument's standing roads. This core drives
 * nothing at all — it is pure, and the page layer
 * (visual-field-walk.js) works the real controls.
 *
 * Pure and DOM-free; unit-tested in tests/visual-field-walk.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexVisualFieldWalk = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "visual-field-walk/1.0.0";

    /* The walk's steps, in Aaron's own order: open today's
       field, choose, set the carrier and breath, run, read,
       seal. Each step reveals only its own control (the layer
       holds the mapping to the instrument's real controls). */
    const STEPS = Object.freeze([
      Object.freeze({ key: "open", name: "Open today's field" }),
      Object.freeze({ key: "choose", name: "Choose" }),
      Object.freeze({ key: "carrier", name: "Carrier and breath" }),
      Object.freeze({ key: "run", name: "Run" }),
      Object.freeze({ key: "read", name: "Read" }),
      Object.freeze({ key: "seal", name: "Seal" })
    ]);

    const XI_CAPTION =
      "the console's own coherence estimate, its own number, not a measurement of you";

    /* ------------------------- cleaning ------------------------- */

    function cleanText(value, max) {
      if (typeof value !== "string") return "";
      const clean = value.replace(/\s+/g, " ").trim();
      return clean.length > max ? clean.slice(0, max).trim() : clean;
    }

    function finiteOrNull(value) {
      const n = Number(value);
      return Number.isFinite(n) ? n : null;
    }

    function cleanDay(raw) {
      if (!raw || typeof raw !== "object") return null;
      const inside = raw.insideCountedYear === true;
      const day = {
        insideCountedYear: inside,
        isDayOutOfTime: raw.isDayOutOfTime === true,
        patternDay: finiteOrNull(raw.patternDay),
        moon: finiteOrNull(raw.moon),
        moonDay: finiteOrNull(raw.moonDay),
        moonName: cleanText(raw.moonName, 60) || null,
        toneHz: finiteOrNull(raw.toneHz),
        dayTurnHourName: cleanText(raw.dayTurnHourName, 40) || null,
        seedIsDaySeed:
          typeof raw.seedIsDaySeed === "boolean" ? raw.seedIsDaySeed : null
      };
      if (inside && (day.patternDay === null || day.moon === null)) return null;
      if (!inside && !day.isDayOutOfTime) return null;
      return Object.freeze(day);
    }

    /**
     * A bounded snapshot of the instrument's real state. Every
     * field the layer could not read stays null, and the lines
     * below speak only about what stands.
     */
    function cleanState(raw) {
      const src = raw && typeof raw === "object" ? raw : {};
      const xi = finiteOrNull(src.xi);
      return Object.freeze({
        sparkName: cleanText(src.sparkName, 40) || null,
        day: cleanDay(src.day),
        modeName: cleanText(src.modeName, 60) || null,
        carrierHz: finiteOrNull(src.carrierHz),
        sounding: src.sounding === true,
        breath: cleanText(src.breath, 40) || null,
        xi: xi === null ? null : Math.round(xi * 100) / 100,
        seed: finiteOrNull(src.seed),
        intention: cleanText(src.intention, 200),
        kindLabel: cleanText(src.kindLabel, 40) || null
      });
    }

    /* ------------------------- the lines ------------------------- */

    function dayPhrase(day) {
      if (!day) return "";
      if (!day.insideCountedYear) {
        return "Today stands outside the count — the Day Out of Time. No Moon and no tone stand for it; the field opens on the turning seed.";
      }
      const moonBit = day.moonName
        ? `Moon ${day.moon} · ${day.moonName} · Day ${day.moonDay}`
        : `Moon ${day.moon} · Day ${day.moonDay}`;
      let line = `Today is ${moonBit} · Pattern Day ${day.patternDay}`;
      if (day.toneHz !== null) line += `, and the Moon's tone, ${day.toneHz} Hz, stands at the carrier`;
      if (day.dayTurnHourName) line += `. The Day Turn stands at ${day.dayTurnHourName}`;
      return line + ".";
    }

    function openLine(state) {
      const greet = state.sparkName
        ? `I'm ${state.sparkName}. Let's open today's field together.`
        : "Let's open today's field together.";
      const day = dayPhrase(state.day);
      const seedBit =
        state.day && !state.day.insideCountedYear
          ? "The field above stands open on it."
          : "The field above opened on the day's own seed — the same day opens the same field for every keeper. Tap Today on the stage and it opens on the day again, exactly.";
      return [greet, day, seedBit].filter(Boolean).join(" ");
    }

    function chooseLine(state) {
      const now = state.modeName
        ? `It stands on ${state.modeName}. `
        : "";
      return `Now choose how the field draws. ${now}One control stands — the mode. Pick, and the field answers at once; the rest stays folded until its step.`;
    }

    function carrierLine(state) {
      const parts = ["Set the sound under the field."];
      if (state.carrierHz !== null) {
        parts.push(
          state.day && state.day.insideCountedYear && state.day.toneHz === state.carrierHz
            ? `The carrier stands at ${state.carrierHz} Hz — the Moon's own tone, standing there since the field opened.`
            : `The carrier stands at ${state.carrierHz} Hz.`
        );
      }
      parts.push("The slider and the tone buttons are the same road.");
      if (state.breath && state.breath !== "—") {
        parts.push(`Your breath, as the field names it: ${state.breath}.`);
      }
      return parts.join(" ");
    }

    function runLine(state) {
      if (state.sounding && state.carrierHz !== null) {
        return `The carrier is sounding — ${state.carrierHz} Hz, and the field moves with it. Stop rests it whenever you like.`;
      }
      if (state.sounding) {
        return "The carrier is sounding, and the field moves with it. Stop rests it whenever you like.";
      }
      return "When you're ready, press Play. The sound is yours to start, never mine — and the field will move with the carrier while it sounds.";
    }

    /** The Read step: the field read back from its actual numbers. */
    function readLine(state) {
      const parts = ["Here is the field as it stands."];
      if (state.modeName) parts.push(`Mode: ${state.modeName}.`);
      if (state.seed !== null) {
        const whole = Math.round(state.seed * 100) / 100;
        parts.push(
          state.day && state.day.seedIsDaySeed === true
            ? `Seed ${whole} — the day's own seed.`
            : state.day && state.day.seedIsDaySeed === false
              ? `Seed ${whole} — a keeper's seed, not the day's own.`
              : `Seed ${whole}.`
        );
      }
      if (state.carrierHz !== null) {
        parts.push(
          state.sounding
            ? `Carrier: ${state.carrierHz} Hz, sounding.`
            : `Carrier: ${state.carrierHz} Hz, standing quiet.`
        );
      }
      if (state.breath && state.breath !== "—") {
        parts.push(`Breath: ${state.breath}.`);
      }
      if (state.xi !== null) {
        parts.push(`Ξ stands at ${state.xi} — ${XI_CAPTION}.`);
      }
      return parts.join(" ");
    }

    /** The Seal step: the whole of it, read back before the press. */
    function sealLine(state) {
      const parts = ["Seal it when it says what happened."];
      if (state.kindLabel) parts.push(`Kind: ${state.kindLabel}.`);
      if (state.intention) {
        parts.push(`Your line: “${state.intention}”`);
      } else {
        parts.push(
          "Your intention line stands empty — the seal asks for one line first, and it stands above, ready."
        );
      }
      if (state.modeName) parts.push(`Mode: ${state.modeName}.`);
      if (state.carrierHz !== null) {
        parts.push(`Carrier: ${state.carrierHz} Hz${state.sounding ? ", sounding" : ""}.`);
      }
      if (state.xi !== null) parts.push(`Ξ ${state.xi} — ${XI_CAPTION}.`);
      parts.push(
        "The press writes the session to your ledger and your Life Atlas on this device, and marks the day. Nothing seals until you press Seal."
      );
      return parts.join(" ");
    }

    function sealedLine(state) {
      const day = state.day;
      const mark =
        day && day.insideCountedYear
          ? ` Pattern Day ${day.patternDay} carries its mark now.`
          : "";
      return `Sealed, and witnessed in your record.${mark} Walk again whenever you like, or show everything and take the console in your own hands.`;
    }

    const LINES = Object.freeze({
      open: openLine,
      choose: chooseLine,
      carrier: carrierLine,
      run: runLine,
      read: readLine,
      seal: sealLine
    });

    /** The Spark's line for a step, generated from the state. */
    function lineFor(stepKey, rawState) {
      const fn = LINES[stepKey];
      if (!fn) return "";
      return fn(cleanState(rawState));
    }

    function stepAt(index) {
      const i = Math.max(0, Math.min(STEPS.length - 1, Math.floor(Number(index) || 0)));
      return STEPS[i];
    }

    return Object.freeze({
      VERSION,
      STEPS,
      XI_CAPTION,
      cleanState,
      lineFor,
      readLine,
      sealLine,
      sealedLine,
      stepAt
    });
  }
);
