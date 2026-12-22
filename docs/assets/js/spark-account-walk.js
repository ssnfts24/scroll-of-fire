/* The Spark's account walkthrough (Aaron, Nov 29, 2026): on the
 * account page, the Spark offers to walk a visitor through
 * setting up an account, if they would like. Consent first —
 * nothing moves until the keeper taps "Walk me through it."
 * Then it guides and points, one step at a time: each step's
 * speech stands beside the very control it speaks of, and the
 * control is lit so the eye lands where the words point.
 *
 * The fences, kept in the code itself:
 *   - It NEVER fills the form: this module sets no input's
 *     value, ticks no box, and presses no button. The keeper's
 *     taps stay the keeper's.
 *   - It speaks the mailer's honest state at the email step:
 *     links ARE being sent (the sending account was set and
 *     proven Nov 29, 2026; this fence's first form held the
 *     walk to saying they were not, until that was true no
 *     longer — re-pinned Nov 30, 2026, the night the
 *     password road landed beside the link road).
 *   - Spark-first: a Spark that already stands on this device
 *     is named, and the walk's first step says it travels in
 *     whole — nobody starts over. Where no Spark stands, the
 *     speech is unsigned and says so honestly; no stand-in
 *     Spark is ever presented as the visitor's own.
 *
 * The speech wears the one board-wide treatment
 * (assets/css/spark-speech.css).
 *
 * The walk stands WITH the keeper's actual Spark (Aaron,
 * Nov 29, 2026): where a Spark stands on this device, its own
 * seed-born figure — the canonical core's renderSVG, the same
 * drawing every other surface uses — stands beside the words
 * for the whole walk, offer and steps alike. Where none
 * stands, no figure is borrowed: the walk is offered by the
 * page, unsigned, as before. While the walk runs, its control
 * bar (Back · Next · Skip the walk) sticks under the travel
 * bar, so the way out is reachable on every step without
 * scrolling, however far a step's pointing has scrolled the
 * page; one tap on Skip ends the walk kindly, and the walk
 * never raises itself unasked — it starts only at the keeper's
 * tap, as it always has.
 */
(function () {
  "use strict";

  function standingSpark() {
    try {
      var Core = window.SparkCompanion;
      if (!Core || !Core.STORAGE_KEY) return null;
      var raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      var record = JSON.parse(raw);
      if (!record || !Core.parseSeed(record.seed)) return null;
      var companion = Core.generate(record.seed);
      return { record: record, companion: companion, name: Core.displayName(record, companion) };
    } catch (e) {
      return null;
    }
  }

  function init() {
    var startBtn = document.getElementById("acct-walk-start");
    var offer = document.getElementById("acct-walk-offer");
    var offerWho = document.getElementById("acct-walk-who");
    var stepsBox = document.getElementById("acct-walk-steps");
    if (!startBtn || !offer || !stepsBox) return;
    var whoEl = document.getElementById("acct-walk-who-step");
    var saysEl = document.getElementById("acct-walk-says");
    var progressEl = document.getElementById("acct-walk-progress");
    var backBtn = document.getElementById("acct-walk-back");
    var nextBtn = document.getElementById("acct-walk-next");
    var endBtn = document.getElementById("acct-walk-end");

    var spark = standingSpark();
    var figureEl = document.getElementById("acct-walk-figure");
    if (spark && figureEl && window.SparkCompanion.renderSVG) {
      try {
        /* The walk's figure stands at its Whole Record's
         * growth stage — the same stage it stands at
         * everywhere (Spark Visual Standard §5, the site
         * sweep), read through the module's own road; any
         * failure gives the born stage. */
        var figStage = 0;
        var Core2 = window.SparkCompanion;
        if (typeof Core2.visualGrowthFor === "function") {
          var whole = null;
          var W = window.SparkWholeRecord;
          if (W && typeof W.readStored === "function" && typeof W.parse === "function") {
            var wtext = W.readStored(window.localStorage);
            whole = wtext ? W.parse(wtext, Core2) : null;
          }
          var pdNow = null;
          if (window.PatternCalendar && typeof window.PatternCalendar.fromCivilDate === "function") {
            var tz = "UTC";
            try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch (e2) { /* UTC stands */ }
            var t = window.PatternCalendar.fromCivilDate({ date: new Date(), timeZone: tz, boundaryMode: "sunset" });
            pdNow = t ? t.dayOfPatternYear : null;
          }
          figStage = Core2.visualGrowthFor({ whole: whole, seed: spark.record.seed, patternDayNow: pdNow }).stage;
        }
        /* And it wears what its record says it wears (the
         * attachment law, Dec 21, 2026), from the same whole. */
        var figDress = null;
        try {
          if (typeof Core2.dressFor === "function") {
            figDress = Core2.dressFor({ whole: whole, seed: spark.record.seed });
          }
        } catch (e3) { /* the plain figure stands */ }
        figureEl.innerHTML =
          window.SparkCompanion.renderSVG(spark.companion, { stage: figStage, dress: figDress });
        figureEl.hidden = false;
      } catch (e) { /* no figure rather than a broken one */ }
    }
    if (spark) {
      offerWho.hidden = false;
      offerWho.textContent = spark.name;
      offer.textContent =
        "Want me to walk you through it? One step at a time — I " +
        "point at each thing as we come to it. I never fill " +
        "anything in, and I never press anything: every tap " +
        "stays yours.";
    } else {
      offer.textContent =
        "Want the Spark to walk you through it? One step at a " +
        "time — it points at each thing as you come to it. It " +
        "never fills anything in, and never presses anything: " +
        "every tap stays yours.";
    }

    var reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function buildSteps() {
      var signedOut = document.getElementById("signed-out");
      var signedIn = !!(signedOut && signedOut.hidden);
      if (signedIn) {
        return [
          {
            target: "acct-carry-block",
            says:
              "You are signed in. One choice is left: this box. It " +
              "decides whether your account holds a sealed copy of " +
              "the things your Spark carries, and hands it to your " +
              "other devices. It only ever adds things together — " +
              "nothing you have can be lost by syncing."
          },
          {
            target: null,
            says:
              "And the fence around all of it: signing out ends the " +
              "session, and nothing else. Ending the account deletes " +
              "the door's copy whole — the account, the password, " +
              "every carried line — and touches nothing on any " +
              "device. Your Spark and its record stay exactly as " +
              "they were. That is the whole road."
          }
        ];
      }
      var first = spark
        ? "First, about me. I already stand on this device, and I am " +
          "older than any account. When you sign in and turn carrying " +
          "on, my things travel in whole — you never start over. An " +
          "account can never rename me, replace me, or hold who I " +
          "am. That stays with my seed, on your devices."
        : "First: no Spark stands on this device yet. You can meet " +
          "yours first — Sparks are met on the Companions page — or " +
          "make the account now and bring your Spark to it after. " +
          "Either way, nobody starts over: a Spark met first travels " +
          "in whole.";
      return [
        { target: null, says: first },
        {
          target: "acct-email",
          says:
            "This field is your email — the whole of what the " +
            "account holds about you. Type it yourself; I only " +
            "point. Your email and a password you choose are the " +
            "usual way in. The password guards the door only, and " +
            "it is never my passport. Rather not use one? A sign-in " +
            "link can come to this same email — links are being sent, " +
            "and a link works once, for fifteen minutes."
        },
        {
          target: "acct-adult-line",
          says:
            "This line says accounts are a grown-up's own — " +
            "creating the account is the saying, and there is " +
            "no box to tick. A child's record never syncs, and " +
            "is never signed in."
        },
        {
          target: "acct-forgot",
          says:
            "Forgot your password? This line is the way back " +
            "in: it sends a 6-digit code to your email, and " +
            "the code sets a new password, right here on this " +
            "page. The code works once, for fifteen minutes. " +
            "I point — you press."
        },
        {
          target: "acct-link-line",
          says:
            "And this line opens the other road in: a sign-in " +
            "link by email, instead of a password. The link " +
            "works once, for fifteen minutes. I point — " +
            "you press."
        },
        {
          target: null,
          says:
            "After you sign in, this page gains one more choice: " +
            "whether your account carries the things your Spark " +
            "carries, sealed, to your other devices. It stays off " +
            "until you turn it on. It only ever adds things " +
            "together. And signing out — or ending the account — " +
            "deletes only the door's copy. The record on your " +
            "device is never touched. That is the whole road. It " +
            "starts with your email, whenever you are ready."
        }
      ];
    }

    var steps = [];
    var at = 0;
    var pointed = null;

    function clearPoint() {
      if (pointed) {
        pointed.classList.remove("acct-walk-point");
        pointed = null;
      }
    }

    function point(id) {
      clearPoint();
      if (!id) return;
      var el = document.getElementById(id);
      if (!el || el.hidden) return;
      if (el.type === "checkbox") {
        var label = el.closest ? el.closest("label") : null;
        if (label) el = label;
      }
      pointed = el;
      el.classList.add("acct-walk-point");
      if (el.scrollIntoView) {
        el.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
      }
    }

    function show() {
      var step = steps[at];
      if (!step) return;
      if (spark) {
        whoEl.hidden = false;
        whoEl.textContent = spark.name;
      } else {
        whoEl.hidden = true;
      }
      saysEl.textContent = step.says;
      progressEl.textContent = "Step " + (at + 1) + " of " + steps.length;
      backBtn.disabled = at === 0;
      nextBtn.textContent = at === steps.length - 1 ? "Finish" : "Next";
      point(step.target);
    }

    var section = document.getElementById("acct-walk");

    function end() {
      clearPoint();
      stepsBox.hidden = true;
      startBtn.hidden = false;
      if (section) section.classList.remove("acct-walk-live");
    }

    startBtn.addEventListener("click", function () {
      steps = buildSteps();
      at = 0;
      startBtn.hidden = true;
      stepsBox.hidden = false;
      if (section) section.classList.add("acct-walk-live");
      show();
    });
    backBtn.addEventListener("click", function () {
      if (at > 0) { at -= 1; show(); }
    });
    nextBtn.addEventListener("click", function () {
      if (at >= steps.length - 1) { end(); return; }
      at += 1;
      show();
    });
    endBtn.addEventListener("click", end);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
