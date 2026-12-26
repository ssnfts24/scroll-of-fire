
    /* Discord Activity entry (Dec 4, 2026): Discord launches
       an Activity at the application's mapped root — this
       page — inside its sandboxed iframe, carrying launch
       params (frame_id, instance_id, platform). When those
       exact params are present, hand the visit straight to
       the Living Time Sphere, the Activity this house
       launches; the params ride along so the Sphere's own
       Discord bridge can complete the Embedded App SDK
       handshake there. No ordinary visit carries these
       params, so the open web never takes this path. */
    try {
      var sofDiscordLaunch = new URLSearchParams(location.search);
      if (sofDiscordLaunch.has("frame_id")
          && sofDiscordLaunch.has("instance_id")
          && sofDiscordLaunch.has("platform")) {
        location.replace(
          "living-time-sphere.html" + location.search + location.hash
        );
      }
    } catch (e) { /* the homepage stands */ }
  