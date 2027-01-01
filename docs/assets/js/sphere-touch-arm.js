/*
 * The Sphere Touch Arm (Jan 1, 2027) — the press itself arms the
 * Sphere, on every surface.
 *
 * The standing design, since v63.30: in app mode a press on the
 * Sphere's face is the keeper's own word, and it arms from the
 * press. The renderer's narrow-screen gate exempts any page
 * carrying the app-mode class, and the app's shell frame asserts
 * that class and presses the Interact control on the keeper's
 * behalf until the Sphere stands armed.
 *
 * The web face has no shell. Its mobile mode rides on one late
 * deferred script; if that script is late, stalled, or the mode
 * is released, the gate refuses the press, the canvas keeps the
 * exit's pan-y word, and the Interact bar — the only other road
 * in — stands hidden by the same mode's sheet. The Sphere then
 * looks whole and answers nothing: not even touchable.
 *
 * This module is the missing half of the v63.30 ruling, carried
 * to every surface. It listens for a press on the container in
 * the capture phase, before the canvas's own handler. When the
 * press lands on the Sphere's face and the Sphere is not armed,
 * it speaks the renderer's own arming word on the container —
 * "sphere:interact-request-start", the same event the Interact
 * button speaks — and lets the press travel on untouched: no
 * preventDefault, no stopPropagation, no state of its own. The
 * renderer arms (interact mode on, the canvas's touch word back
 * to "none"), and the same press enters the armed handler.
 *
 * What it never does: touch the renderer, the calendar, the
 * camera, selection, or any protected module. It watches the
 * container's own interact events only to know whether the
 * Sphere already stands armed, so an armed press is never
 * spoken over. A keeper's Exit still ends the session exactly
 * as it always has; the next press on the face is the keeper
 * asking again, and it arms again — the same standing the app
 * has always had through its gate exemption.
 */
(function () {
  "use strict";

  if (window.__sphereTouchArm) return;
  window.__sphereTouchArm = true;

  var container = document.getElementById("sphere-container");
  if (!container) return;

  var armed = false;
  container.addEventListener("sphere:interact-start", function () { armed = true; });
  container.addEventListener("sphere:interact-end", function () { armed = false; });

  function onFace(target) {
    if (!target || !target.closest) return false;
    var face = target.closest(
      "canvas.living-time-sphere-3d-canvas, canvas.living-time-sphere-canvas, svg.living-time-sphere-svg"
    );
    return !!face && container.contains(face);
  }

  container.addEventListener("pointerdown", function (event) {
    if (armed) return;
    if (event.isPrimary === false) return; // a second finger is the pinch's, and the pinch arms itself
    if (!onFace(event.target)) return;
    container.dispatchEvent(new CustomEvent("sphere:interact-request-start", { bubbles: false }));
  }, true);
})();
