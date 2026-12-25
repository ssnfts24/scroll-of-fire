
    (() => {
      "use strict";

      const $ = (s, r = document) => r.querySelector(s);
      const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
      const on = (el, ev, fn, opt) => el && el.addEventListener(ev, fn, opt);

      const store = {
        get(k, fb) {
          try {
            const raw = localStorage.getItem(k);
            return raw ? JSON.parse(raw) : fb;
          } catch {
            return fb;
          }
        },
        set(k, v) {
          try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
        }
      };

      function toast(msg) {
        const el = document.createElement("div");
        el.textContent = msg;
        Object.assign(el.style, {
          position: "fixed",
          left: "50%",
          bottom: "22px",
          transform: "translateX(-50%)",
          background: "#0e131c",
          color: "#e6f9ff",
          padding: "9px 13px",
          border: "1px solid #2a3242",
          borderRadius: "12px",
          boxShadow: "0 10px 28px rgba(0,0,0,.35)",
          zIndex: 99999,
          opacity: 0,
          transition: "opacity .2s"
        });
        document.body.appendChild(el);
        requestAnimationFrame(() => { el.style.opacity = 1; });
        setTimeout(() => {
          el.style.opacity = 0;
          setTimeout(() => el.remove(), 250);
        }, 1700);
      }

      $("#yr") && ($("#yr").textContent = new Date().getFullYear());

      /* Tabs */
      const tabs = () => $$(".tab");
      const pills = () => $$(".pill-rail .pill[data-tab]");

      function switchTo(id, opts = {}) {
        const panel = $("#tab-" + id);
        if (!panel) return toast("Missing section: " + id);

        tabs().forEach(t => t.classList.toggle("active", t.id === "tab-" + id));

        pills().forEach(p => {
          const active = p.dataset.tab === id;
          p.classList.toggle("active", active);
          p.setAttribute("aria-selected", active ? "true" : "false");
          p.setAttribute("tabindex", active ? "0" : "-1");
        });

        const pill = pills().find(p => p.dataset.tab === id);
        if (pill) {
          pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
          if (!opts.fromHash) pill.focus({ preventScroll: true });
        }

        store.set("sof_last_tab", id);
        if (!opts.noHash) history.replaceState(null, "", "#tab=" + id);
      }

      window.switchTo = switchTo;

      pills().forEach(p => on(p, "click", () => switchTo(p.dataset.tab)));
      $$("[data-go]").forEach(b => on(b, "click", () => switchTo(b.dataset.go)));

      const rail = $("#pillRail");
      const prev = $("#tabsPrev");
      const next = $("#tabsNext");

      function updateChevrons() {
        if (!rail || !prev || !next) return;
        prev.disabled = rail.scrollLeft <= 4;
        next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
      }

      on(prev, "click", () => rail.scrollBy({ left: -rail.clientWidth * .75, behavior: "smooth" }));
      on(next, "click", () => rail.scrollBy({ left: rail.clientWidth * .75, behavior: "smooth" }));
      on(rail, "scroll", updateChevrons, { passive: true });
      updateChevrons();

      on(window, "hashchange", () => {
        const m = location.hash.match(/tab=([a-z0-9_-]+)/i);
        if (m) switchTo(m[1], { fromHash: true, noHash: true });
      });

      /* Audio Engine */
      let audioCtx = null;
      let master = null;
      let leftOsc = null;
      let rightOsc = null;
      let layerOscs = [];
      let seqTimer = null;

      let activeFreq = 432;
      let activeVolume = store.get("sof_carrier_volume_v3", 28) / 100;
      let visualPower = store.get("sof_visual_power_v3", 115) / 100;
      let playing = false;
      let sequenceRunning = false;

      const HARMONIC_PRESETS = {
        single: [1],
        octave: [1, 2],
        fifth: [1, 1.5],
        triad: [1, 1.25, 1.5],
        deep: [0.5, 1, 2],
        crown: [1, 2, 3],
        field: [0.5, 1, 1.5, 2]
      };

      const SEQUENCES = {
        ground: [144, 432],
        heart: [432, 528],
        clear: [369, 741],
        ascend: [432, 528, 741, 963],
        trinity: [369, 432, 963],
        solar: [144, 369, 528],
        remnant: [144, 369, 432, 528, 963, 432]
      };

      function volumeToGain(percent) {
        const p = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
        return Math.pow(p, 2) * 0.42;
      }

      function getAudio() {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          master = audioCtx.createGain();
          master.gain.value = volumeToGain(activeVolume * 100);
          master.connect(audioCtx.destination);
        }
        return audioCtx;
      }

      function stopTone() {
        try { leftOsc && leftOsc.stop(); } catch {}
        try { rightOsc && rightOsc.stop(); } catch {}

        layerOscs.forEach(o => {
          try { o.stop(); } catch {}
        });

        leftOsc = null;
        rightOsc = null;
        layerOscs = [];
        playing = false;
        syncFreqUI();
      }

      function stopSequence() {
        clearInterval(seqTimer);
        seqTimer = null;
        sequenceRunning = false;
        $("#seqReadout") && ($("#seqReadout").textContent = "Sequence: stopped");
      }

      function playTone(freq = activeFreq) {
        const ac = getAudio();
        if (ac.state === "suspended") ac.resume();

        stopTone();

        activeFreq = clampFreq(freq);

        const binaural = $("#binaural")?.checked;
        const detune = binaural ? 4 : 0;
        const soft = $("#softGate")?.checked;
        const harmonicMode = $("#harmonicMode")?.value || "single";
        const ratios = HARMONIC_PRESETS[harmonicMode] || [1];

        const now = ac.currentTime;
        const baseGain = 0.48 / Math.max(1, ratios.length);

        function makeOsc(freqValue, pan = 0) {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const panner = ac.createStereoPanner ? ac.createStereoPanner() : null;

          osc.type = $("#waveType")?.value || "sine";
          osc.frequency.setValueAtTime(freqValue, now);

          gain.gain.value = soft ? 0.0001 : baseGain;
          if (soft) gain.gain.exponentialRampToValueAtTime(baseGain, now + 0.18);

          if (panner) {
            panner.pan.value = pan;
            osc.connect(gain).connect(panner).connect(master);
          } else {
            osc.connect(gain).connect(master);
          }

          osc.start();
          return osc;
        }

        ratios.forEach((ratio, index) => {
          const f = activeFreq * ratio;
          if (f >= 40 && f <= 1800) {
            const pan = ratios.length === 1 ? 0 : -0.55 + (1.1 * index / Math.max(1, ratios.length - 1));
            layerOscs.push(makeOsc(f, pan));
          }
        });

        if (binaural) {
          leftOsc = makeOsc(activeFreq - detune, -0.85);
          rightOsc = makeOsc(activeFreq + detune, 0.85);
        }

        playing = true;
        syncFreqUI();
        syncVolumeUI(activeVolume * 100);
        toast(activeFreq + " Hz · " + Math.round(activeVolume * 100) + "%");
      }

      function clampFreq(freq) {
        return Math.max(40, Math.min(1800, Math.round(Number(freq) || 432)));
      }

      function syncFreqUI(freq = activeFreq) {
        activeFreq = clampFreq(freq);

        ["#freqValue", "#freqValueMirror"].forEach(id => {
          const el = $(id);
          if (el) el.textContent = String(activeFreq);
        });

        ["#freqSlider", "#freqInput", "#freqSliderMirror", "#freqInputMirror"].forEach(id => {
          const el = $(id);
          if (el) el.value = activeFreq;
        });

        $("#hudCarrier") && ($("#hudCarrier").textContent = playing ? "Πν: " + activeFreq + " Hz" : "Πν: —");
        $("#toneNow") && ($("#toneNow").textContent = playing ? activeFreq + " Hz active" : "stopped");
        $("#carrierState") && ($("#carrierState").textContent = playing ? "active" : "stopped");

        $$(".tone[data-carrier]").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.carrier === String(activeFreq));
        });
      }

      function syncVolumeUI(percent = activeVolume * 100) {
        const v = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
        activeVolume = v / 100;

        ["#volumeSlider", "#volumeSliderMirror"].forEach(id => {
          const el = $(id);
          if (el) el.value = v;
        });

        ["#volumeValue", "#volumeValueMirror"].forEach(id => {
          const el = $(id);
          if (el) el.textContent = v + "%";
        });

        if (master && audioCtx) {
          master.gain.setTargetAtTime(volumeToGain(v), audioCtx.currentTime, 0.035);
        }

        store.set("sof_carrier_volume_v3", v);
      }

      function syncVisualPowerUI(percent = visualPower * 100) {
        const v = Math.max(20, Math.min(220, Math.round(Number(percent) || 115)));
        visualPower = v / 100;

        ["#visualIntensity", "#visualIntensityMirror"].forEach(id => {
          const el = $(id);
          if (el) el.value = v;
        });

        ["#visualIntensityValue", "#visualIntensityValueMirror"].forEach(id => {
          const el = $(id);
          if (el) el.textContent = v + "%";
        });

        store.set("sof_visual_power_v3", v);
      }

      function setFrequencyOnly(freq) {
        activeFreq = clampFreq(freq);
        if (playing) playTone(activeFreq);
        else syncFreqUI(activeFreq);
      }

      ["#freqSlider", "#freqInput", "#freqSliderMirror", "#freqInputMirror"].forEach(id => {
        on($(id), "input", e => setFrequencyOnly(e.target.value));
      });

      ["#volumeSlider", "#volumeSliderMirror"].forEach(id => {
        on($(id), "input", e => syncVolumeUI(e.target.value));
      });

      ["#visualIntensity", "#visualIntensityMirror"].forEach(id => {
        on($(id), "input", e => syncVisualPowerUI(e.target.value));
      });

      on($("#playFreq"), "click", () => playTone(activeFreq));
      on($("#playFreqMirror"), "click", () => playTone(activeFreq));
      on($("#stopFreq"), "click", () => { stopSequence(); stopTone(); });
      on($("#stopFreqMirror"), "click", () => { stopSequence(); stopTone(); });

      document.addEventListener("click", e => {
        const btn = e.target.closest(".tone[data-carrier]");
        if (!btn) return;

        const val = btn.dataset.carrier;
        if (val === "none") {
          stopSequence();
          stopTone();
        } else {
          stopSequence();
          setFrequencyOnly(Number(val));
          playTone(Number(val));
        }
      });

      function runSequence(name) {
        const seq = SEQUENCES[name] || SEQUENCES.remnant;
        let i = 0;
        stopSequence();
        sequenceRunning = true;

        const stepSeconds = Math.max(2, Math.min(60, Number($("#seqStep")?.value || 8)));
        const loops = Math.max(1, Math.min(20, Number($("#seqLoops")?.value || 1)));
        const totalSteps = seq.length * loops;

        function step() {
          const f = seq[i % seq.length];
          setFrequencyOnly(f);
          playTone(f);
          $("#seqReadout") && ($("#seqReadout").textContent = "Sequence: " + name + " · " + f + " Hz");
          i++;
          if (i >= totalSteps) {
            stopSequence();
            $("#seqReadout") && ($("#seqReadout").textContent = "Sequence: " + name + " complete");
          }
        }

        step();
        seqTimer = setInterval(step, stepSeconds * 1000);
      }

      $$("[data-seq]").forEach(btn => {
        on(btn, "click", () => runSequence(btn.dataset.seq));
      });

      on($("#stopSeq"), "click", () => {
        stopSequence();
        stopTone();
      });

      window.addEventListener("pointerdown", () => {
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      }, { once: true, passive: true });

      syncVolumeUI(activeVolume * 100);
      syncVisualPowerUI(visualPower * 100);
      syncFreqUI(432);

      /* Visual Engine */
      const canvas = $("#trace");
      const ctx = canvas?.getContext?.("2d");
      const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

      let seed = Math.random() * 10000;
      /* The Manifest practice loop (manifest-practice.js) reads the live
         seed through this getter so a sealed session can name the seed
         that reproduces its field. */
      window.__sofManifestSeed = () => seed;
      let phi = 0;

      /* The Living Seed (visual-field-day.js, Dec 9, 2026): the field
         opens born of the day. The day's spec — Pattern coordinate,
         Moon tone, Day Turn hour, and the seed derived from them —
         is read once the calendar stack stands (deferred scripts
         land before DOMContentLoaded), and the seal path reads it
         back through this getter, beside the seed above. */
      let daySpec = null;
      window.__sofVisualFieldDay = () =>
        daySpec ? { ...daySpec, seedIsDaySeed: daySpec.seed === seed } : null;

      function applyDayField(announce) {
        const api = window.CodexVisualFieldDay;
        if (!api || typeof api.specForNow !== "function") return;
        const spec = api.specForNow();
        if (!spec) return;
        daySpec = spec;
        if (typeof spec.seed === "number") seed = spec.seed;
        if (typeof spec.toneHz === "number") setFrequencyOnly(spec.toneHz);
        const chip = $("#hudDay");
        if (chip) chip.textContent = api.chipText(spec);
        if (announce) toast("Today's field — " + api.chipText(spec));
      }

      function fitCanvas() {
        if (!canvas || !ctx) return;
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(320, Math.floor(rect.width * dpr));
        canvas.height = Math.max(320, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      fitCanvas();
      on(window, "resize", fitCanvas, { passive: true });

      function pal(t, a = .78) {
        const p = $("#palette")?.value || "aqua-gold";
        if (p === "rose-ember") return t < .5 ? `rgba(255,98,150,${a})` : `rgba(255,176,94,${a})`;
        if (p === "violet-ice") return t < .5 ? `rgba(170,120,255,${a})` : `rgba(170,235,255,${a})`;
        if (p === "forest-sun") return t < .5 ? `rgba(96,201,140,${a})` : `rgba(244,212,92,${a})`;
        if (p === "mono") return `rgba(235,235,235,${a})`;
        return t < .5 ? `rgba(122,243,255,${a})` : `rgba(243,201,122,${a})`;
      }

      function count() {
        return Math.round(Math.max(60, Number($("#visDensity")?.value || 340)) * visualPower);
      }

      function speed() {
        return Number($("#visSpeed")?.value || 96) / 90;
      }

      function st() {
        return Number($("#stroke")?.value || 2);
      }

      function fade() {
        return Number($("#visFade")?.value || 12) / 190;
      }

      function noiseVal(x) {
        return Math.sin(seed + x * 12.9898) * 0.5 + 0.5;
      }

      function draw() {
        if (!ctx || !canvas) return;

        const w = canvas.clientWidth || 600;
        const h = canvas.clientHeight || 420;
        let cx = w / 2;
        let cy = h / 2;
        const n = count();
        const s = speed();
        const mode = Number($("#visMode")?.value || 0);
        const freqRatio = (activeFreq % 1000) / 1000;
        const pulseLock = Number($("#pulseLock")?.value || 72) / 100;
        const soundPush = playing ? Math.max(.16, activeVolume * visualPower) : 0.20 * visualPower;
        const breathPulse = 0.5 + 0.5 * Math.sin(phi * 0.025 * s + freqRatio * Math.PI * 2);
        /* The field answers the keeper (manifest-spark.js): settle —
           read from the Spark-led sitting — swells and calms the
           field, and the keeper's touch leans its centre. Both hooks
           are inert when no sitting is open. */
        const settleNow = (typeof window.__sofManifestSettle === "function" ? window.__sofManifestSettle() : 0) || 0;
        const touchNow = (typeof window.__sofManifestTouch === "function" ? window.__sofManifestTouch() : null);
        if (touchNow && touchNow.active) {
          cx += (touchNow.x * w - cx) * 0.06;
          cy += (touchNow.y * h - cy) * 0.06;
        }
        const baseR = Math.min(w, h) * (0.14 + 0.12 * pulseLock + 0.13 * breathPulse * soundPush) * (1 + 0.10 * settleNow);

        ctx.fillStyle = `rgba(6,8,13,${fade()})`;
        ctx.fillRect(0, 0, w, h);

        const glowRadius = Math.min(w, h) * (0.48 + 0.18 * soundPush);
        const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, glowRadius);
        glow.addColorStop(0, `rgba(122,243,255,${0.18 + 0.18 * soundPush})`);
        glow.addColorStop(.42, `rgba(243,201,122,${0.07 + 0.10 * soundPush})`);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
        ctx.fill();

        if (mode === 1) drawLattice(w, h, cx, cy, n, s, freqRatio);
        else if (mode === 2) drawTorus(w, h, cx, cy, n, s, baseR, soundPush);
        else if (mode === 3) drawRose(w, h, cx, cy, n, s, baseR, freqRatio, soundPush);
        else if (mode === 4) drawVortex(w, h, cx, cy, n, s, baseR, soundPush);
        else if (mode === 5) drawAurora(w, h, cx, cy, s, soundPush);
        else if (mode === 6) drawPhi(w, h, cx, cy, n, s, baseR, soundPush);
        else if (mode === 7) drawStarGate(w, h, cx, cy, n, s, baseR, freqRatio, soundPush);
        else if (mode === 8) drawChladni(w, h, s, freqRatio, soundPush);
        else drawFlow(w, h, cx, cy, n, s, baseR, freqRatio, soundPush);

        ctx.fillStyle = "rgba(244,241,232,.92)";
        ctx.font = "700 13px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          playing ? activeFreq + " Hz · " + Math.round(activeVolume * 100) + "% ACTIVE" : "VISUAL FIELD",
          cx,
          25
        );

        phi += s * (1 - 0.30 * settleNow);
        if (!reduceMotion) requestAnimationFrame(draw);
      }

      function drawFlow(w, h, cx, cy, n, s, baseR, freqRatio, soundPush) {
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + phi * .006 * s;
          const wobble = Math.sin(i * .05 + phi * .018 * s + freqRatio * 8);
          const r = baseR * (0.85 + 0.48 * wobble);
          const jitter = $("#noise")?.checked ? Math.sin(seed + i * 12.989) * 5 : 0;
          const x = cx + Math.cos(a) * (r + jitter);
          const y = cy + Math.sin(a * 1.08) * (r * .68 + jitter);

          ctx.fillStyle = pal((i % 100) / 100, .65 + .22 * soundPush);
          ctx.beginPath();
          ctx.arc(x, y, st() * .78, 0, Math.PI * 2);
          ctx.fill();

          if ($("#sym")?.checked) {
            ctx.beginPath();
            ctx.arc(w - x, y, st() * .78, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      function drawLattice(w, h, cx, cy, n, s, freqRatio) {
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          for (let i = 0; i <= n; i++) {
            const t = i / n * Math.PI * 2;
            const x = cx + Math.sin((2 + k) * t + phi * .012 * s) * w * .33;
            const y = cy + Math.sin((3 + k + freqRatio * 6) * t + phi * .010 * s) * h * .27;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.lineWidth = st();
          ctx.strokeStyle = pal(k / 5, .52);
          ctx.stroke();
        }
      }

      function drawTorus(w, h, cx, cy, n, s, baseR, soundPush) {
        for (let i = 0; i < n; i++) {
          const u = i / n * Math.PI * 2 + phi * .006 * s;
          for (let j = 0; j < 10; j++) {
            const v = j / 10 * Math.PI * 2;
            const R = baseR * 1.28;
            const r = baseR * .38;
            const x = (R + r * Math.cos(v)) * Math.cos(u);
            const y = (R + r * Math.cos(v)) * Math.sin(u) * .58;
            const z = r * Math.sin(v);
            const d = 500 / (620 + z);
            ctx.fillStyle = pal((z + r) / (2 * r), .62 + .18 * soundPush);
            ctx.fillRect(cx + x * d, cy + y * d, st(), st());
          }
        }
      }

      function drawRose(w, h, cx, cy, n, s, baseR, freqRatio, soundPush) {
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
          const t = i / n * Math.PI * 8;
          const k = 3 + Math.round(freqRatio * 7);
          const r = baseR * 1.55 * Math.cos(k * t + phi * .012 * s);
          const x = cx + r * Math.cos(t);
          const y = cy + r * Math.sin(t);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = pal(.78, .70 + .18 * soundPush);
        ctx.lineWidth = st();
        ctx.stroke();
      }

      function drawVortex(w, h, cx, cy, n, s, baseR, soundPush) {
        for (let i = 0; i < n; i++) {
          const a = i * .618 + phi * .012 * s;
          const r = baseR + Math.sin(i * .055 + phi * .014) * baseR * .62;
          const x = cx + Math.cos(a) * r * (1 + .35 * Math.sin(a * 3));
          const y = cy + Math.sin(a) * r * .62;
          ctx.fillStyle = pal((i % 100) / 100, .65 + .20 * soundPush);
          ctx.fillRect(x, y, st(), st());
          if ($("#sym")?.checked) ctx.fillRect(w - x, y, st(), st());
        }
      }

      function drawAurora(w, h, cx, cy, s, soundPush) {
        for (let b = 0; b < 7; b++) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 2) {
            const y = cy + Math.sin(x * .012 + b * .65 + phi * .012 * s) * h * (.11 + .05 * soundPush) +
              ($("#noise")?.checked ? Math.sin(seed + x * .03 + b) * 8 : 0);
            x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.lineWidth = st();
          ctx.strokeStyle = pal(b / 7, .40 + .22 * soundPush);
          ctx.stroke();
        }
      }

      function drawPhi(w, h, cx, cy, n, s, baseR, soundPush) {
        ctx.beginPath();
        const PHI = (1 + Math.sqrt(5)) / 2;
        for (let i = 0; i <= n; i++) {
          const t = i / n * Math.PI * 2;
          const r = baseR * 1.85 * (0.5 + 0.5 * Math.sin(PHI * t + phi * .012 * s));
          const x = cx + r * Math.cos(t);
          const y = cy + r * Math.sin(PHI * t);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.strokeStyle = pal(.68, .66 + .22 * soundPush);
        ctx.lineWidth = st();
        ctx.stroke();
      }

      function drawStarGate(w, h, cx, cy, n, s, baseR, freqRatio, soundPush) {
        const rays = 12 + Math.round(freqRatio * 12);
        for (let i = 0; i < rays; i++) {
          const a = i / rays * Math.PI * 2 + phi * .004 * s;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          const r = baseR * (1.6 + 0.45 * Math.sin(phi * .02 + i));
          ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          ctx.strokeStyle = pal(i / rays, .28 + .26 * soundPush);
          ctx.lineWidth = Math.max(1, st() * .65);
          ctx.stroke();
        }

        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2 + phi * .009 * s;
          const r = baseR * (0.6 + 1.1 * noiseVal(i));
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          ctx.fillStyle = pal((i % 100) / 100, .66);
          ctx.fillRect(x, y, st(), st());
        }
      }

      function drawChladni(w, h, s, freqRatio, soundPush) {
        const cells = Math.max(7, Math.round(11 + visualPower * 4));
        const size = Math.max(12, Math.min(w, h) / cells);

        for (let y = 0; y < h; y += size) {
          for (let x = 0; x < w; x += size) {
            const v =
              Math.sin((x / w) * Math.PI * (3 + freqRatio * 5) + phi * .02 * s) *
              Math.sin((y / h) * Math.PI * (2 + freqRatio * 7) - phi * .017 * s);

            if (Math.abs(v) < 0.12 + 0.08 * soundPush) {
              ctx.fillStyle = pal((v + 1) / 2, .42 + .20 * soundPush);
              ctx.fillRect(x, y, Math.max(1, st()), Math.max(1, st()));
            }
          }
        }
      }

      draw();

      on($("#clearBtn"), "click", () => ctx && ctx.clearRect(0, 0, canvas.width, canvas.height));
      on($("#todayBtn"), "click", () => applyDayField(true));
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => applyDayField(false), { once: true });
      } else {
        applyDayField(false);
      }
      on($("#seedBtn"), "click", () => { seed = Math.random() * 10000; toast("Seeded"); });
      on($("#newSeed"), "click", () => { seed = Math.random() * 10000; toast("New seed"); });

      on($("#dlTrace"), "click", () => {
        if (!canvas) return;
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = "remnant-trace.png";
        a.click();
      });

      on($("#savePreset"), "click", () => {
        store.set("sof_remnant_preset_v3", {
          mode: $("#visMode")?.value,
          density: $("#visDensity")?.value,
          speed: $("#visSpeed")?.value,
          fade: $("#visFade")?.value,
          palette: $("#palette")?.value,
          stroke: $("#stroke")?.value,
          pulse: $("#pulseLock")?.value,
          sym: $("#sym")?.checked,
          noise: $("#noise")?.checked,
          freq: activeFreq,
          volume: Math.round(activeVolume * 100),
          visualPower: Math.round(visualPower * 100),
          harmonic: $("#harmonicMode")?.value,
          wave: $("#waveType")?.value
        });
        toast("Preset saved");
      });

      on($("#loadPreset"), "click", () => {
        const p = store.get("sof_remnant_preset_v3", null);
        if (!p) return toast("No preset");

        $("#visMode") && ($("#visMode").value = p.mode);
        $("#visDensity") && ($("#visDensity").value = p.density);
        $("#visSpeed") && ($("#visSpeed").value = p.speed);
        $("#visFade") && ($("#visFade").value = p.fade);
        $("#palette") && ($("#palette").value = p.palette);
        $("#stroke") && ($("#stroke").value = p.stroke);
        $("#pulseLock") && ($("#pulseLock").value = p.pulse);
        $("#sym") && ($("#sym").checked = !!p.sym);
        $("#noise") && ($("#noise").checked = !!p.noise);
        $("#harmonicMode") && ($("#harmonicMode").value = p.harmonic || "single");
        $("#waveType") && ($("#waveType").value = p.wave || "sine");

        setFrequencyOnly(p.freq || 432);
        syncVolumeUI(p.volume || 28);
        syncVisualPowerUI(p.visualPower || 115);
        toast("Preset loaded");
      });

      on($("#autoRun"), "click", () => {
        const line = ($("#rmnLine")?.value || "").trim();
        if (!line) return toast("Write an intention line first");

        const sequence = [
          { label: "𝓘 Intend", mode: 3, breath: "In", freq: 432 },
          { label: "𝓛 Look", mode: 1, breath: "Hold", freq: 528 },
          { label: "𝓒 Coalesce", mode: 0, breath: "Out", freq: 369 },
          { label: "𝓢 Seal", mode: 4, breath: "Seal", freq: 432 }
        ];

        let i = 0;
        toast("Auto-pilot started");

        const run = setInterval(() => {
          const step = sequence[i];
          $("#visMode") && ($("#visMode").value = step.mode);
          $("#hudBreath") && ($("#hudBreath").textContent = "Breath: " + step.breath);
          setFrequencyOnly(step.freq);
          if (playing) playTone(step.freq);
          toast(step.label);
          i++;

          if (i >= sequence.length) {
            clearInterval(run);
            setTimeout(() => {
              $("#hudBreath") && ($("#hudBreath").textContent = "Breath: —");
              toast("Auto-pilot complete");
            }, 1200);
          }
        }, 12000);
      });

      /* Mic Analyzer */
      let micStream = null;
      let analyser = null;

      on($("#micOn"), "click", async () => {
        try {
          const ac = getAudio();
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
            video: false
          });

          micStream = stream;
          const src = ac.createMediaStreamSource(stream);
          analyser = ac.createAnalyser();
          analyser.fftSize = 2048;
          analyser.smoothingTimeConstant = .85;
          src.connect(analyser);

          $("#micOff").disabled = false;
          $("#useTone").disabled = false;
          toast("Mic on");
          drawAudio(ac);
        } catch {
          toast("Mic failed");
        }
      });

      on($("#micOff"), "click", () => {
        try { micStream?.getTracks().forEach(t => t.stop()); } catch {}
        analyser = null;
        $("#micOff").disabled = true;
        $("#useTone").disabled = true;
        $("#freqRead").textContent = "—";
        toast("Mic off");
      });

      on($("#useTone"), "click", () => {
        const f = Number(($("#freqRead")?.textContent || "").match(/~(\d+)/)?.[1] || 432);
        setFrequencyOnly(f);
        playTone(f);
      });

      function drawAudio(ac) {
        const wave = $("#wave");
        const fft = $("#fft");
        const wctx = wave?.getContext?.("2d");
        const fctx = fft?.getContext?.("2d");
        if (!wave || !fft || !wctx || !fctx || !analyser) return;

        const wf = new Uint8Array(analyser.fftSize);
        const ff = new Uint8Array(analyser.frequencyBinCount);

        function loop() {
          if (!analyser) return;

          analyser.getByteTimeDomainData(wf);
          analyser.getByteFrequencyData(ff);

          const W = wave.width;
          const H = wave.height;

          wctx.clearRect(0, 0, W, H);
          wctx.fillStyle = "#0b1016";
          wctx.fillRect(0, 0, W, H);
          wctx.beginPath();

          for (let x = 0; x < W; x++) {
            const i = Math.floor(x / W * wf.length);
            const v = (wf[i] - 128) / 128;
            const y = H / 2 + v * H * .38;
            x ? wctx.lineTo(x, y) : wctx.moveTo(x, y);
          }

          wctx.strokeStyle = "#7af3ff";
          wctx.lineWidth = 2;
          wctx.stroke();

          const FW = fft.width;
          const FH = fft.height;

          fctx.clearRect(0, 0, FW, FH);
          fctx.fillStyle = "#0b1016";
          fctx.fillRect(0, 0, FW, FH);

          let maxI = 0;
          let maxV = 0;

          for (let i = 4; i < ff.length; i++) {
            if (ff[i] > maxV) {
              maxV = ff[i];
              maxI = i;
            }
          }

          const freq = maxI * (ac.sampleRate / analyser.fftSize);

          for (let i = 0; i < ff.length; i++) {
            const v = ff[i] / 255;
            const x = i / ff.length * FW;
            const y = FH * (1 - v);
            fctx.fillStyle = v > .78 ? "#f3c97a" : v > .48 ? "#a7f6ff" : "rgba(106,160,255,.22)";
            fctx.fillRect(x, y, FW / ff.length, FH - y);
          }

          $("#freqRead").textContent = isFinite(freq) ? "~" + Math.round(freq) + " Hz peak" : "—";
          requestAnimationFrame(loop);
        }

        loop();
      }

      /* Observer */
      let obsTimer = null;

      on($("#obsStart"), "click", () => {
        if (obsTimer) return;

        const sec = Math.max(3, Number($("#obsSec")?.value || 10));
        const rounds = Math.max(1, Number($("#obsRounds")?.value || 3));
        const phases = ["𝓘", "𝓛", "𝓒", "𝓢"];
        const breath = ["In", "Look", "Out", "Seal"];
        const total = sec * rounds * 4;
        let tick = 0;

        $("#obsStart").disabled = true;
        $("#obsStop").disabled = false;

        obsTimer = setInterval(() => {
          tick++;
          const phase = Math.floor((tick - 1) / sec) % 4;
          const round = Math.floor((tick - 1) / (sec * 4)) + 1;
          const progress = Math.min(1, tick / total);
          const dash = 283 * progress;

          $("#obsPhase").textContent = phases[phase];
          $("#obsCount").textContent = Math.min(round, rounds) + "/" + rounds;
          $("#hudBreath").textContent = "Breath: " + breath[phase];
          $("#obsArc").setAttribute("stroke-dasharray", dash + " " + (283 - dash));

          if (tick >= total) $("#obsStop").click();
        }, 1000);
      });

      on($("#obsStop"), "click", () => {
        clearInterval(obsTimer);
        obsTimer = null;
        $("#obsStart").disabled = false;
        $("#obsStop").disabled = true;
        $("#obsPhase").textContent = "Ready";
        $("#obsCount").textContent = "—";
        $("#obsArc").setAttribute("stroke-dasharray", "0 283");
        $("#hudBreath").textContent = "Breath: —";
      });

      on($("#obsMark"), "click", () => {
        const box = $("#obsNotes");
        if (!box) return;
        box.value += (box.value ? "\n" : "") + "[" + new Date().toLocaleTimeString() + "] One undeniable detail observed.";
      });

      /* Phrase */
      on($("#phraseTune"), "click", () => {
        const raw = ($("#phraseIn")?.value || "").trim();
        if (!raw) return toast("Type a line first");

        const tuned = raw
          .replace(/\b(try|maybe|hopefully|sort of|kinda|attempt to)\b/gi, "")
          .replace(/\b(don't|do not|can't|cannot|won't|will not)\b/gi, "")
          .replace(/\s+/g, " ")
          .trim();

        $("#phraseOut").textContent = tuned || raw;
      });

      on($("#phraseClear"), "click", () => {
        $("#phraseIn").value = "";
        $("#phraseOut").textContent = "—";
      });

      on($("#phraseToI"), "click", () => {
        const txt = ($("#phraseOut")?.textContent || $("#phraseIn")?.value || "").trim();
        if (!txt || txt === "—") return toast("Nothing tuned yet");

        $("#rmnLine").value = txt;
        $("#lgLine").value = txt;
        switchTo("remnant");
        toast("Phrase → 𝓘");
      });

      /* Breath */
      let breathTimer = null;

      on($("#breathStart"), "click", () => {
        if (breathTimer) return;

        const pat = ($("#breathPat")?.value || "4-4-4-4").split("-").map(n => Number(n) || 0);
        const names = ["In", "Hold", "Out", "Hold"];
        const total = pat.reduce((a, b) => a + b, 0) * 1000;
        const start = performance.now();

        $("#breathStart").disabled = true;
        $("#breathStop").disabled = false;

        breathTimer = setInterval(() => {
          const t = (performance.now() - start) % total;
          let acc = 0;
          let idx = 0;

          for (let i = 0; i < 4; i++) {
            acc += pat[i] * 1000;
            if (t <= acc) {
              idx = i;
              break;
            }
          }

          const dash = 283 * (t / total);
          $("#breathPhase").textContent = names[idx];
          $("#hudBreath").textContent = "Breath: " + names[idx];
          $("#breathArc").setAttribute("stroke-dasharray", dash + " " + (283 - dash));
        }, 1000 / 30);
      });

      on($("#breathStop"), "click", () => {
        clearInterval(breathTimer);
        breathTimer = null;
        $("#breathStart").disabled = false;
        $("#breathStop").disabled = true;
        $("#breathPhase").textContent = "Ready";
        $("#hudBreath").textContent = "Breath: —";
        $("#breathArc").setAttribute("stroke-dasharray", "0 283");
      });

      /* Coherence */
      function drawXiSpark() {
        const c = $("#xiSpark");
        const xctx = c?.getContext?.("2d");
        if (!xctx) return;

        const hist = store.get("sof_xi_hist_v3", []);
        const W = c.width;
        const H = c.height;

        xctx.clearRect(0, 0, W, H);
        xctx.strokeStyle = "rgba(122,243,255,.22)";
        xctx.beginPath();
        xctx.moveTo(0, H * .5);
        xctx.lineTo(W, H * .5);
        xctx.stroke();

        if (!hist.length) return;

        xctx.beginPath();
        hist.forEach((v, i) => {
          const x = W - i * (W / Math.max(1, hist.length - 1));
          const y = H - v * H;
          i ? xctx.lineTo(x, y) : xctx.moveTo(x, y);
        });
        xctx.strokeStyle = "rgba(243,201,122,.9)";
        xctx.lineWidth = 2;
        xctx.stroke();
      }

      on($("#xiCalc"), "click", () => {
        const hi = Math.max(0, Math.min(1, Number($("#hi")?.value || 0)));
        const variance = Math.max(0, Math.min(2, Number($("#varM")?.value || 0)));
        const xi = Math.max(0, Math.min(1, hi / (1 + variance)));

        $("#xiOut").textContent = "Ξ = " + xi.toFixed(2);
        $("#hudXi").textContent = "Ξ: " + xi.toFixed(2);
        $("#xiMeter").style.width = Math.round(xi * 100) + "%";

        const hist = store.get("sof_xi_hist_v3", []);
        hist.unshift(xi);
        store.set("sof_xi_hist_v3", hist.slice(0, 80));
        drawXiSpark();
      });

      drawXiSpark();

      /* Timer */
      let focusTimer = null;
      let timerPhase = "idle";
      let timerCycle = 0;
      let timerPlan = 0;
      let focusMin = 25;
      let breakMin = 5;
      let timerEnd = 0;

      function timerTick() {
        const remaining = timerEnd - Date.now();

        if (remaining <= 0) {
          if (timerPhase === "focus") {
            timerPhase = "break";
            timerEnd = Date.now() + breakMin * 60000;
            toast("Break");
          } else if (timerPhase === "break") {
            timerCycle++;
            if (timerCycle >= timerPlan) {
              $("#tmStop").click();
              toast("Timer complete");
              return;
            }
            timerPhase = "focus";
            timerEnd = Date.now() + focusMin * 60000;
            toast("Focus");
          }
        }

        const s = Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000));
        $("#tmOut").value =
          timerPhase + " — " +
          Math.floor(s / 60) + ":" +
          String(s % 60).padStart(2, "0") +
          " · " + (timerCycle + 1) + "/" + timerPlan;
      }

      on($("#tmStart"), "click", () => {
        if (focusTimer) return;

        focusMin = Math.max(1, Number($("#tmFocus")?.value || 25));
        breakMin = Math.max(1, Number($("#tmBreak")?.value || 5));
        timerPlan = Math.max(1, Number($("#tmCycles")?.value || 2));
        timerCycle = 0;
        timerPhase = "focus";
        timerEnd = Date.now() + focusMin * 60000;

        $("#tmStart").disabled = true;
        $("#tmStop").disabled = false;
        focusTimer = setInterval(timerTick, 500);
        toast("Focus");
      });

      on($("#tmStop"), "click", () => {
        clearInterval(focusTimer);
        focusTimer = null;
        timerPhase = "idle";
        $("#tmStart").disabled = false;
        $("#tmStop").disabled = true;
        $("#tmOut").value = "—";
      });

      /* Deck */
      const DECKS = {
        focus: [
          "One helpful thing, done calmly.",
          "Clarity before speed.",
          "Return to the line."
        ],
        clarity: [
          "Name what is real.",
          "Observe before interpreting.",
          "Find one undeniable detail."
        ],
        creation: [
          "Build one visible piece.",
          "Shape the field through action.",
          "Make the next version cleaner."
        ],
        discipline: [
          "Small moves. True aim.",
          "Keep the promise you can keep today.",
          "Finish clean."
        ],
        witness: [
          "Record what changed.",
          "Notice without forcing.",
          "Let the ledger hold the pattern."
        ],
        remnant: [
          "Light reveals; love restores.",
          "The line becomes visible through practice.",
          "One breath. One witness. One seal."
        ]
      };

      function drawCard(deck = "focus") {
        const cards = DECKS[deck] || Object.values(DECKS).flat();
        $("#cardText").textContent = cards[Math.floor(Math.random() * cards.length)];
      }

      on($("#drawCard"), "click", () => drawCard("focus"));
      $$(".deck-type").forEach(btn => on(btn, "click", () => drawCard(btn.dataset.deck)));

      on($("#useCard"), "click", () => {
        const t = $("#cardText")?.textContent;
        if (!t || t === "—") return;

        $("#rmnLine").value = t;
        $("#lgLine").value = t;
        switchTo("remnant");
        toast("Card → 𝓘");
      });

      $$("[data-ex]").forEach(b => on(b, "click", () => {
        const ex = b.dataset.ex;
        if (ex === "prime60") {
          switchTo("breath");
          toast("Prime 60: breathe and speak 𝓘 softly.");
        }
        if (ex === "focus15") {
          $("#tmFocus").value = 15;
          $("#tmBreak").value = 5;
          $("#tmCycles").value = 1;
          switchTo("timer");
        }
        if (ex === "seal60") {
          switchTo("ledger");
          toast("Seal 60: record one witness note.");
        }
      }));

      /* Ledger */
      const LEDGER_KEY = "sof_ledger_v3";

      function esc(s) {
        return String(s || "").replace(/[&<>"']/g, m => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          "\"": "&quot;",
          "'": "&#39;"
        }[m]));
      }

      function ledger() { return store.get(LEDGER_KEY, []); }
      function saveLedger(v) { store.set(LEDGER_KEY, v); }

      function renderLedger() {
        const rows = $("#lgRows");
        if (!rows) return;

        const q = ($("#lgFilter")?.value || "").toLowerCase();
        const list = ledger().filter(e => !q || JSON.stringify(e).toLowerCase().includes(q));

        rows.innerHTML = list.map((e, i) => `
          <tr>
            <td>${esc(new Date(e.when).toLocaleString())}</td>
            <td>${esc(e.phrase)}</td>
            <td>${esc(e.carrier)}</td>
            <td>${esc(e.coherence)}</td>
            <td>${esc((e.tags || []).join(", "))}</td>
            <td>${esc(e.note)}</td>
            <td><button class="lab-btn" data-del-ledger="${i}" type="button">✕</button></td>
          </tr>
        `).join("");

        $$("[data-del-ledger]").forEach(btn => on(btn, "click", () => {
          const all = ledger();
          all.splice(Number(btn.dataset.delLedger), 1);
          saveLedger(all);
          renderLedger();
        }));
      }

      function addLedgerEntry(entry) {
        const all = ledger();
        all.unshift(entry);
        saveLedger(all);
        renderLedger();
      }

      on($("#lgAdd"), "click", () => {
        const phrase = ($("#lgLine")?.value || $("#rmnLine")?.value || "").trim();
        if (!phrase) return toast("Write an intention line");

        addLedgerEntry({
          when: new Date().toISOString(),
          phrase,
          carrier: ($("#lgCarrier")?.value || (playing ? activeFreq + " Hz" : "—")).trim(),
          coherence: $("#lgQ")?.value || ($("#hudXi")?.textContent || "").replace("Ξ:", "").trim(),
          tags: ($("#lgTags")?.value || "").split(",").map(s => s.trim()).filter(Boolean),
          note: ($("#lgWit")?.value || "").trim()
        });

        toast("Added to Ledger");
      });

      on($("#rmnSeal"), "click", () => {
        const phrase = ($("#rmnLine")?.value || "").trim();
        if (!phrase) return toast("Write an intention line first");

        $("#lgLine").value = phrase;
        $("#lgCarrier").value = playing ? activeFreq + " Hz" : "—";
        $("#lgTags").value = "seal, remnant";
        $("#lgAdd").click();
        switchTo("ledger");
      });

      on($("#obsToLedger"), "click", () => {
        const phrase = ($("#rmnLine")?.value || "").trim();
        if (!phrase) return toast("Write 𝓘 first");

        $("#lgLine").value = phrase;
        $("#lgCarrier").value = playing ? activeFreq + " Hz" : "—";
        $("#lgTags").value = "observer";
        $("#lgWit").value = $("#obsNotes")?.value || "";
        $("#lgAdd").click();
        switchTo("ledger");
      });

      on($("#lgExport"), "click", () => {
        const blob = new Blob([JSON.stringify(ledger(), null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "scroll-of-fire-ledger.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 800);
      });

      on($("#lgImport"), "click", () => $("#lgImportFile")?.click());

      on($("#lgImportFile"), "change", async e => {
        const f = e.target.files?.[0];
        if (!f) return;

        try {
          const data = JSON.parse(await f.text());
          if (!Array.isArray(data)) throw new Error("Not an array");
          saveLedger(data.concat(ledger()));
          renderLedger();
          toast("Imported");
        } catch {
          toast("Import failed");
        }

        e.target.value = "";
      });

      on($("#lgFilter"), "input", renderLedger);
      renderLedger();

      /* Ethics */
      function updateEthics() {
        const v = $('input[name="eth"]:checked')?.value || "green";
        const el = $("#ethCoach");
        if (!el) return;

        el.className = "hint status-" + v;

        if (v === "green") el.textContent = "Green: proceed with normal cycles.";
        if (v === "yellow") el.textContent = "Yellow: shorten cycles, lighten aims, re-check breath.";
        if (v === "red") el.textContent = "Red: halt. Switch to breath-only. Return when grounded.";

        store.set("sof_ethics_v3", v);
      }

      $$('input[name="eth"]').forEach(r => on(r, "change", updateEthics));

      const savedEth = store.get("sof_ethics_v3", "green");
      const savedEthRadio = $(`input[name="eth"][value="${savedEth}"]`);
      if (savedEthRadio) savedEthRadio.checked = true;
      updateEthics();

      on($("#ethMark"), "click", () => {
        const v = $('input[name="eth"]:checked')?.value || "green";
        $("#lgWit").value = ($("#lgWit").value ? $("#lgWit").value + "\n" : "") + "Ethics mask: " + v.toUpperCase();
        switchTo("ledger");
        toast("Ethics note added");
      });

      /* Maps */
      on($("#biasStamp"), "click", () => {
        const bias = ($("#biasName")?.value || "").trim();
        const fact = ($("#biasFact")?.value || "").trim();

        $("#lgLine").value = $("#rmnLine")?.value || "Bias interrupt";
        $("#lgCarrier").value = playing ? activeFreq + " Hz" : "—";
        $("#lgTags").value = "maps, bias";
        $("#lgWit").value = "Bias: " + (bias || "—") + " | Fact: " + (fact || "—");
        $("#lgAdd").click();
        switchTo("ledger");
      });

      on($("#anchorSave"), "click", () => {
        store.set("sof_anchors_v3", {
          see: $("#anchSee")?.value || "",
          hear: $("#anchHear")?.value || "",
          feel: $("#anchFeel")?.value || "",
          say: $("#anchSay")?.value || ""
        });
        toast("Anchors saved");
      });

      on($("#anchorLoad"), "click", () => {
        const a = store.get("sof_anchors_v3", {});
        $("#anchSee").value = a.see || "";
        $("#anchHear").value = a.hear || "";
        $("#anchFeel").value = a.feel || "";
        $("#anchSay").value = a.say || "";
        toast("Anchors loaded");
      });

      on($("#memSave"), "click", () => {
        const grid = [];
        for (let r = 0; r < 3; r++) {
          const row = [];
          for (let c = 0; c < 3; c++) row.push($("#m" + r + c)?.value || "");
          grid.push(row);
        }
        store.set("sof_memory_grid_v3", grid);
        toast("Grid saved");
      });

      on($("#memLoad"), "click", () => {
        const grid = store.get("sof_memory_grid_v3", null);
        if (!grid) return toast("No grid saved");

        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const el = $("#m" + r + c);
            if (el) el.value = grid?.[r]?.[c] || "";
          }
        }

        toast("Grid loaded");
      });

      on($("#memClear"), "click", () => {
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            const el = $("#m" + r + c);
            if (el) el.value = "";
          }
        }
        toast("Grid cleared");
      });

      on(document, "keydown", e => {
        if (e.target.matches("input,textarea,select,button")) return;

        const map = {
          "1": "remnant",
          "2": "carrier",
          "3": "observer",
          "4": "phrase",
          "5": "breath",
          "6": "coherence",
          "7": "drills",
          "8": "timer",
          "9": "deck",
          "0": "ledger"
        };

        if (map[e.key]) {
          e.preventDefault();
          switchTo(map[e.key]);
        }

        if ((e.key === "p" || e.key === "P") && $("#dlTrace")) {
          e.preventDefault();
          $("#dlTrace").click();
        }

        if ((e.key === "r" || e.key === "R") && $("#newSeed")) {
          e.preventDefault();
          $("#newSeed").click();
        }

        if (e.key === "Escape") {
          stopSequence();
          stopTone();
        }
      });

      const hashTab = (location.hash.match(/tab=([a-z0-9_-]+)/i) || [])[1];
      const savedTab = store.get("sof_last_tab", "");
      switchTo(hashTab || savedTab || "remnant", { fromHash: true, noHash: true });
    })();
  