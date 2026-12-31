/* The Sunday Letter signup — the shared client
 * (Dec 31, 2026, the activity legs strike).
 *
 * One form: an email and a button. The address goes to
 * the letter's own function (/.netlify/functions/
 * sunday-letter), which stores it at the door and sends
 * the confirmation letter through the door's mailer.
 * The same road the shop page's own client
 * (shop-sunday-letter.js) walks; this client is the
 * shared one, carried by every other page that holds
 * the form — the front door, the Episode Library,
 * Miteshelf, Sparkept, and the Road — so the form has
 * one behaviour everywhere. The weekly send's copy
 * needs Aaron's approval like any post, and the pages
 * say so plainly. No tracking, no third party, nothing
 * else is sent.
 */
(function () {
  "use strict";

  function init() {
    var form = document.getElementById("sunday-letter-form");
    var input = document.getElementById("sunday-letter-email");
    var button = document.getElementById("sunday-letter-button");
    var status = document.getElementById("sunday-letter-status");
    if (!form || !input || !button || !status) return;

    function say(text) { status.textContent = text; }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = (input.value || "").trim();
      if (!email) { say("Write your email first — the letter needs an address to land in."); return; }
      button.disabled = true;
      say("Writing your name on the list…");
      fetch("/.netlify/functions/sunday-letter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email }),
      })
        .then(function (res) {
          return res.json().catch(function () { return null; })
            .then(function (body) { return { status: res.status, body: body }; });
        })
        .then(function (r) {
          button.disabled = false;
          if (r.body && r.body.ok) {
            say(r.body.words || "You are on the list — the confirmation letter is on its way.");
            input.value = "";
          } else {
            say((r.body && r.body.words) || "The list did not take that — nothing was stored. Try once more, or write to the forge instead.");
          }
        })
        .catch(function () {
          button.disabled = false;
          say("The letter's door did not answer — nothing was stored. Try once more later.");
        });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
