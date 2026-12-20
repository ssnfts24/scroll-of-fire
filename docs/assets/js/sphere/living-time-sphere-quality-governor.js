/*
 * CADENCE FIX LANDED ON THE SITE — Nov 29, 2026 (online Sphere
 * performance pass). This file is the app-carried governor fix
 * (Living Day FULL REDO, Phase 1, Nov 29, 2026) ported back to
 * its source: the governor judges frame intervals against the
 * stream's own intentional cadence (see CADENCE below), where
 * the previous site copy judged the raw interval against fixed
 * thresholds and so mistook the animation loop's deliberate
 * frame-rate cap for poor performance — shedding detail tiers
 * it could never restore. The port is the app copy verbatim
 * apart from this note; when the app bundle next re-syncs, the
 * two copies agree again and the app test's dated exception
 * note comes out there.
 */
(function (root, factory) {
  const api = factory();

  if (
    typeof module === "object"
    && module.exports
  ) {
    module.exports = api;
  }

  root.LivingTimeSphereQualityGovernor = api;

})(
  typeof globalThis !== "undefined"
    ? globalThis
    : this,

  function () {
    "use strict";

    const VERSION =
      "living-time-sphere-quality-governor/1.0.0";

    /*
     * Adaptive-quality governor for the Living Time Sphere (R2 rework;
     * Living Strata Phase F — the visual governor).
     *
     * Research basis (2026-11-17 advanced-coding report, §1.5): on
     * low-end Android the binding constraint is fragment cost and heat,
     * not draw calls. The production answer is a governor that steps
     * quality down when frame time stays over budget and steps back up
     * cautiously when the device recovers.
     *
     * The renderer already had a first sketch of this: a frame-time
     * governor that only sheds cloud density. This module generalises
     * it into one governor with a fixed shed order —
     *
     *   1. cloud density        (cheapest to lose, first to go)
     *   2. pixel ratio (DPR)    (the fragment-cost lever)
     *   3. floating label count (DOM cost) and breath/flow effects
     *   4. label-loop cadence   (Sphere cure, Fault 3, Dec 18, 2026:
     *      the label manager's own track/guard loops run at the
     *      tier's labelLoopScale of their normal cadence — the
     *      loops themselves join the shed at the deep tiers, not
     *      just the labels they carry. Consumers read it through
     *      the same tier accessors as every other shed item.)
     *
     * — and recovery in reverse, one tier at a time, with hysteresis so
     * the picture never flaps between tiers.
     *
     * Pure decision core: feed it frame times, read the current tier.
     * The renderer applies the tier; this module touches no DOM/THREE.
     *
     * CADENCE (the fix, Nov 29, 2026 — proven in the app first,
     * landed on the site the same day): the renderer feeds
     * this governor the interval between rendered frames, and the
     * animation loop deliberately caps that interval by quality
     * preset (50 ms at pixelRatioMax <= 1, 33.3 ms at <= 1.5,
     * 16.7 ms above) and at 33.3 ms during interaction. Judged
     * raw, a healthy capped stream reads as sustained overload:
     * at the 30 fps cap the governor shed to the bottom tier in
     * five seconds on a device rendering exactly as intended,
     * and restore was mathematically impossible everywhere —
     * the restore line (15 ms) sits below the fastest cadence
     * the loop ever allows (16.7 ms), so a shed tier could
     * never be earned back. The governor now tracks the
     * stream's intentional cadence — a metronomic window whose
     * mean sits on one of the known caps is adopted as the
     * cadence — and judges the EMA's excess over that cadence
     * on the 60 Hz scale the thresholds were written for.
     * Genuine overload still sheds: it jitters, which breaks
     * the metronome, and its excess over the cadence is real.
     * One named limit: a perfectly metronomic 33.3 ms stream
     * is the interaction cap's own signature, so the governor
     * defers to it; overload that steady is not distinguishable
     * from the cap by interval alone.
     */

    const TIERS = Object.freeze([
      Object.freeze({
        tier: 0,
        cloudCap: 3,
        dprScale: 1,
        semanticScale: 1,
        effects: true,
        labelLoopScale: 1
      }),
      Object.freeze({
        tier: 1,
        cloudCap: 2,
        dprScale: 1,
        semanticScale: 1,
        effects: true,
        labelLoopScale: 1
      }),
      Object.freeze({
        tier: 2,
        cloudCap: 1,
        dprScale: 0.85,
        semanticScale: 1,
        effects: true,
        labelLoopScale: 0.5
      }),
      Object.freeze({
        tier: 3,
        cloudCap: 1,
        dprScale: 0.7,
        semanticScale: 0.6,
        effects: false,
        labelLoopScale: 0.25
      })
    ]);

    const DEFAULTS = Object.freeze({
      // Sustained frame time above this (ms, judged as excess
      // over the stream's cadence on the 60 Hz scale) sheds.
      // Tightened 24 → 19 in the Sphere cure (Fault 3, Dec 18,
      // 2026): at 24 the governor tolerated ~40 fps judder
      // before shedding anything; 19 starts the shed while the
      // stream is still near 50 fps. The restore line stays at
      // 17.5, so the hysteresis band (17.5–19) keeps tiers from
      // flapping, and a stream holding its intentional cap
      // exactly still judges as the 16.7 base — under both lines.
      shedAboveMs: 19,
      // Sustained frame time below this (ms, same scale) may
      // restore a tier. 17.5, not 15: the fastest cadence the
      // animation loop allows is 16.7 ms, and a restore line
      // below it can never be crossed — a shed tier could
      // never be earned back. (The historic cloud governor
      // used 17 ms for the same reason.)
      restoreBelowMs: 17.5,
      // The cadence the thresholds are written on: 60 Hz.
      baseCadenceMs: 1000 / 60,
      // The animation loop's intentional frame caps (its
      // quality presets and its interaction cap). A metronomic
      // window on one of these is the cap, not overload.
      intentionalCapsMs: Object.freeze([1000 / 60, 1000 / 30, 1000 / 20]),
      // How close a window's mean must sit to a known cap.
      capTolerance: 0.12,
      // A window is a metronome when its slowest frame is no
      // more than this multiple of its fastest.
      metronomeSpread: 1.25,
      /*
       * Evaluation windows are measured in accumulated frame time,
       * not frame count: on the struggling devices this governor
       * exists for, frames are scarce (at 7 fps a 45-frame window
       * takes over six seconds per step). A window closes once it
       * holds at least windowMs of frame time and minSamples samples.
       */
      windowMs: 1500,
      minSamples: 5,
      // Consecutive good windows required before restoring (hysteresis).
      restoreWindows: 2,
      // EMA weight for each new frame sample.
      emaAlpha: 0.08
    });

    function createGovernor(overrides = {}) {
      const config = { ...DEFAULTS, ...overrides };
      let tier = 0;
      let emaMs = 16.7;
      let windowTimeMs = 0;
      let windowSamples = 0;
      let goodWindows = 0;
      let samples = 0;
      // The stream's intentional cadence (see CADENCE above):
      // the interval the animation loop means to hold. Starts
      // at the 60 Hz base and adopts a known cap when a
      // metronomic window proves one is in force.
      let cadenceMs = config.baseCadenceMs;
      let windowMinMs = Infinity;
      let windowMaxMs = 0;

      /*
       * Adopt the cadence a just-closed window proves, before
       * the window is judged. A faster metronome is adopted
       * freely (the stream sped up — an interaction ended, a
       * richer preset took over); a slower one is adopted
       * only when it sits on one of the loop's known caps.
       */
      function adoptCadence(meanMs) {
        if (!(windowMaxMs <= windowMinMs * config.metronomeSpread)) return;
        if (meanMs < cadenceMs - 0.5) {
          cadenceMs = Math.max(8, meanMs);
          return;
        }
        if (meanMs > cadenceMs + 0.5) {
          for (const cap of config.intentionalCapsMs) {
            if (Math.abs(meanMs - cap) <= cap * config.capTolerance) {
              cadenceMs = cap;
              return;
            }
          }
        }
      }

      /*
       * Feed one rendered frame's duration. Returns
       * { tier, changed } — changed is true only on the sample where
       * the tier actually moved, so callers can apply side effects
       * (like setPixelRatio) exactly once per move.
       */
      function sampleFrame(frameMs) {
        const ms = Number(frameMs);
        if (!Number.isFinite(ms) || ms <= 0) {
          return { tier, changed: false };
        }
        samples += 1;
        emaMs = emaMs * (1 - config.emaAlpha) + ms * config.emaAlpha;
        windowTimeMs += ms;
        windowSamples += 1;
        if (ms < windowMinMs) windowMinMs = ms;
        if (ms > windowMaxMs) windowMaxMs = ms;
        if (windowTimeMs < config.windowMs || windowSamples < config.minSamples) {
          return { tier, changed: false };
        }
        adoptCadence(windowTimeMs / windowSamples);
        windowTimeMs = 0;
        windowSamples = 0;
        windowMinMs = Infinity;
        windowMaxMs = 0;

        // Judge the EMA's excess over the cadence, expressed
        // on the base (60 Hz) scale the thresholds were
        // written for: a stream holding its cap exactly has
        // zero excess and reads as the base cadence itself.
        const judgedMs = config.baseCadenceMs +
          Math.max(0, emaMs - cadenceMs);
        if (judgedMs > config.shedAboveMs && tier < TIERS.length - 1) {
          tier += 1;
          goodWindows = 0;
          return { tier, changed: true };
        }
        if (judgedMs < config.restoreBelowMs) {
          goodWindows += 1;
          if (goodWindows >= config.restoreWindows && tier > 0) {
            tier -= 1;
            goodWindows = 0;
            return { tier, changed: true };
          }
        } else {
          goodWindows = 0;
        }
        return { tier, changed: false };
      }

      function state() {
        return { ...TIERS[tier], emaMs, samples, cadenceMs };
      }

      function reset() {
        tier = 0;
        emaMs = 16.7;
        windowTimeMs = 0;
        windowSamples = 0;
        goodWindows = 0;
        samples = 0;
        cadenceMs = config.baseCadenceMs;
        windowMinMs = Infinity;
        windowMaxMs = 0;
      }

      return Object.freeze({
        sampleFrame,
        state,
        reset,
        tier: () => tier,
        config: Object.freeze({ ...config })
      });
    }

    /*
     * Page singleton. The visitor's options panel turns the governor
     * on or off; when off, every scale reads as the full-quality tier
     * so consumers behave exactly as the sphere does today.
     */
    const pageGovernor = createGovernor();
    let enabled = true;

    function setEnabled(value) {
      enabled = value !== false;
      if (!enabled) pageGovernor.reset();
    }

    function isEnabled() {
      return enabled;
    }

    function sampleFrame(frameMs) {
      if (!enabled) return { tier: 0, changed: false };
      return pageGovernor.sampleFrame(frameMs);
    }

    function activeTier() {
      if (!enabled) return TIERS[0];
      return TIERS[pageGovernor.tier()];
    }

    return Object.freeze({
      VERSION,
      TIERS,
      DEFAULTS,
      createGovernor,
      setEnabled,
      isEnabled,
      sampleFrame,
      cloudCap: () => activeTier().cloudCap,
      dprScale: () => activeTier().dprScale,
      semanticScale: () => activeTier().semanticScale,
      effectsEnabled: () => activeTier().effects,
      labelLoopScale: () => activeTier().labelLoopScale,
      tier: () => (enabled ? pageGovernor.tier() : 0),
      state: () => (enabled ? pageGovernor.state() : { ...TIERS[0], emaMs: 0, samples: 0 })
    });
  }
);
