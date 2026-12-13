/**
 * The Instrument Face — one room for the Manifestation Sitting
 * and the Frequency Governance session.
 *
 * Direction: Aaron, Dec 5, 2026 — "How can this all be redesigned
 * to work like a really good instrument… you don't have to scroll…
 * Like more like app experience… the whole experience easy. It
 * should not feel like a chore."
 *
 * The room: a full-viewport stage entered through a door at the
 * head of teach.html and systems/frequencies.html. Inside, the
 * page's ordinary chrome is gone; the Sphere (the experience's own
 * rendering, instrument-viz.js) stands as the heart; the standing
 * Sitting / Governed Session panel is seated in the room while it
 * is open and restored to its exact place on the page when the
 * keeper leaves — the session modules find their elements by id at
 * render time, so the move changes nothing they hold. Steps and
 * phases are MODES of the one face (Sphere · Sitting/Session ·
 * Echo), switched in place; the state strip keeps the day, the
 * step, and what sounds always in sight. The deep bench — the
 * measured instrument, the decks, the journal, the field — stays
 * on the page one Leave away; the Governed Session drives it by
 * its standing roads exactly as before.
 *
 * The Spark leads: it stands at its seat on the Sphere, travels to
 * the working factor, and offers the Echo Duet at fitting moments
 * (after the Memory step, at a seal, at a completed witness, when
 * a returning keeper's draft stands) — a light chip, one tap to
 * take, one tap to wave away, never repeated within a visit.
 *
 * This module writes nothing to any record. It reads the standing
 * on-device state (the sitting's and session's own stores, through
 * their pure cores and their live hooks) and assembles the
 * visualization's snapshot.
 *
 * Aaron, Dec 9, 2026: the Sitting was removed from teach.html.
 * The room stands there now on the Sphere and the Echo alone —
 * a page with no work panel is a standing shape of this module,
 * and every panel road in the browser layer is guarded on the
 * panel's presence. The Governed Session's seat on
 * systems/frequencies.html is unchanged.
 *
 * The pure functions (modesFor, offersFor, soundingSummary) carry
 * no DOM dependency and are unit-tested in
 * tests/instrument-face.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexInstrumentFace = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "instrument-face/1.0.0";

    /* ------------------------- pure helpers ------------------------- */

    /** The room's modes for a page: the Sphere at rest, the work,
        and the Spark's gift. */
    function modesFor(pageKind) {
      const work = pageKind === "freq"
        ? { key: "work", label: "Session" }
        : { key: "work", label: "Sitting" };
      return Object.freeze([
        Object.freeze({ key: "sphere", label: "Sphere" }),
        Object.freeze(work),
        Object.freeze({ key: "echo", label: "Echo" })
      ]);
    }

    /**
     * When should the Spark offer the Echo Duet? At most one offer
     * stands at a time; a waved-away offer does not repeat within
     * the visit; once the game has been played this visit, the
     * offers rest.
     */
    function offersFor(state, dismissed) {
      if (!state || state.echoPlayedThisVisit) return null;
      const waved = Array.isArray(dismissed) ? dismissed : [];
      const candidates = [];
      if (state.sittingSealed) candidates.push("after-seal");
      if (state.sittingStepIndex >= 4) candidates.push("after-memory");
      if (state.governedComplete) candidates.push("after-witness");
      if (state.draftStanding) candidates.push("on-return");
      return candidates.find(key => !waved.includes(key)) || null;
    }

    const OFFER_LINES = Object.freeze({
      "after-seal": "The sitting is sealed. Shall we play the Echo Duet while it settles?",
      "after-memory": "Memory is warm from its step. The Echo Duet is memory at play — shall we?",
      "after-witness": "The session stands witnessed. A round of the Echo Duet, to close the room lightly?",
      "on-return": "Welcome back. While the room warms up — a round of the Echo Duet?"
    });

    /** A plain line naming what sounds, for the state strip. */
    function soundingSummary(carriers) {
      const list = Array.isArray(carriers) ? carriers : [];
      const sounding = list.filter(c => c && c.gate !== "held" && (c.level || 0) > 0);
      const held = list.filter(c => c && c.gate === "held");
      if (!sounding.length && !held.length) return "Nothing sounds.";
      const parts = sounding.map(c => `${c.hz} Hz${c.gate === "reduced" ? " at the reduced gate" : ""}`);
      if (held.length) parts.push(`${held.length} held at the gate`);
      return `Sounding: ${parts.join(" · ")}.`;
    }

    /* ------------------------- browser layer ------------------------- */

    function initBrowser() {
      if (typeof document === "undefined") return;

      const Viz = globalThis.CodexInstrumentViz;
      const door = document.getElementById("faceDoor");
      const stage = document.getElementById("faceStage");
      if (!Viz || !door || !stage) return;

      const sitPanel = document.getElementById("msitPanel");
      const sesPanel = document.getElementById("fsesPanel");
      const workPanel = sitPanel || sesPanel;
      /* A page may stand with no work panel at all (Aaron, Dec 9,
         2026: the Sitting was removed from teach.html, and its room
         stands on the Sphere and the Echo alone). Every panel road
         below is guarded on the panel's presence; with the sitting
         module unloaded, the sitting reads return empty by
         construction. The Governed Session's page is known by its
         standing panel, exactly as before. */
      const pageKind = sesPanel ? "freq" : "teach";
      const Sitting = globalThis.CodexManifestSitting;
      const Governed = globalThis.CodexFrequencySession;

      const els = {
        openBtn: document.getElementById("faceOpenBtn"),
        doorLine: document.getElementById("faceDoorLine"),
        canvas: document.getElementById("faceViz"),
        day: document.getElementById("faceDay"),
        where: document.getElementById("faceWhere"),
        sound: document.getElementById("faceSound"),
        sparkLine: document.getElementById("faceSparkLine"),
        workSlot: document.getElementById("faceWorkSlot"),
        echoHost: document.getElementById("echoGiftHost"),
        offer: document.getElementById("faceOffer"),
        offerText: document.getElementById("faceOfferText"),
        offerTake: document.getElementById("faceOfferTake"),
        offerWave: document.getElementById("faceOfferWave"),
        modeBar: document.getElementById("faceModeBar"),
        leaveBtns: stage.querySelectorAll("[data-face-leave]")
      };

      /* The Spark's face on this device, read the standing way. */
      function sparkHere() {
        try {
          const gift = window.__sofEchoGift?.();
          if (gift) return { hue: gift.sparkHue, name: gift.sparkName };
        } catch { /* fall through */ }
        try {
          const raw = window.localStorage.getItem("sof.spark.v1");
          const record = raw ? JSON.parse(raw) : null;
          const Core = globalThis.SparkCompanion;
          const companion = record?.seed && Core ? Core.generate(record.seed) : null;
          return {
            hue: Number.isFinite(companion?.hue) ? companion.hue : 43,
            name: (Core && companion ? Core.displayName(record, companion) : null) || "The Spark"
          };
        } catch {
          return { hue: 43, name: "The Spark" };
        }
      }

      function readSitting() {
        try {
          const raw = window.localStorage.getItem(Sitting?.STORAGE_KEY || "sof.manifest.sitting.v1");
          const state = raw && Sitting ? Sitting.cleanState(JSON.parse(raw)) : null;
          const live = window.__sofSittingLive?.() || null;
          return { state, live };
        } catch {
          return { state: null, live: null };
        }
      }

      function readGoverned() {
        try {
          const raw = window.localStorage.getItem(Governed?.STORAGE_KEY || "sof.frequency.session.v1");
          const session = raw && Governed ? Governed.cleanSession(JSON.parse(raw)) : null;
          const live = window.__sofGovernedLive?.() || null;
          return { session, live };
        } catch {
          return { session: null, live: null };
        }
      }

      function draftStanding() {
        if (pageKind === "teach") return Boolean(readSitting().state);
        return Boolean(readGoverned().session);
      }

      /* ------------------------- the room ------------------------- */

      let mode = "sphere";
      let viz = null;
      let pollTimer = 0;
      let panelHome = null;
      let snapshot = {};
      let today = null;
      let todayAt = 0;
      let excite = 0;
      let exciteStamp = 0;
      let wasHolding = false;
      let releaseStart = 0;
      let prevSealed = false;
      let prevStep = -1;
      const dismissed = [];
      let echoPlayedThisVisit = false;
      let currentOffer = null;
      let openedWithDraft = false;

      function setExcite(level) {
        excite = Math.max(excite, level);
        exciteStamp = Date.now();
      }

      window.addEventListener("sof:echo-gift-round", () => {
        echoPlayedThisVisit = true;
        setExcite(1);
      });

      function buildSnapshot() {
        const spark = sparkHere();
        const next = {
          today,
          sparkHue: spark.hue,
          settle: 0,
          carriers: [],
          holdProgress: null,
          releaseLevel: 1,
          activeFactor: null,
          factorDone: [false, false, false, false, false],
          sparkAt: null,
          breath: null,
          sparkExcite: excite * Math.max(0, 1 - (Date.now() - exciteStamp) / 2600)
        };

        if (pageKind === "teach") {
          const { state, live } = readSitting();
          let settle = 0;
          try {
            settle = Number(globalThis.__sofManifestSettle?.()) || 0;
          } catch { settle = 0; }
          next.settle = Math.max(0, Math.min(1, settle));

          if (state && live?.active) {
            if (live.sealed) {
              next.factorDone = [true, true, true, true, true];
              next.activeFactor = null;
              if (!prevSealed) setExcite(1);
            } else if (live.stepIndex >= 0 && live.stepIndex < 5) {
              next.activeFactor = live.stepIndex;
              next.sparkAt = "factor";
              for (let i = 0; i < live.stepIndex; i++) next.factorDone[i] = true;
              if (prevStep >= 0 && live.stepIndex !== prevStep) setExcite(0.6);
            }
            prevStep = live.stepIndex;
            prevSealed = Boolean(live.sealed);

            if (live.breathing && Sitting) {
              const phase = Sitting.breathPhaseAt(live.breathElapsedSeconds || 0);
              const fill = phase.phase === "in"
                ? phase.progress
                : phase.phase === "hold"
                  ? 1
                  : 1 - phase.progress;
              next.breath = { phase: phase.phase, progress: phase.progress, level: fill };
            }
          } else {
            prevStep = -1;
            prevSealed = false;
          }
        } else {
          const { session, live } = readGoverned();
          if (session && Governed) {
            const holding = Boolean(live?.holding);
            if (holding && session.blendSet) {
              next.carriers = Governed.soundingCarriers(session).map(c => ({
                hz: c.hz,
                level: Governed.effectiveGain(c),
                gate: c.gate
              }));
              next.holdProgress = live.holdTotalSeconds > 0
                ? Math.min(1, live.holdElapsedSeconds / live.holdTotalSeconds)
                : 0;
            }
            if (wasHolding && !holding && session.phaseIndex >= 4) {
              releaseStart = Date.now();
            }
            if (!holding && session.phaseIndex === 4 && releaseStart) {
              next.releaseLevel = Math.max(0, 1 - (Date.now() - releaseStart) / 3000);
            } else if (!holding && session.phaseIndex >= 5) {
              next.releaseLevel = 0;
            }
            wasHolding = holding;
          }
        }

        next.sparkExcite = excite * Math.max(0, 1 - (Date.now() - exciteStamp) / 2600);
        snapshot = next;
        return next;
      }

      function stripText() {
        const spark = sparkHere();
        let where = "";
        let sound = "Nothing sounds.";
        if (pageKind === "teach") {
          const { state, live } = readSitting();
          if (state && live?.active) {
            where = live.sealed
              ? "The Sitting · sealed and witnessed"
              : `The Sitting · ${Sitting?.STEPS?.[live.stepIndex]?.factor || "The Seal"} — step ${Math.min(live.stepIndex + 1, 6)} of 6`;
          } else {
            where = workPanel
              ? "The Sphere stands ready. Begin the Sitting when you are."
              : "The Sphere stands ready.";
          }
        } else {
          const { session, live } = readGoverned();
          if (session) {
            const phase = Governed?.PHASES?.[session.phaseIndex];
            where = `The Governed Session · ${phase ? phase.title : ""}`;
            if (live?.holding) {
              sound = soundingSummary(Governed.soundingCarriers(session).map(c => ({
                hz: c.hz, level: Governed.effectiveGain(c), gate: c.gate
              })));
            } else if (session.blendSet) {
              sound = "The blend stands set on the decks. The Hold sounds it.";
            }
          } else {
            where = "The Sphere stands ready. Open the Session when you are.";
          }
        }
        return { where, sound, spark: spark.name };
      }

      function renderStrip() {
        const { where, sound, spark } = stripText();
        if (els.day) els.day.textContent = Viz.coordinateText(today) || "The Living Sphere";
        if (els.where && els.where.textContent !== where) els.where.textContent = where;
        if (els.sound && els.sound.textContent !== sound) els.sound.textContent = sound;
        if (els.sparkLine) {
          const line = mode === "echo"
            ? `${spark} deals the Duet.`
            : `${spark} keeps the room.`;
          if (els.sparkLine.textContent !== line) els.sparkLine.textContent = line;
        }
      }

      function renderOffer() {
        const { state } = pageKind === "teach" ? readSitting() : { state: null };
        const { session, live } = pageKind === "freq" ? readGoverned() : { session: null, live: null };
        const offer = offersFor({
          sittingStepIndex: state ? state.stepIndex : -1,
          sittingSealed: Boolean(state?.sealed),
          governedComplete: Boolean(live?.complete),
          draftStanding: openedWithDraft,
          echoPlayedThisVisit
        }, dismissed);
        currentOffer = offer;
        if (els.offer) {
          /* The offer waits in the room at rest (Sphere mode):
             a light word when the keeper surfaces, never a
             interruption mid-step. */
          els.offer.hidden = !offer || mode !== "sphere";
          if (offer && els.offerText) els.offerText.textContent = OFFER_LINES[offer] || "";
        }
      }

      function setMode(next) {
        if (mode === "echo" && next !== "echo") {
          try { window.__sofEchoGiftClose?.(); } catch { /* the gift keeps its own counsel */ }
        }
        mode = next;
        stage.dataset.mode = mode;
        if (els.workSlot) els.workSlot.hidden = mode !== "work";
        if (els.echoHost) els.echoHost.hidden = mode !== "echo";
        if (els.modeBar) {
          for (const btn of els.modeBar.querySelectorAll("[data-face-mode]")) {
            btn.classList.toggle("is-on", btn.getAttribute("data-face-mode") === mode);
            btn.setAttribute("aria-pressed", btn.getAttribute("data-face-mode") === mode ? "true" : "false");
          }
        }
        if (mode === "echo") {
          echoPlayedThisVisit = true;
          try { window.__sofEchoGiftOpen?.(); } catch { /* the gift opens when it can */ }
        }
        renderOffer();
        if (viz && mode !== "work") viz.redrawStill?.();
      }

      function openRoom() {
        if (workPanel) {
          if (!panelHome) {
            panelHome = { parent: workPanel.parentElement, next: workPanel.nextSibling };
          }
          els.workSlot?.appendChild(workPanel);
        }
        openedWithDraft = draftStanding();
        stage.hidden = false;
        document.body.classList.add("face-open");
        today = Viz.todayFromCalendar(globalThis.PatternCalendar);
        todayAt = Date.now();
        buildSnapshot();
        if (!viz) {
          viz = Viz.mount(els.canvas, () => snapshot);
        } else {
          viz.start();
        }
        setMode(draftStanding() ? "work" : "sphere");
        renderStrip();
        renderOffer();
        pollTimer = window.setInterval(() => {
          if (Date.now() - todayAt > 30000) {
            today = Viz.todayFromCalendar(globalThis.PatternCalendar);
            todayAt = Date.now();
          }
          buildSnapshot();
          renderStrip();
          renderOffer();
        }, 200);
        els.openBtn?.setAttribute("aria-expanded", "true");
      }

      function leaveRoom() {
        if (mode === "echo") {
          try { window.__sofEchoGiftClose?.(); } catch { /* as above */ }
        }
        window.clearInterval(pollTimer);
        if (viz) viz.stop();
        if (workPanel && panelHome?.parent) {
          panelHome.parent.insertBefore(workPanel, panelHome.next);
        }
        stage.hidden = true;
        document.body.classList.remove("face-open");
        els.openBtn?.setAttribute("aria-expanded", "false");
        refreshDoor();
        if (workPanel) workPanel.scrollIntoView({ block: "start" });
      }

      function refreshDoor() {
        if (!els.doorLine || !els.openBtn) return;
        if (draftStanding()) {
          els.doorLine.textContent = pageKind === "teach"
            ? "Your sitting stands in draft. Open the instrument and it continues where it stands — one screen, no scrolling, the Sphere inside."
            : "Your governed session stands in draft. Open the instrument and it continues where it stands — one screen, no scrolling, the Sphere inside.";
          els.openBtn.textContent = "Open the instrument and continue";
        } else {
          els.doorLine.textContent = pageKind === "teach"
            ? (workPanel
              ? "One screen, no scrolling. The Sphere stands in the room, the Spark leads the Sitting at it, and the Echo Duet is there whenever you want it."
              : "One screen, no scrolling. The Sphere stands in the room, and the Echo Duet is there whenever you want it.")
            : "One screen, no scrolling. The Sphere stands in the room, the governed tones sound against it, and the Echo Duet is there whenever you want it.";
          els.openBtn.textContent = "Open the instrument";
        }
      }

      els.openBtn?.addEventListener("click", openRoom);
      els.leaveBtns?.forEach(btn => btn.addEventListener("click", leaveRoom));
      els.modeBar?.querySelectorAll("[data-face-mode]").forEach(btn => {
        btn.addEventListener("click", () => setMode(btn.getAttribute("data-face-mode")));
      });
      els.offerTake?.addEventListener("click", () => setMode("echo"));
      els.offerWave?.addEventListener("click", () => {
        if (currentOffer && !dismissed.includes(currentOffer)) dismissed.push(currentOffer);
        renderOffer();
      });
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !stage.hidden) leaveRoom();
      });

      refreshDoor();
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

      modesFor,
      offersFor,
      OFFER_LINES,
      soundingSummary
    });
  }
);
