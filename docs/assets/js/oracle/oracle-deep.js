/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE DEEP TELLING (rewritten in staging,
   Dec 6, 2026)

   The deep reading's composer: a birth-side sibling of the
   rework's oracle-fivefold module, the same five seats
   composed from the standing profile instead of from
   today's gate (design Part B, §B9 piece 1). Layers:
   B1 the day itself, B2 the Moon widened by the sky layer,
   B3 the five factors at paragraph length with the
   gathering under Consciousness, B4 the signature whole
   and the Seal presented, B5 the name (present only when
   a name stands on the profile, absent silently
   otherwise, per Aaron's correction of Dec 5, 2026,
   23:10 PST), B6 the Mirror at depth.

   THE ORACLE UPGRADE (Dec 6, 2026) adds, in the reading's
   own order: the count of your days (after the Moon,
   before the five factors), the Moon's-people composition
   and the tone-in-habits sentence inside their seats, the
   brightest body named in the sky's description movement,
   "The doing of it" as the reading's end (a fitted
   practice, the house breath, a watching brief), the
   return line (the Daily Mirror as a return, reckoned
   fresh at the visit), and the workings at the foot (the
   old Technical View as one gathering of trace rows).

   THE METHOD (Part B, §B0): a telling sentence is one
   that could only be said of this keeper. Every sentence
   here traces to a named value handed in on the profile,
   the record, the sky, or the comparison. A value that
   was not handed in is not approximated: its clause is
   left out, and the two standing gaps (the unknown hour,
   the unapplied Hebrew seat) are spoken inside the
   reading, in words. The composer reads and writes
   nothing: no record, no log, no account. It is a pure
   function of its inputs, so a standing profile re-speaks
   its telling word for word (Part B, §B7).

   HARD FRAME: mirror verbs only (shows, stands, answers
   to). Never proves, never "means you will". No health,
   luck, money, or future-telling. The reading labels
   itself a symbolic reading, a mirror, inside its own
   opening. The frame's line stands inside every telling:
   "This is the pattern as it stands today. The future is
   always changing. Come back, and we will read it again."

   THE PROFILE (inputs as given, separate from results,
   the Nov 24 law; every field optional but the position's
   Pattern Day, and every missing field narrows the
   telling honestly rather than breaking it):
     profile = {
       name,              // only when a name stands carried
                          // or on the profile; else absent
       intention,         // the keeper's own words, verbatim
       hourKnown,         // boolean
       hourGate,          // the hour gate's name, when known
       dayTelling,        // the day's own telling, when carried
       position: { civilLong, weekday, patternDay, moon,
                   moonName, moonDay, weekOfYear,
                   weekGate: { name, work },
                   archetype: { name, meaning },
                   dayElement, daysAfter },
       moon:     { num, name, element, frequencyHz,
                   essence, practice },
       tone:     { num, name, function, strength,
                   imbalance, question, grounding,
                   witnessPrompt },
       resonantSum,
       carrier:  { hz, meaning, reduction },
       livingLaw:{ name, mature, shadow },
       flamePath:{ name, meaning, practice },
       elementPair: { moonElement, dayElement,
                      relationship, label, explanation },
       nameSignature: { name, pythagorean: {sum, reduced},
                      a1z26: {sum, reduced},
                      words: [{word, pyth, a1z26}],
                      initials: {letters, sum, reduced},
                      dominant,
                      vowels: {sum, reduced},
                      consonants: {sum, reduced},
                      repeats: [{letter, count}],
                      missing: [n, ...],
                      resonance: { class, reasons: [],
                                   exactMatches: [] },
                      gatheredSeal, hebrew }
       life:     { birthISO, todayISO, ageYears, daysLived,
                   behind, nextISO, nextInDays, nextIsToday,
                   digitChain: [n, ...] }
                          // the life count (the Oracle
                          // Upgrade, Dec 6, 2026): civil days
                          // lived and Genesis returns,
                          // counted by the birthday record;
                          // absent, the count, return and
                          // workings strands narrow honestly
     }
   opts = {
     sky:        a GenesisOracleSky.birthSky result | null
     record:     { keptCount, sameMoonDay: [line, ...],
                   recurrences: [line, ...] } | null
     today:      { civilLong, patternDay, moon, moonName,
                   moonDay, archetypeName, toneNum,
                   toneName, toneQuestion, tonePractice,
                   weekGateName } | null
     comparison: { forward, back, agreements: [line, ...],
                   supportLine, frictionLine,
                   intentionLine } | null
     genesis:    { daysUntil, civilISO, isToday } | null
   }

   Returns { sections: [{ id, title, lines }], text,
             lights } where lights is the ceremony's
   light-strength table (design §B3): each factor light's
   strength taken from a named state of its own seat.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  var FRAME_LINE = "This is the pattern as it stands today. The future is always changing. Come back, and we will read it again.";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var ONES = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth"];
  var TENS = { 20: "twentieth", 30: "thirtieth", 40: "fortieth", 50: "fiftieth" };
  var TENS_PREFIX = { 20: "twenty", 30: "thirty", 40: "forty", 50: "fifty" };

  function ordinalWord(n) {
    if (n == null || !Number.isFinite(Number(n))) return null;
    n = Number(n);
    if (n >= 1 && n <= 19) return ONES[n - 1];
    if (n >= 20 && n <= 59) {
      var tens = Math.floor(n / 10) * 10, rest = n % 10;
      if (rest === 0) return TENS[tens] || null;
      return (TENS_PREFIX[tens] || "") + "-" + ONES[rest - 1];
    }
    return null;
  }

  function ordinal(n) {
    var w = ordinalWord(n);
    if (w) return w;
    if (n == null) return "";
    var s = String(n), last = n % 10, lastTwo = n % 100;
    var suffix = (last === 1 && lastTwo !== 11) ? "st" : (last === 2 && lastTwo !== 12) ? "nd" : (last === 3 && lastTwo !== 13) ? "rd" : "th";
    return s + suffix;
  }

  function longForm(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    return MONTHS[Number(m[2]) - 1] + " " + Number(m[3]) + ", " + m[1];
  }

  function digitReduce(n) {
    var v = Math.abs(Math.trunc(Number(n)));
    if (!Number.isFinite(v)) return null;
    while (v > 9) { v = String(v).split("").reduce(function (a, c) { return a + Number(c); }, 0); }
    return v;
  }

  function present(v) { return v !== null && v !== undefined && v !== ""; }
  function pushIf(lines, cond, line) { if (cond && line) lines.push(line); }

  /* Cardinal numbers in words, for the counts the upgrade
     speaks aloud ("thirty-eight times", "ninety-four days
     off"). Covers 0 to 999; past that the digits stand. */
  var CARD_ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  var CARD_TENS = { 20: "twenty", 30: "thirty", 40: "forty", 50: "fifty", 60: "sixty", 70: "seventy", 80: "eighty", 90: "ninety" };
  function numberWords(n) {
    n = Number(n);
    if (!Number.isFinite(n) || n < 0 || n > 999 || Math.trunc(n) !== n) return null;
    if (n < 20) return CARD_ONES[n];
    if (n < 100) {
      var t = Math.floor(n / 10) * 10, r = n % 10;
      return CARD_TENS[t] + (r ? "-" + CARD_ONES[r] : "");
    }
    var h = Math.floor(n / 100), rest = n % 100;
    return CARD_ONES[h] + " hundred" + (rest ? " " + numberWords(rest) : "");
  }
  function countWords(n) { var w = numberWords(n); return w != null ? w : String(n); }
  function capWords(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function withCommas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  /* The tone read against the resonant sum: the engine's
     own classes (design §B3): delta 0 convergent,
     2 or less near-harmonic, else divergent. */
  function toneSumRelation(toneNum, resonantSum) {
    if (!present(toneNum) || !present(resonantSum)) return null;
    var delta = Math.abs(Number(toneNum) - Number(resonantSum));
    var klass = delta === 0 ? "convergent" : delta <= 2 ? "near-harmonic" : "divergent";
    return { delta: delta, klass: klass };
  }

  /* ── B1: the day itself ──────────────────────────────── */
  function layerDay(p) {
    var pos = p.position || {};
    var lines = [];
    if (present(pos.civilLong)) {
      lines.push("You were born on " + (pos.weekday ? "a " + pos.weekday + ", " : "") + pos.civilLong + ".");
    }
    if (present(pos.patternDay)) {
      var coords = "In the Pattern's count, that day stands here: Pattern Day " + pos.patternDay + " of the 364";
      if (present(pos.moon)) coords += ", in Moon " + pos.moon;
      if (present(pos.moonDay)) coords += ", on the Moon's " + ordinal(pos.moonDay) + " day";
      if (present(pos.weekOfYear)) coords += ", in the " + ordinal(pos.weekOfYear) + " week of the year";
      lines.push(coords + ".");
    }
    var daysAfter = present(pos.daysAfter) ? Number(pos.daysAfter)
      : present(pos.patternDay) ? 364 - Number(pos.patternDay) : null;
    if (daysAfter != null && present(pos.moon)) {
      var posture;
      if (Number(pos.moon) >= 10) posture = "You were not born at a beginning. You were born in the year's late country, with most of its turning already done behind your day, the way a person can be born into a family where the story is already long when they arrive.";
      else if (Number(pos.moon) <= 2) posture = "Your day stands near the year's threshold, with nearly the whole turning still ahead of it: a beginning's day, with the year's weight not yet gathered behind it.";
      else posture = "Your day stands in the year's middle country, with its beginnings behind it and its sealing still ahead: neither a threshold day nor a closing one.";
      lines.push("Hear where that is. " + daysAfter + " counted " + (daysAfter === 1 ? "day still stands" : "days still stand") + " after your day, and then the year closes. " + posture);
      lines.push("From your day, the Day Out of Time stands " + (daysAfter + 1) + " days off, just past the year's last counted day.");
    }
    if (pos.archetype && pos.archetype.name) {
      lines.push("Your day carries the archetype " + pos.archetype.name + (pos.archetype.meaning ? ", in the calendar's words: " + pos.archetype.meaning : "") + ".");
    }
    if (pos.weekGate && pos.weekGate.name && present(pos.moonDay)) {
      var weekOfMoon = Math.ceil(Number(pos.moonDay) / 7);
      lines.push("And it falls in the Moon's " + ordinal(weekOfMoon) + " week, the Week of " + pos.weekGate.name + (pos.weekGate.work ? ", whose work is this: " + pos.weekGate.work : "") + ". Your day arrived inside that work.");
    }
    return lines;
  }

  /* ── B2: the Moon, with the sky layer inside ─────────── */
  function layerMoon(p, sky) {
    var moon = p.moon || {};
    var pos = p.position || {};
    var lines = [];
    if (moon.name) {
      var head = "Moon " + (present(moon.num) ? moon.num : pos.moon) + " is the " + moon.name;
      if (moon.element) head += ", a " + moon.element + " Moon";
      if (present(moon.frequencyHz)) head += ", carrying " + moon.frequencyHz + " hertz";
      if (moon.essence) head += ", and its essence in the Codex's teaching is " + moon.essence;
      lines.push(head + ".");
      if (moon.practice) lines.push("Its practice is " + moon.practice + ". That is the country of your birth, and the reading names it in the table's own terms before it reads anything into it.");
    }
    if (present(pos.moonDay)) {
      var d = Number(pos.moonDay);
      var weekOfMoon = Math.ceil(d / 7);
      var place = "And your place inside it matters: the " + ordinal(d) + " day of twenty-eight, in the Moon's " + ordinal(weekOfMoon) + " week";
      if (d === 14) place += ", the Moon's exact midpoint, Balance itself.";
      else if (d < 14) place += ", " + (14 - d) + (14 - d === 1 ? " day" : " days") + " short of the Moon's midpoint, in the part of the Moon that is still being made, its waxing work.";
      else place += ", " + (d - 14) + (d - 14 === 1 ? " day" : " days") + " past the Moon's midpoint, in the Moon's sealing work.";
      lines.push(place);
    }
    if (pos.archetype && pos.archetype.name && moon.essence) {
      lines.push("The day archetype, " + pos.archetype.name + ", is now spoken against the Moon's essence, " + moon.essence + ": two standing table entries set side by side, and their standing together is composition, named as such. No third thing is invented to join them.");
    }
    if (moon.element && moon.essence && MOON_PEOPLE[moon.element]) {
      lines.push("The Codex reads the people of a " + moon.element + " Moon as " + MOON_PEOPLE[moon.element] + " Their essence, in the table's words, is " + moon.essence + ".");
    }
    if (sky && (sky.description.length || sky.reading.length)) {
      lines.push(sky.labelDescription);
      sky.description.forEach(function (l) { lines.push(l); });
      var bodies = [].concat(sky.evening || [], sky.morning || [], sky.night || []);
      var brightest = null;
      bodies.forEach(function (b) {
        if (b && typeof b.brightness === "number" && (!brightest || b.brightness < brightest.brightness)) brightest = b;
      });
      if (brightest) lines.push("The brightest of them was " + brightest.name + (brightest.placeWords ? ", " + brightest.placeWords : "") + ".");
      if (sky.reading.length) {
        lines.push(sky.labelReading);
        sky.reading.forEach(function (l) { lines.push(l); });
      }
    }
    return lines;
  }

  /* The Moon's people, one composition per element the
     tables carry (the Oracle Upgrade, Dec 6, 2026). Each is
     the Codex's reading of the element, spoken as the
     Codex's reading inside the sentence itself, and the
     Moon's own essence is woven in by quotation beside it.
     Composition, named as composition. */
  var MOON_PEOPLE = {
    Water: "those who feel a room before they measure it: their knowing comes up through the feeling first, the way a river knows its banks before it knows its course.",
    Fire: "those in whom things begin: the spark catches in them first, and their knowing comes as ignition, a thing suddenly alight that was only waiting.",
    Earth: "those who build and keep: their knowing comes through the hands and through what lasts, and a thing is not true to them until it stands.",
    Air: "those who carry word and signal: their knowing comes as a pattern heard across distance, and they are the first to notice when the message changes.",
    Aether: "those who speak things into order: their knowing comes as the word that gathers the rest, the vow and the naming, and they hear the whole chord where others hear single notes."
  };

  /* ── The count of your days (the Oracle Upgrade) ────────
     A life counted two honest ways: civil days lived, and
     returns of the birth day around the ring. The counts
     arrive on profile.life, counted by the birthday record
     (Pattern years for the returns, civil arithmetic for
     the days); a count that was not handed in is not
     spoken. */
  function layerCount(p) {
    var life = p.life || null;
    if (!life || life.daysLived == null) return null;
    var lines = [];
    var first = "You have lived " + withCommas(life.daysLived) + " days.";
    if (life.ageYears != null) first += " Counted in full years, that is " + life.ageYears + " " + (Number(life.ageYears) === 1 ? "year" : "years") + " of them.";
    lines.push(first);
    if (life.behind != null) {
      var second;
      if (Number(life.behind) === 0) {
        second = "The Pattern has not yet come round to your day since your birth.";
      } else {
        second = capWords(countWords(life.behind)) + " times the Pattern has come round to your day since your birth: " + countWords(life.behind) + " Moon " + (Number(life.behind) === 1 ? "birthday stands" : "birthdays stand") + " behind you.";
      }
      if (life.nextISO) {
        var nextNum = life.nextIsToday ? Number(life.behind) : Number(life.behind) + 1;
        if (life.nextIsToday) second += " The next stands today: today is your " + ordinal(nextNum) + " Moon birthday.";
        else second += " The " + ordinal(nextNum) + " stands " + countWords(life.nextInDays) + " days off, on " + longForm(life.nextISO) + ".";
      }
      lines.push(second);
    }
    return lines;
  }

  /* ── The Grand 13 (Build 5, Dec 8, 2026): the birth year's
     Elder Turn and year-within-turn, the keeper's current
     Elder Turn position, and, only where a birth time was
     given, the Day Turn hour of birth with its ruled name.
     Every value arrives counted by the engine from the one
     PatternCalendar reckoning; this layer only speaks them. */
  function layerGrand13(p) {
    var g = p.grand13 || null;
    if (!g || !g.birth || !g.current) return null;
    var lines = [];
    if (g.birth.standsOutsideCount) {
      lines.push("Your birth day stands outside the counted year, so no Elder Turn claims it: the Day Out of Time and the Deep Time Day stand outside every turn's count, as they always have.");
    } else {
      lines.push("Your birth year, Pattern Year " + g.birth.patternYear + ", stands in " + g.birth.bandLabel + ": year " + g.birth.yearWithinTurn + " of its Elder Turn.");
    }
    lines.push("Today stands in Pattern Year " + g.current.patternYear + ", " + g.current.bandLabel + ": year " + g.current.yearWithinTurn + " of its Elder Turn.");
    if (g.personal) {
      lines.push("Counted from your own birth year, you stand in your personal Elder Turn " + g.personal.personalTurn + ", year " + g.personal.yearWithinTurn + " of it. That is a reading over the same count, never a second count.");
    }
    if (g.birthDayTurn) {
      lines.push("You were born in Day Turn hour " + g.birthDayTurn.hour + " of 13, the " + g.birthDayTurn.hourName + " hour.");
    }
    return lines;
  }

  /* ── B3: the five factors ────────────────────────────── */
  function seatEnergy(p, rel) {
    var tone = p.tone || {};
    var lines = [];
    if (present(tone.num)) {
      lines.push("Your tone is Tone " + tone.num + (tone.name ? ", " + tone.name : "") + ", counted from your Pattern Day, the way every tone is counted.");
      if (tone.function) lines.push("Its work is " + tone.function + ".");
      if (tone.strength || tone.imbalance) {
        var s = "";
        if (tone.strength) s += "Its strength is " + tone.strength + ". ";
        if (tone.imbalance) s += "Its imbalance, the one its profile warns of by name, is " + tone.imbalance + ".";
        lines.push(s.trim());
      }
      if (tone.strength && tone.imbalance) {
        lines.push("In a person's habits, this tone sounds like " + tone.strength + " turned up well, and " + tone.imbalance + " when it is turned up too far.");
      } else if (tone.strength) {
        lines.push("In a person's habits, this tone sounds like " + tone.strength + " turned up well.");
      } else if (tone.imbalance) {
        lines.push("In a person's habits, this tone sounds like " + tone.imbalance + " when it is turned up too far.");
      }
      if (tone.question) lines.push("Its question, which it will ask you in every Mirror from now on, is this: " + tone.question);
      if (tone.grounding) lines.push("And its grounding practice is " + tone.grounding + ".");
      if (tone.witnessPrompt) lines.push("Its witness prompt is this: " + tone.witnessPrompt);
    }
    if (p.carrier && present(p.carrier.hz)) {
      var red = present(p.carrier.reduction) ? Number(p.carrier.reduction) : digitReduce(p.carrier.hz);
      lines.push("Your carrier, the hum your signature carries, chosen by your tone and your resonant sum together, is " + p.carrier.hz + " hertz" + (p.carrier.meaning ? ", whose meaning in the carrier table is " + p.carrier.meaning : "") + (red != null ? ". Its own reduction is " + red + "." : "."));
    }
    if (rel) {
      if (rel.klass === "convergent") lines.push("And here is the layer's telling turn. Your resonant sum is " + p.resonantSum + ", and your tone is " + p.tone.num + ": the same number, which the reading calls convergent. The day's work and the date's weight sound as one note.");
      else if (rel.klass === "near-harmonic") lines.push("And here is the layer's telling turn. Your resonant sum, your birth date's own number gathered and reduced, is " + p.resonantSum + ". Your tone is " + p.tone.num + ". They stand " + rel.delta + (rel.delta === 1 ? " step" : " steps") + " apart, which the reading calls near-harmonic: the day's work and the date's weight do not pull against each other, and they do not collapse into one note either. They stand close, like two strings tuned almost together. Almost, in this system, is a working distance, not a flaw.");
      else lines.push("And here is the layer's telling turn. Your resonant sum is " + p.resonantSum + ", and your tone is " + p.tone.num + ": they stand " + rel.delta + " steps apart, which the reading calls divergent. The day's work and the date's weight stand in productive distance, and the reading does not smooth that over. Distance, in this system, is a shape, not a failure.");
    }
    return lines;
  }

  function seatInformation(p) {
    var pos = p.position || {};
    var moon = p.moon || {};
    var lines = [];
    var whole = "What your day says, held whole: ";
    var parts = [];
    if (present(pos.moon)) parts.push("Moon " + pos.moon + (pos.moonName ? ", the " + pos.moonName : ""));
    if (present(moon.frequencyHz)) parts.push("at " + moon.frequencyHz + " hertz");
    if (present(pos.moonDay)) parts.push("the " + ordinal(pos.moonDay) + " day");
    if (pos.archetype && pos.archetype.name) parts.push(pos.archetype.name);
    if (pos.weekGate && pos.weekGate.name) parts.push("the Week of " + pos.weekGate.name);
    if (present(pos.patternDay)) parts.push("Pattern Day " + pos.patternDay);
    if (parts.length) lines.push(whole + parts.join("; ") + ".");
    if (present(pos.dayElement) || (p.elementPair && p.elementPair.dayElement)) {
      lines.push("Your day's own element is " + (pos.dayElement || p.elementPair.dayElement) + ", and your Moon's is " + (moon.element || (p.elementPair && p.elementPair.moonElement)) + ". The element relationship itself is read at the Flow seat, where it belongs.");
    }
    if (p.hourKnown && p.hourGate) {
      lines.push("The hour you gave stands in the " + p.hourGate + " gate, and the reading counts it, as given.");
    } else if (p.hourKnown === false) {
      lines.push("One seat at this table stands empty, and the reading will not fill it for you: the hour of the birth stands unknown, so no hour's gate is claimed. The reading stands whole without it. What is unknown in your record stays unknown in your reading, named, not papered over.");
    }
    if (p.dayTelling) lines.push("The day's own telling, where the site carries one for this Pattern day, is this: " + p.dayTelling);
    return lines;
  }

  function seatIntention(p) {
    if (p.intention) {
      return ["Before this reading began, you named your line: \"" + p.intention + "\" It stands in your record in your words, and this reading answers to it where it honestly can, at the Mirror, below. The Oracle does not improve your sentence. It keeps it."];
    }
    return ["No intention was named before this telling. The seat stands open, and the reading is not diminished by it; nothing is supplied in its place. If a line comes to you, it can be named at the keeping, and the record will hold it in your words."];
  }

  function seatMemory(record) {
    if (!record) {
      return ["This seat is the record's own, and it deepens only by keeping. Memory in this house is not something the Oracle lends you. It is something your own keeping builds, and the reading will count it here, with dates, as it accrues."];
    }
    var lines = [];
    var kept = Number(record.keptCount) || 0;
    if (kept === 0) {
      lines.push("This seat is small today, and the reading says so with respect: your record is young. No readings stand kept before this one; nothing stands yet on your Moon and day in your other years, because you have not kept anything there. That is not an absence in you. It is the honest state of a first reading.");
    } else {
      lines.push("Your record holds " + kept + " kept " + (kept === 1 ? "reading" : "readings") + ", and this seat reads against your birth day specifically.");
      (record.sameMoonDay || []).forEach(function (l) { lines.push(l); });
      (record.recurrences || []).forEach(function (l) { lines.push(l); });
    }
    lines.push("Memory in this house is not something the Oracle lends you. It is something your own keeping builds, and it starts, if you choose, at this reading's close.");
    return lines;
  }

  function seatFlow(p, hasMirror) {
    var lines = [];
    if (p.flamePath && p.flamePath.name) {
      lines.push("Your Flame Path, the road your tone's index sets, is " + p.flamePath.name + (p.flamePath.meaning ? ": in its table's words, " + p.flamePath.meaning : "") + (p.flamePath.practice ? ", and its practice is " + p.flamePath.practice : "") + ".");
    }
    if (p.livingLaw && p.livingLaw.name) {
      lines.push("And your Living Law, which follows the same index, is " + p.livingLaw.name + (p.livingLaw.mature ? ": mature, it " + p.livingLaw.mature : "") + (p.livingLaw.shadow ? "; in shadow, it " + p.livingLaw.shadow : "") + ". Law and road rhyme in every signature, because both follow the tone.");
    }
    if (p.elementPair && p.elementPair.moonElement && p.elementPair.dayElement) {
      var ep = p.elementPair;
      lines.push("Your Moon's element is " + ep.moonElement + ", and your day's is " + ep.dayElement + ", and the two hold what the element table calls " + (ep.label || ep.relationship || "their standing relationship") + (ep.explanation ? ": " + ep.explanation : "") + ". That is the signature's inner weather, read as the table reads it.");
    }
    if (hasMirror) lines.push("And the road outward, the ring distance from this birth day to today, both ways around the 364, is walked in full at the Mirror, below.");
    return lines;
  }

  /* The ceremony's light-strength table (design §B3):
     each light's strength from a named state of its seat. */
  function lightStrengths(p, opts) {
    opts = opts || {};
    var rel = toneSumRelation(p.tone && p.tone.num, p.resonantSum);
    var record = opts.record || null;
    var kept = record ? (Number(record.keptCount) || 0) : null;
    var ep = p.elementPair || {};
    var flowLevel = "steady";
    if (ep.relationship === "reinforcement") flowLevel = "even";
    else if (ep.relationship === "friction") flowLevel = "flickering at its edge";
    return {
      energy: {
        state: rel ? rel.klass : "unread",
        level: rel ? (rel.klass === "convergent" ? "fullest" : rel.klass === "near-harmonic" ? "strong" : "uneven, a light with an edge") : "unread"
      },
      information: {
        state: p.hourKnown ? "hour given" : "hour unknown",
        level: p.hourKnown ? "fuller" : "standing with its named gap"
      },
      intention: {
        state: p.intention ? "named" : "open",
        level: p.intention ? "full" : "waiting, dimmer by design"
      },
      memory: {
        state: kept == null ? "unread" : kept === 0 ? "a beginning" : kept >= 5 ? "grown" : "growing",
        level: kept == null ? "a beginning" : kept === 0 ? "a small light, a beginning" : kept >= 5 ? "full" : "growing"
      },
      flow: {
        state: ep.label || ep.relationship || "unread",
        level: flowLevel
      }
    };
  }

  /* ── B4: the signature whole, and the Seal ───────────── */
  function layerSignature(p, rel) {
    var pos = p.position || {};
    var lines = [];
    var figure = "Step back and see the figure entire: ";
    var bits = [];
    if (pos.moonName) bits.push("a " + pos.moonName + " birth");
    if (pos.archetype && pos.archetype.name) bits.push("under a " + pos.archetype.name + " day");
    figure += bits.length ? bits.join(" ") : "your birth day, held whole";
    if (p.tone && present(p.tone.num)) figure += "; Tone " + p.tone.num + (p.tone.name ? ", " + p.tone.name : "");
    if (p.carrier && present(p.carrier.hz)) figure += ", humming at " + p.carrier.hz;
    if (present(p.resonantSum)) figure += "; a resonant sum of " + p.resonantSum;
    if (p.elementPair && p.elementPair.moonElement && p.elementPair.dayElement) figure += "; " + p.elementPair.moonElement + " held against " + p.elementPair.dayElement;
    lines.push(figure + ". The agreements are the portrait, and the contrasts are named beside them.");
    if (p.livingLaw && p.livingLaw.name && p.flamePath && p.flamePath.name) {
      lines.push("The agreements first. Your Living Law is " + p.livingLaw.name + " and your Flame Path is " + p.flamePath.name + ": the two follow the same index, so law and road always rhyme, and in your signature they rhyme on those two names.");
    }
    if (rel) {
      lines.push("The contrasts, named. Tone against resonant sum: " + rel.klass + ", " + rel.delta + (rel.delta === 1 ? " step" : " steps") + " between them." + (p.elementPair && p.elementPair.label ? " Moon element against day element: " + p.elementPair.label + "." : ""));
    }
    // Exact meetings among the signature's own numbers,
    // counted here from the values handed in.
    var numbers = [];
    if (p.tone && present(p.tone.num)) numbers.push({ label: "your tone", value: Number(p.tone.num) });
    if (present(p.resonantSum)) numbers.push({ label: "your resonant sum", value: Number(p.resonantSum) });
    if (p.carrier && present(p.carrier.hz)) {
      var cred = present(p.carrier.reduction) ? Number(p.carrier.reduction) : digitReduce(p.carrier.hz);
      if (cred != null) numbers.push({ label: "your carrier's reduction", value: cred });
    }
    if (present(pos.moon)) numbers.push({ label: "your Moon's number", value: Number(pos.moon) });
    if (present(pos.moonDay)) numbers.push({ label: "your day in the Moon", value: Number(pos.moonDay) });
    var meetings = [];
    for (var i = 0; i < numbers.length; i++) {
      for (var j = i + 1; j < numbers.length; j++) {
        if (numbers[i].value === numbers[j].value) meetings.push(numbers[i].label + " and " + numbers[j].label + " are both " + numbers[i].value);
      }
    }
    if (meetings.length) lines.push("And some of the signature's numbers meet exactly: " + meetings.join("; ") + ". The reading speaks those meetings as meetings, and claims nothing past them.");
    lines.push("This is your Seal of Becoming. It is drawn from your own numbers, and it is yours. It stands in your record from today.");
    if (pos.moonName && p.tone && present(p.tone.num)) {
      lines.push("The seal's figure carries the Moon it stands in, " + pos.moonName + ", and the tone it turns on, Tone " + p.tone.num + (p.tone.name ? ", " + p.tone.name : "") + ". The Spark presents the seal. It does not touch it, and it does not interpret it beyond the numbers that drew it.");
    }
    return lines;
  }

  /* ── B5: the name (only when one stands) ─────────────── */
  function layerName(p) {
    var ns = p.nameSignature;
    if (!ns) return null;
    var lines = [];
    var name = ns.name || p.name;
    var py = ns.pythagorean, az = ns.a1z26;
    if (py && az) {
      lines.push("The Oracle reads a name the way it reads a day: by counting it, in the systems it keeps. By the Pythagorean values, " + name + " sums to " + py.sum + " and reduces to " + py.reduced + "; by the letter values A1Z26, it sums to " + az.sum + " and reduces to " + az.reduced + ".");
      if (Number(py.reduced) === Number(az.reduced)) lines.push("Two different countings, kept by two different traditions, and the name arrives at the same number by both roads. That agreement is the firmest thing a name reading can hold.");
      else lines.push("The two roads arrive at different numbers, and both stand. The reading does not resolve them into one, because the systems are not one system.");
    }
    (ns.words || []).forEach(function (w) {
      var line = "Word by word: " + w.word + " reduces to " + w.pyth + " by the Pythagorean count and " + w.a1z26 + " by A1Z26";
      if (Number(w.pyth) === Number(w.a1z26)) line += ", the same by both roads";
      lines.push(line + ".");
    });
    if (ns.initials) {
      var il = "Your initials, " + (ns.initials.letters || "") + ", sum to " + ns.initials.sum + " and reduce to " + ns.initials.reduced + ".";
      if (p.tone && present(p.tone.num) && Number(ns.initials.reduced) === Number(p.tone.num)) {
        il += " And " + ns.initials.reduced + " is your tone. Of all the numbers your name makes, the one built from its two doorposts is the exact number of your birth tone; the module counts that an exact match, and it is the strongest single meeting in your name's reading.";
      }
      lines.push(il);
    }
    if (present(ns.dominant)) lines.push("Across the name's reductions, the number it returns to most is " + ns.dominant + ", its dominant number.");
    if (ns.vowels && ns.consonants) {
      lines.push("Its vowels carry " + ns.vowels.sum + ", reducing to " + ns.vowels.reduced + "; its consonants carry " + ns.consonants.sum + ", reducing to " + ns.consonants.reduced + ". That is the name's voiced weight set against its structure, in the module's own terms.");
    }
    (ns.repeats || []).forEach(function (r) {
      lines.push("Your name returns, again and again, to the letter " + r.letter + ", " + r.count + " times, and to no letter more.");
    });
    if (ns.missing && ns.missing.length) {
      lines.push("And there are numbers your name never touches at all: no letter of it reduces to " + ns.missing.join(" or ") + ". The reading notes it with a plain face, because it is an observation of the name as spelled, and observations are all the mirror trades in.");
    }
    if (ns.resonance && ns.resonance.class) {
      (ns.resonance.exactMatches || []).forEach(function (l) { lines.push(l); });
      var rl = "The module gathers all of this, the exact matches, the near standings, the agreements, and classifies your name's resonance with your birth as " + ns.resonance.class;
      (ns.resonance.reasons || []).forEach(function (r) { rl += ". " + r; });
      lines.push(rl + ".");
    }
    if (present(ns.gatheredSeal)) {
      var gl = "Your name's gathered seal is " + ns.gatheredSeal;
      if (present(p.resonantSum) && Number(ns.gatheredSeal) === Number(p.resonantSum)) gl += ", your resonant sum, exactly";
      lines.push(gl + ".");
    }
    if (ns.hebrew) {
      lines.push("The Hebrew seat also stands, because the name was given in Hebrew letters, and it is read the same way: it sums to " + ns.hebrew.sum + " and reduces to " + ns.hebrew.reduced + ".");
      if (present(ns.gatheredSeal)) lines.push("The covenant seal spoken here is the gathering of all three systems that stand.");
    } else {
      lines.push("One seat stands honestly empty: the Hebrew values are not applied to a Latin name, and no number is invented for that seat." + (present(ns.gatheredSeal) ? " The gathering spoken here is of the two systems that stand, and it is named as such." : ""));
    }
    lines.push("Your name is read as you gave it, in the systems that can honestly read it. It stands over your numbers as address, not as destiny: the name the reading answers to, never a verdict over the one who carries it.");
    return lines;
  }

  /* ── B6: the Mirror, at depth ────────────────────────── */
  function layerMirror(p, opts) {
    var today = opts.today, cmp = opts.comparison;
    if (!today || !cmp) return null;
    var lines = [];
    var head = "Set the two days side by side, the way the Mirror holds them.";
    if (today.civilLong) head = "Today is " + today.civilLong + ". " + head;
    lines.push(head);
    if (present(today.patternDay)) {
      var t = "Today stands here: Pattern Day " + today.patternDay;
      if (present(today.moon)) t += ", Moon " + today.moon + (today.moonName ? ", " + today.moonName : "");
      if (present(today.moonDay)) t += ", its " + ordinal(today.moonDay) + " day";
      if (today.archetypeName) t += ", the archetype " + today.archetypeName;
      if (present(today.toneNum)) t += ", Tone " + today.toneNum + (today.toneName ? ", " + today.toneName : "");
      lines.push(t + ". That is what today is, in the same teaching your birth was read by.");
    }
    if (present(cmp.forward) && present(cmp.back)) {
      var dist = "Today stands " + cmp.forward + " days forward around the ring from your birth day, which is the same as " + cmp.back + " days short of it coming home.";
      if (Number(cmp.back) < Number(cmp.forward)) dist += " The shorter road is the road home: your day is approaching.";
      else if (Number(cmp.forward) < Number(cmp.back)) dist += " The shorter road is the one just travelled: today stands shortly past your day in this turning.";
      else dist += " The two roads are equal: today stands half a year from your day.";
      lines.push(dist);
    }
    if (cmp.agreements && cmp.agreements.length) {
      lines.push("What stands in the same place, one by one:");
      cmp.agreements.forEach(function (l) { lines.push(l); });
    }
    if (cmp.supportLine) lines.push("The engine words their meeting so: " + cmp.supportLine);
    if (cmp.frictionLine) lines.push("And its friction, in the engine's own terms: " + cmp.frictionLine);
    if (today.toneQuestion) {
      lines.push("Today's tone asks this: " + today.toneQuestion + (today.tonePractice ? " Its practice is " + today.tonePractice + "." : ""));
    }
    var genesis = opts.genesis || null;
    if (genesis) {
      if (genesis.isToday || Number(genesis.daysUntil) === 0) {
        lines.push("And today is your Genesis Day, the day the Pattern returns to the place your birth stands. It is kept on the calendar with its count of returns.");
      } else if (present(genesis.daysUntil)) {
        var g = "Your Genesis Day, the day the Pattern returns to Pattern Day " + (p.position ? p.position.patternDay : "") + ", stands " + genesis.daysUntil + (Number(genesis.daysUntil) === 1 ? " day" : " days") + " from today";
        if (genesis.civilISO) g += ", on " + longForm(genesis.civilISO);
        lines.push(g + ". It is the nearest appointment the record holds.");
      }
    }
    if (p.intention && cmp.intentionLine) {
      lines.push("And now your intention, answered to with what honestly stands. Against your line, \"" + p.intention + "\", the Mirror sets this: " + cmp.intentionLine);
    } else if (p.intention) {
      lines.push("Against your line, \"" + p.intention + "\", the Mirror offers what stands above, the shared ground and the day's own question, and promises nothing beyond it.");
    } else {
      lines.push("No intention was named, so the Mirror closes with today's tone's question, the day's own ask, offered and not imposed.");
    }
    lines.push("The Mirror does not promise. It shows where the two days stand, and that is all a mirror may honestly show.");
    return lines;
  }

  /* ── The doing of it (the Oracle Upgrade) ───────────────
     The reading's end is an action, fitted to the keeper's
     own numbers: the tone's grounding practice first, with
     its question; the house's standing breath once, at the
     close; and a watching brief for the next Genesis Day.
     A practice no table gave is not invented: its absence
     is spoken, and the breath and the brief still stand. */
  function layerDoing(p, opts) {
    var lines = [];
    var tone = p.tone || {};
    var practice = null;
    if (tone.grounding) practice = tone.grounding;
    else if (p.flamePath && p.flamePath.practice) practice = p.flamePath.practice;
    if (practice) {
      var line = "Your practice, fitted to your own numbers: " + practice + ".";
      if (tone.grounding && tone.question) line += " The question it carries: " + tone.question;
      lines.push(line);
    } else {
      lines.push("No practice stands fitted to these numbers, and none is invented for them: the breath and the watching brief are the doing of it.");
    }
    lines.push("And the house's standing breath, offered once, at the close: inhale 4, hold 2, exhale 6, return.");
    var life = p.life || null;
    var genesis = opts.genesis || null;
    if (genesis && genesis.isToday) {
      lines.push("The watching brief is today itself: today is your Genesis Day. Set today beside your birth day, the way the Mirror does, and keep one line of what you find.");
    } else if (life && life.nextISO) {
      var num = life.nextIsToday ? Number(life.behind) : (life.behind != null ? Number(life.behind) + 1 : null);
      lines.push("Watch for " + longForm(life.nextISO) + (num != null ? ", your " + ordinal(num) + " Moon birthday" : "") + ". When it comes, set that day beside the day you stand in, the way the Mirror does, and keep one line of what you find.");
    } else if (genesis && genesis.civilISO) {
      lines.push("Watch for " + longForm(genesis.civilISO) + ", your Genesis Day. When it comes, set that day beside the day you stand in, the way the Mirror does, and keep one line of what you find.");
    } else {
      lines.push("No watching brief stands: no Genesis Day could be counted for this birth, so none is promised. The practice and the breath are the doing of it.");
    }
    return lines;
  }

  /* ── The return line (the Oracle Upgrade) ───────────────
     The Daily Mirror as a return, not a mode: one living
     line at the reading's end, reckoned fresh at the visit
     from today's facts and the life count. */
  function layerReturn(p, opts) {
    var today = opts.today, cmp = opts.comparison, life = p.life || null;
    if (!today || !cmp || !present(today.patternDay) || !present(cmp.forward) || !present(cmp.back)) return null;
    var line = "Today, " + (today.civilLong || "this day") + ", stands at Pattern Day " + today.patternDay;
    if (present(today.moon)) line += ", Moon " + today.moon + (today.moonName ? " " + today.moonName : "") + ", day " + today.moonDay;
    line += ": " + cmp.forward + " days forward of your day around the ring, " + cmp.back + " days short of it coming home.";
    if (life && life.behind != null) {
      line += " Since your birth the Pattern has come round to your day " + countWords(life.behind) + (Number(life.behind) === 1 ? " time" : " times");
      if (life.nextISO) {
        var num = life.nextIsToday ? Number(life.behind) : Number(life.behind) + 1;
        line += "; the " + ordinal(num) + " return stands " + (life.nextIsToday ? "today." : "on " + longForm(life.nextISO) + ".");
      } else line += ".";
    }
    return [line];
  }

  /* ── The workings (the Oracle Upgrade) ──────────────────
     The old Technical View, at its natural place: one
     gathering at the reading's foot, a trace row for every
     strand that was spoken, in the strand's own order, so
     every telling sentence can be followed back to the
     value and the table it came from. */
  function layerWorkings(p, opts) {
    var pos = p.position || {};
    var lines = [];
    if (present(pos.patternDay) && pos.civilLong) {
      lines.push("Your Pattern Day: counted from your civil date by the Pattern Calendar: " + pos.civilLong + " stands at Pattern Day " + pos.patternDay + ".");
    }
    if (p.tone && present(p.tone.num) && present(pos.patternDay)) {
      lines.push("Your tone is counted from your Pattern Day: " + pos.patternDay + " gives Tone " + p.tone.num + ".");
    }
    if (p.life && p.life.digitChain && p.life.digitChain.length && present(p.resonantSum)) {
      var chain = p.life.digitChain;
      lines.push("Your resonant sum: your birth date's digits sum to " + chain[0] + (chain.length > 1 ? ", gathered to " + chain.slice(1).join(", gathered to ") : "") + ", and " + p.resonantSum + " is what stands.");
    }
    if (p.carrier && present(p.carrier.hz)) {
      var cred = present(p.carrier.reduction) ? Number(p.carrier.reduction) : digitReduce(p.carrier.hz);
      lines.push("Your carrier: chosen by tone and resonant sum together in the carrier table: " + p.carrier.hz + " hertz" + (cred != null ? ", reducing to " + cred : "") + ".");
    }
    if (p.life && p.life.daysLived != null && p.life.birthISO && p.life.todayISO) {
      lines.push("Your days lived: counted day by day on the civil calendar from " + longForm(p.life.birthISO) + " to " + longForm(p.life.todayISO) + ": " + withCommas(p.life.daysLived) + " days" + (p.life.ageYears != null ? ", " + p.life.ageYears + " full years" : "") + ".");
    }
    if (p.life && p.life.behind != null) {
      lines.push("Your Moon birthdays: counted by Pattern years, each Pattern year holding your day exactly once: " + p.life.behind + " stand behind" + (p.life.nextISO ? ", and the next is found by the calendar's own walk, standing on " + longForm(p.life.nextISO) : "") + ".");
    }
    if (p.tone && p.tone.grounding && present(p.tone.num)) {
      lines.push("Your practice: the tone profile's own grounding line for Tone " + p.tone.num + ".");
    }
    if (opts.sky) {
      lines.push("Your sky: computed by the estate's sky engine for " + (opts.sky.dateISO ? longForm(opts.sky.dateISO) : "the birth date") + (opts.skyPlace ? ", from the ground the asking resolved" : ", with no horizon, no ground having been given") + ".");
    }
    return lines;
  }

  /* ── compose ─────────────────────────────────────────── */
  function compose(profile, opts) {
    profile = profile || {};
    opts = opts || {};
    var p = profile;
    var rel = toneSumRelation(p.tone && p.tone.num, p.resonantSum);
    var sections = [];
    function add(id, title, lines) {
      if (lines && lines.length) sections.push({ id: id, title: title, lines: lines });
    }

    var opening = [];
    opening.push(p.name
      ? p.name + ". Here is your reading, from your own numbers."
      : "Here is your reading, from your own numbers.");
    opening.push("This is the Codex's way of holding a mirror to a life: a symbolic reading, not a measurement, and not a fate. Listen for what is yours in it. None of it was invented; it was counted, and every telling sentence in it traces to a value in your own record.");
    add("opening", "The stilling", opening);

    add("day", "First, the day itself", layerDay(p));
    add("moon", "Your Moon", layerMoon(p, opts.sky || null));
    add("count", "The count of your days", layerCount(p));
    add("grand13", "The Grand 13", layerGrand13(p));
    add("energy", "Energy", seatEnergy(p, rel));
    add("information", "Information", seatInformation(p));
    add("intention", "Intention", seatIntention(p));
    add("memory", "Memory", seatMemory(opts.record || null));
    add("flow", "Flow", seatFlow(p, !!(opts.today && opts.comparison)));

    add("gathering", "The gathering", [
      "Energy, Information, Intention, Memory, and Flow, gathered under Consciousness: that is the shape of this reading, and it is the shape of the Equation your numbers were read by. The five are multiplied, not added; Consciousness is the exponent, never a sixth factor.",
      FRAME_LINE
    ]);

    add("signature", "The signature, whole, and your Seal", layerSignature(p, rel));
    add("name", "Your name", layerName(p));
    add("mirror", "The Mirror: your birth, against today", layerMirror(p, opts));
    add("doing", "The doing of it", layerDoing(p, opts));
    add("return", "Today, beside your day", layerReturn(p, opts));
    add("workings", "The workings", layerWorkings(p, opts));

    var text = sections.map(function (s) {
      return s.title + "\n" + s.lines.join(" ");
    }).join("\n\n");

    return { sections: sections, text: text, lights: lightStrengths(p, opts) };
  }

  var api = { compose: compose, lightStrengths: lightStrengths, toneSumRelation: toneSumRelation, FRAME_LINE: FRAME_LINE };
  global.GenesisOracleDeep = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
