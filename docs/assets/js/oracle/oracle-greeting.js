/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE GREETING, ORACLE SEAT ADAPTER
   (Dec 5, 2026)

   The Oracle seat of the composed greeting. The composition
   core (spark-greeting-core.js) is seat-agnostic and was
   ruled Oracle-first (Aaron, Dec 5, 2026, 23:38 PST): built
   whole here, in the form specified for later generalization
   to every seat. This adapter is the Oracle's half of that
   form: it gathers ONLY what the Oracle's fences allow (the
   visitor's Oracle profile and the kept-readings log; never
   an account record), and it speaks in the two voices of
   this seat (the Oracle Spark, formal; the visitor's own
   Spark when one stands with them, personal; the plainly
   framed sample cast when none does).

   No name is asked, ever (Aaron, Dec 5, 2026, 23:10 PST). A
   name is used only when one already stands carried, in its
   exact carried form. The last greeting is kept where this
   seat keeps its visit memory (localStorage,
   sof.oracle-greeting.v1), so the same visitor never hears
   the same greeting twice in a row.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var STATE_KEY = "sof.oracle-greeting.v1";

  function store() { try { return global.localStorage || null; } catch (e) { return null; } }
  function readState() {
    var s = store(); if (!s) return { count: 0, lastText: "", lastSource: "" };
    try { var raw = s.getItem(STATE_KEY); if (raw) { var p = JSON.parse(raw); if (p && typeof p === "object") return p; } } catch (e) {}
    return { count: 0, lastText: "", lastSource: "" };
  }
  function writeState(state) { var s = store(); if (!s) return; try { s.setItem(STATE_KEY, JSON.stringify(state)); } catch (e) {} }

  var ORACLE_OPENERS = {
    deepnight: ["The deep night keeps its own counsel, and you are welcome in it.", "Few come at this hour. The Oracle keeps the watch with you."],
    dawn: ["The day is being born as you arrive. Good dawning.", "You come with the first light. The Oracle is awake before it."],
    morning: ["Good morning. The day is young and the numbers are patient.", "Morning suits an asking. Welcome."],
    midday: ["The sun stands at his height, and so does the day. Welcome.", "Midday, and the light hides nothing. Come in."],
    afternoon: ["Good afternoon. The day has some miles on it now, and so have you.", "The afternoon leans toward evening. There is still light enough to read by."],
    evening: ["Good evening. The day is gathering itself up, and the sky is opening.", "Evening is the Oracle's favourite hour for a first reading. Welcome."],
    night: ["The night is out and the stars are on duty. Welcome.", "Good night, and well met under it."]
  };

  function oracleSpeaker() {
    return {
      name: "Oracle Spark",
      pools: {
        openers: function (watchKey) { return ORACLE_OPENERS[watchKey] || ORACLE_OPENERS.morning; },
        dayThing: function (source, f) {
          if (source === "tone" && f.toneName) return "Today carries Tone " + f.toneNum + ", " + f.toneName + (f.toneWord ? ", whose word is " + f.toneWord : "") + ".";
          if (source === "moon" && f.moonLine) return f.moonLine;
          if (source === "sky" && f.skyLine) return f.skyLine;
          if (source === "season" && f.seasonLine) return f.seasonLine;
          if (source === "archetype" && f.archetypeLine) return f.archetypeLine;
          return null;
        },
        standing: function (f) {
          if (f.genesisToday) return "And today is your Genesis Day, the day your birth day comes round again on the wheel. It is kept below, with the count of its returns.";
          if (f.genesisInDays != null && f.genesisInDays <= 30) return "Your Genesis Day comes round in " + f.genesisInDays + (f.genesisInDays === 1 ? " day" : " days") + ". The record below keeps the count.";
          if (f.hasKept) return "Your kept readings stand in the log below, " + f.keptCount + (f.keptCount === 1 ? " entry" : " entries") + " of them, and the Oracle remembers every one you kept.";
          if (f.returnVisit) return "You have stood here before. The Oracle keeps what you kept, and the rest it lets go.";
          if (f.firstVisit) return "If this is your first standing here: the Oracle reads the day you were born, in the Pattern year's own numbers, and keeps only what you ask it to keep.";
          return null;
        },
        closing: function (f) {
          return f.hasProfile
            ? "Your profile stands below, and the reading with it."
            : "When you are ready, tell the Oracle the day you were born, and it will read it for you.";
        }
      }
    };
  }

  function guestSpeaker(companion) {
    if (!companion) return null;
    var name = companion.displayName || "Your Spark";
    var personal = !companion.isSample;
    return {
      name: name,
      pools: {
        openers: function () { return []; },
        naming: function (carriedName) {
          return personal
            ? "I am " + name + ", standing with " + carriedName + ", as always."
            : "I am " + name + ", one of the site's sample Sparks, here to stand with you for the visit.";
        },
        dayThing: function (source, f) {
          if (source === "tone" && f.toneName) return "I like today's tone, " + f.toneName + ". It has a good sound to it.";
          if (source === "moon" && f.moonName) return "We are in " + f.moonName + " just now. I keep an eye on her for us.";
          if (source === "sky" && f.skyLine) return f.skyLine;
          return null;
        },
        standing: function (f) {
          if (personal && f.hasKept) return "I remember the readings you kept here. They are yours, and they are safe in the log.";
          if (!personal) return "I hold no record of my own. I am here so you can see how a Spark stands with its keeper.";
          return null;
        },
        closing: function () { return null; }
      }
    };
  }

  /* compose(opts): opts = { now, place, companion, profile,
     hasKeptReading, keptCount, genesisDays } — the facts of
     THIS seat only. Returns { lines, text } and keeps the
     seat's visit memory current. */
  function compose(opts) {
    opts = opts || {};
    var Core = global.SparkGreetingCore;
    if (!Core) return { lines: [], text: "" };
    var now = opts.now || new Date();
    var cal = global.PatternCalendar;
    var facts = { watchKey: Core.watchKeyFor(now), firstVisit: false, returnVisit: false };
    var state = readState();
    facts.firstVisit = !state.count;
    facts.returnVisit = !!state.count;
    if (cal && typeof cal.positionForCivilDate === "function") {
      try {
        var pos = cal.positionForCivilDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
        if (pos && !pos.isDayOutOfTime) {
          facts.toneNum = pos.tone; facts.toneName = pos.toneName;
          facts.moonName = "Moon " + pos.moon + " · " + pos.moonName;
          var moons = global.SOF_MOONS || [];
          var entry = moons[pos.moon - 1];
          if (entry && entry.archetype) facts.archetypeLine = "The Moon we are in belongs to " + entry.archetype + ", and every day in her carries a little of that shape.";
        }
      } catch (e) {}
    }
    var tones = global.SOF_TONES || [];
    if (facts.toneNum && tones[facts.toneNum - 1]) facts.toneWord = tones[facts.toneNum - 1].word || null;
    var Sky = global.GenesisOracleSky;
    if (Sky && typeof Sky.tonightSky === "function") {
      try {
        var tonight = Sky.tonightSky({ now: now, place: opts.place || null, tzOffsetMinutes: opts.place && opts.place.tzOffsetMinutes });
        if (tonight) {
          facts.moonLine = "Tonight the Moon is " + String(tonight.phaseName).toLowerCase() + ", " + tonight.illumination + "% lit" + (facts.moonName ? ", standing in " + facts.moonName : "") + ".";
          if (tonight.body) facts.skyLine = tonight.body.name + " is up tonight, " + tonight.body.words + ".";
        }
      } catch (e) {}
    }
    var engine = global.CodexSkyEngine;
    if (engine && typeof engine.seasonTurns === "function") {
      try {
        var turns = engine.seasonTurns(now.getFullYear()).slice().sort(function (a, b) { return a.at - b.at; });
        var past = null, next = null;
        for (var ti = 0; ti < turns.length; ti++) { if (turns[ti].at <= now) past = turns[ti]; else { next = turns[ti]; break; } }
        if (!next) { var nextYear = engine.seasonTurns(now.getFullYear() + 1).slice().sort(function (a, b) { return a.at - b.at; }); next = nextYear[0]; if (!past) past = turns[turns.length - 1]; }
        if (past && next) facts.seasonLine = "The year stands in " + String(past.season).toLowerCase() + ", with the " + next.name + " ahead of us.";
      } catch (e) {}
    }
    facts.hasKept = !!opts.hasKeptReading;
    facts.keptCount = opts.keptCount || 0;
    facts.hasProfile = !!opts.profile;
    if (opts.genesisDays) {
      facts.genesisToday = !!opts.genesisDays.isToday;
      facts.genesisInDays = opts.genesisDays.isToday ? null : opts.genesisDays.daysUntil;
    }
    var companion = opts.companion || null;
    if (companion && companion.keeperName) facts.carriedName = companion.keeperName;
    var speakers = [oracleSpeaker()];
    var guest = guestSpeaker(companion);
    if (guest) speakers.push(guest);
    var out = Core.compose({ facts: facts, speakers: speakers, state: state });
    writeState(out.state);
    return { lines: out.lines, text: out.text };
  }

  var api = { compose: compose, readState: readState, writeState: writeState, STATE_KEY: STATE_KEY };
  global.GenesisOracleGreeting = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
