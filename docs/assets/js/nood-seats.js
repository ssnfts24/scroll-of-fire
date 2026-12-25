"use strict";

/*
 * The Noods' seats: the glue (Dec 23, 2026).
 *
 * A seat is a small element on a page that names a Nood seed
 * (data-nood-seed). This glue grows the Nood by the one seed
 * road (nood-companion.js) and stands its figure in the seat.
 * The seat's caption: the elder's name, kind, and own line,
 * stands in the page's HTML, so if the drawing cannot be made
 * the seat still speaks, rather than the whole thing dying in
 * silence. A folk seat (data-nood-folk) takes its spoken name
 * from the seed itself, filled in here.
 *
 * The figure's act: the element behaving: is carried by the
 * seat's dress (nood-seats.css), keyed by the kind class this
 * glue adds. Nothing here reads or writes any storage, and
 * nothing here reads a Spark record: a Nood carries none.
 */
(function () {
  function init() {
    var seats = document.querySelectorAll("[data-nood-seed]");
    if (!seats.length) return;
    var Core = window.NoodCompanion;
    if (!Core) return;
    seats.forEach(function (seat) {
      try {
        var nood = Core.generate(seat.getAttribute("data-nood-seed"));
        if (!nood) return;
        seat.innerHTML = Core.renderSVG(nood, { shield: seat.getAttribute("data-nood-shield") === "true" });
        seat.classList.add("nood-kind-" + nood.kind.id);
        if (nood.guardian) seat.classList.add("nood-guardian");
        var host = seat.closest(".nood-seat");
        if (host) host.classList.add("nood-kind-" + nood.kind.id);
        if (seat.hasAttribute("data-nood-folk")) {
          var nameEl = document.querySelector('[data-nood-name-for="' + seat.getAttribute("data-nood-seed") + '"]');
          if (nameEl) nameEl.textContent = nood.seedName;
        }
        /* A Nood answers touch (Dec 25, 2026, the Seed Life
         * ruling): a tap on his figure is answered with a nod,
         * at once, over his kind's own gait. Under reduced
         * motion he stands whole and still, as before. */
        var reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
        if (!reduced) {
          seat.style.cursor = "pointer";
          seat.addEventListener("pointerdown", function () {
            var host2 = seat.closest(".nood-seat") || seat;
            host2.classList.remove("nood-answering");
            void host2.offsetWidth;
            host2.classList.add("nood-answering");
            window.setTimeout(function () { host2.classList.remove("nood-answering"); }, 950);
          });
        }
      } catch (err) {
        /* The drawing failed. The seat's caption still speaks. */
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
