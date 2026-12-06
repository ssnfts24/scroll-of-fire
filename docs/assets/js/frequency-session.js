/**
 * Frequency Session — the governed session at the head of the
 * Frequency Governance bench (systems/frequencies.html).
 *
 * Direction: Aaron, Dec 5, 2026 — "frequency governance too. They
 * need to be utmost useful." The page already owned every part of
 * a governed session except the session: a measured instrument,
 * a carrier library, decks, a journal. This module runs the
 * page's own governance cycle as ONE session the Spark keeps
 * time for:
 *
 *   Declare → Select → Blend → Hold → Release → Witness
 *
 * (the cycle the page's theory names: Source, Intention, Carrier
 * selection, Harmonic gate, Field playback, Witness, Coherence
 * review, Remnant — the session is that cycle, run.)
 *
 * Governance is the act, made literal:
 *   - every carrier enters through the Harmonic Gate with a
 *     declared state: Full, Reduced (its gain halved, and the
 *     halving is shown), or Held out (it does not sound);
 *   - carriers are named by their exact frequency, the measured
 *     fact; the tradition's names ride along labelled as the
 *     tradition's, never as measured effects;
 *   - the hold runs its declared length with no silent changes,
 *     the session protocol's own rule, and the stop is present
 *     at every phase;
 *   - the witness lands in the page's own journal, and the
 *     session's whole shape is given back as a download under
 *     the downloads-and-footnotes standard.
 *
 * This module builds nothing the bench does not already have: it
 * drives the bench's own controls (the deck cards, the transport,
 * the journal) the way a keeper's hands would, and touches
 * frequency-governance.js not at all. The measured instrument
 * above the session is untouched, and its exactness pins stand.
 *
 * The session saves itself on this device (this module's own
 * key). A session left mid-hold resumes at the Blend: sound does
 * not resume itself, and the page says so rather than pretending.
 * Nothing typed here leaves the device; there is no network path
 * in this module.
 *
 * The pure functions (PHASES, GATE_MULTIPLIERS, cleanSession,
 * effectiveGain, phaseComplete, buildSessionText, phaseLine)
 * carry no DOM dependency and are unit-tested in
 * tests/frequency-session.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexFrequencySession = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "frequency-session/1.0.0";

    const STORAGE_KEY = "sof.frequency.session.v1";
    const SPARK_STORAGE_KEY = "sof.spark.v1";

    const PHASES = Object.freeze([
      Object.freeze({
        key: "declare",
        title: "Declare",
        act: "Name why you are entering, and for how long. No promised effect, only a declared frame."
      }),
      Object.freeze({
        key: "select",
        title: "Select",
        act: "Choose carriers by their exact frequency. Each one enters through the Harmonic Gate with its state declared."
      }),
      Object.freeze({
        key: "blend",
        title: "Blend",
        act: "The decks below are your blend board now. Set the levels with your own hands; start low."
      }),
      Object.freeze({
        key: "hold",
        title: "Hold",
        act: "The field runs its declared length. The Spark keeps time. Nothing changes silently."
      }),
      Object.freeze({
        key: "release",
        title: "Release",
        act: "The field closes down through the page's own fade, carriers released in reverse order."
      }),
      Object.freeze({
        key: "witness",
        title: "Witness",
        act: "Record what was heard and what the body said, separately from what it might mean."
      })
    ]);

    const ROLES = Object.freeze(["Lead", "Support", "Pulse"]);

    const GATE_MULTIPLIERS = Object.freeze({
      full: 1,
      reduced: 0.5,
      held: 0
    });

    const GATE_LABELS = Object.freeze({
      full: "Full — sounds at its set level",
      reduced: "Reduced — sounds at half its set level",
      held: "Held out — does not sound"
    });

    const LENGTHS_MINUTES = Object.freeze([3, 7, 15, 25]);

    const FOOTNOTES = Object.freeze([
      "What this file is: the shape of one governed session, as it",
      "was declared and run: the carriers by their exact frequencies",
      "(the measured fact), the gate each one entered by, the levels,",
      "the timing, and your witness. Names like Restoration are the",
      "tradition's names, labelled as the tradition's; they name an",
      "intended frame, not a measured effect.",
      "What comes next: the governed session deepens as the bench",
      "grows. Your saved witnesses stay in the page's journal on this",
      "device, and your session shapes stay yours.",
      "Licence: this file is your own record of your own session.",
      "The page that made it is the work of Aaron Paul Laird, shared",
      "under CC BY-NC 4.0. Pass it on freely; do not sell it."
    ]);

    /* ------------------------- pure helpers ------------------------- */

    function cleanText(value, max = 1000) {
      if (typeof value !== "string") return "";
      return value.replace(/\s+/g, " ").trim().slice(0, max);
    }

    function clampNumber(value, min, max, fallback) {
      const n = Number(value);
      if (!Number.isFinite(n)) return fallback;
      return Math.max(min, Math.min(max, n));
    }

    function emptyCarrier() {
      return { hz: null, gain: 64, gate: "full" };
    }

    function emptySession(nowIso = "") {
      return {
        version: 1,
        startedAt: typeof nowIso === "string" ? nowIso : "",
        phaseIndex: 0,
        intention: "",
        lengthMinutes: 7,
        carriers: [emptyCarrier(), emptyCarrier(), emptyCarrier()],
        blendSet: false,
        heldSeconds: null,
        bodySignal: "",
        witnessNote: "",
        complete: false
      };
    }

    function cleanCarrier(raw) {
      const carrier = emptyCarrier();
      if (!raw || typeof raw !== "object") return carrier;

      const hz = Number(raw.hz);
      carrier.hz = Number.isFinite(hz) && hz >= 20 && hz <= 2200 ? hz : null;
      carrier.gain = Math.round(clampNumber(raw.gain, 0, 100, 64));
      carrier.gate = GATE_MULTIPLIERS[raw.gate] !== undefined ? raw.gate : "full";

      return carrier;
    }

    function cleanSession(raw) {
      if (!raw || typeof raw !== "object") return null;
      if (raw.version !== 1) return null;

      const session = emptySession(cleanText(raw.startedAt, 40));

      session.phaseIndex = Math.max(
        0,
        Math.min(PHASES.length - 1, Math.floor(Number(raw.phaseIndex) || 0))
      );
      session.intention = cleanText(raw.intention, 1000);
      session.lengthMinutes = LENGTHS_MINUTES.includes(Number(raw.lengthMinutes))
        ? Number(raw.lengthMinutes)
        : 7;
      session.carriers = [0, 1, 2].map(i =>
        cleanCarrier(Array.isArray(raw.carriers) ? raw.carriers[i] : null)
      );
      session.blendSet = raw.blendSet === true;
      session.heldSeconds =
        raw.heldSeconds == null
          ? null
          : clampNumber(raw.heldSeconds, 0, 25 * 60, null);
      session.bodySignal = cleanText(raw.bodySignal, 1000);
      session.witnessNote = cleanText(raw.witnessNote, 1500);
      session.complete = raw.complete === true;

      return session;
    }

    /** The level a carrier actually sounds at, gate applied. */
    function effectiveGain(carrier) {
      if (!carrier || carrier.hz === null) return 0;
      const multiplier = GATE_MULTIPLIERS[carrier.gate] ?? 1;
      return Math.round(clampNumber(carrier.gain, 0, 100, 64) * multiplier);
    }

    function soundingCarriers(session) {
      if (!session) return [];
      return session.carriers
        .map((carrier, index) => ({ ...carrier, role: ROLES[index], deck: index }))
        .filter(carrier => carrier.hz !== null && effectiveGain(carrier) > 0);
    }

    function phaseComplete(session, index) {
      if (!session) return false;

      switch (index) {
        case 0:
          return cleanText(session.intention, 1000).length > 0;
        case 1:
          return soundingCarriers(session).length > 0;
        case 2:
          return session.blendSet === true;
        case 3:
          return session.heldSeconds !== null;
        case 4:
          return session.heldSeconds !== null;
        case 5:
          return session.complete === true;
        default:
          return false;
      }
    }

    function phaseLine(session, sparkName = "") {
      const name =
        typeof sparkName === "string" && sparkName.trim()
          ? sparkName.trim()
          : "The Spark";
      if (!session) return `${name} keeps this session.`;

      const phase = PHASES[session.phaseIndex];
      if (!phase) return `${name} keeps this session.`;

      if (phase.key === "hold") {
        return (
          `${name} keeps time: ${session.lengthMinutes} minutes declared, ` +
          "and the field will not change under you. Stop is yours at any moment."
        );
      }

      return `${name} keeps the session: ${phase.title} — ${phase.act}`;
    }

    /**
     * The session given back: its whole shape as a plain text
     * file. Carriers stand by exact frequency; a tradition name,
     * where the keeper chose one, is labelled the tradition's.
     */
    function buildSessionText(session, { dateLine = "", carrierNames = {} } = {}) {
      if (!session) return "";

      const lines = [];

      lines.push("A Governed Session — Frequency Governance");
      lines.push("Codex of Reality · the Sound Observatory");
      if (dateLine) lines.push(`Date: ${dateLine}`);
      lines.push("");
      lines.push("Declared intention:");
      lines.push(session.intention || "(no intention was declared)");
      lines.push(`Declared length: ${session.lengthMinutes} minutes.`);
      lines.push(
        session.heldSeconds === null
          ? "The hold: this session's hold did not run to its count on the page."
          : `The hold: the field sounded for ${Math.round(session.heldSeconds)} seconds of its declared ${session.lengthMinutes * 60}.`
      );
      lines.push("");
      lines.push("The carriers, by exact frequency (the measured fact):");

      session.carriers.forEach((carrier, index) => {
        if (carrier.hz === null) {
          lines.push(`${ROLES[index]}: no carrier chosen.`);
          return;
        }
        const tradition = carrierNames[carrier.hz]
          ? ` The tradition's name for it: ${carrierNames[carrier.hz]} (the tradition's, not a measured effect).`
          : "";
        lines.push(
          `${ROLES[index]}: ${carrier.hz} Hz, set level ${carrier.gain}, gate ${carrier.gate} — sounds at ${effectiveGain(carrier)}.${tradition}`
        );
      });

      lines.push("");
      lines.push("Witness:");
      lines.push(`Body signal: ${session.bodySignal || "(left open)"}`);
      lines.push(`Note: ${session.witnessNote || "(left open)"}`);
      lines.push("");
      lines.push("Footnotes");
      for (const line of FOOTNOTES) lines.push(line);

      return lines.join("\n");
    }

    /* ------------------------- browser layer ------------------------- */

    function initBrowser() {
      if (typeof document === "undefined") return;

      const panel = document.getElementById("fsesPanel");
      if (!panel) return;

      const $ = id => document.getElementById(id);

      const els = {
        resume: $("fsesResume"),
        resumeText: $("fsesResumeText"),
        resumeGo: $("fsesResumeGo"),
        resumeAside: $("fsesResumeAside"),
        open: $("fsesOpen"),
        openBtn: $("fsesOpenBtn"),
        flow: $("fsesFlow"),
        sparkLine: $("fsesSparkLine"),
        progress: $("fsesProgress"),
        stepHost: $("fsesStep"),
        back: $("fsesBack"),
        next: $("fsesNext"),
        stop: $("fsesStop"),
        status: $("fsesStatus")
      };

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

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

      let session = null;
      let holdTimer = 0;
      let holdStartedAt = 0;
      let holdElapsedBase = 0;

      function save() {
        try {
          if (session) {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
          } else {
            window.localStorage.removeItem(STORAGE_KEY);
          }
        } catch {
          /* A session that cannot save still runs; it just cannot resume. */
        }
      }

      function load() {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          return raw ? cleanSession(JSON.parse(raw)) : null;
        } catch {
          return null;
        }
      }

      function setStatus(message) {
        if (els.status) els.status.textContent = message;
      }

      function isPlaying() {
        return /active/i.test(document.getElementById("stateText")?.textContent || "");
      }

      /** The bench's carriers, read from the instrument's own tone
          list: exact frequencies, labels as the page states them. */
      function carrierChoices() {
        const choices = [];
        const select = document.getElementById("instTone");
        if (select) {
          for (const option of select.options) {
            const hz = Number(option.value);
            if (Number.isFinite(hz) && hz >= 20 && hz <= 2200) {
              choices.push({ hz, label: option.textContent.trim() || `${hz} Hz` });
            }
          }
        }
        if (!choices.length) {
          for (const hz of [144, 285, 369, 396, 417, 432, 528, 639, 741, 852, 963]) {
            choices.push({ hz, label: `${hz} Hz` });
          }
        }
        return choices;
      }

      function carrierNames() {
        const names = {};
        for (const choice of carrierChoices()) {
          const match = choice.label.match(/Hz\s*[·—-]\s*(.+)$/);
          if (match) names[choice.hz] = match[1].trim();
        }
        return names;
      }

      /* ------------------------- rendering ------------------------- */

      function renderProgress() {
        if (!els.progress || !session) return;

        els.progress.replaceChildren();

        PHASES.forEach((phase, index) => {
          const item = document.createElement("span");
          item.className =
            "fses-dot" +
            (index < session.phaseIndex || session.complete ? " is-done" : "") +
            (index === session.phaseIndex ? " is-here" : "");
          item.textContent =
            (index === session.phaseIndex ? "● " : phaseComplete(session, index) ? "● " : "○ ") +
            phase.title;
          els.progress.appendChild(item);
        });
      }

      function renderStep() {
        if (!els.stepHost || !session) return;

        els.stepHost.replaceChildren();

        if (els.sparkLine) {
          els.sparkLine.textContent = phaseLine(session, sparkName);
        }

        renderProgress();

        const index = session.phaseIndex;

        if (index === 0) renderDeclare();
        else if (index === 1) renderSelect();
        else if (index === 2) renderBlend();
        else if (index === 3) renderHold();
        else if (index === 4) renderRelease();
        else if (index === 5) renderWitness();

        if (els.back) els.back.disabled = index === 0;
        if (els.next) {
          els.next.textContent =
            index >= PHASES.length - 1 ? "The session is complete" : "Go on";
          els.next.disabled =
            index >= PHASES.length - 1 || !phaseComplete(session, index);
        }
      }

      function field(labelText, input) {
        const wrap = document.createElement("label");
        wrap.className = "fses-field";
        const span = document.createElement("span");
        span.textContent = labelText;
        wrap.append(span, input);
        return wrap;
      }

      function note(text) {
        const p = document.createElement("p");
        p.className = "fine";
        p.textContent = text;
        return p;
      }

      function renderDeclare() {
        const host = els.stepHost;

        const intention = document.createElement("textarea");
        intention.className = "fses-input";
        intention.rows = 2;
        intention.maxLength = 1000;
        intention.value = session.intention || "";
        intention.placeholder = "Why you are entering, in your own words.";
        intention.addEventListener("input", () => {
          session.intention = intention.value;
          save();
          if (els.next) els.next.disabled = !phaseComplete(session, 0);
        });

        const length = document.createElement("select");
        length.className = "fses-input";
        for (const minutes of LENGTHS_MINUTES) {
          const option = document.createElement("option");
          option.value = String(minutes);
          option.textContent = `${minutes} minutes`;
          if (minutes === session.lengthMinutes) option.selected = true;
          length.appendChild(option);
        }
        length.addEventListener("change", () => {
          session.lengthMinutes = Number(length.value) || 7;
          save();
        });

        host.append(
          field("Your intention", intention),
          field("How long the field will sound", length),
          note(
            "The frame, from the ground rules: keep the volume comfortable, start low, " +
            "headphones or a speaker for the low carriers, and do not use this while driving " +
            "or doing anything that needs your full attention."
          )
        );
      }

      function renderSelect() {
        const host = els.stepHost;
        const choices = carrierChoices();

        host.appendChild(
          note(
            "Frequencies are the measured fact: the bench generates each one exactly as stated. " +
            "Where a name rides with a number, the name is the tradition's, and it is labelled so."
          )
        );

        session.carriers.forEach((carrier, index) => {
          const row = document.createElement("div");
          row.className = "fses-carrier";

          const title = document.createElement("strong");
          title.textContent = `${ROLES[index]} (Deck ${"ABC"[index]})`;
          row.appendChild(title);

          const tone = document.createElement("select");
          tone.className = "fses-input";
          const none = document.createElement("option");
          none.value = "";
          none.textContent = "No carrier";
          tone.appendChild(none);
          for (const choice of choices) {
            const option = document.createElement("option");
            option.value = String(choice.hz);
            option.textContent = choice.label;
            if (carrier.hz === choice.hz) option.selected = true;
            tone.appendChild(option);
          }
          tone.addEventListener("change", () => {
            carrier.hz = tone.value === "" ? null : Number(tone.value);
            save();
            if (els.next) els.next.disabled = !phaseComplete(session, 1);
          });

          const gain = document.createElement("input");
          gain.type = "range";
          gain.min = "0";
          gain.max = "100";
          gain.step = "1";
          gain.className = "fses-input";
          gain.value = String(carrier.gain);
          gain.addEventListener("input", () => {
            carrier.gain = Number(gain.value);
            save();
            updateGateReadout();
          });

          const gate = document.createElement("select");
          gate.className = "fses-input";
          for (const key of Object.keys(GATE_MULTIPLIERS)) {
            const option = document.createElement("option");
            option.value = key;
            option.textContent = GATE_LABELS[key];
            if (carrier.gate === key) option.selected = true;
            gate.appendChild(option);
          }
          gate.addEventListener("change", () => {
            carrier.gate = gate.value;
            save();
            updateGateReadout();
          });

          const readout = document.createElement("p");
          readout.className = "fine fses-gate-read";
          readout.dataset.role = ROLES[index];

          const updateGateReadout = () => {
            readout.textContent =
              carrier.hz === null
                ? "No carrier on this deck."
                : `Sounds at ${effectiveGain(carrier)} of 100 through the ${carrier.gate} gate.`;
          };
          updateGateReadout();

          row.append(
            field("Carrier", tone),
            field("Set level", gain),
            field("The Harmonic Gate", gate),
            readout
          );
          host.appendChild(row);
        });

        const applyRow = document.createElement("div");
        applyRow.className = "button-row";
        const applyBtn = document.createElement("button");
        applyBtn.type = "button";
        applyBtn.className = "fg-btn gold";
        applyBtn.textContent = "Set the blend on the decks";
        applyBtn.addEventListener("click", () => {
          applyBlend();
          renderStep();
        });
        applyRow.appendChild(applyBtn);
        host.appendChild(applyRow);
      }

      /** Write the governed blend onto the bench's own deck cards,
          the way a keeper's hands would: values in, events fired,
          mute pressed where the gate holds a carrier out. */
      function applyBlend() {
        if (!session) return;

        session.carriers.forEach((carrier, index) => {
          const card = document.querySelector(`.deck-card[data-deck="${index}"]`);
          if (!card) return;

          const setValue = (selector, value) => {
            const input = card.querySelector(selector);
            if (!input) return;
            input.value = String(value);
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
          };

          if (carrier.hz !== null) setValue(".deck-freq", carrier.hz);
          setValue(".deck-vol", effectiveGain(carrier));

          const held = carrier.gate === "held" || carrier.hz === null;
          const muted = card.classList.contains("is-muted");
          if (held !== muted) {
            card.querySelector(".deck-mute")?.click();
          }
        });

        session.blendSet = true;
        save();
        setStatus("The blend stands on the decks, gates as declared. The Blend step is next: set the levels by hand if you want them different.");
        document.getElementById("deckGrid")?.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start"
        });
      }

      function renderBlend() {
        const host = els.stepHost;

        host.appendChild(
          note(
            "The decks below are the blend board. What the session set stands there with the gates applied; " +
            "anything you change by hand from here is yours, and the shape you download will read the decks as they stand at the witness. " +
            "Master volume is the bench's own: start low, raise slowly."
          )
        );

        const row = document.createElement("div");
        row.className = "button-row";
        const toDecks = document.createElement("button");
        toDecks.type = "button";
        toDecks.className = "fg-btn";
        toDecks.textContent = "Go to the decks";
        toDecks.addEventListener("click", () => {
          document.getElementById("deckGrid")?.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            block: "start"
          });
        });
        row.appendChild(toDecks);
        host.appendChild(row);
      }

      function renderHold() {
        const host = els.stepHost;

        const read = document.createElement("p");
        read.id = "fsesHoldRead";
        read.setAttribute("role", "status");
        read.textContent = `Declared: ${session.lengthMinutes} minutes. The field has not started.`;
        host.appendChild(read);

        const row = document.createElement("div");
        row.className = "button-row";

        const startBtn = document.createElement("button");
        startBtn.type = "button";
        startBtn.className = "fg-btn primary";
        startBtn.id = "fsesHoldStart";
        startBtn.textContent = "Start the hold";
        startBtn.addEventListener("click", startHold);

        const endBtn = document.createElement("button");
        endBtn.type = "button";
        endBtn.className = "fg-btn";
        endBtn.textContent = "End the hold now";
        endBtn.addEventListener("click", () => endHold(false));

        row.append(startBtn, endBtn);
        host.appendChild(row);

        host.appendChild(
          note("Breath pace, if you want it, stands in the Preset Forge above the decks. Nothing in the field changes silently during a hold; if it must change, end the hold and begin the shape again.")
        );
      }

      function startHold() {
        if (!session || holdTimer) return;

        /* Unlock first, the bench's own road, then the transport. */
        document.getElementById("soundCheckBtn")?.click();
        document.getElementById("playBtn")?.click();

        holdStartedAt = performance.now();
        holdElapsedBase = 0;

        const total = session.lengthMinutes * 60;
        const startBtn = document.getElementById("fsesHoldStart");
        if (startBtn) startBtn.disabled = true;

        const tick = () => {
          const elapsed =
            holdElapsedBase + (performance.now() - holdStartedAt) / 1000;
          const read = document.getElementById("fsesHoldRead");
          if (read) {
            const left = Math.max(0, Math.ceil(total - elapsed));
            read.textContent =
              `The field is sounding. ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} of the declared ${session.lengthMinutes} minutes remain.`;
          }
          if (elapsed >= total) endHold(true);
        };

        tick();
        holdTimer = window.setInterval(tick, 500);
      }

      function endHold(completed) {
        if (!session) return;

        if (!holdTimer && !holdStartedAt) {
          setStatus("The hold has not started. Start it, and the Spark keeps its count.");
          return;
        }

        if (holdTimer) {
          clearInterval(holdTimer);
          holdTimer = 0;
        }

        const elapsed = Math.min(
          session.lengthMinutes * 60,
          holdElapsedBase +
            (holdStartedAt ? (performance.now() - holdStartedAt) / 1000 : 0)
        );
        session.heldSeconds = Math.round(elapsed);
        save();

        if (els.next) els.next.disabled = !phaseComplete(session, 3);
        setStatus(
          completed
            ? "The hold ran its declared length. Release is next."
            : "The hold ended by your hand, which is always allowed. Release is next."
        );

        const read = document.getElementById("fsesHoldRead");
        if (read) {
          read.textContent = `The hold stands at ${session.heldSeconds} seconds. Go on to the release.`;
        }
      }

      function renderRelease() {
        const host = els.stepHost;

        const order = soundingCarriers(session)
          .slice()
          .reverse()
          .map(c => `${c.hz} Hz (${c.role.toLowerCase()})`)
          .join(", ");

        host.appendChild(
          note(
            order
              ? `Release order, last chosen, first released: ${order}. The bench fades as one field through its own fade time; the order is the order you witness them leave.`
              : "No carrier sounded in this session, so the release is a formality: the field is already quiet."
          )
        );

        const row = document.createElement("div");
        row.className = "button-row";
        const releaseBtn = document.createElement("button");
        releaseBtn.type = "button";
        releaseBtn.className = "fg-btn primary";
        releaseBtn.textContent = isPlaying() ? "Release the field" : "The field is quiet";
        releaseBtn.disabled = !isPlaying();
        releaseBtn.addEventListener("click", () => {
          document.getElementById("stopBtn")?.click();
          releaseBtn.disabled = true;
          releaseBtn.textContent = "The field is released";
          setStatus("Released. The witness is the last step.");
        });
        row.appendChild(releaseBtn);
        host.appendChild(row);
      }

      function renderWitness() {
        const host = els.stepHost;

        const body = document.createElement("textarea");
        body.className = "fses-input";
        body.rows = 2;
        body.maxLength = 1000;
        body.value = session.bodySignal || "";
        body.placeholder = "What the body said: breath, posture, tension, ease.";
        body.addEventListener("input", () => {
          session.bodySignal = body.value;
          save();
        });

        const noteInput = document.createElement("textarea");
        noteInput.className = "fses-input";
        noteInput.rows = 3;
        noteInput.maxLength = 1500;
        noteInput.value = session.witnessNote || "";
        noteInput.placeholder = "What you noticed, recorded plainly, before any meaning is assigned.";
        noteInput.addEventListener("input", () => {
          session.witnessNote = noteInput.value;
          save();
        });

        host.append(field("Body signal", body), field("Witness note", noteInput));

        const row = document.createElement("div");
        row.className = "button-row";

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "fg-btn primary";
        saveBtn.textContent = session.complete
          ? "Witness saved to the journal"
          : "Save the witness to the journal";
        saveBtn.disabled = session.complete;
        saveBtn.addEventListener("click", saveWitness);

        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "fg-btn";
        dlBtn.textContent = "Download the session shape";
        dlBtn.addEventListener("click", downloadSession);

        row.append(saveBtn, dlBtn);
        host.appendChild(row);
      }

      function saveWitness() {
        if (!session) return;

        const set = (id, value) => {
          const el = document.getElementById(id);
          if (el) {
            el.value = value;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.dispatchEvent(new Event("change", { bubbles: true }));
          }
        };

        set("journalIntention", session.intention);
        set("journalBody", session.bodySignal);
        set("journalNote", session.witnessNote);
        document.getElementById("saveJournal")?.click();

        session.complete = true;
        save();
        renderStep();
        if (els.open) els.open.hidden = false;
        setStatus("The witness stands in the page's journal, below. The session shape is yours to download, and the door stands open for another session.");
      }

      function downloadSession() {
        if (!session) return;

        const text = buildSessionText(session, {
          dateLine: new Date().toLocaleString(),
          carrierNames: carrierNames()
        });

        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `governed-session-${new Date().toISOString().slice(0, 10)}.txt`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 600);

        setStatus("Your session shape is downloaded: carriers by exact frequency, gates, timing, witness, and the footnotes standing under them.");
      }

      /* ------------------------- acts ------------------------- */

      function openFlow(resumed) {
        if (els.open) els.open.hidden = true;
        if (els.resume) els.resume.hidden = true;
        if (els.flow) els.flow.hidden = false;
        renderStep();
        if (resumed) {
          setStatus("Welcome back. The session stands where you left it; the blend is re-set on the decks when you reach it.");
        }
      }

      function stopSession() {
        if (holdTimer) {
          clearInterval(holdTimer);
          holdTimer = 0;
        }
        if (isPlaying()) document.getElementById("stopBtn")?.click();
        save();
        setStatus("Stopped, and respected. The session stands saved at this phase; sound does not resume itself, and the page will not pretend it did.");
        if (els.sparkLine) {
          els.sparkLine.textContent = `${sparkName} steps back. The stop is yours at every phase, always.`;
        }
      }

      /* ------------------------- wiring ------------------------- */

      const standing = load();

      if (standing && !standing.complete) {
        session = standing;
        /* A hold never resumes as a hold: the field is quiet now,
           whatever the stored phase says. Resume at the Blend. */
        let resumedNote = "";
        if (session.phaseIndex > 2) {
          session.phaseIndex = 2;
          session.heldSeconds = null;
          resumedNote = " It stood in the hold when you left; it resumes at the Blend, with the field quiet.";
          save();
        }
        if (els.resume) els.resume.hidden = false;
        if (els.open) els.open.hidden = true;
        if (els.resumeText) {
          els.resumeText.textContent =
            `Your governed session stands at ${PHASES[session.phaseIndex].title}. Your declaration and carriers are kept.${resumedNote}`;
        }
      }

      els.resumeGo?.addEventListener("click", () => openFlow(true));

      els.resumeAside?.addEventListener("click", () => {
        session = null;
        save();
        if (els.resume) els.resume.hidden = true;
        if (els.open) els.open.hidden = false;
        setStatus("The draft is set aside. Nothing was recorded.");
      });

      els.openBtn?.addEventListener("click", () => {
        session = emptySession(new Date().toISOString());
        save();
        openFlow(false);
        setStatus("The session is open. Declare first: the frame before the field.");
      });

      els.back?.addEventListener("click", () => {
        if (!session) return;
        if (holdTimer) {
          clearInterval(holdTimer);
          holdTimer = 0;
        }
        session.phaseIndex = Math.max(0, session.phaseIndex - 1);
        save();
        renderStep();
      });

      els.next?.addEventListener("click", () => {
        if (!session) return;
        if (
          session.phaseIndex < PHASES.length - 1 &&
          phaseComplete(session, session.phaseIndex)
        ) {
          session.phaseIndex += 1;
          save();
          renderStep();
        }
      });

      els.stop?.addEventListener("click", stopSession);

      /* Additive live hook for the Instrument Face (Dec 5, 2026):
         the governed session's true state, readable at any moment
         so the Sphere in the room can show the hold and the
         release. Read-only; no behaviour changes. */
      window.__sofGovernedLive = () => {
        const holding = Boolean(holdTimer);
        const elapsed = session
          ? (session.heldSeconds || 0) +
            (holding && holdStartedAt ? (Date.now() - holdStartedAt) / 1000 : 0)
          : 0;
        return {
          active: Boolean(session),
          phaseIndex: session ? session.phaseIndex : -1,
          holding,
          holdElapsedSeconds: Math.round(elapsed * 10) / 10,
          holdTotalSeconds: session ? session.lengthMinutes * 60 : 0,
          complete: Boolean(session && session.phaseIndex >= PHASES.length - 1 && session.witnessed)
        };
      };

      window.addEventListener(
        "pagehide",
        () => {
          if (holdTimer) clearInterval(holdTimer);
        },
        { once: true }
      );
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
      PHASES,
      ROLES,
      GATE_MULTIPLIERS,
      GATE_LABELS,
      LENGTHS_MINUTES,
      FOOTNOTES,

      emptySession,
      cleanSession,
      effectiveGain,
      soundingCarriers,
      phaseComplete,
      phaseLine,
      buildSessionText
    });
  }
);
