(() => {
  "use strict";

  // Living Time Sphere — 3D WebGL renderer (Three.js).
  // Dependency: Three.js r167  (vendored local ES module — no CDN dependency)
  // License:    MIT  https://github.com/mrdoob/three.js/blob/dev/LICENSE
  // Attribution: three.js by mrdoob and contributors — https://threejs.org
  //
  // ARCHITECTURE
  //   - Reads coordinates exclusively from LivingTimeSphereModel (no recalculation).
  //   - Uses LivingTimeSphereCamera for orbit / zoom / mode-specific views.
  //   - Uses LivingTimeSphereAnimation for the dirty-render loop.
  //   - Uses LivingTimeSphereEffects for star field, haze, glow, etc.
  //   - Uses LivingTimeSphereM for color/size constants.
  //   - Falls back to SVG if WebGL is unavailable or if quality = svgonly.
  //
  // FRAME LOOP DISCIPLINE
  //   Renders only when:
  //     - the user is dragging / zooming;
  //     - a transition is active;
  //     - a state-driven animation is active;
  //     - the scene data changes;
  //     - resize occurs.
  //   Idle drift is capped and stopped when:
  //     - document.hidden;
  //     - prefers-reduced-motion;
  //     - low-power mode;
  //     - the canvas leaves the viewport.
  //
  // THREE.JS DEPENDENCY
  //   Version pinned: 0.167.1 (r167)
  //   Local:  assets/vendor/three/three.module.min.js  (ES module, same-origin)
  //   Integrity: sha384-fPAi39ufYYhieBm2Yj7mAE8pE2HIIJm4iFT2zQEY4g4/OMR9m8GMM5+jen6ptHcu
  //   Loaded via dynamic import() — no <script> tag, no CDN, works offline.
  //   The local path resolves relative to document.baseURI so it works on both:
  //     https://codexofreality.org/            (base href = /)
  //     https://ssnfts24.github.io/scroll-of-fire/  (base href = /scroll-of-fire/)

  const THREE_VERSION    = "0.167.1";
  const THREE_LOCAL_REL  = "assets/vendor/three/three.module.min.js";
  // THREE_CDN is intentionally not used in production; retained only for comments.
  // const THREE_CDN = `https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.min.js`;

  // Resolve the local module URL against the document base so GitHub Pages
  // (/scroll-of-fire/) and Netlify root (/) both work.
  function _localThreeUrl() {
    try {
      return new URL(THREE_LOCAL_REL, document.baseURI).href;
    } catch {
      return THREE_LOCAL_REL;
    }
  }

  // ── Dependencies check ────────────────────────────────────────────

  function assertDeps() {
    const needed = ["LivingTimeSphereM", "LivingTimeSphereCamera",
                    "LivingTimeSphereAnimation", "LivingTimeSphereEffects",
                    "LivingTimeSphereModel", "LivingTimeSphereLayout"];
    for (const n of needed) {
      if (!globalThis[n]) throw new Error(`LivingTimeSphereRenderer3d: ${n} unavailable`);
    }
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function _disposeObjectTree(root, shared = null) {
    if (!root) return;
    const seen = shared || { geometries: new Set(), materials: new Set(), textures: new Set() };
    const disposeMaterial = material => {
      if (!material || seen.materials.has(material)) return;
      seen.materials.add(material);
      Object.values(material).forEach(value => {
        if (!value?.isTexture || seen.textures.has(value)) return;
        seen.textures.add(value);
        try { value.dispose?.(); } catch { /* best-effort GPU cleanup */ }
      });
      try { material.dispose?.(); } catch { /* best-effort GPU cleanup */ }
    };
    const disposeNode = node => {
      if (node?.geometry && !seen.geometries.has(node.geometry)) {
        seen.geometries.add(node.geometry);
        try { node.geometry.dispose?.(); } catch { /* best-effort GPU cleanup */ }
      }
      if (Array.isArray(node?.material)) node.material.forEach(disposeMaterial);
      else disposeMaterial(node?.material);
    };
    if (typeof root.traverse === "function") root.traverse(disposeNode);
    else disposeNode(root);
  }

  function _disposeGroupChildren(group) {
    if (!group?.children) return;
    const seen = { geometries: new Set(), materials: new Set(), textures: new Set() };
    Array.from(group.children).forEach(child => {
      _disposeObjectTree(child, seen);
      try { group.remove(child); } catch { /* best-effort scene cleanup */ }
    });
  }

  // ── Scene state ───────────────────────────────────────────────────

  let _THREE        = null;   // Three.js namespace (set after lazy import)
  let _threeSource  = null;   // "local" after successful local import
  let _renderer     = null;   // WebGLRenderer
  let _scene        = null;
  let _camera       = null;
  let _canvas       = null;
  let _container    = null;
  let _initialized  = false;
  let _initializing = false;  // Guard against concurrent init calls
  let _pendingRefresh = null; // Latest UI state received while async 3D init is still settling.
  let _renderGeneration = 0;  // Identifies the single authoritative canvas
  let _initEpoch = 0;         // Invalidates late async work after timeout/teardown
  let _activeWebGlContext = null;
  let _pointerEventDisposers = [];
  let _lastResizeWidth = 0;
  let _lastResizeHeight = 0;
  let _quality      = null;   // current resolved preset object
  let _model        = null;   // current year model
  let _spiral       = null;   // 13-year spiral model
  let _selectedYear = null;
  let _viewMode     = "today";
  let _visibleLayers = {};
  let _lastInitError = null;  // last failure reason for diagnostics
  let _contextLossDispose = null; // cleanup fn for WebGL context-loss guard
  let _initStartedAt = null;
  let _initEndedAt = null;
  let _requestedDpr = null;
  let _appliedDpr = null;
  // R2 — the DPR the quality preset asked for, before the adaptive
  // governor scales it; and the last applied sky-intensity scale.
  let _baseDpr = null;
  let _lastSkyIntensityScale = 1;
  let _activeTier = null;
  let _restoreAttempts = 0;
  let _lastRenderTimestamp = 0;
  let _firstFrameTimestamp = 0;
  let _firstFramePixelProbe = null;
  let _lastSceneBuildTimestamp = 0;
  let _geometryBuildRevision = 0;
  let _lastSceneReadiness = null;
  let _contextLostAt = 0;
  let _contextRestoredAt = 0;
  let _contextLossCount = 0;
  let _contextRestoreCount = 0;
  const _initTimeline = [];
  const _stageState = {
    capability: "idle",
    module: "idle",
    dimensions: "idle",
    renderer: "idle",
    context: "idle",
    camera: "idle",
    scene: "idle",
    geometry: "idle",
    listeners: "idle",
    semanticZoom: "idle",
    firstFrame: "idle",
  };
  const _lifecycleCounters = {
    rendererInitCount: 0,
    sceneRootBuildCount: 0,
    modelBuildCount: 0,
    selectedStateUpdateCount: 0,
    layerVisibilityUpdateCount: 0,
    cameraCreateCount: 0,
    canvasCreateCount: 0,
    orphanCanvasPruneCount: 0,
    rafLoopStartCount: 0,
    resizeObserverCreateCount: 0,
  };
  const _geometryBuildCountByLayer = {};
  const _layerBuildMetrics = {};
  const _layerToggleMetrics = {};
  const _hostContractIssues = [];
  let _lastLayerUpdateType = "data-update";
  let _lastLayerUpdateMs = 0;
  let _hostContractCheckedAt = 0;
  let _sceneRepairQueued = false;
  let _sceneRepairRaf = 0;

  function _countLifecycle(key, amount = 1) {
    if (!Object.prototype.hasOwnProperty.call(_lifecycleCounters, key)) return;
    _lifecycleCounters[key] += amount;
  }

  function _pushInitTimeline(stage, payload = null) {
    _initTimeline.push({
      at: Date.now(),
      stage: String(stage || "unknown"),
      payload: payload && typeof payload === "object" ? { ...payload } : payload,
      canvasConnected: !!_canvas?.isConnected,
    });
    if (_initTimeline.length > 120) _initTimeline.shift();
  }

  function _recordCanvasConnection(stage) {
    _pushInitTimeline(`canvas-${stage}`, {
      connected: !!_canvas?.isConnected,
      parentTag: _canvas?.parentElement ? String(_canvas.parentElement.tagName || "").toUpperCase() : null,
      parentId: _canvas?.parentElement?.id || null,
      ownerDocumentIsCurrent: _canvas ? _canvas.ownerDocument === document : false,
    });
  }

  function _markLayerBuild(layer, durationMs) {
    if (!layer) return;
    _geometryBuildCountByLayer[layer] = Number(_geometryBuildCountByLayer[layer] || 0) + 1;
    _layerBuildMetrics[layer] = Number(durationMs || 0);
  }


  // B7.45 — unified camera calendar disclosure authority.
  //
  // Both canonical day numerals and scheduled-plan symbols consume this
  // exact same camera-facing Moon window.
  //
  // B7.51 — mobile calendar disclosure is adaptive instead of permanently
  // materializing five Moons. While the finger is moving we expose only the
  // camera-front Moon; after settle, phones expose the front Moon plus one
  // neighbor on either side. Desktop retains the wider five-Moon context.
  // Dates and schedule symbols still consume this exact same authority.
  const CAMERA_CALENDAR_HALF_WINDOW_DESKTOP = 2;
  function _calendarDisclosureHalfWindow() {
    if (!_isMobileWidth()) return CAMERA_CALENDAR_HALF_WINDOW_DESKTOP;

    /*
     * B7.55 — keep one adjacent Moon on either side available while moving.
     * The day/symbol aperture now performs continuous screen-space fading,
     * so the next Moon can enter before the previous Moon disappears.
     */
    return 1;
  }
  let _calendarDisclosureDirty = true;
  let _calendarDisclosureCache = Object.freeze({ centerMoon: null, moons: [], halfWindow: CAMERA_CALENDAR_HALF_WINDOW_DESKTOP, key: "" });

  function _wrapCalendarMoon(value) {
    return (
      (
        (
          Number(value || 1)
          - 1
        )
        % 13
        + 13
      )
      % 13
    ) + 1;
  }

  function _cameraCalendarDisclosure() {
    if (!_calendarDisclosureDirty && _calendarDisclosureCache) return _calendarDisclosureCache;
    const THREE = _THREE;
    const camera = _camera;

    if (
      !THREE
      || !camera
    ) {
      _calendarDisclosureCache = Object.freeze({
        centerMoon: null, moons: [], halfWindow: _calendarDisclosureHalfWindow(), key: ""
      });
      _calendarDisclosureDirty = false;
      return _calendarDisclosureCache;
    }

    camera.updateMatrixWorld?.(
      true
    );

    const calendar =
      globalThis
        .LivingTimeSphereCalendarGeometry;

    const patternRingRadius =
      Number(
        globalThis
          .LivingTimeSphereM
          ?.SIZES
          ?.patternRing
        || 1
      );

    const center =
      new THREE.Vector3(
        0,
        0,
        0
      ).applyMatrix4(
        camera.matrixWorldInverse
      );

    const point =
      new THREE.Vector3();

    let bestMoon = null;
    let bestDepth = -Infinity;

    /*
     * Same physical rule the working schedule-symbol framework used:
     * project each Moon midpoint into camera space and choose the
     * strongest camera-facing Moon.
     *
     * DEEP-FIX (Aaron, Nov 22, 2026) — the midpoint must be the
     * sector's CENTRE, and the old sampling did not measure it:
     * calendarCell(day).angle is the reading grid's COLUMN angle
     * (it steps by day-of-week), so the old sample — day 15, a
     * column-1 day — returned the sector's START angle, half a
     * sector (about 10.6°) away from the centre of the 4×7 grid
     * the keeper actually sees. A keeper who centred a Moon's
     * grid on screen could therefore be told the NEXT Moon was
     * the faced one — measured in the lab facing Moon 13's grid
     * centre: the disclosure named Moon 1, Moon 1's whole grid
     * disclosed at the seam, and Moon 13 stood bare, which is
     * exactly the phone report this fix answers. The centre is
     * now the short-way average of the sector's first and last
     * day angles, so the disclosure turns over at the true
     * boundary between two grids.
     */
    for (
      let moon = 1;
      moon <= 13;
      moon += 1
    ) {
      const midDay =
        ((moon - 1) * 28)
        + 14.5;

      const cell =
        calendar?.calendarCell?.(
          Math.max(
            1,
            Math.min(
              364,
              Math.round(midDay)
            )
          )
        );

      if (!cell) continue;

      const firstCell =
        calendar?.calendarCell?.(
          ((moon - 1) * 28)
          + 1
        );

      const lastCell =
        calendar?.calendarCell?.(
          moon * 28
        );

      let angleDeg =
        Number(cell.angle);

      if (
        firstCell
        && lastCell
        && Number.isFinite(Number(firstCell.angle))
        && Number.isFinite(Number(lastCell.angle))
      ) {
        const startAngle =
          Number(firstCell.angle);

        const span =
          (
            (
              Number(lastCell.angle)
              - startAngle
              + 540
            ) % 360
          )
          - 180;

        angleDeg =
          startAngle
          + (span / 2);
      }

      const angle =
        angleDeg
        * Math.PI
        / 180;

      const radius =
        patternRingRadius
        * Number(
          cell.radialFactor
          || 1
        );

      point
        .set(
          Math.sin(angle) * radius,
          0.02,
          -Math.cos(angle) * radius
        )
        .applyMatrix4(
          camera.matrixWorldInverse
        );

      const depth =
        point.z
        - center.z;

      if (depth > bestDepth) {
        bestDepth = depth;
        bestMoon = moon;
      }
    }

    if (!bestMoon) {
      _calendarDisclosureCache = Object.freeze({
        centerMoon: null, moons: [], halfWindow: _calendarDisclosureHalfWindow(), key: ""
      });
      _calendarDisclosureDirty = false;
      return _calendarDisclosureCache;
    }

    const moons = [];
    const halfWindow = _calendarDisclosureHalfWindow();

    for (
      let offset = -halfWindow;
      offset <= halfWindow;
      offset += 1
    ) {
      moons.push(
        _wrapCalendarMoon(
          bestMoon + offset
        )
      );
    }

    _calendarDisclosureCache = Object.freeze({
      centerMoon: bestMoon,
      moons: Object.freeze(moons.slice()),
      halfWindow,
      key: `${bestMoon}:${halfWindow}:${moons.join(",")}`
    });
    _syncMoonNumberDisclosure(_calendarDisclosureCache);
    _calendarDisclosureDirty = false;
    return _calendarDisclosureCache;
  }

  function _extensionContext(extra = {}) {
    return {
      THREE: _THREE,
      renderer: _renderer,
      scene: _scene,
      camera: _camera,
      canvas: _canvas,
      container: _container,

      model: _model,
      spiral: _spiral,
      selectedYear: _selectedYear,
      viewMode: _viewMode,

      // B7.58.5 — raw preference tells extensions whether Reveal All was
      // explicitly requested. effectiveDayLabelMode is camera presentation only.
      dayLabelMode: _dayLabelMode || "key",
      effectiveDayLabelMode: _effectiveDayLabelMode(),

      visibleLayers: {
        ...(_visibleLayers || {})
      },

      semanticZoomState:
        _semanticZoomState || null,

      calendarDisclosure:
        extra?.calendarDisclosure || _cameraCalendarDisclosure(),

      // B7.39: extensions use the same explicit day disclosure preference as
      // the calendar labels. In Auto mode schedule symbols follow camera focus;
      // Reveal All intentionally exposes the complete schedule surface.
      dayLabelMode:
        _dayLabelMode || "key",

      motionMode:
        _motionMode || "still",

      interactionActive:
        !!_cameraGestureActive,

      quality:
        _quality || null,

      generation:
        _renderGeneration,

      cameraState:
        globalThis.LivingTimeSphereCamera?.getState?.() || null,

      requestRender() {
        globalThis.LivingTimeSphereAnimation?.markDirty?.();
      },

      ...extra
    };
  }

  function _markLayerToggle(layer, durationMs) {
    if (!layer) return;
    _layerToggleMetrics[layer] = Number(durationMs || 0);
  }

  function _isUnexpectedHostMedia(node) {
    if (!node || node.nodeType !== 1) return false;
    const tag = String(node.tagName || "").toUpperCase();
    if (tag === "CANVAS") return false;
    if (tag === "SVG") return false;
    if (tag === "DIV" && node.classList?.contains("sphere-luxury-loader")) return false;
    return tag === "IMG" || tag === "PICTURE" || tag === "SOURCE" || tag === "OBJECT" || tag === "IFRAME" || tag === "EMBED" || tag === "VIDEO";
  }

  function _collapseFailedHostResource(node, reason = "foreign-media-node") {
    if (!node || node.nodeType !== 1) return false;
    const entry = {
      tagName: String(node.tagName || "").toUpperCase(),
      id: node.id || null,
      className: node.className || "",
      reason,
      src: node.currentSrc || node.src || node.data || null,
      parentTag: node.parentElement ? String(node.parentElement.tagName || "").toUpperCase() : null,
      parentId: node.parentElement?.id || null,
      timestamp: Date.now(),
    };
    _hostContractIssues.push(entry);
    if (_hostContractIssues.length > 80) _hostContractIssues.shift();
    try {
      node.hidden = true;
      node.setAttribute?.("aria-hidden", "true");
      node.style.display = "none";
      node.style.width = "0";
      node.style.height = "0";
      node.style.minHeight = "0";
      node.style.minWidth = "0";
      node.style.overflow = "hidden";
      node.remove?.();
    } catch { /* best-effort collapse */ }
    return true;
  }

  function _pruneRendererOwnedCanvases(container = _container, keep = _canvas, reason = "duplicate-render-surface") {
    if (!container?.querySelectorAll) return 0;
    let removed = 0;
    const canvases = Array.from(container.querySelectorAll(":scope > canvas.living-time-sphere-3d-canvas"));
    canvases.forEach(node => {
      if (!node || node === keep) return;
      _hostContractIssues.push({
        tagName: "CANVAS",
        id: node.id || null,
        className: node.className || "",
        reason,
        generation: node.dataset?.sphereRenderGeneration || null,
        parentTag: node.parentElement ? String(node.parentElement.tagName || "").toUpperCase() : null,
        parentId: node.parentElement?.id || null,
        timestamp: Date.now(),
      });
      if (node.dataset?.sphereContextActive === "true") {
        try { node.getContext?.("webgl2")?.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch { /* best-effort orphan GPU cleanup */ }
        try { node.dataset.sphereContextActive = "false"; } catch { /* ignore */ }
      }
      try { node.remove(); } catch { /* best-effort lifecycle cleanup */ }
      removed += 1;
    });
    if (removed > 0) {
      _countLifecycle("orphanCanvasPruneCount", removed);
      if (_hostContractIssues.length > 80) _hostContractIssues.splice(0, _hostContractIssues.length - 80);
    }
    return removed;
  }

  function _enforceRendererHostContract(container = _container) {
    if (!container?.querySelectorAll) return;
    _hostContractCheckedAt = Date.now();
    _pruneRendererOwnedCanvases(container, _canvas, "renderer-host-contract");
    const direct = Array.from(container.children || []);
    const nested = Array.from(container.querySelectorAll("img,picture,source,object,iframe,embed,video"));
    const seen = new Set();
    [...direct, ...nested].forEach(child => {
      if (!child || seen.has(child)) return;
      seen.add(child);
      if (_isUnexpectedHostMedia(child)) _collapseFailedHostResource(child, "unexpected-host-media");
    });
  }

  function _countUnexpectedHostChildren(container = _container) {
    if (!container?.querySelectorAll) return 0;
    let count = 0;
    const direct = Array.from(container.children || []);
    const nested = Array.from(container.querySelectorAll("img,picture,source,object,iframe,embed,video"));
    const seen = new Set();
    [...direct, ...nested].forEach(child => {
      if (!child || seen.has(child)) return;
      seen.add(child);
      if (_isUnexpectedHostMedia(child)) count += 1;
    });
    return count;
  }

  function _probeFirstFramePixelHealth() {
    if (!_renderer || !_canvas) return null;
    const result = {
      checkedAt: Date.now(),
      ok: false,
      centerPixel: null,
      reason: null,
    };
    try {
      const gl = _renderer.getContext?.();
      if (!gl || typeof gl.readPixels !== "function") {
        result.reason = "gl-context-unavailable";
        _firstFramePixelProbe = result;
        return result;
      }
      const width = Number(_canvas.width || 0);
      const height = Number(_canvas.height || 0);
      if (width <= 0 || height <= 0) {
        result.reason = "canvas-size-invalid";
        _firstFramePixelProbe = result;
        return result;
      }
      const px = new Uint8Array(4);
      const x = Math.max(0, Math.min(width - 1, Math.floor(width / 2)));
      const y = Math.max(0, Math.min(height - 1, Math.floor(height / 2)));
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      result.centerPixel = [Number(px[0]), Number(px[1]), Number(px[2]), Number(px[3])];
      const nearWhite = px[0] >= 248 && px[1] >= 248 && px[2] >= 248 && px[3] >= 248;
      result.ok = !nearWhite;
      result.reason = nearWhite ? "center-pixel-near-white" : null;
    } catch (err) {
      result.reason = `pixel-probe-failed:${String(err)}`;
    }
    _firstFramePixelProbe = result;
    return result;
  }

  function _markStage(stage, state) {
    if (!stage || !_stageState[stage]) return;
    _stageState[stage] = state;
  }

  function _resetStages() {
    for (const key of Object.keys(_stageState)) _stageState[key] = "idle";
  }

  // Scene object refs
  const _objects = {};
  let _floatingLabelEl = null;
  let _floatingTimeout = null;
  // Moon label overlay elements (sphere-anchored HTML projected from 3D)
  let _moonLabelEls = null;   // Array of 13 DOM span elements
  let _moonLabelContainer = null;  // The #sphere-moon-labels container
  let _moonLabelConnectorEl = null;
  let _moonLabelManager = null;
  let _moonLabelMode = "contextual";
  let _moonLabelDistance = "standard";
  let _dayLabelMode = "key";
  let _connectionRegistry = [];
  let _semanticZoomState = null;
  let _activeSemanticBand = null;
  let _previousSemanticBand = null;
  let _lastSemanticTransitionThreshold = null;
  let _motionMode = "still";
  let _dayNodeMetadata = [];
  let _dayNodeBasePositions = null;
  let _dayNodeVisibleKey = "";
  let _dayNodeVisibleCount = 0;
  let _connectionDiagnostics = [];
  let _connectionVisibleCount = 0;
  let _lastSemanticDistance = null;
  let _lastSemanticSourceType = "unknown";
  let _resizeObserver = null;

  // B7.23 — label projection governor. The WebGL instrument may animate at a
  // higher cadence for subtle breathing/flow effects, but DOM label projection
  // should update only when the camera/selection actually changes (plus a slow
  // safety refresh for extension data). This removes hundreds of unnecessary
  // getBoundingClientRect/projection/DOM passes during an otherwise static view.
  let _lastLabelProjectionKey = "";
  let _lastLabelProjectionAt = 0;
  let _cameraGestureActive = false;
  let _gestureRestoreDpr = null;
  let _labelSettleTimer = null;

  // B7.52 — mobile fast-path constants. These caps are intentionally applied
  // at renderer authority level so a later quality preset cannot silently
  // inflate the phone back to desktop-like fill-rate.
  const MOBILE_SETTLED_DPR_CAP = 1.25;
  const MOBILE_GESTURE_DPR_CAP = 1.00;
  const MOBILE_GESTURE_DPR_LOWPOWER = 0.72;
  const MOBILE_INTERACTION_FPS = 30;
  const MOBILE_INTERACTION_FPS_LOWPOWER = 24;

  // B7.52 — progressive visual hydration. Core Pattern/Lunar/Solar/Passage
  // geometry owns first paint. Historical spiral/connections join on an idle
  // slice after the instrument is already usable.
  let _progressiveVisualsReady = false;
  let _progressiveVisualsScheduled = false;
  let _progressiveVisualsHandle = null;

  // Geometry signatures for objects that previously rebuilt on every state
  // update even when their coordinates had not changed.
  let _lastSolarProgressGeometryKey = "";
  let _lastTodayLineGeometryKey = "";
  let _lastYearProgressGeometryKey = "";
  let _lastActiveMoonGeometryKey = "";

  // B7.50 — first paint is now independent from Life Atlas / temporal extension
  // hydration. The core calendar can become interactive immediately while the
  // richer extensions join on the first idle slice.
  let _extensionsHydrated = false;
  let _extensionsHydrationScheduled = false;
  let _extensionsHydrationHandle = null;
  const _moonAnchors = [];    // { moon, angle, radius, worldVec } for each of 13 moons
  let _lastCameraFocusKey = null;
  let _lastSpiralGeometryKey = "";
  let _lastPassageGeometryKey = "";
  let _spiralMarkerAnchors = [];
  const _environmentLayerEnabled = {
    atmosphere: true,
    clouds: true,
    wind: true,
    precipitation: true,
    temperature: true,
    pressure: true,
    radiation: true,
    airQuality: true,
    spaceWeather: true,
  };
  let _environmentLayerVisible = true;
  let _environmentDiagnostics = [];
  const EMPTY_ENVIRONMENT_STATE = Object.freeze({
    status: "unavailable",
    reason: "location-not-set",
    place: null,
    current: null,
    hourly: [],
    daily: [],
    airQuality: null,
    spaceWeather: null,
    fetchedAt: null,
    stale: false,
  });
  let _environmentState = EMPTY_ENVIRONMENT_STATE;
  // B7.61 — the data-bound sky derived from _environmentState (see
  // LivingTimeSphereSky). Recomputed on every environment apply; the
  // render loop reads it for wind drift and precipitation animation.
  let _skyState = null;
  // B7.61 — while a camera gesture is active the cloud shell fades to this
  // factor instead of vanishing (B7.56 kept it visible-or-nothing).
  let _environmentGestureDim = 1;
  // B7.61 — adaptive cloud cost: the frame-rate governor sheds cloud
  // sub-tori before anything else when frames run long.
  let _cloudFpsCap = 3;
  let _frameTimeEmaMs = 16.7;
  let _cloudGovernorFrames = 0;
  let _selectedSeasonAngle = 0;
  let _scheduleDensityKey = "";
  let _scheduleDensityBuiltAt = 0;
  let _daylightCurveKey = "";
  let _planetaryKey = "";

  // ── Three.js lazy loader ──────────────────────────────────────────

  let _loadPromise = null;

  function loadThreeJs() {
    if (_THREE) return Promise.resolve(_THREE);
    if (_loadPromise) return _loadPromise;
    const localUrl = _localThreeUrl();
    const pending = import(localUrl).then(module => {
      // ES module namespace — contains all named Three.js exports.
      // Verify it is a real Three.js module by checking a core class.
      if (!module || typeof module.WebGLRenderer !== "function") {
        if (_loadPromise === pending) _loadPromise = null;
        throw new Error(`Local Three.js module at ${localUrl} did not export expected Three.js classes.`);
      }
      _THREE = module;
      _threeSource = "local";
      return module;
    }).catch(err => {
      if (_loadPromise === pending) _loadPromise = null; // allow retry without clobbering a newer import
      throw new Error(`3D module failed to load from this installation. URL: ${localUrl} — ${err?.message || err}`);
    });
    _loadPromise = pending;
    return _loadPromise;
  }

  // ── Coordinate helpers ────────────────────────────────────────────

  // Convert angle (degrees, CW from top) + radius to XZ plane position (y=0).
  function angleToXZ(angleDeg, radius) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: radius * Math.cos(rad), z: radius * Math.sin(rad) };
  }

  // B7.6 — one geometry authority for the counted calendar rail.
  // Every visual attached to a Pattern day derives from the same canonical
  // angle. Radius multipliers only control radial hierarchy; label layout must
  // never change the day angle or collision-shift a rail numeral.
  const CALENDAR_RAIL = Object.freeze({
    plannerMarker: 1.105,
    connectorStart: 1.072,
    dayTickEnd: 1.215,
    weekTickEnd: 1.235,
    moonTickEnd: 1.255,
    weekArc: 1.247,
    weekLabel: 1.272,
    moonLabel: 1.322,
    plannerLaneStep: 0.027,
    yearGateLane: 1.385,
    // B7.10: the label rail uses deterministic radial lanes at Moon seams.
    // Day 28 sits slightly inward and Day 1 slightly outward so neighboring
    // Moon boundary numerals never print on top of one another. The angle is
    // still canonical; only radial hierarchy changes.
    dayNumber: 1.295,
    dayNumberMoonEnd: 1.285,
    dayNumberMoonStart: 1.345,
    calendarMatrixWeek1: 1.298,
    calendarMatrixWeekStep: 0.030,

    // B7.59.2C — restored broad 4×7 visual face.
    // calendarCell() remains the compact canonical selectable authority.
    // Only the visible number face uses the older, spacious 4-week geometry
    // that was visually clearer on the phone.
    // Widened Nov 23, 2026 (Aaron's live report from his phone: "the days
    // are stick" — the faced Moon's 28 plates stood in a 79×41px patch at
    // the opening distance and the label manager's pitch cap shrank every
    // plate to ~8px to keep them from touching, so the grid read as one
    // stuck pile). Presentation lanes only: week 1 sits a little further
    // out and the four week lanes stand further apart (1.380 + week ×
    // 0.150), so the wedge spreads at arm's length — measured in the lab
    // at 412×915: patch 93×64px, the median plate back at its natural
    // band size with the pitch cap barely engaged, zero intersecting
    // pairs in every pose. calendarCell(), the canonical angle, and the
    // selection math do not move; picking reads these same lanes through
    // nearestDisplayCell, so the day under the numeral is still the day
    // that gets selected.
    dayNumberPresentationWeek1: 1.380,
    dayNumberPresentationWeekStep: 0.150,
    scheduleSymbolPresentationOffset: 0.000,
    scheduleSymbolInset: 0.046,
    scheduleStackStep: 0.018,

    calendarMatrixMoonLabel: 1.565,
    intercalaryTickStart: 1.185,
    intercalaryTickEnd: 1.255
  });

  function _calendarRailGeometry() {
    return CALENDAR_RAIL;
  }

  // B7.14 — selected-Moon emphasis stays on the canonical annual rail.
  // Earlier revisions projected 1..28 into an interior 4x7 face; under a
  // tilted camera that collapsed into a block beside one Moon. The calendar
  // now remains one continuous 364-day circumference. Selection only adds a
  // quiet sector bracket and week arcs; it never relocates a day.
  function _decorateActiveMoonCalendarGrid(group, moonIndex, ringRadius, mat) {
    if (!group || !_THREE || !Number.isFinite(Number(moonIndex))) return;
    const sectorSweep = 360 / 13;
    const sectorStart = moonIndex * sectorSweep;
    const sectorEnd = sectorStart + sectorSweep;
    const innerR = ringRadius * 1.205;
    const outerR = ringRadius * 1.365;
    const pts = [];

    // Moon boundaries.
    for (const angle of [sectorStart, sectorEnd]) {
      const p0 = angleToXZ(angle, innerR);
      const p1 = angleToXZ(angle, outerR);
      pts.push(new _THREE.Vector3(p0.x, 0.020, p0.z));
      pts.push(new _THREE.Vector3(p1.x, 0.020, p1.z));
    }

    // Four week arcs at their true angular spans.
    const calendar = globalThis.LivingTimeSphereCalendarGeometry;
    const weeks = calendar?.moonAddress?.(moonIndex + 1)?.weeks || [];
    for (let w = 0; w < 4; w += 1) {
      const startA = weeks[w]?.startAngle ?? (sectorStart + w * sectorSweep / 4);
      let endA = weeks[w]?.endAngle ?? (sectorStart + (w + 1) * sectorSweep / 4);
      if (endA <= startA) endA += 360;
      const radius = ringRadius * (1.235 + w * 0.018);
      const steps = 12;
      for (let i = 0; i < steps; i += 1) {
        const a0 = startA + (i / steps) * (endA - startA);
        const a1 = startA + ((i + 1) / steps) * (endA - startA);
        const p0 = angleToXZ(a0, radius);
        const p1 = angleToXZ(a1, radius);
        pts.push(new _THREE.Vector3(p0.x, 0.019, p0.z));
        pts.push(new _THREE.Vector3(p1.x, 0.019, p1.z));
      }
    }

    // B7.27 — the selected week is an explicit sub-territory inside the Moon.
    // This makes the four-week rhythm readable without adding another label.
    const selectedWeek = Number(_model?.selectedPatternPosition?.moon) === moonIndex + 1
      ? Math.max(1, Math.min(4, Math.ceil(Number(_model?.selectedPatternPosition?.day || 1) / 7)))
      : null;
    if (selectedWeek) {
      const meta = weeks[selectedWeek - 1] || {};
      const startA = Number(meta.startAngle ?? (sectorStart + (selectedWeek - 1) * sectorSweep / 4));
      let endA = Number(meta.endAngle ?? (sectorStart + selectedWeek * sectorSweep / 4));
      if (endA <= startA) endA += 360;
      const radius = ringRadius * (1.235 + (selectedWeek - 1) * 0.018);
      const focusPts = [];
      for (let i = 0; i < 18; i += 1) {
        const p0 = angleToXZ(startA + (i / 18) * (endA - startA), radius);
        const p1 = angleToXZ(startA + ((i + 1) / 18) * (endA - startA), radius);
        focusPts.push(new _THREE.Vector3(p0.x, 0.025, p0.z), new _THREE.Vector3(p1.x, 0.025, p1.z));
      }
      const focusLine = new _THREE.LineSegments(
        new _THREE.BufferGeometry().setFromPoints(focusPts),
        new _THREE.LineBasicMaterial({ color: mat.COLORS.todayHalo || mat.COLORS.moonStroke, transparent: true, opacity: 0.92, depthWrite: false })
      );
      focusLine.name = "activeCalendarWeek";
      focusLine.userData = { type: "active-calendar-week", week: selectedWeek };
      group.add(focusLine);
    }

    // B7.24 — a restrained active-Moon membrane makes the current calendar
    // territory legible without hiding astronomy beneath it. It uses the same
    // sector boundaries as the 13 × 28 calendar and adds no new temporal math.
    const wedgeVertices = [];
    const wedgeSegments = 24;
    for (let i = 0; i < wedgeSegments; i += 1) {
      const a0 = sectorStart + (i / wedgeSegments) * sectorSweep;
      const a1 = sectorStart + ((i + 1) / wedgeSegments) * sectorSweep;
      const i0 = angleToXZ(a0, innerR);
      const i1 = angleToXZ(a1, innerR);
      const o0 = angleToXZ(a0, outerR);
      const o1 = angleToXZ(a1, outerR);
      wedgeVertices.push(
        i0.x, 0.010, i0.z, o0.x, 0.010, o0.z, o1.x, 0.010, o1.z,
        i0.x, 0.010, i0.z, o1.x, 0.010, o1.z, i1.x, 0.010, i1.z
      );
    }
    const wedgeGeometry = new _THREE.BufferGeometry();
    wedgeGeometry.setAttribute("position", new _THREE.Float32BufferAttribute(wedgeVertices, 3));
    const wedgeMaterial = new _THREE.MeshBasicMaterial({
      color: mat.COLORS.moonStroke,
      transparent: true,
      opacity: _viewMode === "today" ? 0.055 : 0.04,
      side: _THREE.DoubleSide,
      depthWrite: false
    });
    const wedge = new _THREE.Mesh(wedgeGeometry, wedgeMaterial);
    wedge.name = "activeMoonCalendarMembrane";
    wedge.userData.type = "active-moon-calendar-membrane";
    group.add(wedge);

    const material = new _THREE.LineBasicMaterial({
      color: mat.COLORS.moonStroke,
      transparent: true,
      opacity: _viewMode === "today" ? 0.76 : 0.60,
      depthWrite: false
    });
    const lines = new _THREE.LineSegments(new _THREE.BufferGeometry().setFromPoints(pts), material);
    lines.name = "activeMoonCanonicalCalendarSector";
    lines.userData.type = "moon-calendar-canonical-sector";
    group.add(lines);
  }

  // Build canonical world-space anchor for Moon m (1-based) on the pattern ring.
  // Angle = center of the moon's sector (each sector = 360/13 degrees, Moon 1 starts at 0°).
  const MOON_IDENTITIES = Object.freeze([
    Object.freeze({ moon: 1,  name: "Seed Flame" }),
    Object.freeze({ moon: 2,  name: "Root Waters" }),
    Object.freeze({ moon: 3,  name: "Breath Gate" }),
    Object.freeze({ moon: 4,  name: "Stone Witness" }),
    Object.freeze({ moon: 5,  name: "Living Word" }),
    Object.freeze({ moon: 6,  name: "Fire Trial" }),
    Object.freeze({ moon: 7,  name: "Crown Balance" }),
    Object.freeze({ moon: 8,  name: "Deep Mirror" }),
    Object.freeze({ moon: 9,  name: "Return Path" }),
    Object.freeze({ moon: 10, name: "Builder’s Hand" }),
    Object.freeze({ moon: 11, name: "Star Remembrance" }),
    Object.freeze({ moon: 12, name: "River of Signs" }),
    Object.freeze({ moon: 13, name: "Completion Seal" })
  ]);

  function _moonSectorCenterAngle(moonIndex) {
    // moonIndex is 0-based (0 = Moon 1, 12 = Moon 13)
    return ((moonIndex + 0.5) / 13) * 360;
  }

  function _moonLabelRadiusMultiplier(viewMode, distanceMode = _moonLabelDistance) {
    const compact = _isMobileWidth();
    if (distanceMode === "tight") return compact ? 1.032 : 1.045;
    if (distanceMode === "wide") return compact ? 1.085 : 1.105;
    if (viewMode === "today") return compact ? 1.038 : 1.052;
    if (viewMode === "pattern") return compact ? 1.04 : 1.06;
    if (viewMode === "years") return compact ? 1.05 : 1.08;
    return compact ? 1.04 : 1.055;
  }

  /*
   * Semantic screen width (Nov 24, 2026 — protected performance
   * fix 1a). _resolveSemanticZoomFromCamera reads the container's
   * clientWidth on every camera sync; during a drag the label
   * layer's style writes keep layout dirty, so each read forced a
   * synchronous layout flush (~1,280 ms of the Nov 24 drag
   * profile, the largest single JavaScript item). The width is
   * now read once and cached against the container element and
   * the viewport width at read time; a ResizeObserver on the
   * container drops the cache the moment its size changes. A
   * drag changes neither, so the cached value is exactly what
   * clientWidth would have returned.
   */
  let _semanticWidthCache = null;
  let _semanticWidthObserver = null;
  let _semanticWidthObservedEl = null;

  function _watchSemanticWidth(el) {
    if (typeof ResizeObserver === "undefined") return;
    if (_semanticWidthObserver && _semanticWidthObservedEl === el) return;
    try {
      _semanticWidthObserver?.disconnect?.();
      _semanticWidthObserver = new ResizeObserver(() => {
        /* Only a width change can stale a width cache (Sphere
         * lag pass, Nov 26, 2026 — R1.7 improvement release).
         * The observer reports ANY size change, and the stage's
         * height churns during interaction (the readout and the
         * dock move as the keeper drags and selects), so the
         * cache used to die mid-drag and _semanticScreenWidth
         * paid a forced layout flush per pointer move — 1,279 ms
         * of self time in the throttled drag profile. The
         * callback now re-reads the one value the cache holds
         * (a single read per resize report, not per frame) and
         * drops the cache only when that value actually moved,
         * so the width served is always exactly clientWidth.
         *
         * Pass 2 (same night): the callback no longer drops the
         * cache on a width change — it writes the width it just
         * read INTO the cache. Dropping it left the refill to
         * _semanticScreenWidth, which render() calls every
         * frame; a refill landing right after a label layout
         * pass had dirtied the document paid that pass's whole
         * pending layout in one synchronous flush (a single
         * 6.2 s occurrence in the pass-2 attribution profile).
         * ResizeObserver reports are delivered inside the same
         * frame cycle as the resize itself, before the next
         * frame is rendered, so the width the hot path serves
         * is still exactly the container's clientWidth at every
         * rendered frame — it is simply never the hot path that
         * pays for reading it. */
        const cache = _semanticWidthCache;
        if (!cache) return;
        const width = cache.el?.clientWidth || 0;
        if (width === cache.width) return;
        if (width > 0) {
          _semanticWidthCache = {
            el: cache.el,
            width,
            innerWidth: typeof window !== "undefined" ? (window.innerWidth || 0) : 0
          };
        } else {
          _semanticWidthCache = null;
        }
      });
      _semanticWidthObserver.observe(el);
      _semanticWidthObservedEl = el;
    } catch { /* no observer: the viewport-width check still guards the cache */ }
  }

  function _semanticScreenWidth() {
    const el = _container;
    if (el) {
      const inner = typeof window !== "undefined" ? (window.innerWidth || 0) : 0;
      const cache = _semanticWidthCache;
      if (cache && cache.el === el && cache.innerWidth === inner) return cache.width;
      const width = el.clientWidth || 0;
      if (width > 0) {
        _semanticWidthCache = { el, width, innerWidth: inner };
        _watchSemanticWidth(el);
        return width;
      }
    }
    if (typeof window !== "undefined") return window.innerWidth || 1024;
    return 1024;
  }

  function _semanticThresholds(width) {
    const w = Number(width) || 1024;
    const offset = w < 480 ? 0.24 : (w < 760 ? 0.12 : 0);
    const base = globalThis.LivingTimeSphereSemanticZoom?.BASE_THRESHOLDS || {};
    return {
      farMin: (base.farMin ?? 3.25) - offset,
      mediumMin: (base.mediumMin ?? 2.35) - offset,
      nearMin: (base.nearMin ?? 1.62) - offset,
    };
  }

  function _stabilizeBandWithMeta({ candidateBand, distance, screenWidth, previousBand }) {
    if (!previousBand || candidateBand === previousBand) {
      return { band: candidateBand, transitionThreshold: null };
    }
    const d = Number(distance);
    if (!Number.isFinite(d)) return { band: candidateBand, transitionThreshold: null };
    const { farMin, mediumMin, nearMin } = _semanticThresholds(screenWidth);
    const margin = 0.12;
    if (previousBand === "far" && candidateBand === "medium" && d >= farMin - margin) return { band: "far", transitionThreshold: Number((farMin - margin).toFixed(3)) };
    if (previousBand === "medium" && candidateBand === "far" && d < farMin + margin) return { band: "medium", transitionThreshold: Number((farMin + margin).toFixed(3)) };
    if (previousBand === "medium" && candidateBand === "near" && d >= mediumMin - margin) return { band: "medium", transitionThreshold: Number((mediumMin - margin).toFixed(3)) };
    if (previousBand === "near" && candidateBand === "medium" && d < mediumMin + margin) return { band: "near", transitionThreshold: Number((mediumMin + margin).toFixed(3)) };
    if (previousBand === "near" && candidateBand === "detail" && d >= nearMin - margin) return { band: "near", transitionThreshold: Number((nearMin - margin).toFixed(3)) };
    if (previousBand === "detail" && candidateBand === "near" && d < nearMin + margin) return { band: "detail", transitionThreshold: Number((nearMin + margin).toFixed(3)) };
    return { band: candidateBand, transitionThreshold: null };
  }

  function _stabilizeBand({ candidateBand, distance, screenWidth, previousBand }) {
    return _stabilizeBandWithMeta({ candidateBand, distance, screenWidth, previousBand }).band;
  }

  let _semanticResolveMemo = null;
  function _resolveSemanticZoomFromCamera() {
    const zoom = globalThis.LivingTimeSphereSemanticZoom;
    if (!zoom?.resolveBand || !zoom?.resolveVisibility) return _semanticZoomState;
    const screenWidth = _semanticScreenWidth();
    const cameraState = globalThis.LivingTimeSphereCamera?.getState?.() || {};
    const fallbackDist = globalThis.LivingTimeSphereCamera?.MODE_POSITIONS?.[_viewMode]?.distance || 2.35;
    const rawDistance = Number(cameraState.dist);
    const distance = Number.isFinite(rawDistance) ? rawDistance : fallbackDist;
    /*
     * Resolve memo (sphere performance pass, Nov 25, 2026).
     * render() re-resolves the semantic state on every frame,
     * and the resolve is a pure function of the inputs keyed
     * below: resolveBand and resolveVisibility are pure, the
     * band stabilization reads only the previous band (keyed),
     * and _visibleLayers is replaced wholesale on every change
     * — never mutated in place — so its identity is an exact
     * key. When every input stands, the frozen object the
     * resolve would build is the one already built; return it
     * instead of rebuilding and re-freezing it per frame. A
     * non-finite phi never memoizes (NaN !== NaN), exactly as
     * an unmemoized resolve would recompute.
     */
    const memo = _semanticResolveMemo;
    if (
      memo
      && memo.distance === distance
      && memo.rawFinite === Number.isFinite(rawDistance)
      && memo.phi === Number(cameraState.phi)
      && memo.screenWidth === screenWidth
      && memo.layers === (_visibleLayers || null)
      && memo.connectionMode === (_semanticZoomState?.connectionMode || "contextual")
      && memo.previousBand === (_activeSemanticBand || null)
      && memo.viewMode === _viewMode
    ) {
      return memo.result;
    }
    // B7.60 — elevation is part of the semantic state: the day rail is a
    // tilted-view composition, so overhead disclosure gates on phi even
    // though the distance band itself stays phi-free.
    const phi = Number(cameraState.phi);
    const overhead = Number.isFinite(phi)
      ? (typeof zoom.isOverheadPhi === "function"
          ? !!zoom.isOverheadPhi(phi)
          : Math.abs(phi - Math.PI / 2) <= 0.35)
      : false;
    const candidateBand = zoom.resolveBand({ distance, screenWidth });
    const stabilization = _stabilizeBandWithMeta({ candidateBand, distance, screenWidth, previousBand: _activeSemanticBand });
    const band = stabilization.band;
    const resolved = zoom.resolveVisibility({
      baseLayers: _visibleLayers || {},
      band,
      connectionMode: _semanticZoomState?.connectionMode || "contextual",
    });
    const result = Object.freeze({
      ...resolved,
      // The days-visibility law's named state (Dec 6, 2026):
      // the country the camera stands in, the Approach window's
      // radius, and the approach-growth scale — all pure
      // functions of the same distance, riding the one resolve
      // so every consumer reads the same law.
      country: typeof zoom.resolveCountry === "function"
        ? zoom.resolveCountry({ distance, screenWidth })
        : null,
      dayLabelWindow: typeof zoom.dayLabelWindowAt === "function"
        ? zoom.dayLabelWindowAt({ distance, screenWidth })
        : null,
      approachScale: typeof zoom.approachScaleAt === "function"
        ? zoom.approachScaleAt({ distance, screenWidth })
        : null,
      sourceType: Number.isFinite(rawDistance) ? "camera-distance-live" : "camera-distance-fallback",
      distance,
      phi: Number.isFinite(phi) ? phi : null,
      overhead,
      previousBand: _activeSemanticBand || null,
      transitionThreshold: stabilization.transitionThreshold,
    });
    _semanticResolveMemo = {
      distance,
      rawFinite: Number.isFinite(rawDistance),
      phi,
      screenWidth,
      layers: _visibleLayers || null,
      connectionMode: _semanticZoomState?.connectionMode || "contextual",
      previousBand: _activeSemanticBand || null,
      viewMode: _viewMode,
      result
    };
    return result;
  }

  // B7.51 — distinct numbered Pattern Moons. The Pattern-Moon identity lane is
  // deliberately inside the 28-day rail so the selected/today day marker can
  // never sit inside a Moon body and create the accidental "ringed planet"
  // appearance. Bodies remain one InstancedMesh draw call; the 1..13 faces are
  // a second single GPU point field backed by one tiny atlas texture.
  // B7.53 — lunar refinement. Keep one instanced 13-Moon field, but move away
  // from saturated "planet" colours toward mineral lunar tints. Each Moon keeps
  // a subtly different silhouette/orientation while remaining recognizably lunar.
  const MOON_IDENTITY_COLORS = Object.freeze([
    0x89a7a1, 0x879fb2, 0x978da8, 0xaaa486, 0xb8a77d,
    0xae8378, 0x8ca087, 0x82a3a4, 0x918ba4, 0xad9276,
    0x859cad, 0x809b92, 0xad907e
  ]);
  const MOON_IDENTITY_SHAPES = Object.freeze([
    [1.00, 1.00, 1.00], [1.035, .978, 1.00], [.982, 1.035, 1.00], [1.025, 1.012, .982],
    [1.045, .972, .990], [.978, 1.038, .992], [1.028, .986, 1.026], [.986, 1.022, 1.032],
    [1.038, .982, .985], [.985, 1.034, 1.010], [1.020, .982, 1.034], [1.032, 1.016, .982],
    [1.00, 1.038, .984]
  ]);
  const MOON_IDENTITY_LANE_FACTOR = 0.80;
  const MOON_IDENTITY_BODY_FACTOR = 0.078;
  const MOON_IDENTITY_BODY_MIN = 0.044;
  const MOON_IDENTITY_HALO_FACTOR = 1.14;
  // B7.55 — labels identify Moons; the separate GPU numeral field is disabled.
  const MOON_NUMBER_FIELD_ENABLED = false;

  function _moonIdentityAtlasTexture() {
    if (!_THREE || typeof document === "undefined") return null;
    if (_objects.moonIdentityNumberTexture) return _objects.moonIdentityNumberTexture;

    const grid = 4;
    const tile = 128;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = grid * tile;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < 13; i += 1) {
      const col = i % grid;
      const row = Math.floor(i / grid);
      const cx = col * tile + tile / 2;
      const cy = row * tile + tile / 2;
      const n = i + 1;
      const css =
        `#${Number(MOON_IDENTITY_COLORS[i] || 0x8fd8d0)
          .toString(16)
          .padStart(6, "0")}`;

      // B7.54 — etched lunar identity rather than a second dark bubble.
      // The Moon surface remains visible underneath the numeral.
      const halo =
        ctx.createRadialGradient(
          cx,
          cy,
          4,
          cx,
          cy,
          39
        );

      halo.addColorStop(
        0,
        "rgba(2,7,10,.34)"
      );

      halo.addColorStop(
        .72,
        "rgba(2,7,10,.26)"
      );

      halo.addColorStop(
        1,
        "rgba(2,7,10,0)"
      );

      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        39,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Thin mineral identity ring.
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        31.5,
        0,
        Math.PI * 2
      );
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = css;
      ctx.globalAlpha = .72;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // One orbit notch rotates around the medallion for Moon 1..13.
      const notch =
        -Math.PI / 2
        + (i / 13)
        * Math.PI
        * 2;

      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        36,
        notch - .20,
        notch + .20
      );
      ctx.lineWidth = 3.4;
      ctx.strokeStyle =
        "rgba(255,239,190,.94)";
      ctx.stroke();

      // A second signature tick follows a different 13-step sequence.
      const signature =
        -Math.PI / 2
        + (((i * 5) % 13) / 13)
        * Math.PI
        * 2;

      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        27,
        signature - .08,
        signature + .08
      );
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = css;
      ctx.stroke();

      ctx.font =
        `700 ${n >= 10 ? 39 : 47}px Georgia, "Times New Roman", serif`;

      ctx.lineWidth = 4.5;
      ctx.strokeStyle =
        "rgba(0,0,0,.92)";

      ctx.strokeText(
        String(n),
        cx,
        cy + 1
      );

      ctx.fillStyle =
        "rgba(255,246,219,.98)";

      ctx.fillText(
        String(n),
        cx,
        cy + 1
      );
    }

    const texture =
      new _THREE.CanvasTexture(canvas);

    // Explicit because the shader below addresses canvas rows intentionally.
    texture.flipY = true;
    texture.needsUpdate = true;
    texture.minFilter =
      _THREE.LinearFilter;
    texture.magFilter =
      _THREE.LinearFilter;
    texture.generateMipmaps = false;

    if (
      "colorSpace" in texture
      && _THREE.SRGBColorSpace
    ) {
      texture.colorSpace =
        _THREE.SRGBColorSpace;
    }

    _objects.moonIdentityNumberTexture =
      texture;

    return texture;
  }

  function _syncMoonNumberPositions() {
    const points = _objects.moonIdentityNumbers;
    if (!points || _moonAnchors.length !== 13) return;
    const attr = points.geometry?.getAttribute?.("position");
    if (!attr) return;
    for (let i = 0; i < 13; i += 1) {
      const a = _moonAnchors[i];
      attr.setXYZ(i, Number(a?.worldX || 0), Number(a?.worldY || 0) + 0.008, Number(a?.worldZ || 0));
    }
    attr.needsUpdate = true;
  }

  function _syncMoonNumberDisclosure(disclosure = null) {
    const points = _objects.moonIdentityNumbers;
    if (!points) return;
    const visible = points.geometry?.getAttribute?.("aVisible");
    const scale = points.geometry?.getAttribute?.("aScale");
    if (!visible || !scale) return;
    const moons = new Set((disclosure?.moons || []).map(Number));
    const center = Number(disclosure?.centerMoon || 0);
    const selected = Number(_model?.selectedPatternPosition?.moon || 0);
    const today = Number(_model?.todayPatternPosition?.moon || 0);
    for (let i = 0; i < 13; i += 1) {
      const moon = i + 1;
      // Every Pattern Moon owns its number permanently. Calendar disclosure
      // may change emphasis, but it must never make the Moon identity vanish.
      visible.setX(i, 1);
      scale.setX(i, moon === center ? 1.08 : moon === selected ? 1.06 : moon === today ? 1.04 : .98);
    }
    visible.needsUpdate = true;
    scale.needsUpdate = true;
  }

  function _buildMoonNumberField() {
    if (!MOON_NUMBER_FIELD_ENABLED) return;
    if (!_THREE || !_scene || _objects.moonIdentityNumbers) return;
    const texture = _moonIdentityAtlasTexture();
    if (!texture) return;
    const geometry = new _THREE.BufferGeometry();
    geometry.setAttribute("position", new _THREE.BufferAttribute(new Float32Array(13 * 3), 3));
    geometry.setAttribute("aTile", new _THREE.BufferAttribute(new Float32Array(Array.from({ length: 13 }, (_, i) => i)), 1));
    geometry.setAttribute("aVisible", new _THREE.BufferAttribute(new Float32Array(13), 1));
    geometry.setAttribute("aScale", new _THREE.BufferAttribute(new Float32Array(13).fill(1), 1));
    const material = new _THREE.ShaderMaterial({
      uniforms: {
        uAtlas: { value: texture },
        uPointSize: { value: _isMobileWidth() ? 36 : 40 }
      },
      vertexShader: `
        attribute float aTile;
        attribute float aVisible;
        attribute float aScale;
        varying float vTile;
        varying float vVisible;
        void main() {
          vTile = aTile;
          vVisible = aVisible;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = uPointSize * aScale * aVisible;
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlas;
        varying float vTile;
        varying float vVisible;
        void main() {
          if (vVisible < 0.5) discard;
          float grid = 4.0;
          float col = mod(vTile, grid);
          float row = floor(vTile / grid);

          // B7.54 — CanvasTexture rows originate at the top, while the
          // uploaded texture and point-sprite coordinate systems use opposite
          // vertical conventions. Reverse the tile row AND the point-local Y.
          float atlasRow = (grid - 1.0) - row;
          vec2 localUv =
            vec2(
              gl_PointCoord.x,
              1.0 - gl_PointCoord.y
            );
          vec2 uv =
            (localUv + vec2(col, atlasRow))
            / grid;

          vec4 texel = texture2D(uAtlas, uv);
          if (texel.a < 0.08) discard;
          gl_FragColor = vec4(texel.rgb, texel.a * vVisible);
        }
      `,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false
    });
    const points = new _THREE.Points(geometry, material);
    points.name = "moonIdentityNumbers";
    points.userData.type = "moon-identity-numbers";
    points.renderOrder = 20;
    points.frustumCulled = false;
    _scene.add(points);
    _objects.moonIdentityNumbers = points;
    _syncMoonNumberPositions();
    _syncMoonNumberDisclosure(_calendarDisclosureCache);
  }

  function _moonIdentityBodyRadius() {
    const mat = globalThis.LivingTimeSphereM;
    return Math.max(
      MOON_IDENTITY_BODY_MIN,
      Number(mat?.SIZES?.patternRing || 0.7) * MOON_IDENTITY_BODY_FACTOR
    );
  }

  function _syncMoonIdentityDetails() {
    const detail = _objects.moonIdentityDetails;
    if (!detail || !_THREE || _moonAnchors.length !== 13) return;
    const pos = detail.geometry?.getAttribute?.("position");
    const color = detail.geometry?.getAttribute?.("color");
    const segments = Number(detail.userData?.segments || 28);
    if (!pos || !color || !segments) return;

    const selectedMoon = Number(_model?.selectedPatternPosition?.moon || 0);
    const todayMoon = Number(_model?.todayPatternPosition?.moon || 0);
    const bodyRadius = _moonIdentityBodyRadius();
    const white = new _THREE.Color(0xffffff);
    let cursor = 0;

    for (let i = 0; i < 13; i += 1) {
      const anchor = _moonAnchors[i];
      if (!anchor) continue;
      const moon = i + 1;
      const emphasis = moon === selectedMoon ? 1.10 : moon === todayMoon ? 1.05 : 1;
      const ringRadius = bodyRadius * MOON_IDENTITY_HALO_FACTOR * emphasis;
      const radialLen = Math.hypot(anchor.worldX, anchor.worldZ) || 1;
      const rx = anchor.worldX / radialLen;
      const rz = anchor.worldZ / radialLen;
      const tx = -rz;
      const tz = rx;
      const baseColor = new _THREE.Color(MOON_IDENTITY_COLORS[i] || 0x8fd8d0).lerp(white, moon === selectedMoon ? .18 : .07);

      // Full halo: the body stays separated from the day rail even when dark
      // scene geometry crosses behind it.
      for (let seg = 0; seg < segments; seg += 1) {
        const a0 = (seg / segments) * Math.PI * 2;
        const a1 = ((seg + 1) / segments) * Math.PI * 2;
        for (const angle of [a0, a1]) {
          const lateral = Math.cos(angle) * ringRadius;
          const vertical = Math.sin(angle) * ringRadius;
          pos.setXYZ(cursor, anchor.worldX + tx * lateral, anchor.worldY + vertical, anchor.worldZ + tz * lateral);
          color.setXYZ(cursor, baseColor.r, baseColor.g, baseColor.b);
          cursor += 1;
        }
      }

      // Unique signature arc for each Moon. Its angular position is tied to
      // Moon number, so the 13 bodies remain distinguishable beyond colour.
      const signatureRadius = bodyRadius * 1.08 * emphasis;
      const signatureStart = -Math.PI * .72 + (i / 13) * Math.PI * 1.44;
      const signatureSpan = .44 + (i % 4) * .09;
      const signatureColor = baseColor.clone().lerp(white, .36);
      for (let seg = 0; seg < segments; seg += 1) {
        const t0 = seg / segments;
        const t1 = (seg + 1) / segments;
        const a0 = signatureStart + t0 * signatureSpan;
        const a1 = signatureStart + t1 * signatureSpan;
        for (const angle of [a0, a1]) {
          const lateral = Math.cos(angle) * signatureRadius;
          const vertical = Math.sin(angle) * signatureRadius;
          pos.setXYZ(cursor, anchor.worldX + tx * lateral, anchor.worldY + vertical, anchor.worldZ + tz * lateral);
          color.setXYZ(cursor, signatureColor.r, signatureColor.g, signatureColor.b);
          cursor += 1;
        }
      }
    }
    pos.needsUpdate = true;
    color.needsUpdate = true;
  }

  function _buildMoonIdentityDetails() {
    if (!_THREE || !_scene || _objects.moonIdentityDetails) return;
    const segments = _isMobileWidth() ? 24 : 32;
    // Two ring sets per Moon: full halo + unique signature arc.
    const vertices = 13 * segments * 2 * 2;
    const geometry = new _THREE.BufferGeometry();
    geometry.setAttribute("position", new _THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
    geometry.setAttribute("color", new _THREE.BufferAttribute(new Float32Array(vertices * 3), 3));
    const material = new _THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      depthTest: true,
      toneMapped: false
    });
    const detail = new _THREE.LineSegments(geometry, material);
    detail.name = "moonIdentityDetails";
    detail.userData.type = "moon-identity-details";
    detail.userData.segments = segments;
    detail.renderOrder = 7;
    detail.frustumCulled = false;
    _scene.add(detail);
    _objects.moonIdentityDetails = detail;
    _syncMoonIdentityDetails();
  }

  function _syncMoonIdentityMarkers() {
    const mesh = _objects.moonIdentityMarkers;
    if (!mesh || !_THREE || _moonAnchors.length !== 13) return;
    const dummy = new _THREE.Object3D();
    const selectedMoon = Number(_model?.selectedPatternPosition?.moon || 0);
    const todayMoon = Number(_model?.todayPatternPosition?.moon || 0);
    for (let i = 0; i < 13; i += 1) {
      const anchor = _moonAnchors[i];
      if (!anchor) continue;
      const moon = i + 1;
      const emphasis = moon === selectedMoon ? 1.12 : moon === todayMoon ? 1.06 : 1;
      const shape = MOON_IDENTITY_SHAPES[i] || [1, 1, 1];
      dummy.position.set(anchor.worldX, anchor.worldY, anchor.worldZ);
      dummy.scale.set(shape[0] * emphasis, shape[1] * emphasis, shape[2] * emphasis);
      // A small deterministic rotation makes each non-spherical identity
      // silhouette visibly distinct as the user orbits the instrument.
      dummy.rotation.set((i % 3) * .16, (i / 13) * Math.PI * 1.7, ((i % 5) - 2) * .11);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    _syncMoonIdentityDetails();
    _syncMoonNumberPositions();
    _syncMoonNumberDisclosure(_calendarDisclosureCache);
  }

  function _moonIdentitySurfaceTexture() {
    if (!_THREE || typeof document === "undefined") return null;
    if (_objects.moonIdentitySurfaceTexture) return _objects.moonIdentitySurfaceTexture;

    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#d7d5cf";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let seed = 0x75313;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Broad maria / mineral fields.
    for (let i = 0; i < 26; i += 1) {
      const x = rnd() * canvas.width;
      const y = rnd() * canvas.height;
      const rx = 18 + rnd() * 58;
      const ry = 8 + rnd() * 30;
      const shade = Math.round(92 + rnd() * 54);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rnd() - .5) * .8);
      ctx.scale(1, ry / rx);
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${shade},${shade},${shade},${.055 + rnd() * .10})`;
      ctx.fill();
      ctx.restore();
    }

    // Crater bowls with a dark floor and a restrained lit rim.
    for (let i = 0; i < 72; i += 1) {
      const x = rnd() * canvas.width;
      const y = rnd() * canvas.height;
      const r = 2.5 + Math.pow(rnd(), 2) * 15;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(32,34,35,${.04 + rnd() * .10})`;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x - r * .14, y - r * .14, r * .90, Math.PI * 1.05, Math.PI * 1.78);
      ctx.lineWidth = Math.max(.7, r * .13);
      ctx.strokeStyle = `rgba(255,255,248,${.06 + rnd() * .11})`;
      ctx.stroke();
    }

    // Fine regolith grain.
    for (let i = 0; i < 1800; i += 1) {
      const v = rnd() > .5 ? 255 : 28;
      ctx.fillStyle = `rgba(${v},${v},${v},${.012 + rnd() * .026})`;
      ctx.fillRect(rnd() * canvas.width, rnd() * canvas.height, 1, 1);
    }

    const texture = new _THREE.CanvasTexture(canvas);
    texture.wrapS = _THREE.RepeatWrapping;
    texture.wrapT = _THREE.ClampToEdgeWrapping;
    texture.minFilter = _THREE.LinearMipmapLinearFilter;
    texture.magFilter = _THREE.LinearFilter;
    texture.generateMipmaps = true;
    if ("colorSpace" in texture && _THREE.SRGBColorSpace) texture.colorSpace = _THREE.SRGBColorSpace;
    _objects.moonIdentitySurfaceTexture = texture;
    return texture;
  }

  function _buildMoonIdentityMarkers() {
    if (!_THREE || !_scene || _objects.moonIdentityMarkers) return;
    const mat = globalThis.LivingTimeSphereM;
    const radius = Math.max(
      MOON_IDENTITY_BODY_MIN,
      Number(mat?.SIZES?.patternRing || 0.7) * MOON_IDENTITY_BODY_FACTOR
    );
    // B7.53: smaller bodies, smoother shared geometry, one lunar surface.
    const geometry = new _THREE.SphereGeometry(radius, _isMobileWidth() ? 20 : 24, _isMobileWidth() ? 14 : 18);
    const vertexCount = geometry.getAttribute("position")?.count || 0;
    geometry.setAttribute("color", new _THREE.BufferAttribute(new Float32Array(vertexCount * 3).fill(1), 3));

    const lunarSurface = _moonIdentitySurfaceTexture();
    const material = new _THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      map: lunarSurface,
      bumpMap: lunarSurface,
      bumpScale: 0.010,
      roughness: 0.94,
      metalness: 0.0,
      emissive: 0x080a0b,
      emissiveIntensity: 0.10,
      transparent: false,
      opacity: 1.0,
      depthWrite: true,
      depthTest: true,
      toneMapped: true
    });
    const mesh = new _THREE.InstancedMesh(geometry, material, 13);
    mesh.name = "moonIdentityMarkers";
    mesh.userData.type = "moon-identity-markers";
    mesh.renderOrder = 5;
    mesh.frustumCulled = false;
    for (let i = 0; i < 13; i += 1) {
      mesh.setColorAt(i, new _THREE.Color(MOON_IDENTITY_COLORS[i] || 0x8fd8d0));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    _scene.add(mesh);
    _objects.moonIdentityMarkers = mesh;
    _buildMoonIdentityDetails();
    _syncMoonIdentityMarkers();
    _buildMoonNumberField();
  }

  // ── Armillary face (Sphere redesign, Nov 20, 2026) ──────────────
  // Aaron's verdict on the page rebuild: the page changed, the
  // Sphere itself did not. The instrument now takes the cartoon
  // armillary's face — nested brass rings, warm wood, moon faces
  // riding the rim, gearwork in the turning, script glowing along
  // the band — under Aaron's binding rule: every characteristic
  // carried from the cartoon MAPS to something real here, never
  // mere decoration. The mapping, kept honest:
  //   wooden band      = the Pattern rail itself (the 364-day ring
  //                      the markers ride), its seams the 13 Moon
  //                      boundaries, its ticks the days and weeks;
  //   script band      = the year's rim, ticked for all 364 days,
  //                      named for the 13 Moons, and inscribed at
  //                      the front with the shown day's coordinate
  //                      and telling (redrawn when the day changes);
  //   moon faces       = the thirteen Moons, one medallion per Moon
  //                      at its own sector centre, coloured by its
  //                      element, glowing when shown or today;
  //   gears            = the turning of days: each gear's angle is
  //                      a fixed function of the shown Pattern Day,
  //                      so the gearwork moves when the day moves
  //                      and only then;
  //   centre globe     = the turning year: one full rotation per
  //                      364-day Pattern year, etched with stars;
  //   cage rings       = the armillary's frame — fixed mount rings,
  //                      as a real armillary's meridian ring is
  //                      fixed; they carry the year-progress arc's
  //                      ring family, not a calendar reading;
  //   held light       = the point light takes the shown Moon's
  //                      tint, over the room's warm key light.
  // Left out, by the same rule: the cartoon's pedestal crystals,
  // potion bottles, and library shelves map to nothing in the
  // instrument, so they are not here.
  // Picking is untouched: no dressing mesh joins any marker list,
  // and day selection still resolves through the same raycast
  // targets and the same calendar plane math as before.

  function _armillaryCanvas(width, height) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function _armillaryTexture(canvas) {
    if (!canvas || !_THREE) return null;
    const texture = new _THREE.CanvasTexture(canvas);
    texture.minFilter = _THREE.LinearMipmapLinearFilter;
    texture.magFilter = _THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = 4;
    if ("colorSpace" in texture && _THREE.SRGBColorSpace) texture.colorSpace = _THREE.SRGBColorSpace;
    return texture;
  }

  // The room's held light: a warm radial falloff behind the
  // instrument, darkest at the edges — the storybook room stated
  // as light, not as scenery.
  function _armillaryBackdropTexture() {
    if (_objects.armillaryBackdropTexture) return _objects.armillaryBackdropTexture;
    const canvas = _armillaryCanvas(512, 512);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(256, 236, 40, 256, 256, 360);
    grad.addColorStop(0, "#3a2410");
    grad.addColorStop(0.45, "#1c1006");
    grad.addColorStop(1, "#060302");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    const texture = _armillaryTexture(canvas);
    _objects.armillaryBackdropTexture = texture;
    return texture;
  }

  // The wooden band's skin, drawn in polar space to match
  // RingGeometry's planar UVs (the canvas maps the whole disc;
  // only the annulus between bandInner and bandOuter is sampled).
  function _armillaryWoodTexture() {
    if (_objects.armillaryWoodTexture) return _objects.armillaryWoodTexture;
    const mat = globalThis.LivingTimeSphereM;
    const A = mat.ARMILLARY;
    const size = 1024;
    const canvas = _armillaryCanvas(size, size);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return null;
    const cx = size / 2;
    const cy = size / 2;
    const px = (r) => (r / A.bandOuter) * (size / 2);
    // Base timber across the whole canvas (mip safety at the rim).
    ctx.fillStyle = "#6e4a1e";
    ctx.fillRect(0, 0, size, size);
    // Concentric grain: many arcs of varying warmth.
    let seed = 0xa17c;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 210; i += 1) {
      const r = px(A.bandInner) + rnd() * (px(A.bandOuter) - px(A.bandInner));
      ctx.beginPath();
      ctx.arc(cx, cy, r, rnd() * Math.PI * 2, Math.PI * (0.4 + rnd() * 1.4));
      ctx.lineWidth = 0.6 + rnd() * 2.2;
      ctx.strokeStyle = rnd() > 0.5
        ? `rgba(46,26,8,${0.05 + rnd() * 0.13})`
        : `rgba(214,164,92,${0.04 + rnd() * 0.10})`;
      ctx.stroke();
    }
    // Alternating sector shading, one tone step per Moon.
    for (let i = 0; i < 13; i += 1) {
      if (i % 2 === 0) continue;
      const a0 = ((i / 13) * 360 - 90) * Math.PI / 180;
      const a1 = (((i + 1) / 13) * 360 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, px(A.bandOuter), a0, a1);
      ctx.arc(cx, cy, px(A.bandInner), a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = "rgba(30,16,4,0.10)";
      ctx.fill();
    }
    // Radial plank seams at the 13 Moon boundaries.
    for (let i = 0; i < 13; i += 1) {
      const a = ((i / 13) * 360 - 90) * Math.PI / 180;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * px(A.bandInner), cy + Math.sin(a) * px(A.bandInner));
      ctx.lineTo(cx + Math.cos(a) * px(A.bandOuter), cy + Math.sin(a) * px(A.bandOuter));
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = "rgba(24,12,2,0.55)";
      ctx.stroke();
    }
    // Day ticks at the outer edge: 364, longer at week starts,
    // longest where a Moon begins. Canvas angle for a day follows
    // angleToXZ: canvas x = cx + r·cos(θ−90°), y = cy + r·sin(θ−90°)
    // with the ring lying in XZ (texture v runs along −z after the
    // −90° X rotation, which the sin term already carries).
    for (let d = 1; d <= 364; d += 1) {
      const theta = ((d - 0.5) / 364) * 360;
      const a = (theta - 90) * Math.PI / 180;
      const isMoonStart = (d - 1) % 28 === 0;
      const isWeekStart = (d - 1) % 7 === 0;
      const len = isMoonStart ? 26 : isWeekStart ? 17 : 9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (px(A.bandOuter) - len), cy + Math.sin(a) * (px(A.bandOuter) - len));
      ctx.lineTo(cx + Math.cos(a) * px(A.bandOuter), cy + Math.sin(a) * px(A.bandOuter));
      ctx.lineWidth = isMoonStart ? 2.2 : 1.2;
      ctx.strokeStyle = isMoonStart ? "rgba(255,206,120,0.85)" : "rgba(240,190,110,0.5)";
      ctx.stroke();
    }
    // Brass rim lines at both edges of the band.
    for (const r of [A.bandInner, A.bandOuter]) {
      ctx.beginPath();
      ctx.arc(cx, cy, px(r) - 1.5, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(201,151,63,0.8)";
      ctx.stroke();
    }
    const texture = _armillaryTexture(canvas);
    _objects.armillaryWoodTexture = texture;
    return texture;
  }

  // The script band's skin: a rectangular wrap for the rim
  // cylinder. u runs around the year: u(θ) = (180 − θ)/360 for a
  // disc angle θ (angleToXZ convention), so the front of the
  // instrument — the point nearest the resting camera — is the
  // canvas seam, and the day's inscription is drawn centred on it
  // (twice: at x=0 and x=width, so the seam never cuts it).
  const ARMILLARY_SCRIPT_W = 2048;
  const ARMILLARY_SCRIPT_H = 160;

  function _armillaryScriptStateKey() {
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    if (!selected) return "";
    return [
      Number(selected.moon || 0),
      Number(selected.day || 0),
      Number(selected.dayOfPatternYear || 0),
      Number(_selectedYear || 0),
      // The hub plate also carries today's kept-plans count,
      // published by the page layer; when it changes, the plate
      // re-inks even though the day did not move.
      String(globalThis.__sofHubPlans?.key || ""),
    ].join(":");
  }

  function _drawArmillaryScriptBand() {
    const store = _objects.armillaryScript;
    if (!store?.ctx) return;
    const { ctx, canvas } = store;
    const W = ARMILLARY_SCRIPT_W;
    const H = ARMILLARY_SCRIPT_H;
    const uOf = (thetaDeg) => (((180 - thetaDeg) % 360) + 360) % 360 / 360 * W;
    ctx.clearRect(0, 0, W, H);
    // Dark walnut ground with a faint vertical grain.
    ctx.fillStyle = "#2a1708";
    ctx.fillRect(0, 0, W, H);
    let seed = 0x5eed;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 260; i += 1) {
      const x = rnd() * W;
      ctx.fillStyle = rnd() > 0.5 ? "rgba(0,0,0,0.10)" : "rgba(190,130,60,0.06)";
      ctx.fillRect(x, 0, 1 + rnd() * 2, H);
    }
    // Brass hairlines, top and bottom.
    ctx.fillStyle = "rgba(201,151,63,0.9)";
    ctx.fillRect(0, 4, W, 3);
    ctx.fillRect(0, H - 7, W, 3);
    // One tick per Pattern Day around the whole band: the year,
    // written small. Moon starts longest, week starts mid.
    for (let d = 1; d <= 364; d += 1) {
      const theta = ((d - 0.5) / 364) * 360;
      const x = uOf(theta);
      const isMoonStart = (d - 1) % 28 === 0;
      const isWeekStart = (d - 1) % 7 === 0;
      const len = isMoonStart ? 40 : isWeekStart ? 26 : 14;
      ctx.fillStyle = isMoonStart ? "rgba(255,206,120,0.95)" : "rgba(240,190,110,0.55)";
      ctx.fillRect(x - 1, H - 12 - len, isMoonStart ? 3 : 2, len);
    }
    // The thirteen Moon names at their own sector centres.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 13; i += 1) {
      const theta = ((i + 0.5) / 13) * 360;
      const x = uOf(theta);
      const name = String(MOON_IDENTITIES[i]?.name || `Moon ${i + 1}`).toUpperCase();
      ctx.font = "600 25px Georgia, 'Times New Roman', serif";
      ctx.fillStyle = "rgba(232,180,90,0.92)";
      ctx.fillText(name, x, 34, 150);
    }
    // The shown day's inscription, glowing at the front seam.
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    if (selected) {
      const moonName = MOON_IDENTITIES[Number(selected.moon || 1) - 1]?.name || "";
      const archetypes = globalThis.PatternCalendarData?.dayArchetypes;
      const archetype = Array.isArray(archetypes)
        ? (archetypes[(Number(selected.day || 1) - 1) % 28] || [])[0] || ""
        : "";
      const line1 = `MOON ${selected.moon} · DAY ${selected.day} · PATTERN DAY ${selected.dayOfPatternYear} OF 364`;
      const line2 = [moonName, archetype].filter(Boolean).join(" — ");
      ctx.save();
      ctx.shadowColor = "rgba(255,157,60,0.9)";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#ffd98f";
      ctx.font = "600 37px Georgia, 'Times New Roman', serif";
      ctx.fillText(line1, 0, 84, 900);
      ctx.fillText(line1, W, 84, 900);
      ctx.font = "italic 30px Georgia, 'Times New Roman', serif";
      ctx.fillStyle = "#f4c87e";
      ctx.fillText(line2, 0, 122, 700);
      ctx.fillText(line2, W, 122, 700);
      ctx.restore();
    }
    if (store.texture) store.texture.needsUpdate = true;
    store.key = _armillaryScriptStateKey();
  }

  // The centre globe's etched parchment: seeded stars joined into
  // constellations, gear rings etched in umber, faint graticule.
  // Pure drawing — the globe's READING is its rotation, set from
  // the Pattern Day in the sync.
  function _armillaryGlobeTexture() {
    if (_objects.armillaryGlobeTexture) return _objects.armillaryGlobeTexture;
    const canvas = _armillaryCanvas(1024, 512);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return null;
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#e2c184");
    grad.addColorStop(0.5, "#d3ab66");
    grad.addColorStop(1, "#c39a52");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    let seed = 0x91c3;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    // Age spots and fibre.
    for (let i = 0; i < 420; i += 1) {
      ctx.fillStyle = rnd() > 0.5 ? "rgba(120,80,30,0.05)" : "rgba(255,240,200,0.05)";
      ctx.beginPath();
      ctx.arc(rnd() * 1024, rnd() * 512, 1 + rnd() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    // Graticule, etched faint.
    ctx.strokeStyle = "rgba(101,66,22,0.28)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 12; i += 1) {
      ctx.beginPath(); ctx.moveTo((i / 12) * 1024, 0); ctx.lineTo((i / 12) * 1024, 512); ctx.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      ctx.beginPath(); ctx.moveTo(0, (i / 6) * 512); ctx.lineTo(1024, (i / 6) * 512); ctx.stroke();
    }
    // Constellations: clusters of stars joined by etched lines.
    const stars = [];
    for (let c = 0; c < 9; c += 1) {
      const cx0 = rnd() * 1024;
      const cy0 = 40 + rnd() * 432;
      const n = 4 + Math.floor(rnd() * 4);
      let px = cx0;
      let py = cy0;
      for (let s = 0; s < n; s += 1) {
        const x = px + (rnd() - 0.3) * 90;
        const y = Math.max(16, Math.min(496, py + (rnd() - 0.5) * 90));
        stars.push([x, y]);
        if (s > 0) {
          ctx.beginPath();
          ctx.moveTo(px, py); ctx.lineTo(x, y);
          ctx.strokeStyle = "rgba(101,66,22,0.5)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        px = x; py = y;
      }
    }
    for (const [x, y] of stars) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = "#5e3c14";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 5.4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(94,60,20,0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Etched gear rings — the maker's mark of the turning.
    for (const [gx, gy, gr] of [[180, 380, 44], [830, 140, 54], [560, 330, 30]]) {
      ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(101,66,22,0.55)"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(gx, gy, gr * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(101,66,22,0.45)"; ctx.lineWidth = 2; ctx.stroke();
      for (let t = 0; t < 12; t += 1) {
        const a = (t / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(gx + Math.cos(a) * gr, gy + Math.sin(a) * gr);
        ctx.lineTo(gx + Math.cos(a) * (gr + 9), gy + Math.sin(a) * (gr + 9));
        ctx.strokeStyle = "rgba(101,66,22,0.55)"; ctx.lineWidth = 4; ctx.stroke();
      }
    }
    const texture = _armillaryTexture(canvas);
    if (texture) {
      texture.wrapS = _THREE.RepeatWrapping;
    }
    _objects.armillaryGlobeTexture = texture;
    return texture;
  }

  // One Moon's face, drawn in its element's colour: a serene
  // cratered disc — closed eyes, a small smile — in the cartoon's
  // manner. The face is the Moon's identity; its name rides the
  // script band and the label layer, as before.
  function _armillaryMoonFaceTexture(moonIndex) {
    const cached = _objects.armillaryFaceTextures || (_objects.armillaryFaceTextures = []);
    if (cached[moonIndex]) return cached[moonIndex];
    const mat = globalThis.LivingTimeSphereM;
    const size = 256;
    const canvas = _armillaryCanvas(size, size);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return null;
    const element = globalThis.PatternCalendarData?.moons?.[moonIndex]?.element || null;
    const baseHex = (element && mat.ELEMENT_COLORS[element]) || MOON_IDENTITY_COLORS[moonIndex] || 0xcccccc;
    const base = new _THREE.Color(baseHex);
    const light = base.clone().lerp(new _THREE.Color(0xffffff), 0.38);
    const dark = base.clone().lerp(new _THREE.Color(0x1a0f04), 0.30);
    const css = (c) => `#${c.getHexString()}`;
    const cx = size / 2;
    const cy = size / 2;
    const R = size / 2 - 4;
    const grad = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    grad.addColorStop(0, css(light));
    grad.addColorStop(0.75, css(base));
    grad.addColorStop(1, css(dark));
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    // Craters, seeded per Moon so each face differs.
    let seed = 0x1000 + moonIndex * 977;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 9; i += 1) {
      const a = rnd() * Math.PI * 2;
      const dist = rnd() * R * 0.78;
      const x = cx + Math.cos(a) * dist;
      const y = cy + Math.sin(a) * dist;
      const r = 5 + rnd() * 15;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(30,18,6,0.13)"; ctx.fill();
      ctx.beginPath(); ctx.arc(x - r * 0.18, y - r * 0.18, r * 0.86, Math.PI * 1.05, Math.PI * 1.8);
      ctx.strokeStyle = "rgba(255,246,220,0.20)"; ctx.lineWidth = 2; ctx.stroke();
    }
    // The face: closed eyes and a small, contented smile.
    ctx.strokeStyle = "rgba(43,26,8,0.88)";
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * R * 0.34, cy - R * 0.10, R * 0.13, Math.PI * 0.12, Math.PI * 0.88);
      ctx.lineWidth = 6; ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy + R * 0.16, R * 0.20, Math.PI * 0.2, Math.PI * 0.8);
    ctx.lineWidth = 6; ctx.stroke();
    // Cheeks.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * R * 0.52, cy + R * 0.14, R * 0.10, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255,120,90,0.28)"; ctx.fill();
    }
    // Inner etched ring.
    ctx.beginPath(); ctx.arc(cx, cy, R - 7, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(60,36,10,0.35)"; ctx.lineWidth = 2.5; ctx.stroke();
    const texture = _armillaryTexture(canvas);
    cached[moonIndex] = texture;
    return texture;
  }

  // A soft radial glow sprite texture, shared by the Moon glows.
  function _armillaryGlowTexture() {
    if (_objects.armillaryGlowTexture) return _objects.armillaryGlowTexture;
    const canvas = _armillaryCanvas(128, 128);
    const ctx = canvas?.getContext("2d");
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, "rgba(255,214,140,0.85)");
    grad.addColorStop(0.4, "rgba(255,180,90,0.32)");
    grad.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const texture = _armillaryTexture(canvas);
    _objects.armillaryGlowTexture = texture;
    return texture;
  }

  // Gear geometry: a toothed wheel with a hub hole and lightening
  // holes, extruded thin and laid flat (axis +Y). One geometry per
  // size, shared by every gear of that size.
  function _armillaryGearGeometry(radius, teeth, depth) {
    const shape = new _THREE.Shape();
    const root = radius * 0.80;
    const steps = teeth * 4;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const seg = i % 4;
      const r = (seg === 1 || seg === 2) ? radius : root;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    const hub = new _THREE.Path();
    hub.absarc(0, 0, radius * 0.26, 0, Math.PI * 2, true);
    shape.holes.push(hub);
    for (let s = 0; s < 5; s += 1) {
      const a = (s / 5) * Math.PI * 2;
      const hole = new _THREE.Path();
      hole.absarc(Math.cos(a) * radius * 0.52, Math.sin(a) * radius * 0.52, radius * 0.13, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const geo = new _THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 5 });
    // After this rotation the extrusion runs +Y: the wheel lies
    // flat in XZ with its body between y=0 and y=depth.
    geo.rotateX(-Math.PI / 2);
    return geo;
  }

  // The gear train's law, stated once: the large Year Gate gear
  // turns once per Pattern year (its angle IS the year's angle);
  // the thirteen Moon gears are its planets — counter-rotating,
  // geared by the teeth ratio. Nothing here reads the clock; the
  // only input is the shown Pattern Day.
  function _armillaryDayAngle() {
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    const doy = Number(selected?.dayOfPatternYear || 0);
    if (!Number.isFinite(doy) || doy <= 0) return 0;
    return (doy / 364) * Math.PI * 2;
  }

  function _buildArmillaryDressing() {
    if (!_THREE || !_scene) return;
    const THREE = _THREE;
    const mat = globalThis.LivingTimeSphereM;
    const A = mat.ARMILLARY;
    const group = new THREE.Group();
    group.name = "armillaryDressing";
    group.userData.type = "armillary-dressing";

    // ── The wooden band under the Pattern rail ──────────────────
    {
      const geo = new THREE.RingGeometry(A.bandInner, A.bandOuter, 160, 1);
      const m = new THREE.MeshStandardMaterial({
        map: _armillaryWoodTexture(),
        roughness: 0.78,
        metalness: 0.05,
      });
      const band = new THREE.Mesh(geo, m);
      band.rotation.x = -Math.PI / 2;
      band.position.y = 0.0012;
      band.name = "armillaryBand";
      band.renderOrder = 1;
      group.add(band);
      _objects.armillaryBand = band;
    }

    // ── The script band standing at the rim ─────────────────────
    {
      const canvas = _armillaryCanvas(ARMILLARY_SCRIPT_W, ARMILLARY_SCRIPT_H);
      const ctx = canvas?.getContext("2d") || null;
      const texture = _armillaryTexture(canvas);
      if (texture) {
        texture.wrapS = THREE.RepeatWrapping;
      }
      _objects.armillaryScript = { canvas, ctx, texture, key: null };
      const geo = new THREE.CylinderGeometry(A.scriptRadius, A.scriptRadius, A.scriptHeight, 160, 1, true);
      const m = new THREE.MeshStandardMaterial({
        map: texture,
        emissive: 0xffa040,
        emissiveMap: texture,
        emissiveIntensity: 0.42,
        roughness: 0.62,
        metalness: 0.08,
        side: THREE.FrontSide,
      });
      const band = new THREE.Mesh(geo, m);
      band.name = "armillaryScriptBand";
      group.add(band);
      _objects.armillaryScriptBand = band;
      _drawArmillaryScriptBand();
    }

    // ── The cage: three fixed brass rings ───────────────────────
    {
      const brass = new THREE.MeshStandardMaterial({
        color: mat.COLORS.brass,
        metalness: 0.85,
        roughness: 0.38,
        emissive: mat.COLORS.brassDark,
        emissiveIntensity: 0.12,
      });
      const tilts = [
        { x: Math.PI / 2, y: 0 },
        { x: Math.PI / 2 - 0.42, y: 0.35 },
        { x: Math.PI / 2 + 0.42, y: -0.35 },
      ];
      const cage = new THREE.Group();
      cage.name = "armillaryCage";
      for (const tilt of tilts) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(A.cageRadius, A.cageTube, 10, 180), brass);
        ring.rotation.x = tilt.x;
        ring.rotation.y = tilt.y;
        cage.add(ring);
      }
      group.add(cage);
      _objects.armillaryCage = cage;
    }

    // ── The gearwork: one Year Gate gear, thirteen Moon gears ───
    {
      const brassDark = new THREE.MeshStandardMaterial({
        color: mat.COLORS.brassDark,
        metalness: 0.8,
        roughness: 0.45,
        emissive: 0x2a1a05,
        emissiveIntensity: 0.25,
      });
      const gearsGroup = new THREE.Group();
      gearsGroup.name = "armillaryGears";
      const smallGeo = _armillaryGearGeometry(A.gearRadius, A.gearTeeth, A.gearDepth);
      const largeGeo = _armillaryGearGeometry(A.gearLargeRadius, A.gearLargeTeeth, A.gearDepth * 1.3);
      const gears = [];
      const ratio = A.gearLargeTeeth / A.gearTeeth;
      for (let i = 0; i < 13; i += 1) {
        const angle = (i / 13) * 360;
        const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
        const isGate = i === 0;
        const mesh = new THREE.Mesh(isGate ? largeGeo : smallGeo, brassDark);
        mesh.position.set(x, 0.004, z);
        mesh.name = isGate ? "armillaryYearGateGear" : `armillaryMoonGear-${i + 1}`;
        mesh.userData.armillary = {
          dir: isGate ? 1 : -1,
          ratio: isGate ? 1 : ratio,
          phase: i * 0.13,
        };
        gearsGroup.add(mesh);
        gears.push(mesh);
      }
      group.add(gearsGroup);
      _objects.armillaryGears = gears;
      _objects.armillaryGearsGroup = gearsGroup;
    }

    // ── The centre globe on its brass pin ───────────────────────
    {
      const brass = new THREE.MeshStandardMaterial({
        color: mat.COLORS.brass,
        metalness: 0.85,
        roughness: 0.35,
      });
      const globeGroup = new THREE.Group();
      globeGroup.name = "armillaryGlobeMount";
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.011, A.globeHeight - A.globeRadius + 0.02, 10), brass);
      pin.position.y = (A.globeHeight - A.globeRadius + 0.02) / 2;
      globeGroup.add(pin);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(A.globeRadius * 1.04, 0.0045, 8, 48), brass);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = A.globeHeight;
      globeGroup.add(collar);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(A.globeRadius, _isMobileWidth() ? 28 : 36, _isMobileWidth() ? 20 : 26),
        new THREE.MeshStandardMaterial({
          map: _armillaryGlobeTexture(),
          roughness: 0.55,
          metalness: 0.05,
          emissive: 0x694a1c,
          emissiveIntensity: 0.12,
        })
      );
      globe.position.y = A.globeHeight;
      globe.name = "armillaryGlobe";
      // Sphere cure (Dec 18, 2026, Fault 1): the centre's
      // occluders take low standing render orders, below the
      // Hearth flame ring's own (11 in sphere-hearth-centre),
      // so the transparent pass draws plate, globe, and
      // medallions first and the fire last — the flame ring
      // is never swallowed by ordering. Depth testing stands.
      globe.renderOrder = 1;
      globeGroup.add(globe);
      group.add(globeGroup);
      _objects.armillaryGlobe = globe;
    }

    // ── The hub plate at the fixed centre ───────────────────────
    {
      const canvas = _armillaryCanvas(512, 512);
      const ctx = canvas?.getContext("2d") || null;
      const texture = _armillaryTexture(canvas);
      _objects.armillaryHub = { canvas, ctx, texture, key: null };
      const plate = new THREE.Mesh(
        new THREE.CircleGeometry(0.19, 48),
        new THREE.MeshStandardMaterial({
          map: texture,
          transparent: true,
          roughness: 0.6,
          metalness: 0.05,
          emissive: 0xffca7a,
          emissiveMap: texture,
          emissiveIntensity: 0.16,
        })
      );
      plate.rotation.x = -Math.PI / 2;
      plate.position.y = 0.0022;
      plate.name = "armillaryHubPlate";
      plate.renderOrder = 1;
      group.add(plate);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.19, 0.0055, 8, 64),
        new THREE.MeshStandardMaterial({ color: mat.COLORS.brass, metalness: 0.85, roughness: 0.38 })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.003;
      group.add(rim);
      _objects.armillaryHubPlate = plate;
      _drawArmillaryHubPlate();
    }

    // ── The Moon medallions riding the rim ──────────────────────
    {
      const brass = new THREE.MeshStandardMaterial({
        color: mat.COLORS.brass,
        metalness: 0.85,
        roughness: 0.38,
      });
      const medallions = new THREE.Group();
      medallions.name = "armillaryMedallions";
      const faceGeo = new THREE.CircleGeometry(A.medallionRadius, 40);
      const rimGeo = new THREE.TorusGeometry(A.medallionRadius, A.medallionRimTube, 8, 44);
      const glowTex = _armillaryGlowTexture();
      const list = [];
      for (let i = 0; i < 13; i += 1) {
        const angle = _moonSectorCenterAngle(i);
        const { x, z } = angleToXZ(angle, A.scriptRadius);
        const holder = new THREE.Group();
        holder.position.set(x, 0, z);
        holder.rotation.y = Math.atan2(x, z);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.055, 8), brass);
        stem.position.y = 0.027;
        holder.add(stem);
        const disc = new THREE.Group();
        disc.position.y = 0.088;
        disc.rotation.x = -0.52;
        const face = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({
          map: _armillaryMoonFaceTexture(i),
          roughness: 0.55,
          metalness: 0.0,
          emissive: 0xffffff,
          emissiveMap: _armillaryMoonFaceTexture(i),
          emissiveIntensity: 0.16,
        }));
        face.name = `armillaryMoonFace-${i + 1}`;
        face.renderOrder = 1;
        disc.add(face);
        const rim = new THREE.Mesh(rimGeo, brass);
        disc.add(rim);
        const glow = new THREE.Mesh(
          new THREE.PlaneGeometry(A.medallionRadius * 3.1, A.medallionRadius * 3.1),
          new THREE.MeshBasicMaterial({
            map: glowTex,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
        );
        glow.position.z = -0.014;
        glow.visible = false;
        glow.name = `armillaryMoonGlow-${i + 1}`;
        disc.add(glow);
        holder.add(disc);
        medallions.add(holder);
        list.push({ holder, disc, glow, moon: i + 1 });
      }
      group.add(medallions);
      _objects.armillaryMedallions = list;
      _objects.armillaryMedallionsGroup = medallions;
    }

    _scene.add(group);
    _objects.armillaryGroup = group;
    _syncArmillaryDressing(true);
  }

  // Marker name tags (corrective, Aaron, Nov 20, 2026): with
  // the Legend box gone, the markers carry their names at their
  // places on the face. The semantic label channel shows Today
  // at the resting view, but the gate/equinox/passage labels
  // are gated off by layer visibility in several view states —
  // so the dressing itself inks the three fixed names as small
  // glowing sprites standing on their markers, re-anchored to
  // the live marker positions at every sync, and hidden while
  // their marker is on the far side of the instrument. The
  // passage tag follows the same canonical passage angles the
  // semantic target reads; when the model carries no passage,
  // no tag is drawn — the face never invents a place.
  function _armillaryNameTag(text) {
    // Visibility pass (Nov 22, 2026) — the audit found these tags
    // faint and clipped at the rim: 52px type with only a soft
    // orange halo washed out against the bright face. The ink is
    // now heavier (700 weight on a larger canvas), seated on a
    // dark backing wash, and outlined dark so it holds against
    // both the bright disc and the dark rim; the sprite stands
    // about a third larger. Presentation only — the tags' places
    // still come from the live marker positions at every sync.
    const canvas = _armillaryCanvas(768, 168);
    const ctx = canvas?.getContext("2d");
    if (!ctx || !_THREE) return null;
    ctx.clearRect(0, 0, 768, 168);
    const backing = ctx.createLinearGradient(0, 24, 0, 144);
    backing.addColorStop(0, "rgba(14,8,2,0)");
    backing.addColorStop(0.5, "rgba(14,8,2,0.44)");
    backing.addColorStop(1, "rgba(14,8,2,0)");
    ctx.fillStyle = backing;
    ctx.fillRect(24, 24, 720, 120);
    ctx.font = "700 66px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(255,157,60,0.95)";
    ctx.shadowBlur = 18;
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(26,13,2,0.88)";
    ctx.strokeText(text, 384, 86, 712);
    ctx.fillStyle = "#ffe1a3";
    ctx.fillText(text, 384, 86, 712);
    const texture = new _THREE.CanvasTexture(canvas);
    const material = new _THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new _THREE.Sprite(material);
    sprite.scale.set(0.47, 0.103, 1);
    sprite.name = "armillaryNameTag";
    return sprite;
  }

  function _syncArmillaryNameTags() {
    if (!_scene || !_THREE || !_camera) return;
    if (!_objects.armillaryNameTags) {
      const group = new _THREE.Group();
      group.name = "armillaryNameTags";
      const tags = {};
      for (const [key, text] of [["yearGate", "YEAR GATE"], ["equinox", "MARCH EQUINOX"], ["passage", "EQUINOX PASSAGE"],
        // Seasons show (Aaron, Nov 20): the year's other three
        // turns carry their names on the face too, standing on
        // the solar-axis anchors the semantic layer already
        // reads (90° June Solstice, 180° September Equinox,
        // 270° December Solstice; March rides its own gate).
        ["juneSolstice", "JUNE SOLSTICE"], ["septemberEquinox", "SEPTEMBER EQUINOX"], ["decemberSolstice", "DECEMBER SOLSTICE"]]) {
        const sprite = _armillaryNameTag(text);
        if (sprite) { tags[key] = sprite; group.add(sprite); }
      }
      _scene.add(group);
      _objects.armillaryNameTags = tags;
      _objects.armillaryNameTagGroup = group;
    }
    const tags = _objects.armillaryNameTags;
    const mat = globalThis.LivingTimeSphereM;
    const camPos = _camera.position;
    const orbit = camPos ? camPos.length() : 0;
    const place = (sprite, pos) => {
      if (!sprite || !pos) { if (sprite) sprite.visible = false; return; }
      sprite.position.set(pos.x, (pos.y || 0) + 0.065, pos.z);
      // The anchor this tag stands on, recorded for the
      // keep-whole pass below: at the rim the tag may be drawn a
      // step inward so its word stays whole, but this point —
      // the marker's own place — never moves.
      sprite.userData.armillaryTagAnchor = { x: pos.x, y: (pos.y || 0) + 0.065, z: pos.z };
      // Near-side only: a marker farther than the orbit's heart
      // is on the far side of the instrument; its name rests.
      sprite.visible = !camPos || Math.hypot(pos.x - camPos.x, pos.z - camPos.z) < orbit + 0.25;
    };
    place(tags.yearGate, _objects.yearGate?.position);
    place(tags.equinox, _objects.equinoxGate?.position);
    // The season turns stand on the solar-axis anchors, and
    // rest when the season markers rest.
    const seasonsShown = _objects.seasonMarkers?.visible !== false && !!mat?.SIZES?.solarAxis;
    for (const [key, angle] of [["juneSolstice", 90], ["septemberEquinox", 180], ["decemberSolstice", 270]]) {
      if (!seasonsShown) { if (tags[key]) tags[key].visible = false; continue; }
      place(tags[key], _positionOnSolarAxis(angle, mat.SIZES.solarAxis));
    }
    let passagePos = null;
    const passageStart = Number(_model?.passageStartAngle ?? _model?.passage?.startAngle);
    const passageEnd = Number(_model?.passageEndAngle ?? _model?.passage?.endAngle);
    if (Number.isFinite(passageStart) && Number.isFinite(passageEnd) && mat?.SIZES?.passageArc) {
      const sweep = ((passageEnd - passageStart + 360) % 360);
      const mid = (passageStart + sweep * 0.5) % 360;
      const pp = angleToXZ(mid, mat.SIZES.passageArc);
      passagePos = { x: pp.x, y: 0.018, z: pp.z };
    }
    place(tags.passage, passagePos);
    if (_objects.armillaryNameTagGroup) {
      _objects.armillaryNameTagGroup.visible = !!_visibleLayers?.pattern;
    }
  }

  // The rim tags, kept whole (Nov 23, 2026 — Aaron opened the
  // renderer for the Sphere details fixes: "might as well give me
  // the Sphere details all together"). A name tag stands on its
  // rim marker; when the marker neared the stage's edge, half the
  // tag drew outside the frame and the word read sliced — the
  // sweep's "…QUINOX PASSA…". The anchors do not move: each frame
  // this pass projects every standing tag's anchor, and if the
  // tag's screen box would cross the stage's edge, the tag is
  // drawn the smallest step inward that keeps it whole, at its
  // anchor's own depth. When the marker comes back from the rim,
  // the tag stands on it again exactly. The stage's box is the
  // canvas itself, so a whole tag also stands clear of the
  // page's own furniture above and below the stage. Presentation
  // only — no geometry, lane, calendar, or label behaviour moves.
  function _armillaryTagClampCentre(value, halfExtent, margin) {
    const limit = Math.max(0, 1 - halfExtent - margin);
    return Math.min(limit, Math.max(-limit, value));
  }

  /*
   * Scratch vectors for the name-tag pass below (sphere lag
   * pass 2, Nov 26, 2026): the pass runs on every rendered
   * frame and used to allocate one or two Vector3 per tag per
   * frame. Each tag's projection is finished before the next
   * begins, so two shared scratches carry the whole pass —
   * the arithmetic is identical, only the storage is reused.
   */
  const _tagScratchProjected = { current: null };
  const _tagScratchDrawn = { current: null };

  /*
   * The script band's quiet (label discipline, Dec 3, 2026):
   * the rim band carries the Moon names and the shown day's
   * inscription in glowing script. At the wider stops that
   * script is the reading matter; at the day stop (inside the
   * Day World adapter's own approach boundary, 2.35) the day
   * numerals are, and the band's lettering behind them is
   * noise competing for the eye — half-words through the
   * number field, in Aaron's screenshots. Inside the boundary
   * the band dims to a quiet strength (opacity 0.32, the
   * inscription's glow rested); outside it stands full. The
   * band's geometry, texture, and inscription never change —
   * only its light.
   */
  const ARMILLARY_SCRIPT_QUIET_DIST = 2.35;
  let _armillaryScriptBandQuiet = null;
  function _applyArmillaryScriptBandQuiet() {
    const band = _objects.armillaryScriptBand;
    if (!band?.material || !_camera?.position) return;
    const quiet = _camera.position.length() < ARMILLARY_SCRIPT_QUIET_DIST;
    if (_armillaryScriptBandQuiet === quiet) return;
    _armillaryScriptBandQuiet = quiet;
    const m = band.material;
    if (quiet) {
      m.transparent = true;
      m.opacity = 0.32;
      m.emissiveIntensity = 0.08;
    } else {
      m.transparent = false;
      m.opacity = 1;
      m.emissiveIntensity = 0.42;
    }
    m.needsUpdate = true;
  }

  /*
   * The name tags' yield order (label discipline, Dec 3, 2026 —
   * Aaron, over his screenshots: the gate names stacked three
   * deep at one anchor, "confliction in the labeling"). The
   * year's hinges stand first — the Year Gate, then the
   * Equinox Passage, then the March Equinox — and the season
   * turns after. A tag whose screen box would overlap a
   * higher tag's box rests for that frame; it returns the
   * moment the turning Sphere separates them. No anchor moves,
   * and no tag is ever rested by anything but an overlap.
   */
  const ARMILLARY_TAG_YIELD_ORDER = Object.freeze([
    "yearGate", "passage", "equinox",
    "decemberSolstice", "juneSolstice", "septemberEquinox"
  ]);

  function _keepArmillaryNameTagsWhole() {
    const tags = _objects.armillaryNameTags;
    if (!tags || !_camera || !_THREE) return;
    if (_objects.armillaryNameTagGroup && !_objects.armillaryNameTagGroup.visible) return;
    const tanHalf = Math.tan((_camera.fov || 0) * Math.PI / 360);
    const aspect = _camera.aspect || 0;
    if (!(tanHalf > 0) || !(aspect > 0)) return;
    _camera.updateMatrixWorld?.();
    if (!_tagScratchProjected.current) _tagScratchProjected.current = new _THREE.Vector3();
    if (!_tagScratchDrawn.current) _tagScratchDrawn.current = new _THREE.Vector3();
    // A tag rested by the yield below is re-raised at the head
    // of every pass and judged again on this frame's geometry,
    // so the rest lasts exactly as long as the overlap does.
    for (const key of Object.keys(tags)) {
      const sprite = tags[key];
      if (sprite && sprite.userData.armillaryYieldRested) {
        sprite.userData.armillaryYieldRested = false;
        sprite.visible = true;
      }
    }
    const standing = [];
    for (const key of Object.keys(tags)) {
      const sprite = tags[key];
      const anchor = sprite?.userData?.armillaryTagAnchor;
      if (!sprite || !sprite.visible || !anchor) continue;
      const projected = _tagScratchProjected.current.set(anchor.x, anchor.y, anchor.z);
      const depth = projected.distanceTo(_camera.position);
      projected.project(_camera);
      if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y)
        || projected.z > 1 || projected.z < -1 || !(depth > 0)) {
        continue;
      }
      const viewHeight = 2 * depth * tanHalf;
      const viewWidth = viewHeight * aspect;
      const halfW = sprite.scale.x / viewWidth;
      const halfH = sprite.scale.y / viewHeight;
      const keptX = _armillaryTagClampCentre(projected.x, halfW, 0.012);
      const keptY = _armillaryTagClampCentre(projected.y, halfH, 0.012);
      if (keptX === projected.x && keptY === projected.y) {
        if (sprite.position.x !== anchor.x || sprite.position.y !== anchor.y || sprite.position.z !== anchor.z) {
          sprite.position.set(anchor.x, anchor.y, anchor.z);
        }
        standing.push({ key, sprite, cx: keptX, cy: keptY, hw: halfW, hh: halfH });
        continue;
      }
      const drawn = _tagScratchDrawn.current.set(keptX, keptY, projected.z).unproject(_camera);
      sprite.position.copy(drawn);
      standing.push({ key, sprite, cx: keptX, cy: keptY, hw: halfW, hh: halfH });
    }
    /*
     * The yield (label discipline, Dec 3, 2026): with every tag
     * kept whole, walk the standing boxes in the yield order;
     * a tag whose box overlaps a kept tag's box (a breath of
     * pad between them) rests for this frame. The Year Gate,
     * the Equinox Passage, and the March Equinox stand on
     * nearly one anchor, so at most stops one of them reads
     * and the others rest — never three half-words at once.
     */
    const keptBoxes = [];
    for (const key of ARMILLARY_TAG_YIELD_ORDER) {
      const entry = standing.find((s) => s.key === key);
      if (!entry) continue;
      const box = {
        x0: entry.cx - entry.hw - 0.01, x1: entry.cx + entry.hw + 0.01,
        y0: entry.cy - entry.hh - 0.01, y1: entry.cy + entry.hh + 0.01
      };
      const collides = keptBoxes.some((k) =>
        box.x0 < k.x1 && box.x1 > k.x0 && box.y0 < k.y1 && box.y1 > k.y0);
      if (collides) {
        entry.sprite.visible = false;
        entry.sprite.userData.armillaryYieldRested = true;
      } else {
        keptBoxes.push(box);
      }
    }
  }

  // Bring the dressing to the shown day: gear and globe angles
  // (tweened, unless motion is stilled), the script inscription
  // (redrawn only when the coordinate changes), the Moon glows,
  // and the held light's tint.
  function _syncArmillaryDressing(snap = false) {
    if (!_objects.armillaryGroup) return;
    const dayAngle = _armillaryDayAngle();
    const targets = [];
    for (const gear of _objects.armillaryGears || []) {
      const u = gear.userData.armillary;
      targets.push({ mesh: gear, prop: "y", to: u.dir * dayAngle * u.ratio + u.phase });
    }
    if (_objects.armillaryGlobe) {
      targets.push({ mesh: _objects.armillaryGlobe, prop: "y", to: -dayAngle });
    }
    const still = snap || _motionMode === "still" || _prefersReducedMotion();
    const anim = globalThis.LivingTimeSphereAnimation;
    if (still || !anim?.addEffect) {
      for (const t of targets) t.mesh.rotation[t.prop] = t.to;
      anim?.removeEffect?.("armillary-gearwork");
      _objects.armillaryAnim = null;
    } else {
      const from = new Map(targets.map((t) => [t.mesh, t.mesh.rotation[t.prop]]));
      const moving = targets.some((t) => Math.abs(t.to - from.get(t.mesh)) > 0.0005);
      if (moving) {
        const state = { t0: null, dur: 650, targets, from };
        _objects.armillaryAnim = state;
        anim.addEffect("armillary-gearwork", (dt, nowMs) => {
          if (state.t0 == null) state.t0 = nowMs;
          const k = Math.min(1, (nowMs - state.t0) / state.dur);
          const e = 1 - Math.pow(1 - k, 3);
          for (const t of state.targets) {
            t.mesh.rotation[t.prop] = state.from.get(t.mesh) + (t.to - state.from.get(t.mesh)) * e;
          }
          if (k >= 1) {
            anim.removeEffect("armillary-gearwork");
            if (_objects.armillaryAnim === state) _objects.armillaryAnim = null;
            return false;
          }
          return true;
        });
      }
    }
    // The script band re-inks itself only when the day changes.
    if (_objects.armillaryScript && _objects.armillaryScript.key !== _armillaryScriptStateKey()) {
      _drawArmillaryScriptBand();
    }
    // So does the hub plate, and the record gems follow the
    // keeper's plans for the shown year.
    if (_objects.armillaryHub && _objects.armillaryHub.key !== _armillaryScriptStateKey()) {
      _drawArmillaryHubPlate();
    }
    _syncArmillaryRecordMarkers();
    _syncArmillaryTrailMarkers();
    _syncArmillaryNameTags();
    // Moon glows: the shown Moon burns brighter; today's keeps a
    // softer halo when it is not the shown one.
    const selectedMoon = Number(_model?.selectedPatternPosition?.moon || 0);
    const todayMoon = Number(_model?.todayPatternPosition?.moon || 0);
    for (const entry of _objects.armillaryMedallions || []) {
      const isSelected = entry.moon === selectedMoon;
      const isToday = entry.moon === todayMoon;
      entry.glow.visible = isSelected || isToday;
      entry.glow.material.opacity = isSelected ? 0.95 : 0.5;
      const s = isSelected ? 1.14 : isToday ? 1.07 : 1;
      entry.holder.scale.set(s, s, s);
    }
    // Held light: the point light borrows the shown Moon's tint.
    if (_objects.pointLight && selectedMoon >= 1 && selectedMoon <= 13) {
      const warm = new _THREE.Color(0xffd080);
      const tint = new _THREE.Color(MOON_IDENTITY_COLORS[selectedMoon - 1] || 0xffd080);
      _objects.pointLight.color.copy(warm).lerp(tint, 0.35);
    }
  }

  // The hub plate's third line (Nov 23, 2026 — Aaron opened the
  // renderer for the Sphere details fixes). The line used to read
  // the faced day's archetype by its bare name — and Day 25's
  // archetype is named "Name", so the plate read "Deep Mirror —
  // Name": the one word on the instrument that looked like an
  // unfilled placeholder. The line now carries the day's own
  // archetype text — the telling the calendar keeps beside the
  // name ("Recover identity and purpose." for Day 25) — read from
  // the same frozen calendar data as everything else on the
  // face, for every one of the 364 days. The trade, named
  // plainly: the Moon's name leaves this line (it stands on the
  // faced Moon's medallion and throughout the sheet); the day's
  // own words take its place. The outside days never reach this
  // line — the plate's own outside branch stands below,
  // untouched.
  function _armillaryHubThirdLine(day) {
    return globalThis.PatternCalendarData?.dayArchetypes?.[(day - 1) % 28]?.[1] || "";
  }

  // The hub plate: a parchment disc at the fixed Pattern centre,
  // inscribed with the shown day's coordinate and telling. It is
  // the instrument's own readout — what is written on the Sphere
  // changes when the day changes, drawn from the same position
  // the script band reads. Text sits in the disc's front half,
  // clear of the globe's base.
  //
  // The centre-disc cure (Dec 29, 2026 — Aaron's protected
  // release, in his words: "Release it — cure the centre disc").
  // The inscription is drawn turned half a circle in
  // its own canvas. Every standing camera preset stands at
  // theta = π, on the −Z side of the instrument; the
  // inscription as first drawn read from the +Z side, so from
  // where a visitor actually stands it lay on the plate's far
  // half — upside down, and half hidden behind the globe (the
  // Dec 28 sweep's D-03). The plate's own art — the radial
  // parchment and its rings — is centred, and reads the same
  // turned or unturned; only the inscription moves. Turned
  // half a circle, it stands on the camera's half of the
  // plate, upright, at the same distances from the centre,
  // clear of the globe's base as before. Nothing else moved:
  // no geometry, no camera, no motion, no other label — the
  // plate's mesh, place, and words are the same; only the
  // inscription's turn in its own canvas.
  function _drawArmillaryHubPlate() {
    const store = _objects.armillaryHub;
    if (!store?.ctx || !store.canvas) return;
    const { ctx, canvas } = store;
    const S = canvas.width;
    const cx = S / 2;
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.translate(cx, cx);
    ctx.rotate(Math.PI);
    ctx.translate(-cx, -cx);
    const grad = ctx.createRadialGradient(cx, cx, S * 0.05, cx, cx, S * 0.5);
    grad.addColorStop(0, "#e8cb8d");
    grad.addColorStop(0.8, "#d9b77c");
    grad.addColorStop(1, "#b98d4e");
    ctx.beginPath(); ctx.arc(cx, cx, S * 0.495, 0, Math.PI * 2);
    ctx.fillStyle = grad; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cx, S * 0.475, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(122,84,32,0.85)"; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cx, S * 0.40, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(122,84,32,0.4)"; ctx.lineWidth = 2; ctx.stroke();
    const pos = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    const moon = Number(pos?.moon || 0);
    const day = Number(pos?.day || 0);
    const doy = Number(pos?.dayOfPatternYear || 0);
    const moonName = moon >= 1 && moon <= 13 ? (MOON_IDENTITIES[moon - 1]?.name || "") : "";
    ctx.fillStyle = "#38220c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (moon >= 1 && day >= 1 && doy >= 1 && doy <= 364) {
      ctx.font = "700 40px Georgia, 'Times New Roman', serif";
      ctx.fillText(`MOON ${moon} · DAY ${day}`, cx, S * 0.60);
      ctx.font = "700 31px Georgia, 'Times New Roman', serif";
      ctx.fillText(`PATTERN DAY ${doy} OF 364`, cx, S * 0.71);
      ctx.font = "italic 27px Georgia, 'Times New Roman', serif";
      ctx.fillStyle = "#54340f";
      ctx.fillText(_armillaryHubThirdLine(day) || moonName, cx, S * 0.815, S * 0.76);
      // Today's kept plans, counted on the hub (Aaron, Nov 20,
      // 2026: "today's plans count on the hub") — real only: the
      // page layer publishes the count from the keeper's own
      // planner record, and the line appears only while the
      // plate is showing today itself and the count is real.
      const todayDoy = Number(_model?.todayPatternPosition?.dayOfPatternYear || 0);
      const hubPlans = globalThis.__sofHubPlans;
      const planCount = Number(hubPlans?.count || 0);
      if (todayDoy === doy && planCount > 0) {
        ctx.font = "600 23px Georgia, 'Times New Roman', serif";
        ctx.fillStyle = "#54340f";
        ctx.fillText(`TODAY · ${planCount} PLAN${planCount === 1 ? "" : "S"} KEPT`, cx, S * 0.90, S * 0.52);
      }
    } else if (moon >= 1) {
      ctx.font = "700 36px Georgia, 'Times New Roman', serif";
      ctx.fillText(moonName.toUpperCase(), cx, S * 0.64);
      ctx.font = "italic 27px Georgia, 'Times New Roman', serif";
      ctx.fillStyle = "#54340f";
      ctx.fillText("outside the count", cx, S * 0.76);
    }
    ctx.restore();
    store.key = _armillaryScriptStateKey();
    if (store.texture) store.texture.needsUpdate = true;
  }

  // Kept-record markers: one small teal gem on the Pattern rail
  // for each day of the shown year that carries a plan in the
  // keeper's own record. The page layer supplies the days (from
  // the planner, the record's own source); the renderer only
  // places them. No calendar math — and, since Dec 6, 2026,
  // tappable: every mark on the Sphere explains itself at a
  // touch (the take-charge pass; see _handleClick).
  function _setRecordMarkers(patternDays) {
    const days = [...new Set((patternDays || []).map(Number).filter((d) => d >= 1 && d <= 364))].sort((a, b) => a - b);
    _objects.armillaryRecordDays = days;
    _syncArmillaryRecordMarkers();
  }

  function _syncArmillaryRecordMarkers() {
    const days = _objects.armillaryRecordDays || [];
    const key = days.join(",");
    if (_objects.armillaryRecordKey === key) return;
    if (!_scene || !_THREE) return; // the key is recorded only once the gems can actually be built
    _objects.armillaryRecordKey = key;
    const old = _objects.armillaryRecordGroup;
    if (old?.parent) old.parent.remove(old);
    _objects.armillaryRecordGroup = null;
    if (days.length === 0) return;
    const THREE = _THREE;
    const mat = globalThis.LivingTimeSphereM;
    const group = new THREE.Group();
    group.name = "armillaryRecordMarkers";
    const geo = new THREE.OctahedronGeometry(0.0115);
    const material = new THREE.MeshStandardMaterial({
      color: 0x1f6f66,
      emissive: 0x53e0cd,
      emissiveIntensity: 0.85,
      roughness: 0.3,
      metalness: 0.1,
    });
    for (const d of days) {
      const angle = ((d - 0.5) / 364) * 360;
      const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
      const gem = new THREE.Mesh(geo, material);
      gem.name = "recordGemMarker";
      gem.userData = { type: "record-gem", dayOfPatternYear: d };
      gem.position.set(x, 0.02, z);
      group.add(gem);
    }
    group.visible = !!_visibleLayers?.pattern;
    _scene.add(group);
    _objects.armillaryRecordGroup = group;
  }

  // The keeper's trail on the face (Aaron, Nov 20, 2026: the
  // year reads as a journey): one small warm light on the rail
  // for each day of the shown year the keeper has actually
  // stood on — a plan kept, a practice done, a game stamped —
  // supplied by the page layer from the keeper's own record.
  // Gold, where the planned gems are teal: what is DONE lights
  // the year; what is planned gems it. No calendar math, no
  // score — and tappable since Dec 6, 2026, like the gems: a
  // touch on the light explains it (see _handleClick).
  function _setTrailMarkers(patternDays) {
    const days = [...new Set((patternDays || []).map(Number).filter((d) => d >= 1 && d <= 364))].sort((a, b) => a - b);
    _objects.armillaryTrailDays = days;
    _syncArmillaryTrailMarkers();
  }

  function _syncArmillaryTrailMarkers() {
    const days = _objects.armillaryTrailDays || [];
    const key = days.join(",");
    if (_objects.armillaryTrailKey === key) return;
    if (!_scene || !_THREE) return;
    _objects.armillaryTrailKey = key;
    const old = _objects.armillaryTrailGroup;
    if (old?.parent) old.parent.remove(old);
    _objects.armillaryTrailGroup = null;
    if (days.length === 0) return;
    const THREE = _THREE;
    const mat = globalThis.LivingTimeSphereM;
    const group = new THREE.Group();
    group.name = "armillaryTrailMarkers";
    const geo = new THREE.SphereGeometry(0.0085, 10, 8);
    const material = new THREE.MeshStandardMaterial({
      color: 0x8a5a17,
      emissive: 0xffb84d,
      emissiveIntensity: 1.1,
      roughness: 0.35,
      metalness: 0.1,
    });
    for (const d of days) {
      const angle = ((d - 0.5) / 364) * 360;
      const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
      const light = new THREE.Mesh(geo, material);
      light.name = "trailLightMarker";
      light.userData = { type: "trail-light", dayOfPatternYear: d };
      light.position.set(x, 0.012, z);
      group.add(light);
    }
    group.visible = !!_visibleLayers?.pattern;
    _scene.add(group);
    _objects.armillaryTrailGroup = group;
  }

  function _buildMoonAnchors(viewMode = _viewMode) {
    const mat = globalThis.LivingTimeSphereM;
    // B7.51: Pattern-Moon bodies/names live on their own inner identity lane.
    // The day/calendar rail remains at patternRing, so Today/Selected markers
    // cannot geometrically intersect the Moon bodies.
    const r = mat.SIZES.patternRing * MOON_IDENTITY_LANE_FACTOR;
    _moonAnchors.length = 0;
    _activeSemanticBand = null;
    _previousSemanticBand = null;
    _lastSemanticTransitionThreshold = null;
    for (let i = 0; i < 13; i++) {
      const angle = _moonSectorCenterAngle(i);
      const { x, z } = angleToXZ(angle, r);
      _moonAnchors.push({
        moon:  i + 1,
        name: MOON_IDENTITIES[i]?.name || `Moon ${i + 1}`,
        angle,
        radius: r,
        worldX: x,
        worldY: mat.SIZES.ringTube * 1.5,
        worldZ: z,
      });
    }
    _syncMoonIdentityMarkers();
  }

  function _setupMoonLabelEls(container) {
    _moonLabelContainer = container.parentElement?.querySelector("#sphere-moon-labels") ||
                          document.getElementById("sphere-moon-labels");
    if (!_moonLabelContainer) return;
    // Remove old fixed-position inline styles
    const spans = _moonLabelContainer.querySelectorAll(".sphere-moon-label");
    spans.forEach(s => {
      s.style.cssText = "";   // clear the fixed inline styles
      s.style.display = "none";
      s.classList.remove("is-selected", "is-front", "is-quiet");
    });
    _moonLabelConnectorEl = _moonLabelContainer.querySelector(".sphere-moon-label-connector");
    if (!_moonLabelConnectorEl) {
      _moonLabelConnectorEl = document.createElement("div");
      _moonLabelConnectorEl.className = "sphere-moon-label-connector";
      _moonLabelConnectorEl.style.display = "none";
      _moonLabelContainer.appendChild(_moonLabelConnectorEl);
    }
    // Build an array indexed by moon (0 = Moon1)
    _moonLabelEls = Array.from({ length: 13 }, (_, i) => {
      const moon = i + 1;
      let el = _moonLabelContainer.querySelector(`[data-moon="${moon}"]`);
      if (!el) {
        el = document.createElement("span");
        el.className = "sphere-moon-label";
        el.dataset.moon = String(moon);
        el.textContent = `Moon ${moon}`;
        _moonLabelContainer.appendChild(el);
      }
      el.style.cssText = "";
      el.style.display = "none";
      el.style.position = "absolute";
      el.classList.remove("is-selected", "is-front", "is-quiet");
      return el;
    });
    if (globalThis.LivingTimeSphereLabelManager?.createManager) {
      _moonLabelManager = globalThis.LivingTimeSphereLabelManager.createManager();
      _moonLabelManager.init({
        stageEl: container,
        labelContainer: _moonLabelContainer,
        labelEls: _moonLabelEls,
        connectorEl: _moonLabelConnectorEl
      });
      _moonLabelManager.markDirty?.();
    }
  }

  /*
   * Protected-rects cache (sphere performance pass, Nov 25,
   * 2026). _updateMoonLabels asked for the instrument chrome's
   * rects on every label pass — two getBoundingClientRect reads
   * at the 96 ms gesture cadence and on every still-camera tick,
   * for chrome whose geometry changes only when the shell's
   * layout changes. The rects are now re-read only when a
   * ResizeObserver on the shell or the chrome reports a size
   * change, when the window resizes, or when the page scrolls
   * (these are viewport coordinates; the label manager's own
   * geometry cache invalidates on the same scroll, so a pass
   * after a scroll re-reads every rect in one coordinate
   * world). Element identity is re-validated on every call, so
   * a remount re-reads. The values served are the values the
   * live reads returned; only the reading is saved.
   */
  let _protectedRectsCache = null;
  let _protectedRectsObserver = null;
  let _protectedRectsWatched = null;
  function _invalidateProtectedRects() {
    if (_protectedRectsCache) _protectedRectsCache.stale = true;
  }
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("resize", _invalidateProtectedRects, { passive: true });
    window.addEventListener("scroll", _invalidateProtectedRects, { capture: true, passive: true });
  }
  function _moonLabelProtectedRects() {
    const shell = _container?.closest?.(".sphere-instrument-shell") || null;
    if (!shell) return [];
    const protectedEls = [
      shell.querySelector(".sphere-instrument-topline"),
      shell.querySelector(".sphere-instrument-footer")
    ].filter(Boolean);
    const cache = _protectedRectsCache;
    if (
      cache
      && !cache.stale
      && cache.shell === shell
      && cache.els.length === protectedEls.length
      && cache.els.every((el, i) => el === protectedEls[i])
    ) {
      return cache.rects;
    }
    const rects = [];
    for (const el of protectedEls) {
      const rect = el.getBoundingClientRect?.();
      if (rect && Number.isFinite(rect.width) && Number.isFinite(rect.height) && rect.width > 0 && rect.height > 0) {
        rects.push(rect);
      }
    }
    _protectedRectsCache = { shell, els: protectedEls, rects, stale: false };
    if (typeof ResizeObserver !== "undefined") {
      try {
        // Accumulate-only observation, load-bearing: an
        // observer's initial callback for a freshly observed
        // element would mark each rebuilt cache stale and the
        // cache would never survive a pass (the label
        // manager's geometry cache carries the full note).
        if (!_protectedRectsObserver) _protectedRectsObserver = new ResizeObserver(_invalidateProtectedRects);
        if (!_protectedRectsWatched) _protectedRectsWatched = new Set();
        for (const el of [shell, ...protectedEls]) {
          if (el && !_protectedRectsWatched.has(el)) {
            _protectedRectsWatched.add(el);
            _protectedRectsObserver.observe(el);
          }
        }
      } catch { /* no observer: identity + resize + scroll still guard the cache */ }
    }
    return rects;
  }

  function _adjacentMoons(moon) {
    if (!moon) return [];
    return [moon - 1 < 1 ? 13 : moon - 1, moon + 1 > 13 ? 1 : moon + 1];
  }

  function _moonLabelSet(viewMode, labelMode, selectedMoon, todayMoon, equinoxMoon) {
    if (labelMode === "hidden") return new Set();

    if (labelMode === "selected") {
      return new Set(
        selectedMoon
          ? [selectedMoon]
          : []
      );
    }

    /*
     * B7.55 — the Moon body itself no longer carries a separate 1..13 point
     * atlas. In the full Observatory every physically visible Moon therefore
     * keeps its plain "Moon N" identity label available at all times.
     */
    return new Set(
      Array.from(
        { length: 13 },
        (_, i) => i + 1
      )
    );
  }

  function _moonLabelPriority(moon, { selectedMoon, todayMoon, equinoxMoon, viewMode }) {
    let priority = 10;
    if (moon === selectedMoon) priority = 100;
    else if (moon === todayMoon) priority = 90;
    else if (moon === equinoxMoon) priority = 80;
    else if (moon === 1) priority = 70;
    else if (moon === 13 && viewMode === "today") priority = 65;
    else if (_adjacentMoons(selectedMoon).includes(moon)) priority = 60;
    return priority;
  }

  function _hideMoonLabel(el) {
    if (!el) return;
    el.style.display = "none";
    el.classList.remove("is-selected", "is-front", "is-quiet");
  }

  function _hideMoonConnector() {
    if (!_moonLabelConnectorEl) return;
    _moonLabelConnectorEl.style.display = "none";
    _moonLabelConnectorEl.style.opacity = "0";
  }

  function _semanticTargetFromObject(id, label, object, options = {}) {
    if (!object?.position || object.visible === false) return null;
    return {
      id, label,
      detail: options.detail || "",
      kind: options.kind || "object",
      worldX: Number(object.position.x),
      worldY: Number(object.position.y),
      worldZ: Number(object.position.z),
      priority: options.priority ?? 40,
      showDistance: options.showDistance ?? 2.2,
      resetDistance: options.resetDistance ?? ((options.showDistance ?? 2.2) + 0.42),
      pinned: !!options.pinned,
      selected: !!options.selected,
      moon: options.moon || null,
      // Preserve optional placement hints used by the semantic overlay.
      haloOffset: Number.isFinite(Number(options.haloOffset)) ? Number(options.haloOffset) : null,
      haloLane: options.haloLane || null
    };
  }

  /*
   * Semantic-target build memo (Nov 24, 2026 — protected
   * performance fix 1b). _updateMoonLabels re-ran this build on
   * every label pass — at the 96 ms gesture cadence during drags
   * (~259 ms of the Nov 24 drag profile, plus the calendar
   * geometry it re-asked for, now cached in the geometry module).
   * The renderer's own targets are a pure function of the inputs
   * fingerprinted in _semanticTargetsKey plus the model object
   * (replaced wholesale on every model update, never mutated in
   * place), so a build whose fingerprint and model are unchanged
   * is returned as-is. The label manager already treats targets
   * as stable objects (its B7.38 normalizer caches by identity).
   * Extension targets are NOT memoized: they are appended fresh
   * on every call, exactly as before, and the record extension's
   * planner summaries — which the day targets embed — invalidate
   * the memo through the records-changed event the extension
   * itself listens to.
   */
  let _semanticTargetsMemo = null;
  let _semanticTargetsMemoWired = false;

  function _semanticTargetsKey(options) {
    const r4 = value => Math.round(Number(value || 0) * 10000) / 10000;
    const calendarDisclosure = options?.calendarDisclosure || null;
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    const today = _model?.todayPatternPosition || null;
    const markerPrint = obj => (obj
      ? `${obj.visible === false ? 0 : 1}:${r4(obj.position?.x)},${r4(obj.position?.y)},${r4(obj.position?.z)}`
      : "-");
    const planetPrint = (_objects.planetMarkers || []).map(marker => {
      const data = marker?.userData || {};
      return `${marker?.visible === false ? 0 : 1}:${data.planetId || ""}:${data.glyph || ""}:${data.name || ""}:${r4(data.longitude)}:${r4(marker?.position?.x)},${r4(marker?.position?.y)},${r4(marker?.position?.z)}`;
    }).join(";");
    const anchorsPrint = _moonAnchors.map(a => `${a.moon}:${r4(a.worldX)},${r4(a.worldY)},${r4(a.worldZ)}`).join(";");
    return [
      (calendarDisclosure?.moons || []).join(","),
      String(_dayLabelMode || "key"),
      _cameraOverhead() ? 1 : 0,
      selected ? `${selected.moon || 0}.${selected.day || 0}.${selected.dayOfPatternYear || 0}` : "-",
      today ? `${today.moon || 0}.${today.day || 0}.${today.dayOfPatternYear || 0}` : "-",
      Number(_model?.passageStartAngle ?? _model?.passage?.startAngle),
      Number(_model?.passageEndAngle ?? _model?.passage?.endAngle),
      Number(_selectedYear || _model?.sourceRecord?.year || _model?.year || 0),
      Number(_selectedYear || _model?.sourceRecord?.year || new Date().getUTCFullYear()),
      markerPrint(_objects.todayMarker),
      // Day-plus (Dec 3, 2026): the selected day's card target is
      // built from the selected marker, so the marker's position
      // and visibility are inputs to the target list and belong
      // in its fingerprint — without this line a build that ran
      // before the marker refresh (marker still hidden from the
      // today coincidence) would be memoized forever.
      markerPrint(_objects.selectedDayMarker),
      markerPrint(_objects.yearGate),
      markerPrint(_objects.equinoxGate),
      _objects.seasonMarkers?.visible !== false ? 1 : 0,
      planetPrint,
      anchorsPrint,
    ].join("|");
  }

  function _buildSemanticTargets(options = {}) {
    if (!_semanticTargetsMemoWired) {
      _semanticTargetsMemoWired = true;
      try {
        globalThis.addEventListener?.("sof:life-atlas-records-changed", () => {
          _semanticTargetsMemo = null;
        });
      } catch { /* no event surface: the fingerprint still covers model/selection state */ }
    }
    const key = _semanticTargetsKey(options);
    const memo = _semanticTargetsMemo;
    let own;
    if (memo && memo.model === _model && memo.key === key) {
      own = memo.targets;
    } else {
      own = _buildOwnSemanticTargets(options);
      _semanticTargetsMemo = { model: _model, key, targets: own };
    }
    const calendarDisclosure = options?.calendarDisclosure || null;
    const interactionLite = !!options?.interactionLite;
    const extensionTargets = globalThis.LivingTimeSphereExtensionHost?.semanticTargetsAll?.(
      _extensionContext({
        lifecycle: "semantic-labels",
        calendarDisclosure,
        interactionLite
      })
    ) || [];
    const seen = new Set();
    // B7.9 — never truncate the canonical 364-day rail here. The label
    // manager owns the semantic-card budget and calendar LOD separately.
    // A renderer-level slice cut the rail off around Moon 3/4 on phones,
    // making the surviving 1/7/14/21/28 numerals look randomly clustered.
    return [...own, ...extensionTargets].filter(target => {
      const id = String(target?.id || "");
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  function _buildOwnSemanticTargets(options = {}) {
    const targets = [];
    const calendarDisclosure = options?.calendarDisclosure || null;
    const dayAperture = String(_dayLabelMode || "key") !== "all"
      && Array.isArray(calendarDisclosure?.moons)
      && calendarDisclosure.moons.length
      ? new Set(calendarDisclosure.moons.map(Number))
      : null;
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    const today = _model?.todayPatternPosition || null;
    const selectedMoon = Number(selected?.moon || 0);
    // B7.60.3 — overhead, the day-target aperture also carries the
    // selected Moon's circular neighborhood. The label gate keys the
    // Top View skeleton to the selected Moon (B7.60.3), and a target
    // that is never built can never be gated in: at the Top View
    // azimuth the camera disclosure window faces an unrelated Moon,
    // so without this the selected Moon's anchors do not exist as
    // candidates. Tilted composition is unchanged (overhead only).
    if (dayAperture && selectedMoon && _cameraOverhead()) {
      for (const m of [selectedMoon - 1, selectedMoon, selectedMoon + 1]) {
        dayAperture.add(((m - 1 + 13) % 13) + 1);
      }
    }
    for (const anchor of _moonAnchors) {
      targets.push({
        id: `moon-${anchor.moon}`,
        label: `Moon ${anchor.moon}`,
        detail: anchor.moon === selectedMoon && selected?.day ? `Selected · Day ${selected.day}/28` : "13-Moon pattern sector",
        kind: "moon",
        moon: anchor.moon,
        worldX: anchor.worldX, worldY: anchor.worldY, worldZ: anchor.worldZ,
        priority: anchor.moon === selectedMoon ? 88 : 46,
        showDistance: 1.8, resetDistance: 2.18,
        selected: anchor.moon === selectedMoon
      });
    }
    const todayDetail = today ? `Moon ${today.moon} · Day ${today.day} · ${today.dayOfPatternYear}/364` : "Current Pattern position";
    const selectedDetail = selected ? `Moon ${selected.moon} · Day ${selected.day} · ${selected.dayOfPatternYear}/364` : "Selected Pattern position";
    const selectedMatchesToday = !!(selected && today
      && Number(selected.dayOfPatternYear) === Number(today.dayOfPatternYear)
      && Number(selected.moon) === Number(today.moon)
      && Number(selected.day) === Number(today.day));
    // B7.29 — keep the sphere readable. Selection/year/lunar/solar state is
    // already available in the fixed instrument UI and should not become a
    // swarm of floating cards. Only landmarks whose position itself matters
    // remain semantic labels here.
    // Corrective (Aaron, Nov 20, 2026, from his phone): the
    // Legend box is gone from the page, so the markers carry
    // their own names at their places on the face — the four
    // landmarks' name tags now show at the resting view's
    // distance, not only up close. Their details still wait
    // for a nearer look (detailDistance stays a fraction of
    // showDistance), and their priorities keep them first in
    // the placement arbitration.
    const simple = [
      _semanticTargetFromObject("live-today", "Today", _objects.todayMarker, { kind: "pattern-day", priority: 97, showDistance: 5.4, resetDistance: 5.85, detail: todayDetail, selected: selectedMatchesToday }),
      // Day-plus (Aaron, Dec 3, 2026: "After you click on a day I
      // notice that there's no real button to add for scheduling
      // anymore. So there's gotta be a little plus in the schedule
      // on the label that pops up"). The selected day's own card
      // stands again — the one card the B7.58 "+ Schedule" button
      // was built for, restored as ONE card, not a swarm (B7.29's
      // caution stands for everything else). The helper returns
      // null while the selected marker is hidden, and the marker
      // is hidden exactly when the selected day IS today (the
      // pair never stacks, B7.60), so no duplicate card stands:
      // on today, the live-today card above carries the button
      // through its selected flag. The card's position and
      // visibility are pure functions of the selected and today
      // positions, both fingerprinted in _semanticTargetsKey.
      _semanticTargetFromObject("selected-day", "Selected Day", _objects.selectedDayMarker, { kind: "selected-day", priority: 99, showDistance: 5.4, resetDistance: 5.85, detail: selectedDetail, pinned: true, selected: true, moon: selectedMoon || null }),
      // Job lines added Dec 2, 2026 (clarity paper §6, Aaron's
      // direction: every form labelled with its symbolic job) —
      // the detail now says what the form is FOR before it says
      // what it is made of.
      _semanticTargetFromObject("year-gate", "Year Gate", _objects.yearGate, { kind: "gate", priority: 86, showDistance: 5.4, resetDistance: 5.85, detail: "where the year opens · Moon 1 · Day 1 · fixed Pattern seam" }),
      _semanticTargetFromObject("march-equinox", "March Equinox", _objects.equinoxGate, { kind: "astronomy", priority: 87, showDistance: 5.4, resetDistance: 5.85, detail: "where the season turns · an astronomical alignment marker" })
    ].filter(Boolean);
    targets.push(...simple);

    // Planet labels are proximity-only. The markers stay in the geometry; text
    // appears only when that part of the ecliptic rail is actually approached.
    for (const marker of (_objects.planetMarkers || [])) {
      const data = marker?.userData || {};
      if (!marker?.visible || !data.planetId) continue;
      targets.push(_semanticTargetFromObject(
        `planet-${data.planetId}`,
        `${data.glyph || ""} ${data.name || data.planetId}`.trim(),
        marker,
        {
          kind: "planet",
          priority: 72,
          showDistance: 1.82,
          resetDistance: 2.16,
          detail: `${Number(data.longitude || 0).toFixed(1)}° ecliptic longitude · approximate`
        }
      ));
    }

    // Passage midpoint is derived from the canonical passage angles already in
    // the model; no independent astronomy is calculated here.
    const passageStart = Number(_model?.passageStartAngle ?? _model?.passage?.startAngle);
    const passageEnd = Number(_model?.passageEndAngle ?? _model?.passage?.endAngle);
    if (Number.isFinite(passageStart) && Number.isFinite(passageEnd)) {
      const sweep = ((passageEnd - passageStart + 360) % 360);
      const mid = (passageStart + sweep * 0.5) % 360;
      const pp = angleToXZ(mid, globalThis.LivingTimeSphereM.SIZES.passageArc);
      targets.push({
        id: "passage-midpoint", label: "Equinox Passage", detail: "Passage midpoint", kind: "passage",
        worldX: pp.x, worldY: 0.018, worldZ: pp.z, priority: 82, showDistance: 5.4, resetDistance: 5.85
      });
    }

    // B7.11 — canonical 13 × 28 calendar faces. Every Pattern day still owns
    // its exact annual angle on the physical ring/ticks. The numeral is placed
    // into its Moon's deterministic 4-week × 7-day reading grid so each Moon
    // is visibly and unambiguously Days 1..28 instead of a compressed string.
    {
      const selectedPatternDay = Number(selected?.dayOfPatternYear || 0);
      const todayPatternDay = Number(today?.dayOfPatternYear || 0);
      const ring = globalThis.LivingTimeSphereM.SIZES.patternRing;
      for (let dayOfYear = 1; dayOfYear <= 364; dayOfYear += 1) {
        const calendar = globalThis.LivingTimeSphereCalendarGeometry;
        const address = calendar?.dayAddress?.(dayOfYear);
        const moon = address?.moon || Math.floor((dayOfYear - 1) / 28) + 1;
        const moonDay = address?.moonDay || ((dayOfYear - 1) % 28) + 1;
        if (dayAperture && !dayAperture.has(Number(moon))
          && dayOfYear !== selectedPatternDay && dayOfYear !== todayPatternDay) continue;
        const canonicalAngle = address?.angle ?? globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfYear);
        // B7.19: chronology and readable calendar are separate coordinate
        // layers. canonicalAngle remains authoritative for astronomy/history;
        // the visible/selectable number uses the 13 × 4 × 7 Moon matrix.
        const calendarCell = calendar?.calendarCell?.(dayOfYear) || null;
        const displayCell = calendar?.calendarDisplayCell?.(dayOfYear, {
          dayNumberWeek1: CALENDAR_RAIL.dayNumberPresentationWeek1,
          dayNumberWeekStep: CALENDAR_RAIL.dayNumberPresentationWeekStep,
          scheduleInset: CALENDAR_RAIL.scheduleSymbolInset
        }) || null;
        const readingAngle = displayCell?.angle ?? calendarCell?.angle ?? canonicalAngle;
        const readingRadius = ring * (calendarCell?.radialFactor
          ?? (CALENDAR_RAIL.calendarMatrixWeek1 + (Math.floor((moonDay - 1) / 7)) * CALENDAR_RAIL.calendarMatrixWeekStep));

        // B7.59.2C — restore the older broad 4×7 number face without
        // changing calendarCell(), pointer selection, or the canonical angle.
        const presentationWeek =
          Math.max(
            1,
            Math.min(
              4,
              Number(
                calendarCell?.week
                ?? (Math.floor((moonDay - 1) / 7) + 1)
              )
            )
          );
        const dayPresentationRadius =
          ring
          * Number(
              displayCell?.dayNumberRadialFactor
              ?? (
                CALENDAR_RAIL.dayNumberPresentationWeek1
                + (presentationWeek - 1)
                  * CALENDAR_RAIL.dayNumberPresentationWeekStep
              )
            );
        const presentationPoint =
          angleToXZ(
            readingAngle,
            dayPresentationRadius
          );
        const isSelectedDay = dayOfYear === selectedPatternDay;
        const isTodayDay = dayOfYear === todayPatternDay;
        const weekStart = moonDay === 1 || ((moonDay - 1) % 7 === 0);
        const weekEnd = moonDay % 7 === 0;
        const gateDay = weekStart || weekEnd;
        const selectedPatternYear = Number(_selectedYear || _model?.sourceRecord?.year || _model?.year || new Date().getFullYear());
        const plannerSummary = globalThis.LifeAtlasRecordSphereExtension?.plannerDaySummary?.(selectedPatternYear, dayOfYear)
          || { count: 0, recordIds: [], categories: [] };
        targets.push({
          id: `pattern-day-number-${dayOfYear}`,
          label: String(moonDay),
          detail: `Moon ${moon} · Day ${moonDay} · Pattern ${dayOfYear}/364${plannerSummary.count ? ` · ${plannerSummary.primarySymbol || "●"} ${plannerSummary.count} scheduled` : ""}`,
          kind: "pattern-day-number",
          moon,
          moonDay,
          dayOfPatternYear: dayOfYear,
          canonicalAngle,
          readingAngle,
          calendarFace: true,
          calendarWeek: Math.floor((moonDay - 1) / 7) + 1,
          calendarColumn: ((moonDay - 1) % 7) + 1,
          worldX: presentationPoint.x,
          worldY: 0.010,
          worldZ: presentationPoint.z,
          priority: isSelectedDay ? 100 : isTodayDay ? 98 : gateDay ? 72 : 44,
          showDistance: 99,
          resetDistance: 99,
          detailDistance: 0,
          haloOffset: 0,
          haloLane: "day",
          railLocked: true,
          quietRail: true,
          interactive: true,
          // B7.48 — keep schedule metadata on the canonical day for inspection
          // and accessibility. The visible glyph is rendered once in the GPU atlas.
          dayScheduleCount: Number(plannerSummary.count) || 0,
          scheduleCount: Number(plannerSummary.count) || 0,
          symbol: plannerSummary.primarySymbol || null,
          recordId: plannerSummary.primaryRecordId || null,
          category: plannerSummary.categories?.[0] || null,
          workflow: plannerSummary.primaryWorkflow || null,
          scheduledRecordIds: plannerSummary.recordIds || [],
          gateDay,
          pinned: isSelectedDay,
          selected: isSelectedDay,
          // Visibility pass (Nov 22, 2026) — presentation identity
          // only, like the priority beside it (98 for today): the
          // label layer reads this to give today's plate its gold
          // ring. It moves no geometry and owns no calendar math.
          today: isTodayDay
        });
      }
    }

    // B7.13 — explicit Year Gate bridge. Intercalary days are named nodes,
    // not ordinary day 365/366 numerals. They live outside Moon/week counting
    // and never alter the 13 × 28 Pattern geometry.
    {
      const selectedYear = Number(_selectedYear || _model?.sourceRecord?.year || new Date().getUTCFullYear());
      const calendar = globalThis.LivingTimeSphereCalendarGeometry;
      const gate = calendar?.yearGate?.(selectedYear);
      const specialRadius = globalThis.LivingTimeSphereM.SIZES.patternRing * CALENDAR_RAIL.yearGateLane;
      const slots = gate?.intercalary || [{ id: "day-out-of-time", shortLabel: "OOT", label: "Day Out of Time", angle: 359.35, leap: false }];
      slots.forEach((slot) => {
        const point = angleToXZ(slot.angle, specialRadius);
        targets.push({
          id: `${slot.id}-rail`,
          label: slot.shortLabel || slot.label,
          detail: `${slot.label} · Year Gate · outside the 364-day week count`,
          kind: "intercalary-day-number",
          worldX: point.x, worldY: 0.008, worldZ: point.z,
          priority: slot.leap ? 97 : 98,
          showDistance: 99, resetDistance: 99, detailDistance: 0,
          haloOffset: 0, haloLane: "day", railLocked: true, quietRail: true,
          intercalary: true, leapIntercalary: !!slot.leap,
          pinned: false, selected: false
        });
      });
    }

    // Only the four gates in the selected Moon are promoted to proximity
    // labels. This preserves the full 52-gate geometry without creating 52 DOM
    // candidates on a phone.
    if (selectedMoon >= 1 && selectedMoon <= 13) {
      for (let week = 1; week <= 4; week += 1) {
        const dayOfYear = (selectedMoon - 1) * 28 + week * 7;
        const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfYear);
        const point = angleToXZ(angle, globalThis.LivingTimeSphereM.SIZES.patternRing * 1.04);
        targets.push({
          id: `week-gate-${selectedMoon}-${week}`, label: `Moon ${selectedMoon} · Week Gate ${week}`,
          detail: `the day the week turns · Pattern day ${dayOfYear}`, kind: "week-gate",
          worldX: point.x, worldY: 0.004, worldZ: point.z, priority: 58, showDistance: 1.72, resetDistance: 2.08
        });
      }
    }

    if (_objects.seasonMarkers?.visible !== false) {
      const seasonLabels = ["March Equinox anchor", "June Solstice anchor", "September Equinox anchor", "December Solstice anchor"];
      [0, 90, 180, 270].forEach((angle, index) => {
        const point = _positionOnSolarAxis(angle, globalThis.LivingTimeSphereM.SIZES.solarAxis);
        targets.push({
          id: `solar-anchor-${angle}`, label: seasonLabels[index], detail: "where the season turns · a seasonal reference anchor", kind: "solar-anchor",
          worldX: point.x, worldY: point.y, worldZ: point.z, priority: 52, showDistance: 1.85, resetDistance: 2.22
        });
      });
    }

    // B7.30 — historical year geometry may remain visible for comparison, but
    // year identity/navigation belongs to the fixed year navigator above the
    // sphere. Do not create floating year bubbles for any spiral year.
    // (Extension targets join in _buildSemanticTargets, after the memo.)
    return targets;
  }

  function _labelProjectionKey(viewMode) {
    const p = _camera?.position;
    const q = _camera?.quaternion;
    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || {};
    const round = value => Math.round(Number(value || 0) * 1000) / 1000;
    return [
      round(p?.x), round(p?.y), round(p?.z),
      round(q?.x), round(q?.y), round(q?.z), round(q?.w),
      selected?.moon || 0, selected?.day || 0,
      _moonLabelMode, _dayLabelMode, _effectiveDayLabelMode(), viewMode,
      _semanticZoomState?.band || _activeSemanticBand || "medium",
      JSON.stringify(_visibleLayers || {})
    ].join("|");
  }

  // B7.23 — project DOM labels on semantic/camera change, not on every subtle
  // WebGL animation frame. A 500ms safety refresh keeps extension-driven labels
  // current without making the mobile browser continuously lay out 364 labels.
  function _updateMoonLabels(viewMode, nowMs = 0, force = false) {
    if (!_moonLabelManager || !_camera || !_canvas || !_THREE) return;
    // B7.37 — do not freeze the calendar while rotating. That made the old Moon's
    // day numerals look "sticky" until pointer-up. During a gesture we perform a
    // lightweight, throttled projection pass so the camera-facing Moon follows the
    // user's finger; full card/collision work resumes after the gesture settles.
    const stamp = Number(nowMs || globalThis.performance?.now?.() || Date.now());
    const key = _labelProjectionKey(viewMode);
    // Label cadence (Nov 23, 2026 — Aaron, live on his phone: "the
    // wording on the page drifts behind the Sphere"). The layout pass
    // used to re-project at most every 500ms unless a finger gesture
    // was active, so during any other continuous motion — a glide to a
    // day, the idle drift, a cinematic zoom — the layout decisions
    // (which Moon is disclosed, plate sizes, pill places) refreshed
    // twice a second at best while the scene itself moved every frame,
    // and the wording visibly trailed the turning Sphere (lab
    // measurement on the unmodified tree: pass bursts 449–720ms apart
    // during a steady programmatic turn). The cadence is now keyed to
    // the camera: while the projection key is changing, passes run at
    // the gesture cadence (96ms) in the same lightweight form gestures
    // already use — day numbers only, no card composition, the form
    // B7.37 proved cheap enough for live tracking. When the camera is
    // still, the 500ms safety refresh stands as before, and a full
    // pass still lands within half a second of any stop. The
    // per-frame track loop in the label manager carries the plates
    // between passes, unchanged.
    const cameraMoving = key !== _lastLabelProjectionKey;
    const interactionLite = (_cameraGestureActive || cameraMoving) && !force;
    const minInterval = interactionLite ? 96 : 500;
    if (!force && stamp - _lastLabelProjectionAt < minInterval) return;
    if (!interactionLite && !force && key === _lastLabelProjectionKey && stamp - _lastLabelProjectionAt < 500) return;
    _lastLabelProjectionKey = key;
    _lastLabelProjectionAt = stamp;
    const calendarDisclosure = _cameraCalendarDisclosure();
    const semanticTargets = _buildSemanticTargets({ calendarDisclosure, interactionLite });
    _moonLabelManager.update({
      camera: _camera,
      three: _THREE,
      anchors: _moonAnchors,
      model: _model,
      labelMode: _moonLabelMode,
      selectedPatternPosition: _model?.selectedPatternPosition || _model?.todayPatternPosition || null,
      showAllMobileLabels: _moonLabelMode === "all",
      dayLabelMode: _effectiveDayLabelMode(),
      // The days-visibility law's Approach window radius rides
      // the same call, so the label gate widens by the law's own
      // number rather than a second reckoning of the distance.
      dayLabelWindow: _semanticZoomState?.dayLabelWindow ?? null,
      approachScale: _semanticZoomState?.approachScale ?? null,
      cameraOverhead: _cameraOverhead(),
      calendarDisclosure,
      selectedMarkerPosition: _objects.selectedDayMarker?.position
        ? { x: _objects.selectedDayMarker.position.x, y: _objects.selectedDayMarker.position.y, z: _objects.selectedDayMarker.position.z }
        : null,
      todayMarkerPosition: _objects.todayMarker?.position
        ? { x: _objects.todayMarker.position.x, y: _objects.todayMarker.position.y, z: _objects.todayMarker.position.z }
        : null,
      viewMode,
      stageEl: _container,
      visibleLayersKey: JSON.stringify(_visibleLayers || {}),
      protectedRects: _moonLabelProtectedRects(),
      semanticTargets: interactionLite
        ? semanticTargets.filter(target =>
            target?.kind === "pattern-day-number"
            || target?.kind === "intercalary-day-number"
          )
        : semanticTargets,
      interactionLite,
      semanticBand:
        _semanticZoomState?.band
        || _activeSemanticBand
        || "medium"
    });
  }

  // ── Scene construction ────────────────────────────────────────────

  function buildScene() {
    const THREE = _THREE;
    const mat   = globalThis.LivingTimeSphereM;
    _countLifecycle("sceneRootBuildCount");
    _scene = new THREE.Scene();
    // The room's held light behind the instrument (armillary
    // face); the flat house colour remains the fallback.
    _scene.background = _armillaryBackdropTexture() || new THREE.Color(mat.COLORS.bg);

    // ── Pattern Core (geometric, not planet-like) ─────────────────
    {
      // Use icosahedron for a geometric, non-spherical look
      const geo = new THREE.IcosahedronGeometry(mat.SIZES.coreRadius, 0);
      const m   = new THREE.MeshStandardMaterial({
        color:     0xd8e8ff,
        emissive:  mat.COLORS.centerGlow,
        emissiveIntensity: mat.EMISSIVE.center,
        roughness: 0.1,
        metalness: 0.6,
        transparent: true,
        opacity:   mat.OPACITY.center,
        wireframe: false,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "core";
      _scene.add(mesh);
      _objects.core = mesh;

      // Two thin accent rings at 90° to each other — NOT equatorial, so not Saturn-like
      const accentMat = new THREE.MeshBasicMaterial({
        color: 0x8ab4ff,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const r1 = mat.SIZES.coreRadius * 2.2;
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(r1, 0.003, 6, 32), accentMat.clone());
      ring1.rotation.x = Math.PI / 2;  // XZ plane
      ring1.name = "coreRing1";
      _scene.add(ring1);
      _objects.coreRing1 = ring1;

      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(r1, 0.003, 6, 32), accentMat.clone());
      ring2.rotation.z = Math.PI / 2;  // YZ plane (perpendicular to ring1)
      ring2.name = "coreRing2";
      _scene.add(ring2);
      _objects.coreRing2 = ring2;

      // Core glow
      const glowMesh = globalThis.LivingTimeSphereEffects.buildCoreGlow(THREE);
      _scene.add(glowMesh);
      _objects.coreGlow = glowMesh;
    }

    // ── Pattern ring (XZ plane, radius = SIZES.patternRing) ─────────
    {
      const r   = mat.SIZES.patternRing;
      const geo = new THREE.TorusGeometry(r, mat.SIZES.ringTube, 8, _isMobileWidth() ? 128 : 224);
      const m   = new THREE.MeshStandardMaterial({
        color:       mat.COLORS.patternRing,
        transparent: true,
        opacity:     mat.OPACITY.patternRing,
        roughness:   0.8,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.rotation.x = Math.PI / 2;  // lay flat in XZ plane
      mesh.name = "patternRing";
      _scene.add(mesh);
      _objects.patternRing = mesh;
    }

    // ── B7.7 definitive Moon sectors ─────────────────────────────────
    // The old dividers ran from the center to an inner radius, so dense orbital
    // geometry visually swallowed the 13-Moon structure. Boundaries now cross
    // the calendar rail itself, and a segmented outer sector rail makes every
    // Moon's 1..28 territory readable as a distinct arc.
    {
      const ring = mat.SIZES.patternRing;
      const innerR = ring * 0.80;
      const outerR = ring * 1.285;
      const calendarOuterR = Math.max(outerR, ring * 1.355);
      const pts = [];
      for (let i = 0; i < 13; i++) {
        const angle = (i / 13) * 360;
        const a = angleToXZ(angle, innerR);
        const b = angleToXZ(angle, calendarOuterR);
        pts.push(new _THREE.Vector3(a.x, 0.0032, a.z));
        pts.push(new _THREE.Vector3(b.x, 0.0032, b.z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m   = new THREE.LineBasicMaterial({
        color:       mat.COLORS.moonStroke,
        transparent: true,
        opacity:     Math.max(mat.OPACITY.moonStroke || 0.4, 0.86),
        depthWrite:  false,
      });
      const lines = new THREE.LineSegments(geo, m);
      lines.name = "moonDividers";
      lines.userData.type = "moon-sector-boundaries";
      _scene.add(lines);
      _objects.moonDividers = lines;

      const arcPts = [];
      const sectorRadius = ring * 1.105;
      const sectorSweep = 360 / 13;
      const gap = sectorSweep * 0.055;
      const subdivisions = 10;
      for (let moon = 0; moon < 13; moon += 1) {
        const start = moon * sectorSweep + gap;
        const end = (moon + 1) * sectorSweep - gap;
        for (let step = 0; step < subdivisions; step += 1) {
          const t0 = step / subdivisions;
          const t1 = (step + 1) / subdivisions;
          const p0 = angleToXZ(start + (end - start) * t0, sectorRadius);
          const p1 = angleToXZ(start + (end - start) * t1, sectorRadius);
          arcPts.push(new _THREE.Vector3(p0.x, 0.0028, p0.z));
          arcPts.push(new _THREE.Vector3(p1.x, 0.0028, p1.z));
        }
      }
      const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
      const arcMat = new THREE.LineBasicMaterial({
        color: mat.COLORS.moonStroke,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      });
      const sectorRails = new THREE.LineSegments(arcGeo, arcMat);
      sectorRails.name = "moonSectorRails";
      sectorRails.userData.type = "moon-sector-rails";
      _scene.add(sectorRails);
      _objects.moonSectorRails = sectorRails;

      // B7.10 — a second segmented rail sits directly beneath the number
      // labels. This visually brackets each Moon's 28-day territory without
      // moving any canonical day angle.
      const outerArcPts = [];
      const outerSectorRadius = ring * 1.255;
      for (let moon = 0; moon < 13; moon += 1) {
        const start = moon * sectorSweep + gap;
        const end = (moon + 1) * sectorSweep - gap;
        for (let step = 0; step < subdivisions; step += 1) {
          const t0 = step / subdivisions;
          const t1 = (step + 1) / subdivisions;
          const p0 = angleToXZ(start + (end - start) * t0, outerSectorRadius);
          const p1 = angleToXZ(start + (end - start) * t1, outerSectorRadius);
          outerArcPts.push(new _THREE.Vector3(p0.x, 0.003, p0.z));
          outerArcPts.push(new _THREE.Vector3(p1.x, 0.003, p1.z));
        }
      }
      const outerArcGeo = new THREE.BufferGeometry().setFromPoints(outerArcPts);
      const outerArcMat = new THREE.LineBasicMaterial({
        color: mat.COLORS.moonStroke,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const outerSectorRails = new THREE.LineSegments(outerArcGeo, outerArcMat);
      outerSectorRails.name = "moonOuterSectorRails";
      outerSectorRails.userData.type = "moon-calendar-sector-rails";
      _scene.add(outerSectorRails);
      _objects.moonOuterSectorRails = outerSectorRails;
    }

    // B7.50 — one cheap physical body for each calendar Moon, exactly under
    // its projected label anchor.
    _buildMoonIdentityMarkers();

    // ── B7.19 authoritative readable 13 × 4 × 7 Moon matrix ───────
    // Four week rails and seven weekday columns are the human calendar surface.
    // The canonical 364-day chronology remains underneath for astronomy and
    // historical comparisons; readable numbers/picking use these Moon cells.
    {
      const calendar = globalThis.LivingTimeSphereCalendarGeometry;
      const pts = [];
      const subdivisions = 12;
      for (let moon = 1; moon <= 13; moon += 1) {
        const meta = calendar?.moonAddress?.(moon);
        if (!meta) continue;
        const sectorSweep = 360 / 13;
        const margin = sectorSweep * 0.075;
        const startA = meta.sectorStart + margin;
        const endA = meta.sectorEnd - margin;
        for (let week = 1; week <= 4; week += 1) {
          const sample = calendar?.calendarMatrixCell?.((moon - 1) * 28 + (week - 1) * 7 + 1);
          const r = mat.SIZES.patternRing * Number(sample?.radialFactor || (CALENDAR_RAIL.calendarMatrixWeek1 + (week - 1) * CALENDAR_RAIL.calendarMatrixWeekStep));
          for (let i = 0; i < subdivisions; i += 1) {
            const a0 = startA + (i / subdivisions) * (endA - startA);
            const a1 = startA + ((i + 1) / subdivisions) * (endA - startA);
            const p0 = angleToXZ(a0, r);
            const p1 = angleToXZ(a1, r);
            pts.push(new THREE.Vector3(p0.x, 0.004, p0.z));
            pts.push(new THREE.Vector3(p1.x, 0.004, p1.z));
          }
        }
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.LineBasicMaterial({
        color: 0x92c7d0,
        transparent: true,
        opacity: _isMobileWidth() ? 0.50 : 0.46,
        depthWrite: false,
      });
      const lines = new THREE.LineSegments(geo, m);
      lines.name = "calendarWeekArcs";
      lines.userData.type = "calendar-polar-week-rails";
      _scene.add(lines);
      _objects.calendarWeekArcs = lines;
    }

    // Seven weekday columns per Moon, shared across all four week lanes.
    {
      const calendar = globalThis.LivingTimeSphereCalendarGeometry;
      const pts = [];
      for (let moon = 1; moon <= 13; moon += 1) {
        const meta = calendar?.moonAddress?.(moon);
        if (!meta) continue;
        const sectorSweep = 360 / 13;
        const margin = sectorSweep * 0.075;
        const usable = sectorSweep - margin * 2;
        const innerR = mat.SIZES.patternRing * (CALENDAR_RAIL.calendarMatrixWeek1 - 0.012);
        const outerR = mat.SIZES.patternRing * (CALENDAR_RAIL.calendarMatrixWeek1 + 3 * CALENDAR_RAIL.calendarMatrixWeekStep + 0.012);
        for (let column = 0; column <= 7; column += 1) {
          const angle = meta.sectorStart + margin + usable * (column / 7);
          const a = angleToXZ(angle, innerR);
          const b = angleToXZ(angle, outerR);
          pts.push(new THREE.Vector3(a.x, 0.003, a.z));
          pts.push(new THREE.Vector3(b.x, 0.003, b.z));
        }
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.LineBasicMaterial({
        color: 0x78aeb9,
        transparent: true,
        opacity: _isMobileWidth() ? 0.28 : 0.24,
        depthWrite: false,
      });
      const lines = new THREE.LineSegments(geo, m);
      lines.name = "weekDividers";
      lines.userData.type = "calendar-polar-weekday-columns";
      _scene.add(lines);
      _objects.weekDividers = lines;
    }

    // ── Day ticks (364 readable temporal divisions) ──────────────────
    {
      const pts = [];
      const ring = mat.SIZES.patternRing;
      for (let day = 1; day <= 364; day += 1) {
        const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(day);
        const moonDay = ((day - 1) % 28) + 1;
        const moonBoundary = moonDay === 1;
        const weekBoundary = moonBoundary || moonDay % 7 === 0;
        const innerR = ring * (moonBoundary ? 0.93 : weekBoundary ? 0.952 : 0.97);
        const outerR = ring * (moonBoundary ? CALENDAR_RAIL.moonTickEnd : weekBoundary ? CALENDAR_RAIL.weekTickEnd : CALENDAR_RAIL.dayTickEnd);
        const a = angleToXZ(angle, innerR);
        const b = angleToXZ(angle, outerR);
        pts.push(new THREE.Vector3(a.x, 0.0015, a.z));
        pts.push(new THREE.Vector3(b.x, 0.0015, b.z));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const material = new THREE.LineBasicMaterial({
        color: 0x78aebb,
        transparent: true,
        opacity: _isMobileWidth() ? 0.55 : 0.5,
        depthWrite: false
      });
      const ticks = new THREE.LineSegments(geo, material);
      ticks.name = "dayTicks";
      ticks.userData.type = "living-day-ticks";
      _scene.add(ticks);
      _objects.dayTicks = ticks;
    }

    // ── Day nodes on pattern ring (364 small points) ─────────────────
    {
      const r = mat.SIZES.patternRing;
      const positions = new Float32Array(364 * 3);
      _dayNodeMetadata = [];
      for (let d = 0; d < 364; d++) {
        const dayOfPatternYear = d + 1;
        const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfPatternYear);
        const { x, z } = angleToXZ(angle, r);
        positions[d * 3]     = x;
        positions[d * 3 + 1] = 0.001;  // slight Y offset so nodes sit on ring
        positions[d * 3 + 2] = z;
        const meta = globalThis.LivingTimeSphereModel.dayMetadataForDayOfYear(dayOfPatternYear);
        _dayNodeMetadata.push(meta);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      _dayNodeBasePositions = new Float32Array(positions);
      _dayNodeVisibleCount = 364;
      _dayNodeVisibleKey = "";
      const m = new THREE.PointsMaterial({
        color:       mat.COLORS.patternRing,
        size:        _isMobileWidth() ? 0.032 : 0.026,
        transparent: true,
        opacity:     0.9,
        sizeAttenuation: true,
      });
      const pts = new THREE.Points(geo, m);
      pts.name = "dayNodes";
      pts.userData.type = "living-day-cloud";
      _scene.add(pts);
      _objects.dayNodes = pts;
    }

    // ── Shabbat day markers (Moon days 2, 9, 16, 23) ─────────────────
    {
      const r = mat.SIZES.patternRing * 1.01;
      const pts = [];
      for (let moon = 0; moon < 13; moon++) {
        for (let day = 1; day <= 28; day += 1) {
          const dayOfYear = moon * 28 + day;
          const meta = globalThis.LivingTimeSphereModel.dayMetadataForDayOfYear(dayOfYear);
          if (!meta?.shabbatGate) continue;
          const angle = globalThis.LivingTimeSphereModel.dayAngleWithinMoon(moon, day - 1);
          const { x, z } = angleToXZ(angle, r);
          pts.push(new _THREE.Vector3(x, 0.003, z));
        }
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.PointsMaterial({
        color: 0x7de2d1,
        size: _isMobileWidth() ? 0.03 : 0.024,
        transparent: true,
        opacity: 0.82,
      });
      const markers = new THREE.Points(geo, m);
      markers.name = "shabbatNodes";
      _scene.add(markers);
      _objects.shabbatNodes = markers;
    }

    // ── Equinox Gate marker ─── TETRAHEDRON shape ──────────────────
    {
      const geo = new THREE.TetrahedronGeometry(mat.SIZES.markerDot * 1.4, 0);
      const m   = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.equinox,
        emissive: mat.COLORS.equinox,
        emissiveIntensity: mat.EMISSIVE.equinox,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "equinoxGate";
      mesh.userData = {
        type: "solar-gate",
        gate: "march-equinox",
      };
      _scene.add(mesh);
      _objects.equinoxGate = mesh;
    }

    // ── Year Gate marker (Moon 1 Day 1 at 0°) ── DIAMOND shape ─────
    {
      const geo = new THREE.OctahedronGeometry(mat.SIZES.markerDot * 1.5, 0);
      const m   = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.yearGate,
        emissive: mat.COLORS.yearGate,
        emissiveIntensity: mat.EMISSIVE.yearGate,
        roughness: 0.3,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "yearGate";
      mesh.userData = {
        type: "year-gate",
        gate: "year-gate",
      };
      const { x, z } = angleToXZ(0, mat.SIZES.patternRing);
      mesh.position.set(x, 0, z);
      _scene.add(mesh);
      _objects.yearGate = mesh;
    }

    // ── Today marker (gold, halo, center line) ──────────────────────
    {
      const geo = new THREE.SphereGeometry(mat.SIZES.todayRadius, 12, 12);
      const m   = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.today,
        emissive: mat.COLORS.todayGlow,
        emissiveIntensity: mat.EMISSIVE.today,
        roughness: 0.2,
        metalness: 0.4,
        transparent: true,
        opacity: mat.OPACITY.today,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "todayMarker";
      mesh.userData = { type: "living-day", role: "today" };
      mesh.visible = false;
      _scene.add(mesh);
      _objects.todayMarker = mesh;

      const haloGeo = new THREE.TorusGeometry(mat.SIZES.todayHalo, mat.SIZES.todayHaloTube, 8, 64);
      const haloMat = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.todayHalo,
        emissive: mat.COLORS.todayHalo,
        emissiveIntensity: mat.EMISSIVE.todayHalo,
        transparent: true,
        opacity: mat.OPACITY.todayHalo,
        roughness: 0.3,
      });
      const haloMesh = new THREE.Mesh(haloGeo, haloMat);
      haloMesh.rotation.x = Math.PI / 2;
      haloMesh.name = "todayHalo";
      haloMesh.visible = false;
      _scene.add(haloMesh);
      _objects.todayHalo = haloMesh;
    }

    // ── Selected-day marker (separate from today) ────────────────────
    {
      const geo = new THREE.SphereGeometry(mat.SIZES.todayRadius * 1.18, 14, 14);
      const m = new THREE.MeshStandardMaterial({
        color: 0xfff1c2,
        emissive: 0xffe6a3,
        emissiveIntensity: 1.1,
        roughness: 0.28,
        metalness: 0.35,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "selectedDayMarker";
      mesh.visible = false;
      mesh.userData = { type: "living-day", role: "selected" };
      _scene.add(mesh);
      _objects.selectedDayMarker = mesh;

      const haloGeo = new THREE.TorusGeometry(mat.SIZES.todayHalo * 1.06, mat.SIZES.todayHaloTube * 1.2, 10, 72);
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0xfff4c7,
        emissive: 0xffdc8a,
        emissiveIntensity: 0.9,
        transparent: true,
        opacity: 0.95,
        roughness: 0.3,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.name = "selectedDayHalo";
      halo.visible = false;
      _scene.add(halo);
      _objects.selectedDayHalo = halo;
    }

    // ── Today → center connection line ──────────────────────────────
    _objects.todayLine = null;
    _objects.todayLineGroup = new THREE.Group();
    _objects.todayLineGroup.name = "todayLineGroup";
    _scene.add(_objects.todayLineGroup);

    // ── Year progress arc (Sphere page rebuild, Nov 20, 2026) ────
    // Initialized as empty; rebuilt in updateScene()
    _objects.yearProgressGroup = new THREE.Group();
    _objects.yearProgressGroup.name = "yearProgressGroup";
    _scene.add(_objects.yearProgressGroup);

    // ── Passage arc (tube geometry, rebuilt on model change) ─────────
    // Initialized as empty; rebuilt in updateScene()
    _objects.passageArc   = null;
    _objects.passageGroup = new THREE.Group();
    _objects.passageGroup.name = "passageGroup";
    _scene.add(_objects.passageGroup);

    // ── Week Gate markers (4 per moon × 13 = 52) ─────────────────────
    {
      const r = mat.SIZES.patternRing;
      const pts = [];
      for (let m = 0; m < 13; m++) {
        for (let w = 1; w <= 4; w++) {
          const dayOfYear = m * 28 + w * 7;
          const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(dayOfYear);
          const { x, z } = angleToXZ(angle, r * 1.04);  // slightly outside ring
          pts.push(new _THREE.Vector3(x, 0, z));
        }
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m   = new THREE.PointsMaterial({
        color:       mat.COLORS.weekGate,
        size:        0.018,
        transparent: true,
        opacity:     0.5,
      });
      const wgPts = new THREE.Points(geo, m);
      wgPts.name = "weekGates";
      _scene.add(wgPts);
      _objects.weekGates = wgPts;
    }

    // ── B7.13 Year Gate bridge ───────────────────────────────────────
    {
      const calendar = globalThis.LivingTimeSphereCalendarGeometry;
      const selectedYear = Number(_selectedYear || _model?.sourceRecord?.year || new Date().getUTCFullYear());
      const gate = calendar?.yearGate?.(selectedYear);
      const innerR = mat.SIZES.patternRing * 1.255;
      const outerR = mat.SIZES.patternRing * CALENDAR_RAIL.yearGateLane;
      const pts = [];
      (gate?.intercalary || [{ angle: 359.35 }]).forEach((slot) => {
        const a = angleToXZ(slot.angle, innerR);
        const b = angleToXZ(slot.angle, outerR);
        pts.push(new THREE.Vector3(a.x, 0.012, a.z));
        pts.push(new THREE.Vector3(b.x, 0.012, b.z));
      });
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const matGate = new THREE.LineBasicMaterial({ color: 0xf0c45a, transparent: true, opacity: 0.88, depthWrite: false });
      const bridge = new THREE.LineSegments(geo, matGate);
      bridge.name = "yearGateIntercalaryBridge";
      bridge.userData.type = "year-gate-intercalary-bridge";
      _scene.add(bridge);
      _objects.yearGateIntercalaryBridge = bridge;
    }

    // ── Intercalary seam markers (outside the 364-day week count) ─────
    {
      const pts = [];
      const innerR = mat.SIZES.patternRing * CALENDAR_RAIL.intercalaryTickStart;
      const outerR = mat.SIZES.patternRing * CALENDAR_RAIL.intercalaryTickEnd;
      [359.72, 0.28].forEach((angle) => {
        const a = angleToXZ(angle, innerR);
        const b = angleToXZ(angle, outerR);
        pts.push(new THREE.Vector3(a.x, 0.004, a.z));
        pts.push(new THREE.Vector3(b.x, 0.004, b.z));
      });
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.LineBasicMaterial({ color: 0xffd080, transparent: true, opacity: 0.7, depthWrite: false });
      const lines = new THREE.LineSegments(geo, m);
      lines.name = "intercalarySeamTicks";
      lines.userData.type = "intercalary-seam";
      _scene.add(lines);
      _objects.dayOutOfTime = lines;
    }

    // ── Lunar orbit (tilted ring) ────────────────────────────────────
    {
      const r   = mat.SIZES.lunarOrbit;
      const geo = new THREE.TorusGeometry(r, mat.SIZES.ringTube * 0.6, 6, 128);
      const m   = new THREE.MeshBasicMaterial({
        color:       mat.COLORS.lunarRing,
        transparent: true,
        opacity:     mat.OPACITY.lunarRing,
        depthWrite:  false,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.rotation.x = Math.PI / 2 + 0.09;  // slight tilt ~5°
      mesh.rotation.z = 0.05;
      mesh.name = "lunarOrbit";
      _scene.add(mesh);
      _objects.lunarOrbit = mesh;
    }

    // ── Lunar marker ─────────────────────────────────────────────────
    {
      const geo = new THREE.SphereGeometry(mat.SIZES.lunarMarker, 12, 12);
      const m   = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.lunar,
        emissive: mat.COLORS.lunar,
        emissiveIntensity: mat.EMISSIVE.lunar,
        roughness: 0.6,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "lunarMarker";
      mesh.userData = { type: "lunar-position", role: "today" };
      _scene.add(mesh);
      _objects.lunarMarker = mesh;

      const selectedGeo = new THREE.SphereGeometry(mat.SIZES.lunarMarker * 0.8, 10, 10);
      const selectedMat = new THREE.MeshStandardMaterial({
        color: 0xe1d8ff,
        emissive: 0xc9a9ff,
        emissiveIntensity: 0.58,
        roughness: 0.5,
      });
      const selectedMarker = new THREE.Mesh(selectedGeo, selectedMat);
      selectedMarker.name = "lunarSelectedMarker";
      selectedMarker.visible = false;
      selectedMarker.userData = { type: "lunar-position", role: "selected" };
      _scene.add(selectedMarker);
      _objects.lunarSelectedMarker = selectedMarker;
    }

    // ── Solar axis ───────────────────────────────────────────────────
    {
      const r  = mat.SIZES.solarAxis;
      // Axis line (tilted ~23.5° in XY plane)
      const tilt = 23.5 * Math.PI / 180;
      const pts  = [
        new _THREE.Vector3( r * Math.sin(tilt),  r * Math.cos(tilt), 0),
        new _THREE.Vector3(-r * Math.sin(tilt), -r * Math.cos(tilt), 0),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const m   = new THREE.LineDashedMaterial({
        color:       mat.COLORS.solar,
        transparent: true,
        opacity:     mat.OPACITY.solar,
        dashSize:    0.05,
        gapSize:     0.03,
        depthWrite:  false,
      });
      const line = new THREE.Line(geo, m);
      line.computeLineDistances();
      line.name = "solarAxis";
      _scene.add(line);
      _objects.solarAxis = line;

      // Conceptual season markers (small points)
      const seasonAngles = [0, 90, 180, 270];   // March Eq, Jun Sol, Sep Eq, Dec Sol
      const labels = ["ME", "JS", "SE", "DS"];
      const sPoints = [];
      for (const a of seasonAngles) {
        const rad = (a * Math.PI) / 180;
        sPoints.push(new _THREE.Vector3(
          r * Math.sin(tilt) * Math.cos(rad) - r * Math.cos(tilt) * Math.sin(rad) * 0,
          r * Math.cos(tilt) * Math.cos(rad),
          r * Math.sin(rad)
        ));
      }
      const sGeo = new THREE.BufferGeometry().setFromPoints(sPoints);
      const sMat = new THREE.PointsMaterial({ color: mat.COLORS.solar, size: 0.035, transparent: true, opacity: 0.55 });
      const seasonPts = new THREE.Points(sGeo, sMat);
      seasonPts.name = "seasonMarkers";
      seasonPts.userData = { type: "solar-anchors", anchors: labels };
      _scene.add(seasonPts);
      _objects.seasonMarkers = seasonPts;

      // Days more visible (Aaron, Nov 20): the shown-day and
      // today markers stand larger and burn brighter, so the
      // two days that matter most read instantly at a glance.
      const selectedGeo = new THREE.SphereGeometry(0.034, 8, 8);
      const selectedMat = new THREE.MeshStandardMaterial({
        color: 0xfff1c2,
        emissive: 0xffd76a,
        emissiveIntensity: 1.05,
        roughness: 0.3,
      });
      const selectedMarker = new THREE.Mesh(selectedGeo, selectedMat);
      selectedMarker.name = "solarSelectedMarker";
      selectedMarker.visible = false;
      selectedMarker.userData = { type: "solar-position", role: "selected" };
      _scene.add(selectedMarker);
      _objects.solarSelectedMarker = selectedMarker;

      const todayGeo = new THREE.SphereGeometry(0.03, 8, 8);
      const todayMat = new THREE.MeshStandardMaterial({
        color: 0xfff59b,
        emissive: 0xffd76a,
        emissiveIntensity: 0.95,
        roughness: 0.36,
      });
      const todayMarker = new THREE.Mesh(todayGeo, todayMat);
      todayMarker.name = "solarTodayMarker";
      todayMarker.visible = false;
      todayMarker.userData = { type: "solar-position", role: "today" };
      _scene.add(todayMarker);
      _objects.solarTodayMarker = todayMarker;

      _objects.solarProgressGroup = new THREE.Group();
      _objects.solarProgressGroup.name = "solarProgressGroup";
      _scene.add(_objects.solarProgressGroup);
    }

    // ── 13-year spiral annual markers ────────────────────────────────
    {
      const group = new THREE.Group();
      group.name = "spiralGroup";
      _objects.spiralGroup  = group;
      _objects.spiralMarkers = [];
      // Markers are created in updateScene() once spiral data is available
      _scene.add(group);
    }

    // ── Spiral path (line through annual markers) ─────────────────────
    _objects.spiralPath = null;  // created in updateScene()

    // ── Recurrence links (disabled on mobile, off by default) ────────
    _objects.recurrenceGroup = new THREE.Group();
    _objects.recurrenceGroup.name = "recurrenceGroup";
    _objects.recurrenceGroup.visible = false;
    _scene.add(_objects.recurrenceGroup);

    _objects.connectionGroup = new THREE.Group();
    _objects.connectionGroup.name = "connectionGroup";
    _scene.add(_objects.connectionGroup);

    // ── Active Moon sector highlight ─────────────────────────────────
    _objects.activeMoonGroup = new THREE.Group();
    _objects.activeMoonGroup.name = "activeMoonGroup";
    _scene.add(_objects.activeMoonGroup);

    // ── Active day node highlight ────────────────────────────────────
    {
      const geo = new THREE.SphereGeometry(0.022, 10, 10);
      const m   = new THREE.MeshStandardMaterial({
        color:    mat.COLORS.today,
        emissive: mat.COLORS.todayGlow,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(geo, m);
      mesh.name = "activeDayNode";
      mesh.visible = false;
      _scene.add(mesh);
      _objects.activeDayNode = mesh;
    }

    // ── Witness constellation (disabled stub) ─────────────────────────
    {
      const wField = globalThis.LivingTimeSphereEffects.buildWitnessField(THREE);
      _scene.add(wField);
      _objects.witnessField = wField;
    }

    // ── Selection ring ───────────────────────────────────────────────
    {
      const ring = globalThis.LivingTimeSphereEffects.buildSelectionRing(THREE);
      _scene.add(ring);
      _objects.selectionRing = ring;
    }

    // ── Atmospheric effects ──────────────────────────────────────────
    {
      const haze  = globalThis.LivingTimeSphereEffects.buildHazeShell(THREE);
      _scene.add(haze);
      _objects.hazeShell = haze;

      const starBudget = _isMobileWidth()
        ? Math.min(Number(_quality?.starCount ?? 150), 56)
        : Number(_quality?.starCount ?? 150);
      const stars = globalThis.LivingTimeSphereEffects.buildStarField(THREE, starBudget);
      _scene.add(stars);
      _objects.starField = stars;
    }

    // ── Lighting ─────────────────────────────────────────────────────
    {
      // Warm room light (armillary face): the cold blue ambient
      // gives way to the room's held warmth, with a warm key light
      // from above the keeper's shoulder. The point light stays
      // the Moon-tinted lamp the sync dresses.
      const ambient = new THREE.AmbientLight(0x2a1a0e, 1.5);
      _scene.add(ambient);
      _objects.ambientLight = ambient;

      const key = new THREE.DirectionalLight(0xffd9a8, 0.85);
      key.position.set(1.6, 2.4, 1.2);
      _scene.add(key);
      _objects.keyLight = key;

      const point = new THREE.PointLight(0xffd080, 1.2, 8, 2);
      point.position.set(0.5, 1.5, 0.5);
      _scene.add(point);
      _objects.pointLight = point;
    }

    // ── Armillary face (Sphere redesign) ──────────────────────────
    _buildArmillaryDressing();
  }

  // ── Update scene from model data ──────────────────────────────────

  function _temperatureColorHex(valueC) {
    if (!Number.isFinite(valueC)) return 0x95c7ff;
    if (valueC <= 0) return 0x86b7ff;
    if (valueC <= 15) return 0x8fd3ff;
    if (valueC <= 25) return 0xf5cd72;
    if (valueC <= 35) return 0xf1984d;
    return 0xe76448;
  }

  function _num(value, fallback = 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function _clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function _normalizedEnvironmentState(input) {
    const normalizer = globalThis.SofEnvironmentState?.normalizeEnvironmentState;
    if (typeof normalizer === "function") return normalizer(input || EMPTY_ENVIRONMENT_STATE);
    const source = input || EMPTY_ENVIRONMENT_STATE;
    return {
      ...EMPTY_ENVIRONMENT_STATE,
      ...source,
      // B7.61 — hourly may be the provider's object of parallel arrays;
      // preserve it so the low/mid/high cloud bands keep their data.
      hourly: (Array.isArray(source.hourly)
        || (source.hourly && typeof source.hourly === "object"))
        ? source.hourly
        : [],
      daily: source.daily && typeof source.daily === "object" ? source.daily : {},
    };
  }

  function _recordEnvironmentDiagnostic(layer, error) {
    _environmentDiagnostics = [{
      layer,
      message: String(error?.message || error || "unknown-error"),
      at: new Date().toISOString(),
    }, ..._environmentDiagnostics].slice(0, 20);
  }

  function _setEnvironmentObjectVisible(layer, visible) {
    if (layer === "atmosphere") {
      if (_objects.environmentShell) _objects.environmentShell.visible = visible;
      if (_objects.environmentCompass) _objects.environmentCompass.visible = visible;
      return;
    }
    if (layer === "clouds") {
      if (_objects.environmentCloudBands) _objects.environmentCloudBands.visible = visible;
      return;
    }
    if (layer === "wind") {
      if (_objects.environmentWindVectors) _objects.environmentWindVectors.visible = visible;
      return;
    }
    if (layer === "precipitation") {
      if (_objects.environmentPrecip) _objects.environmentPrecip.visible = visible;
      return;
    }
    if (layer === "temperature") {
      if (_objects.environmentTemperatureArc) _objects.environmentTemperatureArc.visible = visible;
      if (_objects.environmentTemperatureMarker) _objects.environmentTemperatureMarker.visible = visible;
      return;
    }
    if (layer === "pressure") {
      if (_objects.environmentPressureRing) _objects.environmentPressureRing.visible = visible;
      return;
    }
    if (layer === "radiation") {
      if (_objects.environmentTerminator) _objects.environmentTerminator.visible = visible;
      return;
    }
  }

  function _seasonNamesForLatitude(latitude) {
    if (!Number.isFinite(latitude)) return ["Spring", "Summer", "Autumn", "Winter"];
    if (Math.abs(latitude) < 10) return ["Solar Q1", "Solar Q2", "Solar Q3", "Solar Q4"];
    return latitude >= 0
      ? ["Spring", "Summer", "Autumn", "Winter"]
      : ["Autumn", "Winter", "Spring", "Summer"];
  }

  function _seasonColorHex(label) {
    if (/spring/i.test(label)) return 0x79d7a8;
    if (/summer/i.test(label)) return 0xf0cd72;
    if (/autumn|fall/i.test(label)) return 0xd69b62;
    if (/winter/i.test(label)) return 0x8eb8d8;
    return 0x81cbb8;
  }

  function _buildLocationSeasonRing() {
    if (!_THREE || _objects.locationSeasonGroup) return;
    const THREE = _THREE;
    const group = new THREE.Group();
    group.name = "location-season-ring";
    group.visible = false;
    const radius = 1.315;
    const gap = 0.035;
    const sweep = Math.PI / 2 - gap;
    const arcs = [];
    for (let quarter = 0; quarter < 4; quarter += 1) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.008, 6, 42, sweep),
        new THREE.MeshBasicMaterial({
          color: 0x81cbb8,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        })
      );
      mesh.rotation.x = Math.PI / 2;
      mesh.rotation.z = quarter * Math.PI / 2 + gap / 2;
      mesh.name = `location-season-quarter-${quarter + 1}`;
      mesh.userData = { type: "location-season-quarter", quarter };
      group.add(mesh);
      arcs.push(mesh);
    }
    // B7.31 — four permanent seasonal gates. These are geometry-first
    // equinox/solstice anchors, not floating labels, so they remain readable
    // without competing with day or Moon text.
    const gateLabels = ["March Equinox", "June Solstice", "September Equinox", "December Solstice"];
    const gates = [];
    gateLabels.forEach((label, quarter) => {
      const gate = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.018, 0),
        new THREE.MeshBasicMaterial({ color: 0xc8e8dc, transparent: true, opacity: 0.72, depthWrite: false })
      );
      const gatePos = angleToXZ(quarter * 90, radius);
      gate.position.set(gatePos.x, 0.016, gatePos.z);
      gate.rotation.y = Math.PI / 4;
      gate.name = `location-season-gate-${quarter + 1}`;
      gate.userData = { type: "season-gate", quarter, label };
      group.add(gate);
      gates.push(gate);
    });

    const marker = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf4dc8a, transparent: true, opacity: 0.82, depthWrite: false })
    );
    marker.name = "location-season-selected";
    marker.position.y = 0.015;
    group.add(marker);
    _scene.add(group);
    _objects.locationSeasonGroup = group;
    _objects.locationSeasonArcs = arcs;
    _objects.locationSeasonGates = gates;
    _objects.locationSeasonSelected = marker;
  }

  function _updateLocationSeasonRing(selectedAngle = _selectedSeasonAngle) {
    const snapshot = _normalizedEnvironmentState(_environmentState);
    const latitude = Number(snapshot?.place?.latitude);
    const hasLocation = Number.isFinite(latitude);

    // B7.52 — no location means no seasonal geometry allocation. Previously
    // the full ring was built during startup even when the UI explicitly said
    // “Location required”.
    if (!hasLocation) {
      if (_objects.locationSeasonGroup) _objects.locationSeasonGroup.visible = false;
      return;
    }

    _buildLocationSeasonRing();
    const group = _objects.locationSeasonGroup;
    if (!group) return;
    group.visible = true;
    const names = _seasonNamesForLatitude(latitude);
    const angle = Number.isFinite(Number(selectedAngle)) ? ((Number(selectedAngle) % 360) + 360) % 360 : 0;
    const activeQuarter = Math.floor(angle / 90) % 4;
    (_objects.locationSeasonArcs || []).forEach((arc, quarter) => {
      const name = names[quarter] || `Quarter ${quarter + 1}`;
      arc.material.color.setHex(_seasonColorHex(name));
      arc.material.opacity = quarter === activeQuarter ? 0.42 : 0.13;
      arc.scale.setScalar(quarter === activeQuarter ? 1.008 : 1);
      arc.userData = {
        ...(arc.userData || {}),
        label: name,
        latitude,
        hemisphere: Math.abs(latitude) < 10 ? "equatorial" : latitude > 0 ? "northern" : "southern",
        active: quarter === activeQuarter,
      };
    });
    const astronomicalGates = ["March Equinox", "June Solstice", "September Equinox", "December Solstice"];
    (_objects.locationSeasonGates || []).forEach((gate, quarter) => {
      gate.material.opacity = quarter === ((activeQuarter + 1) % 4) ? 0.95 : 0.5;
      gate.scale.setScalar(quarter === ((activeQuarter + 1) % 4) ? 1.32 : 1);
      gate.userData = {
        ...(gate.userData || {}),
        type: "season-gate",
        label: astronomicalGates[quarter],
        seasonAfterGate: names[quarter],
        latitude,
        next: quarter === ((activeQuarter + 1) % 4),
      };
    });
    if (_objects.locationSeasonSelected) {
      const pos = angleToXZ(angle, 1.315);
      _objects.locationSeasonSelected.position.set(pos.x, 0.018, pos.z);
      _objects.locationSeasonSelected.userData = {
        type: "location-season-selected",
        season: names[activeQuarter],
        latitude,
        angle,
      };
    }
  }

  // B7.27 — instrument context rails. These are geometry-first overlays:
  // they never create floating labels and therefore cannot compete with the
  // 13×28 calendar text surface.
  function _patternDateForDay(year, patternDay) {
    try {
      const epoch = globalThis.PatternCalendar?.epochForYear?.(Number(year));
      if (epoch instanceof Date && !Number.isNaN(epoch.getTime())) {
        return new Date(epoch.getTime() + (Math.max(1, Math.min(364, Number(patternDay) || 1)) - 1) * 86400000);
      }
    } catch (_) {}
    const d = new Date(Date.UTC(Number(year) || new Date().getUTCFullYear(), 3, 17));
    d.setUTCDate(d.getUTCDate() + Math.max(0, (Number(patternDay) || 1) - 1));
    return d;
  }

  function _daylightHours(latitude, date) {
    const lat = Number(latitude);
    if (!Number.isFinite(lat) || !(date instanceof Date)) return null;
    const start = Date.UTC(date.getUTCFullYear(), 0, 0);
    const doy = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start) / 86400000);
    const phi = lat * Math.PI / 180;
    const decl = (23.44 * Math.PI / 180) * Math.sin((2 * Math.PI / 365) * (doy - 80));
    const x = -Math.tan(phi) * Math.tan(decl);
    if (x <= -1) return 24;
    if (x >= 1) return 0;
    return (24 / Math.PI) * Math.acos(x);
  }

  function _buildTodayCompass() {
    if (!_THREE || !_scene || _objects.todayCompassGroup) return;
    const THREE = _THREE;
    const group = new THREE.Group();
    group.name = "today-compass";
    const material = new THREE.LineBasicMaterial({ color: 0xf0d46d, transparent: true, opacity: 0.64, depthWrite: false });
    const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geo, material);
    line.name = "today-compass-ray";
    group.add(line);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf5dd7f, transparent: true, opacity: 0.9, depthWrite: false })
    );
    cap.name = "today-compass-cap";
    group.add(cap);
    _scene.add(group);
    _objects.todayCompassGroup = group;
    _objects.todayCompassLine = line;
    _objects.todayCompassCap = cap;
  }

  function _updateTodayCompass() {
    _buildTodayCompass();
    const day = Number(_model?.todayPatternPosition?.dayOfPatternYear);
    if (!_objects.todayCompassGroup || !Number.isFinite(day)) return;
    const ring = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const angle = globalThis.LivingTimeSphereModel?.patternAngleForDayOfYear?.(day) ?? ((day - 1) / 364) * 360;
    const a = angleToXZ(angle, ring * 0.18);
    const b = angleToXZ(angle, ring * 1.72);
    const attr = _objects.todayCompassLine.geometry.getAttribute("position");
    attr.setXYZ(0, a.x, 0.012, a.z);
    attr.setXYZ(1, b.x, 0.012, b.z);
    attr.needsUpdate = true;
    _objects.todayCompassCap.position.set(b.x, 0.015, b.z);
    _objects.todayCompassGroup.visible = !!_visibleLayers?.pattern;
  }

  function _buildScheduleDensityRail() {
    if (!_THREE || !_scene) return;
    const summaryFn = globalThis.LifeAtlasRecordSphereExtension?.plannerDaySummary;
    if (typeof summaryFn !== "function") return;
    const THREE = _THREE;
    const year = Number(_selectedYear || _model?.year || new Date().getFullYear());
    const now = Date.now();
    const nextKey = String(year);
    if (_objects.scheduleDensityRail && _scheduleDensityKey === nextKey && now - _scheduleDensityBuiltAt < 1600) return;
    if (_objects.scheduleDensityRail) {
      _objects.scheduleDensityRail.geometry?.dispose?.();
      _scene.remove(_objects.scheduleDensityRail);
      _objects.scheduleDensityRail = null;
    }
    _scheduleDensityKey = nextKey;
    _scheduleDensityBuiltAt = now;
    const ring = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const calendar = globalThis.LivingTimeSphereCalendarGeometry;
    const pts = [];
    let occupied = 0;
    for (let day = 1; day <= 364; day += 1) {
      const count = Math.max(0, Number(summaryFn(year, day)?.count) || 0);
      if (!count) continue;
      occupied += 1;
      const cell = calendar?.calendarCell?.(day);
      const angle = Number(cell?.angle ?? globalThis.LivingTimeSphereModel?.patternAngleForDayOfYear?.(day));
      if (!Number.isFinite(angle)) continue;
      // B7.34: occupancy is drawn immediately beside the readable day cell,
      // not on one detached annual ring. This makes the activity mark read as
      // part of that exact day across all four week lanes.
      const radialFactor = Number(cell?.radialFactor || 1.32);
      const endR = ring * (radialFactor - 0.050);
      const baseR = endR - ring * Math.min(0.052, 0.015 + Math.log2(count + 1) * 0.010);
      const a = angleToXZ(angle, baseR);
      const b = angleToXZ(angle, endR);
      pts.push(new THREE.Vector3(a.x, 0.008, a.z), new THREE.Vector3(b.x, 0.008, b.z));
    }
    if (!pts.length) return;
    const rail = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xe7c56b, transparent: true, opacity: 0.72, depthWrite: false })
    );
    rail.name = "schedule-density-rail";
    rail.userData = { type: "schedule-density-rail", year, occupiedDays: occupied };
    _scene.add(rail);
    _objects.scheduleDensityRail = rail;
  }

  function _buildDaylightCurve() {
    if (!_THREE || !_scene) return;
    const snapshot = _normalizedEnvironmentState(_environmentState);
    const latitude = Number(snapshot?.place?.latitude);
    if (!Number.isFinite(latitude)) return;
    const THREE = _THREE;
    const year = Number(_selectedYear || _model?.year || new Date().getFullYear());
    const nextKey = `${year}:${latitude.toFixed(4)}`;
    if (_objects.daylightCurve && _daylightCurveKey === nextKey) return;
    if (_objects.daylightCurve) {
      _objects.daylightCurve.geometry?.dispose?.();
      _scene.remove(_objects.daylightCurve);
      _objects.daylightCurve = null;
    }
    _daylightCurveKey = nextKey;
    const ring = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const pts = [];
    const samples = 104;
    for (let i = 0; i <= samples; i += 1) {
      const day = Math.max(1, Math.min(364, Math.round(1 + (i / samples) * 363)));
      const date = _patternDateForDay(year, day);
      const hours = _daylightHours(latitude, date);
      const angle = globalThis.LivingTimeSphereModel?.patternAngleForDayOfYear?.(day) ?? ((day - 1) / 364) * 360;
      const radius = ring * (1.745 + ((Number(hours) || 12) - 12) * 0.0085);
      const p = angleToXZ(angle, radius);
      pts.push(new THREE.Vector3(p.x, 0.006, p.z));
    }
    const curve = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x8fcad0, transparent: true, opacity: 0.38, depthWrite: false })
    );
    curve.name = "location-daylight-annual-curve";
    curve.userData = { type: "daylight-annual-curve", latitude, year, approximation: true };
    _scene.add(curve);
    _objects.daylightCurve = curve;
  }

  const PLANETARY_RAIL_FACTOR = 1.66;

  function _makePlanetGlyphSprite(planet) {
    if (!_THREE || typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, 96, 96);
    ctx.beginPath();
    ctx.arc(48, 48, 38, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(5, 15, 28, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(200, 222, 255, 0.92)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "rgba(242, 248, 255, 0.98)";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 50px serif";
    ctx.fillText(String(planet?.glyph || "•"), 48, 49);
    const texture = new _THREE.CanvasTexture(canvas);
    texture.minFilter = _THREE.LinearFilter;
    texture.magFilter = _THREE.LinearFilter;
    const sprite = new _THREE.Sprite(new _THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      opacity: 0.96,
    }));
    sprite.scale.set(0.078, 0.078, 0.078);
    sprite.position.set(0, 0.060, 0);
    sprite.renderOrder = 40;
    sprite.userData = { type: "planet-glyph", planetId: planet?.id, texture };
    return sprite;
  }

  function _buildPlanetaryRail() {
    if (!_THREE || !_scene || _objects.planetaryGroup) return;
    const THREE = _THREE;
    const group = new THREE.Group();
    group.name = "planetary-ecliptic-layer";

    const ring = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const radius = ring * PLANETARY_RAIL_FACTOR;
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.0065, 6, 220),
      new THREE.MeshBasicMaterial({ color: 0xaec7ea, transparent: true, opacity: 0.30, depthWrite: false })
    );
    rail.rotation.x = Math.PI / 2;
    rail.name = "planetary-ecliptic-rail";
    rail.userData = { type: "planetary-ecliptic-rail", approximate: true };
    group.add(rail);

    const markerDefs = globalThis.LivingTimePlanetaryPositions?.planets || [];
    const markers = [];
    markerDefs.forEach((planet, index) => {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(Math.min(Math.max(Number(planet.size) || 0.016, 0.017), 0.022), 9, 9),
        new THREE.MeshStandardMaterial({
          color: 0xe2ecff,
          emissive: 0x9bbcff,
          emissiveIntensity: 0.88,
          roughness: 0.28,
          metalness: 0.12,
          transparent: true,
          opacity: 0.98,
          depthWrite: false,
        })
      );
      marker.name = `planet-${planet.id}`;
      marker.userData = { type: "planet", planetId: planet.id, name: planet.name, glyph: planet.glyph, index };

      // A quiet always-visible symbol distinguishes the seven planets without
      // requiring seven full text cards. Text remains proximity-driven.
      const glyph = _makePlanetGlyphSprite(planet);
      if (glyph) marker.add(glyph);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.030, 0.0020, 4, 18),
        new THREE.MeshBasicMaterial({ color: 0xb9d4ff, transparent: true, opacity: 0.56, depthWrite: false })
      );
      halo.rotation.x = Math.PI / 2;
      halo.userData = { type: "planet-halo", planetId: planet.id };
      marker.add(halo);

      group.add(marker);
      markers.push(marker);
    });

    _scene.add(group);
    _objects.planetaryGroup = group;
    _objects.planetaryRail = rail;
    _objects.planetMarkers = markers;
  }

  function _updatePlanetaryRail() {
    const enabled = _visibleLayers?.planets !== false;
    if (!enabled) {
      if (_objects.planetaryGroup) _objects.planetaryGroup.visible = false;
      return;
    }
    _buildPlanetaryRail();
    const group = _objects.planetaryGroup;
    if (!group) return;
    group.visible = true;

    const selected = _model?.selectedPatternPosition || _model?.todayPatternPosition || null;
    const year = Number(_selectedYear || _model?.year || new Date().getUTCFullYear());
    const day = Number(selected?.dayOfPatternYear || 1);
    const date = _patternDateForDay(year, day);
    const key = `${date.toISOString().slice(0, 10)}:${globalThis.__EPHEMERIS__ ? "override" : "approx"}`;
    if (_planetaryKey === key) return;
    _planetaryKey = key;

    const placements = globalThis.LivingTimePlanetaryPositions?.calculate?.(date) || [];
    const byId = new Map(placements.map(item => [item.id, item]));
    const ring = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const radius = ring * PLANETARY_RAIL_FACTOR;
    (_objects.planetMarkers || []).forEach((marker, index) => {
      const placement = byId.get(marker.userData?.planetId);
      marker.visible = !!placement;
      if (!placement) return;
      const p = angleToXZ(Number(placement.longitude) || 0, radius);
      const latitude = Math.max(-12, Math.min(12, Number(placement.latitude) || 0));
      // Ecliptic latitude is expressed as a small vertical displacement while
      // longitude remains exact on the shared outer rail.
      marker.position.set(p.x, Math.sin(latitude * Math.PI / 180) * ring * 0.22 + 0.012, p.z);
      marker.userData = {
        ...marker.userData,
        longitude: placement.longitude,
        latitude: placement.latitude,
        distanceAu: placement.distance,
        source: placement.source,
        date: placement.date,
        approximate: placement.source !== "ephemeris-override",
      };
    });
  }


  // B7.42 — staged instrument boot.
  // Calendar/Today geometry wins the first-paint race. Dense contextual
  // rails hydrate once the browser has breathing room.
  let _contextRailsReady = false;
  let _contextRailsScheduled = false;

  function _hydrateDeferredContextRails() {
    if (_contextRailsReady || _contextRailsScheduled) return;

    _contextRailsScheduled = true;

    const hydrate = () => {
      _contextRailsScheduled = false;

      if (!_scene || !_initialized) {
        return;
      }

      _contextRailsReady = true;

      _buildScheduleDensityRail();
      _buildDaylightCurve();
      _updatePlanetaryRail();

      globalThis.LivingTimeSphereAnimation?.markDirty?.();
    };

    if (typeof globalThis.requestIdleCallback === "function") {
      globalThis.requestIdleCallback(
        hydrate,
        { timeout: 420 }
      );
    } else {
      setTimeout(hydrate, 140);
    }
  }

  function _updateInstrumentContextRails() {
    _updateTodayCompass();

    if (!_contextRailsReady) {
      _hydrateDeferredContextRails();
      return;
    }

    _buildScheduleDensityRail();
    _buildDaylightCurve();
    _updatePlanetaryRail();
  }


  function _buildEnvironmentLayerObjects() {
    if (!_THREE || _objects.environmentGroup) return;

    const THREE = _THREE;
    const group = new THREE.Group();

    group.name = "environmentGroup";
    group.visible = false;
    group.renderOrder = 1;

    /*
     * B7.56 ENVIRONMENT FIELD
     *
     * One subtle atmosphere shell establishes that the field is local to the
     * sphere. It deliberately stays low-opacity so live weather never becomes
     * a full-screen blue wash.
     */
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.18,
        _isMobileWidth() ? 24 : 34,
        _isMobileWidth() ? 16 : 24
      ),
      new THREE.MeshBasicMaterial({
        color: 0x7db4c1,
        transparent: true,
        opacity: 0.035,
        depthWrite: false,
        depthTest: true,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending
      })
    );

    shell.name = "environment-shell";
    shell.renderOrder = 0;
    group.add(shell);

    /*
     * A thin reference ring makes the weather geometry read as a coherent
     * instrument rather than several unrelated effects.
     */
    const compassGroup = new THREE.Group();
    compassGroup.name = "environment-compass";

    const compassRing = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.115,
        0.0035,
        5,
        96
      ),
      new THREE.MeshBasicMaterial({
        color: 0x8cd9cf,
        transparent: true,
        opacity: 0.18,
        depthWrite: false
      })
    );

    compassRing.rotation.x = Math.PI / 2;
    compassGroup.add(compassRing);

    const compassPoints = [];

    [0, 90, 180, 270].forEach(deg => {
      const rad = deg * Math.PI / 180;
      const inner = 1.085;
      const outer = 1.145;

      compassPoints.push(
        new THREE.Vector3(
          Math.cos(rad) * inner,
          0.012,
          Math.sin(rad) * inner
        ),
        new THREE.Vector3(
          Math.cos(rad) * outer,
          0.012,
          Math.sin(rad) * outer
        )
      );
    });

    const compassTicks = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(compassPoints),
      new THREE.LineBasicMaterial({
        color: 0xb8eee7,
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      })
    );

    compassTicks.name = "environment-cardinal-ticks";
    compassGroup.add(compassTicks);
    group.add(compassGroup);

    /*
     * B7.61 — DATA-BOUND CLOUD SHELL.
     *
     * Three cloud belts correspond to low / mid / high cloud fields. Each
     * belt is now a small stack of three sub-tori at varied radius, height
     * and tube so cover reads as DEPTH, not a wire: the sky mapping
     * (LivingTimeSphereSky) lights 1–3 sub-tori per belt and scales their
     * opacity from the band's actual cover. 0% = absent, ~50% = clearly
     * visible soft bands, 100% = a full breathing overcast. All materials
     * keep depthWrite off and capped opacity so day numerals, labels and
     * the slim gold marker stay readable through the shell.
     */
    const cloudBands = new THREE.Group();

    [
      { y: -0.17, radius: 1.105, tilt: -0.08 },
      { y:  0.00, radius: 1.135, tilt:  0.04 },
      { y:  0.17, radius: 1.165, tilt:  0.10 }
    ].forEach((spec, index) => {
      const band = new THREE.Group();
      band.name = `environment-cloud-band-${index + 1}`;

      [
        { radiusOffset: -0.022, yOffset: -0.018, tube: 0.016, tiltOffset: -0.03, factor: 0.55 },
        { radiusOffset:  0.000, yOffset:  0.000, tube: 0.030, tiltOffset:  0.00, factor: 0.80 },
        { radiusOffset:  0.022, yOffset:  0.018, tube: 0.048, tiltOffset:  0.03, factor: 1.00 }
      ].forEach((sub, subIndex) => {
        const mesh = new THREE.Mesh(
          new THREE.TorusGeometry(
            spec.radius + sub.radiusOffset,
            sub.tube,
            7,
            72
          ),
          new THREE.MeshBasicMaterial({
            color: 0xd4edf0,
            transparent: true,
            opacity: 0,
            depthWrite: false
          })
        );
        mesh.rotation.x = Math.PI / 2 + spec.tilt + sub.tiltOffset;
        mesh.position.y = spec.y + sub.yOffset;
        mesh.name = `environment-cloud-band-${index + 1}-layer-${subIndex + 1}`;
        mesh.userData.opacityFactor = sub.factor;
        band.add(mesh);
      });

      band.userData = {
        type: "environment-cloud-band",
        level: ["low", "mid", "high"][index]
      };
      cloudBands.add(band);
    });

    cloudBands.name = "environment-cloud-bands";
    group.add(cloudBands);

    /*
     * The overcast veil: a BackSide shell that only gathers when total
     * cover is genuinely heavy (sky.veilOpacity is 0 at or below 40%).
     * It gives an overcast its grey depth around the rim without washing
     * the calendar face.
     */
    const cloudVeil = new THREE.Mesh(
      new THREE.SphereGeometry(
        1.22,
        _isMobileWidth() ? 24 : 34,
        _isMobileWidth() ? 16 : 24
      ),
      new THREE.MeshBasicMaterial({
        color: 0xaebfc4,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.BackSide
      })
    );
    cloudVeil.name = "environment-cloud-veil";
    cloudVeil.visible = false;
    group.add(cloudVeil);

    /*
     * Wind is a directional stream with real arrowheads.
     * All arrows live in one LineSegments object and rotate together according
     * to the live wind bearing.
     */
    const windPoints = [];

    for (let i = 0; i < 6; i += 1) {
      const y = -0.125 + i * 0.05;
      const x0 = 0.81;
      const x1 = 1.09;
      const head = 0.045;

      windPoints.push(
        new THREE.Vector3(x0, y, 0),
        new THREE.Vector3(x1, y, 0),

        new THREE.Vector3(x1, y, 0),
        new THREE.Vector3(x1 - head, y + head * 0.55, 0),

        new THREE.Vector3(x1, y, 0),
        new THREE.Vector3(x1 - head, y - head * 0.55, 0)
      );
    }

    const windGroup = new THREE.Group();

    const windArrows = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(windPoints),
      new THREE.LineBasicMaterial({
        color: 0x86e0c6,
        transparent: true,
        opacity: 0.46,
        depthWrite: false
      })
    );

    windArrows.name = "environment-wind-arrows";
    windGroup.add(windArrows);
    windGroup.name = "environment-wind-vectors";
    group.add(windGroup);

    /*
     * Temperature is a coloured arc plus one marker.
     * The marker position maps roughly from -10C to 40C.
     */
    const tempArc = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.075,
        0.010,
        8,
        96,
        Math.PI * 1.15
      ),
      new THREE.MeshBasicMaterial({
        color: 0xf5cd72,
        transparent: true,
        opacity: 0.34,
        depthWrite: false
      })
    );

    tempArc.name = "environment-temperature-arc";
    tempArc.rotation.x = Math.PI / 2;
    tempArc.rotation.z = Math.PI * 0.25;
    group.add(tempArc);

    const tempMarker = new THREE.Mesh(
      new THREE.SphereGeometry(
        0.017,
        8,
        8
      ),
      new THREE.MeshBasicMaterial({
        color: 0xf5cd72,
        transparent: true,
        opacity: 0.90,
        depthWrite: false
      })
    );

    tempMarker.name = "environment-temperature-marker";
    group.add(tempMarker);

    /*
     * Pressure remains a full ring: pressure above/below standard changes its
     * radius slightly. That gives it one unambiguous visual meaning.
     */
    const pressureRing = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.025,
        0.005,
        6,
        88
      ),
      new THREE.MeshBasicMaterial({
        color: 0x9dbde5,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );

    pressureRing.rotation.x = Math.PI / 2;
    pressureRing.name = "environment-pressure-ring";
    group.add(pressureRing);

    /*
     * Precipitation is a sparse point field rather than a wireframe globe.
     * It is only visible when actual precipitation exists.
     */
    const precipPositions = [];
    const precipCount = _isMobileWidth() ? 48 : 72;
    const golden = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < precipCount; i += 1) {
      const t = (i + 0.5) / precipCount;
      const y = 0.54 - t * 1.08;
      const ringRadius = Math.sqrt(
        Math.max(
          0,
          1 - Math.pow(y / 0.60, 2)
        )
      ) * 1.12;
      const angle = i * golden;

      precipPositions.push(
        Math.cos(angle) * ringRadius,
        y,
        Math.sin(angle) * ringRadius
      );
    }

    const precipGeometry = new THREE.BufferGeometry();
    precipGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        precipPositions,
        3
      )
    );
    // B7.61 — the pristine field, kept on the geometry so the per-frame
    // precipitation animation (rain fall / snow drift) can wrap particles
    // without accumulating error. _applyEnvironmentState overwrites the
    // Points object's own userData, so the base field cannot live there.
    precipGeometry.userData = {
      basePositions: Float32Array.from(precipPositions)
    };

    const precip = new THREE.Points(
      precipGeometry,
      new THREE.PointsMaterial({
        color: 0x8ddcff,
        size: _isMobileWidth() ? 0.014 : 0.012,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        sizeAttenuation: true
      })
    );

    precip.name = "environment-precip-particles";
    group.add(precip);

    /*
     * Gold terminator = local daylight position. This is intentionally
     * separate from weather so the viewer can read atmospheric conditions
     * against the current solar phase.
     */
    const terminator = new THREE.Mesh(
      new THREE.TorusGeometry(
        1.00,
        0.003,
        5,
        96
      ),
      new THREE.MeshBasicMaterial({
        color: 0xffd47a,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );

    terminator.rotation.x = Math.PI / 2;
    terminator.name = "environment-day-night-terminator";
    group.add(terminator);

    _scene.add(group);

    _objects.environmentGroup = group;
    _objects.environmentShell = shell;
    _objects.environmentCompass = compassGroup;
    _objects.environmentCloudBands = cloudBands;
    _objects.environmentCloudVeil = cloudVeil;
    _objects.environmentWindVectors = windGroup;
    _objects.environmentWindArrows = windArrows;
    _objects.environmentTemperatureArc = tempArc;
    _objects.environmentTemperatureMarker = tempMarker;
    _objects.environmentPressureRing = pressureRing;
    _objects.environmentPrecip = precip;
    _objects.environmentTerminator = terminator;
  }


  function _buildSpaceWeatherField() {
    if (
      !_THREE
      || !_objects?.environmentGroup
      || _objects.spaceWeatherGroup
    ) {
      return;
    }

    const THREE = _THREE;
    const group = new THREE.Group();
    group.name = "environment-space-weather";
    group.visible = false;

    const specs = [
      { radius: 1.205, tiltX: Math.PI / 2, tiltZ: 0.00 },
      { radius: 1.238, tiltX: Math.PI / 2 + .08, tiltZ: .12 },
      { radius: 1.272, tiltX: Math.PI / 2 - .07, tiltZ: -.10 }
    ];

    specs.forEach((spec, index) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
          spec.radius,
          index === 0 ? .0045 : .003,
          5,
          96
        ),
        new THREE.MeshBasicMaterial({
          color: 0x68d8c7,
          transparent: true,
          opacity: 0.08,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        })
      );

      ring.rotation.x = spec.tiltX;
      ring.rotation.z = spec.tiltZ;
      ring.name = `environment-kp-ring-${index + 1}`;
      group.add(ring);
    });

    _objects.environmentGroup.add(group);
    _objects.spaceWeatherGroup = group;
  }

  function _spaceWeatherColor(kp) {
    const value = Number(kp);

    if (!Number.isFinite(value)) return 0x68d8c7;
    if (value < 3) return 0x68d8c7;
    if (value < 4) return 0x9fd477;
    if (value < 5) return 0xe3cc68;
    if (value < 6) return 0xf3a94f;
    if (value < 7) return 0xf0784d;
    if (value < 8) return 0xe95465;
    return 0xd86fe8;
  }

  function _applySpaceWeatherField(spaceWeather) {
    _buildSpaceWeatherField();

    const group =
      _objects?.spaceWeatherGroup
      || null;

    if (!group) return;

    const kp = Number(
      spaceWeather?.kp
      ?? spaceWeather?.kpMax
    );

    if (!Number.isFinite(kp)) {
      group.visible = false;
      return;
    }

    group.visible = true;

    const color =
      _spaceWeatherColor(kp);

    const strength =
      Math.max(
        0,
        Math.min(
          1,
          kp / 9
        )
      );

    group.children.forEach(
      (ring, index) => {
        ring.material.color.setHex(color);

        ring.material.opacity =
          0.055
          + strength
            * (
                index === 0
                  ? .24
                  : .15
              );

        const expansion =
          1
          + strength
            * (
                .012
                + index * .010
              );

        ring.scale.setScalar(expansion);
      }
    );

    group.userData = {
      type: "geomagnetic-kp-field",
      kp,
      level: spaceWeather?.level || "unknown",
      provider: spaceWeather?.provider || "NOAA SWPC / GFZ"
    };
  }


  function _runEnvironmentLayer(layer, fn) {
    if (_environmentLayerEnabled[layer] === false) return;
    try {
      fn();
      _setEnvironmentObjectVisible(layer, true);
    } catch (error) {
      _environmentLayerEnabled[layer] = false;
      _setEnvironmentObjectVisible(layer, false);
      _recordEnvironmentDiagnostic(layer, error);
    }
  }

  // B7.61 — how many cloud sub-tori per band the device may draw. The
  // capability tier sets the ceiling; the frame-rate governor can only
  // lower it. Clouds shed cost before anything else does.
  function _cloudDensityCap() {
    const tierCap =
      _activeTier === "minimal" || _activeTier === "lowpower" ? 1
      : _activeTier === "balanced" ? 2
      : 3;
    return Math.max(1, Math.min(tierCap, _cloudFpsCap));
  }

  function _applyEnvironmentState() {
    const snapshot = _normalizedEnvironmentState(_environmentState);
    const current = snapshot?.current || null;
    const hourly = snapshot?.hourly || [];
    const daily = snapshot?.daily || {};
    const hasData = !!(_environmentLayerVisible && snapshot && current);

    // B7.52 — environment is truly demand-built. The old path allocated a
    // 44×44 shell, three 96-segment cloud tori, wind vectors and multiple
    // additional meshes even when no weather/location data existed.
    if (!hasData) {
      // B7.61 — no snapshot, no sky: the honest unset state. Nothing is
      // invented; the group hides and the drift/animation state clears.
      _skyState = null;
      if (_objects.environmentGroup) _objects.environmentGroup.visible = false;
      return;
    }

    // B7.61 — one mapping, one snapshot: the sky the renderer draws is
    // derived from the same normalized state (same fetchedAt) that the
    // ENV strip renders, so the two surfaces can never disagree.
    _skyState = globalThis.LivingTimeSphereSky?.skyFromSnapshot?.(snapshot) || null;

    _buildEnvironmentLayerObjects();

    _applySpaceWeatherField(
      snapshot?.spaceWeather
      || null
    );
    if (!_objects.environmentGroup) return;
    _objects.environmentGroup.visible = true;

    const cloud = _clamp(_num(current.cloudCover ?? current.cloud_cover, 0), 0, 100);
    const humidity = _clamp(_num(current.humidity ?? current.relative_humidity_2m, 0), 0, 100);
    const windSpeed = Math.max(0, _num(current.windSpeed ?? current.wind_speed_10m, 0));
    const windDirection = _num(current.windDirection ?? current.wind_direction_10m, 0);
    const gusts = Math.max(0, _num(current.windGust ?? current.wind_gusts_10m, windSpeed));
    const precipitation = Math.max(0, _num(current.precipitation, 0));
    const pressure = _num(current.pressure ?? current.pressure_msl, 1013);
    const shortwave = Math.max(0, _num(current.solarRadiation ?? current.shortwave_radiation, 0));
    const tempC = _num(current.temperature ?? current.temperature_2m, 0);

    _runEnvironmentLayer("atmosphere", () => {
      const shellColor = new _THREE.Color(
        _temperatureColorHex(tempC)
      );

      shellColor.lerp(
        new _THREE.Color(0x82b9c5),
        0.72
      );

      // B7.61 — the shell's light follows the snapshot's is_day / cover:
      // clear noon stays bright teal, an overcast greys, night deepens.
      if (_skyState) {
        shellColor.lerp(
          new _THREE.Color(_skyState.light.shellTint),
          0.35
        );
      }

      _objects.environmentShell.material.color.copy(
        shellColor
      );

      /*
       * The shell is context, not fog. Even 100% cloud + humidity now stays
       * below ~0.11 opacity instead of washing the calendar blue. The
       * sky's light glow dims it further at night / under heavy cover.
       */
      _objects.environmentShell.material.opacity =
        (
          0.025
          + (cloud / 100) * 0.045
          + (humidity / 100) * 0.035
        )
        * (_skyState ? (0.55 + 0.45 * _skyState.light.glow) : 1)
        * _skyIntensityScale();

      if (_objects.environmentCompass) {
        _objects.environmentCompass.visible = true;
      }
    });

    _runEnvironmentLayer("clouds", () => {
      // B7.61 — bands are driven by the data-bound sky: each band's own
      // low/mid/high cover sets how many of its sub-tori are lit and how
      // opaque they burn; the light mode sets their colour. A band with
      // 0% cover is absent, not faint.
      if (!_skyState) return;

      const bands =
        _objects.environmentCloudBands?.children
        || [];

      const densityCap = _cloudDensityCap();

      _skyState.bands.forEach(
        (skyBand, index) => {
          const band = bands[index];
          if (!band) return;

          const litCount = Math.min(
            skyBand.density,
            densityCap
          );

          band.visible = skyBand.cover > 0;

          (band.children || []).forEach(
            (mesh, subIndex) => {
              const lit = subIndex < litCount;
              mesh.visible = lit;
              if (!lit) return;
              mesh.material.opacity =
                skyBand.opacity
                * (Number(mesh.userData?.opacityFactor) || 1)
                * _environmentGestureDim
                * _skyIntensityScale();
              mesh.material.color.setHex(
                _skyState.light.cloudColor
              );
            }
          );

          band.userData = {
            ...(band.userData || {}),
            type: "environment-cloud-band",
            cloudLevel: skyBand.level,
            cover: Math.round(skyBand.cover)
          };
        }
      );

      if (_objects.environmentCloudVeil) {
        const veil = _objects.environmentCloudVeil;
        veil.visible = _skyState.veilOpacity > 0.01;
        veil.material.opacity =
          _skyState.veilOpacity
          * _environmentGestureDim
          * _skyIntensityScale();
        veil.material.color.setHex(
          _skyState.light.cloudColor
        );
      }

      if (_objects.environmentCloudBands) {
        _objects.environmentCloudBands.userData = {
          type: "environment-cloud-shell",
          totalCover: Math.round(_skyState.totalCover),
          lightMode: _skyState.light.mode,
          driftRadiansPerSecond: _skyState.driftRadiansPerSecond
        };
      }
    });

    _runEnvironmentLayer("wind", () => {
      _objects.environmentWindVectors.rotation.y =
        (windDirection * Math.PI)
        / 180;

      const windScale =
        0.92
        + Math.min(
            1.25,
            windSpeed / 22
          );

      const gustStretch =
        1
        + Math.min(
            0.55,
            Math.max(
              0,
              gusts - windSpeed
            )
            / 28
          );

      _objects.environmentWindVectors.scale.set(
        windScale,
        1,
        gustStretch
      );

      if (
        _objects.environmentWindArrows?.material
      ) {
        _objects.environmentWindArrows.material.opacity =
          0.30
          + Math.min(
              0.42,
              windSpeed / 32
            );
      }

      _objects.environmentWindVectors.userData = {
        type: "environment-wind-field",
        speed: windSpeed,
        gusts,
        direction: windDirection
      };
    });

    _runEnvironmentLayer("temperature", () => {
      const color =
        _temperatureColorHex(tempC);

      _objects.environmentTemperatureArc.material.color.setHex(
        color
      );

      _objects.environmentTemperatureArc.material.opacity =
        0.30
        + Math.min(
            0.24,
            Math.abs(tempC - 16) / 65
          );

      const normalizedTemp =
        _clamp(
          (tempC + 10) / 50,
          0,
          1
        );

      const tempAngle =
        45
        + normalizedTemp
        * (Math.PI * 1.15 * 180 / Math.PI);

      const markerPosition =
        angleToXZ(
          tempAngle,
          1.075
        );

      if (
        _objects.environmentTemperatureMarker
      ) {
        _objects.environmentTemperatureMarker.position.set(
          markerPosition.x,
          0.018,
          markerPosition.z
        );

        _objects.environmentTemperatureMarker.material.color.setHex(
          color
        );

        _objects.environmentTemperatureMarker.userData = {
          type: "environment-temperature",
          temperatureC: tempC,
          normalized: normalizedTemp
        };
      }
    });

    _runEnvironmentLayer("pressure", () => {
      const pressureOffset =
        _clamp(
          (pressure - 1013) / 360,
          -0.045,
          0.045
        );

      _objects.environmentPressureRing.scale.setScalar(
        1 + pressureOffset
      );

      _objects.environmentPressureRing.material.opacity =
        0.24
        + Math.min(
            0.24,
            Math.abs(pressure - 1013) / 70
          );

      _objects.environmentPressureRing.userData = {
        type: "environment-pressure",
        pressure
      };
    });

    _runEnvironmentLayer("precipitation", () => {
      // B7.61 — precipitation reads as what the data says it is: the WMO
      // weather_code chooses the mode (rain = fine, fast, blue streaks;
      // snow = larger, slow, white motes), the measured rate sets the
      // intensity. No precipitation in the snapshot -> no particles.
      const skyPrecip = _skyState?.precipitation
        || { mode: precipitation > 0.02 ? "rain" : "none", intensity: 0, mm: precipitation };
      const active = skyPrecip.mode !== "none";

      _objects.environmentPrecip.visible =
        active;

      if (active) {
        const isSnow = skyPrecip.mode === "snow";
        _objects.environmentPrecip.material.color.setHex(
          isSnow ? 0xf4f8ff : 0x8ddcff
        );
        _objects.environmentPrecip.material.size =
          isSnow
            ? 0.02
            : (_isMobileWidth() ? 0.013 : 0.011);
        _objects.environmentPrecip.material.opacity =
          (
            0.15
            + skyPrecip.intensity * 0.55
          )
          * _environmentGestureDim;
      } else {
        _objects.environmentPrecip.material.opacity = 0;
      }

      _objects.environmentPrecip.userData = {
        type: "environment-precipitation",
        precipitation,
        mode: skyPrecip.mode,
        intensity: skyPrecip.intensity
      };
    });

    _objects.environmentGroup.userData = {
      type: "environment-field",
      cloudCover: cloud,
      humidity,
      windSpeed,
      windDirection,
      gusts,
      precipitation,
      pressure,
      temperatureC: tempC,
      solarRadiation: shortwave
    };

    _runEnvironmentLayer("radiation", () => {
      const dayStart = daily?.sunrise ? new Date(daily.sunrise).getTime() : NaN;
      const dayEnd = daily?.sunset ? new Date(daily.sunset).getTime() : NaN;
      let dayAngle = 0;
      if (Number.isFinite(dayStart) && Number.isFinite(dayEnd) && dayEnd > dayStart) {
        const progress = _clamp((Date.now() - dayStart) / (dayEnd - dayStart), 0, 1);
        dayAngle = progress * Math.PI * 2;
      }
      _objects.environmentTerminator.rotation.z = dayAngle;
      _objects.environmentTerminator.material.opacity =
        0.18
        + Math.min(
            0.28,
            shortwave / 1800
          );

      if (_objects.pointLight) {
        _objects.pointLight.intensity =
          0.82
          + Math.min(
              0.92,
              shortwave / 620
            );
      }

      /*
       * Do not make the global haze carry weather state. The Environment Field
       * has its own shell now, which keeps the rest of the Observatory clean.
       */
    });

    _runEnvironmentLayer("airQuality", () => {});
    _runEnvironmentLayer("spaceWeather", () => {});
  }

  const _environmentController = {
    initialize(environmentState) {
      Object.keys(_environmentLayerEnabled).forEach(layer => {
        _environmentLayerEnabled[layer] = true;
      });
      _environmentState = _normalizedEnvironmentState(environmentState || EMPTY_ENVIRONMENT_STATE);
      _environmentDiagnostics = [];
      _applyEnvironmentState();
      _updateLocationSeasonRing(_selectedSeasonAngle);
    },
    update(environmentState) {
      _environmentState = _normalizedEnvironmentState(environmentState || EMPTY_ENVIRONMENT_STATE);
      _applyEnvironmentState();
      _updateLocationSeasonRing(_selectedSeasonAngle);
    },
    setLayerVisibility(layerName, visible) {
      if (layerName === "environment") {
        _environmentLayerVisible = !!visible;
      } else if (Object.prototype.hasOwnProperty.call(_environmentLayerEnabled, layerName)) {
        _environmentLayerEnabled[layerName] = !!visible;
      }
      _applyEnvironmentState();
    },
    dispose() {
      _environmentState = EMPTY_ENVIRONMENT_STATE;
      _environmentLayerVisible = true;
      _environmentDiagnostics = [];
      Object.keys(_environmentLayerEnabled).forEach(layer => {
        _environmentLayerEnabled[layer] = true;
      });
      if (_objects.environmentGroup) _objects.environmentGroup.visible = false;
    },
    diagnostics() {
      return {
        layerEnabled: { ..._environmentLayerEnabled },
        issues: _environmentDiagnostics.slice(0),
      };
    },
  };

  function buildPassageTube(startAngle, endAngle) {
    if (!_THREE) return null;
    const THREE = _THREE;
    const mat   = globalThis.LivingTimeSphereM;
    const r     = mat.SIZES.passageArc;

    let sweep = endAngle - startAngle;
    if (sweep <= 0) sweep += 360;
    if (sweep > 360) sweep = 360;

    const steps = Math.max(Math.round(sweep * 1.5), 12);
    const pts   = [];
    for (let i = 0; i <= steps; i++) {
      const angle = startAngle + (i / steps) * sweep;
      const { x, z } = angleToXZ(angle, r);
      pts.push(new THREE.Vector3(x, 0, z));
    }

    // Close gap cleanly
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const geo   = new THREE.TubeGeometry(curve, steps * 2, mat.SIZES.tubeRadius * 1.5, 6, false);
    const m     = new THREE.MeshStandardMaterial({
      color:     mat.COLORS.passage,
      emissive:  mat.COLORS.passageGlow,
      emissiveIntensity: mat.EMISSIVE.passage,
      transparent: true,
      opacity:   mat.OPACITY.passage,
      roughness: 0.5,
    });
    return new THREE.Mesh(geo, m);
  }

  function buildSolarProgressArc(startAngle, endAngle) {
    if (!_THREE) return null;
    const THREE = _THREE;
    const mat = globalThis.LivingTimeSphereM;
    const r = mat.SIZES.solarAxis;
    let sweep = endAngle - startAngle;
    if (sweep < 0) sweep += 360;
    const steps = Math.max(16, Math.round(Math.abs(sweep)));
    const tilt = 23.5 * Math.PI / 180;
    const pts = [];
    for (let i = 0; i <= steps; i += 1) {
      const angle = startAngle + (i / steps) * sweep;
      const rad = (angle * Math.PI) / 180;
      pts.push(new THREE.Vector3(
        r * Math.sin(tilt) * Math.cos(rad),
        r * Math.cos(tilt) * Math.cos(rad),
        r * Math.sin(rad)
      ));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, new THREE.LineDashedMaterial({
      color: 0xffe7a8,
      transparent: true,
      opacity: 0.7,
      dashSize: 0.03,
      gapSize: 0.02,
      depthWrite: false,
    }));
  }

  function buildSpiralPath(spiralYears) {
    if (!_THREE || !spiralYears?.length) return null;
    const THREE = _THREE;
    const mat   = globalThis.LivingTimeSphereM;

    const pts = spiralYears.map(y => {
      const r = mat.SIZES.spiralInner + (mat.SIZES.spiralOuter - mat.SIZES.spiralInner) * y.yearSpiralRadius;
      const { x, z } = angleToXZ(y.yearSpiralAngle % 360, r);
      // Lift each year slightly in Y to create a true 3D spiral
      const yOff = (y.yearSpiralRadius - 0.5) * 0.25;
      return new THREE.Vector3(x, yOff, z);
    });
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const m   = new THREE.LineBasicMaterial({
      color:       mat.COLORS.spiral,
      transparent: true,
      opacity:     mat.OPACITY.spiral,
      depthWrite:  false,
    });
    return new THREE.Line(geo, m);
  }

  function _focusFromAngle(angleDeg, radius, mode) {
    const { x, z } = angleToXZ(angleDeg, radius);
    const theta = Math.atan2(x, z);
    const targetScale = mode === "today" ? 0.32 : mode === "pattern" ? 0.18 : 0.12;
    return {
      theta,
      target: {
        x: x * targetScale,
        y: mode === "years" ? 0.04 : 0,
        z: z * targetScale,
      },
    };
  }

  function _resolveCameraFocus(model, spiral, viewMode, selectedYear) {
    const mat = globalThis.LivingTimeSphereM;
    const selected = model?.selectedPatternPosition || model?.todayPatternPosition || null;
    if (viewMode === "years") {
      const match = spiral?.years?.find(year => year.year === selectedYear);
      if (match) {
        const r = mat.SIZES.spiralInner + (mat.SIZES.spiralOuter - mat.SIZES.spiralInner) * match.yearSpiralRadius;
        const focus = _focusFromAngle(match.yearSpiralAngle % 360, r, "years");
        focus.target.y = (match.yearSpiralRadius - 0.5) * 0.18;
        return focus;
      }
      return null;
    }

    if (viewMode === "passage" && model?.passage) {
      let sweep = model.passage.endAngle - model.passage.startAngle;
      if (sweep <= 0) sweep += 360;
      const midAngle = (model.passage.startAngle + sweep / 2) % 360;
      return _focusFromAngle(midAngle, mat.SIZES.passageArc, "passage");
    }

    const dayAngle = selected?.dayOfPatternYear != null
      ? globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(selected.dayOfPatternYear)
      : (model?.currentPatternAngle ?? model?.patternAngle ?? 0);
    return _focusFromAngle(dayAngle, mat.SIZES.patternRing, viewMode);
  }

  function _syncCameraFocus(model, spiral, selectedYear, animated) {
    const focus = _resolveCameraFocus(model, spiral, _viewMode, selectedYear);
    const focusKey = JSON.stringify({
      mode: _viewMode,
      year: selectedYear,
      theta: focus?.theta != null ? Number(focus.theta.toFixed(4)) : null,
      x: focus?.target?.x != null ? Number(focus.target.x.toFixed(4)) : null,
      y: focus?.target?.y != null ? Number(focus.target.y.toFixed(4)) : null,
      z: focus?.target?.z != null ? Number(focus.target.z.toFixed(4)) : null,
    });
    if (focusKey === _lastCameraFocusKey) return;
    _lastCameraFocusKey = focusKey;
    globalThis.LivingTimeSphereCamera.setMode(_viewMode, performance.now(), animated !== false, focus || undefined);
  }

  function _applySemanticVisibility(vl, semanticState) {
    const band = semanticState?.band || "medium";
    const semanticVisibility = semanticState?.visibility || {};
    if (_objects.dayNodes) _objects.dayNodes.visible = !!vl.pattern && vl.exactDays !== false && semanticVisibility.exactDays !== false;
    if (_objects.dayTicks) {
      _objects.dayTicks.visible = !!vl.pattern && vl.exactDays !== false;
      if (_objects.dayTicks.material) {
        _objects.dayTicks.material.opacity = band === "far" ? 0.5 : band === "medium" ? 0.7 : band === "near" ? 0.85 : 0.95;
      }
    }
    if (_objects.shabbatNodes) _objects.shabbatNodes.visible = !!vl.pattern && band !== "far";
    if (_objects.weekGates) _objects.weekGates.visible = !!vl.pattern && vl.weekGates !== false && semanticVisibility.weekGates !== false;
    if (_objects.weekDividers) _objects.weekDividers.visible = !!vl.pattern && vl.weekGates !== false && semanticVisibility.weekGates !== false;
    if (_objects.calendarWeekArcs) _objects.calendarWeekArcs.visible = !!vl.pattern;
    if (_objects.yearGateIntercalaryBridge) _objects.yearGateIntercalaryBridge.visible = !!vl.pattern;
    if (_objects.dayNodes?.material && semanticState?.dayNodeOpacity != null) {
      _objects.dayNodes.material.opacity = semanticState.dayNodeOpacity;
    }
    if (_objects.solarTodayMarker && band === "far") _objects.solarTodayMarker.visible = false;
    if (_objects.solarSelectedMarker && band === "far") _objects.solarSelectedMarker.visible = false;
    // Sphere cure (Dec 18, 2026, Fault 6, Aaron's option (a)):
    // the Solar Axis and its progress arc are band-gated like
    // their sibling markers above — off at the far band, on in
    // medium/near — so the dashed diagonal no longer spans
    // every wide shot. The axis's own season anchors share
    // the gate; todayCenterLine is a different mark and stands.
    if (_objects.solarAxis && band === "far") _objects.solarAxis.visible = false;
    if (_objects.seasonMarkers && band === "far") _objects.seasonMarkers.visible = false;
    if (_objects.solarProgressGroup && band === "far") _objects.solarProgressGroup.visible = false;
    if (_objects.lunarSelectedMarker && band === "far") _objects.lunarSelectedMarker.visible = false;
  }


  // B7.60 — overhead (top-view) detection from the live camera elevation.
  // The tilted-view day rail collapses overhead, so the effective day-label
  // mode and the label manager both gate on this. It only ever reads camera
  // state; preference state is never written back (B7.58.5 ownership holds).
  function _cameraOverhead() {
    const phi = Number(globalThis.LivingTimeSphereCamera?.getState?.()?.phi);
    if (!Number.isFinite(phi)) return false;
    const zoom = globalThis.LivingTimeSphereSemanticZoom;
    if (typeof zoom?.isOverheadPhi === "function") return !!zoom.isOverheadPhi(phi);
    return Math.abs(phi - Math.PI / 2) <= 0.35;
  }

  // === B7.58.5 — AUTO DISCLOSURE OWNERSHIP START ===
  // Raw preference:
  //   key      = camera-aware Auto
  //   all      = explicit Reveal All
  //   selected = explicit selected-only
  //   hidden   = explicit hidden
  //
  // Camera semantic zoom may change the EFFECTIVE day presentation, but it
  // must never write that transient result back into _dayLabelMode.
  function _normalizeDayLabelPreference(value, fallback = "key") {
    const mode = String(value || "").trim().toLowerCase();
    // "window" is the days-visibility law's near-band effective
    // mode (Dec 6, 2026): it normalizes so the semantic result
    // can flow through, but it is never a stored preference —
    // _effectiveDayLabelMode's branch below treats anything that
    // is not all/selected/hidden as Auto, so a "window" arriving
    // as a preference simply means Auto, exactly as "key" does.
    return ["key", "all", "selected", "hidden", "window"].includes(mode)
      ? mode
      : fallback;
  }

  function _resolveDayLabelPreference(candidate = "key") {
    let uiPreference = null;
    try {
      uiPreference =
        globalThis.LivingTimeSphereUi
          ?.getState?.()
          ?.dayLabelMode;
    } catch {
      uiPreference = null;
    }

    return _normalizeDayLabelPreference(
      uiPreference
      || candidate
      || _dayLabelMode
      || "key"
    );
  }

  function _effectiveDayLabelMode() {
    const preference =
      _normalizeDayLabelPreference(
        _dayLabelMode,
        "key"
      );

    let mode;

    if (
      preference === "all"
      || preference === "selected"
      || preference === "hidden"
    ) {
      mode = preference;
    } else if (_lastSemanticDistance == null) {
      /*
       * Cold-start protection:
       * Before the real 3D camera has produced a semantic distance, UI-level
       * camera state may still be provisional. Auto starts in the lightweight
       * key-day presentation instead of materializing the complete 364 labels.
       */
      mode = "key";
    } else {
      mode = _normalizeDayLabelPreference(
        _semanticZoomState?.dayLabelMode,
        "key"
      );
    }

    /*
     * B7.60 — overhead cap: near top-down the canonical rail compresses
     * into unreadable piles, so an "all" presentation (DETAIL band or
     * explicit Reveal All) collapses to the key presentation while the
     * camera is overhead. The stored preference is untouched; tilting
     * away from the top view restores it.
     */
    if (mode === "all" && _cameraOverhead()) {
      return "key";
    }

    return mode;
  }
  // === B7.58.5 — AUTO DISCLOSURE OWNERSHIP END ===

  function _syncSemanticZoomFromCamera(force = false) {
    const next = _resolveSemanticZoomFromCamera();
    if (!next) return false;
    _lastSemanticDistance = next.distance ?? null;
    _lastSemanticSourceType = next.sourceType || "unknown";
    const changed = force
      || !_semanticZoomState
      || next.band !== _semanticZoomState.band
      || !!next.overhead !== !!_semanticZoomState.overhead
      || next.dayLabelMode !== _semanticZoomState.dayLabelMode
      || next.dayLabelWindow !== _semanticZoomState.dayLabelWindow
      || next.country !== _semanticZoomState.country
      || next.moonLabelMode !== _semanticZoomState.moonLabelMode
      || next.maxConnections !== _semanticZoomState.maxConnections
      || next.dayNodeOpacity !== _semanticZoomState.dayNodeOpacity
      || !!next.visibility?.exactDays !== !!_semanticZoomState.visibility?.exactDays
      || !!next.visibility?.weekGates !== !!_semanticZoomState.visibility?.weekGates;
    const overheadFlipped =
      !!_semanticZoomState
      && !!next.overhead !== !!_semanticZoomState.overhead;
    if (!changed) return false;
    _previousSemanticBand = _activeSemanticBand || _semanticZoomState?.band || null;
    _semanticZoomState = next;
    _activeSemanticBand = next.band;
    _lastSemanticTransitionThreshold = next.transitionThreshold ?? null;
    const explicitMoonLabelMode = _moonLabelMode === "all" || _moonLabelMode === "selected";
    if (!explicitMoonLabelMode) _moonLabelMode = next.moonLabelMode || _moonLabelMode;
    // B7.58.5 — do not mutate _dayLabelMode here.
    // next.dayLabelMode is an effective camera LOD decision, not user intent.
    _applySemanticVisibility(_visibleLayers || {}, next);
    _buildConnections();
    _moonLabelManager?.markDirty();
    globalThis.LivingTimeSphereAnimation.markDirty();
    if (overheadFlipped) {
      /*
       * B7.60.2 — re-run the day-numeral gate against the settled
       * overhead state. Label updates are throttled to 500 ms and the
       * preset tween crosses the overhead threshold only near its end;
       * on surfaces where frames stop when the tween stops, the last
       * executed evaluation can be a mid-transition one whose tilted
       * rail would otherwise persist over the top-down scene. Schedule
       * the same forced settle refresh the gesture path uses.
       * Visibility governance only: no camera, geometry or label moves.
       */
      if (_labelSettleTimer) { clearTimeout(_labelSettleTimer); _labelSettleTimer = null; }
      _labelSettleTimer = setTimeout(() => {
        _lastLabelProjectionKey = "";
        _updateMoonLabels(_viewMode, performance.now(), true);
        globalThis.LivingTimeSphereAnimation?.markDirty?.();
      }, 90);
    }
    return true;
  }

  function _connectionPoint(id) {
    if (!id) return null;
    if (id === "core" || id === "passageMidpoint") return new _THREE.Vector3(0, 0, 0);
    if (id === "today") return _objects.todayMarker?.position?.clone?.() || null;
    if (id === "lunar") return _objects.lunarMarker?.position?.clone?.() || null;
    if (id === "lunar-selected") return _objects.lunarSelectedMarker?.position?.clone?.() || _objects.lunarMarker?.position?.clone?.() || null;
    if (id === "equinox") return _objects.equinoxGate?.position?.clone?.() || null;
    if (id === "yearGate") return _objects.yearGate?.position?.clone?.() || null;
    if (id === "solar-selected") return _objects.solarSelectedMarker?.position?.clone?.() || _objects.solarTodayMarker?.position?.clone?.() || null;
    const weekGateMatch = /^weekgate-(\d+)$/.exec(id);
    if (weekGateMatch) {
      const dayOfYear = clamp(Number(weekGateMatch[1]), 1, 364);
      const boundaryAngle = (dayOfYear / 364) * 360;
      const point = angleToXZ(boundaryAngle, globalThis.LivingTimeSphereM.SIZES.patternRing * 1.04);
      return new _THREE.Vector3(point.x, 0.004, point.z);
    }
    const yearMatch = /^year-(\d+)$/.exec(id);
    if (yearMatch) {
      const marker = (_objects.spiralMarkers || []).find(item => item?.name === `year-${yearMatch[1]}`);
      return marker?.position?.clone?.() || null;
    }
    const dayMatch = /^day-(\d+)$/.exec(id);
    if (dayMatch) {
      const angle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(Number(dayMatch[1]));
      const point = angleToXZ(angle, globalThis.LivingTimeSphereM.SIZES.patternRing);
      return new _THREE.Vector3(point.x, 0.006, point.z);
    }
    return null;
  }

  function _resolveLunarAngleForSelected(selected, fallbackAngle = 0) {
    if (selected?.lunarCyclePosition != null) {
      const p = Number(selected.lunarCyclePosition);
      if (Number.isFinite(p)) return ((((p % 1) + 1) % 1) * 360);
    }
    const selectedPhase = String(selected?.lunarPhase || "").toLowerCase();
    if (selectedPhase.includes("new")) return 0;
    if (selectedPhase.includes("first quarter")) return 90;
    if (selectedPhase.includes("full")) return 180;
    if (selectedPhase.includes("last quarter")) return 270;
    return Number.isFinite(Number(fallbackAngle)) ? Number(fallbackAngle) : 0;
  }

  function _positionOnSolarAxis(angleDeg, radius) {
    const tilt = 23.5 * Math.PI / 180;
    const rad = (Number(angleDeg || 0) * Math.PI) / 180;
    return {
      x: radius * Math.sin(tilt) * Math.cos(rad),
      y: radius * Math.cos(tilt) * Math.cos(rad),
      z: radius * Math.sin(rad),
    };
  }

  function _positionOnLunarOrbit(angleDeg, radius) {
    const tiltAngle = 0.09;
    const { x, z } = angleToXZ(angleDeg, radius);
    const y = z * Math.sin(tiltAngle);
    return { x, y, z: z * Math.cos(tiltAngle) };
  }

  function _dayNodeVisibilitySet(band, selectedDayOfYear, todayDayOfYear) {
    const set = new Set();
    const add = value => {
      const n = Number(value);
      if (!Number.isFinite(n)) return;
      set.add(_clamp(Math.round(n), 1, 364));
    };
    const addWindow = (center, radius) => {
      const c = Number(center);
      if (!Number.isFinite(c)) return;
      for (let d = Math.round(c) - radius; d <= Math.round(c) + radius; d += 1) {
        if (d >= 1 && d <= 364) set.add(d);
      }
    };
    const addMoonDays = moon => {
      const m = Number(moon);
      if (!Number.isFinite(m) || m < 1 || m > 13) return;
      const start = (m - 1) * 28 + 1;
      for (let d = start; d < start + 28; d += 1) set.add(d);
    };
    const selectedDay = Number.isFinite(Number(selectedDayOfYear)) ? Number(selectedDayOfYear) : null;
    const todayDay = Number.isFinite(Number(todayDayOfYear)) ? Number(todayDayOfYear) : null;
    add(selectedDay);
    add(todayDay);
    if (band === "far") {
      for (let moon = 1; moon <= 13; moon += 1) add(((moon - 1) * 28) + 1);
      return set;
    }
    const focusDay = selectedDay ?? todayDay ?? 1;
    const focusMoon = Math.floor((focusDay - 1) / 28) + 1;
    if (band === "medium") {
      addMoonDays(focusMoon);
      for (let moon = 1; moon <= 13; moon += 1) {
        [1, 7, 14, 21, 28].forEach(day => add(((moon - 1) * 28) + day));
      }
      addWindow(focusDay, 6);
      return set;
    }
    if (band === "near") {
      addMoonDays(focusMoon);
      addMoonDays(focusMoon - 1 < 1 ? 13 : focusMoon - 1);
      addMoonDays(focusMoon + 1 > 13 ? 1 : focusMoon + 1);
      addWindow(focusDay, 14);
      return set;
    }
    addWindow(focusDay, 7);
    const weekStart = Math.floor(((focusDay - 1) % 28) / 7) * 7 + ((focusMoon - 1) * 28) + 1;
    for (let d = weekStart; d < weekStart + 7; d += 1) add(d);
    return set;
  }

  function _applyDayNodeVisibility(band, selectedDayOfYear, todayDayOfYear) {
    if (!_objects.dayNodes?.geometry || !_dayNodeBasePositions) {
      _dayNodeVisibleCount = 0;
      return;
    }
    const visibleDays = _dayNodeVisibilitySet(band, selectedDayOfYear, todayDayOfYear);
    const key = `${band}|${selectedDayOfYear || "x"}|${todayDayOfYear || "x"}`;
    if (key === _dayNodeVisibleKey && _dayNodeVisibleCount > 0) return;
    const attr = _objects.dayNodes.geometry.getAttribute("position");
    if (!attr?.array) return;
    const arr = attr.array;
    let writeIndex = 0;
    for (let day = 1; day <= 364; day += 1) {
      if (!visibleDays.has(day)) continue;
      const src = (day - 1) * 3;
      const dst = writeIndex * 3;
      arr[dst] = _dayNodeBasePositions[src];
      arr[dst + 1] = _dayNodeBasePositions[src + 1];
      arr[dst + 2] = _dayNodeBasePositions[src + 2];
      writeIndex += 1;
    }
    attr.needsUpdate = true;
    _objects.dayNodes.geometry.setDrawRange(0, writeIndex);
    _dayNodeVisibleCount = writeIndex;
    _dayNodeVisibleKey = key;
  }

  function _connectionTypeForId(id) {
    if (!id) return "unknown";
    if (id === "core") return "core";
    if (id === "today") return "today";
    if (id === "lunar" || id === "lunar-selected") return "lunar";
    if (id === "solar-selected") return "solar";
    if (id === "yearGate") return "year-gate";
    if (id === "equinox") return "equinox";
    if (/^day-/.test(id)) return "day";
    if (/^weekgate-/.test(id)) return "week-gate";
    if (/^year-/.test(id)) return "year";
    return "unknown";
  }

  function _temporalComparisonArcPoints(connection, from, to) {
    if (!/^selected-today-/.test(String(connection?.id || ""))) return [from, to];
    const selectedDay = Number(/^day-(\d+)$/.exec(String(connection.sourceMarkerId || ""))?.[1]);
    const todayDay = Number(_model?.todayPatternPosition?.dayOfPatternYear);
    if (!Number.isFinite(selectedDay) || !Number.isFinite(todayDay)) return [from, to];
    const temporalArc = globalThis.LivingTimeSphereTemporal?.comparisonArcSamples?.(selectedDay, todayDay);
    const startDeg = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(selectedDay);
    const endDeg = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(todayDay);
    const deltaDeg = ((endDeg - startDeg + 540) % 360) - 180;
    const baseRadius = globalThis.LivingTimeSphereM.SIZES.patternRing;
    const fallbackSegments = Math.max(18, Math.min(64, Math.ceil(Math.abs(deltaDeg) / 4)));
    const samples = temporalArc?.samples || Array.from({ length: fallbackSegments + 1 }, (_, index) => {
      const progress = index / fallbackSegments;
      const lift = Math.sin(progress * Math.PI);
      return { angle: startDeg + deltaDeg * progress, radiusScale: 1.012 + lift * 0.045, lift };
    });
    return samples.map(sample => {
      const point = angleToXZ(sample.angle, baseRadius * sample.radiusScale);
      return new _THREE.Vector3(point.x, 0.012 + sample.lift * 0.11, point.z);
    });
  }

  function _buildConnections() {
    if (!_objects.connectionGroup) return;
    _connectionDiagnostics = [];
    _connectionVisibleCount = 0;
    _lastSpiralGeometryKey = "";
    _lastPassageGeometryKey = "";
    _spiralMarkerAnchors = [];
    _disposeGroupChildren(_objects.connectionGroup);
    if (!Array.isArray(_connectionRegistry) || !_connectionRegistry.length) return;
    if (!_visibleLayers.connections) {
      _connectionDiagnostics = _connectionRegistry.map(connection => ({
        id: connection.id,
        sourceId: connection.sourceMarkerId || null,
        sourceType: _connectionTypeForId(connection.sourceMarkerId),
        targetId: connection.targetMarkerId || null,
        targetType: _connectionTypeForId(connection.targetMarkerId),
        relationType: connection.relationship || connection.type || "unspecified",
        visible: false,
        hiddenReason: "connections-layer-off",
      }));
      return;
    }
    const mat = globalThis.LivingTimeSphereM;
    const band = _semanticZoomState?.band || "medium";
    const budget = Number(_semanticZoomState?.maxConnections || 0);
    const visibleCandidates = _connectionRegistry
      .filter(connection => connection.visible !== false)
      .filter(connection => !connection.semanticBands || connection.semanticBands.includes(band))
      .sort((a, b) => (Number(b.priority || 0) - Number(a.priority || 0)) || String(a.id).localeCompare(String(b.id)));
    const limited = budget > 0 ? visibleCandidates.slice(0, budget) : visibleCandidates;
    const visibleIds = new Set(limited.map(connection => connection.id));
    _connectionRegistry.forEach(connection => {
      if (connection.visible === false) {
        _connectionDiagnostics.push({
          id: connection.id,
          sourceId: connection.sourceMarkerId || null,
          sourceType: _connectionTypeForId(connection.sourceMarkerId),
          targetId: connection.targetMarkerId || null,
          targetType: _connectionTypeForId(connection.targetMarkerId),
          relationType: connection.relationship || connection.type || "unspecified",
          visible: false,
          hiddenReason: "connection-hidden-by-registry",
        });
        return;
      }
      if (connection.semanticBands && !connection.semanticBands.includes(band)) {
        _connectionDiagnostics.push({
          id: connection.id,
          sourceId: connection.sourceMarkerId || null,
          sourceType: _connectionTypeForId(connection.sourceMarkerId),
          targetId: connection.targetMarkerId || null,
          targetType: _connectionTypeForId(connection.targetMarkerId),
          relationType: connection.relationship || connection.type || "unspecified",
          visible: false,
          hiddenReason: `semantic-band-${band}`,
        });
        return;
      }
      if (!visibleIds.has(connection.id)) {
        _connectionDiagnostics.push({
          id: connection.id,
          sourceId: connection.sourceMarkerId || null,
          sourceType: _connectionTypeForId(connection.sourceMarkerId),
          targetId: connection.targetMarkerId || null,
          targetType: _connectionTypeForId(connection.targetMarkerId),
          relationType: connection.relationship || connection.type || "unspecified",
          visible: false,
          hiddenReason: "connection-budget",
        });
      }
    });
    limited.forEach(connection => {
      const from = _connectionPoint(connection.sourceMarkerId);
      const to = _connectionPoint(connection.targetMarkerId);
      if (!from || !to) {
        _connectionDiagnostics.push({
          id: connection.id,
          sourceId: connection.sourceMarkerId || null,
          sourceType: _connectionTypeForId(connection.sourceMarkerId),
          targetId: connection.targetMarkerId || null,
          targetType: _connectionTypeForId(connection.targetMarkerId),
          relationType: connection.relationship || connection.type || "unspecified",
          visible: false,
          hiddenReason: !from ? "missing-source-anchor" : "missing-target-anchor",
        });
        return;
      }
      const points = _temporalComparisonArcPoints(connection, from, to);
      const geometry = new _THREE.BufferGeometry().setFromPoints(points);
      const material = new _THREE.LineDashedMaterial({
        color: connection.selected ? mat.COLORS.todayHalo : 0xe7e1c8,
        transparent: true,
        opacity: connection.selected ? 0.88 : Math.max(0.22, connection.style?.opacity || 0.48),
        dashSize: connection.style?.strokeDasharray ? 0.04 : 0.12,
        gapSize: connection.style?.strokeDasharray ? 0.03 : 0.001,
        depthWrite: false,
      });
      const line = new _THREE.Line(geometry, material);
      line.computeLineDistances();
      line.name = `connection-${connection.id}`;
      _objects.connectionGroup.add(line);
      _connectionVisibleCount += 1;
      _connectionDiagnostics.push({
        id: connection.id,
        sourceId: connection.sourceMarkerId || null,
        sourceType: _connectionTypeForId(connection.sourceMarkerId),
        targetId: connection.targetMarkerId || null,
        targetType: _connectionTypeForId(connection.targetMarkerId),
        relationType: connection.relationship || connection.type || "unspecified",
        visible: true,
        hiddenReason: "rendered",
      });
    });
  }

  function _applyLayerVisibility(vl, semanticState = _semanticZoomState) {
    if (!_objects || !vl) return;
    if (_objects.patternRing)  _objects.patternRing.visible  = !!vl.pattern;
    if (_objects.moonDividers) _objects.moonDividers.visible = !!vl.pattern;
    if (_objects.moonSectorRails) _objects.moonSectorRails.visible = !!vl.pattern;
    if (_objects.moonIdentityMarkers) _objects.moonIdentityMarkers.visible = !!vl.pattern;
    if (_objects.moonIdentityDetails) _objects.moonIdentityDetails.visible = !!vl.pattern;
    if (_objects.moonIdentityNumbers) _objects.moonIdentityNumbers.visible = !!vl.pattern;
    // Armillary face: the band, script rim, gearwork, and Moon
    // medallions ARE the Pattern rail's dressing, so they follow
    // the pattern layer; the cage and globe are the instrument's
    // frame and stay, as a mount stays when a layer is lifted.
    if (_objects.armillaryBand) _objects.armillaryBand.visible = !!vl.pattern;
    if (_objects.armillaryScriptBand) _objects.armillaryScriptBand.visible = !!vl.pattern;
    if (_objects.armillaryGearsGroup) _objects.armillaryGearsGroup.visible = !!vl.pattern;
    if (_objects.armillaryMedallionsGroup) _objects.armillaryMedallionsGroup.visible = !!vl.pattern;
    if (_objects.armillaryRecordGroup) _objects.armillaryRecordGroup.visible = !!vl.pattern;
    _applySemanticVisibility(vl, semanticState || { band: "medium", visibility: {} });
    if (_objects.yearGate)     _objects.yearGate.visible     = !!vl.pattern;
    if (_objects.todayLineGroup) _objects.todayLineGroup.visible = true;
    if (_objects.lunarOrbit)   _objects.lunarOrbit.visible   = !!vl.lunar;
    if (_objects.lunarMarker)  _objects.lunarMarker.visible  = !!vl.lunar;
    if (_objects.planetaryGroup) _objects.planetaryGroup.visible = vl.planets !== false;
    // Fault 6 (Dec 18, 2026): the axis, its season anchors,
    // and the progress arc share one band gate with their
    // sibling solar markers — the solar layer AND a band
    // nearer than far. Options (b) shorten and (c) fade are
    // held for Aaron's word.
    const solarBand = (semanticState || _semanticZoomState)?.band || "medium";
    const solarBandOn = !!vl.solar && solarBand !== "far";
    if (_objects.solarAxis)    _objects.solarAxis.visible    = solarBandOn;
    if (_objects.seasonMarkers)_objects.seasonMarkers.visible = solarBandOn;
    if (_objects.solarProgressGroup) _objects.solarProgressGroup.visible = solarBandOn;
    if (_objects.spiralGroup)  _objects.spiralGroup.visible  = !!(vl.spiral || vl.markers);
    if (_objects.passageGroup) _objects.passageGroup.visible = !!vl.passage;
    if (_objects.equinoxGate)  _objects.equinoxGate.visible  = !!vl.passage || !!vl.markers;
    if (_objects.activeMoonGroup) _objects.activeMoonGroup.visible = !!vl.pattern;
    if (_objects.connectionGroup) _objects.connectionGroup.visible = !!vl.connections;
    _environmentController.setLayerVisibility("environment", !!vl.environment);
    _environmentController.update(_environmentState);
  }

  function _queueSceneRepair(reason = "scene-repair-requested") {
    if (_sceneRepairQueued) return;
    if (!_initialized || !_scene || !_model) return;
    _sceneRepairQueued = true;
    _sceneRepairRaf = requestAnimationFrame(() => {
      _sceneRepairRaf = 0;
      _sceneRepairQueued = false;
      if (!_initialized || !_scene || !_model) return;
      const readiness = _validateSceneReadiness({ requireFirstFrame: true });
      if (readiness?.ready) return;
      try {
        updateScene(_model, _spiral, _selectedYear, _visibleLayers, _viewMode, _moonLabelMode, _moonLabelDistance, _dayLabelMode, _connectionRegistry, _motionMode, _semanticZoomState);
        globalThis.LivingTimeSphereAnimation.markDirty();
      } catch (error) {
        console.warn(`[LivingTimeSphere] Deferred scene repair failed (${reason}).`, error);
      }
    });
  }

  function _applyModeVisibilityOverrides(vl = _visibleLayers) {
    if (_viewMode === "today") {
      if (_objects.spiralPath) _objects.spiralPath.visible = false;
      if (_objects.recurrenceGroup) _objects.recurrenceGroup.visible = false;
    } else if (_viewMode === "passage") {
      if (_objects.spiralPath) _objects.spiralPath.visible = false;
    } else if (_viewMode === "pattern") {
      if (_objects.lunarMarker) _objects.lunarMarker.visible = false;
      if (_objects.lunarSelectedMarker) _objects.lunarSelectedMarker.visible = false;
      if (_objects.solarAxis) _objects.solarAxis.visible = false;
      if (_objects.solarSelectedMarker) _objects.solarSelectedMarker.visible = false;
      if (_objects.solarTodayMarker) _objects.solarTodayMarker.visible = false;
      if (_objects.solarProgressGroup) _objects.solarProgressGroup.visible = false;
      if (_objects.seasonMarkers) _objects.seasonMarkers.visible = false;
      if (_objects.spiralPath) _objects.spiralPath.visible = false;
    }

  }

  function setLayerVisibility(layerName, visible) {
    if (!_initialized || !_scene || !_model) return false;
    if (!layerName || !Object.prototype.hasOwnProperty.call(_visibleLayers, layerName)) return false;
    const t0 = performance.now();
    const nextVisible = !!visible;
    if (_visibleLayers[layerName] === nextVisible) return true;
    _visibleLayers = { ..._visibleLayers, [layerName]: nextVisible };
    _countLifecycle("layerVisibilityUpdateCount");
    _lastLayerUpdateType = "layer-visibility-update";
    _applyLayerVisibility(_visibleLayers, _semanticZoomState);
    _applyModeVisibilityOverrides(_visibleLayers);
    const readiness = _validateSceneReadiness({ requireFirstFrame: true });
    if (!readiness?.ready) {
      _queueSceneRepair("layer-visibility");
    }
    _lastLayerUpdateMs = Math.max(0, performance.now() - t0);
    _markLayerToggle(layerName, _lastLayerUpdateMs);
    globalThis.LivingTimeSphereAnimation.markDirty();
    return true;
  }

  function setLayerStates(nextLayerState) {
    if (!_initialized || !_scene || !_model || !nextLayerState || typeof nextLayerState !== "object") return false;
    const t0 = performance.now();
    const merged = { ..._visibleLayers };
    let changed = false;
    Object.keys(nextLayerState).forEach(layerName => {
      if (!Object.prototype.hasOwnProperty.call(merged, layerName)) return;
      const value = !!nextLayerState[layerName];
      if (merged[layerName] !== value) {
        merged[layerName] = value;
        changed = true;
      }
    });
    if (!changed) return true;
    _visibleLayers = merged;
    _countLifecycle("layerVisibilityUpdateCount");
    _lastLayerUpdateType = "layer-visibility-batch-update";
    _applyLayerVisibility(_visibleLayers, _semanticZoomState);
    _applyModeVisibilityOverrides(_visibleLayers);
    const readiness = _validateSceneReadiness({ requireFirstFrame: true });
    if (!readiness?.ready) {
      _queueSceneRepair("layer-batch-visibility");
    }
    _lastLayerUpdateMs = Math.max(0, performance.now() - t0);
    _markLayerToggle("batch", _lastLayerUpdateMs);
    globalThis.LivingTimeSphereAnimation.markDirty();
    return true;
  }

  function _spiralGeometrySignature(spiral) {
    const years = Array.isArray(spiral?.years) ? spiral.years : [];
    if (!years.length) return "";
    return years.map(item => `${item.year}:${Number(item.yearSpiralAngle || 0).toFixed(4)}:${Number(item.yearSpiralRadius || 0).toFixed(4)}`).join("|");
  }

  function _passageGeometrySignature(model) {
    if (!model?.passage) return "";
    return `${Number(model.passage.startAngle || 0).toFixed(6)}:${Number(model.passage.endAngle || 0).toFixed(6)}`;
  }

  function _positionSelectionRingForYear(selectedYear) {
    if (!_objects.selectionRing || !Array.isArray(_spiralMarkerAnchors) || !_spiralMarkerAnchors.length) return;
    const hit = _spiralMarkerAnchors.find(entry => Number(entry.year) === Number(selectedYear));
    if (!hit) return;
    _objects.selectionRing.position.set(hit.x, hit.y, hit.z);
    _objects.selectionRing.visible = true;
    _objects.selectionRing.rotation.x = Math.PI / 2;
  }

  function updateScene(model, spiral, selectedYear, visibleLayers, viewMode, moonLabelMode = _moonLabelMode, moonLabelDistance = _moonLabelDistance, dayLabelMode = _dayLabelMode, connectionRegistry = _connectionRegistry, motionMode = _motionMode, semanticZoomState = _semanticZoomState) {
    if (!_THREE || !_scene || !model) return;
    const mat = globalThis.LivingTimeSphereM;
    const updateStartedAt = performance.now();
    const previousViewMode = _viewMode;
    const previousSelectedYear = _selectedYear;
    _lastSceneBuildTimestamp = Date.now();
    _geometryBuildRevision += 1;
    _countLifecycle("modelBuildCount");
    _lastLayerUpdateType = "data-update";

    _model        = model;
    _spiral       = spiral;
    _selectedYear = selectedYear;
    _visibleLayers = visibleLayers || {};
    _viewMode     = viewMode || "today";
    _moonLabelMode = moonLabelMode || "contextual";
    _moonLabelDistance = moonLabelDistance || "standard";
    _dayLabelMode = _resolveDayLabelPreference(dayLabelMode);
    _connectionRegistry = Array.isArray(connectionRegistry) ? connectionRegistry : [];
    _motionMode = motionMode || "still";
    globalThis.LivingTimeSphereAnimation?.setLowPower?.(
      _motionMode === "still" || _activeTier === "lowpower" || Number(_quality?.starCount) === 0
    );
    if (_motionMode === "drift" && _quality?.idleDrift && !_prefersReducedMotion()) {
      if (!globalThis.LivingTimeSphereCamera?.isDrifting?.()) {
        globalThis.LivingTimeSphereCamera?.startDrift?.(performance.now());
      }
    } else {
      globalThis.LivingTimeSphereCamera?.stopDrift?.();
    }
    _semanticZoomState = semanticZoomState || _semanticZoomState || null;
    _buildMoonAnchors(_viewMode);
    _moonLabelManager?.markDirty();

    // ── Layer visibility ────────────────────────────────────────────
    const vl = _visibleLayers;
    _applyLayerVisibility(vl, _semanticZoomState || { band: "medium", visibility: {} });

    // ── Armillary face follows the shown day ──────────────────────
    _syncArmillaryDressing();

    // ── Equinox gate position ───────────────────────────────────────
    if (_objects.equinoxGate && model.passageStartAngle != null) {
      const { x, z } = angleToXZ(model.passageStartAngle, mat.SIZES.patternRing);
      _objects.equinoxGate.position.set(x, 0, z);
    }

    // ── Passage arc ─────────────────────────────────────────────────
    if (_objects.passageGroup) {
      const layerStart = performance.now();
      const passageSig = _passageGeometrySignature(model);
      if (_lastPassageGeometryKey !== passageSig) {
        _disposeGroupChildren(_objects.passageGroup);
        _objects.passageArc = null;
        if (model.passage) {
          const tube = buildPassageTube(model.passage.startAngle, model.passage.endAngle);
          if (tube) {
            tube.name = "passageArc";
            _objects.passageGroup.add(tube);
            _objects.passageArc = tube;
          }
        }
        _lastPassageGeometryKey = passageSig;
      }
      _objects.passageGroup.visible = !!vl.passage;
      _markLayerBuild("passage", performance.now() - layerStart);
    }

    const band = _semanticZoomState?.band || "medium";

    // ── Lunar + Solar marker positions ──────────────────────────────
    const selected = model.selectedPatternPosition || model.todayPatternPosition || null;
    const todayLunarAngle = Number(model.lunarAngle ?? 0);
    const selectedLunarAngle = _resolveLunarAngleForSelected(selected, todayLunarAngle);
    if (_objects.lunarMarker && Number.isFinite(todayLunarAngle)) {
      const p = _positionOnLunarOrbit(todayLunarAngle, mat.SIZES.lunarOrbit);
      _objects.lunarMarker.position.set(p.x, p.y, p.z);
      _objects.lunarMarker.userData = {
        type: "lunar-position",
        role: "today",
        phase: model.todayPatternPosition?.lunarPhase || null,
        illumination: model.todayPatternPosition?.lunarIllumination ?? null,
      };
    }
    if (_objects.lunarSelectedMarker && Number.isFinite(selectedLunarAngle)) {
      const p = _positionOnLunarOrbit(selectedLunarAngle, mat.SIZES.lunarOrbit);
      _objects.lunarSelectedMarker.position.set(p.x, p.y, p.z);
      _objects.lunarSelectedMarker.userData = {
        type: "lunar-position",
        role: "selected",
        phase: selected?.lunarPhase || null,
        illumination: selected?.lunarIllumination ?? null,
      };
      _objects.lunarSelectedMarker.visible = !!vl.lunar && band !== "far" && !!selected;
    }

    const todaySolarAngle = Number(model.currentSolarSeasonAngle ?? model.solarSeasonAngle ?? 0);
    const selectedSolarAngle = Number(selected?.solar?.angle ?? todaySolarAngle);
    _selectedSeasonAngle = Number.isFinite(selectedSolarAngle) ? selectedSolarAngle : 0;
    _updateLocationSeasonRing(_selectedSeasonAngle);
    _updateInstrumentContextRails();
    if (_objects.solarTodayMarker && Number.isFinite(todaySolarAngle)) {
      const p = _positionOnSolarAxis(todaySolarAngle, mat.SIZES.solarAxis);
      _objects.solarTodayMarker.position.set(p.x, p.y, p.z);
      _objects.solarTodayMarker.visible = !!vl.solar && band !== "far";
      _objects.solarTodayMarker.userData = {
        type: "solar-position",
        role: "today",
        angle: todaySolarAngle,
        sourceType: "seasonal-approximation",
        precision: "anchor-interpolation",
      };
    }
    if (_objects.solarSelectedMarker && Number.isFinite(selectedSolarAngle)) {
      const p = _positionOnSolarAxis(selectedSolarAngle, mat.SIZES.solarAxis);
      _objects.solarSelectedMarker.position.set(p.x, p.y, p.z);
      _objects.solarSelectedMarker.visible = !!vl.solar && band !== "far" && !!selected;
      _objects.solarSelectedMarker.userData = {
        type: "solar-position",
        role: "selected",
        gate: selected?.solar?.gate || null,
        angle: selectedSolarAngle,
        sourceType: "seasonal-approximation",
        precision: "anchor-interpolation",
      };
    }
    if (_objects.solarProgressGroup) {
      const layerStart = performance.now();
      const solarProgressKey = `${Number(todaySolarAngle).toFixed(3)}:${Number(selectedSolarAngle).toFixed(3)}`;
      if (_lastSolarProgressGeometryKey !== solarProgressKey) {
        _disposeGroupChildren(_objects.solarProgressGroup);
        const arc = buildSolarProgressArc(todaySolarAngle, selectedSolarAngle);
        if (arc) {
          arc.name = "solarProgressArc";
          arc.computeLineDistances?.();
          _objects.solarProgressGroup.add(arc);
        }
        _lastSolarProgressGeometryKey = solarProgressKey;
      }
      _objects.solarProgressGroup.children.forEach(child => {
        child.visible = !!vl.solar && band !== "far";
      });
      _markLayerBuild("solar", performance.now() - layerStart);
    }

    // ── Historical spiral markers ──────────────────────────────────
    // B7.52 — historical geometry is not part of the first interactive paint.
    // It joins on the deferred visual-hydration slice unless Years mode was
    // explicitly requested.
    if (_objects.spiralGroup && spiral?.years && (_progressiveVisualsReady || _viewMode === "years")) {
      const layerStart = performance.now();
      const spiralSig = _spiralGeometrySignature(spiral);
      if (_lastSpiralGeometryKey !== spiralSig) {
        _disposeGroupChildren(_objects.spiralGroup);
        _objects.spiralMarkers = [];
        _spiralMarkerAnchors = [];

        for (const y of spiral.years) {
          const r  = mat.SIZES.spiralInner + (mat.SIZES.spiralOuter - mat.SIZES.spiralInner) * y.yearSpiralRadius;
          const { x, z } = angleToXZ(y.yearSpiralAngle % 360, r);
          const yOff = (y.yearSpiralRadius - 0.5) * 0.25;
          const geo = new _THREE.SphereGeometry(mat.SIZES.markerDot, 8, 8);
          const m   = new _THREE.MeshStandardMaterial({
            color: mat.COLORS.annual,
            emissive: 0x000000,
            emissiveIntensity: 0,
            roughness: 0.5,
          });
          const mesh = new _THREE.Mesh(geo, m);
          mesh.position.set(x, yOff, z);
          mesh.name = `year-${y.year}`;
          mesh.userData.year = y.year;
          mesh.visible = !!vl.markers;
          _objects.spiralGroup.add(mesh);
          _objects.spiralMarkers.push(mesh);
          _spiralMarkerAnchors.push({ year: y.year, x, y: yOff, z });
        }

        _objects.spiralPath = buildSpiralPath(spiral.years);
        if (_objects.spiralPath) {
          _objects.spiralPath.visible = !!vl.spiral;
          _objects.spiralGroup.add(_objects.spiralPath);
        }
        _lastSpiralGeometryKey = spiralSig;
      }
      if (_objects.spiralPath) _objects.spiralPath.visible = !!vl.spiral;
      _objects.spiralMarkers?.forEach(marker => {
        if (marker) marker.visible = !!vl.markers;
      });
      _positionSelectionRingForYear(selectedYear);
      _markLayerBuild("spiral", performance.now() - layerStart);
    }

    // ── Recurrence links ────────────────────────────────────────────
    if (_objects.recurrenceGroup) {
      const layerStart = performance.now();
      const recurrenceReady = _progressiveVisualsReady || _viewMode === "years";
      _objects.recurrenceGroup.visible = !!(recurrenceReady && vl.recurrence && !_isMobileWidth());
      if (recurrenceReady && vl.recurrence && !_isMobileWidth()) {
        _buildRecurrenceLinks(spiral);
      }
      _markLayerBuild("recurrence", performance.now() - layerStart);
    }

    // ── Today marker positioning ────────────────────────────────────
    const showToday = true;
    if (_objects.todayMarker) {
      const angle = model.currentPatternAngle != null ? model.currentPatternAngle : model.patternAngle;
      const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
      _objects.todayMarker.position.set(x, 0.005, z);
      _objects.todayMarker.visible = showToday;
      _objects.todayMarker.userData = {
        ...(model.todayPatternPosition || {}),
        type: "living-day",
        role: "today",
      };

      if (_objects.todayHalo) {
        _objects.todayHalo.position.set(x, 0.002, z);
        _objects.todayHalo.visible = showToday;
      }

      if (_objects.todayLineGroup) {
        const todayLineKey = showToday ? `${Number(x).toFixed(4)}:${Number(z).toFixed(4)}` : "hidden";
        if (_lastTodayLineGeometryKey !== todayLineKey) {
          _disposeGroupChildren(_objects.todayLineGroup);
          if (showToday) {
            const pts = [new _THREE.Vector3(0, 0, 0), new _THREE.Vector3(x, 0.005, z)];
            const geo = new _THREE.BufferGeometry().setFromPoints(pts);
            const lineMat = new _THREE.LineDashedMaterial({
              color:       mat.COLORS.todayLine,
              transparent: true,
              opacity:     mat.OPACITY.todayLine,
              dashSize:    0.04,
              gapSize:     0.025,
              depthWrite:  false,
            });
            const line = new _THREE.Line(geo, lineMat);
            line.computeLineDistances();
            line.name = "todayCenterLine";
            _objects.todayLineGroup.add(line);
          }
          _lastTodayLineGeometryKey = todayLineKey;
        }
      }
    }

    // ── Year progress arc (Sphere page rebuild, Nov 20, 2026) ────
    // The year's walk so far, drawn on the Pattern ring itself:
    // from the Year Gate (Pattern Day 1) to today's Pattern Day, in
    // today's gold — the day-ring progress fill Aaron asked for.
    // It reads only the model's own today position and the model's
    // own angle for each day; it adds no temporal math of its own,
    // and it is never a picking target (picking walks the named
    // marker lists only). A day outside the count leaves the ring
    // unfilled rather than inventing a position.
    if (_objects.yearProgressGroup) {
      const tp = model.todayPatternPosition || null;
      const progressDay = tp && tp.dayOfPatternYear != null ? Number(tp.dayOfPatternYear) : null;
      const progressKey = progressDay != null && progressDay >= 1 ? `day:${progressDay}` : "hidden";
      if (_lastYearProgressGeometryKey !== progressKey) {
        _disposeGroupChildren(_objects.yearProgressGroup);
        if (progressKey !== "hidden") {
          const pts = [];
          const steps = Math.max(2, progressDay);
          for (let d = 1; d <= steps; d += 1) {
            const a = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(d);
            const p = angleToXZ(a, mat.SIZES.patternRing);
            pts.push(new _THREE.Vector3(p.x, 0.012, p.z));
          }
          const geo = new _THREE.BufferGeometry().setFromPoints(pts);
          const arcMat = new _THREE.LineBasicMaterial({
            color:       mat.COLORS.today,
            transparent: true,
            opacity:     0.9,
            depthWrite:  false,
          });
          const arc = new _THREE.Line(geo, arcMat);
          arc.name = "yearProgressArc";
          arc.userData = { type: "year-progress-arc", throughDay: progressDay };
          _objects.yearProgressGroup.add(arc);
        }
        _lastYearProgressGeometryKey = progressKey;
      }
    }

    if (_objects.todayHalo?.material) {
      _objects.todayHalo.material.emissiveIntensity = mat.EMISSIVE.todayHalo;
      _objects.todayHalo.material.opacity = mat.OPACITY.todayHalo;
    }

    if (_objects.selectedDayMarker) {
      const selected = model.selectedPatternPosition || null;
      const showSelected = !!(selected?.dayOfPatternYear != null);
      if (showSelected) {
        const selectedAngle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(selected.dayOfPatternYear);
        const { x, z } = angleToXZ(selectedAngle, mat.SIZES.patternRing);
        // B7.60 — never stack the selected pair on the today pair. When
        // both mark the same Pattern Day the selected pair is suppressed
        // (today wins); when the two sit close enough for their halos to
        // overlap, only the selected halo yields, so the two ring
        // systems cannot interlock into the "ringed planet" silhouette.
        const todayPosition = _objects.todayMarker?.position;
        const markerDistance = todayPosition
          ? Math.hypot(todayPosition.x - x, todayPosition.z - z)
          : Number.POSITIVE_INFINITY;
        const separation = mat.markerSeparation({
          todayDay: model.todayPatternPosition?.dayOfPatternYear,
          todayYear: model.todayPatternPosition?.patternYear,
          selectedDay: selected.dayOfPatternYear,
          selectedYear: selected.patternYear,
          distance: markerDistance,
        });
        const showSelectedPair = separation !== "coincide";
        _objects.selectedDayMarker.position.set(x, 0.01, z);
        _objects.selectedDayMarker.visible = showSelectedPair;
        if (_objects.selectedDayHalo) {
          _objects.selectedDayHalo.position.set(x, 0.004, z);
          _objects.selectedDayHalo.visible = showSelectedPair && separation === "apart";
        }
        _objects.selectedDayMarker.userData = {
          ...selected,
          type: "living-day",
          role: "selected",
        };
      } else {
        _objects.selectedDayMarker.visible = false;
        if (_objects.selectedDayHalo) _objects.selectedDayHalo.visible = false;
      }
    }
    if (_objects.todayMarker?.material) {
      _objects.todayMarker.material.emissiveIntensity = Math.max(0.45, mat.EMISSIVE.today * 0.72);
    }
    if (_objects.todayLineGroup) {
      _objects.todayLineGroup.children.forEach(c => {
        if (c.material) {
          c.material.opacity = mat.OPACITY.todayLine;
          c.material.dashSize = 0.04;
          c.material.gapSize = 0.025;
        }
      });
    }

    _applyDayNodeVisibility(
      band,
      selected?.dayOfPatternYear ?? model.selectedPatternPosition?.dayOfPatternYear ?? null,
      model.todayPatternPosition?.dayOfPatternYear ?? null
    );

    // ── Mode-specific layer overrides ───────────────────────────────
    _applyModeVisibilityOverrides(vl);
    if (_viewMode === "today") {
      // Boost Today halo and marker for emphasis
      if (_objects.todayHalo?.material) {
        _objects.todayHalo.material.emissiveIntensity = 0.8;
        _objects.todayHalo.material.opacity = 0.72;
      }

      if (_objects.todayMarker?.material) _objects.todayMarker.material.emissiveIntensity = 0.9;
      // Today line: make solid for emphasis in Today mode
      if (_objects.todayLineGroup) {
        _objects.todayLineGroup.children.forEach(c => {
          if (c.material) { c.material.opacity = 0.85; c.material.dashSize = 0.06; }
        });
      }
    }

    // ── Active Moon sector highlight ────────────────────────────────
    if (_objects.activeMoonGroup) {
      const layerStart = performance.now();
      const tp = model.selectedPatternPosition || model.todayPatternPosition;
      const activeMoon = tp ? (tp.moon || 1) - 1 : (model.sourceRecord?.equinox?.patternPosition?.moon || 1) - 1;
      const r = mat.SIZES.patternRing;
      const activeCalendarBand = String(_semanticZoomState?.band || "medium").toLowerCase();
      const activeMoonGeometryKey = `${activeMoon}:${activeCalendarBand}:${_viewMode}`;

      if (_lastActiveMoonGeometryKey !== activeMoonGeometryKey) {
        _disposeGroupChildren(_objects.activeMoonGroup);
        const sectorStart = (activeMoon / 13) * 360;
        const sectorEnd   = ((activeMoon + 1) / 13) * 360;
        const steps = 32;
        const innerR = r * ((activeCalendarBand === "near" || activeCalendarBand === "detail") ? 0.64 : 0.82);
        const outerR = r * 0.98;
        const shape = new _THREE.Shape();
      for (let i = 0; i <= steps; i++) {
        const a = sectorStart + (i / steps) * (sectorEnd - sectorStart);
        const { x, z } = angleToXZ(a, outerR);
        if (i === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
      }
      for (let i = steps; i >= 0; i--) {
        const a = sectorStart + (i / steps) * (sectorEnd - sectorStart);
        const { x, z } = angleToXZ(a, innerR);
        shape.lineTo(x, z);
      }
      shape.closePath();
      const geo = new _THREE.ShapeGeometry(shape);
      geo.rotateX(Math.PI / 2);
      const sectorMat = new _THREE.MeshBasicMaterial({
        color:       mat.COLORS.moonHighlight,
        transparent: true,
        opacity:     _viewMode === "today" ? 0.42 : mat.OPACITY.moonHighlight,
        depthWrite:  false,
        side:        _THREE.DoubleSide,
      });
      const sector = new _THREE.Mesh(geo, sectorMat);
      sector.name = "activeMoonSector";
      _objects.activeMoonGroup.add(sector);
      _decorateActiveMoonCalendarGrid(_objects.activeMoonGroup, activeMoon, r, mat);

      const linePts = [];
      for (let i = 0; i <= steps; i++) {
        const a = sectorStart + (i / steps) * (sectorEnd - sectorStart);
        const { x, z } = angleToXZ(a, outerR * 1.005);
        linePts.push(new _THREE.Vector3(x, 0.012, z));
      }
      const boundaryGeo = new _THREE.BufferGeometry().setFromPoints(linePts);
      const boundary = new _THREE.Line(boundaryGeo, new _THREE.LineBasicMaterial({
        color: mat.COLORS.todayGlow,
        transparent: true,
        opacity: _viewMode === "today" ? 0.95 : 0.72,
        depthWrite: false,
      }));
        boundary.name = "activeMoonBoundary";
        _objects.activeMoonGroup.add(boundary);
        _lastActiveMoonGeometryKey = activeMoonGeometryKey;
      }
      _markLayerBuild("pattern", performance.now() - layerStart);
    }

    // ── Active day node highlight ───────────────────────────────────
    if (_objects.activeDayNode) {
      const tp = model.selectedPatternPosition || model.todayPatternPosition;
      if (vl.pattern && tp && tp.moon != null && tp.day != null) {
        const moonIdx = tp.moon - 1;
        const dayIdx  = tp.day  - 1;
        const angle = globalThis.LivingTimeSphereModel.dayAngleWithinMoon(moonIdx, dayIdx);
        const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
        _objects.activeDayNode.position.set(x, 0.008, z);
        _objects.activeDayNode.visible = true;
        if (_objects.selectionRing && _viewMode !== "years") {
          _objects.selectionRing.position.set(x, 0.01, z);
          _objects.selectionRing.visible = true;
          _objects.selectionRing.rotation.x = Math.PI / 2;
        }
      } else {
        _objects.activeDayNode.visible = false;
      }
    }

    if (_viewMode === "years" && _objects.selectionRing && !_objects.selectionRing.visible) {
      _objects.selectionRing.visible = true;
      _objects.selectionRing.rotation.x = Math.PI / 2;
    }

    _syncSemanticZoomFromCamera(true);
    if (_progressiveVisualsReady && !_connectionDiagnostics.length && _connectionRegistry.length) {
      const layerStart = performance.now();
      _buildConnections();
      _markLayerBuild("connections", performance.now() - layerStart);
    }
    const shouldRefocus = previousViewMode !== _viewMode
      || (_viewMode === "years" && Number(previousSelectedYear) !== Number(_selectedYear));
    if (shouldRefocus) _syncCameraFocus(model, spiral, selectedYear, true);
    _enforceRendererHostContract();
    _validateSceneReadiness({ requireFirstFrame: false });
    _lastLayerUpdateMs = Math.max(0, performance.now() - updateStartedAt);

    globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function _isMobileWidth() {
    return typeof window !== "undefined" && window.innerWidth < 480;
  }

  function _buildRecurrenceLinks(spiral) {
    if (!spiral?.years || !_objects.recurrenceGroup) return;
    const THREE = _THREE;
    const mat   = globalThis.LivingTimeSphereM;

    // Clear old links
    _disposeGroupChildren(_objects.recurrenceGroup);

    // Inspect recurrence values from source records
    for (let i = 0; i < spiral.years.length; i++) {
      for (let j = i + 1; j < spiral.years.length; j++) {
        const a = spiral.years[i];
        const b = spiral.years[j];
        // Only link if passage duration is within 3 hours
        const diff = Math.abs(a.passageDurationDays - b.passageDurationDays);
        if (diff > 0.125) continue;

        const rA  = mat.SIZES.spiralInner + (mat.SIZES.spiralOuter - mat.SIZES.spiralInner) * a.yearSpiralRadius;
        const rB  = mat.SIZES.spiralInner + (mat.SIZES.spiralOuter - mat.SIZES.spiralInner) * b.yearSpiralRadius;
        const pA  = angleToXZ(a.yearSpiralAngle % 360, rA);
        const pB  = angleToXZ(b.yearSpiralAngle % 360, rB);
        const yA  = (a.yearSpiralRadius - 0.5) * 0.25;
        const yB  = (b.yearSpiralRadius - 0.5) * 0.25;

        const pts = [new THREE.Vector3(pA.x, yA, pA.z), new THREE.Vector3(pB.x, yB, pB.z)];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const strength = Math.max(0.1, 1 - diff / 0.125);
        const m   = new THREE.LineBasicMaterial({
          color:       mat.COLORS.recurrence,
          transparent: true,
          opacity:     mat.OPACITY.recurrence * strength,
          depthWrite:  false,
        });
        _objects.recurrenceGroup.add(new THREE.Line(geo, m));
      }
    }
  }

  // ── Frame render ──────────────────────────────────────────────────

  let _lastSkyNowMs = 0;

  /*
   * B7.61 — per-frame sky motion, all of it data-bound:
   *  - the cloud shell drifts at the snapshot's wind speed;
   *  - precipitation falls (rain fast and fine, snow slow with a sway);
   *  - a frame-rate governor sheds cloud sub-tori first when frames run
   *    long, and restores them when the device recovers.
   */
  function _animateSky(nowMs) {
    const now = Number(nowMs) || 0;
    const dtMs = _lastSkyNowMs > 0 ? Math.min(100, Math.max(0, now - _lastSkyNowMs)) : 16.7;
    _lastSkyNowMs = now;
    const dt = dtMs / 1000;

    // Frame-rate governor: exponential average, checked in windows so a
    // single hitch never strips the sky.
    _frameTimeEmaMs = _frameTimeEmaMs * 0.92 + dtMs * 0.08;
    /*
     * R2 — the adaptive-quality governor (Living Strata Phase F)
     * generalises this cloud-only governor. While it is enabled it
     * owns the cloud cap and also steps pixel ratio, the floating-
     * label budget, and the breath/flow effects, in that shed order.
     * While it is off, the historic cloud-only stepping below runs
     * exactly as before.
     */
    const r2Governor = globalThis.LivingTimeSphereQualityGovernor;
    if (r2Governor?.isEnabled?.()) {
      const step = r2Governor.sampleFrame(dtMs);
      const cap = r2Governor.cloudCap();
      if (cap !== _cloudFpsCap) {
        _cloudFpsCap = cap;
        _applyEnvironmentState();
      }
      if (step?.changed) _applyGovernorTier();
    } else {
      _cloudGovernorFrames += 1;
      if (_cloudGovernorFrames >= 90) {
        _cloudGovernorFrames = 0;
        if (_frameTimeEmaMs > 25 && _cloudFpsCap > 1) {
          _cloudFpsCap -= 1;
          _applyEnvironmentState();
        } else if (_frameTimeEmaMs < 17 && _cloudFpsCap < 3) {
          _cloudFpsCap += 1;
          _applyEnvironmentState();
        }
      }
    }

    if (!_skyState || !_objects.environmentGroup?.visible) return;

    if (_objects.environmentCloudBands?.visible) {
      _objects.environmentCloudBands.rotation.y +=
        _skyState.driftRadiansPerSecond * dt;
    }

    const precip = _objects.environmentPrecip;
    const skyPrecip = _skyState.precipitation;
    if (precip?.visible && skyPrecip && skyPrecip.mode !== "none") {
      const attribute = precip.geometry?.getAttribute?.("position");
      const base = precip.geometry?.userData?.basePositions;
      if (attribute && base) {
        const isSnow = skyPrecip.mode === "snow";
        const fallSpeed = isSnow
          ? 0.08 + skyPrecip.intensity * 0.06
          : 0.55 + skyPrecip.intensity * 0.55;
        const span = 1.08;
        const t = now / 1000;
        for (let i = 0; i < attribute.count; i += 1) {
          const baseY = base[i * 3 + 1];
          let y = baseY - ((t * fallSpeed + i * 0.173) % span);
          if (y < -0.54) y += span;
          attribute.setY(i, y);
          if (isSnow) {
            attribute.setX(
              i,
              base[i * 3] + Math.sin(t * 0.6 + i * 1.7) * 0.02
            );
          }
        }
        attribute.needsUpdate = true;
      }
    }
  }

  // R2 — sky intensity from the preview options: "calm" softens the
  // weather sky's shell, cloud bands, and veil by one shared scale.
  function _skyIntensityScale() {
    return globalThis.LivingTimeSphereOptions?.get?.()?.skyIntensity
      === "calm"
      ? 0.45
      : 1;
  }

  // R2 — the governor's deepest tier stills the breath/flow effects.
  function _governorEffectsOk() {
    const governor = globalThis.LivingTimeSphereQualityGovernor;
    if (!governor?.isEnabled?.()) return true;
    return governor.effectsEnabled();
  }

  /*
   * R2 — apply the governor's current tier to the renderer: pixel
   * ratio is the fragment-cost lever (scaled from the preset's base
   * DPR, never during a touch gesture — the gesture path owns DPR
   * while a finger is down and restores from _appliedDpr after), and
   * the label manager re-places under the tier's budget.
   */
  function _applyGovernorTier() {
    const governor = globalThis.LivingTimeSphereQualityGovernor;
    if (!governor?.isEnabled?.() || !_renderer) return;
    if (!_cameraGestureActive) {
      const base = Number(_baseDpr || _appliedDpr || 1);
      const next = Math.max(0.5, base * governor.dprScale());
      if (Math.abs(next - Number(_appliedDpr || 1)) > 0.01) {
        _renderer.setPixelRatio(next);
        _appliedDpr = next;
      }
    }
    _moonLabelManager?.markDirty?.();
  }

  function render(nowMs) {
    if (!_renderer || !_scene || !_camera) return;

    // R2 — a flipped sky switch re-applies the environment once, so
    // the change is visible immediately rather than at the next
    // weather refresh.
    const skyScale = _skyIntensityScale();
    if (skyScale !== _lastSkyIntensityScale) {
      _lastSkyIntensityScale = skyScale;
      _applyEnvironmentState();
    }

    const breathVal = globalThis.LivingTimeSphereAnimation.breathValue();
    const flowVal   = globalThis.LivingTimeSphereAnimation.flowValue();

    // Breathing core
    if (_objects.coreGlow && _quality?.breathing && _governorEffectsOk()) {
      globalThis.LivingTimeSphereEffects.updateCoreGlow(_objects.coreGlow, breathVal);
    }

    // Passage flow: subtle emissive pulse on the arc
    if (_objects.passageArc && _objects.passageArc.material && _quality?.passageFlow && _governorEffectsOk()) {
      const mat = globalThis.LivingTimeSphereM;
      _objects.passageArc.material.emissiveIntensity = mat.EMISSIVE.passage + flowVal * 0.3;
    }

    // Selection ring gentle scale pulse
    if (_objects.selectionRing?.visible) {
      _objects.selectionRing.scale.setScalar(1.0 + breathVal * 0.08);
    }

    // Update sphere-anchored Moon labels
    _syncSemanticZoomFromCamera(false);

    // R1 — the day-node field's opacity is a RAMP, not the
    // bands' steps (days-visibility law, Dec 6, 2026): the
    // semantic sync still applies the band value when the state
    // changes, and this per-frame read of the same pure law
    // carries the field continuously between anchors while the
    // camera travels, so a band crossing never flips the field
    // in one frame. One pure function, one uniform write.
    if (_objects.dayNodes?.material && _objects.dayNodes.visible) {
      const zoomLaw = globalThis.LivingTimeSphereSemanticZoom;
      if (typeof zoomLaw?.dayNodeOpacityAt === "function") {
        _objects.dayNodes.material.opacity = zoomLaw.dayNodeOpacityAt({
          distance: _camera.position.length(),
          screenWidth: _semanticScreenWidth(),
        });
      }
    }

    _updateMoonLabels(_viewMode, nowMs);

    // The Moon identity numbers grow with approach (labels
    // overhaul, Dec 4, 2026): their point size used to be a
    // constant (36/40px) at every distance, so the numbers
    // never answered the keeper's closeness. The size now
    // carries a depth term — scale = clamp(2.25 / distance,
    // 0.6, 2.0) — calm and small at the far stops, swelling
    // as the keeper nears the Moon ring. Presentation only:
    // no seat, anchor or disclosure moves.
    const moonNumbers = _objects.moonIdentityNumbers;
    if (moonNumbers?.material?.uniforms?.uPointSize) {
      const camDist = Math.max(_camera.position.length(), 0.001);
      const depthScale = Math.min(2.0, Math.max(0.6, 2.25 / camDist));
      moonNumbers.material.uniforms.uPointSize.value =
        (_isMobileWidth() ? 36 : 40) * depthScale;
    }

    // B7.61 — wind drift, precipitation fall, cloud cost governor.
    _animateSky(nowMs);

    globalThis.LivingTimeSphereExtensionHost?.renderAll?.(
      _extensionContext({
        lifecycle: "render",
        nowMs,
        breathValue: breathVal,
        flowValue: flowVal
      })
    );

    _keepArmillaryNameTagsWhole();
    _applyArmillaryScriptBandQuiet();
    _renderer.render(_scene, _camera);
    _lastRenderTimestamp = Date.now();
  }

  function _isFiniteVec3(vec) {
    if (!vec) return false;
    return Number.isFinite(Number(vec.x)) && Number.isFinite(Number(vec.y)) && Number.isFinite(Number(vec.z));
  }

  function _materialHasVisibleOpacity(material) {
    if (!material) return false;
    if (Array.isArray(material)) return material.some(_materialHasVisibleOpacity);
    const transparent = material.transparent === true;
    const opacity = Number(material.opacity);
    if (!Number.isFinite(opacity)) return true;
    if (!transparent) return opacity > 0;
    return opacity > 0.01;
  }

  function _countObjectPresence(entry) {
    if (!entry) return 0;
    const count = Number(entry.children?.length || 0);
    return count > 0 ? count : 1;
  }

  function _collectSceneStats() {
    const stats = {
      sceneObjectCount: 0,
      visibleObjectCount: 0,
      meshCount: 0,
      lineCount: 0,
      patternGroupChildren: 0,
      lunarGroupChildren: 0,
      solarGroupChildren: 0,
      passageGroupChildren: 0,
      markerGroupChildren: 0,
      connectionGroupChildren: 0,
      spiralGroupChildren: 0,
      environmentGroupChildren: 0,
      astronomyGroupChildren: 0,
      selectedGroupChildren: 0,
      patternGroupVisible: false,
      activeLayerSet: Object.entries(_visibleLayers || {}).filter(([, enabled]) => !!enabled).map(([key]) => key),
      sceneBounds: null,
      sceneBoundsFinite: false,
      cameraPosition: _camera?.position ? {
        x: Number(_camera.position.x || 0),
        y: Number(_camera.position.y || 0),
        z: Number(_camera.position.z || 0),
      } : null,
      cameraTarget: (() => {
        const st = globalThis.LivingTimeSphereCamera?.getState?.() || null;
        const t = st?.target || null;
        return t ? { x: Number(t.x || 0), y: Number(t.y || 0), z: Number(t.z || 0) } : null;
      })(),
      cameraNear: Number(_camera?.near || 0),
      cameraFar: Number(_camera?.far || 0),
      canvasWidth: Number(_canvas?.width || 0),
      canvasHeight: Number(_canvas?.height || 0),
      sceneIntersectsFrustum: false,
    };

    if (_scene) {
      _scene.traverse?.(obj => {
        if (!obj) return;
        stats.sceneObjectCount += 1;
        if (obj.visible !== false) stats.visibleObjectCount += 1;
        const kind = String(obj.type || "").toLowerCase();
        if (kind.includes("mesh")) stats.meshCount += 1;
        if (kind.includes("line")) stats.lineCount += 1;
      });
    }

    const patternEntries = [
      _objects.patternRing,
      _objects.moonDividers,
      _objects.dayNodes,
      _objects.weekGates,
      _objects.weekDividers,
      _objects.activeMoonGroup,
      _objects.activeDayNode,
      _objects.todayMarker,
      _objects.selectedDayMarker,
    ];
    const astronomyEntries = [
      _objects.lunarOrbit,
      _objects.lunarMarker,
      _objects.lunarSelectedMarker,
      _objects.solarAxis,
      _objects.seasonMarkers,
      _objects.solarProgressGroup,
      _objects.passageGroup,
      _objects.equinoxGate,
    ];
    const selectedEntries = [
      _objects.selectedDayMarker,
      _objects.selectedDayHalo,
      _objects.selectionRing,
      _objects.activeDayNode,
    ];
    stats.patternGroupChildren = patternEntries.reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.astronomyGroupChildren = astronomyEntries.reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.selectedGroupChildren = selectedEntries.reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.lunarGroupChildren = [_objects.lunarOrbit, _objects.lunarMarker, _objects.lunarSelectedMarker].reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.solarGroupChildren = [_objects.solarAxis, _objects.seasonMarkers, _objects.solarProgressGroup, _objects.solarTodayMarker, _objects.solarSelectedMarker].reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.planetaryGroupChildren = [_objects.planetaryGroup, ...(_objects.planetMarkers || [])].reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.passageGroupChildren = [_objects.passageGroup, _objects.equinoxGate].reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.markerGroupChildren = [_objects.todayMarker, _objects.selectedDayMarker, _objects.activeDayNode, _objects.activeMoonGroup].reduce((sum, entry) => sum + _countObjectPresence(entry), 0);
    stats.connectionGroupChildren = _countObjectPresence(_objects.connectionGroup);
    stats.spiralGroupChildren = _countObjectPresence(_objects.spiralGroup);
    stats.environmentGroupChildren = _countObjectPresence(_objects.environmentGroup);
    stats.patternGroupVisible = patternEntries.some(entry => entry?.visible !== false);

    if (_THREE && _scene && _camera) {
      const box = new _THREE.Box3().setFromObject(_scene);
      const min = box?.min;
      const max = box?.max;
      const finite = _isFiniteVec3(min) && _isFiniteVec3(max);
      if (finite) {
        stats.sceneBoundsFinite = true;
        stats.sceneBounds = {
          min: { x: Number(min.x), y: Number(min.y), z: Number(min.z) },
          max: { x: Number(max.x), y: Number(max.y), z: Number(max.z) },
        };
        const proj = new _THREE.Matrix4().multiplyMatrices(_camera.projectionMatrix, _camera.matrixWorldInverse);
        const frustum = new _THREE.Frustum();
        frustum.setFromProjectionMatrix(proj);
        stats.sceneIntersectsFrustum = frustum.intersectsBox(box);
      }
    }

    return stats;
  }

  function _validateSceneReadiness({ requireFirstFrame = false } = {}) {
    _enforceRendererHostContract();
    const stats = _collectSceneStats();
    const reasons = [];
    const expectedPattern = _visibleLayers?.pattern !== false;
    const expectedLunar = !!_visibleLayers?.lunar;
    const cameraValid = _camera
      && Number.isFinite(Number(_camera.near))
      && Number.isFinite(Number(_camera.far))
      && Number(_camera.near) > 0
      && Number(_camera.far) > Number(_camera.near)
      && _isFiniteVec3(_camera.position);

    if (!cameraValid) reasons.push("camera-invalid");
    if (stats.canvasWidth <= 0 || stats.canvasHeight <= 0) reasons.push("canvas-size-invalid");
    if (stats.sceneObjectCount <= 0) reasons.push("scene-empty");
    if (stats.visibleObjectCount < 6) reasons.push("visible-object-count-low");
    if ((stats.meshCount + stats.lineCount) < 6) reasons.push("renderable-count-low");
    if (expectedPattern && !_materialHasVisibleOpacity([_objects.patternRing?.material, _objects.dayNodes?.material])) reasons.push("pattern-material-opacity-invalid");
    if (expectedPattern && stats.patternGroupChildren < 3) reasons.push("pattern-geometry-missing");
    if (expectedLunar && stats.astronomyGroupChildren < 2) reasons.push("astronomy-geometry-missing");
    if (!stats.sceneBoundsFinite) reasons.push("scene-bounds-invalid");
    if (stats.sceneBoundsFinite && !stats.sceneIntersectsFrustum) reasons.push("scene-outside-frustum");
    if (requireFirstFrame && !_firstFrameTimestamp) reasons.push("first-frame-missing");
    if (_countUnexpectedHostChildren() > 0) reasons.push("renderer-host-contains-foreign-media");

    _lastSceneReadiness = {
      ready: reasons.length === 0,
      reasons: reasons.slice(0, 12),
      timestamp: Date.now(),
      stats,
    };
    return _lastSceneReadiness;
  }

  // B7.52 — stage historical/connection geometry after first paint. This keeps
  // the initial WebGL compile/build set small while preserving every layer once
  // the browser reaches an idle slice.
  function _scheduleDeferredVisualHydration() {
    if (_progressiveVisualsReady || _progressiveVisualsScheduled) return;
    _progressiveVisualsScheduled = true;
    const epoch = _initEpoch;

    const hydrate = () => {
      _progressiveVisualsScheduled = false;
      _progressiveVisualsHandle = null;
      if (!_initialized || epoch !== _initEpoch || !_scene) return;
      // Never land a historical geometry build in the middle of a finger drag.
      if (_cameraGestureActive) {
        setTimeout(() => _scheduleDeferredVisualHydration(), 180);
        return;
      }

      _progressiveVisualsReady = true;
      _lastSpiralGeometryKey = "";
      _connectionDiagnostics = [];
      try {
        updateScene(
          _model, _spiral, _selectedYear, _visibleLayers, _viewMode,
          _moonLabelMode, _moonLabelDistance, _dayLabelMode,
          _connectionRegistry, _motionMode, _semanticZoomState
        );
        render(performance.now());
        _pushInitTimeline("progressive-visuals-ready");
      } catch (error) {
        console.warn("[LivingTimeSphere] Progressive visual hydration failed.", error);
      }
      globalThis.LivingTimeSphereAnimation?.markDirty?.();
    };

    if (typeof globalThis.requestIdleCallback === "function") {
      _progressiveVisualsHandle = globalThis.requestIdleCallback(hydrate, { timeout: 700 });
    } else {
      _progressiveVisualsHandle = setTimeout(hydrate, 180);
    }
  }

  // B7.50 — progressive extension hydration. Life Atlas, historical strata and
  // other extension work may involve IndexedDB and geometry construction. None
  // of that is required to draw the core calendar, so it must never block the
  // first interactive frame.
  function _scheduleDeferredExtensionHydration() {
    if (_extensionsHydrated || _extensionsHydrationScheduled) return;
    const host = globalThis.LivingTimeSphereExtensionHost;
    if (!host?.mountAll) {
      _extensionsHydrated = true;
      return;
    }
    _extensionsHydrationScheduled = true;
    const epoch = _initEpoch;
    const hydrate = async () => {
      _extensionsHydrationScheduled = false;
      _extensionsHydrationHandle = null;
      if (!_initialized || epoch !== _initEpoch || !_scene) return;
      // Let the core + deferred visual field settle first, and never start an
      // IndexedDB/extension mount while the user is actively rotating.
      if (_cameraGestureActive || !_progressiveVisualsReady) {
        setTimeout(() => _scheduleDeferredExtensionHydration(), 220);
        return;
      }
      try {
        await host.mountAll(_extensionContext({ lifecycle: "deferred-mount" }));
        if (!_initialized || epoch !== _initEpoch) return;
        if (host.updateAll) {
          await host.updateAll(_extensionContext({ lifecycle: "deferred-initial-sync" }));
        }
        if (!_initialized || epoch !== _initEpoch) return;
        _extensionsHydrated = true;
        _pushInitTimeline("extensions-deferred-ready");
        render(performance.now());
        globalThis.LivingTimeSphereAnimation?.markDirty?.();
      } catch (error) {
        console.warn("[LivingTimeSphere] Deferred extension hydration failed.", error);
      }
    };
    if (typeof globalThis.requestIdleCallback === "function") {
      _extensionsHydrationHandle = globalThis.requestIdleCallback(
        () => { void hydrate(); },
        { timeout: _isTouchOptimizedSurface() ? 1400 : 650 }
      );
    } else {
      _extensionsHydrationHandle = setTimeout(() => { void hydrate(); }, 64);
    }
  }

  // ── Init / teardown ────────────────────────────────────────────────

  async function init({ container, model, spiral, quality, tier, generation, selectedYear, visibleLayers, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, motionMode, semanticZoomState, environmentState, reducedMotion, onYearSelect, onMarkerSelect, onContextLost: _onContextLostCb, onContextRestored: _onContextRestoredCb }) {
    // Guard against concurrent or duplicate init calls.
    if (_initializing || _initialized) {
      return { success: false, reason: "already-running" };
    }
    // A context-loss callback intentionally marks the renderer uninitialised,
    // but its prior canvas and GPU objects may still exist. Dispose that stale
    // generation before allocating another context, then remove any orphaned
    // renderer-owned canvases that are no longer reachable through `_canvas`.
    if (_canvas || _renderer || _scene || _camera) {
      try { teardown(); } catch { /* best-effort pre-init cleanup */ }
    }
    _pruneRendererOwnedCanvases(container, null, "pre-init-orphan-cleanup");
    _renderGeneration = Number.isFinite(Number(generation))
      ? Number(generation)
      : _renderGeneration + 1;
    const initEpoch = ++_initEpoch;
    const initGeneration = _renderGeneration;
    const initWasCancelled = () => initEpoch !== _initEpoch;
    const cancelledResult = () => ({
      success: false,
      reason: "INIT_CANCELLED",
      detail: `3D initialization generation ${initGeneration} was superseded.`,
    });
    _initializing = true;
    _countLifecycle("rendererInitCount");
    _resetStages();
    _initStartedAt = performance.now();
    _initEndedAt = null;
    _requestedDpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1;
    _appliedDpr = null;
    _activeTier = tier || null;
    _restoreAttempts = 0;
    _firstFrameTimestamp = 0;
    _firstFramePixelProbe = null;
    _progressiveVisualsReady = false;
    _progressiveVisualsScheduled = false;
    if (_progressiveVisualsHandle != null) {
      try { globalThis.cancelIdleCallback?.(_progressiveVisualsHandle); } catch {}
      try { clearTimeout(_progressiveVisualsHandle); } catch {}
      _progressiveVisualsHandle = null;
    }
    _lastSolarProgressGeometryKey = "";
    _lastTodayLineGeometryKey = "";
    _lastYearProgressGeometryKey = "";
    _lastActiveMoonGeometryKey = "";
    _contextLostAt = 0;
    _contextRestoredAt = 0;
    _contextLossCount = 0;
    _contextRestoreCount = 0;
    _initTimeline.length = 0;
    _pushInitTimeline("renderer-init-requested", { containerConnected: !!container?.isConnected });

    try {
      assertDeps();
      _markStage("capability", "running");

      if (!globalThis.LivingTimeSphereEffects.detectWebGl2?.()) {
        const capability = globalThis.ObservatoryCapabilityManager?.probeWebGl?.() || { webgl: false, webgl2: false };
        const reason = capability.webgl
          ? (globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.WEBGL2_REQUIRED ?? "webgl2-required")
          : (globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.WEBGL_UNSUPPORTED ?? "webgl-unavailable");
        _lastInitError = { reason, detail: capability.webgl ? "Three.js r167 requires WebGL2; only WebGL1 is available." : "WebGL context creation failed in this environment." };
        _markStage("capability", "failed");
        _initEndedAt = performance.now();
        return { success: false, reason, detail: _lastInitError.detail };
      }
      _markStage("capability", "ok");
      if (!quality) {
        const reason = globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.QUALITY_SVGONLY ?? "quality-svgonly";
        _lastInitError = { reason, detail: "Quality preset resolved to SVG-only." };
        _markStage("renderer", "failed");
        _initEndedAt = performance.now();
        return { success: false, reason };
      }

      try {
        _markStage("module", "running");
        await loadThreeJs();
        if (initWasCancelled()) return cancelledResult();
        _markStage("module", "ok");
      } catch (err) {
        const reason = globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.THREE_IMPORT_FAILED ?? "three-load-failed";
        _lastInitError = { reason, detail: String(err) };
        _markStage("module", "failed");
        _initEndedAt = performance.now();
        return { success: false, reason, detail: String(err) };
      }

      const THREE = _THREE;
      _container = container;
      _enforceRendererHostContract(container);

      // ── Canvas ────────────────────────────────────────────────────
      _canvas = document.createElement("canvas");
      _countLifecycle("canvasCreateCount");
      _canvas.className = "living-time-sphere-3d-canvas";
      _canvas.dataset.sphereRenderSurface = "webgl3d";
      _canvas.dataset.sphereRendererOwned = "true";
      _canvas.dataset.sphereRenderGeneration = String(_renderGeneration);
      _canvas.setAttribute("role", "img");
      _canvas.setAttribute("aria-label", "Living Time Sphere 3D view");
      _canvas.setAttribute("aria-describedby", "sphere-text-model");
      // Sphere page rebuild (Nov 20, 2026 — Aaron: the Sphere is
      // always interactive, with a Freeze control as the one
      // deliberate still state): touch-action is none from creation.
      // The old pan-y resting state let a sideways drag apply the
      // gesture visual budget without ever engaging the camera, and
      // the gated restore on pointerup never ran — the Sphere was
      // left blacked out until reload. Interaction is the resting
      // state now; freezing is a page-level act, not a touch mode.
      _canvas.style.touchAction = "none";
      // B7.61 picking invariant: pin the canvas to the container's origin.
      // The label manager projects day chips against the container rect and
      // _handleClick raycasts against the canvas rect; the two must be the
      // same rect forever. An in-flow sibling inserted above a static canvas
      // (the live environment telemetry bar did exactly this) shifts the
      // canvas without moving the container and silently warps every pick.
      _canvas.style.position = "absolute";
      _canvas.style.left = "0";
      _canvas.style.top = "0";
      container.appendChild(_canvas);
      _pruneRendererOwnedCanvases(container, _canvas, "post-append-orphan-cleanup");
      _recordCanvasConnection("after-append");
      _enforceRendererHostContract(container);
      _ensureFloatingLabel(container);
      _pushInitTimeline("canvas-appended");

      // B7.52 — do not burn a guaranteed frame merely to measure a container
      // that is already laid out. Only yield when the first synchronous measure
      // is genuinely zero-sized.
      let rect = container.getBoundingClientRect();
      if (!(Number(rect.width) > 0 && Number(rect.height) > 0)) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        if (initWasCancelled()) return cancelledResult();
        rect = container.getBoundingClientRect();
      }
      const rawW = Number(rect.width || 0);
      const rawH = Number(rect.height || 0);
      _pushInitTimeline("container-first-measurable-size", { width: rawW, height: rawH });
      if (rawW <= 0 || rawH <= 0) {
        const reason = rawW <= 0 ? "CONTAINER_ZERO_WIDTH" : "CONTAINER_ZERO_HEIGHT";
        _lastInitError = { reason, detail: `Container measured as ${rawW}x${rawH} before renderer creation.` };
        if (_canvas && _canvas.parentNode) _canvas.parentNode.removeChild(_canvas);
        _canvas = null;
        _markStage("dimensions", "invalid");
        _initEndedAt = performance.now();
        return { success: false, reason, detail: _lastInitError.detail };
      }
      const w = Math.max(1, Math.round(rawW));
      const h = Math.max(1, Math.round(rawH));
      _markStage("dimensions", `${w}x${h}`);

      // ── Renderer ──────────────────────────────────────────────────
      // Use ObservatoryCapabilityManager.clampPixelRatio if a tier is known;
      // otherwise fall back to the quality-preset cap.  This ensures DPR is
      // always gated through the authoritative capability-manager path.
      const _dprTier = tier ?? (() => {
        const presets = globalThis.LivingTimeSphereM?.QUALITY_PRESETS;
        if (presets && quality === presets.high)      return "high";
        if (presets && quality === presets.lowpower)  return "lowpower";
        return "balanced";
      })();
      const rawDpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1;
      const tierCappedDpr = globalThis.ObservatoryCapabilityManager
        ? globalThis.ObservatoryCapabilityManager.clampPixelRatio(
            _dprTier,
            rawDpr
          )
        : rawDpr;
      // B7.50 — a 600px phone instrument at DPR 2 renders ~1.4M pixels per
      // frame before post-processing. Cap settled mobile DPR as well as gesture
      // DPR; 1.25 remains crisp at this physical size and cuts fragment work by
      // more than half versus DPR 2.
      const mobileFastPath = _isTouchOptimizedSurface();
      const mobileSettledDprCap = mobileFastPath ? MOBILE_SETTLED_DPR_CAP : Infinity;
      const pixelRatio = Math.min(tierCappedDpr, Number(quality.pixelRatioMax ?? tierCappedDpr), rawDpr, mobileSettledDprCap);
      try {
        _markStage("renderer", "running");
        _pushInitTimeline("three-webgl-renderer-create-requested");
        const lowPowerRenderer = quality === globalThis.LivingTimeSphereM?.QUALITY_PRESETS?.lowpower;
        const powerPreference = lowPowerRenderer ? "low-power" : "high-performance";
        // MSAA is disproportionately expensive on dense phone canvases and the
        // instrument already uses line/point geometry that remains readable at
        // the adaptive DPR. Desktop keeps the authored quality preset.
        const antialias = mobileFastPath ? !lowPowerRenderer : quality.antialias !== false;
        _activeWebGlContext = _canvas.getContext("webgl2", {
          alpha: false,
          antialias,
          depth: true,
          stencil: false,
          powerPreference,
          preserveDrawingBuffer: false,
        });
        if (!_activeWebGlContext) {
          const error = new Error("Authoritative WebGL2 context creation failed.");
          error.code = "WEBGL2_REQUIRED";
          throw error;
        }
        _canvas.dataset.sphereContextActive = "true";
        _renderer = new THREE.WebGLRenderer({
          canvas:    _canvas,
          context:   _activeWebGlContext,
          antialias,
          alpha:     false,
          powerPreference,
        });
      } catch (err) {
        // WebGLRenderer constructor can throw if context creation fails.
        const reason = err?.code === "WEBGL2_REQUIRED"
          ? (globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.WEBGL2_REQUIRED ?? "webgl2-required")
          : (globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.CANVAS_INIT_FAILED ?? "webgl-context-failed");
        _lastInitError = { reason, detail: String(err) };
        try { _activeWebGlContext?.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch { /* best-effort cleanup */ }
        _activeWebGlContext = null;
        if (_canvas?.dataset) _canvas.dataset.sphereContextActive = "false";
        if (_canvas && _canvas.parentNode) _canvas.parentNode.removeChild(_canvas);
        _canvas = null;
        _markStage("renderer", "failed");
        _initEndedAt = performance.now();
        return { success: false, reason, detail: String(err) };
      }
      _markStage("renderer", "created");
      _pushInitTimeline("three-webgl-renderer-created");

      // Attach WebGL context-loss guard via ObservatoryCapabilityManager.
      // On context loss: stop the animation loop, mark renderer as not
      // initialized, and invoke the mount-layer callback so SVG fallback
      // activates immediately.
      // On restoration: invoke the mount-layer callback so it can
      // teardown stale resources and attempt a clean reinit.
      _contextLossDispose = globalThis.ObservatoryCapabilityManager?.attachContextLossGuard(_canvas, {
        onLost() {
          const reason = globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.CONTEXT_LOST ?? "CONTEXT_LOST";
          _lastInitError = { reason, detail: "WebGL context was lost." };
          _markStage("context", "lost");
          _contextLostAt = Date.now();
          _contextLossCount += 1;
          _initialized = false;
          // Stop the animation loop so we don't render with a lost context.
          try { globalThis.LivingTimeSphereAnimation?.stop?.(); } catch { /* best-effort */ }
          console.warn(`[LivingTimeSphere] 3D context lost (${reason}). Activating SVG fallback.`);
          // Notify mount layer — mount will show SVG fallback.
          try { _onContextLostCb?.(); } catch { /* mount notification is best-effort */ }
        },
        onRestored() {
          _restoreAttempts += 1;
          _markStage("context", "restored");
          _contextRestoredAt = Date.now();
          _contextRestoreCount += 1;
          console.info("[LivingTimeSphere] WebGL context restored — notifying mount for reinit.");
          // Notify mount layer — mount will teardown stale resources and reinit.
          try { _onContextRestoredCb?.(); } catch { /* mount notification is best-effort */ }
        },
      }) ?? (() => {});
      _markStage("context", "active");
      _renderer.setPixelRatio(pixelRatio);
      _appliedDpr = pixelRatio;
      _baseDpr = pixelRatio;
      _quality = quality;

      _renderer.setSize(w, h);
      _recordCanvasConnection("after-setsize");
      _pushInitTimeline("renderer-set-size", { width: w, height: h });

      // ── Camera ────────────────────────────────────────────────────
      _markStage("camera", "running");
      _calendarDisclosureDirty = true;
      _camera = globalThis.LivingTimeSphereCamera.create(THREE, w, h);
      _countLifecycle("cameraCreateCount");
      _markStage("camera", "created");
      _pushInitTimeline("camera-aspect-updated", { aspect: Number(_camera?.aspect || 0) });
      globalThis.LivingTimeSphereCamera.onChangeCallback(() => {
        _calendarDisclosureDirty = true;
        _syncSemanticZoomFromCamera(false);
        _moonLabelManager?.markDirty();
        globalThis.LivingTimeSphereAnimation.markDirty();
      });

      // ── Build scene ───────────────────────────────────────────────
      _markStage("scene", "running");
      buildScene();
      _markStage("scene", "created");

      // ── Load initial data ─────────────────────────────────────────
      _environmentController.initialize(environmentState || globalThis.SofEnvironmentState?.getEnvironmentState?.() || EMPTY_ENVIRONMENT_STATE);
      _markStage("geometry", "running");
      updateScene(model, spiral, selectedYear, visibleLayers, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, motionMode, semanticZoomState);
      _markStage("geometry", "created");
      _syncCameraFocus(model, spiral, selectedYear, false);

      // B7.50: extension hydration no longer blocks first paint. The scheduler is
      // armed only after the core scene has passed readiness and become interactive.

      // ── Animation ─────────────────────────────────────────────────
      globalThis.LivingTimeSphereAnimation.applyPreset(quality);
      globalThis.LivingTimeSphereAnimation.setReducedMotion(reducedMotion || _prefersReducedMotion());
      globalThis.LivingTimeSphereAnimation.setLowPower(_motionMode === "still" || _dprTier === "lowpower");
      globalThis.LivingTimeSphereAnimation.attachPageVisibility();
      globalThis.LivingTimeSphereAnimation.attachIntersection(_canvas);

      // Start idle drift if quality allows
      if (motionMode === "drift" && quality.idleDrift && !_prefersReducedMotion()) {
        globalThis.LivingTimeSphereCamera.startDrift(performance.now());
      }

      globalThis.LivingTimeSphereAnimation.start(render, error => {
        _lastInitError = {
          reason: globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.INIT_EXCEPTION ?? "init-exception",
          detail: `Animation frame failed: ${String(error)}`,
        };
        _initialized = false;
        try { _onContextLostCb?.(); } catch { /* mount notification is best-effort */ }
      });
      _countLifecycle("rafLoopStartCount");
      globalThis.LivingTimeSphereAnimation.markDirty();

      // ── Pointer interaction ────────────────────────────────────────
      _wirePointerEvents(container, onYearSelect, onMarkerSelect);
      _markStage("listeners", "attached");

      // Build Moon label anchors and set up DOM elements
      _buildMoonAnchors(viewMode);
      _setupMoonLabelEls(container);
      _moonLabelManager?.markDirty();
      _markStage("semanticZoom", "initialized");

      // ── Resize ────────────────────────────────────────────────────
      _wireResize(container);

      _markStage("firstFrame", "requested");
      try {
        await new Promise((resolve, reject) => {
          requestAnimationFrame(() => {
            if (initWasCancelled()) { resolve(); return; }
            _pushInitTimeline("first-request-animation-frame");
            try {
              _pushInitTimeline("first-render-call");
              render(performance.now());
              resolve();
            } catch (e) {
              reject(e);
            }
          });
        });
        if (initWasCancelled()) return cancelledResult();
        _markStage("firstFrame", "rendered");
        _firstFrameTimestamp = Date.now();
        _recordCanvasConnection("after-first-frame");
        _pushInitTimeline("first-frame-completed");
        // B7.51 — non-critical UI/import tooling begins only after the core
        // WebGL calendar is already visible and interactive.
        container.dispatchEvent?.(new CustomEvent("sof:sphere-first-frame", {
          bubbles: true,
          detail: { timestamp: _firstFrameTimestamp }
        }));
        _probeFirstFramePixelHealth();
      } catch (err) {
        _markStage("firstFrame", "failed");
        _lastInitError = {
          reason: globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.INIT_EXCEPTION ?? "init-exception",
          detail: `First-frame render failed: ${String(err)}`,
        };
        teardown();
        _initEndedAt = performance.now();
        return { success: false, reason: _lastInitError.reason, detail: _lastInitError.detail };
      }

      let readiness = _validateSceneReadiness({ requireFirstFrame: true });
      if (!readiness?.ready) {
        try {
          updateScene(model, spiral, selectedYear, visibleLayers, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, motionMode, semanticZoomState);
          render(performance.now());
        } catch { /* best-effort recovery pass */ }
        readiness = _validateSceneReadiness({ requireFirstFrame: true });
      }
      if (!readiness?.ready) {
        _markStage("geometry", "failed");
        _lastInitError = {
          reason: "SCENE_CONTENT_INCOMPLETE",
          detail: `3D scene readiness gate failed: ${(readiness?.reasons || []).join(", ") || "unknown"}`,
        };
        teardown();
        _initEndedAt = performance.now();
        return { success: false, reason: _lastInitError.reason, detail: _lastInitError.detail };
      }

      _initialized = true;
      _lastInitError = null;
      _scheduleDeferredVisualHydration();
      _scheduleDeferredExtensionHydration();

      // Apply the newest state that arrived while Three.js was loading. Without
      // this handoff a fast first temporal sync can be dropped and only become
      // visible after Play or another later interaction forces a refresh.
      const pendingRefresh = _pendingRefresh;
      _pendingRefresh = null;
      if (pendingRefresh?.model) {
        _pushInitTimeline("pending-refresh-commit", {
          selectedYear: Number(pendingRefresh.selectedYear || 0),
          viewMode: pendingRefresh.viewMode || "today"
        });
        refresh(
          pendingRefresh.model,
          pendingRefresh.spiral,
          pendingRefresh.selectedYear,
          pendingRefresh.visibleLayers,
          pendingRefresh.viewMode,
          pendingRefresh.moonLabelMode,
          pendingRefresh.moonLabelDistance,
          pendingRefresh.dayLabelMode,
          pendingRefresh.connectionRegistry,
          pendingRefresh.motionMode,
          pendingRefresh.semanticZoomState
        );
        render(performance.now());
      }

      _recordCanvasConnection("lifecycle-transition-ready");
      _initEndedAt = performance.now();
      return { success: true };

    } catch (err) {
      if (initWasCancelled()) return cancelledResult();
      const failure = { reason: globalThis.ObservatoryCapabilityManager?.FALLBACK_REASONS.INIT_EXCEPTION ?? "init-exception", detail: String(err) };
      _lastInitError = failure;
      _markStage("renderer", "failed");
      _initEndedAt = performance.now();
      teardown();
      _lastInitError = failure;
      return { success: false, reason: failure.reason, detail: failure.detail };
    } finally {
      if (initEpoch === _initEpoch) _initializing = false;
    }
  }

  // B7.52.1 — shared mobile/touch capability helper. B7.52 accidentally
  // scoped this inside _wirePointerEvents even though init, deferred hydration,
  // DPR governance and quality paths all call it. Keep one module-level
  // authority so first-frame initialization cannot fail before a canvas exists.
  function _isTouchOptimizedSurface() {
    try {
      return window.innerWidth < 900 || window.matchMedia?.("(pointer: coarse)")?.matches;
    } catch {
      return typeof window !== "undefined" ? window.innerWidth < 900 : false;
    }
  }

  function _prefersReducedMotion() {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
  }

  function _detachPointerEvents() {
    _pointerEventDisposers.splice(0).forEach(dispose => {
      try { dispose(); } catch { /* best-effort listener cleanup */ }
    });
  }

  function _wirePointerEvents(container, onYearSelect, onMarkerSelect) {
    _detachPointerEvents();
    const listen = (target, type, handler, options) => {
      if (!target?.addEventListener) return;
      target.addEventListener(type, handler, options);
      _pointerEventDisposers.push(() => target.removeEventListener(type, handler, options));
    };
    let pinchActive   = false;
    let pinchDist0    = 0;
    let pinchAngle0   = 0;
    let twistTheta0   = 0;
    let twistActive   = false;
    let pointerCache  = new Map();
    let panCentroid0  = null;
    let interactMode  = true;     // Sphere page rebuild (Nov 20, 2026): always interactive — see the canvas creation note. Exit remains possible through the page's own controls (the Freeze path), never by accident of a first touch.
    const TWIST_DEADZONE = 0.09;

    // B7.35 — pointer events can arrive much faster than the display refresh
    // rate. Coalesce camera mutations to one transaction per animation frame so
    // a two-finger gesture does one projection update instead of twist+pinch+pan
    // each independently forcing layout/render work.
    let gestureRaf = null;
    let pendingSinglePointer = null;

    function _flushGestureFrame() {
      if (gestureRaf != null) {
        cancelAnimationFrame(gestureRaf);
        gestureRaf = null;
      }
      const Camera = globalThis.LivingTimeSphereCamera;
      if (!Camera) return;

      if (pointerCache.size === 2) {
        const pts = [...pointerCache.values()];
        const d = Math.hypot(pts[0].clientX - pts[1].clientX, pts[0].clientY - pts[1].clientY);
        const dx = pts[1].clientX - pts[0].clientX;
        const dy = pts[1].clientY - pts[0].clientY;
        const angle = Math.atan2(dy, dx);
        const twistDelta = _angleDelta(angle, pinchAngle0);
        const cx = (pts[0].clientX + pts[1].clientX) / 2;
        const cy = (pts[0].clientY + pts[1].clientY) / 2;
        Camera.batch?.(() => {
          if (Math.abs(twistDelta) > TWIST_DEADZONE || twistActive) {
            twistActive = true;
            Camera.setState?.({ theta: twistTheta0 - twistDelta });
          }
          Camera.onPinchMove(d);
          Camera.onPanMove?.(cx, cy);
        });
        panCentroid0 = { x: cx, y: cy };
        globalThis.LivingTimeSphereAnimation.markDirty();
        return;
      }

      if (pendingSinglePointer && interactMode) {
        const { x, y } = pendingSinglePointer;
        pendingSinglePointer = null;
        const moved = Camera.onPointerMove(x, y);
        if (moved) globalThis.LivingTimeSphereAnimation.markDirty();
      }
    }

    function _scheduleGestureFrame() {
      if (gestureRaf != null) return;
      gestureRaf = requestAnimationFrame(() => {
        gestureRaf = null;
        _flushGestureFrame();
      });
    }

    function _angleDelta(now, start) {
      let delta = now - start;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      return delta;
    }

    function _applyEnvironmentGestureBudget(active) {
      const group =
        _objects?.environmentGroup
        || null;

      if (!group) return;

      const snapshot =
        _normalizedEnvironmentState(
          _environmentState
        );

      const hasData =
        !!(
          _environmentLayerVisible
          && snapshot?.current
        );

      if (!hasData) {
        group.visible = false;
        return;
      }

      /*
       * B7.56 — environment never disappears during camera motion.
       *
       * Only the two highest-overdraw details (cloud belts and precipitation
       * particles) pause while the finger is down. Atmosphere, compass, wind,
       * temperature, pressure and daylight remain physically attached to the
       * rotating sphere.
       */
      group.visible = true;

      if (_objects.environmentShell) {
        _objects.environmentShell.visible =
          _environmentLayerEnabled.atmosphere
          !== false;
      }

      if (_objects.environmentCompass) {
        _objects.environmentCompass.visible =
          _environmentLayerEnabled.atmosphere
          !== false;
      }

      if (_objects.environmentWindVectors) {
        _objects.environmentWindVectors.visible =
          _environmentLayerEnabled.wind
          !== false;
      }

      if (_objects.environmentTemperatureArc) {
        _objects.environmentTemperatureArc.visible =
          _environmentLayerEnabled.temperature
          !== false;
      }

      if (_objects.environmentTemperatureMarker) {
        _objects.environmentTemperatureMarker.visible =
          _environmentLayerEnabled.temperature
          !== false;
      }

      if (_objects.environmentPressureRing) {
        _objects.environmentPressureRing.visible =
          _environmentLayerEnabled.pressure
          !== false;
      }

      if (_objects.environmentTerminator) {
        _objects.environmentTerminator.visible =
          _environmentLayerEnabled.radiation
          !== false;
      }

      /*
       * B7.61 — during a gesture the cloud shell and precipitation FADE
       * to half presence instead of switching off, then restore. The
       * re-apply recomputes their opacities with the gesture dim factor
       * from the same sky state, so data and picture stay in step.
       */
      _environmentGestureDim = active ? 0.5 : 1;
      _applyEnvironmentState();

      if (_objects.environmentCloudBands) {
        _objects.environmentCloudBands.visible =
          _environmentLayerEnabled.clouds
             !== false;
      }

      if (_objects.environmentPrecip) {
        const precipitation =
          Math.max(
            0,
            _num(
              snapshot?.current?.precipitation,
              0
            )
          );

        _objects.environmentPrecip.visible =
          precipitation > 0.02
          && _environmentLayerEnabled.precipitation
             !== false;
      }
    }

    function _applyGestureVisualBudget(active) {
      if (!_objects) return;
      if (active) {
        // B7.48: while the finger is moving, keep the calendar, Today, lunar/solar
        // reference and schedule atlas; suspend decorative/high-overdraw layers.
        for (const object of [
          _objects.starField, _objects.hazeShell, _objects.planetaryGroup,
          _objects.connectionGroup, _objects.recurrenceGroup,
          _objects.spiralGroup
        ]) {
          if (object) object.visible = false;
        }

        _applyEnvironmentGestureBudget(true);
      } else {
        _applyLayerVisibility(_visibleLayers, _semanticZoomState || { band: "medium", visibility: {} });
        _applyModeVisibilityOverrides(_visibleLayers);
        if (_objects.starField) _objects.starField.visible = Number(_quality?.starCount || 0) > 0;
        if (_objects.hazeShell) _objects.hazeShell.visible = _quality?.glow !== false;
        _applyEnvironmentGestureBudget(false);
      }
    }

    function setCameraGestureActive(active) {
      _cameraGestureActive = !!active;
      // B7.51: interaction changes the mobile disclosure aperture (1 Moon while
      // moving, 3 after settle), so dates + symbols + Moon numbers update once.
      _calendarDisclosureDirty = true;
      if (_labelSettleTimer) { clearTimeout(_labelSettleTimer); _labelSettleTimer = null; }
      container.classList?.toggle?.("is-camera-gesture-active", _cameraGestureActive);
      _applyGestureVisualBudget(_cameraGestureActive);

      // B7.48 — interaction resolution scaling. On touch devices, rendering at a
      // high device DPR while the camera is moving wastes fill-rate on pixels the
      // eye cannot inspect. Temporarily render near 1× during the gesture, then
      // restore full quality once motion settles. This changes no geometry/state.
      if (_renderer && _isTouchOptimizedSurface()) {
        if (_cameraGestureActive) {
          if (_gestureRestoreDpr == null) _gestureRestoreDpr = Number(_appliedDpr || 1);
          const gestureDpr = Math.min(
            Number(_gestureRestoreDpr || 1),
            _activeTier === "lowpower" ? MOBILE_GESTURE_DPR_LOWPOWER : MOBILE_GESTURE_DPR_CAP
          );
          if (Math.abs(Number(_appliedDpr || 1) - gestureDpr) > 0.01) {
            _renderer.setPixelRatio(gestureDpr);
            _appliedDpr = gestureDpr;
          }
        } else if (_gestureRestoreDpr != null) {
          const restoreDpr = _gestureRestoreDpr;
          _gestureRestoreDpr = null;
          _renderer.setPixelRatio(restoreDpr);
          _appliedDpr = restoreDpr;
        }
      }

      if (!_cameraGestureActive) {
        _labelSettleTimer = setTimeout(() => {
          _lastLabelProjectionKey = "";
          _updateMoonLabels(_viewMode, performance.now(), true);
          globalThis.LivingTimeSphereAnimation?.markDirty?.();
        }, 90);
      }
    }

    function enterInteractMode() {
      interactMode = true;
      if (_canvas) _canvas.style.touchAction = "none";
      if (_isTouchOptimizedSurface()) {
        const interactionFps = _activeTier === "lowpower"
          ? MOBILE_INTERACTION_FPS_LOWPOWER
          : MOBILE_INTERACTION_FPS;
        globalThis.LivingTimeSphereAnimation?.setInteractionActive?.(true, interactionFps);
      }
      container.dispatchEvent(new CustomEvent("sphere:interact-start", { bubbles: true }));
    }
    function exitInteractMode() {
      interactMode = false;
      if (_canvas) _canvas.style.touchAction = "pan-y";
      globalThis.LivingTimeSphereCamera.onPointerUp();
      globalThis.LivingTimeSphereCamera.onPanEnd?.();
      globalThis.LivingTimeSphereAnimation?.setInteractionActive?.(false);
      if (_motionMode === "drift" && _quality?.idleDrift && !_prefersReducedMotion()) {
        globalThis.LivingTimeSphereCamera.startDrift(performance.now());
      }
      container.dispatchEvent(new CustomEvent("sphere:interact-end", { bubbles: true }));
    }

    listen(container, "sphere:interact-request-start", () => {
      enterInteractMode();
    });
    listen(container, "sphere:interact-request-end", () => {
      exitInteractMode();
    });

    listen(_canvas, "pointerdown", e => {
      _hideFloatingLabel();
      pointerCache.set(e.pointerId, e);
      setCameraGestureActive(true);

      if (pointerCache.size === 2) {
        // Pinch start
        const pts = [...pointerCache.values()];
        const dx = pts[1].clientX - pts[0].clientX;
        const dy = pts[1].clientY - pts[0].clientY;
        const d = Math.hypot(pts[0].clientX - pts[1].clientX, pts[0].clientY - pts[1].clientY);
        pinchDist0 = d;
        pinchAngle0 = Math.atan2(dy, dx);
        twistTheta0 = Number(globalThis.LivingTimeSphereCamera?.getState?.().theta) || 0;
        twistActive = false;
        globalThis.LivingTimeSphereCamera.onPinchStart(d);
        panCentroid0 = { x: (pts[0].clientX + pts[1].clientX) / 2, y: (pts[0].clientY + pts[1].clientY) / 2 };
        globalThis.LivingTimeSphereCamera.onPanStart?.(panCentroid0.x, panCentroid0.y);
        pinchActive = true;
        enterInteractMode();
        e.preventDefault();
        return;
      }

      // On narrow screens (< 480 px), require deliberate interact mode
      // — except in the app's own shell. v63.30 (the touch diagnosis,
      // Dec 23, 2026): every total touch failure in this repair's
      // history came through this gate standing shut with no visible
      // word (v63.28's lost arm; the state the v63.29 armproofs
      // reproduced — alive, turning, dead to every drag). The
      // rebuild's standing design for the keeper's own phone is
      // "always interactive" (the interactMode note above), so in
      // app mode (html.sof-app-mode) a press on the Sphere's face is
      // itself the deliberate act: it falls through to
      // enterInteractMode() below and arms from the press. The web
      // face keeps the gate exactly as it stood. Control handling
      // only — no geometry, camera, motion, or label is touched.
      if (window.innerWidth < 480 && !interactMode
          && !document.documentElement.classList.contains("sof-app-mode")) return;

      enterInteractMode();
      globalThis.LivingTimeSphereCamera.onPointerDown(e.clientX, e.clientY);
      // v63.30: a capture-less pointer (synthetic, or already
      // released by the platform) throws here — the bench's
      // dragproof caught the throw in the open, Dec 23, 2026 —
      // and a throw mid-handler skips the dirty mark and the
      // preventDefault below. The capture is a courtesy; the
      // drag must never depend on it succeeding.
      try { _canvas.setPointerCapture(e.pointerId); } catch { /* the drag road stands without it */ }
      globalThis.LivingTimeSphereAnimation.markDirty();
      e.preventDefault();
    });

    listen(_canvas, "pointermove", e => {
      pointerCache.set(e.pointerId, e);

      if (pointerCache.size === 2) {
        _scheduleGestureFrame();
        e.preventDefault();
        return;
      }

      if (!interactMode) return;
      pendingSinglePointer = { x: e.clientX, y: e.clientY };
      _scheduleGestureFrame();
      e.preventDefault();
    }, { passive: false });

    listen(_canvas, "pointerup", e => {
      _flushGestureFrame();
      pointerCache.delete(e.pointerId);
      if (pinchActive && pointerCache.size < 2) {
        globalThis.LivingTimeSphereCamera.onPinchEnd();
        globalThis.LivingTimeSphereCamera.onPanEnd?.();
        panCentroid0 = null;
        pinchActive = false;
        pinchDist0 = 0;
        pinchAngle0 = 0;
        twistActive = false;
        if (pointerCache.size === 1) {
          const [remaining] = pointerCache.values();
          if (remaining) globalThis.LivingTimeSphereCamera.onPointerDown(remaining.clientX, remaining.clientY);
        }
      }
      if (pointerCache.size === 0) {
        // Sphere page rebuild (Nov 20, 2026): the gesture restore is
        // unconditional. It used to be gated on interactMode, so in
        // the old resting state a horizontal drag applied the
        // gesture visual budget and nothing ever restored it.
        setCameraGestureActive(false);
        // B7.3: releasing the finger ends camera motion, not interaction mode.
        // The explicit Exit button returns page scrolling. This keeps the
        // sphere controllable across repeated gestures without re-arming it.
        globalThis.LivingTimeSphereCamera.onPointerUp();
        globalThis.LivingTimeSphereCamera.onPanEnd?.();
        globalThis.LivingTimeSphereCamera.stopDrift?.();
        globalThis.LivingTimeSphereAnimation?.setInteractionActive?.(false);
      }
      // While interaction mode is armed the camera must stop when the user
      // stops. Idle drift may resume only after explicit Exit Interaction.
      if (!interactMode && _motionMode === "drift" && _quality?.idleDrift && !_prefersReducedMotion()) {
        globalThis.LivingTimeSphereCamera.startDrift(performance.now());
      }
    });

    listen(_canvas, "pointercancel", e => {
      pointerCache.delete(e.pointerId);
      if (pointerCache.size === 0) setCameraGestureActive(false);
      globalThis.LivingTimeSphereCamera.onPointerUp();
      globalThis.LivingTimeSphereCamera.onPanEnd?.();
      globalThis.LivingTimeSphereCamera.onPinchEnd();
      globalThis.LivingTimeSphereAnimation?.setInteractionActive?.(false);
      pinchActive = false;
      pinchDist0 = 0;
      pinchAngle0 = 0;
      twistActive = false;
      // Cancellation stops movement but preserves the explicitly armed mode.
      // Only the Exit Interaction control leaves interaction mode.
      globalThis.LivingTimeSphereCamera.stopDrift?.();
    });

    // Wheel zoom (desktop)
    listen(_canvas, "wheel", e => {
      globalThis.LivingTimeSphereCamera.onWheel(e);
      globalThis.LivingTimeSphereAnimation.markDirty();
      e.preventDefault();
    }, { passive: false });

    // Raycasting for marker selection on click
    let _clickStart = { x: 0, y: 0 };
    listen(_canvas, "pointerdown", e => {
      if (pointerCache.size === 1) { _clickStart = { x: e.clientX, y: e.clientY }; }
    });
    listen(_canvas, "pointerup", e => {
      const dx = Math.abs(e.clientX - _clickStart.x);
      const dy = Math.abs(e.clientY - _clickStart.y);
      if (dx < 6 && dy < 6) _handleClick(e, onYearSelect, onMarkerSelect);
    });
  }

  function _getMarkerLabel(type) {
    if (!_model) return "";
    const tp = _model.todayPatternPosition;
    if (type === "today") {
      if (tp && tp.moon != null) {
        return `Today\nMoon ${tp.moon} · Day ${tp.day}\nDay ${tp.dayOfPatternYear}/364`;
      }
      return "Today";
    }
    if (type === "equinox") {
      return `Equinox Gate\n${_model.year} March Equinox\nAngle ${_model.passageStartAngle?.toFixed(1)}°`;
    }
    if (type === "yearGate") {
      return "Year Gate\nMoon 1 · Day 1\nAngle 0°";
    }
    if (type === "lunar") {
      return `Lunar Position\n${_model.markers?.lunarMarker?.label || "Lunar marker"}\n${_model.markers?.lunarMarker?.detail || ""}`;
    }
    if (type === "selected-day") {
      const selected = _model?.selectedPatternPosition;
      if (selected?.moon != null) {
        return `Selected Day\nMoon ${selected.moon} · Day ${selected.day}\nDay ${selected.dayOfPatternYear}/364`;
      }
      return "Selected Day";
    }
    if (type === "solar-selected") {
      const selected = _model?.selectedPatternPosition;
      return `Selected\nSeasonal position (approx.)\n${selected?.solar?.gate || "Solar position"} ${selected?.solar?.element ? `· ${selected.solar.element}` : ""}`;
    }
    if (type === "lunar-selected") {
      const selected = _model?.selectedPatternPosition;
      return `Selected Lunar\n${selected?.lunarPhase || "Lunar state"}\n${selected?.lunarIllumination != null ? `${selected.lunarIllumination}%` : ""}`;
    }
    return type;
  }

  function _ensureFloatingLabel(container) {
    if (!_floatingLabelEl) {
      _floatingLabelEl = document.createElement("div");
      _floatingLabelEl.className = "sphere-floating-label";
      _floatingLabelEl.style.cssText = "position:absolute;pointer-events:none;display:none;z-index:40;background:rgba(4,8,13,.985);border:1px solid rgba(163,211,211,.30);border-radius:.72rem;box-shadow:0 10px 30px rgba(0,0,0,.72);padding:.42rem .58rem;color:#edf9f6;isolation:isolate;";
      container.style.position = "relative";
      container.appendChild(_floatingLabelEl);
    }
  }

  function _showFloatingLabel(worldPos, text, clientX, clientY) {
    if (!_floatingLabelEl || !_camera || !_canvas) return;
    const rect = _canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    _floatingLabelEl.innerHTML = text.replace(/\n/g, "<br>");
    _floatingLabelEl.style.display = "block";
    const width = _floatingLabelEl.offsetWidth || 170;
    const height = _floatingLabelEl.offsetHeight || 62;
    const left = Math.max(8, Math.min(rect.width - width - 8, x + 12));
    const top = Math.max(8, Math.min(rect.height - height - 8, y - 12));
    _floatingLabelEl.style.left = `${left}px`;
    _floatingLabelEl.style.top  = `${top}px`;
    if (_floatingTimeout) clearTimeout(_floatingTimeout);
    _floatingTimeout = setTimeout(() => {
      if (_floatingLabelEl) _floatingLabelEl.style.display = "none";
    }, 4000);
  }

  function _hideFloatingLabel() {
    if (_floatingLabelEl) _floatingLabelEl.style.display = "none";
    if (_floatingTimeout) clearTimeout(_floatingTimeout);
  }

  function _extensionPickContext(
    event
  ) {
    if (
      !_camera
      || !_renderer
      || !_canvas
    ) {
      return null;
    }

    const THREE =
      globalThis.THREE;

    if (
      !THREE?.Raycaster
      || !THREE?.Vector2
    ) {
      return null;
    }

    const rect =
      _canvas.getBoundingClientRect();

    if (
      !rect.width
      || !rect.height
    ) {
      return null;
    }

    const pointer =
      new THREE.Vector2(
        (
          (
            event.clientX
            - rect.left
          )
          / rect.width
        ) * 2 - 1,

        -(
          (
            event.clientY
            - rect.top
          )
          / rect.height
        ) * 2 + 1
      );

    const raycaster =
      new THREE.Raycaster();

    raycaster.setFromCamera(
      pointer,
      _camera
    );

    return {
      THREE,
      scene:
        _scene,
      camera:
        _camera,
      renderer:
        _renderer,
      container:
        _container,
      model:
        _model,
      spiral:
        _spiral,
      selectedYear:
        _selectedYear,
      viewMode:
        _viewMode,
      visibleLayers:
        _visibleLayers,
      semanticZoomState:
        _semanticZoomState,
      tier:
        _activeTier,
      raycaster,
      ray:
        raycaster.ray,
      pointer: {
        x:
          pointer.x,
        y:
          pointer.y,
        clientX:
          event.clientX,
        clientY:
          event.clientY,
        pointerType:
          event.pointerType
          || "mouse"
      },
      requestRender() {
        globalThis
          .LivingTimeSphereAnimation
          ?.markDirty?.();
      }
    };
  }

  function _handleExtensionPick(
    event,
    onMarkerSelect
  ) {
    const host =
      globalThis
        .LivingTimeSphereExtensionHost;

    if (
      !host?.pickAll
    ) {
      return false;
    }

    const context =
      _extensionPickContext(
        event
      );

    if (!context) {
      return false;
    }

    const result =
      host.pickAll(
        context
      );

    if (
      !result
      || result.handled === false
    ) {
      return false;
    }

    if (
      result.type === "year"
      && Number.isFinite(
        Number(result.year)
      )
    ) {
      onMarkerSelect?.({
        type:
          "temporal-year",
        year:
          Number(result.year),
        patternDay:
          Number(
            result.patternDay
          )
          || null,
        source:
          result.extensionId
          || "extension",
        semanticRole:
          result.semanticRole
          || null,
        metadata:
          result
      });

      return true;
    }

    onMarkerSelect?.({
      type:
        result.type
        || "extension",
      source:
        result.extensionId
        || "extension",
      metadata:
        result
    });

    return true;
  }

  function _handleClick(e, onYearSelect, onMarkerSelect) {
    /* B7.14: base calendar picking owns empty sphere taps. Scheduled/Life
     * Atlas extensions are consulted only after explicit marker raycasts, so
     * transparent schedule hit targets can never hijack an arbitrary day tap. */
    if (!_renderer || !_scene || !_camera || !_THREE) return;
    const THREE = _THREE;
    const rect  = _canvas.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width)  * 2 - 1,
      -((e.clientY - rect.top)  / rect.height) * 2 + 1
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, _camera);

    const namedMarkers = [
      _objects.todayMarker,
      _objects.selectedDayMarker,
      _objects.equinoxGate,
      _objects.yearGate,
      _objects.lunarMarker,
      _objects.solarSelectedMarker,
      _objects.lunarSelectedMarker,
      ...(_objects.planetMarkers || []),
      ...(_objects.locationSeasonGates || [])
    ].filter(Boolean).filter(m => m.visible);
    const namedHits = raycaster.intersectObjects(namedMarkers);
    if (namedHits.length > 0) {
      const obj = namedHits[0].object;
      const type = obj.name === "todayMarker" ? "today"
                 : obj.name === "selectedDayMarker" ? "selected-day"
                 : obj.name === "equinoxGate" ? "equinox"
                 : obj.name === "yearGate"    ? "yearGate"
                 : obj.name === "lunarMarker" ? "lunar"
                 : obj.name === "solarSelectedMarker" ? "solar-selected"
                 : obj.name === "lunarSelectedMarker" ? "lunar-selected"
                 : obj.userData?.type === "planet" ? "planet"
                 : obj.userData?.type === "season-gate" ? "season-gate"
                 : "unknown";
      const markerText = type === "planet"
        ? `${obj.userData?.glyph || ""} ${obj.userData?.name || "Planet"}\n${Number(obj.userData?.longitude || 0).toFixed(1)}° ecliptic longitude${Number.isFinite(Number(obj.userData?.latitude)) ? ` · ${Number(obj.userData.latitude).toFixed(1)}° latitude` : ""}\n${obj.userData?.approximate ? "Approximate low-precision position" : "Ephemeris position"}`
        : type === "season-gate"
          ? `${obj.userData?.label || "Seasonal gate"}\n${obj.userData?.seasonAfterGate ? `Begins ${obj.userData.seasonAfterGate} for this location` : "Seasonal boundary"}`
          : _getMarkerLabel(type);
      _showFloatingLabel(obj.position, markerText, e.clientX, e.clientY);
      if (onMarkerSelect) onMarkerSelect({ type, year: _model?.year, metadata: obj.userData || null });
      return;
    }

    /*
     * The kept-record marks explain themselves (Dec 6, 2026 —
     * the take-charge pass, closing the Dec 3 gap "every mark
     * explaining itself at a touch"): a tap that lands on a
     * teal gem or a warm trail light names the day it stands
     * on and what the mark means, in one breath. The mark
     * answers for itself and the tap goes no further — the
     * day beneath stays tappable everywhere around the mark.
     */
    const recordMarkGroups = [
      _objects.armillaryRecordGroup,
      _objects.armillaryTrailGroup,
    ].filter(g => g && g.visible);
    if (recordMarkGroups.length) {
      const markHits = raycaster.intersectObjects(recordMarkGroups, true);
      if (markHits.length > 0) {
        const obj = markHits[0].object;
        const dayOfYear = Number(obj.userData?.dayOfPatternYear || 0);
        if (dayOfYear >= 1 && dayOfYear <= 364) {
          const moonOfDay = Math.floor((dayOfYear - 1) / 28) + 1;
          const dayOfMoon = ((dayOfYear - 1) % 28) + 1;
          const markText = obj.userData?.type === "trail-light"
            ? `Pattern Day ${dayOfYear} · Moon ${moonOfDay} Day ${dayOfMoon}\nA warm light: a day you have actually stood on. A plan kept, a practice done, or a game stamped.`
            : `Pattern Day ${dayOfYear} · Moon ${moonOfDay} Day ${dayOfMoon}\nA teal gem: a day that carries a plan in your own record.`;
          _showFloatingLabel(obj.position, markText, e.clientX, e.clientY);
          if (onMarkerSelect) onMarkerSelect({ type: obj.userData?.type || "record-mark", year: _model?.year, metadata: obj.userData || null });
          return;
        }
      }
    }

    const markers = (_objects.spiralMarkers || []).filter(m => m.visible);
    const hits    = raycaster.intersectObjects(markers);
    if (hits.length > 0) {
      const year = hits[0].object.userData.year;
      if (year && onYearSelect) onYearSelect(year);
      if (year && onMarkerSelect) onMarkerSelect({ type: "year", year });
      // B7.30 — selecting historical geometry is allowed, but no floating
      // year bubble is drawn over the calendar. The navigator above the sphere
      // is the authoritative year readout/control.
      return;
    }

    const extensionHit =
      globalThis
        .LivingTimeSphereExtensionHost
        ?.pickAll?.(
          _extensionContext({
            lifecycle:
              "pointer-select",

            raycaster,

            pointer: {
              clientX:
                e.clientX,
              clientY:
                e.clientY
            }
          })
        );

    if (
      extensionHit?.handled
    ) {
      const worldPosition =
        extensionHit.position || {
          x: 0,
          y: 0,
          z: 0
        };

      _showFloatingLabel(
        new THREE.Vector3(
          Number(worldPosition.x) || 0,
          Number(worldPosition.y) || 0,
          Number(worldPosition.z) || 0
        ),
        extensionHit.label ||
          "Life Atlas",
        e.clientX,
        e.clientY
      );

      onMarkerSelect?.({
        type:
          extensionHit.type ||
          "life-atlas-world",

        year:
          extensionHit.temporal
            ?.patternYear ??
          extensionHit.temporal
            ?.year ??
          _model?.year,

        metadata:
          extensionHit
      });

      globalThis
        .LivingTimeSphereAnimation
        ?.markDirty?.();

      return;
    }

    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const point = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(plane, point)) {
      return;
    }

    const radius = Math.hypot(point.x, point.z);
    const patternRadius = globalThis.LivingTimeSphereM?.SIZES?.patternRing || 1;
    const angle = ((Math.atan2(point.z, point.x) * 180) / Math.PI + 90 + 360) % 360;

    // B7.19: the readable 13 × 4 × 7 matrix is a first-class pick surface. A
    // tap near any calendar cell resolves to that exact Pattern day even when
    // the numeral is hidden by LOD. Scheduled markers are raycast first.
    //
    // B7.61: the search runs against the DISPLAY lanes (nearestDisplayCell),
    // not the canonical lanes. The numerals live on the presentation lanes
    // (1.320 + week × 0.092); the old canonical-lane search (1.298 + week ×
    // 0.030) resolved a tap on a numeral to the next week's cell — the
    // measured +7/+8 wrong-day selection in the lab tap protocol.
    const calendarGeometry = globalThis.LivingTimeSphereCalendarGeometry;
    /*
     * §8.5 — the capture floor (days-visibility law, Dec 6,
     * 2026): a tap landing within 22 px of a drawn day's seat
     * enters the nearest drawn day. The display-cell search
     * measures in radial-factor units, so the 22 px floor is
     * converted through the camera's own projection scale at
     * the ring's depth (22 px of the stage's height, at the
     * camera's standing distance) and floored against the
     * standing 0.12 tolerance — whichever reaches further is
     * the capture, and capture never invents a day beyond the
     * nearest cell the search itself finds.
     */
    const capturePx = 22;
    const camDist = _camera?.position?.length?.() || 0;
    const fovRad = ((Number(_camera?.fov) || 55) * Math.PI) / 180;
    const worldPerPx = camDist > 0 && rect.height > 0
      ? (2 * camDist * Math.tan(fovRad / 2)) / rect.height
      : 0;
    const captureTolerance = worldPerPx > 0 && patternRadius > 0
      ? Math.max(0.12, (capturePx * worldPerPx) / patternRadius)
      : 0.12;
    const matrixHit = calendarGeometry?.nearestDisplayCell?.(
      angle,
      radius / patternRadius,
      {
        dayNumberWeek1: CALENDAR_RAIL.dayNumberPresentationWeek1,
        dayNumberWeekStep: CALENDAR_RAIL.dayNumberPresentationWeekStep,
        maxDistance: captureTolerance
      }
    );
    if (matrixHit) {
      const dayOfPatternYear = Number(matrixHit.dayOfPatternYear);
      const moon = Number(matrixHit.moon);
      const day = Number(matrixHit.moonDay);
      const summary = globalThis.LifeAtlasRecordSphereExtension?.plannerDaySummary?.(
        Number(_selectedYear || _model?.year || new Date().getFullYear()),
        dayOfPatternYear
      ) || { count: 0 };
      globalThis.LivingTimeSphereUi?.selectDay?.(dayOfPatternYear, {
        source: "sphere-calendar-matrix",
        marker: `day-${dayOfPatternYear}`
      });
      if (onMarkerSelect) onMarkerSelect({
        type: "day", moon, day, dayOfPatternYear,
        metadata: { ...matrixHit, scheduleCount: Number(summary.count) || 0 }
      });
      const scheduleLine = summary.count
        ? `\n${summary.count} scheduled${summary.primaryTitle ? ` · ${summary.primaryTitle}` : ""}`
        : "";
      _showFloatingLabel(
        point,
        `Selected Day\nMoon ${moon} · Day ${day}\nDay ${dayOfPatternYear}/364${scheduleLine}`,
        e.clientX, e.clientY
      );
      return;
    }

    if (radius >= patternRadius * 0.82 && radius <= patternRadius * 1.12) {
      const dayOfPatternYear = globalThis.LivingTimeSphereModel?.dayOfYearForPatternAngle
        ? globalThis.LivingTimeSphereModel.dayOfYearForPatternAngle(angle)
        : Math.max(1, Math.min(364, Math.floor((angle / 360) * 364) + 1));
      const moon = Math.max(1, Math.min(13, Math.floor((dayOfPatternYear - 1) / 28) + 1));
      const day = ((dayOfPatternYear - 1) % 28) + 1;
      const metadataBase = globalThis.LivingTimeSphereModel?.dayMetadataForDayOfYear
        ? globalThis.LivingTimeSphereModel.dayMetadataForDayOfYear(dayOfPatternYear)
        : { type: "living-day", moon, day, dayOfPatternYear };
      const metadata = { ...metadataBase };
      if (globalThis.PatternCalendar?.epochForYear && _model?.year) {
        const epoch = globalThis.PatternCalendar.epochForYear(_model.year);
        if (epoch instanceof Date && !Number.isNaN(epoch.getTime())) {
          const date = new Date(epoch.getTime() + (dayOfPatternYear - 1) * 86400000);
          metadata.civilDate = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
        }
      }
      if (onMarkerSelect) onMarkerSelect({ type: "day", moon, day, dayOfPatternYear, metadata });
      _showFloatingLabel(point, `Selected Day\nMoon ${moon} · Day ${day}\nDay ${dayOfPatternYear}/364`, e.clientX, e.clientY);
      return;
    }

    if (radius >= patternRadius * 0.35 && radius < patternRadius * 0.82) {
      const moon = Math.max(1, Math.min(13, Math.floor((angle / 360) * 13) + 1));
      if (onMarkerSelect) onMarkerSelect({ type: "moon", moon, day: 1 });
      _showFloatingLabel(point, `Moon ${moon}\nTap outer ring for a day`, e.clientX, e.clientY);
    }
  }

  function _wireResize(container) {
    if (typeof ResizeObserver === "undefined") return;
    _resizeObserver?.disconnect?.();
    _lastResizeWidth = 0;
    _lastResizeHeight = 0;
    _countLifecycle("resizeObserverCreateCount");
    _resizeObserver = new ResizeObserver(() => {
      if (!_renderer || !_canvas || !_camera) return;
      const rect = container.getBoundingClientRect();
      const w    = Math.round(Math.max(rect.width  || 320, 100));
      const h    = Math.round(Math.max(rect.height || 320, 100));
      if (w === _lastResizeWidth && h === _lastResizeHeight) return;
      _lastResizeWidth = w;
      _lastResizeHeight = h;
      _renderer.setSize(w, h);
      globalThis.LivingTimeSphereCamera.resize(w, h);
      _moonLabelManager?.markDirty();
      globalThis.LivingTimeSphereAnimation.markDirty();
    });
    _resizeObserver.observe(container);
  }

  // ── Public API ────────────────────────────────────────────────────

  function refresh(model, spiral, selectedYear, visibleLayers, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, motionMode, semanticZoomState) {
    if (!_initialized) {
      if (_initializing) {
        _pendingRefresh = {
          model, spiral, selectedYear, visibleLayers, viewMode,
          moonLabelMode, moonLabelDistance, dayLabelMode,
          connectionRegistry, motionMode, semanticZoomState
        };
        _pushInitTimeline("refresh-queued-during-init", {
          selectedYear: Number(selectedYear || 0),
          viewMode: viewMode || "today"
        });
      }
      return;
    }
    updateScene(model, spiral, selectedYear, visibleLayers, viewMode, moonLabelMode, moonLabelDistance, dayLabelMode, connectionRegistry, motionMode, semanticZoomState);

    // A general model refresh must also synchronize selection-dependent
    // geometry. The canonical model may have a new selectedPatternPosition
    // even when the scene topology itself has not changed.
    //
    // Keep Today and Selected Day independent:
    // - updateScene() maintains the general/live scene
    // - updateSelectedState() moves selection-specific markers/highlights
    updateSelectedState({
      model,
      selectedYear,
      visibleLayers,
      viewMode,
      moonLabelMode,
      moonLabelDistance,
      dayLabelMode,
      connectionRegistry,
      motionMode,
      semanticZoomState,
      skipCameraFocus: true,
    });

    if (
      globalThis.LivingTimeSphereExtensionHost?.updateAll
    ) {
      void globalThis.LivingTimeSphereExtensionHost.updateAll(
        _extensionContext({
          lifecycle: "refresh"
        })
      );
    }

    const readiness = _validateSceneReadiness({ requireFirstFrame: true });
    if (!readiness?.ready) {
      _lastInitError = {
        reason: "SCENE_CONTENT_INCOMPLETE",
        detail: `Refresh readiness failed: ${(readiness.reasons || []).join(", ") || "unknown"}`,
      };
    }
    globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function updateSelectedState({
    model,
    selectedYear = _selectedYear,
    visibleLayers = _visibleLayers,
    viewMode = _viewMode,
    moonLabelMode = _moonLabelMode,
    moonLabelDistance = _moonLabelDistance,
    dayLabelMode = _dayLabelMode,
    connectionRegistry = _connectionRegistry,
    motionMode = _motionMode,
    semanticZoomState = _semanticZoomState,
    skipCameraFocus = true,
  } = {}) {
    if (!_initialized || !_scene || !model) return false;
    const mat = globalThis.LivingTimeSphereM;
    const updateStartedAt = performance.now();
    _countLifecycle("selectedStateUpdateCount");
    _lastLayerUpdateType = "selected-state-update";
    _lastSceneBuildTimestamp = Date.now();

    _model = model;
    _selectedYear = selectedYear;
    _visibleLayers = visibleLayers || _visibleLayers || {};
    _viewMode = viewMode || _viewMode || "today";
    _moonLabelMode = moonLabelMode || _moonLabelMode || "contextual";
    _moonLabelDistance = moonLabelDistance || _moonLabelDistance || "standard";
    _dayLabelMode = _resolveDayLabelPreference(dayLabelMode);
    _connectionRegistry = Array.isArray(connectionRegistry) ? connectionRegistry : (_connectionRegistry || []);
    _motionMode = motionMode || _motionMode || "still";
    _semanticZoomState = semanticZoomState || _semanticZoomState || null;
    _buildMoonAnchors(_viewMode);
    _moonLabelManager?.markDirty();

    const vl = _visibleLayers;
    _applyLayerVisibility(vl, _semanticZoomState || { band: "medium", visibility: {} });
    const band = _semanticZoomState?.band || "medium";

    // Load-in fix (Dec 6, 2026): the armillary face follows the shown
    // day on the lightweight path too. updateScene has always run
    // this sync; updateSelectedState never did, so after any
    // lightweight day change — including the boot's cursor
    // reconciliation — the hub plate and script band kept the
    // previous day's Moon/day/Pattern numbers while every other
    // surface moved (Aaron, Dec 5, 2026: the medallion read Pattern
    // Day 218 while the page announced Day 233). The sync is
    // state-key guarded: it re-inks only when the shown day actually
    // changed, and it changes no geometry — the plate simply reads
    // the model it was always drawn from.
    _syncArmillaryDressing();

    const selected = model.selectedPatternPosition || model.todayPatternPosition || null;
    const todayLunarAngle = Number(model.lunarAngle ?? 0);
    const selectedLunarAngle = _resolveLunarAngleForSelected(selected, todayLunarAngle);
    if (_objects.lunarMarker && Number.isFinite(todayLunarAngle)) {
      const p = _positionOnLunarOrbit(todayLunarAngle, mat.SIZES.lunarOrbit);
      _objects.lunarMarker.position.set(p.x, p.y, p.z);
      _objects.lunarMarker.userData = {
        type: "lunar-position",
        role: "today",
        phase: model.todayPatternPosition?.lunarPhase || null,
        illumination: model.todayPatternPosition?.lunarIllumination ?? null,
      };
    }
    if (_objects.lunarSelectedMarker && Number.isFinite(selectedLunarAngle)) {
      const p = _positionOnLunarOrbit(selectedLunarAngle, mat.SIZES.lunarOrbit);
      _objects.lunarSelectedMarker.position.set(p.x, p.y, p.z);
      _objects.lunarSelectedMarker.userData = {
        type: "lunar-position",
        role: "selected",
        phase: selected?.lunarPhase || null,
        illumination: selected?.lunarIllumination ?? null,
      };
      _objects.lunarSelectedMarker.visible = !!vl.lunar && band !== "far" && !!selected;
    }

    const todaySolarAngle = Number(model.currentSolarSeasonAngle ?? model.solarSeasonAngle ?? 0);
    const selectedSolarAngle = Number(selected?.solar?.angle ?? todaySolarAngle);
    _selectedSeasonAngle = Number.isFinite(selectedSolarAngle) ? selectedSolarAngle : 0;
    _updateLocationSeasonRing(_selectedSeasonAngle);
    if (_objects.solarTodayMarker && Number.isFinite(todaySolarAngle)) {
      const p = _positionOnSolarAxis(todaySolarAngle, mat.SIZES.solarAxis);
      _objects.solarTodayMarker.position.set(p.x, p.y, p.z);
      _objects.solarTodayMarker.visible = !!vl.solar && band !== "far";
    }
    if (_objects.solarSelectedMarker && Number.isFinite(selectedSolarAngle)) {
      const p = _positionOnSolarAxis(selectedSolarAngle, mat.SIZES.solarAxis);
      _objects.solarSelectedMarker.position.set(p.x, p.y, p.z);
      _objects.solarSelectedMarker.visible = !!vl.solar && band !== "far" && !!selected;
      _objects.solarSelectedMarker.userData = {
        type: "solar-position",
        role: "selected",
        gate: selected?.solar?.gate || null,
        angle: selectedSolarAngle,
      };
    }
    if (_objects.solarProgressGroup) {
      _disposeGroupChildren(_objects.solarProgressGroup);
      const arc = buildSolarProgressArc(todaySolarAngle, selectedSolarAngle);
      if (arc) {
        arc.name = "solarProgressArc";
        arc.computeLineDistances?.();
        arc.visible = !!vl.solar && band !== "far";
        _objects.solarProgressGroup.add(arc);
      }
    }

    if (_objects.selectedDayMarker) {
      const showSelected = !!(selected?.dayOfPatternYear != null);
      if (showSelected) {
        const selectedAngle = globalThis.LivingTimeSphereModel.patternAngleForDayOfYear(selected.dayOfPatternYear);
        const { x, z } = angleToXZ(selectedAngle, mat.SIZES.patternRing);
        // B7.60 — same separation rule as updateScene: never stack the
        // selected pair on the today pair (see markerSeparation).
        const todayPosition = _objects.todayMarker?.position;
        const markerDistance = todayPosition
          ? Math.hypot(todayPosition.x - x, todayPosition.z - z)
          : Number.POSITIVE_INFINITY;
        const separation = mat.markerSeparation({
          todayDay: model.todayPatternPosition?.dayOfPatternYear,
          todayYear: model.todayPatternPosition?.patternYear,
          selectedDay: selected.dayOfPatternYear,
          selectedYear: selected.patternYear,
          distance: markerDistance,
        });
        const showSelectedPair = separation !== "coincide";
        _objects.selectedDayMarker.position.set(x, 0.01, z);
        _objects.selectedDayMarker.visible = showSelectedPair;
        if (_objects.selectedDayHalo) {
          _objects.selectedDayHalo.position.set(x, 0.004, z);
          _objects.selectedDayHalo.visible = showSelectedPair && separation === "apart";
        }
        _objects.selectedDayMarker.userData = {
          ...selected,
          type: "living-day",
          role: "selected",
        };
      } else {
        _objects.selectedDayMarker.visible = false;
        if (_objects.selectedDayHalo) _objects.selectedDayHalo.visible = false;
      }
    }

    _applyDayNodeVisibility(
      band,
      selected?.dayOfPatternYear ?? model.selectedPatternPosition?.dayOfPatternYear ?? null,
      model.todayPatternPosition?.dayOfPatternYear ?? null
    );

    if (_objects.activeMoonGroup) {
      _disposeGroupChildren(_objects.activeMoonGroup);
      const tp = model.selectedPatternPosition || model.todayPatternPosition;
      const activeMoon = tp ? (tp.moon || 1) - 1 : (model.sourceRecord?.equinox?.patternPosition?.moon || 1) - 1;
      const r = mat.SIZES.patternRing;
      const sectorStart = (activeMoon / 13) * 360;
      const sectorEnd   = ((activeMoon + 1) / 13) * 360;
      const steps = 32;
      const activeCalendarBand = String(_semanticZoomState?.band || "medium").toLowerCase();
      const innerR = r * ((activeCalendarBand === "near" || activeCalendarBand === "detail") ? 0.64 : 0.82);
      const outerR = r * 0.98;
      const shape = new _THREE.Shape();
      for (let i = 0; i <= steps; i++) {
        const a = sectorStart + (i / steps) * (sectorEnd - sectorStart);
        const { x, z } = angleToXZ(a, outerR);
        if (i === 0) shape.moveTo(x, z);
        else shape.lineTo(x, z);
      }
      for (let i = steps; i >= 0; i--) {
        const a = sectorStart + (i / steps) * (sectorEnd - sectorStart);
        const { x, z } = angleToXZ(a, innerR);
        shape.lineTo(x, z);
      }
      shape.closePath();
      const geo = new _THREE.ShapeGeometry(shape);
      geo.rotateX(Math.PI / 2);
      const sector = new _THREE.Mesh(geo, new _THREE.MeshBasicMaterial({
        color: mat.COLORS.moonHighlight,
        transparent: true,
        opacity: _viewMode === "today" ? 0.42 : mat.OPACITY.moonHighlight,
        depthWrite: false,
        side: _THREE.DoubleSide,
      }));
      sector.name = "activeMoonSector";
      _objects.activeMoonGroup.add(sector);
      _decorateActiveMoonCalendarGrid(_objects.activeMoonGroup, activeMoon, r, mat);
    }

    if (_objects.activeDayNode) {
      const tp = model.selectedPatternPosition || model.todayPatternPosition;
      if (vl.pattern && tp && tp.moon != null && tp.day != null) {
        const moonIdx = tp.moon - 1;
        const dayIdx  = tp.day  - 1;
        const angle = globalThis.LivingTimeSphereModel.dayAngleWithinMoon(moonIdx, dayIdx);
        const { x, z } = angleToXZ(angle, mat.SIZES.patternRing);
        _objects.activeDayNode.position.set(x, 0.008, z);
        _objects.activeDayNode.visible = true;
        if (_objects.selectionRing && _viewMode !== "years") {
          _objects.selectionRing.position.set(x, 0.01, z);
          _objects.selectionRing.visible = true;
          _objects.selectionRing.rotation.x = Math.PI / 2;
        }
      } else {
        _objects.activeDayNode.visible = false;
      }
    }

    if (_objects.connectionGroup && Array.isArray(_connectionRegistry)) {
      _disposeGroupChildren(_objects.connectionGroup);
      _connectionDiagnostics = [];
      _connectionVisibleCount = 0;
      if (vl.connections && _connectionRegistry.length) _buildConnections();
    }

    _applyModeVisibilityOverrides(vl);
    _syncSemanticZoomFromCamera(true);
    if (!skipCameraFocus) _syncCameraFocus(_model, _spiral, _selectedYear, false);
    _enforceRendererHostContract();
    _validateSceneReadiness({ requireFirstFrame: false });
    _lastLayerUpdateMs = Math.max(0, performance.now() - updateStartedAt);

    if (
      globalThis.LivingTimeSphereExtensionHost?.updateAll
    ) {
      void globalThis.LivingTimeSphereExtensionHost.updateAll(
        _extensionContext({
          lifecycle: "selected-state-update",
          selected:
            model.selectedPatternPosition ||
            model.todayPatternPosition ||
            null
        })
      );
    }

    globalThis.LivingTimeSphereAnimation.markDirty();
    return true;
  }

  function updateEnvironment(environmentState) {
    _environmentController.update(environmentState || EMPTY_ENVIRONMENT_STATE);
    if (_initialized) globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function setQuality(preset) {
    if (!_initialized || !preset) return;
    _quality = preset;
    globalThis.LivingTimeSphereAnimation.applyPreset(preset);
    globalThis.LivingTimeSphereAnimation.setLowPower(
      _motionMode === "still" || _activeTier === "lowpower" || Number(preset.starCount) === 0
    );
    if (_renderer) {
      const rawDpr = typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1;
      const tierCap = globalThis.ObservatoryCapabilityManager?.clampPixelRatio?.(_activeTier || "balanced", rawDpr) ?? rawDpr;
      const mobileCap = _isTouchOptimizedSurface() ? MOBILE_SETTLED_DPR_CAP : Infinity;
      const nextDpr = Math.min(rawDpr, tierCap, Number(preset.pixelRatioMax ?? tierCap), mobileCap);
      _renderer.setPixelRatio(nextDpr);
      _appliedDpr = nextDpr;
      _baseDpr = nextDpr;
      _applyGovernorTier();
    }
    if (_motionMode === "drift" && preset.idleDrift && !_prefersReducedMotion()) {
      globalThis.LivingTimeSphereCamera.startDrift(performance.now());
    } else {
      globalThis.LivingTimeSphereCamera.stopDrift();
    }
    if (_objects.starField) _objects.starField.visible = preset.starCount > 0;
    if (_objects.hazeShell) _objects.hazeShell.visible = preset.glow !== false;
    globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function requestSingleRender() {
    globalThis.LivingTimeSphereAnimation.requestRender();
  }

  function resetView() {
    _lastCameraFocusKey = null;
    _syncCameraFocus(_model, _spiral, _selectedYear, true);
    globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function setMode(mode) {
    if (!mode || mode === _viewMode) return;
    _viewMode = mode;
    _lastCameraFocusKey = null;
    _syncCameraFocus(_model, _spiral, _selectedYear, true);
    globalThis.LivingTimeSphereAnimation.markDirty();
  }

  function teardown() {
    _initEpoch += 1;
    if (_progressiveVisualsHandle != null) {
      try { globalThis.cancelIdleCallback?.(_progressiveVisualsHandle); } catch {}
      try { clearTimeout(_progressiveVisualsHandle); } catch {}
      _progressiveVisualsHandle = null;
    }
    _progressiveVisualsScheduled = false;
    _progressiveVisualsReady = false;

    if (_extensionsHydrationHandle != null) {
      try {
        if (typeof globalThis.cancelIdleCallback === "function") globalThis.cancelIdleCallback(_extensionsHydrationHandle);
        else clearTimeout(_extensionsHydrationHandle);
      } catch { /* best-effort deferred-hydration cleanup */ }
    }
    _extensionsHydrationHandle = null;
    _extensionsHydrationScheduled = false;
    _extensionsHydrated = false;
    const teardownContainer = _container;
    if (_sceneRepairRaf) cancelAnimationFrame(_sceneRepairRaf);
    _sceneRepairRaf = 0;
    _sceneRepairQueued = false;
    globalThis.LivingTimeSphereAnimation.stop();
    globalThis.LivingTimeSphereAnimation.detachIntersection();
    globalThis.LivingTimeSphereAnimation.detachPageVisibility?.();
    _detachPointerEvents();
    _resizeObserver?.disconnect?.();
    _resizeObserver = null;
    _lastResizeWidth = 0;
    _lastResizeHeight = 0;
    _contextLossDispose?.();
    _contextLossDispose = null;

    if (
      globalThis.LivingTimeSphereExtensionHost?.disposeAll
    ) {
      void globalThis.LivingTimeSphereExtensionHost.disposeAll(
        _extensionContext({
          lifecycle: "dispose"
        })
      );
    }

    _environmentController.dispose();
    _disposeObjectTree(_scene);
    if (_renderer) {
      const renderer = _renderer;
      try { renderer.dispose(); } catch { /* best-effort GPU cleanup */ }
      try {
        const contextAlreadyLost = renderer.getContext?.().isContextLost?.() === true;
        if (!contextAlreadyLost) renderer.forceContextLoss?.();
      } catch { /* best-effort GPU context release */ }
      _renderer = null;
    } else {
      try { _activeWebGlContext?.getExtension?.("WEBGL_lose_context")?.loseContext?.(); } catch { /* best-effort GPU context release */ }
    }
    _activeWebGlContext = null;
    if (_canvas?.dataset) _canvas.dataset.sphereContextActive = "false";
    if (_canvas && _canvas.parentNode) _canvas.parentNode.removeChild(_canvas);
    _canvas = null;
    _pruneRendererOwnedCanvases(teardownContainer, null, "renderer-teardown");
    _hideFloatingLabel();
    if (_floatingLabelEl && _floatingLabelEl.parentNode) _floatingLabelEl.parentNode.removeChild(_floatingLabelEl);
    _floatingLabelEl = null;
    _moonLabelManager?.dispose?.();
    if (_moonLabelEls) _moonLabelEls.forEach(el => { if (el) el.style.display = "none"; });
    _moonLabelEls = null;
    _moonLabelContainer = null;
    _moonLabelConnectorEl = null;
    _moonLabelManager = null;
    if (_objects.moonIdentityNumberTexture?.dispose) {
      _objects.moonIdentityNumberTexture.dispose();
      _objects.moonIdentityNumberTexture = null;
    }
    // Armillary face textures are canvas-born and cached outside
    // the scene tree; dispose them with the rest of the renderer.
    for (const key of ["armillaryBackdropTexture", "armillaryWoodTexture", "armillaryGlobeTexture", "armillaryGlowTexture"]) {
      if (_objects[key]?.dispose) _objects[key].dispose();
      _objects[key] = null;
    }
    if (Array.isArray(_objects.armillaryFaceTextures)) {
      for (const texture of _objects.armillaryFaceTextures) texture?.dispose?.();
      _objects.armillaryFaceTextures = null;
    }
    if (_objects.armillaryScript?.texture?.dispose) {
      _objects.armillaryScript.texture.dispose();
    }
    _objects.armillaryScript = null;
    if (_objects.armillaryHub?.texture?.dispose) {
      _objects.armillaryHub.texture.dispose();
    }
    _objects.armillaryHub = null;
    _objects.armillaryAnim = null;
    _moonAnchors.length = 0;
    _dayNodeBasePositions = null;
    _dayNodeVisibleKey = "";
    _dayNodeVisibleCount = 0;
    _connectionDiagnostics = [];
    _connectionVisibleCount = 0;
    _lastSemanticDistance = null;
    _lastSemanticSourceType = "unknown";
    _previousSemanticBand = null;
    _lastSemanticTransitionThreshold = null;
    _scene = null;
    _camera = null;
    _initialized  = false;
    _initializing = false;
    _pendingRefresh = null;
    _lastRenderTimestamp = 0;
    _firstFrameTimestamp = 0;
    _firstFramePixelProbe = null;
    _lastSceneBuildTimestamp = 0;
    _geometryBuildRevision = 0;
    _lastSceneReadiness = null;
    _contextLostAt = 0;
    _contextRestoredAt = 0;
    _contextLossCount = 0;
    _contextRestoreCount = 0;
    _loadPromise  = null; // allow Three.js reload after teardown
    _THREE        = null;
    _threeSource  = null;
    _container    = null;
    _initTimeline.length = 0;
    for (const key of Object.keys(_objects)) delete _objects[key];
  }

  function cancelInitialization(reason = "initialization-cancelled") {
    if (!_initializing) return false;
    _lastInitError = {
      reason: "INIT_CANCELLED",
      detail: `3D initialization cancelled (${reason}).`,
    };
    teardown();
    return true;
  }

  function isInitialized() { return _initialized; }
  function isInitializing() { return _initializing; }
  function getCanvas() { return _canvas; }
  function getRenderer() { return _renderer; }

  function getLastInitError() { return _lastInitError; }

  function getDiagnostics() {
    // Diagnostics must never create probe contexts. Repeated diagnostics are
    // common during initialization and can otherwise evict the active WebGL
    // context on Android. Reuse the capability manager's cached result and the
    // renderer's existing context instead.
    let activeContext = null;
    try { activeContext = _renderer?.getContext?.() || null; } catch { /* ignore */ }
    const cachedCapability = globalThis.ObservatoryCapabilityManager?.probeWebGl?.() || null;
    const webglAvail = !!activeContext || !!cachedCapability?.webgl;
    const webgl2Avail = !!cachedCapability?.webgl2 || (
      !!activeContext &&
      typeof WebGL2RenderingContext !== "undefined" &&
      activeContext instanceof WebGL2RenderingContext
    );
    const canvasW = _canvas ? (_canvas.width  || 0) : 0;
    const canvasH = _canvas ? (_canvas.height || 0) : 0;
    const canvasRect = _canvas?.getBoundingClientRect?.() || null;
    const drawingBufferSize = (() => {
      if (!_renderer?.getDrawingBufferSize || !_THREE?.Vector2) return { width: 0, height: 0 };
      const size = _renderer.getDrawingBufferSize(new _THREE.Vector2());
      return { width: Number(size?.x || 0), height: Number(size?.y || 0) };
    })();
    const rendererSize = (() => {
      if (!_renderer?.getSize || !_THREE?.Vector2) return { width: 0, height: 0 };
      const size = _renderer.getSize(new _THREE.Vector2());
      return { width: Number(size?.x || 0), height: Number(size?.y || 0) };
    })();
    const conn = typeof navigator !== "undefined"
      ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection || null)
      : null;
    const reducedData = !!(conn?.saveData || /2g$/i.test(conn?.effectiveType || ""));
    const initDurationMs = _initStartedAt != null && _initEndedAt != null
      ? Math.max(0, Math.round(_initEndedAt - _initStartedAt))
      : null;
    const visibleMoonLabels = Array.isArray(_moonLabelEls)
      ? _moonLabelEls.filter(el => el && el.style.display !== "none").length
      : 0;
    const rendererState = !_initialized
      ? (_initializing ? "initializing" : (_stageState?.renderer === "failed" ? "failed" : "not-started"))
      : (_stageState?.firstFrame === "rendered" ? "rendered" : "ready");
    const readiness = _lastSceneReadiness || _validateSceneReadiness({ requireFirstFrame: false });
    return {
      requestedRenderer: "3d",
      activeRenderer:    _initialized ? "webgl" : "none",
      initialized:       _initialized,
      initializing:      _initializing,
      webglAvailable:    webglAvail,
      webgl2Available:   webgl2Avail,
      threeVersion:      THREE_VERSION,
      threeLoaded:       !!_THREE,
      moduleSource:      _threeSource || "none",
      localModuleUrl:    _localThreeUrl(),
      canvasWidth:       canvasW,
      canvasHeight:      canvasH,
      canvasClientWidth: Number(_canvas?.clientWidth || 0),
      canvasClientHeight: Number(_canvas?.clientHeight || 0),
      canvasConnected: !!_canvas?.isConnected,
      renderGeneration: Number(_renderGeneration || 0),
      canvasRect: canvasRect ? {
        left: Number(canvasRect.left || 0),
        top: Number(canvasRect.top || 0),
        width: Number(canvasRect.width || 0),
        height: Number(canvasRect.height || 0),
      } : null,
      drawingBufferWidth: drawingBufferSize.width,
      drawingBufferHeight: drawingBufferSize.height,
      rendererSizeWidth: rendererSize.width,
      rendererSizeHeight: rendererSize.height,
      devicePixelRatio:  typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1,
      requestedDevicePixelRatio: _requestedDpr,
      appliedDevicePixelRatio: _appliedDpr,
      stageState:        { ..._stageState },
      initDurationMs,
      tier:              _activeTier,
      deviceMemoryGiB:   typeof navigator !== "undefined" && typeof navigator.deviceMemory === "number" ? navigator.deviceMemory : null,
      hardwareConcurrency: typeof navigator !== "undefined" && typeof navigator.hardwareConcurrency === "number" ? navigator.hardwareConcurrency : null,
      reducedMotion:     (() => { try { return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true; } catch { return false; } })(),
      reducedData,
      restoreAttempts:   _restoreAttempts,
      rendererState,
      lastRenderTimestamp: _lastRenderTimestamp,
      firstFrameTimestamp: _firstFrameTimestamp,
      sceneObjectCount: Number(readiness?.stats?.sceneObjectCount || 0),
      visibleObjectCount: Number(readiness?.stats?.visibleObjectCount || 0),
      meshCount: Number(readiness?.stats?.meshCount || 0),
      lineCount: Number(readiness?.stats?.lineCount || 0),
      patternGroupChildren: Number(readiness?.stats?.patternGroupChildren || 0),
      lunarGroupChildren: Number(readiness?.stats?.lunarGroupChildren || 0),
      solarGroupChildren: Number(readiness?.stats?.solarGroupChildren || 0),
      passageGroupChildren: Number(readiness?.stats?.passageGroupChildren || 0),
      markerGroupChildren: Number(readiness?.stats?.markerGroupChildren || 0),
      connectionGroupChildren: Number(readiness?.stats?.connectionGroupChildren || 0),
      spiralGroupChildren: Number(readiness?.stats?.spiralGroupChildren || 0),
      environmentGroupChildren: Number(readiness?.stats?.environmentGroupChildren || 0),
      astronomyGroupChildren: Number(readiness?.stats?.astronomyGroupChildren || 0),
      selectedGroupChildren: Number(readiness?.stats?.selectedGroupChildren || 0),
      patternGroupVisible: !!readiness?.stats?.patternGroupVisible,
      activeLayerSet: Array.isArray(readiness?.stats?.activeLayerSet) ? readiness.stats.activeLayerSet.slice(0, 24) : [],
      sceneBounds: readiness?.stats?.sceneBounds || null,
      sceneReadiness: {
        ready: !!readiness?.ready,
        reasons: Array.isArray(readiness?.reasons) ? readiness.reasons.slice(0, 12) : [],
      },
      cameraPosition: readiness?.stats?.cameraPosition || null,
      cameraTarget: readiness?.stats?.cameraTarget || null,
      cameraNear: Number(readiness?.stats?.cameraNear || 0),
      cameraFar: Number(readiness?.stats?.cameraFar || 0),
      cameraAspect: Number(_camera?.aspect || 0),
      lastSceneBuildTimestamp: _lastSceneBuildTimestamp,
      geometryBuildRevision: _geometryBuildRevision,
      geometryBuildCountByLayer: { ..._geometryBuildCountByLayer },
      layerBuildMsByLayer: { ..._layerBuildMetrics },
      cachedToggleMsByLayer: { ..._layerToggleMetrics },
      lastLayerUpdateType: _lastLayerUpdateType,
      lastLayerUpdateMs: Number(_lastLayerUpdateMs || 0),
      lifecycleCounters: { ..._lifecycleCounters },
      rendererInitCount: Number(_lifecycleCounters.rendererInitCount || 0),
      sceneRootBuildCount: Number(_lifecycleCounters.sceneRootBuildCount || 0),
      sceneBuildCount: Number(_lifecycleCounters.sceneRootBuildCount || 0),
      modelBuildCount: Number(_lifecycleCounters.modelBuildCount || 0),
      spiralReady: !!_lastSpiralGeometryKey,
      passageReady: !!_lastPassageGeometryKey,
      patternReady: Number(readiness?.stats?.patternGroupChildren || 0) > 0,
      cameraFitReady: Number(readiness?.stats?.cameraNear || 0) > 0 && Number(readiness?.stats?.cameraFar || 0) > Number(readiness?.stats?.cameraNear || 0),
      selectedStateUpdateCount: Number(_lifecycleCounters.selectedStateUpdateCount || 0),
      layerVisibilityUpdateCount: Number(_lifecycleCounters.layerVisibilityUpdateCount || 0),
      cameraCreateCount: Number(_lifecycleCounters.cameraCreateCount || 0),
      canvasCreateCount: Number(_lifecycleCounters.canvasCreateCount || 0),
      rafLoopStartCount: Number(_lifecycleCounters.rafLoopStartCount || 0),
      resizeObserverCreateCount: Number(_lifecycleCounters.resizeObserverCreateCount || 0),
      hostContract: {
        checkedAt: Number(_hostContractCheckedAt || 0),
        issueCount: Number(_hostContractIssues.length || 0),
        issues: _hostContractIssues.slice(0, 40),
      },
      rafActive: !!globalThis.LivingTimeSphereAnimation?.isRunning?.(),
      contextLost: _stageState.context === "lost",
      contextLostAt: Number(_contextLostAt || 0),
      contextRestoredAt: Number(_contextRestoredAt || 0),
      contextLossCount: Number(_contextLossCount || 0),
      contextRestoreCount: Number(_contextRestoreCount || 0),
      initTimeline: _initTimeline.slice(0, 120),
      firstFramePixelProbe: _firstFramePixelProbe ? { ..._firstFramePixelProbe } : null,
      lastInitError:     _lastInitError,
      semanticZoom: {
        band: _semanticZoomState?.band || "medium",
        previousBand: _previousSemanticBand,
        distance: _lastSemanticDistance,
        transitionThreshold: _lastSemanticTransitionThreshold,
        sourceType: _lastSemanticSourceType,
        dayLabelMode: _effectiveDayLabelMode(),
        dayLabelPreference: _dayLabelMode,
        moonLabelMode: _semanticZoomState?.moonLabelMode || _moonLabelMode,
        maxConnections: Number(_semanticZoomState?.maxConnections || 0),
        visibleDayNodes: Number(_dayNodeVisibleCount || 0),
        visibleMoonLabels,
        visibleConnections: Number(_connectionVisibleCount || 0),
      },
      semanticLabels: {
        targetCount: _initialized ? _buildSemanticTargets().length : 0,
        dismissed: _moonLabelManager?.semanticDismissals?.() || []
      },
      connectionDiagnostics: _connectionDiagnostics.slice(0, 80),

      extensions:
        globalThis.LivingTimeSphereExtensionHost?.diagnostics?.() ||
        null,

      environment:
        _environmentController.diagnostics(),
    };
  }

  function focusPatternDay(dayOfPatternYear, { distance = 1.82, animated = true } = {}) {
    const day = Math.max(1, Math.min(364, Math.round(Number(dayOfPatternYear) || 1)));
    const calendar = globalThis.LivingTimeSphereCalendarGeometry;
    const cell = calendar?.calendarCell?.(day);
    const angle = Number(cell?.angle ?? globalThis.LivingTimeSphereModel?.patternAngleForDayOfYear?.(day));
    if (!Number.isFinite(angle)) return false;

    /*
     * B7.28 — camera/day coordinate agreement.
     *
     * angleToXZ() maps a calendar angle A to the XZ direction
     *   (sin A, -cos A).
     * LivingTimeSphereCamera maps theta T to the camera XZ direction
     *   (sin T,  cos T).
     * Therefore the camera that physically faces the selected calendar cell is
     *   T = PI - A,
     * not -A. The earlier sign-only mapping put the camera on the opposite side
     * of the transparent wheel, which made Go To select the correct date but
     * visually rotate toward the wrong Moon.
     */
    const rawTheta = Math.PI - (angle * Math.PI / 180);
    const cameraState = globalThis.LivingTimeSphereCamera?.getState?.() || {};
    const currentTheta = Number(cameraState.theta);
    let theta = rawTheta;
    if (Number.isFinite(currentTheta)) {
      // Choose the equivalent turn nearest the current camera so a jump never
      // spins almost a full revolution when a short rotation is available.
      const tau = Math.PI * 2;
      theta = rawTheta + Math.round((currentTheta - rawTheta) / tau) * tau;
    }

    globalThis.LivingTimeSphereCamera?.moveTo?.({
      theta,
      dist: Number(distance) || 1.82,
      targetX: 0, targetY: 0, targetZ: 0,
      animated: animated !== false,
      durationMs: 620,
      nowMs: performance.now(),
    });
    globalThis.LivingTimeSphereCamera?.stopDrift?.();
    _moonLabelManager?.markDirty?.();
    globalThis.LivingTimeSphereAnimation?.markDirty?.();
    return true;
  }

  function exportPng({ format } = {}) {
    if (!_renderer) return null;
    // Force a render first
    render(performance.now());
    return _canvas?.toDataURL("image/png") || null;
  }

  globalThis.LivingTimeSphereRenderer3d = Object.freeze({
    init,
    refresh,
    updateSelectedState,
    setLayerVisibility,
    setLayerStates,
    updateEnvironment,
    setQuality,
    requestSingleRender,
    markDirty: requestSingleRender,
    resetView,
    focusPatternDay,
    setMode,
    cancelInitialization,
    teardown,
    isInitialized,
    isInitializing,
    getCanvas,
    getRenderer,
    getLastInitError,
    getDiagnostics,
    setRecordMarkers: _setRecordMarkers,
    setTrailMarkers: _setTrailMarkers,
    exportPng,
    getCalendarRailGeometry: _calendarRailGeometry,
    THREE_VERSION,
    THREE_LOCAL_REL,
    environment: Object.freeze({
      initialize: _environmentController.initialize.bind(_environmentController),
      update: _environmentController.update.bind(_environmentController),
      setLayerVisibility: _environmentController.setLayerVisibility.bind(_environmentController),
      dispose: _environmentController.dispose.bind(_environmentController),
    }),
    _internals: Object.freeze({
      semanticThresholds: _semanticThresholds,
      stabilizeBand: _stabilizeBand,
      buildSemanticTargets: _buildSemanticTargets,
      buildSolarProgressArc,
      smokeBuildSolarProgressArcForTests(startAngle, endAngle, threeOverride) {
        const previous = _THREE;
        if (threeOverride) _THREE = threeOverride;
        try {
          return buildSolarProgressArc(startAngle, endAngle);
        } finally {
          if (threeOverride) _THREE = previous;
        }
      },
    }),
  });
})();
