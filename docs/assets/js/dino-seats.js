"use strict";

/*
 * The Dinos' seats: the glue, and the roaming (Dec 23, 2026).
 *
 * A seat is a small element on a page that names a Dino seed
 * (data-dino-seed). This glue grows the Dino by the one seed
 * road (dino-companion.js) and stands its figure in the seat.
 * The seat's caption (its name, its world and Moon, its temper)
 * stands in the page's HTML, so if the drawing cannot be made
 * the seat still speaks, rather than the whole thing dying in
 * silence. Nothing here reads or writes any storage, and
 * nothing here reads a Spark record: a Dino carries none.
 *
 * The roaming law is Aaron's, Dec 23, 2026: "Make the
 * dinosaurs roam in a way they never appear in the same spot."
 * An ambient seat (class dino-ambient) names its anchor
 * (data-dino-anchor) and its behaviour (data-dino-behaviour:
 * doze, watch, pace, preen, peek). Its spots stand along the
 * anchor's edge. The ORDER it visits them is drawn from the
 * seed's own stream (the companion's FNV-1a and mulberry32),
 * salted with this visit's nonce, so the road differs every
 * visit; the order is a shuffle, so no spot follows itself;
 * and when a round is walked, a new shuffle is drawn whose
 * first spot is never the spot just left. No fixed loop exists
 * for a visitor to learn. Under reduced motion the Dino stands
 * in one true still frame at the first spot the stream deals.
 */
(function () {
  var PACE_DELAY = { measured: 9000, breathe: 12000, creep: 14000, chase: 7000 };

  function grow(Core, el, height) {
    var fig = Core.generate(el.getAttribute("data-dino-seed"));
    if (!fig) return null;
    var svg = Core.renderSVG(fig, { height: height });
    el.innerHTML = el.classList.contains("dino-ambient")
      ? '<span class="dino-figure">' + svg + "</span>" : svg;
    el.classList.add("dino-gait-" + fig.gait);
    el.style.setProperty("--dino-pulse", (1 / fig.pulseRate).toFixed(2) + "s");
    var host = el.closest(".dino-seat");
    if (host) {
      host.classList.add("dino-gait-" + fig.gait);
      host.style.setProperty("--dino-pulse", (1 / fig.pulseRate).toFixed(2) + "s");
    }
    return fig;
  }

  function shuffledOrder(count, stream) {
    var order = [];
    for (var i = 0; i < count; i++) order.push(i);
    for (var j = count - 1; j > 0; j--) {
      var k = Math.floor(stream() * (j + 1));
      var t = order[j]; order[j] = order[k]; order[k] = t;
    }
    return order;
  }

  function spotsFor(anchor, el, behaviour) {
    var rect = anchor.getBoundingClientRect();
    if (!rect.width && !rect.height) return [];
    var docX = rect.left + window.scrollX, docY = rect.top + window.scrollY;
    var w = el.offsetWidth, h = el.offsetHeight;
    var spots = [], i, f;
    if (behaviour === "peek") {
      var edges = ["left", "right"];
      var fracs = [0.18, 0.5, 0.82];
      for (i = 0; i < edges.length; i++) {
        for (var j = 0; j < fracs.length; j++) {
          f = fracs[j];
          spots.push({
            edge: edges[i],
            left: edges[i] === "left" ? docX - w * 0.3 : docX + rect.width - w * 0.7,
            top: docY + f * rect.height - h * 0.35
          });
        }
      }
    } else {
      var perch = [0.05, 0.23, 0.41, 0.59, 0.77, 0.95];
      for (i = 0; i < perch.length; i++) {
        f = perch[i];
        spots.push({ edge: "top", left: docX + f * rect.width - w / 2, top: docY - h + 8 });
      }
    }
    return spots;
  }

  function seatAmbient(Core, el, reduced) {
    var fig = grow(Core, el, 84);
    if (!fig) return;
    var anchor = document.querySelector(el.getAttribute("data-dino-anchor"));
    if (!anchor) { el.style.display = "none"; return; }
    var behaviour = el.getAttribute("data-dino-behaviour") || "watch";
    el.classList.add("dino-behaviour-" + behaviour);
    document.body.appendChild(el);

    var nonce = String(Math.floor((window.performance && performance.timeOrigin) || Date.now()));
    var stream = Core.mulberry32(Core.hashString(fig.seed + ":roam:" + nonce));
    var spots = spotsFor(anchor, el, behaviour);
    if (!spots.length) { el.style.display = "none"; return; }
    var order = shuffledOrder(spots.length, stream);
    var step = 0, current = -1, timer = null;

    function place(idx) {
      var spot = spots[order[idx]];
      current = order[idx];
      el.style.left = Math.round(spot.left) + "px";
      el.style.top = Math.round(spot.top) + "px";
      el.classList.toggle("dino-peek-from-left", spot.edge === "left");
      el.classList.toggle("dino-peek-from-right", spot.edge === "right");
    }

    function next() {
      step++;
      if (step >= order.length) {
        var last = current;
        do { order = shuffledOrder(spots.length, stream); } while (spots.length > 1 && order[0] === last);
        step = 0;
      }
      place(step);
      timer = setTimeout(next, (PACE_DELAY[fig.gait] || 9000) * (0.75 + stream() * 0.5));
    }

    place(0);

    /* The spots are dealt from the anchor's measure at birth,
     * but a page's head is still settling then: fonts land,
     * bars above the anchor find their height, and a spot
     * dealt from the unsettled measure stands where the page
     * no longer is (the Companions cure, Dec 25, 2026: the
     * Star-Voyager stood a full figure-height into the lede
     * because the strip above his anchor shrank after his
     * spots were dealt). So the ground is re-weighed as the
     * page settles: at load, when the fonts land, and on
     * resize, and the Dino steps to the same spot's true
     * place. The order he walks is untouched: same shuffle,
     * same stream, only the ground made honest. */
    function reweigh() {
      var fresh = spotsFor(anchor, el, behaviour);
      if (fresh.length === spots.length) {
        spots = fresh;
        var idx = order.indexOf(current);
        if (idx > -1) {
          var spot = spots[current];
          el.style.left = Math.round(spot.left) + "px";
          el.style.top = Math.round(spot.top) + "px";
        }
      }
    }

    if (document.readyState === "complete") reweigh();
    else window.addEventListener("load", reweigh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reweigh);

    if (reduced || spots.length < 2) return;
    timer = setTimeout(next, (PACE_DELAY[fig.gait] || 9000) * (0.75 + stream() * 0.5));

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(reweigh, 250);
    });
  }

  function init() {
    var Core = window.DinoCompanion;
    if (!Core) return;
    var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    document.querySelectorAll("[data-dino-seed]:not(.dino-ambient)").forEach(function (seat) {
      try { grow(Core, seat, 150); } catch (err) { /* the caption still speaks */ }
    });
    document.querySelectorAll(".dino-ambient[data-dino-seed]").forEach(function (seat) {
      try { seatAmbient(Core, seat, reduced); } catch (err) { seat.style.display = "none"; }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
