
    (function () {
      "use strict";
      function el(tag, text) {
        var node = document.createElement(tag);
        if (text != null) node.textContent = text;
        return node;
      }
      fetch("assets/data/hearthmind-battery.json")
        .then(function (r) { if (!r.ok) throw new Error("record not loaded"); return r.json(); })
        .then(function (rec) {
          var measures = document.querySelector("[data-board-measures]");
          measures.textContent = "";
          rec.measures.forEach(function (m) {
            var box = el("div"); box.className = "board-measure";
            box.appendChild(el("h3", m.label + " · of " + m.of));
            box.appendChild(el("p", m.plain));
            measures.appendChild(box);
          });
          var body = document.querySelector("[data-board-rounds]");
          body.textContent = "";
          var notes = document.querySelector("[data-board-notes]");
          notes.textContent = "";
          rec.rounds.forEach(function (round) {
            var tr = el("tr");
            var head = el("td");
            head.appendChild(el("strong", round.title));
            head.appendChild(el("br"));
            head.appendChild(el("span", "Measured " + round.measured + ". " + round.venue));
            tr.appendChild(head);
            tr.appendChild(el("td", round.citation + " of 24 cited")).className = "board-num";
            tr.appendChild(el("td", round.abstention + " of 12 floored")).className = "board-num";
            tr.appendChild(el("td", round.roundTrip.full + " full / " + round.roundTrip.partial + " partial / " + round.roundTrip.fail + " fail")).className = "board-num";
            tr.appendChild(el("td", round.ground + " of 12 ground")).className = "board-num";
            body.appendChild(tr);
            var note = el("p", round.note + " Source: " + round.source);
            note.className = "board-round-note";
            notes.appendChild(note);
          });
          document.querySelector("[data-board-standing]").textContent = rec.standing.text;
          document.querySelector("[data-board-updated]").textContent =
            "Board last updated " + rec.updated + ", from: " + rec.updatedFrom;
        })
        .catch(function () {
          document.querySelector("[data-board-rounds]").innerHTML =
            "<tr><td colspan=\"5\">The record could not be loaded. The sealed experiment record stands on GitHub, linked below.</td></tr>";
        });
    })();
  