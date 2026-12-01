/* Your Shelf — the keeper's carried goods, reflected
 * on the shop page (redesign amendment, Nov 30, 2026).
 *
 * READ ONLY, and read the way the Stall reads: the
 * goods shelf at sof.spark.goods.v1 — the shelf the
 * Whole Record assembles its goods from — holds one
 * entry per carried good ({itemId, obtained, ...}).
 * Names are resolved against the standing catalogue
 * (assets/data/spark-goods.json); nothing is written,
 * nothing is transferred, and the display is presence
 * only, like everything the goods are.
 *
 * With no record on this device, the printed line
 * stands: the page says plainly where the goods would
 * stand, and invents none.
 */
(function () {
  "use strict";

  function init() {
    var box = document.getElementById("your-shelf");
    var list = document.getElementById("your-shelf-list");
    if (!box || !list) return;

    var entries = [];
    try {
      var raw = window.localStorage.getItem("sof.spark.goods.v1");
      var parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) entries = parsed;
    } catch (e) { entries = []; }
    var ids = [];
    var seen = {};
    entries.forEach(function (e) {
      var id = e && (e.itemId || e.id);
      if (id && !seen[id]) { seen[id] = true; ids.push(id); }
    });
    if (!ids.length) return; /* the printed line stands */

    fetch("assets/data/spark-goods.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        var byId = {};
        data.items.forEach(function (x) { byId[x.id] = x; });
        var names = ids.map(function (id) {
          return byId[id] ? byId[id].name : null;
        }).filter(Boolean);
        if (!names.length) return;
        var lead = document.getElementById("your-shelf-lead");
        if (lead) {
          lead.textContent = "Your Spark carries "
            + names.length + (names.length === 1 ? " good" : " goods")
            + " — they stand here the way they stand in your"
            + " record: a look, and nothing more.";
        }
        names.forEach(function (name) {
          var li = document.createElement("li");
          li.textContent = name;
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
