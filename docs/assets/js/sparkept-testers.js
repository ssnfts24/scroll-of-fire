/* Sparkept's tester claim road (Dec 12, 2026).
 *
 * The "Become a tester" button opens the email entry right
 * there in the block, no page change and no popup; the
 * entry claims one of the thirteen seats by the testers
 * road. The standing line is painted from the list itself,
 * through the road's standing answer, so the page never
 * speaks a number the list does not keep. When the seats
 * stand filled, the button's place reads "Closed" and no
 * entry opens. If the road will not open, the button and
 * the written line stand as written, and the road's own
 * answer governs any claim: the page never shows an open
 * door the list has closed. */
(function () {
  "use strict";

  var open = document.getElementById("kept-tester-open");
  var entry = document.getElementById("kept-tester-entry");
  var form = document.getElementById("kept-tester-form");
  var standing = document.getElementById("kept-tester-standing");
  var answer = document.getElementById("kept-tester-answer");
  if (!open || !entry || !form) return;

  var ROAD = "/.netlify/functions/sparkept-testers";

  function paintStanding(s) {
    if (!s || typeof s.joined !== "number") return;
    if (standing) {
      if (s.testerSeatsLeft <= 0) {
        standing.textContent = "The thirteen tester seats stand filled. The founding price stands next.";
      } else if (s.joined === 0) {
        standing.textContent = "The thirteen tester seats stand open.";
      } else {
        standing.textContent = "Of the thirteen tester seats, " + s.joined + " stand taken and " + s.testerSeatsLeft + " stand open.";
      }
    }
    if (s.testerSeatsLeft <= 0) {
      open.textContent = "Closed";
      open.disabled = true;
      entry.hidden = true;
    }
  }

  function loadStanding() {
    fetch(ROAD, { headers: { "Accept": "application/json" } })
      .then(function (r) { return r.json(); })
      .then(function (body) {
        if (body && body.ok) paintStanding(body.standing);
      })
      .catch(function () { /* the written line stands */ });
  }

  open.addEventListener("click", function () {
    entry.hidden = false;
    var email = document.getElementById("kept-tester-email");
    if (email) email.focus();
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var email = document.getElementById("kept-tester-email").value;
    var door = document.getElementById("kept-tester-door").value;
    var btn = form.querySelector("button[type=submit]");
    if (answer) answer.textContent = "Claiming your seat…";
    if (btn) btn.disabled = true;
    fetch(ROAD, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "claim", email: email, door: door })
    })
      .then(function (r) { return r.json().then(function (body) { return { status: r.status, body: body }; }); })
      .then(function (out) {
        if (btn) btn.disabled = false;
        var d = out.body;
        if (answer) answer.textContent = (d && d.words) || "The tester road would not answer just now. Nothing was stored; try once more in a moment.";
        if (d && d.ok) {
          form.querySelectorAll("input, button, label").forEach(function (n) { n.style.display = "none"; });
          paintStanding(d.standing);
        }
      })
      .catch(function () {
        if (btn) btn.disabled = false;
        if (answer) answer.textContent = "The tester road would not answer just now. Nothing was stored.";
      });
  });

  loadStanding();
})();
