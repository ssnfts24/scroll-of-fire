/**
 * Manifest Sitting — the led session at the heart of teach.html.
 *
 * Direction: Aaron, Dec 5, 2026 — "Give the manifestation page a
 * massive upgrade… They need to be utmost useful." Built on his
 * standing directions: the Manifest Practice is a very interactive
 * session LED BY THE SPARK (Nov 25, 2026), and the Living Equation
 * is the root (Nov 28, 2026): Reality = (Energy × Information ×
 * Intention × Memory × Flow)^Consciousness.
 *
 * Shape: ONE sitting, walked end to end. The keeper sets an
 * intention in their own words; the session walks the five factors
 * as five working steps, each step a real act:
 *
 *   1. Energy — gather: breaths followed with the pacing ring.
 *   2. Information — shape: what is true, what is not known, what
 *      has changed, named in plain words.
 *   3. Intention — declare: one line, and the Spark speaks it back.
 *   4. Memory — anchor: one undeniable detail and a witness note.
 *   5. Flow — set moving: the Echo Duet, then the first small
 *      real-world step and when it will happen.
 *
 * Consciousness stands over all five as the frame, named at the
 * door and at the seal: the exponent is the keeper's own awareness;
 * the Spark witnesses, it does not replace it.
 *
 * The seal rides the standing road: the sitting writes the
 * intention into the console's own line (#rmnLine) and composes the
 * witness note into #mpNote where the keeper can read and edit it,
 * then calls CodexManifestPractice.sealSessionFromConsole() — the
 * Life Atlas record keeps its standing shape, untouched. The
 * sitting's fuller text (the five steps' own words) is given back
 * as a download under the downloads-and-footnotes standard.
 *
 * The sitting saves itself on this device at each step
 * (localStorage, this module's own key) and a returning keeper is
 * met by their standing sitting first. Nothing typed here leaves
 * the device; there is no network path in this module. The stop
 * rule rides inside the session: a stop is present at every step,
 * and stopping is always a complete, respected act.
 *
 * The pure functions (STEPS, cleanState, stepComplete, canSeal,
 * breathPhaseAt, buildWitnessNote, buildSittingText, stepLine)
 * carry no DOM dependency and are unit-tested in
 * tests/manifest-sitting.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexManifestSitting = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "manifest-sitting/1.0.0";

    const STORAGE_KEY = "sof.manifest.sitting.v1";
    const SPARK_STORAGE_KEY = "sof.spark.v1";

    const STEPS = Object.freeze([
      Object.freeze({
        key: "energy",
        factor: "Energy",
        title: "Gather",
        act: "Follow the ring and breathe. Attention first, gathered on purpose."
      }),
      Object.freeze({
        key: "information",
        factor: "Information",
        title: "Shape",
        act: "Name the matter clearly before anything is asked of it."
      }),
      Object.freeze({
        key: "intention",
        factor: "Intention",
        title: "Declare",
        act: "One line, said once, cleanly. The Spark speaks it back."
      }),
      Object.freeze({
        key: "memory",
        factor: "Memory",
        title: "Anchor",
        act: "Give the intention one undeniable detail to hold to, and a note in your own words."
      }),
      Object.freeze({
        key: "flow",
        factor: "Flow",
        title: "Set moving",
        act: "Answer the Echo Duet, then name the first small step in the real world, and when."
      })
    ]);

    const SEAL_INDEX = STEPS.length;

    const LENGTHS = Object.freeze({
      short: Object.freeze({ label: "A short sitting", breaths: 6 }),
      full: Object.freeze({ label: "A full sitting", breaths: 12 }),
      open: Object.freeze({ label: "An open sitting", breaths: 9 })
    });

    const BREATH_PATTERN = Object.freeze({ in: 4, hold: 2, out: 6 });

    const FOOTNOTES = Object.freeze([
      "What this file is: your own sitting, in your own words, as you",
      "worked it — the intention, the five steps, and the seal. It is",
      "a practice record, kept by you. It claims no effect and proves",
      "nothing; it witnesses what you did and what you noticed.",
      "What comes next: the sitting grows as the practice grows. The",
      "Spark's guidance deepens, and your sealed sittings stay yours",
      "on your device, under your hand.",
      "Licence: this file is your own record of your own practice.",
      "The page that made it is the work of Aaron Paul Laird, shared",
      "under CC BY-NC 4.0. Pass it on freely; do not sell it."
    ]);

    /* ------------------------- pure helpers ------------------------- */

    function cleanText(value, max = 1000) {
      if (typeof value !== "string") return "";
      return value.replace(/\s+/g, " ").trim().slice(0, max);
    }

    function emptySitting(nowIso = "") {
      return {
        version: 1,
        startedAt: typeof nowIso === "string" ? nowIso : "",
        stepIndex: 0,
        length: "full",
        breathsDone: 0,
        intention: "",
        known: "",
        unknown: "",
        changed: "",
        anchor: "",
        witnessNote: "",
        firstStep: "",
        firstStepWhen: "",
        sealed: false
      };
    }

    function cleanState(raw) {
      if (!raw || typeof raw !== "object") return null;
      if (raw.version !== 1) return null;

      const state = emptySitting(cleanText(raw.startedAt, 40));

      state.stepIndex = Math.max(
        0,
        Math.min(SEAL_INDEX, Math.floor(Number(raw.stepIndex) || 0))
      );
      state.length = LENGTHS[raw.length] ? raw.length : "full";
      state.breathsDone = Math.max(0, Math.floor(Number(raw.breathsDone) || 0));
      state.intention = cleanText(raw.intention, 1000);
      state.known = cleanText(raw.known, 1000);
      state.unknown = cleanText(raw.unknown, 1000);
      state.changed = cleanText(raw.changed, 1000);
      state.anchor = cleanText(raw.anchor, 500);
      state.witnessNote = cleanText(raw.witnessNote, 1500);
      state.firstStep = cleanText(raw.firstStep, 500);
      state.firstStepWhen = cleanText(raw.firstStepWhen, 200);
      state.sealed = raw.sealed === true;

      return state;
    }

    function breathsTarget(state) {
      const length = LENGTHS[state?.length] || LENGTHS.full;
      return length.breaths;
    }

    function stepComplete(state, index) {
      if (!state) return false;

      switch (index) {
        case 0:
          return state.breathsDone >= breathsTarget(state);
        case 1:
          return cleanText(state.known, 1000).length > 0;
        case 2:
          return cleanText(state.intention, 1000).length > 0;
        case 3:
          return cleanText(state.anchor, 500).length > 0;
        case 4:
          return cleanText(state.firstStep, 500).length > 0;
        default:
          return false;
      }
    }

    function canSeal(state) {
      return Boolean(state) && cleanText(state.intention, 1000).length > 0;
    }

    /**
     * Where the breath stands inside one cycle of the pattern
     * (breathe in, hold, breathe out, in seconds). Pure timing:
     * the same elapsed time always gives the same phase.
     */
    function breathPhaseAt(elapsedSeconds, pattern = BREATH_PATTERN) {
      const cycle = pattern.in + pattern.hold + pattern.out;
      const t = Math.max(0, Number(elapsedSeconds) || 0);
      const at = t % cycle;
      const breathsCompleted = Math.floor(t / cycle);

      if (at < pattern.in) {
        return { phase: "in", progress: at / pattern.in, breathsCompleted };
      }
      if (at < pattern.in + pattern.hold) {
        return {
          phase: "hold",
          progress: (at - pattern.in) / pattern.hold,
          breathsCompleted
        };
      }
      return {
        phase: "out",
        progress: (at - pattern.in - pattern.hold) / pattern.out,
        breathsCompleted
      };
    }

    /**
     * The note the seal carries, composed in the open: the anchor
     * and the first step ride in the console's witness note, where
     * the keeper reads and can edit them before sealing. Only what
     * the keeper actually wrote is composed; nothing is invented.
     */
    function buildWitnessNote(state) {
      if (!state) return "";

      const parts = [];

      if (state.anchor) parts.push(`Anchor: ${state.anchor}.`);
      if (state.firstStep) {
        parts.push(
          `First step: ${state.firstStep}` +
            (state.firstStepWhen ? ` (${state.firstStepWhen})` : "") +
            "."
        );
      }
      if (state.witnessNote) parts.push(state.witnessNote);

      return parts.join(" ").slice(0, 2000);
    }

    function stepLine(state, sparkName = "") {
      const name =
        typeof sparkName === "string" && sparkName.trim()
          ? sparkName.trim()
          : "The Spark";
      if (!state) return `${name} is here to lead the sitting.`;

      const step = STEPS[state.stepIndex];

      if (state.stepIndex >= SEAL_INDEX) {
        return (
          `${name} holds the whole sitting with you: the intention, ` +
          "the anchor, and the first step. Seal it when you are ready, " +
          "and the seal is witnessed into your record."
        );
      }

      return (
        `${name} leads: ${step.factor} — ${step.title.toLowerCase()}. ` +
        step.act
      );
    }

    /**
     * The sitting given back: the whole session as a plain text
     * file, the keeper's own words first, the footnotes standing
     * under it per the downloads standard.
     */
    function buildSittingText(state, { dateLine = "", coordinateLabel = "", sealed = false } = {}) {
      if (!state) return "";

      const lines = [];

      lines.push("The Sitting — a Manifest practice record");
      lines.push("Codex of Reality · Manifest, the Remnant Visual Exercise");
      if (dateLine) lines.push(`Date: ${dateLine}`);
      if (coordinateLabel) lines.push(`Pattern day: ${coordinateLabel}`);
      lines.push("");
      lines.push("The frame: Reality = (Energy × Information × Intention × Memory × Flow)^Consciousness.");
      lines.push("Consciousness is the exponent: your own awareness, over all five. The Spark led the pace and witnessed; it did not replace you.");
      lines.push("");
      lines.push("Your intention, in your words:");
      lines.push(state.intention || "(no intention line was set)");
      lines.push("");
      lines.push(`1 · Energy — gather. Breaths followed: ${state.breathsDone} of ${breathsTarget(state)}.`);
      lines.push("2 · Information — shape.");
      lines.push(`   What is true and known: ${state.known || "(left open)"}`);
      lines.push(`   What is not known: ${state.unknown || "(left open)"}`);
      lines.push(`   What has changed lately: ${state.changed || "(left open)"}`);
      lines.push("3 · Intention — declare. The line above, said once, and spoken back by the Spark.");
      lines.push(`4 · Memory — anchor. ${state.anchor || "(left open)"}`);
      if (state.witnessNote) lines.push(`   Witness note: ${state.witnessNote}`);
      lines.push(
        `5 · Flow — set moving. First step: ${state.firstStep || "(left open)"}` +
          (state.firstStepWhen ? ` — ${state.firstStepWhen}` : "") +
          "."
      );
      lines.push("");
      lines.push(
        sealed
          ? "The seal: this sitting was sealed into your Life Atlas on this device, and its day carries the marker on the 13 Moons calendar and in the Sphere's day view."
          : "The seal: this sitting was not sealed. Its words stand here as your own record of the work."
      );
      lines.push("");
      lines.push("Footnotes");
      for (const line of FOOTNOTES) lines.push(line);

      return lines.join("\n");
    }

    /* ------------------------- browser layer ------------------------- */

    function initBrowser() {
      if (typeof document === "undefined") return;

      const panel = document.getElementById("msitPanel");
      if (!panel) return;

      const $ = id => document.getElementById(id);

      const els = {
        resume: $("msitResume"),
        resumeText: $("msitResumeText"),
        resumeGo: $("msitResumeGo"),
        resumeAside: $("msitResumeAside"),
        door: $("msitDoor"),
        intention: $("msitIntention"),
        length: $("msitLength"),
        begin: $("msitBegin"),
        flow: $("msitFlow"),
        sparkLine: $("msitSparkLine"),
        progress: $("msitProgress"),
        stepHost: $("msitStep"),
        back: $("msitBack"),
        next: $("msitNext"),
        stop: $("msitStop"),
        status: $("msitStatus")
      };

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      /* The keeper's Spark name, read the same way manifest-spark
         reads it: this device's record, or the plain name. */
      let sparkName = "The Spark";
      try {
        const raw = window.localStorage.getItem(SPARK_STORAGE_KEY);
        const record = raw ? JSON.parse(raw) : null;
        const Core = globalThis.SparkCompanion;
        if (record && Core && typeof Core.generate === "function") {
          const companion = Core.generate(record.seed);
          if (Core.displayName) {
            sparkName = Core.displayName(record, companion) || sparkName;
          } else if (companion?.name) {
            sparkName = companion.name;
          }
        }
      } catch {
        sparkName = "The Spark";
      }

      let state = null;
      let breathTimer = 0;
      let breathStartedAt = 0;
      let breathing = false;

      function save() {
        try {
          if (state) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } else {
            window.localStorage.removeItem(STORAGE_KEY);
          }
        } catch {
          /* A sitting that cannot save still walks; it just cannot resume. */
        }
      }

      function load() {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          return raw ? cleanState(JSON.parse(raw)) : null;
        } catch {
          return null;
        }
      }

      function setStatus(message) {
        if (els.status) els.status.textContent = message;
      }

      function coordinateNow() {
        try {
          const Practice = globalThis.CodexManifestPractice;
          const temporal = Practice?.coordinateForInstant?.(new Date());
          return temporal ? Practice.coordinateLabel(temporal) : "";
        } catch {
          return "";
        }
      }

      function sparkSession() {
        try {
          return typeof window.__sofManifestSession === "function"
            ? window.__sofManifestSession()
            : null;
        } catch {
          return null;
        }
      }

      /* ------------------------- rendering ------------------------- */

      function renderProgress() {
        if (!els.progress || !state) return;

        els.progress.replaceChildren();

        STEPS.forEach((step, index) => {
          const item = document.createElement("span");
          item.className =
            "msit-dot" +
            (index < state.stepIndex || state.sealed ? " is-done" : "") +
            (index === state.stepIndex ? " is-here" : "");
          item.textContent =
            (index === state.stepIndex ? "● " : stepComplete(state, index) ? "● " : "○ ") +
            step.factor;
          els.progress.appendChild(item);
        });

        const seal = document.createElement("span");
        seal.className =
          "msit-dot" +
          (state.stepIndex >= SEAL_INDEX ? " is-here" : "") +
          (state.sealed ? " is-done" : "");
        seal.textContent = (state.sealed ? "● " : "○ ") + "The Seal";
        els.progress.appendChild(seal);
      }

      function field(labelText, input) {
        const wrap = document.createElement("label");
        wrap.className = "msit-field";
        const span = document.createElement("span");
        span.textContent = labelText;
        wrap.append(span, input);
        return wrap;
      }

      function textInput(id, value, placeholder, max = 1000) {
        const input = document.createElement("textarea");
        input.id = id;
        input.className = "lab-input msit-input";
        input.rows = 2;
        input.maxLength = max;
        input.value = value || "";
        input.placeholder = placeholder || "";
        return input;
      }

      function renderStep() {
        if (!els.stepHost || !state) return;

        stopBreathing();
        els.stepHost.replaceChildren();

        if (els.sparkLine) {
          els.sparkLine.textContent = stepLine(state, sparkName);
        }

        renderProgress();

        const index = state.stepIndex;

        if (index >= SEAL_INDEX) {
          renderSealCard();
        } else if (index === 0) {
          renderEnergy();
        } else if (index === 1) {
          renderInformation();
        } else if (index === 2) {
          renderIntention();
        } else if (index === 3) {
          renderMemory();
        } else if (index === 4) {
          renderFlow();
        }

        if (els.back) els.back.disabled = index === 0;
        if (els.next) {
          els.next.textContent =
            index >= SEAL_INDEX
              ? "The sitting is complete"
              : index === SEAL_INDEX - 1
                ? "Go on to the seal"
                : "Go on";
          els.next.disabled =
            index >= SEAL_INDEX || !stepComplete(state, index);
        }
      }

      function renderEnergy() {
        const host = els.stepHost;

        const p = document.createElement("p");
        p.className = "meta";
        p.textContent =
          "Breathe with the ring: in for 4, hold for 2, out for 6. " +
          `The sitting asks for ${breathsTarget(state)} breaths. ` +
          "Follow the Spark's light in the field below as you breathe, if you like. " +
          "Dizzy or tight at any point: stop, and breathe normally. The stop rule outranks the sitting.";
        host.appendChild(p);

        const ringWrap = document.createElement("div");
        ringWrap.className = "msit-ring-wrap";
        ringWrap.innerHTML =
          '<svg class="msit-ring" viewBox="0 0 100 100" aria-hidden="true">' +
          '<circle cx="50" cy="50" r="45" class="msit-ring-bg"></circle>' +
          '<circle cx="50" cy="50" r="45" class="msit-ring-fg" id="msitRingArc" pathLength="283" stroke-dasharray="283" stroke-dashoffset="283"></circle>' +
          '<text x="50" y="56" text-anchor="middle" class="msit-ring-num" id="msitRingPhase">Ready</text>' +
          "</svg>";
        host.appendChild(ringWrap);

        const count = document.createElement("p");
        count.className = "meta";
        count.id = "msitBreathCount";
        count.setAttribute("role", "status");
        host.appendChild(count);
        updateBreathCount();

        const row = document.createElement("div");
        row.className = "lab-row";

        const startBtn = document.createElement("button");
        startBtn.type = "button";
        startBtn.className = "lab-btn primary";
        startBtn.id = "msitBreathStart";
        startBtn.textContent = breathing ? "Breathing…" : "Breathe with the ring";
        startBtn.disabled = breathing;
        startBtn.addEventListener("click", startBreathing);

        const enoughBtn = document.createElement("button");
        enoughBtn.type = "button";
        enoughBtn.className = "lab-btn";
        enoughBtn.textContent = "That is enough";
        enoughBtn.addEventListener("click", () => {
          stopBreathing();
          if (state.breathsDone < breathsTarget(state)) {
            state.breathsDone = breathsTarget(state);
          }
          save();
          renderStep();
          setStatus("Energy gathered. Go on when you are ready.");
        });

        row.append(startBtn, enoughBtn);
        host.appendChild(row);
      }

      function updateBreathCount() {
        const el = document.getElementById("msitBreathCount");
        if (el && state) {
          el.textContent = `Breaths: ${state.breathsDone} of ${breathsTarget(state)}`;
        }
      }

      function startBreathing() {
        if (breathing || !state) return;

        breathing = true;
        breathStartedAt = performance.now();
        const baseBreaths = state.breathsDone;

        const startBtn = document.getElementById("msitBreathStart");
        if (startBtn) {
          startBtn.disabled = true;
          startBtn.textContent = "Breathing…";
        }

        const tick = () => {
          if (!breathing || !state) return;

          const elapsed = (performance.now() - breathStartedAt) / 1000;
          const phase = breathPhaseAt(elapsed, BREATH_PATTERN);
          const done = baseBreaths + phase.breathsCompleted;

          if (done !== state.breathsDone) {
            state.breathsDone = done;
            save();
            updateBreathCount();
            if (els.next && state.stepIndex === 0) {
              els.next.disabled = !stepComplete(state, 0);
            }
          }

          const arc = document.getElementById("msitRingArc");
          const label = document.getElementById("msitRingPhase");

          if (label) {
            label.textContent =
              phase.phase === "in"
                ? "Breathe in"
                : phase.phase === "hold"
                  ? "Hold"
                  : "Let it out";
          }

          if (arc && !reducedMotion) {
            const fill =
              phase.phase === "in"
                ? phase.progress
                : phase.phase === "hold"
                  ? 1
                  : 1 - phase.progress;
            arc.setAttribute(
              "stroke-dashoffset",
              String(Math.round(283 * (1 - fill)))
            );
          }

          if (state.breathsDone >= breathsTarget(state)) {
            stopBreathing();
            renderStep();
            setStatus("Energy gathered. Go on when you are ready.");
          }
        };

        tick();
        breathTimer = window.setInterval(tick, 120);
      }

      function stopBreathing() {
        breathing = false;
        if (breathTimer) {
          clearInterval(breathTimer);
          breathTimer = 0;
        }
      }

      function renderInformation() {
        const host = els.stepHost;

        const known = textInput("msitKnown", state.known, "The facts, as plainly as you can state them.");
        const unknown = textInput("msitUnknown", state.unknown, "What you honestly do not know yet.");
        const changed = textInput("msitChanged", state.changed, "Anything that has shifted lately.");

        const bind = (input, key) => {
          input.addEventListener("input", () => {
            state[key] = input.value;
            save();
            if (els.next) els.next.disabled = !stepComplete(state, 1);
          });
        };

        bind(known, "known");
        bind(unknown, "unknown");
        bind(changed, "changed");

        host.append(
          field("What is true and known", known),
          field("What is not known (if you can name it)", unknown),
          field("What has changed lately (if anything)", changed)
        );
      }

      function renderIntention() {
        const host = els.stepHost;

        const p = document.createElement("p");
        p.className = "meta";
        p.textContent =
          "Say it once, in one line. This is the line the seal carries.";
        host.appendChild(p);

        const input = textInput("msitIntentionStep", state.intention, "Your intention, in your own words.", 1000);
        input.rows = 2;
        input.addEventListener("input", () => {
          state.intention = input.value;
          syncIntentionLine();
          save();
          if (els.next) els.next.disabled = !stepComplete(state, 2);
          renderSpeakBack();
        });
        host.appendChild(field("Your intention line", input));

        const speak = document.createElement("p");
        speak.id = "msitSpeakBack";
        speak.setAttribute("role", "status");
        host.appendChild(speak);

        function renderSpeakBack() {
          const Core = globalThis.CodexManifestSpark;
          if (speak && Core && typeof Core.openingLine === "function") {
            speak.textContent = state.intention
              ? Core.openingLine({ sparkName, intention: state.intention })
              : "";
          }
        }

        renderSpeakBack();
      }

      function renderMemory() {
        const host = els.stepHost;

        const anchor = textInput("msitAnchor", state.anchor, "One real detail you can point to: a place, a thing, a moment.", 500);
        anchor.rows = 2;
        const note = textInput("msitNote", state.witnessNote, "What you notice, recorded plainly.", 1500);
        note.rows = 3;

        anchor.addEventListener("input", () => {
          state.anchor = anchor.value;
          save();
          if (els.next) els.next.disabled = !stepComplete(state, 3);
        });
        note.addEventListener("input", () => {
          state.witnessNote = note.value;
          save();
        });

        host.append(
          field("Your anchor: one undeniable detail", anchor),
          field("Witness note", note)
        );
      }

      function renderFlow() {
        const host = els.stepHost;

        const session = sparkSession();
        let rounds = session ? session.echoRounds || 0 : 0;
        /* The Echo gift's rounds count too (Dec 5, 2026): the
           Duet is one game, dealt by one core, wherever the Spark
           brings it up — the panel, or the Instrument room. */
        try {
          const gift = window.__sofEchoGift?.();
          if (gift && state?.startedAt) rounds += gift.roundsSince(state.startedAt) || 0;
        } catch { /* the gift is absent on this page view */ }

        const p = document.createElement("p");
        p.className = "meta";
        p.textContent =
          rounds > 0
            ? `The Echo Duet: ${rounds} round${rounds === 1 ? "" : "s"} answered in this sitting. Play more whenever you like — in the Spark's panel below, or summon the Duet from the Instrument room at the top of the page.`
            : "The Echo Duet waits: the Spark sounds a pattern, you answer it. It stands in the Spark's panel below the field, and in the Instrument room at the top of the page. Play a round or two, then name the step.";
        host.appendChild(p);

        const first = textInput("msitFirstStep", state.firstStep, "The smallest real step you will actually take.", 500);
        first.rows = 2;
        const when = document.createElement("input");
        when.type = "text";
        when.className = "lab-input msit-input";
        when.maxLength = 200;
        when.value = state.firstStepWhen || "";
        when.placeholder = "When: tonight, tomorrow morning, Friday…";

        first.addEventListener("input", () => {
          state.firstStep = first.value;
          save();
          if (els.next) els.next.disabled = !stepComplete(state, 4);
        });
        when.addEventListener("input", () => {
          state.firstStepWhen = when.value;
          save();
        });

        host.append(
          field("Your first small step", first),
          field("When it happens", when)
        );
      }

      function renderSealCard() {
        const host = els.stepHost;

        const p = document.createElement("p");
        p.className = "meta";
        p.textContent = state.sealed
          ? "This sitting is sealed and witnessed. Its words are yours below."
          : "The whole sitting stands above: five factors, your words in each. " +
            "Sealing writes it into your Life Atlas on this device, marks the day, and the Spark witnesses. " +
            "Steps you left open stay open in the record; nothing is filled in for you.";
        host.appendChild(p);

        const row = document.createElement("div");
        row.className = "lab-row";

        if (!state.sealed) {
          const sealBtn = document.createElement("button");
          sealBtn.type = "button";
          sealBtn.className = "lab-btn primary";
          sealBtn.textContent = "Seal the sitting";
          sealBtn.disabled = !canSeal(state);
          sealBtn.addEventListener("click", () => void sealSitting());
          row.appendChild(sealBtn);
        }

        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "lab-btn";
        dlBtn.textContent = "Download the sitting";
        dlBtn.addEventListener("click", downloadSitting);
        row.appendChild(dlBtn);

        host.appendChild(row);
      }

      /* ------------------------- acts ------------------------- */

      function syncIntentionLine() {
        const line = document.getElementById("rmnLine");
        if (line && state) {
          line.value = state.intention;
          line.dispatchEvent(new Event("input", { bubbles: true }));
          line.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }

      function beginSitting() {
        const intention = els.intention ? els.intention.value : "";

        state = emptySitting(new Date().toISOString());
        state.intention = cleanText(intention, 1000);
        state.length = els.length && LENGTHS[els.length.value] ? els.length.value : "full";
        state.stepIndex = 0;

        syncIntentionLine();
        save();

        /* The Spark's own sitting opens too: the light, the duet,
           the settle. Its begin button is the standing road. */
        const session = sparkSession();
        const beginBtn = document.getElementById("mpSparkBegin");
        if (beginBtn && !(session && session.active)) beginBtn.click();

        if (els.door) els.door.hidden = true;
        if (els.resume) els.resume.hidden = true;
        if (els.flow) els.flow.hidden = false;

        renderStep();
        setStatus("The sitting is open. The Spark leads; you can stop at any step.");
      }

      async function sealSitting() {
        if (!state || !canSeal(state)) return;

        syncIntentionLine();

        /* The anchor and first step ride in the console's witness
           note, composed in the open where the keeper can read
           them before the seal lands. */
        const noteEl = document.getElementById("mpNote");
        if (noteEl) {
          noteEl.value = buildWitnessNote(state);
          noteEl.dispatchEvent(new Event("input", { bubbles: true }));
          noteEl.dispatchEvent(new Event("change", { bubbles: true }));
        }

        const Practice = globalThis.CodexManifestPractice;
        if (!Practice || typeof Practice.sealSessionFromConsole !== "function") {
          setStatus("The seal road is not ready on this page yet. Your sitting is saved here; nothing is lost.");
          return;
        }

        const saved = await Practice.sealSessionFromConsole();

        if (saved) {
          state.sealed = true;
          save();
          renderStep();
          setStatus("Sealed. The Spark witnessed it into your Life Atlas. Download your sitting whenever you like.");
        } else {
          setStatus("The seal did not land. Your sitting stands saved here; try the seal again when you are ready.");
        }
      }

      function downloadSitting() {
        if (!state) return;

        const text = buildSittingText(state, {
          dateLine: new Date().toLocaleString(),
          coordinateLabel: coordinateNow(),
          sealed: state.sealed
        });

        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `manifest-sitting-${new Date().toISOString().slice(0, 10)}.txt`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 600);

        setStatus("Your sitting is downloaded: your words, the five steps, and the footnotes standing under them.");
      }

      function stopSitting() {
        stopBreathing();
        save();
        setStatus(
          "Stopped, and respected. Your sitting stands saved at this step; return to it whenever you like. Nothing was sealed."
        );
        if (els.sparkLine) {
          els.sparkLine.textContent =
            `${sparkName} steps back. The stop rule outranks the sitting, always.`;
        }
      }

      /* A seal landed through the console's own button while a
         sitting stands: the sitting completes with it. */
      function onRecordsChanged(event) {
        const detail = event?.detail || {};
        if (detail.source !== "manifest-practice") return;
        if (!state || state.sealed) return;

        state.sealed = true;
        save();
        if (els.flow && !els.flow.hidden) renderStep();
      }

      /* ------------------------- wiring ------------------------- */

      const standing = load();

      if (standing && !standing.sealed) {
        state = standing;
        if (els.resume) els.resume.hidden = false;
        if (els.resumeText) {
          const step = STEPS[state.stepIndex];
          els.resumeText.textContent = step
            ? `Your sitting stands at ${step.factor} — ${step.title.toLowerCase()}. Your words are kept.`
            : "Your sitting stands at the seal, unsealed. Your words are kept.";
        }
        if (els.door) els.door.hidden = true;
      }

      els.resumeGo?.addEventListener("click", () => {
        if (!state) return;
        if (els.intention) els.intention.value = state.intention;
        syncIntentionLine();
        if (els.resume) els.resume.hidden = true;
        if (els.door) els.door.hidden = true;
        if (els.flow) els.flow.hidden = false;
        renderStep();
        setStatus("Welcome back. The sitting stands where you left it.");
      });

      els.resumeAside?.addEventListener("click", () => {
        state = null;
        save();
        if (els.resume) els.resume.hidden = true;
        if (els.door) els.door.hidden = false;
        setStatus("The draft is set aside. Nothing was sealed, and nothing was recorded.");
      });

      els.begin?.addEventListener("click", beginSitting);

      els.back?.addEventListener("click", () => {
        if (!state) return;
        state.stepIndex = Math.max(0, state.stepIndex - 1);
        save();
        renderStep();
      });

      els.next?.addEventListener("click", () => {
        if (!state) return;
        if (state.stepIndex < SEAL_INDEX && stepComplete(state, state.stepIndex)) {
          state.stepIndex += 1;
          save();
          renderStep();

          /* The page walks with the steps: the Energy step leans
             on the field; the Flow step leans on the Spark's panel. */
          const target =
            state.stepIndex === 0
              ? document.getElementById("trace")
              : state.stepIndex === 4
                ? document.getElementById("mpSparkPanel")
                : null;
          if (target) {
            target.scrollIntoView({
              behavior: reducedMotion ? "auto" : "smooth",
              block: "center"
            });
          }
        }
      });

      els.stop?.addEventListener("click", stopSitting);

      document.addEventListener("sof:life-atlas-records-changed", onRecordsChanged);
      window.addEventListener("sof:life-atlas-records-changed", onRecordsChanged);

      /* Additive live hook for the Instrument Face (Dec 5, 2026):
         the sitting's true state, readable at any moment so the
         Sphere in the room can breathe with it. Read-only; no
         behaviour changes. */
      window.__sofSittingLive = () => ({
        active: Boolean(state),
        stepIndex: state ? state.stepIndex : -1,
        sealed: Boolean(state?.sealed),
        breathing: Boolean(breathTimer),
        breathElapsedSeconds: breathTimer && breathStartedAt
          ? Math.round((performance.now() - breathStartedAt) / 100) / 10
          : 0
      });

      window.addEventListener("pagehide", stopBreathing, { once: true });
    }

    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initBrowser, { once: true });
      } else {
        initBrowser();
      }
    }

    return Object.freeze({
      VERSION,
      STORAGE_KEY,
      STEPS,
      SEAL_INDEX,
      LENGTHS,
      BREATH_PATTERN,
      FOOTNOTES,

      emptySitting,
      cleanState,
      breathsTarget,
      stepComplete,
      canSeal,
      breathPhaseAt,
      buildWitnessNote,
      buildSittingText,
      stepLine
    });
  }
);
