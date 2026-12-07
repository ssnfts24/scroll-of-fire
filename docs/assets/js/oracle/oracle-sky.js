/* ════════════════════════════════════════════════════════════
   GENESIS ORACLE — THE SKY (rewritten in staging, Dec 6, 2026)

   The true sky, for the greeting (tonight) and for the
   reading (the birth night), over the estate's existing
   astronomy. Aaron's addition, Dec 5, 2026, 23:11 PST:
   real positions only, computed, never invented; the sky
   layer in the reading is two movements, never blurred:
   first the sky as it truly stood, in plain description;
   then the reading of it inside the Codex frame, labelled
   as the reading. Astronomy is description, not fate. No
   rising-sign or house claims when no birth hour is known.
   A sky element that cannot be computed honestly for a
   given date is left out, never approximated into a claim.

   THE ENGINE CONTRACT (the one verification owed at the
   worktree step): this adapter reads the estate's sky
   engine through global.CodexSkyEngine, and expects two
   functions on it, named here so the wiring step has one
   place to map the estate's own names onto them:
     moonPhaseAt(date)        -> { phaseName, illumination } | null
     bodiesAt(date, place)    -> [ body, ... ] | null
   A body: { name, standing, visible, placeWords,
             brightness, reason }
     standing: "evening" | "morning" | "night" | "glare"
               | "faint"
     A body not visible because it stood in the Sun's
     glare, or below the eye's reach, is reported with
     standing "glare" or "faint" (or visible:false with
     reason "glare" / "faint"); glare and faint are kept
     separate, and neither is ever spoken as seen. A body
     simply below the horizon is not part of that night's
     sky and is not reported at all.
   Either function may also be handed in directly, per
   call, as opts.engine (the road the standalone proofs
   use, and the road the page glue may use). A function
   that is absent or answers null means its element is
   omitted. Nothing in this file computes a position of
   its own, and nothing fills a gap with a plausible sky.

   PLACE LAW: place words (high in the south, low in the
   west after sunset) are claims about a horizon. They are
   carried only when a place stands in the record. No
   place means no altitude claims: the bodies are named
   with their standing (evening, morning) and nothing more.
   A place reaches this file as coordinates: the asking
   resolves a name to ground through the gazetteer
   (oracle-gazetteer.js), and a name it cannot resolve
   arrives as no place at all, never as borrowed ground.

   Consumers already standing:
   - oracle-greeting.js calls tonightSky({ now, place,
     tzOffsetMinutes }) and reads { phaseName,
     illumination, body: { name, words } | null }.
   - oracle-deep.js reads birthSky's description and
     reading as two separate line lists.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  /* ── engine access ───────────────────────────────────────
     THE ONE MAPPING PLACE (verified on main's tree, Dec 6,
     2026): the estate's sky engine is CodexSkyEngine
     (docs/assets/js/astronomy/sky-engine.js). Its own names
     are moonPhase(date) -> { name, illumination (0..1) },
     planetPositions(date), planetsAltAz(date, lat, lon),
     sunForCivilDate, and starsAboveHorizon. resolveEngine
     wraps it, once, in the two-function contract this file
     consumes:
       moonPhaseAt(date)     -> { phaseName, illumination (%) }
       bodiesAt(date, place) -> [{ name, standing, visible,
                                   placeWords, brightness }]
     Standing is derived honestly: a body east of the Sun is
     an evening body, west of it a morning body; within 12
     degrees of the Sun it stands in glare; a telescope body
     or one past magnitude 5.5 stands below the eye's reach.
     Place words are computed ONLY when a place with
     coordinates stands ({ latitude, longitude,
     tzOffsetMinutes }), from the body's real altitude and
     azimuth at dusk or dawn; with a place, the brightest
     catalog star genuinely up joins the night list. A raw
     engine handed in per call (opts.engine) that already
     speaks the contract passes through untouched: the
     proofs' road. */

  var GLARE_DEGREES = 12;
  var FAINT_MAGNITUDE = 5.5;
  var COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

  function wrap180(deg) {
    var r = ((deg % 360) + 360) % 360;
    return r > 180 ? r - 360 : r;
  }

  function placeWordsFor(altitude, azimuth, suffix) {
    var compass = COMPASS[Math.round((((azimuth % 360) + 360) % 360) / 45) % 8];
    var height = altitude >= 40 ? "high in the " : altitude >= 15 ? "well up in the " : "low in the ";
    return height + compass + (suffix ? " " + suffix : "");
  }

  function civilPartsAt(date, tzOffsetMinutes) {
    var shifted = new Date(date.getTime() + (Number(tzOffsetMinutes) || 0) * 60000);
    return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1, day: shifted.getUTCDate() };
  }

  function adaptEngine(engine) {
    if (!engine) return null;
    if (typeof engine.moonPhaseAt === "function" && typeof engine.bodiesAt === "function") return engine;
    if (typeof engine.moonPhase !== "function" || typeof engine.planetPositions !== "function") return null;
    return {
      moonPhaseAt: function (date) {
        var p = engine.moonPhase(date);
        if (!p || typeof p.name !== "string") return null;
        return { phaseName: p.name, illumination: Math.round(Number(p.illumination) * 100) };
      },
      bodiesAt: function (date, place) {
        var sun = engine.sunPosition(date);
        var bodies = engine.planetPositions(date).map(function (p) {
          var elong = wrap180(p.eclipticLongitude - sun.eclipticLongitude);
          if (p.telescope || Number(p.magnitude) > FAINT_MAGNITUDE) {
            return { name: p.name, standing: "faint", visible: false, reason: "faint", brightness: Number(p.magnitude) };
          }
          if (Math.abs(elong) < GLARE_DEGREES) {
            return { name: p.name, standing: "glare", visible: false, reason: "glare", brightness: Number(p.magnitude) };
          }
          return {
            name: p.name,
            standing: elong > 0 ? "evening" : "morning",
            visible: true,
            placeWords: null,
            brightness: Number(p.magnitude),
            _elong: elong
          };
        });
        if (place && Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude))
            && typeof engine.planetsAltAz === "function" && typeof engine.sunForCivilDate === "function") {
          var lat = Number(place.latitude), lon = Number(place.longitude);
          var tz = Number(place.tzOffsetMinutes) || 0;
          var civil = civilPartsAt(date, tz);
          var sunDay = engine.sunForCivilDate(civil, lat, lon, tz);
          var refined = [];
          var byName = {};
          var eveningAt = sunDay && sunDay.sunset ? new Date(sunDay.sunset.getTime() + 45 * 60000) : date;
          var morningAt = sunDay && sunDay.sunrise ? new Date(sunDay.sunrise.getTime() - 45 * 60000) : date;
          [engine.planetsAltAz(eveningAt, lat, lon), engine.planetsAltAz(morningAt, lat, lon)].forEach(function (list, idx) {
            list.forEach(function (p) {
              if (!byName[p.name]) byName[p.name] = {};
              byName[p.name][idx === 0 ? "evening" : "morning"] = p;
            });
          });
          bodies.forEach(function (b) {
            if (!b.visible) { refined.push(b); return; }
            var seen = byName[b.name] || {};
            if (seen.evening && seen.evening.altitude > 0) {
              b.standing = "evening";
              b.placeWords = placeWordsFor(seen.evening.altitude, seen.evening.azimuth, "after sunset");
              refined.push(b);
            } else if (seen.morning && seen.morning.altitude > 0) {
              b.standing = "morning";
              b.placeWords = placeWordsFor(seen.morning.altitude, seen.morning.azimuth, "before dawn");
              refined.push(b);
            }
            /* Below the horizon at both windows at this place:
               not this night's sky here, and not reported. */
          });
          bodies = refined;
          if (typeof engine.starsAboveHorizon === "function") {
            var stars = engine.starsAboveHorizon(date, lat, lon, { minAltitude: 10 });
            if (stars && stars.available && stars.stars && stars.stars.length) {
              var top = stars.stars[0];
              if (Number(top.magnitude) <= 1.6) {
                bodies.push({
                  name: top.name, standing: "night", visible: true,
                  placeWords: placeWordsFor(top.altitude, top.azimuth, ""),
                  brightness: Number(top.magnitude)
                });
              }
            }
          }
        }
        bodies.forEach(function (b) { delete b._elong; });
        return bodies;
      }
    };
  }

  function resolveEngine(opts) {
    if (opts && opts.engine) return adaptEngine(opts.engine);
    return adaptEngine(global.CodexSkyEngine || null);
  }

  function moonPhaseAt(engine, date) {
    if (!engine || typeof engine.moonPhaseAt !== "function" || !date) return null;
    try {
      var m = engine.moonPhaseAt(date);
      if (!m || typeof m.phaseName !== "string" || !m.phaseName) return null;
      var illum = Number(m.illumination);
      if (!Number.isFinite(illum)) return null;
      return { phaseName: m.phaseName, illumination: Math.round(illum) };
    } catch (e) { return null; }
  }

  /* Normalize one raw body into this file's shape, or null
     when it is not part of the night's sky at all. */
  function normalizeBody(raw) {
    if (!raw || typeof raw.name !== "string" || !raw.name) return null;
    var standing = typeof raw.standing === "string" ? raw.standing : null;
    var visible = raw.visible !== false;
    if (!visible) {
      var reason = typeof raw.reason === "string" ? raw.reason : "";
      if (standing === "glare" || /glare/i.test(reason)) standing = "glare";
      else if (standing === "faint" || /faint/i.test(reason)) standing = "faint";
      else return null; // below the horizon: not this night's sky
    }
    if (standing !== "evening" && standing !== "morning" && standing !== "night" &&
        standing !== "glare" && standing !== "faint") {
      standing = visible ? "night" : null;
      if (!standing) return null;
    }
    var brightness = Number(raw.brightness);
    return {
      name: raw.name,
      standing: standing,
      visible: standing !== "glare" && standing !== "faint",
      placeWords: typeof raw.placeWords === "string" && raw.placeWords ? raw.placeWords : null,
      brightness: Number.isFinite(brightness) ? brightness : null
    };
  }

  function bodiesAt(engine, date, place) {
    if (!engine || typeof engine.bodiesAt !== "function" || !date) return [];
    try {
      var list = engine.bodiesAt(date, place || null);
      if (!Array.isArray(list)) return [];
      return list.map(normalizeBody).filter(Boolean);
    } catch (e) { return []; }
  }

  function byBrightness(a, b) {
    if (a.brightness == null && b.brightness == null) return 0;
    if (a.brightness == null) return 1;
    if (b.brightness == null) return -1;
    return a.brightness - b.brightness;
  }

  /* The Pattern place of a civil date, from the one
     calendar authority, the same call the greeting makes. */
  function patternPlace(calendar, year, month, day) {
    var cal = calendar || global.PatternCalendar;
    if (!cal || typeof cal.positionForCivilDate !== "function") return null;
    try {
      var pos = cal.positionForCivilDate(year, month, day);
      if (!pos) return null;
      if (pos.isDayOutOfTime) return { dayOutOfTime: true, moon: null, moonName: null };
      if (pos.moon == null) return null;
      return { dayOutOfTime: false, moon: pos.moon, moonName: pos.moonName || null };
    } catch (e) { return null; }
  }

  function moonEntry(moonNum) {
    var moons = global.SOF_MOONS || [];
    return (moonNum && moons[moonNum - 1]) || null;
  }

  function joinNames(list) {
    var names = list.map(function (b) { return b.name; });
    if (names.length <= 1) return names.join("");
    if (names.length === 2) return names[0] + " and " + names[1];
    return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1];
  }

  function bodyPhrase(body, withPlace) {
    if (withPlace && body.placeWords) return body.name + " (" + body.placeWords + ")";
    return body.name;
  }

  function joinBodies(list, withPlace) {
    var parts = list.map(function (b) { return bodyPhrase(b, withPlace); });
    if (parts.length <= 1) return parts.join("");
    if (parts.length === 2) return parts[0] + " and " + parts[1];
    return parts.slice(0, -1).join(", ") + ", and " + parts[parts.length - 1];
  }

  /* A phase name in sentence position: the whole name
     lowered, the same form the greeting adapter uses. */
  function sentencePhase(text) {
    return text ? String(text).toLowerCase() : text;
  }

  /* ── the birth sky ───────────────────────────────────────
     birthSky({ year, month, day } | { dateISO },
              { place, hourKnown, engine, calendar })
     Returns the sky as it truly stood on the birth night:
       { dateISO, moon, evening, morning, night, glare,
         faint, description, reading,
         labelDescription, labelReading }
     moon: { phaseName, illumination, patternMoon,
             moonName, dayOutOfTime } | null
     Every list holds normalized bodies. description and
     reading are separate line lists, in that order, and
     are never merged by this file. */
  function birthSky(input, opts) {
    input = input || {};
    opts = opts || {};
    var year = input.year, month = input.month, day = input.day;
    if (input.dateISO) {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(input.dateISO));
      if (m) { year = Number(m[1]); month = Number(m[2]); day = Number(m[3]); }
    }
    var out = {
      dateISO: (year && month && day)
        ? year + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0")
        : null,
      moon: null, evening: [], morning: [], night: [], glare: [], faint: [],
      description: [], reading: [],
      labelDescription: "What follows is the sky as it truly stood on that night, described first, in plain words.",
      labelReading: "And this is the reading of that sky, in the Codex's frame. The sky is description, not fate."
    };
    if (!year || !month || !day) return out;
    var date = new Date(year, month - 1, day, 21, 0, 0); // the night of the birth day, local reading
    var engine = resolveEngine(opts);
    var place = opts.place || null;
    /* A place counts only when it carries coordinates: a
       name without ground earns no horizon claims, and the
       description below says the gap in words. */
    var withPlace = !!(place && Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)));

    var phase = moonPhaseAt(engine, date);
    var placeInYear = patternPlace(opts.calendar, year, month, day);
    if (phase || placeInYear) {
      out.moon = {
        phaseName: phase ? phase.phaseName : null,
        illumination: phase ? phase.illumination : null,
        patternMoon: placeInYear && !placeInYear.dayOutOfTime ? placeInYear.moon : null,
        moonName: placeInYear && !placeInYear.dayOutOfTime ? placeInYear.moonName : null,
        dayOutOfTime: !!(placeInYear && placeInYear.dayOutOfTime)
      };
    }

    var bodies = bodiesAt(engine, date, place);
    bodies.forEach(function (b) {
      if (b.standing === "evening") out.evening.push(b);
      else if (b.standing === "morning") out.morning.push(b);
      else if (b.standing === "night") out.night.push(b);
      else if (b.standing === "glare") out.glare.push(b);
      else if (b.standing === "faint") out.faint.push(b);
    });
    out.evening.sort(byBrightness);
    out.morning.sort(byBrightness);
    out.night.sort(byBrightness);

    /* First movement: the sky as it truly stood. */
    if (out.moon && out.moon.phaseName) {
      var moonLine = "The Moon that night was " + sentencePhase(out.moon.phaseName) + ", " + out.moon.illumination + "% lit";
      if (out.moon.patternMoon) moonLine += ", standing in Moon " + out.moon.patternMoon + (out.moon.moonName ? ", the " + out.moon.moonName : "");
      else if (out.moon.dayOutOfTime) moonLine += ". The birth day itself fell on the Day Out of Time, outside the thirteen Moons";
      out.description.push(moonLine + ".");
    } else if (out.moon && out.moon.dayOutOfTime) {
      out.description.push("The birth day fell on the Day Out of Time, outside the thirteen Moons.");
    }
    if (out.evening.length) {
      out.description.push("In the evening sky stood " + joinBodies(out.evening, withPlace) + ".");
    }
    if (out.night.length) {
      out.description.push("Up through the night stood " + joinBodies(out.night, withPlace) + ".");
    }
    if (out.morning.length) {
      out.description.push("In the morning sky, before the dawn, stood " + joinBodies(out.morning, withPlace) + ".");
    }
    out.glare.forEach(function (b) {
      out.description.push(b.name + " stood in the Sun's glare that day and could not be seen.");
    });
    out.faint.forEach(function (b) {
      out.description.push(b.name + " stood below the eye's reach that night, present in the reckoning and not claimed as seen.");
    });
    if (!withPlace && (out.evening.length || out.morning.length || out.night.length)) {
      out.description.push("No birthplace stands in the record, so this sky is told without a horizon: which bodies stood in the evening and which in the morning, and nothing higher or lower claimed for any of them.");
    }

    /* Second movement: the reading of it, labelled. */
    var entry = out.moon && out.moon.patternMoon ? moonEntry(out.moon.patternMoon) : null;
    if (entry && (entry.essence || entry.practice)) {
      var teach = "In the Codex's teaching, the country of that Moon";
      if (entry.essence) teach += " carries " + entry.essence;
      if (entry.practice) teach += ", and its practice is this: " + entry.practice;
      out.reading.push(teach + ". The birth Moon's own layer reads the teaching in full; here it is named so the sky and the teaching are not confused for one another.");
    }
    var seenCount = out.evening.length + out.morning.length + out.night.length;
    if (seenCount) {
      var company = [];
      if (out.evening.length) company.push(joinNames(out.evening) + (out.evening.length === 1 ? " in the evening" : " in the evening"));
      if (out.morning.length) company.push(joinNames(out.morning) + " in the morning");
      if (out.night.length) company.push(joinNames(out.night) + " through the night");
      out.reading.push("The reading notes the company the night kept: " + company.join("; ") + ". They are named as company, not as cause. Nothing in this sky is charged with the life; it is the sky the life began under, and the Codex reads it as setting, the way a room is read, not as orders given to the one born in it.");
    }
    if (opts.hourKnown === false) {
      out.reading.push("The birth hour stands unknown, so no rising sign and no house is claimed from this sky. What was used is the day and the night of it; what was not used is said plainly, here, so nothing in the reading leans on an hour nobody gave.");
    }
    return out;
  }

  /* ── tonight's sky, for the greeting ─────────────────────
     tonightSky({ now, place, tzOffsetMinutes, engine,
                  calendar })
     Returns { phaseName, illumination, body, patternMoon,
               moonName } | null
     body: { name, words } | null, the brightest body
     genuinely up in the evening or night sky, and only
     when a place stands to read the horizon from. Null
     overall when the Moon herself cannot be read: the
     greeting then simply carries no sky line. */
  function tonightSky(opts) {
    opts = opts || {};
    var now = opts.now || new Date();
    var engine = resolveEngine(opts);
    var phase = moonPhaseAt(engine, now);
    if (!phase) return null;
    var place = opts.place || null;
    var out = {
      phaseName: phase.phaseName,
      illumination: phase.illumination,
      body: null,
      patternMoon: null,
      moonName: null
    };
    var placeInYear = patternPlace(opts.calendar, now.getFullYear(), now.getMonth() + 1, now.getDate());
    if (placeInYear && !placeInYear.dayOutOfTime) {
      out.patternMoon = placeInYear.moon;
      out.moonName = placeInYear.moonName;
    }
    if (place && Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude))) {
      var bodies = bodiesAt(engine, now, place)
        .filter(function (b) { return b.visible && (b.standing === "evening" || b.standing === "night"); })
        .sort(byBrightness);
      if (bodies.length) {
        var top = bodies[0];
        out.body = { name: top.name, words: top.placeWords || "bright in the night sky" };
      }
    }
    return out;
  }

  var api = { birthSky: birthSky, tonightSky: tonightSky };
  global.GenesisOracleSky = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
