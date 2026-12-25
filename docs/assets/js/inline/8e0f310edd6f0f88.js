
    document.addEventListener("DOMContentLoaded", function () {
      var line = document.getElementById("sof-404-day");
      if (!line || !window.PatternCalendar) return;
      try {
        var t = window.PatternCalendar.fromCivilDate({ date: new Date() });
        if (t && t.isDayOutOfTime) {
          line.textContent = "Today is the Day Out of Time — the one day of the year that belongs to no moon. The moons are still there when you are ready.";
        } else if (t && t.isDeepTimeDay) {
          line.textContent = "Today is a Deep Time day in the living calendar. The moons are still there when you are ready.";
        } else if (t && t.moon && t.day) {
          line.textContent = "Today is Moon " + t.moon + (t.moonName ? " (" + t.moonName + ")" : "") + ", Day " + t.day + " — Pattern Day " + t.dayOfPatternYear + " of the living year. This page is missing, but the day is not.";
        }
      } catch (e) { /* the static line above still serves */ }
    });
  