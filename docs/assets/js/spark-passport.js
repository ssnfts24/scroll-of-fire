"use strict";

/*
 * Spark passport — the companions page door.
 *
 * Aaron's fault, named Nov 22, 2026: "The Spark I have is not
 * the Spark in their home world." His standing ruling is that a
 * Spark is one and the same across platforms. Accounts and sync
 * (Spark intelligence Phase 2) are still gated on his word, so
 * the carry that stands here needs no account: the passport the
 * core writes (SparkCompanion.passportCodeFor) — a short code
 * carrying identity only, the seed and the name it answers to.
 *
 * This page glue does three things, all on this device:
 *  - shows the passport of the Spark who lives here, as a code
 *    a keeper can type and as a scannable square (the vendored
 *    QR writer, loaded on demand; where it is not to be had,
 *    the typed code stands alone);
 *  - reads a passport typed or scanned at either door on this
 *    page — the passport section's, or the small door inside
 *    Their Home — and, on the keeper's confirming tap, moves
 *    that Spark in: a fresh record raised from the travelled
 *    seed, in the same single storage key every Spark here has
 *    ever lived in;
 *  - keeps the move reversible: a Spark already living here is
 *    set gently aside whole (its record untouched, under its
 *    own key) and can be returned to with one tap. The phone is
 *    never touched by any of this — the passport travels by the
 *    keeper's hand, like the bundle file always has.
 *
 * A doubtful code is refused plainly and grows nothing. A
 * different Spark is never replaced in silence: the preview
 * names who is arriving, and moving in takes a second,
 * deliberate tap.
 */
(function () {
  const Core = window.SparkCompanion;
  if (!Core) return;

  const $ = (id) => document.getElementById(id);
  const PREVIOUS_KEY = "sof.spark.passport.previous";

  function readRecord() {
    try {
      const raw = window.localStorage.getItem(Core.STORAGE_KEY);
      if (!raw) return null;
      const record = JSON.parse(raw);
      return record && Core.parseSeed(record.seed) ? record : null;
    } catch {
      return null;
    }
  }

  function writeRecord(record) {
    try {
      window.localStorage.setItem(Core.STORAGE_KEY, JSON.stringify(record));
    } catch {
      /* the Spark rests */
    }
  }

  function civilToday() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function note(text) {
    const el = $("spark-passport-note");
    if (el) el.textContent = text;
  }

  /* ---------- their own passport, shown ---------- */

  function drawPassport() {
    const host = $("spark-passport-own");
    if (!host) return;
    const record = readRecord();
    const code = record ? Core.passportCodeFor(record) : null;
    if (!code) {
      host.hidden = true;
      return;
    }
    host.hidden = false;
    $("spark-passport-own-code").textContent = code;
    const qrHost = $("spark-passport-own-qr");
    if (qrHost) {
      qrHost.innerHTML = "";
      loadQrLib().then((ok) => {
        if (!ok) return;
        try {
          const qr = window.qrcode(0, "M");
          qr.addData(code);
          qr.make();
          qrHost.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 10, scalable: true });
        } catch {
          /* the typed code stands alone */
        }
      });
    }
  }

  /* The QR writer (assets/vendor/qrcode/qrcode.js, vendored)
   * loads only when a passport square is actually drawn, so
   * the page's standing weight stays where it was; the typed
   * code never waits on it and always works without it. */
  let qrLibPromise = null;
  function loadQrLib() {
    if (typeof window.qrcode === "function") return Promise.resolve(true);
    if (!qrLibPromise) {
      qrLibPromise = new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "assets/vendor/qrcode/qrcode.js";
        script.onload = () => resolve(typeof window.qrcode === "function");
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      });
    }
    return qrLibPromise;
  }

  /* ---------- the door: a Spark moves in ---------- */

  let armed = null;

  function previewPassport(text, scrollThere) {
    const parsed = Core.parsePassportCode(text);
    const preview = $("spark-passport-preview");
    if (!parsed) {
      armed = null;
      if (preview) preview.hidden = true;
      note("That code does not read as a Spark passport — a letter may be mistyped. Nothing was changed.");
      if (scrollThere && preview) preview.scrollIntoView({ block: "nearest" });
      return;
    }
    armed = parsed;
    const companion = parsed.companion;
    const name = parsed.name || companion.name;
    if (preview) {
      preview.hidden = false;
      /* The preview wears the dress when the record stands
       * on this device: a passport carries identity only —
       * the seed and the name — so the figure it grows is
       * the Spark as the passport alone can show it. But
       * when this Spark's Whole Record already lives here,
       * the preview is the keeper's own Spark arriving, and
       * it stands as it stands everywhere — attachments
       * and all — derived by the core's one gate, which
       * dresses nothing when the stored record names a
       * different Spark (the attachment law, Dec 21, 2026,
       * binds the passport door as it binds every other
       * surface). */
      let previewDress = null;
      try {
        const W = window.SparkWholeRecord;
        if (W && typeof W.readStored === "function" && typeof W.parse === "function"
            && typeof Core.dressFor === "function") {
          const wtext = W.readStored(window.localStorage);
          const whole = wtext ? W.parse(wtext, Core) : null;
          previewDress = Core.dressFor({ whole, seed: parsed.seed });
        }
      } catch { previewDress = null; }
      $("spark-passport-art").innerHTML = Core.renderSVG(companion, { stage: 0, dress: previewDress });
      $("spark-passport-name").textContent = name;
      $("spark-passport-kind").textContent =
        `A ${companion.kindName} Spark — ${companion.temperament}, and ${companion.trait}. ${companion.kindLine}`;
      $("spark-passport-born").textContent =
        companion.birthMoon == null
          ? `Born on the Day Out of Time · Pattern Day ${companion.birthPatternDay}. Grown fresh here from the travelled seed — the same Spark, its days here beginning today.`
          : `Born in Moon ${companion.birthMoon} · Pattern Day ${companion.birthPatternDay}. Grown fresh here from the travelled seed — the same Spark, its days here beginning today.`;
      if (scrollThere) preview.scrollIntoView({ block: "nearest" });
    }
    const existing = readRecord();
    if (existing && existing.seed === parsed.seed) {
      note(`${name} already lives here — this is the same Spark, seed for seed. Nothing to move.`);
    } else if (existing) {
      const current = Core.generate(existing.seed);
      const currentName = Core.displayName(existing, current);
      note(`A different Spark lives here now — ${currentName}. Moving ${name} in sets ` +
        `${currentName}'s record gently aside, whole and untouched, and it can be returned to. ` +
        "Nothing on your phone is touched.");
    } else {
      note(`${name} is ready to move in.`);
    }
  }

  function moveIn() {
    if (!armed) return;
    const parsed = armed;
    armed = null;
    const existing = readRecord();
    if (existing && existing.seed !== parsed.seed) {
      try {
        window.localStorage.setItem(PREVIOUS_KEY, JSON.stringify(existing));
      } catch {
        /* the aside is a kindness, not a gate */
      }
    }
    const record = Core.recordFromPassport(parsed, civilToday());
    if (!record) {
      note("That passport would not raise a record — nothing was changed.");
      return;
    }
    writeRecord(record);
    // The Hearth's welcome (Dec 3, 2026 — census A8/N3): a
    // Spark brought in by passport is greeted at the fire,
    // not on a settings screen. The seating leaves the
    // Hearth its mark — a session courtesy key the Hearth
    // takes when the keeper next stands in it — and speaks
    // the live word for a keeper already standing there.
    // Both are courtesies, guarded, never a gate on the seat.
    try {
      window.sessionStorage?.setItem("sof.hearth.arrival.v1", JSON.stringify({
        seed: record.seed,
        name: Core.displayName(record, parsed.companion),
        via: "passport",
      }));
    } catch {
      /* the welcome waits for another road */
    }
    try {
      window.dispatchEvent(new CustomEvent("sof:spark-seated", {
        detail: {
          seed: record.seed,
          name: Core.displayName(record, parsed.companion),
          via: "passport",
        },
      }));
    } catch {
      /* the mark still stands */
    }
    try {
      window.localStorage.removeItem(Core.PENDING_KEY);
    } catch {
      /* nothing to clear */
    }
    /* The seating is carried to the account (Dec 3,
     * 2026 — the passport governs): the account-record
     * dealer notes this Spark as the passport-seated
     * one for the signed-in account and syncs, so the
     * account's governing record becomes this Spark's
     * and sign-in returns it ever after. The displaced
     * Spark's record rests whole, on this device and in
     * the account alike. Where the dealer is not loaded
     * or no session is held, the note still stands in
     * storage and the next sign-in sync walks the road. */
    try {
      const dealer = window.SparkAccountRecord;
      if (dealer && typeof dealer.noteSeat === "function") {
        dealer.noteSeat(Core.passportCodeFor(record));
      }
    } catch {
      /* the seating note is a road, never a gate */
    }
    note(`${Core.displayName(record, parsed.companion)} has moved in — the same Spark, grown from the same seed. This page will show it now.`);
    setTimeout(() => window.location.reload(), 900);
  }

  /* ---------- the way back ---------- */

  function wireReturn() {
    const wrap = $("spark-passport-return");
    if (!wrap) return;
    let stowed = null;
    try {
      const raw = window.localStorage.getItem(PREVIOUS_KEY);
      if (raw) {
        const record = JSON.parse(raw);
        if (record && Core.parseSeed(record.seed)) stowed = record;
      }
    } catch {
      stowed = null;
    }
    wrap.hidden = !stowed;
    if (!stowed) return;
    $("spark-passport-return-button").addEventListener("click", () => {
      writeRecord(stowed);
      try {
        window.localStorage.removeItem(PREVIOUS_KEY);
      } catch {
        /* already gone */
      }
      /* A return is a seating too: the brought-back
       * Spark governs the account again, and what it
       * carried in the account comes home with it. */
      try {
        const dealer = window.SparkAccountRecord;
        if (dealer && typeof dealer.noteSeat === "function") {
          dealer.noteSeat(Core.passportCodeFor(stowed));
        }
      } catch {
        /* the seating note is a road, never a gate */
      }
      note("The Spark raised here is back, its record whole. This page will show it now.");
      setTimeout(() => window.location.reload(), 900);
    });
  }

  /* ---------- scanning, where the device offers it ---------- */

  function wireScan() {
    const button = $("spark-passport-scan");
    const video = $("spark-passport-video");
    if (!button || !video) return;
    if (!("BarcodeDetector" in window) || !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function") {
      return; /* the typed code is the door; scanning is a second handle */
    }
    button.hidden = false;
    let stream = null;
    let timer = null;
    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
      if (stream) stream.getTracks().forEach((t) => t.stop());
      stream = null;
      video.hidden = true;
    };
    button.addEventListener("click", async () => {
      if (stream) {
        stop();
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      } catch {
        note("The camera could not be opened here — the typed code is the same door.");
        return;
      }
      video.srcObject = stream;
      video.hidden = false;
      await video.play().catch(() => {});
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      timer = window.setInterval(async () => {
        try {
          const codes = await detector.detect(video);
          if (codes && codes.length && codes[0].rawValue) {
            const value = codes[0].rawValue;
            stop();
            $("spark-passport-input").value = value;
            previewPassport(value, true);
          }
        } catch {
          /* a frame that will not read is skipped, never fatal */
        }
      }, 350);
    });
  }

  /* The clear copy (Aaron, Nov 28, 2026): one plain door —
   * COPY THE CODE — beside the keeper's own passport, with a
   * plain word when the copy lands. Read-only: it takes the
   * code from the record exactly as the passport draws it,
   * and writes nothing back. Where the clipboard is refused
   * (an old browser, a denied permission), the word says so
   * and the code above stays copyable by hand. */
  function wireCopy() {
    const button = $("spark-passport-copy");
    if (!button) return;
    button.addEventListener("click", async () => {
      const noteEl = $("spark-passport-copy-note");
      const record = readRecord();
      const code = record ? Core.passportCodeFor(record) : "";
      if (!code) {
        if (noteEl) noteEl.textContent = "No Spark lives here yet, so there is no code to copy.";
        return;
      }
      let copied = false;
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          await navigator.clipboard.writeText(code);
          copied = true;
        }
      } catch { /* fall through to the hand method */ }
      if (!copied) {
        try {
          const area = document.createElement("textarea");
          area.value = code;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          copied = document.execCommand("copy");
          area.remove();
        } catch { copied = false; }
      }
      if (noteEl) {
        noteEl.textContent = copied
          ? "Copied — your Spark's code is on your clipboard"
          : "The copy did not take here — the code is right above, and copying it by hand works the same.";
      }
    });
  }

  function start() {
    if (!$("spark-passport")) return;
    drawPassport();
    wireCopy();
    wireReturn();
    wireScan();
    const go = $("spark-passport-go");
    if (go) {
      go.addEventListener("click", () => previewPassport($("spark-passport-input").value, false));
    }
    const homeGo = $("spark-home-passport-go");
    if (homeGo) {
      homeGo.addEventListener("click", () => {
        const input = $("spark-home-passport-input");
        const main = $("spark-passport-input");
        if (main && input) main.value = input.value;
        previewPassport(input ? input.value : "", true);
      });
    }
    const confirm = $("spark-passport-confirm");
    if (confirm) confirm.addEventListener("click", moveIn);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
