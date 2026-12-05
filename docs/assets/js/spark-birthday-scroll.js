"use strict";

/*
 * The Birthday Spark's scroll moment on the home page.
 *
 * Aaron's shape for it (Dec 5, 2026): the Birthday Spark was sitting
 * in the About room of the Companions page under a long explanation.
 * Some things sell themselves. Now, when a visitor has scrolled a
 * little way down the home page, the Spark comes out partying at
 * its corner seat, wearing its party hat, confetti falling, beside
 * one short line that leads to the party page. When the visitor
 * keeps scrolling, it goes away. Once per page load.
 *
 * It is an appearance, not a popup: nothing modal, nothing blocking,
 * no pointer events except on the line itself. The figure is the
 * offering's own greeter, grown from the seat seed by the one hat
 * road (spark-birthday-core), the same drawing the maker and the
 * party use. Nothing here reads or writes any storage, and nothing
 * here reads a Spark record.
 */
(function () {
  /* The two scroll marks, in pixels of window scroll. SHOW_AT is a
   * little way down, just past the opening. GONE_AT is a good
   * scroll further: the visitor kept going, so the Spark leaves. */
  var SHOW_AT = 300;
  var GONE_AT = 1100;

  var CONFETTI_COLOURS = ["#e2543e", "#e8e2d0", "#d9a94f", "#7fb069", "#5b8e7d", "#f2c14e"];
  var CONFETTI_COUNT = 12;

  function init() {
    var Core = window.SparkCompanion;
    var Bday = window.SparkBirthday;
    var root = document.getElementById("birthdaySparkMoment");
    var figure = document.getElementById("birthdaySparkFigure");
    var confetti = document.getElementById("birthdaySparkConfetti");
    if (!Core || !Bday || !root || !figure) return;

    var greeter = Core.generate(Bday.SEAT_SEED);
    if (!greeter) return;
    figure.innerHTML = Bday.hostFigure(Core, greeter, "#e2543e", "#e8e2d0");

    if (confetti) {
      for (var i = 0; i < CONFETTI_COUNT; i++) {
        var piece = document.createElement("i");
        piece.style.left = (8 + Math.random() * 76) + "px";
        piece.style.background = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
        piece.style.setProperty("--x", Math.round(Math.random() * 36 - 18) + "px");
        piece.style.setProperty("--d", (Math.random() * 1.6).toFixed(2) + "s");
        piece.style.setProperty("--t", (1.9 + Math.random() * 1.3).toFixed(2) + "s");
        confetti.appendChild(piece);
      }
    }

    /* State for this page load only: waiting, shown, gone.
     * Gone is final. A load that starts already scrolled past
     * GONE_AT (a restored scroll, an anchor jump) never shows it. */
    var state = window.scrollY >= GONE_AT ? "gone" : "waiting";
    var ticking = false;
    var watch = null;

    /* On a first visit the presence layer stands its meeting
     * (.spark-encounter) over the page, and the site's own code
     * defers to it. The moment does the same: it waits while the
     * meeting stands, and comes out once the meeting has closed
     * and the scroll is still inside its window. */
    function encounterUp() {
      return !!document.querySelector(".spark-encounter");
    }

    function stopWatching() {
      window.removeEventListener("scroll", onScroll);
      if (watch) { window.clearInterval(watch); watch = null; }
    }

    /* The home page keeps a fixed path rail along the bottom on
     * small screens (.le-rail). Like the Spark's own furniture in
     * the presence layer, the moment lifts clear of it, measured
     * from the rail itself rather than guessed, and only where
     * the rail truly sits at the bottom of the screen. */
    function liftClear() {
      var rail = document.querySelector(".le-rail");
      if (!rail) return;
      var rect = rail.getBoundingClientRect();
      var atBottom = Math.abs(rect.bottom - window.innerHeight) <= 2;
      if (atBottom && rect.height > 0) {
        root.style.bottom = (Math.ceil(rect.height) + 20) + "px";
      }
    }

    function show() {
      state = "shown";
      if (watch) { window.clearInterval(watch); watch = null; }
      liftClear();
      root.hidden = false;
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          root.classList.add("is-in");
        });
      });
    }

    function leave() {
      state = "gone";
      root.classList.remove("is-in");
      window.setTimeout(function () { root.hidden = true; }, 480);
      stopWatching();
    }

    function check() {
      ticking = false;
      if (state === "waiting") {
        if (window.scrollY >= GONE_AT) {
          state = "gone";
          stopWatching();
        } else if (window.scrollY >= SHOW_AT && !encounterUp()) {
          show();
        } else if (window.scrollY >= SHOW_AT && !watch) {
          /* The meeting stands over the page. Keep a gentle watch
           * so the moment can come out when the meeting closes. */
          watch = window.setInterval(check, 800);
        }
      } else if (state === "shown" && (window.scrollY >= GONE_AT || window.scrollY < 60)) {
        leave();
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(check);
      }
    }

    if (state !== "gone") {
      window.addEventListener("scroll", onScroll, { passive: true });
      check();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
