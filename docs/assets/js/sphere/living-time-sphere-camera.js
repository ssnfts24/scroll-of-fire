(() => {
  "use strict";

  // Living Time Sphere — camera management for the 3D scene.
  // Works with THREE.PerspectiveCamera.
  // Does not import THREE directly; receives camera + renderer from renderer-3d.

  const MIN_ZOOM = 0.72;   // B7.37 deep-focus: allows controlled inspection inside the calendar membrane
  const MAX_ZOOM = 10.0;  // furthest allowed — widened Dec 3, 2026 (Aaron: "we can expand further out as needed"), so the whole instrument, shells and crown together, can be given air at the far stop
  const FOV      = 55;    // field-of-view degrees

  /*
   * THE INSIDE VIEW (Aaron, Dec 3, 2026): the zoom is one
   * continuous travel in three regimes. Outside the Hearth
   * room's bars the camera orbits as shipped. The bars are the
   * room's ten brass meridian ribs — a half-torus shell of
   * radius 0.585 around the centre (sphere-hearth-centre.js,
   * buildRoom) — and crossing them flips the viewpoint: inside,
   * the camera stands at the centre, hooked on the axis pole,
   * looking out. The hook is the pole's point above the plate
   * and its globe, below the room's first latitude ring.
   *
   * The flip is engineered in _apply() only. Through the band
   * (TRAVEL_FLOOR < dist <= ROOM_SHELL_RADIUS) the camera's
   * position slides along the ray from the shell point (where
   * the orbit derivation places it at the shell) to the hook,
   * while the gaze follows the through-centre direction the
   * orbit view itself has at the shell — looking out from the
   * hook in the direction the keeper was already facing, so
   * the crossing reads as passing through the bars, never as
   * a cut, and the view direction is identical on both sides
   * of the shell at the meeting point. At the floor the camera
   * rests on the hook. Drag state (theta/phi) is untouched by
   * the flip: the same drag that turned the orbit turns the
   * gaze, in the same direction — drag left looks left, drag
   * down pitches the gaze down toward the fire — the orbit
   * drag's own travel continued through the centre.
   *
   * MIN_ZOOM stays the floor of the shipped stand-back
   * behaviours' own arithmetic (presets, centre mode); the
   * keeper's travel itself — wheel, pinch, zoom(), flights and
   * setState — now runs to TRAVEL_FLOOR, so the centre is a
   * place you stand, not a stop you hit.
   */
  const ROOM_SHELL_RADIUS = 0.585;  // the bars: the room's meridian ribs
  const TRAVEL_FLOOR = 0.30;        // the hook rest: the zoom's near end
  const HOOK = Object.freeze({ x: 0, y: 0.21, z: 0 });  // the axis pole's standing point

  // Mode-specific camera targets: { distance, phi, theta, targetRadius }
  // phi:   vertical angle from XZ plane (0 = horizontal, π/2 = top-down)
  // theta: horizontal rotation from +Z axis
  // The Years preset stands at 4.6 (Dec 3, 2026, the detail
  // pass at the Years stop): 3.75 never reached the years stage
  // at all (the stage begins at 4.45), so the tab named Years
  // landed on the year stage and the keeper pinched out by hand
  // to wherever the instrument shrank small in its stage. 4.6 is
  // the years stage standing with the cage at ~72% of a phone
  // stage's width (measured, sphere-inside probe).
  const MODE_POSITIONS = Object.freeze({
    today:   Object.freeze({ distance: 2.25, phi: 0.78, theta: Math.PI, targetRadius: 0.2 }),
    passage: Object.freeze({ distance: 2.35, phi: 0.62, theta: Math.PI * 0.92, targetRadius: 0.1 }),
    years:   Object.freeze({ distance: 4.6, phi: 0.82, theta: Math.PI, targetRadius: 0.05 }),
    pattern: Object.freeze({ distance: 2.05, phi: 1.28, theta: Math.PI, targetRadius: 0.08 }),
    default: Object.freeze({ distance: 2.8, phi: 0.7, theta: Math.PI, targetRadius: 0 }),
  });

  // ── Internal state ─────────────────────────────────────────────────

  let _cam     = null;   // THREE.PerspectiveCamera
  let _target  = { x: 0, y: 0, z: 0 };  // look-at point (always origin)
  let _mode    = "today";

  // Current spherical coords (the camera orbits the origin)
  let _phi     = MODE_POSITIONS.default.phi;
  let _theta   = MODE_POSITIONS.default.theta;
  let _dist    = MODE_POSITIONS.default.distance;

  // Drag state
  let _dragging    = false;
  let _dragStartX  = 0;
  let _dragStartY  = 0;
  let _dragPhi0    = 0;
  let _dragTheta0  = 0;

  /*
   * MOVEMENT (Sphere deep-fix, Aaron, Nov 22, 2026: the Sphere "needs
   * to move and work perfect and professionally"). Two gaps measured
   * in the old camera: a drag stopped dead the instant the finger
   * lifted (no glide — the instrument felt switched off, not spun),
   * and each wheel notch teleported the distance (no easing — the
   * zoom arrived in steps, not as a movement).
   *
   * _glide: release velocity from the drag itself, decayed with
   * friction in tick(). It is the keeper's own momentum, never an
   * added animation: a slow release glides a little, a flick glides
   * further, and any new touch, transition, or programmatic move
   * cancels it. Reduced-motion keepers get no glide.
   * _distTarget: the wheel's destination; tick() eases _dist to it
   * so a notch is a smooth approach. Pinch DISTANCE stays direct
   * (a pinch is the hand itself; easing it would feel like lag);
   * the pinch's angles take the smoothed road since the Dec 18,
   * 2026 cure — see INPUT SMOOTHING below.
   */
  let _dragSamples = [];   // recent { t, theta, phi } while dragging
  let _glide       = null; // { vTheta, vPhi } in radians per millisecond
  let _distTarget  = null;
  let _distEaseLastMs = 0;

  /*
   * INPUT SMOOTHING (Sphere cure, Fault 3 — Aaron's release word,
   * Dec 18, 2026): a drag used to set _theta/_phi straight from
   * the finger, so every tremor and every dropped frame printed
   * directly onto the view. The hand now names a TARGET
   * (_thetaTarget/_phiTarget — the finger's own angles, computed
   * with the old direct set's exact arithmetic from the drag's
   * start anchors) and the camera eases toward it with the wheel
   * zoom's own shape, step = 1 − exp(−dt/110), the law already
   * proven for wheel travel. The ease advances both in tick()
   * and inside onPointerMove itself, so it runs at the hand's
   * own cadence even between frames. 110 ms is a short lerp, not
   * a chase: the view stays on the finger; the jitter does not.
   * Pinch distance stays direct (a pinch is the hand itself;
   * easing it would feel like lag) — only the pinch's angles
   * take the target road: the twist arrives as setState({theta})
   * inside a pinch, and setState routes angles to the targets
   * while a pinch stands. Every non-gesture write of _theta/_phi
   * writes the targets too, so a target diverges from the camera
   * only under a hand, and isSettling() names that divergence.
   * Release inertia is born from the SMOOTHED motion: the
   * samples below record the eased position, never the raw
   * finger, so the glide's velocity is the camera's own.
   */
  let _thetaTarget = _theta;
  let _phiTarget   = _phi;
  let _angleEaseLastMs = 0;
  const ANGLE_SNAP = 0.0005;   // below this the ease lands exactly

  function _anglesPending() {
    return Math.abs(_thetaTarget - _theta) > ANGLE_SNAP
        || Math.abs(_phiTarget - _phi) > ANGLE_SNAP;
  }

  // True while the camera is still easing onto the hand's
  // target angles — the animation loop keeps tick() alive for
  // it (isAnimating()'s shipped body is untouched).
  function isSettling() { return _anglesPending(); }

  // Record the SMOOTHED position in the release window, pruned
  // to the last ~120 ms of the hand, exactly as the direct
  // camera pruned its samples.
  function _pushDragSample(now) {
    _dragSamples.push({ t: now, theta: _theta, phi: _phi });
    while (_dragSamples.length > 2 && now - _dragSamples[0].t > 120) {
      _dragSamples.shift();
    }
  }

  // Advance the angle ease by real elapsed time, the wheel
  // ease's own dt clamp and shape. Returns true when the
  // camera moved. Snaps the last fraction so the camera lands
  // exactly on the hand's resting point.
  function _advanceAngleEase(nowMs) {
    if (!_anglesPending()) { _angleEaseLastMs = nowMs; return false; }
    const dt = Math.min(Math.max(nowMs - (_angleEaseLastMs || nowMs), 0), 64);
    _angleEaseLastMs = nowMs;
    if (dt <= 0) return false;
    const step = 1 - Math.exp(-dt / 110);
    _theta += (_thetaTarget - _theta) * step;
    _phi   += (_phiTarget - _phi) * step;
    if (Math.abs(_thetaTarget - _theta) <= ANGLE_SNAP) _theta = _thetaTarget;
    if (Math.abs(_phiTarget - _phi) <= ANGLE_SNAP) _phi = _phiTarget;
    _apply();
    return true;
  }

  // Two-pointer / right-drag pan state. Pan moves the look target while
  // preserving the camera orbit around that target.
  let _panning = false;
  let _panStartX = 0;
  let _panStartY = 0;
  let _panTarget0 = { x: 0, y: 0, z: 0 };
  const MAX_PAN = 1.6;

  // Idle drift
  let _driftEnabled  = false;
  let _driftRate     = 0.00008;   // radians per millisecond
  let _lastDriftTime = 0;

  // ── Centre mode (P1 — Aaron's approval, Nov 29, 2026) ─────────
  // The Hearth stands at the Sphere's centre, inside the fit
  // distance the shipped behaviours defend. Centre mode is the
  // one named exception: entered and left only by the keeper's
  // own act (the page layer's "The Hearth" / "See the whole
  // Sphere" controls), it suspends the two stand-back behaviours
  // — the resize fit stand-back in resize() and the drift
  // fit-floor ease in tick() — for centre only, so a keeper can
  // DWELL at the heart instead of being carried back out.
  // Everything outside centre mode is exactly as shipped: same
  // clamps (the centre distance itself respects MIN_ZOOM), same
  // presets, same feel. Leaving restores the saved state whole —
  // distance, angles, target, and drift as they stood.
  const CENTRE_DIST = 0.8;    // inside the membrane, within MIN_ZOOM's law
  const CENTRE_PHI  = 0.42;   // a standing eye, slightly above the plate
  let _centreActive = false;
  let _centreSaved  = null;   // { dist, phi, theta, targetX/Y/Z, driftEnabled }

  // Transition state for smooth mode changes
  let _transition    = null;      // { fromDist, fromPhi, fromTheta, toDist, toPhi, toTheta, startMs, durationMs }

  // Notification callbacks
  let _onChange      = null;      // () => void — called when camera position changes

  // B7.35 — camera transactions collapse multi-touch twist + pinch + pan into
  // one matrix/projection update per animation frame instead of three or four.
  let _batchDepth = 0;
  let _batchDirty = false;

  // ── Lifecycle ──────────────────────────────────────────────────────

  // The stage's aspect, tracked so presets can frame the whole
  // instrument in portrait (corrective, Aaron, Nov 20, 2026:
  // on his phone the armillary's rings were cropped at the
  // resting view — the presets were distances chosen for a
  // landscape disc, and a portrait stage's narrow horizontal
  // field cut the wider armillary dressing at both sides).
  let _aspect = 0;

  // The distance at which a sphere of the instrument's radius
  // (the cage at 1.07 plus its labels' margin) fits BOTH fields
  // of view at the current aspect.
  const FIT_RADIUS = 1.18;
  function _fitDistance() {
    if (!_aspect) return 0;
    // Desktop-width corrective (Nov 20): the fit used to exist
    // only in portrait (aspect < 1) — at desktop width it
    // returned 0, so no preset, resize, or drift state had any
    // framing floor, and the resting distances (chosen for a
    // landscape disc) sat BELOW the distance the instrument's
    // full height needs in the vertical field. The fit is the
    // nearer of the two fields at EVERY aspect: in portrait the
    // horizontal field binds (the original formula, unchanged);
    // in landscape the vertical field binds.
    const halfFov = Math.tan((FOV * Math.PI) / 360);
    const sinHalfVertical = halfFov / Math.sqrt(1 + halfFov * halfFov);
    const sinHalfHorizontal = (halfFov * _aspect) / Math.sqrt(1 + halfFov * halfFov * _aspect * _aspect);
    return FIT_RADIUS / Math.min(sinHalfVertical, sinHalfHorizontal);
  }

  function create(THREE, containerWidth, containerHeight) {
    _aspect = containerWidth / containerHeight;
    _cam = new THREE.PerspectiveCamera(FOV, _aspect, 0.035, 50);
    _apply();
    return _cam;
  }

  function resize(width, height) {
    if (!_cam) return;
    _aspect = width / height;
    _cam.aspect = _aspect;
    _cam.updateProjectionMatrix();
    // A stage that grows more portrait (the phone's frame
    // settling, a resize) must never leave the resting view
    // cropped: if the current distance no longer frames the
    // instrument, stand back to the fit — never zoom in.
    // Centre mode (P1) is the one named exception: a keeper
    // dwelling at the heart is not stood back by a resize.
    // Orrery view reads the field's fit instead of the bare
    // instrument's: while the view stands, a resize stands
    // the camera back to the FIELD's framing, never tighter.
    // Camera union (Dec 3, 2026, Aaron's word): the inside
    // stands above the Orrery here — a keeper inside the
    // Sphere is never stood back by a resize, whichever view
    // stands outside.
    const fit = _orreryActive
      ? Math.max(_fitDistance() || 0, _fitDistanceFor(ORRERY_FIT_RADIUS) || 0)
      : _restingFit();
    if (fit && _dist < fit && !_dragging && !_centreActive && !isInside()) {
      _dist = Math.min(fit, MAX_ZOOM);
      _apply();
    }
  }

  /*
   * The resting fit (R9 completed, Dec 6, 2026): the two
   * stand-backs — this resize floor and the drift floor in
   * update() — exist so the resting view is never cropped.
   * The days-visibility law redefines the resting frame
   * itself: for every mode but Years, the frame the camera
   * rests in is the Working seat, so the floors stand at the
   * capped fit, not the raw full-instrument fit. Without
   * this, the boot's own first resize stood the camera back
   * out to ≈3.66 and the capped preset never stood at all —
   * measured in the programme's own browser pass.
   */
  function _restingFit() {
    const fit = _fitDistance();
    if (!fit) return fit;
    if (_mode === "years") return fit;
    return Math.min(fit, _workingFitCap());
  }

  function _isMobileViewport() {
    return typeof window !== "undefined" && window.innerWidth < 680;
  }

  /*
   * R9 — the boot lands in the Working country (days-visibility
   * law, Dec 6, 2026; the study's F1). The full-instrument fit
   * on a portrait phone stage measures ≈3.66 — the FAR band,
   * where day numbers are hidden — so a phone visitor's first
   * frame could not show the days the page exists to show. The
   * resting presets (every mode but the Years stop, whose home
   * IS the far country) therefore cap the fit's contribution at
   * the Working country's outer line minus a margin: phone
   * 3.01 − 0.16 ≈ 2.85, desktop 3.25 − 0.16 ≈ 3.09. The two
   * stand-backs (resize and drift) floor at the same capped
   * fit through _restingFit — the resting frame itself is
   * the law's, so a resize or an idle minute cannot walk the
   * opening seat back out to the far country.
   */
  function _workingFitCap() {
    const w = typeof window !== "undefined" ? (window.innerWidth || 1024) : 1024;
    const offset = w < 480 ? 0.24 : (w < 760 ? 0.12 : 0);
    return 3.25 - offset - 0.16;
  }

  function _presetForMode(mode) {
    const base = MODE_POSITIONS[mode] || MODE_POSITIONS.default;
    if (!_isMobileViewport()) {
      // Even on a desktop window gone portrait-narrow, the
      // resting presets frame the whole instrument.
      const fit = _fitDistance();
      const cap = mode === "years" ? MAX_ZOOM : _workingFitCap();
      return fit ? { ...base, distance: Math.max(base.distance, Math.min(fit, cap)) } : base;
    }
    return {
      ...base,
      // Sphere page rebuild (Nov 20, 2026) — the audit's F6: the
      // old mobile rule zoomed IN by 0.35 to fill the width, which
      // cropped the tilted ring at the stage's bottom edge and cut
      // the lowest day numbers in half. Framing wins over filling:
      // on a phone the preset now stands slightly FURTHER back, so
      // the whole ring and its numbers stay inside the stage.
      // Corrective (Nov 20, 09:11 PST): +0.3 was not enough for
      // the armillary face in a portrait stage — the preset now
      // also respects the true fit distance for the stage's
      // aspect, so the whole instrument, rings and all, stands
      // inside the frame at rest.
      distance: Math.max(
        MIN_ZOOM,
        base.distance + (mode === "years" ? -0.1 : 0.3),
        Math.min(_fitDistance() || 0, mode === "years" ? MAX_ZOOM : _workingFitCap())
      ),
      phi: mode === "pattern" ? Math.min(1.42, base.phi + 0.05) : base.phi,
      targetRadius: mode === "today" ? 0.26 : mode === "pattern" ? 0.12 : base.targetRadius,
    };
  }

  function _resolveFocusTarget(mode, focus = {}) {
    const preset = _presetForMode(mode);
    const target = focus.target || {};
    return {
      dist: focus.dist ?? preset.distance,
      phi: focus.phi ?? preset.phi,
      theta: focus.theta ?? preset.theta,
      targetX: target.x ?? 0,
      targetY: target.y ?? 0,
      targetZ: target.z ?? 0,
    };
  }

  // ── Position helpers ──────────────────────────────────────────────

  function _apply() {
    if (!_cam) return;
    if (_batchDepth > 0) {
      _batchDirty = true;
      return;
    }
    const cosPhi = Math.cos(_phi);
    const sinPhi = Math.sin(_phi);
    const sinTheta = Math.sin(_theta);
    const cosTheta = Math.cos(_theta);
    if (_dist > ROOM_SHELL_RADIUS) {
      // Outside the bars: the shipped orbit derivation, unchanged.
      _cam.position.set(
        _dist * cosPhi * sinTheta,
        _dist * sinPhi,
        _dist * cosPhi * cosTheta
      );
      _cam.lookAt(_target.x, _target.y, _target.z);
    } else {
      /*
       * The band and the inside. The position slides from the
       * shell point (t = 1, exactly where the orbit derivation
       * stands at the shell) to the hook (t = 0, the travel
       * floor). The gaze follows the through-centre direction
       * — the direction the orbit view looks at the shell —
       * so at the shell the two derivations agree in position
       * and direction both, and the crossing is continuous.
       * The pan target does not hold sway here: the hook holds
       * the camera, and the gaze is theta/phi alone.
       */
      const t = Math.max(0, Math.min(1,
        (_dist - TRAVEL_FLOOR) / (ROOM_SHELL_RADIUS - TRAVEL_FLOOR)));
      const sx = ROOM_SHELL_RADIUS * cosPhi * sinTheta;
      const sy = ROOM_SHELL_RADIUS * sinPhi;
      const sz = ROOM_SHELL_RADIUS * cosPhi * cosTheta;
      _cam.position.set(
        HOOK.x + (sx - HOOK.x) * t,
        HOOK.y + (sy - HOOK.y) * t,
        HOOK.z + (sz - HOOK.z) * t
      );
      _cam.lookAt(
        _cam.position.x - cosPhi * sinTheta,
        _cam.position.y - sinPhi,
        _cam.position.z - cosPhi * cosTheta
      );
    }
    _cam.updateProjectionMatrix();
    if (_onChange) _onChange();
  }

  // True while the camera stands inside the Hearth room's bars
  // (the band counts: the crossing has begun). The room stands
  // on this word (sphere-hearth-centre.js) and the stand-back
  // behaviours suspend on it, exactly as for centre mode.
  function isInside() {
    return _dist <= ROOM_SHELL_RADIUS;
  }

  // The travel's living state, read by the day-world adapter
  // (the years-rotation flow rides only the keeper's own hand)
  // and by any surface that needs to know which regime the
  // camera stands in. Additive: no behaviour rides on it here.
  function travelState() {
    return Object.freeze({
      dragging: _dragging,
      panning: _panning,
      gliding: !!_glide,
      transitioning: !!_transition,
      easing: _distTarget != null,
      inside: isInside(),
      centre: _centreActive,
    });
  }

  // The keeper's travel clamp: the zoom's roads run from the
  // hook rest out to MAX_ZOOM. (MIN_ZOOM remains the shipped
  // floor for presets and centre mode's own arithmetic.)
  function _travelClamp(dist) {
    return Math.max(TRAVEL_FLOOR, Math.min(MAX_ZOOM, dist));
  }

  function batch(fn) {
    _batchDepth++;
    try {
      return typeof fn === "function" ? fn() : undefined;
    } finally {
      _batchDepth = Math.max(0, _batchDepth - 1);
      if (_batchDepth === 0 && _batchDirty) {
        _batchDirty = false;
        _apply();
      }
    }
  }

  // ── Smooth transition ────────────────────────────────────────────

  function _lerpAngle(a, b, t) {
    // Lerp angles correctly (no over-the-top wrapping needed for phi/theta)
    return a + (b - a) * t;
  }

  function _easeInOut(t) {
    return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
  }

  // Called from the animation loop.
  function tick(nowMs) {
    let dirty = false;

    // Release glide — the drag's own momentum, friction-decayed.
    if (_glide && !_transition && !_dragging && !_panning) {
      const dt = Math.min(Math.max(nowMs - (_glide.lastMs || nowMs), 0), 64);
      if (dt > 0) {
        const decay = Math.exp(-dt / 140);
        _glide.vTheta *= decay;
        _glide.vPhi *= decay;
        _theta += _glide.vTheta * dt;
        _phi = Math.max(-1.5, Math.min(1.5, _phi + _glide.vPhi * dt));
        _thetaTarget = _theta;   // the glide owns the angles; targets ride along
        _phiTarget = _phi;
        if (_phi <= -1.5 || _phi >= 1.5) _glide.vPhi = 0;
        _glide.lastMs = nowMs;
        _apply();
        dirty = true;
        if (Math.abs(_glide.vTheta) < 0.00005 && Math.abs(_glide.vPhi) < 0.00005) {
          _glide = null;
        }
      }
    }

    // Input smoothing — ease the camera onto the hand's target
    // angles: under a drag or pinch, and as the short closing
    // ease after a release that earned no glide. While dragging,
    // each advance also samples the smoothed position into the
    // release window the glide's velocity is read from.
    if (!_transition && (_dragging || _pinchStart != null || _anglesPending())) {
      if (_advanceAngleEase(nowMs)) {
        dirty = true;
        if (_dragging) _pushDragSample(nowMs);
      }
    }

    // Wheel zoom easing — approach the notch's destination smoothly.
    if (_distTarget != null && !_transition && !_dragging && _pinchStart == null) {
      const dt = Math.min(Math.max(nowMs - (_distEaseLastMs || nowMs), 0), 64);
      _distEaseLastMs = nowMs;
      if (dt > 0) {
        const step = 1 - Math.exp(-dt / 110);
        _dist += (_distTarget - _dist) * step;
        if (Math.abs(_distTarget - _dist) < 0.002) {
          _dist = _distTarget;
          _distTarget = null;
        }
        _dist = _travelClamp(_dist);
        _apply();
        dirty = true;
      }
    }

    // Animate transition
    if (_transition) {
      const elapsed = nowMs - _transition.startMs;
      const t = Math.min(elapsed / _transition.durationMs, 1);
      const e = _easeInOut(t);
      _dist  = _lerpAngle(_transition.fromDist,  _transition.toDist,  e);
      _phi   = _lerpAngle(_transition.fromPhi,   _transition.toPhi,   e);
      _theta = _lerpAngle(_transition.fromTheta, _transition.toTheta, e);
      _target.x = _lerpAngle(_transition.fromTargetX, _transition.toTargetX, e);
      _target.y = _lerpAngle(_transition.fromTargetY, _transition.toTargetY, e);
      _target.z = _lerpAngle(_transition.fromTargetZ, _transition.toTargetZ, e);
      _thetaTarget = _theta;   // a named flight owns the angles; targets ride along
      _phiTarget = _phi;
      _apply();
      dirty = true;
      if (t >= 1) _transition = null;
    }

    // Idle drift (only when no transition and not dragging).
    // Inside the bars drift does not run at all (Dec 3, 2026):
    // the keeper standing at the hook is never turned by an
    // unattended hand, and no fit floor eases them back out —
    // the inside suspensions extend centre mode's own law.
    if (_driftEnabled && !_transition && !_dragging && !isInside()) {
      const dt = nowMs - _lastDriftTime;
      _lastDriftTime = nowMs;
      if (dt > 0 && dt < 500) { // guard against tab wake-up jumps
        _theta = (_theta + _driftRate * dt) % (Math.PI * 2);
        _thetaTarget = _theta;
        // Desktop-width corrective (Nov 20): the fit floor
        // holds DURING drift, at every aspect. The unattended
        // camera may wander in theta, but it never sits closer
        // than the framing distance — if a flight or a resize
        // left it inside the fit, drift eases it back out to
        // the frame instead of turning inside a cropped face.
        // A keeper's own zoom is untouched: dragging stops
        // drift, and this branch never runs under their hand.
        // Centre mode (P1) suspends this ease for centre only:
        // a keeper dwelling at the heart stays there — the fit
        // reads as no floor while centre mode stands. Orrery
        // view raises the floor to the field's fit instead:
        // drift may turn the instrument from above, but it
        // never eases in past the framing the view was
        // entered at. Camera union (Dec 3, 2026): the
        // precedence is dwelling first — centre mode or
        // inside reads as NO floor, above the Orrery's raised
        // floor, which stands above the plain fit.
        const fit = (_centreActive || isInside()) ? 0 : _orreryActive
          ? Math.max(_fitDistance() || 0, _fitDistanceFor(ORRERY_FIT_RADIUS) || 0)
          : _restingFit();
        if (fit && _dist < fit) {
          const goal = Math.min(fit, MAX_ZOOM);
          _dist += (goal - _dist) * 0.08;
          if (goal - _dist < 0.002) _dist = goal;
        }
        _apply();
        dirty = true;
      }
    }

    return dirty;
  }

  function startDrift(nowMs) {
    _driftEnabled  = true;
    _lastDriftTime = nowMs;
  }

  function stopDrift() {
    _driftEnabled = false;
  }

  function isDrifting() { return _driftEnabled; }

  // ── Orbit drag ───────────────────────────────────────────────────

  function onPointerDown(x, y) {
    _dragging    = true;
    _dragStartX  = x;
    _dragStartY  = y;
    _dragPhi0    = _phi;
    _dragTheta0  = _theta;
    // The hand's target starts where the camera stands, and the
    // ease clock starts with the touch (input smoothing, above).
    _thetaTarget = _theta;
    _phiTarget   = _phi;
    _angleEaseLastMs = performance.now();
    _transition  = null;  // cancel any in-flight transition
    _glide       = null;  // a fresh touch owns the instrument again
    _distTarget  = null;
    _dragSamples = [{ t: performance.now(), theta: _theta, phi: _phi }];
    stopDrift();
  }

  function onPointerMove(x, y) {
    if (!_dragging) return false;
    const dx = x - _dragStartX;
    const dy = y - _dragStartY;
    // The finger names the target — the old direct set's exact
    // arithmetic — and the ease advances toward it here, at the
    // hand's own cadence, as well as in tick() (input smoothing,
    // above). The sample records the SMOOTHED position, so the
    // release glide is born from the camera's own eased motion.
    _thetaTarget = _dragTheta0 - dx * 0.007;
    _phiTarget   = Math.max(-1.5, Math.min(1.5, _dragPhi0 + dy * 0.005));
    const now = performance.now();
    _advanceAngleEase(now);
    _pushDragSample(now);
    return true;
  }

  function onPointerUp() {
    _dragging = false;
    /*
     * Hand the drag's own velocity to the glide. Velocity comes from
     * the oldest sample still inside the release window, so a drag
     * that slowed to a stop before lifting does not jump. Flicks are
     * clamped; a deliberate slow release produces no glide at all.
     * The samples are the SMOOTHED positions (input smoothing,
     * above): the glide starts from where the camera actually is,
     * at the speed the camera was actually moving — never from
     * the raw finger. A final sample is taken at the release
     * instant and the window is pruned by the clock, so a hand
     * that held still before lifting leaves only still samples
     * in the window and earns no glide.
     */
    const reduced = typeof globalThis.matchMedia === "function"
      && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gliding = false;
    if (!reduced) {
      const now = performance.now();
      _dragSamples.push({ t: now, theta: _theta, phi: _phi });
      while (_dragSamples.length > 1 && now - _dragSamples[0].t > 120) {
        _dragSamples.shift();
      }
      if (_dragSamples.length > 1) {
        const first = _dragSamples[0];
        const last = _dragSamples[_dragSamples.length - 1];
        const dt = last.t - first.t;
        if (dt >= 24) {
          const clampV = v => Math.max(-0.02, Math.min(0.02, v));
          const vTheta = clampV((last.theta - first.theta) / dt);
          const vPhi = clampV((last.phi - first.phi) / dt);
          if (Math.abs(vTheta) > 0.0004 || Math.abs(vPhi) > 0.0004) {
            _glide = { vTheta, vPhi, lastMs: performance.now() };
            gliding = true;
          }
        }
      }
    }
    if (gliding) {
      // The glide owns the angles from the smoothed position it
      // starts from; the hand's targets retire to that position.
      _thetaTarget = _theta;
      _phiTarget = _phi;
    }
    // No glide: the targets stand where the finger left them and
    // tick()'s closing ease (kept alive by isSettling()) lands
    // the camera on them exactly — the view still comes to rest
    // where the hand pointed, by the short lerp instead of a jump.
    _dragSamples = [];
  }

  function isDragging() { return _dragging || _panning; }

  function onPanStart(x, y) {
    _panning = true;
    _panStartX = x;
    _panStartY = y;
    _panTarget0 = { ..._target };
    _transition = null;
    _glide = null;
    stopDrift();
  }

  function onPanMove(x, y) {
    if (!_panning || !_cam) return false;
    // Inside the bars the hook holds the camera (Dec 3, 2026):
    // a pan has nothing to move — the gaze turns on the drag,
    // and the look target stays the keeper's to restore outside.
    if (isInside()) return false;
    const dx = x - _panStartX;
    const dy = y - _panStartY;
    // Scale pan by camera distance so movement remains predictable at every zoom.
    const scale = Math.max(0.0007, _dist * 0.00115);
    const right = { x: _cam.matrix.elements[0], y: _cam.matrix.elements[1], z: _cam.matrix.elements[2] };
    const up = { x: _cam.matrix.elements[4], y: _cam.matrix.elements[5], z: _cam.matrix.elements[6] };
    const nx = _panTarget0.x - right.x * dx * scale + up.x * dy * scale;
    const ny = _panTarget0.y - right.y * dx * scale + up.y * dy * scale;
    const nz = _panTarget0.z - right.z * dx * scale + up.z * dy * scale;
    const len = Math.hypot(nx, ny, nz);
    const f = len > MAX_PAN ? MAX_PAN / len : 1;
    _target.x = nx * f; _target.y = ny * f; _target.z = nz * f;
    _apply();
    return true;
  }

  function onPanEnd() { _panning = false; }

  function centerTarget(animated = true) {
    moveTo({ targetX: 0, targetY: 0, targetZ: 0, animated, nowMs: performance.now(), durationMs: 500 });
  }

  // ── Zoom ─────────────────────────────────────────────────────────

  function zoom(delta) {
    _dist = _travelClamp(_dist + delta);
    _transition = null;
    _distTarget = null;
    _apply();
  }

  function onWheel(e) {
    /*
     * A wheel notch names a destination, not a teleport: tick()
     * eases _dist to _distTarget (110 ms time constant), so stacked
     * notches accumulate into one smooth approach instead of a
     * staircase. Same total travel as the old direct zoom.
     */
    const base = _distTarget != null ? _distTarget : _dist;
    let destination = base + e.deltaY * 0.005;
    /*
     * The stride rule (days-visibility law, Dec 6, 2026, §2 —
     * the study's F2: one wheel notch travelled ≈1.32 distance
     * units, wider than the whole medium or near band, so the
     * wheel road crossed whole countries without ever resting
     * in them). A wheel destination now clamps at the next
     * country line until the glide lands; the next notch may
     * cross the next line. Pinch, being the hand itself, is
     * unchanged.
     */
    const zoomLaw = globalThis.LivingTimeSphereSemanticZoom;
    if (typeof zoomLaw?.clampTravelDestination === "function") {
      destination = zoomLaw.clampTravelDestination({
        from: _dist,
        to: destination,
        screenWidth: typeof window !== "undefined" ? (window.innerWidth || 1024) : 1024,
      });
    }
    _distTarget = _travelClamp(destination);
    _distEaseLastMs = performance.now();
    _transition = null;
    _glide = null;
    if (_onChange) _onChange();
  }

  // Pinch-to-zoom: call onPinchStart with initial distance, then onPinchMove.
  let _pinchStart = null;
  let _pinchDist0 = 0;

  function onPinchStart(pixelDist) {
    _pinchStart = _dist;
    _pinchDist0 = pixelDist;
    _distTarget = null; // the hand owns the distance while pinching
    _glide = null;
    // The pinch's angles start from where the camera stands;
    // the twist eases onto its targets from here (setState).
    _thetaTarget = _theta;
    _phiTarget   = _phi;
    _angleEaseLastMs = performance.now();
  }

  function onPinchMove(pixelDist) {
    if (_pinchStart == null) return;
    const scale = _pinchDist0 / Math.max(pixelDist, 1);
    _dist = _travelClamp(_pinchStart * scale);
    _apply();
  }

  function onPinchEnd() {
    _pinchStart = null;
  }

  // ── Named positions ───────────────────────────────────────────────

  function setMode(mode, nowMs, animated, focus) {
    // A deliberate new view ends centre mode (P1) and Orrery
    // view alike: the keeper has chosen another place to
    // stand, so the stand-back behaviours are the shipped
    // ones again from here.
    _centreActive = false;
    _centreSaved = null;
    _orreryActive = false;
    _orrerySaved = null;
    _mode = mode || _mode;
    moveTo({ ..._resolveFocusTarget(_mode, focus), nowMs, animated });
  }

  // ── Centre mode (P1) ───────────────────────────────────────────

  function _reducedMotion() {
    return typeof globalThis.matchMedia === "function"
      && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  // Enter centre mode: save the standing state whole, stop the
  // drift, and fly to the heart — inside the shipped clamps, at
  // a distance a keeper's own pinch could already reach. Only
  // the keeper's act (the page layer's Hearth control) calls
  // this. Returns false when already at the centre.
  function enterCentre(nowMs, animated = true) {
    if (_centreActive) return false;
    // One named view at a time: entering the centre leaves
    // Orrery view, as a deliberate setMode does.
    _orreryActive = false;
    _orrerySaved = null;
    _centreSaved = {
      dist: _dist,
      phi: _phi,
      theta: _theta,
      targetX: _target.x,
      targetY: _target.y,
      targetZ: _target.z,
      driftEnabled: _driftEnabled,
    };
    _centreActive = true;
    stopDrift();
    moveTo({
      dist: CENTRE_DIST,
      phi: CENTRE_PHI,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      nowMs,
      animated: animated && !_reducedMotion(),
      durationMs: 900,
    });
    return true;
  }

  // Leave centre mode: restore the saved state whole — the same
  // distance, angles and target the keeper left, and drift as it
  // stood — and hand the camera back to the shipped behaviours.
  function exitCentre(nowMs) {
    if (!_centreActive) return false;
    const saved = _centreSaved;
    _centreActive = false;
    _centreSaved = null;
    if (saved) {
      moveTo({
        dist: saved.dist,
        phi: saved.phi,
        theta: saved.theta,
        targetX: saved.targetX,
        targetY: saved.targetY,
        targetZ: saved.targetZ,
        nowMs,
        animated: !_reducedMotion(),
        durationMs: 900,
      });
      if (saved.driftEnabled) startDrift(nowMs || performance.now());
    }
    return true;
  }

  function isCentreActive() { return _centreActive; }

  // ── Orrery view (Dec 2, 2026 — Aaron's verdict on the ──────
  // first Orrery build, PR #448) ─────────────────────────────
  // Orrery Mode is a VIEW of the one instrument, never a
  // second instrument: the first build hid the Sphere behind
  // a flat drawing of it, and Aaron's verdict was that the
  // mode must be "the actual sphere but like how it's viewed
  // changes". So the view is a named camera state on the P1
  // centre pattern exactly: entered and left only by the
  // keeper's own act (the page layer's Orrery control), the
  // standing state saved whole and restored whole, and the
  // torus field the mode exists for drawn in the Sphere's own
  // scene by its companion layer, not in any overlay.
  //
  // Entering turns the eye to the instrument's own
  // straight-down limit — phi 1.5 is the shipped drag clamp,
  // as far above as the Sphere itself ever lets a keeper
  // stand — at a distance framed for the field's reach, the
  // keeper's theta kept, so the day they were looking at
  // stays the day under their eye. The two stand-back
  // behaviours read the field's fit while the view stands
  // (the resize stand-back and the drift fit-floor, at their
  // own places above), so nothing eases the camera inside
  // the framing. Everything outside Orrery view is exactly
  // as shipped: same clamps, same presets, same feel.
  const ORRERY_PHI        = 1.5;    // the shipped phi clamp: straight down, in the instrument's own law
  const ORRERY_FIT_RADIUS = 1.92;   // the field envelope (1.80) plus its labels' margin
  let _orreryActive = false;
  let _orrerySaved  = null;   // { dist, phi, theta, targetX/Y/Z, driftEnabled }

  // _fitDistance's own formula at another radius, standing
  // beside it rather than bending it: the distance at which
  // a disc of the given radius fits BOTH fields of view at
  // the current aspect.
  function _fitDistanceFor(radius) {
    if (!_aspect) return 0;
    const halfFov = Math.tan((FOV * Math.PI) / 360);
    const sinHalfVertical = halfFov / Math.sqrt(1 + halfFov * halfFov);
    const sinHalfHorizontal = (halfFov * _aspect) / Math.sqrt(1 + halfFov * halfFov * _aspect * _aspect);
    return radius / Math.min(sinHalfVertical, sinHalfHorizontal);
  }

  // Enter Orrery view: save the standing state whole, stop
  // the drift, and fly to the from-above stance — at the
  // field's fit or the keeper's own distance, whichever
  // stands further back, inside MAX_ZOOM as shipped. Only
  // the keeper's act (the page layer's Orrery control) calls
  // this. Returns false when already standing in the view.
  function enterOrrery(nowMs, animated = true) {
    if (_orreryActive) return false;
    // One named view at a time: entering the Orrery leaves
    // the centre, as a deliberate setMode does.
    _centreActive = false;
    _centreSaved = null;
    _orrerySaved = {
      dist: _dist,
      phi: _phi,
      theta: _theta,
      targetX: _target.x,
      targetY: _target.y,
      targetZ: _target.z,
      driftEnabled: _driftEnabled,
    };
    _orreryActive = true;
    stopDrift();
    const fit = Math.max(_fitDistance() || 0, _fitDistanceFor(ORRERY_FIT_RADIUS) || 0);
    moveTo({
      dist: Math.min(MAX_ZOOM, Math.max(_dist, fit)),
      phi: ORRERY_PHI,
      targetX: 0,
      targetY: 0,
      targetZ: 0,
      nowMs,
      animated: animated && !_reducedMotion(),
      durationMs: 1100,
    });
    return true;
  }

  // Leave Orrery view: restore the saved state whole — the
  // same distance, angles and target the keeper left, and
  // drift as it stood — and hand the camera back to the
  // shipped behaviours.
  function exitOrrery(nowMs) {
    if (!_orreryActive) return false;
    const saved = _orrerySaved;
    _orreryActive = false;
    _orrerySaved = null;
    if (saved) {
      moveTo({
        dist: saved.dist,
        phi: saved.phi,
        theta: saved.theta,
        targetX: saved.targetX,
        targetY: saved.targetY,
        targetZ: saved.targetZ,
        nowMs,
        animated: !_reducedMotion(),
        durationMs: 1100,
      });
      if (saved.driftEnabled) startDrift(nowMs || performance.now());
    }
    return true;
  }

  function isOrreryActive() { return _orreryActive; }

  function moveTo({ dist, phi, theta, targetX, targetY, targetZ, nowMs, animated, durationMs } = {}) {
    _glide = null;      // a named flight owns the camera
    _distTarget = null;
    if (!animated) {
      _dist  = _travelClamp(dist ?? _dist);
      _phi   = phi   ?? _phi;
      _theta = theta ?? _theta;
      _phiTarget = _phi;
      _thetaTarget = _theta;
      _target.x = targetX ?? _target.x;
      _target.y = targetY ?? _target.y;
      _target.z = targetZ ?? _target.z;
      _apply();
      return;
    }
    _transition = {
      fromDist:  _dist,
      fromPhi:   _phi,
      fromTheta: _theta,
      fromTargetX: _target.x,
      fromTargetY: _target.y,
      fromTargetZ: _target.z,
      toDist:    _travelClamp(dist ?? _dist),
      toPhi:     phi   ?? _phi,
      toTheta:   theta ?? _theta,
      toTargetX: targetX ?? _target.x,
      toTargetY: targetY ?? _target.y,
      toTargetZ: targetZ ?? _target.z,
      startMs:   nowMs || performance.now(),
      durationMs: durationMs || 700,
    };
  }

  function resetView(nowMs, focus) {
    setMode(_mode, nowMs, true, focus);
  }

  function focusMarker(theta, nowMs) {
    moveTo({ theta, nowMs, animated: true });
  }

  // ── State accessors ───────────────────────────────────────────────

  function onChangeCallback(fn) { _onChange = fn; }

  function getState() {
    return Object.freeze({ dist: _dist, phi: _phi, theta: _theta, driftEnabled: _driftEnabled });
  }

  function setState(s) {
    _glide = null;
    _distTarget = null;
    if (s.dist  != null) _dist  = _travelClamp(s.dist);
    // While a pinch stands, an angle written here is the hand's
    // twist: it names the target and the camera eases onto it,
    // exactly as a drag's angles do (Fault 3). The pinch's
    // distance never comes through here — onPinchMove sets it
    // direct. Outside a pinch a write is direct, as shipped,
    // and the targets ride along.
    if (s.phi   != null) {
      if (_pinchStart != null) _phiTarget = s.phi;
      else { _phi = s.phi; _phiTarget = _phi; }
    }
    if (s.theta != null) {
      if (_pinchStart != null) _thetaTarget = s.theta;
      else { _theta = s.theta; _thetaTarget = _theta; }
    }
    if (s.targetX != null) _target.x = s.targetX;
    if (s.targetY != null) _target.y = s.targetY;
    if (s.targetZ != null) _target.z = s.targetZ;
    _apply();
  }

  function isAnimating() {
    return !!_transition || _dragging || !!_glide || _distTarget != null;
  }

  globalThis.LivingTimeSphereCamera = Object.freeze({
    create,
    resize,
    tick,
    startDrift,
    stopDrift,
    isDrifting,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPanStart,
    onPanMove,
    onPanEnd,
    centerTarget,
    isDragging,
    zoom,
    onWheel,
    onPinchStart,
    onPinchMove,
    onPinchEnd,
    setMode,
    moveTo,
    resetView,
    focusMarker,
    enterCentre,
    exitCentre,
    isCentreActive,
    isInside,
    travelState,
    enterOrrery,
    exitOrrery,
    isOrreryActive,
    onChangeCallback,
    getState,
    setState,
    batch,
    isAnimating,
    isSettling,
    MODE_POSITIONS,
    MIN_ZOOM,
    MAX_ZOOM,
    ROOM_SHELL_RADIUS,
    TRAVEL_FLOOR,
    HOOK,
  });
})();
