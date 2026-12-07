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

   THE SENTENCE-WISE ASKING (the Oracle Upgrade, Dec 6,
   2026): the asking reads a whole sentence, not only a
   bare date. "I was born march 9th 1988" reads as March 9,
   1988; a place and an hour riding in the same sentence
   are lifted out as givens and carried to the read-back,
   and the beats they answer are not asked again. A date
   whose shape is complete but whose day does not exist
   is refused WITH its reason, and the nearest real days
   are offered. A day given with no year is not refused:
   the year is asked as its own small beat. A slash date
   that reads two ways is read the American way, month
   first, and the read-back names the other reading aloud,
   so the keeper's ear can catch it.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var MONTH_LOOKUP = {};
  MONTHS.forEach(function (m, i) { MONTH_LOOKUP[m.toLowerCase()] = i + 1; MONTH_LOOKUP[m.slice(0, 3).toLowerCase()] = i + 1; });
  MONTH_LOOKUP.sept = 9; // "Sept" is how September is most often shortened in speech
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
    // Year first, month named: "1988 March 9", "1988, March the 9th"
    m = /^(\d{4})\s*,?\s+([A-Za-z]+)\.?\s+(?:the\s+)?(\d{1,2}(?:st|nd|rd|th)?|[A-Za-z-]+)$/.exec(t);
    if (m && MONTH_LOOKUP[m[2].toLowerCase()]) {
      var yfDay = /^\d/.test(m[3]) ? Number(m[3].replace(/\D/g, "")) : wordsToNumber(m[3]);
      if (yfDay == null) return null;
      return makeDate(Number(m[1]), MONTH_LOOKUP[m[2].toLowerCase()], yfDay);
    }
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

  /* diagnoseDate(text) → { month, day, year, daysInMonth,
     nearest: [iso, iso] } | null. Fires only when a date's
     shape is complete, month, day and year all standing,
     and the day does not exist in that month (February 30).
     The nearest real days are the month's own last day and
     the day the count rolls to in the month after, so the
     refusal can offer them by name. The pinned contract
     stands: parseBirthDate still returns null for the same
     text; this only explains why. */
  function diagnoseDate(text) {
    var t = String(text || "").trim();
    if (!t) return null;
    var month = null, day = null, year = null, m;
    m = /\b([A-Za-z]+)\.?\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s*,?\s+(\d{4})\b/.exec(t);
    if (m && MONTH_LOOKUP[m[1].toLowerCase()]) { month = MONTH_LOOKUP[m[1].toLowerCase()]; day = Number(m[2]); year = Number(m[3]); }
    if (month == null) {
      m = /\b(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+)\.?\s*,?\s+(\d{4})\b/.exec(t);
      if (m && MONTH_LOOKUP[m[2].toLowerCase()]) { month = MONTH_LOOKUP[m[2].toLowerCase()]; day = Number(m[1]); year = Number(m[3]); }
    }
    if (month == null) {
      m = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/.exec(t);
      if (m) { month = Number(m[1]); day = Number(m[2]); year = Number(m[3]); }
    }
    if (month == null) {
      m = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(t);
      if (m) { year = Number(m[1]); month = Number(m[2]); day = Number(m[3]); }
    }
    if (month == null || month < 1 || month > 12 || !(year >= 100 && year <= 9999) || !(day >= 1)) return null;
    var dim = daysInMonth(year, month);
    if (day <= dim) return null;
    var clamp = makeDate(year, month, dim);
    var rollIso = new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
    return { month: month, day: day, year: year, daysInMonth: dim, nearest: [clamp.iso, rollIso] };
  }

  /* extractAsking(text): the sentence scanner. A birth
     sentence is read whole: the day wherever it stands in
     the sentence, and the place and the hour, when they
     ride along, lifted out as givens. Returns {
       date: {year, month, day, iso} | null,
       partial: { month, day } | null,
       impossible: diagnoseDate result | null,
       placeText: string | null,
       timeText: string | null,
       time: parsed hour | null,
       ambiguous: boolean, alternative: iso | null } */
  function extractAsking(text) {
    var t = String(text || "").trim();
    var out = { date: null, partial: null, impossible: null, placeText: null, timeText: null, time: null, ambiguous: false, alternative: null };
    if (!t) return out;
    var dateSpan = null, timeSpan = null;

    // Slash dates first, anywhere in the sentence: ambiguity
    // lives here, and the whole-string shortcut below would
    // swallow the flag (the bare parser reads a slash date
    // the same US way, but it cannot name the other reading).
    var sm = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/.exec(t);
    if (sm) {
      var sy = expandYear(Number(sm[3]));
      var first = makeDate(sy, Number(sm[1]), Number(sm[2]));
      if (first) {
        out.date = first;
        dateSpan = [sm.index, sm.index + sm[0].length];
        var swapped = makeDate(sy, Number(sm[2]), Number(sm[1]));
        if (swapped && swapped.iso !== first.iso) { out.ambiguous = true; out.alternative = swapped.iso; }
      }
    }
    // The whole string next, exactly as the standing parser reads it.
    if (!out.date) {
      var whole = parseBirthDate(t);
      if (whole) { out.date = whole; dateSpan = [0, t.length]; }
    }
    // ISO anywhere in the sentence.
    if (!out.date) {
      var im = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(t);
      if (im) {
        var isoDate = makeDate(Number(im[1]), Number(im[2]), Number(im[3]));
        if (isoDate) { out.date = isoDate; dateSpan = [im.index, im.index + im[0].length]; }
      }
    }
    // Month-name dates: token windows around a month word,
    // longest reading wins ("I was born march 9th 1988").
    if (!out.date) {
      var tokens = t.split(/\s+/);
      var offsets = [], pos = 0;
      tokens.forEach(function (tok) { var at = t.indexOf(tok, pos); offsets.push(at); pos = at + tok.length; });
      var best = null;
      for (var i = 0; i < tokens.length; i++) {
        var word = tokens[i].replace(/^[^A-Za-z]+|[^A-Za-z.]+$/g, "").replace(/\.$/, "").toLowerCase();
        if (!MONTH_LOOKUP[word]) continue;
        for (var start = Math.max(0, i - 3); start <= i; start++) {
          for (var end = tokens.length; end >= i + 2; end--) {
            var d = parseBirthDate(tokens.slice(start, end).join(" "));
            if (d && (!best || end - start > best.len)) best = { date: d, start: start, end: end, len: end - start };
          }
        }
      }
      if (best) {
        out.date = best.date;
        dateSpan = [offsets[best.start], offsets[best.end - 1] + tokens[best.end - 1].length];
      }
    }
    // No date: an unreal day with a complete shape, or a day
    // standing with no year anywhere in the sentence.
    if (!out.date) {
      out.impossible = diagnoseDate(t);
      if (!out.impossible) {
        var pMonth = null, pDay = null, pm;
        pm = /\b([A-Za-z]+)\.?\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\b/.exec(t);
        if (pm && MONTH_LOOKUP[pm[1].toLowerCase()]) { pMonth = MONTH_LOOKUP[pm[1].toLowerCase()]; pDay = Number(pm[2]); }
        if (pMonth == null) {
          pm = /\b(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]+)\b/.exec(t);
          if (pm && MONTH_LOOKUP[pm[2].toLowerCase()]) { pMonth = MONTH_LOOKUP[pm[2].toLowerCase()]; pDay = Number(pm[1]); }
        }
        if (pMonth != null && pDay >= 1 && pDay <= 31 && !/\b\d{4}\b/.test(t) && !/\b\d{1,2}\/\d{1,2}\//.test(t)) {
          out.partial = { month: pMonth, day: pDay };
        }
      }
    }
    // The hour, when it rides along in the same sentence.
    var timeMatch = /\b(\d{1,2}:\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm)|\d{1,2}\s+(?:in the\s+)?(?:afternoon|evening|morning)|\d{1,2}\s+in the\s+night|noon|midday|midnight)\b/i.exec(t);
    if (timeMatch) {
      var parsedTime = parseBirthTime(timeMatch[0]);
      var tSpan = [timeMatch.index, timeMatch.index + timeMatch[0].length];
      var overlaps = dateSpan && tSpan[0] < dateSpan[1] && tSpan[1] > dateSpan[0];
      if (parsedTime && parsedTime.hhmm && !overlaps) {
        out.time = parsedTime; out.timeText = timeMatch[0]; timeSpan = tSpan;
      }
    }
    // The place, when it rides along: the words after "in",
    // cut by the date's and the hour's own words and by the
    // sentence's end. A time idiom ("in the afternoon") is
    // not a place.
    var lower = t.toLowerCase();
    var inAt = -1, searchFrom = 0;
    while (searchFrom < lower.length) {
      var foundIn = lower.indexOf(" in ", searchFrom);
      if (foundIn < 0) break;
      var restAfter = t.slice(foundIn + 4);
      if (/^(the\s+)?(afternoon|evening|morning|night)\b/i.test(restAfter)) { searchFrom = foundIn + 4; continue; }
      if (dateSpan && foundIn >= dateSpan[0] && foundIn < dateSpan[1]) { searchFrom = foundIn + 4; continue; }
      inAt = foundIn; break;
    }
    if (inAt >= 0) {
      var placeStart = inAt + 4;
      var placeEnd = t.length;
      [dateSpan, timeSpan].forEach(function (span) { if (span && span[0] > placeStart && span[0] < placeEnd) placeEnd = span[0]; });
      var placeText = t.slice(placeStart, placeEnd).replace(/[\s.,;:!?]+$/, "").replace(/\s+(at|on)\s*$/i, "").trim();
      if (placeText && placeText.length <= 60 && !/\d{4}/.test(placeText)) out.placeText = placeText;
    }
    return out;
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
     Beats: date → (year, only when a day arrives with no
     year) → hour → whose (only when several profiles
     stand) → place → whose ground (only when the name
     stands on more than one far-apart place) → confirm →
     done. A "no" at confirm returns to the day beat. The
     flow holds inputs as given, separate from any
     version-stamped result. Givens, a place or hour that
     rode in the same sentence as the day, or a prefill
     handed in at creation, settle their beats before the
     flow opens, and those beats are not asked again. */
  function createFlow(opts) {
    opts = opts || {};
    var several = !!opts.severalProfiles;
    var profiles = Array.isArray(opts.profiles) ? opts.profiles : [];
    var gazetteer = gazetteerOf(opts);
    var input = { birthDate: null, birthTime: null, hourKnown: false, profileId: null, placeText: null, place: null };
    var placeCandidates = null;
    var ambiguityNote = null;   // { typed, readAs, alternative } for a two-way slash date
    var partialDay = null;      // { month, day } while the year beat stands open
    var hourSettled = false, placeSettled = false, placeAmbiguousPending = false;
    var step = "date";

    function settlePlaceFromText(text) {
      input.placeText = text;
      input.place = null;
      var found = null;
      try { found = gazetteer ? gazetteer.resolve(text) : null; } catch (e) { found = null; }
      if (found && found.status === "ambiguous" && Array.isArray(found.candidates) && found.candidates.length > 1) {
        placeCandidates = found.candidates;
        placeAmbiguousPending = true;
        placeSettled = false;
        return;
      }
      if (found && found.status === "resolved" && found.place) input.place = found.place;
      placeSettled = true;
      placeAmbiguousPending = false;
    }
    function placeStep() { return placeSettled ? "confirm" : (placeAmbiguousPending ? "placewhich" : "place"); }
    function afterHour() { return several ? "whose" : placeStep(); }
    function afterDate() { return hourSettled ? afterHour() : "hour"; }
    function givensNote(ex) {
      var notes = [];
      if (ex.time && ex.time.hhmm) notes.push("The hour rides with it, as given: " + input.birthTime + ".");
      if (ex.placeText) notes.push("The place rides with it, as given: " + ex.placeText + ".");
      return notes.length ? " " + notes.join(" ") : "";
    }
    function impossibleLine(im) {
      return MONTHS[im.month - 1] + " " + im.day + " does not stand in " + im.year + ": " + MONTHS[im.month - 1] + " had " + im.daysInMonth + " days that year. The nearest real days are " + longForm(im.nearest[0]) + " and " + longForm(im.nearest[1]) + ". If one of those is your day, type it in full.";
    }

    function prompt() {
      if (step === "date") return "When were you born? Type the day like you would say it: March 3, 1991, or 3/3/91. I will read it back in full before anything is kept.";
      if (step === "year") return "I have " + MONTHS[partialDay.month - 1] + " " + partialDay.day + ". What year? Type it as a number, like 1988, or say it: nineteen eighty-eight.";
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
      if (ambiguityNote) parts.push("You typed the day as " + ambiguityNote.typed + "; I read the numbers the American way, month first, as " + longForm(ambiguityNote.readAs) + ". If you meant " + longForm(ambiguityNote.alternative) + ", say no here and type the day in words.");
      parts.push("Is this right? Say yes, and the ceremony begins. Say no, and we go back to the day.");
      return parts.join(" ");
    }

    function answer(text) {
      var t = String(text || "").trim();
      if (step === "date") {
        var ex = extractAsking(t);
        if (ex.date) {
          input.birthDate = ex.date.iso;
          if (ex.ambiguous) ambiguityNote = { typed: t, readAs: ex.date.iso, alternative: ex.alternative };
          if (ex.time && ex.time.hhmm) { input.birthTime = ex.time.hhmm; input.hourKnown = true; hourSettled = true; }
          if (ex.placeText) settlePlaceFromText(ex.placeText);
          step = afterDate();
          return { ok: true, reply: "Born " + longForm(ex.date.iso) + ", a " + weekdayOf(ex.date.iso) + "." + givensNote(ex) + " " + prompt(), step: step };
        }
        if (ex.partial) {
          partialDay = ex.partial;
          if (ex.time && ex.time.hhmm) { input.birthTime = ex.time.hhmm; input.hourKnown = true; hourSettled = true; }
          if (ex.placeText) settlePlaceFromText(ex.placeText);
          step = "year";
          return { ok: true, reply: prompt(), step: step };
        }
        if (ex.impossible) return { ok: false, reply: impossibleLine(ex.impossible), step: step };
        return { ok: false, reply: "I could not find a birth day in that. Give me the day in any of these forms: March 3, 1991; 3/3/91; the third of March, ninety-one. If the day itself is wrong, the reading would be wrong, so I will not guess at it.", step: step };
      }
      if (step === "year") {
        var yv = /^\d{2,4}$/.test(t) ? expandYear(Number(t)) : parseSpokenYear(t);
        if (yv == null) return { ok: false, reply: "I could not read that as a year. Type it as a number, like 1988, or say it: nineteen eighty-eight.", step: step };
        var built = makeDate(yv, partialDay.month, partialDay.day);
        if (!built) {
          var dimY = daysInMonth(yv, partialDay.month);
          var badLine = impossibleLine({ month: partialDay.month, day: partialDay.day, year: yv, daysInMonth: dimY, nearest: [makeDate(yv, partialDay.month, dimY).iso, new Date(Date.UTC(yv, partialDay.month - 1, partialDay.day)).toISOString().slice(0, 10)] });
          partialDay = null;
          step = "date";
          return { ok: false, reply: badLine + " Type your day again in full.", step: step };
        }
        input.birthDate = built.iso;
        partialDay = null;
        step = afterDate();
        return { ok: true, reply: "Born " + longForm(built.iso) + ", a " + weekdayOf(built.iso) + ". " + prompt(), step: step };
      }
      if (step === "hour") {
        var parsed = parseBirthTime(t);
        if (!parsed) return { ok: false, reply: "I could not read that as an hour. Say it plainly, like 3 in the afternoon, or say unknown, and unknown will stand.", step: step };
        if (parsed.unknown) { input.birthTime = null; input.hourKnown = false; }
        else { input.birthTime = parsed.hhmm; input.hourKnown = true; }
        hourSettled = true;
        step = afterHour();
        return { ok: true, reply: (parsed.unknown ? "The hour stands as unknown. " : "The hour stands as " + input.birthTime + ". ") + prompt(), step: step };
      }
      if (step === "whose") {
        var idx = Number(t.replace(/\D/g, "")) - 1;
        if (!(idx >= 0 && idx < profiles.length)) return { ok: false, reply: "Answer with the number of the profile. " + prompt(), step: step };
        input.profileId = profiles[idx].id;
        step = placeStep();
        return { ok: true, reply: step === "confirm" ? confirmLine() : prompt(), step: step };
      }
      if (step === "place") {
        if (/^(skip|no|none|pass)$/i.test(t)) {
          input.placeText = null;
          input.place = null;
          placeSettled = true;
          step = "confirm";
          return { ok: true, reply: confirmLine(), step: step };
        }
        settlePlaceFromText(t);
        step = placeStep();
        return { ok: true, reply: step === "confirm" ? confirmLine() : prompt(), step: step };
      }
      if (step === "placewhich") {
        if (/^(none|none of these|neither|skip|no|pass)$/i.test(t)) {
          input.place = null;
          placeCandidates = null;
          placeSettled = true;
          placeAmbiguousPending = false;
          step = "confirm";
          return { ok: true, reply: confirmLine(), step: step };
        }
        var pidx = Number(t.replace(/\D/g, "")) - 1;
        if (!(placeCandidates && pidx >= 0 && pidx < placeCandidates.length)) {
          return { ok: false, reply: "Answer with the number of the place, or say none of these. " + prompt(), step: step };
        }
        input.place = placeCandidates[pidx];
        placeCandidates = null;
        placeSettled = true;
        placeAmbiguousPending = false;
        step = "confirm";
        return { ok: true, reply: confirmLine(), step: step };
      }
      if (step === "confirm") {
        var yn = parseYesNo(t);
        if (yn === null) return { ok: false, reply: "Say yes, and the ceremony begins. Say no, and we go back to the day.", step: step };
        if (yn === false) {
          input = { birthDate: null, birthTime: null, hourKnown: false, profileId: null, placeText: null, place: null };
          placeCandidates = null;
          ambiguityNote = null;
          partialDay = null;
          hourSettled = false; placeSettled = false; placeAmbiguousPending = false;
          step = "date";
          return { ok: true, reply: "Then nothing stands, and we begin again. " + prompt(), step: step };
        }
        step = "done";
        return { ok: true, done: true, reply: "Then the ceremony begins.", step: step, input: Object.assign({}, input) };
      }
      return { ok: false, reply: "", step: step };
    }

    /* A prefill handed in at creation: a birth sentence the
       visitor spoke before the asking opened. The day stands
       already; the hour and the place ride as givens exactly
       as if they had been lifted from the asking's own first
       sentence, and the flow opens at the first beat still
       unanswered. */
    var pre = opts.prefill || null;
    if (pre && pre.birthDate && parseBirthDate(pre.birthDate)) {
      input.birthDate = pre.birthDate;
      if (pre.ambiguous && pre.alternative) ambiguityNote = { typed: pre.typed || pre.birthDate, readAs: pre.birthDate, alternative: pre.alternative };
      if (pre.hourGiven) {
        hourSettled = true;
        if (pre.birthTime) { input.birthTime = pre.birthTime; input.hourKnown = true; }
      }
      if (pre.place) { input.place = pre.place; input.placeText = pre.placeText || null; placeSettled = true; }
      else if (pre.placeText) settlePlaceFromText(pre.placeText);
      step = afterDate();
    }

    return {
      get step() { return step; },
      get input() { return Object.assign({}, input); },
      prompt: prompt,
      answer: answer
    };
  }

  var api = { parseBirthDate: parseBirthDate, parseBirthTime: parseBirthTime, parseYesNo: parseYesNo, longForm: longForm, weekdayOf: weekdayOf, createFlow: createFlow, extractAsking: extractAsking, diagnoseDate: diagnoseDate };
  global.GenesisOracleIntake = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
