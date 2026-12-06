/*
 * The Almanac Lore — the pure core (Sphere Layers programme,
 * stage two, the lore half; Aaron, Dec 5, 2026: "Build it
 * all"). The farm almanac (sphere-almanac-core.js) is the
 * RECORD half of this layer and stands untouched; this core
 * is the LORE half: planting windows, frost dates, Moon
 * lore, seasonal outlooks, and the season's working asks
 * for the farm's place — the Randle and Morton valley in
 * the Lewis County foothills of Washington — written in
 * our own words in the lore tables draft of Dec 5, 2026.
 * Nothing here is copied from any published almanac.
 *
 * THE LABEL LAW IS ABSOLUTE. Lore never stands where a
 * fact stands and the two never share a mark. Every lore
 * line this core speaks carries its label in its own
 * words — "Lore, from the almanac tradition: ..." — and
 * the farm's own record, when it stands beside the lore,
 * is named as the farm's own record, never as lore. The
 * forecast's frost star (a fact, with its source and hour,
 * in the weather layer) and this core's frost dates (lore)
 * stay in separate blocks in separate words.
 *
 * The figures are honest ranges for the valley floor and
 * lower foothills, not promises: a frost date is the
 * middle of the run of years, and any one year can land
 * weeks either side of it. The tables say so where they
 * stand.
 *
 * Pure: no DOM, no storage, no clock of its own, and no
 * calendar of its own. The layer (sphere-almanac-lore.js)
 * hands this core civil dates as letters and the day's
 * Moon standing as the ONE lunar authority reckoned it;
 * the Moon's phase is never computed here. The layer turns
 * civil dates into ring seats through the one calendar
 * authority's shape (PatternCalendar.fromCivilDate at
 * local noon, boundaryMode "midnight"), exactly as the
 * weather layer's patternStandingFor does.
 *
 * The proposal road's words also stand here: the Almanac
 * proposes, the keeper decides — an offer in plain words,
 * once per window per year; a decline is kept and never
 * re-offered; a yes is kept as kept. The state words are
 * pure (a hold goes in, a hold comes out); the layer keeps
 * the hold and does the writing, through the one planner's
 * public face only.
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.SphereAlmanacLoreCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var LABEL = "Lore, from the almanac tradition: ";
  var PLACE = "the Randle and Morton valley in the Lewis County foothills of Washington";
  var SYNODIC = 29.530588853;

  var MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  /* ── helpers ─────────────────────────────────────────── */

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function parseIso(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return null;
    return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
  }

  function isoOf(year, month, day) {
    return year + "-" + pad2(month) + "-" + pad2(day);
  }

  function dateInWords(iso) {
    var p = parseIso(iso);
    if (!p) return String(iso || "");
    return MONTHS[p.month - 1] + " " + p.day + ", " + p.year;
  }

  function monthDayInWords(md) {
    return MONTHS[md[0] - 1] + " " + md[1];
  }

  /* A [month, day] pair as a sortable number in the year. */
  function mdKey(md) { return md[0] * 100 + md[1]; }

  function inRange(md, range) {
    var k = mdKey(md);
    return k >= mdKey(range.start) && k <= mdKey(range.end);
  }

  function addDays(iso, days) {
    var p = parseIso(iso);
    if (!p) return null;
    var d = new Date(Date.UTC(p.year, p.month - 1, p.day + days, 12));
    return isoOf(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  }

  /* ── the frost dates (lore, as written) ──────────────── */

  var FROST = {
    lastSpring: { monthDay: [4, 24] },
    firstAutumn: { monthDay: [10, 12] },
    frostFreeDays: 170
  };

  function lastSpringFrostLine() {
    return LABEL + "the last spring frost comes about April 24, in the middle of the years. "
      + "Tender things set out before the middle of May are gambling.";
  }

  function firstAutumnFrostLine() {
    return LABEL + "the first autumn frost comes about October 12, in the middle of the years. "
      + "The first hard frost, the killing kind at 28 degrees or below, usually follows two to three weeks later.";
  }

  function frostFreeLine() {
    return LABEL + "the frost-free stretch runs about 170 days in a middling year.";
  }

  function frostHonestyLine() {
    return LABEL + "a frost date is the middle of the run of years, and any one year can land weeks either side of it.";
  }

  function frostLines() {
    return [lastSpringFrostLine(), firstAutumnFrostLine(), frostFreeLine()];
  }

  /* The farm's own seen first frost, named as the farm's
   * own record — never as lore. farmSeen: {civilDate} from
   * the record half's model, or null. */
  function farmFrostLine(farmSeen) {
    if (!farmSeen || !farmSeen.civilDate) return null;
    return "From the farm's own almanac: first frost was seen on "
      + dateInWords(farmSeen.civilDate) + " — the farm's own record, not lore.";
  }

  /* A frost asking answered: the lore line first, labelled,
   * and the farm's own seen date beside it when one stands.
   * which: "first" (autumn) or "last" (spring). */
  function frostAnswerLines(which, farmSeen) {
    var lines = [which === "last" ? lastSpringFrostLine() : firstAutumnFrostLine()];
    var farm = which === "first" ? farmFrostLine(farmSeen) : null;
    if (farm) lines.push(farm);
    else if (which === "first") {
      lines.push("The farm's own almanac holds no first frost seen yet, so the lore date is the only one standing.");
    }
    lines.push(frostHonestyLine());
    return lines;
  }

  /* ── the planting windows (lore, as written) ─────────── */
  /* Thirteen windows from the tables draft. Ranges are
   * civil [month, day] stretches within one civil year. */

  var WINDOWS = [
    { id: "garlic", name: "Garlic", askWords: ["garlic"],
      note: "In before the ground freezes, roots down before winter, up with the spring.",
      ranges: [{ start: [10, 15], end: [11, 15] }] },
    { id: "peas", name: "Peas", askWords: ["peas", "pea"],
      note: "Again in August for a fall crop, where the year is kind.",
      ranges: [{ start: [2, 20], end: [3, 31] }, { start: [8, 1], end: [8, 20] }] },
    { id: "potatoes", name: "Potatoes", askWords: ["potatoes", "potato"],
      note: "The old rule: when the dandelions bloom in the open field.",
      ranges: [{ start: [3, 15], end: [4, 30] }] },
    { id: "broad-beans", name: "Broad beans", askWords: ["broad beans", "broad bean"],
      note: "",
      ranges: [{ start: [2, 15], end: [3, 31] }] },
    { id: "onions", name: "Onions and sets", askWords: ["onions", "onion", "sets"],
      note: "",
      ranges: [{ start: [3, 1], end: [4, 15] }] },
    { id: "carrots", name: "Carrots", askWords: ["carrots", "carrot"],
      note: "Sown in succession.",
      ranges: [{ start: [4, 1], end: [7, 15] }] },
    { id: "hardy-greens", name: "Kale, chard, and the hardy greens", askWords: ["kale", "chard", "greens"],
      note: "These stand through frost and sweeten in it.",
      ranges: [{ start: [3, 15], end: [5, 15] }, { start: [7, 15], end: [8, 31] }] },
    { id: "winter-squash", name: "Winter squash and pumpkins", askWords: ["squash", "pumpkins", "pumpkin"],
      note: "Once the soil is warm to the hand.",
      ranges: [{ start: [5, 15], end: [6, 1] }] },
    { id: "dry-beans", name: "Dry beans", askWords: ["dry beans"],
      note: "",
      ranges: [{ start: [5, 10], end: [6, 10] }] },
    { id: "sweet-corn", name: "Sweet corn", askWords: ["sweet corn", "corn"],
      note: "In blocks, in succession.",
      ranges: [{ start: [5, 10], end: [6, 20] }] },
    { id: "tomatoes-peppers", name: "Tomatoes and peppers, set out", askWords: ["tomatoes", "tomato", "peppers", "pepper"],
      note: "After the nights hold above 50, under cover before that.",
      ranges: [{ start: [5, 20], end: [6, 10] }] },
    { id: "fall-brassicas", name: "Fall brassicas (cabbage, broccoli for autumn)", askWords: ["cabbage", "broccoli", "brassicas", "brassica"],
      note: "",
      ranges: [{ start: [6, 15], end: [7, 15] }] },
    { id: "cover-crop", name: "Cover crop (crimson clover, winter rye)", askWords: ["cover crop", "clover", "rye"],
      note: "On any bed that would otherwise stand bare.",
      ranges: [{ start: [9, 1], end: [10, 1] }] }
  ];

  function windowById(id) {
    for (var i = 0; i < WINDOWS.length; i++) if (WINDOWS[i].id === id) return WINDOWS[i];
    return null;
  }

  function windowsForDate(iso) {
    var p = parseIso(iso);
    if (!p) return [];
    var md = [p.month, p.day];
    return WINDOWS.filter(function (w) {
      return w.ranges.some(function (r) { return inRange(md, r); });
    });
  }

  function rangeWords(range) {
    return monthDayInWords(range.start) + " to " + monthDayInWords(range.end);
  }

  function windowLine(w) {
    if (!w) return "";
    var ranges = w.ranges.map(rangeWords);
    var span = ranges.length === 1
      ? "runs " + ranges[0]
      : "runs " + ranges.slice(0, -1).join(", ") + ", and again " + ranges[ranges.length - 1];
    var line = LABEL + "the " + w.name + " window " + span + ".";
    if (w.note) line += " " + w.note;
    return line;
  }

  function windowForAskWord(word) {
    var w = String(word || "").toLowerCase();
    for (var i = 0; i < WINDOWS.length; i++) {
      if (WINDOWS[i].askWords.indexOf(w) !== -1) return WINDOWS[i];
    }
    return null;
  }

  /* Every civil date a window covers in a civil year, as
   * ISO letters, in order. The layer turns these into ring
   * seats through the one calendar authority. */
  function windowDatesForYear(w, year) {
    if (!w || !year) return [];
    var out = [];
    w.ranges.forEach(function (r) {
      var cur = isoOf(year, r.start[0], r.start[1]);
      var end = isoOf(year, r.end[0], r.end[1]);
      var guard = 0;
      while (cur <= end && guard < 400) {
        out.push(cur);
        cur = addDays(cur, 1);
        guard += 1;
      }
    });
    return out;
  }

  /* The range a proposal speaks for on a given day: the
   * range holding the day, else the next range to open
   * this year, else the year's first range. */
  function proposalRangeFor(w, iso) {
    if (!w) return null;
    var p = parseIso(iso);
    if (!p) return w.ranges[0];
    var md = [p.month, p.day];
    for (var i = 0; i < w.ranges.length; i++) if (inRange(md, w.ranges[i])) return w.ranges[i];
    for (var j = 0; j < w.ranges.length; j++) if (mdKey(w.ranges[j].start) >= mdKey(md)) return w.ranges[j];
    return w.ranges[0];
  }

  /* The named planting days of one range in one year: its
   * first day, every seventh day after, and its last day —
   * a weekly sowing rhythm, named here so the offer can
   * name exactly the days it proposes. */
  function plantingDaysForRange(range, year) {
    if (!range || !year) return [];
    var start = isoOf(year, range.start[0], range.start[1]);
    var end = isoOf(year, range.end[0], range.end[1]);
    var days = [];
    var cur = start;
    while (cur < end) {
      days.push(cur);
      cur = addDays(cur, 7);
    }
    if (days[days.length - 1] !== end) days.push(end);
    return days;
  }

  function plantingDaysFor(w, iso) {
    var p = parseIso(iso);
    if (!w || !p) return [];
    return plantingDaysForRange(proposalRangeFor(w, iso), p.year);
  }

  /* ── Moon lore (labelled tradition, as written) ──────── */
  /* The day's Moon standing is handed in by the layer from
   * the ONE lunar authority — {waxing, ageDays} — and is
   * never computed here. This core only reads the standing
   * against the tradition's own turn points. */

  var MOON_LORE = {
    waxing: "plant by the waxing Moon the things that fruit above the ground: leaf and fruit bearers are said to draw up with the light.",
    waning: "plant by the waning Moon the things that root below it: roots and bulbs are said to settle down with the dark.",
    turning: "the day the Moon turns is a resting day in the old telling: no sowing, no setting out.",
    lastQuarter: "weed and prune on the waning Moon, near the last quarter, when the sap is said to run low and the cut heals slow and clean.",
    standing: "this is tradition, kept because the tradition is part of what this calendar is for. It stands labelled as lore wherever it stands, never as a fact and never with the weather's marks."
  };

  function moonLoreLines(standing) {
    if (!standing || typeof standing.ageDays !== "number" || typeof standing.waxing !== "boolean") return [];
    var age = standing.ageDays;
    var points = [0, SYNODIC / 4, SYNODIC / 2, (3 * SYNODIC) / 4, SYNODIC];
    var turning = points.some(function (pt) { return Math.abs(age - pt) <= 0.75; });
    if (turning) return [LABEL + MOON_LORE.turning, LABEL + MOON_LORE.standing];
    if (standing.waxing) return [LABEL + MOON_LORE.waxing, LABEL + MOON_LORE.standing];
    var lines = [LABEL + MOON_LORE.waning];
    var lastQ = (3 * SYNODIC) / 4;
    if (age >= lastQ - 1 && age <= lastQ + 3.5) lines.push(LABEL + MOON_LORE.lastQuarter);
    lines.push(LABEL + MOON_LORE.standing);
    return lines;
  }

  /* ── the seasons: outlooks and working asks ──────────── */

  var SEASONS = ["winter", "spring", "summer", "autumn"];
  var SEASON_MONTHS = {
    winter: [12, 1, 2],
    spring: [3, 4, 5],
    summer: [6, 7, 8],
    autumn: [9, 10, 11]
  };

  function seasonForDate(iso) {
    var p = parseIso(iso);
    if (!p) return null;
    for (var i = 0; i < SEASONS.length; i++) {
      if (SEASON_MONTHS[SEASONS[i]].indexOf(p.month) !== -1) return SEASONS[i];
    }
    return null;
  }

  var OUTLOOKS = {
    winter: "Winter: a wet, cold winter in the foothills, rain in the valley and snow standing low on the ridges by Christmas in most years.",
    spring: "Spring: a slow, muddy spring; the ground takes seed late in the low places and the last frost keeps its April appointment.",
    summer: "Summer: a dry summer from July on; the well and the water barrels want watching from the middle of July.",
    autumn: "Autumn: the rains return by the middle of October; hay and firewood want to be under cover before they do."
  };

  function outlookLine(season) {
    if (!OUTLOOKS[season]) return null;
    return LABEL + OUTLOOKS[season];
  }

  /* The season's working asks, as written. Each names the
   * seasons it stands in; the hatching and breeding
   * seasons keep their own farm record and are never ruled
   * by this table — the note stands with the asks. */
  var SEASON_ASKS = [
    { id: "mud-season", seasons: ["winter", "spring"],
      text: "Mud season, late winter into spring: keep wheels off the soft ground; gravel and drainage before planting." },
    { id: "hay-weather", seasons: ["summer"],
      text: "Hay weather, late June into July: cut on a dry stretch of three days or better — the Sphere's weather marks, not this table, say which stretch." },
    { id: "well-watching", seasons: ["summer", "autumn"],
      text: "The well wants watching, from mid-July until the autumn rains: check the water weekly." },
    { id: "deep-bedding", seasons: ["autumn", "winter", "spring"],
      text: "Deep bedding, from the first hard frost until the last: the animals want the deep bedding kept fresh." },
    { id: "wood-under-cover", seasons: ["autumn"],
      text: "Wood under cover by October 1." }
  ];
  var SEASON_ASKS_NOTE = "The hatching and breeding seasons keep their own farm record; this table does not rule them.";

  function seasonAsksLines(season) {
    var asks = SEASON_ASKS.filter(function (a) { return a.seasons.indexOf(season) !== -1; });
    if (!asks.length) return [];
    var lines = asks.map(function (a) { return LABEL + a.text; });
    lines.push(SEASON_ASKS_NOTE);
    return lines;
  }

  /* ── the day card's almanac lines ────────────────────── */
  /* ctx: {civilDate, moonStanding, farmSeenFirstFrost,
   * otherYearEntries: [{words, civilDate}]} — the farm's
   * own entries for this day in other years, read by the
   * layer from the record half's model, never written to.
   * Order, as the design settles: the window the day stands
   * in, the frost lines with their source named, the Moon
   * lore line, the farm's own entries. */

  function dayCardLines(ctx) {
    if (!ctx || !ctx.civilDate) return [];
    var lines = [];
    var wins = windowsForDate(ctx.civilDate);
    if (wins.length) wins.forEach(function (w) { lines.push(windowLine(w)); });
    else lines.push(LABEL + "no planting window stands open on this day.");
    lines.push(lastSpringFrostLine());
    lines.push(firstAutumnFrostLine());
    var farm = farmFrostLine(ctx.farmSeenFirstFrost);
    if (farm) lines.push(farm);
    moonLoreLines(ctx.moonStanding).forEach(function (l) { lines.push(l); });
    (Array.isArray(ctx.otherYearEntries) ? ctx.otherYearEntries : []).forEach(function (e) {
      if (!e || !e.words || !e.civilDate) return;
      var p = parseIso(e.civilDate);
      lines.push("From the farm's own almanac, on this day in " + (p ? p.year : "") + ": “" + e.words + "”");
    });
    return lines;
  }

  /* ── the proposal road: the state words ──────────────── */
  /* The hold the layer keeps: {version, windows: {
   * "<windowId>:<year>": "offered" | "declined" | "kept"
   * }}. An offer is made once per window per year, from the
   * unoffered state only; declined is never re-offered, and
   * neither is offered or kept. Pure: a hold goes in, a new
   * hold comes out; the layer keeps and carries it. */

  var PROPOSAL_STATES = ["offered", "declined", "kept"];

  function proposalKey(windowId, year) { return windowId + ":" + year; }

  function proposalState(hold, windowId, year) {
    if (!hold || !hold.windows) return "unoffered";
    var s = hold.windows[proposalKey(windowId, year)];
    return PROPOSAL_STATES.indexOf(s) !== -1 ? s : "unoffered";
  }

  function shouldOffer(hold, windowId, year) {
    return proposalState(hold, windowId, year) === "unoffered";
  }

  function withProposalState(hold, windowId, year, state) {
    var next = { version: 1, windows: {} };
    if (hold && hold.windows) {
      Object.keys(hold.windows).forEach(function (k) { next.windows[k] = hold.windows[k]; });
    }
    if (PROPOSAL_STATES.indexOf(state) !== -1) next.windows[proposalKey(windowId, year)] = state;
    return next;
  }

  function setTagFor(windowId, year) {
    return "almanac-lore-" + windowId + "-" + year;
  }

  function proposalOfferLine(w, iso) {
    var days = plantingDaysFor(w, iso);
    var named = days.map(function (d) { return dateInWords(d); }).join(", ");
    return "The Almanac proposes, and you decide: shall I put the " + w.name + " planting days on your calendar — "
      + named + "? Say “put the " + w.name + " days on” and they stand as one set you can take off by the same words; "
      + "say “no” and I will not offer them again this year.";
  }

  function proposalKeptLine(w, days) {
    return "Kept. The " + w.name + " planting days stand on your calendar as one set — "
      + days.map(function (d) { return dateInWords(d); }).join(", ")
      + ". Say “take off the " + w.name + " days” and the whole set comes off together. "
      + "They were set from the almanac lore, and each one says so.";
  }

  function proposalDeclinedLine(w) {
    return "Left unset, then — the " + w.name + " days stay off your calendar, and I will not offer them again this year.";
  }

  function proposalRemovedLine(w, count) {
    return count > 0
      ? "Taken off. The " + w.name + " planting set — " + count + (count === 1 ? " day" : " days") + " — is off your calendar."
      : "No " + w.name + " planting set stands on your calendar to take off.";
  }

  function planTitleFor(w) {
    return w.name + " planting day — from the almanac lore";
  }

  /* ── the asking grammar ──────────────────────────────── */

  function normalizeAsking(text) {
    return String(text == null ? "" : text)
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, "\"")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?.!\s]+$/, "");
  }

  /* The farm's own record guards: questions about what the
   * farm SAW are the record half's to answer, never the
   * lore's — the same fence the weather layer keeps. */
  function farmRecordGuard(t) {
    return /\b(we saw|we last|did we|we see|seen|our farm|on the farm|last see|last seen)\b/.test(t);
  }

  function askWordIn(t) {
    var words = t.split(/[^a-z]+/).filter(Boolean);
    for (var i = 0; i < WINDOWS.length; i++) {
      var askWords = WINDOWS[i].askWords;
      for (var j = 0; j < askWords.length; j++) {
        if (askWords[j].indexOf(" ") !== -1) {
          if (t.indexOf(askWords[j]) !== -1) return WINDOWS[i];
        } else if (words.indexOf(askWords[j]) !== -1) {
          return WINDOWS[i];
        }
      }
    }
    return null;
  }

  function parseLoreAsking(text) {
    var t = normalizeAsking(text);
    if (!t) return null;
    if (/^(yes|yes please|do it|put them on|add them)$/.test(t)) {
      return { kind: "proposal-answer", answer: "yes" };
    }
    if (/^(no|no thanks|not now|leave it|leave them)$/.test(t)) {
      return { kind: "proposal-answer", answer: "no" };
    }
    var crop = askWordIn(t);
    if (crop && /\b(take off|remove|take down)\b/.test(t)) {
      return { kind: "remove-proposal", windowId: crop.id };
    }
    if (crop && /^put the\b/.test(t) && /\bdays on\b/.test(t)) {
      return { kind: "put-proposal", windowId: crop.id };
    }
    if (/\bfrost\b/.test(t) && !farmRecordGuard(t)) {
      if (/\blast\b/.test(t)) return { kind: "frost", which: "last" };
      if (/\bfirst\b/.test(t)) return { kind: "frost", which: "first" };
      return { kind: "frost", which: "first" };
    }
    if (crop && /\b(plant|planting|sow|sowing|set out|window)\b/.test(t)) {
      return { kind: "window", windowId: crop.id };
    }
    if (/\bwhat does the season ask\b/.test(t) || /\bseason ask\b/.test(t)) {
      return { kind: "season-asks" };
    }
    var seasonMatch = /\b(winter|spring|summer|autumn|fall)\b/.exec(t);
    if (/\boutlook\b/.test(t) || (seasonMatch && /\b(look like|be like|coming|ahead)\b/.test(t))) {
      var season = seasonMatch ? (seasonMatch[1] === "fall" ? "autumn" : seasonMatch[1]) : null;
      return { kind: "outlook", season: season };
    }
    if (/\bmoon\b/.test(t) && /\b(plant|sow|lore|tradition|say|tells|told)\b/.test(t)) {
      return { kind: "moon" };
    }
    return null;
  }

  /* ctx: {civilDate, moonStanding, farmSeenFirstFrost,
   * hold} — the answers. A window answer carries the
   * proposal offer line when the hold says the offer is
   * due; the layer marks the offer made. */
  function answerAsking(intent, ctx) {
    if (!intent || !ctx) return null;
    if (intent.kind === "window") {
      var w = windowById(intent.windowId);
      if (!w) return null;
      var lines = [windowLine(w)];
      var p = parseIso(ctx.civilDate);
      var due = Boolean(p && shouldOffer(ctx.hold, w.id, p.year));
      if (due) lines.push(proposalOfferLine(w, ctx.civilDate));
      return { state: "answer", lines: lines, offerWindowId: due ? w.id : null };
    }
    if (intent.kind === "frost") {
      return { state: "answer", lines: frostAnswerLines(intent.which, ctx.farmSeenFirstFrost) };
    }
    if (intent.kind === "season-asks") {
      var season = seasonForDate(ctx.civilDate);
      if (!season) return null;
      return { state: "answer", lines: seasonAsksLines(season) };
    }
    if (intent.kind === "outlook") {
      var s = intent.season || seasonForDate(ctx.civilDate);
      var line = outlookLine(s);
      return line ? { state: "answer", lines: [line] } : null;
    }
    if (intent.kind === "moon") {
      var moonLines = moonLoreLines(ctx.moonStanding);
      return moonLines.length ? { state: "answer", lines: moonLines } : null;
    }
    return null;
  }

  /* ── the legend's words ──────────────────────────────── */

  function legendStanding() {
    return "Almanac lore: the quiet bands on the ring are planting windows from the almanac tradition for "
      + PLACE + ", and the tint is the season's outlook. Lore is labelled lore wherever it stands — it is never a forecast and never the farm's own record.";
  }

  function legendFull() {
    var parts = [legendStanding()];
    parts.push("The windows: " + WINDOWS.map(function (w) {
      return w.name + " (" + w.ranges.map(rangeWords).join("; ") + ")";
    }).join(" · ") + ".");
    parts.push(lastSpringFrostLine() + " " + firstAutumnFrostLine());
    parts.push(LABEL + "Moon lore and the season's outlook stand in the day's Almanac block, labelled every time. "
      + "The farm's own entries are the farm's record, kept apart, and outrank this lore where the two speak of the same day.");
    return parts.join(" ");
  }

  return {
    LABEL: LABEL,
    PLACE: PLACE,
    FROST: FROST,
    WINDOWS: WINDOWS,
    MOON_LORE: MOON_LORE,
    OUTLOOKS: OUTLOOKS,
    SEASON_ASKS: SEASON_ASKS,
    SEASON_ASKS_NOTE: SEASON_ASKS_NOTE,
    PROPOSAL_STATES: PROPOSAL_STATES,
    dateInWords: dateInWords,
    lastSpringFrostLine: lastSpringFrostLine,
    firstAutumnFrostLine: firstAutumnFrostLine,
    frostFreeLine: frostFreeLine,
    frostHonestyLine: frostHonestyLine,
    frostLines: frostLines,
    farmFrostLine: farmFrostLine,
    frostAnswerLines: frostAnswerLines,
    windowById: windowById,
    windowsForDate: windowsForDate,
    windowLine: windowLine,
    windowDatesForYear: windowDatesForYear,
    proposalRangeFor: proposalRangeFor,
    plantingDaysForRange: plantingDaysForRange,
    plantingDaysFor: plantingDaysFor,
    moonLoreLines: moonLoreLines,
    seasonForDate: seasonForDate,
    seasonMonths: function (season) { return (SEASON_MONTHS[season] || []).slice(); },
    outlookLine: outlookLine,
    seasonAsksLines: seasonAsksLines,
    dayCardLines: dayCardLines,
    proposalKey: proposalKey,
    proposalState: proposalState,
    shouldOffer: shouldOffer,
    withProposalState: withProposalState,
    setTagFor: setTagFor,
    proposalOfferLine: proposalOfferLine,
    proposalKeptLine: proposalKeptLine,
    proposalDeclinedLine: proposalDeclinedLine,
    proposalRemovedLine: proposalRemovedLine,
    planTitleFor: planTitleFor,
    parseLoreAsking: parseLoreAsking,
    answerAsking: answerAsking,
    legendStanding: legendStanding,
    legendFull: legendFull
  };
});
