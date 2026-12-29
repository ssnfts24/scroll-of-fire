
    (function () {
      var heading = document.getElementById("sphere-day-desk-heading");
      var grid = document.querySelector(".sphere-sidebar-section .obs-current-grid");
      var door = document.getElementById("sphere-day-desk-archive-door");
      var todayIso = null;

      var EMPTY_WORDS = {
        "obs-current-pattern": "No reading yet",
        "obs-current-day": "Outside the 364 count",
        "obs-current-lunar": "No reading yet",
        "obs-current-passage": "No reading yet",
        "obs-current-season": "No reading yet",
        "obs-current-daylight": "No reading yet"
      };
      function wordsFor(el) {
        var text = (el.textContent || "").trim();
        if (text === "" || text === "—" || text === "–" || text === "-") {
          el.textContent = EMPTY_WORDS[el.id] || "No reading yet";
        }
      }
      function guardGrid() {
        if (!grid) return;
        grid.querySelectorAll("strong[id]").forEach(wordsFor);
      }
      if (grid && window.MutationObserver) {
        new MutationObserver(guardGrid).observe(grid, { subtree: true, characterData: true, childList: true });
      }
      guardGrid();

      function updateHeading() {
        if (!heading) return;
        var cursor = window.SOFTemporalCursor;
        var coordinate = cursor && cursor.getCoordinate ? cursor.getCoordinate() : null;
        if (!coordinate) return;
        var iso = coordinate.gregorian && coordinate.gregorian.isoDate;
        if (iso && todayIso === null) todayIso = iso;
        var r = coordinate.remnant13Moons || {};
        var label = iso && todayIso && iso !== todayIso ? "Selected" : "Today";
        var text;
        if (r.patternDay != null && r.moon != null && r.moonDay != null) {
          text = label + " — Pattern Day " + r.patternDay + " · Moon " + r.moon + ", Day " + r.moonDay;
        } else if (r.patternDay != null) {
          text = label + " — Pattern Day " + r.patternDay;
        } else if (iso) {
          text = label + " — " + iso + " · outside the Pattern count";
        } else {
          text = label;
        }
        heading.textContent = text;
      }
      // The cursor controller dispatches on window.
      window.addEventListener("sof:temporal-cursor-ready", updateHeading);
      window.addEventListener("sof:temporal-cursor-change", updateHeading);
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", updateHeading, { once: true });
      } else { updateHeading(); }
      window.setTimeout(updateHeading, 1500);

      if (door) {
        door.addEventListener("click", function () {
          var archive = document.getElementById("sphere-day-archive");
          if (archive) {
            archive.scrollIntoView({ block: "start", behavior: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }
        });
      }
    })();
  