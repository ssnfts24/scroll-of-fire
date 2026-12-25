
      (function () {
        "use strict";
        /* The typewriter, at the site standard (PR #523; Aaron,
           Dec 7, 2026: every advertisement that types out is the
           same): presentation over whole lines, stilled with motion.
           The head script has already veiled every line (the
           type-armed class); each line is unveiled in the same breath
           that empties it, so a line is never seen whole before it
           types, and the lines still waiting their turn stay veiled. */
        if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        var lines = document.querySelectorAll("#spatt-spotlight [data-spatt-type]");
        var frame = document.querySelector("#spatt-spotlight .spatt-type-frame");
        if (!lines.length || !frame || !("IntersectionObserver" in window)) return;
        var started = false;
        function typeLine(i) {
          if (i >= lines.length) return;
          var p = lines[i];
          var span = p.querySelector(".spatt-type-text");
          if (!span) { typeLine(i + 1); return; }
          var full = span.textContent;
          p.classList.add("is-live");
          span.textContent = "";
          p.classList.add("is-typing");
          var n = 0;
          /* The glowing wave, built as the line types: the last
             three characters brightest, the three before them
             softer, the four before those faintest, the rest in
             the line's normal dress. Each character rides the wave
             as the head passes, then settles behind it; a finished
             line is restored plain, no tier spans left standing. */
          function render() {
            var typed = full.slice(0, n);
            var head = Math.min(3, typed.length);
            var mid = Math.min(3, typed.length - head);
            var faint = Math.min(4, typed.length - head - mid);
            var doneAt = typed.length - head - mid - faint;
            span.textContent = "";
            if (doneAt > 0) span.appendChild(document.createTextNode(typed.slice(0, doneAt)));
            [[faint, "spatt-type-wave-1"], [mid, "spatt-type-wave-2"], [head, "spatt-type-wave-3"]].forEach(function (tier) {
              var part = typed.slice(doneAt, doneAt + tier[0]);
              doneAt += tier[0];
              if (!part) return;
              var s = document.createElement("span");
              s.className = tier[1];
              s.textContent = part;
              span.appendChild(s);
            });
          }
          /* The pace, at the standard: 42 ms a character. */
          var timer = setInterval(function () {
            n += 1;
            render();
            if (n >= full.length) {
              clearInterval(timer);
              span.textContent = full;
              p.classList.remove("is-typing");
              typeLine(i + 1);
            }
          }, 42);
        }
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting && !started) {
              started = true;
              typeLine(0);
              io.disconnect();
            }
          });
        }, { threshold: 0.3 });
        io.observe(frame);
      })();
    