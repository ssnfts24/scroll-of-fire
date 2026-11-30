/**
 * The story on this Moon — the one door (Nov 29, 2026).
 *
 * Aaron removed the story panel from this page: "This needs
 * to go away. It needs to be done differently. It's getting
 * in the way of the sphere and also the intro." What stands
 * instead is a single line inside the Selected day room,
 * under the Day Desk: "The story on this Moon", a door into
 * the Episode Library's road shelf, where the Moon's episodes
 * stand in walking order and the planned ones are told
 * honestly apart. (The Library's anchors are per episode; it
 * has no per-Moon shelf anchor — the door lands at the shelf.
 * A per-Moon anchor is a gap named in the build record, not
 * invented here.)
 *
 * The method is the room's own: the line reads the canonical
 * temporal cursor — the same coordinate the Day Desk heading
 * reads — and stands only while the cursor stands in one of
 * the thirteen Moons. It fetches nothing (the story spine is
 * never loaded on this page), writes nothing, keeps no store
 * of its own, and touches no protected file: selection still
 * flows through SOFTemporalCursor → PatternCalendar →
 * Canonical Living State → LivingProjectionBus, exactly as
 * before. It is a door, not a list: no episode titles, no
 * planned entries, no panel, and it never stands over the
 * stage — it lives inside the room, and travels with it.
 */
(function () {
  "use strict";

  var heading = document.getElementById("sphere-day-desk-heading");
  if (!heading) return;
  var section = heading.closest(".sphere-sidebar-section");
  var grid = section ? section.querySelector(".obs-current-grid") : null;
  if (!section || !grid) return;
  if (document.getElementById("sphere-story-door")) return;

  var line = document.createElement("p");
  line.className = "sphere-story-door";
  line.id = "sphere-story-door";
  line.hidden = true;
  var door = document.createElement("a");
  door.href = "episodes.html#watch";
  door.textContent = "The story on this Moon";
  line.appendChild(door);
  grid.after(line);

  function update() {
    var cursor = window.SOFTemporalCursor;
    var coordinate = cursor && cursor.getCoordinate ? cursor.getCoordinate() : null;
    var r = (coordinate && coordinate.remnant13Moons) || {};
    line.hidden = !(r.moon != null && r.moon >= 1 && r.moon <= 13);
  }
  // The cursor controller dispatches on window — the same
  // events the Day Desk heading answers.
  window.addEventListener("sof:temporal-cursor-ready", update);
  window.addEventListener("sof:temporal-cursor-change", update);
  update();
  window.setTimeout(update, 1500);
})();
