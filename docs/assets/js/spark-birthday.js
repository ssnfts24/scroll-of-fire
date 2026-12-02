"use strict";

/*
 * The Birthday Spark — the page's glue.
 *
 * Two shapes live here. The maker: the Birthday Spark (the door's
 * greeter, grown from one fixed seed in this page's memory only)
 * asks how a party will travel, the kid's name, and their age, then
 * grows a party from a fresh party seed and stands it on the page.
 * The party: built whole from the code in the address, by the pure
 * core — the same code always builds the same party.
 *
 * Nothing here reads or writes any storage, and nothing here reads
 * a Spark record. The host is grown from a seed in memory, the
 * party from its code, and when the page closes both are gone —
 * the link is the party, and nothing else exists.
 */
(function () {
  var Core = window.SparkCompanion;
  var Bday = window.SparkBirthday;
  if (!Core || !Bday) return;

  var $ = function (id) { return document.getElementById(id); };
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- sound: the host's own family, off until touched ---------- */

  var audio = null;
  var soundOn = false;
  var songRoot = 440;
  var songFamily = "bell";
  var FAMILY_TYPE = { bell: "sine", hum: "sine", pluck: "triangle", blip: "sine" };

  function ac() {
    if (!audio) {
      try {
        audio = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        audio = null;
      }
    }
    if (audio && audio.state === "suspended") audio.resume();
    return audio;
  }

  function tone(freq, dur, vol, delay, type) {
    if (!soundOn) return;
    var ctx = ac();
    if (!ctx) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || FAMILY_TYPE[songFamily] || "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    if (songFamily === "bell") {
      var ring = ctx.createOscillator();
      var ringGain = ctx.createGain();
      ring.type = "sine";
      ring.frequency.value = freq * 2.76;
      ringGain.gain.setValueAtTime(0.0001, t0);
      ringGain.gain.exponentialRampToValueAtTime((vol || 0.16) * 0.35, t0 + 0.015);
      ringGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.6);
      ring.connect(ringGain);
      ringGain.connect(ctx.destination);
      ring.start(t0);
      ring.stop(t0 + dur + 0.05);
    }
  }

  function popSound() {
    if (!soundOn) return;
    var ctx = ac();
    if (!ctx) return;
    var t0 = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(320, t0);
    osc.frequency.exponentialRampToValueAtTime(90, t0 + 0.12);
    gain.gain.setValueAtTime(0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.15);
  }

  /* Happy Birthday, in semitone steps from the host's root. */
  var MELODY = [
    [7, 0.75], [7, 0.25], [9, 1], [7, 1], [12, 1], [11, 2],
    [7, 0.75], [7, 0.25], [9, 1], [7, 1], [14, 1], [12, 2],
    [7, 0.75], [7, 0.25], [19, 1], [16, 1], [12, 1], [11, 1], [9, 2],
    [17, 0.75], [17, 0.25], [16, 1], [12, 1], [14, 1], [12, 2]
  ];

  function playMelody(spec) {
    if (!soundOn) return;
    var beat = 0.42 / spec.song.tempo;
    var at = 0.15;
    MELODY.forEach(function (step) {
      var freq = spec.song.rootHz * Math.pow(2, step[0] / 12);
      tone(freq, Math.max(0.3, step[1] * beat * 0.95), 0.15, at);
      at += step[1] * beat;
    });
  }

  /* ---------- shared party state ---------- */

  var party = null;
  var spec = null;
  var partyCode = "";
  var candles = [];
  var candlesOut = 0;
  var partyDone = false;

  function say(line) {
    var speech = $("partySpeech");
    if (speech) speech.textContent = line;
  }

  function partyUrl(code) {
    return location.origin + location.pathname + "?p=" + code;
  }

  /* ---------- the host's roaming ---------- */

  var roamTimer = null;
  var roamSpot = 0;
  var ROAM_SPOTS = [[3, 5], [74, 3], [5, 46], [78, 42], [40, 1]];

  function placeHost() {
    var host = $("partyHost");
    var stage = $("partyStage");
    if (!host || !stage) return;
    var spot = ROAM_SPOTS[roamSpot % ROAM_SPOTS.length];
    var maxX = Math.max(0, stage.clientWidth - host.offsetWidth - 8);
    var maxY = Math.max(0, stage.clientHeight * 0.52);
    var x = (spot[0] / 100) * maxX;
    var y = (spot[1] / 100) * Math.max(60, maxY);
    host.style.transform = "translate(" + x.toFixed(0) + "px," + y.toFixed(0) + "px)";
  }

  function startRoam() {
    placeHost();
    if (reduced || roamTimer) return;
    roamTimer = window.setInterval(function () {
      roamSpot += 1;
      placeHost();
    }, 4600);
  }

  /* ---------- the cake and its candles ---------- */

  var NS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function buildCake() {
    var svg = $("cakeSvg");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    candles = [];
    candlesOut = 0;
    partyDone = false;

    svgEl("ellipse", { cx: 180, cy: 208, rx: 130, ry: 14, fill: "#2a2118", stroke: "#c9a24b", "stroke-width": 1 }, svg);
    svgEl("rect", { x: 62, y: 168, width: 236, height: 34, rx: 8, fill: spec.palette[1] }, svg);
    svgEl("rect", { x: 88, y: 140, width: 184, height: 30, rx: 8, fill: spec.palette[2] }, svg);
    svgEl("rect", { x: 88, y: 140, width: 184, height: 9, rx: 4, fill: "#e8e2d0", opacity: 0.85 }, svg);
    svgEl("rect", { x: 62, y: 168, width: 236, height: 9, rx: 4, fill: "#e8e2d0", opacity: 0.7 }, svg);

    var perRow = 6;
    var rows = Math.ceil(party.age / perRow);
    var idx = 0;
    for (var r = 0; r < rows; r++) {
      var inRow = Math.min(perRow, party.age - r * perRow);
      var baseY = 140 - (rows - 1 - r) * 30;
      for (var c = 0; c < inRow; c++) {
        idx += 1;
        buildCandle(svg, idx, 180 + (c - (inRow - 1) / 2) * 34, baseY, spec.candleColours[idx - 1]);
      }
    }
    updateCounter();
  }

  function buildCandle(svg, n, cx, baseY, colour) {
    var g = svgEl("g", {
      "class": "candle", tabindex: "0", role: "button",
      "aria-label": "Candle " + n + ". Tap to blow it out."
    }, svg);
    svgEl("rect", { x: cx - 5, y: baseY - 32, width: 10, height: 32, rx: 2, fill: colour }, g);
    var stripe = svgEl("path", {
      d: "M" + (cx - 5) + " " + (baseY - 24) + " l10 -6 M" + (cx - 5) + " " + (baseY - 14) + " l10 -6",
      stroke: "#ffffff", "stroke-width": 2, opacity: 0.5, fill: "none"
    }, g);
    stripe.setAttribute("pointer-events", "none");
    svgEl("line", { x1: cx, y1: baseY - 32, x2: cx, y2: baseY - 37, stroke: "#2a2118", "stroke-width": 2 }, g);
    var flame = svgEl("g", { "class": "flame-wrap" }, g);
    svgEl("ellipse", { cx: cx, cy: baseY - 44, rx: 4.6, ry: 7.4, fill: "#ffb45e" }, flame);
    svgEl("ellipse", { cx: cx, cy: baseY - 42, rx: 2.2, ry: 4, fill: "#ffe9a8" }, flame);
    svgEl("path", {
      "class": "smoke",
      d: "M" + cx + " " + (baseY - 40) + " q5 -8 1 -15 q-3 -6 2 -11",
      stroke: "#b9c2cf", "stroke-width": 1.6, fill: "none", "stroke-linecap": "round"
    }, g);
    svgEl("rect", { "class": "taprect", x: cx - 14, y: baseY - 56, width: 28, height: 60, rx: 6 }, g);

    var rec = { g: g, lit: true, cx: cx, topY: baseY - 52 };
    candles.push(rec);
    g.addEventListener("click", function () { blowCandle(rec); });
    g.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        blowCandle(rec);
      }
    });
  }

  function poof(rec) {
    var svg = $("cakeSvg");
    for (var i = 0; i < 5; i++) {
      var dot = svgEl("circle", { cx: rec.cx, cy: rec.topY, r: 2.2, fill: "#ffe9a8" }, svg);
      var ang = (i / 5) * Math.PI * 2;
      var dx = Math.cos(ang) * 16;
      var dy = Math.sin(ang) * 12 - 4;
      var anim = dot.animate(
        [{ transform: "translate(0,0)", opacity: 1 }, { transform: "translate(" + dx + "px," + dy + "px)", opacity: 0 }],
        { duration: 480, easing: "ease-out" }
      );
      (function (d, a) {
        a.onfinish = function () { if (d.parentNode) d.parentNode.removeChild(d); };
      })(dot, anim);
    }
  }

  function updateCounter() {
    $("candleCounter").textContent = candlesOut + " out of " + party.age + " candles out.";
  }

  function blowCandle(rec) {
    if (!rec.lit || partyDone) return;
    rec.lit = false;
    rec.g.classList.add("out");
    rec.g.setAttribute("aria-label", "A candle that is out.");
    candlesOut += 1;
    poof(rec);
    tone(songRoot * 2 * Math.pow(2, candlesOut / 12), 0.5, 0.14);
    updateCounter();
    var host = $("partyHost");
    host.classList.remove("cheer");
    void host.offsetWidth;
    host.classList.add("cheer");
    if (candlesOut === party.age) {
      finale();
    } else if (candlesOut === party.age - 1) {
      say(Bday.fill(spec.lines.oneLeft, party.name));
    } else if (candlesOut === Math.ceil(party.age / 2)) {
      say(Bday.fill(spec.lines.halfway, party.name));
    }
  }

  /* ---------- the finale: the whole page party ---------- */

  function launchConfetti(count) {
    var box = $("confettiBox");
    var total = count || (reduced ? 30 : 110);
    var colours = spec.palette.concat([spec.gold]);
    for (var i = 0; i < total; i++) {
      var piece = document.createElement("div");
      piece.className = "bday-confetti-piece";
      var size = 6 + Math.random() * 7;
      piece.style.width = size.toFixed(0) + "px";
      piece.style.height = (size * (i % 3 === 0 ? 1 : 0.45)).toFixed(0) + "px";
      piece.style.left = (Math.random() * 100).toFixed(1) + "%";
      piece.style.background = colours[i % colours.length];
      piece.style.borderRadius = i % 3 === 0 ? "50%" : "2px";
      box.appendChild(piece);
      var drift = (Math.random() * 24 - 12).toFixed(0);
      var spin = (Math.random() * 540 - 270).toFixed(0);
      var anim = piece.animate(
        [
          { transform: "translate(0,-4vh) rotate(0deg)" },
          { transform: "translate(" + drift + "vw,104vh) rotate(" + spin + "deg)" }
        ],
        { duration: 2600 + Math.random() * 1800, delay: Math.random() * 350, easing: "cubic-bezier(.2,.7,.4,1)" }
      );
      (function (p, a) {
        a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
      })(piece, anim);
    }
  }

  function launchBalloonsUp() {
    var box = $("balloonsUpBox");
    var total = reduced ? 3 : 8;
    for (var i = 0; i < total; i++) {
      var b = document.createElement("div");
      b.className = "bday-up-balloon";
      b.style.left = (4 + Math.random() * 90).toFixed(1) + "%";
      b.style.background = spec.palette[i % spec.palette.length];
      box.appendChild(b);
      var anim = b.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-118vh)" }],
        { duration: 7000 + Math.random() * 4000, delay: i * 260, easing: "ease-out" }
      );
      (function (p, a) {
        a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
      })(b, anim);
    }
  }

  function finale() {
    partyDone = true;
    say(Bday.fill(spec.lines.wishLine, party.name));
    if (!reduced) $("headline").classList.add("dance");
    var host = $("partyHost");
    host.classList.remove("cheer");
    host.classList.add("jump");
    launchConfetti();
    launchBalloonsUp();
    playMelody(spec);
    $("wishLine").textContent = Bday.fill(spec.lines.wishLine, party.name);
    $("wishPanel").hidden = false;
    window.setTimeout(function () {
      $("wishPanel").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    }, 900);
  }

  /* ---------- the games ---------- */

  function gameSection(title, line) {
    var wrap = document.createElement("section");
    wrap.className = "bday-game";
    var h = document.createElement("h3");
    h.className = "bday-game-title";
    h.textContent = title;
    var p = document.createElement("p");
    p.className = "bday-game-line";
    p.textContent = line;
    var count = document.createElement("p");
    count.className = "bday-game-count";
    count.setAttribute("aria-live", "polite");
    wrap.appendChild(h);
    wrap.appendChild(p);
    wrap.appendChild(count);
    $("games").appendChild(wrap);
    return { wrap: wrap, count: count };
  }

  function buildBalloons() {
    var s = gameSection("Balloon Pop", "Balloons are floating up. Tap one to pop it.");
    var field = document.createElement("div");
    field.className = "bday-field";
    s.wrap.appendChild(field);
    var need = spec.gameParams.balloonCount;
    var popped = 0;
    var alive = 0;
    s.count.textContent = "0 of " + need + " balloons popped.";

    function burst(x, y, colour) {
      for (var i = 0; i < 6; i++) {
        var star = document.createElement("div");
        star.className = "bday-star";
        star.style.background = colour;
        star.style.left = x + "px";
        star.style.top = y + "px";
        star.style.width = "14px";
        star.style.height = "14px";
        field.appendChild(star);
        var ang = (i / 6) * Math.PI * 2;
        var anim = star.animate(
          [
            { transform: "translate(0,0)", opacity: 1 },
            { transform: "translate(" + Math.cos(ang) * 34 + "px," + Math.sin(ang) * 34 + "px)", opacity: 0 }
          ],
          { duration: 420, easing: "ease-out" }
        );
        (function (p, a) {
          a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
        })(star, anim);
      }
    }

    function spawn() {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bday-balloon";
      b.setAttribute("aria-label", "A balloon. Tap to pop it.");
      var colour = spec.palette[Math.floor(Math.random() * spec.palette.length)];
      b.style.background = colour;
      b.style.left = (4 + Math.random() * 84).toFixed(1) + "%";
      field.appendChild(b);
      alive += 1;
      var anim = b.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-430px)" }],
        { duration: 6500 + Math.random() * 3500, easing: "linear" }
      );
      var gone = false;
      anim.onfinish = function () {
        if (gone) return;
        gone = true;
        alive -= 1;
        if (b.parentNode) b.parentNode.removeChild(b);
        maybeSpawn();
      };
      b.addEventListener("click", function () {
        if (gone) return;
        gone = true;
        anim.cancel();
        var r = b.getBoundingClientRect();
        var fr = field.getBoundingClientRect();
        burst(r.left - fr.left + r.width / 2 - 7, r.top - fr.top + r.height / 2 - 7, colour);
        if (b.parentNode) b.parentNode.removeChild(b);
        alive -= 1;
        popped += 1;
        popSound();
        s.count.textContent = popped + " of " + need + " balloons popped.";
        if (popped === need) {
          say(Bday.fill(spec.lines.balloonsWin, party.name));
          launchConfetti(40);
        } else {
          maybeSpawn();
        }
      });
    }

    function maybeSpawn() {
      while (alive < 4 && popped + alive < need) spawn();
    }
    maybeSpawn();
  }

  function buildStars() {
    var s = gameSection("Star Catch", "Stars are falling. Tap a star to catch it before it lands.");
    var field = document.createElement("div");
    field.className = "bday-field";
    s.wrap.appendChild(field);
    var need = 10;
    var caught = 0;
    var over = false;
    s.count.textContent = "0 of " + need + " stars caught.";

    function spawnStar() {
      if (over) return;
      var star = document.createElement("button");
      star.type = "button";
      star.className = "bday-star";
      star.setAttribute("aria-label", "A falling star. Tap to catch it.");
      star.style.background = Math.random() < 0.5 ? spec.gold : spec.palette[Math.floor(Math.random() * spec.palette.length)];
      star.style.left = (3 + Math.random() * 88).toFixed(1) + "%";
      field.appendChild(star);
      var anim = star.animate(
        [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(345px)", opacity: 0.25 }],
        { duration: 2500 + Math.random() * 700, easing: "linear" }
      );
      var done = false;
      anim.onfinish = function () {
        if (done) return;
        done = true;
        if (star.parentNode) star.parentNode.removeChild(star);
      };
      star.addEventListener("click", function () {
        if (done || over) return;
        done = true;
        anim.cancel();
        if (star.parentNode) star.parentNode.removeChild(star);
        caught += 1;
        tone(songRoot * 3, 0.3, 0.12);
        s.count.textContent = caught + " of " + need + " stars caught.";
        if (caught === need) {
          over = true;
          window.clearInterval(timer);
          say(Bday.fill(spec.lines.starsWin, party.name));
          launchConfetti(40);
        }
      });
    }

    var timer = window.setInterval(spawnStar, spec.gameParams.starPaceMs);
    spawnStar();
  }

  function buildEcho() {
    var s = gameSection("Sparkle Echo", "Watch the sparkles the Birthday Spark flashes, then tap the pads back in the same order.");
    var padsBox = document.createElement("div");
    padsBox.className = "bday-pads";
    s.wrap.appendChild(padsBox);
    var startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.className = "bday-next";
    startBtn.textContent = "Watch the sparkles";
    s.wrap.appendChild(startBtn);

    var semis = [0, 2, 4, 7];
    var pads = [];
    for (var i = 0; i < 4; i++) {
      var pad = document.createElement("button");
      pad.type = "button";
      pad.className = "bday-pad";
      pad.style.background = spec.palette[i];
      pad.style.color = spec.palette[i];
      pad.setAttribute("aria-label", "Sparkle pad " + (i + 1));
      padsBox.appendChild(pad);
      pads.push(pad);
      (function (p, idx) {
        p.addEventListener("click", function () { padTap(idx); });
      })(pad, i);
    }

    var seq = [];
    var roundLen = spec.gameParams.echoStart;
    var accepting = false;
    var step = 0;
    var won = false;
    s.count.textContent = "The run starts at " + roundLen + " sparkles.";

    function flash(idx, silent) {
      var pad = pads[idx];
      pad.classList.add("lit");
      if (!silent) tone(songRoot * 2 * Math.pow(2, semis[idx] / 12), 0.35, 0.13);
      window.setTimeout(function () { pad.classList.remove("lit"); }, 340);
    }

    function playSeq() {
      accepting = false;
      step = 0;
      seq.forEach(function (idx, i) {
        window.setTimeout(function () { flash(idx); }, 480 * (i + 1));
      });
      window.setTimeout(function () { accepting = true; }, 480 * seq.length + 420);
    }

    function startRound() {
      seq = [];
      for (var i = 0; i < roundLen; i++) seq.push(Math.floor(Math.random() * 4));
      s.count.textContent = "A run of " + roundLen + " sparkles. Watch.";
      playSeq();
    }

    function padTap(idx) {
      if (!accepting || won) return;
      flash(idx);
      if (idx === seq[step]) {
        step += 1;
        if (step === seq.length) {
          accepting = false;
          if (roundLen >= 6) {
            won = true;
            s.count.textContent = "The longest run, remembered whole.";
            say(Bday.fill(spec.lines.echoWin, party.name));
            launchConfetti(40);
          } else {
            roundLen += 1;
            s.count.textContent = "The whole run, right. One more sparkle joins.";
            window.setTimeout(startRound, 1000);
          }
        }
      } else {
        accepting = false;
        say(spec.lines.echoMiss);
        s.count.textContent = "Nearly. Watch the same run once more.";
        window.setTimeout(playSeq, 1000);
      }
    }

    startBtn.addEventListener("click", function () {
      if (won) return;
      startBtn.textContent = "Watch them again";
      startRound();
    });
  }

  var GAME_BUILDERS = { balloons: buildBalloons, stars: buildStars, echo: buildEcho };

  /* ---------- bunting ---------- */

  function buildBunting() {
    var box = $("bunting");
    var parts = ['<svg viewBox="0 0 360 44" preserveAspectRatio="none" aria-hidden="true">'];
    parts.push('<path d="M0 4 Q180 34 360 4" stroke="#c9a24b" stroke-width="2" fill="none"/>');
    var n = 9;
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;
      var x = t * 360;
      var y = 4 + Math.sin(t * Math.PI) * 15;
      var colour = spec.palette[i % spec.palette.length];
      if (spec.bunting === "flags") {
        parts.push('<path d="M' + (x - 11) + " " + y + " h22 l-11 15 z\" fill=\"" + colour + '"/>');
      } else if (spec.bunting === "stars") {
        parts.push('<path d="M' + x + " " + (y - 2) + " l3.2 6.6 7.3 1 -5.3 5.1 1.3 7.2 -6.5 -3.4 -6.5 3.4 1.3 -7.2 -5.3 -5.1 7.3 -1 z\" fill=\"" + colour + '"/>');
      } else {
        parts.push('<circle cx="' + x + '" cy="' + (y + 6) + '" r="6" fill="' + colour + '"/>');
      }
    }
    parts.push("</svg>");
    box.innerHTML = parts.join("");
  }

  /* ---------- standing the party up ---------- */

  function startParty(theParty, opts) {
    opts = opts || {};
    party = theParty;
    spec = Bday.partySpecFor(Core, party);
    if (!spec) {
      $("badCode").hidden = false;
      return;
    }
    partyCode = Bday.encodeParty(Core, party) || partyCode;
    songRoot = spec.song.rootHz;
    songFamily = spec.song.family;

    $("maker").hidden = true;
    $("badCode").hidden = true;
    $("party").hidden = false;
    document.title = "Happy Birthday, " + party.name + " — The Birthday Spark";

    var body = document.body;
    body.style.setProperty("--sky", spec.theme.sky);
    body.style.setProperty("--ground", spec.theme.ground);
    spec.palette.forEach(function (colour, i) {
      body.style.setProperty("--p" + i, colour);
    });

    buildBunting();
    $("partyName").textContent = party.name;
    $("ageBadge").textContent = "Turning " + party.age;
    $("themeLine").textContent = "A " + spec.theme.name + " party, put together by the Birthday Spark.";
    $("partyHost").innerHTML = Bday.hostFigure(Core, spec.host, spec.hat.a, spec.hat.b);
    $("partyHost").setAttribute("aria-label", "The Birthday Spark, a " + spec.host.kindName + " Spark wearing a party hat. Its name is " + spec.host.name + ".");
    say(Bday.fill(spec.lines.greeting, party.name) + " " + spec.lines.startLine);

    buildCake();
    var gamesBox = $("games");
    while (gamesBox.firstChild) gamesBox.removeChild(gamesBox.firstChild);
    spec.games.forEach(function (g) { GAME_BUILDERS[g](); });

    var url = partyUrl(partyCode);
    $("partyLinkText").textContent = url;
    var subject = encodeURIComponent("A birthday party for " + party.name);
    var mailBody = encodeURIComponent("The Birthday Spark put a party together for " + party.name + ". Open it here:\n" + url);
    var textBody = encodeURIComponent("A birthday party for " + party.name + ", from the Birthday Spark: " + url);
    $("mailLink").href = "mailto:?subject=" + subject + "&body=" + mailBody;
    $("textLink").href = "sms:?&body=" + textBody;
    if (opts.travel === "email") {
      $("mailLink").textContent = "Open your mail to send it";
      $("mailLink").classList.add("send-now");
    }
    if (opts.travel === "text") {
      $("textLink").textContent = "Open your messages to send it";
      $("textLink").classList.add("send-now");
    }

    startRoam();
    window.addEventListener("resize", placeHost);
  }

  /* ---------- the wish and the relight ---------- */

  $("wishButton").addEventListener("click", function () {
    $("wishDone").textContent = Bday.fill(spec.lines.wishedLine, party.name);
    $("wishDone").hidden = false;
    $("wishButton").hidden = true;
    $("relightButton").hidden = false;
    say(Bday.fill(spec.lines.wishedLine, party.name));
  });

  $("relightButton").addEventListener("click", function () {
    $("wishPanel").hidden = true;
    $("wishDone").hidden = true;
    $("wishButton").hidden = false;
    $("relightButton").hidden = true;
    $("headline").classList.remove("dance");
    $("partyHost").classList.remove("jump");
    buildCake();
    say(spec.lines.againLine);
  });

  /* ---------- the sound toggle ---------- */

  $("soundToggle").addEventListener("click", function () {
    soundOn = !soundOn;
    this.textContent = soundOn ? "Sound: on" : "Sound: off";
    this.setAttribute("aria-pressed", soundOn ? "true" : "false");
    if (soundOn) {
      ac();
      tone(songRoot * 2, 0.4, 0.12);
    }
  });

  /* ---------- copying the link ---------- */

  $("copyLink").addEventListener("click", function () {
    var btn = this;
    var url = partyUrl(partyCode);
    function done() {
      btn.textContent = "Copied";
      window.setTimeout(function () { btn.textContent = "Copy the link"; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, done);
    } else {
      var range = document.createRange();
      range.selectNodeContents($("partyLinkText"));
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      done();
    }
  });

  /* ---------- the maker ---------- */

  var travel = "here";
  var kidName = "";
  var kidAge = 7;

  function makerSay(line) {
    $("makerSpeech").textContent = line;
  }

  function showStep(id) {
    ["stepTravel", "stepName", "stepAge"].forEach(function (s) {
      $(s).hidden = s !== id;
    });
  }

  function openMaker() {
    $("party").hidden = true;
    $("badCode").hidden = true;
    $("maker").hidden = false;
    var greeter = Core.generate(Bday.SEAT_SEED);
    if (greeter) {
      $("makerHost").innerHTML = Bday.hostFigure(Core, greeter, "#e2543e", "#e8e2d0");
    }
    makerSay(Bday.LINES.makerGreeting);
    window.setTimeout(function () {
      if (!$("stepTravel").hidden) makerSay(Bday.LINES.askTravel);
    }, 3400);
    showStep("stepTravel");
  }

  document.querySelectorAll("[data-travel]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      travel = btn.getAttribute("data-travel");
      makerSay(Bday.LINES.askName);
      showStep("stepName");
      $("kidName").focus();
    });
  });

  $("nameNext").addEventListener("click", function () {
    kidName = Bday.cleanName($("kidName").value);
    if (!kidName) {
      $("nameWarn").hidden = false;
      return;
    }
    $("nameWarn").hidden = true;
    makerSay(Bday.LINES.askAge);
    showStep("stepAge");
  });
  $("kidName").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      $("nameNext").click();
    }
  });

  function paintAge() {
    $("ageValue").textContent = String(kidAge);
  }
  $("ageDown").addEventListener("click", function () {
    kidAge = Math.max(Bday.AGE_MIN, kidAge - 1);
    paintAge();
  });
  $("ageUp").addEventListener("click", function () {
    kidAge = Math.min(Bday.AGE_MAX, kidAge + 1);
    paintAge();
  });

  $("makeParty").addEventListener("click", function () {
    var nonce = Core.randomNonce ? Core.randomNonce() : String(Date.now());
    var seed = Bday.makePartySeed(Core, { name: kidName, age: kidAge, nonce: nonce });
    var code = seed && Bday.encodeParty(Core, { name: kidName, age: kidAge, seed: seed });
    if (!code) return;
    partyCode = code;
    try {
      history.replaceState(null, "", partyUrl(code));
    } catch (e) { /* the link still stands in the send strip */ }
    startParty({ name: kidName, age: kidAge, seed: seed }, { travel: travel });
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  /* ---------- boot: a code in the address, or the maker ---------- */

  paintAge();
  var code = null;
  try {
    code = new URLSearchParams(location.search).get("p");
  } catch (e) {
    code = null;
  }
  if (code) {
    var fromLink = Bday.decodeParty(Core, code);
    if (fromLink) {
      partyCode = code;
      startParty(fromLink, { travel: "here" });
    } else {
      $("badCode").hidden = false;
    }
  } else {
    openMaker();
  }
})();
