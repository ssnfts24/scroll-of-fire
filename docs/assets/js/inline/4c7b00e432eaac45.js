
    (() => {
      "use strict";

      const $ = (s, root = document) => root.querySelector(s);
      const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
      const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);

      const CARRIERS = [
        { hz: 432, name: "Foundation", role: "stable center / carrier root", gain: .46 },
        { hz: 528, name: "Restoration", role: "bright coherence / repair symbol", gain: .42 },
        { hz: 369, name: "Motion", role: "creative pulse / emergence", gain: .38 },
        { hz: 144, name: "Root Gate", role: "low structure / grounding", gain: .32 },
        { hz: 963, name: "Crown", role: "upper signal / awe", gain: .22 }
      ];

      const SEQUENCES = {
        ascent: [
          { 144: .55, 369: .15, 432: .25, 528: 0, 963: 0 },
          { 144: .35, 369: .45, 432: .35, 528: 0, 963: 0 },
          { 144: .20, 369: .35, 432: .45, 528: .35, 963: 0 },
          { 144: .10, 369: .20, 432: .35, 528: .45, 963: .25 },
          { 144: .05, 369: .10, 432: .28, 528: .40, 963: .42 }
        ],
        stabilize: [
          { 144: .35, 369: 0, 432: .55, 528: .30, 963: 0 },
          { 144: .30, 369: 0, 432: .60, 528: .34, 963: 0 },
          { 144: .32, 369: 0, 432: .55, 528: .28, 963: 0 }
        ],
        remnant: [
          { 144: .40, 369: .20, 432: .50, 528: .20, 963: 0 },
          { 144: .30, 369: .38, 432: .44, 528: .28, 963: .10 },
          { 144: .22, 369: .28, 432: .50, 528: .42, 963: .22 },
          { 144: .18, 369: .18, 432: .42, 528: .36, 963: .36 },
          { 144: .28, 369: .25, 432: .55, 528: .30, 963: .18 }
        ]
      };

      const TWO_PI = Math.PI * 2;

      let ac = null;
      let master = null;
      let limiter = null;
      let mix = null;
      let nodes = [];
      let running = false;
      let freeze = false;
      let xiMem = 0;
      let lastAudioT = 0;
      let seqTimer = null;
      let sessionTimer = null;
      let sessionEnd = 0;
      let phase = 0;
      let rafStarted = false;
      let lastFpsT = performance.now();
      let frameCount = 0;

      $("#yr").textContent = new Date().getFullYear();

      function clamp(v, min, max) {
        return Math.max(min, Math.min(max, Number(v) || min));
      }

      function log(msg) {
        const el = $("#log");
        const stamp = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        el.textContent += `\n[${stamp}] ${msg}`;
        el.scrollTop = el.scrollHeight;
      }

      function toast(msg) {
        const t = document.createElement("div");
        t.textContent = msg;
        Object.assign(t.style, {
          position: "fixed",
          left: "50%",
          bottom: "22px",
          transform: "translateX(-50%)",
          zIndex: 9999,
          padding: "9px 13px",
          borderRadius: "12px",
          border: "1px solid rgba(255,255,255,.16)",
          background: "#0d121d",
          color: "#e6f9ff",
          boxShadow: "0 14px 40px rgba(0,0,0,.4)",
          opacity: 0,
          transition: "opacity .16s ease"
        });
        document.body.appendChild(t);
        requestAnimationFrame(() => t.style.opacity = 1);
        setTimeout(() => {
          t.style.opacity = 0;
          setTimeout(() => t.remove(), 220);
        }, 1300);
      }

      function renderCarriers() {
        $("#carrierGrid").innerHTML = CARRIERS.map(c => `
          <article class="carrier" data-carrier="${c.hz}">
            <div class="carrierHead">
              <div>
                <strong>${c.hz} Hz</strong>
                <small>${c.name} · ${c.role}</small>
              </div>
              <button class="btn soloBtn" type="button">Solo</button>
            </div>

            <label>Gain
              <input type="range" min="0" max="1" step="0.01" value="${c.gain}" data-role="gain">
            </label>

            <label>Pan
              <input type="range" min="-1" max="1" step="0.01" value="0" data-role="pan">
            </label>

            <label>Phase
              <input type="range" min="0" max="360" step="1" value="0" data-role="phase">
            </label>

            <div class="row" style="margin-top:8px">
              <label style="display:inline-flex;align-items:center;gap:7px">
                <input type="checkbox" data-role="mute"> Mute
              </label>
              <span class="spacer"></span>
              <span class="pill mono" data-role="read">${c.gain.toFixed(2)}</span>
            </div>
          </article>
        `).join("");
      }

      function ensureAudio() {
        if (ac) return;

        ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });

        master = ac.createGain();
        master.gain.value = clamp($("#masterGain").value, 0, 1);

        limiter = ac.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 12;
        limiter.ratio.value = 8;
        limiter.attack.value = .004;
        limiter.release.value = .22;

        mix = ac.createGain();
        mix.gain.value = .82;

        mix.connect(limiter).connect(master).connect(ac.destination);

        nodes = CARRIERS.map(c => {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          const pan = ac.createStereoPanner ? ac.createStereoPanner() : null;
          const box = $(`.carrier[data-carrier="${c.hz}"]`);

          osc.type = $("#waveType").value;
          osc.frequency.value = c.hz;
          gain.gain.value = Number($('[data-role="gain"]', box).value);

          if (pan) {
            pan.pan.value = 0;
            osc.connect(gain).connect(pan).connect(mix);
          } else {
            osc.connect(gain).connect(mix);
          }

          osc.start();

          return {
            hz: c.hz,
            name: c.name,
            osc,
            gain,
            pan,
            phaseRad: 0,
            muted: false
          };
        });

        bindCarrierAudioControls();
      }

      function bindCarrierAudioControls() {
        $$(".carrier").forEach(box => {
          const hz = Number(box.dataset.carrier);
          const n = nodes.find(x => x.hz === hz);
          const gainEl = $('[data-role="gain"]', box);
          const panEl = $('[data-role="pan"]', box);
          const phaseEl = $('[data-role="phase"]', box);
          const muteEl = $('[data-role="mute"]', box);
          const readEl = $('[data-role="read"]', box);
          const soloBtn = $(".soloBtn", box);

          on(gainEl, "input", () => {
            const val = Number(gainEl.value);
            readEl.textContent = val.toFixed(2);
            if (!muteEl.checked && n) smoothGain(n, val);
            saveStateDebounced();
          }, { passive: true });

          on(panEl, "input", () => {
            if (n && n.pan) n.pan.pan.setTargetAtTime(Number(panEl.value), ac.currentTime, .04);
            saveStateDebounced();
          }, { passive: true });

          on(phaseEl, "input", () => {
            if (n) n.phaseRad = Number(phaseEl.value) * Math.PI / 180;
            saveStateDebounced();
          }, { passive: true });

          on(muteEl, "change", () => {
            if (!n) return;
            n.muted = muteEl.checked;
            smoothGain(n, muteEl.checked ? 0 : Number(gainEl.value));
            saveStateDebounced();
          });

          on(soloBtn, "click", () => soloCarrier(hz));
        });
      }

      function smoothGain(node, value, speed = .08) {
        if (!ac || !node) return;
        const now = ac.currentTime;
        node.gain.gain.cancelScheduledValues(now);
        node.gain.gain.setTargetAtTime(clamp(value, 0, 1), now, speed);
      }

      function setCarrierGain(hz, value) {
        const box = $(`.carrier[data-carrier="${hz}"]`);
        const n = nodes.find(x => x.hz === hz);
        if (!box || !n) return;
        $('[data-role="gain"]', box).value = value;
        $('[data-role="read"]', box).textContent = Number(value).toFixed(2);
        $('[data-role="mute"]', box).checked = value <= 0;
        n.muted = value <= 0;
        smoothGain(n, value);
      }

      function soloCarrier(hz) {
        const activeBox = $(`.carrier[data-carrier="${hz}"]`);
        const alreadySolo = activeBox.classList.contains("is-solo");

        $$(".carrier").forEach(b => b.classList.remove("is-solo"));

        if (alreadySolo) {
          CARRIERS.forEach(c => {
            const box = $(`.carrier[data-carrier="${c.hz}"]`);
            const gain = Number($('[data-role="gain"]', box).value);
            const mute = $('[data-role="mute"]', box).checked;
            const n = nodes.find(x => x.hz === c.hz);
            smoothGain(n, mute ? 0 : gain);
          });
          log("Solo cleared.");
          return;
        }

        activeBox.classList.add("is-solo");
        nodes.forEach(n => {
          const box = $(`.carrier[data-carrier="${n.hz}"]`);
          const gain = Number($('[data-role="gain"]', box).value);
          smoothGain(n, n.hz === hz ? gain : 0);
        });
        log(`Solo carrier: ${hz} Hz.`);
      }

      function startAudio() {
        ensureAudio();
        ac.resume();
        running = true;
        $("#startBtn").textContent = "Audio Active";
        $("#startBtn").disabled = true;
        if (!rafStarted) loop();
        log("Audio started.");
      }

      function stopAudio() {
        if (!ac) return;
        nodes.forEach(n => smoothGain(n, 0, .05));
        running = false;
        $("#startBtn").textContent = "Start Audio";
        $("#startBtn").disabled = false;
        stopSequence();
        stopSession();
        log("Audio stopped.");
      }

      function alignPhases() {
        nodes.forEach(n => {
          n.phaseRad = 0;
          const box = $(`.carrier[data-carrier="${n.hz}"]`);
          if (box) $('[data-role="phase"]', box).value = 0;
        });
        log("Phases aligned.");
        saveStateDebounced();
      }

      function randomizePhases() {
        nodes.forEach(n => {
          const deg = Math.floor(Math.random() * 360);
          n.phaseRad = deg * Math.PI / 180;
          const box = $(`.carrier[data-carrier="${n.hz}"]`);
          if (box) $('[data-role="phase"]', box).value = deg;
        });
        log("Field randomized.");
        saveStateDebounced();
      }

      function applyPreset(name) {
        ensureAudio();

        const maps = {
          calm: { tau: 6, motion: "orbital", gains: { 432: .55, 528: .42, 369: 0, 144: .20, 963: 0 } },
          focus: { tau: 3, motion: "mirror", gains: { 432: .25, 528: .18, 369: .65, 144: .15, 963: 0 } },
          prayer: { tau: 8, motion: "spiral", gains: { 432: .35, 528: .20, 369: 0, 144: .55, 963: .38 } },
          mirror: { tau: 5, motion: "mirror", gains: { 432: .48, 528: .30, 369: .30, 144: .24, 963: .24 } },
          t7: { tau: 4, motion: "spiral", gains: { 432: .46, 528: .42, 369: .38, 144: .32, 963: .22 } },
          mute: { tau: 4, motion: "orbital", gains: { 432: 0, 528: 0, 369: 0, 144: 0, 963: 0 } }
        };

        const p = maps[name] || maps.t7;
        $("#tau").value = p.tau;
        $("#tauVal").textContent = Number(p.tau).toFixed(1) + "s";
        $("#motionMode").value = p.motion;

        Object.entries(p.gains).forEach(([hz, gain]) => setCarrierGain(Number(hz), gain));

        $$(".presetBtn").forEach(b => b.classList.toggle("active", b.dataset.preset === name));
        log(`Preset loaded: ${name}.`);
        saveStateDebounced();
      }

      function instantXi(t) {
        if (!nodes.length) return { xi: 0, active: 0, sumRe: 0, sumIm: 0, W: 0 };

        let sumRe = 0;
        let sumIm = 0;
        let W = 0;
        let active = 0;

        nodes.forEach(n => {
          const g = n.gain.gain.value || 0;
          if (g <= .001) return;

          active++;
          const ph = TWO_PI * n.hz * t + n.phaseRad;
          sumRe += g * Math.cos(ph);
          sumIm += g * Math.sin(ph);
          W += g;
        });

        const mag = Math.sqrt(sumRe * sumRe + sumIm * sumIm);
        const xi = W > 0 ? mag / W : 0;

        return { xi, active, sumRe, sumIm, W };
      }

      function approxBeat() {
        if (!nodes.length) return "—";
        const active = nodes
          .filter(n => n.gain.gain.value > .01)
          .map(n => n.hz)
          .sort((a,b) => a - b);

        if (active.length < 2) return "—";

        let min = Infinity;
        for (let i = 1; i < active.length; i++) min = Math.min(min, active[i] - active[i - 1]);
        return min.toFixed(2);
      }

      function stopSequence() {
        clearInterval(seqTimer);
        seqTimer = null;
        $("#seqStatus").value = "stopped";
      }

      function runSequence(name) {
        ensureAudio();
        startAudio();

        const seq = SEQUENCES[name] || SEQUENCES.remnant;
        const seconds = clamp($("#seqSeconds").value, 2, 90);
        let i = 0;

        stopSequence();

        function step() {
          const map = seq[i % seq.length];
          Object.entries(map).forEach(([hz, gain]) => setCarrierGain(Number(hz), gain));
          $("#seqStatus").value = `${name} · step ${(i % seq.length) + 1}/${seq.length}`;
          i++;
        }

        step();
        seqTimer = setInterval(step, seconds * 1000);
        log(`Sequence started: ${name}.`);
      }

      function stopSession() {
        clearInterval(sessionTimer);
        sessionTimer = null;
        sessionEnd = 0;
        $("#timerBtn").textContent = "Start Session";
      }

      function startSession() {
        startAudio();

        const mins = clamp($("#sessionMinutes").value, 1, 120);
        sessionEnd = Date.now() + mins * 60 * 1000;

        clearInterval(sessionTimer);
        sessionTimer = setInterval(() => {
          const left = Math.max(0, sessionEnd - Date.now());
          const m = Math.floor(left / 60000);
          const s = Math.floor((left % 60000) / 1000);
          $("#timerBtn").textContent = `${m}:${String(s).padStart(2, "0")} left`;

          if (left <= 0) {
            stopSession();
            stopAudio();
            log("Session complete.");
          }
        }, 500);

        log(`Session started: ${mins} minute(s).`);
      }

      function syncUI(v) {
        $("#xiVal").textContent = v.xi.toFixed(3);
        $("#xiMem").textContent = xiMem.toFixed(3);
        $("#activeVal").textContent = String(v.active);
        $("#xiFill").style.width = (v.xi * 100).toFixed(1) + "%";
        $("#beatVal").textContent = approxBeat();
        $("#tauVal").textContent = Number($("#tau").value).toFixed(1) + "s";
      }

      function drawField(v) {
        const canvas = $("#field");
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const visual = clamp($("#visualPower").value, 20, 240) / 100;
        const mode = $("#motionMode").value;
        const push = Math.max(.2, v.xi * visual);
        const n = Math.round(300 * visual);
        const baseR = Math.min(w, h) * (.18 + .18 * xiMem);

        ctx.fillStyle = "rgba(5,7,13,.085)";
        ctx.fillRect(0, 0, w, h);

        const glow = ctx.createRadialGradient(cx, cy, 3, cx, cy, Math.min(w,h) * (.55 + push * .18));
        glow.addColorStop(0, `rgba(122,243,255,${.15 + v.xi * .22})`);
        glow.addColorStop(.38, `rgba(196,163,255,${.08 + xiMem * .18})`);
        glow.addColorStop(.65, `rgba(243,201,122,${.06 + v.xi * .12})`);
        glow.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w,h) * .68, 0, TWO_PI);
        ctx.fill();

        for (let ring = 0; ring < 4; ring++) {
          ctx.strokeStyle = `rgba(122,243,255,${.08 + ring * .025 + xiMem * .05})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, baseR * (.7 + ring * .34), 0, TWO_PI);
          ctx.stroke();
        }

        for (let i = 0; i < n; i++) {
          const t = i / n;
          let a = t * TWO_PI + phase * .007;
          let r = baseR * (1 + .45 * Math.sin(i * .06 + phase * .02 + v.xi * 8));

          if (mode === "spiral") {
            r *= .55 + t * 1.35;
            a += t * 5.6;
          }

          let x = cx + Math.cos(a) * r;
          let y = cy + Math.sin(a * (mode === "mirror" ? 1.18 : 1)) * r * .72;

          if (mode === "mirror") {
            x += Math.sin(phase * .014 + i * .04) * 12 * push;
          }

          const shade = i % 3;
          ctx.fillStyle = shade === 0
            ? `rgba(122,243,255,${.38 + push * .28})`
            : shade === 1
              ? `rgba(196,163,255,${.28 + push * .24})`
              : `rgba(243,201,122,${.34 + push * .25})`;

          ctx.beginPath();
          ctx.arc(x, y, 1.15 + push * 2.2, 0, TWO_PI);
          ctx.fill();

          if (mode === "mirror") {
            ctx.beginPath();
            ctx.arc(w - x, y, 1.15 + push * 2.2, 0, TWO_PI);
            ctx.fill();
          }
        }

        ctx.fillStyle = "rgba(244,241,232,.92)";
        ctx.font = "800 14px Inter, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(running ? "T-7 FIELD ACTIVE" : "T-7 FIELD STANDBY", cx, 26);

        phase += .9;
      }

      function drawScope() {
        const canvas = $("#scope");
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "rgba(5,7,13,.92)";
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(255,255,255,.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(122,243,255,.82)";
        ctx.lineWidth = 2;
        ctx.beginPath();

        const t0 = ac ? ac.currentTime : performance.now() / 1000;
        for (let i = 0; i < w; i++) {
          const t = t0 + i / w * .02;
          let s = 0;
          let W = 0;

          nodes.forEach(n => {
            const g = n.gain?.gain?.value || 0;
            if (g <= .001) return;
            s += g * Math.sin(TWO_PI * n.hz * t + n.phaseRad);
            W += g;
          });

          const y = h / 2 - (W > 0 ? s / W : 0) * h * .38;
          if (i === 0) ctx.moveTo(i, y);
          else ctx.lineTo(i, y);
        }

        ctx.stroke();
      }

      function drawRose(v) {
        const canvas = $("#rose");
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        const cx = w / 2;
        const cy = h / 2;
        const R = Math.min(w,h) * .38;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "rgba(5,7,13,.92)";
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = "rgba(255,255,255,.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, TWO_PI);
        ctx.stroke();

        nodes.forEach(n => {
          const g = n.gain?.gain?.value || 0;
          if (g <= .001) return;

          const t = ac ? ac.currentTime : performance.now() / 1000;
          const a = TWO_PI * n.hz * t + n.phaseRad;
          const rr = R * clamp(g, 0, 1);
          const x = cx + Math.cos(a) * rr;
          const y = cy + Math.sin(a) * rr;

          ctx.strokeStyle = "rgba(243,201,122,.55)";
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(x, y);
          ctx.stroke();

          ctx.fillStyle = "rgba(122,243,255,.95)";
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, TWO_PI);
          ctx.fill();
        });

        const mag = v.W > 0 ? Math.sqrt(v.sumRe * v.sumRe + v.sumIm * v.sumIm) / v.W : 0;
        const a = Math.atan2(v.sumIm, v.sumRe);
        const x = cx + Math.cos(a) * R * mag;
        const y = cy + Math.sin(a) * R * mag;

        ctx.strokeStyle = "rgba(122,243,255,.95)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.stroke();

        ctx.fillStyle = "rgba(244,241,232,.92)";
        ctx.font = "800 13px Inter, system-ui, sans-serif";
        ctx.fillText("Phase Rose / Ξ Vector", 14, 22);
      }

      function loop() {
        rafStarted = true;
        requestAnimationFrame(loop);

        const t = ac ? ac.currentTime : performance.now() / 1000;
        const v = ac ? instantXi(t) : { xi: 0, active: 0, sumRe: 0, sumIm: 0, W: 0 };

        if (!freeze) {
          const tau = clamp($("#tau").value, 0, 12);
          const dt = Math.max(.001, t - (lastAudioT || t));
          const alpha = tau > 0 ? 1 - Math.exp(-dt / tau) : 1;
          xiMem += alpha * (v.xi - xiMem);
          lastAudioT = t;
        }

        syncUI(v);
        drawField(v);
        drawScope();
        drawRose(v);

        frameCount++;
        const now = performance.now();
        if (now - lastFpsT > 600) {
          $("#fps").textContent = String(Math.round(frameCount * 1000 / (now - lastFpsT)));
          frameCount = 0;
          lastFpsT = now;
        }
      }

      function encodeState() {
        const st = {
          master: $("#masterGain").value,
          tau: $("#tau").value,
          visual: $("#visualPower").value,
          wave: $("#waveType").value,
          motion: $("#motionMode").value,
          carriers: CARRIERS.map(c => {
            const box = $(`.carrier[data-carrier="${c.hz}"]`);
            return {
              hz: c.hz,
              gain: $('[data-role="gain"]', box).value,
              pan: $('[data-role="pan"]', box).value,
              phase: $('[data-role="phase"]', box).value,
              mute: $('[data-role="mute"]', box).checked
            };
          })
        };
        return btoa(unescape(encodeURIComponent(JSON.stringify(st))));
      }

      function decodeState(s) {
        try {
          const st = JSON.parse(decodeURIComponent(escape(atob(s))));

          $("#masterGain").value = st.master ?? .34;
          $("#tau").value = st.tau ?? 4;
          $("#visualPower").value = st.visual ?? 125;
          $("#waveType").value = st.wave ?? "sine";
          $("#motionMode").value = st.motion ?? "orbital";

          if (master) master.gain.value = Number($("#masterGain").value);
          if (nodes.length) nodes.forEach(n => n.osc.type = $("#waveType").value);

          if (Array.isArray(st.carriers)) {
            st.carriers.forEach(c => {
              const box = $(`.carrier[data-carrier="${c.hz}"]`);
              const n = nodes.find(x => x.hz === c.hz);
              if (!box) return;

              $('[data-role="gain"]', box).value = c.gain;
              $('[data-role="read"]', box).textContent = Number(c.gain).toFixed(2);
              $('[data-role="pan"]', box).value = c.pan;
              $('[data-role="phase"]', box).value = c.phase;
              $('[data-role="mute"]', box).checked = !!c.mute;

              if (n) {
                n.phaseRad = Number(c.phase) * Math.PI / 180;
                n.muted = !!c.mute;
                smoothGain(n, c.mute ? 0 : Number(c.gain));
                if (n.pan) n.pan.pan.value = Number(c.pan);
              }
            });
          }

          log("State restored.");
        } catch {
          log("State restore failed.");
        }
      }

      const saveStateDebounced = debounce(() => {
        try {
          localStorage.setItem("sof_t7_engine_state_v1", encodeState());
        } catch {}
      }, 220);

      function debounce(fn, ms) {
        let t;
        return (...args) => {
          clearTimeout(t);
          t = setTimeout(() => fn(...args), ms);
        };
      }

      on($("#startBtn"), "click", startAudio);
      on($("#stopBtn"), "click", stopAudio);
      on($("#alignBtn"), "click", alignPhases);
      on($("#randomizeBtn"), "click", randomizePhases);

      on($("#freezeBtn"), "click", () => {
        freeze = !freeze;
        $("#freezeBtn").classList.toggle("active", freeze);
        log(freeze ? "Memory frozen." : "Memory resumed.");
      });

      on($("#resetBtn"), "click", () => {
        xiMem = 0;
        log("Memory reset.");
      });

      on($("#masterGain"), "input", () => {
        if (master && ac) master.gain.setTargetAtTime(Number($("#masterGain").value), ac.currentTime, .05);
        saveStateDebounced();
      });

      on($("#tau"), "input", () => {
        $("#tauVal").textContent = Number($("#tau").value).toFixed(1) + "s";
        saveStateDebounced();
      });

      on($("#visualPower"), "input", saveStateDebounced);

      on($("#waveType"), "change", () => {
        if (nodes.length) nodes.forEach(n => n.osc.type = $("#waveType").value);
        saveStateDebounced();
      });

      on($("#motionMode"), "change", saveStateDebounced);

      on($("#timerBtn"), "click", () => {
        if (sessionTimer) {
          stopSession();
          log("Session stopped.");
        } else {
          startSession();
        }
      });

      $$(".presetBtn").forEach(btn => {
        on(btn, "click", () => applyPreset(btn.dataset.preset));
      });

      $$(".seqBtn").forEach(btn => {
        on(btn, "click", () => runSequence(btn.dataset.seq));
      });

      on($("#stopSeq"), "click", () => {
        stopSequence();
        log("Sequence stopped.");
      });

      on($("#shareBtn"), "click", async () => {
        const hash = encodeState();
        const url = location.origin + location.pathname + "#" + hash;
        history.replaceState(null, "", location.pathname + "#" + hash);
        try {
          await navigator.clipboard.writeText(url);
          toast("State URL copied");
        } catch {
          toast("URL updated");
        }
      });

      on($("#restoreBtn"), "click", () => {
        const hash = location.hash.slice(1);
        if (!hash) {
          toast("No state in URL");
          return;
        }
        ensureAudio();
        decodeState(hash);
      });

      on($("#saveBtn"), "click", () => {
        localStorage.setItem("sof_t7_engine_state_v1", encodeState());
        toast("Local state saved");
        log("Local state saved.");
      });

      on($("#loadBtn"), "click", () => {
        const saved = localStorage.getItem("sof_t7_engine_state_v1");
        if (!saved) {
          toast("No saved state");
          return;
        }
        ensureAudio();
        decodeState(saved);
        toast("Local state loaded");
      });

      document.addEventListener("keydown", e => {
        if (/input|select|textarea/i.test(e.target.tagName)) return;

        const key = e.key.toLowerCase();

        if (key === "s") startAudio();
        if (key === "a") alignPhases();
        if (key === "r") randomizePhases();
        if (e.key === "Escape") stopAudio();
      });

      renderCarriers();

      const hash = location.hash.slice(1);
      if (hash) {
        ensureAudio();
        decodeState(hash);
      }

      loop();
    })();
  