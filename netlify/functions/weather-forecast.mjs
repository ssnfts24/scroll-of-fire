/*
 * The Sphere's weather road — Dec 3, 2026.
 *
 * Served by Netlify at /.netlify/functions/weather-forecast.
 * This is the one fetching seat for the Living Time Sphere's
 * weather layer (stage one of the Sphere Layers paper, adopted
 * by Aaron Dec 3, 2026; the source hunt and the stale law are
 * the Dec 2, 2026 weather design's, proven live there).
 *
 * THE SOURCE. The US National Weather Service (api.weather.gov):
 * public data, free for any purpose in the service's own words,
 * no key anywhere in this design. The service asks callers to
 * identify themselves, so this function sends a User-Agent
 * naming the site; a browser cannot set that header, which is
 * one of the reasons the fetching lives here and not in the
 * page. The function's answer is edge-cached for one hour,
 * matching the service's own Cache-Control, so the whole site
 * makes about one upstream call an hour per anchor, not one
 * per visitor.
 *
 * THE ANCHORS. One anchor at a time, never blended — blending
 * two grids would invent a forecast nobody issued. Morton is
 * the standing default (the service resolves that point to the
 * town itself, distance zero); Randle is the proven alternate,
 * one word away in the layer. Both are town grid points in
 * Lewis County, and the words this function returns say so:
 * no one is told a town grid forecast is a sensor at the farm
 * gate.
 *
 *   GET (no parameters)            -> the Morton forecast, trimmed
 *   GET ?anchor=randle             -> the Randle forecast, trimmed
 *   GET ?observed=YYYY-MM-DD       -> that past day's recorded
 *        (with ?anchor= as above)     weather from the nearest
 *                                     station, trimmed
 *
 * THE TRIMMING. The forecast answer carries, per local date:
 * the half-day periods that start on it (the service's own
 * temperature, rain chance, short words, wind), and the night
 * period that ends on its morning as that morning's overnight
 * low — the planting fact, attributed to the morning it ends
 * on. Plus the feed's own updateTime and generatedAt, untouched:
 * a mark with no issue time beside it is a bug, and a response
 * whose issue time cannot be read is refused whole, the same
 * rule the Spark's own record lives by. The observed answer
 * carries the day's high and low from the station's temperature
 * samples, whether rain was recorded, and whether the station
 * reports rain at all — a station that reports only
 * temperatures is never made to say "no rain fell."
 *
 * NOTHING HERE WARNS. No alerts are read, passed, or shaped.
 * The Sphere is a calendar that knows the weather, not a
 * warning system, and this seat never borrows that authority.
 */

const SERVICE = "https://api.weather.gov";
const USER_AGENT = "CodexOfReality Sphere weather layer (codexofreality.org)";
const PROVIDER = "National Weather Service";
const FARM_TIME_ZONE = "America/Los_Angeles";

export const ANCHORS = Object.freeze({
  morton: Object.freeze({
    id: "morton",
    name: "Morton",
    lat: 46.558,
    lon: -122.279,
    grid: "SEW/116,19",
    place: "the Morton grid point, Lewis County",
  }),
  randle: Object.freeze({
    id: "randle",
    name: "Randle",
    lat: 46.5353,
    lon: -121.9572,
    grid: "SEW/126,16",
    place: "the Randle grid point, Lewis County",
  }),
});

export function anchorFor(id) {
  return ANCHORS[String(id || "morton").toLowerCase()] || ANCHORS.morton;
}

/* The local date a forecast period belongs to is the date its
 * own start time names: the service renders grid-local times
 * with their offset, so the first ten letters are the local
 * date, honestly read, never re-derived. */
function localDateOf(iso) {
  return typeof iso === "string" && iso.length >= 10 ? iso.slice(0, 10) : null;
}

function popOf(period) {
  const v = period && period.probabilityOfPrecipitation
    ? period.probabilityOfPrecipitation.value : null;
  return typeof v === "number" && isFinite(v) ? v : null;
}

/* Trim one raw gridpoint forecast response into the layer's
 * shape. Returns null when the response is damaged: no issue
 * time, no periods. A damaged response is refused whole. */
export function trimForecast(raw, anchor) {
  const props = raw && raw.properties ? raw.properties : null;
  if (!props) return null;
  const updateTime = typeof props.updateTime === "string" ? props.updateTime : null;
  if (!updateTime || isNaN(Date.parse(updateTime))) return null;
  if (!Array.isArray(props.periods) || !props.periods.length) return null;

  const byDate = new Map();
  const dayFor = (date) => {
    if (!byDate.has(date)) {
      byDate.set(date, {
        date,
        periods: [],
        overnightLow: null,
        overnightShort: null,
        overnightPop: null,
      });
    }
    return byDate.get(date);
  };

  for (const period of props.periods) {
    const startDate = localDateOf(period && period.startTime);
    if (!startDate) return null;
    const entry = {
      name: typeof period.name === "string" ? period.name : "",
      isDaytime: period.isDaytime === true,
      temperature: typeof period.temperature === "number" ? period.temperature : null,
      temperatureUnit: typeof period.temperatureUnit === "string" ? period.temperatureUnit : "F",
      pop: popOf(period),
      shortForecast: typeof period.shortForecast === "string" ? period.shortForecast : "",
      windSpeed: typeof period.windSpeed === "string" ? period.windSpeed : "",
      windDirection: typeof period.windDirection === "string" ? period.windDirection : "",
    };
    dayFor(startDate).periods.push(entry);
    /* The night period ends at 6 in the morning on the next
     * date: its low belongs to that morning. */
    if (!entry.isDaytime) {
      const endDate = localDateOf(period.endTime);
      if (endDate && entry.temperature != null) {
        const morning = dayFor(endDate);
        if (morning.overnightLow == null) {
          morning.overnightLow = entry.temperature;
          morning.overnightShort = entry.shortForecast;
          morning.overnightPop = entry.pop;
        }
      }
    }
  }

  const days = Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : 1));
  return {
    provider: PROVIDER,
    anchor: { id: anchor.id, name: anchor.name, place: anchor.place, grid: anchor.grid },
    updateTime,
    generatedAt: typeof props.generatedAt === "string" ? props.generatedAt : null,
    days,
  };
}

export function haversineMiles(lat1, lon1, lat2, lon2) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 3959 * 2 * Math.asin(Math.sqrt(a));
}

/* The UTC instant of a local midnight in the farm's time zone,
 * found by iteration against Intl's own reading of the zone —
 * exact across daylight-saving turns, to the hour the day
 * actually turns. */
export function utcMsForLocalMidnight(isoDate, timeZone) {
  const parts = String(isoDate).split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !isFinite(n))) return null;
  const [y, m, d] = parts;
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  });
  const offsetAt = (instantMs) => {
    const got = {};
    for (const part of fmt.formatToParts(new Date(instantMs))) got[part.type] = part.value;
    const asUTC = Date.UTC(
      Number(got.year), Number(got.month) - 1, Number(got.day),
      Number(got.hour) % 24, Number(got.minute), Number(got.second));
    return asUTC - instantMs;
  };
  let guess = Date.UTC(y, m - 1, d, 8, 0, 0);
  for (let i = 0; i < 3; i += 1) {
    const next = Date.UTC(y, m - 1, d, 0, 0, 0) - offsetAt(guess);
    if (next === guess) break;
    guess = next;
  }
  return guess;
}

function stationNameCase(name) {
  return String(name || "")
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/* Trim one station's observations for one local day into the
 * recorded reading. Temperatures arrive in Celsius and are
 * carried out in Fahrenheit, the forecast's own unit.
 * rainReported is false when the station never once reported
 * a precipitation amount or a present-weather word: such a
 * station is not made to testify about rain. */
export function trimObservations(raw, anchor, station, isoDate) {
  const features = raw && Array.isArray(raw.features) ? raw.features : [];
  let high = null;
  let low = null;
  let samples = 0;
  let rainFell = false;
  let snowFell = false;
  let rainReported = false;
  for (const feature of features) {
    const p = feature && feature.properties ? feature.properties : {};
    const t = p.temperature && typeof p.temperature.value === "number"
      ? p.temperature.value : null;
    if (t != null) {
      const f = (t * 9) / 5 + 32;
      samples += 1;
      if (high == null || f > high) high = f;
      if (low == null || f < low) low = f;
    }
    for (const key of ["precipitationLastHour", "precipitationLast3Hours", "precipitationLast6Hours"]) {
      const v = p[key] && typeof p[key].value === "number" ? p[key].value : null;
      if (v != null) {
        rainReported = true;
        if (v > 0) rainFell = true;
      }
    }
    const present = Array.isArray(p.presentWeather) ? p.presentWeather : [];
    for (const w of present) {
      const word = `${(w && w.weather) || ""} ${(w && w.intensity) || ""}`.toLowerCase();
      if (word.trim()) {
        rainReported = true;
        if (/rain|drizzle|shower|thunderstorm/.test(word)) rainFell = true;
        if (/snow|flurr|sleet|ice pellet/.test(word)) snowFell = true;
      }
    }
  }
  if (!samples) return null;
  return {
    provider: PROVIDER,
    anchor: { id: anchor.id, name: anchor.name, place: anchor.place, grid: anchor.grid },
    date: isoDate,
    station: {
      id: station.id,
      name: stationNameCase(station.name),
      distanceMiles: Math.round(station.distanceMiles * 10) / 10,
    },
    high: Math.round(high),
    low: Math.round(low),
    rainFell,
    snowFell,
    rainReported,
    samples,
  };
}

async function fetchJSON(url) {
  const res = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/geo+json" },
  });
  if (!res.ok) throw new Error(`weather service answered ${res.status}`);
  return res.json();
}

function json(status, body, cacheControl) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": cacheControl,
    },
  });
}

function plain(status, words) {
  return new Response(words, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

export default async function handler(req) {
  if (req.method !== "GET") return plain(405, "This seat only answers to a read.\n");
  const url = new URL(req.url);
  const anchor = anchorFor(url.searchParams.get("anchor"));
  const observed = url.searchParams.get("observed");

  try {
    if (observed) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(observed)) {
        return plain(400, "A past day is named by its date: YYYY-MM-DD.\n");
      }
      const stationsRaw = await fetchJSON(`${SERVICE}/gridpoints/${anchor.grid}/stations`);
      const first = stationsRaw && Array.isArray(stationsRaw.features)
        ? stationsRaw.features[0] : null;
      if (!first || !first.properties || !first.geometry) {
        return plain(502, "No weather station could be found for this ground just now.\n");
      }
      const [sLon, sLat] = first.geometry.coordinates;
      const station = {
        id: first.properties.stationIdentifier,
        name: first.properties.name || first.properties.stationIdentifier,
        distanceMiles: haversineMiles(anchor.lat, anchor.lon, sLat, sLon),
      };
      const startMs = utcMsForLocalMidnight(observed, FARM_TIME_ZONE);
      if (startMs == null) return plain(400, "That date could not be read.\n");
      const start = new Date(startMs).toISOString();
      const end = new Date(startMs + 24 * 3600 * 1000).toISOString();
      const obsRaw = await fetchJSON(
        `${SERVICE}/stations/${station.id}/observations?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&limit=500`);
      const trimmed = trimObservations(obsRaw, anchor, station, observed);
      if (!trimmed) {
        return json(200, {
          provider: PROVIDER,
          anchor: { id: anchor.id, name: anchor.name, place: anchor.place, grid: anchor.grid },
          date: observed,
          station: {
            id: station.id,
            name: stationNameCase(station.name),
            distanceMiles: Math.round(station.distanceMiles * 10) / 10,
          },
          observed: null,
        }, "public, max-age=3600");
      }
      return json(200, trimmed, "public, max-age=86400");
    }

    const raw = await fetchJSON(`${SERVICE}/gridpoints/${anchor.grid}/forecast`);
    const trimmed = trimForecast(raw, anchor);
    if (!trimmed) {
      return plain(502,
        "The weather service's answer could not be read whole, so no forecast is passed on.\n");
    }
    return json(200, trimmed, "public, max-age=3600");
  } catch {
    return plain(502,
      "The weather service could not be reached just now. No forecast is passed on.\n");
  }
}
