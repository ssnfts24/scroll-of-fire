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
 * It is an appearance, not a popup: nothing modal, nothing blocking.
 * The whole moment, figure and line together, is one link to the
 * party page, so a tap on the Spark itself arrives at the offering
 * too (the first build left only the words tappable, and a tap on
 * the Spark fell through to the page: Aaron's report, Dec 5, 2026).
 * The figure is the offering's own greeter, grown from the seat
 * seed by the one hat road (spark-birthday-core), the same drawing
 * the maker and the party use. The drawing is best-effort: if it
 * cannot be made, the moment still comes out and the line still
 * offers, rather than the whole thing dying in silence. Nothing
 * here reads or writes any storage, and nothing here reads a
 * Spark record.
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
    var root = document.getElementById("birthdaySparkMoment");
    if (!root) return;

    /* The greeter and its confetti are drawn best-effort. The line
     * stands in the page's own HTML, so if the hat road is missing
     * or the drawing fails, the moment still comes out and the
     * offering still stands, instead of nothing happening at all. */
    try {
      var Core = window.SparkCompanion;
      var Bday = window.SparkBirthday;
      var figure = document.getElementById("birthdaySparkFigure");
      var confetti = document.getElementById("birthdaySparkConfetti");
      var greeter = Core && Bday && figure ? Core.generate(Bday.SEAT_SEED) : null;
      if (greeter) {
        figure.innerHTML = Bday.hostFigure(Core, greeter, "#e2543e", "#e8e2d0");
      }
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
    } catch (err) {
      /* The drawing failed. The line still offers. */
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

    /* Two seats share the moment's corner, and the moment lifts
     * clear of both, measured from the seats themselves rather
     * than guessed. The home page keeps a fixed path rail along
     * the bottom (.le-rail); when it truly sits at the bottom of
     * the screen, the moment rises above it. The visitor's own
     * Spark ember (.spark-ember-host) stands at the same bottom
     * right corner at much the same height, and the first build
     * lifted only for the rail, so the ember sat on the line's
     * last word (Aaron's report, Dec 5, 2026). When the ember
     * stands in the bottom band, the moment rises above it too,
     * and whichever seat stands taller sets the lift. */
    function liftClear() {
      var lift = 0;
      var rail = document.querySelector(".le-rail");
      if (rail) {
        var railRect = rail.getBoundingClientRect();
        var railAtBottom = Math.abs(railRect.bottom - window.innerHeight) <= 2;
        if (railAtBottom && railRect.height > 0) {
          lift = Math.max(lift, Math.ceil(railRect.height) + 20);
        }
      }
      var ember = document.querySelector(".spark-ember-host");
      if (ember) {
        var emberRect = ember.getBoundingClientRect();
        var emberInBand = emberRect.height > 0 && emberRect.width > 0 &&
          emberRect.top > window.innerHeight - 240 && emberRect.bottom <= window.innerHeight + 2;
        if (emberInBand) {
          lift = Math.max(lift, Math.ceil(window.innerHeight - emberRect.top) + 12);
        }
      }
      if (lift > 0) {
        root.style.bottom = lift + "px";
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
