/**
 * Instrument Viz — the Sphere as the heart of the Instrument room.
 *
 * Direction: Aaron, Dec 5, 2026 — "Can we bring the visualization
 * into this but with the sphere also?… I want to make the
 * visualization thing ten times better."
 *
 * THE R1.7 LINE, plainly: this is the experience's OWN rendering.
 * The protected Living Time Sphere instrument (the Observatory and
 * its module stack) is not touched, not seated, and not re-skinned
 * here. This canvas reads the same calendar authority —
 * PatternCalendar.fromCivilDate at the visitor's midnight boundary,
 * the identical call the homepage hero makes — and keeps the same
 * fixtures: 364 days, 13 Moons of 28, today in gold, the Hearth at
 * the centre. Two renderings, one calendar.
 *
 * What the ten-times budget bought (itemized in the checkpoint):
 * depth (an inclined ring, depth-sorted, drawn in two passes around
 * the Hearth's light), light (the Hearth as a real light source in
 * the drawing; gate states legible as brightness), motion with
 * meaning (the breath breathes the field; a sounding carrier is a
 * standing wave whose speed maps its true frequency; blends add
 * light where they overlap; the hold sustains; the release fades on
 * the Sphere itself), the Spark alive at its seat and travelling to
 * the working factor, the five factor forms of the Living Equation
 * standing lit around the Hearth, and a quality governor that steps
 * the drawing down in named stages rather than letting the frame
 * rate fall.
 *
 * The pure functions (buildRingModel, factorForms, wavePoint,
 * carrierWave, nextQuality, todayFromCalendar) carry no DOM
 * dependency and are unit-tested in tests/instrument-viz.test.js.
 * The browser layer is a canvas renderer fed by a snapshot the
 * Instrument Face assembles (instrument-face.js); this module owns
 * no session state and writes nothing anywhere.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexInstrumentViz = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "instrument-viz/1.0.0";

    /* The five factors of the Living Equation, in order, each with
       its own light. Consciousness is not a form: it is the frame,
       the keeper's own awareness over all five. */
    const FACTORS = Object.freeze([
      Object.freeze({ key: "energy", factor: "Energy", color: "#f2b04a" }),
      Object.freeze({ key: "information", factor: "Information", color: "#57c7c2" }),
      Object.freeze({ key: "intention", factor: "Intention", color: "#efe9dc" }),
      Object.freeze({ key: "memory", factor: "Memory", color: "#7d9bdb" }),
      Object.freeze({ key: "flow", factor: "Flow", color: "#8fd07a" })
    ]);

    /* The renderer's Moon tints, mirrored from the homepage hero's
       mirrored data (LivingTimeSphereRenderer's mineral lunar
       tints, verbatim there and here). */
    const MOON_COLORS = Object.freeze([
      "#89a7a1", "#879fb2", "#978da8", "#aaa486", "#b8a77d",
      "#ae8378", "#8ca087", "#82a3a4", "#918ba4", "#ad9276",
      "#859cad", "#809b92", "#ad907e"
    ]);

    const COLOR_TODAY = "#ffd700";
    const COLOR_RING = "#334466";
    const COLOR_DAY = "#5f7186";
    const COLOR_DAY_EDGE = "#9db8cc";

    const DAYS_IN_YEAR = 364;
    const DAYS_IN_MOON = 28;
    const MOONS_IN_YEAR = 13;

    /* The Spark's standing seat: lower-left of the stage. In this
       module's angle measure (0 at the top, clockwise), lower-left
       outside the ring is 225 degrees. */
    const SPARK_SEAT_ANGLE = (225 * Math.PI) / 180;
    const SPARK_SEAT_RADIUS = 1.24;

    /* ------------------------- pure helpers ------------------------- */

    function clamp01(value) {
      const n = Number(value);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(1, n));
    }

    /** The angle of a Pattern Day on the ring: day 1 at the top,
        the year running clockwise. */
    function dayAngle(day) {
      const d = Math.max(1, Math.min(DAYS_IN_YEAR, Math.floor(Number(day) || 1)));
      return ((d - 1) / DAYS_IN_YEAR) * Math.PI * 2;
    }

    /** The angle of the i-th factor form on the inner pentagon. */
    function factorAngle(index) {
      const i = Math.max(0, Math.min(FACTORS.length - 1, Math.floor(Number(index) || 0)));
      return (i / FACTORS.length) * Math.PI * 2;
    }

    /**
     * The ring model: 364 day cells and 13 Moon sectors, computed
     * from the calendar's own arithmetic (28-day Moons in order).
     * Pure data; the renderer projects it.
     */
    function buildRingModel() {
      const days = [];
      for (let day = 1; day <= DAYS_IN_YEAR; day += 1) {
        const moon = Math.floor((day - 1) / DAYS_IN_MOON) + 1;
        const moonDay = day - (moon - 1) * DAYS_IN_MOON;
        days.push(Object.freeze({
          day,
          moon,
          moonDay,
          angle: dayAngle(day),
          anchor: [1, 7, 14, 21, 28].includes(moonDay),
          moonEdge: moonDay === 1 || moonDay === DAYS_IN_MOON
        }));
      }

      const moons = [];
      for (let moon = 1; moon <= MOONS_IN_YEAR; moon += 1) {
        const first = (moon - 1) * DAYS_IN_MOON + 1;
        const last = moon * DAYS_IN_MOON;
        moons.push(Object.freeze({
          moon,
          firstDay: first,
          lastDay: last,
          startAngle: dayAngle(first),
          endAngle: dayAngle(last) + (Math.PI * 2) / DAYS_IN_YEAR,
          centerAngle: (dayAngle(first) + dayAngle(last)) / 2,
          color: MOON_COLORS[moon - 1]
        }));
      }

      return Object.freeze({
        days: Object.freeze(days),
        moons: Object.freeze(moons)
      });
    }

    /** The five factor forms: position and light for each. */
    function factorForms() {
      return FACTORS.map((f, i) => Object.freeze({
        ...f,
        index: i,
        angle: factorAngle(i),
        radius: 0.52
      }));
    }

    /**
     * A carrier's wave: how its standing wave is drawn. The lobe
     * count and the wave's speed map the carrier's TRUE frequency
     * on a log scale, so a higher carrier visibly runs faster and
     * finer than a lower one. The gate is legibility: full sounds
     * bright, reduced at half light, held does not sound at all.
     */
    function carrierWave(carrier) {
      if (!carrier || carrier.hz == null || carrier.hz === "") return null;
      if (!Number.isFinite(Number(carrier.hz))) return null;
      const hz = Math.max(20, Math.min(2200, Number(carrier.hz)));
      const gate = carrier.gate === "reduced" ? "reduced" : carrier.gate === "held" ? "held" : "full";
      const level = clamp01((Number(carrier.level) || 0) / 100);

      if (gate === "held" || level <= 0) {
        return Object.freeze({ hz, gate, level: 0, lobes: 0, speed: 0, alpha: 0, sounding: false });
      }

      const octaves = Math.log2(hz / 54); // 54 Hz doubles to 432 in three octaves
      return Object.freeze({
        hz,
        gate,
        level,
        lobes: Math.max(4, Math.round(6 * octaves)),
        speed: 0.5 + 0.45 * Math.max(0, octaves),
        alpha: level * (gate === "reduced" ? 0.45 : 0.85),
        sounding: true
      });
    }

    /** One point of a carrier's standing wave. */
    function wavePoint(wave, theta, tSeconds, baseRadius) {
      if (!wave || !wave.sounding) return baseRadius;
      const drift = Math.sin(wave.lobes * theta - tSeconds * wave.speed * Math.PI);
      const breathe = 0.6 + 0.4 * Math.sin(theta * 2 + tSeconds * 0.7);
      return baseRadius * (1 + 0.016 * wave.level * drift * breathe + 0.006 * wave.level * Math.sin(theta * wave.lobes * 2 + tSeconds * wave.speed * 2.1));
    }

    /**
     * The quality governor's decision. Frame time in, the next
     * quality out: above 26 ms the drawing steps down at once;
     * below 11 ms it may step back up (the browser adds the
     * patience — a sustained good stretch — before honouring an
     * up-step, so the quality never hunts).
     */
    function nextQuality(emaMs, current) {
      const q = Math.max(0, Math.min(2, Math.floor(Number(current) || 0)));
      if (!Number.isFinite(Number(emaMs))) return q;
      if (emaMs > 26) return Math.max(0, q - 1);
      if (emaMs < 11) return Math.min(2, q + 1);
      return q;
    }

    const QUALITY_STAGES = Object.freeze([
      Object.freeze({
        name: "light",
        dprCap: 1,
        tickMode: "dots",
        wavePoints: 72,
        glowPasses: 0,
        numerals: "none"
      }),
      Object.freeze({
        name: "medium",
        dprCap: 1.5,
        tickMode: "ticks",
        wavePoints: 120,
        glowPasses: 1,
        numerals: "anchors"
      }),
      Object.freeze({
        name: "full",
        dprCap: 2,
        tickMode: "ticks",
        wavePoints: 180,
        glowPasses: 2,
        numerals: "anchors"
      })
    ]);

    /**
     * Today's coordinate through the site's own calendar path —
     * the identical call the homepage hero makes (the visitor's
     * timezone, the midnight boundary).
     */
    function todayFromCalendar(calendar, now = new Date(), zoneOverride = null) {
      if (!calendar || typeof calendar.fromCivilDate !== "function") return null;

      let zone = zoneOverride || "UTC";
      if (!zoneOverride) {
        try {
          zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        } catch {
          zone = "UTC";
        }
      }

      let iso = null;
      try {
        const parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: zone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit"
        }).formatToParts(now);
        const get = type => (parts.find(p => p.type === type) || {}).value;
        const y = get("year"), m = get("month"), d = get("day");
        if (y && m && d) iso = `${y}-${m}-${d}`;
      } catch {
        iso = null;
      }
      if (!iso) iso = now.toISOString().slice(0, 10);

      try {
        const mapped = calendar.fromCivilDate({ date: now.getTime(), timeZone: zone, boundaryMode: "sunset" });
        if (!mapped) return null;
        return Object.freeze({
          insideCountedYear: Boolean(mapped.insideCountedYear),
          isDayOutOfTime: Boolean(mapped.isDayOutOfTime),
          patternDay: mapped.insideCountedYear ? mapped.dayOfPatternYear : null,
          moon: mapped.insideCountedYear ? mapped.moon : null,
          moonDay: mapped.insideCountedYear ? mapped.day : null
        });
      } catch {
        return null;
      }
    }

    function coordinateText(today) {
      if (!today) return "";
      if (today.insideCountedYear) {
        return `Moon ${today.moon} · Day ${today.moonDay} · Pattern Day ${today.patternDay}`;
      }
      if (today.isDayOutOfTime) return "Day Out of Time · the year turns";
      return "";
    }

    /* ------------------------- browser layer ------------------------- */

    const TILT = 0.55; // the disc's inclination: depth you can see

    function project(cx, cy, radius, angle) {
      // angle: 0 at top, clockwise. Depth: +1 far (top), -1 near.
      const depth = Math.cos(angle);
      const x = cx + radius * Math.sin(angle);
      const y = cy - radius * Math.cos(angle) * TILT;
      const nearness = (1 - depth) / 2; // 0 far, 1 near
      return { x, y, depth, nearness };
    }

    function mount(canvas, getSnapshot) {
      if (!canvas || typeof getSnapshot !== "function") return null;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      const model = buildRingModel();
      const forms = factorForms();

      const reducedMotion =
        typeof window !== "undefined" &&
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      let width = 0;
      let height = 0;
      let quality = 2;
      let emaMs = 16;
      let goodSince = 0;
      let rafId = 0;
      let running = false;
      let visible = true;
      let sparkPos = null; // {angle, radius} eased
      let lastFrameAt = 0;

      function resize() {
        const stage = QUALITY_STAGES[quality];
        const dpr = Math.min(window.devicePixelRatio || 1, stage.dprCap);
        const rect = canvas.getBoundingClientRect();
        width = Math.max(50, rect.width);
        height = Math.max(50, rect.height);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function hexToRgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }

      function rgba(hex, alpha) {
        const [r, g, b] = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
      }

      function draw(snapshot, t) {
        const cx = width / 2;
        const cy = height / 2;
        const R = Math.min(width * 0.44, height * 0.62);

        ctx.clearRect(0, 0, width, height);

        const stage = QUALITY_STAGES[quality];
        const breath = snapshot.breath || null;
        const breathLevel = breath ? breath.level : 0;
        const release = snapshot.releaseLevel == null ? 1 : Math.max(0, Math.min(1, snapshot.releaseLevel));
        const settle = clamp01(snapshot.settle || 0);

        /* ---- the Hearth's light, cast first so the far ring
                stands in front of its own glow ---- */
        const hearthR = R * (0.16 + 0.05 * breathLevel + 0.02 * settle);
        const castR = R * (0.95 + 0.1 * breathLevel);
        const cast = ctx.createRadialGradient(cx, cy, hearthR * 0.4, cx, cy, castR);
        cast.addColorStop(0, `rgba(255, 190, 92, ${0.5 * release})`);
        cast.addColorStop(0.35, `rgba(240, 150, 70, ${0.18 * release})`);
        cast.addColorStop(1, "rgba(240, 150, 70, 0)");
        ctx.fillStyle = cast;
        ctx.beginPath();
        ctx.ellipse(cx, cy, castR, castR * TILT, 0, 0, Math.PI * 2);
        ctx.fill();

        const drawTicks = (pass) => {
          // pass: 'back' (far, cos>0) or 'front' (near)
          if (stage.tickMode === "dots") {
            for (const cell of model.days) {
              const p = project(cx, cy, R, cell.angle);
              const isBack = p.depth > 0;
              if ((pass === "back") !== isBack) continue;
              const isToday = snapshot.today && snapshot.today.patternDay === cell.day;
              ctx.fillStyle = isToday
                ? COLOR_TODAY
                : rgba(cell.moonEdge ? COLOR_DAY_EDGE : COLOR_DAY, 0.35 + 0.6 * p.nearness);
              ctx.beginPath();
              ctx.arc(p.x, p.y, isToday ? 3.4 : cell.anchor ? 1.9 : 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
            return;
          }
          if (stage.tickMode === "sectors") {
            for (const moon of model.moons) {
              ctx.beginPath();
              const steps = 24;
              for (let i = 0; i <= steps; i++) {
                const a = moon.startAngle + (moon.endAngle - moon.startAngle) * (i / steps);
                const p = project(cx, cy, R, a);
                const isBack = p.depth > 0;
                if ((pass === "back") !== isBack) continue;
                if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
              }
              ctx.strokeStyle = rgba(moon.color, pass === "back" ? 0.35 : 0.7);
              ctx.lineWidth = 3;
              ctx.stroke();
            }
            return;
          }
          for (const cell of model.days) {
            const p = project(cx, cy, R, cell.angle);
            const isBack = p.depth > 0;
            if ((pass === "back") !== isBack) continue;
            const isToday = snapshot.today && snapshot.today.patternDay === cell.day;
            const size = (cell.anchor ? 2.6 : 1.5) * (0.7 + 0.55 * p.nearness);
            ctx.fillStyle = isToday
              ? COLOR_TODAY
              : rgba(cell.moonEdge ? COLOR_DAY_EDGE : COLOR_DAY, 0.3 + 0.65 * p.nearness);
            ctx.beginPath();
            ctx.arc(p.x, p.y, isToday ? size * 1.7 : size, 0, Math.PI * 2);
            ctx.fill();
            if (isToday) {
              ctx.strokeStyle = rgba(COLOR_TODAY, 0.55 + 0.3 * Math.sin(t * 2.2));
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(p.x, p.y, size * 3.1, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        };

        const drawMoonArcs = (pass) => {
          for (const moon of model.moons) {
            const isTodayMoon = snapshot.today && snapshot.today.moon === moon.moon;
            ctx.beginPath();
            const steps = 28;
            let started = false;
            for (let i = 0; i <= steps; i++) {
              const a = moon.startAngle + (moon.endAngle - moon.startAngle) * (i / steps);
              const p = project(cx, cy, R * 0.9, a);
              const isBack = p.depth > 0;
              if ((pass === "back") !== isBack) { started = false; continue; }
              if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
            }
            ctx.strokeStyle = rgba(moon.color, (pass === "back" ? 0.3 : 0.62) * (isTodayMoon ? 1.5 : 1));
            ctx.lineWidth = isTodayMoon ? 3.4 : 2;
            ctx.stroke();
          }
        };

        /* ---- far side of the disc ---- */
        drawMoonArcs("back");
        drawTicks("back");

        /* ---- carrier waves: light added to light, so a blend
                brightens where its waves cross — interference
                you can see ---- */
        const waves = (snapshot.carriers || []).map(carrierWave).filter(Boolean);
        if (waves.some(w => w.sounding)) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          waves.forEach((wave, i) => {
            if (!wave.sounding) return;
            const baseR = R * [0.8, 0.72, 0.64][Math.min(i, 2)];
            ctx.beginPath();
            const points = stage.wavePoints;
            for (let j = 0; j <= points; j++) {
              const theta = (j / points) * Math.PI * 2;
              const r = wavePoint(wave, theta, t, baseR);
              const p = project(cx, cy, r, theta);
              if (j === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            }
            ctx.closePath();
            ctx.strokeStyle = `rgba(150, 200, 255, ${wave.alpha * release})`;
            ctx.lineWidth = 1.6;
            ctx.stroke();
          });
          ctx.restore();
        }
        // Held carriers: a dim marker at the rim — held, not hidden.
        waves.forEach((wave, i) => {
          if (wave.sounding) return;
          const a = (i / Math.max(1, waves.length)) * Math.PI * 0.8 + 2.4;
          const p = project(cx, cy, R * 1.06, a);
          ctx.fillStyle = "rgba(160, 170, 190, 0.4)";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
        });

        /* ---- the factor forms around the Hearth ---- */
        for (const form of forms) {
          const p = project(cx, cy, R * form.radius, form.angle);
          const lit = snapshot.activeFactor === form.index;
          const done = Array.isArray(snapshot.factorDone) && snapshot.factorDone[form.index];
          const glow = lit ? 0.95 : done ? 0.55 : 0.16;
          const fr = R * (lit ? 0.055 : 0.042) * (0.8 + 0.4 * p.nearness);
          if (stage.glowPasses > 0 && (lit || done)) {
            const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, fr * 3.2);
            g.addColorStop(0, rgba(form.color, 0.5 * glow));
            g.addColorStop(1, rgba(form.color, 0));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(p.x, p.y, fr * 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = rgba(form.color, 0.25 + 0.65 * glow);
          ctx.fillRect(-fr, -fr, fr * 2, fr * 2);
          ctx.strokeStyle = rgba(form.color, 0.4 + 0.6 * glow);
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-fr, -fr, fr * 2, fr * 2);
          ctx.restore();
        }

        /* ---- the Hearth itself ---- */
        const hg = ctx.createRadialGradient(cx, cy, 1, cx, cy, hearthR * 2.4);
        hg.addColorStop(0, `rgba(255, 246, 220, ${0.95 * release})`);
        hg.addColorStop(0.4, `rgba(255, 196, 96, ${0.8 * release})`);
        hg.addColorStop(1, "rgba(255, 140, 60, 0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(cx, cy, hearthR * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255, 252, 240, ${0.95 * release})`;
        ctx.beginPath();
        ctx.arc(cx, cy, hearthR * 0.42, 0, Math.PI * 2);
        ctx.fill();

        /* ---- the breath, travelling the disc ---- */
        if (breath) {
          const pr = R * (0.2 + 0.78 * breath.progress);
          ctx.beginPath();
          ctx.ellipse(cx, cy, pr, pr * TILT, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 226, 160, ${0.35 * (breath.phase === "hold" ? 0.5 : 1)})`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        /* ---- the hold, counted on the rim ---- */
        if (snapshot.holdProgress != null) {
          ctx.beginPath();
          const steps = 60;
          const upto = Math.floor(steps * Math.max(0, Math.min(1, snapshot.holdProgress)));
          for (let i = 0; i <= upto; i++) {
            const p = project(cx, cy, R * 1.1, (i / steps) * Math.PI * 2);
            if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
          }
          ctx.strokeStyle = "rgba(255, 215, 0, 0.75)";
          ctx.lineWidth = 2.4;
          ctx.stroke();
        }

        /* ---- near side of the disc ---- */
        drawMoonArcs("front");
        drawTicks("front");

        /* ---- the Spark, alive at its seat ---- */
        const targetAngle =
          snapshot.sparkAt != null && snapshot.activeFactor != null
            ? factorAngle(snapshot.activeFactor)
            : SPARK_SEAT_ANGLE;
        const targetRadius =
          snapshot.sparkAt != null && snapshot.activeFactor != null
            ? 0.72
            : SPARK_SEAT_RADIUS;
        if (!sparkPos) sparkPos = { angle: SPARK_SEAT_ANGLE, radius: SPARK_SEAT_RADIUS };
        // Ease along the shortest arc.
        let da = targetAngle - sparkPos.angle;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        sparkPos.angle += da * 0.045;
        sparkPos.radius += (targetRadius - sparkPos.radius) * 0.045;

        const sp = project(cx, cy, R * sparkPos.radius, sparkPos.angle);
        const hue = Number.isFinite(Number(snapshot.sparkHue)) ? Number(snapshot.sparkHue) : 43;
        const excite = clamp01(snapshot.sparkExcite || 0);
        const pulse = 0.75 + 0.25 * Math.sin(t * (1.6 + settle * 1.4));
        const sr = R * 0.035 * (1 + 0.35 * excite) * pulse + 3;
        if (stage.glowPasses > 0) {
          const sg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sr * 4);
          sg.addColorStop(0, `hsla(${hue}, 92%, 72%, ${0.55 + 0.3 * excite})`);
          sg.addColorStop(1, `hsla(${hue}, 92%, 72%, 0)`);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sr * 4, 0, Math.PI * 2);
          ctx.fill();
        }
        if (excite > 0.03) {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sr * (1.6 + (1 - excite) * 3.2), 0, Math.PI * 2);
          ctx.strokeStyle = `hsla(${hue}, 92%, 78%, ${excite * 0.7})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.fillStyle = `hsl(${hue}, 95%, 80%)`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      function frame(nowMs) {
        if (!running) return;
        rafId = window.requestAnimationFrame(frame);
        if (!visible || document.hidden) return;

        // The room changes shape as modes switch (the Sphere
        // stands tall at rest, smaller over the work): refit the
        // drawing to the canvas's true size whenever it moves.
        const rect = canvas.getBoundingClientRect();
        if (Math.abs(rect.width - width) > 1 || Math.abs(rect.height - height) > 1) {
          resize();
        }

        const t = nowMs / 1000;
        const snapshot = getSnapshot() || {};

        if (reducedMotion) {
          draw(snapshot, 0);
          running = false;
          return;
        }

        draw(snapshot, t);

        // The governor: measure, remember, step with patience.
        if (lastFrameAt) {
          const dt = nowMs - lastFrameAt;
          if (dt > 0 && dt < 250) {
            emaMs = emaMs * 0.92 + dt * 0.08;
            const wanted = nextQuality(emaMs, quality);
            if (wanted < quality) {
              quality = wanted;
              goodSince = 0;
              resize();
            } else if (wanted > quality) {
              if (!goodSince) goodSince = nowMs;
              if (nowMs - goodSince > 4000) {
                quality = wanted;
                goodSince = 0;
                resize();
              }
            } else {
              goodSince = 0;
            }
          }
        }
        lastFrameAt = nowMs;
      }

      function start() {
        if (running) return;
        running = true;
        lastFrameAt = 0;
        resize();
        rafId = window.requestAnimationFrame(frame);
      }

      function stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
      }

      function redrawStill() {
        resize();
        draw(getSnapshot() || {}, 0);
      }

      resize();
      if (reducedMotion) {
        draw(getSnapshot() || {}, 0);
      }

      const onResize = () => {
        resize();
        if (reducedMotion) draw(getSnapshot() || {}, 0);
      };
      window.addEventListener("resize", onResize, { passive: true });

      let io = null;
      if (typeof IntersectionObserver === "function") {
        io = new IntersectionObserver(entries => {
          visible = entries.some(e => e.isIntersecting);
          if (visible && !reducedMotion) start();
          else if (!visible) stop();
        }, { threshold: 0.02 });
        io.observe(canvas);
      } else if (!reducedMotion) {
        start();
      }

      return Object.freeze({
        start,
        stop,
        redrawStill,
        quality: () => quality,
        emaMs: () => Math.round(emaMs * 10) / 10,
        destroy() {
          stop();
          if (io) io.disconnect();
          window.removeEventListener("resize", onResize);
        }
      });
    }

    return Object.freeze({
      VERSION,
      FACTORS,
      MOON_COLORS,
      DAYS_IN_YEAR,
      SPARK_SEAT_ANGLE,
      SPARK_SEAT_RADIUS,
      QUALITY_STAGES,

      clamp01,
      dayAngle,
      factorAngle,
      buildRingModel,
      factorForms,
      carrierWave,
      wavePoint,
      nextQuality,
      todayFromCalendar,
      coordinateText,

      mount
    });
  }
);
