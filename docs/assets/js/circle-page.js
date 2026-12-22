/*
 * The Circle page (Build A, Stages 3–5; design:
 * circle-farm-app-design-2026-11-29).
 *
 * The face is the paper's: a surface of three (Today /
 * Talk / the List), the Places one step in, every place
 * opening honestly empty with its add act, and the
 * keeper's own Spark standing at the head with the
 * RETHOUGHT CONTROLS (paper §4): tapped, the Spark speaks
 * at most three acts fitted to where the keeper stands,
 * the day, and what they just did — plus "or ask me for
 * anything". There is no options box, no panel of
 * buttons, no master screen: the offers are the Spark's
 * spoken sentences, tappable as words, under its speech
 * (the standing speech dress — no box, no border).
 *
 * The page's honesty rules, kept in code:
 *   · no Spark record on this device -> no figure stands
 *     here, ever (no stand-in; the sample cast belongs to
 *     the Stall, not to a keeper's circle);
 *   · no circle -> the front door, and nothing else;
 *   · the farm household is NOT pre-populated: the first
 *     circle starts empty but for its founding facts;
 *   · the Spark answers questions from the circle's real
 *     record only, and says plainly when a thing is not
 *     in it — it never invents a member, a note, or a day;
 *   · unsent is shown as unsent: entries whose lines the
 *     door does not yet hold are counted and named as
 *     waiting, and go out when the door answers;
 *   · notifications are computed HERE, from the local
 *     record and this keeper's own watermark (paper §11):
 *     quiet in Today by default, the Spark's light and
 *     seed-born tone when asked, spoken on tap when asked.
 *     Nothing is pushed between phones in this build —
 *     the page never claims otherwise.
 *
 * Storage (device-local, never the record's truth):
 *   sof.circle.local.v1        {circles: {id: {secret, code, founded}}}
 *   sof.circle.record.v1:<id>  the record text, sealed
 *   sof.circle.seen.v1:<id>    this keeper's seen entry ids
 *   sof.circle.notify.v1       the telling settings
 *   sof.circle.active.v1       the open circle's id
 */
(function () {
  "use strict";

  var Circle = window.CircleRecord;
  var Door = window.CircleDoor;
  var Account = window.SparkAccount;
  if (!Circle || !Door || !Account) return;

  var LOCAL_KEY = "sof.circle.local.v1";
  var ACTIVE_KEY = "sof.circle.active.v1";
  var NOTIFY_KEY = "sof.circle.notify.v1";
  var INVITE_TTL = 14 * 24 * 60 * 60 * 1000;

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function store(key, value) {
    try {
      if (value === undefined) {
        var raw = window.localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      }
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) { return null; }
    return null;
  }
  function storeText(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) { return null; }
    return null;
  }
  function rngHex() {
    var bytes = new Uint8Array(8);
    window.crypto.getRandomValues(bytes);
    return Door.bytesToHex(bytes);
  }
  function nowIso() { return new Date().toISOString(); }

  /* Today's Pattern stamp, from the one calendar
   * authority, read at local sunset (the standing
   * ruling, Dec 7, 2026). Null when the authority is
   * not standing. */
  function todayStamp() {
    try {
      var pc = window.PatternCalendar;
      if (!pc || typeof pc.fromCivilDate !== "function") return null;
      var tz = undefined;
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { tz = undefined; }
      var s = pc.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" });
      if (!s || !Number.isInteger(s.dayOfPatternYear)) return null;
      return {
        pd: s.dayOfPatternYear, moon: s.moon || null, day: s.day || null,
        moonName: s.moonName || "", year: s.patternYear || null,
        inside: s.insideCountedYear !== false,
      };
    } catch (e) { return null; }
  }
  function stampWords(stamp) {
    if (!stamp) return "today";
    if (!stamp.inside) return "Pattern Day " + stamp.pd + " — between the years";
    return "Moon " + stamp.moon + (stamp.moonName ? " · " + stamp.moonName : "") +
      ", Day " + stamp.day + " — Pattern Day " + stamp.pd;
  }

  /* The keeper's own Spark on this device — the account
   * walk's standingSpark road, word for word in shape. */
  function standingSpark() {
    try {
      var Core = window.SparkCompanion;
      if (!Core || !Core.STORAGE_KEY) return null;
      var raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      var record = JSON.parse(raw);
      if (!record || !Core.parseSeed(record.seed)) return null;
      var companion = Core.generate(record.seed);
      return { record: record, companion: companion, name: Core.displayName(record, companion) };
    } catch (e) { return null; }
  }

  /* ------------------------- state ------------------------ */

  var S = {
    accountId: null,
    local: store(LOCAL_KEY) || { circles: {} },
    activeId: storeText(ACTIVE_KEY) || null,
    rec: null,          // the parsed circle record
    state: null,        // derived state
    carrier: null,
    seen: [],
    settings: store(NOTIFY_KEY) || { talk: "light", asks: "light", due: "quiet" },
    view: "today",
    viewingFront: false,
    place: null,
    pending: null,
    unsent: 0,
    spark: null,
    pendingCode: null,  // an invite code awaiting its offer
    tonePlayedFor: "",
  };

  function saveLocal() { store(LOCAL_KEY, S.local); }
  function myName() {
    if (!S.state) return "Keeper";
    var me = S.state.members.find(function (m) { return m.accountId === S.accountId; });
    return me ? me.name : "Keeper";
  }
  function nameOf(accountId) {
    if (!S.state) return "A member";
    var m = S.state.members.find(function (x) { return x.accountId === accountId; });
    return m ? m.name : "A member";
  }

  /* ---------------------- the Spark ----------------------- */

  function speak(text, offers) {
    var speech = $("circle-spark-speech");
    if (speech) speech.textContent = text || "";
    var list = $("circle-offers");
    if (!list) return;
    list.innerHTML = "";
    (offers || []).slice(0, 3).forEach(function (offer) {
      var li = document.createElement("li");
      var b = el("button", "circle-offer", offer.label);
      b.type = "button";
      b.addEventListener("click", offer.act);
      li.appendChild(b);
      list.appendChild(li);
    });
    if ((offers || []).length) {
      var li2 = document.createElement("li");
      var ask = el("button", "circle-offer", "…or ask me for anything");
      ask.type = "button";
      ask.addEventListener("click", function () {
        var row = $("circle-ask-row");
        if (row) row.hidden = false;
        var input = $("circle-ask-input");
        if (input) input.focus();
      });
      li2.appendChild(ask);
      list.appendChild(li2);
    }
  }

  /* The Spark's seed-born tone: the companion core's own
   * signature call, played on the Web Audio road the
   * site's sound family uses. Best-effort — a tone that
   * cannot play is not a failure, and it is never claimed
   * to have sounded. */
  var audioCtx = null;
  function playSparkTone() {
    try {
      if (!S.spark) return;
      var Core = window.SparkCompanion;
      var sounds = Core && typeof Core.soundsFor === "function"
        ? Core.soundsFor(S.spark.companion) : null;
      var notes = sounds && sounds.greeting;
      if (!notes || !notes.length) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var t = audioCtx.currentTime + 0.03;
      notes.forEach(function (hz) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.14, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(t); osc.stop(t + 0.27);
        t += 0.26;
      });
    } catch (e) { /* the tone is a courtesy, never a claim */ }
  }

  /* Spoken on tap (the "spoken" telling weight): the
   * device's speech, shaped by the Spark's seed-born
   * voice profile — the standing speech road, named
   * honestly as device speech wherever it is offered. */
  function speakAloud(text) {
    try {
      if (!("speechSynthesis" in window)) return;
      var Whole = window.SparkWholeRecord;
      var profile = Whole && S.spark ? Whole.voiceForSeed(S.spark.record.seed, window.SparkCompanion) : null;
      var u = new SpeechSynthesisUtterance(text);
      if (profile) {
        u.rate = (profile.pacePct || 100) / 100;
        u.pitch = Math.max(0.5, Math.min(2, (profile.ratePct || 100) / 100));
      }
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch (e) { /* speech is offered, never promised */ }
  }

  /* What stands for the keeper, in one sentence — the
   * morning round's shape (paper §10.3), from the local
   * record alone. */
  function pendingSentence() {
    var p = S.pending;
    if (!p) return "Nothing stands for you right now.";
    var parts = [];
    if (p.counts.freshTalk) parts.push(p.counts.freshTalk === 1
      ? "one new thing in Talk" : p.counts.freshTalk + " new things in Talk");
    if (p.counts.asksAwaiting) parts.push(p.counts.asksAwaiting === 1
      ? "a question is standing" : p.counts.asksAwaiting + " questions are standing");
    if (p.counts.dueDays) parts.push(p.counts.dueDays === 1
      ? "one plan stands for today" : p.counts.dueDays + " plans stand due");
    if (!parts.length) return "Nothing stands for you right now. The circle is quiet.";
    return "Here is what stands: " + parts.join(", ") + ".";
  }

  /* The offers, fitted to where the keeper stands (paper
   * §4.3's situation list) — at most three, always in the
   * Spark's voice, never a menu. */
  function offersFor() {
    if (!S.rec || S.viewingFront) {
      return [
        { label: "Start your circle", act: function () { focusId("circle-new-name"); } },
        { label: "Join with a code", act: function () { focusId("circle-join-code"); } },
        { label: "Tell me what a circle is", act: function () {
          speak("A circle is a small group — a household, a farm, a crew — " +
            "with one shared day. Everyone in it sees the same day, talks " +
            "through their Sparks, and keeps one list. Everything else " +
            "lives in its place: the animals, the garden, the money, the " +
            "work. It starts empty and fills only with what you write down.");
        } },
      ];
    }
    var p = S.pending;
    if (S.view === "talk") {
      var others = S.state.members.filter(function (m) { return m.accountId !== S.accountId; });
      var offers = [
        { label: "Send a message", act: function () { focusId("circle-talk-text"); } },
        { label: "Ask the circle something", act: function () {
          var box = $("circle-talk-ask"); if (box) box.checked = true;
          focusId("circle-talk-text");
        } },
      ];
      if (others.length) {
        var first = others[0];
        offers.push({ label: "Nudge " + first.name, act: function () { sendNudge(first.accountId); } });
      }
      return offers;
    }
    if (S.view === "list") {
      return [
        { label: "Add to the list", act: function () { focusId("circle-list-text"); } },
        { label: "What's still to get?", act: function () {
          var open = S.state.listOpen;
          speak(open.length
            ? "Still to get: " + open.map(function (i) { return i.text; }).join(", ") + "."
            : "The list is clear. Nothing still to get.");
        } },
        { label: "Back to Today", act: function () { showView("today"); } },
      ];
    }
    if (S.view === "place" && S.place) {
      var placeName = Circle.PLACE_NAMES[S.place];
      return [
        { label: "Add to " + placeName, act: function () { focusId("circle-place-subject"); } },
        { label: "Back to Today", act: function () { showView("today"); } },
      ];
    }
    /* Today, the standing seat. */
    var todayOffers = [];
    if (p && p.counts.asksAwaiting) {
      var ask = p.asksAwaiting[0];
      todayOffers.push({
        label: "Answer " + nameOf(ask.by) + "'s question",
        act: function () { showView("talk"); },
      });
    }
    if (p && p.counts.freshTalk) {
      todayOffers.push({ label: "Hear what's new in Talk", act: function () { showView("talk"); } });
    }
    todayOffers.push({ label: "Add to today's day", act: function () { focusId("circle-day-title"); } });
    if (todayOffers.length < 3) {
      todayOffers.push({ label: "What's in the places?", act: function () {
        var counts = [];
        Circle.PLACES.forEach(function (s) {
          var n = S.state.places[s].length;
          if (n) counts.push(Circle.PLACE_NAMES[s] + " holds " + n);
        });
        speak(counts.length ? counts.join(". ") + "." : "The places are empty so far. They fill as you write things down.");
      } });
    }
    return todayOffers;
  }

  function focusId(id) {
    var n = $(id);
    if (n) { n.focus(); n.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }

  /* Ask: answered from the circle's real record only —
   * a found thing is named with its place, and the Spark
   * takes the keeper there. Not found is said plainly. */
  function answerAsk(question) {
    var q = String(question || "").toLowerCase().trim();
    if (!q) return;
    if (!S.rec) {
      speak("There is no circle open here yet. Start one, or join with a code, and I will keep its record for you.");
      return;
    }
    var routes = [
      ["talk", "talk"], ["message", "talk"], ["question", "talk"],
      ["list", "list"], ["shopping", "list"], ["to get", "list"],
      ["today", "today"], ["day", "today"],
    ];
    for (var i = 0; i < routes.length; i++) {
      if (q.indexOf(routes[i][0]) >= 0 && q.indexOf("where") !== 0 && q.length < 30) {
        showView(routes[i][1]);
        speak("Here — this is " + (routes[i][1] === "today" ? "Today" : routes[i][1] === "talk" ? "Talk" : "the List") + ".");
        return;
      }
    }
    var routed = false;
    Circle.PLACES.forEach(function (s) {
      if (routed) return;
      if (q.indexOf(Circle.PLACE_NAMES[s].toLowerCase().split(" ")[0].toLowerCase()) >= 0
          && q.length < 30) {
        routed = true;
        openPlace(s);
        speak("Here — " + Circle.PLACE_NAMES[s] + ".");
      }
    });
    if (routed) return;
    var words = q.split(/\s+/).filter(function (w) { return w.length > 2; });
    var hits = [];
    function scan(kind, place, title, text, act) {
      var hay = (title + " " + text).toLowerCase();
      var score = words.filter(function (w) { return hay.indexOf(w) >= 0; }).length;
      if (score >= Math.min(2, words.length) && score > 0) {
        hits.push({ kind: kind, place: place, title: title, act: act, score: score });
      }
    }
    S.state.days.forEach(function (d) {
      scan("day", "Days", d.title, d.note, function () { openPlace("days"); });
    });
    S.state.talk.forEach(function (t) {
      scan("talk", "Talk", t.text.slice(0, 60), t.text, function () { showView("talk"); });
    });
    S.state.listOpen.concat(S.state.listDone).forEach(function (item) {
      scan("list", "The List", item.text, "", function () { showView("list"); });
    });
    Circle.PLACES.forEach(function (s) {
      S.state.places[s].forEach(function (e) {
        scan("place", Circle.PLACE_NAMES[s], e.subject, e.text, function () { openPlace(s); });
      });
    });
    if (!hits.length) {
      speak("I don't find that in this circle's record. If it should stand here, write it down in its place and I will keep it.");
      return;
    }
    hits.sort(function (a, b) { return b.score - a.score; });
    var hit = hits[0];
    speak("That's in " + hit.place + " — “" + hit.title + "”. I'll take you there.",
      [{ label: "Take me there", act: hit.act }]);
  }

  /* --------------------- the record ----------------------- */

  function recordKey(id) { return "sof.circle.record.v1:" + id; }
  function seenKey(id) { return "sof.circle.seen.v1:" + id; }

  function loadLocalRecord(id) {
    var text = storeText(recordKey(id));
    if (!text) return null;
    var rec = Circle.parse(text);
    if (!rec.id || rec.sealState === "damaged") return null;
    return rec;
  }
  function saveLocalRecord() {
    if (!S.rec) return;
    storeText(recordKey(S.rec.id), Circle.compose(Circle.withSeal(S.rec)));
  }

  function refreshPending() {
    if (!S.rec) { S.pending = null; return; }
    var stamp = todayStamp();
    S.pending = Circle.pendingFor(S.rec, {
      me: S.accountId, seen: S.seen, todayPd: stamp ? stamp.pd : null,
    });
  }

  /* Sync: pull the road's lines, merge additions-only
   * into the local record, then push anything the door
   * does not hold yet. Honest throughout: a door that
   * does not answer leaves the local record standing and
   * the unsent count showing. */
  async function syncCircle() {
    if (!S.carrier || !S.rec) return;
    var pulledIds = null;
    try {
      var pulled = await S.carrier.pullRecord();
      if (pulled && pulled.ok) {
        pulledIds = pulled.lineIds || [];
        if (pulled.record && pulled.record.id === S.rec.id) {
          S.rec = Circle.mergedWith(S.rec, pulled.record);
          saveLocalRecord();
        }
      }
    } catch (e) { /* the door did not answer; the local record stands */ }
    try {
      var res = await S.carrier.pushRecord(S.rec);
      if (res && res.ok && pulledIds) {
        var key = await Door.deriveKey(S.local.circles[S.rec.id].secret, S.rec.id);
        var dealt = await Door.dealRecord(S.rec, key);
        var held = new Set(pulledIds.concat(res.accepted || [], res.held || []));
        S.unsent = dealt.filter(function (l) { return !held.has(l.lineId); }).length;
      } else if (res && res.ok) {
        S.unsent = 0;
      }
    } catch (e) { /* still unsent; the count says so */ }
    refreshPending();
  }

  /* One write act: build the entry, stand it in the
   * record, save, sync, re-render. The entry stands
   * locally even when the door is silent — and the
   * unsent line says it has not travelled yet. */
  async function writeEntry(section, fields) {
    if (!S.rec) return null;
    var stamp = todayStamp();
    if (stamp && fields.pd === undefined && (section === "T")) fields.pd = stamp.pd;
    var entry = Circle.makeEntry(section, fields, S.accountId, nowIso(), rngHex);
    if (!entry) return null;
    var next = Circle.addEntry(S.rec, section, entry);
    if (!next) return null;
    S.rec = next;
    saveLocalRecord();
    refreshPending();
    render();
    await syncCircle();
    render();
    return entry;
  }

  /* ------------------------ rendering ---------------------- */

  function showOnly(id) {
    ["circle-loading", "circle-signin", "circle-front", "circle-view"]
      .forEach(function (x) { var n = $(x); if (n) n.hidden = x !== id; });
    var join = $("circle-join");
    if (join) join.hidden = !(id === "circle-front" || id === "circle-signin" || S.pendingCode);
  }

  function renderSparkSeat() {
    var seat = $("circle-spark-seat");
    var nospark = $("circle-nospark");
    S.spark = standingSpark();
    if (S.spark) {
      seat.hidden = false;
      nospark.hidden = true;
      var fig = $("circle-spark-figure");
      try {
        /* The seated Spark stands at its Whole Record's
         * growth stage — the same stage it stands at
         * everywhere (Spark Visual Standard §5, the site
         * sweep), read through the module's own road; any
         * failure gives the born stage. */
        var figStage = 0;
        var Core = window.SparkCompanion;
        if (typeof Core.visualGrowthFor === "function") {
          var whole = null;
          var W = window.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
            var wtext = W.readStored(window.localStorage);
            whole = wtext ? W.parse(wtext, Core) : null;
          }
          var pdNow = null;
          if (window.PatternCalendar && typeof window.PatternCalendar.fromCivilDate === "function") {
            var tz = "UTC";
            try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e2) { /* UTC stands */ }
            var t = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" });
            pdNow = t ? t.dayOfPatternYear : null;
          }
          figStage = Core.visualGrowthFor({ whole: whole, seed: S.spark.record.seed, patternDayNow: pdNow }).stage;
        }
        /* And it wears what its record says it wears (the
         * attachment law, Dec 21, 2026), from the same whole. */
        var figDress = null;
        try {
          if (Core && typeof Core.dressFor === "function") {
            figDress = Core.dressFor({ whole: whole, seed: S.spark.record.seed });
          }
        } catch (e3) { /* the plain figure stands */ }
        fig.innerHTML = window.SparkCompanion.renderSVG(S.spark.companion, { stage: figStage, dress: figDress });
      } catch (e) { fig.innerHTML = ""; }
      var who = $("circle-spark-who");
      who.hidden = false;
      who.textContent = S.spark.name;
    } else {
      seat.hidden = true;
      nospark.hidden = false;
    }
  }

  function renderFront() {
    showOnly("circle-front");
    var mine = S.mine || [];
    var box = $("circle-mine-box");
    var list = $("circle-mine-list");
    list.innerHTML = "";
    box.hidden = !mine.length;
    mine.forEach(function (c) {
      var held = S.local.circles[c.id];
      var row = el("p", "circle-note");
      var label = held && held.name ? held.name : "A circle of yours";
      if (!held || !held.secret) {
        row.textContent = label + " — this device doesn't hold its key yet. " +
          "Open it with your circle code, below.";
      } else {
        var b = el("button", "circle-big-btn secondary", "Open " + label);
        b.type = "button";
        b.addEventListener("click", function () { openCircle(c.id); });
        row.appendChild(b);
      }
      list.appendChild(row);
    });
    renderSparkSeat();
    speak(S.spark
      ? "Here we are. Start a circle, open one of yours, or join with a code — I will keep the record."
      : "Start a circle, open one of yours, or join with a code.", offersFor());
  }

  function entryHead(text) { return el("p", "circle-entry-head", text); }
  function whenWords(entry) {
    var d = new Date(entry.at);
    var time = isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    return time;
  }

  function renderToday() {
    var stamp = todayStamp();
    $("circle-today-line").textContent = stamp
      ? "Today is " + stampWords(stamp) + "." : "Today, in Living Time.";
    var pend = $("circle-pending");
    pend.innerHTML = "";
    if (S.pending && (S.pending.counts.freshTalk || S.pending.counts.asksAwaiting || S.pending.counts.dueDays)) {
      var box = el("div", "circle-door-box");
      box.appendChild(el("h2", null, "Standing for you"));
      box.appendChild(el("p", "circle-note", pendingSentence()));
      pend.appendChild(box);
    }
    var pd = stamp ? stamp.pd : null;
    var todayBox = $("circle-today-days");
    var upBox = $("circle-upcoming-days");
    todayBox.innerHTML = ""; upBox.innerHTML = "";
    var todays = S.state.days.filter(function (d) { return pd !== null && d.pd === pd; });
    var upcoming = S.state.days.filter(function (d) { return pd === null || d.pd > pd; })
      .sort(function (a, b) { return a.pd - b.pd; }).slice(0, 6);
    if (!todays.length) {
      todayBox.appendChild(el("p", "circle-empty",
        "Nothing stands on the shared day for today yet. Add the first thing below — feeding, a visit, a job — whatever the day holds."));
    }
    todays.forEach(function (d) { todayBox.appendChild(dayEntry(d, false)); });
    if (!upcoming.length) {
      upBox.appendChild(el("p", "circle-empty", "Nothing coming up yet."));
    }
    upcoming.forEach(function (d) { upBox.appendChild(dayEntry(d, false)); });
    var pdInput = $("circle-day-pd");
    if (pdInput && !pdInput.value && pd !== null) pdInput.value = String(pd);
  }

  function dayEntry(d, withDrop) {
    var wrap = el("div", "circle-entry");
    wrap.appendChild(entryHead("Pattern Day " + d.pd +
      (d.moon ? " · Moon " + d.moon + ", Day " + d.day : "") +
      " · written by " + nameOf(d.by)));
    wrap.appendChild(el("p", "circle-entry-text", d.title));
    if (d.note) wrap.appendChild(el("p", "circle-fine", d.note));
    if (withDrop && (d.by === S.accountId || S.state.keeper === S.accountId)) {
      var b = el("button", "circle-entry-act", "Take this down");
      b.type = "button";
      b.addEventListener("click", async function () {
        await writeEntry("D", { kind: "drop", re: d.id });
      });
      wrap.appendChild(b);
    }
    return wrap;
  }

  function renderTalk() {
    var stream = $("circle-talk-stream");
    stream.innerHTML = "";
    if (!S.state.talk.length) {
      stream.appendChild(el("p", "circle-empty",
        "Nothing has been carried yet. The first words are yours — say something below, and your Spark will carry it exactly as you wrote it."));
    }
    S.state.talk.forEach(function (t) {
      var wrap = el("div", "circle-entry");
      var kindWord = { message: "says", nudge: "nudged", ask: "asks", answer: "answers", announce: "" }[t.kind] || "";
      var head = nameOf(t.by) + (kindWord ? " " + kindWord : "") +
        (t.to ? " · to " + nameOf(t.to) : "") + " · " + whenWords(t);
      wrap.appendChild(entryHead(head));
      if (t.kind === "nudge") {
        wrap.appendChild(el("p", "circle-entry-text",
          t.by === S.accountId ? "You sent a nudge." : nameOf(t.by) + " is thinking of you."));
      } else {
        wrap.appendChild(el("p", "circle-entry-text", t.text));
      }
      if (t.kind === "ask") {
        wrap.appendChild(el("p", "circle-fine",
          t.answered ? "Answered." : "Standing — no answer yet." +
            (t.needBy ? " Needed by " + t.needBy + "." : "")));
        if (!t.answered && t.by !== S.accountId) {
          var ans = el("button", "circle-entry-act", "Answer this");
          ans.type = "button";
          ans.addEventListener("click", function () {
            if (wrap.querySelector("textarea")) return;
            var box = el("div", "circle-door-box");
            var field = el("textarea", null);
            field.rows = 2;
            field.setAttribute("aria-label", "Your answer");
            field.placeholder = "Your answer, in your own words";
            field.style.width = "100%";
            var send = el("button", "circle-big-btn", "Send the answer");
            send.type = "button";
            send.addEventListener("click", function () {
              var text = field.value.trim();
              if (text) writeEntry("T", { kind: "answer", text: text, re: t.id });
            });
            box.appendChild(field);
            box.appendChild(send);
            wrap.appendChild(box);
            field.focus();
          });
          wrap.appendChild(ans);
        }
      }
      stream.appendChild(wrap);
    });
    var row = $("circle-nudge-row");
    row.innerHTML = "";
    var others = S.state.members.filter(function (m) { return m.accountId !== S.accountId; });
    others.forEach(function (m) {
      var b = el("button", "circle-big-btn secondary", "Nudge " + m.name);
      b.type = "button";
      b.style.marginRight = "0.5rem";
      b.style.marginTop = "0.5rem";
      b.addEventListener("click", function () { sendNudge(m.accountId); });
      row.appendChild(b);
    });
    /* Opening Talk is the reading: the watermark grows. */
    var fresh = Circle.pendingFor(S.rec, { me: S.accountId, seen: S.seen, todayPd: null }).freshTalk;
    if (fresh.length) {
      S.seen = Circle.markSeen(S.seen, fresh);
      store(seenKey(S.rec.id), S.seen);
      refreshPending();
    }
  }

  function renderList() {
    var open = $("circle-list-open");
    var done = $("circle-list-done");
    open.innerHTML = ""; done.innerHTML = "";
    if (!S.state.listOpen.length) {
      open.appendChild(el("p", "circle-empty",
        "The list is clear. When something runs low — feed, staples, seed — put it here and whoever heads to town will see it."));
    }
    S.state.listOpen.forEach(function (item) {
      var wrap = el("div", "circle-entry");
      wrap.appendChild(el("p", "circle-entry-text", item.text));
      wrap.appendChild(entryHead("added by " + nameOf(item.by)));
      var b = el("button", "circle-entry-act", "Got it");
      b.type = "button";
      b.addEventListener("click", async function () {
        await writeEntry("L", { kind: "done", re: item.id });
      });
      wrap.appendChild(b);
      open.appendChild(wrap);
    });
    if (!S.state.listDone.length) {
      done.appendChild(el("p", "circle-empty", "Nothing got yet."));
    }
    S.state.listDone.forEach(function (item) {
      var wrap = el("div", "circle-entry circle-done-item");
      wrap.appendChild(el("p", "circle-entry-text", item.text));
      done.appendChild(wrap);
    });
  }

  var PLACE_ORDER = ["A", "G", "J", "H", "F", "Q", "U", "days"];
  var PLACE_LABELS = {
    days: "Days", A: "Animals", G: "Garden", J: "Projects & Improvements",
    H: "People", F: "Money", Q: "Equipment & Inventories", U: "Maintenance",
  };
  var PLACE_EMPTY = {
    days: "No shared days written yet. Plans for the circle stand here, at their Pattern days.",
    A: "No animals written down yet. The first note could be a name and a kind — the rest grows from there.",
    G: "Nothing in the garden yet. Beds, plantings, and harvests stand here.",
    J: "No projects yet. What gets built, mended, or improved stands here, one honest note at a time.",
    H: "Nothing agreed in writing yet. Who does what, and what you've settled between you, stands here.",
    F: "No money written down yet. What anyone puts in stands here, labelled as they wrote it — the circle adds it up and judges nothing.",
    Q: "No equipment written down yet. What the circle holds, and what's running low, stands here.",
    U: "Nothing to maintain on record yet. Fences, pumps, roofs — what needs doing stands here.",
  };

  function renderPlaces() {
    var grid = $("circle-places");
    grid.innerHTML = "";
    PLACE_ORDER.forEach(function (key) {
      var b = el("button", "circle-place-btn", PLACE_LABELS[key]);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", S.view === "place" && S.place === key ? "true" : "false");
      b.addEventListener("click", function () { openPlace(key); });
      grid.appendChild(b);
    });
  }

  function openPlace(key) {
    S.view = "place";
    S.place = key;
    render();
    var panel = $("panel-place");
    if (panel) panel.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function renderPlace() {
    var panel = $("panel-place");
    var key = S.place;
    panel.hidden = S.view !== "place" || !key;
    if (panel.hidden) return;
    $("circle-place-title").textContent = PLACE_LABELS[key];
    var membersBox = $("circle-place-members");
    var entriesBox = $("circle-place-entries");
    membersBox.innerHTML = ""; entriesBox.innerHTML = "";
    $("circle-place-add-box").hidden = key === "days";
    if (key === "days") {
      var days = [...S.state.days].sort(function (a, b) { return a.pd - b.pd; });
      if (!days.length) entriesBox.appendChild(el("p", "circle-empty", PLACE_EMPTY.days));
      days.forEach(function (d) { entriesBox.appendChild(dayEntry(d, true)); });
      return;
    }
    if (key === "H") {
      var list = el("div", "circle-entry");
      list.appendChild(el("p", "circle-entry-subject", "Who is in this circle"));
      S.state.members.forEach(function (m) {
        list.appendChild(el("p", "circle-entry-text",
          m.name + (m.role === "keeper" ? " — keeps the circle" : m.role === "child" ? " — a child of the circle" : "")));
      });
      membersBox.appendChild(list);
    }
    var entries = S.state.places[key] || [];
    if (!entries.length) {
      entriesBox.appendChild(el("p", "circle-empty", PLACE_EMPTY[key]));
    }
    entries.forEach(function (e) {
      var wrap = el("div", "circle-entry");
      wrap.appendChild(el("p", "circle-entry-subject", e.subject));
      wrap.appendChild(el("p", "circle-entry-text", e.text));
      wrap.appendChild(entryHead("written by " + nameOf(e.by) + " · " + whenWords(e)));
      entriesBox.appendChild(wrap);
    });
  }

  function renderBadges() {
    var talkBadge = $("circle-talk-badge");
    var listBadge = $("circle-list-badge");
    var fresh = S.pending ? S.pending.counts.freshTalk : 0;
    talkBadge.hidden = !fresh;
    talkBadge.textContent = fresh ? String(fresh) : "";
    var open = S.state ? S.state.listOpen.length : 0;
    listBadge.hidden = !open;
    listBadge.textContent = open ? String(open) : "";
    var unsent = $("circle-unsent");
    if (S.unsent > 0) {
      unsent.hidden = false;
      unsent.textContent = S.unsent === 1
        ? "One thing is written down here and has not travelled yet — it will go when the door answers."
        : S.unsent + " things are written down here and have not travelled yet — they will go when the door answers.";
    } else {
      unsent.hidden = true;
    }
    document.querySelectorAll(".circle-door-btn").forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-view") === S.view ? "true" : "false");
    });
    ["today", "talk", "list"].forEach(function (v) {
      $("panel-" + v).hidden = S.view !== v;
    });
  }

  function renderCircleHead() {
    $("circle-name").textContent = S.state.name || "Your Circle";
    var names = S.state.members.map(function (m) { return m.name; }).join(", ");
    $("circle-members-line").textContent = names
      ? "With " + names + "." : "";
    var mine = (S.mine || []).filter(function (c) { return S.local.circles[c.id]; });
    var sw = $("circle-switcher");
    var sel = $("circle-switch-select");
    if (mine.length > 1) {
      sw.hidden = false;
      sel.innerHTML = "";
      mine.forEach(function (c) {
        var o = document.createElement("option");
        o.value = c.id;
        o.textContent = (S.local.circles[c.id] && S.local.circles[c.id].name) || "A circle";
        if (c.id === S.rec.id) o.selected = true;
        sel.appendChild(o);
      });
    } else {
      sw.hidden = true;
    }
    var held = S.local.circles[S.rec.id];
    $("circle-own-code").textContent = held && held.code ? held.code : "";
  }

  function render() {
    if (!S.rec || S.viewingFront) { renderFront(); return; }
    S.state = Circle.deriveState(S.rec);
    refreshPending();
    showOnly("circle-view");
    renderSparkSeat();
    renderCircleHead();
    renderToday();
    renderTalk();
    renderList();
    renderPlaces();
    renderPlace();
    renderBadges();
    speak(pendingSentence(), offersFor());
    maybeTell();
  }

  /* The telling (Stage 5): weights from the settings.
   * "light" plays the Spark's tone once per new pending
   * set and lights the figure's seat; "spoken" arms the
   * tap on the Spark to speak the round aloud. Quiet
   * kinds never leave Today. */
  var toneKey = "";
  function maybeTell() {
    if (!S.pending || !S.spark) return;
    var p = S.pending;
    var loud = [];
    if (p.counts.freshTalk && S.settings.talk !== "quiet") loud.push("t" + p.freshTalk.map(function (e) { return e.id; }).join(","));
    if (p.counts.asksAwaiting && S.settings.asks !== "quiet") loud.push("a" + p.asksAwaiting.map(function (e) { return e.id; }).join(","));
    if (p.counts.dueDays && S.settings.due !== "quiet") loud.push("d" + p.dueDays.map(function (e) { return e.id; }).join(","));
    var key = loud.join("|");
    if (key && key !== toneKey) {
      toneKey = key;
      playSparkTone();
    }
  }

  function showView(view) {
    S.view = view;
    if (view !== "place") S.place = null;
    render();
  }

  /* ------------------------- acts ------------------------- */

  async function sendNudge(toAccountId) {
    await writeEntry("T", { kind: "nudge", text: "", to: toAccountId });
    speak("Sent. A nudge carries no words — just your Spark's tone, and that you were thinking of them.");
  }

  async function openCircle(id) {
    var held = S.local.circles[id];
    if (!held || !held.secret) return;
    var rec = loadLocalRecord(id);
    S.carrier = Door.createCarrier({ circleId: id, secret: held.secret });
    S.activeId = id;
    storeText(ACTIVE_KEY, id);
    S.seen = store(seenKey(id)) || [];
    S.rec = rec || Circle.emptyRecord(id);
    S.viewingFront = false;
    S.view = "today";
    S.place = null;
    if (!held.founded) {
      try {
        var made = await S.carrier.create();
        if (made && made.ok) { held.founded = true; saveLocal(); }
      } catch (e) { /* founded when the door answers */ }
    }
    await syncCircle();
    render();
  }

  async function createCircle() {
    var name = $("circle-new-name").value.trim();
    var myname = $("circle-new-myname").value.trim();
    var note = $("circle-create-note");
    if (!name) { note.textContent = "Give the circle a name first."; return; }
    if (!myname) { note.textContent = "Your name in the circle, so the others know your words."; return; }
    var id = Circle.newCircleId(rngHex);
    var secret = Door.newCircleSecret();
    var rec = Circle.foundCircle({
      id: id, name: name, keeperId: S.accountId, keeperName: myname,
      at: nowIso(), rng: rngHex,
    });
    if (!rec) { note.textContent = "That name didn't stand up. Try a shorter one."; return; }
    rec = Circle.withSeal(rec);
    var code = Door.makeInviteCode({
      circleId: id, name: name, secret: secret, byName: myname, expiresAt: 0,
    });
    S.local.circles[id] = { secret: secret, code: code, name: name, founded: false };
    saveLocal();
    storeText(recordKey(id), Circle.compose(rec));
    note.textContent = "Your circle stands. Invite someone with a code from inside it.";
    await openCircle(id);
  }

  function lookAtCode(code) {
    var payload = Door.parseInviteCode(code);
    var note = $("circle-join-note");
    if (!payload) {
      note.textContent = "That code doesn't read as a circle code. Check it was copied whole.";
      return;
    }
    S.pendingCode = { code: code, payload: payload };
    var join = $("circle-join");
    join.hidden = false;
    $("circle-join-entry").hidden = true;
    var offer = $("circle-join-offer");
    offer.hidden = false;
    var held = S.local.circles[payload.circle];
    if (held && held.secret) {
      $("circle-join-words").textContent =
        "This is your circle, “" + (payload.name || "Your Circle") +
        "” — this device can hold it again from this code.";
      $("circle-join-yes").textContent = "Open it on this device";
    } else {
      $("circle-join-words").textContent =
        (payload.by ? payload.by + " invites you to “" : "You are invited to “") +
        (payload.name || "a circle") + "”. Joining lets this device read and " +
        "write in the circle, under your account. Nothing of yours is " +
        "carried in — your Spark and its record stay yours alone.";
      $("circle-join-yes").textContent = "Yes, join";
    }
    note.textContent = "";
  }

  async function acceptCode() {
    if (!S.pendingCode) return;
    var payload = S.pendingCode.payload;
    var held = S.local.circles[payload.circle];
    if (held && held.secret) {
      held.code = S.pendingCode.code;
      saveLocal();
      S.pendingCode = null;
      await openCircle(payload.circle);
      return;
    }
    if (!Account.session()) {
      $("circle-join-note").textContent = "Sign in first — then this tap joins you.";
      showOnly("circle-signin");
      return;
    }
    var myname = $("circle-join-myname").value.trim();
    if (!myname) {
      $("circle-join-note").textContent = "Your name in this circle, so the others know your words.";
      return;
    }
    var joined = await Door.joinByCode(S.pendingCode.code);
    if (!joined.ok) {
      $("circle-join-note").textContent =
        joined.reason === "invite-used" ? "That invite has already been used. Ask for a fresh one."
        : joined.reason === "invite-expired" ? "That invite's time has run out. Ask for a fresh one."
        : "The door didn't answer the join. Try again in a moment.";
      return;
    }
    var code = Door.makeInviteCode({
      circleId: payload.circle, name: payload.name,
      secret: payload.secret, byName: myname, expiresAt: 0,
    });
    S.local.circles[payload.circle] = {
      secret: payload.secret, code: code, name: payload.name, founded: true,
    };
    saveLocal();
    S.pendingCode = null;
    await openCircle(payload.circle);
    /* My own joining, written by my own hand: the
     * membership fact and the announcement in Talk
     * (paper §10.4: every joining is announced). */
    var already = S.state && S.state.members.some(function (m) { return m.accountId === S.accountId; });
    if (!already) {
      await writeEntry("M", {
        member: S.accountId, name: myname, role: "member", state: "in",
      });
      await writeEntry("T", {
        kind: "announce", text: myname + " joined the circle.",
      });
    }
  }

  /* ------------------------- wiring ------------------------ */

  function wire() {
    $("circle-request").addEventListener("click", async function () {
      var email = $("circle-email").value.trim();
      var adult = $("circle-adult").checked;
      var note = $("circle-request-note");
      if (!email) { note.textContent = "Your email first."; return; }
      if (!adult) { note.textContent = "Circles are for grown-ups — tick the box to say that is you."; return; }
      var r = await Account.requestLink(email, true);
      note.textContent = r.data && r.data.ok
        ? (r.data.delivery === "sent"
          ? "Your sign-in link is on its way. Open it, then come back to this page."
          : "Your link was made, but it could not be sent. Try again in a little while.")
        : "That did not go through. Check the email and try again.";
    });
    $("circle-create").addEventListener("click", createCircle);
    $("circle-join-look").addEventListener("click", function () {
      lookAtCode($("circle-join-code").value.trim());
    });
    $("circle-join-yes").addEventListener("click", acceptCode);
    $("circle-join-no").addEventListener("click", function () {
      S.pendingCode = null;
      $("circle-join-offer").hidden = true;
      $("circle-join-entry").hidden = false;
    });
    document.querySelectorAll(".circle-door-btn").forEach(function (b) {
      b.addEventListener("click", function () { showView(b.getAttribute("data-view")); });
    });
    $("circle-switch-select").addEventListener("change", function (e) {
      openCircle(e.target.value);
    });
    $("circle-to-front").addEventListener("click", function () {
      S.viewingFront = true;
      renderFront();
      var join = $("circle-join");
      if (join) join.hidden = false;
    });
    $("circle-day-add").addEventListener("click", async function () {
      var title = $("circle-day-title").value.trim();
      var pd = parseInt($("circle-day-pd").value, 10);
      var noteLine = $("circle-day-note-line");
      if (!title) { noteLine.textContent = "What happens? A few words first."; return; }
      if (!Number.isInteger(pd) || pd < 1 || pd > 366) {
        noteLine.textContent = "The Pattern Day runs 1 to 366."; return;
      }
      var stamp = todayStamp();
      var moon = null, day = null;
      if (stamp && stamp.inside) {
        moon = Math.floor((pd - 1) / 28) + 1;
        day = ((pd - 1) % 28) + 1;
      }
      var fields = { pd: pd, moon: moon, day: day, title: title };
      var noteText = $("circle-day-note").value.trim();
      if (noteText) fields.note = noteText;
      var entry = await writeEntry("D", fields);
      noteLine.textContent = entry ? "Written on the shared day." : "That didn't stand up — try again.";
      if (entry) { $("circle-day-title").value = ""; $("circle-day-note").value = ""; }
    });
    $("circle-talk-send").addEventListener("click", async function () {
      var text = $("circle-talk-text").value.trim();
      var note = $("circle-talk-note");
      if (!text) { note.textContent = "A few words first — or send a nudge, which needs none."; return; }
      var isAsk = $("circle-talk-ask").checked;
      var entry = await writeEntry("T", { kind: isAsk ? "ask" : "message", text: text });
      note.textContent = entry
        ? (S.unsent ? "Written down here. It will travel when the door answers." : "Carried to the circle.")
        : "That didn't stand up — try again.";
      if (entry) { $("circle-talk-text").value = ""; $("circle-talk-ask").checked = false; }
    });
    $("circle-list-add").addEventListener("click", async function () {
      var text = $("circle-list-text").value.trim();
      if (!text) { $("circle-list-note").textContent = "What's needed? A few words first."; return; }
      var entry = await writeEntry("L", { text: text });
      $("circle-list-note").textContent = entry ? "On the list." : "That didn't stand up — try again.";
      if (entry) $("circle-list-text").value = "";
    });
    $("circle-place-add").addEventListener("click", async function () {
      var subject = $("circle-place-subject").value.trim();
      var text = $("circle-place-text").value.trim();
      if (!subject || !text) {
        $("circle-place-note").textContent = "What it's about, and the note itself — both."; return;
      }
      var entry = await writeEntry(S.place, { subject: subject, text: text });
      $("circle-place-note").textContent = entry ? "Written down." : "That didn't stand up — try again.";
      if (entry) { $("circle-place-subject").value = ""; $("circle-place-text").value = ""; }
    });
    $("circle-invite-make").addEventListener("click", async function () {
      var held = S.local.circles[S.rec.id];
      var code = Door.makeInviteCode({
        circleId: S.rec.id, name: S.state.name || "",
        secret: held.secret, byName: myName(),
        expiresAt: Date.now() + INVITE_TTL,
      });
      var out = $("circle-invite-out");
      out.hidden = false;
      $("circle-invite-code").textContent = code;
      var res = await S.carrier.mintInvite(code);
      $("circle-invite-note").textContent = res && res.ok
        ? "The invite stands for a fortnight, and works once."
        : "The door didn't take the invite. Try again in a moment.";
    });
    $("circle-invite-copy").addEventListener("click", function () {
      copyText($("circle-invite-code").textContent, $("circle-invite-note"));
    });
    $("circle-invite-copylink").addEventListener("click", function () {
      var link = window.location.origin + window.location.pathname +
        "#invite=" + encodeURIComponent($("circle-invite-code").textContent);
      copyText(link, $("circle-invite-note"));
    });
    $("circle-own-copy").addEventListener("click", function () {
      copyText($("circle-own-code").textContent, $("circle-leave-note"));
    });
    $("circle-leave").addEventListener("click", async function () {
      if (!window.confirm("Leave this circle? What you already hold of its record stays yours; the door will stop carrying its new words to you.")) return;
      var id = S.rec.id;
      try {
        await fetch(Door.DOOR, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "leave", circleId: id, session: Account.session() }),
        });
      } catch (e) { /* leaving locally stands regardless */ }
      await writeEntrySilentLeave(id);
    });
    $("circle-spark-figure").addEventListener("click", function () {
      var text = pendingSentence();
      speak(text, offersFor());
      var wantsSpoken = S.settings.talk === "spoken" || S.settings.asks === "spoken" || S.settings.due === "spoken";
      if (wantsSpoken) speakAloud((S.spark ? S.spark.name + ". " : "") + text);
      else playSparkTone();
    });
    $("circle-ask-go").addEventListener("click", function () {
      answerAsk($("circle-ask-input").value);
    });
    $("circle-ask-input").addEventListener("keydown", function (e) {
      if (e.key === "Enter") answerAsk(e.target.value);
    });
    ["talk", "asks", "due"].forEach(function (kind) {
      $("circle-set-" + kind).value = S.settings[kind] || "quiet";
      $("circle-set-" + kind).addEventListener("change", function (e) {
        S.settings[kind] = e.target.value;
        store(NOTIFY_KEY, S.settings);
      });
    });
  }

  async function writeEntrySilentLeave(id) {
    /* The leaving fact, written to the record by the
     * leaver's own hand before the door stops carrying —
     * best effort, like the announcement of a joining. */
    try {
      var entry = Circle.makeEntry("M", {
        member: S.accountId, name: myName(), role: "member", state: "left",
      }, S.accountId, nowIso(), rngHex);
      if (entry) {
        var next = Circle.addEntry(S.rec, "M", entry);
        if (next) { S.rec = next; saveLocalRecord(); await S.carrier.pushRecord(S.rec); }
      }
    } catch (e) { /* the local leaving stands */ }
    delete S.local.circles[id];
    saveLocal();
    try { window.localStorage.removeItem(recordKey(id)); } catch (e) { /* rests */ }
    try { window.localStorage.removeItem(seenKey(id)); } catch (e) { /* rests */ }
    if (S.activeId === id) { S.activeId = null; storeText(ACTIVE_KEY, ""); }
    S.rec = null; S.carrier = null;
    boot();
  }

  function copyText(text, noteEl) {
    var done = function () { if (noteEl) noteEl.textContent = "Copied."; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        if (noteEl) noteEl.textContent = "Copy it by hand — it's all there above.";
      });
    } else if (noteEl) {
      noteEl.textContent = "Copy it by hand — it's all there above.";
    }
  }

  /* -------------------------- boot -------------------------- */

  async function boot() {
    showOnly("circle-loading");
    /* A sign-in link followed straight here still lands. */
    var token = new URLSearchParams(window.location.search).get("signin");
    if (token) {
      try { await Account.verify(token); } catch (e) { /* the door will say */ }
      window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    }
    /* An invite link carries its code in the fragment —
     * never sent to any server. */
    var hash = window.location.hash || "";
    if (hash.indexOf("#invite=") === 0) {
      try {
        var code = decodeURIComponent(hash.slice("#invite=".length));
        if (Door.parseInviteCode(code)) S.pendingCode = { code: code, payload: Door.parseInviteCode(code) };
      } catch (e) { /* a broken code is just no code */ }
      window.history.replaceState(null, "", window.location.pathname);
    }
    if (!Account.session()) {
      renderSparkSeat();
      showOnly("circle-signin");
      if (S.pendingCode) {
        var join = $("circle-join");
        join.hidden = false;
        $("circle-join-note").textContent =
          "You have an invite in hand. Sign in, and it will be waiting for you here.";
        try { window.sessionStorage.setItem("sof.circle.pendingCode", S.pendingCode.code); } catch (e) { /* rests */ }
      }
      speak("Sign in first, and your circle will be here. A circle is held by your account — that's how the door knows whose it is.", []);
      return;
    }
    var saved = null;
    try { saved = window.sessionStorage.getItem("sof.circle.pendingCode"); } catch (e) { /* rests */ }
    if (!S.pendingCode && saved && Door.parseInviteCode(saved)) {
      S.pendingCode = { code: saved, payload: Door.parseInviteCode(saved) };
      try { window.sessionStorage.removeItem("sof.circle.pendingCode"); } catch (e) { /* rests */ }
    }
    var mineRes = await Door.myCircles();
    if (!mineRes || !mineRes.ok) {
      /* The door says this session doesn't stand. */
      renderSparkSeat();
      showOnly("circle-signin");
      $("circle-request-note").textContent = "That sign-in has ended. Ask for a fresh link.";
      return;
    }
    S.accountId = Account.accountId();
    S.mine = mineRes.circles || [];
    /* Names for circles this device holds come from
     * their local records. */
    S.mine.forEach(function (c) {
      var held = S.local.circles[c.id];
      if (held && !held.name) {
        var rec = loadLocalRecord(c.id);
        if (rec) held.name = Circle.deriveState(rec).name;
      }
    });
    if (S.pendingCode) {
      renderSparkSeat();
      showOnly("circle-front");
      lookAtCode(S.pendingCode.code);
      return;
    }
    var active = S.activeId && S.local.circles[S.activeId] &&
      S.mine.some(function (c) { return c.id === S.activeId; });
    if (active) {
      await openCircle(S.activeId);
      return;
    }
    var firstHeld = S.mine.find(function (c) { return S.local.circles[c.id]; });
    if (firstHeld) {
      await openCircle(firstHeld.id);
      return;
    }
    renderFront();
    var joinSection = $("circle-join");
    if (joinSection) joinSection.hidden = false;
  }

  document.addEventListener("DOMContentLoaded", function () {
    wire();
    boot();
  });
})();
