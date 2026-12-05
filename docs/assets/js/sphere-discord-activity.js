/*
 * The Sphere as a Discord Activity — the bridge (Dec 4, 2026).
 *
 * Shell only. This file never touches the instrument: no
 * geometry, rendering, camera, motion, selection, or label is
 * read or written here. It carries the page's Discord mode —
 * the same gated-mode pattern the page already keeps for the
 * app (?sofapp=1 → html.sof-app-mode), one door over:
 *
 *   - Discord launches the Activity at the site's mapped root,
 *     inside its sandboxed iframe, carrying launch params
 *     (frame_id, instance_id, platform). The homepage hands the
 *     visit, params and all, to this page (see index.html).
 *   - The gate in this page's head has already marked
 *     html.sof-discord-mode before first paint when those
 *     params are present. This bridge then:
 *       1. loads the mode's own stylesheet
 *          (assets/css/sphere-discord-mode.css),
 *       2. loads the standing keeper
 *          (assets/js/sphere-discord-persistence.js) — the
 *          module that remembers the Sphere's standing
 *          across the Activity's relaunches and shows a
 *          still face while the surface is paused (Dec 5,
 *          2026: Aaron's "when I exit out the discord screen
 *          the sphere goes away" — Discord ends the session,
 *          but the Sphere he returns to is ours to stand
 *          back up where it was),
 *       3. loads the house marks layer
 *          (assets/js/sphere-discord-marks.js) — the module
 *          that reads the house's three-field marks feed from
 *          this same origin and stands the meetings as marks
 *          inside the scene (Dec 5, 2026: the group Sphere
 *          design's stage 2, a named protected release;
 *          schedule once in the house and the mark stands,
 *          with one plain line spoken when the feed is down
 *          or stale),
 *       4. retires any service-worker registration, so the
 *          proxied origin Discord serves us from can never
 *          hold a stale copy of the instrument,
 *       5. performs the Embedded App SDK handshake — construct
 *          DiscordSDK, await ready() — and nothing beyond it.
 *
 *   No authorize, no authenticate, no scopes: Discord's own
 *   Activity lifecycle ties authentication to acquiring scopes
 *   for specific features, and a public, read-only instrument
 *   needs none. The Activity serves the public instrument
 *   only — no keeper record is read or carried here; the
 *   proxied origin holds none of the site's storage in any
 *   case, so the Sphere stands in its public face, exactly as
 *   it does for any visitor without a record.
 *
 *   If the handshake cannot complete (a plain browser tab
 *   wearing crafted params, a client that never answers), the
 *   bridge stands down after a bounded wait and the instrument
 *   stands exactly as it does on the open web.
 *
 * Outside Discord this file does nothing at all: the gate
 * stays shut and every line below is unreached.
 *
 * Docs this follows (Discord developer documentation):
 *   - "How Activities Work" — the lifecycle: construct the SDK,
 *     ready() resolves on the client's READY; authentication
 *     follows only for scopes.
 *   - "Building Your First Activity in Discord" — SDK setup,
 *     URL Mapping at the / route, Enable Activities.
 *   - "Local Development" — the proxy serves the Activity from
 *     https://{clientId}.discordsays.com, which is where the
 *     bridge reads the client id from at runtime; nothing about
 *     the application is baked into the site.
 */
(function () {
  "use strict";

  var root = document.documentElement;

  function launchParams() {
    try {
      return new URLSearchParams(location.search);
    } catch (e) {
      return null;
    }
  }

  function looksLikeDiscordLaunch(params) {
    return !!(
      params &&
      params.get("frame_id") &&
      params.get("instance_id") &&
      params.get("platform")
    );
  }

  var params = launchParams();
  var inDiscord =
    root.classList.contains("sof-discord-mode") ||
    looksLikeDiscordLaunch(params);
  if (!inDiscord) return;

  root.classList.add("sof-discord-mode");
  root.dataset.sofDiscord = "1";

  /* 1. The mode's own stylesheet, woken only in this mode —
        the page's late-CSS pattern, carried by hand so the
        open web never fetches the sheet. */
  try {
    var sheet = document.createElement("link");
    sheet.rel = "stylesheet";
    sheet.href = "assets/css/sphere-discord-mode.css?v=20261204-1";
    sheet.dataset.sphereDiscordCss = "1";
    document.head.appendChild(sheet);
  } catch (e) { /* the web face stands */ }

  /* 2. The standing keeper, loaded only in this mode, from
        this bridge's own address (the same resolution the
        SDK import below uses). It keeps the Sphere's
        standing across the Activity's relaunches and holds
        a still face for the paused surface; it drives the
        instrument only through the page's own public
        surfaces, and stands down quietly on any failure. */
  try {
    var keeper = document.createElement("script");
    keeper.src = new URL(
      "sphere-discord-persistence.js",
      document.currentScript.src
    ).href;
    keeper.dataset.sphereDiscordPersistence = "1";
    document.head.appendChild(keeper);
  } catch (e) { /* the instrument stands as it does on the web */ }

  /* 3. The house marks layer, loaded only in this mode, from
        this bridge's own address. It reads the marks feed
        from the same origin and stands the house's meetings
        as marks inside the scene through the extension host;
        on any failure the instrument stands as it does on
        the web, with one plain line saying the marks are
        not reaching it. */
  try {
    var marks = document.createElement("script");
    marks.src = new URL(
      "sphere-discord-marks.js",
      document.currentScript.src
    ).href;
    marks.dataset.sphereDiscordMarks = "1";
    document.head.appendChild(marks);
  } catch (e) { /* the instrument stands as it does on the web */ }

  /* 4. No service worker keeps a copy of the instrument on
        the proxied origin. */
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (reg) {
          reg.unregister();
        });
      });
    }
  } catch (e) { /* nothing to retire */ }

  /* The client id: Discord's proxy serves this Activity from
     https://{clientId}.discordsays.com — the id is the first
     label of the host we are actually served from (Discord
     developer docs, Local Development / URL Mapping). A
     client_id param is honoured as a local-harness stand-in
     only; Discord itself never sends one. */
  function resolveClientId() {
    var host = location.hostname || "";
    if (host.slice(-".discordsays.com".length) === ".discordsays.com") {
      return host.split(".")[0] || null;
    }
    try {
      return new URLSearchParams(location.search).get("client_id");
    } catch (e) {
      return null;
    }
  }

  function standDown(reason) {
    root.classList.add("sof-discord-standalone");
    root.dataset.discordStandalone = reason || "no-handshake";
    try {
      console.info("[sphere-discord] standing down:", reason);
    } catch (e) { /* quiet */ }
  }

  var clientId = resolveClientId();
  if (!clientId) {
    standDown("no-client-id");
    return;
  }

  /* 5. The handshake. The SDK is vendored beside the site's
        own scripts and imported only here, only in this mode,
        so the open web never fetches it either. Its URL is
        resolved from this bridge's own script address, so the
        import rides wherever the bridge itself was served
        from — a module specifier could not take the plain
        relative path a script tag can. */
  var HANDSHAKE_WAIT_MS = 12000;
  var bridgeScript = document.currentScript;
  var sdkUrl = bridgeScript && bridgeScript.src
    ? new URL("vendor/discord-embedded-app-sdk.js", bridgeScript.src).href
    : "./assets/js/vendor/discord-embedded-app-sdk.js";

  var readyPromise = import(sdkUrl)
    .then(function (sdkModule) {
      var sdk = new sdkModule.DiscordSDK(clientId, {
        /* The page's console stays the page's own; the SDK's
           default would forward every log line to the client
           as captureLog commands. */
        disableConsoleLogOverride: true,
      });
      window.SphereDiscordActivity = { sdk: sdk, clientId: clientId };
      return Promise.race([
        sdk.ready(),
        new Promise(function (resolve) {
          setTimeout(function () {
            resolve("timeout");
          }, HANDSHAKE_WAIT_MS);
        }),
      ]).then(function (outcome) {
        if (outcome === "timeout") {
          standDown("handshake-timeout");
          return null;
        }
        root.classList.add("sof-discord-ready");
        root.dataset.discordReady = "1";
        try {
          document.dispatchEvent(
            new CustomEvent("sof:sphere-discord-ready", {
              detail: { clientId: clientId },
            })
          );
        } catch (e) { /* the class is the record */ }
        return sdk;
      });
    })
    .catch(function (err) {
      standDown("sdk-error");
      try {
        console.info("[sphere-discord] SDK did not initialise:", err);
      } catch (e) { /* quiet */ }
      return null;
    });

  window.SphereDiscordActivityReady = readyPromise;
})();
