
  (() => {
    "use strict";
    const phaseOne = [
      // Protected repair (Aaron's word, Nov 22, 2026): the canonical cursor
      // and the everyday toolbar bindings are established in the FIRST
      // deferred phase, not the last. They sat in phase three, so the
      // toolbar's Today/prev/next buttons were inert and the Day World's
      // door stood disabled until the whole idle queue drained — dead
      // controls on the page's own first screen. The cursor is the head of
      // the canonical pipeline and the toolbar is static first-screen HTML;
      // neither has a late dependency (the cursor degrades gracefully
      // without its engine and re-emits when the engine lands).
      // Load-in fix (Dec 6, 2026): the cursor pair no longer rides this
      // phase. Even phase one starts only after the first frame plus an
      // idle queue, so the header stood at "Aligning Living Time…" for
      // the whole visible load and the cursor's boot reconciliation
      // landed mid-viewing as a visible day flip. The pair now loads in
      // its own lane the moment DOMContentLoaded fires (see
      // loadCursorLane below) — after every defer script has registered
      // its listeners, before the phased queue begins. The toolbar
      // bindings stay in this phase, as the repair placed them.
      "assets/js/sphere/living-time-sphere-everyday.js?v=20260819-b731",
      "assets/js/life-atlas/life-atlas-planner-ui.js?v=20260819-b750",
      "assets/js/life-atlas/living-command-window.js?v=20260819-b750"
    ];
    const phaseTwo = [
      "assets/js/life-atlas/life-atlas-zip.js?v=20260817-2",
      "assets/js/life-atlas/life-atlas-importers.js?v=20260819-b750",
      "assets/js/life-atlas/life-atlas-ingestion.js?v=20260819-b750",
      "assets/js/life-atlas/life-atlas-runtime.js?v=20260819-b750",
      "assets/js/life-atlas/life-atlas-export.js?v=20260819-b750",
      "assets/js/life-atlas/life-atlas-import-ui.js?v=20260817-2",
      "assets/js/sphere/living-time-observatory-workspace.js?v=20261122-1"
    ];
    const phaseThree = [
      // Environment and below-the-instrument tools are useful, but they do not
      // get to compete with first WebGL paint or the first user gesture.
      "assets/js/environment/environment-state.js",
      "assets/js/environment/providers/open-meteo-forecast.js",
      "assets/js/environment/providers/open-meteo-history.js?v=20260820-b757",
      "assets/js/environment/providers/open-meteo-air-quality.js?v=20260820-b757",
      "assets/js/environment/providers/space-weather-provider.js?v=20260820-b757",
      "assets/js/environment/open-meteo-adapter.js?v=20260815-6",
      "assets/js/environment/environment-authority.js?v=20260820-b757",
      "assets/js/environment/location-command.js",
      "assets/js/environment/unit-preferences.js?v=20260816-1",
      "assets/js/calendar/calendar-data-safety.js?v=20260819-b731",
      "assets/js/calendar/temporal-coordinate-ui.js?v=20260816-2",
      "assets/js/sphere/living-time-calendar-workbench.js?v=20260819-b750"
    ];
    let scheduled = false;
    let loading = false;

    // Load-in fix (Dec 6, 2026): the cursor lane. The canonical cursor
    // is the head of the pipeline (cursor → PatternCalendar → canonical
    // state → projection bus → Sphere), and the page's first screen is
    // incomplete until it publishes: the app header stands at
    // "Aligning Living Time…" and the Sphere's boot selection is not
    // reconciled with Live Today until cursor-ready lands. The lane
    // loads the engine, then the controller, back to back with no idle
    // or quiet waits, starting at DOMContentLoaded — the first moment
    // every defer script has registered its cursor listeners, so the
    // controller's boot publication reaches the same audience it
    // reached from the phase queue, only far earlier in page time.
    const cursorLaneSrcs = [
      "assets/js/calendar/temporal-coordinate-engine.js?v=20260816-2",
      "assets/js/calendar/temporal-cursor-controller.js?v=20261117-1"
    ];
    let cursorLaneStarted = false;
    function loadCursorLane() {
      if (cursorLaneStarted) return;
      cursorLaneStarted = true;
      let index = 0;
      const next = () => {
        if (index >= cursorLaneSrcs.length) return;
        const src = cursorLaneSrcs[index++];
        if (document.querySelector(`script[data-sof-deferred-src="${src}"]`)) { next(); return; }
        const script = document.createElement("script");
        script.src = src;
        script.dataset.sofDeferredSrc = src;
        script.onload = next;
        script.onerror = next;
        document.head.appendChild(script);
      };
      next();
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", loadCursorLane, { once: true });
    } else {
      loadCursorLane();
    }

    // Sphere page reorganization (Nov 29, 2026): the first-frame
    // gate. Phases two and three wait for the instrument's first
    // frame when the load-event fallback started this loader
    // early, so the heavy room machinery never competes with the
    // first paint. On the ordinary road the frame lands first and
    // opens the gate before the loader even starts. A frame that
    // never comes releases the gate on a timer in
    // loadDeferredSphereTools — the rooms still arrive, after the
    // stage instead of against it.
    let releaseFirstFrameGate = null;
    const firstFrameGate = new Promise(resolve => { releaseFirstFrameGate = resolve; });
    const openFirstFrameGate = () => {
      if (!releaseFirstFrameGate) return;
      const release = releaseFirstFrameGate;
      releaseFirstFrameGate = null;
      release();
    };

    const sphereBusy = () =>
      !!document.querySelector(".sphere-instrument-shell.is-camera-gesture-active") ||
      !!navigator?.scheduling?.isInputPending?.();

    const yieldMain = () =>
      globalThis.scheduler?.yield
        ? globalThis.scheduler.yield()
        : new Promise(resolve => setTimeout(resolve, 0));

    async function waitForQuiet(maxWait = 1800) {
      const started = performance.now();
      while (sphereBusy() && performance.now() - started < maxWait) {
        await new Promise(resolve => setTimeout(resolve, 120));
      }
    }

    // Feel pass (Sphere betterment batch, Nov 30, 2026): the
    // fetches warm ahead of the execution queue. The phases
    // execute exactly as they did — serially, in order, each
    // behind its quiet window — but a script's fetch no longer
    // waits for the script before it to finish executing: at
    // schedule time every phase's files are asked for at
    // prefetch priority, so on a real network the queue drains
    // at execution speed, not at fetch-plus-execution speed.
    // Prefetch changes no order and runs nothing.
    const warmed = new Set();
    function warmFetches(list) {
      for (const src of list) {
        if (warmed.has(src)) continue;
        warmed.add(src);
        if (document.querySelector(`script[data-sof-deferred-src="${src}"]`)) continue;
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.as = "script";
        link.href = src;
        document.head.appendChild(link);
      }
    }

    // Feel pass (same batch): a settle wait in place of the
    // two fixed sleeps between phases. The sleeps gave the
    // heavy phases a quiet window; on an idle page they were
    // pure dead time in front of the Calendar's machinery
    // (900ms + 1100ms, measured standing in the road to
    // `sof:sphere-deferred-tools-ready`). A settle wait keeps
    // a short floor so the frame that opened the gate lands,
    // then waits only while the page is actually busy, capped
    // at the old sleep's own duration — a busy page waits
    // exactly as long as it did, an idle page no longer waits
    // at all beyond the floor.
    async function waitForSettle(cap) {
      await new Promise(resolve => setTimeout(resolve, 150));
      await waitForQuiet(Math.max(0, cap - 150));
    }

    async function loadScripts(list) {
      for (const src of list) {
        if (document.querySelector(`script[data-sof-deferred-src="${src}"]`)) continue;
        await waitForQuiet();
        await new Promise(resolve => {
          const script = document.createElement("script");
          script.src = src;
          script.async = false;
          script.dataset.sofDeferredSrc = src;
          script.onload = script.onerror = () => resolve();
          document.head.appendChild(script);
        });
        await yieldMain();
      }
    }

    async function loadDeferredSphereTools() {
      if (loading || globalThis.__SOF_SPHERE_DEFERRED_TOOLS_READY__) return;
      loading = true;
      await loadScripts(phaseOne);
      // First-frame gate (see above): phases two and three follow
      // the frame, never race it. The timer is the fallback road's
      // release, not the ordinary path.
      await Promise.race([
        firstFrameGate,
        new Promise(resolve => setTimeout(resolve, 45000))
      ]);
      // Give the calendar another quiet window before heavy import/runtime code.
      await waitForSettle(900);
      await loadScripts(phaseTwo);
      await waitForSettle(1100);
      await loadScripts(phaseThree);
      // Scripts loaded after DOMContentLoaded cannot rely on their original
      // one-shot DOMContentLoaded hooks, so explicitly complete their mounts.
      globalThis.SofLocationCommand?.mountAll?.();
      globalThis.LivingTimeCalendarWorkbench?.init?.();
      globalThis.SOFTemporalCoordinateUI?.refresh?.();
      globalThis.__SOF_SPHERE_DEFERRED_TOOLS_READY__ = true;
      document.dispatchEvent(new CustomEvent("sof:sphere-deferred-tools-ready"));
    }

    function scheduleDeferredTools() {
      if (scheduled) return;
      scheduled = true;
      warmFetches([...phaseOne, ...phaseTwo, ...phaseThree]);
      const start = () => void loadDeferredSphereTools();
      if (typeof requestIdleCallback === "function") {
        requestIdleCallback(start, { timeout: 2600 });
      } else {
        setTimeout(start, 1200);
      }
    }

    document.addEventListener("sof:sphere-first-frame", () => {
      openFirstFrameGate();
      setTimeout(scheduleDeferredTools, 850);
    }, { once: true });
    window.addEventListener("load", () => setTimeout(scheduleDeferredTools, 2600), { once: true });
  })();
  