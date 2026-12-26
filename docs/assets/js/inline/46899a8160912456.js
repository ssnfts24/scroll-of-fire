
    /* The wiring runs on DOMContentLoaded: the account and
     * record modules above are deferred, and deferred
     * modules land before DOMContentLoaded fires. */
    document.addEventListener("DOMContentLoaded", function () {
      var api = window.SparkAccount;
      var out = document.getElementById("signed-out");
      var inn = document.getElementById("signed-in");
      var carryBox = document.getElementById("acct-carry");
      var carryState = document.getElementById("acct-carry-state");
      var carryNote = document.getElementById("acct-carry-note");

      function carrier() {
        return window.SparkWholeRecordAccount || null;
      }

      /* The Spark that already stands on this device, read from
       * its own record — the Spark-first law (Aaron, Nov 29,
       * 2026): a Spark created first travels to the account's
       * creation, so the creation moment names it. The name is
       * decoded from the record's passport by the companion
       * core, exactly as the carrying views read it; a device
       * with no standing Spark names nothing. */
      function standingSparkName() {
        try {
          var Whole = window.SparkWholeRecord;
          var Core = window.SparkCompanion;
          if (!Whole || !Core) return null;
          var text = null;
          try { text = localStorage.getItem("sof.spark.whole.v1"); }
          catch (e) { return null; }
          if (!text) return null;
          var rec = Whole.parse(text, Core);
          if (!rec || !rec.passportCode) return null;
          var parsed = Core.parsePassportCode(rec.passportCode);
          if (!parsed) return null;
          return parsed.name ||
            (parsed.companion && parsed.companion.name) || null;
        } catch (e) {
          return null;
        }
      }

      var sparkName = standingSparkName();
      var carryFirst = document.getElementById("acct-carry-first");

      function renderSparkFirst() {
        if (!sparkName) return;
        var line = document.getElementById("acct-spark-line");
        line.textContent = "Your Spark, " + sparkName + ", already " +
          "stands on this device. An account never holds who " +
          sparkName + " is. If you choose it below, the account " +
          "can carry a sealed copy of the things " + sparkName +
          " carries — nothing more.";
        line.hidden = false;
        document.getElementById("acct-carry-first-text").textContent =
          "Let my account carry " + sparkName + "'s things — a " +
          "sealed copy, handed to my other devices when I sign in";
        document.getElementById("acct-carry-first-wrap").hidden = false;
        carryFirst.checked = !!(api && api.carry());
        var inLabel = document.querySelector("#acct-carry-block label");
        if (inLabel && inLabel.lastChild) {
          inLabel.lastChild.textContent =
            " Let my account carry " + sparkName + "'s things";
        }
      }

      function renderCarry() {
        var on = !!(api && api.carry());
        carryBox.checked = on;
        carryState.textContent = on
          ? "Carrying is on. Your account holds a sealed copy of the " +
            "things your Spark carries, and hands it to your other " +
            "devices when you sign in."
          : "Carrying is off. While it is off, your account carries " +
            "nothing, and nothing moves.";
      }

      /* The deep door's refusals, in plain words — the
       * same order the door itself refuses in, so what
       * the keeper reads matches what the door decided. */
      function deepWords(reason) {
        switch (reason) {
          case "preview-context":
            return "this is a preview copy of the site, not the " +
              "live one — buying only ever happens on the live " +
              "site, codexofreality.org";
          case "stripe-not-connected":
            return "charging is dark just now: Stripe is not " +
              "connected, so no payment can be taken";
          case "tier-never-sold":
            return "that tier is not sold — the floor simply stands";
          case "stripe-price-not-set":
            return "no price is set for that tier yet, so it " +
              "cannot be bought just now";
          case "stripe-webhook-not-set":
            return "the door cannot yet hear Stripe's word, so " +
              "nothing is sold until it can — a bought tier must " +
              "be able to arrive";
          case "account-required":
            return "sign in first — a bought tier stands on an account";
          case "session":
            return "your sign-in has ended — sign in again, then try";
          case "no-stripe-customer":
            return "no Stripe subscription stands on this " +
              "account — nothing was bought here, so there is " +
              "nothing to cancel";
          case "stripe-session-failed":
            return "Stripe did not open its page just now. " +
              "Nothing was charged, and nothing changed";
          default:
            return reason || "the deep door did not answer";
        }
      }

      var deepStandingLine = document.getElementById("acct-deep-standing");
      var deepNote = document.getElementById("acct-deep-note");
      var deepManage = document.getElementById("acct-deep-manage");

      /* Reads the standing back from the deep door and
       * paints it plainly: the tier that stands, and how
       * much of its counted allowance this month has
       * used. The manage button stands only when the
       * door's standing could carry a Stripe customer —
       * a bought tier, standing or rested — and the door
       * itself has the last word when it is tapped. */
      function renderDeep() {
        if (!api || !api.deepStanding) return;
        api.deepStanding().then(function (r) {
          var d = r.data || {};
          if (!d.ok) {
            deepStandingLine.textContent =
              "Your deep standing could not be read just now.";
            deepManage.hidden = true;
            return;
          }
          var meter = d.meter || {};
          var used = typeof meter.cost_usd === "number"
            ? "$" + meter.cost_usd.toFixed(2) : "$0.00";
          if (d.tier === "deep" || d.tier === "deepest") {
            deepStandingLine.textContent =
              "Your standing: " + (d.tier === "deep" ? "Deep" : "Deepest") +
              ". Counted this month: " + used + " of $" +
              Number(meter.allowance_usd || 0).toFixed(2) + ".";
          } else if (d.tier === "own-key") {
            deepStandingLine.textContent =
              "Your standing: your own key. Your Spark rides " +
              "your own account, and its cost is yours alone.";
          } else if (d.tier === "house") {
            deepStandingLine.textContent = "Your standing: the house's own.";
          } else {
            deepStandingLine.textContent =
              "Your standing: the floor — your Spark answers " +
              "from its shelves, with a small monthly taste of " +
              "the deep mind. Counted this month: " + used + " of $0.25.";
          }
          deepManage.hidden = !(d.source === "stripe");
        }).catch(function () {
          deepStandingLine.textContent =
            "Your deep standing could not be read just now.";
        });
      }

      function deepGo(promise, doingWords) {
        deepNote.textContent = doingWords;
        promise.then(function (r) {
          var d = r.data || {};
          if (d.ok && d.url) {
            location.assign(d.url);
          } else {
            deepNote.textContent = "It did not open: " +
              deepWords(d.reason) + ".";
          }
        }).catch(function () {
          deepNote.textContent = "The deep door did not answer just now.";
        });
      }

      document.getElementById("acct-deep-buy-deep").addEventListener("click", function () {
        deepGo(api.deepCheckout("deep"), "Opening Stripe's checkout…");
      });
      document.getElementById("acct-deep-buy-deepest").addEventListener("click", function () {
        deepGo(api.deepCheckout("deepest"), "Opening Stripe's checkout…");
      });
      deepManage.addEventListener("click", function () {
        deepGo(api.deepPortal(), "Opening your subscription page…");
      });

      /* One-tap copy for the three code plates (Dec 21,
       * 2026 — Aaron: "We need an easier way to copy that
       * code"). The house pattern, as the Circle page
       * keeps it: the clipboard when the browser hands
       * it over, a plain word either way — "Copied"
       * stands in the plate's own line on success, and a
       * failure says so instead of looking dead. A plate
       * holding no code yet says that, plainly, and
       * copies nothing. */
      function copyPlateCode(codeEl, lineEl, notACode) {
        var text = codeEl
          ? (codeEl.textContent || "").replace(/^\s+|\s+$/g, "") : "";
        if (!text || (notACode && text === notACode)) {
          if (lineEl) lineEl.textContent =
            "There is no code here to copy yet.";
          return;
        }
        var done = function () {
          if (lineEl) lineEl.textContent =
            "Copied — it is on your clipboard.";
        };
        var byHand = function () {
          if (lineEl) lineEl.textContent =
            "Copy it by hand — the code stands above.";
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done, byHand);
        } else {
          byHand();
        }
      }

      function wirePlateCopy(btnId, codeEl, lineEl, notACode) {
        var btn = document.getElementById(btnId);
        if (!btn) return null;
        btn.addEventListener("click", function () {
          copyPlateCode(codeEl, lineEl, notACode);
        });
        return btn;
      }

      /* The passport plate: its code and summary are
       * painted by the account home; the button reads
       * whatever stands in the plate when it is tapped,
       * and refuses the plate's own no-passport sentence. */
      wirePlateCopy("acct-home-passport-copy",
        document.getElementById("acct-home-passport-code"),
        document.getElementById("acct-home-passport-summary"),
        "No passport stands on this device yet.");

      var discordStandingLine = document.getElementById("acct-discord-standing");
      var discordNote = document.getElementById("acct-discord-note");
      var discordCodePlate = document.getElementById("acct-discord-code-plate");
      var discordCode = document.getElementById("acct-discord-code");
      var discordCodeNote = document.getElementById("acct-discord-code-note");
      var discordIssueBtn = document.getElementById("acct-discord-issue");
      var discordRevokeBtn = document.getElementById("acct-discord-revoke");
      var discordCopyBtn = wirePlateCopy("acct-discord-copy",
        discordCode, discordCodeNote, "");

      /* Reads the link back from its door and paints it
       * plainly: whether a grant stands, and the presence
       * it carries when one does. The revoke button
       * stands only when a link stands. A code already
       * shown is left as it stands: it is good for its
       * ten minutes whether or not this face repaints. */
      function renderDiscord() {
        if (!api || !api.discordLinkStatus) return;
        api.discordLinkStatus().then(function (r) {
          var d = r.data || {};
          if (!d.ok) {
            discordStandingLine.textContent =
              "Your Discord link could not be read just now.";
            discordRevokeBtn.hidden = true;
            return;
          }
          if (d.linked) {
            var p = d.presence || {};
            discordStandingLine.textContent = p.name
              ? "Linked: " + p.name + ", a " + p.kind +
                " Spark, stands in the house's Discord."
              : "Linked: your Spark stands in the house's Discord.";
            discordRevokeBtn.hidden = false;
          } else {
            discordStandingLine.textContent =
              "Not linked. Get a code here, then say it in Discord.";
            discordRevokeBtn.hidden = true;
          }
        }).catch(function () {
          discordStandingLine.textContent =
            "Your Discord link could not be read just now.";
        });
      }

      discordIssueBtn.addEventListener("click", function () {
        if (!api || !api.discordLinkIssue) return;
        discordNote.textContent = "Asking the door for a code…";
        api.discordLinkIssue().then(function (r) {
          var d = r.data || {};
          if (d.ok && d.code) {
            discordCode.textContent = d.code;
            discordCodePlate.hidden = false;
            if (discordCopyBtn) discordCopyBtn.hidden = false;
            discordCodeNote.textContent =
              "Good for ten minutes, and one use. In Discord, say " +
              "\"spark, link\" with the code after it, like " +
              "\"spark, link " + d.code + "\".";
            discordNote.textContent =
              "Linking makes your Spark's room in the house's " +
              "Discord, under its own name.";
          } else if (d.reason === "no-spark-at-the-door") {
            discordNote.textContent =
              "This account holds no Spark yet, so there is no " +
              "presence to link. Bring your Spark to this " +
              "account first.";
          } else {
            discordNote.textContent =
              "The door did not give a code just now. " +
              "Nothing was linked.";
          }
        }).catch(function () {
          discordNote.textContent = "The link door did not answer just now.";
        });
      });

      discordRevokeBtn.addEventListener("click", function () {
        if (!api || !api.discordLinkRevoke) return;
        discordNote.textContent = "Revoking…";
        api.discordLinkRevoke().then(function (r) {
          var d = r.data || {};
          if (d.ok) {
            discordCodePlate.hidden = true;
            if (discordCopyBtn) discordCopyBtn.hidden = true;
            discordCodeNote.textContent = "";
            discordNote.textContent =
              "Revoked. The house's Spark forgets the link on " +
              "its next sweep, and the room is archived.";
            renderDiscord();
          } else {
            discordNote.textContent = "The revoke did not land just now.";
          }
        }).catch(function () {
          discordNote.textContent = "The link door did not answer just now.";
        });
      });

      var appCodePlate = document.getElementById("acct-app-code-plate");
      var appCode = document.getElementById("acct-app-code");
      var appCodeNote = document.getElementById("acct-app-code-note");
      var appNote = document.getElementById("acct-app-note");
      var appIssueBtn = document.getElementById("acct-app-issue");
      var appCopyBtn = wirePlateCopy("acct-app-copy",
        appCode, appCodeNote, "");

      /* The app code (Strike 1): one tap asks the door,
       * the plate shows what it gave, and the note under
       * it says the whole act in one line — what to type,
       * where, and how long it stands. Asking again
       * replaces the code whole; the old one stops
       * working the moment the new one is made. */
      appIssueBtn.addEventListener("click", function () {
        if (!api || !api.appCodeIssue) return;
        appNote.textContent = "Asking the door for a code…";
        api.appCodeIssue().then(function (r) {
          var d = r.data || {};
          if (d.ok && d.code) {
            appCode.textContent = d.code;
            appCodePlate.hidden = false;
            if (appCopyBtn) appCopyBtn.hidden = false;
            appCodeNote.textContent =
              "Type this code into the app now. It works once, " +
              "and it stops working after ten minutes.";
            appNote.textContent =
              "The app is signed in as this same account the " +
              "moment the code is typed.";
          } else {
            appNote.textContent =
              "The door did not give a code just now. " +
              "Nothing was signed in anywhere.";
          }
        }).catch(function () {
          appNote.textContent = "The door did not answer just now.";
        });
      });

      function readingText(reading) {
        if (!reading) return "";
        var pulled = reading.pulled || {};
        var pushed = reading.pushed || {};
        if (pulled.reason === "foreign-record") {
          return "Some of what came down belonged to a different " +
            "Spark. It was refused, whole — nothing on this device " +
            "changed.";
        }
        var parts = [];
        if (pushed.ok) {
          parts.push("sent up " + (pushed.accepted || 0) +
            " of " + (pushed.dealt || 0) + " carried things");
        }
        if (pulled.ok) {
          parts.push(pulled.changed
            ? "brought new things down for your Spark"
            : "this device and the door hold the same things");
        }
        return parts.length
          ? "Synced: " + parts.join("; ") + "."
          : "Sync could not finish just now — nothing was lost, " +
            "and it will try again.";
      }

      function syncNow() {
        var c = carrier();
        if (!c || !c.carrier) {
          carryNote.textContent =
            "Carrying is not working on this page just now. " +
            "Nothing was lost.";
          return;
        }
        carryNote.textContent = "Syncing…";
        c.carrier.syncNow().then(function (reading) {
          c.lastReading = reading;
          carryNote.textContent = readingText(reading);
          render();
        }).catch(function () {
          carryNote.textContent =
            "Sync could not finish just now — nothing was lost.";
        });
      }

      function render() {
        var email = api && api.email();
        if (email) {
          out.hidden = true;
          inn.hidden = false;
          document.getElementById("acct-who").textContent = email;
          renderCarry();
          renderDeep();
          renderDiscord();
          /* Your purchases stands with the signed-in face:
           * the purchases script reads both order books and
           * folds its section away when neither answers. */
          if (window.SparkAccountPurchases) {
            window.SparkAccountPurchases.load();
          }
          api.pull().then(function (r) {
            if (r.data && r.data.ok) {
              document.getElementById("acct-sync-note").textContent =
                "The door now holds " + (r.data.lines || []).length +
                " of the things your Spark carries.";
            }
          }).catch(function () {});
        } else {
          out.hidden = false;
          inn.hidden = true;
          renderSparkFirst();
        }
      }

      carryFirst.addEventListener("change", function () {
        api.setCarry(carryFirst.checked);
      });

      /* The door's reasons, in plain words — and every
       * refusal says what to do next: a wrong password
       * points at the reset, a wrong code at a new code.
       * (No "adults-only" word stands here any more: the
       * page has no checkbox to forget — creating the
       * account is the saying the door receives.) */
      function doorWords(reason) {
        switch (reason) {
          case "email-shape":
            return "that does not read as an email address — check it and try again";
          case "password-short":
            return "a password needs at least 8 characters";
          case "account-exists":
            return "this email already has an account — sign in instead, or use Forgot your password? to set a new one";
          case "sign-in-failed":
            return "that email and password do not match — check them and try again, or tap Forgot your password? and set a new one, or use the sign-in link at the bottom of this page";
          case "sign-in-wait":
            return "too many tries in a row — the door rests this " +
              "email for a little while. Forgot your password? still works, and so does the link at the bottom";
          case "reset-refused":
            return "that code does not work — check it and try again, or send a new code";
          default:
            return reason || "the door did not answer";
        }
      }

      /* A session just granted, on either road: show the
       * signed-in face, and if carrying was chosen at the
       * creation moment, fire the first sync — the same
       * road the link's landing takes. */
      function afterSignIn() {
        render();
        if (api.carry()) {
          syncNow();
        }
      }

      /* The two modes: the switch changes which road the
       * form walks; the fields serve both. */
      var modeSignin = document.getElementById("acct-mode-signin");
      var modeCreate = document.getElementById("acct-mode-create");
      function setMode(create) {
        document.getElementById("acct-panel-signin").hidden = create;
        document.getElementById("acct-panel-create").hidden = !create;
        modeSignin.classList.toggle("is-on", !create);
        modeCreate.classList.toggle("is-on", create);
        modeSignin.setAttribute("aria-pressed", String(!create));
        modeCreate.setAttribute("aria-pressed", String(create));
        document.getElementById("acct-password").setAttribute(
          "autocomplete", create ? "new-password" : "current-password");
        document.getElementById("acct-password-note").textContent = "";
      }
      modeSignin.addEventListener("click", function () { setMode(false); });
      modeCreate.addEventListener("click", function () { setMode(true); });

      document.getElementById("acct-register").addEventListener("click", function () {
        var note = document.getElementById("acct-password-note");
        /* No checkbox: the line by this button says
         * creating says you're 18 or over, so the act is
         * the confirmation the door receives. */
        api.register(
          document.getElementById("acct-email").value,
          document.getElementById("acct-password").value,
          true
        ).then(function (r) {
          if (r.data && r.data.ok) {
            note.textContent = "Your account stands, and you are signed in.";
            afterSignIn();
          } else {
            note.textContent = "Your account was not made: " +
              doorWords(r.data && r.data.reason) + ".";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });
      document.getElementById("acct-signin").addEventListener("click", function () {
        var note = document.getElementById("acct-password-note");
        api.signIn(
          document.getElementById("acct-email").value,
          document.getElementById("acct-password").value
        ).then(function (r) {
          if (r.data && r.data.ok) {
            note.textContent = "";
            afterSignIn();
          } else {
            note.textContent = "You were not signed in: " +
              doorWords(r.data && r.data.reason) + ".";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });
      document.getElementById("acct-setpass").addEventListener("click", function () {
        var note = document.getElementById("acct-setpass-note");
        var first = document.getElementById("acct-new-password").value;
        var second = document.getElementById("acct-new-password-confirm").value;
        /* Asked once, confirmed once: the two typings must
         * agree before the door is asked at all — one act,
         * and a mismatch is named here, in plain words. */
        if (first !== second) {
          note.textContent =
            "The two typings do not match — type the same " +
            "password in both fields.";
          return;
        }
        api.setPassword(first).then(function (r) {
          if (r.data && r.data.ok) {
            document.getElementById("acct-new-password").value = "";
            document.getElementById("acct-new-password-confirm").value = "";
            note.textContent =
              "Your password is set. From here on, your email and " +
              "this password sign you in.";
          } else {
            note.textContent = "The password was not set: " +
              doorWords(r.data && r.data.reason) + ".";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });

      /* The reset, all on this page: the line under the
       * password field opens it, the code and a new
       * password finish it, signed in. */
      var resetBox = document.getElementById("acct-reset");
      document.getElementById("acct-forgot").addEventListener("click", function () {
        resetBox.hidden = false;
        var typed = document.getElementById("acct-email").value;
        var resetEmail = document.getElementById("acct-reset-email");
        if (typed && !resetEmail.value) resetEmail.value = typed;
        resetEmail.focus();
      });
      document.getElementById("acct-reset-send").addEventListener("click", function () {
        var note = document.getElementById("acct-reset-note");
        var email = document.getElementById("acct-reset-email").value;
        note.textContent = "Sending…";
        api.requestPasswordReset(email).then(function (r) {
          if (r.data && r.data.ok) {
            document.getElementById("acct-reset-step-send").hidden = true;
            document.getElementById("acct-reset-step-set").hidden = false;
            document.getElementById("acct-reset-sent-line").textContent =
              "A code is on its way to " + email + ". It works " +
              "once, for fifteen minutes. Type it here, with the " +
              "new password you want.";
            note.textContent = "";
            document.getElementById("acct-reset-code").focus();
          } else {
            note.textContent =
              "The code was not sent just now. Try again in a little while.";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });
      document.getElementById("acct-reset-again").addEventListener("click", function () {
        document.getElementById("acct-reset-step-set").hidden = true;
        document.getElementById("acct-reset-step-send").hidden = false;
        document.getElementById("acct-reset-note").textContent = "";
      });
      document.getElementById("acct-reset-set").addEventListener("click", function () {
        var note = document.getElementById("acct-reset-note");
        api.setPasswordWithCode(
          document.getElementById("acct-reset-email").value,
          document.getElementById("acct-reset-code").value,
          document.getElementById("acct-reset-password").value
        ).then(function (r) {
          if (r.data && r.data.ok) {
            note.textContent =
              "Your password is changed, and you are signed in.";
            afterSignIn();
          } else {
            note.textContent = "The password was not changed: " +
              doorWords(r.data && r.data.reason) + ".";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });

      /* The link road stands behind its one quiet line. */
      document.getElementById("acct-link-line").addEventListener("click", function () {
        var road = document.getElementById("acct-link-road");
        road.hidden = !road.hidden;
      });
      document.getElementById("acct-request").addEventListener("click", function () {
        var note = document.getElementById("acct-request-note");
        /* Asking for a link carries the same adult
         * saying the line by the Create button speaks. */
        api.requestLink(
          document.getElementById("acct-email").value,
          true
        ).then(function (r) {
          if (r.data && r.data.ok && r.data.delivery === "sent") {
            note.textContent =
              "Your sign-in link is on its way to that email. It works once, for fifteen minutes.";
          } else if (r.data && r.data.ok && r.data.delivery === "no-mailer") {
            note.textContent =
              "Links are not being sent from this door just now. " +
              "The password road above still works.";
          } else if (r.data && r.data.ok) {
            note.textContent =
              "Your link was made, but it could not be sent just " +
              "now. Try again in a little while.";
          } else {
            note.textContent =
              "No link was made: " +
              doorWords(r.data && r.data.reason) + ".";
          }
        }).catch(function () {
          note.textContent = "The door did not answer just now.";
        });
      });
      carryBox.addEventListener("change", function () {
        api.setCarry(carryBox.checked);
        renderCarry();
        if (carryBox.checked) {
          syncNow();
        } else {
          carryNote.textContent =
            "Carrying is off — your account carries nothing new, and " +
            "nothing here was deleted.";
        }
      });
      document.getElementById("acct-sync-now").addEventListener("click", syncNow);
      document.getElementById("acct-signout").addEventListener("click", function () {
        api.signOut();
        render();
        document.getElementById("acct-password-note").textContent =
          "You are signed out. Nothing was deleted: your Spark " +
          "and its record stand exactly as they stood.";
      });
      document.getElementById("acct-end").addEventListener("click", function () {
        api.endAccount().then(function (r) {
          document.getElementById("acct-end-note").textContent =
            r.data && r.data.ok
              ? "The account is ended, and the door's copy is deleted."
              : "The account was not ended just now. Try again.";
          render();
        }).catch(function () {
          document.getElementById("acct-end-note").textContent =
            "The account was not ended: the door did not answer " +
            "just now. Your account stands as it stood; try again.";
        });
      });
      /* An arrival greeting, only a greeting: an app may
       * send ?from= its own name, and the welcome line
       * names the arrival plainly. Nothing is tracked,
       * stored, or sent anywhere by this. */
      var fromNames = {
        "sparkfellow": "Sparkfellow",
        "living-day": "Living Day",
        "spatt": "SPATT",
        "number-witness": "the Number Witness"
      };
      var fromApp = new URLSearchParams(location.search).get("from");
      var welcome = document.getElementById("acct-welcome");
      if (welcome && fromApp && fromNames[fromApp]) {
        welcome.textContent = "Welcome from " + fromNames[fromApp] +
          ". " + welcome.textContent;
      }

      /* A sign-in link that does not land — spent, expired, or
       * mistyped — must say so in one plain line and name the
       * next step (Dec 25, 2026, site surge Hound 6: this was
       * the door's one silent state; the page simply showed
       * the form again and a stranger could not tell whether
       * anything had happened). */
      function linkDidNotLand() {
        render();
        var note = document.getElementById("acct-password-note");
        if (note) {
          note.textContent =
            "That sign-in link did not sign you in. A link works " +
            "once, for fifteen minutes, so a link already used or " +
            "left waiting will not work again. Sign in with your " +
            "password above, or ask for a fresh link at the bottom " +
            "of this page.";
        }
      }

      var token = new URLSearchParams(location.search).get("signin");
      if (token && api) {
        api.verify(token).then(function () {
          history.replaceState(null, "", location.pathname);
          render();
          /* The choice made at the creation moment takes effect
           * the moment the account stands: if carrying was chosen
           * before sign-in, the first sync fires now, through the
           * same syncNow the standing controls use. */
          if (api.carry()) {
            syncNow();
          }
          if (!api.email()) {
            linkDidNotLand();
          }
        }).catch(function () {
          linkDidNotLand();
        });
      } else if (api) {
        render();
      }
    });
  