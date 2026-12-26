
  (function () {
    "use strict";
    /* The papers shelf stands whole in the HTML, its seals copied from
       the standing register, so this page and the papers room agree. */

    /* The typewriter: presentation over whole lines, stilled with
       motion. The head script has already veiled every line (the
       type-armed class); each line is unveiled in the same breath
       that empties it, so a line is never seen whole before it
       types, and the lines still waiting their turn stay veiled. */
    if (!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      var lines = document.querySelectorAll("[data-type]");
      var frame = document.querySelector(".type-frame");
      if (lines.length && frame && "IntersectionObserver" in window) {
        var started = false;
        var typeLine = function (i) {
          if (i >= lines.length) return;
          var span = lines[i].querySelector(".type-text");
          if (!span) { typeLine(i + 1); return; }
          var full = span.textContent;
          lines[i].classList.add("is-live");
          span.textContent = "";
          lines[i].classList.add("is-typing");
          var n = 0;
          /* The glowing wave, built as the line types: the last
             three characters brightest, the three before them
             softer, the four before those faintest, the rest in
             the line's normal dress. Each character rides the wave
             as the head passes, then settles behind it; a finished
             line is restored plain, no tier spans left standing. */
          var render = function () {
            var typed = full.slice(0, n);
            var head = Math.min(3, typed.length);
            var mid = Math.min(3, typed.length - head);
            var faint = Math.min(4, typed.length - head - mid);
            var doneAt = typed.length - head - mid - faint;
            span.textContent = "";
            if (doneAt > 0) span.appendChild(document.createTextNode(typed.slice(0, doneAt)));
            [[faint, "type-wave-1"], [mid, "type-wave-2"], [head, "type-wave-3"]].forEach(function (tier) {
              var part = typed.slice(doneAt, doneAt + tier[0]);
              doneAt += tier[0];
              if (!part) return;
              var s = document.createElement("span");
              s.className = tier[1];
              s.textContent = part;
              span.appendChild(s);
            });
          };
          /* The pace, eased twice on Aaron's word (Dec 7, 2026):
             42 ms a character, from 32 ms, itself eased from 24. */
          var timer = setInterval(function () {
            n += 1;
            render();
            if (n >= full.length) { clearInterval(timer); span.textContent = full; lines[i].classList.remove("is-typing"); typeLine(i + 1); }
          }, 42);
        };
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) { if (e.isIntersecting && !started) { started = true; typeLine(0); io.disconnect(); } });
        }, { threshold: 0.3 });
        io.observe(frame);
      }
    }

    /* The subtle pass: sections settle once as they arrive, the
       honest math's figures count to themselves once, and a shooting
       star crosses now and then. Every figure stands whole in the
       HTML for any reader who never runs the motion. */
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && "IntersectionObserver" in window) {
      var mathBox = document.querySelector(".math");
      if (mathBox) {
        /* The lines settle in order: each carries its own delay. */
        mathBox.querySelectorAll("p").forEach(function (p, pi) { p.style.setProperty("--d", pi); });
        /* Wrap the figures so they can count, tag by tag so the
           markup is never touched: a figure's span holds its own
           standing text, and the words never change. */
        var figRe = /\$\d[\d,]*(?:\.\d+)?|\d+(?:\.\d+)?(?=\s*(?:percent|cents))/g;
        mathBox.querySelectorAll("p:not(.small)").forEach(function (p) {
          p.innerHTML = p.innerHTML.split(/(<[^>]+>)/).map(function (seg) {
            if (seg.charAt(0) === "<") return seg;
            return seg.replace(figRe, function (m) {
              return '<span class="fig" data-v="' + m.replace(/[$,]/g, "") + '" data-p="' + (m.charAt(0) === "$" ? "$" : "") + '">' + m + "</span>";
            });
          }).join("");
        });
      }
      var countMath = function () {
        if (!mathBox) return;
        mathBox.querySelectorAll(".fig").forEach(function (s, i) {
          var target = parseFloat(s.getAttribute("data-v")), pre = s.getAttribute("data-p"), t0 = null;
          setTimeout(function () {
            var step = function (ts) {
              if (!t0) t0 = ts;
              var k = Math.min((ts - t0) / 1650, 1), e = 1 - Math.pow(1 - k, 3);
              s.textContent = pre + Math.round(target * e).toLocaleString("en-US");
              if (k < 1) requestAnimationFrame(step);
              else s.textContent = pre + target.toLocaleString("en-US");
            };
            requestAnimationFrame(step);
          }, i * 90);
        });
      };
      /* Blocks arrive once. One gate only: the top-level sections
         are the living layer's own staged reveal, so this pass arms
         only the inner blocks that layer does not claim, and a block
         too tall to ever meet the threshold is never hidden. */
      var rio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add("on");
          if (e.target === mathBox) countMath();
          rio.unobserve(e.target);
        });
      }, { threshold: 0.12 });
      document.querySelectorAll(".proof, main > h2, main > p, .want li, .steps, .math, .paper, .foot").forEach(function (el) {
        if (el.getBoundingClientRect().height > window.innerHeight * 2.5) return;
        el.classList.add("rv");
        rio.observe(el);
      });
      /* The shooting star: a rare pass, at no interval a reader
         can time, and never while the page is hidden. */
      var shoot = document.querySelector(".shoot");
      if (shoot) {
        var again = function () {
          setTimeout(function () {
            if (!document.hidden) { shoot.classList.remove("go"); void shoot.offsetWidth; shoot.classList.add("go"); }
            again();
          }, 18000 + Math.random() * 26000);
        };
        again();
      }
    }

    /* The tester standing (Dec 12, 2026): the count a visitor
       sees is read from the list itself, through the standing
       road, so the page never speaks a number the list does
       not keep. If the road does not answer, the line stands
       on its written words and names no number. */
    var paintStanding = function (s) {
      if (!s || typeof s.joined !== "number") return;
      var words;
      if (s.testerSeatsLeft <= 0) {
        words = "The thirteen tester seats stand filled. The founding price stands next.";
      } else if (s.joined === 0) {
        words = "The thirteen tester seats stand open.";
      } else {
        words = "Of the thirteen tester seats, " + s.joined + (s.joined === 1 ? " stands" : " stand") + " taken and " + s.testerSeatsLeft + " stand open.";
      }
      document.querySelectorAll(".wl-standing").forEach(function (el) { el.textContent = words; });
      /* The claim button settles from the same count (Dec 12,
         2026, 18:19 PST): when the seats stand filled, the
         button's place reads "Closed" and no entry opens. If
         the road does not answer, the button stands as
         written and the road's own answer governs a claim —
         the page never shows an open door the list has closed. */
      if (s.testerSeatsLeft <= 0) {
        document.querySelectorAll(".wl-open").forEach(function (btn) {
          btn.textContent = "Closed";
          btn.disabled = true;
        });
        document.querySelectorAll(".wl-form").forEach(function (f) { f.hidden = true; });
      }
    };
    fetch("/.netlify/functions/spatt-waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "standing" })
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) paintStanding(d.standing);
    }).catch(function () { /* the written line stands */ });

    /* The tester claim (Dec 12, 2026, 18:19 PST): both cards
       run the one road. The "Become a tester" button opens
       the email entry right there in the card — no page
       change, no popup — and "Claim my seat" speaks to the
       claim road, which answers with the taker's own place,
       or with the closed words when the seats stand filled. */
    document.querySelectorAll(".ask").forEach(function (card) {
      var open = card.querySelector(".wl-open");
      var form = card.querySelector(".wl-form");
      var say = card.querySelector(".wl-say");
      if (!open || !form || !say) return;
      open.addEventListener("click", function () {
        form.hidden = false;
        open.hidden = true;
        open.setAttribute("aria-expanded", "true");
        var email = form.querySelector("input[name=email]");
        if (email) email.focus();
      });
      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var email = form.querySelector("input[name=email]").value;
        var door = form.querySelector("input[name=door]").value;
        var btn = form.querySelector("button[type=submit]");
        say.className = "wl-say fine";
        say.textContent = "Claiming your seat…";
        btn.disabled = true;
        fetch("/.netlify/functions/spatt-waitlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "claim", email: email, door: door })
        }).then(function (r) { return r.json(); }).then(function (d) {
          btn.disabled = false;
          if (d && d.ok) {
            form.hidden = true;
            say.className = "wl-say is-joined";
            say.textContent = d.words || "You hold a tester seat.";
            paintStanding(d.standing);
            card.classList.add("is-lit");
          } else if (d && d.closed) {
            form.hidden = true;
            open.hidden = false;
            say.className = "wl-say fine";
            say.textContent = d.words;
            paintStanding(d.standing);
          } else {
            say.className = "wl-say is-error";
            say.textContent = (d && d.words) || "The list did not answer just now. Nothing was stored; try once more in a moment.";
          }
        }).catch(function () {
          btn.disabled = false;
          say.className = "wl-say is-error";
          say.textContent = "The list did not answer just now. Nothing was stored; try once more in a moment.";
        });
      });
    });
  })();
