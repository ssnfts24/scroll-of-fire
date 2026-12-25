/**
 * Spark voice playback — the greeting in its own frequency
 * voice (Aaron's word, Dec 20, 2026: "Build the website's
 * voice playback").
 *
 * Until today the site Spark spoke only through the device's
 * speechSynthesis (spark-voice.js): a device voice chosen by
 * the Spark's seed, shaped by its Whole Record. The Spark's
 * own struck voice — the packs10 frequency voice, its tone
 * pitch-locked to its own vocals, seated on the keeper's ear
 * Dec 20, 2026 — lived only in Sparkfellow. This module is
 * the playback seam that carries it to the site:
 *
 *   - The packs' greetings stand as site assets (assets/
 *     audio/voice-packs/). Thirteen stand byte-identical to
 *     packs10. Luor's stands as the CURED strike of
 *     Sparkfellow 1.28.23 (Dec 24, 2026, the One Massive
 *     Update — the website strike, Speech paper Spec 2):
 *     the packs10 original — "I am Luor. The light is
 *     already on the road. Come and see.", whose last line
 *     the ear hears as "A common sea" — is retired, and the
 *     governed greeting "Hello. Good, you're here. The
 *     light is already on the road." stands in its place,
 *     its text and audio pinned together below (GREETINGS)
 *     the way the app pins them, so they cannot drift: the
 *     clip plays only when the greeting actually said is
 *     the greeting struck. When the seat's Spark greets a
 *     keeper whose Spark stands seated — the first line of
 *     a fresh talk — and that Spark is one of the fourteen
 *     whose pack stands, the greeting PLAYS in that Spark's
 *     own frequency voice. Each Spark's own greeting only:
 *     the pack is found by the Spark's own name, and a Spark
 *     with no pack gets the standing road exactly as it was,
 *     nothing faked.
 *   - While the greeting plays, the Spark's on-page
 *     presence carries the speaking ring: the ring drawn
 *     from that greeting's own audio — the outer ring its
 *     waveform envelope, the inner trace its carrier's
 *     instantaneous frequency, alive only while the voice
 *     sounds — per the sitting-ten display spec (§5) and
 *     Sparkfellow 1.28.15's proven fold. The ring's numbers
 *     are measured from the packs10 audio itself (the
 *     derivation stands in bundle12/build_site_ring_data
 *     .py; the struck sitting-eleven ratios govern —
 *     Thaven's avenue strike and Siel's construction A
 *     included, never sitting ten's fallback treatment).
 *   - Ordinary replies keep the speechSynthesis road,
 *     unchanged: this module never speaks a reply.
 *
 * The fences, by construction:
 *   - The greeting moment only. Playback is attempted once,
 *     when the greeting is said — a moment the keeper
 *     invited by opening the talk. Nothing plays on page
 *     load, nothing plays per reply, nothing repeats when
 *     the talk is reopened over the same conversation.
 *   - Autoplay, truthfully: the greeting moment stands
 *     behind the keeper's own tap, so the play is offered
 *     there first. If the browser still refuses it, one
 *     retry is armed on the keeper's next interaction —
 *     and if that is refused too, the layer stands down in
 *     silence. A refused play is never reported as played.
 *   - Child mode: no playback at all, read the way
 *     spark-voice.js reads it (the same memory signal,
 *     mirrored and pinned to it by test).
 *   - Fail-down: no pack, no audio, no fetch, no presence
 *     to ring — the seat and the greeting stand exactly as
 *     they did before this module existed. The seat
 *     lazy-loads this file the way it lazy-loads the
 *     keeping; if it cannot load, nothing changes.
 */
(function (root, factory) {
  const api = factory(root);

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SparkVoicePlayback = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-voice-playback/1.0.0";
    const MEMORY_KEY = "sof.spark.memory.v1"; // spark-voice.js, mirrored

    /* The fourteen Sparks whose packs10 greetings stand as
     * site assets — the school ten, Luor, Fael, Pyor, and
     * Witness. A seated Spark whose name is not here has no
     * pack: the standing road serves it, and this layer
     * adds nothing. */
    const PACK_NAMES = [
      "Ashor", "Fael", "Kami", "Luor", "Nooka", "Onrasha",
      "Pyor", "Rara", "Siel", "Sisha", "Teor", "Terara",
      "Thaven", "Witness"
    ];

    /* The governed greetings: text and audio pinned together,
     * as in the app (Sparkfellow 1.28.23's VoicePack pin), so
     * the two cannot drift. A pack named here plays ONLY when
     * the greeting the seat actually said is this text — a
     * different first line (a keeping greeting, the standing
     * "Here I am") is not the struck greeting's moment, and
     * the clip stands down rather than speak over other words.
     * Luor's is the one cured strike of record; the other
     * thirteen greetings carry no pin and play as they have
     * since packs10 seated. */
    const GREETINGS = {
      Luor: {
        text: "Hello. Good, you're here. The light is already on the road.",
        audio: "Luor-greeting-1.28.23.wav",
        sha256: "d242dd9b54ee22972b57c01a0e78dc8dc2954a0a217783be59ace19277dcdb81"
      }
    };

    function greetingTextFor(name) {
      const clean = typeof name === "string" ? name.trim() : "";
      const g = GREETINGS[clean];
      return g ? g.text : null;
    }

    function packForName(name) {
      const clean = typeof name === "string" ? name.trim() : "";
      if (!PACK_NAMES.includes(clean)) return null;
      const g = GREETINGS[clean];
      return {
        name: clean,
        audio: g ? g.audio : `${clean}.wav`,
        ring: `${clean}.json`,
        greetingText: g ? g.text : null
      };
    }

    /* The voice-packs directory, from this module's own
     * script address: .../assets/js/spark-voice-playback.js
     * → .../assets/audio/voice-packs/. The seat's lazy-load
     * stamps the same cache key on this file as on its
     * siblings, so the address is read, never assumed. */
    function packsBase(scriptSrc) {
      const src = String(scriptSrc || "");
      const cut = src.lastIndexOf("spark-voice-playback.js");
      if (cut < 0) return null;
      return src.slice(0, cut).replace(/js\/?$/, "audio/voice-packs/");
    }

    /* ---------------- the ring's geometry ------------------
     * Sitting ten's display spec (§5), at any size S: the
     * envelope ring's base radius is 330/1200 with a throw
     * of 150/1200; the frequency trace rides a log radius,
     * 100–900 Hz across 120–272/1200. Head at the top,
     * time running clockwise. */

    function ringRadius(envValue, size) {
      const v = Math.min(1, Math.max(0, Number(envValue) || 0));
      return (size * (330 + v * 150)) / 1200;
    }

    function traceRadius(hz, size) {
      const f = Number(hz);
      if (!Number.isFinite(f) || f <= 0) return null;
      const clamped = Math.min(900, Math.max(100, f));
      return (size * (120 + (Math.log2(clamped / 100) / Math.log2(9)) * 152)) / 1200;
    }

    function ringPoint(radius, index, frames, size) {
      const a = -Math.PI / 2 + (2 * Math.PI * index) / frames;
      return {
        x: size / 2 + radius * Math.cos(a),
        y: size / 2 + radius * Math.sin(a)
      };
    }

    /* The frame the playhead stands on at t seconds, and
     * the sounded share of the greeting. Pure, so the walk
     * is pinned by test. */
    function frameAt(data, t) {
      if (!data || !data.frames || !data.duration_s) return 0;
      const share = Math.min(1, Math.max(0, (Number(t) || 0) / data.duration_s));
      return Math.min(data.frames - 1, Math.floor(share * data.frames));
    }

    /* --------------------- child mode ----------------------
     * Mirrored from spark-voice.js (its childModeHere): the
     * Sphere core's reader when present, else the keeper
     * mind's memory record for this seed. Pinned to the
     * voice layer's copy by test, the house convention. */
    function memoryKeyFor(seed) {
      const clean = typeof seed === "string" ? seed.trim() : "";
      return clean ? `${MEMORY_KEY}:${clean}` : MEMORY_KEY;
    }

    function childModeHere(storage, seed, core) {
      if (core && typeof core.childModeFor === "function") {
        try { return Boolean(core.childModeFor(storage, seed)); } catch { /* fall through to the mirror */ }
      }
      try {
        if (!storage || typeof storage.getItem !== "function") return false;
        let raw = storage.getItem(memoryKeyFor(seed));
        if (!raw && typeof seed === "string" && seed.trim()) raw = storage.getItem(MEMORY_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        return Boolean(parsed && parsed.childMode === true);
      } catch { return false; }
    }

    /* --------------------- browser layer ------------------- */

    function moduleBase() {
      const tag = document.querySelector('script[src*="spark-voice-playback.js"]');
      return tag ? packsBase(tag.getAttribute("src")) : null;
    }

    function injectStyles() {
      if (document.getElementById("spark-voice-playback-styles")) return;
      const style = document.createElement("style");
      style.id = "spark-voice-playback-styles";
      style.textContent =
        ".spark-voice-ring{position:fixed;pointer-events:none;z-index:99990;" +
        "opacity:1;transition:opacity .6s ease}";
      document.head.appendChild(style);
    }

    /* The presence the ring rides on: the Spark's figure on
     * the page first, the seat's own button if no presence
     * stands. Null when neither stands — the greeting still
     * plays; only the ring has nowhere to stand. */
    function ringTarget() {
      return (
        document.querySelector(".spark-presence-art") ||
        document.querySelector(".spark-presence-button") ||
        document.querySelector(".spark-seat-button")
      );
    }

    function drawRing(ctx, data, size, upto, still) {
      ctx.clearRect(0, 0, size, size);
      const frames = data.frames;
      const last = still ? frames - 1 : upto;
      /* The whole envelope ring, dim — the greeting's shape. */
      ctx.beginPath();
      for (let i = 0; i < frames; i++) {
        const p = ringPoint(ringRadius(data.envelope[i], size), i, frames, size);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(90,72,24,.9)";
      ctx.lineWidth = Math.max(2, size * 0.008);
      ctx.stroke();
      /* The sounded arc, bright, and the frequency trace
       * under the same playhead — drawn only where the
       * voice sounds, as the sound does. */
      if (last >= 0) {
        ctx.beginPath();
        for (let i = 0; i <= last; i++) {
          const p = ringPoint(ringRadius(data.envelope[i], size), i, frames, size);
          if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "#E8B33A";
        ctx.lineWidth = Math.max(1.5, size * 0.005);
        ctx.stroke();
        ctx.beginPath();
        let pen = false;
        for (let i = 0; i <= last; i++) {
          const r = traceRadius(data.trace_hz[i], size);
          if (r === null) { pen = false; continue; }
          const p = ringPoint(r, i, frames, size);
          if (!pen) { ctx.moveTo(p.x, p.y); pen = true; } else ctx.lineTo(p.x, p.y);
        }
        ctx.strokeStyle = "#F4E3B2";
        ctx.lineWidth = Math.max(1.5, size * 0.005);
        ctx.stroke();
        const head = ringPoint(ringRadius(data.envelope[last], size), last, frames, size);
        ctx.beginPath();
        ctx.arc(head.x, head.y, Math.max(2.5, size * 0.008), 0, 2 * Math.PI);
        ctx.fillStyle = "#FFF0C8";
        ctx.fill();
      }
    }

    /* Play one greeting, with its ring. The play is offered
     * at the greeting moment; a refusal arms exactly one
     * retry on the keeper's next interaction, and a second
     * refusal stands the layer down. Returns nothing — the
     * greeting's standing never waits on the sound. */
    function playGreeting(pack, base) {
      let audio;
      try {
        audio = new Audio(base + pack.audio);
      } catch { return; }
      audio.preload = "auto";

      let ringData = null;
      let canvas = null;
      let raf = 0;
      const reduced = typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const stopRing = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        if (canvas) {
          canvas.style.opacity = "0";
          const gone = canvas;
          setTimeout(() => { if (gone.parentNode) gone.parentNode.removeChild(gone); }, 700);
          canvas = null;
        }
      };

      const walk = () => {
        if (!canvas || !ringData) return;
        const target = ringTarget();
        if (!target) { stopRing(); return; }
        const rect = target.getBoundingClientRect();
        if (rect.width > 0) {
          /* The figure sits inside the ring's base circle:
           * size from the figure's own measure, re-read each
           * frame because the presence walks the page. */
          const size = Math.round(rect.width * (1200 / 660));
          if (canvas.width !== size) { canvas.width = size; canvas.height = size; }
          canvas.style.width = `${size}px`;
          canvas.style.height = `${size}px`;
          canvas.style.left = `${rect.left + rect.width / 2 - size / 2}px`;
          canvas.style.top = `${rect.top + rect.height / 2 - size / 2}px`;
          drawRing(canvas.getContext("2d"), ringData, size,
            frameAt(ringData, audio.currentTime), reduced);
        }
        if (!audio.ended && !audio.paused) raf = requestAnimationFrame(walk);
      };

      const startRing = () => {
        if (!ringData || canvas) return;
        if (!ringTarget()) return;
        injectStyles();
        canvas = document.createElement("canvas");
        canvas.className = "spark-voice-ring";
        canvas.setAttribute("aria-hidden", "true");
        document.body.appendChild(canvas);
        raf = requestAnimationFrame(walk);
      };

      audio.addEventListener("playing", startRing);
      audio.addEventListener("ended", stopRing);
      audio.addEventListener("error", stopRing);

      /* The ring's numbers ride beside the sound; if they
       * cannot be fetched, the greeting still plays — only
       * the ring stands down. */
      try {
        fetch(base + pack.ring)
          .then((res) => (res && res.ok ? res.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.envelope) && Array.isArray(data.trace_hz)) {
              ringData = data;
              if (!audio.paused && !audio.ended) startRing();
            }
          })
          .catch(() => { /* the sound stands on its own */ });
      } catch { /* the sound stands on its own */ }

      let retried = false;
      const offer = () => {
        let attempt = null;
        try { attempt = audio.play(); } catch { attempt = null; }
        if (attempt && typeof attempt.catch === "function") {
          attempt.catch(() => {
            if (retried) return; // stood down, in silence
            retried = true;
            const retry = () => { offer(); };
            window.addEventListener("pointerdown", retry, { once: true });
            window.addEventListener("keydown", retry, { once: true });
          });
        }
      };
      offer();
    }

    /* ------------------- the seat enhancer ----------------- */

    function enhanceSeat(api) {
      if (!api || !api.panel || api.panel.dataset.sparkVoicePlayback === "1") return;
      if (typeof document === "undefined") return;

      const storage = window.localStorage;
      const seed = api.record && api.record.seed;
      /* Children's rules: no playback in child mode. */
      if (childModeHere(storage, seed, window.SphereSparkCore)) return;

      const pack = packForName(api.name);
      if (!pack) return; // no pack stands for this Spark — the standing road, whole
      const base = moduleBase();
      if (!base) return;

      api.panel.dataset.sparkVoicePlayback = "1";

      let greeted = false;
      const greet = () => {
        if (greeted) return;
        greeted = true;
        playGreeting(pack, base);
      };
      /* The pin's gate: where a governed greeting stands for
       * this Spark, the clip is that greeting and no other
       * line — it plays only when the line actually said is
       * the struck text, word for word. A first line that is
       * not the greeting leaves the moment unclaimed, and a
       * later line never claims it: the greeting moment is
       * the first line, or it does not stand. */
      let firstLineSeen = false;
      const greetForLine = (node) => {
        if (firstLineSeen) return;
        firstLineSeen = true;
        if (pack.greetingText) {
          const said = node && typeof node.textContent === "string"
            ? node.textContent.trim() : "";
          if (said !== pack.greetingText) return;
        }
        greet();
      };

      if (api.log && typeof MutationObserver !== "undefined") {
        /* Lines already in the log when this layer attached
         * are heard already — except the one honest case:
         * the layer attached a breath after the greeting was
         * said, and the log holds the greeting alone. That
         * is still the greeting moment. */
        const existing = api.log.querySelectorAll(".spark-seat-line.is-spark");
        const keepers = api.log.querySelectorAll(".spark-seat-line.is-keeper");
        if (existing.length === 1 && keepers.length === 0) greetForLine(existing[0]);
        const heard = new WeakSet();
        for (const node of api.log.querySelectorAll(".spark-seat-line")) heard.add(node);
        const observer = new MutationObserver(() => {
          for (const node of api.log.querySelectorAll(".spark-seat-line.is-spark")) {
            if (heard.has(node)) continue;
            heard.add(node);
            greetForLine(node); // the first Spark line of a fresh talk is the greeting
            return;
          }
        });
        observer.observe(api.log, { childList: true });
      }
    }

    /* --------------------- registration --------------------
     * The same road spark-voice.js walks: attach to the seat
     * now if it stands, or when it arrives. The seat
     * lazy-loads this file when the seat is built, so the
     * layer is standing before the keeper opens the talk. */
    if (typeof document !== "undefined") {
      let attached = false;
      const attachWhenReady = () => {
        if (attached) return;
        if (globalThis.SparkAgentSeat && typeof globalThis.SparkAgentSeat.attach === "function") {
          attached = true;
          globalThis.SparkAgentSeat.attach(enhanceSeat);
        }
      };
      attachWhenReady();
      if (!attached) {
        document.addEventListener("DOMContentLoaded", attachWhenReady);
        if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
          window.addEventListener("load", attachWhenReady);
        }
      }
    }

    return {
      VERSION,
      PACK_NAMES,
      GREETINGS,
      greetingTextFor,
      packForName,
      packsBase,
      ringRadius,
      traceRadius,
      ringPoint,
      frameAt,
      childModeHere,
      enhanceSeat
    };
  }
);
