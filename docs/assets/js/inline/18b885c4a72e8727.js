
    /* Gate D app mode (prepared Nov 23, 2026 — design v3 §3.2/§14
       call 4): when the Sphere is opened inside the Spark. Living
       Day app (?sofapp=1, latched for the session), the page marks
       itself before first paint so its own app-mode stylesheet —
       not an injected one — carries the framing. On the open web
       this sets nothing. */
    try {
      if (new URLSearchParams(location.search).has("sofapp")
        || sessionStorage.getItem("sofAppMode") === "1") {
        sessionStorage.setItem("sofAppMode", "1");
        document.documentElement.classList.add("sof-app-mode");
        document.documentElement.dataset.sofApp = "1";
      }
    } catch (e) { /* storage unavailable: the web face stands */ }
  