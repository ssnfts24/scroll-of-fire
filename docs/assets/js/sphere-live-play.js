/**
 * Live Play on the Sphere (Dec 6, 2026).
 *
 * Aaron, from his phone, with the games doors sprawled over the
 * instrument and nothing moving: "The play either needs to be
 * heavily rethought. Or have a real life play button so it moves
 * around." Then, in plain words: "Build the live Play" — "Make
 * it a good one."
 *
 * The stage gains the control its Play button always promised:
 * press Play and time flows on the instrument itself. The
 * selected day advances day by day at a readable pace; the Moon
 * runs its road with its true phase changing; the planets travel
 * to their true positions for each passing day; the rings and
 * the year spiral follow; and the day card, the hub plate, and
 * every number on the page track the same passing day. Press
 * Pause and you stand on the day you reached; Return to Live
 * Today (in the Temporal Lens, as always) brings you home.
 *
 * ONE AUTHORITY. This module is a hand, not a clock. It owns no
 * timer, keeps no date, and does no calendar math: it presses
 * the Temporal Lens's own Play button and sets the lens's own
 * speed select, so the flow advances only the canonical cursor
 * (SOFTemporalCursor → PatternCalendar → Canonical Living State
 * → LivingProjectionBus) through the one playback path the
 * scrubber, the step chips, and the markers already share. The
 * stage doors of sphere-play.js press the games room's buttons
 * for the same reason — one logic path — and this module
 * follows that house pattern exactly.
 *
 * The seat: the live cluster stands as the first row of the
 * stage's play bar, where the Play button already stands. The
 * games keep the seat under it, behind their own toggle (now
 * labelled Games). While time flows, the bar's games furniture
 * — toggle, doors, status, echo pads — clears off the
 * instrument, so the Sphere is what you watch; it returns,
 * exactly as it stood, when the flow stops.
 *
 * Speeds are the lens's own three: Slow (Contemplative,
 * 1400 ms a day — a year in about eight and a half minutes),
 * Steady (700 ms — a year in about four and a quarter minutes,
 * the default: slow enough to watch the Moon's phase turn,
 * about twelve degrees a day), Fast (Swift, 280 ms — a year in
 * about a minute and three quarters).
 *
 * Motion honesty: this build adds no continuous motion at any
 * setting — every step is one discrete canonical day change.
 * Under prefers-reduced-motion the lens's own floor applies
 * (no step faster than 1400 ms) and the flow steps day to day,
 * named as stepping in the cluster's own line. The control
 * does not rest in the page's Still motion mode: it is the
 * lens's own time control standing on the stage, and the
 * lens's Play is never rested by Still — in Still the flow
 * steps day to day while the instrument's ambient drift
 * rests, which is the engine's own standing behaviour.
 *
 * The Spark seat and every carried record are untouched: this
 * module reads no record, writes no record, and never goes near
 * the Spark's seat — it only presses two controls that were
 * already on the page.
 *
 * The Spark's subtle life (Aaron, the same night, 00:33 PST:
 * "Give it more subtle animations") rides this build: the
 * hover drift, the breathing glow, the sway, and the glance
 * live in this build's stylesheet, on properties no script
 * drives; the one scripted touch is the glance class above,
 * set on the day-step events the status line already hears.
 * The character — round golden orb, no legs, nub arms, the
 * name beside the figure — is exactly as it stood, and under
 * reduced motion all of it stands still.
 */
(function () {
  "use strict";

  const VERSION = "sphere-live-play/1.0.0";
  const $ = (sel, base) => (base || document).querySelector(sel);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // The lens's own three speeds, in the lens's own values.
  const SPEEDS = [
    { label: "Slow", ms: "1400" },
    { label: "Steady", ms: "700" },
    { label: "Fast", ms: "280" }
  ];

  function buildLivePlay() {
    if ($("[data-sphere-live-play]")) return null;

    // The lens is the engine. Without its controls on the page
    // there is nothing honest to drive, so no button is built.
    const lensPlay = document.getElementById("sphere-temporal-play");
    const lensSpeed = document.getElementById("sphere-temporal-speed");
    const wrap = $(".sphere-canvas-wrap");
    if (!lensPlay || !lensSpeed || !wrap) return null;

    const cluster = document.createElement("div");
    cluster.className = "sphere-live-play";
    cluster.setAttribute("data-sphere-live-play", "");
    cluster.setAttribute("role", "group");
    cluster.setAttribute("aria-label", "Live Play — time flows on the Sphere");
    cluster.innerHTML = `
      <button type="button" class="sphere-live-play-btn" data-live-play-toggle aria-pressed="false">Play</button>
      <div class="sphere-live-play-speeds" role="group" aria-label="Flow speed">
        ${SPEEDS.map((s) => `<button type="button" class="sphere-live-play-speed" data-live-speed="${s.ms}" aria-pressed="false">${s.label}</button>`).join("")}
      </div>
      <p class="sphere-live-play-status" data-live-play-status role="status" hidden></p>`;

    const bar = $(".sphere-play-bar");
    if (bar) bar.insertBefore(cluster, bar.firstChild);
    else {
      cluster.classList.add("sphere-live-play-solo");
      wrap.appendChild(cluster);
    }

    const toggle = cluster.querySelector("[data-live-play-toggle]");
    const status = cluster.querySelector("[data-live-play-status]");
    const speedBtns = Array.from(cluster.querySelectorAll("[data-live-speed]"));
    const scrubberOutput = document.getElementById("sphere-day-scrubber-output");

    const isPlaying = () => lensPlay.getAttribute("aria-pressed") === "true";

    function syncSpeed() {
      for (const b of speedBtns) {
        b.setAttribute("aria-pressed", b.dataset.liveSpeed === lensSpeed.value ? "true" : "false");
      }
    }

    function syncPlay() {
      const playing = isPlaying();
      toggle.setAttribute("aria-pressed", playing ? "true" : "false");
      toggle.textContent = playing ? "Pause" : "Play";
      if (bar) bar.classList.toggle("sphere-live-play-on", playing);
      wrap.classList.toggle("sphere-live-play-on", playing);
      if (playing) {
        status.hidden = false;
        const standing = scrubberOutput?.textContent?.trim() || "";
        status.textContent = reducedMotion
          ? `Time is stepping day by day${standing ? ` — ${standing}` : ""}`
          : `Time is flowing${standing ? ` — ${standing}` : ""}`;
      } else {
        status.hidden = true;
        status.textContent = "";
      }
      syncSpeed();
    }

    // The one logic path: the stage Play presses the lens's own
    // Play; the stage speed steps set the lens's own select.
    toggle.addEventListener("click", () => {
      lensPlay.click();
      syncPlay();
    });
    for (const b of speedBtns) {
      b.addEventListener("click", () => {
        if (lensSpeed.value !== b.dataset.liveSpeed) {
          lensSpeed.value = b.dataset.liveSpeed;
          lensSpeed.dispatchEvent(new Event("change", { bubbles: true }));
        }
        syncSpeed();
      });
    }
    lensSpeed.addEventListener("change", syncSpeed);

    // The standing line follows the one state as it passes.
    // The word each passing day speaks is
    // livingtime:selectionchange — measured on the page
    // (Dec 6, 2026): during playback it fires once per step,
    // while the sof: cursor events do not ride the flow.
    window.addEventListener("livingtime:selectionchange", () => { if (isPlaying()) syncPlay(); });

    // The Spark's glance (Aaron, Dec 6, 2026, 00:33 PST — the
    // subtle-life direction): on each passing day, while time
    // flows, the Spark turns a little toward the road, holds a
    // beat, and settles back. A class on the presence; the
    // motion itself is this build's stylesheet, on the art's
    // own translate, so nothing here drives a frame. Under
    // reduced motion the glance never happens.
    let glanceTimer = 0;
    const glance = () => {
      if (reducedMotion || !isPlaying()) return;
      const presence = $(".sphere-spark-presence");
      if (!presence) return;
      presence.classList.add("sphere-spark-attend");
      window.clearTimeout(glanceTimer);
      glanceTimer = window.setTimeout(() => presence.classList.remove("sphere-spark-attend"), 700);
    };
    window.addEventListener("livingtime:selectionchange", glance);

    // The lens button carries the truth of the flow (its label
    // and aria-pressed are the UI's own rendering of playback
    // state) — mirror it, so a stop from anywhere (the lens
    // itself, Return to Live Today, the tab hiding) settles the
    // stage control too.
    new MutationObserver(syncPlay).observe(lensPlay, {
      attributes: true,
      attributeFilter: ["aria-pressed"],
      childList: true
    });

    // This control does NOT rest in Still mode, deliberately:
    // it is not a game and not ambient motion — it is the
    // lens's own time control standing on the stage, and the
    // lens's Play is never rested by Still (measured on the
    // live page's own engine: in Still the flow still steps
    // day to day, only the instrument's ambient drift rests).
    // A Play that booted disabled until a Motion select
    // changed would be the old complaint wearing a new coat.
    // The games keep their own still rest in sphere-play.js;
    // nothing here touches it.
    syncPlay();
    return cluster;
  }

  // The play bar and the lens stand up with the page's own
  // mount; wait for the bar briefly, then take the solo seat
  // if the games bar never comes.
  function boot(attempt) {
    if ($("[data-sphere-live-play]")) return;
    if ($(".sphere-play-bar") || attempt >= 30) { buildLivePlay(); return; }
    window.setTimeout(() => boot(attempt + 1), 100);
  }

  window.SphereLivePlay = Object.freeze({ VERSION });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => boot(0));
  } else boot(0);
})();
