/**
 * The Echo Gift — the Echo Duet as a standing gift of the Spark.
 *
 * Direction: Aaron, Dec 5, 2026 — "that memory game thing. That
 * should be a thing the spark can always bring up and do."
 *
 * The memory game as it stood was the Echo Duet inside the Spark's
 * panel on teach.html (manifest-spark.js): the Spark sounds a
 * pattern of pads, the keeper answers in the same order. It could
 * only be reached inside a led sitting, down the page. This module
 * rebuilds it as a gift the Spark can always bring up:
 *
 *   - summonable at any time from the Instrument room's mode bar,
 *     inside a sitting or outside one, on teach.html and on
 *     systems/frequencies.html alike;
 *   - dealt by the standing core (CodexManifestSpark.echoPatternFor
 *     and matchEcho — the Spark's own seed-born patterns, or the
 *     Pattern Day's), never a second dealing engine;
 *   - scored in the instrument's session journal: an on-device
 *     ledger (this module's own key) of sittings with the game —
 *     the day, the rounds answered, the best streak — shown on the
 *     gift's face. On teach.html, rounds played while a sitting
 *     stands count into that sitting's Flow step (the sitting reads
 *     window.__sofEchoGift().roundsSince). On frequencies.html, a
 *     kept score leaves its line in the bench journal's note field,
 *     where the keeper's own witness save carries it into the
 *     journal by the bench's standing road;
 *   - offered by the Spark at fitting moments (the Instrument Face
 *     owns the offers; this module owns the game).
 *
 * Fences, inherited from the duet's standing design: child mode
 * silences all audio and the game stays visual; nothing typed or
 * played here leaves the device; there is no network path in this
 * module.
 *
 * The pure functions (emptyJournal, cleanJournal, appendEntry,
 * roundsSince, journalSummary) carry no DOM dependency and are
 * unit-tested in tests/echo-gift.test.js.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.CodexEchoGift = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "echo-gift/1.0.0";

    const STORAGE_KEY = "sof.echo-gift.v1";
    const SPARK_STORAGE_KEY = "sof.spark.v1";
    const MAX_ENTRIES = 40;

    /* ------------------------- pure helpers ------------------------- */

    function cleanText(value, max = 200) {
      if (typeof value !== "string") return "";
      return value.replace(/\s+/g, " ").trim().slice(0, max);
    }

    function cleanCount(value) {
      const n = Math.floor(Number(value) || 0);
      return Math.max(0, Math.min(10000, n));
    }

    function emptyJournal() {
      return { version: 1, entries: [] };
    }

    function cleanEntry(raw) {
      if (!raw || typeof raw !== "object") return null;
      const rounds = cleanCount(raw.rounds);
      const best = cleanCount(raw.best);
      if (rounds <= 0 && best <= 0) return null;
      return {
        at: cleanText(raw.at, 40),
        patternDay: Number.isFinite(Number(raw.patternDay)) ? Math.floor(Number(raw.patternDay)) : null,
        rounds,
        best: Math.min(best, Math.max(rounds, best))
      };
    }

    function cleanJournal(raw) {
      if (!raw || typeof raw !== "object" || raw.version !== 1) return emptyJournal();
      const entries = (Array.isArray(raw.entries) ? raw.entries : [])
        .map(cleanEntry)
        .filter(Boolean)
        .slice(-MAX_ENTRIES);
      return { version: 1, entries };
    }

    /** Append a kept score; the journal keeps the newest MAX_ENTRIES. */
    function appendEntry(journal, entry) {
      const clean = cleanJournal(journal);
      const kept = cleanEntry(entry);
      if (!kept) return clean;
      return { version: 1, entries: [...clean.entries, kept].slice(-MAX_ENTRIES) };
    }

    /** Rounds answered in entries kept at or after an ISO instant. */
    function roundsSince(journal, iso) {
      const clean = cleanJournal(journal);
      const since = typeof iso === "string" ? iso : "";
      if (!since) return 0;
      return clean.entries
        .filter(e => e.at && e.at >= since)
        .reduce((sum, e) => sum + e.rounds, 0);
    }

    function journalSummary(journal) {
      const clean = cleanJournal(journal);
      const entries = clean.entries;
      return {
        plays: entries.length,
        totalRounds: entries.reduce((s, e) => s + e.rounds, 0),
        bestStreak: entries.reduce((s, e) => Math.max(s, e.best), 0),
        last: entries.length ? entries[entries.length - 1] : null
      };
    }

    function entryLine(entry) {
      if (!entry) return "";
      const day = entry.patternDay ? `Pattern Day ${entry.patternDay}` : "outside the counted year";
      return `${day} — ${entry.rounds} round${entry.rounds === 1 ? "" : "s"} answered, best streak ${entry.best}.`;
    }

    /* ------------------------- browser layer ------------------------- */

    function initBrowser() {
      if (typeof document === "undefined") return;

      const host = document.getElementById("echoGiftHost");
      if (!host) return;

      const Spark = globalThis.CodexManifestSpark;
      if (!Spark || typeof Spark.echoPatternFor !== "function") return;

      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      /* The keeper's Spark, when this device holds its record —
         read the same way the standing modules read it. */
      let sparkRecord = null;
      let companion = null;
      try {
        const raw = window.localStorage.getItem(SPARK_STORAGE_KEY);
        if (raw) sparkRecord = JSON.parse(raw);
      } catch {
        sparkRecord = null;
      }
      const Core = globalThis.SparkCompanion;
      if (sparkRecord?.seed && Core && typeof Core.generate === "function") {
        try {
          companion = Core.generate(sparkRecord.seed);
        } catch {
          companion = null;
        }
      }
      const sparkName =
        Core && typeof Core.displayName === "function"
          ? Core.displayName(sparkRecord, companion) || "The Spark"
          : companion?.name || "The Spark";
      const childMode = Spark.childModeHere(window.localStorage, sparkRecord?.seed || null);
      const sparkHue = Number.isFinite(companion?.hue) ? companion.hue : 43;

      /* ------------------------- journal ------------------------- */

      function loadJournal() {
        try {
          const raw = window.localStorage.getItem(STORAGE_KEY);
          return raw ? cleanJournal(JSON.parse(raw)) : emptyJournal();
        } catch {
          return emptyJournal();
        }
      }

      function saveJournal(journal) {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(journal));
        } catch {
          /* A game that cannot save still plays. */
        }
      }

      let journal = loadJournal();

      window.__sofEchoGift = () => ({
        roundsSince: iso => roundsSince(journal, iso),
        summary: () => journalSummary(journal),
        sparkHue,
        sparkName
      });

      function patternDayNow() {
        try {
          const temporal = globalThis.CodexManifestPractice?.coordinateForInstant?.(new Date());
          if (temporal && Number.isFinite(temporal.patternDay)) return temporal.patternDay;
        } catch { /* fall through */ }
        try {
          const today = globalThis.CodexInstrumentViz?.todayFromCalendar?.(globalThis.PatternCalendar);
          return today?.patternDay ?? null;
        } catch {
          return null;
        }
      }

      /* ------------------------- the panel ------------------------- */

      host.innerHTML = `
        <p class="echo-line" id="echoLine" role="status"></p>
        <div class="echo-pads" id="echoPads" aria-label="The Echo Duet pads"></div>
        <p class="echo-status" id="echoStatus" role="status">The Spark deals a pattern of lights and tones. Hear it, then answer on the pads in the same order.</p>
        <div class="echo-row">
          <button type="button" class="lab-btn primary echo-play" id="echoPlay">The Spark sounds the pattern</button>
          <button type="button" class="lab-btn echo-keep" id="echoKeep" disabled>Rest and keep the score</button>
        </div>
        <p class="echo-score" id="echoScore" role="status"></p>
        <div class="echo-journal" id="echoJournal" aria-label="The session journal of the Echo Duet"></div>`;

      const els = {
        line: host.querySelector("#echoLine"),
        pads: host.querySelector("#echoPads"),
        status: host.querySelector("#echoStatus"),
        play: host.querySelector("#echoPlay"),
        keep: host.querySelector("#echoKeep"),
        score: host.querySelector("#echoScore"),
        journal: host.querySelector("#echoJournal")
      };

      function renderJournal() {
        const s = journalSummary(journal);
        if (els.score) {
          els.score.textContent = s.plays
            ? `Kept in the journal: ${s.totalRounds} rounds answered across ${s.plays} sitting${s.plays === 1 ? "" : "s"} with the game · best streak ${s.bestStreak}.`
            : "No kept scores yet. The journal opens with your first kept game.";
        }
        if (els.journal) {
          els.journal.replaceChildren();
          const title = document.createElement("p");
          title.className = "echo-journal-title";
          title.textContent = "The session journal";
          els.journal.appendChild(title);
          const last = journal.entries.slice(-3).reverse();
          if (!last.length) {
            const p = document.createElement("p");
            p.className = "echo-journal-empty";
            p.textContent = "Nothing kept yet.";
            els.journal.appendChild(p);
          }
          for (const entry of last) {
            const p = document.createElement("p");
            p.className = "echo-journal-entry";
            p.textContent = entryLine(entry);
            els.journal.appendChild(p);
          }
        }
      }

      function renderLine() {
        if (els.line) {
          els.line.textContent =
            `${sparkName} brings up the Echo Duet — its memory game, here whenever you want it.`;
        }
      }

      /* ------------------------- the game ------------------------- */

      let echo = null;
      let taps = [];
      let playing = false;
      let game = null; // {rounds, streak, best, startedAt}

      function newGame() {
        game = { rounds: 0, streak: 0, best: 0, startedAt: new Date().toISOString() };
      }

      let audioCtx = null;
      function chirp(noteHz) {
        if (childMode) return;
        try {
          audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
          if (audioCtx.state === "suspended") void audioCtx.resume();
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          const now = audioCtx.currentTime;
          osc.frequency.value = noteHz;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.12, now + 0.03);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
          osc.connect(gain).connect(audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.55);
        } catch {
          /* The duet stays visual when audio is unavailable. */
        }
      }

      function flashPad(index, onMs = 420) {
        const button = els.pads?.children?.[index];
        if (!button) return;
        button.classList.add("is-lit");
        window.setTimeout(
          () => button.classList.remove("is-lit"),
          reducedMotion ? onMs * 1.6 : onMs
        );
      }

      function renderPads() {
        if (!els.pads || !echo) return;
        els.pads.replaceChildren();
        echo.pads.forEach((pad, index) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "echo-pad";
          button.style.setProperty("--echo-pad", pad.color || "#7af3ff");
          button.textContent = `${pad.note} Hz`;
          button.setAttribute("aria-label", `Echo pad ${index + 1}, ${pad.note} hertz`);
          button.addEventListener("click", () => answerPad(index));
          els.pads.appendChild(button);
        });
      }

      function playPattern() {
        if (!echo || playing) return;
        playing = true;
        taps = [];
        if (els.status) els.status.textContent = "Listen — the Spark sounds the pattern…";
        echo.steps.forEach((padIndex, i) => {
          window.setTimeout(() => {
            flashPad(padIndex);
            if (echo.pads[padIndex]) chirp(echo.pads[padIndex].note);
            if (i === echo.steps.length - 1) {
              playing = false;
              if (els.status) els.status.textContent = "Your turn — answer on the pads.";
            }
          }, 500 + i * (reducedMotion ? 900 : 620));
        });
      }

      function dealRound(round) {
        if (!game) newGame();
        echo = Spark.echoPatternFor({ companion, patternDay: patternDayNow(), round });
        taps = [];
        renderPads();
        playPattern();
      }

      function answerPad(index) {
        if (!echo || playing) return;
        flashPad(index, 240);
        if (echo.pads[index]) chirp(echo.pads[index].note);
        taps.push(index);
        const result = Spark.matchEcho(echo, taps);

        if (result.complete) {
          if (!game) newGame();
          game.rounds += 1;
          game.streak += 1;
          game.best = Math.max(game.best, game.streak);
          if (els.keep) els.keep.disabled = false;
          if (els.status) {
            els.status.textContent =
              `Round answered true — ${game.rounds} this game, streak ${game.streak}. ` +
              "The Spark deals a longer pattern when you are ready.";
          }
          window.dispatchEvent(new CustomEvent("sof:echo-gift-round", {
            detail: { rounds: game.rounds, streak: game.streak }
          }));
          window.setTimeout(() => dealRound(echo.round + 1), 1400);
          return;
        }

        if (result.failedAt !== null) {
          if (game) game.streak = 0;
          taps = [];
          if (els.status) {
            els.status.textContent = "That path wandered — hear the pattern again and answer once more.";
          }
        }
      }

      function keepScore() {
        if (!game || (game.rounds <= 0 && game.best <= 0)) return;
        const entry = {
          at: new Date().toISOString(),
          patternDay: patternDayNow(),
          rounds: game.rounds,
          best: game.best
        };
        journal = appendEntry(journal, entry);
        saveJournal(journal);

        /* On the frequency bench, the kept score leaves its line
           in the journal's note field, where the keeper's own
           witness save carries it into the journal. */
        const noteField = document.getElementById("journalNote");
        if (noteField) {
          const line = `Echo Duet with ${sparkName}: ${entry.rounds} round${entry.rounds === 1 ? "" : "s"} answered, best streak ${entry.best}.`;
          if (!noteField.value.includes(line)) {
            noteField.value = noteField.value ? `${noteField.value} ${line}` : line;
            noteField.dispatchEvent(new Event("input", { bubbles: true }));
            noteField.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }

        game = null;
        if (els.keep) els.keep.disabled = true;
        if (els.status) {
          els.status.textContent = "Kept in the journal. The Spark can deal the Duet again whenever you ask.";
        }
        renderJournal();
      }

      els.play?.addEventListener("click", () => {
        if (!echo) dealRound(1);
        else playPattern();
      });
      els.keep?.addEventListener("click", keepScore);

      /* The Face calls these as the room opens the gift and as the
         keeper leaves it: a game left standing keeps its score. */
      window.__sofEchoGiftOpen = () => {
        renderLine();
        renderJournal();
        if (!echo) dealRound(1);
      };
      window.__sofEchoGiftClose = () => {
        if (game && game.rounds > 0) keepScore();
      };

      renderLine();
      renderJournal();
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
      MAX_ENTRIES,

      emptyJournal,
      cleanJournal,
      appendEntry,
      roundsSince,
      journalSummary,
      entryLine
    });
  }
);
