
    // CSP cure (Dec 28, 2026): the square-export button's inline
    // onclick proxy, moved to an external file with the page's
    // other inline scripts (script-src 'self' refuses handlers
    // as it refuses inline script blocks). Same behaviour: the
    // button clicks the stage's own export control.
    document.getElementById("sphere-export-png-2")?.addEventListener("click", () => {
      document.getElementById("sphere-export-png")?.click();
    });
