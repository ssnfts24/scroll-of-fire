/* Living nav — collapsible travel bar (Dec 11, 2026).
 * Progressive enhancement only: without JS the room links simply
 * show. With JS each [data-living-nav] bar becomes collapsible,
 * collapsed by default, behind its House-Mark toggle.
 *
 * THE MAP READS THE BAR (the Living Site strike, Dec 23, 2026):
 * the bar's current-room marking used to be hard-coded page by
 * page (class="is-current" written into each page's markup by
 * hand, free to be wrong and free to drift). Now the bar reads
 * the site's one map (docs/data/site-map.json — the same map
 * the road panels and the Spark's guidance read) and takes the
 * marking from it: the room this page is, or — for a page that
 * is no room itself — the room its registry parent names. The
 * fetch is a progressive enhancement only: it never blocks the
 * bar, it is silent when it fails, and the hard-coded marking
 * stands untouched wherever the map does not answer. */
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

  markCurrentRoomFromMap();
});

function markCurrentRoomFromMap() {
  var script = document.querySelector('script[src*="assets/js/living-nav"]');
  if (!script || typeof window.fetch !== "function") return;
  var src = script.getAttribute("src") || "";
  var cut = src.indexOf("assets/js/living-nav");
  if (cut < 0) return;
  var prefix = src.slice(0, cut); /* "" at the root, "../" a level down */
  var here = window.location.pathname.replace(/^\/+/, "");
  if (!here || here.endsWith("/")) here += "index.html";

  window.fetch(prefix + "data/site-map.json")
    .then(function (res) { return res && res.ok ? res.json() : null; })
    .then(function (map) {
      if (!map || !Array.isArray(map.rooms) || !Array.isArray(map.pages)) return;
      var roomHrefs = map.rooms.map(function (room) { return room.href; });
      var current = here;
      if (!roomHrefs.includes(current)) {
        var entry = null;
        for (var i = 0; i < map.pages.length; i++) {
          if (map.pages[i].path === current) { entry = map.pages[i]; break; }
        }
        current = entry && roomHrefs.includes(entry.parent) ? entry.parent : null;
      }
      if (!current) return;
      document.querySelectorAll("[data-living-nav]").forEach(function (nav) {
        nav.querySelectorAll(".living-nav-links a[href]").forEach(function (link) {
          var target;
          try {
            target = new URL(link.getAttribute("href"), window.location.href)
              .pathname.replace(/^\/+/, "");
          } catch (e) { return; }
          if (!target || target.endsWith("/")) target += "index.html";
          var isCurrent = target === current;
          link.classList.toggle("is-current", isCurrent);
          if (isCurrent) link.setAttribute("aria-current", "page");
          else if (link.getAttribute("aria-current") === "page") link.removeAttribute("aria-current");
        });
      });
    })
    .catch(function () { /* the hard-coded marking stands */ });
}
