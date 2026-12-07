/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE ASKING (Dec 5, 2026)

   The only asking in the experience (Aaron, Dec 5, 2026,
   23:10 PST): the birth date, typed like normal. No name is
   asked, ever. The intake reads what a person actually
   types — "March 3rd, 1991", "3/3/91", "the third of March,
   ninety-one" — and reads it back in full words before
   anything is kept, because the full read-back is the guard:
   a misread year or day is caught by the keeper's own ear,
   not by a silent repair. A date that does not exist
   (February 30) is refused, never repaired into a claim.

   The hour is asked and free to be unknown: unknown is kept
   as unknown, never filled in. The birthplace is asked and
   optional. Where several profiles stand, the Oracle asks
   whose birth it is reading — a profile question, not a
   name-asking. Only a yes at the read-back opens the
   ceremony; a no returns to the day beat.

   THE PLACE AND ITS GROUND (Dec 6, 2026): a place given by
   name is carried to the gazetteer (oracle-gazetteer.js),
   which knows the ground of well-known places. Resolved,
   the place rides the input as coordinates, and the sky
   is read from that ground. A name standing on more than
   one far-apart place is never guessed between: the flow
   asks which ground, by number, before the read-back. A
   name the gazetteer does not know stands as given, with
   no coordinates, and the read-back says the sky will be
   read without a horizon. The place as typed is always
   kept beside whatever the gazetteer found, so nothing
   the visitor said is silently replaced.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTH_LOOKUP = {};
  MONTHS.forEach(function (m, i) { MONTH_LOOKUP[m.toLowerCase()] = i + 1; MONTH_LOOKUP[m.slice(0, 3).toLowerCase()] = i + 1; });
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  var ONES = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var ORDINALS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };

  function wordsToNumber(text) {
    var words = String(text || "").toLowerCase().replace(/[-,]/g, " ").split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    var total = 0, current = 0, seen = false;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (w === "and") continue;
      if (ONES[w] != null) { current += ONES[w]; seen = true; }
      else if (ORDINALS[w] != null) { current += ORDINALS[w]; seen = true; }
      else if (TENS[w] != null) { current += TENS[w]; seen = true; }
      else if (w === "hundred") { current = (current || 1) * 100; seen = true; }
      else if (w === "thousand") { total += (current || 1) * 1000; current = 0; seen = true; }
      else return null;
    }
    return seen ? total + current : null;
  }

  /* A spoken year: "ninety-one" (after a century word),
     "nineteen ninety-one", "two thousand", "two thousand
     and seven". With a century word present the pair joins;
     a bare two-part year under a hundred reads as its own
     century by the two-digit rule. */
  function parseSpokenYear(text) {
    var t = String(text || "").trim().toLowerCase();
    if (!t) return null;
    var m = /^(nineteen|eighteen|twenty)\s+(.+)$/.exec(t);
    if (m) {
      var rest = wordsToNumber(m[2]);
      if (rest == null || rest > 99) return null;
      var century = m[1] === "nineteen" ? 1900 : m[1] === "eighteen" ? 1800 : 2000;
      return century + rest;
    }
    var n = wordsToNumber(t);
    if (n == null) return null;
    if (n >= 1000) return n;
    if (n > 0 && n < 100) return n >= 30 ? 1900 + n : 2000 + n;
    return n || null;
  }

  function daysInMonth(year, month) {
    return [31, (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  }

  function makeDate(year, month, day) {
    if (!year || year < 100 || year > 9999) return null;
    if (!month || month < 1 || month > 12) return null;
    if (!day || day < 1 || day > daysInMonth(year, month)) return null;
    var iso = year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    return { year: year, month: month, day: day, iso: iso };
  }

  function expandYear(y) {
    if (y >= 100) return y;
    return y >= 30 ? 1900 + y : 2000 + y;
  }

  /* parseBirthDate(text) → { year, month, day, iso } | null */
  function parseBirthDate(text) {
    var t = String(text || "").trim();
    if (!t) return null;
    var m;
    // ISO: 1991-03-03
    m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
    if (m) return makeDate(Number(m[1]), Number(m[2]), Number(m[3]));
    // Slashes: 3/3/91 or 3/3/1991 (month first, as typed in the US)
    m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(t);
    if (m) return makeDate(expandYear(Number(m[3])), Number(m[1]), Number(m[2]));
    // Month name, numeric or ordinal day, numeric or spoken year:
    // "March 3, 1991", "March 3rd, 1991", "March the third, nineteen ninety-one"
    m = /^([A-Za-z]+)\.?\s+(?:the\s+)?(\d{1,2}(?:st|nd|rd|th)?|[A-Za-z-]+)(?:\s*,?\s+(.+))?$/.exec(t);
    if (m && MONTH_LOOKUP[m[1].toLowerCase()]) {
      var month = MONTH_LOOKUP[m[1].toLowerCase()];
      var day = /^\d/.test(m[2]) ? Number(m[2].replace(/\D/g, "")) : wordsToNumber(m[2]);
      var year = null;
      if (m[3]) year = /^\d+$/.test(m[3].trim()) ? expandYear(Number(m[3].trim())) : parseSpokenYear(m[3]);
      if (day == null || year == null) return null;
      return makeDate(year, month, day);
    }
    // Day first: "the third of March, ninety-one", "3 March 1991"
    m = /^(?:the\s+)?(\d{1,2}(?:st|nd|rd|th)?|[A-Za-z-]+)\s+(?:of\s+)?([A-Za-z]+)\.?(?:\s*,?\s+(.+))?$/.exec(t);
    if (m && MONTH_LOOKUP[m[2].toLowerCase()]) {
      var month2 = MONTH_LOOKUP[m[2].toLowerCase()];
      var day2 = /^\d/.test(m[1]) ? Number(m[1].replace(/\D/g, "")) : wordsToNumber(m[1]);
      var year2 = null;
      if (m[3]) year2 = /^\d+$/.test(m[3].trim()) ? expandYear(Number(m[3].trim())) : parseSpokenYear(m[3]);
      if (day2 == null || year2 == null) return null;
      return makeDate(year2, month2, day2);
    }
    return null;
  }

  /* parseBirthTime(text) → { unknown: true } |
     { hhmm: "HH:MM" } | null (unreadable) */
  function parseBirthTime(text) {
    var t = String(text || "").trim().toLowerCase();
    if (!t) return null;
    if (/^(unknown|i don'?t know|not sure|no idea|dunno|none|skip)$/.test(t)) return { unknown: true };
    var m;
    m = /^(\d{1,2}):(\d{2})\s*(am|pm)?$/.exec(t);
    if (m) {
      var h = Number(m[1]), min = Number(m[2]);
      if (m[3] === "pm" && h < 12) h += 12;
      if (m[3] === "am" && h === 12) h = 0;
      if (h > 23 || min > 59) return null;
      return { hhmm: String(h).padStart(2, "0") + ":" + String(min).padStart(2, "0") };
    }
    m = /^(\d{1,2})\s*(am|pm)$/.exec(t);
    if (m) {
      var h2 = Number(m[1]);
      if (m[2] === "pm" && h2 < 12) h2 += 12;
      if (m[2] === "am" && h2 === 12) h2 = 0;
      if (h2 > 23) return null;
      return { hhmm: String(h2).padStart(2, "0") + ":00" };
    }
    m = /^(\d{1,2})\s*(?:in the|o'?clock in the)\s+(afternoon|evening|morning|night)$/.exec(t) || /^(\d{1,2})\s+(afternoon|evening|morning)$/.exec(t);
    if (m) {
      var h3 = Number(m[1]);
      if ((m[2] === "afternoon" || m[2] === "evening" || m[2] === "night") && h3 < 12) h3 += 12;
      if (h3 > 23) return null;
      return { hhmm: String(h3).padStart(2, "0") + ":00" };
    }
    if (t === "noon" || t === "midday") return { hhmm: "12:00" };
    if (t === "midnight") return { hhmm: "00:00" };
    return null;
  }

  function parseYesNo(text) {
    var t = String(text || "").trim().toLowerCase();
    if (/^(yes|yeah|yep|y|correct|that'?s right|right|it is|confirm|keep it|ok|okay|sure)$/.test(t)) return true;
    if (/^(no|nope|n|wrong|not right|incorrect|start over|again)$/.test(t)) return false;
    return null;
  }

  /* longForm("1991-03-03") → "March 3, 1991" */
  function longForm(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function weekdayOf(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return WEEKDAYS[d.getUTCDay()];
  }

  /* The gazetteer, reached the same way the sky reaches
     its engine: handed in per flow when a test or a page
     wants its own, else the standing global. Absent, every
     place stands as given and unresolved, exactly as the
     asking behaved before the gazetteer stood. */
  function gazetteerOf(opts) {
    if (opts && opts.gazetteer) return opts.gazetteer;
    return global.GenesisOracleGazetteer || null;
  }

  function placeLabel(place) {
    var G = global.GenesisOracleGazetteer;
    if (G && typeof G.label === "function") return G.label(place);
    return [place.name, place.region, place.country]
      .filter(function (p) { return p && p !== "United States"; })
      .join(", ");
  }

  /* ── the flow ────────────────────────────────────────────
     Beats: date → hour → whose (only when several profiles
     stand) → place → whose ground (only when the name
     stands on more than one far-apart place) → confirm →
     done. A "no" at confirm returns to the day beat. The
     flow holds inputs as given, separate from any
     version-stamped result. */
  function createFlow(opts) {
    opts = opts || {};
    var several = !!opts.severalProfiles;
    var profiles = Array.isArray(opts.profiles) ? opts.profiles : [];
    var gazetteer = gazetteerOf(opts);
    var input = { birthDate: null, birthTime: null, hourKnown: false, profileId: null, placeText: null, place: null };
    var placeCandidates = null;
    var step = "date";

    function prompt() {
      if (step === "date") return "When were you born? Type the day like you would say it: March 3, 1991, or 3/3/91. I will read it back in full before anything is kept.";
      if (step === "hour") return "And the hour, if you know it? An hour you are sure of sharpens the reading. If you do not know it, say so plainly, and the reading will say it worked without one. It will never be filled in for you.";
      if (step === "whose") return "More than one Genesis profile stands here. Whose birth am I reading? Answer with the number: " + profiles.map(function (p, i) { return (i + 1) + ". " + (p.label || p.id); }).join("  ");
      if (step === "place") return "And the place you were born, if you want the sky read from it? A place lets the reading say where the planets stood at dusk. It is optional: say skip, and the sky is read without a horizon.";
      if (step === "placewhich") return "More than one known place carries that name, and they stand far apart, so I will not guess between them. Which ground is yours? Answer with the number: " + (placeCandidates || []).map(function (p, i) { return (i + 1) + ". " + placeLabel(p); }).join("  ") + " Or say none of these, and the place stands as you gave it, with the sky read without a horizon.";
      if (step === "confirm") return confirmLine();
      return "";
    }

    function confirmLine() {
      var parts = [];
      parts.push("Here is what stands, read back in full. Born " + longForm(input.birthDate) + ", a " + weekdayOf(input.birthDate) + ".");
      parts.push(input.hourKnown ? "The hour stands as " + input.birthTime + ", as given." : "The hour stands as unknown, and the reading will say so.");
      if (input.place) parts.push("The place stands as " + placeLabel(input.place) + ", as given, and the sky will be read from that ground.");
      else if (input.placeText) parts.push("The place stands as " + input.placeText + ", as given. It stands in no list of known ground the Oracle carries, so the sky will be read without a horizon, and the reading will say so.");
      parts.push("Is this right? Say yes, and the ceremony begins. Say no, and we go back to the day.");
      return parts.join(" ");
    }

    function answer(text) {
      var t = String(text || "").trim();
      if (step === "date") {
        var d = parseBirthDate(t);
        if (!d) return { ok: false, reply: "I could not read that as a day that exists. Try it in full words: March 3, 1991. If the day itself is wrong, the reading would be wrong, so I will not guess at it.", step: step };
        input.birthDate = d.iso;
        step = "hour";
        return { ok: true, reply: "Born " + longForm(d.iso) + ", a " + weekdayOf(d.iso) + ". " + prompt(), step: step };
      }
      if (step === "hour") {
        var parsed = parseBirthTime(t);
        if (!parsed) return { ok: false, reply: "I could not read that as an hour. Say it plainly, like 3 in the afternoon, or say unknown, and unknown will stand.", step: step };
        if (parsed.unknown) { input.birthTime = null; input.hourKnown = false; }
        else { input.birthTime = parsed.hhmm; input.hourKnown = true; }
        step = several ? "whose" : "place";
        return { ok: true, reply: (parsed.unknown ? "The hour stands as unknown. " : "The hour stands as " + input.birthTime + ". ") + prompt(), step: step };
      }
      if (step === "whose") {
        var idx = Number(t.replace(/\D/g, "")) - 1;
        if (!(idx >= 0 && idx < profiles.length)) return { ok: false, reply: "Answer with the number of the profile. " + prompt(), step: step };
        input.profileId = profiles[idx].id;
        step = "place";
        return { ok: true, reply: prompt(), step: step };
      }
      if (step === "place") {
        if (/^(skip|no|none|pass)$/i.test(t)) {
          input.placeText = null;
          input.place = null;
          step = "confirm";
          return { ok: true, reply: confirmLine(), step: step };
        }
        input.placeText = t;
        input.place = null;
        var found = null;
        try { found = gazetteer ? gazetteer.resolve(t) : null; } catch (e) { found = null; }
        if (found && found.status === "resolved" && found.place) {
          input.place = found.place;
          step = "confirm";
          return { ok: true, reply: confirmLine(), step: step };
        }
        if (found && found.status === "ambiguous" && Array.isArray(found.candidates) && found.candidates.length > 1) {
          placeCandidates = found.candidates;
          step = "placewhich";
          return { ok: true, reply: prompt(), step: step };
        }
        step = "confirm";
        return { ok: true, reply: confirmLine(), step: step };
      }
      if (step === "placewhich") {
        if (/^(none|none of these|neither|skip|no|pass)$/i.test(t)) {
          input.place = null;
          placeCandidates = null;
          step = "confirm";
          return { ok: true, reply: confirmLine(), step: step };
        }
        var pidx = Number(t.replace(/\D/g, "")) - 1;
        if (!(placeCandidates && pidx >= 0 && pidx < placeCandidates.length)) {
          return { ok: false, reply: "Answer with the number of the place, or say none of these. " + prompt(), step: step };
        }
        input.place = placeCandidates[pidx];
        placeCandidates = null;
        step = "confirm";
        return { ok: true, reply: confirmLine(), step: step };
      }
      if (step === "confirm") {
        var yn = parseYesNo(t);
        if (yn === null) return { ok: false, reply: "Say yes, and the ceremony begins. Say no, and we go back to the day.", step: step };
        if (yn === false) {
          input = { birthDate: null, birthTime: null, hourKnown: false, profileId: null, placeText: null, place: null };
          placeCandidates = null;
          step = "date";
          return { ok: true, reply: "Then nothing stands, and we begin again. " + prompt(), step: step };
        }
        step = "done";
        return { ok: true, done: true, reply: "Then the ceremony begins.", step: step, input: Object.assign({}, input) };
      }
      return { ok: false, reply: "", step: step };
    }

    return {
      get step() { return step; },
      get input() { return Object.assign({}, input); },
      prompt: prompt,
      answer: answer
    };
  }

  var api = { parseBirthDate: parseBirthDate, parseBirthTime: parseBirthTime, parseYesNo: parseYesNo, longForm: longForm, weekdayOf: weekdayOf, createFlow: createFlow };
  global.GenesisOracleIntake = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
