/* The shop's app face (Dec 5, 2026 — Aaron's word the
 * same evening: more app like, less scrolling, side
 * scrolls on things). Two small jobs, both riding the
 * standing roads:
 *
 * THE RAILS: the Holiday Selection and the Clothing
 * shelf stand as side-scrolling rails (the CSS); their
 * arrow buttons slide the rail one card at a time.
 *
 * ONE SHELF AT A TIME, FROM THE DOOR: the chips (Dec 1)
 * already show one shelf at a time when tapped, but the
 * page OPENED on All — the whole 27,000-pixel scroll
 * Aaron named. Now the page opens on one shelf: the
 * Clothing shelf, which carries the Holiday Selection
 * first (the season's front of the shop), unless the
 * road in names a place — a #hash for a section opens
 * that section's shelf and lands on the section, so
 * every standing link into this page (the homepage's
 * shelf doors included) keeps its landing.
 */
(function () {
  "use strict";

  /* ---- the rails' arrows ---- */
  document.querySelectorAll("[data-rail-step]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var section = btn.closest("section");
      var rail = section && section.querySelector(".goods-rail");
      if (!rail) return;
      var card = rail.querySelector(".merch-card");
      var step = card ? card.getBoundingClientRect().width + 13 : 300;
      rail.scrollBy({
        left: step * Number(btn.getAttribute("data-rail-step") || 1),
        behavior: "smooth",
      });
    });
  });

  /* ---- the whole card is the road (single-road cards) ----
     The picture and the name are native links, and the form
     button is a native link; the card's bare ground (its
     words, its margins) is forwarded here: a tap that did
     not land on a link or a button follows the card's one
     road. (A stretched-link pseudo-element alone proved
     unreliable in this page's layered styles — measured in
     a browser, Dec 5, 2026 — so the bare ground rides this
     forwarder, and the native links carry everything else
     with no script at all.) */
  document.querySelectorAll(".merch-card--single").forEach(function (card) {
    var road = card.querySelector("a.merch-road") || card.querySelector("a.btn");
    if (!road) return;
    card.addEventListener("click", function (e) {
      if (e.target.closest("a, button")) return;
      window.open(road.getAttribute("href"), "_blank", "noopener");
    });
  });

  /* ---- one shelf from the door ---- */  function chipFor(group) {
    return document.querySelector('[data-chip-show="' + group + '"]');
  }
  function openShelf(group, section) {
    var chip = chipFor(group);
    if (chip) chip.click();
    if (section) {
      window.setTimeout(function () {
        section.scrollIntoView({ block: "start" });
      }, 60);
    }
  }
  function shelfOf(el) {
    var seat = el && el.closest ? el.closest("[data-chip]") : null;
    return seat ? seat.getAttribute("data-chip") : null;
  }

  /* On window load, not at parse: the chips module's own handlers
     stand by then, whichever order the scripts ran in. */
  function open() {
    var hash = (window.location.hash || "").replace(/^#/, "");
    if (hash) {
      var target = document.getElementById(hash);
      var group = shelfOf(target);
      if (target && group && group !== "head") {
        openShelf(group, target);
        return;
      }
      if (target) return; /* a head place: the door as it stands */
    }
    openShelf("clothing", null);
  }
  if (document.readyState === "complete") {
    open();
  } else {
    window.addEventListener("load", open);
  }
})();
