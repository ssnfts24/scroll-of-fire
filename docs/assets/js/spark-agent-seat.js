/**
 * The Spark agent seat, site-wide (Aaron's items, Nov 20,
 * 2026). The same seat the Sphere carries beside the
 * instrument, for every other page of the site.
 *
 * Two voices, honestly labelled:
 *   - On-device answers, instant and free: today's Pattern
 *     coordinate, the keeper's days with their Spark, who the
 *     Spark is, the story chapters found - and place-aware
 *     answers about the very page the keeper is standing on.
 *     From the record on this device and the canonical
 *     calendar, never from a guess.
 *   - The talking door: the same seat the Sphere uses
 *     (/.netlify/functions/spark-agent), metered on its own
 *     line under the shared ceiling, fail-closed. When the
 *     door is shut the seat says so plainly and the on-device
 *     answers keep working. The Codex Guide's seat is a
 *     different seat, untouched by this module.
 *
 * The seat appears only when a Spark lives on this device;
 * the meeting itself belongs to the presence layer. The pure
 * local brain (answerLocally) is unit-tested in
 * tests/spark-agent-seat.test.js. Phase 1 of the Spark
 * intelligence design (Nov 20, 2026) rides on this seat
 * without changing its shape: on first open the seat
 * lazy-loads the keeper mind (spark-keeper-mind.js), which
 * attaches through SparkAgentSeat.attach and takes over the
 * asking when present. If the mind cannot load, the seat
 * keeps answering exactly as it did before: local brain
 * first, then the door.
 *
 * The keeping (spark-keeping.js, Aaron's word, Dec 6, 2026)
 * rides the same roads: it lazy-loads when the seat is
 * built, attaches through SparkAgentSeat.attach, records the
 * talk by watching the seat's speech (observe, below), and
 * answers memory-shaped talk on the device through a
 * pre-handler (setPreHandler) before the asking is routed.
 * If it cannot load, the seat is exactly as it was.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.SparkAgentSeat = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function () {
    "use strict";

    const VERSION = "spark-agent-seat/1.3.0";
    /* The talking door lives on the site's own origin. On the
     * site this page stands on that origin, so the relative
     * address is the door. Inside Spark. Living Day the bundled
     * pages are served from the appassets origin, where the
     * relative address resolves inside the bundle and never
     * reaches the door — so from any other origin the door is
     * named by its absolute address. The app's request
     * interceptor passes codexofreality.org to the network
     * untouched, and the function answers the app origin under
     * its CORS allowance. */
    const DOOR_ORIGIN = "https://codexofreality.org";
    const AGENT_URL =
      (typeof globalThis !== "undefined" && globalThis.location && globalThis.location.origin === DOOR_ORIGIN
        ? ""
        : DOOR_ORIGIN) + "/.netlify/functions/spark-agent";

    /* Phase 1 attach point: enhancers (the keeper mind) register
     * here and are applied to every seat already built and every
     * seat built later. An enhancer receives the seat's public
     * surface (panel, log, say, the door, the record) and may set
     * an ask handler that takes over the asking. */
    const enhancers = [];
    const builtApis = [];
    /* Watchers hear every line a seat says, keeper's and
     * Spark's alike, in the order they were said. The keeping
     * records the talk from them; a watcher never breaks the
     * seat by stumbling. */
    const observers = [];
    function observe(fn) {
      if (typeof fn === "function") observers.push(fn);
    }
    /* The one seat this page built, kept so the Spark's menu
     * can host the conversation inside itself (Aaron's menu
     * rule, Nov 25, 2026: talk happens in the menu, in place). */
    let builtSeat = null;
    function attach(fn) {
      if (typeof fn !== "function") return;
      enhancers.push(fn);
      for (const api of builtApis) {
        try { fn(api); } catch { /* an enhancer never breaks the seat */ }
      }
    }

    /* ---------- the ground answer (pure composition) ----------
     * The wayfinding core answers from the Spark's knowledge of
     * the house (places and topics, with their pages). The seat
     * speaks that answer whole, with its pointer in words: the
     * telling, then the page it stands on. Navigation shapes
     * (journey / here) are tryNavigate's work, and the honest
     * not-known shape is no answer at all — both return null
     * here, so this composer never dresses a non-answer up as
     * one. (Dec 18, 2026: the six newcomer questions — Spark-
     * fellow, the library, a tester, the school, the account,
     * the game — all fell past this ground to a canned
     * deflection, because nothing in the ask path ever asked
     * the ground. This is the asking.) */
    function groundLine(answer, here) {
      if (!answer || !answer.text) return null;
      if (answer.kind === "journey" || answer.kind === "here" || answer.kind === "unknown-place") return null;
      let line = String(answer.text).trim();
      if (answer.href && answer.href !== here) line += ` Its page: ${answer.href}.`;
      return line;
    }

    /* ---------------- the local brain (pure) ------------------ */

    /**
     * ctx: {
     *   spark: { name, kindName, stageName } | null,
     *   daysTogether: number | null,
     *   today: { moon, moonDay, patternDay, moonName, civilDate } | null,
     *   page: { title, subject, chapterTitle } (place-aware),
     *   chaptersFound: number | null,
     *   chaptersTotal: number | null
     * }
     * Returns a string answer, or null when the question is
     * beyond the on-device brain (the door's work, if it is open).
     */
    function answerLocally(question, ctx) {
      const q = String(question || "").toLowerCase();
      if (!q.trim()) return null;
      const spark = ctx.spark || null;
      const name = spark ? spark.name : "your Spark";

      if (/\b(where am i|this page|what page|what is this place|where are we)\b/.test(q)) {
        const bits = [`You are standing on “${ctx.page.title}.”`];
        if (ctx.page.subject) bits.push(ctx.page.subject);
        if (ctx.page.chapterTitle) {
          bits.push(`The Traveller's Road has a chapter here: “${ctx.page.chapterTitle}.”`);
        }
        return bits.join(" ");
      }
      if (/\b(what day is it|today|what moon|pattern day)\b/.test(q) && ctx.today) {
        const t = ctx.today;
        return t.patternDay
          ? `Today is ${t.civilDate} — Moon ${t.moon}${t.moonName ? ` (${t.moonName})` : ""} · Day ${t.moonDay} · Pattern Day ${t.patternDay}, by the canonical calendar.`
          : `Today is ${t.civilDate} — the Day Out of Time, outside the 364-day count.`;
      }
      if (/\b(your name|who are you|what are you)\b/.test(q) && spark) {
        return `I am ${spark.name}, a ${spark.kindName} Spark, at the ${spark.stageName} stage. I was born of the day we met, from a seed that makes me exactly who I am — no update will ever change that.`;
      }
      if (/\b(how long|days together|how many days)\b/.test(q)) {
        if (ctx.daysTogether == null) return null;
        return `We have kept ${ctx.daysTogether} distinct day${ctx.daysTogether === 1 ? "" : "s"} together, counted from your record on this device.`;
      }
      if (/\b(story|chapter|traveller|traveler)\b/.test(q) && ctx.chaptersFound != null) {
        const total = ctx.chaptersTotal ? ` of its ${ctx.chaptersTotal} chapters` : " chapters";
        return `The Traveller's Road runs through the whole site, a chapter on each fitted page. You have found ${ctx.chaptersFound}${total} so far — the Traveller's Map shows the road and the days you found them, each stamped with its Pattern day.`;
      }
      if (/\b(help|what can you do|what can you answer)\b/.test(q)) {
        return `${name} can answer some things right here on your device: what day it is, where you are standing on the site, how many days we have kept together, and how the Traveller's Road is going. And I can take you places: say "go to" and name a room — the Sphere, the Stall, Frequency Governance, the Library, the downloads — and I will bring you there. Anything deeper goes through the talking door when it is open — the seat will tell you honestly when it is not.`;
      }
      return null;
    }

    /* ------------------- browser seat ------------------------- */

    /* The home-first settle, mirrored from
     * spark-presence.js (the Mint Rule, aboard the app):
     * the record is settled against home before the seat is
     * built — a different seed at home settles the mirror
     * down from home and home's Spark is the one the seat
     * speaks for; the seed home names as let go clears the
     * mirror; same seed, or no bridge (the open web),
     * leaves the mirror's grown record standing. */
    function readBridgedRecord(Core) {
      try {
        const b = window.LivingPhoneNative;
        if (!b || typeof b.sparkRecordJson !== "function") return null;
        const raw = b.sparkRecordJson();
        if (!raw) return null;
        const record = JSON.parse(raw);
        return record && Core.parseSeed(record.seed) ? record : null;
      } catch { return null; }
    }

    function settleFromHome(Core, record) {
      if (!record) return record;
      const home = readBridgedRecord(Core);
      if (home) {
        if (home.seed === record.seed) return record;
        try { window.localStorage.setItem(Core.STORAGE_KEY, JSON.stringify(home)); } catch { /* the read still stands */ }
        return home;
      }
      try {
        const b = window.LivingPhoneNative;
        const gone = b && typeof b.sparkLetGoSeed === "function"
          ? b.sparkLetGoSeed() : "";
        if (gone && gone === record.seed) {
          try { window.localStorage.removeItem(Core.STORAGE_KEY); } catch { /* the read still stands */ }
          return null;
        }
      } catch { /* the mirror read stands */ }
      return record;
    }

    function readRecord(Core) {
      if (!Core?.STORAGE_KEY) return null;
      try {
        const raw = window.localStorage.getItem(Core.STORAGE_KEY);
        const record = raw ? JSON.parse(raw) : null;
        if (!record || !Core.parseSeed(record.seed)) return null;
        return settleFromHome(Core, record);
      } catch { return null; }
    }

    function pageContext() {
      const title = (document.title || "This page").replace(/\s*[—|·].*$/, "").trim() || "This page";
      const subject = document.querySelector('meta[name="description"]')?.content || "";
      const chapterTitle = document.querySelector(".story-chapter .story-title")?.textContent || null;
      return { title, subject, chapterTitle, path: location.pathname };
    }

    function todayContext() {
      const cal = typeof PatternCalendar !== "undefined" ? PatternCalendar : null;
      if (!cal?.fromCivilDate) return null;
      try {
        const s = cal.fromCivilDate({ date: new Date() });
        return {
          moon: s.moon ?? null,
          moonDay: s.day ?? null,
          patternDay: s.dayOfPatternYear ?? null,
          moonName: s.moonName ?? null,
          civilDate: s.civilDate ?? null
        };
      } catch { return null; }
    }

    function buildSeat(Core, record, companion) {
      if (document.querySelector("[data-spark-seat]")) return;
      const name = Core.displayName(record, companion);
      const stage = Core.stageOf(record, companion);
      const growth = Core.livingVoiceGrowthFor ? Core.livingVoiceGrowthFor({ record, companion }) : null;

      const host = document.createElement("div");
      host.className = "spark-seat";
      host.setAttribute("data-spark-seat", "");

      const button = document.createElement("button");
      button.type = "button";
      button.className = "spark-seat-button";
      button.textContent = `Talk with ${name}`;
      button.setAttribute("aria-expanded", "false");

      const panel = document.createElement("section");
      panel.className = "spark-seat-panel";
      panel.hidden = true;
      panel.setAttribute("aria-label", `Talk with ${name}`);

      const head = document.createElement("p");
      head.className = "spark-seat-head";
      head.textContent = `${name} · ${companion.kindName || companion.kind || "Spark"} · ${stage.name}`;
      panel.appendChild(head);

      const meter = document.createElement("p");
      meter.className = "spark-seat-meter";
      meter.textContent = "Checking the talking door…";
      panel.appendChild(meter);

      const log = document.createElement("div");
      log.className = "spark-seat-log";
      log.setAttribute("aria-live", "polite");
      panel.appendChild(log);

      const form = document.createElement("div");
      form.className = "spark-seat-form";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "spark-seat-input";
      input.placeholder = `Ask ${name}…`;
      input.setAttribute("aria-label", `Ask ${name}`);
      const send = document.createElement("button");
      send.type = "button";
      send.className = "spark-seat-send";
      send.textContent = "Ask";
      form.append(input, send);
      panel.appendChild(form);

      host.append(button, panel);
      document.body.appendChild(host);
      /* The corner-clearance rule: standing this pill marks
       * the body, and the seat's stylesheet grows the page
       * bottom clearance so the pill can never cover the
       * page's own controls (see spark-agent-seat.css). */
      document.body.classList.add("spark-seat-on");

      const history = [];
      let doorState = "unknown"; // unknown | open | unavailable | ceiling
      let doorStatus = { tightening: "open", notice: "", meter: null };
      let askHandler = null;
      /* Pre-handlers answer memory-shaped talk on the device
       * (the keeping's strand) before the asking is routed:
       * a lookup stays home. Each returns true when it has
       * answered; a stumble falls through to the asking. */
      const preHandlers = [];

      function say(who, text) {
        const p = document.createElement("p");
        p.className = who === "keeper"
          ? "spark-seat-line is-keeper"
          : who === "status"
            ? "spark-seat-line is-status"
            : "spark-seat-line is-spark";
        p.textContent = text;
        log.appendChild(p);
        log.scrollTop = log.scrollHeight;
        for (const fn of observers) {
          try { fn({ who, text }); } catch { /* a watcher never breaks the seat */ }
        }
      }

      function localCtx() {
        const trail = typeof LivingTrail !== "undefined" ? LivingTrail.load() : null;
        return {
          spark: { name, kindName: companion.kindName || companion.kind || "Spark", stageName: stage.name },
          daysTogether: growth ? growth.daysTogether : null,
          today: todayContext(),
          page: pageContext(),
          chaptersFound: trail ? Object.keys(trail.finds || {}).length : null,
          chaptersTotal: null
        };
      }

      /* One door fetch with a bound on the wait: a door that
       * hangs must read as a door that did not answer, never
       * as silence (Aaron's report, Dec 5, 2026). */
      async function fetchDoor(options, timeoutMs) {
        const ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
        try {
          return await fetch(AGENT_URL, { ...options, ...(ctl ? { signal: ctl.signal } : {}) });
        } finally {
          if (timer) clearTimeout(timer);
        }
      }

      async function checkDoor() {
        try {
          const res = await fetchDoor({ method: "GET" }, 10000);
          if (!res.ok) throw new Error("door");
          const status = await res.json();
          const m = status.meter || {};
          doorStatus = {
            tightening: status.tightening || (status.talkingEnabled === false ? "closed" : "open"),
            notice: status.notice || "",
            meter: m
          };
          if (status.talkingEnabled === false) {
            doorState = "ceiling";
            meter.textContent = status.notice || "The talking door is closed for now — the month's talking ceiling is reached. On-device answers still work.";
          } else {
            doorState = "open";
            const tighteningNote = doorStatus.tightening === "shortening" || doorStatus.tightening === "reserving"
              ? " The month's meter is climbing, so briefings run shorter and deep thinking is saved for what clearly needs it."
              : "";
            meter.textContent = `The talking door is open. This month: the Guide has used $${Number(m.guideUsd || 0).toFixed(2)} and Sparks $${Number(m.sparkUsd || 0).toFixed(2)} of the $${Number(m.ceilingUsd || 20).toFixed(0)} ceiling, shared.${tighteningNote}`;
          }
        } catch {
          doorState = "unavailable";
          doorStatus = { tightening: "open", notice: "", meter: null };
          meter.textContent = "The talking door is not reachable from here right now. On-device answers still work — ask about today, this page, or our days together.";
        }
      }

      /* One door call, shared by the seat's own asking and by the
       * keeper mind's flow: the visit's history and the page's
       * context ride along; a briefing and a tier ride only when
       * the mind supplies them. */
      async function askDoor({ userText, briefing, tier }) {
        const res = await fetchDoor({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [...history, { role: "user", content: userText }],
            context: {
              spark: { name, kind: companion.kindName || companion.kind || "Spark", stage: stage.name },
              today: todayContext(),
              page: pageContext(),
              ...(briefing ? { briefing } : {})
            },
            ...(tier ? { tier } : {})
          })
        }, 30000);
        if (!res.ok) throw new Error("door");
        const data = await res.json();
        const reply = String(data.reply || data.text || "").trim();
        if (data.mode === "agent" && reply) {
          history.push({ role: "user", content: userText }, { role: "assistant", content: reply });
        }
        return data;
      }

      /* Navigation by asking (Aaron, Dec 5, 2026): "go to
       * frequency governance" is a road, not a question for
       * the door — the door's charter rightly refuses to
       * claim it can travel, so the travelling is done here,
       * on the device, by the same wayfinding core the Ask
       * roam uses (spark-knowledge.js + spark-wayfinding.js,
       * lazy-loaded from beside this script). A place named
       * with a going word is led to; the place the keeper
       * already stands in is named as where they are. Any
       * other shape falls through to the answering below. */
      let wayfindingLoad = null;
      function ensureWayfinding() {
        if (typeof window !== "undefined" && window.SparkWayfinding && window.SparkKnowledge) return Promise.resolve(true);
        if (!wayfindingLoad) {
          wayfindingLoad = (async () => {
            try {
              const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
              if (!tag) return false;
              const base = tag.getAttribute("src").replace(/spark-agent-seat\.js.*$/, "");
              const load = (file) => new Promise((resolve, reject) => {
                const s = document.createElement("script");
                s.src = base + file;
                s.onload = () => resolve(true);
                s.onerror = () => reject(new Error(file));
                document.head.appendChild(s);
              });
              if (!window.SparkKnowledge) await load("spark-knowledge.js");
              if (!window.SparkShelves) {
                /* The carried shelves ride beside the knowledge
                 * and rest quietly if absent. */
                try { await load("spark-shelves.js"); } catch { /* the shelves rest */ }
              }
              if (window.SparkKnowledge && window.SparkShelves && !window.SparkKnowledge.shelves) {
                window.SparkKnowledge = Object.assign({}, window.SparkKnowledge, {
                  shelves: window.SparkShelves.entries || []
                });
              }
              if (!window.SparkWayfinding) await load("spark-wayfinding.js");
              return !!(window.SparkWayfinding && window.SparkKnowledge);
            } catch { return false; }
          })();
        }
        return wayfindingLoad;
      }

      function rootHref(href) {
        if (!href || typeof href !== "string") return href;
        if (/^(https?:)?\/\//.test(href) || href.startsWith("/") || href.startsWith("#")) return href;
        const segs = window.location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
        return "../".repeat(Math.max(0, segs.length - 1)) + href;
      }

      /* The ground, asked plainly: a question the Spark's
       * knowledge of the house covers is answered from that
       * ground, on the device, with its pointer — before the
       * record answers and before the door is ever considered.
       * This is a lookup by the router's own rule (rule 3), and
       * it is wired into the keeper mind's local chain through
       * seatApi.groundAnswerLocally, so both ask paths speak
       * from the same ground. */
      async function groundAnswer(text) {
        try {
          if (!(await ensureWayfinding())) return null;
          const here = window.location.pathname.replace(/^\//, "") || "index.html";
          const a = window.SparkWayfinding.answer(text, window.SparkKnowledge, { here, today: todayContext() });
          return groundLine(a, here);
        } catch { return null; }
      }

      async function tryNavigate(text) {
        try {
          if (!(await ensureWayfinding())) return false;
          const here = window.location.pathname.replace(/^\//, "") || "index.html";
          const a = window.SparkWayfinding.answer(text, window.SparkKnowledge, { here, today: todayContext() });
          if (!a) return false;
          if (a.kind === "here") { say("spark", a.text); return true; }
          if (a.kind === "journey" && a.href) {
            say("spark", a.text);
            const target = rootHref(a.href);
            setTimeout(() => { window.location.href = target; }, 1200);
            return true;
          }
          return false;
        } catch { return false; }
      }

      async function ask() {
        const clean = input.value.trim();
        if (!clean) return;
        input.value = "";
        say("keeper", clean);
        /* A road is walked before any answering: the keeper
         * who names a place with a going word is taken there. */
        if (await tryNavigate(clean)) return;
        /* Memory-shaped talk is answered on the device first,
         * from the keeping — recall, forgetting, the read-back.
         * A pre-handler that declines lets the asking carry on
         * exactly as it did before the keeping stood here. */
        for (const fn of preHandlers) {
          try {
            if (await fn(clean)) return;
          } catch { /* a pre-handler never breaks the ask */ }
        }
        /* The keeper mind, when it has attached, takes the asking
         * from here — router, briefing, memory and all. If it
         * declines or stumbles, the seat's own answers carry on. */
        if (askHandler) {
          try {
            if (await askHandler(clean)) return;
          } catch { /* the seat's own path answers instead */ }
        }
        const local = answerLocally(clean, localCtx());
        if (local) { say("spark", local); return; }
        /* The ground, on the seat's own path too (no mind
         * attached): a house question the ground covers is
         * answered here, not deflected to the door. */
        const grounded = await groundAnswer(clean);
        if (grounded) { say("spark", grounded); return; }
        if (doorState === "unknown") await checkDoor();
        if (doorState !== "open") {
          say("spark", doorState === "ceiling"
            ? "That one needs the talking door, and the door is closed for now — the month's ceiling is reached. I can still answer about today, this page, our days together, and the story."
            : "That one needs the talking door, and I cannot reach it from here right now. I can still answer about today, this page, our days together, and the story.");
          return;
        }
        try {
          const data = await seatApi.askDoor({ userText: clean });
          const reply = String(data.reply || data.text || "").trim();
          if (!reply) throw new Error("door");
          say("spark", reply);
        } catch {
          doorState = "unavailable";
          say("spark", "The talking door did not answer just now. Nothing was lost — ask me something I can answer on this device, or try the door again later.");
        }
      }

      /* The keeper mind is lazy: it loads the first time the
       * panel opens, from beside this script, at the same cache
       * stamp — so no page carries its weight for a keeper who
       * never opens the talk panel. If it cannot load, the seat
       * simply keeps its own answers (fail down, honestly). */
      let mindRequested = false;
      function ensureMind() {
        if (mindRequested || typeof SparkKeeperMind !== "undefined") return;
        mindRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-keeper-mind.js");
        script.defer = true;
        document.head.appendChild(script);
      }

      /* The tips layer (spark-tips.js) lazy-loads the same way,
       * on its own: the Spark's small earned noticings, composed
       * from the keeper's record on this device. It attaches
       * through SparkAgentSeat.attach like the mind does, and
       * if it cannot load, the seat is exactly as it was. */
      let tipsRequested = false;
      function ensureTips() {
        if (tipsRequested || typeof SparkTips !== "undefined") return;
        tipsRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-tips.js");
        script.defer = true;
        document.head.appendChild(script);
      }

      /* The voice layer (spark-voice.js) lazy-loads the same
       * way: spoken conversation — dictation into the seat's
       * input, and the Spark's replies spoken in its own
       * seed-born voice when the keeper chooses. It attaches
       * through SparkAgentSeat.attach like the tips do, and if
       * it cannot load, the seat is exactly as it was. */
      let voiceRequested = false;
      function ensureVoice() {
        if (voiceRequested || typeof SparkVoice !== "undefined") return;
        voiceRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-voice.js");
        script.defer = true;
        document.head.appendChild(script);
      }

      /* The keeping layer (spark-keeping.js) lazy-loads the
       * same way, and earlier than the others: it is requested
       * when the seat is built, so by the time the keeper opens
       * the talk it has attached — its strand registered, its
       * recording hand on the seat's speech, and its return
       * greeting ready for the greeting below. If it cannot
       * load, the seat is exactly as it was: nothing is kept,
       * and the Spark says nothing about a keeping it does not
       * have. */
      let keepingRequested = false;
      function ensureKeeping() {
        if (keepingRequested || typeof SparkKeeping !== "undefined") return;
        keepingRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-keeping.js");
        script.defer = true;
        document.head.appendChild(script);
      }
      ensureKeeping();

      /* The voice playback layer (spark-voice-playback.js)
       * lazy-loads the same way, and early like the keeping:
       * requested when the seat is built, so by the time the
       * keeper opens the talk it has attached and stands
       * ready for the greeting — the Spark's struck greeting
       * in its own frequency voice (for Luor, the cured
       * 1.28.23 greeting; the packs10 original is retired),
       * with the speaking ring on its presence, where a pack
       * stands for this Spark. If it cannot load, the seat
       * is exactly as it was. */
      let voicePlaybackRequested = false;
      function ensureVoicePlayback() {
        if (voicePlaybackRequested || typeof SparkVoicePlayback !== "undefined") return;
        voicePlaybackRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-voice-playback.js");
        script.defer = true;
        document.head.appendChild(script);
      }
      ensureVoicePlayback();

      /* The Messenger shape (spark-talk-marks.js, Dec 13,
       * 2026) lazy-loads the same way: hold a line down for
       * its actions, respond with a quote, like / heart /
       * dislike standing on the line, the dislike ledger in
       * the conversation's local keeping, pin, timestamps
       * and day dividers, the emoji and house signary
       * picker. It attaches through SparkAgentSeat.attach
       * like the keeping does; if it cannot load, the seat
       * is exactly as it was. */
      let talkMarksRequested = false;
      function ensureTalkMarks() {
        if (talkMarksRequested || typeof SparkTalkMarks !== "undefined") return;
        talkMarksRequested = true;
        const tag = document.querySelector('script[src*="spark-agent-seat.js"]');
        if (!tag) return;
        const script = document.createElement("script");
        script.src = tag.getAttribute("src").replace(/spark-agent-seat\.js/, "spark-talk-marks.js");
        script.defer = true;
        document.head.appendChild(script);
      }
      ensureTalkMarks();

      /* The return greeting: when the keeping stands and our
       * talk has a thread left from an earlier day, the Spark
       * greets from the keeping, in its own voice — "You are
       * back. We left the Moons half-read." Otherwise the
       * seat's own first line stands, word for word. */
      function keepingGreeting() {
        try {
          const Keeping = typeof SparkKeeping !== "undefined" ? SparkKeeping : null;
          if (!Keeping || typeof Keeping.greetingLine !== "function") return null;
          const today = todayContext();
          return Keeping.greetingLine(
            Keeping.voiceOf(companion, name),
            Keeping.loadKeeping(window.localStorage, record && record.seed),
            today ? today.civilDate : null
          );
        } catch { return null; }
      }

      /* Opening the talk, whichever door it comes through —
       * the seat's own button, or the Spark's menu hosting the
       * panel: the same waking (mind, tips, voice, greeting,
       * door check), so the conversation is one conversation. */
      function openTalk() {
        panel.hidden = false;
        button.setAttribute("aria-expanded", "true");
        ensureMind();
        ensureTips();
        ensureVoice();
        ensureKeeping();
        if (!log.childElementCount) {
          /* The governed greeting, where one stands for this
           * Spark (the playback layer's pin): the seat SAYS
           * the struck greeting, so the words on the face and
           * the voice in the ear are the same greeting — the
           * pin the playback layer plays against. A keeping
           * greeting (a thread resumed) still stands first;
           * where no governed greeting stands, the seat's own
           * first line stands, word for word. */
          const governed = (() => {
            try {
              const P = typeof SparkVoicePlayback !== "undefined" ? SparkVoicePlayback : null;
              return P && typeof P.greetingTextFor === "function" ? P.greetingTextFor(name) : null;
            } catch { return null; }
          })();
          say("spark", keepingGreeting() || governed || `Here I am — ${name}, on this page with you. Ask me about today, about where you are standing, or anything deeper if the door is open.`);
        }
        if (doorState === "unknown") void checkDoor();
      }

      button.addEventListener("click", () => {
        const opening = panel.hidden;
        panel.hidden = !opening;
        button.setAttribute("aria-expanded", String(opening));
        if (opening) {
          openTalk();
          input.focus();
        }
      });
      send.addEventListener("click", () => { void ask(); });
      input.addEventListener("keydown", event => {
        if (event.key === "Enter") { event.preventDefault(); void ask(); }
      });

      /* The seat's public surface, for the keeper mind. */
      const seatApi = {
        panel,
        log,
        formEl: form,
        input,
        name,
        record,
        companion,
        core: Core,
        say,
        localCtx,
        todayStamp: todayContext,
        seatAnswerLocally: (question) => answerLocally(question, localCtx()),
        groundAnswerLocally: (question) => groundAnswer(question),
        askDoor,
        getDoorStatus: () => ({
          known: doorState !== "unknown",
          doorOpen: doorState === "open",
          tightening: doorStatus.tightening,
          notice: doorStatus.notice
        }),
        refreshDoor: checkDoor,
        setAskHandler: (fn) => { askHandler = typeof fn === "function" ? fn : null; },
        setPreHandler: (fn) => { if (typeof fn === "function") preHandlers.push(fn); },
        history
      };
      builtApis.push(seatApi);
      builtSeat = { panel, host, openTalk, input };
      for (const fn of enhancers) {
        try { fn(seatApi); } catch { /* an enhancer never breaks the seat */ }
      }
    }

    /* Host this seat's conversation inside a caller-supplied
     * container — the Spark's menu, in practice. The panel
     * node itself moves (log, listeners, and the mind riding
     * on it move with it). Returns false when no seat stands
     * on this page yet, so the caller can say so honestly. */
    function openTalkIn(container) {
      if (!builtSeat || !container || typeof container.appendChild !== "function") return false;
      container.appendChild(builtSeat.panel);
      builtSeat.openTalk();
      if (builtSeat.input) builtSeat.input.focus();
      return true;
    }

    function init() {
      if (typeof document === "undefined") return;
      const Core = typeof SparkCompanion !== "undefined" ? SparkCompanion : null;
      if (!Core) return;
      const record = readRecord(Core);
      if (!record) return; // no Spark on this device yet — the meeting is the presence's work
      const companion = Core.generate ? Core.generate(record.seed) : null;
      if (!companion) return;
      buildSeat(Core, record, companion);
    }

    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
      } else {
        init();
      }
    }

    return { VERSION, answerLocally, groundLine, attach, observe, openTalkIn };
  }
);
