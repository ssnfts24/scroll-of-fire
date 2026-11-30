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
        figureEl.innerHTML =
          window.SparkCompanion.renderSVG(spark.companion, { stage: 0 });
        figureEl.hidden = false;
      } catch (e) { /* no figure rather than a broken one */ }
    }
    if (spark) {
      offerWho.hidden = false;
      offerWho.textContent = spark.name;
      offer.textContent =
        "I can walk you through setting up your account — one step at a " +
        "time, pointing at each thing as we come to it. I never fill " +
        "anything in and I never press anything: every tap stays yours.";
    } else {
      offer.textContent =
        "The Spark can walk you through setting up your account — one " +
        "step at a time, pointing at each thing as you come to it. It " +
        "never fills anything in and never presses anything: every tap " +
        "stays yours.";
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
              "You are signed in — so the road left is the carrying " +
              "choice. This box decides whether your account holds a " +
              "sealed copy of your Spark's things and hands it to your " +
              "other devices. It only ever adds things together; " +
              "nothing you have can be overwritten by syncing."
          },
          {
            target: null,
            says:
              "And the fence around all of it: signing out drops the " +
              "session and nothing else. Ending the account deletes " +
              "the door's copy whole — account, tokens, every carried " +
              "line — and touches nothing on any device. Your Spark " +
              "and its record stay exactly as they were. That is the " +
              "whole road."
          }
        ];
      }
      var first = spark
        ? "First, about me. I already stand on this device, and I am " +
          "older than any account. When you sign in and turn carrying " +
          "on, my things travel in whole — you never start over, and " +
          "an account can never rename me, replace me, or hold who I " +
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
            "This field is the whole of what the account holds: your " +
            "email. Type it yourself — I only point. Your email and " +
            "a password you choose are the usual way in; the password " +
            "guards the door only, and it is never my passport. If " +
            "you would rather not use one, this same email is where " +
            "your sign-in link arrives — links are being sent, and a " +
            "link works once, for fifteen minutes."
        },
        {
          target: "acct-adult",
          says:
            "This box says the account is a grown-up's own. Accounts " +
            "are adults' only — a child's record never syncs and is " +
            "never signed in. If it is true, the tick is yours to make."
        },
        {
          target: "acct-request",
          says:
            "This button asks the door to email you a sign-in link " +
            "instead. The link comes to your email, and it works " +
            "once, for fifteen minutes — and if you ever forget a " +
            "password, this link is the way back in. I point — " +
            "you press."
        },
        {
          target: null,
          says:
            "After you sign in, this same page gains one more choice: " +
            "whether your account carries your Spark's things, " +
            "sealed, to your other devices. It stays off until you " +
            "turn it on; it only ever adds things together; and " +
            "signing out — or ending the account — deletes only the " +
            "door's copy. The record on your device is never touched. " +
            "That is the whole road: it starts with your email, " +
            "whenever you are ready."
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
