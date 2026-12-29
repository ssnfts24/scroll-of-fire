    /* The door guard, inline (Dec 26, 2026, the Site Organization
       strike): the gate scripts ride at the end of a long deferred
       queue, and on a slow road a visitor's first knock can land
       before any of them — even site.js's Gate Guard — has run.
       This stands in the head, before any external file: it stamps
       the door's birth for the late-gate stand-down in the gate
       scripts, and hears the first knock into
       window.__gateEntered, the promise every gate already
       honours. It paints nothing and decides nothing else. */
    window.__doorAt = Date.now();
    window.__gateEntered = false;
    window.__doorPaintedBeforeGate = function () {
      try {
        return performance.getEntriesByType("paint")
          .some(function (p) { return p.name === "first-contentful-paint"; });
      } catch (e) { return false; }
    };
    (function () {
      function sofDoorKnock() { window.__gateEntered = true; }
      window.addEventListener("pointerdown", sofDoorKnock, { capture: true, passive: true });
      window.addEventListener("keydown", sofDoorKnock, { capture: true, passive: true });
    })();
