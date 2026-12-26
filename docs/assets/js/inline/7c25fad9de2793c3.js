
    /* The typewriter's clean start, armed here in the head before the
       body is parsed: when motion is allowed and the typing can run,
       the spotlight's typed lines are veiled from the first paint, so
       no reader sees a line whole and then taken away. Without
       script, without IntersectionObserver, or under reduced motion,
       nothing is armed and every line stands whole and still in the
       HTML. The same standard as the SPATT page's typing (PR #523),
       brought to this seat on Aaron's word, Dec 7, 2026. */
    if (window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
      document.documentElement.classList.add("type-armed");
    }
  