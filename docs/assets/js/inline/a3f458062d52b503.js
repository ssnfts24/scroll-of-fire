
    (function () {
      var input = document.getElementById("witness-note-search");
      var count = document.getElementById("witness-note-count");
      if (!input || !count) return;
      var notes = Array.prototype.slice.call(
        document.querySelectorAll(".witness-note"));
      function apply() {
        var q = input.value.trim().toLowerCase();
        var shown = 0;
        notes.forEach(function (note) {
          var hit = !q || note.textContent.toLowerCase().indexOf(q) !== -1;
          note.hidden = !hit;
          if (hit) shown += 1;
        });
        count.textContent = q
          ? shown + " of " + notes.length + " notes match."
          : notes.length + " notes.";
      }
      input.addEventListener("input", apply);
      apply();
    })();
  