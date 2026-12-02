"use strict";

/*
 * spark-observations.js — the Spark reading the keeper's own
 * local record back to them: their signs, their patterns, what
 * they carry, their crew, and the Spark's own making.
 *
 * Aaron, Nov 30, 2026 (the massive update, Stages 4–5): the
 * Spark watches for signs and surfaces recurrences as
 * observations with counts and dates — never verdicts; it
 * minds what the keeper carries; it stands with the crew; and
 * it knows what made it — seed-born, its kind, where and on
 * what day it was met, how it grows, and why no reset can
 * unmake it (the founding account + the Whole Record law).
 *
 * A pure core, like spark-answers and spark-wayfinding: no
 * DOM, no storage, no network. The intro gathers the lens —
 * signs from the device's sign mirror (the same read road
 * the Sphere's sign markers take), carried things and the
 * crew digested from the keeper's Whole Record by that
 * record's own module, the Spark's self from its seed and
 * stage — and this core answers only what the lens holds.
 * Nothing here writes, merges, or carries anything anywhere:
 * the Update Gate stands untouched.
 *
 * It claims only its own territories — signs, patterns,
 * carrying, the crew, the Spark itself, and whether today
 * stands witnessed. Everything else returns null, and the
 * record core answers as it always has.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SparkObservations = api;
})(typeof window !== "undefined" ? window : null, function () {
  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[^a-z0-9' ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function has(text, word) {
    return new RegExp("(^| )" + word + "( |$)").test(text);
  }
  function hasAny(text, words) {
    return words.some((w) => has(text, w));
  }

  function coordinate(sign) {
    if (!sign) return "";
    const moonName = sign.moonName ? ` (${sign.moonName})` : "";
    if (sign.intercalary) return `the Day Out of Time — Pattern Day ${sign.patternDay}`;
    return `Moon ${sign.moon}${moonName}, Day ${sign.moonDay} — Pattern Day ${sign.patternDay}`;
  }

  function signKey(sign) {
    return normalize(sign && sign.words);
  }

  /* ---- signs (Stage 4.3) ---- */

  function answerSigns(lens) {
    const signs = Array.isArray(lens.signs) ? lens.signs : [];
    if (!signs.length) {
      return {
        kind: "signs",
        text:
          "No signs stand in the record I can read on this device. Signs are kept with your days: " +
          "speak or type one to me through the calendar, and it will stand on its day on the Sphere, " +
          "where I can read it back to you.",
        href: "living-time-sphere.html",
        label: "Take me to the Sphere"
      };
    }
    const lines = signs.map((s) => `“${s.words}” — ${coordinate(s)}`);
    const counts = new Map();
    for (const s of signs) counts.set(signKey(s), (counts.get(signKey(s)) || 0) + 1);
    const repeated = [...counts.entries()].filter(([, n]) => n >= 2);
    let text = `Your signs, as they stand in your record: ${lines.join("; ")}.`;
    if (repeated.length) {
      const [words, n] = repeated[0];
      text += ` “${words}” stands ${n} times. That is an observation, not a verdict — the count is yours to weigh.`;
    }
    return { kind: "signs", text, href: "living-time-sphere.html", label: "Take me to the Sphere" };
  }

  /* ---- kept Oracle readings (Dec 1, 2026 rework) ----
   * The Spark remembers the Oracle: the keeper's kept
   * readings stand in the readings log, and the Spark reads
   * them back the way it reads signs back, from the record,
   * never invented. Recurrences ride along as counted
   * observations, the same law as signs. */

  function answerReadings(lens) {
    const readings = Array.isArray(lens.readings) ? lens.readings : [];
    if (!readings.length) {
      return {
        kind: "readings",
        text:
          "No Oracle readings stand in the record I can read on this device. Readings are kept from the Genesis Oracle page: " +
          "run a reading, name an intention if you want one kept with it, and tap Keep this reading. Then it stands here, " +
          "and on its day on the Sphere, where I can read it back to you.",
        href: "genesis-oracle.html",
        label: "Take me to the Oracle"
      };
    }
    const lines = readings.map((r) => {
      const day = r.intercalary
        ? "a day outside the count"
        : `Moon ${r.moon}${r.moonName ? ` (${r.moonName})` : ""}, Day ${r.moonDay}, Pattern Day ${r.patternDay}`;
      return `${r.headline} (${day}${r.patternYear != null ? `, Pattern Year ${r.patternYear}` : ""})`;
    });
    let text = `Your kept Oracle readings, as they stand in your record: ${lines.join("; ")}.`;
    const toneCounts = new Map();
    for (const r of readings) {
      if (r.kind === "mirror" && typeof r.toneToday === "number") {
        toneCounts.set(r.toneToday, (toneCounts.get(r.toneToday) || 0) + 1);
      }
    }
    const repeatedTone = [...toneCounts.entries()].find(([, n]) => n >= 2);
    if (repeatedTone) {
      text += ` Tone ${repeatedTone[0]} has stood in ${repeatedTone[1]} of them. That is an observation, not a verdict. The count is yours to weigh.`;
    }
    return { kind: "readings", text, href: "genesis-oracle.html", label: "Take me to the Oracle" };
  }

  /* ---- patterns (Stage 4.7): observations, never verdicts ---- */

  function answerPatterns(lens) {
    const signs = Array.isArray(lens.signs) ? lens.signs : [];
    const sealed = Array.isArray(lens.sealedDays) ? lens.sealedDays : [];
    const parts = [];
    const counts = new Map();
    for (const s of signs) {
      const key = signKey(s);
      if (!counts.has(key)) counts.set(key, []);
      counts.get(key).push(s);
    }
    const repeated = [...counts.entries()].filter(([, list]) => list.length >= 2);
    if (repeated.length) {
      const [words, list] = repeated[0];
      parts.push(
        `the sign “${words}” stands on ${list.length} days: ${list.map((s) => `Pattern Day ${s.patternDay}`).join(", ")}`
      );
    } else if (signs.length) {
      parts.push(`your ${signs.length} recorded sign${signs.length === 1 ? "" : "s"} stand${signs.length === 1 ? "s" : ""} once each so far`);
    }
    if (sealed.length) {
      const moons = new Set(sealed.map((pd) => Math.floor((pd - 1) / 28) + 1));
      parts.push(
        `you have witnessed ${sealed.length} day${sealed.length === 1 ? "" : "s"} across ${moons.size} Moon${moons.size === 1 ? "" : "s"}`
      );
    }
    if (!parts.length) {
      return {
        kind: "patterns",
        text:
          "Nothing repeats yet in the record I can read — no signs stand, and no days stand witnessed. " +
          "Patterns are only ever read from your own record, and only as observations."
      };
    }
    return {
      kind: "patterns",
      text: `What I can observe in your own record: ${parts.join("; ")}. An observation, not a verdict — the counts are real, and what they mean is yours to weigh.`
    };
  }

  /* ---- what the keeper carries (Stage 4.4) ---- */

  function answerCarry(question, lens) {
    const carries = lens.carries || null;
    if (!carries || !carries.lines || !carries.lines.length) {
      return {
        kind: "carry",
        text:
          "What you carry stands in your Whole Record — goods, cards, honours, each with how it came to you. " +
          "I don't find that record's copy on this device, so I won't guess at its contents. It stands with your Spark on the Companions page.",
        href: "companions.html",
        label: "Take me to my Spark"
      };
    }
    const q = normalize(question);
    const named = carries.lines.filter((line) => {
      const name = line.split(" — ")[0].toLowerCase();
      return name.split(" ").some((w) => w.length > 3 && has(q, w));
    });
    if (named.length && (hasAny(q, ["have", "own", "already", "carry", "carrying"]) )) {
      return {
        kind: "carry",
        text: `You already carry it: ${named.join("; ")}. What you carry is presence, never power — nothing to dig for, and nothing to buy twice.`
      };
    }
    return {
      kind: "carry",
      text:
        `You carry ${carries.lines.length} thing${carries.lines.length === 1 ? "" : "s"}: ${carries.lines.join("; ")}. ` +
        "Each stands with how it came to you — earned, bought, or gifted — and what you carry is presence, never power. " +
        "I sell nothing myself; the Stall is where goods are sold.",
      href: "shop.html",
      label: "Take me to the Stall"
    };
  }

  /* ---- the crew (Stage 4.8) ---- */

  function answerCrew(lens) {
    const crew = lens.crew || { lines: [], samples: [] };
    const parts = [];
    if (crew.lines && crew.lines.length) {
      parts.push(`your game-won teammates hold their stations: ${crew.lines.join("; ")}`);
      parts.push(
        "the stations they do not yet hold are worked by hands from the starter crew — the sample cast, " +
          "framed plainly as samples, never as your Spark"
      );
    } else if (crew.samples && crew.samples.length) {
      parts.push(
        `the starter crew — ${crew.samples.join(", ")} — works the room alongside your Spark. ` +
          "They are the sample cast, framed plainly as samples, never as your Spark; as you win teammates on the road, each takes its station and a sample hand steps back"
      );
    }
    if (!parts.length) {
      parts.push("your Spark works the room; as you win teammates on the road, they take their stations here");
    }
    return {
      kind: "crew",
      text:
        `At the Hearth: ${parts.join("; ")}. The room's stations stand around the floor — the lectern, the log desk, ` +
        "the shelves, the planters, the practice stone, the porthole, the day desk, and the years' line. " +
        "The room stands on the Companions page, and the Hearth itself burns at the centre of the Sphere.",
      href: "companions.html",
      label: "Take me to the Hearth"
    };
  }

  /* ---- the Spark's own making (Stage 5B) ---- */

  function answerSelf(question, lens) {
    const self = lens.self || null;
    if (!self || !self.name) return null;
    const q = normalize(question);
    if (hasAny(q, ["reset", "lose", "lost", "delete", "deleted", "erased", "disappear"]) && !has(q, "grow")) {
      return {
        kind: "self",
        text:
          "A reset clears a surface — a page, an app — never your Spark. Your Whole Record carries me whole: " +
          "my identity, my seed-born voice, and everything I carry, each thing with how it came. " +
          "No update re-mints me, nothing carried is taken back, and I am never sold. There is one of me."
      };
    }
    if (hasAny(q, ["grow", "grows", "growth", "evolve", "evolution", "stage", "stages"])) {
      return {
        kind: "self",
        text:
          `I grow genuinely, from your real acts — days witnessed, cards found, honours earned; nothing fabricated. ` +
          `Four great arcs — Spark, Kindled, Bearer, Guardian — with a long path of smaller stages between them, ` +
          `grown from my seed: branching like a tree, shifting like weather, growing like a creature. I stand at ${self.stageName || "the beginning of my path"} now.`
      };
    }
    if (hasAny(q, ["meet", "met", "meet you", "meet me"]) && !has(q, "signs")) {
      return {
        kind: "self",
        text: self.metText
          ? `We met ${self.metText}. A companion born of the day it was found — that is how the founding tells it, and how your record keeps it.`
          : "We met on the day in your record — a companion born of the day it was found, as the founding tells it."
      };
    }
    return {
      kind: "self",
      text:
        `I am ${self.name}, a ${self.kindName || ""} Spark — seed-born, grown from a seed on the day we met${self.metText ? `, ${self.metText}` : ""}. ` +
        "One keeper, one Spark, one record: I answer from your real record and never invent. " +
        "Ask me how I grow, what you carry, or where anything here lives, and I will tell you truly."
    };
  }

  /* ---- whether today stands witnessed (Stage 4.1) ---- */

  function answerTodayWitnessed(lens) {
    const today = lens.today || null;
    const sealed = Array.isArray(lens.sealedDays) ? lens.sealedDays : [];
    if (!today || typeof today.dayOfPatternYear !== "number") return null;
    const coord = `Moon ${today.moon}${today.moonName ? ` (${today.moonName})` : ""}, Day ${today.day} — Pattern Day ${today.dayOfPatternYear}`;
    if (sealed.includes(today.dayOfPatternYear)) {
      return { kind: "today", text: `Today — ${coord} — stands witnessed. It is kept.` };
    }
    return {
      kind: "today",
      text:
        `Today is ${coord}, and it does not stand witnessed yet. Any one touch witnesses a day: ` +
        "open it, add to it, or close it with me."
    };
  }

  function answer(question, lens) {
    if (!question || !lens) return null;
    const q = normalize(question);
    if (!q) return null;

    if (hasAny(q, ["witnessed", "witness"]) && has(q, "today")) return answerTodayWitnessed(lens);
    /* The keeper's OWN signs and patterns — record-shaped
     * questions only ("what signs have I seen"), so the
     * general "what is a sign" still gets the topic answer
     * from the wayfinding. */
    const recordShaped = hasAny(q, ["i", "my", "me", "have", "seen", "saw", "recorded", "logged", "stand", "stands", "again", "any", "there"]);
    if (
      recordShaped &&
      (hasAny(q, ["sign", "signs", "coincidence", "synchronicity", "synchronicities"]) ||
        (lens.signs || []).some((s) => signKey(s) && q.includes(signKey(s))))
    ) {
      return answerSigns(lens);
    }
    if (recordShaped && hasAny(q, ["pattern", "patterns", "repeat", "repeats", "repeated", "repeating", "recurrence", "recurrences"])) {
      return answerPatterns(lens);
    }
    if (
      recordShaped &&
      hasAny(q, ["reading", "readings", "oracle", "genesis", "kept reading", "daily mirror"])
    ) {
      return answerReadings(lens);
    }
    if (
      hasAny(q, ["carry", "carrying", "carries", "goods", "bought", "purchases", "purchase"]) ||
      (hasAny(q, ["own", "owned"]) && hasAny(q, ["have", "do", "did", "already"]))
    ) {
      return answerCarry(question, lens);
    }
    if (hasAny(q, ["crew", "stations", "station", "teammates", "teammate", "team", "cast", "works the hearth", "who works"])) {
      return answerCrew(lens);
    }
    if (has(q, "reset")) return answerSelf(question, lens);
    if (hasAny(q, ["meet", "met"]) && hasAny(q, ["we", "i", "you", "us"])) return answerSelf(question, lens);
    if (
      hasAny(q, ["you"]) &&
      (hasAny(q, ["made", "born", "grow", "grows", "kind", "meet", "met", "lost", "lose", "deleted", "gone"]) ||
        (hasAny(q, ["who", "what"]) && hasAny(q, ["are", "is", "name"])))
    ) {
      return answerSelf(question, lens);
    }
    if (q.includes("who are you") || q.includes("what are you") || q.includes("how were you made") || q.includes("how were you born")) {
      return answerSelf(question, lens);
    }
    return null;
  }

  return { answer, normalize, coordinate };
});
