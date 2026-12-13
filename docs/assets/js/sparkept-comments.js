/* The Sparkept page's comments road (Dec 12, 2026).
 *
 * The lightest honest shape: the standing comments are
 * read from the comments function and stood under the
 * tester call; the form leaves one comment by the same
 * road. Every name and word is set as text, never as
 * markup, so a comment can only ever say itself. If the
 * road will not open, the section says so plainly and the
 * tester call above remains the door. */
(function () {
  "use strict";

  var form = document.getElementById("kept-comment-form");
  var list = document.getElementById("kept-comment-list");
  var empty = document.getElementById("kept-comment-empty");
  var answer = document.getElementById("kept-comment-answer");
  if (!form || !list) return;

  var ROAD = "/.netlify/functions/sparkept-comments";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function render(comments) {
    list.textContent = "";
    comments.forEach(function (c) {
      var item = el("li", "kept-comment");
      var head = el("p", "kept-comment-head");
      head.appendChild(el("strong", null, c.name));
      var when = "";
      var t = Date.parse(c.at || "");
      if (isFinite(t)) when = new Date(t).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
      if (when) head.appendChild(el("span", "kept-comment-when", " · " + when));
      item.appendChild(head);
      item.appendChild(el("p", "kept-comment-words", c.words));
      list.appendChild(item);
    });
    if (empty) empty.hidden = comments.length > 0;
  }

  function load() {
    fetch(ROAD, { headers: { "Accept": "application/json" } })
      .then(function (r) { return r.json(); })
      .then(function (body) {
        if (body && body.ok && Array.isArray(body.comments)) render(body.comments);
        else if (empty) { empty.hidden = false; empty.textContent = "The comments road would not open just now. The tester call above is the door."; }
      })
      .catch(function () {
        if (empty) { empty.hidden = false; empty.textContent = "The comments road would not open just now. The tester call above is the door."; }
      });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = document.getElementById("kept-comment-name").value;
    var words = document.getElementById("kept-comment-words").value;
    var door = document.getElementById("kept-comment-door").value;
    if (answer) answer.textContent = "Leaving your comment…";
    fetch(ROAD, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "post", name: name, words: words, door: door })
    })
      .then(function (r) { return r.json().then(function (body) { return { status: r.status, body: body }; }); })
      .then(function (out) {
        if (answer) answer.textContent = (out.body && out.body.words) || "The comments road would not answer just now.";
        if (out.body && out.body.ok) {
          form.reset();
          load();
        }
      })
      .catch(function () {
        if (answer) answer.textContent = "The comments road would not answer just now. Nothing was stored.";
      });
  });

  load();
})();
