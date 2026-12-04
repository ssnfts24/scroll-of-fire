/**
 * The account holds the Spark — the site side (Dec 1,
 * 2026, Aaron's ruling after the record-362 phone proof
 * failed: "The account needs to be updated with the
 * spark you already have. Or update when you get a new
 * spark with your passport. Or update automatically
 * when items are bought etc.")
 *
 * The signed-in account now stores the keeper's Whole
 * Record server-side (the accounts function's
 * spark-save / spark-get actions, the seat keyed by the
 * verified session's account id alone), and this dealer
 * keeps the account's copy and this device's copy one:
 *
 *  - SIGN-IN SYNC (automatic where this module loads,
 *    and kicked whenever a session is newly held): the
 *    stored record is read. An empty device is seated
 *    from it — identity raised from its own passport by
 *    the passport door's own function, everything
 *    carried applied through the record's receiving
 *    road — so the Spark is simply THERE after login.
 *    Both standing and the same Spark: they union,
 *    additions-only, and the union is saved back up.
 *    The account holding nothing takes the Spark that
 *    already stands here.
 *  - SAVE (saveCurrent): this device's current Whole
 *    Record, refreshed and sealed by the record module,
 *    is stored to the account. A Spark that moves in by
 *    passport is on this device, so the next sync saves
 *    it with no passport-door edit; the shelf's "Put on
 *    my Spark" and the stall's return road call
 *    saveCurrent directly, and the stall's webhook
 *    merges a purchase into the stored record at
 *    purchase time besides.
 *
 * THE FENCES: a stored record whose seal does not
 * check out is refused whole — nothing written, nothing
 * partially applied, this device untouched. A DIFFERENT
 * Spark here than the account holds: nothing merges,
 * nothing is overwritten; switching Sparks stays the
 * passport door's deliberate act. Sign-out drops the
 * session only (SparkAccount's own act) — this module
 * stores nothing at sign-out and has no delete road at
 * all. Fail-soft throughout: no answer from the door
 * changes nothing here; the next sign-in tries again.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkAccountRecord = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-account-record/1.0.0";
    const RELOAD_FLAG = "sof.account.record.restored-reload";

    const state = { status: "idle", appliedStored: false };

    function storage() {
      try { return root.localStorage || null; } catch (e) { return null; }
    }
    function account() { return root.SparkAccount || null; }
    function core() { return root.SparkCompanion || null; }
    function whole() { return root.SparkWholeRecord || null; }

    function sessionToken() {
      const api = account();
      if (!api || typeof api.session !== "function") return null;
      try { return api.session(); } catch (e) { return null; }
    }

    function callDoor(body) {
      const api = account();
      const door = (api && api.DOOR) || "/.netlify/functions/accounts";
      if (typeof root.fetch !== "function") return Promise.resolve(null);
      return root.fetch(door, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).then(function (res) {
        return res && typeof res.json === "function" ? res.json() : null;
      }).catch(function () { return null; });
    }

    function civilToday() {
      const d = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    /* The Spark record standing on this device, read the
     * way the passport door reads it: the Core's own key,
     * a seed that speaks. Null when no Spark lives here. */
    function readLocalSpark() {
      const Core = core();
      const store = storage();
      if (!Core || !store) return null;
      try {
        const raw = store.getItem(Core.STORAGE_KEY);
        if (!raw) return null;
        const record = JSON.parse(raw);
        return record && Core.parseSeed(record.seed) ? record : null;
      } catch (e) { return null; }
    }

    /* This device's current Whole Record text, refreshed
     * and sealed by the record module. Null when no
     * Spark lives here. */
    function currentLocalText() {
      const Whole = whole();
      const Core = core();
      const store = storage();
      if (!Whole || !Core || !store) return null;
      const rec = Whole.refreshStored(store, Core);
      if (!rec) return null;
      return Whole.readStored(store);
    }

    /* Store this device's Whole Record to the account. */
    function saveCurrent() {
      const session = sessionToken();
      if (!session) return Promise.resolve({ ok: false, reason: "signed-out" });
      const text = currentLocalText();
      if (!text) return Promise.resolve({ ok: false, reason: "no-local-spark" });
      return callDoor({ action: "spark-save", session, record: text })
        .then(function (out) {
          return out && out.ok
            ? { ok: true }
            : { ok: false, reason: (out && out.reason) || "door-no-answer" };
        });
    }

    /* The sign-in sync described in the header. Safe to
     * call any number of times. */
    function syncNow() {
      const session = sessionToken();
      const Whole = whole();
      const Core = core();
      const store = storage();
      if (!session) {
        state.status = "signed-out";
        return Promise.resolve({ ok: false, reason: "signed-out" });
      }
      if (!Whole || !Core || !store) {
        state.status = "no-record-modules";
        return Promise.resolve({ ok: false, reason: "no-record-modules" });
      }
      return callDoor({ action: "spark-get", session }).then(function (out) {
        if (!out || !out.ok) {
          state.status = "no-answer";
          return { ok: false, reason: "door-no-answer" };
        }
        const storedText = typeof out.record === "string" && out.record
          ? out.record : null;
        const localSpark = readLocalSpark();

        if (!storedText) {
          /* The account holds nothing yet: if a Spark
           * lives here, the account takes it. */
          if (!localSpark) {
            state.status = "empty";
            return { ok: true, empty: true };
          }
          return saveCurrent().then(function (saved) {
            state.status = saved.ok ? "saved" : "save-refused";
            return saved.ok ? { ok: true, saved: true } : saved;
          });
        }

        /* The seal is verified BEFORE anything is
         * applied: a damaged copy is refused whole. */
        const preview = Whole.previewIncoming(store, Core, storedText);
        if (!preview || !preview.readable) {
          state.status = preview && preview.sealState === "damaged"
            ? "damaged-refused" : "unreadable";
          return { ok: false, reason: state.status };
        }
        const incoming = preview.incoming;

        if (!localSpark) {
          /* An empty device: the stored record seats
           * the Spark, then everything carried is
           * applied through the receiving road. */
          const parsed = Core.parsePassportCode(incoming.passportCode);
          const record = parsed && Core.recordFromPassport(parsed, civilToday());
          if (!record) {
            state.status = "unreadable";
            return { ok: false, reason: "unreadable" };
          }
          try { store.setItem(Core.STORAGE_KEY, JSON.stringify(record)); }
          catch (e) {
            state.status = "unreadable";
            return { ok: false, reason: "unreadable" };
          }
          Whole.applyIncoming(store, Core, incoming);
          state.appliedStored = true;
          state.status = "restored";
          /* The Hearth's welcome (Dec 3, 2026 — census
           * A8/N3): a Spark seated from the account is
           * greeted at the fire. Leave the Hearth its mark
           * in the session store and speak the live word —
           * courtesies, guarded, never a gate on the seat. */
          try {
            const companion = Core.generate(record.seed);
            const name = Core.displayName
              ? Core.displayName(record, companion)
              : (companion && companion.name) || null;
            const session = root.sessionStorage;
            if (session) {
              session.setItem("sof.hearth.arrival.v1", JSON.stringify({
                seed: record.seed, name, via: "account",
              }));
            }
            if (typeof root.dispatchEvent === "function" && root.CustomEvent) {
              root.dispatchEvent(new root.CustomEvent("sof:spark-seated", {
                detail: { seed: record.seed, name, via: "account" },
              }));
            }
          } catch (e) { /* the seat stands either way */ }
          return { ok: true, restored: true };
        }

        /* Both stand. A different Spark here than the
         * account holds: nothing merges or overwrites. */
        const localPassport = Core.passportCodeFor(localSpark);
        if (localPassport !== incoming.passportCode) {
          state.status = "different-spark";
          return { ok: false, reason: "different-spark" };
        }

        /* The same Spark: union both ways, additions-
         * only, and the union is saved back up. */
        Whole.applyIncoming(store, Core, incoming);
        state.appliedStored = true;
        return saveCurrent().then(function (saved) {
          state.status = saved.ok ? "merged" : "merged-local-only";
          return { ok: true, merged: true, saved: saved.ok };
        });
      }).catch(function () {
        state.status = "no-answer";
        return { ok: false, reason: "door-no-answer" };
      });
    }

    /* Plain words for the keeper, where a page offers
     * the note element. */
    const NOTE_WORDS = {
      "restored": "Your Spark was brought back from your account — " +
        "it is here now, whole, with everything it carries.",
      "saved": "Your account now holds your Spark — sign in " +
        "anywhere, and it is there.",
      "merged": "Your account holds your Spark, whole and up to date.",
      "different-spark": "A different Spark lives on this device " +
        "than the one your account holds. Nothing was changed — " +
        "the passport door is the way to switch Sparks.",
      "damaged-refused": "The copy of your Spark's record in your " +
        "account is damaged, so it was refused whole and nothing " +
        "was changed. The Spark on this device is untouched.",
    };

    function paintNote() {
      try {
        const doc = root.document;
        if (!doc || typeof doc.getElementById !== "function") return;
        const el = doc.getElementById("spark-account-record-note");
        if (el && NOTE_WORDS[state.status]) {
          el.textContent = NOTE_WORDS[state.status];
        }
      } catch (e) { /* a note is a courtesy, never a gate */ }
    }

    /* After a restore on the Companions page, the page's
     * own drawings predate the Spark's arrival; one
     * reload shows it (the passport door's own road
     * after a move-in), guarded to once per restore. */
    function maybeReloadAfterRestore() {
      try {
        const doc = root.document;
        if (!doc || typeof doc.getElementById !== "function") return;
        if (!doc.getElementById("spark-companion")) return;
        const session = root.sessionStorage;
        if (!session) return;
        if (session.getItem(RELOAD_FLAG) === "1") {
          session.removeItem(RELOAD_FLAG);
          return;
        }
        session.setItem(RELOAD_FLAG, "1");
        if (root.location && typeof root.location.reload === "function") {
          root.location.reload();
        }
      } catch (e) { /* the Spark is restored either way */ }
    }

    let ready = Promise.resolve({ ok: false, reason: "not-started" });
    function start() {
      ready = syncNow().then(function (result) {
        paintNote();
        if (result && result.restored) maybeReloadAfterRestore();
        return result;
      });
      return ready;
    }

    /* The browser bootstrap. In Node (the proofs)
     * nothing auto-runs. */
    if (root.document && typeof root.document.getElementById === "function"
        && typeof root.fetch === "function") {
      if (root.document.readyState === "loading"
          && typeof root.document.addEventListener === "function") {
        root.document.addEventListener("DOMContentLoaded", start);
      } else {
        start();
      }
    }

    return {
      VERSION,
      syncNow,
      saveCurrent,
      start,
      get ready() { return ready; },
      state() { return { status: state.status, appliedStored: state.appliedStored }; },
    };
  }
);
