/**
 * sphere-spark-guide.js — the guide Spark on the Sphere page.
 * Built Dec 9, 2026, under Aaron's direction of the same
 * morning: the Spark should walk a person through the Sphere
 * the way it does in the app — select days, bring things up,
 * pop up and guide — and it should not just SAY where a thing
 * is; it should BRING the person to that place and show it.
 * Simplified and easy, because people have to be able to
 * understand it.
 *
 * THE FIRST LAW: this layer drives the instrument's standing
 * roads only, and alters nothing of the instrument. Travel
 * rides window.SphereRebuild (the page's own public hand:
 * showDay through the page's own quick-jump, openDayWorld
 * through the day's own door). Reads ride the canonical
 * cursor and PatternCalendar. Adding rides the one planner
 * path (CodexLivingPlanner.createPlan), behind a proposal
 * the keeper reads back and a yes only the keeper gives —
 * the discipline sphere-spark.js already keeps. No protected
 * R1.7 file is touched, loaded differently, or reached into.
 *
 * The seat is Rolior's (the Moon seat) — Eliri's on the Day
 * Out of Time, when the rest seat stands. The guide stands
 * under the seat that stands, in the seat's own section, and
 * speaks in its line box beside the Spark's figure.
 *
 * Adding is the keeper's road: it opens only when the site's
 * standing authentication stands on this device (the accounts
 * client's session — presence checked, value never read).
 * Visitors are guided, never given the adding road.
 *
 * THE SPARK EVERYWHERE (Dec 9, 2026, Aaron's direction of
 * 10:52): the guide also ENTERS NUMEROLOGY — a number asked
 * plainly is read whole by the Number Witness matching core
 * (sphere-number-witness-core.js, the app's own engine ported
 * pure), each block labelled by kind, and the guide travels
 * to the Pattern day the number names. And the keeper can
 * ADD WHATEVER: "stand this on the Sphere: <words>" composes
 * a keeper mark in the keeper-feed contract's exact shape
 * (PR #556: color, day, image, topic, words), reads it back
 * whole, and only on the keeper's yes keeps it — in the
 * guide's local pending store, because the feed key
 * SPHERE_KEEPER_KEY does not stand yet. The honest line
 * rides with it: kept here until the keeper key stands —
 * Living Day 62.14's discipline, on the web. That pending
 * store is this layer's ONLY storage write; the session key
 * is still presence-checked and never read out, and no Spark
 * record is read for change, written, or moved (the Spark
 * Update Gate, named).
 *
 * Voice input stands only where the browser itself provides
 * it (SpeechRecognition) and is named as the browser's.
 * Without script this layer is simply absent and the page
 * stands as it always has; with reduced motion the travel
 * beat is taken out and nothing animates.
 */
(function (global) {
  "use strict";

  const Core = global.SphereSparkGuideCore || null;
  const Sched = () => global.SparkScheduleCore || null;
  const Num = () => global.SphereNumberWitnessCore || null;

  /* The Moon names belong to the Pattern authority alone
   * (PatternCalendarData, read-only here) — the number core
   * carries no table of its own. */
  function moonNames() {
    try {
      const moons = global.PatternCalendarData && global.PatternCalendarData.moons;
      if (Array.isArray(moons) && moons.length === 13) return moons.map((m) => (m ? m.name : null));
    } catch { /* the reading names its Moons by number */ }
    return null;
  }
  const mount = document.getElementById("display-sphere-seat");
  if (!Core || !mount) return;

  const reducedMotion = Boolean(
    global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ── Today's coordinate, the one way ─────────────────────── */
  function todayCtx() {
    const cursor = global.SOFTemporalCursor;
    const sched = Sched();
    if (!sched) return null;
    let civil = null;
    try {
      const d = cursor && cursor.getDate ? cursor.getDate() : new Date();
      civil = d.toISOString().slice(0, 10);
    } catch { civil = null; }
    if (!civil) return null;
    const stamp = sched.stampForCivil(civil);
    if (!stamp) return null;
    return {
      todayCivil: stamp.civilDate,
      todayPatternDay: stamp.patternDay,
      todayAnchorYear: stamp.anchorYear,
    };
  }

  function selectedStamp() {
    const sched = Sched();
    const cursor = global.SOFTemporalCursor;
    if (!sched || !cursor || !cursor.getDate) return null;
    try {
      return sched.stampForCivil(cursor.getDate().toISOString().slice(0, 10));
    } catch { return null; }
  }

  function keeperStands() {
    try {
      return Core.sessionStands(global.localStorage.getItem(Core.SESSION_KEY));
    } catch { return false; }
  }

  /* ── The guide's furniture ───────────────────────────────── */
  const box = el("div", "sg-guide");
  box.setAttribute("aria-label", "Walk the Sphere with its Spark");
  const line = el("p", "sg-line");
  line.setAttribute("aria-live", "polite");
  line.textContent =
    "Want me to take you somewhere? Name any day and I will bring you to it — or give me a number and I will read its whole matching-up. And if you are the keeper, I can set things with you.";
  box.appendChild(line);

  const chips = el("div", "sg-chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Quick walks");
  box.appendChild(chips);

  const form = el("form", "sg-form");
  const input = el("input");
  input.type = "text";
  input.placeholder = "Show me Pattern Day 100 — or enter a number…";
  input.setAttribute("aria-label", "Ask the Sphere's Spark to take you somewhere");
  const goBtn = el("button", null, "Take me there");
  goBtn.type = "submit";
  form.appendChild(input);
  form.appendChild(goBtn);

  // Voice, only where the browser itself provides it.
  const Recognition = global.SpeechRecognition || global.webkitSpeechRecognition || null;
  let listening = false;
  if (Recognition) {
    const mic = el("button", "sg-mic", "Speak");
    mic.type = "button";
    mic.setAttribute("aria-label", "Speak your ask — voice is provided by your browser");
    mic.addEventListener("click", () => {
      if (listening) return;
      let rec = null;
      try { rec = new Recognition(); } catch { rec = null; }
      if (!rec) return;
      listening = true;
      mic.textContent = "Listening…";
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.onresult = (event) => {
        const text = event && event.results && event.results[0] && event.results[0][0]
          ? event.results[0][0].transcript : "";
        if (text) { input.value = text; ask(text); }
      };
      const done = () => { listening = false; mic.textContent = "Speak"; };
      rec.onend = done;
      rec.onerror = done;
      try { rec.start(); } catch { done(); }
    });
    form.appendChild(mic);
    const note = el("p", "sg-voice-note", "Voice comes from your browser.");
    box.appendChild(form);
    box.appendChild(note);
  } else {
    box.appendChild(form);
  }

  // The proposal card: read-back first, the yes is the
  // keeper's alone.
  const card = el("div", "sg-card");
  card.hidden = true;
  const cardText = el("p", "sg-card-text");
  const yesBtn = el("button", "sg-yes", "Yes, set it");
  yesBtn.type = "button";
  const noBtn = el("button", "sg-no", "Not yet");
  noBtn.type = "button";
  card.appendChild(cardText);
  const cardRow = el("div", "sg-card-row");
  cardRow.appendChild(yesBtn);
  cardRow.appendChild(noBtn);
  card.appendChild(cardRow);
  box.appendChild(card);

  // The numerology reading: the whole matching-up, block by
  // block, each headed and labelled with its kind — standing
  // in the seat under the guide's spoken summary.
  const readingPanel = el("div", "sg-reading");
  readingPanel.hidden = true;
  box.appendChild(readingPanel);

  mount.appendChild(box);

  function say(text) { line.textContent = text; }

  function chip(label, askText) {
    const b = el("button", "sg-chip", label);
    b.type = "button";
    b.addEventListener("click", () => ask(askText));
    chips.appendChild(b);
    return b;
  }
  chip("Show me today", "show me today");
  chip("The Day Out of Time", "take me to the day out of time");
  chip("What stands on this day?", "what stands on this day");
  chip("What does 999 mean?", "what does 999 mean");

  /* ── Travel: the Spark brings you there ──────────────────── */
  function travelTo(stamp, lineText, open) {
    const rb = global.SphereRebuild;
    if (rb && typeof rb.showDay === "function") {
      try {
        rb.showDay({
          patternDay: stamp.patternDay,
          moon: stamp.moon,
          day: stamp.day,
          civilDate: stamp.civilDate,
        });
      } catch { /* the line still stands */ }
    }
    say(lineText);
    if (open && !stamp.outsideDay && rb && typeof rb.openDayWorld === "function") {
      global.setTimeout(() => {
        try { rb.openDayWorld(); } catch { /* the day stands selected either way */ }
      }, reducedMotion ? 40 : 650);
    }
  }

  /* ── What stands on the selected day ─────────────────────── */
  async function describe(open) {
    const sched = Sched();
    const stamp = selectedStamp();
    if (!stamp || !sched) { say("I could not read the day just now."); return; }
    let items = [];
    const planner = global.CodexLivingPlanner;
    if (planner && typeof planner.allPlans === "function") {
      try {
        const plans = await planner.allPlans();
        items = (plans || [])
          .map((r) => sched.planLine(r))
          .filter((l) => l && l.civilDate === stamp.civilDate)
          .map((l) => l.title);
      } catch { items = []; }
    }
    say(Core.describeLine({ stamp, items }, sched));
    if (open) travelTo(stamp, line.textContent, true);
  }

  /* ── Adding: proposal, read-back, the keeper's yes ───────── */
  const session = Core.createSession();

  function hideCard() { card.hidden = true; }

  async function settleYes() {
    const proposal = session.proposal();
    const write = session.confirm();
    hideCard();
    if (!write || !proposal) return;
    const planner = global.CodexLivingPlanner;
    if (!planner || typeof planner.createPlan !== "function") {
      say("The planner is not standing just now — nothing was written. Try once more in a moment.");
      return;
    }
    try {
      const saved = await planner.createPlan(write);
      const standing = saved && typeof planner.getPlan === "function"
        ? await planner.getPlan(saved.id) : null;
      if (!standing) throw new Error("the write did not stand");
      const detail = { source: "sphere-spark-guide", action: "create", id: saved.id || null };
      try { global.dispatchEvent(new CustomEvent("sof:life-atlas-records-changed", { detail })); } catch { /* one door is enough */ }
      try { document.dispatchEvent(new CustomEvent("sof:life-atlas-records-changed", { detail })); } catch { /* the record stands either way */ }
      say(Core.addedLine(proposal, Sched()));
      travelTo(proposal.stamp, line.textContent, true);
    } catch {
      say("That did not stand — nothing was written. The day is still in front of you; say the word and I will try again.");
    }
  }

  /* ── Add whatever: the keeper's mark, kept pending ─────────
   * The card serves both proposals; cardMode says which
   * session the yes belongs to. A kept mark goes ONLY into
   * the guide's local pending store — the keeper feed's key
   * does not stand yet, and the mark says so. */
  const markSession = Core.createMarkSession();
  let cardMode = "plan";
  let lastReading = null;

  function loadPendingMarks() {
    try {
      const raw = global.localStorage.getItem(Core.PENDING_MARKS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function keepPendingMark(mark) {
    const arr = loadPendingMarks();
    arr.push(mark);
    try {
      global.localStorage.setItem(Core.PENDING_MARKS_KEY, JSON.stringify(arr));
      return true;
    } catch { return false; }
  }

  function settleMarkYes() {
    const mark = markSession.confirm();
    hideCard();
    if (!mark) return;
    if (keepPendingMark(mark)) {
      say(Core.markKeptLine(mark));
    } else {
      say("This device would not keep it just now — nothing was kept. The words are still yours; say them again in a moment.");
    }
  }

  function proposeMark(mark, ctx) {
    const sched = Sched();
    session.cancel();
    markSession.propose(mark);
    cardMode = "mark";
    yesBtn.textContent = "Yes, keep it";
    // The mark's day — today, by the standing reckoning — is
    // put in front of the keeper first, as with a plan.
    const stamp = sched.stampForCivil(ctx.todayCivil);
    if (stamp) {
      const rb = global.SphereRebuild;
      if (rb && typeof rb.showDay === "function") {
        try {
          rb.showDay({
            patternDay: stamp.patternDay,
            moon: stamp.moon,
            day: stamp.day,
            civilDate: stamp.civilDate,
          });
        } catch { /* the read-back still stands */ }
      }
    }
    cardText.textContent = Core.markReadBack(mark, sched, stamp);
    card.hidden = false;
    say("I have put today in front of you. Here is the whole of it — your yes keeps it, and nothing else does.");
  }

  yesBtn.addEventListener("click", () => {
    if (cardMode === "mark") { settleMarkYes(); return; }
    void settleYes();
  });
  noBtn.addEventListener("click", () => {
    if (cardMode === "mark") {
      markSession.cancel();
      hideCard();
      say("Left unkept — nothing was kept.");
      return;
    }
    session.cancel();
    hideCard();
    say("Left unset — nothing was written.");
  });

  function proposeAdd(intent) {
    const sched = Sched();
    if (intent.needsDay) {
      say(`I can set “${intent.title}” — which day? Name any day and I will take us there first.`);
      return;
    }
    const proposal = intent.proposal;
    markSession.cancel();
    session.propose(proposal);
    cardMode = "plan";
    yesBtn.textContent = "Yes, set it";
    // The day is selected on the Sphere FIRST, where the
    // keeper can see it, before anything is read back.
    const rb = global.SphereRebuild;
    if (rb && typeof rb.showDay === "function") {
      try {
        rb.showDay({
          patternDay: proposal.stamp.patternDay,
          moon: proposal.stamp.moon,
          day: proposal.stamp.day,
          civilDate: proposal.stamp.civilDate,
        });
      } catch { /* the read-back still stands */ }
    }
    cardText.textContent = Core.proposalReadBack(proposal, sched);
    card.hidden = false;
    say("I have put that day in front of you. Here is the whole of it — your yes sets it, and nothing else does.");
  }

  /* ── Enter numerology: the whole matching-up, in the seat ── */
  function renderReading(reading) {
    readingPanel.textContent = "";
    for (const block of reading.blocks || []) {
      const wrap = el("div", "sg-block");
      const head = el("div", "sg-block-head");
      head.appendChild(el("span", "sg-block-title", block.heading));
      head.appendChild(el("span", "sg-block-label", block.label));
      wrap.appendChild(head);
      wrap.appendChild(el("p", "sg-block-body", block.body));
      readingPanel.appendChild(wrap);
    }
    readingPanel.hidden = !(reading.blocks && reading.blocks.length);
  }

  function settleNumber(intent) {
    session.cancel(); markSession.cancel(); hideCard();
    lastReading = intent.reading;
    renderReading(intent.reading);
    const summary = Core.numberSummary(intent.reading);
    if (intent.stamp) {
      travelTo(intent.stamp, summary, true);
    } else {
      say(summary);
    }
  }

  /* ── The shared mind (Mile One (b), Stage 2) ─────────────────
   * The website-mind twin stands beside the guide: asks the
   * guide's own roads do not claim fall to the twin seat for
   * conversation — the seat that stands (Rolior's Moon seat;
   * Eliri's rest seat on the Day Out of Time, patternDay 365).
   * The twin holds visit-scoped state only and reads no record;
   * its honest don't-know leaves the guide's standing lines
   * exactly as they were. Travel and adding never ride the
   * twin: the first law above does not move — standing roads
   * only, a write only through the keeper's confirmed proposal
   * on the standing session. Absent the twin (its script did
   * not load), the guide stands as it always did. */
  let twinSeat = null;
  let twinSeatId = null;
  function twinAsk(text, ctx) {
    const Twin = global.SparkSharedMind || null;
    if (!Twin) return null;
    const id = ctx && ctx.todayPatternDay === 365 ? "rest" : "moon";
    try {
      if (!twinSeat || twinSeatId !== id) {
        twinSeat = Twin.createSeat(Twin.seatIdentity(id));
        twinSeatId = id;
      }
      const out = twinSeat.ask(text);
      return out && out.text && out.road !== "dont-know" ? out.text : null;
    } catch { return null; }
  }

  /* ── The ask ─────────────────────────────────────────────── */
  function ask(text) {
    const sched = Sched();
    const ctx = todayCtx();
    if (!sched || !ctx) { say("The reckoning is not standing just now — give the Sphere a moment and ask me again."); return; }
    const intent = Core.parseGuideAsk(text, ctx, sched, Num(), moonNames());
    if (intent.kind !== "number") readingPanel.hidden = true;
    switch (intent.kind) {
      case "number":
        settleNumber(intent);
        break;
      case "mark": {
        if (!keeperStands()) { say(Core.SIGN_IN_LINE); break; }
        if (intent.fromReading) {
          if (!lastReading) {
            say("Give me a number first — I will read it whole — and then say “stand it on the Sphere” and I will compose its mark for your yes.");
            break;
          }
          const words = Core.markWordsForReading(lastReading, ctx.todayPatternDay);
          const mark = Core.composeKeeperMark(words, intent.dayIndex);
          if (!mark) { say("That reading did not compose into a mark."); break; }
          proposeMark(mark, ctx);
          break;
        }
        proposeMark(intent.mark, ctx);
        break;
      }
      case "travel":
        session.cancel(); hideCard();
        travelTo(intent.stamp, Core.travelLine(intent.stamp, sched), intent.open);
        break;
      case "moon-begin":
        session.cancel(); hideCard();
        travelTo(intent.stamp, Core.moonBeginLine(intent.moon, intent.stamp, sched), true);
        break;
      case "describe":
        void describe(intent.open);
        break;
      case "open-deep-time": {
        const rb = global.SphereRebuild;
        if (rb && typeof rb.openDeepTime === "function") {
          try { rb.openDeepTime(); } catch { /* the door stands on the page */ }
        }
        say("Deep Time is through that door — the long count, beyond the years.");
        break;
      }
      case "add":
        if (!keeperStands()) { say(Core.SIGN_IN_LINE); break; }
        proposeAdd(intent);
        break;
      case "invalid":
        say(intent.message);
        break;
      case "not-guide":
        say(twinAsk(text, ctx) || Core.NOT_GUIDE_LINE);
        break;
      case "help":
        say(Core.HELP_LINE);
        break;
      default:
        say(twinAsk(text, ctx) || Core.UNKNOWN_LINE);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    ask(text);
  });
})(typeof window !== "undefined" ? window : globalThis);
