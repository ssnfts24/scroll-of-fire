/* The Ember purse on the shop (Dec 5, 2026 — Aaron's
 * ruling the same day: Embers are discount credit,
 * 10 Embers = $1, spent through the #E: ledger,
 * earned never bought; and his report the same
 * evening: Ember was giving no discount at the shop.
 * Now it stands here. The cap is Aaron's phone ruling
 * of Dec 8, 2026, the Ember remodel: $5 off a made
 * thing at most, never the half price the first cap
 * allowed.)
 *
 * What this page module does, and never does:
 *  - It reads the purse from the keeper's own record
 *    on this device, through the Whole Record engine's
 *    own doors (refreshEmberMirror — a damaged seal
 *    reads as no purse, never as a number).
 *  - It shows, on every Fourthwall good, the discount
 *    that purse would carry — labelled as what it is.
 *  - A code is made ONLY by the road
 *    (/.netlify/functions/ember-discount): the account's
 *    own record governs the balance there, the code is
 *    minted at Fourthwall itself, and the spend settles
 *    in the account's record and — through the engine's
 *    appendEmberSpend, the identical event — in this
 *    device's copy. Nothing is spent on a refusal, and
 *    no code is ever spoken that Fourthwall has not
 *    taken.
 *  - While the road is dark (the shop's Fourthwall API
 *    key not yet standing in the function's
 *    environment), the page says so in plain words
 *    where the purse stands, shows what the purse
 *    would carry, and offers no button that cannot
 *    work. The boundary is named, never papered over.
 */
(function () {
  "use strict";

  var purseEl = document.getElementById("shop-ember-purse");
  var lineEl = document.getElementById("shop-ember-line");
  var standingEl = document.getElementById("shop-ember-standing");
  var codeEl = document.getElementById("shop-ember-code");
  var chipEl = document.getElementById("shop-ember-chip");
  if (!purseEl || !lineEl) return;

  var CENTS_PER_EMBER = 10;
  var PHYSICAL_CAP_EMBERS = 50; /* $5 — the remodel's cap, the core's mirror */
  var state = {
    roadLit: false,
    session: "",
    balance: null, /* null: no purse stands on this device */
    refused: false,
    pending: null, /* a minted-but-unsettled claim, by slug+tag */
  };

  function money(cents) {
    return "$" + (cents / 100).toFixed(2).replace(/\.00$/, "");
  }
  function quote(balance, priceCents) {
    if (balance == null || balance <= 0 || !priceCents) {
      return { embers: 0, discountCents: 0 };
    }
    var embers = Math.min(balance,
      Math.floor(priceCents / 2 / CENTS_PER_EMBER), PHYSICAL_CAP_EMBERS);
    return { embers: embers, discountCents: embers * CENTS_PER_EMBER };
  }
  function session() {
    try {
      var core = window.SparkGoodsShelfCore;
      if (core && typeof core.keeperSession === "function") {
        return core.keeperSession(window) || "";
      }
      if (window.SparkAccount && typeof window.SparkAccount.session === "function") {
        return window.SparkAccount.session() || "";
      }
    } catch (e) { /* no session stands */ }
    return "";
  }
  function readPurse() {
    try {
      var Whole = window.SparkWholeRecord;
      var Core = window.SparkCompanion;
      if (Whole && Core && typeof Whole.refreshEmberMirror === "function") {
        var out = Whole.refreshEmberMirror(window.localStorage, Core);
        if (out && out.refused) { state.refused = true; return null; }
        if (out && typeof out.balance === "number") return out.balance;
      }
      var raw = window.localStorage.getItem("sof.spark.embers.v1");
      if (raw) {
        var mirror = JSON.parse(raw);
        if (mirror && typeof mirror.balance === "number") return mirror.balance;
      }
    } catch (e) { /* the purse lives in the record, nowhere else */ }
    return null;
  }
  function patternDay() {
    try {
      var engine = window.PatternCalendar;
      if (engine && typeof engine.fromCivilDate === "function") {
        var conv = engine.fromCivilDate(new Date());
        if (conv && typeof conv.dayOfPatternYear === "number") {
          return conv.dayOfPatternYear;
        }
      }
    } catch (e) { /* the claim carries day 0, the ledger's own clamp */ }
    return 0;
  }
  function mintTag() {
    var bytes = new Uint8Array(6);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    var tag = "";
    bytes.forEach(function (b) { tag += (b % 36).toString(36); });
    return tag.slice(0, 8);
  }

  function say(words) { if (standingEl) standingEl.textContent = words; }

  function renderPurse() {
    if (chipEl) {
      if (state.balance != null && state.balance > 0) {
        chipEl.hidden = false;
        chipEl.textContent = state.balance + " Embers · " +
          money(state.balance * CENTS_PER_EMBER) + " off";
      } else {
        chipEl.hidden = true;
      }
    }
    if (state.refused) {
      say("Your record's seal does not check out on this device, so no " +
        "purse is read from it here. Your Embers stand in the record " +
        "itself, untouched.");
      return;
    }
    if (state.balance == null) {
      say(state.session
        ? "Your account is signed in. Bring your Spark to your account " +
          "and your purse stands here with it."
        : "Sign in with your C.O.R. Account and your purse stands here, " +
          "with its codes, on every good below.");
      return;
    }
    if (state.balance <= 0) {
      say(state.balance < 0
        ? "Your purse stands in debt in the ledger, so no new code is " +
          "made until it stands clear. What you already hold is never " +
          "taken back."
        : "Your purse stands empty today. Embers are earned by living " +
          "the days with your Spark, and they will stand here as they come.");
      return;
    }
    say(state.roadLit
      ? "Your purse holds " + state.balance + " Embers, worth " +
        money(state.balance * CENTS_PER_EMBER) + " off. When you are " +
        "ready to buy a good below, make its code: Fourthwall makes " +
        "the code itself, and your Embers are spent as it is made."
      : "Your purse holds " + state.balance + " Embers, worth " +
        money(state.balance * CENTS_PER_EMBER) + " off, and each " +
        "good below shows what it would carry. The code road itself " +
        "opens the day the shop's Fourthwall key stands in the door; " +
        "until then nothing is spent, and no code is promised that " +
        "checkout would not honor.");
  }

  function showCode(out, link) {
    if (!codeEl) return;
    codeEl.hidden = false;
    codeEl.innerHTML = "";
    var word = document.createElement("span");
    word.className = "ember-code-word";
    word.textContent = out.code;
    var copy = document.createElement("button");
    copy.type = "button";
    copy.className = "ember-copy-btn";
    copy.textContent = "Copy the code";
    copy.addEventListener("click", function () {
      var done = function () { copy.textContent = "Copied"; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(out.code).then(done, done);
      } else { done(); }
    });
    var note = document.createElement("p");
    note.textContent = "One use, " + money(out.discountCents) + " off, on an " +
      "order of at least " + money(out.priceCents || 0) + ". Paste it in the " +
      "Discount code field at Fourthwall checkout. " + out.embers +
      " Embers stand spent in your ledger for it.";
    var go = document.createElement("a");
    go.className = "btn ember";
    go.href = link.href;
    go.target = "_blank";
    go.rel = "noopener noreferrer";
    go.textContent = "Take the code to the good at Fourthwall";
    codeEl.append(word, copy, note, go);
    codeEl.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  var REASONS = {
    "road-dark": "The code road is not lit yet — the shop's Fourthwall " +
      "key does not stand in the door. Nothing was spent.",
    "shortfall": "Your purse cannot cover that code. Nothing was spent.",
    "debt": "Your purse stands in debt, so no new code is made. " +
      "Nothing was spent.",
    "no-record": "Your account holds no Spark record yet, so no purse " +
      "stands to spend from. Bring your Spark to your account first.",
    "session": "Your sign-in has lapsed. Sign in again and the purse " +
      "stands. Nothing was spent.",
    "spark-record-damaged": "Your record's seal does not check out, so " +
      "it is refused whole. Nothing was spent.",
    "fourthwall-refused": "Fourthwall would not make that code. " +
      "Nothing was spent.",
    "fourthwall-unreachable": "Fourthwall could not be reached. " +
      "Nothing was spent.",
    "unknown-good": "That good does not stand in the Ember catalogue.",
  };

  function claim(link, line) {
    var slug = link.getAttribute("data-ember-slug");
    /* A claim that minted but could not settle keeps its
     * tag: the retry IS the same claim (the tag is its
     * identity on every book), never a second code. */
    var tag = state.pending && state.pending.slug === slug
      ? state.pending.tag : mintTag();
    var day = patternDay();
    line.textContent = "Making your code at Fourthwall…";
    function settle(out) {
      if (out && out.ok) {
        state.pending = null;
        try {
          var Whole = window.SparkWholeRecord;
          var Core = window.SparkCompanion;
          if (Whole && Core && typeof Whole.appendEmberSpend === "function") {
            Whole.appendEmberSpend(window.localStorage, Core, out.embers, {
              day: day, tag: tag,
            });
          }
        } catch (e) { /* the account's copy already carries the spend */ }
        state.balance = typeof out.balance === "number"
          ? out.balance : state.balance;
        renderPurse();
        renderLines();
        showCode(out, link);
        line.textContent = "Your code stands in the purse panel above, " +
          "ready to paste at checkout.";
        return;
      }
      if (out && out.reason === "settle-failed" && out.code) {
        state.pending = { slug: slug, tag: tag };
        showCode({
          code: out.code, discountCents: out.discountCents,
          embers: out.embers, priceCents: Number(link.getAttribute("data-ember-cents")) || 0,
        }, link);
        line.textContent = "Your code works at Fourthwall. The book is " +
          "still settling — tap again with the same code to finish it.";
        return;
      }
      line.textContent = (out && REASONS[out.reason]) ||
        "The code could not be made. Nothing was spent.";
    }
    fetch("/.netlify/functions/ember-discount", {
      method: "POST",
      headers: { "Content-Type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        action: "claim", session: state.session, slug: slug, day: day, tag: tag,
      }),
    }).then(function (res) { return res.json().catch(function () { return null; }); })
      .then(settle)
      .catch(function () {
        line.textContent = "The road could not be reached. Nothing was spent.";
      });
  }

  function renderLines() {
    document.querySelectorAll("a[data-ember-slug]").forEach(function (link) {
      var slug = link.getAttribute("data-ember-slug");
      var cents = Number(link.getAttribute("data-ember-cents")) || 0;
      var host = link.closest("p") || link.parentElement;
      if (!host) return;
      var olds = host.querySelectorAll('.shop-ember-line[data-for-slug="' + slug + '"]');
      olds.forEach(function (o) { o.remove(); });
      if (state.balance == null || state.balance <= 0 || state.refused) return;
      var q = quote(state.balance, cents);
      if (!q.embers) return;
      var line = document.createElement("span");
      line.className = "shop-ember-line";
      line.setAttribute("data-for-slug", slug);
      line.textContent = "Your Embers take " + money(q.discountCents) +
        " off this one, " + money(cents - q.discountCents) + " at Fourthwall";
      if (state.roadLit && state.session) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ember-claim-btn";
        btn.textContent = "Make my code";
        btn.setAttribute("data-ember-for", slug);
        btn.addEventListener("click", function () { claim(link, line); });
        line.appendChild(btn);
      } else if (state.roadLit && !state.session) {
        line.textContent += " — sign in to make its code";
      } else {
        line.textContent += " — the code road is not lit yet";
      }
      host.appendChild(line);
    });
  }

  /* ---- the standing, then the purse ---- */
  state.session = session();
  state.balance = readPurse();
  renderPurse();
  renderLines();
  fetch("/.netlify/functions/ember-discount", {
    headers: { accept: "application/json" },
  }).then(function (res) { return res.ok ? res.json() : null; })
    .then(function (standing) {
      if (standing && standing.ok) {
        state.roadLit = Boolean(standing.roadLit);
        renderPurse();
        renderLines();
      }
    })
    .catch(function () { /* the printed words stand */ });
})();
