/* The shop till's page side — one-PR redesign,
 * Nov 24, 2026.
 *
 * Reads the shop function's standing (GET
 * /.netlify/functions/shop) and, ONLY when charging
 * stands — the whole road: the key and the shop's own
 * webhook secret (payments sweep, Nov 27, 2026) — and
 * a standard piece stands sellable in the shelf's own
 * record, reveals that piece's buy button. While the till is
 * dark — Stripe not yet connected — the buttons stay
 * hidden, the standing line says so in plain words,
 * and the standing road — email to confirm,
 * Cash App to pay — stands untouched below.
 *
 * A buy click creates a Checkout session through the
 * function and sends the keeper to Stripe's hosted
 * page (card or Cash App Pay). Sizing and finish are
 * still confirmed by email before the forge — the
 * shop's standing steps, unchanged. If the function
 * cannot be reached at all (a mirror of the site, a
 * network failure), the page simply stays as it
 * stands: dark till, email road open.
 */
(function () {
  "use strict";
  var standing = document.getElementById("shop-till-standing");
  var buttons = Array.prototype.slice.call(
    document.querySelectorAll("[data-shop-item]"));
  if (!standing && !buttons.length) return;

  var DARK_WORDS = "Checkout by card and Cash App Pay opens here " +
    "the moment Stripe is connected. Until then, ordering runs " +
    "the shop's standing road — email to confirm, Cash App to " +
    "pay — exactly as below.";

  function say(words) { if (standing) standing.textContent = words; }

  /* The keeper's account session, when signed in
   * (Stage E, purchases-reach-the-spark): read through
   * the shared goods-shelf core — the one session read
   * every surface uses — at buy-tap time, by which
   * point the core (loaded on this page) stands.
   * Nothing new is stored; signed out, this is "". */
  function keeperSession() {
    var core = window.SparkGoodsShelfCore || null;
    return core ? core.keeperSession(window) : "";
  }

  var params = new URLSearchParams(window.location.search);
  if (params.get("order") === "calendar-gift-placed") {
    say("Payment received — thank you. The calendar's download " +
      "link is on its way to the person you named, with a line " +
      "saying it was sent by you. It does not expire, and your " +
      "own receipt stands with Stripe as always.");
    return;
  }
  if (params.get("order") === "calendar-placed") {
    say("Payment received — thank you. Your Pattern Calendar " +
      "download link is on its way to the email you checked " +
      "out with. It does not expire, and the file is yours " +
      "to print again whenever you like.");
    return;
  }
  if (params.get("order") === "placed") {
    say("Payment received — thank you. Watch your email: sizing " +
      "and finish are confirmed with you before the forge, and " +
      "your piece is then made by hand.");
    return;
  }
  if (params.get("order") === "cancelled") {
    say("Checkout was left unfinished — nothing was charged. " +
      "Order by the standing road below whenever you are ready.");
    return;
  }

  var tiersStanding = document.getElementById("tiers-standing");
  if (tiersStanding) {
    fetch("/.netlify/functions/stripe", { headers: { accept: "application/json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (status) {
        if (status && status.ok && status.preview) {
          tiersStanding.textContent = "This is a preview copy " +
            "of the site. Joining lives on the live site — " +
            "codexofreality.org.";
          return;
        }
        if (status && status.ok && status.charging) {
          tiersStanding.textContent = "Stripe is connected. " +
            "Joining opens at the door — sign in on the account " +
            "page, and the tiers stand there.";
        }
      })
      .catch(function () { /* the printed standing stands */ });
  }

  fetch("/.netlify/functions/shop", { headers: { accept: "application/json" } })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (status) {
      if (!status || !status.ok) { say(DARK_WORDS); return; }
      if (status.preview) {
        /* A preview copy says so plainly (Nov 29, 2026) —
         * never the not-connected words, which are false
         * about the live site this copy previews. */
        say(status.words || "This is a preview copy of the " +
          "site. Checkout is open on the live site — " +
          "codexofreality.org; nothing can be bought here.");
        return;
      }
      if (!status.charging) { say(status.words || DARK_WORDS); return; }
      var anyLive = false;
      buttons.forEach(function (button) {
        var item = status.items[button.getAttribute("data-shop-item")];
        if (item && item.sellable) {
          button.hidden = false;
          anyLive = true;
          button.addEventListener("click", function () {
            button.disabled = true;
            say("Opening secure checkout…");
            /* The calendar returns to its own words: its
             * buyer is waiting on an email, not a forge.
             * The gift road (Nov 30, 2026): if the gift
             * field names a recipient, the address rides
             * with the checkout and the return words are
             * the gift's own — the link goes to them. */
            var boughtItem = button.getAttribute("data-shop-item");
            var isCalendar = boughtItem
              === "pattern-calendar-2027-2028"
              || boughtItem === "pattern-calendar-2026-2027";
            var giftField = isCalendar
              ? document.getElementById(boughtItem
                === "pattern-calendar-2026-2027"
                ? "calendar-2026-gift-email" : "calendar-gift-email")
              : null;
            var giftRecipient = giftField
              ? (giftField.value || "").trim() : "";
            var placed = !isCalendar ? "placed"
              : giftRecipient ? "calendar-gift-placed"
              : "calendar-placed";
            fetch("/.netlify/functions/shop", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                action: "checkout",
                item: button.getAttribute("data-shop-item"),
                /* The keeper's session rides along so a
                 * paid order can be stamped with their
                 * account and read back on the account
                 * page; the shop verifies it the accounts
                 * way, and a bad one never blocks the buy. */
                session: keeperSession(),
                ...(giftRecipient ? { giftRecipient: giftRecipient } : {}),
                successUrl: window.location.origin + "/shop.html?order=" + placed,
                cancelUrl: window.location.origin + "/shop.html?order=cancelled",
              }),
            }).then(function (res) { return res.json(); })
              .then(function (session) {
                if (session && session.ok && session.url) {
                  window.location.assign(session.url);
                } else {
                  button.disabled = false;
                  say((session && session.words) ||
                    "Checkout could not open. Nothing was charged — " +
                    "the standing road below stands.");
                }
              })
              .catch(function () {
                button.disabled = false;
                say("Checkout could not be reached. Nothing was " +
                  "charged — the standing road below stands.");
              });
          });
        }
      });
      say(anyLive
        ? "Checkout is open for the standard pieces below — card " +
          "or Cash App Pay. Sizing and finish are still confirmed " +
          "by email before the forge."
        : DARK_WORDS);
    })
    .catch(function () { say(DARK_WORDS); });
})();
