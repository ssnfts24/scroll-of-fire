/* The Sphere's working geometry (Aaron, Dec 3, 2026: "I feel
 * like there should be more geometry around the Sphere... But
 * with real functions"; and, of the five forms proposed: "As for
 * your other ideas of additions. Add all of them.").
 *
 * Five forms stand around the Sphere at all times, each with a
 * real job, each drawn from numbers the Sphere already keeps:
 *
 *   1. THE CAGE — the full armillary skeleton: ten meridian
 *      circles and five latitude rings on the hearth room's own
 *      numbers (sphere-hearth-centre.js buildRoom: radius 0.585,
 *      tube 0.0035, ribs at (i/10)·π about Y, latitude rings at
 *      y 0.30 and 0.48). The cage completes those ribs to full
 *      circles and mirrors the latitudes below, so the bars a
 *      keeper crosses zooming in (the inside view's threshold)
 *      are the very bars that stand here. While the room stands
 *      (a visit), the cage steps down and the room's own ribs
 *      carry the same lines: one cage, never two.
 *   2. THE PLANETS' ROADS — one ring per planet at the rail
 *      radius, tilted by that planet's true orbital plane
 *      (Schlyter's elements, the same table
 *      LivingTimePlanetaryPositions computes from). The rings
 *      carry the markers: each marker the renderer already
 *      tracks is seated on its own ring at its true latitude.
 *      The renderer's data (its inspector numbers) is untouched;
 *      only the marker's standing place moves onto its road.
 *   3. THE MOON'S ROAD — the Moon's own tilted ring (5.1454°,
 *      node from the sky engine's own elements), with a bead
 *      riding it at the day's true Moon longitude.
 *   4. THE THREE GREAT PLANES — quiet discs: the sun's road
 *      (the ecliptic flat), the equator (tilted 23.44°, crossing
 *      the sun's road at the two gates), and the horizon (the
 *      flat of the land at the room's floor height).
 *   5. THE STARS — the bright stars (magnitude 2.9 and
 *      brighter) from the sky engine's own catalog, stood by
 *      direction at their real places.
 *
 * Presence discipline: the forms stand always, at presence
 * strength, never louder than the day. The cage fades a step at
 * the far band, as the shells did. Every form carries its own
 * label plate with its job in one line, under the same yield
 * law as the Equation's plates, and the panel under the stage
 * carries every line in full.
 *
 * The Spark Update Gate: this module reads the keeper's record
 * (the selected day, the planet positions) and writes nothing
 * to it. A Spark's Whole Record goes in and comes out
 * identical; the geometry carries no record of its own.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.SphereGeometry = api;
  }
  if (typeof document !== "undefined") api.boot();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEG = Math.PI / 180;
  const TAU = Math.PI * 2;

  /* The cage: the hearth room's own numbers, completed. The
   * room (sphere-hearth-centre.js) stands ten half ribs of
   * TorusGeometry(0.585, 0.0035) at rotations (i/10)·π about Y
   * and two latitude rings on the same sphere (r 0.502 at
   * y 0.30, r 0.334 at y 0.48). The cage draws the same ten
   * planes as full circles and the same sphere's five
   * latitudes: the room's two, the equator, and the two
   * mirrored below. */
  const CAGE_RADIUS = 0.585;
  const CAGE_TUBE = 0.0035;
  const CAGE_MERIDIANS = 10;
  const CAGE_LATITUDE_Y = Object.freeze([0.48, 0.30, 0, -0.30, -0.48]);
  function cageLatitudeRadius(y) {
    return Math.sqrt(Math.max(0, CAGE_RADIUS * CAGE_RADIUS - y * y));
  }
  function cageMeridianAngle(i) {
    return (i / CAGE_MERIDIANS) * Math.PI;
  }

  /* The rail: the renderer's own planetary rail stands at
   * SIZES.patternRing × 1.66 (its PLANETARY_RAIL_FACTOR). The
   * roads stand at that same radius, read from the materials
   * module when it is present, never re-derived here. */
  const RAIL_FACTOR = 1.66;
  function railRadius(patternRing) {
    const ring = Number(patternRing);
    return (Number.isFinite(ring) && ring > 0 ? ring : 0.70) * RAIL_FACTOR;
  }

  /* Schlyter's orbital elements, copied value for value from
   * living-time-sphere-planetary-positions.js (J2000, with
   * per-day rates): the longitude of the ascending node N and
   * the inclination i. A planet's road is its orbit's plane:
   * the ecliptic latitude at longitude λ is
   *   β(λ) = atan(tan i · sin(λ − N)).
   * The rings and the marker seats are computed from these
   * elements at the selected day, so a road and the data the
   * renderer publishes can never disagree about the plane. */
  const PLANETS = Object.freeze([
    Object.freeze({ id: "mercury", name: "Mercury", nodeBase: 48.3313, nodeRate: 3.24587e-5, inclBase: 7.0047, inclRate: 5.0e-8 }),
    Object.freeze({ id: "venus", name: "Venus", nodeBase: 76.6799, nodeRate: 2.4659e-5, inclBase: 3.3946, inclRate: 2.75e-8 }),
    Object.freeze({ id: "mars", name: "Mars", nodeBase: 49.5574, nodeRate: 2.11081e-5, inclBase: 1.8497, inclRate: -1.78e-8 }),
    Object.freeze({ id: "jupiter", name: "Jupiter", nodeBase: 100.4542, nodeRate: 2.76854e-5, inclBase: 1.303, inclRate: -1.557e-7 }),
    Object.freeze({ id: "saturn", name: "Saturn", nodeBase: 113.6634, nodeRate: 2.3898e-5, inclBase: 2.4886, inclRate: -1.081e-7 }),
    Object.freeze({ id: "uranus", name: "Uranus", nodeBase: 74.0005, nodeRate: 1.3978e-5, inclBase: 0.7733, inclRate: 1.9e-8 }),
    Object.freeze({ id: "neptune", name: "Neptune", nodeBase: 131.7806, nodeRate: 3.0173e-5, inclBase: 1.77, inclRate: -2.55e-7 }),
  ]);
  const PLANET_BY_ID = Object.freeze(
    Object.fromEntries(PLANETS.map((planet) => [planet.id, planet])),
  );

  /* The Moon's elements, the sky engine's own (CodexSkyEngine,
   * Schlyter): inclination 5.1454°, ascending node
   * 125.1228 − 0.0529538083 per day since J2000. */
  const MOON_INCL_DEG = 5.1454;
  const MOON_NODE_BASE = 125.1228;
  const MOON_NODE_RATE = -0.0529538083;

  /* The tilt of the Earth's axis: the equator disc leans this
   * far against the sun's road, and star places turn by the
   * same angle (the sky engine's obliquity at J2000). */
  const OBLIQUITY_DEG = 23.4393;
  const EQUATOR_TILT_DEG = 23.44;

  /* The horizon stands at the hearth room's floor height
   * (sphere-hearth-centre.js ROOM_FLOOR_Y), a hair below it so
   * the room's own floor never shimmers against it. */
  const HORIZON_Y = 0.0006;
  const HORIZON_FACTOR = 1.15;

  /* The stars stand by direction at this radius: inside the
   * ambient seeded field's shell (SIZES.starFieldRadius 5.0),
   * so the real stars stand nearer and warmer than the
   * decoration. The catalog is the sky engine's bright star
   * list (Yale Bright Star Catalogue subset, epoch 2016.5);
   * the field carries magnitude 2.9 and brighter. */
  const STAR_RADIUS = 4.6;
  const STAR_MAG_LIMIT = 2.9;
  const STAR_BRIGHT_MAG = 1.5;

  function norm360(deg) {
    const value = deg % 360;
    return value < 0 ? value + 360 : value;
  }
  function daysSinceJ2000(date) {
    const time = date instanceof Date ? date.getTime() : Number(date);
    const jd = 2440587.5 + time / 86400000;
    return jd - 2451543.5;
  }
  function planetElements(planet, date) {
    const d = daysSinceJ2000(date);
    return {
      nodeDeg: norm360(planet.nodeBase + planet.nodeRate * d),
      inclDeg: planet.inclBase + planet.inclRate * d,
    };
  }
  function moonNodeDeg(date) {
    return norm360(MOON_NODE_BASE + MOON_NODE_RATE * daysSinceJ2000(date));
  }
  function planeLatitudeDeg(longitudeDeg, nodeDeg, inclDeg) {
    return (
      Math.atan(
        Math.tan(inclDeg * DEG) * Math.sin((longitudeDeg - nodeDeg) * DEG),
      ) / DEG
    );
  }
  /* The Sphere's standing angle law (the materials module's
   * angleToXZ): longitude 0 stands at −Z, the Year Gate
   * direction; a point at longitude λ and latitude β on a
   * sphere of radius r. */
  function spherePoint(longitudeDeg, latitudeDeg, radius) {
    const rad = (longitudeDeg - 90) * DEG;
    const flat = radius * Math.cos(latitudeDeg * DEG);
    return {
      x: flat * Math.cos(rad),
      y: radius * Math.sin(latitudeDeg * DEG),
      z: flat * Math.sin(rad),
    };
  }
  function ringPoints(nodeDeg, inclDeg, radius, steps = 120) {
    const points = [];
    for (let i = 0; i < steps; i += 1) {
      const lon = (i / steps) * 360;
      points.push(
        spherePoint(lon, planeLatitudeDeg(lon, nodeDeg, inclDeg), radius),
      );
    }
    return points;
  }
  function markerSeat(longitudeDeg, nodeDeg, inclDeg, radius) {
    return spherePoint(
      longitudeDeg,
      planeLatitudeDeg(longitudeDeg, nodeDeg, inclDeg),
      radius,
    );
  }
  /* A point on the equator disc's rim at flat angle a: the
   * disc leans about the Z axis (the line of the two gates,
   * longitude 0 and 180), so it crosses the sun's road exactly
   * at the gates and stands farthest from it at the solstice
   * directions. */
  function equatorRimPoint(angleDeg, radius, tiltDeg = EQUATOR_TILT_DEG) {
    const a = angleDeg * DEG;
    const t = tiltDeg * DEG;
    const x = radius * Math.cos(a);
    const z = radius * Math.sin(a);
    return { x: x * Math.cos(t), y: x * Math.sin(t), z };
  }
  /* A star's catalog place (right ascension and declination,
   * degrees) turned into the Sphere's own frame: ecliptic
   * longitude and latitude by the obliquity rotation, then the
   * standing angle law at the star radius. */
  function equatorialToEcliptic(raDeg, decDeg, obliquityDeg = OBLIQUITY_DEG) {
    const ra = raDeg * DEG;
    const dec = decDeg * DEG;
    const eps = obliquityDeg * DEG;
    const sinLat =
      Math.sin(dec) * Math.cos(eps) -
      Math.cos(dec) * Math.sin(eps) * Math.sin(ra);
    const lat = Math.asin(Math.max(-1, Math.min(1, sinLat)));
    const lon = Math.atan2(
      Math.sin(ra) * Math.cos(eps) + Math.tan(dec) * Math.sin(eps),
      Math.cos(ra),
    );
    return { longitudeDeg: norm360(lon / DEG), latitudeDeg: lat / DEG };
  }
  function starPoint(row, radius = STAR_RADIUS) {
    const ecl = equatorialToEcliptic(Number(row[1]), Number(row[2]));
    return spherePoint(ecl.longitudeDeg, ecl.latitudeDeg, radius);
  }
  function brightStars(rows, magLimit = STAR_MAG_LIMIT) {
    return (Array.isArray(rows) ? rows : []).filter(
      (row) => Number.isFinite(Number(row?.[3])) && Number(row[3]) <= magLimit,
    );
  }
  /* A plate's candidate places, in the order it tries them:
   * the place beside its form first, then widening rings
   * around the anchor (the day's stage is crowded, and a plate
   * that only tries its own doorstep can lose every slot on a
   * busy stop: the Equation audit's A2 lesson). Pure, so the
   * signature suite can pin the search itself. */
  function plateCandidates(px, py, w, h) {
    const candidates = [
      [px + 10, py - h - 8],
      [px + 10, py + 10],
      [px - w - 10, py - h - 8],
      [px - w - 10, py + 10],
      [px - w / 2, py - h - 12],
      [px - w / 2, py + 14],
    ];
    for (const ringDist of [52, 90, 128]) {
      for (const [dx, dy] of [
        [0, -1], [1, -1], [1, 0], [1, 1],
        [0, 1], [-1, 1], [-1, 0], [-1, -1],
      ]) {
        candidates.push([px + dx * ringDist - w / 2, py + dy * ringDist - h / 2]);
      }
    }
    return candidates;
  }
  /* A candidate box stands only if it clears every blocked
   * box by the standing margin: the plate yields to the day's
   * own words, always. */
  function plateBoxClear(box, blocked) {
    return blocked.every(
      (other) =>
        box.x + box.w < other.x - 3 ||
        other.x + other.w < box.x - 3 ||
        box.y + box.h < other.y - 3 ||
        other.y + other.h < box.y - 3,
    );
  }

  /* ── The proximity law (Aaron, Dec 5, 2026: "The labels
   * need to show when I get closer to where they are from"):
   * a plate stands only when the keeper is close enough to
   * the thing it names for that thing to actually be read.
   * Three measures, all of them the form's own: the camera's
   * distance from the centre must sit inside the form's
   * reveal band; the camera must be within revealDist of the
   * form's anchor; and the form's own projected size must
   * clear its floor — a form too small to read keeps its
   * label waiting, whatever the cap would allow. The Stars
   * are the one far-band form: their field stands at radius
   * 4.6, so you approach them by travelling out, and their
   * plate reveals in the far band only. Pure, so the
   * signature suite can pin the table and the measures. */
  const PLATE_TIE_PX = 190;
  const PLATE_REVEAL = Object.freeze({
    cage: Object.freeze({ maxDist: 3.2, revealDist: null, minRadiusPx: 90 }),
    planets: Object.freeze({ maxDist: 3.4, revealDist: 2.4, minExtentPx: 120 }),
    "moon-road": Object.freeze({ maxDist: 3.4, revealDist: 2.4, minExtentPx: 120 }),
    "sun-road": Object.freeze({ maxDist: 3.4, revealDist: 2.4, minExtentPx: 120 }),
    equator: Object.freeze({ maxDist: 3.4, revealDist: 2.4, minExtentPx: 120 }),
    horizon: Object.freeze({ maxDist: 3.4, revealDist: 2.6, minExtentPx: 140 }),
    stars: Object.freeze({ minDist: 3.4, revealDist: null, minExtentPx: null }),
  });
  /* A ring's readability in projected points: the geometric
   * mean of its bounding box's sides. Face-on it is the
   * ring's diameter; edge-on the box flattens and the mean
   * falls with it — an edge-on ring cannot be read, and its
   * label waits. */
  function ringExtentPx(points) {
    if (!points || points.length < 2) return 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of points) {
      if (!p) return 0;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    return Math.sqrt(Math.max(0, maxX - minX) * Math.max(0, maxY - minY));
  }
  /* The gap between a point and a box: 0 when the point
   * stands inside the box, else the distance to its nearest
   * edge. The portrayal tie is measured with it: a plate
   * stands within PLATE_TIE_PX of its form's anchor, or it
   * does not stand at all. */
  function boxGapPx(px, py, box) {
    const dx = Math.max(box.x - px, 0, px - (box.x + box.w));
    const dy = Math.max(box.y - py, 0, py - (box.y + box.h));
    return Math.hypot(dx, dy);
  }

  /* The forms and their jobs: one line each, plain words. The
   * plates on the Sphere and the panel under the stage both
   * speak from this table, so the two can never drift apart. */
  const FORMS = Object.freeze([
    Object.freeze({
      id: "cage",
      name: "The Cage",
      job: "the Sphere's own skeleton; you cross its bars on the way inside",
      color: "#c9a86a",
    }),
    Object.freeze({
      id: "planets",
      name: "The Planets' Roads",
      job: "one ring for each planet's orbit, tilted at its true angle; the planets ride their own roads",
      color: "#aec7ea",
    }),
    Object.freeze({
      id: "moon-road",
      name: "The Moon's Road",
      job: "tilted 5.1° to the sun's road; the Moon rides it",
      color: "#dfe8f5",
    }),
    Object.freeze({
      id: "sun-road",
      name: "The Sun's Road",
      job: "the flat road the sun and the planets travel",
      color: "#e8c877",
    }),
    Object.freeze({
      id: "equator",
      name: "The Equator",
      job: "the Earth's own flat, tilted 23.4°; the tilt is what makes the seasons",
      color: "#bfe3ea",
    }),
    Object.freeze({
      id: "horizon",
      name: "The Horizon",
      job: "the flat of the land; what stands above it is in the sky",
      color: "#a08b62",
    }),
    Object.freeze({
      id: "stars",
      name: "The Stars",
      job: "the bright stars at their real places",
      color: "#f5eedd",
    }),
  ]);
  const FORM_BY_ID = Object.freeze(
    Object.fromEntries(FORMS.map((form) => [form.id, form])),
  );
  function planetRoadLine(planet) {
    const tilt = planet.inclBase.toFixed(1);
    return Object.freeze({
      id: `road-${planet.id}`,
      name: `${planet.name}'s road`,
      job: `the road ${planet.name} rides, tilted ${tilt}° to the sun's road`,
    });
  }

  /* ── The browser half: the group, the plates, the panel ── */

  const state = {
    group: null,
    cage: null,
    cageMaterial: null,
    roadsGroup: null,
    moonRing: null,
    moonBead: null,
    discsGroup: null,
    starsGroup: null,
    starsBuilt: false,
    starCount: 0,
    brightestStarPoint: null,
    plates: new Map(),
    plateLayer: null,
    anchors: new Map(),
    dayKey: "",
    moonSeatKey: "",
    railR: railRadius(0.7),
    planetLayer: null,
    skyLoadTried: false,
    registered: false,
  };

  function selectedDate() {
    try {
      const cursor = globalThis.SOFTemporalCursor;
      const date = cursor?.getDate?.();
      if (date instanceof Date && Number.isFinite(date.getTime())) return date;
    } catch {
      /* the cursor is not up yet */
    }
    return new Date();
  }

  function ensureSkyGlobals() {
    if (globalThis.CodexBrightStars && globalThis.CodexSkyEngine) return;
    if (state.skyLoadTried) return;
    state.skyLoadTried = true;
    try {
      if (document.querySelector("script[data-sphere-sky-layer]")) return;
      for (const src of [
        "assets/js/astronomy/bright-stars.js?v=20261123-1",
        "assets/js/astronomy/sky-engine.js?v=20261123-1",
      ]) {
        const script = document.createElement("script");
        script.src = src;
        script.async = false;
        script.setAttribute("data-sphere-geometry-sky", "");
        document.head.appendChild(script);
      }
    } catch {
      /* the field and the bead simply wait for the sky layer */
    }
  }

  function lineLoop(THREE, points, color, opacity) {
    const positions = new Float32Array(points.length * 3);
    points.forEach((point, index) => {
      positions[index * 3] = point.x;
      positions[index * 3 + 1] = point.y;
      positions[index * 3 + 2] = point.z;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const line = new THREE.LineLoop(geometry, material);
    line.renderOrder = 2;
    return line;
  }

  function buildCage(THREE) {
    const group = new THREE.Group();
    group.name = "sphere-geometry-cage";
    const material = new THREE.MeshStandardMaterial({
      color: 0xb08d4f,
      roughness: 0.4,
      metalness: 0.75,
      transparent: true,
      opacity: 1,
    });
    const meridianGeometry = new THREE.TorusGeometry(
      CAGE_RADIUS,
      CAGE_TUBE,
      6,
      72,
    );
    const meridians = new THREE.InstancedMesh(
      meridianGeometry,
      material,
      CAGE_MERIDIANS,
    );
    const matrix = new THREE.Matrix4();
    for (let i = 0; i < CAGE_MERIDIANS; i += 1) {
      matrix.makeRotationY(cageMeridianAngle(i));
      meridians.setMatrixAt(i, matrix);
    }
    meridians.instanceMatrix.needsUpdate = true;
    group.add(meridians);
    for (const y of CAGE_LATITUDE_Y) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(cageLatitudeRadius(y), CAGE_TUBE, 6, 72),
        material,
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      group.add(ring);
    }
    state.cageMaterial = material;
    return group;
  }

  function buildDiscs(THREE) {
    const group = new THREE.Group();
    group.name = "sphere-geometry-planes";
    const railR = state.railR;
    const disc = (radius, color, opacity) => {
      const mesh = new THREE.Mesh(
        new THREE.CircleGeometry(radius, 72),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 1;
      return mesh;
    };
    const sunRoad = disc(railR, 0xe8c877, 0.05);
    sunRoad.name = "geometry-sun-road";
    group.add(sunRoad);
    group.add(lineLoop(THREE, ringPoints(0, 0, railR), 0xe8c877, 0.22));
    const equatorTilt = new THREE.Group();
    equatorTilt.rotation.z = EQUATOR_TILT_DEG * DEG;
    const equator = disc(railR, 0xbfe3ea, 0.05);
    equator.name = "geometry-equator";
    equatorTilt.add(equator);
    group.add(equatorTilt);
    const equatorRim = [];
    for (let i = 0; i < 120; i += 1) {
      equatorRim.push(equatorRimPoint((i / 120) * 360, railR));
    }
    group.add(lineLoop(THREE, equatorRim, 0xbfe3ea, 0.22));
    const horizon = disc(railR * HORIZON_FACTOR, 0x8a6f3c, 0.1);
    horizon.name = "geometry-horizon";
    horizon.position.y = HORIZON_Y;
    group.add(horizon);
    const horizonRim = ringPoints(0, 0, railR * HORIZON_FACTOR).map(
      (point) => ({ x: point.x, y: HORIZON_Y, z: point.z }),
    );
    group.add(lineLoop(THREE, horizonRim, 0xa08b62, 0.18));
    return group;
  }

  function buildStars(THREE) {
    const catalog = globalThis.CodexBrightStars;
    if (!catalog?.stars) return false;
    const rows = brightStars(catalog.stars);
    if (!rows.length) return false;
    const group = new THREE.Group();
    group.name = "sphere-geometry-stars";
    const clouds = [
      { rows: rows.filter((row) => Number(row[3]) <= STAR_BRIGHT_MAG), size: 0.085, opacity: 0.9 },
      { rows: rows.filter((row) => Number(row[3]) > STAR_BRIGHT_MAG), size: 0.055, opacity: 0.62 },
    ];
    let brightest = null;
    for (const row of rows) {
      if (!brightest || Number(row[3]) < Number(brightest[3])) brightest = row;
    }
    for (const cloud of clouds) {
      if (!cloud.rows.length) continue;
      const positions = new Float32Array(cloud.rows.length * 3);
      cloud.rows.forEach((row, index) => {
        const point = starPoint(row);
        positions[index * 3] = point.x;
        positions[index * 3 + 1] = point.y;
        positions[index * 3 + 2] = point.z;
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3),
      );
      const points = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          color: 0xf5eedd,
          size: cloud.size,
          sizeAttenuation: true,
          transparent: true,
          opacity: cloud.opacity,
          depthWrite: false,
        }),
      );
      points.renderOrder = 0;
      group.add(points);
    }
    state.brightestStarPoint = brightest ? starPoint(brightest) : null;
    state.starCount = rows.length;
    state.starsGroup = group;
    state.starsBuilt = true;
    const countSlot = document.querySelector("[data-geometry-star-count]");
    if (countSlot) countSlot.textContent = String(rows.length);
    return true;
  }

  function rebuildRoads(THREE, date) {
    if (state.roadsGroup) {
      state.roadsGroup.traverse((child) => {
        child.geometry?.dispose?.();
        child.material?.dispose?.();
      });
      state.group.remove(state.roadsGroup);
    }
    const group = new THREE.Group();
    group.name = "sphere-geometry-roads";
    const railR = state.railR;
    for (const planet of PLANETS) {
      const elements = planetElements(planet, date);
      const ring = lineLoop(
        THREE,
        ringPoints(elements.nodeDeg, elements.inclDeg, railR),
        0xaec7ea,
        0.34,
      );
      ring.name = `geometry-road-${planet.id}`;
      group.add(ring);
    }
    const saturn = planetElements(PLANET_BY_ID.saturn, date);
    state.anchors.set(
      "planets",
      markerSeat(saturn.nodeDeg + 90, saturn.nodeDeg, saturn.inclDeg, railR),
    );
    const moonNode = moonNodeDeg(date);
    const moonRing = lineLoop(
      THREE,
      ringPoints(moonNode, MOON_INCL_DEG, railR),
      0xdfe8f5,
      0.4,
    );
    moonRing.name = "geometry-moon-road";
    group.add(moonRing);
    state.moonRing = moonRing;
    if (!state.moonBead) {
      state.moonBead = new THREE.Mesh(
        new THREE.SphereGeometry(0.016, 12, 10),
        new THREE.MeshLambertMaterial({
          color: 0xdfe8f5,
          emissive: 0x39434f,
        }),
      );
      state.moonBead.name = "geometry-moon-bead";
    }
    group.add(state.moonBead);
    state.roadsGroup = group;
    state.group.add(group);
    seatMoonBead(date);
    state.dayKey = date.toISOString().slice(0, 10);
  }

  function seatMoonBead(date) {
    const engine = globalThis.CodexSkyEngine;
    if (!engine?.moonPosition || !state.moonBead) return;
    const seatKey = date.toISOString().slice(0, 10);
    if (state.moonSeatKey === seatKey && state.anchors.has("moon-road")) return;
    let longitude = NaN;
    try {
      longitude = Number(engine.moonPosition(date)?.eclipticLongitude);
    } catch {
      longitude = NaN;
    }
    if (!Number.isFinite(longitude)) return;
    const seat = markerSeat(
      longitude,
      moonNodeDeg(date),
      MOON_INCL_DEG,
      state.railR,
    );
    state.moonBead.position.set(seat.x, seat.y, seat.z);
    state.anchors.set("moon-road", seat);
    state.moonSeatKey = seatKey;
  }

  function seatPlanetMarkers(date) {
    if (!state.planetLayer) return;
    for (const planet of PLANETS) {
      const marker = state.planetLayer.getObjectByName(`planet-${planet.id}`);
      if (!marker) continue;
      const longitude = Number(marker.userData?.longitude);
      if (!Number.isFinite(longitude)) continue;
      const elements = planetElements(planet, date);
      const seat = markerSeat(
        longitude,
        elements.nodeDeg,
        elements.inclDeg,
        state.railR,
      );
      const current = marker.position;
      const moved =
        Math.abs(current.x - seat.x) +
        Math.abs(current.y - seat.y) +
        Math.abs(current.z - seat.z);
      if (moved > 0.0005) marker.position.set(seat.x, seat.y, seat.z);
    }
  }

  function buildGroup(THREE) {
    const materials = globalThis.LivingTimeSphereM;
    state.railR = railRadius(materials?.SIZES?.patternRing);
    const group = new THREE.Group();
    group.name = "sphere-geometry";
    state.cage = buildCage(THREE);
    group.add(state.cage);
    state.discsGroup = buildDiscs(THREE);
    group.add(state.discsGroup);
    state.anchors.set("cage", { x: 0, y: CAGE_RADIUS, z: 0 });
    state.anchors.set(
      "sun-road",
      spherePoint(205, 0, state.railR),
    );
    state.anchors.set("equator", equatorRimPoint(0, state.railR));
    state.anchors.set("horizon", {
      x: state.railR * HORIZON_FACTOR * Math.SQRT1_2,
      y: HORIZON_Y,
      z: state.railR * HORIZON_FACTOR * Math.SQRT1_2,
    });
    state.group = group;
    rebuildRoads(THREE, selectedDate());
    return group;
  }

  function buildPlates(container) {
    if (!container || state.plateLayer) return;
    const layer = document.createElement("div");
    layer.className = "geometry-plate-layer";
    layer.setAttribute("aria-hidden", "true");
    for (const form of FORMS) {
      const plate = document.createElement("div");
      plate.className = "geometry-plate";
      plate.dataset.form = form.id;
      plate.style.display = "none";
      const dot = document.createElement("span");
      dot.className = "geometry-plate-dot";
      dot.style.background = form.color;
      const words = document.createElement("span");
      words.className = "geometry-plate-words";
      const name = document.createElement("strong");
      name.textContent = form.name;
      const job = document.createElement("span");
      job.textContent = form.job;
      words.append(name, job);
      plate.append(dot, words);
      layer.appendChild(plate);
      state.plates.set(form.id, plate);
    }
    container.appendChild(layer);
    state.plateLayer = layer;
  }

  /* The label pass: the Equation view's law, carried whole.
   * Plates stand only at working distance and only while the
   * room does not stand; each plate tries its place beside its
   * form and steps aside for the day's own words. */
  /* One gate set for the crown (Sphere cure, Dec 18, 2026,
   * Fault 5): this minimum now matches the Equation plates'
   * widened band (1.3, through near to the resting stops).
   * The per-form reveal table (PLATE_REVEAL) stands as the
   * proximity law pinned it; what unifies here is the band
   * floor and the settle law below. */
  const PLATE_MIN_DIST = 1.3;
  const PLATE_MIN_SPREAD_PX = 30;
  /* Fade-in on settle, shared with the Equation plates:
   * travel rests these plates; on settle they fade in over
   * ~350ms instead of popping (see layoutPlates). */
  const plateSettle = { travelSeen: false, start: 0 };
  /* The stage-width cap (labels overhaul, Dec 4, 2026): how
   * many geometry plates may stand at once — the nearest to
   * the stage's centre win; the rest wait in the panel below. */
  const PLATE_CAP_PHONE = 3;
  const PLATE_CAP_WIDE = 5;

  /* Blocked-ground cache (sphere performance pass, Dec 5,
   * 2026 — the labels overhaul's named heaviest cost). The
   * sweep below read the rect of EVERY semantic label, Moon
   * disc and control on EVERY render frame — 100+ layout reads
   * per frame at tablet width — and it ran before the gates
   * that rest the plates, so the reads were paid even on
   * frames where no plate could stand (travel, Years view,
   * the visit, near distance). Two cuts, both by mechanism:
   *
   * 1. Gate first: when the plates rest by rule, no ground is
   *    gathered at all. The seats loop in that state only ever
   *    hid every plate; the early return below does exactly
   *    that and nothing else changes.
   * 2. Movement-keyed cadence: when plates may stand, the
   *    ground is re-read only when something that can move it
   *    has moved — the camera (position + facing, the label
   *    manager's own signature construction), the canvas box,
   *    the semantic band (CSS sizes key off it), the governor
   *    tier, a canary size from each label family (any global
   *    size driver — fonts, tier, band — moves a canary), or
   *    the ground elements' own inline style / class / words
   *    (the fingerprint: a label's rect is a function of
   *    where its transform puts it and how big its box is,
   *    and both are witnessed by those three). Resize, scroll
   *    and the fonts' arrival invalidate outright, the
   *    standing pattern of the renderer's protected-rects
   *    cache and the label manager's geometry cache. The
   *    values served are the values the live sweep returned;
   *    only the reading is saved. Placement still pushes its
   *    own boxes into a per-call copy, never the cache. */
  let groundCache = null;
  let groundStale = true;
  let groundListenersArmed = false;
  function armGroundListeners() {
    if (groundListenersArmed) return;
    groundListenersArmed = true;
    const invalidate = () => { groundStale = true; };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("resize", invalidate, { passive: true });
      window.addEventListener("scroll", invalidate, { capture: true, passive: true });
    }
    try {
      document.fonts?.ready?.then(invalidate).catch(() => {});
    } catch { /* no font promise: the canaries still witness size changes */ }
  }
  function groundClassOf(el) {
    const c = el.className;
    return c && c.baseVal !== undefined ? c.baseVal : String(c || "");
  }
  /* The ground's element list, in the sweep's own order, with
   * the two canaries (the first semantic label, the first Moon
   * disc) whose layout sizes witness global size drivers. */
  function groundElements() {
    const els = [];
    let canarySemantic = null;
    let canaryMoon = null;
    const one = (el) => { if (el) els.push(el); };
    one(document.querySelector(".sphere-moon-pill"));
    one(document.querySelector(".sphere-sky-phase-disc"));
    for (const el of document.querySelectorAll(
      ".sphere-semantic-label:not(.is-dot)",
    )) {
      if (!canarySemantic) canarySemantic = el;
      els.push(el);
    }
    /* The Moon identity discs are ground too (labels
     * overhaul, Dec 4, 2026 — found by the Discord-shot
     * audit): the renderer's thirteen numbered Moon discs
     * (.sphere-moon-label) were missing from this pass's
     * ground, so The Cage's plate stood over discs 1 and 2
     * with its text running under them — the same overlap
     * Aaron's Discord screenshot showed (discs 3, 4, 5 over
     * The Cage). The Equation pass already yields to them;
     * now both do. */
    for (const el of document.querySelectorAll(".sphere-moon-label")) {
      if (!canaryMoon) canaryMoon = el;
      els.push(el);
    }
    /* The bare day numerals in dot form (proximity pass,
     * Dec 5, 2026): the sweep below never read them — the
     * semantic loop above skips dots — yet a numeral standing
     * on a plate's WORDS is the fault in Aaron's shot. They
     * join the fingerprint here and the words ground in the
     * sweep, so a plate's words are protected from them
     * while its corner may still share their ground. */
    for (const el of document.querySelectorAll(".sphere-semantic-label.is-dot")) {
      const kind = el.getAttribute("data-semantic-kind") || "";
      if (kind === "pattern-day-number" || kind === "intercalary-day-number") {
        els.push(el);
      }
    }
    for (const el of document.querySelectorAll(".equation-plate")) {
      els.push(el);
    }
    /* Label discipline (Dec 4, 2026 — the labels overhaul): the
     * stage's own controls are blocked ground too. The Play bar,
     * the Hearth doors and the day-world chip were missing from
     * this pass's ground, so plates slid under them and clipped
     * (Aaron's tablet: the Horizon plate under the Play bar, the
     * Moon's Road plate under The Hearth button). One shared
     * ground now: the day's own words, the Equation's plates and
     * the controls all stand first; a geometry plate takes only
     * what is left. */
    one(document.querySelector(".sphere-play-bar"));
    one(document.getElementById("hearth-centre-enter"));
    one(document.getElementById("hearth-centre-leave"));
    one(document.querySelector(".dw-chip"));
    return { els, canarySemantic, canaryMoon };
  }
  function groundKey(camera, rect, els, canarySemantic, canaryMoon) {
    const p = camera.position;
    const m = camera.matrixWorld?.elements;
    const cam = m
      ? [p.x, p.y, p.z, m[0], m[5], m[10]].map((v) => v.toFixed(4)).join(",")
      : [p.x, p.y, p.z].map((v) => v.toFixed(4)).join(",");
    const parts = [
      cam,
      [rect.left, rect.top, rect.width, rect.height]
        .map((v) => Math.round(v))
        .join(","),
      document.querySelector(".sphere-semantic-label-layer")?.dataset?.band || "",
      String(globalThis.LivingTimeSphereQualityGovernor?.tier?.() ?? ""),
      document.documentElement.classList.contains("sof-discord-mode")
        ? "discord"
        : "web",
      canarySemantic ? `${canarySemantic.offsetWidth}x${canarySemantic.offsetHeight}` : "-",
      canaryMoon ? `${canaryMoon.offsetWidth}x${canaryMoon.offsetHeight}` : "-",
    ];
    for (const el of els) {
      parts.push(el.style?.cssText || "", groundClassOf(el), el.textContent || "");
    }
    return parts.join("\u0001");
  }
  /* The sweep itself: the cache above decides WHEN it runs,
   * never what it reads. Two grounds come back (proximity
   * pass, Dec 5, 2026): the full ground, which a plate's
   * whole box must clear, and the words ground — the bare
   * day numerals — which only a plate's words must clear.
   * A numeral may share a plate's corner; it may never
   * stand on its words. */
  function sweepGround(rect) {
    const blocked = [];
    const wordBlocked = [];
    const blockedGround = (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        blocked.push({
          x: r.left - rect.left,
          y: r.top - rect.top,
          w: r.width,
          h: r.height,
        });
      }
    };
    const wordGround = (el) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        wordBlocked.push({
          x: r.left - rect.left,
          y: r.top - rect.top,
          w: r.width,
          h: r.height,
        });
      }
    };
    for (const el of document.querySelectorAll(".sphere-semantic-label")) {
      const kind = el.getAttribute("data-semantic-kind") || "";
      if (kind === "pattern-day-number" || kind === "intercalary-day-number") {
        wordGround(el);
      }
    }
    blockedGround(document.querySelector(".sphere-moon-pill"));
    blockedGround(document.querySelector(".sphere-sky-phase-disc"));
    for (const el of document.querySelectorAll(
      ".sphere-semantic-label:not(.is-dot)",
    )) {
      blockedGround(el);
    }
    for (const el of document.querySelectorAll(".sphere-moon-label")) {
      blockedGround(el);
    }
    for (const el of document.querySelectorAll(".equation-plate")) {
      if (el.style.display !== "none") blockedGround(el);
    }
    blockedGround(document.querySelector(".sphere-play-bar"));
    blockedGround(document.getElementById("hearth-centre-enter"));
    blockedGround(document.getElementById("hearth-centre-leave"));
    blockedGround(document.querySelector(".dw-chip"));
    /* In Discord mode the frame's top-right is reserved
     * ground (labels overhaul, Dec 4, 2026): Discord's own
     * preview tile floats there, over the stage — it is not a
     * DOM element our passes can see, so the region is blocked
     * by rule in this mode only. Measured against Aaron's
     * shot: the tile holds roughly the top-right 38% × 30% of
     * the frame. */
    if (document.documentElement.classList.contains("sof-discord-mode")) {
      blocked.push({
        x: rect.width * 0.62,
        y: 0,
        w: rect.width * 0.38,
        h: rect.height * 0.3,
      });
    }
    return { full: blocked, words: wordBlocked };
  }
  function groundFor(camera, rect) {
    armGroundListeners();
    const { els, canarySemantic, canaryMoon } = groundElements();
    const key = groundKey(camera, rect, els, canarySemantic, canaryMoon);
    if (!groundStale && groundCache && groundCache.key === key) {
      return { full: groundCache.full.slice(), words: groundCache.words.slice() };
    }
    const ground = sweepGround(rect);
    groundCache = { key, full: ground.full, words: ground.words };
    groundStale = false;
    return { full: ground.full.slice(), words: ground.words.slice() };
  }

  function layoutPlates(context) {
    const plates = state.plates;
    if (!plates.size) return;
    const camera = context.camera;
    const canvas = context.canvas || document.querySelector("canvas");
    if (!camera || !canvas || !camera.position) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dist = camera.position.length();
    const inVisit = document.documentElement.classList.contains(
      "hearth-centre-active",
    );
    /* The stated step-downs (labels overhaul, Dec 4, 2026):
     * explainers rest in the Years view — the years carry their
     * own labels, and every form's line stands in the panel
     * below the stage — and while the camera is travelling
     * (drag, glide, flight, ease): quiet during travel, back at
     * rest. Both are view rules stated here in the open, never a
     * silent absence: the panel carries the words whenever the
     * plates step down. Gate first (performance pass, Dec 5,
     * 2026): in a stepped-down state, in the visit, or inside
     * the plates' minimum distance, the seats loop below only
     * ever hid every plate — so hide them and return before
     * any ground is gathered. */
    const yearsView =
      document.querySelector("#sphere-mode-years")
        ?.getAttribute("aria-pressed") === "true";
    const travelling =
      globalThis.LivingTimeSphereCamera?.isAnimating?.() === true;
    /* Settle fade (Fault 5 cure): travel still rests the
     * plates for that frame, but standing is no longer
     * decided by the animating gate — the first settled pass
     * stamps the settle and the plates fade in over ~350ms,
     * the Equation plates' own law. */
    if (travelling) {
      plateSettle.travelSeen = true;
    } else if (plateSettle.travelSeen) {
      plateSettle.travelSeen = false;
      plateSettle.start = typeof performance !== "undefined" ? performance.now() : 0;
    }
    const plateOpacity = travelling
      ? 0
      : plateSettle.start
        ? Math.min(1, Math.max(0, ((typeof performance !== "undefined" ? performance.now() : 0) - plateSettle.start) / 350))
        : 1;
    const steppedDown = yearsView || travelling;
    if (steppedDown || dist < PLATE_MIN_DIST || inVisit) {
      for (const form of FORMS) {
        const plate = plates.get(form.id);
        if (plate) plate.style.display = "none";
      }
      return;
    }
    const ground = groundFor(camera, rect);
    const blocked = ground.full;
    const wordBlocked = ground.words;
    const THREE = context.THREE;
    const centreVector = new THREE.Vector3(0, 0, 0).project(camera);
    const centrePx = {
      x: ((centreVector.x + 1) / 2) * rect.width,
      y: ((1 - centreVector.y) / 2) * rect.height,
    };
    const projectPt = (x, y, z) => {
      const v = new THREE.Vector3(x, y, z).project(camera);
      if (v.z >= 1) return null;
      return {
        x: ((v.x + 1) / 2) * rect.width,
        y: ((1 - v.y) / 2) * rect.height,
      };
    };
    /* The form's own projected size (proximity law, Dec 5,
     * 2026): the cage by its projected radius, each ring by
     * the geometric mean of its rim's projected box — the
     * measure that falls as a ring turns edge-on. Computed
     * once per form per pass, from the same numbers the
     * forms are drawn with. */
    const sizeDate = selectedDate();
    const formSizePx = (form) => {
      if (form.id === "cage") {
        let radius = 0;
        for (const [x, y, z] of [
          [CAGE_RADIUS, 0, 0], [-CAGE_RADIUS, 0, 0],
          [0, CAGE_RADIUS, 0], [0, -CAGE_RADIUS, 0],
          [0, 0, CAGE_RADIUS], [0, 0, -CAGE_RADIUS],
        ]) {
          const p = projectPt(x, y, z);
          if (p) radius = Math.max(radius, Math.hypot(p.x - centrePx.x, p.y - centrePx.y));
        }
        return radius;
      }
      let world = null;
      if (form.id === "planets") {
        const el = planetElements(PLANET_BY_ID.saturn, sizeDate);
        world = ringPoints(el.nodeDeg, el.inclDeg, state.railR, 8);
      } else if (form.id === "moon-road") {
        world = ringPoints(moonNodeDeg(sizeDate), MOON_INCL_DEG, state.railR, 8);
      } else if (form.id === "sun-road") {
        world = ringPoints(0, 0, state.railR, 8);
      } else if (form.id === "equator") {
        world = [0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
          equatorRimPoint(a, state.railR),
        );
      } else if (form.id === "horizon") {
        const r = state.railR * HORIZON_FACTOR;
        world = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const rad = (a * Math.PI) / 180;
          return { x: r * Math.cos(rad), y: HORIZON_Y, z: r * Math.sin(rad) };
        });
      }
      if (!world) return 0;
      const projected = [];
      for (const p of world) {
        const q = projectPt(p.x, p.y, p.z);
        if (!q) return 0;
        projected.push(q);
      }
      return ringExtentPx(projected);
    };
    /* The stage-width cap (labels overhaul, Dec 4, 2026): at
     * most PLATE_CAP_PHONE plates stand at phone width, at most
     * PLATE_CAP_WIDE on wide stages. The rest wait in the panel
     * below, whose lines stand at every width now. This answers
     * the slot-starvation vanishing: a full day disclosure used
     * to block every candidate seat and take ALL the plates
     * down together, silently; now the nearest few stand by
     * rule, and the cap — not the crowd — decides. Under the
     * proximity law (Dec 5, 2026) the cap is filled
     * NEAREST-FIRST BY APPROACH — the keeper's distance to
     * each form — not by spread from the stage's centre: the
     * labels show when you get closer to where they are from. */
    const plateCap = rect.width <= 700 ? PLATE_CAP_PHONE : PLATE_CAP_WIDE;
    const seats = [];
    for (const form of FORMS) {
      const plate = plates.get(form.id);
      const anchor =
        form.id === "stars" ? state.brightestStarPoint : state.anchors.get(form.id);
      plate.style.display = "none";
      if (steppedDown || !anchor || dist < PLATE_MIN_DIST || inVisit) continue;
      const vector = new THREE.Vector3(anchor.x, anchor.y, anchor.z);
      const distToCam = vector.distanceTo(camera.position);
      vector.project(camera);
      if (vector.z >= 1 || distToCam <= 0.05) continue;
      const px = ((vector.x + 1) / 2) * rect.width;
      const py = ((1 - vector.y) / 2) * rect.height;
      const spread = Math.hypot(px - centrePx.x, py - centrePx.y);
      if (form.id !== "stars" && spread < PLATE_MIN_SPREAD_PX) continue;
      /* The proximity gate itself: band, nearness, and the
       * form's own size. A form outside its band, too far
       * from the camera, or too small to read keeps its
       * plate waiting in the panel — by rule, in the open. */
      const reveal = PLATE_REVEAL[form.id];
      if (reveal) {
        if (reveal.maxDist != null && dist > reveal.maxDist) continue;
        if (reveal.minDist != null && dist < reveal.minDist) continue;
        if (reveal.revealDist != null && distToCam > reveal.revealDist) continue;
        if (reveal.minRadiusPx != null && formSizePx(form) < reveal.minRadiusPx) continue;
        if (reveal.minExtentPx != null && formSizePx(form) < reveal.minExtentPx) continue;
      }
      seats.push({ form, plate, px, py, distToCam });
    }
    seats.sort((a, b) => a.distToCam - b.distToCam);
    let standingCount = 0;
    for (const seat of seats) {
      if (standingCount >= plateCap) break;
      const { form, plate, px, py } = seat;
      // Measure the plate's true box (it stands hidden above):
      // shown for the measure inside this same synchronous
      // pass, and rested again if no seat clears.
      plate.style.display = "";
      const w = plate.offsetWidth || 110;
      const h = plate.offsetHeight || 34;
      // The words' own box inside the plate, measured the
      // same moment (the difference of the two rects cancels
      // the plate's standing translate): the bare day
      // numerals must clear THIS box, not the plate's whole
      // frame — a numeral may share the corner, never the
      // words (Aaron's law, Dec 5, 2026).
      const wordsEl = plate.querySelector(".geometry-plate-words");
      let wordsBox = null;
      if (wordsEl) {
        const pr = plate.getBoundingClientRect();
        const wr = wordsEl.getBoundingClientRect();
        wordsBox = {
          dx: wr.left - pr.left,
          dy: wr.top - pr.top,
          w: wr.width,
          h: wr.height,
        };
      }
      let placed = false;
      for (const [rawX, rawY] of plateCandidates(px, py, w, h)) {
        const x = Math.max(
          4,
          Math.min(rect.width - w - 4, Math.round(rawX)),
        );
        const y = Math.max(
          4,
          Math.min(rect.height - h - 4, Math.round(rawY)),
        );
        const box = { x, y, w, h };
        /* The portrayal tie (proximity law): a seat beyond
         * PLATE_TIE_PX of the form's own anchor is not
         * offered — a plate exiled across the stage is not
         * visibly tied to its thing. The corner seats the
         * overhaul added are withdrawn on the same law: if
         * no in-reach seat clears the ground, the plate
         * rests and its line stands in the panel below. */
        if (boxGapPx(px, py, box) > PLATE_TIE_PX) continue;
        if (!plateBoxClear(box, blocked)) continue;
        if (wordsBox) {
          const wb = {
            x: box.x + wordsBox.dx,
            y: box.y + wordsBox.dy,
            w: wordsBox.w,
            h: wordsBox.h,
          };
          if (!plateBoxClear(wb, wordBlocked)) continue;
        }
        plate.style.transform = `translate(${x}px, ${y}px)`;
        plate.style.opacity = String(plateOpacity);
        blocked.push(box);
        standingCount += 1;
        placed = true;
        break;
      }
      if (!placed) plate.style.display = "none";
    }
  }

  const extension = {
    id: "sphere-geometry",
    metadata: {
      name: "Sphere Geometry",
      version: "1",
      description:
        "The Sphere's working geometry: the cage, the planets' roads, the Moon's road, the three great planes, and the stars at their real places.",
    },
    mount(context) {
      if (!context?.THREE || !context?.scene) return;
      if (!state.group) {
        context.scene.add(buildGroup(context.THREE));
      }
      buildPlates(context.container);
      ensureSkyGlobals();
    },
    render(context) {
      if (!state.group) return;
      const date = selectedDate();
      const dayKey = date.toISOString().slice(0, 10);
      if (dayKey !== state.dayKey) rebuildRoads(context.THREE, date);
      if (!state.starsBuilt && buildStars(context.THREE)) {
        state.group.add(state.starsGroup);
      }
      if (state.moonBead) seatMoonBead(date);
      if (!state.planetLayer && context.scene) {
        state.planetLayer =
          context.scene.getObjectByName("planetary-ecliptic-layer") || null;
      }
      const planetsVisible = context.visibleLayers?.planets !== false;
      if (state.roadsGroup) state.roadsGroup.visible = planetsVisible;
      if (planetsVisible) seatPlanetMarkers(date);
      const inVisit = document.documentElement.classList.contains(
        "hearth-centre-active",
      );
      if (state.cage) state.cage.visible = !inVisit;
      if (state.cageMaterial) {
        const dist = context.camera?.position?.length?.() || 0;
        state.cageMaterial.opacity = dist >= 4.25 ? 0.5 : 1;
      }
      layoutPlates(context);
    },
    semanticTargets(context) {
      if (!state.group) return [];
      const date = selectedDate();
      const targets = FORMS.map((form, index) => {
        const anchor =
          form.id === "stars"
            ? state.brightestStarPoint
            : state.anchors.get(form.id);
        if (!anchor) return null;
        return {
          id: `geometry-${form.id}`,
          kind: "sphere-geometry",
          name: form.name,
          detail: form.job,
          worldX: anchor.x,
          worldY: anchor.y,
          worldZ: anchor.z,
          priority: 52 + index,
          showDistance: 8,
          detailDistance: 3.4,
        };
      }).filter(Boolean);
      for (const planet of PLANETS) {
        const elements = planetElements(planet, date);
        const anchor = markerSeat(
          elements.nodeDeg + 90,
          elements.nodeDeg,
          elements.inclDeg,
          state.railR,
        );
        const line = planetRoadLine(planet);
        targets.push({
          id: `geometry-${line.id}`,
          kind: "sphere-geometry",
          name: line.name,
          detail: line.job,
          worldX: anchor.x,
          worldY: anchor.y,
          worldZ: anchor.z,
          priority: 50,
          showDistance: 8,
          detailDistance: 3.4,
        });
      }
      return targets;
    },
    dispose() {
      if (state.group?.parent) state.group.parent.remove(state.group);
      state.group?.traverse?.((child) => {
        child.geometry?.dispose?.();
        child.material?.dispose?.();
      });
      state.plateLayer?.remove();
      state.plates.clear();
      state.plateLayer = null;
      state.group = null;
      state.cage = null;
      state.roadsGroup = null;
      state.starsGroup = null;
      state.starsBuilt = false;
      state.planetLayer = null;
    },
  };

  function panelLines() {
    const lines = [
      { name: FORM_BY_ID.cage.name, job: FORM_BY_ID.cage.job },
      ...PLANETS.map((planet) => {
        const line = planetRoadLine(planet);
        return { name: line.name, job: line.job };
      }),
      { name: FORM_BY_ID["moon-road"].name, job: FORM_BY_ID["moon-road"].job },
      { name: FORM_BY_ID["sun-road"].name, job: FORM_BY_ID["sun-road"].job },
      { name: FORM_BY_ID.equator.name, job: FORM_BY_ID.equator.job },
      { name: FORM_BY_ID.horizon.name, job: FORM_BY_ID.horizon.job },
      {
        name: FORM_BY_ID.stars.name,
        job: 'the bright stars at their real places; <span data-geometry-star-count>their count still settling</span> of them stand here, every one bright enough to see with the naked eye on a clear night (magnitude 2.9 or brighter)',
      },
    ];
    return lines;
  }

  function mountPanel() {
    const caption = document.querySelector(".sphere-rebuild-caption");
    if (!caption) return false;
    if (caption.querySelector(".sphere-geometry-panel")) return true;
    const section = document.createElement("section");
    section.className = "sphere-geometry-panel";
    section.setAttribute("aria-label", "The Sphere's working geometry");
    const title = document.createElement("p");
    title.className = "sphere-geometry-title";
    title.textContent = "The Working Geometry";
    const note = document.createElement("p");
    note.className = "sphere-geometry-note";
    note.textContent =
      "The Sphere stands inside a working frame. Every form here is drawn from the same numbers the Sphere already keeps, and each one carries its job.";
    const list = document.createElement("ul");
    list.className = "sphere-geometry-lines";
    for (const line of panelLines()) {
      const item = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = `${line.name} · `;
      const span = document.createElement("span");
      span.innerHTML = line.job;
      item.append(strong, span);
      list.appendChild(item);
    }
    section.append(title, note, list);
    caption.appendChild(section);
    if (state.starCount) {
      const slot = section.querySelector("[data-geometry-star-count]");
      if (slot) slot.textContent = String(state.starCount);
    }
    return true;
  }

  function tryRegister() {
    if (state.registered) return true;
    const host = globalThis.LivingTimeSphereExtensionHost;
    if (!host?.register) return false;
    host.register(extension);
    state.registered = true;
    return true;
  }

  function boot() {
    tryRegister();
    let tries = 0;
    const timer = setInterval(() => {
      tries += 1;
      const registered = tryRegister();
      const panelled = mountPanel();
      if ((registered && panelled) || tries > 40) clearInterval(timer);
    }, 250);
  }

  return Object.freeze({
    CAGE_RADIUS,
    CAGE_TUBE,
    CAGE_MERIDIANS,
    CAGE_LATITUDE_Y,
    RAIL_FACTOR,
    PLANETS,
    MOON_INCL_DEG,
    MOON_NODE_BASE,
    MOON_NODE_RATE,
    OBLIQUITY_DEG,
    EQUATOR_TILT_DEG,
    HORIZON_Y,
    HORIZON_FACTOR,
    STAR_RADIUS,
    STAR_MAG_LIMIT,
    FORMS,
    cageLatitudeRadius,
    cageMeridianAngle,
    railRadius,
    daysSinceJ2000,
    planetElements,
    moonNodeDeg,
    planeLatitudeDeg,
    spherePoint,
    ringPoints,
    markerSeat,
    equatorRimPoint,
    equatorialToEcliptic,
    starPoint,
    brightStars,
    plateCandidates,
    plateBoxClear,
    PLATE_TIE_PX,
    PLATE_REVEAL,
    ringExtentPx,
    boxGapPx,
    planetRoadLine,
    extension,
    boot,
  });
});
