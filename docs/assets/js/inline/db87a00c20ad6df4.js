
    /* Discord Activity mode (Dec 4, 2026): when Discord
       launches the Sphere as an Activity it loads the site's
       mapped root in its sandboxed iframe carrying launch
       params (frame_id, instance_id, platform), and the
       homepage hands the visit — params and all — to this
       page. Mark the mode before first paint, the same gated
       pattern as the app mode above, so the mode's own shell
       stylesheet (woken by sphere-discord-activity.js, never
       loaded on the open web) carries the framing, and the
       bridge can run the Embedded App SDK handshake. On the
       open web this sets nothing. */
    try {
      var sofDiscordParams = new URLSearchParams(location.search);
      if ((sofDiscordParams.has("frame_id")
            && sofDiscordParams.has("instance_id")
            && sofDiscordParams.has("platform"))
          || sessionStorage.getItem("sofDiscordMode") === "1") {
        sessionStorage.setItem("sofDiscordMode", "1");
        document.documentElement.classList.add("sof-discord-mode");
        document.documentElement.dataset.sofDiscord = "1";
      }
    } catch (e) { /* storage unavailable: the web face stands */ }
  