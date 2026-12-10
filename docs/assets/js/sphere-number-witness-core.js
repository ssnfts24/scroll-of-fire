/**
 * sphere-number-witness-core.js — the Number Witness matching
 * core, ported pure to JS for the Sphere's guide Spark.
 *
 * Aaron's direction, Dec 9, 2026 (the Spark Everywhere): the
 * Spark, just like on the web, accessible anywhere — and able
 * to ENTER NUMEROLOGY. This file is a line-for-line port of
 * the Number Witness app's matching engine (NumberReading,
 * built the same morning by Abacus): the same sums and
 * reduction chain, the same Grand 13 place, the same Pattern
 * day by the Pattern reckoning, the same Moon tones table,
 * the same gematria table, the same witnessed shelf — so a
 * number read on the Sphere reads exactly as the app reads
 * it. Every block is labelled with its kind, under the house
 * library labelling law:
 *
 *   FACT           — plain arithmetic, or the house's own
 *                    Pattern reckoning. Nothing here is a
 *                    claim about what a number MEANS.
 *   LORE-TRADITION — a tradition's reading, attributed to
 *                    the tradition by name (Hebrew gematria;
 *                    Western numerology). Tradition ground,
 *                    never declared as fact.
 *   THE HOUSE RECORD — whether the number already stands in
 *                    Aaron's witnessed-patterns shelf.
 *
 * PURE: no DOM, no storage, no clock. The guide core reads a
 * visitor's words with it; the page layer speaks its lines
 * and travels with its Pattern day.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereNumberWitnessCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "sphere-number-witness-core/1.0.0";

  /* ── The ground (carried from the app, word for word) ──── */

  const ROOT_WORDS = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  ];

  /* The thirteen Moon tones, Hz, Moons 1–13 (corpus shelf 2,
   * moon-table, FACT). */
  const TONES = [144, 432, 369, 174, 528, 417, 963, 396, 285, 741, 852, 639, 111];

  /* The Moon NAMES are not this file's to carry: the house
   * keeps one moon table, in the Pattern authority
   * (PatternCalendarData), and a private names array is a
   * prohibited legacy signature on this site. The caller
   * passes the authority's thirteen names into read();
   * without them a reading names its Moon by number alone,
   * and never from a table of its own. */

  /* Western numerology's kept meanings for the roots
   * (LORE-TRADITION). */
  const NUMEROLOGY = [
    "the empty count — the tradition's table runs 1 to 9, and a number of only zeros stands outside it.",
    "the beginning: independence, the first step, the one who starts.",
    "balance and partnership: two sides held, the peacemaker's number.",
    "expression: making, speaking, the work shown to others.",
    "the foundation: steady work, four corners, the thing built to last.",
    "change and freedom: movement, the open road, the five senses.",
    "care and harmony: the household kept, responsibility carried with love.",
    "the seeker: study, depth, the question behind the question.",
    "power and harvest: authority, resources, the work coming to fruit.",
    "completion: the last single digit, the count fulfilled, compassion for the whole.",
  ];

  /* The gematria table — standard system, each value
   * recomputed letter by letter in the app and cross-checked
   * against the corpus (shelf 10, lang-gematria).
   * {value, hebrew, transliteration, meaning} */
  const GEMATRIA = [
    [441, "אמת", "emet", "truth"],
    [18, "חי", "chai", "life"],
    [45, "אדם", "adam", "the human"],
    [13, "אחד", "echad", "one"],
    [13, "אהבה", "ahavah", "love"],
    [26, "יהוה", "the Name (YHWH)", "the Holy Name"],
    [86, "אלהים", "Elohim", "God, the Creator name"],
    [72, "חסד", "chesed", "kindness, mercy"],
    [216, "גבורה", "gevurah", "strength, discipline"],
    [345, "משה", "Moshe", "Moses"],
    [376, "שלום", "shalom", "peace, wholeness"],
    [611, "תורה", "Torah", "the Teaching"],
    [194, "צדק", "tzedek", "justice, righteousness"],
    [913, "בראשית", "bereshit", "“in the beginning”"],
  ];

  /* The witnessed shelf, first citizens — from
   * witnessed-patterns/2026-12-09-bank-screen-999.md.
   * {canonical number, the entry, what it was on the screen} */
  const WITNESSED = [
    ["999", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the pattern itself: three accounts, three 9s"],
    ["2223.45", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the banking total at the top of the screen"],
    ["1.17", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the checking figure"],
    ["2222.28", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the savings figure, four 2s deep"],
    ["614", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the TransUnion score standing beside the accounts"],
    ["615", "The Bank Screen 999 — Wednesday, December 9, 2026 · Pattern Day 237 · Moon 9 Day 13, Return Path",
      "the Equifax score standing beside the accounts"],
  ];

  function digitalRoot(v) {
    let x = Math.abs(Math.trunc(v));
    while (x > 9) {
      let s = 0;
      while (x > 0) { s += x % 10; x = Math.floor(x / 10); }
      x = s;
    }
    return x;
  }

  function factor(n) {
    const out = [];
    let m = n;
    for (let p = 2; p * p <= m; p += (p === 2 ? 1 : 2)) {
      while (m % p === 0) { out.push(p); m /= p; }
    }
    if (m > 1) out.push(m);
    if (!out.length) out.push(n);
    return out;
  }

  /* ── The reading ───────────────────────────────────────────
   * Parse anything a keeper might paste: "$2,223.45", "1.17",
   * "999", "9:56" — the app's own road, digit by digit.
   * moonNames: the Pattern authority's thirteen Moon names,
   * passed in by the caller (see the note at the tones). */
  function read(rawInput, moonNames) {
    const names = Array.isArray(moonNames) && moonNames.length === 13 ? moonNames : null;
    const moonNameOf = (moon) => (names ? names[moon - 1] : null);
    const asTyped = rawInput == null ? "" : String(rawInput).trim();
    let cleaned = "";
    let digits = "";
    let dotSeen = false;
    for (const c of asTyped) {
      if (c >= "0" && c <= "9") { cleaned += c; digits += c; }
      else if (c === "." && !dotSeen) { cleaned += c; dotSeen = true; }
    }
    const valid = digits.length > 0;

    let canonical = "";
    let whole = null; // BigInt when it fits, else null
    let wholeFits = false;
    if (valid) {
      let c = cleaned;
      if (c.startsWith(".")) c = "0" + c;
      if (c.endsWith(".")) c += "0";
      // BigDecimal.stripTrailingZeros().toPlainString(), by hand.
      const dot = c.indexOf(".");
      let wholePart = dot >= 0 ? c.slice(0, dot) : c;
      let fracPart = dot >= 0 ? c.slice(dot + 1) : "";
      wholePart = wholePart.replace(/^0+(?=\d)/, "");
      fracPart = fracPart.replace(/0+$/, "");
      canonical = fracPart ? `${wholePart}.${fracPart}` : wholePart;
      if (wholePart.length <= 18) {
        try { whole = BigInt(wholePart); wholeFits = true; } catch { whole = null; wholeFits = false; }
      }
    }
    const wholeNum = wholeFits ? Number(whole) : null;

    // The reduction chain, step by step.
    const chain = [];
    let chainText = "";
    let root = 0;
    if (valid) {
      let cur = digits;
      for (;;) {
        let s = 0;
        let step = "";
        for (let i = 0; i < cur.length; i++) {
          const d = cur.charCodeAt(i) - 48;
          s += d;
          if (i > 0) step += "+";
          step += String(d);
        }
        chain.push(s);
        if (chainText) chainText += ", then ";
        chainText += `${step} = ${s}`;
        if (s <= 9) { root = s; break; }
        cur = String(s);
      }
    }

    // The Pattern place of the whole part.
    let patternDay = 0, patternMoon = 0, patternMoonDay = 0, patternMoonName = null;
    if (valid && wholeFits && whole >= 1n) {
      patternDay = Number((whole - 1n) % 364n) + 1;
      patternMoon = Math.floor((patternDay - 1) / 28) + 1;
      patternMoonDay = ((patternDay - 1) % 28) + 1;
      patternMoonName = moonNameOf(patternMoon);
    }

    // The witnessed shelf.
    let witnessedEntry = null, witnessedAs = null;
    if (valid) {
      for (const w of WITNESSED) {
        if (w[0] === canonical) { witnessedEntry = w[1]; witnessedAs = w[2]; break; }
      }
    }

    const reading = {
      asTyped, canonical, digits,
      whole: wholeFits ? whole.toString() : null,
      wholeFits, valid,
      chain, chainText, root,
      patternDay, patternMoon, patternMoonDay, patternMoonName,
      witnessedEntry, witnessedAs,
      blocks: [],
    };
    if (valid) reading.blocks = composeBlocks(reading, whole, wholeNum, moonNameOf);
    return reading;
  }

  function arithmeticBody(reading, whole, wholeNum) {
    if (!reading.wholeFits) {
      return "Its whole part is longer than this page factors. Its sums, its Grand 13 place, and its Pattern day still stand below.";
    }
    const n = whole;
    if (n === 0n) return "The whole part is 0 — the empty count, before the counting starts.";
    if (n === 1n) return "The whole part is 1 — the first count, divisible by nothing but itself.";
    let b = `The whole part is ${n.toString()}: ${n % 2n === 0n ? "even" : "odd"}. `;
    const divs = [];
    for (const t of [2n, 3n, 5n, 9n, 11n, 13n]) if (n % t === 0n) divs.push(Number(t));
    if (!divs.length) {
      b += "None of 2, 3, 5, 9, 11, 13 divide it. ";
    } else {
      b += "It divides by ";
      divs.forEach((d, i) => {
        if (i > 0) b += (i === divs.length - 1 ? " and " : ", ");
        b += String(d);
      });
      b += ". ";
    }
    if (n <= 1000000000000n) {
      const fac = factor(wholeNum);
      if (fac.length === 1) {
        b += "It is prime — no factors but 1 and itself.";
      } else {
        b += `Its factors: ${fac.join(" × ")}.`;
      }
    } else {
      b += "It is too large for this page to factor whole; the divisibility above stands.";
    }
    return b;
  }

  function gematriaBody(reading, whole) {
    let b = "Gematria — the Hebrew tradition of letter values, standard system. "
      + "The house library carries it labelled as tradition: equal sums show a link "
      + "a reader may contemplate; they never prove two things are the same.\n";
    const exact = [];
    const rootTier = [];
    for (const g of GEMATRIA) {
      const v = g[0];
      const line = `${g[1]} — ${g[2]}, ${g[3]}: ${v}`
        + (digitalRoot(v) === reading.root && v > 9 ? `, which walks down to ${digitalRoot(v)}` : "");
      if (reading.wholeFits && BigInt(v) === whole) exact.push(line);
      else if (digitalRoot(v) === reading.root) rootTier.push(line);
    }
    if (exact.length) {
      b += "\nMeeting it exactly:\n";
      for (const s of exact) b += `· ${s}\n`;
    }
    if (rootTier.length) {
      b += `\nWalking down to its root, ${reading.root}:\n`;
      for (const s of rootTier) b += `· ${s}\n`;
    }
    if (!exact.length && !rootTier.length) {
      b += "\nNo word in the table meets this number, exactly or by root.";
    }
    return b.trim();
  }

  function composeBlocks(r, whole, wholeNum, moonNameOf) {
    const blocks = [];
    const add = (heading, label, body) => blocks.push({ heading, label, body });

    // 1 — THE SUMS (FACT)
    add("The sums", "FACT",
      `Every digit as written, added: ${r.chainText}.\n`
      + `It walks down to ${r.root} — ${ROOT_WORDS[r.root]}.`);

    // 2 — THE PLAIN ARITHMETIC (FACT)
    add("The plain arithmetic", "FACT", arithmeticBody(r, whole, wholeNum));

    // 3 — THE GRAND 13 (FACT, the house's own frame)
    if (r.wholeFits && whole >= 1n) {
      const m13 = whole % 13n, m169 = whole % 169n, m2197 = whole % 2197n;
      let b = "";
      if (m13 === 0n) {
        b += `It is itself a multiple of 13: 13 × ${(whole / 13n).toString()}.\n`;
      } else {
        const lo = whole - m13, hi = lo + 13n;
        b += `Between the multiples of 13: ${lo.toString()} below it (${m13.toString()} back) and `
          + `${hi.toString()} above it (${(13n - m13).toString()} on).\n`;
      }
      b += `In the Hearth Turn's 169 it leaves ${m169.toString()}; in the Grand 13's 2,197 it leaves ${m2197.toString()}.`;
      add("The Grand 13", "FACT", b);
    }

    // 4 — ITS PATTERN DAY (FACT, by the one temporal authority)
    if (r.patternDay >= 1) {
      let b = "";
      if (r.wholeFits && whole >= 1n && whole <= 364n) {
        b += `It is itself a Pattern Day: day ${whole.toString()} of the counted year.\n`;
      } else {
        b += `Counted through the 364-day years, its whole part lands on Pattern Day ${r.patternDay}.\n`;
      }
      b += `Pattern Day ${r.patternDay} is Moon ${r.patternMoon}${r.patternMoonName ? `, ${r.patternMoonName},` : ""} day ${r.patternMoonDay} of the Moon.`;
      add("Its Pattern day", "FACT", b);
    }

    // 5 — THE TONES (FACT)
    if (r.wholeFits && whole >= 1n) {
      let b = "";
      if (whole <= 963n) {
        let bestTone = -1, bestMoon = -1, bestDiff = Infinity;
        for (let i = 0; i < 13; i++) {
          const d = Math.abs(TONES[i] - wholeNum);
          if (d < bestDiff) { bestDiff = d; bestTone = TONES[i]; bestMoon = i + 1; }
        }
        const bn = moonNameOf(bestMoon);
        b += `The tone standing nearest is Moon ${bestMoon}'s ${bestTone} Hz${bn ? ` (${bn})` : ""}, ${bestDiff} away.\n`;
      } else {
        b += "The thirteen tones run from 111 to 963 Hz; this number stands above them all.\n";
      }
      b += `The tone of its own Pattern Moon — Moon ${r.patternMoon}${r.patternMoonName ? `, ${r.patternMoonName}` : ""} — is ${TONES[r.patternMoon - 1]} Hz.`;
      add("The tones", "FACT", b);
    }

    // 6 — THE HEBREW VALUES (LORE-TRADITION: gematria)
    add("The Hebrew values", "LORE-TRADITION", gematriaBody(r, whole));

    // 7 — THE KEPT READING (LORE-TRADITION: Western numerology)
    add("The kept reading", "LORE-TRADITION",
      `In the Western numerology tradition, the root ${r.root} is kept as: ${NUMEROLOGY[r.root]}`
      + "\nThat is the tradition's reading, kept as tradition — not a finding about the number.");

    // 8 — THE WITNESSED SHELF (the house record)
    if (r.witnessedEntry != null) {
      add("The witnessed shelf", "THE HOUSE RECORD",
        "YES — this number already stands on the shelf.\n"
        + `${r.witnessedEntry}\nOn that screen it was ${r.witnessedAs}.`);
    } else {
      let b = "Not on the shelf yet.";
      if (r.root === 9) {
        b += " Its root is 9, the root of the witnessed 999 — but the number itself has not been stood on the shelf.";
      }
      add("The witnessed shelf", "THE HOUSE RECORD", b);
    }
    return blocks;
  }

  return {
    VERSION,
    ROOT_WORDS,
    TONES,
    NUMEROLOGY,
    GEMATRIA,
    WITNESSED,
    digitalRoot,
    read,
  };
});
