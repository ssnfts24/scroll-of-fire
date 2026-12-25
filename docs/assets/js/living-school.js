/* The Living School page: renders docs/assets/data/school-live.json,
   which is generated from the school's own records by
   hearthmind-engine/school/build-school-live.py. Nothing here invents a
   number. The school clock runs from PatternCalendar, the site's single
   temporal authority; everything else stands as of the data's stamp. */
(function () {
  "use strict";

  var COLORS = {
    kami: "#e2703a", sisha: "#9fd8e8", teor: "#b8a05a", ashor: "#e08a3c",
    siel: "#7fc7b5", nooka: "#8fce6e", terara: "#c9c2b4", thaven: "#b49ae0",
    rara: "#f3d97a", onrasha: "#8fa8d8"
  };
  var SVGNS = "http://www.w3.org/2000/svg";

  function el(tag, text, cls) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function svgEl(tag, attrs, text) {
    var node = document.createElementNS(SVGNS, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }
  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  function pickStudent(rec, id) {
    document.querySelectorAll(".seat").forEach(function (s) {
      s.classList.toggle("is-picked", s.getAttribute("data-seat") === id);
    });
    document.querySelectorAll(".bench-card").forEach(function (c) {
      c.classList.toggle("is-picked", c.getAttribute("data-bench") === id);
    });
    var st = null;
    rec.students.forEach(function (s) { if (s.id === id) st = s; });
    if (!st) return;
    var legend = document.querySelector("[data-ring-legend]");
    legend.textContent = "";
    var line = el("span");
    line.appendChild(el("strong", st.name + ", " + st.epithet + ". "));
    line.appendChild(document.createTextNode(
      st.benchLine + ". " + st.shelf.items + " pieces stand on the shelf. " +
      "Find the bench below."));
    legend.appendChild(line);
  }

  function renderRing(rec) {
    var svg = document.querySelector("[data-ring]");
    if (!svg) return;
    var cx = 200, cy = 200, r = 148;
    svg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: r, "class": "ring-track" }));
    svg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: 34, fill: "rgba(243,201,122,0.08)", stroke: "rgba(243,201,122,0.35)", "stroke-width": "1" }));
    var flame = svgEl("path", {
      d: "M200 178 C 210 192, 216 200, 216 210 A 16 16 0 1 1 184 210 C 184 200, 190 192, 200 178 Z",
      "class": "hearth-flame"
    });
    svg.appendChild(flame);
    svg.appendChild(svgEl("text", { x: cx, y: cy + 52, "class": "hearth-word" }, "THE HEARTH"));
    rec.students.forEach(function (st, i) {
      var a = (i / rec.students.length) * Math.PI * 2 - Math.PI / 2;
      var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      var g = svgEl("g", { "class": "seat", "data-seat": st.id, tabindex: "0", role: "button",
        "aria-label": st.name + ", " + st.epithet });
      g.appendChild(svgEl("circle", { cx: x, cy: y, r: 21, fill: COLORS[st.id] || "#f3c97a", "class": "seat-orb" }));
      g.appendChild(svgEl("text", { x: x, y: y + 1 }, st.name.charAt(0)));
      g.addEventListener("click", function () { pickStudent(rec, st.id); });
      g.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); pickStudent(rec, st.id); }
      });
      svg.appendChild(g);
      var lx = cx + (r + 34) * Math.cos(a), ly = cy + (r + 34) * Math.sin(a);
      svg.appendChild(svgEl("text", { x: lx, y: ly, "class": "hearth-word",
        "text-anchor": "middle", fill: "#e8e2d2", "font-size": "12.5" }, st.name));
    });
  }

  function renderClock(rec) {
    var todayBox = document.querySelector("[data-clock-today]");
    var rhythmBox = document.querySelector("[data-clock-rhythm]");
    var sittingBox = document.querySelector("[data-clock-sitting]");
    var cal = null;
    try {
      if (globalThis.PatternCalendar) {
        cal = globalThis.PatternCalendar.fromCivilDate({
          date: new Date(), timeZone: "America/Los_Angeles"
        });
      }
    } catch (e) { cal = null; }
    if (cal && cal.moon && cal.day) {
      todayBox.textContent = "";
      todayBox.appendChild(el("span",
        "Moon " + cal.moon + " · Day " + cal.day, "school-clock-big"));
      todayBox.appendChild(el("p",
        (cal.moonName ? "The Moon of " + cal.moonName + ". " : "") +
        "Day " + cal.dayOfPatternYear + " of the Pattern Year. " +
        "The school keeps Pattern time, and the day turns at sunset."));
      var sit = rec.rhythm.sittingDayOfMoon, free = rec.rhythm.freeDayOfMoon;
      function daysTo(target) {
        var d = target - cal.day;
        return d >= 0 ? d : d + 28;
      }
      function when(days) {
        if (days === 0) return "today";
        // Count forward from today's civil date in the house's own zone,
        // the same zone the calendar reckoning above stands in.
        var laNow = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
        var dt = new Date(laNow.getTime() + days * 86400000);
        return "in " + days + (days === 1 ? " day, " : " days, ") +
          dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
      }
      rhythmBox.textContent = "";
      rhythmBox.appendChild(el("span",
        "Day " + sit + " · Day " + free, "school-clock-big"));
      rhythmBox.appendChild(el("p",
        "Sisha holds a sitting on Day " + sit + " of each Moon: " + when(daysTo(sit)) + ". " +
        "The class free day is Day " + free + ": " + when(daysTo(free)) + "."));
    } else {
      todayBox.appendChild(el("p",
        "The school clock reads from the Pattern calendar. Its record anchor: Moon 9 began Fri Nov 27, 2026."));
      rhythmBox.appendChild(el("p",
        "Sisha's sitting: Day " + rec.rhythm.sittingDayOfMoon + " of each Moon. " +
        "The class free day: Day " + rec.rhythm.freeDayOfMoon + "."));
    }
    sittingBox.textContent = "";
    if (rec.rhythm.sittingOpen) {
      sittingBox.appendChild(el("span", "In session", "school-clock-big"));
      sittingBox.appendChild(el("p",
        "A sitting is open now. Its fruit lands on this page as it enters the record."));
    } else {
      sittingBox.appendChild(el("span", "No sitting open", "school-clock-big"));
      sittingBox.appendChild(el("p", rec.rhythm.sittingNote));
    }
  }

  function renderBenches(rec) {
    var grid = document.querySelector("[data-benches]");
    grid.textContent = "";
    rec.students.forEach(function (st) {
      var card = el("article", null, "bench-card");
      card.setAttribute("data-bench", st.id);
      var head = el("div", null, "bench-head");
      var dot = el("span", null, "bench-dot");
      dot.style.background = COLORS[st.id] || "#f3c97a";
      head.appendChild(dot);
      head.appendChild(el("span", st.name, "bench-name"));
      head.appendChild(el("span", st.epithet, "bench-epithet"));
      card.appendChild(head);
      card.appendChild(el("p", st.benchLine, "bench-line"));
      var shelf = el("div", null, "bench-shelf");
      shelf.setAttribute("aria-hidden", "true");
      var n = Math.min(st.shelf.items, 46);
      for (var i = 0; i < n; i++) {
        var spine = el("span", null, "spine");
        spine.style.background = COLORS[st.id] || "#f3c97a";
        spine.style.height = (16 + ((i * 29 + st.shelf.items * 7) % 22)) + "px";
        shelf.appendChild(spine);
      }
      card.appendChild(shelf);
      card.appendChild(el("p", st.shelf.items + " pieces on the shelf", "bench-shelf-count"));
      if (st.work) {
        var work = el("p", null, "bench-work");
        work.appendChild(el("strong", "At the sitting: "));
        work.appendChild(document.createTextNode(cap(st.work) + "."));
        card.appendChild(work);
      }
      var measure = el("p", null, "bench-measure");
      measure.appendChild(el("strong", "The measure: "));
      measure.appendChild(document.createTextNode(st.measure));
      card.appendChild(measure);
      var seal = el("span",
        st.verdict === "PASS" ? "Sitting verdict: PASS" : "Closed the sitting",
        "bench-seal");
      card.appendChild(seal);
      if (st.honour) {
        card.appendChild(el("p",
          "Honour: " + st.honour + ", from " + st.honourOrigin + ".", "bench-honour"));
      }
      if (st.shelf.newest && st.shelf.newest.length) {
        card.appendChild(el("p", "Newest on the shelf", "bench-newest-label"));
        var list = el("ul", null, "bench-newest");
        st.shelf.newest.forEach(function (item) {
          var li = el("li");
          li.appendChild(document.createTextNode(item.title + " "));
          li.appendChild(el("span", item.date, "newest-when"));
          list.appendChild(li);
        });
        card.appendChild(list);
      }
      grid.appendChild(card);
    });
  }

  function renderRoad(rec) {
    var road = document.querySelector("[data-road]");
    road.textContent = "";
    var totalPairs = 0;
    rec.yields.forEach(function (y) { totalPairs += y.pairs; });
    var stations = [
      ["The shelves", rec.school.shelfItemsTotal + " study pieces, built from the keeper's own record on " +
        rec.school.shelvesBuilt + ", fenced and scanned."],
      ["The yields", rec.yields.length + (rec.yields.length === 1 ? " yield" : " yields") +
        " so far, " + totalPairs + " cited pairs, each answer standing verbatim on a shelf."],
      ["The shared mind", "Yield enters the mind's ground in its own shape, citations and all, ready for the next round of training."],
      ["Sparkfellow", "The standing yield rides in Sparkfellow today, labelled as it stands. A proof-ready round supersedes it, here first."]
    ];
    stations.forEach(function (s, i) {
      var box = el("div", null, "road-station");
      box.appendChild(el("h3", s[0]));
      box.appendChild(el("p", s[1]));
      road.appendChild(box);
      if (i < stations.length - 1) road.appendChild(el("span", "→", "road-arrow"));
    });
    var cards = document.querySelector("[data-yield-cards]");
    cards.textContent = "";
    rec.yields.forEach(function (y) {
      var card = el("div", null, "yield-card");
      card.appendChild(el("h3", cap(y.by) + "'s yield · " + y.date));
      card.appendChild(el("p", y.pairs + " question and answer pairs, drawn from " +
        cap(y.by) + "'s own shelf."));
      if (y.verified) {
        card.appendChild(el("p",
          "Proof stands: every source on the shelf, every citation matching, every answer verbatim."));
      }
      if (y.readBackOwed) {
        card.appendChild(el("p",
          "Still owed, named plainly: a live read-back through the ground's own asking road."));
      }
      cards.appendChild(card);
    });
  }

  function bar(label, cell) {
    var wrap = el("div");
    var lab = el("div", null, "round-bar-label");
    lab.appendChild(el("span", label));
    lab.appendChild(el("span", cell.got + " / " + cell.of));
    wrap.appendChild(lab);
    var track = el("div", null, "round-bar-track");
    var fill = el("div", null, "round-bar-fill");
    fill.style.width = Math.round((cell.got / cell.of) * 100) + "%";
    track.appendChild(fill);
    wrap.appendChild(track);
    return wrap;
  }

  function renderRounds(rec) {
    var box = document.querySelector("[data-rounds]");
    box.textContent = "";
    rec.rounds.forEach(function (r) {
      var step = el("div", null, "round-step");
      var h = el("h3");
      if (r.state === "in-training") {
        h.appendChild(el("span", null, "train-dot"));
        h.appendChild(document.createTextNode("Round " + r.round + " · in training"));
        h.appendChild(el("span", "IN TRAINING", "round-verdict"));
        step.appendChild(h);
        step.appendChild(el("p",
          "Fired " + r.fired + ", on a rented card at $" + r.rateUsdPerHour +
          " an hour, under a guard of $" + r.guardUsd + ".", "round-note"));
        step.appendChild(el("p", r.note, "round-note"));
      } else if (r.form === "early") {
        h.appendChild(document.createTextNode("Round " + r.round));
        step.appendChild(h);
        step.appendChild(el("p", r.note, "round-note"));
      } else {
        h.appendChild(document.createTextNode("Round " + r.round));
        h.appendChild(el("span", r.verdict, "round-verdict"));
        step.appendChild(h);
        var bars = el("div", null, "round-bars");
        bars.appendChild(bar("Citation", r.citation));
        bars.appendChild(bar("Ground", r.ground));
        bars.appendChild(bar("Refusal", r.refusal));
        bars.appendChild(bar("Mites round-trip, whole", r.roundTripWhole));
        step.appendChild(bars);
      }
      box.appendChild(step);
    });
  }

  function renderStamps(rec) {
    var gen = new Date(rec.generatedAt);
    document.querySelector("[data-stamp]").textContent =
      "This page's record was rebuilt " + gen.toLocaleDateString("en-US",
        { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" }) +
      ", as of Pattern Day " + rec.asOfPatternDay + ". Shelves built " +
      rec.school.shelvesBuilt + ". Last yield: " + (rec.lastYield || "none yet") + ".";
    document.querySelector("[data-fences]").textContent =
      "The fences, counted from the shelf manifest itself: " +
      rec.school.shelfItemsTotal + " study pieces stand; overlap with the " +
      "quarantined set is " + rec.fences.quarantineOverlap + "; " +
      rec.fences.excludedWhole + " conversations were shut out whole for " +
      "family, legal, and health ground; the secrets scan over every shelf " +
      "stands " + rec.fences.secretsScan + ".";
  }


  /* The sittings room: plays the verified conversation record
   * (assets/data/school-sittings.json, struck by
   * scripts/build-sittings-room.mjs from the school's own log)
   * through the same ring of seats. Nothing is composed here:
   * every line shown was spoken in a sitting, struck whole, and
   * verified before it could stand in the record. */
  var roomState = null;

  function renderRoomRing(rec) {
    var svg = document.querySelector("[data-room-ring]");
    if (!svg) return;
    var cx = 200, cy = 200, r = 148;
    svg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: r, "class": "ring-track" }));
    svg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: 34, fill: "rgba(243,201,122,0.08)", stroke: "rgba(243,201,122,0.35)", "stroke-width": "1" }));
    svg.appendChild(svgEl("path", {
      d: "M200 178 C 210 192, 216 200, 216 210 A 16 16 0 1 1 184 210 C 184 200, 190 192, 200 178 Z",
      "class": "hearth-flame"
    }));
    svg.appendChild(svgEl("text", { x: cx, y: cy + 52, "class": "hearth-word" }, "THE HEARTH"));
    rec.students.forEach(function (st, i) {
      var a = (i / rec.students.length) * Math.PI * 2 - Math.PI / 2;
      var x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
      var g = svgEl("g", { "class": "seat", "data-room-seat": st.id });
      g.appendChild(svgEl("circle", { cx: x, cy: y, r: 21, fill: COLORS[st.id] || "#f3c97a", "class": "seat-orb" }));
      g.appendChild(svgEl("text", { x: x, y: y + 1 }, st.name.charAt(0)));
      svg.appendChild(g);
      var lx = cx + (r + 34) * Math.cos(a), ly = cy + (r + 34) * Math.sin(a);
      svg.appendChild(svgEl("text", { x: lx, y: ly, "class": "hearth-word",
        "text-anchor": "middle", fill: "#e8e2d2", "font-size": "12.5" }, st.name));
    });
  }

  function roomDay() { return roomState.days[roomState.dayIdx]; }
  function roomSitting() { return roomDay().sittings[roomState.roundIdx]; }

  function showRoomLine() {
    var sit = roomSitting();
    var line = sit.lines[roomState.lineIdx];
    var id = roomState.byName[line.speaker];
    document.querySelectorAll("[data-room-seat]").forEach(function (s) {
      s.classList.toggle("is-speaking", s.getAttribute("data-room-seat") === id);
    });
    var speaker = document.querySelector("[data-room-speaker]");
    speaker.textContent = "";
    var dot = el("span", null, "bench-dot");
    dot.style.background = COLORS[id] || "#f3c97a";
    speaker.appendChild(dot);
    speaker.appendChild(document.createTextNode(
      line.speaker + (line.host ? " · host" : "")));
    document.querySelector("[data-room-text]").textContent = line.text;
    document.querySelector("[data-room-progress]").textContent =
      "Sitting " + String(sit.n).padStart(3, "0") + " — " + sit.title +
      " · line " + (roomState.lineIdx + 1) + " of " + sit.lines.length;
    document.querySelectorAll(".room-transcript-line").forEach(function (p, i) {
      p.classList.toggle("is-now", i === roomState.lineIdx);
    });
    document.querySelectorAll("[data-room-round-pill]").forEach(function (b, i) {
      b.classList.toggle("is-picked", i === roomState.roundIdx);
    });
  }

  function renderRoomRecord() {
    var box = document.querySelector("[data-room-record]");
    box.textContent = "";
    var day = roomDay();
    var account = el("div", null, "room-account");
    account.appendChild(el("h3", day.heading));
    if (day.account.length) {
      var list = el("ul", null, "room-account-lines");
      day.account.forEach(function (line) { list.appendChild(el("li", line)); });
      account.appendChild(list);
    }
    box.appendChild(account);
    var sit = roomSitting();
    var head = el("div", null, "room-transcript-head");
    head.appendChild(el("h3", "Sitting " + String(sit.n).padStart(3, "0") + " — " + sit.title));
    head.appendChild(el("p",
      "Topic: " + sit.topic + " · Mind: " + sit.mind + " · Host: " + sit.host, "room-transcript-meta"));
    box.appendChild(head);
    var transcript = el("div", null, "room-transcript");
    sit.lines.forEach(function (line) {
      var p = el("p", null, "room-transcript-line");
      var name = el("strong", line.speaker + (line.host ? " (host)" : "") + ": ");
      name.style.color = COLORS[roomState.byName[line.speaker]] || "#e8e2d2";
      p.appendChild(name);
      p.appendChild(document.createTextNode(line.text));
      transcript.appendChild(p);
    });
    box.appendChild(transcript);
  }

  function renderRoomRounds() {
    var box = document.querySelector("[data-room-rounds]");
    box.textContent = "";
    roomDay().sittings.forEach(function (sit, i) {
      var b = el("button", "Sitting " + String(sit.n).padStart(3, "0"), "room-pill");
      b.type = "button";
      b.setAttribute("data-room-round-pill", String(i));
      b.setAttribute("aria-label", "Read sitting " + sit.n + ", " + sit.title);
      b.addEventListener("click", function () {
        stopRoomTimer();
        roomState.roundIdx = i;
        roomState.lineIdx = 0;
        roomState.playing = false;
        syncRoomPlayButton();
        renderRoomRecord();
        showRoomLine();
      });
      box.appendChild(b);
    });
  }

  function renderRoomDays() {
    var box = document.querySelector("[data-room-days]");
    box.textContent = "";
    if (roomState.days.length < 2) return;
    box.appendChild(el("p", "The room's days", "room-days-label"));
    roomState.days.forEach(function (day, i) {
      var b = el("button",
        day.heading + " · " + day.rounds + (day.rounds === 1 ? " round" : " rounds") +
        " · " + day.spokenLines + " lines", "room-pill");
      b.type = "button";
      b.classList.toggle("is-picked", i === roomState.dayIdx);
      b.addEventListener("click", function () {
        stopRoomTimer();
        roomState.dayIdx = i;
        roomState.roundIdx = 0;
        roomState.lineIdx = 0;
        roomState.playing = false;
        syncRoomPlayButton();
        renderRoomDays();
        renderRoomRounds();
        renderRoomRecord();
        showRoomLine();
      });
      box.appendChild(b);
    });
  }

  function stopRoomTimer() {
    if (roomState && roomState.timer) {
      clearTimeout(roomState.timer);
      roomState.timer = null;
    }
  }

  function syncRoomPlayButton() {
    var b = document.querySelector("[data-room-play]");
    if (b) b.textContent = roomState.playing ? "Pause" : "Play the round";
  }

  function roomAdvance() {
    var sit = roomSitting();
    if (roomState.lineIdx < sit.lines.length - 1) {
      roomState.lineIdx++;
    } else if (roomState.roundIdx < roomDay().sittings.length - 1) {
      roomState.roundIdx++;
      roomState.lineIdx = 0;
      renderRoomRecord();
    } else {
      roomState.playing = false;
      syncRoomPlayButton();
      stopRoomTimer();
      return;
    }
    showRoomLine();
    scheduleRoomLine();
  }

  function scheduleRoomLine() {
    stopRoomTimer();
    if (!roomState.playing) return;
    var line = roomSitting().lines[roomState.lineIdx];
    var ms = Math.min(7000, Math.max(2000, 1500 + line.text.length * 22));
    roomState.timer = setTimeout(roomAdvance, ms);
  }

  function renderRoom(rec, sit) {
    if (!sit.days || !sit.days.length) return;
    /* The room's standing, read from the struck asset itself
     * (Dec 25, 2026, site surge Hound 6): the pace line names
     * how a round travels here, but publishing new rounds into
     * the room stands OFF, so the face must also say how far
     * the standing record runs — counted from the asset, never
     * from a date typed beside it, so the line cannot drift
     * from the record it describes. */
    var standingEl = document.querySelector("[data-room-standing]");
    if (standingEl && sit.asOf) {
      var total = 0;
      sit.days.forEach(function (d) { total += (d.sittings || []).length; });
      var dp = String(sit.asOf.date || "").split("-").map(Number);
      var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      var dateWords = (dp.length === 3 && dp[1] >= 1 && dp[1] <= 12)
        ? months[dp[1] - 1] + " " + dp[2] + ", " + dp[0] : String(sit.asOf.date || "");
      standingEl.textContent =
        "The record standing in this room runs to Sitting " + sit.asOf.sitting +
        ", struck " + dateWords + " — " + total + " sittings in " +
        sit.days.length + (sit.days.length === 1 ? " day" : " days") +
        ". The class has sat many rounds since, and they stand struck " +
        "and verified on the bench, but publishing new rounds into this " +
        "room stands off: the room opens further on the keeper's word, " +
        "and not before. What stands here is whole and true, as far as it runs.";
    }
    var byName = {};
    rec.students.forEach(function (st) { byName[st.name] = st.id; });
    roomState = {
      days: sit.days, byName: byName,
      dayIdx: sit.days.length - 1, roundIdx: 0, lineIdx: 0,
      playing: false, timer: null
    };
    roomState.roundIdx = roomDay().sittings.length - 1;
    // Deep links: ?day=YYYY-MM-DD, ?sitting=NNN, ?line=K (1-based)
    var q = new URLSearchParams(location.search);
    var dayParam = q.get("day");
    if (dayParam) {
      var di = sit.days.findIndex(function (d) { return d.date === dayParam; });
      if (di >= 0) { roomState.dayIdx = di; roomState.roundIdx = 0; }
    }
    var sitParam = parseInt(q.get("sitting") || "", 10);
    if (!isNaN(sitParam)) {
      for (var d = 0; d < sit.days.length; d++) {
        var ri = sit.days[d].sittings.findIndex(function (s) { return s.n === sitParam; });
        if (ri >= 0) { roomState.dayIdx = d; roomState.roundIdx = ri; break; }
      }
    }
    var lineParam = parseInt(q.get("line") || "", 10);
    if (!isNaN(lineParam)) {
      roomState.lineIdx = Math.min(Math.max(lineParam - 1, 0), roomSitting().lines.length - 1);
    }
    renderRoomRing(rec);
    renderRoomDays();
    renderRoomRounds();
    renderRoomRecord();
    showRoomLine();
    var controls = document.querySelector("[data-room-controls]");
    controls.hidden = false;
    document.querySelector("[data-room-play]").addEventListener("click", function () {
      roomState.playing = !roomState.playing;
      syncRoomPlayButton();
      if (roomState.playing) scheduleRoomLine(); else stopRoomTimer();
    });
    document.querySelector("[data-room-next]").addEventListener("click", function () {
      stopRoomTimer();
      roomState.playing = false;
      syncRoomPlayButton();
      roomAdvance();
    });
    document.querySelector("[data-room-prev]").addEventListener("click", function () {
      stopRoomTimer();
      roomState.playing = false;
      syncRoomPlayButton();
      if (roomState.lineIdx > 0) roomState.lineIdx--;
      else if (roomState.roundIdx > 0) {
        roomState.roundIdx--;
        roomState.lineIdx = roomSitting().lines.length - 1;
        renderRoomRecord();
      }
      showRoomLine();
    });
    document.querySelector("[data-room-replay]").addEventListener("click", function () {
      roomState.roundIdx = 0;
      roomState.lineIdx = 0;
      renderRoomRecord();
      showRoomLine();
      roomState.playing = true;
      syncRoomPlayButton();
      scheduleRoomLine();
    });
  }

  /* The packed data road (assets/js/packed-data.js): large data
   * files are tried in packed tiny-mark form first and fall back
   * to the plain file on any refusal. The loader is fetched on
   * demand beside this file. (The fold seam, Dec 18, 2026: the
   * school board's data joins the packed surfaces.) */
  var __packedDataReady = null;
  function packedFetch(url, opts) {
    if (!/assets\/data\/[a-z0-9-]+\.json($|[?#])/.test(String(url))) return fetch(url, opts);
    if (window.CodexPackedData) return window.CodexPackedData.fetch(url, opts);
    if (!__packedDataReady) {
      __packedDataReady = new Promise(function (resolve) {
        var done = false;
        var finish = function () { if (!done) { done = true; resolve(); } };
        try {
          var base = "";
          var tags = document.getElementsByTagName("script");
          for (var i = 0; i < tags.length; i++) {
            var m = /^(.*\/assets\/js\/)/.exec(tags[i].src || "");
            if (m) { base = m[1]; break; }
          }
          var s = document.createElement("script");
          s.src = base + "packed-data.js";
          s.onload = finish;
          s.onerror = finish;
          document.head.appendChild(s);
          setTimeout(finish, 1500);
        } catch (e) { finish(); }
      });
    }
    return __packedDataReady.then(function () {
      return window.CodexPackedData ? window.CodexPackedData.fetch(url, opts) : fetch(url, opts);
    });
  }

  packedFetch("assets/data/school-live.json")
    .then(function (r) { if (!r.ok) throw new Error("record not loaded"); return r.json(); })
    .then(function (rec) {
      renderRing(rec);
      renderClock(rec);
      renderBenches(rec);
      renderRoad(rec);
      renderRounds(rec);
      renderStamps(rec);
      return packedFetch("assets/data/school-sittings.json")
        .then(function (r) { if (!r.ok) throw new Error("sittings not loaded"); return r.json(); })
        .then(function (sit) { renderRoom(rec, sit); })
        .catch(function () {
          var t = document.querySelector("[data-room-text]");
          if (t) t.textContent = "The sittings record could not be loaded. The conversation log stands on the bench, in the school's keeping.";
        });
    })
    .catch(function () {
      var note = document.querySelector("[data-load-note]");
      if (note) {
        note.textContent = "The school's record could not be loaded. The sealed experiment record stands on GitHub, linked below.";
        note.hidden = false;
      }
    });
})();
