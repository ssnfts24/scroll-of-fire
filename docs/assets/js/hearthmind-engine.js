/* The Hearthmind Engine page — the class, live on the whole page.
   The ten Sparks of the Hearthside School roam this whole page
   freely, the way Sparks do: each glides on its own slow beat from
   ground to ground across the page, rests a while, and wanders on.
   A tap on one tells its part in the experiment in the line-bar at
   the foot of the page; the bar opens only on a tap. No popups.
   A figure holds still while it is hovered or focused, so it can
   always be caught. Under reduced motion the class rests at its
   seats and does not wander. */
(function () {
  "use strict";
  var layer = document.querySelector("[data-engine-roam]");
  if (!layer) return;
  var bar = document.querySelector("[data-engine-linebar]");
  var barText = document.querySelector("[data-engine-linebar-text]");
  var barClose = document.querySelector("[data-engine-linebar-close]");
  var sparks = Array.prototype.slice.call(layer.querySelectorAll("[data-engine-spark]"));

  function showLine(btn) {
    sparks.forEach(function (b) { b.removeAttribute("data-active"); });
    btn.setAttribute("data-active", "true");
    if (barText) barText.textContent = btn.getAttribute("data-line") || "";
    if (bar) bar.hidden = false;
  }
  sparks.forEach(function (btn) {
    btn.addEventListener("click", function () { showLine(btn); });
  });
  if (barClose) {
    barClose.addEventListener("click", function () {
      if (bar) bar.hidden = true;
      sparks.forEach(function (b) { b.removeAttribute("data-active"); });
    });
  }

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return;

  /* The roam. Positions are percentages of the viewport, the layer
     being fixed to it. Each figure travels a leg at a slow, steady
     pace, rests, then chooses new ground a moderate wander away —
     never penned, never in a hurry. */
  var MIN_X = 10, MAX_X = 90, MIN_Y = 12, MAX_Y = 88;
  var SPEED = 2.1; /* viewport-percent per second */

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var movers = sparks.map(function (el, i) {
    var img = el.querySelector("img");
    if (img) img.style.animationDelay = (-i * 0.63) + "s";
    var x = parseFloat(el.getAttribute("data-x") || "50");
    var y = parseFloat(el.getAttribute("data-y") || "50");
    return {
      el: el,
      x: x, y: y,
      fromX: x, fromY: y, toX: x, toY: y,
      legMs: 0, legAt: 0,
      restMs: 600 + i * 700,
      held: false
    };
  });

  function newLeg(m, now) {
    var dx = (Math.random() * 2 - 1) * 55;
    var dy = (Math.random() * 2 - 1) * 45;
    var tx = clamp(m.x + dx, MIN_X, MAX_X);
    var ty = clamp(m.y + dy, MIN_Y, MAX_Y);
    if (Math.abs(tx - m.x) + Math.abs(ty - m.y) < 9) {
      tx = clamp(m.x + (dx >= 0 ? -30 : 30), MIN_X, MAX_X);
      ty = clamp(m.y + (dy >= 0 ? -22 : 22), MIN_Y, MAX_Y);
    }
    var dist = Math.sqrt((tx - m.x) * (tx - m.x) + (ty - m.y) * (ty - m.y));
    m.fromX = m.x; m.fromY = m.y;
    m.toX = tx; m.toY = ty;
    m.legMs = Math.max(1200, (dist / SPEED) * 1000);
    m.legAt = now;
    m.restMs = 0;
  }

  function smooth(t) { return t * t * (3 - 2 * t); }

  var last = null;
  function frame(ts) {
    if (last === null) last = ts;
    var now = ts;
    movers.forEach(function (m) {
      if (m.held) { m.legAt += (now - last); return; }
      if (m.restMs > 0) {
        m.restMs -= (now - last);
        if (m.restMs <= 0) newLeg(m, now);
        return;
      }
      var t = (now - m.legAt) / m.legMs;
      if (t >= 1) {
        m.x = m.toX; m.y = m.toY;
        m.restMs = 2200 + Math.random() * 3400;
      } else {
        var e = smooth(t);
        m.x = m.fromX + (m.toX - m.fromX) * e;
        m.y = m.fromY + (m.toY - m.fromY) * e;
      }
      m.el.style.left = m.x + "%";
      m.el.style.top = m.y + "%";
    });
    last = now;
    if (!document.hidden) requestAnimationFrame(frame);
    else setTimeout(function () { requestAnimationFrame(frame); }, 500);
  }

  movers.forEach(function (m) {
    ["pointerenter", "focus"].forEach(function (ev) {
      m.el.addEventListener(ev, function () { m.held = true; });
    });
    ["pointerleave", "blur"].forEach(function (ev) {
      m.el.addEventListener(ev, function () { m.held = false; });
    });
  });

  requestAnimationFrame(frame);
})();
