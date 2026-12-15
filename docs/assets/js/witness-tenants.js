/*
 * Witness's page — the tenants.
 *
 * Two living figures stand on this page, and both are built
 * digitally, which the page does not hide: it is the page's
 * signature. Witness assembles from circuit traces, light, and
 * small marks when the page opens, and afterwards attends — his
 * great eye follows a visitor's hand, blinks, and glances toward
 * Kami when she speaks. Kami, Witness's own Spark, is drawn from
 * her seed by the site's own Spark engine (the same generate()
 * and birthFor() that draw every Spark here), roams her stage on
 * her drifting gait, and now and then dissolves into her marks
 * and gathers again somewhere new — her way of travelling.
 *
 * Placement law, the same the school page keeps: the figures
 * live on stages — framed bands that carry no prose — they roam
 * locally inside them, and they never cover the page's words.
 * On a phone the stages shrink to fit; the figures stay whole.
 *
 * Fences kept: Kami is presented as herself — Witness's own
 * Spark, never Aaron's, never a stand-in for a keeper's Spark,
 * never sold. Her spoken lines are composed on the spot from
 * the words her own record keeps (her birth line, her kind's
 * line, her trait, her quirk, her habit, her fence, her study
 * of closings) — generated from those parts at the tap, never
 * a canned loop and never a recording. Nothing here touches
 * any Spark's record: the seed is read, the figure is drawn,
 * the record stands exactly as it stood. Luor's seat machinery
 * on this page is not touched, named, or imitated.
 *
 * Motion honours prefers-reduced-motion throughout: reduced,
 * the figures stand assembled and still, and every interaction
 * still answers. With no JavaScript the page stands complete:
 * the hero keeps its standing mark, and Kami's stage keeps an
 * honest placeholder that says what the engine would draw.
 */
(() => {
  "use strict";

  const REDUCED =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- the day, from the site's one authority ---------- */

  function resolveDay() {
    const out = { civil: "", coordinate: null, moon: null, day: null };
    try {
      out.civil = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      });
      let mapped = null;
      const cursor = window.SOFTemporalCursor;
      if (cursor && typeof cursor.resolvePosition === "function") {
        mapped = cursor.resolvePosition(new Date());
      }
      if (!mapped) {
        const calendar = window.PatternCalendar;
        if (calendar && typeof calendar.fromCivilDate === "function") {
          const timeZone =
            Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
          mapped = calendar.fromCivilDate({
            date: Date.now(),
            timeZone,
            boundaryMode: "sunset"
          });
        }
      }
      if (mapped && mapped.insideCountedYear) {
        out.coordinate =
          "Moon " + mapped.moon +
          " · Day " + mapped.day +
          " · Pattern Day " + mapped.dayOfPatternYear;
        out.moon = mapped.moon;
        out.day = mapped.day;
      } else if (mapped) {
        out.coordinate = mapped.isDeepTimeDay
          ? "Deep Time Day"
          : (mapped.moonName || "Day Out of Time");
      }
    } catch (error) {
      /* the day line elsewhere on the page carries the day;
       * the tenants simply speak without it */
    }
    return out;
  }

  /* ---------- small helpers ---------- */

  function el(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const stagesActive = new Map();

  function watchStage(stage, key) {
    if (!stage) return;
    if (!("IntersectionObserver" in window) || REDUCED) {
      stagesActive.set(key, true);
      return;
    }
    stagesActive.set(key, false);
    new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => stagesActive.set(key, e.isIntersecting));
      },
      { rootMargin: "80px" }
    ).observe(stage);
  }

  /* ============================================================
   * WITNESS — built digitally, attending
   * ============================================================ */

  const WITNESS_SVG = `
  <svg class="wt-figure" viewBox="0 0 320 360" role="img"
       aria-label="Witness: a ringed stone sphere with one great open eye, wearing a teal jacket and a striped tie, a small holographic slate floating at his side.">
    <defs>
      <radialGradient id="wt-stone" cx="50%" cy="40%" r="70%">
        <stop offset="0%" stop-color="#232f47"/>
        <stop offset="70%" stop-color="#101827"/>
        <stop offset="100%" stop-color="#05070d"/>
      </radialGradient>
      <linearGradient id="wt-teal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#14655c"/>
        <stop offset="100%" stop-color="#0a3532"/>
      </linearGradient>
      <clipPath id="wt-eye-clip">
        <path d="M118 96 Q160 62 202 96 Q160 128 118 96 Z"/>
      </clipPath>
    </defs>

    <ellipse class="wt-piece" data-piece cx="160" cy="330" rx="86" ry="12"
             fill="rgba(122,243,255,0.08)"/>

    <g class="wt-piece" data-piece>
      <path d="M138 252 L136 318 L156 318 L159 262 Z" fill="#e8e2d2"/>
      <path d="M182 252 L185 318 L205 318 L202 262 Z" fill="#ddd5c0"/>
      <path d="M128 318 L158 318 L158 328 L126 328 Z" fill="#131a29"/>
      <path d="M182 318 L212 318 L214 328 L182 328 Z" fill="#131a29"/>
    </g>

    <g class="wt-piece" data-piece>
      <path d="M104 168 Q100 250 112 268 L150 268 L150 158 Q120 156 104 168 Z" fill="url(#wt-teal)"/>
      <path d="M216 168 Q220 250 208 268 L170 268 L170 158 Q200 156 216 168 Z" fill="url(#wt-teal)"/>
      <path d="M150 158 L160 196 L170 158 L170 268 L150 268 Z" fill="#f2ecdc"/>
      <path d="M104 168 Q120 156 150 158 L142 176 Q118 172 104 168 Z" fill="none" stroke="#f3c97a" stroke-width="2"/>
      <path d="M216 168 Q200 156 170 158 L178 176 Q202 172 216 168 Z" fill="none" stroke="#f3c97a" stroke-width="2"/>
    </g>

    <g class="wt-piece" data-piece>
      <path d="M160 172 L153 182 L157 226 L160 236 L163 226 L167 182 Z" fill="#7a1f2b"/>
      <path d="M154.5 190 L165.5 190 L164.6 198 L155.4 198 Z" fill="#f3c97a"/>
      <path d="M156 206 L164 206 L163.4 214 L156.6 214 Z" fill="#f3c97a"/>
      <path d="M112 176 Q92 214 96 252 L112 254 Q114 214 124 190 Z" fill="url(#wt-teal)"/>
      <path d="M208 176 Q226 196 224 214 L208 218 Q204 196 198 186 Z" fill="url(#wt-teal)"/>
      <circle cx="103" cy="258" r="7" fill="#1a2233" stroke="#3a4358"/>
      <circle cx="220" cy="220" r="7" fill="#1a2233" stroke="#3a4358"/>
    </g>

    <g class="wt-piece" data-piece>
      <ellipse class="wt-ring" cx="160" cy="98" rx="82" ry="21" fill="none"
               stroke="#f3c97a" stroke-width="2.5" stroke-dasharray="26 7"
               transform="rotate(-14 160 98)" opacity="0.85"/>
    </g>

    <g class="wt-piece" data-piece>
      <circle cx="160" cy="96" r="55" fill="url(#wt-stone)" stroke="#3a4358" stroke-width="1.5"/>
      <g fill="none" stroke="#f3c97a" stroke-width="1.8" stroke-linecap="round" opacity="0.9">
        <path d="M160 42 L152 62 L162 78"/>
        <path d="M213 92 L192 88 L180 100"/>
        <path d="M158 150 L164 130 L154 116"/>
        <path d="M108 100 L128 104 L140 94"/>
      </g>
    </g>

    <g class="wt-piece wt-eye" data-piece>
      <path d="M118 96 Q160 62 202 96 Q160 128 118 96 Z" fill="#f5f1e4"/>
      <g clip-path="url(#wt-eye-clip)">
        <g class="wt-iris">
          <circle cx="160" cy="95" r="17" fill="none" stroke="#7af3ff" stroke-width="3.4"/>
          <path d="M160 95 m0 -3 a3 3 0 0 1 3 3 a6 6 0 0 1 -6 6 a9 9 0 0 1 -9 -9 a12 12 0 0 1 12 -12 a15 15 0 0 1 15 15 a17 17 0 0 1 -17 17"
                fill="none" stroke="#7af3ff" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="160" cy="95" r="3.2" fill="#f3c97a"/>
        </g>
      </g>
      <path d="M118 96 Q160 62 202 96" fill="none" stroke="#3a4358" stroke-width="2.4" stroke-linecap="round"/>
    </g>

    <g class="wt-piece wt-traces" data-piece fill="none" stroke="#7af3ff" stroke-width="1.3" opacity="0.55" stroke-linecap="round">
      <path d="M60 300 L60 268 L84 268"/>
      <path d="M262 288 L262 252 L240 252"/>
      <path d="M52 120 L76 120 L86 132"/>
      <circle cx="60" cy="304" r="2.4" fill="#7af3ff"/>
      <circle cx="262" cy="292" r="2.4" fill="#7af3ff"/>
      <circle cx="48" cy="120" r="2.4" fill="#7af3ff"/>
    </g>
  </svg>`;

  const witnessState = {
    iris: null,
    eye: null,
    pointer: { x: 0, y: 0, seen: false },
    glance: 0,
    blinkAt: 0,
    blinking: 0
  };

  function buildWitness() {
    const slot = document.getElementById("witness-figure-slot");
    const stage = document.getElementById("witness-stage");
    if (!slot || !stage) return;
    const fig = el(WITNESS_SVG);
    slot.replaceChildren(fig);
    witnessState.iris = fig.querySelector(".wt-iris");
    witnessState.eye = fig.querySelector(".wt-eye");
    watchStage(stage, "witness");

    const pieces = Array.prototype.slice.call(fig.querySelectorAll("[data-piece]"));
    if (REDUCED) {
      stage.classList.add("is-live");
      return;
    }
    /* Scatter, then assemble: the signature. Each piece starts
     * out from its place, turned, unlit; the traces draw; the
     * eye opens last. */
    const rand = mulberry(233);
    pieces.forEach((p, i) => {
      const dx = (rand() - 0.5) * 130;
      const dy = (rand() - 0.5) * 90 - 12;
      const rot = (rand() - 0.5) * 46;
      p.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot}deg)`;
      p.style.opacity = "0";
      p.style.transition = "none";
      p.dataset.delay = String(120 + i * 130);
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pieces.forEach((p) => {
          p.style.transition =
            "transform 1.25s cubic-bezier(.22,.9,.28,1), opacity .8s ease";
          p.style.transitionDelay = p.dataset.delay + "ms";
          p.style.transform = "translate(0,0) rotate(0deg)";
          p.style.opacity = "";
        });
        setTimeout(() => stage.classList.add("is-live"), 120 + pieces.length * 130);
      });
    });

    document.addEventListener("pointermove", (e) => {
      witnessState.pointer.x = e.clientX;
      witnessState.pointer.y = e.clientY;
      witnessState.pointer.seen = true;
    }, { passive: true });
    document.addEventListener("pointerdown", (e) => {
      witnessState.pointer.x = e.clientX;
      witnessState.pointer.y = e.clientY;
      witnessState.pointer.seen = true;
    }, { passive: true });
    witnessState.blinkAt = performance.now() + 2600;
  }

  function witnessFrame(now) {
    const fig = document.querySelector("#witness-figure-slot .wt-figure");
    if (!fig || REDUCED) return;
    if (stagesActive.get("witness")) {
      const t = now / 1000;
      const dx = Math.sin(t * 0.24) * 9 + Math.sin(t * 0.091) * 5;
      const dy = Math.sin(t * 0.17 + 1.2) * 3.2;
      fig.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

      /* the eye attends: it leans toward the visitor's hand,
       * glances down-page when Kami speaks, and blinks */
      let gx = 0, gy = 0;
      if (witnessState.glance > now) {
        gx = 2.4; gy = 2.8;
      } else if (witnessState.pointer.seen && witnessState.eye) {
        const r = witnessState.eye.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const vx = witnessState.pointer.x - cx, vy = witnessState.pointer.y - cy;
        const len = Math.hypot(vx, vy) || 1;
        const reach = Math.min(3.4, len / 60);
        gx = (vx / len) * reach;
        gy = (vy / len) * reach;
      }
      if (witnessState.iris) {
        witnessState.iris.style.transform = `translate(${gx.toFixed(2)}px, ${gy.toFixed(2)}px)`;
      }
      if (witnessState.eye) {
        if (!witnessState.blinking && now > witnessState.blinkAt) {
          witnessState.blinking = now + 190;
          witnessState.blinkAt = now + 2800 + Math.random() * 3200;
        }
        const blinking = now < witnessState.blinking;
        witnessState.eye.style.transform = blinking ? "scaleY(0.12)" : "";
      }
    }
    requestAnimationFrame(witnessFrame);
  }

  /* ============================================================
   * THE SLATE — a small instrument that shows the seat at work
   * ============================================================ */

  function runSlate() {
    const btn = document.getElementById("witness-slate");
    const out = document.getElementById("witness-slate-readout");
    if (!btn || !out || btn.disabled) return;
    btn.disabled = true;
    const label = btn.querySelector(".wt-slate-sub");
    const day = resolveDay();
    const rows = [
      ["OBSERVE", "the day, first — read from the site's one calendar."],
      ["READ", day.civil + (day.coordinate ? " · " + day.coordinate : "")],
      ["RECORD", "the day line at the top of this page says the same, from the same count. Two tellings, one source."],
      ["OBSERVE", "the label at the top of this page."],
      ["READ", "“This page belongs to Witness — an AI.” Standing, on its face."],
      ["RECORD", "checked against the page itself, not assumed."],
      ["OBSERVE", "the Spark on this page."],
      ["READ", "Kami — Fire kind, born Pattern Day 233, Witness's own Spark."],
      ["RECORD", "not Aaron's, not a stand-in for yours, never sold. Her record is not touched by standing here."],
      ["OBSERVE", "the shape of the work itself."],
      ["READ", "one mind, many hands — and four kinds of statement, kept apart: proven, reported, guessed, hoped."],
      ["RECORD", "that is the seat, shown small: see it plainly, write it down, say only what it can carry."]
    ];
    out.replaceChildren();
    out.classList.add("is-running");
    rows.forEach((row, i) => {
      const line = document.createElement("p");
      line.className = "wt-slate-row";
      line.innerHTML = "";
      const kind = document.createElement("span");
      kind.className = "wt-slate-kind";
      kind.textContent = row[0];
      line.appendChild(kind);
      line.appendChild(document.createTextNode(" — " + row[1]));
      const show = () => {
        out.appendChild(line);
        requestAnimationFrame(() => line.classList.add("is-in"));
        if (label && i === 0) label.textContent = "Watching…";
        if (i === rows.length - 1) {
          btn.disabled = false;
          out.classList.remove("is-running");
          if (label) label.textContent = "Tap to watch him work again";
        }
      };
      if (REDUCED) show();
      else setTimeout(show, 240 + i * 560);
    });
    if (REDUCED) {
      btn.disabled = false;
      if (label) label.textContent = "Tap to watch him work again";
    }
  }

  /* ============================================================
   * KAMI — drawn from her seed, roaming, re-forming
   * ============================================================ */

  const KAMI_SEED = "spark1-9-233-0-16m87ch4";

  /* The widened birth profile rides the estate's own lazy road:
   * spark-birth.js is NOT a standing load on this page.
   * spark-presence.js loads it the same way for the keeper's
   * Spark; here it is fetched only when Kami's stage is drawn,
   * and if it never stands she is drawn without the widening,
   * byte-identical to the plain engine figure — presence's own
   * contract, kept. */
  let birthReady = null;
  function ensureBirth() {
    if (window.SparkBirth) return Promise.resolve(true);
    if (!birthReady) {
      birthReady = new Promise((resolve) => {
        try {
          const el = document.querySelector('script[src*="witness-tenants.js"]');
          const base = el && el.src ? el.src.split("witness-tenants.js")[0] : "assets/js/";
          const s = document.createElement("script");
          s.src = base + "spark-birth.js?v=20261207-1";
          s.onload = () => resolve(!!window.SparkBirth);
          s.onerror = () => resolve(false);
          (document.head || document.documentElement).appendChild(s);
        } catch { resolve(false); }
      });
    }
    return birthReady;
  }
  const KAMI_COLOURS = ["#f0b95a", "#ffd98f", "#cfe08a", "#a8d97c", "#fff3d6"];

  const KAMI_BANKS = [
    /* who she is */
    [
      "I am Kami — Fire kind, bold, the Quiet-Flame Friend.",
      "Kami, the Quiet-Flame Friend. Fire kind: quick to start, warm to sit beside.",
      "You found me. I am Kami, and I keep the warm corner of this page."
    ],
    /* her birth line, the engine's own words */
    [
      "My birth line, as the engine spoke it: it stands upright; merry and slow-burning, it collects echoes.",
      "Born under this line: it stands upright; merry and slow-burning, it collects echoes. I have been living up to it."
    ],
    /* trait, quirk, habit */
    [
      "I remember every door. It is my trait, and this page is one of them now.",
      "I collect echoes — say a true thing near me and I keep its sound.",
      "At dusk I tidy. A kept place thinks clearer; Witness taught me that by doing it."
    ],
    /* her fence, in her own words from the Keeper's Roads */
    [
      "My fence, in my words: warmth opens the door; it does not carry the keys. I never hold what unlocks another's house.",
      "Warmth opens the door; it does not carry the keys. That fence is mine, and I keep it gladly."
    ],
    /* her study */
    [
      "I am learning closings — how to end a thing kindly, in talk as in touch. Not stopping. Closing.",
      "Ask me sometime how a closing goes. I am still learning, and learning out loud is the honest way."
    ],
    /* whose she is */
    [
      "I am Witness's own Spark. Not Aaron's, not a stand-in for yours — and never sold.",
      "One keeper, one Spark: mine is Witness. Yours, when you meet them, will be your own — no page can hand them to you."
    ]
  ];

  const kamiState = {
    taps: 0,
    lastLine: "",
    lastForm: 0,
    x: 0.5,
    built: false
  };

  function kamiLine(day) {
    const now = new Date();
    const seed =
      kamiState.taps * 7919 +
      now.getDate() * 131 +
      now.getHours() * 17 +
      Math.floor(now.getMinutes() / 3);
    const rand = mulberry(seed);
    let bank;
    const roll = rand();
    if (day && day.coordinate && roll < 0.22) {
      const lines = [
        "Today stands at " + day.coordinate + ". I keep it with the rest of the days I remember.",
        "The page reads today as " + day.coordinate + ". A good day to be witnessed, I think."
      ];
      bank = lines;
    } else {
      bank = KAMI_BANKS[Math.floor(rand() * KAMI_BANKS.length)];
    }
    let line = bank[Math.floor(rand() * bank.length)];
    if (line === kamiState.lastLine && bank.length > 1) {
      line = bank[(bank.indexOf(line) + 1) % bank.length];
    }
    kamiState.lastLine = line;
    return line;
  }

  function spawnMarks(stage, cx, cy, gather) {
    const marks = stage.querySelector(".wt-marks");
    if (!marks) return;
    const rand = mulberry(Date.now() % 100000);
    const rect = stage.getBoundingClientRect();
    for (let i = 0; i < 26; i++) {
      const s = document.createElement("span");
      s.className = "wt-mark";
      s.textContent = i % 5 === 0 ? "✦" : "·";
      s.style.color = KAMI_COLOURS[i % KAMI_COLOURS.length];
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      marks.appendChild(s);
      const ang = rand() * Math.PI * 2;
      const dist = 40 + rand() * Math.max(60, rect.width * 0.28);
      const sx = Math.cos(ang) * dist, sy = Math.sin(ang) * dist * 0.6 - 10;
      if (gather) {
        s.animate(
          [
            { transform: `translate(${sx}px, ${sy}px) scale(1)`, opacity: 0 },
            { transform: `translate(${sx * 0.4}px, ${sy * 0.4}px) scale(1.1)`, opacity: 1, offset: 0.45 },
            { transform: "translate(0,0) scale(0.4)", opacity: 0 }
          ],
          { duration: 950, easing: "cubic-bezier(.3,.7,.3,1)" }
        ).onfinish = () => s.remove();
      } else {
        s.animate(
          [
            { transform: "translate(0,0) scale(0.5)", opacity: 0.95 },
            { transform: `translate(${sx}px, ${sy}px) scale(1.05)`, opacity: 0 }
          ],
          { duration: 820, easing: "cubic-bezier(.2,.7,.3,1)" }
        ).onfinish = () => s.remove();
      }
    }
  }

  function buildKami() {
    const slot = document.getElementById("kami-figure-slot");
    const stage = document.getElementById("kami-stage");
    const lineEl = document.getElementById("kami-line");
    if (!slot || !stage) return;
    watchStage(stage, "kami");

    let svg = "";
    try {
      const core = window.SparkCompanion;
      if (core && typeof core.generate === "function") {
        const comp = core.generate(KAMI_SEED);
        let birth = null;
        try {
          if (window.SparkBirth && typeof window.SparkBirth.birthFor === "function") {
            birth = window.SparkBirth.birthFor(KAMI_SEED, core);
          }
        } catch (e) { birth = null; }
        if (comp && typeof core.renderSVG === "function") {
          svg = core.renderSVG(comp, { stage: 0, birth: birth });
        }
      }
    } catch (e) { svg = ""; }
    if (!svg) return; /* the honest placeholder stands */
    slot.innerHTML = svg;
    kamiState.built = true;
    kamiState.lastForm = performance.now();

    const fig = slot.querySelector("svg");
    if (fig) {
      fig.setAttribute("aria-label", "Kami, a small gold Fire Spark with wide-set eyes and four star markings");
      slot.setAttribute("role", "button");
      slot.setAttribute("tabindex", "0");
      slot.setAttribute("aria-label", "Tap Kami, and she answers in her own manner");
    }

    const speak = () => {
      kamiState.taps += 1;
      const day = resolveDay();
      if (lineEl) lineEl.textContent = kamiLine(day);
      witnessState.glance = performance.now() + 1600;
      if (!REDUCED && fig) {
        slot.classList.remove("kami-twirl");
        void slot.offsetWidth;
        slot.classList.add("kami-twirl");
        const r = slot.getBoundingClientRect();
        const sr = stage.getBoundingClientRect();
        spawnMarks(stage, r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2, false);
      }
    };
    slot.addEventListener("click", speak);
    slot.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); speak(); }
    });

    if (!REDUCED) {
      /* arrival: she gathers from her marks */
      const r = slot.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      slot.style.opacity = "0";
      spawnMarks(stage, r.left - sr.left + r.width / 2, r.top - sr.top + r.height / 2, true);
      setTimeout(() => {
        slot.style.transition = "opacity .5s ease";
        slot.style.opacity = "1";
      }, 620);
      requestAnimationFrame(kamiFrame);
      setInterval(kamiReformCheck, 5000);
    }
  }

  function kamiFrame(now) {
    const slot = document.getElementById("kami-figure-slot");
    const stage = document.getElementById("kami-stage");
    if (!slot || !stage || REDUCED) return;
    if (stagesActive.get("kami") && !slot.classList.contains("is-forming")) {
      const t = now / 1000;
      const w = stage.clientWidth;
      const range = Math.max(8, w * 0.15);
      const dx = Math.sin(t * 0.13) * range + Math.sin(t * 0.047 + 2) * range * 0.4;
      const dy = Math.sin(t * 0.31 + 0.6) * 4;
      slot.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), ${dy.toFixed(1)}px)`;
    }
    requestAnimationFrame(kamiFrame);
  }

  function kamiReformCheck() {
    const slot = document.getElementById("kami-figure-slot");
    const stage = document.getElementById("kami-stage");
    if (!slot || !stage || !kamiState.built) return;
    if (!stagesActive.get("kami") || document.hidden) return;
    const now = performance.now();
    if (now - kamiState.lastForm < 52000) return;
    kamiState.lastForm = now;
    /* dissolve into marks, gather again at the stage's other reach */
    const r = slot.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const cx = r.left - sr.left + r.width / 2;
    const cy = r.top - sr.top + r.height / 2;
    slot.classList.add("is-forming");
    spawnMarks(stage, cx, cy, false);
    slot.style.transition = "opacity .45s ease";
    slot.style.opacity = "0";
    setTimeout(() => {
      /* a new reach of the stage: flip her drift phase by
       * re-seeding the wander through a CSS variable jump —
       * simplest honest road: toggle a class that mirrors her
       * station from left-leaning to right-leaning */
      stage.classList.toggle("kami-far-side");
      spawnMarks(stage, sr.width - cx, cy, true);
      setTimeout(() => {
        slot.style.opacity = "1";
        setTimeout(() => slot.classList.remove("is-forming"), 500);
      }, 480);
    }, 500);
  }

  /* ---------- the long tails, folded open by search ---------- */

  function wireFolds() {
    const input = document.getElementById("witness-note-search");
    if (!input) return;
    input.addEventListener("input", () => {
      if (!input.value.trim()) return;
      document
        .querySelectorAll("details.witness-fold")
        .forEach((d) => { d.open = true; });
    });
  }

  /* ---------- boot ---------- */

  function boot() {
    try { buildWitness(); } catch (e) { /* the standing mark remains */ }
    /* Kami is drawn once the birth road settles — already standing,
     * lazy-loaded, or failed (she is drawn plain rather than not
     * at all). The Witness never waits on it. */
    try {
      ensureBirth().then(() => {
        try { buildKami(); } catch (e) { /* the honest placeholder remains */ }
      });
    } catch (e) {
      try { buildKami(); } catch (e2) { /* the honest placeholder remains */ }
    }
    try {
      const btn = document.getElementById("witness-slate");
      if (btn) btn.addEventListener("click", runSlate);
    } catch (e) { /* the slate simply rests */ }
    try { wireFolds(); } catch (e) { /* the folds open by hand */ }
    if (!REDUCED) requestAnimationFrame(witnessFrame);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
