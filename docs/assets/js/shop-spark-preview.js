/* The shop's Spark preview window (Dec 2, 2026, Aaron's
 * word on the voice call): "a little window of your Spark
 * right above the items, so that way when you click on
 * highlight a item it appears on your Spark... just to
 * make it really clear."
 *
 * The panel stands at the top of the shop's goods shelf.
 * The figure is drawn by the ONE dressing road the site
 * has: the Stall's shared stage (window.SparkStallStage,
 * opened by spark-goods.js) — SparkCompanion.generate and
 * renderSVG grow the Spark from the record at
 * sof.spark.v1, and the stall's figure builder dresses it
 * with each good's stage drawing. No second renderer
 * stands here.
 *
 * READ ONLY, by construction: this file holds no storage
 * write of any kind. Looking never wears anything and
 * never changes a record; a good is worn for real only
 * through the standing roads (the Stall's shelf and the
 * Companions "Put on my Spark", record 362), which this
 * file never calls.
 *
 * By default the panel shows what the keeper's Spark
 * already carries, read from the goods shelf at
 * sof.spark.goods.v1 the way the shop's Your Shelf reads
 * it. Tapping a good on the shelf previews that good on
 * the figure: it joins what the Spark carries, under the
 * stall's own stage rules (one flame wrap at a time, one
 * sky at a time). The reset button returns the panel to
 * what the Spark carries.
 *
 * A visitor with no Spark record meets the stall's own
 * sample cast, framed plainly as samples in the title,
 * the line, and the figure's label — never named as the
 * visitor's own Spark, held in page memory only.
 */
(function () {
  "use strict";

  function init() {
    var panel = document.getElementById("shop-spark-preview");
    var art = document.getElementById("shop-preview-art");
    var title = document.getElementById("shop-preview-title");
    var line = document.getElementById("shop-preview-line");
    var reset = document.getElementById("shop-preview-reset");
    var section = document.getElementById("spark-goods-shelf");
    if (!panel || !art || !title || !line || !section) return;
    var Stage = window.SparkStallStage;
    if (!Stage || !Stage.figure || !Stage.readKeeper) return;

    var keeper = null;
    try { keeper = Stage.readKeeper(); } catch (e) { keeper = null; }
    Stage.setKeeper(keeper);

    /* What the Spark already carries, from the device
     * goods shelf — the same entries Your Shelf reads.
     * Ids only; the catalogue resolves them to goods. */
    function carriedIds() {
      var ids = [];
      try {
        var raw = window.localStorage.getItem("sof.spark.goods.v1");
        var parsed = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(parsed)) return ids;
        var seen = {};
        parsed.forEach(function (e) {
          var id = e && (e.itemId || e.id);
          if (id && !seen[id]) { seen[id] = true; ids.push(id); }
        });
      } catch (e) { /* no shelf readable: the plain figure stands */ }
      return ids;
    }

    /* The stall's stage rules, kept while a set is built:
     * one flame wrap at a time, one sky at a time; a later
     * wrap or sky takes the earlier one's place. */
    function buildSet(byId, ids) {
      var wrapId = null, themeId = null;
      ids.forEach(function (id) {
        var it = byId[id];
        if (!it) return;
        if (Stage.shelfOf(it) === "wraps") wrapId = id;
        if (it.form === "ground-theme") themeId = id;
      });
      return ids.filter(function (id) {
        var it = byId[id];
        if (!it) return false;
        if (Stage.shelfOf(it) === "wraps") return id === wrapId;
        if (it.form === "ground-theme") return id === themeId;
        return true;
      }).map(function (id) { return byId[id]; });
    }

    function draw(items, label) {
      art.innerHTML = Stage.figure(items, label, items[items.length - 1]);
    }

    fetch("assets/data/spark-goods.json",
      { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !Array.isArray(data.items)) return;
        var byId = {};
        data.items.forEach(function (it) { byId[it.id] = it; });

        var baseIds = keeper ? carriedIds() : [];
        var baseItems = buildSet(byId, baseIds);
        var current = null; // the good being previewed, when one is

        function drawBase() {
          current = null;
          if (keeper) {
            title.textContent = "Your Spark";
            line.textContent = baseItems.length
              ? keeper.name + ", wearing what it carries. Tap an item on the shelf to see it here too."
              : "This is " + keeper.name + ", your own Spark. Tap an item on the shelf to see it on " + keeper.name + ".";
            draw(baseItems, keeper.name + ", your Spark, wearing what it carries");
          } else {
            title.textContent = "A Sample Spark";
            line.textContent = "A sample Spark stands here, an example only. Tap an item on the shelf to see it worn. Your own Spark would wear these its own way.";
            draw([], "A sample Spark, an example only, never any keeper's own Spark");
          }
          if (reset) reset.hidden = true;
          section.querySelectorAll(".previewing").forEach(function (el) {
            el.classList.remove("previewing");
          });
        }

        function preview(it, el) {
          var ids = baseIds.slice();
          if (ids.indexOf(it.id) === -1) ids.push(it.id);
          var items = buildSet(byId, ids);
          current = it;
          if (keeper) {
            title.textContent = "Your Spark";
            line.textContent = "Seeing " + it.name + " on " + keeper.name + ".";
            draw(items, it.name + ", shown on " + keeper.name + ", your Spark");
          } else {
            title.textContent = "A Sample Spark";
            line.textContent = "Seeing " + it.name + " on a sample Spark, an example only.";
            draw(items, it.name + ", shown on a sample Spark, an example only");
          }
          if (reset) {
            reset.textContent = keeper
              ? "Back to what your Spark wears"
              : "Back to the plain sample";
            reset.hidden = false;
          }
          section.querySelectorAll(".previewing").forEach(function (other) {
            other.classList.remove("previewing");
          });
          if (el) el.classList.add("previewing");
        }

        /* Every good on the shelf becomes tappable: the
         * full cards of the First Shelf and the compact
         * rows after them alike, each named by the picture
         * file it carries, which is the catalogue id. */
        var tappables = [];
        section.querySelectorAll(".good-card, .catalogue-list li")
          .forEach(function (el) { tappables.push(el); });
        tappables.forEach(function (el) {
          var img = el.querySelector("img");
          var m = img && img.getAttribute("src")
            ? img.getAttribute("src").match(/goods\/([^./]+)\.svg/)
            : null;
          var it = m ? byId[m[1]] : null;
          if (!it) return;
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "good-preview-btn";
          btn.textContent = "See it on your Spark";
          btn.setAttribute("aria-label",
            "See " + it.name + " on " + (keeper ? "your Spark" : "a sample Spark"));
          el.appendChild(btn);
          el.addEventListener("click", function () { preview(it, el); });
        });

        if (reset) reset.addEventListener("click", drawBase);
        drawBase();
      })
      .catch(function () { /* the printed words stand; the page is whole */ });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
