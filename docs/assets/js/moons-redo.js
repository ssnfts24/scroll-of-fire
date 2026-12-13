/* The 13 Moons, redone (Dec 6, 2026). The page is static-first: every
   fact stands in the HTML. This script only does the living parts:
   read today from PatternCalendar at local sunset, light today's
   Moon on the wheel, the strip, and its section, light today's dot,
   and fill each Moon's civil span for the current Pattern year from
   the calendar's own anchor. It touches nothing else on the page. */
(function () {
  "use strict";
  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }
  function localISO(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }
  var MONTHS = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  function civilLabel(iso) {
    var p = iso.split("-").map(Number);
    return MONTHS[p[1] - 1] + " " + p[2] + ", " + p[0];
  }
  function addDaysISO(iso, n) {
    var p = iso.split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n, 12));
    return d.toISOString().slice(0, 10);
  }

  ready(function () {
    var PC = window.PatternCalendar;
    if (!PC || typeof PC.fromCivilDate !== "function") return;
    var tz = undefined;
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* engine default */ }
    var now = new Date();
    var todayISO = localISO(now);
    var r;
    try { r = PC.fromCivilDate({ date: now.getTime(), timeZone: tz }); } catch (e) { return; }
    if (!r) return;

    var line = document.querySelector("[data-today-line]");
    var sub = document.querySelector("[data-today-sub]");
    var door = document.querySelector("[data-today-door]");

    if (r.isDayOutOfTime || r.isDeepTimeDay) {
      var name = r.isDeepTimeDay ? "the Deep Time Day" : "the Day Out of Time";
      if (line) line.textContent = "Today is " + name + ".";
      if (sub) sub.textContent = "It stands outside the count: no Moon, no Pattern Day, no place in the weeks. The year rests here, between its close and the Gate. " + civilLabel(todayISO) + ".";
      if (door) { door.textContent = "See the days outside the count ↓"; door.setAttribute("href", "#wheel"); }
    } else if (r.insideCountedYear) {
      if (line) line.textContent = "Moon " + r.moon + " · " + r.moonName + " — Day " + r.day + " of 28";
      if (sub) {
        var parts = ["Pattern Day " + r.dayOfPatternYear + " of 364", civilLabel(todayISO),
          "Week " + r.weekOfMoon + " of this Moon"];
        if (r.dayArchetype && r.dayArchetype[0]) parts.push("Day of the " + r.dayArchetype[0] + ": " + r.dayArchetype[1]);
        sub.textContent = parts.join(" · ");
      }
      if (door) { door.textContent = "Go to your Moon ↓"; door.setAttribute("href", "#moon-" + r.moon); }
      var arc = document.querySelector('.wheel-arc[data-moon="' + r.moon + '"]');
      if (arc) arc.classList.add("is-today");
      var cell = document.querySelectorAll(".strip-cell")[r.moon - 1];
      if (cell) cell.classList.add("is-today");
      var section = document.querySelector('[data-moon-section="' + r.moon + '"]');
      if (section) {
        section.classList.add("is-today");
        var dot = section.querySelector('[data-day="' + r.day + '"]');
        if (dot) dot.classList.add("is-today");
      }
    }

    /* Civil spans for the current Pattern year, from the calendar's
       own anchor (the civil date of Pattern Day 1). When today stands
       outside the count, step back to the last counted day for its
       anchor; the spans shown are that year's. */
    var anchorISO = null;
    var probe = r;
    var back = 0;
    while (probe && !probe.insideCountedYear && back < 4) {
      back += 1;
      try { probe = PC.fromCivilDate({ date: addDaysISO(todayISO, -back), timeZone: tz }); } catch (e) { probe = null; }
    }
    if (probe && probe.anchorDate) {
      /* anchorDate arrives as a Date (noon UTC): take its ISO day. */
      var anchorDate = probe.anchorDate instanceof Date ? probe.anchorDate : new Date(probe.anchorDate);
      if (!isNaN(anchorDate)) anchorISO = anchorDate.toISOString().slice(0, 10);
    }
    if (anchorISO) {
      document.querySelectorAll("[data-civil-span]").forEach(function (dd) {
        var i = Number(dd.getAttribute("data-civil-span"));
        var start = addDaysISO(anchorISO, (i - 1) * 28);
        var end = addDaysISO(anchorISO, i * 28 - 1);
        dd.textContent = civilLabel(start) + " – " + civilLabel(end);
      });
    }
  });
})();
