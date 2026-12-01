/*
 * Sphere polish (Nov 30, 2026) — the Moon labels' holographic light.
 *
 * Aaron's word: the Sphere should vividly and visually show all
 * its details, "even holographic like displays. Let's do that
 * for the moon labels. Polish up the sphere and everything that
 * relates to it."
 *
 * The label manager owns each Moon label's place, form, and
 * words; this module owns only the light. For every standing
 * Moon label it sets one custom property, --holo-shift, from
 * where the label stands around the stage's centre, so the
 * spectral sheen dressed into sphere-armillary.css sits at a
 * different seat on every plate and travels as the Sphere
 * turns — the light is a function of the label's bearing, not
 * an animation. It also marks today's Moon's label
 * (data-holo-today) from the canonical coordinate the page
 * already carries (SOFCurrentTemporalCoordinate.remnant13Moons),
 * so today reads apart from the selected Moon at a glance.
 *
 * Presentation only: no label is moved, resized, renamed, or
 * hidden here; no record is read or written; the day still
 * comes from the one canonical line. The work runs only when
 * the labels' layer changes — a MutationObserver schedules a
 * single rAF pass — and at rest it costs nothing.
 */
(function () {
  "use strict";

  var layer = null;
  var scheduled = false;
  var lastShift = new WeakMap();

  function todayMoon() {
    var c = window.SOFCurrentTemporalCoordinate;
    var moon = c && c.remnant13Moons && c.remnant13Moons.moon;
    return Number.isInteger(moon) ? moon : null;
  }

  function pass() {
    scheduled = false;
    if (!layer) return;
    var labels = layer.querySelectorAll(".sphere-moon-label");
    if (!labels.length) return;
    var box = layer.getBoundingClientRect();
    if (!box.width || !box.height) return;
    var cx = box.left + box.width / 2;
    var cy = box.top + box.height / 2;
    var today = todayMoon();
    labels.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      var dx = r.left + r.width / 2 - cx;
      var dy = r.top + r.height / 2 - cy;
      if (dx || dy) {
        var shift = (Math.atan2(dy, dx) / (Math.PI * 2) + 0.5) * 100;
        var prev = lastShift.get(el);
        if (prev === undefined || Math.abs(prev - shift) >= 0.4) {
          lastShift.set(el, shift);
          el.style.setProperty("--holo-shift", shift.toFixed(1) + "%");
        }
      }
      var isToday = today !== null && Number(el.getAttribute("data-moon")) === today;
      if (isToday && el.getAttribute("data-holo-today") !== "true") {
        el.setAttribute("data-holo-today", "true");
      } else if (!isToday && el.hasAttribute("data-holo-today")) {
        el.removeAttribute("data-holo-today");
      }
    });
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(pass);
  }

  function attach() {
    layer = document.getElementById("sphere-moon-labels");
    if (!layer) return false;
    var observer = new MutationObserver(schedule);
    observer.observe(layer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["style", "class", "data-label-form", "data-moon"]
    });
    window.addEventListener("resize", schedule);
    window.addEventListener("sof:temporal-cursor-ready", schedule);
    schedule();
    return true;
  }

  if (!attach()) {
    var bootObserver = new MutationObserver(function () {
      if (attach()) bootObserver.disconnect();
    });
    bootObserver.observe(document.documentElement, { childList: true, subtree: true });
    // The layer stands with the instrument; if it is somehow
    // never built, stop watching after the page has settled.
    window.setTimeout(function () { bootObserver.disconnect(); }, 60000);
  }
})();
