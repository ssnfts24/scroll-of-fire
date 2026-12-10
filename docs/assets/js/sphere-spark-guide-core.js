/**
 * sphere-spark-guide-core.js — the Sphere guide Spark's words,
 * pure. Built Dec 9, 2026, under Aaron's direction of the same
 * morning: the Spark on the Sphere should not only say where a
 * thing is — it should BRING the person there and show it; and
 * adding to the Sphere should be easy enough for anyone.
 *
 * This core holds the guide's reading of a visitor's words and
 * its plain-words lines. It is PURE: no DOM, no storage, no
 * clock of its own. The page layer (sphere-spark-guide.js)
 * passes today's coordinate and the house's own schedule core
 * (SparkScheduleCore — the standing word road, whose day
 * phrases and schedule parses this guide rides and never
 * re-derives), and performs every act itself, through the
 * Sphere's standing public roads only.
 *
 * The discipline, pinned by tests:
 *   - Travel changes nothing stored, so it is read at once.
 *   - Adding is a proposal: this core can shape one and read
 *     it back, and its session gives up a write shape ONLY
 *     through confirm() — there is no other road from words
 *     to a write.
 *   - A new proposal supersedes a standing one quietly (the
 *     house's Dec 3, 2026 rule): restating an ask is not a no.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereSparkGuideCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "sphere-spark-guide-core/1.0.0";

  /* The accounts client's own session key (spark-account.js):
   * the keeper's standing authentication on the site. The
   * guide checks only that a session STANDS — the value is
   * the keeper's and is never read out, carried, or shown. */
  const SESSION_KEY = "sof.account.session.v1";

  function sessionStands(value) {
    return typeof value === "string" && value.length > 0;
  }

  const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

  /* ── ENTER NUMEROLOGY (Dec 9, 2026, the Spark Everywhere) ──
   * A number asked plainly — "enter 614", "what does 2223.45
   * mean", or the number standing alone — is read by the
   * Number Witness matching core (passed in as `num`, the
   * same engine the app runs). The reading rides back whole;
   * where the number names a Pattern day, the intent carries
   * that day's stamp so the layer can travel there on the
   * guide's standing roads. Detection is narrow on purpose:
   * an explicit numerology framing, or an ask that is only a
   * number — day phrases and schedule words keep their own
   * roads and are never swallowed. */
  function numberToken(text) {
    const m = /\$?\d[\d,]*\.?\d*/.exec(String(text || ""));
    return m ? m[0] : null;
  }

  function parseNumberAsk(text, ctx, sched, num, moonNames) {
    const raw = String(text || "").trim();
    if (!raw || !num || typeof num.read !== "function") return null;
    const lower = raw.toLowerCase();
    const framed = /\bnumerology\b/i.test(raw)
      || /^enter\s+/i.test(raw)
      || /\bwhat does\b[\s\S]*\bmean\b/i.test(raw)
      || /\bread (the )?(number|it)\b/i.test(raw);
    const bare = /^\$?\d[\d,]*\.?\d*$/.test(raw.replace(/\s+/g, ""));
    if (!framed && !bare) return null;
    const token = numberToken(raw);
    if (!token) return null;
    const reading = num.read(token, moonNames);
    if (!reading || !reading.valid) return null;
    let stamp = null;
    if (reading.patternDay >= 1 && sched && ctx) {
      const hit = sched.parseDayPhrase(`pattern day ${reading.patternDay}`, ctx);
      if (hit && hit.stamp) stamp = hit.stamp;
    }
    return { kind: "number", reading, stamp };
  }

  /* The guide's spoken summary of a reading — built only
   * from the reading's own computed ground. */
  function numberSummary(reading) {
    if (!reading || !reading.valid) return "That did not read as a number.";
    let s = `${reading.canonical} — every digit added: ${reading.chainText}. It walks down to ${reading.root}.`;
    if (reading.patternDay >= 1) {
      s += ` Its whole part lands on Pattern Day ${reading.patternDay} — Moon ${reading.patternMoon}${reading.patternMoonName ? `, ${reading.patternMoonName},` : ""} day ${reading.patternMoonDay} — and I have brought you there.`;
    }
    if (reading.witnessedEntry) {
      s += ` And it already stands on the witnessed shelf: ${reading.witnessedEntry}. The whole matching-up stands below.`;
    } else {
      s += " The whole matching-up stands below.";
    }
    return s;
  }

  /* ── ADD WHATEVER: the keeper's saying or mark ─────────────
   * "stand this on the Sphere: <words>" composes a keeper
   * mark in the keeper-feed contract's exact shape (PR #556:
   * keys color, day, image, topic, words — nothing else).
   * day is the Pattern day INDEX: whole days from the anchor
   * 2026-04-17, so Pattern Day 237 = index 236 — the standing
   * reckoning the marks road has always used. The mark is
   * read back whole and kept only on the keeper's yes, in
   * the guide's local pending store (PENDING_MARKS_KEY):
   * the feed key SPHERE_KEEPER_KEY does not stand yet, so
   * the honest line rides with every kept mark. */
  const MARK_COLOR = "#FFD35C";
  const PENDING_MARKS_KEY = "sof.sphere-guide.pending-marks.v1";
  const MARK_PENDING_LINE = "kept here until the keeper key stands";

  function dayIndexForCtx(ctx) {
    if (!ctx || !Number.isFinite(ctx.todayPatternDay)) return null;
    return ctx.todayPatternDay - 1;
  }

  /* The app's own discipline: the keeper's words ride
   * verbatim (capped at the contract's 2000); the topic is
   * the words' first line (capped at 140). */
  function composeKeeperMark(words, dayIndex) {
    const w = String(words || "").trim().slice(0, 2000);
    if (!w || !Number.isFinite(dayIndex)) return null;
    let topic = w.split("\n")[0].trim().slice(0, 140);
    if (!topic) topic = w.slice(0, 140);
    return { color: MARK_COLOR, day: dayIndex, image: "", topic, words: w };
  }

  /* "stand it on the Sphere" after a number reading: the
   * mark's words are the app's composed sentence when the
   * keeper gives none of their own. */
  function markWordsForReading(reading, todayPatternDay) {
    if (!reading || !reading.valid) return "";
    return `Witnessed: ${reading.canonical} — walks down to ${reading.root}, read on Pattern Day ${todayPatternDay}.`;
  }

  function parseStandAsk(text, ctx) {
    const raw = String(text || "").trim();
    const m = /^stand\s+(this|it|that)\s+on\s+the\s+sphere\b\s*:?\s*/i.exec(raw);
    if (!m) return null;
    const words = raw.slice(m[0].length).trim();
    const dayIndex = dayIndexForCtx(ctx);
    if (dayIndex == null) return { kind: "invalid", message: "I could not reckon today just now — the mark needs its day." };
    if (words) {
      const mark = composeKeeperMark(words, dayIndex);
      return mark ? { kind: "mark", mark } : { kind: "invalid", message: "Those words did not compose into a mark." };
    }
    // No words of their own: the mark rides the last number
    // reading, which the layer holds.
    return { kind: "mark", fromReading: true, dayIndex };
  }

  function markReadBack(mark, sched, stamp) {
    const when = stamp ? sched.restateDay(stamp) : `Pattern day index ${mark.day}`;
    return `Here is the whole of it — a keeper mark for ${when}: “${mark.words}” It will stand in the keeper feed's exact shape (colour ${mark.color}, day ${mark.day}). Shall I keep it? It is ${MARK_PENDING_LINE} — kept on this device, in the guide's keeping, and pushed when the road opens. Nothing is kept until you say yes.`;
  }

  function markKeptLine(mark) {
    return `Kept — “${mark.topic}” now stands in the guide's keeping on this device, ${MARK_PENDING_LINE}. When the keeper key stands, the marks kept here will be pushed to the Sphere.`;
  }

  /* The mark session: the same discipline as the plan
   * session — the composed mark leaves only through
   * confirm(), exactly once. */
  function createMarkSession() {
    let standing = null;
    return {
      state() { return standing ? "proposed" : "idle"; },
      proposal() { return standing; },
      propose(mark) { standing = mark || null; return standing; },
      confirm() {
        if (!standing) return null;
        const m = standing;
        standing = null;
        return m;
      },
      cancel() {
        const had = Boolean(standing);
        standing = null;
        return had;
      },
    };
  }

  /* ── The adding parse ──────────────────────────────────────
   * "add food bank every Friday", "schedule market day on
   * Moon 10 day 5". The recurrence words are lifted out first
   * (the schedule core reads a bare weekday as the next
   * standing of that weekday — exactly the first standing a
   * weekly plan needs), then the standing schedule parse
   * reads the rest. */
  function parseAddAsk(text, ctx, sched) {
    const raw = String(text || "").trim();
    if (!raw || !ctx || !ctx.todayCivil || !sched) return null;

    let recurrence = null;
    let rest = raw;
    const every = /\bevery\s+(day|week|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i.exec(raw);
    if (every) {
      const word = every[1].toLowerCase();
      recurrence = word === "day"
        ? { frequency: "daily", interval: 1, words: "every day" }
        : word === "week"
          ? { frequency: "weekly", interval: 1, words: "every week" }
          : { frequency: "weekly", interval: 1, weekday: word, words: `every ${word[0].toUpperCase()}${word.slice(1)}` };
      rest = raw.replace(every[0], recurrence.weekday ? recurrence.weekday : " ").replace(/\s+/g, " ").trim();
      // "add food bank every Friday" → the core reads
      // "add food bank Friday": the next Friday is the first
      // standing. A daily plan needs its first day named or
      // it starts today.
      if (recurrence.frequency === "daily" && !/\b(on|for|at)\b/i.test(rest)) rest = `${rest} today`;
    }

    const parsed = sched.parseScheduleRequest(rest, ctx);
    if (!parsed) return null;
    if (parsed.kind === "invalid") return { kind: "invalid", message: parsed.message };
    if (parsed.kind !== "schedule") return { kind: "not-guide", family: parsed.kind };
    if (parsed.needsDay) {
      return { kind: "add", needsDay: true, title: parsed.title, category: parsed.category, recurrence };
    }
    return {
      kind: "add",
      proposal: {
        title: parsed.title,
        category: parsed.category,
        stamp: parsed.stamp,
        time: parsed.time || null,
        partOfDay: parsed.partOfDay || null,
        recurrence,
      },
    };
  }

  /* ── The guide's reading of any ask ────────────────────────
   * ctx: { todayCivil, todayPatternDay, todayAnchorYear }.
   * Returns one intent; the layer performs it. */
  function parseGuideAsk(text, ctx, sched, num, moonNames) {
    const raw = String(text || "").trim().replace(/\s+/g, " ");
    if (!raw || !ctx || !ctx.todayCivil || !sched) return { kind: "unknown" };
    const lower = raw.toLowerCase();

    // What stands on this day — asked a dozen plain ways.
    if (/\bwhat('s| is| stands| happens)\b[^.]*\b(this day|today|here|on it)\b/i.test(raw)
      || /^what stands\b/i.test(raw)
      || /\bwhat('s| is) on this day\b/i.test(raw)) {
      return { kind: "describe" };
    }

    // Add whatever: "stand this on the Sphere: <words>" —
    // the keeper's saying or witnessed moment, composed as a
    // keeper mark. Checked before the schedule verbs: these
    // words are the keeper's, not a plan's.
    const stand = parseStandAsk(raw, ctx);
    if (stand) return stand;

    // Enter numerology: a number asked plainly is read whole
    // by the Number Witness core, before the adding verbs —
    // "enter 614" is a reading, never a plan.
    const number = parseNumberAsk(raw, ctx, sched, num, moonNames);
    if (number) return number;

    // When does Moon N begin — a travel AND an answer.
    const moonBegin = /\bwhen does moon\s+(\d{1,2})\s+(begin|start)\b/i.exec(raw);
    if (moonBegin) {
      const moon = Number(moonBegin[1]);
      if (moon < 1 || moon > 13) {
        return { kind: "invalid", message: "The year holds thirteen Moons — name one of those and I will take you to its first day." };
      }
      const hit = sched.parseDayPhrase(`moon ${moon} day 1`, ctx);
      if (hit && hit.stamp) return { kind: "moon-begin", moon, stamp: hit.stamp };
      return { kind: "invalid", message: "I could not find that Moon's first day just now." };
    }

    // Adding wears a schedule verb up front.
    if (/^(schedule|add|plan|put|book|set|remind)\b/i.test(raw)) {
      return parseAddAsk(raw, ctx, sched) || { kind: "unknown" };
    }

    // Travel — the standing show-command road.
    const shown = sched.parseShowCommand(raw, ctx);
    if (shown) {
      switch (shown.action) {
        case "day":
          return { kind: "travel", stamp: shown.stamp, open: true };
        case "moon": {
          const hit = sched.parseDayPhrase(`moon ${shown.moon} day 1`, ctx);
          return hit && hit.stamp
            ? { kind: "travel", stamp: hit.stamp, open: true }
            : { kind: "invalid", message: "I could not find that Moon just now." };
        }
        case "today": {
          const hit = sched.parseDayPhrase("today", ctx);
          return hit && hit.stamp
            ? { kind: "travel", stamp: hit.stamp, open: true }
            : { kind: "invalid", message: "I could not find today just now." };
        }
        case "openDay":
          return { kind: "describe", open: true };
        case "openDeepTime":
          return { kind: "open-deep-time" };
        case "invalid":
          return { kind: "invalid", message: shown.message };
        default:
          // Layers, freezing, the farm, the day-line: real
          // roads, kept by the keeper's own Spark panel and
          // the Sphere's own controls — the guide says so
          // plainly rather than half-driving them.
          return { kind: "not-guide", family: shown.action };
      }
    }

    if (/^(help|what can you do|hi|hello|hey)\b/i.test(lower)) return { kind: "help" };
    return { kind: "unknown" };
  }

  /* ── Plain-words lines ───────────────────────────────────── */

  function travelLine(stamp, sched) {
    if (!stamp) return "Here we are.";
    if (stamp.outsideDay) {
      return stamp.patternDay === 365
        ? "Here it is — the Day Out of Time. It stands outside the count, after the last Moon, and the Sphere shows it in its own place."
        : "Here it is — the Deep Time Day, outside the count, in its own place on the Sphere.";
    }
    return `Here we are — ${sched.restateDay(stamp)}. This is the day, open in front of you.`;
  }

  function moonBeginLine(moon, stamp, sched) {
    return `Moon ${moon} begins here — ${sched.restateDay(stamp)}. I have brought you to its first day.`;
  }

  function describeLine(facts, sched) {
    const head = facts && facts.stamp ? sched.restateDay(facts.stamp) : "This day";
    const items = (facts && facts.items) || [];
    if (!items.length) {
      return `${head}. Nothing is set on this day yet — it stands open.`;
    }
    const list = items.map((t) => `“${t}”`).join(", ");
    return `${head}. Standing on this day: ${list}.`;
  }

  function proposalReadBack(proposal, sched) {
    const when = sched.restateDay(proposal.stamp);
    const again = proposal.recurrence ? `, ${proposal.recurrence.words}` : "";
    const at = proposal.time
      ? ` at ${sched.timeWords ? sched.timeWords(proposal.time) : proposal.time}`
      : proposal.partOfDay ? ` in the ${proposal.partOfDay}` : "";
    return `Here is what I heard: set “${proposal.title}” on ${when}${at}${again}. I have put that day in front of you on the Sphere. Shall I set it? Nothing is written until you say yes.`;
  }

  function addedLine(proposal, sched) {
    const again = proposal.recurrence ? ` It stands ${proposal.recurrence.words} from there.` : "";
    return `Done — “${proposal.title}” now stands on ${sched.restateDay(proposal.stamp)}.${again} You can see it on the Sphere.`;
  }

  const SIGN_IN_LINE =
    "Adding is the keeper's road — sign in to your account on the site, and then I can set things with you. Until then, I can take you to any day and show you what stands there.";

  const HELP_LINE =
    "I can take you to any day — say “show me Pattern Day 100”, “take me to the Day Out of Time”, or “when does Moon 10 begin”. Ask “what stands on this day” and I will tell you. Give me a number — “enter 999” or “what does 2223.45 mean” — and I will read its whole matching-up and bring you to the Pattern day it names. If you are the keeper and signed in, I can also set things: “add food bank every Friday”, or stand a saying on the Sphere: “stand this on the Sphere: your words”.";

  const UNKNOWN_LINE =
    "I did not catch that. Name a day and I will take you there — a Pattern Day, a Moon and day, a weekday, or a date. Or ask me what stands on this day.";

  const NOT_GUIDE_LINE =
    "That road is kept by the Sphere's own controls and your own Spark's panel — I guide, and I set simple things. Name a day and I will take you there.";

  /* ── The proposal session ──────────────────────────────────
   * The only road from words to a write. propose() holds a
   * proposal; confirm() hands back the write shape ONCE and
   * clears; cancel() clears and hands back nothing. */
  function createSession() {
    let standing = null;
    return {
      state() { return standing ? "proposed" : "idle"; },
      proposal() { return standing; },
      propose(proposal) {
        // A new proposal supersedes a standing one quietly.
        standing = proposal || null;
        return standing;
      },
      confirm() {
        if (!standing) return null;
        const p = standing;
        standing = null;
        return {
          title: p.title,
          category: p.category || "event",
          date: p.stamp.civilDate,
          time: p.time || undefined,
          allDay: !p.time,
          notes: p.partOfDay
            ? `Set by telling the Sphere's guide Spark — in the ${p.partOfDay}, no clock time set.`
            : "Set by telling the Sphere's guide Spark on the Sphere page.",
          recurrence: p.recurrence
            ? { frequency: p.recurrence.frequency, interval: p.recurrence.interval || 1 }
            : undefined,
        };
      },
      cancel() {
        const had = Boolean(standing);
        standing = null;
        return had;
      },
    };
  }

  return {
    VERSION,
    SESSION_KEY,
    sessionStands,
    parseGuideAsk,
    parseAddAsk,
    parseNumberAsk,
    numberSummary,
    parseStandAsk,
    composeKeeperMark,
    markWordsForReading,
    markReadBack,
    markKeptLine,
    createMarkSession,
    MARK_COLOR,
    PENDING_MARKS_KEY,
    MARK_PENDING_LINE,
    travelLine,
    moonBeginLine,
    describeLine,
    proposalReadBack,
    addedLine,
    createSession,
    SIGN_IN_LINE,
    HELP_LINE,
    UNKNOWN_LINE,
    NOT_GUIDE_LINE,
  };
});
