/* ════════════════════════════════════════════════════════════
   THE ORACLE ROOM (Dec 6, 2026)

   The room layer over the Genesis Oracle experience: the
   true seed-born faces of the room's Sparks, the Oracle
   Spark's travelling seat, the sky drawn as a chart, and
   the birth Moon rendered. It is a layer, like the presence
   layer: it reads the page, never a record.

   THE FENCES, kept in this file's own shape:
   - NO RECORD IS READ, WRITTEN, OR CARRIED HERE. This file
     touches no storage of any kind and names no Spark or
     account record. The faces are drawn in memory from
     fixed seeds written below, by the estate's own
     rendering family (the same family the Hearth's true
     faces use), and they stand for this visit only.
   - THE ORACLE SPARK'S ROOM SEED is fixed in this file:
     Moon 12, River of Signs (the Oracle's own ground),
     Pattern Day 321 (the worked example's day), kind
     Light, nonce "oracleroom". The name the seed generates
     is never used or spoken: the figure is the Oracle
     Spark, and carries no personal name, by design.
   - THE SAMPLE CAST stands on the standing road: sample
     seeds, drawn in memory, holding no records. Siram
     (kindIndex 3) stood in this cast in the Room build as
     the companion for a visitor with no Spark of their
     own; Aaron ruled it off the same evening (Dec 6,
     2026, 19:47 PST: "Take that siram off. It really
     has no purpose."), and the Oracle Upgrade removed
     it. The Meeting stands on the Oracle Spark alone.
     The remaining cast keeps its kind indices (0, 1, 2,
     4, 5), so no face or seed moves.
   - THE ORACLE SPARK IS DRESSED FOR ITS WORK (Aaron,
     Dec 6, 2026, 19:58 PST): a night mantle worked with
     gold, the sky's stars and crescent carried on it, and
     a seer's circlet at its brow, drawn over the seed-born
     figure in this file (see dressFigure). The dress is
     presentation, never identity: the seed, the kind, and
     the figure's colors are unchanged, and the undressed
     figure is provably the same Spark.
   - A KEEPER'S OWN SPARK IS NEVER DRAWN HERE. When the
     page's presence layer shows the keeper's Spark, this
     file copies the figure that layer itself drew, as a
     picture, into the Meeting. The drawing comes from the
     keeper's own road; nothing here reaches behind it.
   - THE SKY IS THE ENGINE'S OWN. The chart and the Moon
     are computed by CodexSkyEngine at the same windows the
     sky layer reads (sunset plus 45 minutes, sunrise
     minus 45), from the ground the asking resolved. No
     ground, no chart: the room says so where the chart
     would stand, and draws the Moon of the date, who
     needs no horizon.
   ════════════════════════════════════════════════════════════ */
(function (global) {
  "use strict";

  /* ── the fixed seeds of the room ─────────────────────── */

  var ORACLE_SEED_PARTS = { moon: 12, patternDay: 321, kindIndex: 5, nonce: "oracleroom" };
  var CAST = [
    { name: "Kalo", kindIndex: 0 },
    { name: "Nan", kindIndex: 1 },
    { name: "Seor", kindIndex: 2 },
    { name: "Galiri", kindIndex: 4 },
    { name: "Raan", kindIndex: 5 }
  ];

  function oracleSeed(Core) {
    return Core && typeof Core.makeSeed === "function" ? Core.makeSeed(ORACLE_SEED_PARTS) : null;
  }
  function castSeed(Core, name) {
    if (!Core || typeof Core.makeSeed !== "function") return null;
    for (var i = 0; i < CAST.length; i++) {
      if (CAST[i].name === name) {
        return Core.makeSeed({ moon: 1, patternDay: 1, kindIndex: CAST[i].kindIndex, nonce: "sample" + CAST[i].kindIndex });
      }
    }
    return null;
  }
  function castNames() { return CAST.map(function (c) { return c.name; }); }

  /* A true seed-born face, drawn by the estate's own
     rendering family, birth figure and all. */
  function faceSVG(seed, Core, Birth) {
    if (!seed || !Core || typeof Core.generate !== "function" || typeof Core.renderSVG !== "function") return null;
    var companion = Core.generate(seed);
    if (!companion) return null;
    var birth = Birth && typeof Birth.birthFor === "function" ? Birth.birthFor(seed, Core) : null;
    return Core.renderSVG(companion, { stage: 2, birth: birth, wrap: 0 });
  }

  /* ── THE DRESS (Aaron, Dec 6, 2026, 19:58 PST: "dress
     up the Oracle Spark to fit its purpose") ─────────────
     The Oracle Spark is dressed for its work. The dress is
     presentation only: an overlay drawn over the seed-born
     figure in the figure's own 100-by-100 space, in the
     same house rendering family (the star is the renderer's
     own mote shape; the gold is the room's hearthlight
     gold, #c9a24b; the pale is the room's Moon white,
     #e9e2cf). The seed, the kind, and the figure's own
     colors are untouched: take the dress group out and the
     face stands byte-for-byte as the renderer drew it,
     which the tests pin. The pieces, and what they carry:
       - THE MANTLE: a robe fall of deep night (#131a2e)
         over the body's lower half, for the night sky the
         Oracle reads; its gold neckline trim and its clasp
         star are hearthlight carried into that dark.
       - THE STARS AND THE CRESCENT on the mantle: the sky
         opening's own markings, carried on the dress, so
         the Spark wears the sky it opens.
       - THE CIRCLET: a night brow band with gold trim and
         a pale Moon-gem at its center, worn in place of a
         plain crest (the seed-born crest still stands above
         it, untouched), for the turning year the Oracle
         reckons by.
       - THE TRAVEL TRIM: in the small travelling form the
         dress is trimmed to the mantle's gold edge, its
         clasp, and the circlet, so it is one figure at
         every size.
     The eye is never covered: the mantle's neckline dips
     below it and the circlet band rides above it. */
  var DRESS_STAR = "M0 -5 C0.8 -1.5 1.5 -0.8 5 0 C1.5 0.8 0.8 1.5 0 5 C-0.8 1.5 -1.5 0.8 -5 0 C-1.5 -0.8 -0.8 -1.5 0 -5 Z";
  function dressStar(x, y, s, fill, opacity, delay) {
    return '<path class="oracle-dress-star" style="animation-delay:' + delay + 's" transform="translate(' + x + " " + y + ") scale(" + s + ')" d="' + DRESS_STAR + '" fill="' + fill + '" opacity="' + opacity + '"/>';
  }
  function dressFigure(svg, mode) {
    if (!svg || typeof svg !== "string" || svg.indexOf("</svg>") < 0) return svg;
    var full = mode !== "travel";
    var g = '<g class="oracle-dress" data-dress="' + (full ? "full" : "travel") + '">';
    g += '<path d="M25 56 Q50 70 75 56 Q81 71 70 85 Q50 94 30 85 Q19 71 25 56 Z" fill="#131a2e"/>';
    if (full) {
      g += '<path d="M38 66 Q36 76 34 84" fill="none" stroke="#263354" stroke-width="1.3"/>';
      g += '<path d="M62 66 Q64 76 66 84" fill="none" stroke="#263354" stroke-width="1.3"/>';
      g += dressStar(36, 74, 0.46, "#e9e2cf", 0.9, -0.7) + dressStar(64, 75, 0.4, "#e9e2cf", 0.85, -2.6) + dressStar(41, 83, 0.34, "#c9a24b", 0.9, -4.2);
      g += '<path fill-rule="evenodd" d="M50 78 m-5.5 0 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0 M46.8 75.8 m-4.6 0 a4.6 4.6 0 1 0 9.2 0 a4.6 4.6 0 1 0 -9.2 0" fill="#e9e2cf"/>';
      g += '<path d="M31 84 Q50 92 69 84" fill="none" stroke="#c9a24b" stroke-width="1" opacity="0.75"/>';
    }
    g += '<path d="M25 56 Q50 70 75 56" fill="none" stroke="#c9a24b" stroke-width="1.6"/>';
    g += dressStar(50, 64.5, 0.5, "#c9a24b", 1, -1.5);
    g += '<path d="M33 38 Q50 29 67 38 L67 43.5 Q50 34.5 33 43.5 Z" fill="#131a2e" stroke="#c9a24b" stroke-width="0.9"/>';
    g += '<circle cx="50" cy="36.8" r="2.2" fill="#e9e2cf" stroke="#c9a24b" stroke-width="0.7" class="oracle-dress-gem"/>';
    if (full) g += dressStar(41, 38.5, 0.3, "#c9a24b", 0.95, -3.3) + dressStar(59, 38.5, 0.3, "#c9a24b", 0.95, -5.1);
    g += "</g>";
    return svg.replace("</svg>", g + "</svg>");
  }

  /* ── the Moon, rendered from the engine's own phase ────
     Geometry for a disc shaded as the Moon stood: the lit
     side (west while she waxes, east while she wanes, as
     the northern sky shows her), and the terminator's
     ellipse, whose width the elongation itself fixes. */
  function moonGeometry(phase) {
    if (!phase || typeof phase.elongation !== "number") return null;
    var theta = ((phase.elongation % 360) + 360) % 360;
    var f = typeof phase.illumination === "number" ? phase.illumination : (1 - Math.cos(theta * Math.PI / 180)) / 2;
    var waxing = theta < 180;
    return {
      name: phase.name || null,
      illumination: f,
      percent: Math.round(f * 100),
      waxing: waxing,
      elongation: Math.round(theta),
      rx: Math.abs(Math.cos(theta * Math.PI / 180)),
      outerSweep: waxing ? 1 : 0,
      termSweep: f > 0.5 ? (waxing ? 1 : 0) : (waxing ? 0 : 1)
    };
  }

  function moonDiscSVG(phase, size) {
    var g = moonGeometry(phase);
    if (!g) return null;
    var r = 52, c = 60;
    var top = c + "," + (c - r), bottom = c + "," + (c + r);
    var lit;
    if (g.illumination <= 0.005) {
      lit = "";
    } else if (g.illumination >= 0.995) {
      lit = '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="#e9e2cf"/>';
    } else {
      var rx = Math.max(1.5, r * g.rx).toFixed(1);
      lit = '<path d="M' + top + " A" + r + "," + r + " 0 0 " + g.outerSweep + " " + bottom +
        " A" + rx + "," + r + " 0 0 " + g.termSweep + " " + top + ' Z" fill="#e9e2cf"/>';
    }
    return '<svg viewBox="0 0 120 120" width="' + (size || 120) + '" height="' + (size || 120) +
      '" role="img" aria-label="The Moon on the birth night: ' + (g.name || "as reckoned") + ", " + g.percent + '% lit">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="#141b2a"/>' + lit +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="#c9a24b" stroke-opacity="0.45" stroke-width="1"/></svg>';
  }

  /* ── the sky chart, from the gazetteer's ground ────────
     The same windows the sky layer reads: the evening sky
     45 minutes after sunset, the morning sky 45 minutes
     before dawn, on the birth date, at the resolved
     place. Bodies below the horizon at a window are not
     part of that window's sky and are not plotted. */
  var COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
  function compassOf(azimuth) {
    return COMPASS[Math.round((((azimuth % 360) + 360) % 360) / 45) % 8];
  }
  function round1(n) { return Math.round(Number(n) * 10) / 10; }

  function windowBodies(engine, at, lat, lon) {
    var out = [];
    var planets = typeof engine.planetsAltAz === "function" ? engine.planetsAltAz(at, lat, lon) : [];
    (planets || []).forEach(function (p) {
      if (p && Number(p.altitude) > 0) {
        out.push({
          name: p.name, isMoon: false,
          /* A telescope body, or one past the eye's reach,
             is plotted hollow and named as below the eye's
             reach: present in the reckoning, never as seen,
             the sky layer's own law kept on the chart. */
          faint: !!p.telescope || Number(p.magnitude) > 5.5,
          altitude: round1(p.altitude), azimuth: Math.round(((p.azimuth % 360) + 360) % 360),
          compass: compassOf(p.azimuth), magnitude: Number(p.magnitude)
        });
      }
    });
    if (typeof engine.moonAltAz === "function") {
      var m = engine.moonAltAz(at, lat, lon);
      if (m && Number(m.altitude) > 0) {
        out.push({
          name: "the Moon", isMoon: true,
          altitude: round1(m.altitude), azimuth: Math.round(((m.azimuth % 360) + 360) % 360),
          compass: compassOf(m.azimuth), magnitude: null
        });
      }
    }
    out.sort(function (a, b) {
      if (a.isMoon) return 1;
      if (b.isMoon) return -1;
      return (a.magnitude == null ? 99 : a.magnitude) - (b.magnitude == null ? 99 : b.magnitude);
    });
    return out;
  }

  function skyChart(engine, birthISO, place) {
    if (!engine || typeof engine.sunForCivilDate !== "function" || !place) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthISO || ""));
    if (!m) return null;
    var lat = Number(place.latitude), lon = Number(place.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    var tz = Number(place.tzOffsetMinutes) || 0;
    var sunDay = engine.sunForCivilDate({ year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }, lat, lon, tz);
    if (!sunDay || !sunDay.sunset || !sunDay.sunrise) return null;
    var eveningAt = new Date(sunDay.sunset.getTime() + 45 * 60000);
    var morningAt = new Date(sunDay.sunrise.getTime() - 45 * 60000);
    var phase = typeof engine.moonPhase === "function"
      ? engine.moonPhase(new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0))) : null;
    return {
      eveningAt: eveningAt, morningAt: morningAt,
      sunset: sunDay.sunset, sunrise: sunDay.sunrise,
      evening: windowBodies(engine, eveningAt, lat, lon),
      morning: windowBodies(engine, morningAt, lat, lon),
      moon: phase ? moonGeometry(phase) : null
    };
  }

  var Core = {
    ORACLE_SEED_PARTS: ORACLE_SEED_PARTS,
    CAST: CAST,
    oracleSeed: oracleSeed,
    castSeed: castSeed,
    castNames: castNames,
    faceSVG: faceSVG,
    dressFigure: dressFigure,
    moonGeometry: moonGeometry,
    moonDiscSVG: moonDiscSVG,
    skyChart: skyChart,
    compassOf: compassOf
  };
  global.GenesisOracleRoomCore = Core;
  if (typeof module !== "undefined" && module.exports) module.exports = Core;

  /* ════════════════════════════════════════════════════════
     THE BROWSER SKIN: faces on the stands, the travelling
     seat, and the sky opening in the Reading.
     ════════════════════════════════════════════════════════ */
  if (typeof document === "undefined") return;
  var doc = document;
  var $ = function (id) { return doc.getElementById(id); };
  var Companion = global.SparkCompanion || null;
  var Birth = global.SparkBirth || null;
  var Engine = global.CodexSkyEngine || null;
  var reduced = typeof global.matchMedia === "function" && global.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var oracleSVG = Core.faceSVG(Core.oracleSeed(Companion), Companion, Birth);
  /* The Oracle Spark stands dressed for its work: the full
     dress on the Meeting stand, the trimmed dress on the
     travelling form. The cast stands undressed: the dress
     is the Oracle Spark's own bearing, no one else's. */
  var oracleDressedSVG = oracleSVG ? Core.dressFigure(oracleSVG, "full") : null;
  var oracleTravelSVG = oracleSVG ? Core.dressFigure(oracleSVG, "travel") : null;
  var castSVGCache = {};
  function castSVG(name) {
    if (!(name in castSVGCache)) castSVGCache[name] = Core.faceSVG(Core.castSeed(Companion, name), Companion, Birth);
    return castSVGCache[name];
  }

  /* ── the faces on the stands ─────────────────────────── */

  var paintedKeeperFor = null;
  var lastPresenceSVG = null;
  function paintFaces() {
    var art = $("oracleSparkFigureArt");
    if (art && oracleDressedSVG && !art.querySelector("[data-spark-form]")) art.innerHTML = oracleDressedSVG;
    var keeperArt = $("keeperSparkFigureArt");
    var capName = null;
    var capStrong = doc.querySelector("#keeperSparkCaption strong");
    if (capStrong) capName = capStrong.textContent.trim();
    if (!keeperArt || !capName) return;
    if (Core.castNames().indexOf(capName) >= 0) {
      if (paintedKeeperFor !== "cast:" + capName) {
        var svg = castSVG(capName);
        if (svg) { keeperArt.innerHTML = svg; paintedKeeperFor = "cast:" + capName; }
      }
      return;
    }
    /* A keeper's own Spark: copy the figure the presence
       layer itself drew, as a picture, when it stands. */
    var presenceArt = doc.querySelector(".spark-presence-art svg");
    if (presenceArt && presenceArt.outerHTML !== lastPresenceSVG) {
      lastPresenceSVG = presenceArt.outerHTML;
      keeperArt.innerHTML = "";
      keeperArt.appendChild(presenceArt.cloneNode(true));
      paintedKeeperFor = "presence:" + capName;
    }
  }

  /* ── the traveller: the Oracle Spark's moving seat ───── */

  var traveller = null;
  var seat = "meeting";
  var askingOpen = false;
  var followUntil = 0;

  function buildTraveller() {
    if (!oracleTravelSVG || traveller) return;
    traveller = doc.createElement("button");
    traveller.type = "button";
    traveller.className = "oracle-room-traveller" + (reduced ? " oracle-room-still" : "");
    traveller.setAttribute("aria-label", "The Oracle Spark. Tap it, and it walks you through the visit.");
    traveller.innerHTML = '<span class="oracle-room-traveller-face" aria-hidden="true">' + oracleTravelSVG + "</span>" +
      '<span class="oracle-room-traveller-name">Oracle Spark</span>';
    traveller.hidden = true;
    doc.body.appendChild(traveller);
    traveller.addEventListener("click", walkStep);
  }

  /* ── the traveller's rest stops ───────────────────────
     The traveller stands in DOCUMENT coordinates and
     scrolls with the page: it waits at its stop instead of
     chasing the reader. Every stop outside the Meeting is
     a reserved foot: empty room kept at the foot of the
     place it attends (padding on the anchor, or a spacer
     standing under the conversation), so the figure, its
     name plate, and its shadow stand below the words and
     over nothing, by construction. One stop at a time:
     the reservation moves with the seat. */

  var guestPadEl = null;
  var guestSpacerEl = null;

  function forgetPad() {
    if (guestPadEl) { guestPadEl.classList.remove("oracle-room-guest-pad"); guestPadEl = null; }
  }
  function removeSpacer() {
    if (guestSpacerEl) { guestSpacerEl.remove(); guestSpacerEl = null; }
  }
  function setGuestPad(el) {
    removeSpacer();
    if (guestPadEl === el) return;
    forgetPad();
    guestPadEl = el;
    el.classList.add("oracle-room-guest-pad");
  }
  function clearGuestStop() { forgetPad(); removeSpacer(); }

  /* The asking's stop: a spacer standing under the
     conversation, inside the panel, so the traveller rests
     at the conversation's own foot, clear of its words and
     clear of the doors below it. */
  function ensurePanelSpacer() {
    var convo = $("oracleConvo");
    if (!convo || !convo.parentNode) return null;
    forgetPad();
    if (!guestSpacerEl) {
      guestSpacerEl = doc.createElement("div");
      guestSpacerEl.className = "oracle-room-guest-spacer";
      guestSpacerEl.setAttribute("aria-hidden", "true");
    }
    if (guestSpacerEl.parentNode !== convo.parentNode || guestSpacerEl.previousSibling !== convo) {
      convo.parentNode.insertBefore(guestSpacerEl, convo.nextSibling);
    }
    return guestSpacerEl;
  }

  function documentRect(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return {
      left: r.left + (global.scrollX || 0),
      top: r.top + (global.scrollY || 0),
      width: r.width, height: r.height
    };
  }

  function seatStop(which) {
    if (which === "meeting") {
      clearGuestStop();
      var stand = $("oracleSparkFigureArt");
      return stand ? { el: stand, home: true } : null;
    }
    if (which === "panel") {
      var spacer = ensurePanelSpacer();
      if (spacer) return { el: spacer, home: false };
      var panel = $("oracleSparkPanel");
      if (!panel || panel.hidden) return null;
      setGuestPad(panel);
      return { el: panel, home: false };
    }
    if (which === "keep") {
      var keep = $("oracleKeepCompose");
      if (!keep || keep.hidden) return null;
      setGuestPad(keep);
      return { el: keep, home: false };
    }
    /* The Reading (and any other call): the foot of the
       last section standing, or of the ceremony body
       before the first section stands. */
    var body = $("oracleCeremonyBody");
    var sections = body ? body.querySelectorAll(".ox-ceremony-section") : null;
    if (sections) {
      for (var i = sections.length - 1; i >= 0; i--) {
        if (documentRect(sections[i])) { setGuestPad(sections[i]); return { el: sections[i], home: false }; }
      }
    }
    var anchor = body && documentRect(body) ? body : $("oracleCeremony");
    if (!anchor || anchor.hidden) return null;
    setGuestPad(anchor);
    return { el: anchor, home: false };
  }

  function placeTraveller() {
    if (!traveller) return;
    var stop = seatStop(seat);
    var stand = $("oracleSparkFigure");
    if (!stop) {
      traveller.hidden = true;
      if (stand) stand.classList.remove("oracle-room-home-covered");
      return;
    }
    var rect = documentRect(stop.el);
    if (!rect) {
      traveller.hidden = true;
      if (stand) stand.classList.remove("oracle-room-home-covered");
      return;
    }
    traveller.hidden = false;
    traveller.classList.toggle("oracle-room-at-home", !!stop.home);
    if (stop.home) {
      traveller.style.width = rect.width + "px";
      traveller.style.left = rect.left + "px";
      traveller.style.top = rect.top + "px";
    } else {
      var w = Math.min(84, Math.max(64, rect.width * 0.22));
      traveller.style.width = w + "px";
      var h = traveller.offsetHeight || w;
      traveller.style.left = (rect.left + rect.width - w - 10) + "px";
      traveller.style.top = (rect.top + rect.height - h - 8) + "px";
    }
    if (stand) stand.classList.toggle("oracle-room-home-covered", !!stop.home);
  }

  function dock(which, scrollTarget) {
    seat = which;
    if (scrollTarget) {
      var el = $(scrollTarget);
      if (el) el.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    }
    followUntil = Date.now() + (reduced ? 60 : 1300);
    placeTraveller();
  }

  /* While a travel settles (the place it attends may still
     be built or revealed around it), the stop is re-measured,
     so the Spark lands at the foot of its place as it finally
     stands, and not where the place stood mid-building. */
  setInterval(function () {
    if (traveller && !traveller.hidden && Date.now() < followUntil) placeTraveller();
  }, 90);
  /* No scroll listener: the stops stand in document
     coordinates, so scrolling never moves the traveller. It
     re-seats only when its place itself changes: a dock, a
     reveal (the observer below), or a resize. */
  global.addEventListener("resize", placeTraveller);

  /* The walk: one tap on the Spark, one step of the visit.
     The Spark presses the page's own doors, in their
     order, and never answers the asking for the visitor,
     and never confirms a keeping: those two acts are the
     visitor's own. */
  function walkStep() {
    var ceremony = $("oracleCeremony");
    var next = $("oxCeremonyNext");
    var keepCompose = $("oracleKeepCompose");
    if (ceremony && !ceremony.hidden) {
      if (next && !next.disabled) { next.click(); dock("reading"); return; }
      if (keepCompose && keepCompose.hidden) {
        var keepBtn = $("oxKeepReading");
        if (keepBtn) keepBtn.click();
        dock("keep", "oracleSparkPanel");
        return;
      }
      var confirm = $("oxConfirmKeep");
      if (confirm) { dock("keep", "oracleSparkPanel"); return; }
      dock("meeting", "oracleMeeting");
      return;
    }
    if (askingOpen) {
      dock("panel");
      var input = $("oracleAskInput");
      if (input) input.focus();
      return;
    }
    var begin = $("oxBeginAsking");
    if (begin) begin.click();
  }

  /* ── the sky opening: chart, Moon, and workings ────────
     Injected into the ceremony's Moon section each time it
     renders, from the ceremony the glue composed: the same
     birth day, the same resolved ground. */

  var lastSky = null; // { birthDate, place, placeText } from the glue's event

  function timeAtPlace(date, tzOffsetMinutes) {
    var shifted = new Date(date.getTime() + (Number(tzOffsetMinutes) || 0) * 60000);
    var hh = String(shifted.getUTCHours()).padStart(2, "0");
    var mm = String(shifted.getUTCMinutes()).padStart(2, "0");
    return hh + ":" + mm;
  }

  function domeSVG(bodies, label) {
    var cx = 80, cy = 80, R = 70;
    var parts = ['<svg viewBox="0 0 160 160" class="oracle-room-dome" role="img" aria-label="' + label + '">'];
    parts.push('<circle cx="80" cy="80" r="70" fill="#0a1120" stroke="#c9a24b" stroke-opacity="0.4"/>');
    parts.push('<circle cx="80" cy="80" r="46.7" fill="none" stroke="#a9c6e8" stroke-opacity="0.18"/>');
    parts.push('<circle cx="80" cy="80" r="23.3" fill="none" stroke="#a9c6e8" stroke-opacity="0.18"/>');
    parts.push('<line x1="80" y1="10" x2="80" y2="150" stroke="#a9c6e8" stroke-opacity="0.12"/>');
    parts.push('<line x1="10" y1="80" x2="150" y2="80" stroke="#a9c6e8" stroke-opacity="0.12"/>');
    parts.push('<text x="80" y="8" text-anchor="middle" class="oracle-room-dome-wind">N</text>');
    parts.push('<text x="80" y="159" text-anchor="middle" class="oracle-room-dome-wind">S</text>');
    parts.push('<text x="153" y="84" text-anchor="middle" class="oracle-room-dome-wind">E</text>');
    parts.push('<text x="7" y="84" text-anchor="middle" class="oracle-room-dome-wind">W</text>');
    var placedLabels = [];
    bodies.forEach(function (b) {
      var rad = (b.azimuth * Math.PI) / 180;
      var rr = R * (1 - b.altitude / 90);
      var x = (cx + rr * Math.sin(rad)).toFixed(1);
      var y = (cy - rr * Math.cos(rad)).toFixed(1);
      var short = b.isMoon ? "Mo" : b.name.slice(0, 2);
      var fill = b.faint ? 'fill="none" stroke="#a9c6e8" stroke-opacity="0.8"' : 'fill="' + (b.isMoon ? "#e9e2cf" : "#f0ab2e") + '"';
      parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + (b.isMoon ? 5 : 3.6) + '" ' + fill + '><title>' + b.name + ", " + b.altitude + " degrees up, " + b.compass + (b.faint ? ", below the eye's reach" : "") + "</title></circle>");
      /* Two bodies can stand nearly on one point (Uranus
         and Neptune kept close company that night): their
         labels step aside rather than tangle. */
      var lx = Number(x) + 7, ly = Number(y) + 3;
      placedLabels.forEach(function (p) {
        if (Math.abs(p[0] - lx) < 16 && Math.abs(p[1] - ly) < 11) ly = p[1] + 11;
      });
      placedLabels.push([lx, ly]);
      parts.push('<text x="' + lx + '" y="' + ly + '" class="oracle-room-dome-label">' + short + "</text>");
    });
    parts.push("</svg>");
    return parts.join("");
  }

  function legendLine(bodies) {
    if (!bodies.length) return "Nothing stood above the horizon at this window.";
    return bodies.map(function (b) {
      return b.name + ", " + Math.round(b.altitude) + " degrees up in the " + b.compass + (b.faint ? " (below the eye's reach)" : "");
    }).join(" · ") + ".";
  }

  function buildSkyBlock() {
    if (!lastSky || !Engine) return null;
    var wrap = doc.createElement("div");
    wrap.className = "oracle-room-sky";
    var phase = typeof Engine.moonPhase === "function"
      ? Engine.moonPhase(new Date(Date.UTC(
          Number(lastSky.birthDate.slice(0, 4)), Number(lastSky.birthDate.slice(5, 7)) - 1,
          Number(lastSky.birthDate.slice(8, 10)), 12, 0))) : null;
    var disc = Core.moonDiscSVG(phase, 110);
    var geo = Core.moonGeometry(phase);
    var html = '<p class="oracle-room-sky-title">The sky opening</p>';
    if (disc && geo) {
      html += '<figure class="oracle-room-moon">' + disc +
        "<figcaption>The Moon on the birth night: " + (geo.name || "as the engine reckons her") + ", " + geo.percent + "% lit.</figcaption></figure>";
    }
    var chart = lastSky.place ? Core.skyChart(Engine, lastSky.birthDate, lastSky.place) : null;
    if (chart) {
      var placeName = lastSky.place.label || "the resolved ground";
      html += '<div class="oracle-room-charts">' +
        '<figure class="oracle-room-chart">' + domeSVG(chart.evening, "The evening sky on the birth night") +
        "<figcaption><strong>The evening sky</strong>, 45 minutes after sunset over " + placeName + ". " + legendLine(chart.evening) + "</figcaption></figure>" +
        '<figure class="oracle-room-chart">' + domeSVG(chart.morning, "The morning sky on the birth night") +
        "<figcaption><strong>The morning sky</strong>, 45 minutes before dawn over " + placeName + ". " + legendLine(chart.morning) + "</figcaption></figure></div>";
      var rows = [];
      rows.push("Sunset " + timeAtPlace(chart.sunset, lastSky.place.tzOffsetMinutes) + " and sunrise " + timeAtPlace(chart.sunrise, lastSky.place.tzOffsetMinutes) + ", the place's own time, as the engine reckons them.");
      chart.evening.forEach(function (b) { rows.push(b.name + " at the evening window: " + b.altitude + " degrees up, azimuth " + b.azimuth + " degrees (" + b.compass + ")" + (b.faint ? "; below the eye's reach, plotted hollow." : ".")); });
      chart.morning.forEach(function (b) { rows.push(b.name + " at the morning window: " + b.altitude + " degrees up, azimuth " + b.azimuth + " degrees (" + b.compass + ")" + (b.faint ? "; below the eye's reach, plotted hollow." : ".")); });
      if (geo) rows.push("The Moon's elongation from the Sun: " + geo.elongation + " degrees; her lit share: " + geo.percent + " percent.");
      html += '<details class="oracle-room-workings"><summary>The workings, in numbers</summary><ul>' +
        rows.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul></details>";
    } else if (lastSky.place) {
      html += '<p class="oracle-room-noground">The chart could not be drawn from the engine for this ground, so none is claimed. The Moon above stands on the date alone.</p>';
      if (geo) {
        html += '<details class="oracle-room-workings"><summary>The workings, in numbers</summary><ul><li>The Moon\'s elongation from the Sun: ' +
          geo.elongation + " degrees; her lit share: " + geo.percent + " percent; her phase, " + (geo.name || "as reckoned") + ", is read from the date alone.</li></ul></details>";
      }
    } else {
      html += '<p class="oracle-room-noground">No birthplace stands resolved for this reading, so no chart is drawn: a chart is a claim about a horizon, and this reading has none. The Moon above is the Moon of the date, who needs no horizon to be herself.</p>';
      if (geo) {
        html += '<details class="oracle-room-workings"><summary>The workings, in numbers</summary><ul><li>The Moon\'s elongation from the Sun: ' +
          geo.elongation + " degrees; her lit share: " + geo.percent + " percent; her phase, " + (geo.name || "as reckoned") + ", is read from the date alone.</li></ul></details>";
      }
    }
    wrap.innerHTML = html;
    return wrap;
  }

  function ensureSkyBlock() {
    if (!lastSky) return;
    var body = $("oracleCeremonyBody");
    if (!body) return;
    var sections = body.querySelectorAll(".ox-ceremony-section");
    for (var i = 0; i < sections.length; i++) {
      var h = sections[i].querySelector("h3");
      if (h && h.textContent.trim() === "Your Moon" && !sections[i].querySelector(".oracle-room-sky")) {
        var block = buildSkyBlock();
        if (block) sections[i].appendChild(block);
      }
    }
  }

  /* ── wiring ──────────────────────────────────────────── */

  function init() {
    buildTraveller();
    paintFaces();
    dock("meeting");
    if (traveller) traveller.classList.add("oracle-room-risen");

    var begin = $("oxBeginAsking");
    if (begin) begin.addEventListener("click", function () {
      askingOpen = true;
      dock("panel", "oracleSparkPanel");
    });
    var keepBtn = $("oxKeepReading");
    if (keepBtn) keepBtn.addEventListener("click", function () { dock("keep", "oracleSparkPanel"); });

    doc.addEventListener("oracle:ceremony-composed", function (ev) {
      askingOpen = false;
      var d = (ev && ev.detail) || {};
      lastSky = { birthDate: d.birthDate, place: d.place || null, placeText: d.placeText || null };
      dock("reading", "oracleCeremony");
      ensureSkyBlock();
    });

    var debounce = null;
    var observer = new MutationObserver(function () {
      if (debounce) return;
      debounce = setTimeout(function () {
        debounce = null;
        paintFaces();
        ensureSkyBlock();
        placeTraveller();
      }, 120);
    });
    observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
  }

  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof window !== "undefined" ? window : globalThis);
