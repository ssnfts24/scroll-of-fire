/* The shop's shelf chips (Dec 1, 2026): one shelf at a time,
 * in place — no reload, no anchor jump. The hero and the
 * Buy-today strip stand under every chip; each other section
 * carries a data-chip group and shows only under its chip
 * (or under All). Aaron's direction: kill the scroll — the
 * whole catalogue at a glance, one shelf on one screen. */
(function () {
  "use strict";
  var buttons = document.querySelectorAll("[data-chip-show]");
  if (!buttons.length) return;
  var sections = document.querySelectorAll("[data-chip]");
  function show(group) {
    document.body.setAttribute("data-chip-active", group);
    buttons.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-chip-show") === group ? "true" : "false");
    });
    sections.forEach(function (sec) {
      var g = sec.getAttribute("data-chip");
      sec.hidden = !(group === "all" || g === "head" || g === group);
    });
  }
  buttons.forEach(function (b) {
    b.addEventListener("click", function () { show(b.getAttribute("data-chip-show")); });
  });
})();
