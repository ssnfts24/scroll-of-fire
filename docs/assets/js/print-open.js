/* Print/open buttons (CSP cure, Dec 25, 2026): replaces the inline onclick
 * handlers on the downloads-archive print buttons. A button carrying
 * data-print-open="<page>" opens that page and then the print dialog,
 * exactly as the inline handler did. */
(function () {
  var buttons = document.querySelectorAll("[data-print-open]");
  Array.prototype.forEach.call(buttons, function (btn) {
    btn.addEventListener("click", function () {
      window.open(btn.getAttribute("data-print-open"));
      window.print();
    });
  });
})();
