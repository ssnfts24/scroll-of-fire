/**
 * The Visual Field, walked by the Spark — the page layer.
 *
 * Aaron's ruling (Wed Dec 9, 2026, 15:29 PST): the keeper meets
 * their Spark on this page, moving, and the Spark walks them
 * through the whole process — instead of the wall of options and
 * gizmos standing as the front door.
 *
 * What stands here: a walk panel at the Visual Field card — the
 * keeper's own Spark (rendered from the same on-device record,
 * by the same road, the presence layer uses), its line generated
 * at the moment from the instrument's real state (the pure core,
 * visual-field-walk-core.js), and one step at a time. At each
 * step only that step's control stands revealed in the real
 * instrument; everything else stays folded. The panel re-seats
 * beside the step's block as the walk travels — stage, grid,
 * carrier, grid — and scrolls it into view; under reduced motion
 * there is no smooth scroll and no travel easing.
 *
 * The first law is the Sphere Guide's law: the walk drives only
 * the instrument's standing roads. It sets the real selects and
 * sliders (their own handlers answer), and it never plays and
 * never seals — sound is the keeper's act, and the seal is the
 * keeper's own press on the real Seal → Ledger button, whose
 * standing handlers (the page ledger, then the Life Atlas
 * record) do the writing exactly as they do today. This layer
 * writes nothing to any record; its one store is the keeper's
 * own door preference (walk / everything) on this device.
 *
 * "Show me everything" stands in the panel from the first
 * moment: one tap unfolds the full instrument, whole and
 * unchanged, and folds the walk to a slim return bar. Fail-open:
 * if any of the walk's roads are missing, nothing is folded and
 * the console stands exactly as it always has.
 */
(function () {
  "use strict";

  const PREF_KEY = "sof.visual-field.walk.v1";

  function init() {
    const Walk = window.CodexVisualFieldWalk;
    if (!Walk) return;

    const trace = document.getElementById("trace");
    if (!trace) return;
    const stageCard = trace.closest(".card");
    const article = stageCard ? stageCard.closest("article") : null;
    const grid = stageCard ? stageCard.querySelector(".control-grid") : null;
    const aside = article ? article.querySelector("aside.card") : null;
    const freqPanel = aside ? aside.querySelector(".freq-panel") : null;
    if (!stageCard || !article || !grid || !aside || !freqPanel) return;

    const reduced = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

    /* The walk stands on this article: its stylesheet gives the
       fold its force (the page's own display rules for the grid
       would otherwise outrank the hidden attribute). */
    article.classList.add("vfw-on");

    /* ---------- the keeper's Spark, by the presence road ---------- */

    function sparkStanding() {
      try {
        const Core = window.SparkCompanion;
        if (!Core) return null;
        const raw = window.localStorage.getItem(Core.STORAGE_KEY);
        if (!raw) return null;
        const record = JSON.parse(raw);
        if (!record || !Core.parseSeed(record.seed)) return null;
        const companion = Core.generate(record.seed);
        if (!companion) return null;
        let svg = "";
        try {
          /* The standing figure wears its Whole Record's
           * growth stage — the same stage it stands at
           * everywhere (Spark Visual Standard §5, the site
           * sweep), read through the module's own road; any
           * failure gives the born stage. */
          let figStage = 0;
          let figDress = null;
          try {
            if (typeof Core.visualGrowthFor === "function") {
              let whole = null;
              const W = window.SparkWholeRecord;
              if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
                const wtext = W.readStored(window.localStorage);
                whole = wtext ? W.parse(wtext, Core) : null;
              }
              /* The same whole record dresses the figure —
               * the attachment law (Dec 21, 2026) binds this
               * surface as it binds every other: what the
               * Spark has attached shows here too, derived
               * by the core's one gate from the same whole. */
              if (typeof Core.dressFor === "function") {
                figDress = Core.dressFor({ whole, seed: record.seed });
              }
              let pdNow = null;
              if (window.PatternCalendar && typeof window.PatternCalendar.fromCivilDate === "function") {
                let tz = "UTC";
                try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { /* UTC stands */ }
                const t = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" });
                pdNow = t ? t.dayOfPatternYear : null;
              }
              figStage = Core.visualGrowthFor({ whole, seed: record.seed, patternDayNow: pdNow }).stage;
            }
          } catch { figStage = 0; }
          svg = Core.renderSVG(companion, {
            stage: figStage,
            revealed:
              typeof Core.revealsFor === "function"
                ? Core.revealsFor({ record, companion }).revealed
                : null,
            wrap: typeof Core.wrapFor === "function" ? Core.wrapFor(record) : null,
            dress: figDress,
            birth:
              window.SparkBirth && typeof window.SparkBirth.birthFor === "function"
                ? window.SparkBirth.birthFor(companion.seed, Core)
                : null
          });
        } catch {
          svg = "";
        }
        return { name: companion.name || null, svg };
      } catch {
        return null;
      }
    }

    /* ---------- the instrument's real state ---------- */

    function readState() {
      let cs = null;
      try {
        const Practice = window.CodexManifestPractice;
        if (Practice && typeof Practice.readConsoleState === "function") {
          cs = Practice.readConsoleState(document);
        }
      } catch {
        cs = null;
      }
      let day = null;
      try {
        if (typeof window.__sofVisualFieldDay === "function") {
          day = window.__sofVisualFieldDay();
        }
      } catch {
        day = null;
      }
      const toneNow = document.getElementById("toneNow");
      const sounding = !!toneNow && /active/.test(toneNow.textContent || "");
      let carrierHz = null;
      if (cs && Array.isArray(cs.carriers) && cs.carriers.length) {
        carrierHz = cs.carriers[0];
      } else {
        const freqValue = document.getElementById("freqValue");
        const n = freqValue ? Number(freqValue.textContent) : NaN;
        carrierHz = Number.isFinite(n) ? n : day && typeof day.toneHz === "number" ? day.toneHz : null;
      }
      const hudBreath = document.getElementById("hudBreath");
      const breath = hudBreath
        ? (hudBreath.textContent || "").replace(/^Breath:\s*/i, "").trim()
        : "";
      const kindSel = document.getElementById("mpKind");
      const kindLabel =
        kindSel && kindSel.options && kindSel.selectedIndex >= 0
          ? kindSel.options[kindSel.selectedIndex].textContent.trim()
          : null;
      const spark = sparkStanding();
      return Walk.cleanState({
        sparkName: spark ? spark.name : null,
        day,
        modeName: cs && cs.visualMode ? cs.visualMode.label : null,
        carrierHz,
        sounding,
        breath,
        xi: cs ? cs.xi : null,
        seed: cs ? cs.seed : null,
        intention: cs ? cs.intention : "",
        kindLabel
      });
    }

    /* ---------- the panel ---------- */

    const panel = document.createElement("section");
    panel.className = "vfw-panel";
    panel.id = "vfwPanel";
    panel.setAttribute("aria-label", "Walk with your Spark");

    const figure = document.createElement("div");
    figure.className = "vfw-figure";
    figure.setAttribute("aria-hidden", "true");

    const main = document.createElement("div");
    main.className = "vfw-main";

    const stepName = document.createElement("p");
    stepName.className = "vfw-stepname";

    const line = document.createElement("p");
    line.className = "vfw-line";
    line.setAttribute("role", "status");

    const nav = document.createElement("div");
    nav.className = "vfw-nav";

    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "lab-btn";
    backBtn.textContent = "Back";

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "lab-btn primary";
    nextBtn.textContent = "Go on";

    const everythingBtn = document.createElement("button");
    everythingBtn.type = "button";
    everythingBtn.className = "lab-btn vfw-everything";
    everythingBtn.textContent = "Show me everything";

    nav.append(backBtn, nextBtn, everythingBtn);
    main.append(stepName, line, nav);
    panel.append(figure, main);

    const returnBar = document.createElement("div");
    returnBar.className = "vfw-return";
    returnBar.hidden = true;
    const walkBtn = document.createElement("button");
    walkBtn.type = "button";
    walkBtn.className = "lab-btn";
    walkBtn.textContent = "Walk with my Spark";
    returnBar.append(walkBtn);

    stageCard.insertBefore(returnBar, stageCard.firstChild);
    stageCard.insertBefore(panel, grid);

    const spark = sparkStanding();
    if (spark && spark.svg) figure.innerHTML = spark.svg;

    /* ---------- folding and revealing ---------- */

    const blocks = [grid, freqPanel];
    let targets = [];

    function clearReveal() {
      for (const t of targets) {
        t.classList.remove("vfw-target", "vfw-target-btn", "vfw-btn-row");
      }
      targets = [];
      for (const b of blocks) {
        b.classList.remove("vfw-step");
        b.hidden = true;
      }
      aside.hidden = true;
    }

    function reveal(block, targetEls, btnRow) {
      clearReveal();
      if (!block) return;
      block.hidden = false;
      if (block === freqPanel) aside.hidden = false;
      block.classList.add("vfw-step");
      for (const t of targetEls || []) {
        if (!t) continue;
        t.classList.add("vfw-target");
        targets.push(t);
      }
      if (btnRow && btnRow.row) {
        btnRow.row.classList.add("vfw-target", "vfw-btn-row");
        targets.push(btnRow.row);
        for (const b of btnRow.buttons || []) {
          if (!b) continue;
          b.classList.add("vfw-target-btn");
          targets.push(b);
        }
      }
    }

    function labelOf(id) {
      const el = document.getElementById(id);
      return el ? el.closest("label") || el : null;
    }

    function seatPanel(besideAside) {
      if (besideAside) {
        aside.insertBefore(panel, freqPanel);
      } else if (panel.parentElement !== stageCard) {
        stageCard.insertBefore(panel, grid);
      }
    }

    function bringIntoView() {
      try {
        panel.scrollIntoView({
          block: "nearest",
          behavior: reduced ? "auto" : "smooth"
        });
      } catch {
        /* the walk stands where it is */
      }
    }

    /* ---------- the walk ---------- */

    let stepIndex = 0;
    let mode = "walk"; // "walk" | "everything"
    let sealed = false;

    function stepTargets(key) {
      switch (key) {
        case "choose":
          reveal(grid, [labelOf("visMode")]);
          seatPanel(false);
          break;
        case "carrier":
          reveal(freqPanel, [
            freqPanel.querySelector(".freq-readout"),
            labelOf("freqSlider"),
            freqPanel.querySelector(".freq-grid")
          ]);
          seatPanel(true);
          break;
        case "run": {
          const play = document.getElementById("playFreq");
          const stop = document.getElementById("stopFreq");
          const row = play ? play.closest(".lab-row") : null;
          reveal(freqPanel, [freqPanel.querySelector(".freq-readout")], {
            row,
            buttons: [play, stop]
          });
          seatPanel(true);
          break;
        }
        case "seal": {
          const seal = document.getElementById("rmnSeal");
          const row = seal ? seal.closest(".lab-row") : null;
          reveal(
            grid,
            [
              document.getElementById("rmnLine"),
              grid.querySelector(".manifest-seal-fields"),
              document.getElementById("mpSealStatus")
            ],
            { row, buttons: [seal] }
          );
          seatPanel(false);
          break;
        }
        default:
          clearReveal();
          seatPanel(false);
      }
    }

    function showStep() {
      const step = Walk.stepAt(stepIndex);
      if (sealed) {
        clearReveal();
        seatPanel(false);
      } else {
        stepTargets(step.key);
      }
      stepName.textContent = sealed
        ? "Sealed"
        : `Step ${stepIndex + 1} of ${Walk.STEPS.length} · ${step.name}`;
      line.textContent = sealed
        ? Walk.sealedLine(readState())
        : Walk.lineFor(step.key, readState());
      backBtn.hidden = stepIndex === 0 || sealed;
      nextBtn.hidden = sealed || stepIndex === Walk.STEPS.length - 1;
      nextBtn.textContent =
        stepIndex === Walk.STEPS.length - 2 ? "To the seal" : "Go on";
      bringIntoView();
    }

    function setMode(next) {
      mode = next;
      try {
        window.localStorage.setItem(PREF_KEY, next);
      } catch {
        /* the choice simply does not persist */
      }
      if (next === "everything") {
        clearReveal();
        grid.hidden = false;
        freqPanel.hidden = false;
        aside.hidden = false;
        panel.hidden = true;
        returnBar.hidden = false;
      } else {
        panel.hidden = false;
        returnBar.hidden = true;
        sealed = false;
        showStep();
      }
    }

    backBtn.addEventListener("click", () => {
      if (stepIndex > 0) {
        stepIndex -= 1;
        showStep();
      }
    });
    nextBtn.addEventListener("click", () => {
      if (stepIndex < Walk.STEPS.length - 1) {
        stepIndex += 1;
        showStep();
      }
    });
    everythingBtn.addEventListener("click", () => setMode("everything"));
    walkBtn.addEventListener("click", () => setMode("walk"));

    /* The step's line is generated from the real state, so when
       the keeper works the revealed control, the line is read
       again — the Spark speaks what stands, not what stood. */
    for (const id of ["visMode", "freqSlider", "mpKind", "rmnLine"]) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", () => {
          if (mode === "walk" && !sealed) {
            line.textContent = Walk.lineFor(Walk.stepAt(stepIndex).key, readState());
          }
        });
      }
    }
    const freqPanelEl = freqPanel;
    freqPanelEl.addEventListener("click", (event) => {
      if (mode !== "walk" || sealed) return;
      const t = event.target;
      if (t && (t.id === "playFreq" || t.id === "stopFreq")) {
        window.setTimeout(() => {
          if (mode === "walk" && !sealed) {
            line.textContent = Walk.lineFor(Walk.stepAt(stepIndex).key, readState());
          }
        }, 60);
      }
    });

    /* The seal is the keeper's press; when the Atlas record
       lands, the walk closes with its own line. */
    document.addEventListener("sof:life-atlas-records-changed", () => {
      if (mode !== "walk" || sealed) return;
      if (Walk.stepAt(stepIndex).key !== "seal") return;
      sealed = true;
      clearReveal();
      seatPanel(false);
      showStep();
    });

    /* ---------- entry: the walk is the front door ---------- */

    let pref = null;
    try {
      pref = window.localStorage.getItem(PREF_KEY);
    } catch {
      pref = null;
    }
    if (pref === "everything") {
      setMode("everything");
    } else {
      setMode("walk");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
