
      /* =============== Page life, added by the site page ===============
         The card's own script above is untouched and runs the game.
         This block only watches the states the card already sets (the
         counter's words, the wish panel, the card opening) and answers
         with page-level life: the Spark's blink and bounce, the shell
         rising, and the whole-page party when the tenth candle goes
         out. Motion is transforms and opacity only, and
         prefers-reduced-motion calms all of it. */
      (function () {
        "use strict";
        var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        var cardZone = document.getElementById("cardZone");
        var shell = document.getElementById("giftShell");
        var counter = document.getElementById("counter");
        var wishPanel = document.getElementById("wishPanel");
        var partyLayer = document.getElementById("partyLayer");
        var sparkInner = document.getElementById("sparkInner");
        var sparkG = sparkInner ? sparkInner.parentNode : null;
        var PARTY_COLORS = ["#e0392f", "#f2a71b", "#8b4fc4", "#2fb3a6", "#ff7bac", "#ffd94d", "#f3c97a"];
        var partyOn = false;
        var settleTimer = null;

        /* the shell rises when the card opens (and stands open for the
           #mid and #wish states, which the card opens on load) */
        function syncShell() { shell.classList.toggle("shell-open", !cardZone.hidden); }
        new MutationObserver(syncShell).observe(cardZone, { attributes: true, attributeFilter: ["hidden"] });
        syncShell();

        /* ---- the Spark idles alive: a blink squash now and then ---- */
        function sparkSquash() {
          if (REDUCED || !sparkG || cardZone.hidden) return;
          sparkG.animate([
            { transform: "translate(0px, 314px) scale(1, 1)" },
            { transform: "translate(0px, 316.5px) scale(1.045, 0.925)" },
            { transform: "translate(0px, 314px) scale(1, 1)" }
          ], { duration: 210, easing: "ease-in-out" });
        }
        (function blinkLoop() {
          setTimeout(function () { sparkSquash(); blinkLoop(); }, 2500 + Math.random() * 2800);
        })();

        function sparkHop(height, duration) {
          if (REDUCED || !sparkG) return;
          sparkG.animate([
            { transform: "translate(0px, 314px) scale(1, 1)" },
            { transform: "translate(0px, " + (314 - height) + "px) scale(1.01, 1.03)", offset: 0.4 },
            { transform: "translate(0px, 314px) scale(1.05, 0.94)", offset: 0.72 },
            { transform: "translate(0px, 314px) scale(1, 1)" }
          ], { duration: duration, easing: "ease-out" });
        }

        /* ---- confetti bursts for the party layer ---- */
        function burst(xVw, yVh, count, dir) {
          for (var i = 0; i < count; i++) {
            var piece = document.createElement("div");
            piece.className = "party-piece";
            var size = 6 + Math.random() * 7;
            piece.style.width = size + "px";
            piece.style.height = (Math.random() > 0.5 ? size : size * 0.45) + "px";
            piece.style.left = xVw + "vw";
            piece.style.top = yVh + "vh";
            piece.style.background = PARTY_COLORS[i % PARTY_COLORS.length];
            piece.style.borderRadius = Math.random() > 0.6 ? "50%" : "2px";
            partyLayer.appendChild(piece);
            var dx = dir * (40 + Math.random() * 190) + (Math.random() * 50 - 25);
            var up = -(50 + Math.random() * 150);
            var down = window.innerHeight * 1.15;
            var spin = (Math.random() * 720 - 360);
            var anim = piece.animate([
              { transform: "translate(0px, 0px) rotate(0deg)", opacity: 1 },
              { transform: "translate(" + dx * 0.55 + "px, " + up + "px) rotate(" + spin * 0.5 + "deg)", opacity: 1, offset: 0.3 },
              { transform: "translate(" + dx + "px, " + down + "px) rotate(" + spin + "deg)", opacity: 0.9 }
            ], {
              duration: 2500 + Math.random() * 1500,
              delay: Math.random() * 280,
              easing: "cubic-bezier(0.2, 0.6, 0.6, 1)",
              fill: "forwards"
            });
            (function (p, a) {
              a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
            })(piece, anim);
          }
        }

        var BALLOON_SVG = function (c) {
          return '<svg viewBox="0 0 40 58" width="46" aria-hidden="true">' +
            '<ellipse cx="20" cy="18" rx="15" ry="18" fill="' + c + '"/>' +
            '<path d="M17 35 h6 l-3 5 z" fill="' + c + '"/>' +
            '<path d="M20 40 q-4 7 0 15" stroke="rgba(243,201,122,.55)" stroke-width="1.4" fill="none"/></svg>';
        };
        function riseBalloons(count) {
          for (var i = 0; i < count; i++) {
            var b = document.createElement("div");
            b.className = "party-balloon";
            b.style.left = (3 + Math.random() * 90) + "vw";
            b.style.top = "104vh";
            b.innerHTML = BALLOON_SVG(PARTY_COLORS[i % PARTY_COLORS.length]);
            partyLayer.appendChild(b);
            var sway = 12 + Math.random() * 22;
            var anim = b.animate([
              { transform: "translate(0px, 0px) rotate(-3deg)", opacity: 0.95 },
              { transform: "translate(" + sway + "px, -34vh) rotate(3deg)", opacity: 0.95, offset: 0.3 },
              { transform: "translate(" + (-sway) + "px, -68vh) rotate(-3deg)", opacity: 0.95, offset: 0.62 },
              { transform: "translate(" + sway * 0.5 + "px, -122vh) rotate(2deg)", opacity: 0.9 }
            ], {
              duration: 5200 + Math.random() * 1900,
              delay: Math.random() * 650,
              easing: "ease-out",
              fill: "forwards"
            });
            (function (p, a) {
              a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
            })(b, anim);
          }
        }

        function headlineBurst() {
          var layer = document.getElementById("headSparkles");
          for (var i = 0; i < 12; i++) {
            var s = document.createElement("span");
            s.className = "burst-spark";
            s.textContent = "✦";
            s.style.left = (4 + Math.random() * 92) + "%";
            s.style.top = (Math.random() * 92) + "%";
            s.style.fontSize = (13 + Math.random() * 15) + "px";
            layer.appendChild(s);
            var anim = s.animate([
              { transform: "scale(0.2)", opacity: 0 },
              { transform: "scale(1.25)", opacity: 1, offset: 0.4 },
              { transform: "scale(0.7)", opacity: 0 }
            ], { duration: 1300 + Math.random() * 700, delay: Math.random() * 350, easing: "ease-out", fill: "forwards" });
            (function (p, a) {
              a.onfinish = function () { if (p.parentNode) p.parentNode.removeChild(p); };
            })(s, anim);
          }
        }

        /* ---- the whole page throws the party ---- */
        function startParty() {
          if (partyOn) return;
          partyOn = true;
          document.body.classList.add("party");
          if (!REDUCED) {
            burst(3, 94, 26, 1);      /* left cannon */
            burst(97, 94, 26, -1);    /* right cannon */
            burst(50, 6, 30, 0);      /* centre fountain */
            riseBalloons(8);
            headlineBurst();
            sparkHop(42, 1150);
            setTimeout(function () { sparkHop(26, 950); }, 1350);
          }
          settleTimer = setTimeout(function () {
            document.body.classList.remove("party");
          }, 5400);
        }
        function endParty() {
          partyOn = false;
          if (settleTimer) { clearTimeout(settleTimer); settleTimer = null; }
          document.body.classList.remove("party");
          while (partyLayer.firstChild) partyLayer.removeChild(partyLayer.firstChild);
        }

        /* the card announces the wish by unhiding the wish panel, and a
           relight by the counter leaving ten: the page answers both */
        new MutationObserver(function () {
          if (!wishPanel.hidden && counter.textContent.trim() === "10 out of 10") startParty();
        }).observe(wishPanel, { attributes: true, attributeFilter: ["hidden"] });

        new MutationObserver(function () {
          var t = counter.textContent.trim();
          if (t === "10 out of 10") return;
          if (partyOn) { endParty(); return; }
          if (!cardZone.hidden && /^[1-9] out of 10$/.test(t)) sparkHop(9, 340);
        }).observe(counter, { childList: true, characterData: true, subtree: true });
      })();
    