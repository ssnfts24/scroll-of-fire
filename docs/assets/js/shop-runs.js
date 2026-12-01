/* Numbered Runs — the Tensor Bands' true-scarcity
 * shelf (redesign amendment 2, Nov 30, 2026).
 *
 * A numbered run is the one honest scarcity there is:
 * Aaron bends a small number of bands by hand, numbers
 * them, and records the run in ONE place —
 * assets/data/copper-runs.json (run name, size,
 * remaining, price). This page reads that file and
 * shows what it says: no invented numbers, no
 * client-side decrement, no theatre. When the file
 * records no run — the state today — the printed line
 * in the page stands as it is written, and this file
 * changes nothing. Updating the data file when a run
 * is made is the whole job.
 */
(function () {
  "use strict";

  function init() {
    var box = document.getElementById("numbered-runs");
    var list = document.getElementById("numbered-runs-list");
    if (!box || !list) return;
    fetch("assets/data/copper-runs.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        var runs = (data && Array.isArray(data.runs)) ? data.runs : [];
        runs = runs.filter(function (r) {
          return r && typeof r.name === "string"
            && typeof r.size === "number"
            && typeof r.remaining === "number"
            && typeof r.price === "number";
        });
        if (!runs.length) return; /* the printed line stands */
        var lead = document.getElementById("numbered-runs-lead");
        if (lead) {
          lead.textContent = "A run stands at the forge now."
            + " The count below is the forge's own record —"
            + " this page never counts down on its own.";
        }
        runs.forEach(function (r) {
          var li = document.createElement("li");
          var strong = document.createElement("strong");
          strong.textContent = r.name;
          li.appendChild(strong);
          li.appendChild(document.createTextNode(
            " — " + r.remaining + " of " + r.size
            + " still unclaimed · $" + r.price.toFixed(2)
            + " — ordered on the bands' confirm-first road, above."));
          list.appendChild(li);
        });
        box.hidden = false;
      })
      .catch(function () { /* the printed line stands */ });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
