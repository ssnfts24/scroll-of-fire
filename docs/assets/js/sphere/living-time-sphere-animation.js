(() => {
  "use strict";

  // Living Time Sphere — animation controller.
  // Manages the dirty-render loop, idle drift, breathing effects, and lifecycle events.
  // Does not hold a reference to THREE or the scene; callbacks handle rendering.

  // ── State ─────────────────────────────────────────────────────────

  let _rafId       = null;
  let _running     = false;
  let _dirty       = false;        // true = a render is needed
  let _paused      = false;        // true = page hidden or off-screen
  let _reducedMotion = false;
  let _lowPower    = false;

  // Effect enable flags (toggled per quality preset)
  let _idleDrift     = false;
  let _breathing     = false;
  let _passageFlow   = false;

  // Breathing animation (core luminosity)
  const BREATH_PERIOD_MS = 6000;   // 6 s per cycle — very slow
  let _breathPhase       = 0;      // 0–1

  // Passage flow (light traveling along the arc)
  const FLOW_PERIOD_MS   = 9000;
  let _flowPhase         = 0;      // 0–1

  // Registered effects: { id, onFrame(dt, nowMs) }
  const _effects = new Map();

  // Callbacks
  let _onRender  = null;   // () => void — triggers one WebGL render
  let _onDirty   = null;   // () => void — called when state changes requiring a render
  let _onError   = null;   // (error) => void — renderer fallback hook

  // Performance tracking
  let _frameCount = 0;
  let _fpsStart   = 0;
  let _lastFps    = 0;
  let _frameIntervalMs = 1000 / 60;
  let _lastProcessedFrameMs = 0;
  // B7.35 — stable interaction cadence is preferable to a saturated 60fps
  // loop on phones. This cap is enabled only while a touch gesture is active.
  let _interactionActive = false;
  let _interactionFpsCap = 30;

  // IntersectionObserver handle
  let _ioDisconnect = null;
  let _visibilityHandler = null;

  // ── Dirty-render helpers ──────────────────────────────────────────

  function markDirty() {
    _dirty = true;
    if (_onDirty) _onDirty();
    _scheduleFrame();
  }

  function isDirty() { return _dirty; }

  // ── Frame loop ────────────────────────────────────────────────────

  let _lastFrameMs = 0;
  // Sphere loop cure (Dec 28, 2026 — the web copy of the Living
  // Day v63.45 cure, struck under Aaron's release of that cure for
  // the site tree): consecutive frame errors are counted beside
  // the frame timestamp; a lone frame error no longer stops the
  // loop forever. Only 30 consecutive failures stop it, exactly
  // as the old law stopped it on the first. Control handling
  // only — no geometry, camera, motion, or label line moves.
  let _consecutiveFrameErrors = 0;

  function _needsContinuousFrames() {
    if (_breathing && !_reducedMotion && !_lowPower) return true;
    if (_passageFlow && !_reducedMotion && !_lowPower) return true;
    if (_effects.size > 0) return true;
    if (globalThis.LivingTimeSphereCamera?.isAnimating?.()) return true;
    // Sphere cure, Fault 3 (Dec 18, 2026): the camera's input
    // smoothing settles onto the hand's target angles for a
    // short lerp after a release that earned no glide — those
    // frames are continuous work too, or the ease would stall
    // mid-approach. No cadence changes: the caps below stand.
    if (globalThis.LivingTimeSphereCamera?.isSettling?.()) return true;
    return !!(_idleDrift && !_reducedMotion && !_lowPower &&
      globalThis.LivingTimeSphereCamera?.isDragging?.() === false &&
      globalThis.LivingTimeSphereCamera?.isDrifting?.());
  }

  function _scheduleFrame() {
    if (!_running || _paused || _rafId != null) return;
    _rafId = requestAnimationFrame(_frame);
  }

  function _frame(nowMs) {
    _rafId = null;
    if (_paused || !_running) return;
    const effectiveFrameIntervalMs = _interactionActive
      ? Math.max(_frameIntervalMs, 1000 / Math.max(20, _interactionFpsCap || 30))
      : _frameIntervalMs;
    if (_lastProcessedFrameMs > 0 && nowMs - _lastProcessedFrameMs < effectiveFrameIntervalMs) {
      if (_dirty || _needsContinuousFrames()) _scheduleFrame();
      return;
    }
    _lastProcessedFrameMs = nowMs;

    const dt = _lastFrameMs > 0 ? Math.min(nowMs - _lastFrameMs, 100) : 16;
    _lastFrameMs = nowMs;

    // FPS tracking
    _frameCount++;
    if (_fpsStart === 0) _fpsStart = nowMs;
    if (nowMs - _fpsStart > 1000) {
      _lastFps    = Math.round(_frameCount / ((nowMs - _fpsStart) / 1000));
      _frameCount = 0;
      _fpsStart   = nowMs;
    }

    try {
      // Idle drift — delegated to camera module
      if (_idleDrift && !_reducedMotion && !_lowPower) {
        if (globalThis.LivingTimeSphereCamera?.isDragging?.() === false &&
            globalThis.LivingTimeSphereCamera?.isDrifting?.()) {
          globalThis.LivingTimeSphereCamera.tick(nowMs);
          _dirty = true;
        }
      }

      // Breathing effect
      if (_breathing && !_reducedMotion && !_lowPower) {
        _breathPhase = (nowMs % BREATH_PERIOD_MS) / BREATH_PERIOD_MS;
        _dirty = true;
      }

      // Passage flow
      if (_passageFlow && !_reducedMotion && !_lowPower) {
        _flowPhase = (nowMs % FLOW_PERIOD_MS) / FLOW_PERIOD_MS;
        _dirty = true;
      }

      // External effects
      for (const [, eff] of _effects) {
        const result = eff.onFrame(dt, nowMs);
        if (result) _dirty = true;
      }

      // Camera transitions — and the input-smoothing settle
      // (Fault 3, Dec 18, 2026), which lives in the same tick.
      if (globalThis.LivingTimeSphereCamera?.isAnimating?.() ||
          globalThis.LivingTimeSphereCamera?.isSettling?.()) {
        globalThis.LivingTimeSphereCamera.tick(nowMs);
        _dirty = true;
      }

      // Render if anything changed
      if (_dirty) {
        _dirty = false;
        if (_onRender) _onRender(nowMs);
      }
      _consecutiveFrameErrors = 0;
    } catch (error) {
      _consecutiveFrameErrors++;
      console.error("[LivingTimeSphere] Animation frame failed.", error);
      try { _onError?.(error); } catch { /* fallback notification is best-effort */ }
      if (_consecutiveFrameErrors >= 30) {
        _running = false;
        _dirty = false;
        console.error("[LivingTimeSphere] Animation loop stopped after 30 consecutive frame errors.", error);
        return;
      }
      _scheduleFrame();
      return;
    }

    if (_dirty || _needsContinuousFrames()) _scheduleFrame();
  }

  // ── Lifecycle ─────────────────────────────────────────────────────

  function start(onRenderFn, onErrorFn = null) {
    _onRender = onRenderFn;
    _onError = typeof onErrorFn === "function" ? onErrorFn : null;
    if (_running) { _scheduleFrame(); return; }
    _running      = true;
    _paused       = false;
    _lastFrameMs  = 0;
    _lastProcessedFrameMs = 0;
    _frameCount   = 0;
    _fpsStart     = 0;
    _scheduleFrame();
  }

  function stop() {
    _running = false;
    if (_rafId != null) { cancelAnimationFrame(_rafId); _rafId = null; }
    _lastFrameMs = 0;
    _lastProcessedFrameMs = 0;
  }

  function pause() {
    _paused = true;
    if (_rafId != null) { cancelAnimationFrame(_rafId); _rafId = null; }
  }

  function resume() {
    if (!_running) return;
    if (_paused) {
      _paused      = false;
      _lastFrameMs = 0;
      _lastProcessedFrameMs = 0;
      _scheduleFrame();
    }
  }

  function requestRender() {
    // Trigger a single render outside the loop (used in low-power mode).
    _dirty = true;
    if (_running) { _scheduleFrame(); return; }
    if (!_onRender) return;
    try { _onRender(performance.now()); _dirty = false; }
    catch (error) { _dirty = false; try { _onError?.(error); } catch { /* best-effort */ } }
  }

  // ── Page visibility & IntersectionObserver ────────────────────────

  function attachPageVisibility() {
    if (typeof document === "undefined") return;
    if (_visibilityHandler) return;
    _visibilityHandler = () => {
      if (document.hidden) { pause(); } else { resume(); }
    };
    document.addEventListener("visibilitychange", _visibilityHandler);
  }

  function detachPageVisibility() {
    if (!_visibilityHandler || typeof document === "undefined") return;
    document.removeEventListener("visibilitychange", _visibilityHandler);
    _visibilityHandler = null;
  }

  function attachIntersection(canvas) {
    if (!canvas || typeof IntersectionObserver === "undefined") return;
    detachIntersection();
    const io = new IntersectionObserver((entries) => {
      // Act on the LAST entry, never the first (defect fix,
      // Nov 27, 2026 — R1.7 improvement release). While the
      // page shell settles at boot, the canvas can cross the
      // threshold out and back inside one delivery batch;
      // the observer then queues both crossings, oldest
      // first. Reading only the first entry paused the loop
      // on the stale "left the screen" report and threw the
      // "came back" report away — and since a settled canvas
      // raises no further reports, the pause never lifted:
      // the stage froze on its boot frame (and, once a resize
      // cleared the buffer, on nothing at all) while the DOM
      // labels kept tracking drags, so the instrument read
      // "ready" over a dark stage. The last entry is the
      // canvas's standing state; pause and resume follow it,
      // exactly as the single-entry case always did.
      const entry = entries[entries.length - 1];
      if (!entry) return;
      if (entry.isIntersecting) { resume(); } else { pause(); }
    }, { threshold: 0.05 });
    io.observe(canvas);
    _ioDisconnect = () => io.disconnect();
  }

  function detachIntersection() {
    if (_ioDisconnect) { _ioDisconnect(); _ioDisconnect = null; }
  }

  // ── Quality preset application ─────────────────────────────────────

  function applyPreset(preset) {
    if (!preset) return;
    _idleDrift   = !!(preset.idleDrift   && !_reducedMotion);
    _breathing   = !!(preset.breathing   && !_reducedMotion);
    _passageFlow = !!(preset.passageFlow && !_reducedMotion);
    _frameIntervalMs = preset.pixelRatioMax <= 1 ? 1000 / 20 : (preset.pixelRatioMax <= 1.5 ? 1000 / 30 : 1000 / 60);
    if (_needsContinuousFrames()) _scheduleFrame();
  }

  function setReducedMotion(val) {
    _reducedMotion = !!val;
    if (_reducedMotion) {
      _idleDrift = _breathing = _passageFlow = false;
      if (globalThis.LivingTimeSphereCamera) globalThis.LivingTimeSphereCamera.stopDrift();
    }
    if (_needsContinuousFrames()) _scheduleFrame();
  }

  function setLowPower(val) {
    _lowPower = !!val;
    if (_lowPower) {
      _idleDrift = false;
      if (globalThis.LivingTimeSphereCamera) globalThis.LivingTimeSphereCamera.stopDrift();
    }
    if (_needsContinuousFrames()) _scheduleFrame();
  }

  function setInteractionActive(active, fpsCap = 30) {
    _interactionActive = !!active;
    if (Number.isFinite(Number(fpsCap))) {
      _interactionFpsCap = Math.max(20, Math.min(60, Number(fpsCap)));
    }
    if (_interactionActive) _scheduleFrame();
  }

  // ── Effect registration ───────────────────────────────────────────

  function addEffect(id, onFrame) {
    _effects.set(id, { id, onFrame });
    _scheduleFrame();
  }

  function removeEffect(id) {
    _effects.delete(id);
  }

  // ── Animation values (read by renderer each frame) ────────────────

  // Breathing: smooth sine oscillation 0–1
  function breathValue() {
    return (Math.sin(_breathPhase * Math.PI * 2) * 0.5 + 0.5);
  }

  // Passage flow: triangle wave 0→1→0 for subtle pulse
  function flowValue() {
    return _flowPhase < 0.5 ? _flowPhase * 2 : (1 - _flowPhase) * 2;
  }

  // ── Performance ──────────────────────────────────────────────────

  function currentFps() { return _lastFps; }
  function isRunning()  { return _running && !_paused; }

  // ── Intro guide dismissal — RETIRED (Part D, Dec 2, 2026) ──
  // The guided intro card is gone; its dismissal trio goes with
  // it, and the stale key is cleared once on load so no old
  // dismissal can shadow the Spark walk's own marks (D-19).
  try { globalThis.localStorage?.removeItem("lts-intro-dismissed"); } catch { /* ignore */ }
  try { globalThis.sessionStorage?.removeItem("lts-intro-dismissed"); } catch { /* ignore */ }

  globalThis.LivingTimeSphereAnimation = Object.freeze({
    start,
    stop,
    pause,
    resume,
    requestRender,
    markDirty,
    isDirty,
    attachPageVisibility,
    detachPageVisibility,
    attachIntersection,
    detachIntersection,
    applyPreset,
    setReducedMotion,
    setLowPower,
    setInteractionActive,
    addEffect,
    removeEffect,
    breathValue,
    flowValue,
    currentFps,
    isRunning,
  });
})();
