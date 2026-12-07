/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE GAZETTEER (Dec 6, 2026)

   A hand-kept list of well-known places, with the ground
   each stands on: latitude, longitude, and the standard
   time offset from UTC, in minutes. It exists for one
   reason: the sky layer can only speak of a horizon (where
   a body stood at dusk, how high, which star stood
   brightest) when a place with coordinates stands in the
   record, and the asking takes a place by name. This list
   is the road from the name to the ground.

   WHAT IT IS, PLAINLY: a small, honest list, a few hundred
   well-known cities and towns at most, kept by hand for
   this house, coordinates rounded to a hundredth of a
   degree (near enough for horizon words; this is not a
   survey). It is NOT a complete gazetteer of the earth,
   and it pretends to no coverage it does not have. A
   place that stands in no row here is an honest absence:
   the asking keeps the place as given, and the sky is
   read without a horizon, and says so. No coordinate is
   ever invented, interpolated, or borrowed from a place
   with a similar name.

   THE OFFSETS are standard time, the winter offset, for
   every row. The sky engine computes dusk and dawn from
   the Sun itself at the given ground; the offset only
   places the civil day, and it is labelled standard so
   nothing downstream mistakes it for the day's own clock.

   THE MATCHING LAW: a name typed plainly is matched
   plainly (case, punctuation, and accents forgiven; a
   trailing region or country, as in "Portland, Oregon"
   or "Portland, OR", narrows the match). When one name
   stands on more than one far-apart row (Portland in
   Oregon and Portland in Maine), the match is AMBIGUOUS
   and this file guesses nothing: the asking reads the
   candidates back and the visitor's own answer chooses.
   A qualifier that matches no row makes the whole thing
   unresolved rather than quietly overridden: what the
   visitor typed is never silently replaced.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  /* [name, region, country, latitude, longitude,
      standard offset minutes, aliases (optional)] */
  var PLACES = [
    /* ── Washington and the Pacific Northwest: this
       house's own ground first ── */
    ["Seattle", "Washington", "United States", 47.61, -122.33, -480],
    ["Tacoma", "Washington", "United States", 47.25, -122.44, -480],
    ["Lynnwood", "Washington", "United States", 47.83, -122.31, -480],
    ["Everett", "Washington", "United States", 47.98, -122.21, -480],
    ["Shoreline", "Washington", "United States", 47.76, -122.34, -480],
    ["Federal Way", "Washington", "United States", 47.32, -122.31, -480],
    ["Snohomish", "Washington", "United States", 47.91, -122.10, -480],
    ["La Conner", "Washington", "United States", 48.39, -122.50, -480],
    ["Oak Harbor", "Washington", "United States", 48.29, -122.64, -480],
    ["Randle", "Washington", "United States", 46.54, -121.96, -480],
    ["Morton", "Washington", "United States", 46.56, -122.28, -480],
    ["Olympia", "Washington", "United States", 47.04, -122.90, -480],
    ["Bellingham", "Washington", "United States", 48.75, -122.48, -480],
    ["Vancouver", "Washington", "United States", 45.63, -122.67, -480],
    ["Spokane", "Washington", "United States", 47.66, -117.43, -480],
    ["Yakima", "Washington", "United States", 46.60, -120.51, -480],
    ["Portland", "Oregon", "United States", 45.52, -122.68, -480],
    ["Salem", "Oregon", "United States", 44.94, -123.04, -480],
    ["Eugene", "Oregon", "United States", 44.05, -123.09, -480],
    ["Bend", "Oregon", "United States", 44.06, -121.31, -480],
    ["Boise", "Idaho", "United States", 43.62, -116.20, -420],

    /* ── the West ── */
    ["San Francisco", "California", "United States", 37.77, -122.42, -480],
    ["Oakland", "California", "United States", 37.80, -122.27, -480],
    ["San Jose", "California", "United States", 37.34, -121.89, -480],
    ["Sacramento", "California", "United States", 38.58, -121.49, -480],
    ["Fresno", "California", "United States", 36.74, -119.79, -480],
    ["Concord", "California", "United States", 37.98, -122.03, -480],
    ["Los Angeles", "California", "United States", 34.05, -118.24, -480],
    ["Long Beach", "California", "United States", 33.77, -118.19, -480],
    ["San Diego", "California", "United States", 32.72, -117.16, -480],
    ["Las Vegas", "Nevada", "United States", 36.17, -115.14, -480, ["Vegas"]],
    ["Reno", "Nevada", "United States", 39.53, -119.81, -480],
    ["Phoenix", "Arizona", "United States", 33.45, -112.07, -420],
    ["Tucson", "Arizona", "United States", 32.22, -110.97, -420],
    ["Flagstaff", "Arizona", "United States", 35.20, -111.65, -420],
    ["Salt Lake City", "Utah", "United States", 40.76, -111.89, -420],
    ["Denver", "Colorado", "United States", 39.74, -104.99, -420],
    ["Colorado Springs", "Colorado", "United States", 38.83, -104.82, -420],
    ["Boulder", "Colorado", "United States", 40.01, -105.27, -420],
    ["Albuquerque", "New Mexico", "United States", 35.08, -106.65, -420],
    ["Santa Fe", "New Mexico", "United States", 35.69, -105.94, -420],
    ["Helena", "Montana", "United States", 46.59, -112.04, -420],
    ["Billings", "Montana", "United States", 45.78, -108.50, -420],
    ["Bozeman", "Montana", "United States", 45.68, -111.04, -420],
    ["Cheyenne", "Wyoming", "United States", 41.14, -104.82, -420],
    ["Anchorage", "Alaska", "United States", 61.22, -149.90, -540],
    ["Juneau", "Alaska", "United States", 58.30, -134.42, -540],
    ["Fairbanks", "Alaska", "United States", 64.84, -147.72, -540],
    ["Honolulu", "Hawaii", "United States", 21.31, -157.86, -600],

    /* ── the middle of the country ── */
    ["Dallas", "Texas", "United States", 32.78, -96.80, -360],
    ["Fort Worth", "Texas", "United States", 32.76, -97.33, -360],
    ["Houston", "Texas", "United States", 29.76, -95.37, -360],
    ["Austin", "Texas", "United States", 30.27, -97.74, -360],
    ["San Antonio", "Texas", "United States", 29.42, -98.49, -360],
    ["El Paso", "Texas", "United States", 31.76, -106.49, -420],
    ["Oklahoma City", "Oklahoma", "United States", 35.47, -97.52, -360],
    ["Tulsa", "Oklahoma", "United States", 36.15, -95.99, -360],
    ["Kansas City", "Missouri", "United States", 39.10, -94.58, -360],
    ["St. Louis", "Missouri", "United States", 38.63, -90.20, -360],
    ["Springfield", "Missouri", "United States", 37.21, -93.29, -360],
    ["Columbia", "Missouri", "United States", 38.95, -92.33, -360],
    ["Chicago", "Illinois", "United States", 41.88, -87.63, -360],
    ["Springfield", "Illinois", "United States", 39.78, -89.65, -360],
    ["Minneapolis", "Minnesota", "United States", 44.98, -93.27, -360],
    ["St. Paul", "Minnesota", "United States", 44.95, -93.09, -360],
    ["Rochester", "Minnesota", "United States", 44.02, -92.46, -360],
    ["Des Moines", "Iowa", "United States", 41.59, -93.62, -360],
    ["Omaha", "Nebraska", "United States", 41.26, -95.93, -360],
    ["Lincoln", "Nebraska", "United States", 40.81, -96.70, -360],
    ["Wichita", "Kansas", "United States", 37.69, -97.34, -360],
    ["Fargo", "North Dakota", "United States", 46.88, -96.79, -360],
    ["Sioux Falls", "South Dakota", "United States", 43.55, -96.73, -360],
    ["Milwaukee", "Wisconsin", "United States", 43.04, -87.91, -360],
    ["Madison", "Wisconsin", "United States", 43.07, -89.40, -360],
    ["Little Rock", "Arkansas", "United States", 34.75, -92.29, -360],
    ["New Orleans", "Louisiana", "United States", 29.95, -90.07, -360],
    ["Baton Rouge", "Louisiana", "United States", 30.45, -91.15, -360],
    ["Jackson", "Mississippi", "United States", 32.30, -90.18, -360],
    ["Memphis", "Tennessee", "United States", 35.15, -90.05, -360],
    ["Nashville", "Tennessee", "United States", 36.16, -86.78, -360],
    ["Knoxville", "Tennessee", "United States", 35.96, -83.92, -300],

    /* ── the East and the South ── */
    ["Detroit", "Michigan", "United States", 42.33, -83.05, -300],
    ["Grand Rapids", "Michigan", "United States", 42.96, -85.67, -300],
    ["Indianapolis", "Indiana", "United States", 39.77, -86.16, -300],
    ["Columbus", "Ohio", "United States", 39.96, -83.00, -300],
    ["Cleveland", "Ohio", "United States", 41.50, -81.69, -300],
    ["Cincinnati", "Ohio", "United States", 39.10, -84.51, -300],
    ["Louisville", "Kentucky", "United States", 38.25, -85.76, -300],
    ["Atlanta", "Georgia", "United States", 33.75, -84.39, -300],
    ["Savannah", "Georgia", "United States", 32.08, -81.09, -300],
    ["Charlotte", "North Carolina", "United States", 35.23, -80.84, -300],
    ["Raleigh", "North Carolina", "United States", 35.78, -78.64, -300],
    ["Charleston", "South Carolina", "United States", 32.78, -79.93, -300],
    ["Columbia", "South Carolina", "United States", 34.00, -81.03, -300],
    ["Jacksonville", "Florida", "United States", 30.33, -81.66, -300],
    ["Miami", "Florida", "United States", 25.76, -80.19, -300],
    ["Orlando", "Florida", "United States", 28.54, -81.38, -300],
    ["Tampa", "Florida", "United States", 27.95, -82.46, -300],
    ["Birmingham", "Alabama", "United States", 33.52, -86.80, -360],
    ["Montgomery", "Alabama", "United States", 32.38, -86.30, -360],
    ["Richmond", "Virginia", "United States", 37.54, -77.44, -300],
    ["Washington", "District of Columbia", "United States", 38.90, -77.04, -300, ["Washington DC", "DC"]],
    ["Baltimore", "Maryland", "United States", 39.29, -76.61, -300],
    ["Philadelphia", "Pennsylvania", "United States", 39.95, -75.17, -300],
    ["Pittsburgh", "Pennsylvania", "United States", 40.44, -79.99, -300],
    ["New York", "New York", "United States", 40.71, -74.01, -300, ["New York City", "NYC"]],
    ["Buffalo", "New York", "United States", 42.89, -78.88, -300],
    ["Rochester", "New York", "United States", 43.16, -77.61, -300],
    ["Boston", "Massachusetts", "United States", 42.36, -71.06, -300],
    ["Springfield", "Massachusetts", "United States", 42.10, -72.59, -300],
    ["Salem", "Massachusetts", "United States", 42.52, -70.90, -300],
    ["Providence", "Rhode Island", "United States", 41.82, -71.41, -300],
    ["Hartford", "Connecticut", "United States", 41.76, -72.67, -300],
    ["Burlington", "Vermont", "United States", 44.48, -73.21, -300],
    ["Concord", "New Hampshire", "United States", 43.21, -71.54, -300],
    ["Portland", "Maine", "United States", 43.66, -70.26, -300],

    /* ── Canada and Mexico ── */
    ["Vancouver", "British Columbia", "Canada", 49.28, -123.12, -480],
    ["Calgary", "Alberta", "Canada", 51.05, -114.07, -420],
    ["Edmonton", "Alberta", "Canada", 53.55, -113.49, -420],
    ["Winnipeg", "Manitoba", "Canada", 49.90, -97.14, -360],
    ["Toronto", "Ontario", "Canada", 43.65, -79.38, -300],
    ["Ottawa", "Ontario", "Canada", 45.42, -75.70, -300],
    ["Montreal", "Quebec", "Canada", 45.50, -73.57, -300],
    ["Halifax", "Nova Scotia", "Canada", 44.65, -63.57, -240],
    ["Mexico City", "", "Mexico", 19.43, -99.13, -360],
    ["Guadalajara", "Jalisco", "Mexico", 20.67, -103.35, -360],
    ["Monterrey", "Nuevo Leon", "Mexico", 25.69, -100.32, -360],

    /* ── Europe ── */
    ["London", "England", "United Kingdom", 51.51, -0.13, 0],
    ["Edinburgh", "Scotland", "United Kingdom", 55.95, -3.19, 0],
    ["Dublin", "", "Ireland", 53.35, -6.26, 0],
    ["Reykjavik", "", "Iceland", 64.15, -21.94, 0],
    ["Lisbon", "", "Portugal", 38.72, -9.14, 0],
    ["Madrid", "", "Spain", 40.42, -3.70, 60],
    ["Barcelona", "", "Spain", 41.39, 2.17, 60],
    ["Paris", "", "France", 48.86, 2.35, 60],
    ["Amsterdam", "", "Netherlands", 52.37, 4.90, 60],
    ["Brussels", "", "Belgium", 50.85, 4.35, 60],
    ["Berlin", "", "Germany", 52.52, 13.40, 60],
    ["Munich", "", "Germany", 48.14, 11.58, 60],
    ["Hamburg", "", "Germany", 53.55, 9.99, 60],
    ["Vienna", "", "Austria", 48.21, 16.37, 60],
    ["Zurich", "", "Switzerland", 47.38, 8.54, 60],
    ["Rome", "", "Italy", 41.90, 12.50, 60],
    ["Milan", "", "Italy", 45.46, 9.19, 60],
    ["Copenhagen", "", "Denmark", 55.68, 12.57, 60],
    ["Stockholm", "", "Sweden", 59.33, 18.07, 60],
    ["Oslo", "", "Norway", 59.91, 10.75, 60],
    ["Helsinki", "", "Finland", 60.17, 24.94, 120],
    ["Warsaw", "", "Poland", 52.23, 21.01, 60],
    ["Prague", "", "Czechia", 50.08, 14.42, 60],
    ["Budapest", "", "Hungary", 47.50, 19.04, 60],
    ["Athens", "", "Greece", 37.98, 23.73, 120],
    ["Istanbul", "", "Türkiye", 41.01, 28.98, 180],
    ["Kyiv", "", "Ukraine", 50.45, 30.52, 120],
    ["Moscow", "", "Russia", 55.76, 37.62, 180],

    /* ── the rest of the world ── */
    ["Jerusalem", "", "Israel", 31.77, 35.21, 120],
    ["Dubai", "", "United Arab Emirates", 25.20, 55.27, 240],
    ["Mumbai", "Maharashtra", "India", 19.08, 72.88, 330],
    ["Delhi", "", "India", 28.61, 77.21, 330, ["New Delhi"]],
    ["Bengaluru", "Karnataka", "India", 12.97, 77.59, 330, ["Bangalore"]],
    ["Kolkata", "West Bengal", "India", 22.57, 88.36, 330],
    ["Singapore", "", "Singapore", 1.35, 103.82, 480],
    ["Bangkok", "", "Thailand", 13.76, 100.50, 420],
    ["Hong Kong", "", "China", 22.32, 114.17, 480],
    ["Shanghai", "", "China", 31.23, 121.47, 480],
    ["Beijing", "", "China", 39.90, 116.40, 480],
    ["Taipei", "", "Taiwan", 25.03, 121.57, 480],
    ["Seoul", "", "South Korea", 37.57, 126.98, 540],
    ["Tokyo", "", "Japan", 35.68, 139.69, 540],
    ["Osaka", "", "Japan", 34.69, 135.50, 540],
    ["Sydney", "New South Wales", "Australia", -33.87, 151.21, 600],
    ["Melbourne", "Victoria", "Australia", -37.81, 144.96, 600],
    ["Brisbane", "Queensland", "Australia", -27.47, 153.03, 600],
    ["Perth", "Western Australia", "Australia", -31.95, 115.86, 480],
    ["Auckland", "", "New Zealand", -36.85, 174.76, 720],
    ["Wellington", "", "New Zealand", -41.29, 174.78, 720],
    ["Cairo", "", "Egypt", 30.04, 31.24, 120],
    ["Lagos", "", "Nigeria", 6.52, 3.37, 60],
    ["Nairobi", "", "Kenya", -1.29, 36.82, 180],
    ["Johannesburg", "", "South Africa", -26.20, 28.05, 120],
    ["Cape Town", "Western Cape", "South Africa", -33.92, 18.42, 120],
    ["Sao Paulo", "", "Brazil", -23.55, -46.63, -180],
    ["Rio de Janeiro", "", "Brazil", -22.91, -43.17, -180],
    ["Buenos Aires", "", "Argentina", -34.60, -58.38, -180],
    ["Santiago", "", "Chile", -33.45, -70.67, -240],
    ["Lima", "", "Peru", -12.05, -77.04, -300],
    ["Bogota", "", "Colombia", 4.71, -74.07, -300]
  ];

  /* United States state names and their postal codes, so a
     trailing "Oregon" and a trailing "OR" narrow a match
     the same way. The District stands here too. */
  var US_STATES = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
    "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
    "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI",
    "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
    "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME",
    "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN",
    "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE",
    "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
    "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH",
    "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI",
    "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX",
    "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
    "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY"
  };
  var STATE_BY_CODE = {};
  Object.keys(US_STATES).forEach(function (name) { STATE_BY_CODE[US_STATES[name]] = name; });

  /* Region codes beyond the states: the Canadian
     provinces this list carries, so "Vancouver BC"
     narrows the same way "Portland OR" does. */
  var REGION_BY_CODE = {
    "BC": "British Columbia", "AB": "Alberta", "MB": "Manitoba",
    "ON": "Ontario", "QC": "Quebec", "NS": "Nova Scotia"
  };
  Object.keys(STATE_BY_CODE).forEach(function (code) { REGION_BY_CODE[code] = STATE_BY_CODE[code]; });

  var COUNTRY_ALIASES = {
    "usa": "United States", "us": "United States", "u s a": "United States",
    "united states of america": "United States", "america": "United States",
    "uk": "United Kingdom", "u k": "United Kingdom", "great britain": "United Kingdom",
    "uae": "United Arab Emirates", "czech republic": "Czechia",
    "turkey": "Türkiye"
  };

  /* Plain-typing normalization: case folded, accents
     stripped, punctuation turned to spaces, "St." read as
     "Saint", runs of space collapsed. */
  function normalize(text) {
    var t = String(text == null ? "" : text);
    try { t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    t = t.toLowerCase().replace(/[.,'’]/g, " ").replace(/-/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/^st /, "saint ").replace(/ st /, " saint ");
    return t;
  }

  var ROWS = PLACES.map(function (r) {
    return {
      name: r[0],
      region: r[1] || "",
      country: r[2] || "",
      latitude: r[3],
      longitude: r[4],
      tzOffsetMinutes: r[5],
      keys: [r[0]].concat(Array.isArray(r[6]) ? r[6] : []).map(normalize)
    };
  });

  function publicPlace(row) {
    return {
      name: row.name,
      region: row.region || null,
      country: row.country || null,
      latitude: row.latitude,
      longitude: row.longitude,
      tzOffsetMinutes: row.tzOffsetMinutes
    };
  }

  /* The place read aloud: "Portland, Oregon" at home,
     "London, England, United Kingdom" away. The United
     States is the unmarked case and is not spoken. */
  function label(place) {
    if (!place) return "";
    var parts = [place.name];
    if (place.region) parts.push(place.region);
    if (place.country && place.country !== "United States") parts.push(place.country);
    return parts.join(", ");
  }

  function qualifierMatches(row, qualifier) {
    if (!qualifier) return true;
    var q = normalize(qualifier);
    if (!q) return true;
    if (row.region && normalize(row.region) === q) return true;
    if (row.country && normalize(row.country) === q) return true;
    if (COUNTRY_ALIASES[q] && row.country === COUNTRY_ALIASES[q]) return true;
    var stateName = REGION_BY_CODE[q.toUpperCase()];
    if (stateName && row.region === stateName) return true;
    if (q === "dc" && row.region === "District of Columbia") return true;
    return false;
  }

  /* resolve(text) →
       { status: "resolved", place }
       { status: "ambiguous", candidates: [place, ...] }
       { status: "unresolved" }
     The candidates of an ambiguous answer stand in list
     order, the house's own ground first. */
  function resolve(text) {
    var raw = String(text == null ? "" : text).trim();
    if (!raw) return { status: "unresolved" };
    var segments = raw.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var namePart = segments[0];
    var qualifier = segments.length > 1 ? segments.slice(1).join(", ") : null;
    /* A trailing state or country without a comma narrows
       too: "Portland Oregon", "Paris France". Only when
       the trailing words name a known region or country
       and what remains still names a listed place. */
    if (!qualifier) {
      var words = normalize(namePart).split(" ");
      for (var cut = 1; cut < words.length; cut++) {
        var tail = words.slice(cut).join(" ");
        var head = words.slice(0, cut).join(" ");
        var tailIsQualifier = REGION_BY_CODE[tail.toUpperCase()] ||
          Object.keys(US_STATES).some(function (s) { return normalize(s) === tail; }) ||
          COUNTRY_ALIASES[tail] ||
          ROWS.some(function (r) {
            return (r.country && normalize(r.country) === tail) ||
              (r.region && normalize(r.region) === tail);
          });
        if (tailIsQualifier && ROWS.some(function (r) { return r.keys.indexOf(head) >= 0; })) {
          namePart = head; qualifier = tail; break;
        }
      }
    }
    var key = normalize(namePart);
    var matches = ROWS.filter(function (r) { return r.keys.indexOf(key) >= 0; });
    if (!matches.length) return { status: "unresolved" };
    if (qualifier) {
      var narrowed = matches.filter(function (r) { return qualifierMatches(r, qualifier); });
      if (narrowed.length === 1) return { status: "resolved", place: publicPlace(narrowed[0]) };
      if (narrowed.length > 1) return { status: "ambiguous", candidates: narrowed.map(publicPlace) };
      return { status: "unresolved" };
    }
    if (matches.length === 1) return { status: "resolved", place: publicPlace(matches[0]) };
    return { status: "ambiguous", candidates: matches.map(publicPlace) };
  }

  /* The shape the sky layer consumes: coordinates and the
     standard offset, nothing else riding along. */
  function skyPlace(place) {
    if (!place) return null;
    var lat = Number(place.latitude), lon = Number(place.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    return {
      latitude: lat,
      longitude: lon,
      tzOffsetMinutes: Number.isInteger(place.tzOffsetMinutes) ? place.tzOffsetMinutes : 0
    };
  }

  var api = {
    resolve: resolve,
    label: label,
    skyPlace: skyPlace,
    normalize: normalize,
    size: ROWS.length
  };
  global.GenesisOracleGazetteer = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
