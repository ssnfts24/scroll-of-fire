
(() => {
  "use strict";

  const optionalWorldScripts = [
    "assets/js/life-atlas/life-atlas-world-model.js?v=20260816-1",
    "assets/js/life-atlas/life-atlas-scene-graph.js?v=20260816-1",
    "assets/js/life-atlas/life-atlas-world-builder.js?v=20260816-1",
    "assets/js/life-atlas/life-atlas-world-navigation.js?v=20260816-1",
    "assets/js/life-atlas/life-atlas-render-projection.js?v=20260816-1"
  ];

  async function loadOptionalWorld() {
    if (globalThis.__SOF_OPTIONAL_WORLD_LOADING__) {
      return;
    }

    globalThis.__SOF_OPTIONAL_WORLD_LOADING__ = true;

    for (const src of optionalWorldScripts) {
      if (
        document.querySelector(
          `script[src="${src}"]`
        )
      ) {
        continue;
      }

      await new Promise(resolve => {
        const script =
          document.createElement("script");

        script.src = src;
        script.async = false;

        script.onload =
          () => resolve();

        script.onerror =
          () => resolve();

        document.body.appendChild(
          script
        );
      });
    }

    globalThis.__SOF_OPTIONAL_WORLD_READY__ =
      true;
  }

  function scheduleOptionalWorld() {
    const start = () => {
      if (
        typeof requestIdleCallback ===
        "function"
      ) {
        requestIdleCallback(
          () => loadOptionalWorld(),
          { timeout: 4200 }
        );
      } else {
        setTimeout(
          loadOptionalWorld,
          2200
        );
      }
    };

    /*
     * Never compete with the initial calendar/WebGL boot.
     */
    setTimeout(
      start,
      1800
    );
  }

  if (
    document.readyState ===
    "complete"
  ) {
    scheduleOptionalWorld();
  } else {
    window.addEventListener(
      "load",
      scheduleOptionalWorld,
      { once: true }
    );
  }
})();
