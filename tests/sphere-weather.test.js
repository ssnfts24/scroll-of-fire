"use strict";

/*
 * The Weather layer's proofs (Dec 3, 2026; stage one of the
 * Sphere Layers paper). Two real captures stand as fixtures,
 * fetched live from the National Weather Service on the build
 * day and saved whole:
 *
 *   weather-forecast-morton-2026-12-03.json — the Morton grid
 *     (SEW 116,19) forecast, updateTime 2026-12-03T20:35:49Z.
 *     Hand-checked against its raw periods: Dec 3 chances
 *     6/27 (no rain mark), Dec 6 chances 48/48 (no mark — the
 *     near line), Dec 8 chances 93/93 and Dec 9 chances
 *     90/95 (the strong rain form), the coldest overnight low
 *     35 (the night of Dec 5, ending the morning of Dec 6),
 *     no frost anywhere, and one overnight-only eighth date
 *     (Dec 10, low 40) that wears no mark.
 *   weather-observations-ashford-2026-12-02.json — the
 *     Ashford station's observations for Dec 2, 2026 (the
 *     local day, 08:00Z to 08:00Z): 22 observations, 21 of
 *     them carrying a temperature, high 46, low 32, and not
 *     one precipitation or present-weather report among
 *     them — the station reports temperatures only, and the
 *     layer must say exactly that.
 *   weather-stations-morton-2026-12-03.json — the Morton
 *     grid's stations; the first is Ashford (ASHW1), 15.8
 *     miles from the anchor by the haversine below.
 *
 * The threshold proofs at 50/80 and 32/28 use a small
 * hand-made payload, labelled in its test as test data and
 * nothing else. It proves the rule; it is never presented
 * anywhere as a forecast.
 */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const readJSON = (relative) => JSON.parse(read(relative));

const FORECAST_FIXTURE = "tests/fixtures/weather-forecast-morton-2026-12-03.json";
const OBS_FIXTURE = "tests/fixtures/weather-observations-ashford-2026-12-02.json";
const STATIONS_FIXTURE = "tests/fixtures/weather-stations-morton-2026-12-03.json";

/* The layer runs in a vm realm; its returned objects carry
 * that realm's prototype, so deepStrictEqual against a
 * literal here would fail on the prototype alone. Comparing
 * through JSON keeps the proof about the values. */
const plain = (value) => JSON.parse(JSON.stringify(value));

function loadLayer() {
  const context = {
    Intl, Date, URL, console,
    addEventListener: () => {},
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
  };
  context.globalThis = context;
  context.window = context;
  vm.runInNewContext(read("docs/assets/js/sphere-weather.js"), context);
  return context.SphereWeather;
}

async function loadFunction() {
  return import(pathToFileURL(path.join(root, "netlify/functions/weather-forecast.mjs")).href);
}

function trimmedFixture(fn) {
  return fn.trimForecast(readJSON(FORECAST_FIXTURE), fn.anchorFor("morton"));
}

/* ── the trimming, on the real capture ───────────────────── */

test("trim: the real Morton forecast trims whole, with its issue time untouched", async () => {
  const fn = await loadFunction();
  const trimmed = trimmedFixture(fn);
  assert.ok(trimmed, "the real response is not refused");
  assert.equal(trimmed.provider, "National Weather Service");
  assert.equal(trimmed.anchor.id, "morton");
  assert.equal(trimmed.anchor.grid, "SEW/116,19");
  assert.equal(trimmed.updateTime, "2026-12-03T20:35:49+00:00");
  assert.equal(trimmed.days.length, 8, "seven full days plus the eighth morning");
  assert.equal(trimmed.days[0].date, "2026-12-03");
  assert.equal(trimmed.days[7].date, "2026-12-10");
  assert.equal(trimmed.days[7].periods.length, 0, "the eighth date holds only its overnight line");
  assert.equal(trimmed.days[7].overnightLow, 40);
});

test("trim: the overnight low belongs to the morning the night ends on", async () => {
  const fn = await loadFunction();
  const trimmed = trimmedFixture(fn);
  const byDate = Object.fromEntries(trimmed.days.map((d) => [d.date, d]));
  assert.equal(byDate["2026-12-03"].overnightLow, null,
    "the night that ended on Dec 3 began before this response, so no low is invented for it");
  assert.equal(byDate["2026-12-06"].overnightLow, 35,
    "the night of Dec 5 (low 35) ends on the morning of Dec 6");
  assert.equal(byDate["2026-12-04"].overnightLow, 38,
    "the night of Dec 3 (low 38) ends on the morning of Dec 4");
});

test("trim: a damaged response is refused whole", async () => {
  const fn = await loadFunction();
  const raw = readJSON(FORECAST_FIXTURE);
  const noIssue = JSON.parse(JSON.stringify(raw));
  delete noIssue.properties.updateTime;
  assert.equal(fn.trimForecast(noIssue, fn.anchorFor("morton")), null,
    "no issue time, no forecast — a mark with no issue time beside it does not stand");
  const noPeriods = JSON.parse(JSON.stringify(raw));
  noPeriods.properties.periods = [];
  assert.equal(fn.trimForecast(noPeriods, fn.anchorFor("morton")), null);
  assert.equal(fn.trimForecast(null, fn.anchorFor("morton")), null);
  assert.equal(fn.trimForecast({}, fn.anchorFor("morton")), null);
});

/* ── the marks, on the real capture ──────────────────────── */

test("marks: the real days wear what the real chances earn", async () => {
  const fn = await loadFunction();
  const layer = loadLayer();
  const trimmed = trimmedFixture(fn);
  const byDate = Object.fromEntries(trimmed.days.map((d) => [d.date, d]));
  assert.deepEqual(plain(layer.marksFor(byDate["2026-12-03"])), { rain: 0, frost: 0, snow: false },
    "Dec 3: chances 6 and 27 — no rain mark, and the ring does not cry rain on a maybe");
  assert.deepEqual(plain(layer.marksFor(byDate["2026-12-06"])), { rain: 0, frost: 0, snow: false },
    "Dec 6: chances 48 and 48 — still under the line; overnight low 35 — no frost");
  assert.equal(layer.marksFor(byDate["2026-12-08"]).rain, 2,
    "Dec 8: chances 93 and 93 — the strong rain form");
  assert.equal(layer.marksFor(byDate["2026-12-09"]).rain, 2,
    "Dec 9: chances 90 and 95 — the strong rain form");
  const markable = layer.markableDays(trimmed);
  assert.equal(markable.length, 7, "the ring carries seven days, never the overnight-only eighth");
  assert.equal(markable[6].date, "2026-12-09");
});

test("marks: the thresholds stand exactly where the design set them (hand-made test data)", () => {
  const layer = loadLayer();
  const dayWith = (pop, overnightLow, shortForecast) => ({
    date: "2026-12-20",
    periods: [{ name: "Day", isDaytime: true, temperature: 40, pop, shortForecast: shortForecast || "Cloudy", windSpeed: "", windDirection: "" }],
    overnightLow, overnightShort: null, overnightPop: null,
  });
  assert.equal(layer.marksFor(dayWith(49, 40)).rain, 0, "49 percent wears nothing");
  assert.equal(layer.marksFor(dayWith(50, 40)).rain, 1, "50 percent wears the drop");
  assert.equal(layer.marksFor(dayWith(80, 40)).rain, 2, "80 percent wears the strong drop");
  assert.equal(layer.marksFor(dayWith(10, 33)).frost, 0, "33 degrees wears nothing");
  assert.equal(layer.marksFor(dayWith(10, 32)).frost, 1, "32 degrees wears the star");
  assert.equal(layer.marksFor(dayWith(10, 28)).frost, 2, "28 degrees wears the hard star");
  assert.equal(layer.marksFor(dayWith(10, 40, "Rain And Snow")).snow, true, "snow named is snow marked");
  assert.equal(layer.marksFor(dayWith(null, null)).rain, 0,
    "a day the source gave no chance to wears no rain mark — a null is never rounded into a number");
});

/* ── the stale law, against the fixture's own clock ──────── */

test("freshness: fresh under 12 hours, stale to 24, gone after — by the feed's own issue time", () => {
  const layer = loadLayer();
  const issued = Date.parse("2026-12-03T20:35:49+00:00");
  assert.equal(layer.freshness("2026-12-03T20:35:49+00:00", issued + 3600 * 1000), "fresh");
  assert.equal(layer.freshness("2026-12-03T20:35:49+00:00", issued + 11.9 * 3600 * 1000), "fresh");
  assert.equal(layer.freshness("2026-12-03T20:35:49+00:00", issued + 18 * 3600 * 1000), "stale");
  assert.equal(layer.freshness("2026-12-03T20:35:49+00:00", issued + 30 * 3600 * 1000), "gone");
  assert.equal(layer.freshness("not a time", issued), "gone", "an unreadable issue time stands down");
  assert.equal(layer.freshness(null, issued), "gone");
});

/* ── the card's words, on the real capture ───────────────── */

test("card: a forecast day reads in plain words with its source and hour beside it", async () => {
  const fn = await loadFunction();
  const layer = loadLayer();
  const trimmed = trimmedFixture(fn);
  const byDate = Object.fromEntries(trimmed.days.map((d) => [d.date, d]));
  const lines = layer.forecastLines(byDate["2026-12-08"], trimmed, "fresh");
  const joined = lines.join("\n");
  assert.ok(joined.includes("Rain is likely"), "the likely wording stands");
  assert.ok(joined.includes("93 percent"), "the source's own chance stands as a number");
  assert.ok(joined.includes("National Weather Service"), "the provider is named");
  assert.ok(joined.includes("Morton grid point, Lewis County"), "the place is named as a grid point, not a farm sensor");
  assert.ok(joined.includes("issued") && joined.includes("Pacific"), "the issue time stands beside the words");
  assert.ok(joined.includes("Dec 3, 2026"), "the issue time is the feed's own (Dec 3, 2026)");
  assert.ok(!/it will rain/i.test(joined), "the layer never says it will rain");
  assert.ok(!/warning|alert/i.test(joined), "no alert language anywhere in the reading");
  const stale = layer.forecastLines(byDate["2026-12-08"], trimmed, "stale");
  assert.ok(stale[0].startsWith("This forecast is stale."), "staleness is the first word, never silent");
  const quiet = layer.forecastLines(byDate["2026-12-03"], trimmed, "fresh").join("\n");
  assert.ok(quiet.includes("chance of rain at 27 percent"), "a quiet day still shows its true numbers");
  assert.ok(!quiet.includes("Rain is likely"), "and does not cry rain on a maybe");
});

test("card: a source that gave no rain chance is never given one by the layer (hand-made test data)", () => {
  const layer = loadLayer();
  const payload = {
    provider: "National Weather Service",
    anchor: { id: "morton", name: "Morton", place: "the Morton grid point, Lewis County", grid: "SEW/116,19" },
    updateTime: "2026-12-03T20:35:49+00:00",
    days: [],
  };
  const day = {
    date: "2026-12-20",
    periods: [{ name: "Day", isDaytime: true, temperature: 40, pop: null, shortForecast: "Sunny", windSpeed: "3 mph", windDirection: "E" }],
    overnightLow: null, overnightShort: null, overnightPop: null,
  };
  const joined = layer.forecastLines(day, payload, "fresh").join("\n");
  assert.ok(!/percent/.test(joined), "no chance is invented where the source gave none");
  assert.ok(joined.includes("Sunny"), "the service's own words still stand");
});

/* ── past days: the station's record, honestly labelled ──── */

test("observed: the real Ashford day trims to its high, its low, and its silence about rain", async () => {
  const fn = await loadFunction();
  const stations = readJSON(STATIONS_FIXTURE);
  const first = stations.features[0];
  const [sLon, sLat] = first.geometry.coordinates;
  const morton = fn.anchorFor("morton");
  const distance = fn.haversineMiles(morton.lat, morton.lon, sLat, sLon);
  assert.equal(first.properties.stationIdentifier, "ASHW1");
  assert.ok(Math.abs(distance - 15.8) < 0.3, `Ashford stands about 15.8 miles from Morton (got ${distance})`);
  const trimmed = fn.trimObservations(readJSON(OBS_FIXTURE), morton,
    { id: "ASHW1", name: "ASHFORD", distanceMiles: distance }, "2026-12-02");
  assert.ok(trimmed, "the real station day is not refused");
  assert.equal(trimmed.high, 46);
  assert.equal(trimmed.low, 32);
  assert.equal(trimmed.samples, 21, "21 of the 22 observations carry a temperature");
  assert.equal(trimmed.rainFell, false);
  assert.equal(trimmed.rainReported, false,
    "not one of the 22 observations reports rain — the station is not made to testify");
  const layer = loadLayer();
  const lines = layer.observedLines(trimmed);
  const joined = lines.join("\n");
  assert.ok(lines[0].includes("Ashford") && lines[0].includes("nearest station")
    && lines[0].includes("miles from Morton"), "the station and its distance name the reading");
  assert.ok(joined.includes("high was 46 degrees") && joined.includes("low 32 degrees"));
  assert.ok(joined.includes("does not report rain"), "the silence is spoken, not filled in");
  assert.ok(joined.includes("not the farm's own measure"), "the valley's weather is honestly named");
});

test("observed: the local day runs midnight to midnight in the farm's own time zone", async () => {
  const fn = await loadFunction();
  assert.equal(fn.utcMsForLocalMidnight("2026-12-02", "America/Los_Angeles"),
    Date.parse("2026-12-02T08:00:00+00:00"), "a December midnight is 08:00Z (standard time)");
  assert.equal(fn.utcMsForLocalMidnight("2026-07-17", "America/Los_Angeles"),
    Date.parse("2026-07-17T07:00:00+00:00"), "a July midnight is 07:00Z (daylight time)");
});

/* ── the seat itself, with the service stubbed ───────────── */

test("the seat: the handler serves the trimmed forecast and refuses a damaged one whole", async () => {
  const fn = await loadFunction();
  const realFetch = globalThis.fetch;
  const fixture = readJSON(FORECAST_FIXTURE);
  try {
    globalThis.fetch = async () => ({ ok: true, json: async () => fixture });
    const res = await fn.default(new Request("https://example.test/.netlify/functions/weather-forecast"));
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.anchor.id, "morton", "Morton is the standing default anchor");
    assert.equal(body.days.length, 8);
    assert.ok(String(res.headers.get("cache-control")).includes("max-age=3600"),
      "the answer is cached for the service's own hour");

    const randle = await fn.default(new Request("https://example.test/.netlify/functions/weather-forecast?anchor=randle"));
    const randleBody = await randle.json();
    assert.equal(randleBody.anchor.id, "randle", "Randle is one word away");

    const damaged = JSON.parse(JSON.stringify(fixture));
    delete damaged.properties.updateTime;
    globalThis.fetch = async () => ({ ok: true, json: async () => damaged });
    const refused = await fn.default(new Request("https://example.test/.netlify/functions/weather-forecast"));
    assert.equal(refused.status, 502, "a response with no issue time is refused whole, nothing passed on");

    globalThis.fetch = async () => { throw new Error("down"); };
    const down = await fn.default(new Request("https://example.test/.netlify/functions/weather-forecast"));
    assert.equal(down.status, 502, "an unreachable service passes nothing on");
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("the seat: the observed road reads the nearest station for the named day", async () => {
  const fn = await loadFunction();
  const realFetch = globalThis.fetch;
  const stations = readJSON(STATIONS_FIXTURE);
  const observations = readJSON(OBS_FIXTURE);
  try {
    globalThis.fetch = async (url) => {
      const u = String(url);
      /* The observations road contains "/stations" too, so
       * it is matched first. */
      if (u.includes("/observations")) {
        assert.ok(u.includes("start=2026-12-02T08%3A00%3A00.000Z") || u.includes("start=2026-12-02T08:00:00.000Z"),
          `the day is asked for from its local midnight: ${u}`);
        return { ok: true, json: async () => observations };
      }
      if (u.includes("/stations")) return { ok: true, json: async () => stations };
      throw new Error("unexpected road " + u);
    };
    const res = await fn.default(new Request("https://example.test/.netlify/functions/weather-forecast?observed=2026-12-02"));
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.station.id, "ASHW1");
    assert.equal(body.station.name, "Ashford");
    assert.equal(body.high, 46);
    assert.equal(body.low, 32);
    assert.equal(body.date, "2026-12-02");
  } finally {
    globalThis.fetch = realFetch;
  }
});

/* ── the askings ─────────────────────────────────────────── */

test("askings: the layer claims its own questions and leaves the farm's record alone", () => {
  const layer = loadLayer();
  assert.deepEqual(plain(layer.parseWeatherAsking("will it frost this week")), { kind: "frost", week: true });
  assert.deepEqual(plain(layer.parseWeatherAsking("will it rain")), { kind: "rain", week: false });
  assert.deepEqual(plain(layer.parseWeatherAsking("what is the weather on this day")), { kind: "day", week: false });
  assert.deepEqual(plain(layer.parseWeatherAsking("read for randle")), { kind: "anchor", anchor: "randle" });
  assert.deepEqual(plain(layer.parseWeatherAsking("switch to morton")), { kind: "anchor", anchor: "morton" });
  assert.equal(layer.parseWeatherAsking("when did we last see frost"), null,
    "the farm's own frost record is not this layer's to answer");
  assert.equal(layer.parseWeatherAsking("when was the first frost we saw"), null);
  assert.equal(layer.parseWeatherAsking("what happened here"), null);
  assert.equal(layer.parseWeatherAsking("make me a schedule"), null);
});

/* ── the wiring and the never-list ───────────────────────── */

test("wiring: the companion layer loads the weather layer, and the Spark consults it", () => {
  const companion = read("docs/assets/js/sphere-companion-layer.js");
  /* Sphere Visibility (Dec 4, 2026): the stamps moved to
   * 20261204-1 with the legend's standing-line build; the
   * road they name is unchanged. */
  assert.ok(companion.includes("assets/js/sphere-weather.js?v=20261204-1"), "the script rides the companion road");
  assert.ok(companion.includes("assets/css/sphere-weather.css?v=20261204-1"), "the stylesheet rides with it");
  const spark = read("docs/assets/js/sphere-spark.js");
  assert.ok(spark.includes("SphereWeather") && spark.includes("weatherSeat.ask"),
    "the Spark's ask consults the layer before the talking door");
  const fnSource = read("netlify/functions/weather-forecast.mjs");
  assert.ok(!fnSource.includes("/alerts"), "the seat never reads the alerts road");
  assert.ok(fnSource.includes("api.weather.gov"), "the source is the Weather Service itself");
});

test("the year gate: the face's year is read through the same engine as the standings", () => {
  /* The page's coordinate names a Pattern year by the civil
   * year it begins in (2026); the calendar engine's summary
   * counts Pattern years from the epoch (1). Comparing those
   * two namings refused every mark the moment the cursor
   * settled — caught live in the build's own probe (marks
   * standing after boot, gone after the first recompute).
   * The fix reads the face's year through the engine's own
   * conversion of the picked day, so both sides of the gate
   * speak one naming. This pin holds that shape. */
  const layerSource = read("docs/assets/js/sphere-weather.js");
  const face = layerSource.slice(layerSource.indexOf("function facePatternYear"));
  const body = face.slice(0, face.indexOf("\n  }"));
  assert.ok(body.includes("patternStandingFor(info.civilISO)"),
    "the face's year comes from the engine's conversion of the picked day");
  assert.ok(!body.includes("info.patternYear"),
    "and never from the coordinate's civil naming of the year");
});

test("never: the layer writes to no record and holds only its named cache", () => {
  const layerSource = read("docs/assets/js/sphere-weather.js");
  assert.ok(!layerSource.includes("CodexLifeAtlas"), "no Life Atlas road in the layer");
  assert.ok(!layerSource.includes("SphereWholeRecord"), "no Whole Record road in the layer");
  assert.ok(!layerSource.includes("LivingProjectionBus"), "the layer does not ride the projection bus");
  assert.ok(layerSource.includes("sphere-weather-cache-v1"), "the one hold is the named cache");
  assert.ok(layerSource.includes("A cache"), "and it is labelled a cache in its own code");
});
