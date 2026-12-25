
    /* The typewriter's clean start, armed here in the head before the
       body is parsed: when motion is allowed and the typing can run,
       the typed lines are veiled from the first paint, so no reader
       sees a line whole and then taken away. Without script, without
       IntersectionObserver, or under reduced motion, nothing is armed
       and every line stands whole and still in the HTML. */
    if (window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
      document.documentElement.classList.add("type-armed");
    }
  