
    (function () {
      var KEY = "codex.mindRenewal.v1";
      var boxes = Array.prototype.slice.call(document.querySelectorAll("[data-mr-day]"));
      var line = document.getElementById("mr-progress");
      var saved = {};
      try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
      function render() {
        var done = 0;
        boxes.forEach(function (b) {
          b.checked = !!saved[b.getAttribute("data-mr-day")];
          if (b.checked) done += 1;
        });
        line.textContent = done === 7
          ? "All 7 days checked — the round is complete. Rest, reflect, and record your witness below; start again whenever you are ready."
          : done + " of 7 days checked. Tick each day as you complete it — your ticks are saved on this device only, and you can pause or stop whenever the practice is not supportive.";
      }
      boxes.forEach(function (b) {
        b.addEventListener("change", function () {
          saved[b.getAttribute("data-mr-day")] = b.checked;
          try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
          render();
        });
      });
      document.getElementById("mr-reset").addEventListener("click", function () {
        saved = {};
        try { localStorage.removeItem(KEY); } catch (e) {}
        render();
      });
      render();
    })();
    