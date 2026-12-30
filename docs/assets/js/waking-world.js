/*
 * The Waking World panel's filler (docs/common-hearth.html).
 *
 * The panel is struck with the waking record's standing
 * printed as its fallbacks, so the page reads true with no
 * script at all. When this script runs it fetches the
 * site's own struck copy of the record (docs/data/
 * waking-world.json, struck from the Discord side's record
 * by scripts/sync-waking-world.mjs) and fills the panel's
 * data-waking seats from it. Any failure — no copy, a copy
 * off its shape — leaves the printed fallbacks standing.
 * Nothing is fetched from anywhere else, nothing is stored,
 * nothing is tracked: analytics stays off.
 */
(function () {
  "use strict";

  function fillAll(path, value) {
    document.querySelectorAll('[data-waking="' + path + '"]').forEach(function (el) {
      el.textContent = value;
    });
  }

  function stampWords(iso) {
    var when = new Date(iso);
    if (Number.isNaN(when.getTime())) return null;
    return when.toLocaleString("en-US", {
      timeZone: "America/Los_Angeles",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    }) + ", Pacific";
  }

  function fill(record) {
    if (!record || record.kind !== "hearth-waking-world" || !record.world) return;
    var world = record.world;
    fillAll("stage", String(record.stage));
    fillAll("acts", String(record.acts));
    fillAll("cages_freed", String(world.cages_freed));
    fillAll("riddles_solved", String(world.riddles_solved));
    fillAll("stories_told", String(world.stories_told));
    fillAll("guests_welcomed", String(world.guests_welcomed));
    fillAll("shapings", String(world.shapings));
    if (Array.isArray(world.rooms_lit)) fillAll("rooms_lit", world.rooms_lit.join(", "));
    if (typeof record.honours_line === "string") fillAll("honours_line", record.honours_line);
    if (typeof record.hall_line === "string") fillAll("hall_line", record.hall_line);
    var stamp = stampWords(record.updated);
    if (stamp) fillAll("updated", stamp);
  }

  function load() {
    fetch("data/waking-world.json", { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("the copy does not stand");
        return res.json();
      })
      .then(fill)
      .catch(function () {
        /* The printed fallbacks stand. */
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();
