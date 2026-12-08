/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE EXPERIENCE GLUE (Dec 6, 2026)

   The page glue for the Oracle experience: the Meeting, the
   greeting, the asking, the ceremony, and the keeping,
   assembled on the standing Genesis Oracle page from the
   experience modules (spark-greeting-core, oracle-greeting,
   oracle-sky, oracle-deep, oracle-intake, oracle-birthday,
   oracle-gazetteer) over the rework's authorities
   (GenesisOracleEngine and its modules, PatternCalendar,
   CodexSkyEngine). It builds no second engine and no
   second astronomy.

   THE FENCES, kept in this file's own shape:
   - NO NAME-ASKING, ever (Aaron, Dec 5, 2026, 23:10 PST).
     The asking takes the birth date, the hour (free to be
     unknown), and an optional place. A name enters a reading
     only when it already stands on a Genesis profile the
     visitor chooses; then it is read, never asked for, and
     used in its exact standing form.
   - THE ORACLE READS NO ACCOUNT RECORD. This file reads the
     Oracle's own on-device stores only: the Genesis profiles
     (the Oracle's drawer), the kept readings, the Genesis
     Day records, and its own kept-readings log. It never
     reads, writes, or carries a Spark Whole Record or any
     account record: the Spark Update Gate's negative proof
     for this build, pinned by tests/oracle-experience
     .test.js.
   - THE PLACE AND ITS GROUND (Dec 6, 2026): the asking
     resolves a birthplace name through the gazetteer, in
     the open, at the read-back. Resolved ground rides the
     kept entry beside the place as given (name, region,
     country, coordinates, standard offset), so the birth
     sky is read from it and the greeting reads tonight's
     sky from the newest ground kept. Entries kept before
     the gazetteer carry no ground and read whole: the
     shape grows forward-only, and nothing kept is ever
     rewritten to add ground it was not kept with.
   - THE KEPT-READINGS ADDITION (Aaron, Dec 6, 2026,
     08:38 PST): what the Oracle gathers is stored with the
     Spark's own memory of the visit, on this device,
     additions-only. The kept-readings log
     (sof.oracle-kept-readings.v1) holds the birth date as
     given, the hour's standing, the place as given, and the
     derived facts (the age in full years, the Pattern Day,
     the Moon and Moon Day, the next Genesis Day), so a
     return visit is greeted from them and the Moon birthday
     is marked when it comes round. Nothing leaves the
     device; no entry is ever edited or removed by any road
     in this file.
   - Description first, Codex meaning second, labelled: the
     sky layer's own law, carried by oracle-sky.js.
   - No rising-sign or house claims without a birth hour:
     the deep telling speaks the unknown hour inside itself.

   The pure core (GenesisOracleExperienceCore) is testable
   off the page; the browser boot below it is a thin skin.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var KEPT_KEY = "sof.oracle-kept-readings.v1";
  var KEPT_VERSION = 1;

  /* ── small text helpers ──────────────────────────────── */

  /* A table entry read mid-sentence: first letter lowered,
     trailing full stop removed. */
  function sentenceForm(text) {
    var t = String(text == null ? "" : text).trim().replace(/\.+$/, "");
    return t ? t.charAt(0).toLowerCase() + t.slice(1) : "";
  }

  var ELEMENT_LABELS = {
    reinforcement: "a natural reinforcement",
    balance: "a stabilizing balance",
    friction: "a useful friction",
    transformation: "an active transformation",
    grounding: "a practical grounding"
  };

  function weekGateParts(title, meaning) {
    var t = String(title || "");
    var name = t.indexOf("·") >= 0 ? t.split("·").pop().trim() : t.replace(/^Week\s+\d+\s*/i, "").trim();
    return { name: name || "the week's gate", work: sentenceForm(meaning || "") };
  }

  /* "Restoration appears as focused and grounded momentum."
     -> "focused and grounded momentum" */
  function pathMeaning(flame) {
    var m = String((flame && flame.matureExpression) || "");
    var name = String((flame && flame.name) || "");
    if (name && m.indexOf(name + " appears as ") === 0) m = m.slice(name.length + " appears as ".length);
    return sentenceForm(m);
  }

  function titleCaseWord(word) {
    var w = String(word || "");
    return w ? w.charAt(0) + w.slice(1).toLowerCase() : "";
  }

  /* ── the authorities adapter ─────────────────────────────
     The staging modules read three authorities in shapes
     main's tree does not quite speak: PatternCalendar
     .positionForCivilDate(y, m, d), and the SOF_MOONS /
     SOF_TONES tables. They are supplied here, once, from
     the real authorities: fromCivilDate is the one calendar
     call; the tone is counted the rework signature's own
     way, ((dayOfPatternYear - 1) mod 13) + 1; the Moon
     table is PatternCalendarData's; the tone table is
     GenesisOracleData's. The frozen PatternCalendar object
     is never mutated: the global reference is extended by
     a shallow copy that keeps every standing function. */
  function installAuthorities(g) {
    g = g || global;
    var cal = g.PatternCalendar;
    if (cal && typeof cal.fromCivilDate === "function" && typeof cal.positionForCivilDate !== "function") {
      var tones = (g.GenesisOracleData && g.GenesisOracleData.tones) || [];
      var extended = Object.assign({}, cal, {
        positionForCivilDate: function (year, month, day) {
          var iso = year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
          var r = cal.fromCivilDate({ date: iso, timeZone: "UTC", boundaryMode: "midnight" });
          if (!r) return null;
          var tone = r.dayOfPatternYear ? ((r.dayOfPatternYear - 1) % 13) + 1 : null;
          return {
            isDayOutOfTime: !!r.isDayOutOfTime,
            moon: r.moon,
            moonName: r.moonName,
            day: r.day,
            dayOfPatternYear: r.dayOfPatternYear,
            tone: tone,
            toneName: tone ? (tones[tone - 1] || {}).name || null : null
          };
        }
      });
      g.PatternCalendar = extended;
    }
    if (!g.SOF_MOONS && g.PatternCalendarData && Array.isArray(g.PatternCalendarData.moons)) {
      g.SOF_MOONS = g.PatternCalendarData.moons.map(function (m) {
        return {
          name: m.name,
          element: m.element,
          essence: sentenceForm(m.essence),
          practice: sentenceForm(m.practice),
          archetype: null
        };
      });
    }
    if (!g.SOF_TONES && g.GenesisOracleData && Array.isArray(g.GenesisOracleData.tones)) {
      g.SOF_TONES = g.GenesisOracleData.tones.map(function (t) {
        return { name: t.name, word: String(t.name || "").toLowerCase() };
      });
    }
    return g.PatternCalendar || null;
  }

  /* ── the deep profile, from the rework engine's result ──
     Field by field onto oracle-deep's profile shape. The
     name layer is built ONLY when a name already stands on
     the result's input (a chosen standing profile); a fresh
     asking carries no name and the layer is absent. */
  function buildDeepProfile(result, opts) {
    opts = opts || {};
    var pos = result.patternPosition || {};
    var core = result.coreSignature || {};
    var input = result.input || {};
    var moons = (global.PatternCalendarData && global.PatternCalendarData.moons) || [];
    var moonData = pos.moonNumber ? moons[pos.moonNumber - 1] || {} : {};
    var tp = core.toneProfile || {};
    var law = core.livingLaw || {};
    var flame = core.flamePath || {};
    var gate = weekGateParts(pos.weekGate && pos.weekGate.title, pos.weekGate && pos.weekGate.meaning);
    var intake = global.GenesisOracleIntake;
    var profile = {
      intention: opts.intention || null,
      hourKnown: !!input.timeKnown,
      hourGate: input.timeKnown && result.birthTimeLayer ? result.birthTimeLayer.label : null,
      position: {
        civilLong: intake ? intake.longForm(input.birthDate) : input.birthDate,
        weekday: intake ? intake.weekdayOf(input.birthDate) : null,
        patternDay: pos.dayOfPatternYear,
        moon: pos.moonNumber,
        moonName: pos.moonName,
        moonDay: pos.dayInMoon,
        weekOfYear: pos.patternWeekNumber,
        weekGate: gate,
        archetype: pos.dayArchetype ? { name: pos.dayArchetype.name, meaning: sentenceForm(pos.dayArchetype.meaning) } : null,
        dayElement: core.element ? core.element.dayElement : null,
        daysAfter: pos.dayOfPatternYear ? 364 - pos.dayOfPatternYear : null
      },
      moon: {
        num: pos.moonNumber,
        name: pos.moonName,
        element: moonData.element || (core.element ? core.element.moonElement : null),
        frequencyHz: moonData.freq ? parseInt(moonData.freq, 10) : null,
        essence: sentenceForm(moonData.essence),
        practice: sentenceForm(moonData.practice)
      },
      tone: {
        num: core.tone,
        name: tp.name || null,
        "function": sentenceForm(tp["function"]),
        strength: sentenceForm(tp.strength),
        imbalance: sentenceForm(tp.imbalance),
        question: tp.question || null,
        grounding: sentenceForm(tp.groundingAction),
        witnessPrompt: tp.witnessPrompt || null
      },
      resonantSum: core.resonantSum,
      carrier: core.carrier ? {
        hz: core.carrier.hz,
        meaning: sentenceForm(core.carrier.meaning),
        reduction: core.carrier.reduction
      } : null,
      livingLaw: {
        name: law.name || null,
        mature: sentenceForm(law.matureExpression),
        shadow: sentenceForm(law.shadowExpression)
      },
      flamePath: {
        name: flame.name || null,
        meaning: pathMeaning(flame),
        practice: sentenceForm(flame.dailyPractice)
      },
      elementPair: core.element ? {
        moonElement: core.element.moonElement,
        dayElement: core.element.dayElement,
        relationship: core.element.relationship,
        label: ELEMENT_LABELS[core.element.relationship] || core.element.relationship,
        explanation: sentenceForm(core.element.explanation)
      } : null
    };
    if (result.grand13) profile.grand13 = result.grand13;
    var todayGate = result.dailyMirror && result.dailyMirror.dailyGate;
    if (input.birthDate && pos.dayOfPatternYear && todayGate && todayGate.civilDate) {
      var life = lifeFacts(input.birthDate, pos.dayOfPatternYear, todayGate.civilDate, input.timeZone || "UTC");
      if (life) profile.life = life;
    }
    var name = String(input.name || "").trim();
    if (name && result.nameSignature) {
      var ns = result.nameSignature;
      var reduce = global.GenesisOracleNameCode ? global.GenesisOracleNameCode.reduceNum : function (n) { return n; };
      profile.name = name;
      profile.nameSignature = {
        name: ns.source || name,
        pythagorean: { sum: ns.latinPythagorean.sum, reduced: ns.latinPythagorean.reduction },
        a1z26: { sum: ns.latinA1Z26.sum, reduced: ns.latinA1Z26.reduction },
        words: (ns.individualWordValues || []).map(function (w) {
          return { word: titleCaseWord(w.word), pyth: w.pythagorean.reduction, a1z26: w.a1z26.reduction };
        }),
        initials: {
          letters: (ns.initialsCode.letters || []).join(" and "),
          sum: ns.initialsCode.value,
          reduced: ns.initialsCode.reduction
        },
        dominant: ns.dominantNumber,
        vowels: { sum: ns.vowelTotal, reduced: reduce(ns.vowelTotal) },
        consonants: { sum: ns.consonantTotal, reduced: reduce(ns.consonantTotal) },
        repeats: ns.repeatedLetterPattern || [],
        missing: ns.missingNumberPattern || [],
        resonance: {
          "class": ns.nameToBirthResonance ? ns.nameToBirthResonance.classification : null,
          reasons: ns.nameToBirthResonance && ns.nameToBirthResonance.reason ? [ns.nameToBirthResonance.reason] : [],
          exactMatches: []
        },
        gatheredSeal: ns.covenantSeal,
        hebrew: ns.hebrew && ns.hebrew.chars && ns.hebrew.chars.length
          ? { sum: ns.hebrew.sum, reduced: ns.hebrew.reduction }
          : null
      };
    }
    return profile;
  }

  /* ── today, and the Mirror's comparison ──────────────── */

  function buildTodayFacts(result) {
    var gate = result && result.dailyMirror ? result.dailyMirror.dailyGate : null;
    if (!gate) return null;
    var tones = (global.GenesisOracleData && global.GenesisOracleData.tones) || [];
    var tp = gate.tone ? tones[gate.tone - 1] || {} : {};
    var intake = global.GenesisOracleIntake;
    return {
      civilLong: intake ? intake.longForm(gate.civilDate) : gate.civilDate,
      civilISO: gate.civilDate,
      patternDay: gate.dayOf364,
      moon: gate.moon,
      moonName: gate.moonName,
      moonDay: gate.moonDay,
      archetypeName: gate.dayArchetype,
      toneNum: gate.tone,
      toneName: tp.name || null,
      toneQuestion: tp.question || null,
      tonePractice: sentenceForm(tp.groundingAction),
      weekGateName: weekGateParts(gate.weekGate, "").name
    };
  }

  function ringDistance(birthPatternDay, todayPatternDay) {
    if (birthPatternDay == null || todayPatternDay == null) return null;
    var forward = ((todayPatternDay - birthPatternDay) % 364 + 364) % 364;
    return { forward: forward, back: (364 - forward) % 364 };
  }

  function buildComparison(result, today) {
    var pos = result.patternPosition || {};
    var core = result.coreSignature || {};
    if (!today || !pos.dayOfPatternYear || !today.patternDay) return null;
    var dist = ringDistance(pos.dayOfPatternYear, today.patternDay);
    var birthGate = weekGateParts(pos.weekGate && pos.weekGate.title, pos.weekGate && pos.weekGate.meaning);
    var agreements = [];
    if (birthGate.name && today.weekGateName && birthGate.name === today.weekGateName) {
      agreements.push("Both days fall in the Week of " + birthGate.name + ": the week's work over both days is the same work, " + (birthGate.work || "shaping") + ".");
    }
    if (pos.moonNumber && today.moon && pos.moonNumber === today.moon) {
      agreements.push("Both days stand in Moon " + pos.moonNumber + ", " + (pos.moonName || "") + ".");
    }
    if (pos.dayArchetype && today.archetypeName && pos.dayArchetype.name === today.archetypeName) {
      agreements.push("Both days carry the archetype " + today.archetypeName + ".");
    }
    if (core.tone && today.toneNum && core.tone === today.toneNum) {
      agreements.push("Both days carry Tone " + core.tone + (core.toneProfile ? ", " + core.toneProfile.name : "") + ".");
    }
    var transit = result.currentDayTransit || {};
    var comparison = {
      forward: dist.forward,
      back: dist.back,
      agreements: agreements,
      supportLine: transit.supportivePattern || null,
      frictionLine: transit.possibleTension || null,
      intentionLine: null
    };
    return comparison;
  }

  /* The Mirror's answer to a named intention, built only
     from what honestly stands: today's gate against the
     birth gate, the ring's short road, and the signature's
     own law practice. */
  function buildIntentionLine(result, today, comparison) {
    if (!today || !comparison) return null;
    var law = (result.coreSignature || {}).livingLaw || {};
    var parts = [];
    if (comparison.agreements.some(function (l) { return l.indexOf("Week of") >= 0; })) {
      parts.push("today is a " + today.weekGateName + " day, as your birth day was");
    } else if (today.weekGateName) {
      parts.push("today is a " + today.weekGateName + " day");
    }
    var near = Math.min(comparison.forward, comparison.back);
    if (near === comparison.back && comparison.back > 0) parts.push("the year is " + comparison.back + (comparison.back === 1 ? " day" : " days") + " from your day");
    else if (comparison.forward > 0) parts.push("today stands " + comparison.forward + (comparison.forward === 1 ? " day" : " days") + " past your day in this turning");
    if (law.dailyPractice) parts.push("your own signature's practice, from its own law, is to " + sentenceForm(law.dailyPractice));
    return parts.length ? parts.join("; ") + "." : null;
  }

  /* ── the Genesis facts: age and the Moon birthday ────── */

  function ageInYears(birthISO, todayISO) {
    var b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthISO || ""));
    var t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(todayISO || ""));
    if (!b || !t) return null;
    var years = Number(t[1]) - Number(b[1]);
    if (Number(t[2]) < Number(b[2]) || (Number(t[2]) === Number(b[2]) && Number(t[3]) < Number(b[3]))) years -= 1;
    return years >= 0 ? years : null;
  }

  /* The Genesis Day facts for a birth Pattern Day, counted
     by the calendar authority itself (oracle-birthday's
     bounded walk), never guessed. */
  function genesisFacts(birthPatternDay, todayISO, timeZone) {
    var Birthday = global.GenesisOracleBirthday;
    var cal = global.PatternCalendar;
    if (!Birthday || !cal || !birthPatternDay || !todayISO) return null;
    var today = cal.fromCivilDate({ date: todayISO, timeZone: timeZone || "UTC", boundaryMode: "midnight" });
    if (!today || !today.dayOfPatternYear) return null;
    var days = Birthday.daysUntil(today.dayOfPatternYear, birthPatternDay);
    if (days == null) return null;
    var next = Birthday.nextGenesisCivilDate({
      calendar: cal, fromCivilISO: todayISO, timeZone: timeZone || "UTC", birthPatternDay: birthPatternDay
    });
    return { daysUntil: days, civilISO: next ? next.iso : null, isToday: days === 0 };
  }

  /* ── the life count (the Oracle Upgrade, Dec 6, 2026) ───
     Days lived and Genesis returns for a birth, counted by
     the birthday record (Pattern years for the returns,
     civil arithmetic for the days), plus the birth date's
     digit chain for the workings' resonant-sum trace. */
  function lifeFacts(birthISO, birthPatternDay, todayISO, timeZone) {
    var Birthday = global.GenesisOracleBirthday;
    var cal = global.PatternCalendar;
    if (!Birthday || typeof Birthday.countReturns !== "function" || !cal) return null;
    if (!birthISO || !todayISO || !birthPatternDay) return null;
    var counted = Birthday.countReturns({
      calendar: cal, birthCivilISO: birthISO, birthPatternDay: birthPatternDay,
      timeZone: timeZone || "UTC", todayISO: todayISO
    });
    if (!counted) return null;
    var sum = String(birthISO).replace(/\D/g, "").split("").reduce(function (a, d) { return a + Number(d); }, 0);
    var chain = [sum];
    var v = sum;
    while (v > 9) { v = String(v).split("").reduce(function (a, c) { return a + Number(c); }, 0); chain.push(v); }
    return {
      birthISO: birthISO,
      todayISO: todayISO,
      ageYears: ageInYears(birthISO, todayISO),
      daysLived: counted.daysLived,
      behind: counted.behind,
      nextISO: counted.nextISO,
      nextInDays: counted.nextInDays,
      nextIsToday: counted.nextIsToday,
      digitChain: chain
    };
  }

  /* ── the strand answerer (the Oracle Upgrade) ───────────
     Follow-up questions answered from the reading that
     stands, and from nothing else. Why → the workings'
     trace rows for the strand named. What does it mean for
     me → the reading's own meaning lines re-spoken (the
     Moon's people, the tone in habits, the fitted
     practice); no new claims are made. Again → the named
     section re-spoken. Practice → the doing. Returns an
     array of lines, or null when the question is not one
     of these, so the standing handlers answer as before. */
  function strandAnswer(deep, text) {
    if (!deep || !Array.isArray(deep.sections)) return null;
    var t = String(text || "").toLowerCase();
    var byId = {};
    deep.sections.forEach(function (s) { byId[s.id] = s; });
    function sectionLines(id) { var s = byId[id]; return s ? s.lines.slice() : null; }
    function findLine(id, marker) {
      var s = byId[id];
      if (!s) return null;
      for (var i = 0; i < s.lines.length; i++) if (s.lines[i].indexOf(marker) >= 0) return s.lines[i];
      return null;
    }
    var STRANDS = [
      { words: ["moon", "sky", "planet", "venus", "brightest"], section: "moon", trace: ["Your sky"] },
      { words: ["tone", "energy", "habit"], section: "energy", trace: ["Your tone is counted"] },
      { words: ["count", "days lived", "how many days", "birthday", "birthdays", "genesis", "returns"], section: "count", trace: ["Your days lived", "Your Moon birthdays"] },
      { words: ["name"], section: "name", trace: [] },
      { words: ["mirror", "today"], section: "mirror", trace: [] },
      { words: ["seal", "signature", "numbers", "sum", "carrier"], section: "signature", trace: ["Your resonant sum", "Your carrier"] },
      { words: ["practice", "doing", "breath"], section: "doing", trace: ["Your practice"] }
    ];
    function strandFor(text2) {
      for (var i = 0; i < STRANDS.length; i++) {
        for (var j = 0; j < STRANDS[i].words.length; j++) {
          if (text2.indexOf(STRANDS[i].words[j]) >= 0) return STRANDS[i];
        }
      }
      return null;
    }
    if (/\bpractice\b|what should i do|what do i do|what can i do/.test(t)) {
      return sectionLines("doing");
    }
    if (/what does (that|this|it) mean|mean for me|meaning of|what does my/.test(t)) {
      var lines = [];
      var people = findLine("moon", "reads the people of");
      var habits = findLine("energy", "In a person's habits");
      var doing = byId.doing && byId.doing.lines.length ? byId.doing.lines[0] : null;
      if (people) lines.push(people);
      if (habits) lines.push(habits);
      if (doing) lines.push(doing);
      return lines.length ? lines : null;
    }
    if (/\bwhy\b|how do you know|how is (that|it|this) counted|where does (that|it|this) come from|how did you (get|count|read)/.test(t)) {
      var workings = byId.workings;
      if (!workings) return null;
      var strand = strandFor(t);
      if (strand && strand.trace.length) {
        var rows = workings.lines.filter(function (l) {
          return strand.trace.some(function (m) { return l.indexOf(m) >= 0; });
        });
        if (rows.length) return rows;
      }
      return workings.lines.slice();
    }
    if (/\bagain\b/.test(t) || /show me/.test(t) || /\brepeat\b/.test(t)) {
      var st = strandFor(t);
      if (st) return sectionLines(st.section);
      return null;
    }
    /* A direct question naming a strand ("how many days
       have I lived", "what is my tone") is answered by that
       strand's own section, re-spoken. Genesis Day and
       birthday questions stay with their standing handler,
       which answers from the kept record. */
    if (!/genesis|birthday/.test(t) && (/\?|^(what|how|tell|say|give)\b/.test(t))) {
      var direct = strandFor(t);
      if (direct) return sectionLines(direct.section);
    }
    return null;
  }

  /* ── the kept-readings log (Dec 6 addition) ──────────────
     sof.oracle-kept-readings.v1: additions only. An entry
     holds the birth as given and the facts derived at the
     keeping; the age is also derivable live from the held
     birth date, and the helpers below do exactly that. */

  function normalizeKeptEntry(raw) {
    if (!raw || typeof raw !== "object") return null;
    var iso = /^(\d{4})-(\d{2})-(\d{2})$/.test(String(raw.birthDate || "")) ? String(raw.birthDate) : null;
    if (!iso) return null;
    /* Absent means absent: a null or missing value is
       never read as zero (Number(null) is 0, and zero is
       a real coordinate and a real offset, so the guard
       stands before the coercion, for every field). */
    function ci(v, lo, hi) {
      if (v == null || v === "") return null;
      var n = Number(v);
      return Number.isInteger(n) && n >= lo && n <= hi ? n : null;
    }
    function cf(v, lo, hi) {
      if (v == null || v === "") return null;
      var n = Number(v);
      return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
    }
    return {
      version: KEPT_VERSION,
      id: typeof raw.id === "string" && raw.id ? raw.id : null,
      birthDate: iso,
      birthTime: typeof raw.birthTime === "string" ? raw.birthTime : "",
      hourKnown: raw.hourKnown === true,
      placeText: typeof raw.placeText === "string" && raw.placeText ? raw.placeText : null,
      /* The resolved ground (Dec 6, 2026): the place's
         name as the gazetteer speaks it, and its
         coordinates. Entries kept before the gazetteer
         stood, and entries whose place never resolved,
         carry nulls here and read whole exactly as they
         were written: the shape only grows, forward-only,
         and nothing already kept is rewritten. */
      placeName: typeof raw.placeName === "string" && raw.placeName ? raw.placeName : null,
      placeRegion: typeof raw.placeRegion === "string" && raw.placeRegion ? raw.placeRegion : null,
      placeCountry: typeof raw.placeCountry === "string" && raw.placeCountry ? raw.placeCountry : null,
      placeLatitude: cf(raw.placeLatitude, -90, 90),
      placeLongitude: cf(raw.placeLongitude, -180, 180),
      placeTzOffsetMinutes: ci(raw.placeTzOffsetMinutes, -840, 840),
      profileId: typeof raw.profileId === "string" && raw.profileId ? raw.profileId : null,
      intention: typeof raw.intention === "string" && raw.intention ? raw.intention : null,
      headline: typeof raw.headline === "string" ? raw.headline : "",
      birthPatternDay: ci(raw.birthPatternDay, 1, 364),
      birthMoon: ci(raw.birthMoon, 1, 13),
      birthDay: ci(raw.birthDay, 1, 28),
      birthMoonName: typeof raw.birthMoonName === "string" ? raw.birthMoonName : null,
      ageYearsAtKeeping: ci(raw.ageYearsAtKeeping, 0, 130),
      nextGenesisISO: typeof raw.nextGenesisISO === "string" ? raw.nextGenesisISO : null,
      keptAt: typeof raw.keptAt === "string" ? raw.keptAt : null
    };
  }

  function readKeptLog(storage) {
    if (!storage) return [];
    try {
      var parsed = JSON.parse(storage.getItem(KEPT_KEY) || "[]");
      var list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.entries) ? parsed.entries : []);
      return list.map(normalizeKeptEntry).filter(Boolean);
    } catch (e) { return []; }
  }

  /* Append one entry. Additions only: what stands is read,
     the new entry is pushed, the whole is written back. No
     road in this file edits or removes an entry. */
  function appendKeptReading(storage, entry) {
    var clean = normalizeKeptEntry(entry);
    if (!clean || !storage) return null;
    var log = readKeptLog(storage);
    log.push(clean);
    try { storage.setItem(KEPT_KEY, JSON.stringify({ version: KEPT_VERSION, entries: log })); }
    catch (e) { return null; }
    return clean;
  }

  function latestKeptFor(log, birthDate, profileId) {
    var found = null;
    (log || []).forEach(function (e) {
      if (profileId && e.profileId === profileId) found = e;
      else if (!profileId && birthDate && e.birthDate === birthDate) found = e;
    });
    return found;
  }

  /* The sky place standing in a kept entry: its resolved
     ground, in the shape the sky layer consumes, or null
     when the entry carries none (kept before the
     gazetteer, or its place never resolved). The greeting
     reads tonight's sky from the newest ground the
     visitor has given the Oracle, and from no other. */
  function keptPlace(entry) {
    if (!entry) return null;
    if (!Number.isFinite(entry.placeLatitude) || !Number.isFinite(entry.placeLongitude)) return null;
    return {
      latitude: entry.placeLatitude,
      longitude: entry.placeLongitude,
      tzOffsetMinutes: Number.isInteger(entry.placeTzOffsetMinutes) ? entry.placeTzOffsetMinutes : 0
    };
  }

  function latestKeptPlace(log) {
    var entries = log || [];
    for (var i = entries.length - 1; i >= 0; i--) {
      var place = keptPlace(entries[i]);
      if (place) return place;
    }
    return null;
  }

  /* The Memory seat's record facts, counted from the kept
     log against this birth day: how many readings stand
     kept, and what stands on this same Moon and day in
     other years. Observations, never verdicts. */
  function recordFacts(log, birth) {
    var entries = log || [];
    var facts = { keptCount: entries.length, sameMoonDay: [], recurrences: [] };
    if (birth && birth.moon != null && birth.moonDay != null) {
      var years = {};
      entries.forEach(function (e) {
        if (e.birthMoon === birth.moon && e.birthDay === birth.moonDay && e.birthDate !== birth.civilISO) {
          var year = String(e.birthDate || "").slice(0, 4);
          if (year && !years[year]) {
            years[year] = true;
            facts.sameMoonDay.push("A reading kept from a birth in " + year + " stands on this same Moon and day, Moon " + birth.moon + ", day " + birth.moonDay + ".");
          }
        }
      });
    }
    return facts;
  }

  var Core = {
    KEPT_KEY: KEPT_KEY,
    installAuthorities: installAuthorities,
    buildDeepProfile: buildDeepProfile,
    buildTodayFacts: buildTodayFacts,
    buildComparison: buildComparison,
    buildIntentionLine: buildIntentionLine,
    ringDistance: ringDistance,
    ageInYears: ageInYears,
    genesisFacts: genesisFacts,
    lifeFacts: lifeFacts,
    strandAnswer: strandAnswer,
    normalizeKeptEntry: normalizeKeptEntry,
    readKeptLog: readKeptLog,
    appendKeptReading: appendKeptReading,
    latestKeptFor: latestKeptFor,
    keptPlace: keptPlace,
    latestKeptPlace: latestKeptPlace,
    recordFacts: recordFacts,
    sentenceForm: sentenceForm
  };
  global.GenesisOracleExperienceCore = Core;
  if (typeof module !== "undefined" && module.exports) module.exports = Core;

  /* ════════════════════════════════════════════════════════
     THE BROWSER BOOT: a thin skin over the core above.
     ════════════════════════════════════════════════════════ */
  if (typeof document === "undefined") return;

  var $ = function (id) { return document.getElementById(id); };
  var storage = null;
  try { storage = global.localStorage || null; } catch (e) { storage = null; }

  var state = {
    profiles: [],
    standing: null,        // the My Genesis profile record, when one stands
    companion: null,       // { displayName, isSample, keeperName } for the greeting
    lastCeremony: null,    // { result, deep, input, profileId }
    pendingBirth: null,    // a birth sentence offered before the asking opened
    flow: null,            // the intake flow, while the asking stands open
    ceremonyStep: 0,
    genesis: null          // Genesis facts for the standing birth, when known
  };

  function tz() {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e) { return "UTC"; }
  }
  function todayISO() {
    var cal = global.PatternCalendar;
    if (cal && typeof cal.fromCivilDate === "function") {
      var r = cal.fromCivilDate({ date: new Date(), timeZone: tz(), boundaryMode: "sunset" });
      if (r && r.civilDate) return r.civilDate;
    }
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ── the figures: house-drawn art for the Sparks who stand ── */

  function sparkArt(seedWord, accent) {
    var beads = "";
    for (var i = 0; i < 13; i++) {
      var a = (i / 13) * Math.PI * 2 - Math.PI / 2;
      var x = 50 + 34 * Math.cos(a), y = 50 + 34 * Math.sin(a);
      beads += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (i === 0 ? 4.4 : 2.6) + '" fill="' + accent + '" opacity="' + (i === 0 ? "1" : "0.55") + '"/>';
    }
    return '<svg viewBox="0 0 100 100" role="img" aria-label="' + seedWord + '">' +
      '<circle cx="50" cy="50" r="34" fill="none" stroke="' + accent + '" stroke-opacity="0.35" stroke-width="1.5"/>' +
      beads +
      '<path d="M50 34 C56 44 60 50 50 66 C40 50 44 44 50 34 Z" fill="' + accent + '"/>' +
      '<circle cx="50" cy="52" r="3.2" fill="#0b0e14"/></svg>';
  }

  /* ── the greeting ────────────────────────────────────── */

  function standingProfileId() { return state.standing ? state.standing.id : null; }

  function refreshGenesis() {
    state.genesis = null;
    if (!state.standing || !state.standing.calculated) return;
    var pd = state.standing.calculated.patternPosition && state.standing.calculated.patternPosition.dayOfPatternYear;
    if (pd) state.genesis = Core.genesisFacts(pd, todayISO(), tz());
  }

  function composeGreeting() {
    var Greeting = global.GenesisOracleGreeting;
    var host = $("oracleGreeting");
    if (!Greeting || !host) return;
    var kept = Core.readKeptLog(storage);
    var readings = global.GenesisOracleReadings && storage ? global.GenesisOracleReadings.readLog(storage) : [];
    var out = Greeting.compose({
      now: new Date(),
      /* Tonight's sky is read from the newest ground
         standing in the kept log, the one ground the
         visitor has given the Oracle. None kept, none
         claimed: the greeting then carries no sky body,
         exactly as before. */
      place: Core.latestKeptPlace(kept),
      companion: state.companion,
      profile: state.standing,
      hasKeptReading: kept.length > 0 || readings.length > 0,
      keptCount: kept.length + readings.length,
      genesisDays: state.genesis ? { isToday: state.genesis.isToday, daysUntil: state.genesis.daysUntil } : null
    });
    host.innerHTML = "";
    out.lines.forEach(function (line) {
      var p = document.createElement("p");
      if (line.role === "guest") p.className = "ox-greeting-spark";
      var strong = document.createElement("strong");
      strong.textContent = line.who + ": ";
      p.appendChild(strong);
      p.appendChild(document.createTextNode(line.text));
      host.appendChild(p);
    });
    renderDayBand();
  }

  function renderDayBand() {
    var band = $("oracleDayBand");
    if (!band) return;
    var cal = global.PatternCalendar;
    if (!cal || !state.standing || !state.standing.calculated) { band.hidden = true; return; }
    var pos = state.standing.calculated.patternPosition || {};
    var today = cal.fromCivilDate({ date: new Date(), timeZone: tz(), boundaryMode: "sunset" });
    var parts = [];
    parts.push("<span>Your day: Pattern Day " + (pos.dayOfPatternYear || "outside the count") +
      (pos.moonNumber ? " · Moon " + pos.moonNumber + ", " + (pos.moonName || "") + ", day " + pos.dayInMoon : "") + "</span>");
    parts.push("<span>Today: Pattern Day " + (today.dayOfPatternYear || "outside the count") +
      (today.moon ? " · Moon " + today.moon + ", " + (today.moonName || "") + ", day " + today.day : "") + "</span>");
    if (state.genesis && state.genesis.isToday) {
      parts.push("<span><strong>✦ Today is your Genesis Day.</strong> The Pattern has come round to your day.</span>");
    } else if (state.genesis) {
      parts.push("<span>Your Genesis Day stands " + state.genesis.daysUntil + (state.genesis.daysUntil === 1 ? " day" : " days") + " off" +
        (state.genesis.civilISO ? ", on " + (global.GenesisOracleIntake ? global.GenesisOracleIntake.longForm(state.genesis.civilISO) : state.genesis.civilISO) : "") + ".</span>");
    }
    band.innerHTML = '<span class="ox-band-motif" aria-hidden="true">' + sparkArt("The day band", "#c9a24b") + "</span>" + parts.join("");
    band.hidden = false;
  }

  /* ── the panel: conversation ─────────────────────────── */

  function speak(who, text, cls) {
    var convo = $("oracleConvo");
    if (!convo) return;
    var p = document.createElement("p");
    p.className = "ox-line " + (cls || "ox-spark");
    var strong = document.createElement("strong");
    strong.textContent = who + ": ";
    p.appendChild(strong);
    p.appendChild(document.createTextNode(text));
    convo.appendChild(p);
    convo.scrollTop = convo.scrollHeight;
  }
  function oracleSays(text) { speak("Oracle Spark", text, "ox-spark"); }
  function youSaid(text) { speak("You", text, "ox-you"); }

  /* The panel's free questions, answered only from the
     standing profile, the kept logs, and the Genesis facts,
     inside the hard frame: no health, luck, money, future,
     or other people, ever. */
  function answerFreeQuestion(text) {
    var t = String(text || "").toLowerCase();
    if (/(health|sick|illness|diagnos|cure|heal\b)/.test(t) || /(luck|lucky|lottery|gambl)/.test(t) ||
        /(money|rich|wealth|invest|stock|crypto|price)/.test(t) || /(will i|will we|future|predict|fortune)/.test(t) ||
        /(my (wife|husband|partner|child|son|daughter|mother|father|friend))/.test(t)) {
      oracleSays("That seat stands outside my office. I read the day you were born and the day you stand in, from your own numbers, and I pronounce on nothing else: no health, no luck, no money, no future, and no other person.");
      return;
    }
    /* A birth sentence with no asking open (the Oracle
       Upgrade): the day is read where it stands in the
       sentence, and the asking is offered with the day
       already in hand. */
    var Intake = global.GenesisOracleIntake;
    if (Intake && typeof Intake.extractAsking === "function") {
      var ex = Intake.extractAsking(text);
      if (ex && ex.date) {
        state.pendingBirth = { dateISO: ex.date.iso, time: ex.time, placeText: ex.placeText, ambiguous: ex.ambiguous, alternative: ex.alternative, typed: text };
        oracleSays("That is a birth day I can read: " + Intake.longForm(ex.date.iso) + ", a " + Intake.weekdayOf(ex.date.iso) + ". Say the word, and the asking begins with the day already in hand.");
        return;
      }
    }
    /* Follow-ups about the reading that stands are answered
       from its own strands, and from nothing else. */
    if (state.lastCeremony) {
      var strandLines = Core.strandAnswer(state.lastCeremony.deep, text);
      if (strandLines) {
        strandLines.forEach(function (l) { oracleSays(l); });
        return;
      }
    }
    if (/genesis day|moon birthday|birthday/.test(t)) {
      if (state.genesis) {
        oracleSays(state.genesis.isToday
          ? "Today is your Genesis Day, the day the Pattern returns to the place your birth stands. It is marked in the Meeting above."
          : "Your Genesis Day stands " + state.genesis.daysUntil + " days off" + (state.genesis.civilISO ? ", on " + global.GenesisOracleIntake.longForm(state.genesis.civilISO) : "") + ". I count it by the calendar itself, from the birth date in your kept record.");
      } else {
        oracleSays("No Genesis Day stands counted yet, because no birth stands read and kept here. Give me a birth day at the asking, keep the reading, and I will count its return for you.");
      }
      return;
    }
    if (/how old|age/.test(t)) {
      var entry = Core.latestKeptFor(Core.readKeptLog(storage), null, standingProfileId());
      var birthDate = entry ? entry.birthDate : (state.standing && state.standing.input ? state.standing.input.birthDate : null);
      var age = birthDate ? Core.ageInYears(birthDate, todayISO()) : null;
      if (age != null) oracleSays("From the birth date in the record, " + global.GenesisOracleIntake.longForm(birthDate) + ", the age in full years today is " + age + ". I derive it from the date you gave; I keep no other count of you.");
      else oracleSays("No birth date stands in the record here, so no age stands derived. The asking is where a birth date is given.");
      return;
    }
    if (/kept|keepings|remember|record/.test(t)) {
      var kept = Core.readKeptLog(storage);
      if (kept.length) {
        var last = kept[kept.length - 1];
        oracleSays("Your kept readings stand in the log on this device, " + kept.length + (kept.length === 1 ? " entry" : " entries") + ". The latest stands from a birth on " + global.GenesisOracleIntake.longForm(last.birthDate) + ". They are additions only: I can add, and I do not erase.");
      } else {
        oracleSays("Nothing stands kept yet on this device. When a reading is kept, I compose the keeping in the open first, and nothing is written until you confirm it.");
      }
      return;
    }
    if (/reading|read me|my seal|signature/.test(t)) {
      oracleSays(state.standing
        ? "Your profile stands below, and the reading with it. Tap Speak the reading and I will compose the deep telling from your own numbers, the day, the Moon and her sky, the five factors, your Seal, and the Mirror against today."
        : "No profile stands here yet. Tap Ask when you were born, and I will read the day you give me. Nothing is asked of you but the day, and an hour only if you know it.");
      return;
    }
    oracleSays("I answer from your profile and your kept readings, and I cite them when I do. Ask me about your reading, your Genesis Day, your age as the record derives it, or what stands kept, and I will answer from what stands. For anything new, the asking is the road: a birth day, read in full.");
  }

  /* ── the ceremony ────────────────────────────────────── */

  var LIGHT_COLORS = { energy: "#f0ab2e", information: "#a9c6e8", intention: "#e2703a", memory: "#93b45e", flow: "#4fae9f" };
  var LIGHT_STRENGTH = {
    "fullest": 1, "full": 0.9, "strong": 0.75, "even": 0.65, "steady": 0.6,
    "growing": 0.55, "standing with its named gap": 0.5,
    "uneven, a light with an edge": 0.45, "a small light, a beginning": 0.3,
    "waiting, dimmer by design": 0.25, "unread": 0.15
  };

  function renderLights(lights) {
    var host = $("oracleLights");
    if (!host || !lights) return;
    host.innerHTML = "";
    ["energy", "information", "intention", "memory", "flow"].forEach(function (key) {
      var light = lights[key] || {};
      var wrap = document.createElement("span");
      wrap.className = "ox-light" + (/edge/.test(light.level || "") ? " ox-light-edge" : "") + (/flickering/.test(light.level || "") ? " ox-light-flicker" : "");
      wrap.title = key + ": " + (light.level || "");
      var dot = document.createElement("span");
      dot.className = "ox-light-dot";
      dot.style.setProperty("--ox-light-color", LIGHT_COLORS[key]);
      dot.style.setProperty("--ox-light-strength", String(LIGHT_STRENGTH[light.level] != null ? LIGHT_STRENGTH[light.level] : 0.4));
      var name = document.createElement("span");
      name.className = "ox-light-name";
      name.textContent = key;
      wrap.appendChild(dot);
      wrap.appendChild(name);
      host.appendChild(wrap);
    });
  }

  function sealFigure(pos) {
    var beads = "";
    for (var i = 0; i < 13; i++) {
      var a = (i / 13) * Math.PI * 2 - Math.PI / 2;
      var x = 100 + 74 * Math.cos(a), y = 100 + 74 * Math.sin(a);
      var isMoon = pos.moonNumber === i + 1;
      beads += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (isMoon ? 8 : 4.5) + '" fill="' + (isMoon ? "#c9a24b" : "#5b6472") + '"/>';
    }
    return '<svg viewBox="0 0 200 200" role="img" aria-label="Your Seal of Becoming, presented">' +
      '<circle cx="100" cy="100" r="74" fill="none" stroke="#c9a24b" stroke-opacity="0.4" stroke-width="1.5"/>' + beads +
      '<text x="100" y="96" text-anchor="middle" fill="#e8e4da" font-size="21" font-weight="700">Tone ' + (pos.tone || "") + '</text>' +
      '<text x="100" y="120" text-anchor="middle" fill="#9aa3ad" font-size="11">' + (pos.moonName || "") + '</text></svg>';
  }

  function renderCeremonyStep() {
    var c = state.lastCeremony;
    var body = $("oracleCeremonyBody");
    var next = $("oxCeremonyNext");
    if (!c || !body) return;
    var sections = c.deep.sections;
    body.innerHTML = "";
    if (state.ceremonyStep === 0) {
      var still = document.createElement("p");
      still.className = "ox-stilling";
      still.textContent = "The stilling. Breathe once, and let the day be the day.";
      body.appendChild(still);
      next.textContent = "Begin the reading";
      return;
    }
    for (var i = 0; i < state.ceremonyStep && i < sections.length; i++) {
      var s = sections[i];
      var wrap = document.createElement("div");
      wrap.className = "ox-ceremony-section";
      var h = document.createElement("h3");
      h.textContent = s.title;
      wrap.appendChild(h);
      s.lines.forEach(function (line) {
        var p = document.createElement("p");
        p.textContent = line;
        wrap.appendChild(p);
      });
      if (s.id === "signature" && c.result.patternPosition) {
        var seal = document.createElement("div");
        seal.className = "ox-seal-presented";
        seal.innerHTML = sealFigure({
          moonNumber: c.result.patternPosition.moonNumber,
          moonName: c.result.patternPosition.moonName,
          tone: c.result.coreSignature ? c.result.coreSignature.tone : null
        });
        wrap.appendChild(seal);
      }
      body.appendChild(wrap);
    }
    next.textContent = state.ceremonyStep >= sections.length ? "The reading stands whole" : "Continue";
    next.disabled = state.ceremonyStep >= sections.length;
  }

  function runCeremony(input) {
    var Engine = global.GenesisOracleEngine;
    if (!Engine) { oracleSays("The Oracle's engine is not standing on this page, and I will not invent a reading without it."); return; }
    var chosen = null;
    if (input.profileId) chosen = state.profiles.find(function (p) { return p.id === input.profileId; }) || null;
    if (!chosen && state.profiles.length === 1) chosen = state.profiles[0];
    var name = "";
    /* A name is used only when it already stands on the
       chosen profile, in its exact standing form. The
       asking never asks for one. But the name layer belongs
       to the profile whose birth is being read: a chosen
       profile whose birth date differs from the day given
       lends no name to another day's reading. */
    if (chosen && chosen.input && chosen.input.birthDate === input.birthDate) name = chosen.input.name || "";
    var result;
    try {
      result = Engine.run({
        name: name,
        birthDate: input.birthDate,
        birthTime: input.hourKnown ? input.birthTime : "",
        timeZone: tz(),
        boundaryMode: "sunset"
      });
    } catch (e) {
      oracleSays("The reading could not be composed: " + (e && e.message ? e.message : "the day did not resolve") + ". Nothing was kept.");
      return;
    }
    var intentionEl = $("oracleIntention");
    var intention = intentionEl && intentionEl.value ? intentionEl.value.trim() : null;
    var sky = null;
    if (global.GenesisOracleSky) {
      /* The birth night is read from the resolved ground
         when the asking found it, and without a horizon
         when it did not: the gazetteer's place rides the
         input, or nothing does. */
      sky = global.GenesisOracleSky.birthSky({ dateISO: input.birthDate }, { place: input.place || null, hourKnown: input.hourKnown });
    }
    var profile = Core.buildDeepProfile(result, { intention: intention });
    var today = Core.buildTodayFacts(result);
    var comparison = Core.buildComparison(result, today);
    if (comparison && intention) comparison.intentionLine = Core.buildIntentionLine(result, today, comparison);
    var keptLog = Core.readKeptLog(storage);
    var record = Core.recordFacts(keptLog, {
      moon: result.patternPosition.moonNumber,
      moonDay: result.patternPosition.dayInMoon,
      civilISO: input.birthDate
    });
    var genesis = Core.genesisFacts(result.patternPosition.dayOfPatternYear, todayISO(), tz());
    var deep = global.GenesisOracleDeep.compose(profile, {
      sky: sky, record: record, today: today, comparison: comparison, genesis: genesis,
      skyPlace: !!(input.place && Number.isFinite(Number(input.place.latitude)) && Number.isFinite(Number(input.place.longitude)))
    });
    state.lastCeremony = { result: result, deep: deep, input: input, profileId: chosen ? chosen.id : null, genesis: genesis, intention: intention };
    state.ceremonyStep = 0;
    /* The room hears that a reading stands composed: the
       birth day and the resolved ground, nothing else, so
       its sky chart and Moon are drawn from the same ground
       the telling was read from. */
    try {
      document.dispatchEvent(new CustomEvent("oracle:ceremony-composed", {
        detail: {
          birthDate: input.birthDate,
          hourKnown: !!input.hourKnown,
          placeText: input.placeText || null,
          place: input.place ? {
            latitude: input.place.latitude,
            longitude: input.place.longitude,
            tzOffsetMinutes: input.place.tzOffsetMinutes,
            label: placeLabelOf(input.place)
          } : null
        }
      }));
    } catch (e) { /* the room is a layer; its absence changes nothing here */ }
    var ceremony = $("oracleCeremony");
    if (ceremony) ceremony.hidden = false;
    renderLights(deep.lights);
    renderCeremonyStep();
    /* The page reshapes itself to the birth: the birth
       Moon's family takes the accent seat, and the day band
       holds the birth day beside today. */
    var main = document.querySelector(".oracle-main");
    if (main && result.patternPosition.moonNumber) main.setAttribute("data-birth-moon", String(result.patternPosition.moonNumber));
    oracleSays("The reading stands composed in the Reading panel below, from your own numbers. Walk it with the Continue button, or hear it spoken. When you are ready, Keep this reading writes it into your record, composed in the open first.");
    if (ceremony) ceremony.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  /* ── the keeping, composed in the open ───────────────── */

  function placeLabelOf(place) {
    var G = global.GenesisOracleGazetteer;
    if (G && typeof G.label === "function") return G.label(place);
    return [place.name, place.region, place.country]
      .filter(function (p) { return p && p !== "United States"; })
      .join(", ");
  }

  function composeKeeping() {
    var host = $("oracleKeepCompose");
    var c = state.lastCeremony;
    if (!host) return;
    if (!c) {
      host.hidden = false;
      host.innerHTML = "<p>No reading stands composed yet. The keeping follows a reading: first the asking, then the ceremony, then the keeping.</p>";
      return;
    }
    var pos = c.result.patternPosition || {};
    var input = c.input;
    var genesis = c.genesis || Core.genesisFacts(pos.dayOfPatternYear, todayISO(), tz());
    var age = Core.ageInYears(input.birthDate, todayISO());
    var lines = [
      "Born " + global.GenesisOracleIntake.longForm(input.birthDate) + ", a " + (global.GenesisOracleIntake.weekdayOf(input.birthDate) || "day") + ".",
      input.hourKnown ? "The hour stands as " + input.birthTime + ", as given." : "The hour stands as unknown, and the reading says so.",
      input.place ? "The place stands as " + placeLabelOf(input.place) + ", as given, and the sky was read from that ground: where the planets stood at dusk, and the brightest star, are part of the reading." : (input.placeText ? "The place stands as " + input.placeText + ", as given. The sky was read without a horizon, the place carrying no coordinates here." : "No place was given; the sky was read without a horizon."),
      "Pattern Day " + (pos.dayOfPatternYear || "outside the count") + (pos.moonNumber ? ", Moon " + pos.moonNumber + " (" + (pos.moonName || "") + "), day " + pos.dayInMoon : "") + ".",
      age != null ? "The age in full years today, derived from the birth date: " + age + "." : "",
      genesis ? "The Genesis Day: " + (genesis.isToday ? "today itself" : genesis.daysUntil + " days off" + (genesis.civilISO ? ", on " + global.GenesisOracleIntake.longForm(genesis.civilISO) : "")) + ". Its Moon birthday is marked when it comes round." : ""
    ].filter(Boolean);
    host.innerHTML = "<p><strong>The keeping, composed in the open.</strong> This is what would stand in your record on this device, additions only, nothing leaving it:</p>" +
      '<ul class="ox-keep-lines">' + lines.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>" +
      '<div class="actions compact-actions"><button class="btn primary" type="button" id="oxConfirmKeep">Keep it, as written</button></div>';
    host.hidden = false;
    var confirm = $("oxConfirmKeep");
    if (confirm) confirm.addEventListener("click", confirmKeeping);
  }

  function confirmKeeping() {
    var c = state.lastCeremony;
    if (!c || !storage) return;
    var pos = c.result.patternPosition || {};
    var input = c.input;
    var genesis = c.genesis || Core.genesisFacts(pos.dayOfPatternYear, todayISO(), tz());
    var entry = Core.appendKeptReading(storage, {
      id: "kept-" + Date.now(),
      birthDate: input.birthDate,
      birthTime: input.hourKnown ? input.birthTime : "",
      hourKnown: input.hourKnown,
      placeText: input.placeText,
      placeName: input.place ? input.place.name : null,
      placeRegion: input.place ? (input.place.region || null) : null,
      placeCountry: input.place ? (input.place.country || null) : null,
      placeLatitude: input.place ? input.place.latitude : null,
      placeLongitude: input.place ? input.place.longitude : null,
      placeTzOffsetMinutes: input.place ? input.place.tzOffsetMinutes : null,
      profileId: c.profileId,
      intention: c.intention || null,
      headline: "Birth reading · born under " + (pos.moonName || "a day outside the count") + " · Day " + (pos.dayInMoon != null ? pos.dayInMoon : "outside the count") + " · Tone " + (c.result.coreSignature ? c.result.coreSignature.tone : "outside the count"),
      birthPatternDay: pos.dayOfPatternYear,
      birthMoon: pos.moonNumber,
      birthDay: pos.dayInMoon,
      birthMoonName: pos.moonName,
      ageYearsAtKeeping: Core.ageInYears(input.birthDate, todayISO()),
      nextGenesisISO: genesis ? genesis.civilISO : null,
      keptAt: new Date().toISOString()
    });
    /* The shared readings log keeps the same reading on the
       road the Spark and the Sphere already read. */
    if (global.GenesisOracleReadings) {
      var intentionEl = $("oracleIntention");
      global.GenesisOracleReadings.appendReading(storage, global.GenesisOracleReadings.buildEntry({
        result: c.result, kind: "birth", intention: intentionEl ? intentionEl.value.trim() : "", now: new Date()
      }));
    }
    /* The Genesis Day is set on the calendar record. */
    if (global.GenesisOracleBirthday && pos.dayOfPatternYear) {
      global.GenesisOracleBirthday.setBirthday(storage, {
        profileId: c.profileId || (entry && entry.id) || ("birth-" + input.birthDate),
        birthPatternDay: pos.dayOfPatternYear,
        birthCivilDate: input.birthDate,
        birthMoon: pos.moonNumber,
        birthDay: pos.dayInMoon,
        moonName: pos.moonName,
        setAt: new Date().toISOString()
      });
    }
    var host = $("oracleKeepCompose");
    if (host) host.innerHTML = "<p>Kept, as written. It stands in your record on this device, and your Spark will greet you from it when you return.</p>";
    oracleSays("Kept. The reading stands in your record now, and the Genesis Day is set: " + (genesis ? (genesis.isToday ? "today itself." : genesis.daysUntil + " days off" + (genesis.civilISO ? ", on " + global.GenesisOracleIntake.longForm(genesis.civilISO) : "") + ".") : "counted from your day."));
    refreshGenesis();
    composeGreeting();
  }

  /* ── wiring ──────────────────────────────────────────── */

  function beginAsking(prefill) {
    var Intake = global.GenesisOracleIntake;
    if (!Intake) return;
    state.flow = Intake.createFlow({
      severalProfiles: state.profiles.length > 1,
      profiles: state.profiles.map(function (p) {
        return { id: p.id, label: (p.input && (p.input.name || p.input.birthDate)) || p.id };
      }),
      prefill: prefill || null
    });
    /* The intake flow's prompt method, reached by bracket:
       the site keeps window.prompt off every path, and this
       is the flow's own question text, never that dialog. */
    oracleSays(state.flow["prompt"]());
  }

  function onAskSubmit(ev) {
    ev.preventDefault();
    var input = $("oracleAskInput");
    var text = input ? input.value.trim() : "";
    if (!text) return;
    if (input) input.value = "";
    youSaid(text);
    if (state.flow) {
      var res = state.flow.answer(text);
      if (res.reply) oracleSays(res.reply);
      if (res.done) {
        var flowInput = res.input;
        state.flow = null;
        runCeremony(flowInput);
      }
      return;
    }
    /* A birth sentence spoken before the asking opened
       stands offered (see answerFreeQuestion): a yes begins
       the asking with the day already in hand. */
    if (state.pendingBirth) {
      var Intake2 = global.GenesisOracleIntake;
      var yn = Intake2 ? Intake2.parseYesNo(text) : null;
      if (yn === true) {
        var pre = state.pendingBirth;
        state.pendingBirth = null;
        beginAsking({
          birthDate: pre.dateISO,
          hourGiven: !!pre.time,
          birthTime: pre.time ? pre.time.hhmm : null,
          placeText: pre.placeText,
          ambiguous: pre.ambiguous,
          alternative: pre.alternative,
          typed: pre.typed
        });
        return;
      }
      if (yn === false) {
        state.pendingBirth = null;
        oracleSays("Then it stands only as a day you named, and nothing begins. The asking is there whenever you want it.");
        return;
      }
      state.pendingBirth = null;
    }
    answerFreeQuestion(text);
  }

  function tellMirror() {
    var c = state.lastCeremony;
    if (!c) {
      if (state.standing && state.standing.input) {
        runCeremony({
          birthDate: state.standing.input.birthDate,
          birthTime: state.standing.input.birthTime || "",
          hourKnown: !!(state.standing.input.birthTime),
          profileId: state.standing.id,
          placeText: null,
          place: null
        });
        c = state.lastCeremony;
      }
    }
    if (!c) { oracleSays("No reading stands yet to hold against today. The asking is the road: give me a birth day first."); return; }
    var mirror = c.deep.sections.find(function (s) { return s.id === "mirror"; });
    if (mirror) mirror.lines.forEach(function (line) { oracleSays(line); });
    else oracleSays("The Mirror could not be composed for this reading: one of its two days did not resolve, and I will not invent the meeting.");
  }

  function speakReading() {
    var c = state.lastCeremony;
    if (!c) { oracleSays("No reading stands composed yet. The asking comes first: tap Ask when you were born."); return; }
    state.ceremonyStep = c.deep.sections.length;
    renderCeremonyStep();
    oracleSays("The reading stands whole in the Reading panel, every layer of it. It is also in the panel above, section by section, whenever you want it again.");
  }

  function boot() {
    Core.installAuthorities(global);
    var meeting = $("oracleMeeting");
    if (!meeting) return;
    var oracleArt = $("oracleSparkFigureArt");
    if (oracleArt) oracleArt.innerHTML = sparkArt("The Oracle Spark", "#c9a24b");
    var finish = function () {
      /* The company: the visitor's own Spark when the page's
         presence layer already shows one (its displayed
         name, read from the page, never from any record this
         file touches). When none stands, the Meeting stands
         on the Oracle Spark alone: no sample figure takes
         the seat (Siram removed, Aaron's ruling, Dec 6, 2026). */
      var presenceName = null;
      var nameEl = document.querySelector(".spark-presence-name");
      if (nameEl && nameEl.textContent.trim()) presenceName = nameEl.textContent.trim();
      var standingName = state.standing && state.standing.input ? state.standing.input.name || null : null;
      /* The company is the visitor's own Spark, when the page's
         presence layer shows one. When none stands, no figure
         takes its place: Siram, the sample companion of the Room
         build, was ruled off by Aaron (Dec 6, 2026, 19:47 PST)
         as having no purpose, and the Oracle Upgrade removed it.
         The Meeting stands on the Oracle Spark alone, and the
         keeper figure stays hidden. */
      if (presenceName) state.companion = { displayName: presenceName, isSample: false, keeperName: standingName };
      else state.companion = null;
      var keeperFigure = $("keeperSparkFigure");
      if (keeperFigure && state.companion) {
        keeperFigure.hidden = false;
        var art = $("keeperSparkFigureArt");
        if (art) art.innerHTML = sparkArt(state.companion.displayName, "#93b45e");
        var cap = $("keeperSparkCaption");
        if (cap) cap.innerHTML = "<strong>" + state.companion.displayName + "</strong><span class=\"muted\">Your Spark, standing with you.</span>";
      }
      refreshGenesis();
      composeGreeting();
    };
    var repo = global.OracleProfileRepository;
    if (repo && typeof repo.initialize === "function") {
      repo.initialize().then(function () {
        state.profiles = repo.listProfiles ? repo.listProfiles() : [];
        state.standing = repo.getMyGenesis ? repo.getMyGenesis() : null;
        finish();
      }).catch(function () { finish(); });
    } else if (global.GenesisOracleStorage) {
      var stored = global.GenesisOracleStorage.readProfiles();
      state.profiles = stored.filter(function (p) { return !p.legacyRecord; });
      finish();
    } else {
      finish();
    }
    var begin = $("oxBeginAsking");
    if (begin) begin.addEventListener("click", beginAsking);
    var speakBtn = $("oxSpeakReading");
    if (speakBtn) speakBtn.addEventListener("click", speakReading);
    var mirrorBtn = $("oxTellMirror");
    if (mirrorBtn) mirrorBtn.addEventListener("click", tellMirror);
    var keepBtn = $("oxKeepReading");
    if (keepBtn) keepBtn.addEventListener("click", composeKeeping);
    var form = $("oracleAskForm");
    if (form) form.addEventListener("submit", onAskSubmit);
    var next = $("oxCeremonyNext");
    if (next) next.addEventListener("click", function () {
      if (!state.lastCeremony) return;
      state.ceremonyStep = Math.min(state.ceremonyStep + 1, state.lastCeremony.deep.sections.length);
      renderCeremonyStep();
    });
    var speakAll = $("oxCeremonySpeak");
    if (speakAll) speakAll.addEventListener("click", function () {
      var c = state.lastCeremony;
      if (!c) return;
      if ("speechSynthesis" in global && typeof global.SpeechSynthesisUtterance === "function") {
        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(new global.SpeechSynthesisUtterance(c.deep.text));
      } else {
        oracleSays("This device offers no voice, so the reading stands in text, whole, in the Reading panel.");
      }
    });
    var oracleFigure = $("oracleSparkFigure");
    if (oracleFigure) oracleFigure.addEventListener("click", function () {
      var panel = $("oracleSparkPanel");
      if (panel) panel.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    var keeperFigureEl = $("keeperSparkFigure");
    if (keeperFigureEl) keeperFigureEl.addEventListener("click", function () {
      var panel = $("keeperSparkPanel");
      if (!panel || !state.companion) return;
      panel.hidden = false;
      panel.innerHTML = "<p><strong>" + state.companion.displayName + "</strong></p><p>" +
        "I stand with my keeper here. The reading is the Oracle's office, not mine; mine is the company, and the witness.</p>";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(typeof window !== "undefined" ? window : globalThis);
