/**
 * The Universal Spark, slice 1: THE TAP (Dec 3, 2026).
 *
 * Aaron adopted the four tap interactions on the morning of
 * Dec 3, 2026, with the shape that holds them: "When you tap
 * your spark you should have a few options. And be able to
 * ask it to do anything possible." This module is that tap,
 * on the Sphere page, where the keeper's Spark stands in two
 * places: its seat at the stage's lower left (the page-layer
 * presence sphere-spark.js builds) and inside the Hearth at
 * the centre (sphere-hearth-centre.js's room).
 *
 * The four interactions, as they stand here:
 *   1. Tap your Spark: it takes you to today and speaks the
 *      day — the travel is SphereRebuild.goToday, the day's
 *      motif sounds, and the tap card speaks the day in
 *      writing: its line and what is due on it, from the
 *      keeper's own record. Today's acts stand as options.
 *   2. Tap your Spark while it stands on a day: the card
 *      speaks that day and offers that day's real acts —
 *      open it, witness it, schedule on it, return to today.
 *   3. Tap a crew Spark in the Hearth: it shows its station's
 *      work from the real record. The room's pick answers
 *      with the member's line and the station's work
 *      (sphere-hearth-centre.js, stationWorkFor) and announces
 *      the tap; this module stands the card beside it. The
 *      sample cast is tapped the same way and framed as
 *      samples in every line, as everywhere else.
 *   4. Tap a visiting Spark: carry a word to its keeper, and
 *      see what they have scheduled, their colour lighting
 *      their days. NO visiting presence stands on the site
 *      yet — the Circle weave's Sphere stage is unbuilt — so
 *      this slice ships the seam honestly: registerVisitor
 *      (below) is the door a visiting presence will stand in,
 *      the lighting rides the label layer's published day
 *      projections, and until a Circle word road exists the
 *      word option stands as a plain note saying the road is
 *      coming with the Circle weave. Nothing here pretends a
 *      visitor stands who does not.
 *
 * The card's law (the design's section 1): at most five
 * options, each one line of plain words, each a real act on
 * a standing road; "Ask me anything" always stands beside
 * them, never counted, and routes to the standing talk panel
 * exactly as the Spark's tap did before this module — the
 * ask-anything machinery itself is slice 2 and is not built
 * here. A hold on the Spark is still the name-call: this
 * module never takes a hold for a tap.
 *
 * One law from the corrected Circle rule: only the keeper's
 * OWN Spark travels to a day. Nothing in this module moves
 * another keeper's Spark anywhere; a visitor's tap lights
 * their days and nothing more.
 *
 * This module writes to the record through one road only:
 * the witness option, which writes through the standing
 * witness writer (CodexMemory.recordWitness, the same call
 * the schedule roads make) on the keeper's own tap. Every
 * other act is a showing or a travel on the page's public
 * roads. The Spark Whole Record is read (whose Spark stands,
 * what the record holds) and never written here, so the
 * Update Gate's round trip is untouched by the tap.
 */
(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
    return;
  }

  root.SphereSparkTap = api;
  api.mountPage(root);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VERSION = "sphere-spark-tap/1.0.0";

  /* ── Pure core (also loaded by the tests) ───────────────── */

  const ASK = Object.freeze({ id: "ask", label: "Ask me anything" });
  const MAX_OPTIONS = 5;

  /* The option set for one tap. input:
   *   context      — "today" | "day" | "hearth" | "crew" |
   *                  "cast" | "visitor"
   *   witnessed    — the day already stands witnessed
   *   dayWorldOpen — the Day World already stands open
   *   hasWordRoad  — a Circle word road exists to ride
   *   lit          — (visitor) their days already stand lit
   *   name         — (visitor) the visiting keeper's Spark name
   * Returns { options: [≤5], ask, note } — the ask is beside
   * the options, never counted against the five. An act that
   * is not real in this context does not appear. */
  function optionsFor(input) {
    const ctx = input || {};
    const options = [];
    const push = (id, label) => {
      if (options.length < MAX_OPTIONS) options.push(Object.freeze({ id, label }));
    };
    let note = null;
    switch (ctx.context) {
      case "today":
      case "day": {
        const isToday = ctx.context === "today";
        const dayWord = isToday ? "today" : "this day";
        if (!ctx.dayWorldOpen) push("open", isToday ? "Open today" : "Open this day");
        if (!ctx.witnessed) push("witness", isToday ? "Witness today" : "Witness this day");
        push("schedule", `+ Schedule on ${dayWord}`);
        if (!isToday) push("today", "Take me back to today");
        break;
      }
      case "hearth": {
        if (!ctx.dayWorldOpen) push("open", "Open this day");
        push("leave", "See the whole Sphere");
        break;
      }
      case "crew":
      case "cast":
        // The tap itself is the act: the member's line and
        // their station's work stand in the card. No further
        // act is real for another Spark, so none is offered.
        break;
      case "visitor": {
        push("light", ctx.lit
          ? "Let their days rest"
          : "See their scheduled days, lit in their colour");
        if (ctx.hasWordRoad) {
          push("word", `Carry a word to ${ctx.name || "their keeper"}`);
        } else {
          note = "Carrying a word to another keeper comes with the Circle weave — that road is not built yet.";
        }
        break;
      }
      default:
        break;
    }
    return Object.freeze({
      options: Object.freeze(options),
      ask: ASK,
      note,
    });
  }

  /* The days a visitor's tap may light: Pattern day numbers
   * the instrument truly holds (1..364), sorted, each once.
   * Anything else in the list is refused, never lit. */
  function lightPlanFor(days) {
    const out = new Set();
    for (const d of Array.isArray(days) ? days : []) {
      const n = Number(d);
      if (Number.isInteger(n) && n >= 1 && n <= 364) out.add(n);
    }
    return Object.freeze(Array.from(out).sort((a, b) => a - b));
  }

  /* ── The page layer ─────────────────────────────────────── */

  function mountPageLayer(root) {
    const doc = root.document;
    if (!doc || typeof doc.querySelector !== "function") return;

    const $ = (sel, base) => (base || doc).querySelector(sel);
    const reducedMotion = typeof root.matchMedia === "function"
      && root.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* The day the Sphere is showing, read from the published
     * Canonical Living State exactly as the answering layer
     * reads it (sphere-answering.js's openedDay): the
     * coordinate is the only source; nothing is converted. */
    function shownDay() {
      const coord = root.SOFCurrentTemporalCoordinate || null;
      if (!coord) return null;
      const p = coord.remnant13Moons
        || (coord.adapters && coord.adapters.remnant13Moons)
        || coord;
      if (!p) return null;
      const patternDay = p.patternDay != null ? p.patternDay
        : (p.dayOfPatternYear != null ? p.dayOfPatternYear : null);
      return {
        civilDate: coord.civilDate || (coord.gregorian && coord.gregorian.isoDate) || null,
        patternYear: p.patternYear != null ? Number(p.patternYear) : null,
        patternDay: patternDay != null ? Number(patternDay) : null,
        moon: p.moon != null ? Number(p.moon) : null,
        moonDay: p.moonDay != null ? Number(p.moonDay) : null,
        moonName: typeof p.moonName === "string" ? p.moonName : null,
        isDayOutOfTime: p.isDayOutOfTime === true || p.intercalary === true,
      };
    }

    function civilToday() {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    }

    function dayLineFor(day) {
      if (!day) return null;
      if (day.isDayOutOfTime && day.patternDay == null) return "The Day Out of Time";
      if (day.patternDay == null || day.moon == null) return null;
      return `Moon ${day.moon}${day.moonName ? ` · ${day.moonName}` : ""} · Day ${day.moonDay} · Pattern Day ${day.patternDay}`;
    }

    function isWitnessed(civil) {
      try {
        const mem = root.CodexMemory;
        if (!mem || typeof mem.getState !== "function" || !civil) return false;
        const days = mem.getState()?.currentCycle?.witnessedDays;
        return Array.isArray(days) && days.includes(civil);
      } catch { return false; }
    }

    /* What is due, from the keeper's own record through the
     * standing planner and schedule core — the same roads the
     * Spark's own timeline reads. Null when the roads do not
     * stand; the card then simply carries no due line. */
    async function dueLineFor(civil, isToday) {
      try {
        const planner = root.CodexLivingPlanner;
        const core = root.SparkScheduleCore;
        if (!planner || typeof planner.allPlans !== "function") return null;
        if (!core || typeof core.buildTimeline !== "function") return null;
        const plans = await planner.allPlans();
        const timeline = core.buildTimeline(plans || [], civilToday()) || [];
        const mine = timeline.filter((e) => e && e.civilDate === civil && e.state !== "done");
        const overdue = isToday
          ? timeline.filter((e) => e && e.state === "overdue")
          : [];
        const parts = [];
        if (mine.length) {
          const first = mine[0].title ? ` — “${mine[0].title}”` : "";
          parts.push(`${mine.length} thing${mine.length === 1 ? "" : "s"} stand${mine.length === 1 ? "s" : ""} on this day${first}${mine.length > 1 ? ", and more" : ""}.`);
        } else if (isToday) {
          parts.push("Nothing stands due on today in your record.");
        }
        if (overdue.length) {
          parts.push(`${overdue.length} thing${overdue.length === 1 ? "" : "s"} ${overdue.length === 1 ? "has" : "have"} waited past ${overdue.length === 1 ? "its" : "their"} day.`);
        }
        return parts.length ? parts.join(" ") : null;
      } catch { return null; }
    }

    /* ── The card ─────────────────────────────────────────── */

    let card = null;
    let current = null; // {context, civil, dayLabel, visitor, lit}

    function buildCard() {
      const el = doc.createElement("div");
      el.className = "sphere-spark-tap-card";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-label", "Your Spark — a few things you can do");
      el.hidden = true;
      el.innerHTML = `
        <p class="sphere-spark-tap-who"></p>
        <p class="sphere-spark-tap-head"></p>
        <p class="sphere-spark-tap-due" hidden></p>
        <div class="sphere-spark-tap-options"></div>
        <button type="button" class="sphere-spark-tap-ask">Ask me anything</button>
        <p class="sphere-spark-tap-note" hidden></p>
        <div class="sphere-spark-tap-word" hidden>
          <label class="sphere-spark-tap-word-label">Your word for them
            <input type="text" class="sphere-spark-tap-word-input" maxlength="280">
          </label>
          <button type="button" class="sphere-spark-tap-word-send">Send the word</button>
        </div>
        <button type="button" class="sphere-spark-tap-close">Close</button>`;
      const wrap = $(".sphere-canvas-wrap");
      (wrap || doc.body).appendChild(el);
      el.querySelector(".sphere-spark-tap-close").addEventListener("click", closeCard);
      el.querySelector(".sphere-spark-tap-ask").addEventListener("click", () => {
        const trigger = current && current.trigger ? current.trigger : el;
        closeCard();
        routeAsk(trigger);
      });
      el.querySelector(".sphere-spark-tap-word-send").addEventListener("click", sendWord);
      return el;
    }

    function renderCard() {
      if (!card || !current) return;
      card.querySelector(".sphere-spark-tap-who").textContent = current.who || "";
      card.querySelector(".sphere-spark-tap-head").textContent = current.head || "";
      const dueEl = card.querySelector(".sphere-spark-tap-due");
      dueEl.hidden = !current.due;
      dueEl.textContent = current.due || "";
      const noteEl = card.querySelector(".sphere-spark-tap-note");
      noteEl.hidden = !current.note;
      noteEl.textContent = current.note || "";
      card.querySelector(".sphere-spark-tap-word").hidden = !current.wordOpen;
      const box = card.querySelector(".sphere-spark-tap-options");
      box.replaceChildren();
      for (const opt of current.options) {
        const btn = doc.createElement("button");
        btn.type = "button";
        btn.className = "sphere-spark-tap-option";
        btn.dataset.tapAct = opt.id;
        btn.textContent = opt.label;
        btn.addEventListener("click", () => runAct(opt.id));
        box.appendChild(btn);
      }
    }

    function openCard(model) {
      if (!card) card = buildCard();
      // The card stands where the tapped Spark stands: in the
      // canvas wrap on the stage and in the room, and on the
      // body (fixed, same corner) when the Spark has stepped
      // into the Day World, whose room is a body-level room.
      const wrap = $(".sphere-canvas-wrap");
      const trigger = model.trigger;
      const inWrap = !trigger || (wrap && trigger instanceof Node && wrap.contains(trigger));
      const home = inWrap && wrap ? wrap : doc.body;
      if (card.parentElement !== home) home.appendChild(card);
      current = model;
      renderCard();
      card.hidden = false;
    }

    function closeCard() {
      if (card) card.hidden = true;
      if (current && current.wordOpen) current.wordOpen = false;
      current = null;
    }

    /* "Ask me anything" — the standing talk road, exactly as
     * the Spark's own tap travelled it before this module:
     * the rooms open to the panel, or the panel is brought
     * into view and its input takes the focus. */
    function routeAsk(trigger) {
      const talk = $("[data-sphere-spark-talk]");
      if (!talk) return;
      const input = talk.querySelector("input");
      doc.dispatchEvent(new root.CustomEvent("sphere:open-rooms", {
        detail: { trigger, target: input || talk },
      }));
      const roomsOpen = doc.documentElement.classList.contains("armillary-rooms-open");
      const fullPage = doc.documentElement.classList.contains("sphere-full-page");
      if (!roomsOpen && !fullPage) {
        talk.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
        if (input) root.setTimeout(() => {
          try { input.focus({ preventScroll: true }); } catch { /* the panel stands */ }
        }, reducedMotion ? 0 : 350);
      }
    }

    /* ── The acts ─────────────────────────────────────────── */

    function runAct(id) {
      if (!current) return;
      const R = root.SphereRebuild || null;
      switch (id) {
        case "open": {
          const fromRoom = current.context === "hearth";
          closeCard();
          if (fromRoom) {
            // Step out of the room by its own road, then open
            // the day that stands selected.
            try { root.SphereHearthCentre?.leaveCentreView?.(root); } catch { /* the door stands */ }
            root.setTimeout(() => { try { R?.openDayWorld?.(); } catch { /* the day stands selected */ } }, 550);
          } else {
            try { R?.openDayWorld?.(); } catch { /* the day stands selected */ }
          }
          return;
        }
        case "witness": {
          const civil = current.civil;
          if (!civil || !root.CodexMemory?.recordWitness) return;
          const parts = civil.split("-").map(Number);
          try {
            root.CodexMemory.recordWitness({
              date: new Date(parts[0], parts[1] - 1, parts[2]),
              label: `Witnessed from the Sphere — ${current.dayLabel || civil}`,
            });
          } catch { /* nothing was written; the card says so below */ }
          if (isWitnessed(civil)) {
            current.note = "This day now stands witnessed in your record.";
            const rebuilt = optionsFor({
              context: current.context,
              witnessed: true,
              dayWorldOpen: doc.documentElement.classList.contains("day-world-open"),
            });
            current.options = rebuilt.options;
          } else {
            current.note = "The record would not take the witness mark just now — nothing was written.";
          }
          renderCard();
          return;
        }
        case "schedule":
          closeCard();
          try { R?.openSchedule?.(); } catch { /* the planner stands where it did */ }
          return;
        case "today":
          closeCard();
          try { R?.goToday?.(); } catch { /* today stands where it did */ }
          return;
        case "leave":
          closeCard();
          try { root.SphereHearthCentre?.leaveCentreView?.(root); } catch { /* the room stands */ }
          return;
        case "light":
          toggleVisitorLight();
          return;
        case "word":
          current.wordOpen = true;
          renderCard();
          return;
        default:
          return;
      }
    }

    function sendWord() {
      if (!current || !current.visitor) return;
      const input = card.querySelector(".sphere-spark-tap-word-input");
      const text = input ? String(input.value || "").trim() : "";
      const road = root.SphereCircleWord;
      if (!text || !road || typeof road.carry !== "function") return;
      Promise.resolve(road.carry(current.visitor.id, text)).then(() => {
        current.wordOpen = false;
        current.note = "Your word is carried.";
        renderCard();
      }).catch(() => {
        current.note = "The word would not carry just now — nothing was sent.";
        renderCard();
      });
    }

    /* ── A visiting Spark's light ─────────────────────────── */

    let tinted = []; // {el, color, textShadow}
    let litVisitorId = null;

    function unlight() {
      for (const t of tinted) {
        t.el.style.color = t.color;
        t.el.style.textShadow = t.textShadow;
        delete t.el.dataset.sparkTapLit;
      }
      tinted = [];
      litVisitorId = null;
    }

    function toggleVisitorLight() {
      if (!current || !current.visitor) return;
      const visitor = current.visitor;
      if (litVisitorId === visitor.id) {
        unlight();
        current.lit = false;
      } else {
        unlight();
        const colour = visitor.colour || "#ffd98a";
        let litDays = 0;
        for (const n of lightPlanFor(visitor.patternDays)) {
          const labels = doc.querySelectorAll(`[data-semantic-id="pattern-day-number-${n}"]`);
          if (labels.length) litDays += 1;
          labels.forEach((el) => {
            tinted.push({ el, color: el.style.color, textShadow: el.style.textShadow });
            el.style.color = colour;
            el.style.textShadow = `0 0 6px ${colour}, 0 0 2px ${colour}`;
            el.dataset.sparkTapLit = visitor.id;
          });
        }
        litVisitorId = visitor.id;
        current.lit = true;
        current.note = tinted.length
          ? `${visitor.name}'s scheduled days stand lit in their colour — ${litDays} day${litDays === 1 ? "" : "s"} on the face. Your own Spark stays where it stands; only the light travels.`
          : "None of their scheduled days stand on the face as it is turned just now.";
      }
      const rebuilt = optionsFor({
        context: "visitor",
        hasWordRoad: hasWordRoad(),
        lit: current.lit,
        name: visitor.name,
      });
      current.options = rebuilt.options;
      if (!current.lit) current.note = rebuilt.note;
      renderCard();
    }

    function hasWordRoad() {
      return Boolean(root.SphereCircleWord && typeof root.SphereCircleWord.carry === "function");
    }

    /* The visitor seam (interaction 4): when a visiting
     * presence stands on this page — the Circle weave will
     * raise them — it registers here: its element, its name,
     * its colour, and the Pattern days its keeper has
     * scheduled. Tapping the element opens the visitor's
     * card. Registration is in memory only and writes
     * nothing; a presence that never registers is never
     * tapped, and this module invents none. */
    const visitors = new Map();
    function registerVisitor(presence) {
      if (!presence || !presence.element || !presence.id) return false;
      const visitor = {
        id: String(presence.id),
        name: presence.name ? String(presence.name) : "A visiting Spark",
        colour: presence.colour ? String(presence.colour) : null,
        patternDays: lightPlanFor(presence.patternDays),
        element: presence.element,
      };
      visitors.set(visitor.id, visitor);
      try { visitor.element.setAttribute("data-spark-visitor", visitor.id); } catch { /* the click road stands */ }
      visitor.element.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const built = optionsFor({
          context: "visitor",
          hasWordRoad: hasWordRoad(),
          lit: litVisitorId === visitor.id,
          name: visitor.name,
        });
        openCard({
          context: "visitor",
          who: `${visitor.name} — visiting, of another keeper's Circle`,
          head: "Tap to see what they have scheduled. Their days light in their colour; your own Spark does not travel to them.",
          due: null,
          options: built.options,
          note: built.note,
          visitor,
          lit: litVisitorId === visitor.id,
          trigger: visitor.element,
        });
      });
      return true;
    }

    /* ── The stage tap (interactions 1 and 2) ─────────────── */

    let pressAt = 0;

    function sparkName() {
      const nameEl = $(".sphere-spark-name");
      if (nameEl && nameEl.textContent.trim()) return nameEl.textContent.trim();
      const btn = $(".sphere-spark-orbit");
      const label = btn ? btn.getAttribute("aria-label") || "" : "";
      return label.split(",")[0].trim() || "Your Spark";
    }

    async function onStageTap(trigger) {
      const shown = shownDay();
      const today = civilToday();
      const isToday = !shown || !shown.civilDate || shown.civilDate === today;
      const dayWorldOpen = doc.documentElement.classList.contains("day-world-open");
      if (isToday) {
        // Interaction 1: the tap itself takes the keeper to
        // today and speaks the day.
        try { root.SphereRebuild?.goToday?.(); } catch { /* today stands where it did */ }
        try { root.SphereSpark?.soundMotif?.("day"); } catch { /* the written line stands */ }
        const model = {
          context: "today",
          who: `${sparkName()} — your Spark`,
          head: dayLineFor(shown) || "Today, as the Sphere shows it",
          due: null,
          options: optionsFor({ context: "today", witnessed: isWitnessed(today), dayWorldOpen }).options,
          civil: today,
          dayLabel: dayLineFor(shown) || "today",
          trigger,
        };
        openCard(model);
        // The travel settles, then the spoken line is read
        // from the instrument as it stands, and what is due
        // is gathered from the record.
        root.setTimeout(async () => {
          if (current !== model) return;
          const line = (() => { try { return root.SphereRebuild?.selectedLine?.(); } catch { return null; } })();
          if (line) model.head = line;
          model.due = await dueLineFor(today, true);
          if (current === model) renderCard();
        }, 650);
        return;
      }
      // Interaction 2: the Spark stands on a day; the card
      // speaks that day and offers its real acts.
      const model = {
        context: "day",
        who: `${sparkName()} — your Spark, standing on this day`,
        head: dayLineFor(shown) || "The day the Sphere shows",
        due: null,
        options: optionsFor({
          context: "day",
          witnessed: isWitnessed(shown.civilDate),
          dayWorldOpen,
        }).options,
        civil: shown.civilDate,
        dayLabel: dayLineFor(shown) || shown.civilDate,
        trigger,
      };
      openCard(model);
      dueLineFor(shown.civilDate, false).then((due) => {
        if (current === model) { model.due = due; renderCard(); }
      });
    }

    // A hold is the name-call and belongs to sphere-spark.js:
    // this module watches the press only to tell a hold from
    // a tap, and takes the tap on the document's capture road,
    // ahead of the presence button's own click, so the card —
    // not the talk panel — answers a tap. A hold is left
    // entirely to the standing handler.
    doc.addEventListener("pointerdown", (event) => {
      if (event.target && event.target.closest && event.target.closest(".sphere-spark-orbit")) {
        pressAt = Date.now();
      }
    }, true);
    doc.addEventListener("click", (event) => {
      const btn = event.target && event.target.closest
        ? event.target.closest(".sphere-spark-orbit") : null;
      if (!btn) return;
      const holder = btn.closest(".sphere-spark-presence");
      const held = (pressAt && Date.now() - pressAt >= 450)
        || (holder && holder.classList.contains("sphere-spark-name-shown"));
      pressAt = 0;
      if (held) return;
      event.preventDefault();
      event.stopPropagation();
      onStageTap(btn);
    }, true);

    /* ── The Hearth's announcements (interactions 1 and 3
     *    inside the room) ─────────────────────────────────── */
    doc.addEventListener("sphere:spark-tap", (event) => {
      const d = (event && event.detail) || {};
      if (d.who === "keeper") {
        openCard({
          context: "hearth",
          who: `${d.name || "Your Spark"} — your Spark, at the heart`,
          head: d.summary || "The day as it stands.",
          due: null,
          options: optionsFor({
            context: "hearth",
            dayWorldOpen: doc.documentElement.classList.contains("day-world-open"),
          }).options,
          trigger: null,
        });
        return;
      }
      if (d.who === "crew" || d.who === "cast") {
        openCard({
          context: d.who,
          who: d.who === "crew"
            ? `${d.name} — of your crew`
            : `${d.name} — of the sample cast`,
          head: d.line || "",
          due: d.work || null,
          options: optionsFor({ context: d.who }).options,
          note: d.who === "cast"
            ? "A sample Spark, standing in at this post — an example, never a record and never another keeper."
            : null,
          trigger: null,
        });
      }
    });

    /* Closing roads: Escape, and a press anywhere that is
     * neither the card nor a Spark. */
    doc.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && card && !card.hidden) closeCard();
    });
    doc.addEventListener("pointerdown", (event) => {
      if (!card || card.hidden || !current) return;
      const t = event.target;
      if (t && (card.contains(t) || (t.closest && (t.closest(".sphere-spark-orbit") || t.closest("[data-spark-visitor]"))))) return;
      closeCard();
    }, true);

    return Object.freeze({ registerVisitor });
  }

  /* The page layer's registration seam is published on the
   * browser global by mountPage; the returned handle is kept
   * here so a presence can register before or after mount. */
  let pageHandle = null;

  return Object.freeze({
    VERSION,
    optionsFor,
    lightPlanFor,
    mountPage(root) {
      const handle = mountPageLayer(root) || {};
      pageHandle = handle;
      return handle;
    },
    registerVisitor(presence) {
      return pageHandle && typeof pageHandle.registerVisitor === "function"
        ? pageHandle.registerVisitor(presence)
        : false;
    },
  });
});
