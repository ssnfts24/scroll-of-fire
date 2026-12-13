/* The Hearthmind Engine page — the class on stage.
   The ten Sparks of the Hearthside School stand in their own stage,
   each in its own seat space, gliding on quiet ground inside its own
   cell of the stage and never over the page's words. A tap on one
   shows its line in the line-bar beneath the stage. No popups.
   Under reduced motion the class rests at its seats. */
(function () {
  "use strict";
  var stage = document.querySelector("[data-engine-stage]");
  if (!stage) return;
  var bar = document.querySelector("[data-engine-linebar]");
  var sparks = Array.prototype.slice.call(stage.querySelectorAll("[data-engine-spark]"));

  function showLine(btn) {
    sparks.forEach(function (b) { b.removeAttribute("data-active"); });
    btn.setAttribute("data-active", "true");
    if (bar) bar.textContent = btn.getAttribute("data-line") || "";
  }
  sparks.forEach(function (btn) {
    btn.addEventListener("click", function () { showLine(btn); });
  });

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  /* Each figure roams inside its own cell: the stage is divided by the
     seats the figures start in, and a figure drifts a short way from
     its seat and back, on its own slow beat. */
  var movers = sparks.map(function (el, i) {
    return {
      el: el,
      homeX: parseFloat(el.getAttribute("data-x") || "0"),
      homeY: parseFloat(el.getAttribute("data-y") || "0"),
      phase: (i * 1.37) % (Math.PI * 2),
      speed: 0.00016 + (i % 5) * 0.00002,
      reach: 2.2 + (i % 3) * 0.7
    };
  });

  var start = null;
  function frame(ts) {
    if (start === null) start = ts;
    var t = ts - start;
    movers.forEach(function (m) {
      var a = m.phase + t * m.speed * Math.PI * 2;
      var dx = Math.cos(a) * m.reach;
      var dy = Math.sin(a * 0.9 + m.phase) * m.reach * 0.55;
      m.el.style.left = (m.homeX + dx) + "%";
      m.el.style.top = (m.homeY + dy) + "%";
    });
    if (!document.hidden) requestAnimationFrame(frame);
    else setTimeout(function () { requestAnimationFrame(frame); }, 500);
  }
  requestAnimationFrame(frame);
})();
