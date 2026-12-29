
    (function () {
      function $(sel) { return document.querySelector(sel); }
      function scrollBehavior() {
        return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
      }
      function pressUntil(controlSel, isOpen) {
        var tries = 0;
        (function attempt() {
          var control = $(controlSel);
          if (control) control.click();
          if (isOpen()) return;
          tries += 1;
          if (tries < 10) window.setTimeout(attempt, 500);
        })();
      }
      function bindDoors() {
        var row = $(".sphere-doors-row");
        if (!row || row.dataset.sphereDoorsBound) return;
        row.dataset.sphereDoorsBound = "1";
        row.addEventListener("click", function (event) {
          var btn = event.target && event.target.closest ? event.target.closest("[data-sphere-door]") : null;
          if (!btn) return;
          var door = btn.getAttribute("data-sphere-door");
          if (door === "atlas") {
            pressUntil("#calendar-atlas-open", function () {
              return document.body.classList.contains("calendar-atlas-modal-open");
            });
          } else if (door === "planner") {
            pressUntil("#living-planner-open", function () {
              return document.body.classList.contains("living-planner-modal-open");
            });
          } else if (door === "seeing") {
            var panel = $("#sphere-what-am-i-seeing");
            if (panel) {
              panel.open = true;
              panel.scrollIntoView({ block: "start", behavior: scrollBehavior() });
            }
          } else if (door === "living-day") {
            var bridge = $("#spark-app-bridge");
            if (bridge) bridge.scrollIntoView({ block: "start", behavior: scrollBehavior() });
          }
        });
      }
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bindDoors, { once: true });
      } else { bindDoors(); }
    })();
  