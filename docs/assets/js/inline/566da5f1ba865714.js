
      (function () {
        "use strict";
        var svgNS = "http://www.w3.org/2000/svg";
        function el(name, attrs, parent) {
          var n = document.createElementNS(svgNS, name);
          for (var k in attrs) n.setAttribute(k, attrs[k]);
          if (parent) parent.appendChild(n);
          return n;
        }

        var SPEECH = [
          "Hi, Hadley! I lit all ten candles just for you.",
          "One out. Great blowing, Hadley!",
          "Two out. You are on a roll.",
          "Three out. The Spark is impressed.",
          "Four out. Nearly halfway.",
          "Five out. Halfway there!",
          "Six out. Keep going, you have got this.",
          "Seven out. So close now.",
          "Eight out. Two to go.",
          "One more candle. One big breath!",
          "You did it, Hadley. All ten are out."
        ];

        /* ---------------- scene dressing: bunting, dots, flowers, sprinkles ---------------- */
        var FLAG_COLORS = ["#e0392f", "#f2a71b", "#8b4fc4", "#ff7bac", "#2fb3a6"];
        (function buildBunting() {
          var g = document.getElementById("bunting");
          el("path", { d: "M-2 5 Q 83 42 170 8 Q 257 42 342 5", fill: "none",
                       stroke: "#b5793c", "stroke-width": 2 }, g);
          function sagY(x) {
            var s = x < 170 ? 0 : 170;
            var u = (x - s) / 170;
            return 5 + 32 * (1 - Math.pow(2 * u - 1, 2)) * 0.9 + 3 * u;
          }
          for (var i = 0; i < 12; i++) {
            var x = 4 + i * 28;
            var y1 = sagY(x), y2 = sagY(x + 24);
            el("polygon", {
              points: x + "," + y1 + " " + (x + 24) + "," + y2 + " " + (x + 12) + "," + (Math.max(y1, y2) + 23),
              fill: FLAG_COLORS[i % FLAG_COLORS.length],
              stroke: "rgba(90,52,20,0.15)", "stroke-width": 0.5
            }, g);
          }
        })();

        (function buildBannerDots() {
          var g = document.getElementById("bannerDots");
          var pts = [];
          var x, y, i;
          for (x = 38; x <= 236; x += 16.5) { pts.push([x, 60]); pts.push([x, 146]); }
          for (y = 74; y <= 134; y += 15) { pts.push([22, y]); pts.push([250, y]); }
          for (i = 0; i < pts.length; i++) {
            var c = el("circle", { cx: pts[i][0], cy: pts[i][1], r: 3.2,
                                   fill: "#ffcf4d", stroke: "#e79b12", "stroke-width": 0.6,
                                   "class": "dot" }, g);
            c.style.animationDelay = ((i % 7) * 0.24) + "s";
          }
        })();

        (function buildFlowers() {
          var g = document.getElementById("flowers");
          var spots = [
            [18, 356, 1], [52, 392, 1.25], [30, 434, 1], [58, 472, 1.2], [96, 488, 1],
            [150, 494, 1.2], [212, 490, 1], [268, 494, 1.25], [318, 472, 1], [330, 420, 1.15],
            [324, 382, 1], [298, 352, 1.2], [238, 346, 1], [176, 350, 1.15], [120, 348, 1],
            [84, 406, 1.2], [336, 452, 1], [12, 480, 1.1], [140, 372, 0.9], [286, 406, 0.9]
          ];
          var petalColors = ["#ff7bac", "#ffffff", "#ffd94d", "#c39bff", "#ff9d5c"];
          for (var i = 0; i < spots.length; i++) {
            var s = spots[i], fg = el("g", { transform: "translate(" + s[0] + "," + s[1] + ") scale(" + s[2] + ")" }, g);
            el("line", { x1: 0, y1: 2, x2: 0, y2: 11, stroke: "#3f8f2f", "stroke-width": 2 }, fg);
            var col = petalColors[i % petalColors.length];
            for (var p = 0; p < 5; p++) {
              var a = (p / 5) * Math.PI * 2 - Math.PI / 2;
              el("circle", { cx: (Math.cos(a) * 4.4).toFixed(1), cy: (Math.sin(a) * 4.4).toFixed(1),
                             r: 3.1, fill: col }, fg);
            }
            el("circle", { cx: 0, cy: 0, r: 2.5, fill: "#ffb52e" }, fg);
          }
        })();

        (function buildSprinkles() {
          var g = document.getElementById("sprinkles");
          var cols = ["#e0392f", "#f2a71b", "#8b4fc4", "#2fb3a6", "#ff7bac"];
          var spots = [
            [118, 362, 24], [152, 358, -18], [186, 363, 40], [220, 359, 12], [254, 362, -30],
            [288, 360, 22], [134, 398, 15], [172, 404, -22], [208, 396, 33], [246, 402, -12],
            [282, 398, 26], [156, 420, -35], [228, 420, 18], [266, 424, -20]
          ];
          for (var i = 0; i < spots.length; i++) {
            var s = spots[i];
            el("rect", { x: s[0], y: s[1], width: 9, height: 3, rx: 1.5,
                         fill: cols[i % cols.length],
                         transform: "rotate(" + s[2] + " " + (s[0] + 4.5) + " " + (s[1] + 1.5) + ")" }, g);
          }
        })();

        /* ---------------- candles ---------------- */
        var CANDLE_XS = [107, 157, 207, 257, 307];
        var CANDLE_COLORS = ["#e23b30", "#f0a51f", "#8b4fc4"];
        var ROWS = [
          { stickTop: 278, stickBottom: 354, flameCy: 258, tapY: 224, tapH: 60 },
          { stickTop: 324, stickBottom: 366, flameCy: 302, tapY: 290, tapH: 86 }
        ];
        var candles = []; // {group, smoke, poof, lit}
        var defs = document.querySelector("#scene defs");

        function buildCandle(idx, rowIdx, cx) {
          var row = ROWS[rowIdx];
          var holder = document.getElementById(rowIdx === 0 ? "candlesBack" : "candlesFront");
          var g = el("g", { "class": "candle", tabindex: "0", role: "button",
                            "aria-label": "Candle " + (idx + 1) + " of 10, tap to blow it out" }, holder);
          var base = CANDLE_COLORS[idx % CANDLE_COLORS.length];
          var stickH = row.stickBottom - row.stickTop;

          var clip = el("clipPath", { id: "stickClip" + idx }, defs);
          el("rect", { x: cx - 7.5, y: row.stickTop, width: 15, height: stickH, rx: 4 }, clip);

          el("line", { x1: cx, y1: row.flameCy + 15, x2: cx, y2: row.stickTop + 2,
                       stroke: "#5b3a1e", "stroke-width": 2.5 }, g);
          el("rect", { x: cx - 7.5, y: row.stickTop, width: 15, height: stickH, rx: 4, fill: base }, g);
          var stripes = el("g", { "clip-path": "url(#stickClip" + idx + ")" }, g);
          for (var k = 0; k < 4; k++) {
            var sy = row.stickTop - 4 + k * (stickH / 3.6);
            el("polygon", {
              points: (cx - 10) + "," + sy + " " + (cx + 10) + "," + (sy + 7) + " " +
                      (cx + 10) + "," + (sy + 13) + " " + (cx - 10) + "," + (sy + 6),
              fill: "#ffffff", opacity: 0.32
            }, stripes);
          }
          el("rect", { x: cx - 7.5, y: row.stickTop, width: 15, height: stickH, rx: 4,
                       fill: "none", stroke: "rgba(90,52,20,0.25)", "stroke-width": 1 }, g);

          var flameWrap = el("g", { "class": "flame-wrap", transform: "translate(" + cx + "," + row.flameCy + ")" }, g);
          el("circle", { cx: 0, cy: 2, r: 19, fill: "url(#flameGlow)" }, flameWrap);
          var flick = el("g", { "class": "flick" }, flameWrap);
          flick.style.animationDelay = ((idx * 137) % 500) + "ms";
          el("path", { d: "M0 -17 C 6.5 -6, 9.5 0, 9.5 6.5 C 9.5 13.5, 5.5 18.5, 0 18.5 " +
                          "C -5.5 18.5, -9.5 13.5, -9.5 6.5 C -9.5 0, -6.5 -6, 0 -17 Z",
                       fill: "url(#flameGrad)" }, flick);
          el("path", { d: "M0 -7 C 3.5 -2, 5 2, 5 6 C 5 10.5, 3 13.5, 0 13.5 " +
                          "C -3 13.5, -5 10.5, -5 6 C -5 2, -3.5 -2, 0 -7 Z",
                       fill: "#fff2a8" }, flick);

          var smoke = el("path", { d: "M0 0 C -7 -12, 7 -18, 0 -34",
                                   transform: "translate(" + cx + "," + (row.flameCy - 14) + ")",
                                   stroke: "#aebac2", "stroke-width": 3.5, fill: "none",
                                   "stroke-linecap": "round", "class": "smoke" }, g);

          var poof = el("g", { "class": "poof", transform: "translate(" + cx + "," + row.flameCy + ")" }, g);
          var offs = [[0, -15], [-14, -6], [14, -6], [-11, 9], [11, 9], [0, 15]];
          for (var j = 0; j < offs.length; j++) {
            el("circle", { cx: offs[j][0], cy: offs[j][1], r: j % 2 ? 3 : 4.2,
                           fill: j % 2 ? "#ffe9a8" : "#ffffff" }, poof);
          }

          var tap = el("rect", { x: cx - 25, y: row.tapY, width: 50, height: row.tapH,
                                 "class": "taprect" }, g);

          var record = { group: g, smoke: smoke, poof: poof, lit: true, idx: idx };
          g.addEventListener("click", function () { blowCandle(record, false); });
          g.addEventListener("keydown", function (ev) {
            if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); blowCandle(record, false); }
          });
          return record;
        }

        var ci;
        for (ci = 0; ci < 5; ci++) candles.push(buildCandle(ci, 0, CANDLE_XS[ci]));
        for (ci = 0; ci < 5; ci++) candles.push(buildCandle(ci + 5, 1, CANDLE_XS[ci]));

        /* ---------------- sound (gentle, synthesized) ---------------- */
        var soundOn = true;
        var audioCtx = null;
        var gestured = false;
        document.addEventListener("pointerdown", function () {
          gestured = true;
          if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
        }, true);
        function ctx() {
          if (!audioCtx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            audioCtx = new AC();
          }
          if (audioCtx.state === "suspended") audioCtx.resume();
          return audioCtx;
        }
        function popSound() {
          if (!soundOn || !gestured) return;
          var ac = ctx(); if (!ac) return;
          var t = ac.currentTime;
          var osc = ac.createOscillator(), gain = ac.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(520, t);
          osc.frequency.exponentialRampToValueAtTime(140, t + 0.13);
          gain.gain.setValueAtTime(0.14, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
          osc.connect(gain); gain.connect(ac.destination);
          osc.start(t); osc.stop(t + 0.16);
        }
        function chimeSound() {
          if (!soundOn || !gestured) return;
          var ac = ctx(); if (!ac) return;
          var notes = [523.25, 659.25, 783.99, 1046.5];
          for (var i = 0; i < notes.length; i++) {
            var t = ac.currentTime + i * 0.13;
            var osc = ac.createOscillator(), gain = ac.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(notes[i], t);
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.exponentialRampToValueAtTime(0.07, t + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
            osc.connect(gain); gain.connect(ac.destination);
            osc.start(t); osc.stop(t + 0.75);
          }
        }

        /* ---------------- game state ---------------- */
        var blown = 0;
        var sceneWrap = document.getElementById("sceneWrap");
        var speechBubble = document.getElementById("speechBubble");
        var speechText = document.getElementById("speechText");
        var counter = document.getElementById("counter");
        var wishPanel = document.getElementById("wishPanel");
        var wishShown = false;

        function refreshUI() {
          counter.textContent = blown + " out of 10";
          speechText.textContent = SPEECH[Math.min(blown, 10)];
          sceneWrap.setAttribute("data-cheer",
            wishShown ? "jump" : blown >= 7 ? "3" : blown >= 4 ? "2" : blown >= 1 ? "1" : "0");
        }
        function pop_(elm) {
          elm.classList.remove("pop");
          void elm.offsetWidth;
          elm.classList.add("pop");
        }

        function blowCandle(rec, silent) {
          if (!rec.lit) return;
          rec.lit = false;
          blown++;
          rec.group.classList.add("out");
          rec.group.setAttribute("aria-label", "Candle " + (rec.idx + 1) + " of 10, out");
          rec.group.setAttribute("aria-disabled", "true");
          if (!silent) {
            popSound();
            rec.poof.classList.remove("go");
            rec.smoke.classList.remove("go");
            void document.body.offsetHeight;
            rec.poof.classList.add("go");
            rec.smoke.classList.add("go");
            pop_(speechBubble); pop_(counter);
          }
          refreshUI();
          if (blown === 10) {
            setTimeout(showWish, silent ? 60 : 650);
          }
        }

        function showWish() {
          if (wishShown) return;
          wishShown = true;
          wishPanel.hidden = false;
          wishPanel.classList.add("show");
          refreshUI();
          chimeSound();
          launchConfetti();
        }

        function relight() {
          blown = 0;
          wishShown = false;
          wishPanel.hidden = true;
          wishPanel.classList.remove("show");
          for (var i = 0; i < candles.length; i++) {
            var c = candles[i];
            c.lit = true;
            c.group.classList.remove("out");
            c.group.removeAttribute("aria-disabled");
            c.group.setAttribute("aria-label", "Candle " + (c.idx + 1) + " of 10, tap to blow it out");
            c.smoke.classList.remove("go");
            c.poof.classList.remove("go");
          }
          refreshUI();
        }
        document.getElementById("relightBtn").addEventListener("click", relight);

        /* ---------------- confetti ---------------- */
        var confettiBox = document.getElementById("confettiBox");
        var CONFETTI_COLORS = ["#e0392f", "#f2a71b", "#8b4fc4", "#2fb3a6", "#ff7bac", "#ffd94d"];
        function launchConfetti() {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          for (var i = 0; i < 110; i++) {
            var piece = document.createElement("div");
            piece.className = "confetti-piece";
            var size = 6 + Math.random() * 7;
            piece.style.width = size + "px";
            piece.style.height = (Math.random() > 0.5 ? size : size * 0.45) + "px";
            piece.style.left = (Math.random() * 100) + "vw";
            piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
            piece.style.borderRadius = Math.random() > 0.6 ? "50%" : "2px";
            confettiBox.appendChild(piece);
            var drift = (Math.random() * 160 - 80);
            var spin = (Math.random() * 720 - 360);
            var anim = piece.animate([
              { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
              { transform: "translate(" + drift + "px, 108vh) rotate(" + spin + "deg)", opacity: 0.9 }
            ], {
              duration: 2600 + Math.random() * 1700,
              delay: Math.random() * 450,
              easing: "cubic-bezier(0.2, 0.6, 0.6, 1)",
              fill: "forwards"
            });
            (function (p, a) {
              a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
            })(piece, anim);
          }
        }

        /* ---------------- video and opening the card ---------------- */
        var video = document.getElementById("bdayVideo");
        var videoNote = document.getElementById("videoNote");
        var cardZone = document.getElementById("cardZone");
        var cardIsOpen = false;

        function openCard(scroll) {
          if (!cardIsOpen) {
            cardIsOpen = true;
            cardZone.hidden = false;
            cardZone.classList.add("open");
          }
          if (scroll) {
            setTimeout(function () {
              cardZone.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 60);
          }
        }
        document.getElementById("openCardBtn").addEventListener("click", function () { openCard(true); });
        video.addEventListener("ended", function () { openCard(true); });

        var noteShown = false;
        function showVideoNote() {
          if (noteShown) return;
          noteShown = true;
          video.hidden = true;
          videoNote.hidden = false;
        }
        video.addEventListener("error", showVideoNote);
        setTimeout(function () {
          if (video.error || video.networkState === 3) showVideoNote();
        }, 1600);
        video.addEventListener("canplay", function () {
          if (noteShown) { noteShown = false; video.hidden = false; videoNote.hidden = true; }
        });

        document.getElementById("watchBtn").addEventListener("click", function () {
          document.getElementById("videoZone").scrollIntoView({ behavior: "smooth", block: "start" });
          if (!noteShown) {
            setTimeout(function () {
              var p = video.play();
              if (p && p.catch) p.catch(function () {});
            }, 450);
          }
        });

        /* ---------------- sound toggle ---------------- */
        var soundBtn = document.getElementById("soundBtn");
        soundBtn.addEventListener("click", function () {
          soundOn = !soundOn;
          soundBtn.textContent = soundOn ? "Sound: on" : "Sound: off";
          if (soundOn) popSound();
        });

        /* ---------------- screenshot states: #mid and #wish ---------------- */
        refreshUI();
        if (location.hash === "#mid" || location.hash === "#wish") {
          openCard(false);
          var target = location.hash === "#mid" ? 3 : 10;
          for (var b = 0; b < target; b++) blowCandle(candles[b], true);
          setTimeout(function () {
            cardZone.scrollIntoView({ block: "start" });
          }, 80);
        }
      })();
        