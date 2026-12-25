
    (function () {
      "use strict";
      // Today's count, from the site's own temporal authority.
      try {
        if (window.PatternCalendar) {
          var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
          var s = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz });
          var line = document.querySelector("[data-turn-today]");
          if (line && s) {
            var yearName = s.patternYear === 1 ? "the Sowing Year" : "Pattern Year " + s.patternYear;
            if (s.isDayOutOfTime) {
              line.textContent = "Today is the Day Out of Time, the last day of " + yearName + ". The Gate opens at sunset.";
            } else if (s.dayOfPatternYear) {
              line.textContent = "Today stands at Pattern Day " + s.dayOfPatternYear + " of " + yearName +
                ": Moon " + s.moon + " · " + s.moonName + ", Day " + s.day + " of the Moon.";
            }
          }
        }
      } catch (e) { /* the static line stands */ }

      // The Gate instant: sunset on April 17, 2027 at the home ground
      // (Morton, Washington: 46.5575 N, 122.2814 W), by the standard
      // solar reckoning (the NOAA approximation).
      function sunsetInstant(year, month, day, lat, lon) {
        var start = Date.UTC(year, 0, 0);
        var N = Math.floor((Date.UTC(year, month - 1, day) - start) / 86400000);
        var lngHour = lon / 15;
        var t = N + ((18 - lngHour) / 24);
        var M = (0.9856 * t) - 3.289;
        var L = M + (1.916 * Math.sin(M * Math.PI / 180)) + (0.020 * Math.sin(2 * M * Math.PI / 180)) + 282.634;
        L = ((L % 360) + 360) % 360;
        var RA = Math.atan(0.91764 * Math.tan(L * Math.PI / 180)) * 180 / Math.PI;
        RA = ((RA % 360) + 360) % 360;
        RA += (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90);
        RA = RA / 15;
        var sinDec = 0.39782 * Math.sin(L * Math.PI / 180);
        var cosDec = Math.cos(Math.asin(sinDec));
        var cosH = (Math.cos(90.833 * Math.PI / 180) - (sinDec * Math.sin(lat * Math.PI / 180))) / (cosDec * Math.cos(lat * Math.PI / 180));
        var H = Math.acos(cosH) * 180 / Math.PI / 15;
        var T = H + RA - (0.06571 * t) - 6.622;
        var UT = T - lngHour;
        UT = ((UT % 24) + 24) % 24;
        var ms = Date.UTC(year, month - 1, day) + UT * 3600000;
        var parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric" }).format(new Date(ms));
        if (parts !== (month + "/" + day + "/" + year)) ms += 86400000;
        return ms;
      }
      var gate = sunsetInstant(2027, 4, 17, 46.5575, -122.2814);
      var count = document.querySelector("[data-turn-count]");
      var sub = document.querySelector("[data-turn-count-sub]");
      function tick() {
        var left = gate - Date.now();
        if (left <= 0) {
          count.textContent = "The year has turned.";
          sub.textContent = "The new year stands open: Moon 1 · Seed Flame.";
          return;
        }
        var sec = Math.floor(left / 1000);
        var d = Math.floor(sec / 86400); sec -= d * 86400;
        var h = Math.floor(sec / 3600); sec -= h * 3600;
        var m = Math.floor(sec / 60); sec -= m * 60;
        count.textContent = d + (d === 1 ? " day" : " days") + " · " + h + " hours · " + m + " minutes · " + sec + " seconds";
        setTimeout(tick, 1000);
      }
      tick();
    })();
  