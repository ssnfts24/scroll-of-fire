
    (function () {
      "use strict";
      /* Aaron, Nov 29, 2026: "Remove the pop up web download" —
       * and "the pop up web installer needs to go." This page
       * carries no install prompt machinery at all — no prompt()
       * call, no install banner — and the browser's own install
       * event is met and declined site-wide in site.js, so no
       * install sheet surfaces uninvited here either. Installing
       * stays where it belongs: the browser's own menu, by the
       * steps above. The only script left here notices when the
       * page is already running installed. */
      var standing = document.getElementById("install-standing");
      var standalone = window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;
      if (standalone && standing) standing.hidden = false;
    })();
  