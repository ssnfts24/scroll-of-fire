/* Lazy stylesheet promotion (CSP cure, Dec 25, 2026): replaces the inline
 * onload="this.media='all'" handler that used to sit on the lazy
 * <link media="print" data-lazy-css> tag. This file is loaded immediately
 * after that link; it promotes the stylesheet to media="all" once it has
 * loaded, exactly as the inline handler did. */
(function () {
  var link = document.currentScript.previousElementSibling;
  if (!link || link.tagName !== "LINK") {
    link = document.querySelector("link[data-lazy-css]");
  }
  if (!link) return;
  var promote = function () { link.media = "all"; };
  if (link.sheet) { promote(); return; }
  link.addEventListener("load", promote);
})();
