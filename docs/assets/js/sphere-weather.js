/*
 * sphere-weather.js — the Weather on the Sphere, stage one of
 * the Sphere Layers paper (adopted by Aaron Dec 3, 2026), built
 * to that paper's Weather section and to the Dec 2, 2026
 * weather design, where the source was hunted and proven live.
 *
 * THE READING. Every layer of the Sphere reads the same picked
 * day and the same stood-in place; this layer reads the day as
 * the land feels it. Three standings:
 *
 *   1. MARKS ON THE RING, for the seven days the forecast
 *      honestly covers: a blue drop when rain is likely (the
 *      Weather Service puts the day's chance at 50 percent or
 *      more; the filled, stronger drop at 80), a white star on
 *      the morning a forecast night low of 32 degrees or below
 *      ends on (filled at 28 or below — the planting fact,
 *      attributed to the morning it threatens), a pale flake
 *      when the day's own periods name snow. A day with nothing
 *      notable wears nothing. Marks follow their days' labels
 *      by the label's published geometry, the schedule
 *      beacons' law; a day whose label is not standing, or
 *      whose Pattern year is not the face's year, wears no
 *      mark — honest absence, never a guessed seat.
 *
 *   2. THE WEATHER STANDING ON THE GROUND around the faced
 *      day, at presence strength: rain falling, snow settling,
 *      a frost rim on the ground, the Sun strong on a clear
 *      day, a wind line when the wind is up (7 miles an hour
 *      or more). Tapping it brings the weather reading
 *      forward to full strength; tapping again settles it
 *      back. The Hearth never yields its seat to it.
 *
 *   3. THE DAY'S CARD, in the Day Desk's room: the Weather
 *      block in its place in the five readings' order, the
 *      detail in plain words, and beside the words, always,
 *      the source and the hour it was read. A reading without
 *      its source and hour does not stand.
 *
 * THE SOURCE. The US National Weather Service, read through
 * the site's own weather seat (/.netlify/functions/
 * weather-forecast), which names itself to the service as the
 * service asks and trims the feed to what the marks read.
 * Morton is the home anchor; Randle is a one-word switch, in
 * the legend and by asking. One anchor at a time, never
 * blended. The honest horizon is seven days: beyond it the
 * Sphere shows no weather, because the source does not
 * honestly hold it.
 *
 * PAST DAYS carry the nearest station's recorded weather —
 * the high, the low, whether rain fell — labelled with the
 * station's name and its distance from the anchor, worded as
 * what was recorded. It is the valley's weather, honestly
 * named, never dressed as the farm's own measurement. A
 * station that reports only temperatures is never made to
 * testify about rain.
 *
 * THE STALE LAW. Freshness is checked against the feed's own
 * updateTime, never the phone's word alone. Fresh under 12
 * hours: marks stand. Twelve to 24 hours: marks stand dimmed
 * and the legend says stale in plain sight. Past 24 hours, or
 * no successful read at all: no marks, and the legend says the
 * marks are off. Nothing stale ever dresses itself as fresh.
 *
 * NEVER. No alerts, ever. No invented values: if the source
 * cannot be read, there is no weather that day. A forecast is
 * always worded as a forecast. And the layer writes nothing
 * to any record — no forecast value enters the Life Atlas,
 * the Whole Record, or any day record. The one hold is the
 * browser's local cache of the last good trimmed answer,
 * labelled a cache in this code, dropped whole when a fresher
 * answer lands or the 24-hour line passes; it is never read
 * as a record and never merged into anything.
 *
 * The pure helpers (the thresholds, the freshness, the lines)
 * stand on the frozen face, window.SphereWeather, so the
 * tests can pin them without a browser. The browser part
 * below them is only hands and eyes.
 */
(function (global) {
  "use strict";
  if (global.__sphereWeather) return;
  global.__sphereWeather = true;

  var PROVIDER = "National Weather Service";
  var RAIN_MARK_AT = 50;
  var RAIN_STRONG_AT = 80;
  var FROST_AT = 32;
  var FROST_HARD_AT = 28;
  var WIND_LINE_AT = 7;
  var FRESH_MS = 12 * 3600 * 1000;
  var GONE_MS = 24 * 3600 * 1000;
  var FARM_TIME_ZONE = "America/Los_Angeles";
  /* The cache: the browser's hold of the last good trimmed
   * answers, for the stale road when a fetch fails. A cache,
   * never a record. */
  var CACHE_KEY = "sphere-weather-cache-v1";
  var ANCHOR_KEY = "sphere-weather-anchor-v1";

  /* ── the pure helpers ──────────────────────────────────── */

  function dayPeriod(day) {
    if (!day || !Array.isArray(day.periods)) return null;
    for (var i = 0; i < day.periods.length; i++) {
      if (day.periods[i].isDaytime) return day.periods[i];
    }
    return day.periods.length ? day.periods[0] : null;
  }

  function nightPeriod(day) {
    if (!day || !Array.isArray(day.periods)) return null;
    for (var i = 0; i < day.periods.length; i++) {
      if (!day.periods[i].isDaytime) return day.periods[i];
    }
    return null;
  }

  /* The day's highest rain chance across the periods that
   * start on it; null when the source gave no chance at all —
   * a null is never rounded into a number. */
  function maxPop(day) {
    if (!day || !Array.isArray(day.periods)) return null;
    var best = null;
    day.periods.forEach(function (p) {
      if (typeof p.pop === "number" && (best == null || p.pop > best)) best = p.pop;
    });
    return best;
  }

  function namesSnow(day) {
    if (!day || !Array.isArray(day.periods)) return false;
    return day.periods.some(function (p) { return /snow/i.test(p.shortForecast || ""); });
  }

  /* The marks a forecast day wears, by the settled thresholds.
   * rain: 0 none, 1 likely, 2 the strong form. frost reads the
   * overnight low attributed to this date's morning. */
  function marksFor(day) {
    var pop = maxPop(day);
    var rain = pop == null ? 0 : pop >= RAIN_STRONG_AT ? 2 : pop >= RAIN_MARK_AT ? 1 : 0;
    var low = day ? day.overnightLow : null;
    var frost = typeof low !== "number" ? 0 : low <= FROST_HARD_AT ? 2 : low <= FROST_AT ? 1 : 0;
    return { rain: rain, frost: frost, snow: namesSnow(day) };
  }

  /* The covered dates that may wear ring marks: dates carrying
   * at least one period of their own, the first seven of them.
   * The eighth morning, which holds only an overnight line,
   * speaks in the opened day and wears no mark (the Dec 2
   * design's settled shape). */
  function markableDays(payload) {
    if (!payload || !Array.isArray(payload.days)) return [];
    return payload.days.filter(function (d) { return d.periods && d.periods.length; }).slice(0, 7);
  }

  function dayFor(payload, iso) {
    if (!payload || !Array.isArray(payload.days)) return null;
    for (var i = 0; i < payload.days.length; i++) {
      if (payload.days[i].date === iso) return payload.days[i];
    }
    return null;
  }

  /* Fresh, stale, or gone — by the feed's own issue time
   * against the reader's clock. An unreadable issue time is
   * gone: a mark with no issue time beside it does not stand. */
  function freshness(updateTime, nowMs) {
    var issued = typeof updateTime === "string" ? Date.parse(updateTime) : NaN;
    if (!isFinite(issued)) return "gone";
    var age = nowMs - issued;
    if (age < 0) age = 0;
    if (age < FRESH_MS) return "fresh";
    if (age < GONE_MS) return "stale";
    return "gone";
  }

  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  /* A civil date in plain words: "Friday, Dec 4, 2026". Read
   * off the date's own letters at noon UTC, so no clock turns
   * it into a neighbour. */
  function dateWords(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
    return WEEKDAYS[d.getUTCDay()] + ", " + MONTHS[d.getUTCMonth()] + " "
      + d.getUTCDate() + ", " + d.getUTCFullYear();
  }

  function shortDateWords(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    if (!m) return String(iso || "");
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
    return WEEKDAYS[d.getUTCDay()].slice(0, 3) + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCDate();
  }

  /* The feed's issue time in plain words, in the farm's time:
   * "Thu Dec 3, 2026, 12:35 PM Pacific". */
  function issueWords(updateTime) {
    var t = typeof updateTime === "string" ? Date.parse(updateTime) : NaN;
    if (!isFinite(t)) return null;
    try {
      var s = new Intl.DateTimeFormat("en-US", {
        timeZone: FARM_TIME_ZONE, weekday: "short", month: "short", day: "numeric",
        year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
      }).format(new Date(t));
      return s.replace(/,([^,]*)$/, ",$1") + " Pacific";
    } catch { return null; }
  }

  function sourceLine(payload) {
    if (!payload) return "";
    var issued = issueWords(payload.updateTime);
    return PROVIDER + ", forecast for " + payload.anchor.place
      + (issued ? ", issued " + issued : "") + ".";
  }

  var DIRECTIONS = {
    N: "north", NNE: "north-northeast", NE: "northeast", ENE: "east-northeast",
    E: "east", ESE: "east-southeast", SE: "southeast", SSE: "south-southeast",
    S: "south", SSW: "south-southwest", SW: "southwest", WSW: "west-southwest",
    W: "west", WNW: "west-northwest", NW: "northwest", NNW: "north-northwest",
  };

  function windMaxMph(period) {
    if (!period || !period.windSpeed) return null;
    var nums = String(period.windSpeed).match(/\d+/g);
    if (!nums) return null;
    return Math.max.apply(null, nums.map(Number));
  }

  function windLine(period) {
    var mph = windMaxMph(period);
    if (mph == null) return null;
    if (mph === 0) return "The wind is calm.";
    var dir = DIRECTIONS[String(period.windDirection || "").toUpperCase()];
    var ranged = /\d+\s+to\s+\d+/.test(String(period.windSpeed || ""));
    return "Wind from the " + (dir || "west") + (ranged ? ", up to " : " at ")
      + mph + (mph === 1 ? " mile" : " miles") + " an hour.";
  }

  function dayHighLow(day) {
    var high = null;
    var low = null;
    (day.periods || []).forEach(function (p) {
      if (typeof p.temperature !== "number") return;
      if (p.isDaytime) { if (high == null || p.temperature > high) high = p.temperature; }
      else { if (low == null || p.temperature < low) low = p.temperature; }
    });
    if (high == null) {
      (day.periods || []).forEach(function (p) {
        if (typeof p.temperature === "number" && (high == null || p.temperature > high)) {
          high = p.temperature;
        }
      });
    }
    if (typeof day.overnightLow === "number" && (low == null || day.overnightLow < low)) {
      low = day.overnightLow;
    }
    return { high: high, low: low };
  }

  /* The card's Weather block for a forecast day, in plain
   * lines. Every number in it is the source's own; a part the
   * source did not give is left out, never filled in. */
  function forecastLines(day, payload, state) {
    if (!day || !payload) return [];
    var lines = [];
    if (state === "stale") {
      lines.push("This forecast is stale. It was issued "
        + (issueWords(payload.updateTime) || "earlier") + ", and a newer one has not arrived.");
    }
    var dp = dayPeriod(day);
    var np = nightPeriod(day);
    if (!day.periods.length) {
      /* The eighth morning: only the overnight line stands. */
      if (typeof day.overnightLow === "number") {
        lines.push(day.overnightLow <= FROST_AT
          ? "Frost is expected this morning: the night is forecast to fall to "
            + day.overnightLow + " degrees."
          : "The night before is forecast to fall to " + day.overnightLow + " degrees.");
      }
    } else {
      var wordParts = [];
      if (dp && dp.shortForecast) wordParts.push("“" + dp.shortForecast + "” by day");
      if (np && np.shortForecast && np !== dp) wordParts.push("“" + np.shortForecast + "” by night");
      if (wordParts.length) lines.push("The Weather Service calls it " + wordParts.join(", ") + ".");
      var hl = dayHighLow(day);
      var hlParts = [];
      if (hl.high != null) hlParts.push("high " + hl.high + " degrees");
      if (hl.low != null) hlParts.push("low " + hl.low + " degrees");
      if (hlParts.length) lines.push("The day's " + hlParts.join(", ") + ".");
      var pop = maxPop(day);
      if (pop != null) {
        lines.push(pop >= RAIN_MARK_AT
          ? "Rain is likely: the Weather Service puts the chance at " + pop + " percent."
          : "The Weather Service puts the chance of rain at " + pop + " percent.");
      }
      if (namesSnow(day)) lines.push("Snow is in the forecast.");
      if (typeof day.overnightLow === "number") {
        lines.push(day.overnightLow <= FROST_AT
          ? "Frost is expected in the morning: the night is forecast to fall to "
            + day.overnightLow + " degrees."
          : "The night before is forecast to fall to " + day.overnightLow + " degrees.");
      }
      var wind = windLine(dp || day.periods[0]);
      if (wind) lines.push(wind);
    }
    lines.push(sourceLine(payload));
    return lines;
  }

  /* The card's Weather block for a past day: the station's
   * recorded reading, labelled as exactly what it is. */
  function observedLines(obs) {
    if (!obs) return [];
    var lines = [
      "Recorded at " + obs.station.name + ", the nearest station, "
        + obs.station.distanceMiles + " miles from " + obs.anchor.name + ".",
      "The day's high was " + obs.high + " degrees, its low " + obs.low + " degrees.",
    ];
    if (obs.rainFell) lines.push("Rain was recorded that day.");
    if (obs.snowFell) lines.push("Snow was recorded that day.");
    if (!obs.rainFell && !obs.snowFell) {
      lines.push(obs.rainReported
        ? "No rain was recorded that day."
        : "This station reports temperatures; it does not report rain.");
    }
    lines.push("These are the station's readings, not the farm's own measure.");
    return lines;
  }

  function horizonLine() {
    return "The forecast does not reach this day yet. The " + PROVIDER
      + " reads seven days ahead, and this day stands further off.";
  }

  function noRecordLine() {
    return "No station record could be read for this day, so it carries no weather.";
  }

  function offLine() {
    return "Weather marks are off. No current forecast could be fetched.";
  }

  /* The legend's words, by state. The issue time stands in
   * them whenever marks stand: a mark with no issue time
   * beside it is a bug, not a style choice. */
  function legendMain(state, payload) {
    if (state === "gone" || !payload) return offLine();
    var words = "Weather marks, forecast only. A blue drop means rain is likely that day. "
      + "A white star means frost is expected that morning. A pale flake means snow is in the forecast. "
      + "Marks come from the " + PROVIDER + " forecast for " + payload.anchor.place
      + ", issued " + (issueWords(payload.updateTime) || "at the hour named in the day's reading")
      + ". A forecast is a best reading, not what happened. "
      + "Past days carry the nearest station's recorded weather, named in their day.";
    if (state === "stale") {
      words = "This forecast is stale. It was issued "
        + (issueWords(payload.updateTime) || "earlier")
        + ", and a newer one has not arrived. " + words;
    }
    return words;
  }

  /* The legend's standing line (Sphere Visibility, Dec 4,
   * 2026 — Aaron's arrival screenshot: the legend stood
   * 152px tall above a 259px stage, a paragraph where the
   * Dec 2 ruling allows one line). The surface keeps one
   * line: the marks are forecast only, and whose forecast
   * they are; the anchor line that already rides the legend
   * names the place and carries the switch. The whole story
   * of the marks (legendMain, every word kept) stands
   * behind the legend's own door — the marks explaining
   * themselves where a touch asks, per the adopted gap. */
  function legendStanding(state, payload) {
    if (state === "gone" || !payload) return offLine();
    var words = "Weather marks, forecast only · " + PROVIDER + ".";
    if (state === "stale") words = "This forecast is stale. " + words;
    return words;
  }

  function normalizeAsking(text) {
    return String(text == null ? "" : text)
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, "\"")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[?.!\s]+$/, "");
  }

  /* Which askings are this layer's. The guards matter: the
   * farm's own frost record ("when did we last see frost",
   * "the first frost we saw") is the keeper's record talking,
   * not this layer, and this layer never answers for it. */
  function parseWeatherAsking(text) {
    var t = normalizeAsking(text);
    if (!t) return null;
    var anchorMatch = /\b(randle|morton)\b/.exec(t);
    if (anchorMatch && /\b(read|switch|use|set|show|anchor|instead|for)\b/.test(t)) {
      return { kind: "anchor", anchor: anchorMatch[1] };
    }
    if (/\b(first frost|last frost|we saw|we last|our farm|on the farm)\b/.test(t)) return null;
    if (!/\b(weather|frost|rain|snow|temperature|forecast|cold|freeze|freezing)\b/.test(t)) return null;
    var week = /\bthis week\b/.test(t);
    if (/\bfrost|freeze|freezing\b/.test(t)) return { kind: "frost", week: week };
    if (/\bsnow\b/.test(t)) return { kind: "snow", week: week };
    if (/\brain\b/.test(t)) return { kind: "rain", week: week };
    return { kind: "day", week: week };
  }

  /* ── the browser part: hands and eyes only ─────────────── */

  var anchorId = "morton";
  try {
    var savedAnchor = global.localStorage && global.localStorage.getItem(ANCHOR_KEY);
    if (savedAnchor === "randle" || savedAnchor === "morton") anchorId = savedAnchor;
  } catch { /* the default stands */ }

  var payload = null;         /* the trimmed forecast, or null */
  var payloadState = "gone";  /* fresh | stale | gone */
  var observedByDate = new Map(); /* iso -> trimmed observation | null (read, none) */
  var observedLoading = new Set();
  var currentKey = "";
  var currentDayInfo = null;
  var forward = false;

  var wrap = null;
  var layerEl = null;
  var clusterEl = null;
  var legendEl = null;
  var legendTextEl = null;
  var legendFullEl = null;
  var legendDoorEl = null;
  var switchBtn = null;
  var blockEl = null;
  var blockBodyEl = null;
  var blockKey = "";
  var labelEls = new Map();
  var labelLayerEl = null;
  var layerOffset = null;
  var wrapRect = null;
  var markEls = new Map();
  var running = false;
  var visible = true;
  var lastWipeRender = 0;

  function patternOf(coord) {
    if (!coord) return null;
    return coord.remnant13Moons
      || (coord.adapters && coord.adapters.remnant13Moons)
      || coord;
  }

  function pickedDay() {
    var cursor = global.SOFTemporalCursor;
    if (!cursor || typeof cursor.getDate !== "function") return null;
    var date = null;
    try { date = cursor.getDate(); } catch { /* the cursor stands when it stands */ }
    if (!date || isNaN(date.getTime())) return null;
    var p = patternOf(global.SOFCurrentTemporalCoordinate || null);
    var patternDay = p
      ? (p.patternDay != null ? p.patternDay : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null))
      : null;
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      day: date.getDate(),
      civilISO: date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0")
        + "-" + String(date.getDate()).padStart(2, "0"),
      patternDay: patternDay != null ? Number(patternDay) : null,
      patternYear: p && p.patternYear != null ? Number(p.patternYear) : null,
    };
  }

  function todayISO() {
    var now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0")
      + "-" + String(now.getDate()).padStart(2, "0");
  }

  /* A forecast date's Pattern standing, by the calendar's own
   * conversion at the viewer's local midnight law. Null for
   * the days outside the count: they wear no ring mark. */
  function patternStandingFor(iso) {
    var PC = global.PatternCalendar;
    if (!PC || typeof PC.fromCivilDate !== "function") return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!m) return null;
    var noon = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
    var tz = "UTC";
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
    var s = null;
    try { s = PC.fromCivilDate({ date: noon, timeZone: tz, boundaryMode: "midnight" }); }
    catch { return null; }
    if (!s || s.dayOfPatternYear == null) return null;
    return { patternDay: Number(s.dayOfPatternYear), patternYear: Number(s.patternYear) };
  }

  /* The face's Pattern year, read through the calendar
   * engine itself — the same conversion that produces the
   * standings it is compared against in wantedMarks. The
   * page's coordinate names the year by the civil year the
   * Pattern year begins in (2026), while the engine's summary
   * counts Pattern years from the epoch (1); comparing those
   * two namings against each other would refuse every mark
   * the moment the cursor settles. The picked day stands in
   * the face's own year by construction, so its standing
   * names the face's year in the engine's terms. */
  function facePatternYear() {
    var info = currentDayInfo || pickedDay();
    if (!info || !info.civilISO) return null;
    var standing = patternStandingFor(info.civilISO);
    return standing ? standing.patternYear : null;
  }

  /* ── the fetching ──────────────────────────────────────── */

  function readCache() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var hold = JSON.parse(raw);
      return hold && typeof hold === "object" ? hold : null;
    } catch { return null; }
  }

  function writeCache() {
    try {
      if (!global.localStorage) return;
      var hold = readCache() || {};
      if (payload) hold["forecast:" + anchorId] = payload;
      var obs = {};
      observedByDate.forEach(function (v, k) { obs[k] = v; });
      hold["observed:" + anchorId] = obs;
      global.localStorage.setItem(CACHE_KEY, JSON.stringify(hold));
    } catch { /* a cache that cannot be kept is simply not kept */ }
  }

  function adoptPayload(next) {
    payload = next || null;
    payloadState = payload ? freshness(payload.updateTime, Date.now()) : "gone";
    if (payloadState === "gone") payload = null;
    renderAll();
  }

  function loadForecast() {
    var url = "/.netlify/functions/weather-forecast?anchor=" + anchorId;
    fetch(url, { headers: { accept: "application/json" } })
      .then(function (res) { if (!res.ok) throw new Error("weather seat " + res.status); return res.json(); })
      .then(function (next) {
        if (next && Array.isArray(next.days) && next.updateTime) {
          adoptPayload(next);
          writeCache();
        } else {
          adoptFromCache();
        }
      })
      .catch(adoptFromCache);
  }

  function adoptFromCache() {
    var hold = readCache();
    var cached = hold ? hold["forecast:" + anchorId] : null;
    if (cached && freshness(cached.updateTime, Date.now()) !== "gone") {
      payload = cached;
      payloadState = freshness(cached.updateTime, Date.now());
    } else {
      payload = null;
      payloadState = "gone";
    }
    renderAll();
  }

  function loadObserved(iso) {
    if (observedByDate.has(iso) || observedLoading.has(iso)) return;
    var hold = readCache();
    var cachedObs = hold ? hold["observed:" + anchorId] : null;
    if (cachedObs && Object.prototype.hasOwnProperty.call(cachedObs, iso)) {
      observedByDate.set(iso, cachedObs[iso]);
      renderAll();
      return;
    }
    observedLoading.add(iso);
    var url = "/.netlify/functions/weather-forecast?anchor=" + anchorId
      + "&observed=" + encodeURIComponent(iso);
    fetch(url, { headers: { accept: "application/json" } })
      .then(function (res) { if (!res.ok) throw new Error("weather seat " + res.status); return res.json(); })
      .then(function (next) {
        observedLoading.delete(iso);
        var value = next && next.observed === null ? null
          : next && typeof next.high === "number" ? next : null;
        observedByDate.set(iso, value);
        writeCache();
        renderAll();
      })
      .catch(function () {
        observedLoading.delete(iso);
        observedByDate.set(iso, null);
        renderAll();
      });
  }

  function setAnchor(next) {
    if (next !== "randle" && next !== "morton") return;
    if (next === anchorId) return;
    anchorId = next;
    try { if (global.localStorage) global.localStorage.setItem(ANCHOR_KEY, anchorId); } catch { /* the switch still stands for this visit */ }
    payload = null;
    payloadState = "gone";
    observedByDate = new Map();
    markEls.forEach(function (rec) { rec.el.remove(); });
    markEls = new Map();
    renderAll();
    loadForecast();
    var info = currentDayInfo || pickedDay();
    if (info && info.civilISO < todayISO()) loadObserved(info.civilISO);
  }

  /* ── the face work ─────────────────────────────────────── */

  function ensureLayer() {
    wrap = document.querySelector(".sphere-canvas-wrap");
    if (!wrap) return false;
    if (!layerEl || !layerEl.isConnected || layerEl.parentElement !== wrap) {
      layerEl = document.createElement("div");
      layerEl.className = "sphere-weather-marks";
      layerEl.setAttribute("aria-hidden", "true");
      wrap.appendChild(layerEl);
    }
    return true;
  }

  function measureWrap() {
    if (!wrap) return;
    var r = wrap.getBoundingClientRect();
    wrapRect = r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    if (wrapRect && labelLayerEl && labelLayerEl.isConnected) {
      var lr = labelLayerEl.getBoundingClientRect();
      layerOffset = { x: lr.left - r.left, y: lr.top - r.top };
    }
  }

  function rebuildLabels() {
    var next = new Map();
    var els = document.querySelectorAll('[data-semantic-id^="pattern-day-number-"]');
    for (var i = 0; i < els.length; i++) {
      var m = /pattern-day-number-(\d+)$/.exec(els[i].getAttribute("data-semantic-id") || "");
      if (m) next.set(Number(m[1]), els[i]);
    }
    labelEls = next;
    var any = next.values().next().value;
    if (any && any.parentElement && labelLayerEl !== any.parentElement) {
      labelLayerEl = any.parentElement;
      layerOffset = null;
      measureWrap();
    }
  }

  function labelPoint(label) {
    if (!layerOffset) return null;
    var cx = parseFloat(label.style.left);
    var cy = parseFloat(label.style.top);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
    var w = label.offsetWidth;
    var h = label.offsetHeight;
    if (!w || !h) return { hidden: true };
    var zoom = 1;
    var m = /scale\(([\d.]+)\)/.exec(label.style.transform || "");
    if (m) zoom = parseFloat(m[1]) || 1;
    return {
      x: layerOffset.x + cx + (w * zoom) / 2,
      y: layerOffset.y + cy - (h * zoom) / 2,
      scale: Math.min(1.25, Math.max(0.8, (w * zoom) / 64)),
    };
  }

  var SVG_NS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function dropPath() {
    return "M0,-6 C2.5,-1.5 4,1.5 4,3.5 A4,4.2 0 1 1 -4,3.5 C-4,1.5 -2.5,-1.5 0,-6 Z";
  }

  function markElFor(iso, day, marks) {
    var el = document.createElement("span");
    el.className = "sphere-weather-mark";
    el.dataset.weatherDate = iso;
    var words = [];
    if (marks.rain) words.push(marks.rain === 2 ? "rain likely, a strong chance" : "rain likely");
    if (marks.frost) words.push(marks.frost === 2 ? "a hard frost expected" : "frost expected");
    if (marks.snow) words.push("snow in the forecast");
    var label = "Forecast for " + shortDateWords(iso) + ": " + words.join(", ") + ".";
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", label);
    el.title = label;
    var svg = svgEl("svg", { viewBox: "-16 -10 32 20", "aria-hidden": "true" });
    var x = -11;
    if (marks.rain) {
      var drop = svgEl("path", { d: dropPath(), transform: "translate(" + x + ",0)" });
      drop.setAttribute("class", marks.rain === 2 ? "wx-drop wx-drop-strong" : "wx-drop");
      svg.appendChild(drop);
      x += 11;
    }
    if (marks.frost) {
      var star = svgEl("path", {
        d: "M0,-5 L1.3,-1.3 L5,-1.3 L2,1 L3.1,4.6 L0,2.4 L-3.1,4.6 L-2,1 L-5,-1.3 L-1.3,-1.3 Z",
        transform: "translate(" + x + ",0)",
      });
      star.setAttribute("class", marks.frost === 2 ? "wx-star wx-star-hard" : "wx-star");
      svg.appendChild(star);
      x += 11;
    }
    if (marks.snow) {
      var flake = svgEl("path", {
        d: "M0,-5 V5 M-4.3,-2.5 L4.3,2.5 M-4.3,2.5 L4.3,-2.5",
        transform: "translate(" + x + ",0)",
      });
      flake.setAttribute("class", "wx-flake");
      svg.appendChild(flake);
    }
    el.appendChild(svg);
    return el;
  }

  /* The wanted marks: patternDay -> {iso, day, marks}. Only
   * while the forecast stands (fresh or stale); when it is
   * gone, no marks stand. */
  function wantedMarks() {
    var wanted = new Map();
    if (!payload || payloadState === "gone") return wanted;
    var faceYear = facePatternYear();
    markableDays(payload).forEach(function (day) {
      var marks = marksFor(day);
      if (!marks.rain && !marks.frost && !marks.snow) return;
      var standing = patternStandingFor(day.date);
      if (!standing) return;
      if (faceYear != null && standing.patternYear !== faceYear) return;
      wanted.set(standing.patternDay, { iso: day.date, day: day, marks: marks });
    });
    return wanted;
  }

  function renderMarks() {
    if (!ensureLayer()) return;
    /* If the page rebuilt the stage and ensureLayer just
     * seated a fresh marks layer, the standing marks still
     * hang on the old one — bring them home before anything
     * is added or taken away. */
    markEls.forEach(function (rec) {
      if (rec.el.parentElement !== layerEl) layerEl.appendChild(rec.el);
    });
    var wanted = wantedMarks();
    Array.from(markEls.entries()).forEach(function (entry) {
      if (!wanted.has(entry[0])) { entry[1].el.remove(); markEls.delete(entry[0]); }
    });
    wanted.forEach(function (want, patternDay) {
      var key = want.iso + ":" + want.marks.rain + "," + want.marks.frost + "," + want.marks.snow;
      var existing = markEls.get(patternDay);
      if (existing && existing.key === key) return;
      var el = markElFor(want.iso, want.day, want.marks);
      el.style.display = "none";
      layerEl.appendChild(el);
      if (existing) existing.el.remove();
      markEls.set(patternDay, { el: el, x: null, y: null, shown: false, key: key });
    });
    layerEl.classList.toggle("is-stale", payloadState === "stale");
  }

  function positionMarks() {
    if (!markEls.size && !clusterEl) return;
    if (!wrapRect) measureWrap();
    if (!wrapRect) return;
    markEls.forEach(function (rec, patternDay) {
      var label = labelEls.get(patternDay);
      var pt = label && label.isConnected ? labelPoint(label) : null;
      if (pt && pt.hidden) pt = null;
      else if (!pt && label && label.isConnected) {
        var r = label.getBoundingClientRect();
        if (r.width) {
          pt = { x: r.right - wrapRect.left, y: r.top - wrapRect.top, scale: Math.min(1.25, Math.max(0.8, r.width / 64)) };
        }
      }
      if (!pt) {
        if (rec.shown) { rec.el.style.display = "none"; rec.shown = false; rec.x = null; }
        return;
      }
      var x = Math.round(pt.x);
      var y = Math.round(pt.y);
      if (rec.x !== x || rec.y !== y) {
        rec.el.style.transform = "translate(" + x + "px, " + y + "px) scale(" + (Math.round(pt.scale * 100) / 100) + ")";
        rec.x = x; rec.y = y;
      }
      if (!rec.shown) { rec.el.style.display = ""; rec.shown = true; }
    });
    positionCluster();
  }

  /* ── the weather standing on the ground ────────────────── */

  function clusterModel() {
    var info = currentDayInfo;
    if (!info) return null;
    var iso = info.civilISO;
    var today = todayISO();
    if (iso >= today) {
      if (!payload || payloadState === "gone") return null;
      var day = dayFor(payload, iso);
      if (!day || !day.periods.length) return null;
      var marks = marksFor(day);
      var dp = dayPeriod(day);
      var clear = dp && /sunny|clear/i.test(dp.shortForecast || "") && (maxPop(day) == null || maxPop(day) < 20);
      var wind = false;
      day.periods.forEach(function (p) { if ((windMaxMph(p) || 0) >= WIND_LINE_AT) wind = true; });
      return { rain: marks.rain > 0, snow: marks.snow, frost: marks.frost > 0, sun: Boolean(clear), wind: wind };
    }
    var obs = observedByDate.get(iso);
    if (!obs) return null;
    return { rain: Boolean(obs.rainFell), snow: Boolean(obs.snowFell), frost: obs.low <= FROST_AT, sun: false, wind: false };
  }

  function clusterWords(model) {
    var words = [];
    if (model.rain) words.push("rain");
    if (model.snow) words.push("snow");
    if (model.frost) words.push("frost on the ground");
    if (model.sun) words.push("sun");
    if (model.wind) words.push("wind");
    return words.length ? "The weather standing on this day: " + words.join(", ") + "." : "";
  }

  function buildCluster(model) {
    var svg = svgEl("svg", { viewBox: "0 0 132 96", "aria-hidden": "true" });
    svg.appendChild(svgEl("ellipse", { cx: 66, cy: 85, rx: 52, ry: 6.5, "class": "wx-ground" }));
    if (model.frost) {
      svg.appendChild(svgEl("ellipse", { cx: 66, cy: 85, rx: 56, ry: 8, "class": "wx-frost-rim" }));
    }
    if (model.sun) {
      var sun = svgEl("g", { "class": "wx-sun" });
      sun.appendChild(svgEl("circle", { cx: 66, cy: 32, r: 11 }));
      for (var i = 0; i < 8; i++) {
        var a = (Math.PI / 4) * i;
        var x1 = 66 + Math.cos(a) * 15, y1 = 32 + Math.sin(a) * 15;
        var x2 = 66 + Math.cos(a) * 20, y2 = 32 + Math.sin(a) * 20;
        sun.appendChild(svgEl("line", { x1: x1.toFixed(1), y1: y1.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) }));
      }
      svg.appendChild(sun);
    }
    if (model.rain) {
      var rain = svgEl("g", { "class": "wx-rain-lines" });
      [30, 48, 66, 84, 102].forEach(function (x, idx) {
        var line = svgEl("line", { x1: x, y1: 24, x2: x - 5, y2: 46 });
        line.style.animationDelay = (idx * 0.22) + "s";
        rain.appendChild(line);
      });
      svg.appendChild(rain);
    }
    if (model.snow) {
      var snow = svgEl("g", { "class": "wx-snow-dots" });
      [[28, 26], [48, 18], [68, 28], [88, 18], [104, 28], [58, 38], [80, 40]].forEach(function (pt, idx) {
        var dot = svgEl("circle", { cx: pt[0], cy: pt[1], r: 2.2 });
        dot.style.animationDelay = (idx * 0.35) + "s";
        snow.appendChild(dot);
      });
      svg.appendChild(snow);
    }
    if (model.wind) {
      var wind = svgEl("g", { "class": "wx-wind" });
      wind.appendChild(svgEl("path", { d: "M16,58 H100 M100,58 L90,51 M100,58 L90,65" }));
      wind.appendChild(svgEl("path", { d: "M28,66 q10,-6 20,0" }));
      svg.appendChild(wind);
    }
    return svg;
  }

  function ensureCluster() {
    if (!ensureLayer()) return null;
    if (!clusterEl || !clusterEl.isConnected || clusterEl.parentElement !== layerEl) {
      clusterKey = "";
      clusterEl = document.createElement("button");
      clusterEl.type = "button";
      clusterEl.className = "sphere-weather-cluster";
      clusterEl.style.display = "none";
      clusterEl.addEventListener("click", function () {
        forward = !forward;
        clusterEl.classList.toggle("is-forward", forward);
        clusterEl.setAttribute("aria-pressed", forward ? "true" : "false");
      });
      layerEl.appendChild(clusterEl);
    }
    return clusterEl;
  }

  var clusterKey = "";
  function renderCluster() {
    var el = ensureCluster();
    if (!el) return;
    var model = clusterModel();
    var key = model ? JSON.stringify(model) + "|" + payloadState : "";
    if (key === clusterKey) return;
    clusterKey = key;
    el.textContent = "";
    if (!model) { el.style.display = "none"; el.dataset.wxPos = "off"; return; }
    el.appendChild(buildCluster(model));
    el.setAttribute("aria-label", clusterWords(model) + " Tap to bring the weather forward.");
    el.setAttribute("aria-pressed", forward ? "true" : "false");
    el.classList.toggle("is-forward", forward);
    el.classList.toggle("is-stale", payloadState === "stale");
  }

  function positionCluster() {
    if (!clusterEl || clusterKey === "") return;
    var info = currentDayInfo;
    if (!info || info.patternDay == null) {
      if (clusterEl.dataset.wxPos !== "off") {
        clusterEl.dataset.wxPos = "off";
        clusterEl.style.display = "none";
      }
      return;
    }
    var label = labelEls.get(info.patternDay);
    var pt = label && label.isConnected ? labelPoint(label) : null;
    if (pt && pt.hidden) pt = null;
    if (!pt) {
      if (clusterEl.dataset.wxPos !== "off") {
        clusterEl.dataset.wxPos = "off";
        clusterEl.style.display = "none";
      }
      return;
    }
    /* The weather stands on the ground: outward from the
     * centre, below its day — the sky disc steps inward, this
     * steps out, and the two never share a seat. */
    var cx = wrapRect.width / 2;
    var cy = wrapRect.height / 2;
    var dx = pt.x - cx;
    var dy = pt.y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var step = 62;
    var x = dist > 4 ? pt.x + (dx / dist) * step : pt.x;
    var y = dist > 4 ? pt.y + (dy / dist) * step + 14 : pt.y + 56;
    x = Math.max(68, Math.min(wrapRect.width - 68, x));
    y = Math.max(50, Math.min(wrapRect.height - 50, y));
    var key = Math.round(x * 2) + "," + Math.round(y * 2);
    if (clusterEl.dataset.wxPos !== key) {
      clusterEl.dataset.wxPos = key;
      clusterEl.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(-50%,-50%)";
    }
    if (clusterEl.style.display === "none") clusterEl.style.display = "";
  }

  /* ── the legend ────────────────────────────────────────── */

  function ensureLegend() {
    var w = document.querySelector(".sphere-canvas-wrap");
    if (!w || !w.parentElement) return null;
    if (!legendEl || !legendEl.isConnected) {
      legendEl = document.createElement("p");
      legendEl.className = "sphere-weather-legend";
      legendKey = "";
      legendTextEl = document.createElement("span");
      legendTextEl.className = "sphere-weather-legend-text";
      legendEl.appendChild(legendTextEl);
      legendEl.appendChild(document.createTextNode(" "));
      var readEl = document.createElement("span");
      readEl.className = "sphere-weather-anchor";
      readEl.appendChild(document.createTextNode("Reading for "));
      var nameEl = document.createElement("span");
      nameEl.className = "sphere-weather-anchor-name";
      readEl.appendChild(nameEl);
      readEl.appendChild(document.createTextNode(". "));
      switchBtn = document.createElement("button");
      switchBtn.type = "button";
      switchBtn.className = "sphere-weather-switch";
      switchBtn.addEventListener("click", function () {
        setAnchor(anchorId === "morton" ? "randle" : "morton");
      });
      readEl.appendChild(switchBtn);
      legendEl.appendChild(readEl);
      legendEl._nameEl = nameEl;
      /* The marks' whole story, behind its door (see
       * legendStanding): the door stands at the end of the
       * standing line; the story opens under it, in the
       * legend's own seat, and closes with the same door. */
      legendEl.appendChild(document.createTextNode(" "));
      legendDoorEl = document.createElement("button");
      legendDoorEl.type = "button";
      legendDoorEl.className = "sphere-weather-legend-door";
      legendDoorEl.textContent = "What the marks mean";
      legendDoorEl.setAttribute("aria-expanded", "false");
      legendFullEl = document.createElement("span");
      legendFullEl.className = "sphere-weather-legend-full";
      legendFullEl.hidden = true;
      legendDoorEl.addEventListener("click", function () {
        var open = legendFullEl.hidden;
        legendFullEl.hidden = !open;
        legendDoorEl.setAttribute("aria-expanded", open ? "true" : "false");
      });
      legendEl.appendChild(legendDoorEl);
      legendEl.appendChild(legendFullEl);
      /* The legend stands with the layer, directly beneath
       * the stage, after the sky's line when it stands. */
      var skyLine = document.querySelector(".sphere-sky-phase-line");
      if (skyLine && skyLine.parentElement === w.parentElement) skyLine.after(legendEl);
      else w.after(legendEl);
    }
    return legendEl;
  }

  var legendKey = "";
  function renderLegend() {
    if (!ensureLegend() || !legendEl) return;
    var state = payload ? payloadState : "gone";
    var key = state + "|" + anchorId + "|" + (payload ? payload.updateTime : "");
    if (key === legendKey) return;
    legendKey = key;
    legendTextEl.textContent = legendStanding(state, payload);
    legendFullEl.textContent = legendMain(state, payload);
    var hasStory = state !== "gone" && Boolean(payload);
    legendDoorEl.hidden = !hasStory;
    if (!hasStory) {
      legendFullEl.hidden = true;
      legendDoorEl.setAttribute("aria-expanded", "false");
    }
    legendEl._nameEl.textContent = anchorId === "morton" ? "Morton" : "Randle";
    switchBtn.textContent = "Read for " + (anchorId === "morton" ? "Randle" : "Morton");
    legendEl.classList.toggle("is-stale", state === "stale");
  }

  /* ── the day's card ────────────────────────────────────── */

  function ensureBlock() {
    var heading = document.getElementById("sphere-day-desk-heading");
    var section = heading ? heading.closest(".sphere-sidebar-section") : null;
    if (!section) return null;
    if (!blockEl || !blockEl.isConnected || blockEl.parentElement !== section) {
      blockEl = document.createElement("div");
      blockEl.className = "sphere-weather-block";
      var title = document.createElement("p");
      title.className = "sphere-weather-block-heading";
      title.textContent = "The weather on this day";
      blockEl.appendChild(title);
      blockBodyEl = document.createElement("div");
      blockBodyEl.className = "sphere-weather-block-body";
      blockEl.appendChild(blockBodyEl);
      /* The five readings' order: the Weather block stands
       * after the Sky block when the sky stands in this room,
       * and in the room either way. */
      var skyBlock = section.querySelector(".sphere-sky-phase-block");
      if (skyBlock) skyBlock.after(blockEl);
      else section.appendChild(blockEl);
      blockKey = "";
    }
    return blockEl;
  }

  function blockLines() {
    var info = currentDayInfo;
    if (!info) return [];
    var iso = info.civilISO;
    var today = todayISO();
    if (iso < today) {
      var obs = observedByDate.get(iso);
      if (obs) return observedLines(obs);
      if (obs === null) return [noRecordLine()];
      loadObserved(iso);
      return ["Reading the station's record for this day…"];
    }
    if (!payload || payloadState === "gone") return [offLine()];
    var day = dayFor(payload, iso);
    if (!day) return [horizonLine(), sourceLine(payload)];
    return forecastLines(day, payload, payloadState);
  }

  function renderBlock() {
    if (!ensureBlock() || !blockBodyEl) return;
    var lines = blockLines();
    var key = lines.join("\n");
    if (key === blockKey) return;
    blockKey = key;
    blockBodyEl.textContent = "";
    lines.forEach(function (line) {
      var p = document.createElement("p");
      p.className = "sphere-weather-block-line";
      p.textContent = line;
      blockBodyEl.appendChild(p);
    });
    blockEl.hidden = !lines.length;
    blockEl.classList.toggle("is-stale", payloadState === "stale" && currentDayInfo
      && currentDayInfo.civilISO >= todayISO());
  }

  /* ── the askings ───────────────────────────────────────── */

  function dayAnswerLines(iso) {
    var today = todayISO();
    if (iso < today) {
      var obs = observedByDate.get(iso);
      if (obs) return observedLines(obs);
      if (obs === null) return [noRecordLine()];
      loadObserved(iso);
      return ["The station's record for that day is still being read. Ask me again in a moment."];
    }
    if (!payload || payloadState === "gone") return [offLine()];
    var day = dayFor(payload, iso);
    if (!day) return [horizonLine(), sourceLine(payload)];
    return forecastLines(day, payload, payloadState);
  }

  function weekAnswerLines(kind) {
    if (!payload || payloadState === "gone") return [offLine()];
    var today = todayISO();
    var days = markableDays(payload).filter(function (d) { return d.date >= today; });
    var lines = [];
    if (kind === "frost") {
      var frostDays = days.filter(function (d) { return marksFor(d).frost > 0; });
      if (frostDays.length) {
        lines.push("Frost is expected on "
          + frostDays.map(function (d) {
            return "the morning of " + shortDateWords(d.date) + " (" + d.overnightLow + " degrees)";
          }).join(", ") + ".");
      } else {
        var coldest = null;
        days.forEach(function (d) {
          if (typeof d.overnightLow === "number" && (coldest == null || d.overnightLow < coldest)) {
            coldest = d.overnightLow;
          }
        });
        lines.push(coldest != null
          ? "No frost is expected this week. The coldest night is forecast to fall to " + coldest + " degrees."
          : "No frost is expected this week.");
      }
    } else if (kind === "snow") {
      var snowDays = days.filter(function (d) { return marksFor(d).snow; });
      lines.push(snowDays.length
        ? "Snow is in the forecast on " + snowDays.map(function (d) { return shortDateWords(d.date); }).join(", ") + "."
        : "No snow is in this week's forecast.");
    } else {
      var rainDays = days.filter(function (d) { return marksFor(d).rain > 0; });
      lines.push(rainDays.length
        ? "Rain is likely on " + rainDays.map(function (d) {
          return shortDateWords(d.date) + " (" + maxPop(d) + " percent)";
        }).join(", ") + "."
        : "No day this week carries a likely rain. The highest chance is "
          + Math.max.apply(null, days.map(function (d) { return maxPop(d) || 0; })) + " percent.");
    }
    lines.push(sourceLine(payload));
    return lines;
  }

  function ask(text) {
    var parsed = parseWeatherAsking(text);
    if (!parsed) return null;
    if (parsed.kind === "anchor") {
      var target = parsed.anchor;
      var lines = target === anchorId
        ? ["The weather already reads for " + (target === "morton" ? "Morton" : "Randle") + "."]
        : ["Reading for " + (target === "morton" ? "Morton" : "Randle")
          + " now. The marks and the day's weather come from "
          + (target === "morton" ? "the Morton grid point, Lewis County." : "the Randle grid point, Lewis County.")];
      if (target !== anchorId) setAnchor(target);
      return { lines: lines, spoken: lines, source: "From the weather layer, on this device" };
    }
    recompute();
    var info = currentDayInfo;
    if (!info) return null;
    /* Rain, snow, and the plain weather asking read the
     * picked day whole, as the card does; frost gets its own
     * short answer below, and the week askings scan the days. */
    var lines = parsed.week
      ? weekAnswerLines(parsed.kind)
      : dayAnswerLines(info.civilISO);
    if (parsed.kind === "frost" && !parsed.week) {
      var iso = info.civilISO;
      var today = todayISO();
      if (iso >= today && payload && payloadState !== "gone") {
        var day = dayFor(payload, iso);
        if (day && typeof day.overnightLow === "number") {
          lines = [day.overnightLow <= FROST_AT
            ? "Yes. Frost is expected on the morning of " + dateWords(iso)
              + ": the night is forecast to fall to " + day.overnightLow + " degrees."
            : "No frost is expected on " + dateWords(iso)
              + ": the night is forecast to fall to " + day.overnightLow + " degrees.",
            sourceLine(payload)];
        }
      }
    }
    if (!lines || !lines.length) return null;
    return { lines: lines, spoken: [lines[0]], source: "From the weather layer, on this device" };
  }

  /* ── the loop and the boot ─────────────────────────────── */

  function recompute() {
    var picked = pickedDay();
    if (!picked) return;
    if (picked.civilISO === currentKey && currentDayInfo) return;
    currentKey = picked.civilISO;
    currentDayInfo = picked;
    clusterKey = "";
    renderAll();
    if (picked.civilISO < todayISO()) loadObserved(picked.civilISO);
  }

  function renderAll() {
    renderMarks();
    renderCluster();
    renderLegend();
    renderBlock();
  }

  function frame() {
    if (!running) return;
    if (!document.hidden && visible
        && !document.documentElement.classList.contains("sphere-frozen")) {
      /* The page rebuilds its own rooms as the keeper
       * travels; a rebuild can carry one of this layer's
       * standing elements away without any selection change
       * to announce it. Three connection checks a frame keep
       * the layer whole: whatever was wiped is rendered again
       * (each ensure resets its key on recreation, so the
       * re-render is full, and only on a wipe). */
      if ((layerEl && !layerEl.isConnected)
          || (blockEl && !blockEl.isConnected)
          || (legendEl && !legendEl.isConnected)) {
        /* Throttled: a view that seats no desk at all must
         * not spin this every frame. */
        var now = Date.now();
        if (now - lastWipeRender > 1000) {
          lastWipeRender = now;
          renderAll();
        }
      }
      positionMarks();
    }
    requestAnimationFrame(frame);
  }

  function startLoop() {
    if (running) return;
    if (!ensureLayer()) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function observeVisibility() {
    if (!wrap || typeof IntersectionObserver !== "function") return;
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.target === wrap) visible = entry.isIntersecting;
      });
    }, { threshold: 0.02 }).observe(wrap);
  }

  function observeLabels() {
    if (typeof MutationObserver !== "function") return;
    var any = document.querySelector('[data-semantic-id^="pattern-day-number-"]');
    var host = any && any.parentElement ? any.parentElement : document.querySelector(".sphere-canvas-wrap");
    if (!host) return;
    new MutationObserver(function () { rebuildLabels(); }).observe(host, { childList: true });
  }

  function boot() {
    /* The cache stands first, so the stale road is honest
     * from the first frame; the fresh read follows. */
    adoptFromCache();
    var hold = readCache();
    var cachedObs = hold ? hold["observed:" + anchorId] : null;
    if (cachedObs) {
      Object.keys(cachedObs).forEach(function (k) { observedByDate.set(k, cachedObs[k]); });
    }
    loadForecast();
    recompute();
    renderAll();
    if (ensureLayer()) {
      rebuildLabels();
      measureWrap();
      startLoop();
      observeVisibility();
      observeLabels();
    }
    /* The standing heal, as the sibling layers keep: this
     * layer loads late and the cursor may stand after it. */
    setInterval(function () {
      recompute();
      if (!running && ensureLayer()) {
        rebuildLabels();
        startLoop();
        observeVisibility();
        observeLabels();
      }
    }, 1500);
    /* The forecast is re-read on the paper's rhythm: when the
     * page opens, and again if it stands open across an hour. */
    setInterval(loadForecast, 3600 * 1000);
    global.addEventListener("resize", function () { wrapRect = null; layerOffset = null; measureWrap(); });
  }

  global.addEventListener("sof:temporal-cursor-ready", recompute);
  global.addEventListener("sof:temporal-cursor-change", recompute);
  global.addEventListener("sof:selected-date-change", recompute);

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
    else boot();
  }

  global.SphereWeather = Object.freeze({
    marksFor: marksFor,
    markableDays: markableDays,
    maxPop: maxPop,
    freshness: freshness,
    forecastLines: forecastLines,
    observedLines: observedLines,
    legendMain: legendMain,
    sourceLine: sourceLine,
    issueWords: issueWords,
    dateWords: dateWords,
    horizonLine: horizonLine,
    noRecordLine: noRecordLine,
    offLine: offLine,
    parseWeatherAsking: parseWeatherAsking,
    ask: ask,
    anchor: function () { return anchorId; },
    state: function () { return payloadState; },
  });
})(typeof window !== "undefined" ? window : globalThis);
