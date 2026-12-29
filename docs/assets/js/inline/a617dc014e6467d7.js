
    (function () {
      var started = false;
      var frameEventSeen = false;
      document.addEventListener("sof:sphere-first-frame", function () { frameEventSeen = true; }, { once: true });
      function loadLate() {
        if (started) return;
        started = true;
        var sheets = Array.prototype.slice.call(document.querySelectorAll("link[data-sphere-late-css][data-href]"));
        sheets.forEach(function (tag) {
          var l = document.createElement("link");
          l.rel = "stylesheet";
          l.href = tag.getAttribute("data-href");
          document.head.appendChild(l);
        });
        var tags = Array.prototype.slice.call(document.querySelectorAll("script[data-sphere-late][data-src]"));
        tags.forEach(function (tag) {
          var s = document.createElement("script");
          s.src = tag.getAttribute("data-src");
          s.async = false;
          document.head.appendChild(s);
        });
        window.__sphereLateLoaded = true;
      }
      function firstFrameSeen() {
        // The page's own first-frame event only — the renderer's
        // internal timestamp flips earlier, while the scene is
        // still completing, and the late set used to drain into
        // that gap. The listener above is registered while this
        // script is parsed, before the mount's DOMContentLoaded
        // handler can fire, so the event cannot be missed.
        return frameEventSeen;
      }
      function fallbackStanding() {
        // Terminal signals only. The renderer's stage reads
        // "failed" once its first-frame attempt has failed (the
        // event is never dispatched on that road), and the
        // fallback pill stands un-hidden only after the page has
        // settled into the accessible view. The container's SVG
        // is NOT a signal — it stands in the container during
        // ordinary 3D initialization.
        try {
          var pill = document.getElementById("sphere-renderer-fallback-pill");
          if (pill && !pill.hidden) return true;
          var d = window.LivingTimeSphereRenderer3d && window.LivingTimeSphereRenderer3d.getDiagnostics && window.LivingTimeSphereRenderer3d.getDiagnostics();
          return !!(d && d.rendererState === "failed");
        } catch (e) { return false; }
      }
      function ready() { return firstFrameSeen() || fallbackStanding(); }
      var poll = window.setInterval(function () {
        if (ready()) { window.clearInterval(poll); loadLate(); }
      }, 200);
      window.setTimeout(function () { window.clearInterval(poll); loadLate(); }, 45000);
      window.addEventListener("load", function () {
        window.setTimeout(function () { if (!started && ready()) { window.clearInterval(poll); loadLate(); } }, 1500);
      });
    })();
  