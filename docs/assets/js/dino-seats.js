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

  /* The sketched figure's road (Dec 25, 2026, the Seed Life
   * ruling's first application). The house's dinos are the real
   * sketched nine: each seat's figure is that Dino's own front
   * as it stands in his house sheet, whose front is the NFT
   * original itself, lifted pixel-for-pixel (the sheets' own
   * records, Dec 20, 2026; the Wizard's front was lifted from
   * his NFT original by the same dark-outline-wall road, his
   * sheet being a restyled turnaround. That road lost
   * his head's sage to darkness, so on Jan 1, 2027, on
   * Aaron's word, his figure was re-struck from the NFT
   * original itself by azure segmentation, the NFT's own
   * pixels, his sage restored: see the paper
   * site-dino-cure-2027-01-01.md). The assets stand at
   * assets/media/dino-<token>-<slug>-sketch.webp; the road to
   * them is derived from this script's own address on the page,
   * so every seat, the door's King first, the Sphere rim's
   * Ranger (whose page is R1.7-protected and is NOT edited by
   * this strike) included, is reached from outside its page.
   * The seed still governs the seat: the record the seed grows
   * deals the pulse, the gait, and the acts, and if the sketched
   * figure cannot be fetched the seed-grown drawing stands in
   * its place, so a seat never stands empty. */
  /* The sketched figures' cache mark (Jan 1, 2027, the
   * Wizard cure): a cured figure must reach returning
   * visitors instead of a cached copy of the figure it
   * replaces, so the asset road carries a version mark,
   * bumped whenever a figure is re-struck. */
  var SKETCH_VERSION = "20270101-1";

  function sketchURL(fig) {
    var script = document.querySelector('script[src*="dino-seats.js"]');
    var base = "assets/";
    if (script) {
      var src = script.getAttribute("src") || "";
      var cut = src.indexOf("assets/");
      if (cut > -1) base = src.slice(0, cut) + "assets/";
    }
    return base + "media/dino-" + fig.token + "-" + fig.seed.split("-")[2] +
      "-sketch.webp?v=" + SKETCH_VERSION;
  }

  function grow(Core, el, height) {
    var fig = Core.generate(el.getAttribute("data-dino-seed"));
    if (!fig) return null;
    var svg = Core.renderSVG(fig, { height: height });
    var drawn = '<img class="dino-sketch" src="' + sketchURL(fig) + '" alt="" ' +
      'data-seed="' + fig.seed + '" data-token="' + fig.token + '">';
    el.innerHTML = el.classList.contains("dino-ambient")
      ? '<span class="dino-figure">' + drawn + "</span>" : drawn;
    var img = el.querySelector("img.dino-sketch");
    if (img) {
      img.addEventListener("error", function () {
        el.innerHTML = el.classList.contains("dino-ambient")
          ? '<span class="dino-figure">' + svg + "</span>" : svg;
      });
    }
    el.classList.add("dino-gait-" + fig.gait);
    el.style.setProperty("--dino-pulse", (1 / fig.pulseRate).toFixed(2) + "s");
    var host = el.closest(".dino-seat");
    if (host) {
      host.classList.add("dino-gait-" + fig.gait);
      host.style.setProperty("--dino-pulse", (1 / fig.pulseRate).toFixed(2) + "s");
    }
    return fig;
  }

  /* A standing Dino is about his business, and answers touch
   * (Dec 25, 2026, the Seed Life ruling). His acts are his
   * record's own four (dino-companion.js); the glue deals them
   * one at a time from his seed's stream at his own idle
   * offset, each act carried as a motion class on his seat
   * (dino-seats.css). A tap on his figure is answered with a
   * bow, at once. Ambient seats keep their roaming road and
   * stay click-transparent at the page's edges; the standing
   * seats, the door's King at their head, hold their ground
   * and live on it. Under reduced motion none of this runs:
   * the figure stands whole in one true frame. */
  function liveStanding(Core, el, fig, reduced) {
    if (reduced || !fig) return;
    var host = el.closest(".dino-seat") || el;
    var stream = Core.mulberry32(Core.hashString(fig.seed + ":business"));
    var actIndex = Math.floor(stream() * fig.acts.length);
    function dealAct() {
      for (var i = 0; i < fig.acts.length; i++) {
        host.classList.remove("dino-act-" + i);
      }
      host.classList.add("dino-act-" + actIndex);
      host.setAttribute("data-dino-act", fig.acts[actIndex]);
      actIndex = (actIndex + 1 + Math.floor(stream() * (fig.acts.length - 1))) % fig.acts.length;
      window.setTimeout(dealAct, 5200 + stream() * 4600);
    }
    dealAct();
    el.addEventListener("pointerdown", function () {
      host.classList.remove("dino-answering");
      void host.offsetWidth;
      host.classList.add("dino-answering");
      window.setTimeout(function () { host.classList.remove("dino-answering"); }, 950);
    });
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
      try {
        var fig = grow(Core, seat, 150);
        liveStanding(Core, seat, fig, reduced);
      } catch (err) { /* the caption still speaks */ }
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
