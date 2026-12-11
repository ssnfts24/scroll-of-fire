/* Living nav — collapsible travel bar (Dec 11, 2026).
 * Progressive enhancement only: without JS the room links simply
 * show. With JS each [data-living-nav] bar becomes collapsible,
 * collapsed by default, behind its House-Mark toggle. */
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll("[data-living-nav]").forEach(function (nav) {
    var toggle = nav.querySelector(".living-nav-toggle");
    if (!toggle) return;
    nav.classList.add("is-collapsible");
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close the menu" : "Open the menu");
    });
  });
});
