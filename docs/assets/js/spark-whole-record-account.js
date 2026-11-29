/**
 * The Whole Record, carried by the account — the site side
 * (Account-Carried Travel, Aaron's approved program,
 * Nov 28, 2026; design: account-carried-travel-design-
 * 2026-11-28, §3.2/§3.3/§5.1).
 *
 * The Link (spark-whole-record-link.js) is the road the
 * keeper's hands walk: the code, carried. This module is
 * the second road, laid over the first: when a keeper is
 * signed in at the door (spark-account.js) AND has said
 * yes to carrying — the opt-in, off by default — the
 * site deals its Whole Record into the door's line format
 * and the door carries the copies to the keeper's other
 * surfaces. Neither road gates the other; the merges are
 * the same additions-only law on both, so an arrival by
 * account and an arrival by code are indistinguishable.
 *
 * SEALED LINES (design §3.2). The door is a carrier, and
 * a carrier does not need to read what it carries. Each
 * line's value is sealed on this surface before it is
 * pushed: AES-256-GCM under a key derived by HKDF-SHA256
 * from the Spark's own seed (the secret every surface
 * already holds and the keeper already guards — the
 * passport code is the recovery for the sealed copy too),
 * salted with the account id. The nonce is derived from
 * the plaintext, deliberately: identical values seal to
 * identical envelopes under one account, so the door's
 * content address (lineId over the opaque address and
 * the envelope) dedupes exactly as it does for unsealed
 * lines. The address the door sees is opaque ("s1:" +
 * a hash prefix); the true address travels inside the
 * seal. What the server can still see — that an account
 * exists, when it syncs, roughly how much it carries —
 * is said plainly on the account page; nothing more is
 * claimed.
 *
 * ONE CORRECTION TO THE PAPER, named plainly: §3.2
 * derives the nonce from the plaintext and puts only
 * {sealed, ct} in the envelope — but an opener cannot
 * recompute a plaintext-derived nonce before decrypting;
 * the nonce would be unrecoverable and no line could
 * ever be opened. The envelope therefore carries the
 * nonce (`n`, base64) beside the ciphertext. A GCM nonce
 * is not a secret — publishing it is the standard shape —
 * and because the nonce is still derived from the
 * plaintext, the paper's determinism (same line, same
 * envelope, same lineId) holds exactly. Distinct
 * plaintexts take distinct nonces; identical plaintexts
 * seal identically, which is the dedupe the design
 * wants and the only equality the server can see.
 *
 * THE FENCE. The door cannot read a sealed value, so its
 * server-side child check does not apply to sealed lines
 * (design §5.0) — the fence stands here, where the data
 * is visible: this module deals only the keeper's own
 * Whole Record, a record shape that has no child form;
 * Aiyana's world has no account client at all and
 * nothing here is ever offered in a child's name.
 *
 * THE SENTENCE (design §3.6), true by construction:
 * signing out drops the session and nothing else; ending
 * the account deletes the door's copy and touches
 * nothing on this device — the record lives under its
 * own key (sof.spark.whole.v1), which account code
 * writes only through the record module's own merge,
 * additions only.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkWholeRecordAccount = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "spark-whole-record-account/1.0.0";
    const INFO = "sof-sealed-lines-v1";
    const NONCE_INFO = "sof-nonce-v1";
    const SURFACE = "website";
    const ORIGINS = ["earned", "purchased", "gifted"];
    const isOrigin = (o) => ORIGINS.includes(o);

    /* ----------------- canonical form ------------------- */

    /* The door's own canonical form (accounts-core.mjs),
     * mirrored letter for letter: sorted keys, JS number
     * spelling — so a lineId computed here names the same
     * line at the door and in the app. */
    function canonical(value) {
      if (value === null) return "null";
      if (typeof value === "string") return JSON.stringify(value);
      if (typeof value === "boolean") return value ? "true" : "false";
      if (typeof value === "number") {
        if (!Number.isFinite(value)) throw new Error("non-finite number");
        return String(value);
      }
      if (Array.isArray(value)) {
        return "[" + value.map(canonical).join(",") + "]";
      }
      if (typeof value === "object") {
        const keys = Object.keys(value).sort();
        return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
      }
      throw new Error("uncanonical value");
    }

    /* --------------------- bytes ------------------------ */

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

    function toBase64(bytes) {
      if (typeof Buffer !== "undefined") {
        return Buffer.from(bytes).toString("base64");
      }
      let bin = "";
      const chunk = 0x8000;
      for (let i = 0; i < bytes.length; i += chunk) {
        bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
      }
      return btoa(bin);
    }

    function fromBase64(text) {
      if (typeof Buffer !== "undefined") {
        return new Uint8Array(Buffer.from(text, "base64"));
      }
      const bin = atob(text);
      const out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return out;
    }

    function subtle() {
      const c = root && root.crypto ? root.crypto
        : (typeof globalThis !== "undefined" ? globalThis.crypto : null);
      if (!c || !c.subtle) throw new Error("no WebCrypto on this surface");
      return c.subtle;
    }

    async function sha256Bytes(text) {
      const digest = await subtle().digest("SHA-256", encoder.encode(text));
      return new Uint8Array(digest);
    }

    async function sha256Hex(text) {
      const bytes = await sha256Bytes(text);
      return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
    }

    /* ------------------- the key ------------------------ */

    /* HKDF-SHA256(ikm = the Spark's seed bytes, salt =
     * accountId, info = "sof-sealed-lines-v1") -> an
     * AES-256-GCM key. No new secret is created, carried,
     * or backed up anywhere in this program: the seed the
     * keeper already guards is the key's whole root. */
    async function deriveKey(seed, accountId) {
      if (typeof seed !== "string" || !seed) return null;
      if (typeof accountId !== "string" || !accountId) return null;
      const base = await subtle().importKey(
        "raw", encoder.encode(seed), "HKDF", false, ["deriveKey"]);
      return subtle().deriveKey(
        {
          name: "HKDF",
          hash: "SHA-256",
          salt: encoder.encode(accountId),
          info: encoder.encode(INFO),
        },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
    }

    /* ----------------- seal and open -------------------- */

    async function opaqueAddress(address) {
      const hex = await sha256Hex(address);
      return "s1:" + hex.slice(0, 24);
    }

    /* Seal one line. The plaintext is {addr, value} — the
     * true address travels inside the seal. The nonce is
     * derived from the account id and the canonical
     * plaintext (design §3.2), so the same line under the
     * same account always seals to the same envelope and
     * the door's content address dedupes it; the nonce
     * itself rides in the envelope (see the header's
     * correction note). */
    async function sealLine(key, accountId, address, value, atIso) {
      const plaintext = { addr: address, value };
      const nonceHash = await sha256Bytes(
        NONCE_INFO + accountId + canonical(plaintext));
      const nonce = nonceHash.slice(0, 12);
      const sealedBuf = await subtle().encrypt(
        { name: "AES-GCM", iv: nonce },
        key,
        encoder.encode(canonical(plaintext))
      );
      const envelope = {
        sealed: "v1",
        n: toBase64(nonce),
        ct: toBase64(new Uint8Array(sealedBuf)),
      };
      const addrId = await opaqueAddress(address);
      const lineId = await sha256Hex(addrId + "\n" + canonical(envelope));
      return {
        lineId,
        section: "whole",
        address: addrId,
        value: envelope,
        stamp: { at: atIso || new Date().toISOString(), surface: SURFACE },
      };
    }

    /* Open one sealed line. Anything that does not open —
     * a line sealed under another account's key, a
     * tampered envelope, a value that is not a seal at
     * all — reads as null and is named in the sync
     * reading, never merged. */
    async function openLine(key, line) {
      if (!key || !line || !line.value || line.value.sealed !== "v1" ||
          typeof line.value.ct !== "string" || typeof line.value.n !== "string") {
        return null;
      }
      try {
        const plainBuf = await subtle().decrypt(
          { name: "AES-GCM", iv: fromBase64(line.value.n) },
          key,
          fromBase64(line.value.ct)
        );
        const plaintext = JSON.parse(decoder.decode(plainBuf));
        if (!plaintext || typeof plaintext.addr !== "string" ||
            !("value" in plaintext)) return null;
        return { lineId: line.lineId, address: plaintext.addr, value: plaintext.value };
      } catch {
        return null;
      }
    }

    /* -------------------- the dealer -------------------- */

    /* Deal a parsed Whole Record (spark-whole-record.js's
     * parse shape) into plaintext lines — one line per
     * carried item, so merges stay additions-only at item
     * level and a push after one purchase is one new line
     * the door accepts (pushes send the whole dealt set;
     * the door's append-only dedupe makes the delta its
     * own business). Addresses per design §5.1. The
     * identity line also carries the cards' record order
     * (the one ordering the canonical lists cannot
     * re-derive), as cardOrder. */
    function dealRecord(rec, core, WholeArg) {
      const lines = [];
      if (!rec || !rec.passportCode || !core ||
          typeof core.parsePassportCode !== "function") return lines;
      const parsed = core.parsePassportCode(rec.passportCode);
      if (!parsed || !parsed.seed) return lines;
      const cardOrder = Object.keys(rec.cards || {});
      lines.push({
        address: "whole:identity",
        value: { passport: rec.passportCode, seed: parsed.seed, cardOrder },
      });
      if (rec.voice) {
        lines.push({ address: "whole:voice", value: { voice: rec.voice } });
      }
      const Whole = WholeArg || root.SparkWholeRecord;
      const slots = Whole && Array.isArray(Whole.SLOTS) ? Whole.SLOTS
        : ["hat", "wrap", "trail", "glow"];
      for (const slot of slots) {
        const id = rec.wardrobe && rec.wardrobe[slot];
        if (id) lines.push({ address: `whole:wardrobe:${slot}`, value: { id } });
      }
      const goodIds = Whole && Array.isArray(Whole.GOODS)
        ? Whole.GOODS.map(([id]) => id).filter((id) => rec.goods && rec.goods[id])
        : Object.keys(rec.goods || {});
      for (const id of goodIds) {
        if (isOrigin(rec.goods[id])) {
          lines.push({ address: `whole:goods:${id}`, value: { origin: rec.goods[id] } });
        }
      }
      if (rec.dress && Object.keys(rec.dress).length) {
        lines.push({ address: "whole:dressing", value: { ...rec.dress } });
      }
      for (const id of cardOrder) {
        if (isOrigin(rec.cards[id])) {
          lines.push({ address: `whole:cards:${id}`, value: { origin: rec.cards[id] } });
        }
      }
      const honours = Whole && Array.isArray(Whole.HONOURS)
        ? Whole.HONOURS.filter((h) => (rec.honours || []).includes(h))
        : (rec.honours || []);
      for (const id of honours) {
        lines.push({ address: `whole:honours:${id}`, value: { id } });
      }
      (rec.preserved || []).forEach((text, n) => {
        lines.push({ address: `whole:unknown:${n}`, value: { text: String(text) } });
      });
      return lines;
    }

    /* Rebuild a record from opened lines ({lineId, address,
     * value}). Returns {ok, rec} or {ok:false, reason}.
     * The identity line is the passport check: every
     * identity line held must name the same passport, and
     * a set with no identity line rebuilds nothing — a
     * foreign Spark's lines are refused whole, here,
     * before any merge is contemplated. */
    function recordFromLines(opened, Whole) {
      const byAddress = new Map();
      for (const line of opened || []) {
        if (!line || typeof line.address !== "string") continue;
        if (!byAddress.has(line.address)) byAddress.set(line.address, []);
        byAddress.get(line.address).push(line);
      }
      const identities = byAddress.get("whole:identity") || [];
      if (!identities.length) return { ok: false, reason: "no-identity-line" };
      const passports = new Set(identities.map((l) => l.value && l.value.passport));
      if (passports.size !== 1 || !identities[0].value.passport) {
        return { ok: false, reason: "identity-disagrees" };
      }
      let cardOrder = [];
      for (const l of identities) {
        const order = Array.isArray(l.value.cardOrder) ? l.value.cardOrder : [];
        if (order.length > cardOrder.length) cardOrder = order;
      }
      const first = (address) => {
        const held = byAddress.get(address);
        return held && held.length ? held[0].value : undefined;
      };
      let voice = null;
      for (const l of byAddress.get("whole:voice") || []) {
        if (l.value && typeof l.value.voice === "string" && Whole.voiceParse(l.value.voice)) {
          voice = l.value.voice;
          break;
        }
      }
      const wardrobe = {};
      const goods = {};
      const cardsHeld = {};
      const honours = [];
      let dress = {};
      const unknown = new Map();
      for (const [address, held] of byAddress) {
        const value = held[0] && held[0].value;
        if (address.startsWith("whole:wardrobe:")) {
          const slot = address.slice("whole:wardrobe:".length);
          if (value && typeof value.id === "string") wardrobe[slot] = value.id;
        } else if (address.startsWith("whole:goods:")) {
          const id = address.slice("whole:goods:".length);
          if (value && isOrigin(value.origin)) goods[id] = value.origin;
        } else if (address === "whole:dressing") {
          if (value && typeof value === "object" && !Array.isArray(value)) {
            dress = { ...value };
          }
        } else if (address.startsWith("whole:cards:")) {
          const id = address.slice("whole:cards:".length);
          if (value && isOrigin(value.origin)) cardsHeld[id] = value.origin;
        } else if (address.startsWith("whole:honours:")) {
          const id = address.slice("whole:honours:".length);
          if (!honours.includes(id)) honours.push(id);
        } else if (address.startsWith("whole:unknown:")) {
          const n = Number(address.slice("whole:unknown:".length));
          if (Number.isInteger(n) && n >= 0 && value && typeof value.text === "string") {
            unknown.set(n, value.text);
          }
        }
      }
      const cards = {};
      for (const id of cardOrder) {
        if (id in cardsHeld) cards[id] = cardsHeld[id];
      }
      for (const id of Object.keys(cardsHeld)) {
        if (!(id in cards)) cards[id] = cardsHeld[id];
      }
      const preserved = [...unknown.entries()]
        .sort((a, b) => a[0] - b[0]).map(([, text]) => text);
      return {
        ok: true,
        rec: {
          passportCode: identities[0].value.passport,
          wardrobe,
          goods,
          dress,
          cards,
          honours,
          voice,
          voiceProfile: voice && Whole ? Whole.voiceParse(voice) : null,
          versionMark: null,
          preserved,
        },
      };
    }

    /* -------------------- the carrier ------------------- */

    /* The sync engine, with the door client injected —
     * in the browser the client is SparkAccount (wrapped
     * to this shape); in the proofs it is the door's own
     * double. deps: {Whole, Core, storage, account:
     * {session(), accountId(), carry(), push(lines),
     * pull()}, nowIso?}. Every act checks the session AND
     * the opt-in first; with either missing, nothing is
     * dealt, pushed, or pulled (pin c). */
    function createCarrier(deps) {
      const { Whole, Core, storage, account } = deps;
      const nowIso = deps.nowIso || (() => new Date().toISOString());

      function carrying() {
        return Boolean(account.session() && account.carry() && account.accountId());
      }

      function localRecord() {
        return Whole.refreshStored(storage, Core);
      }

      async function keyFor(rec) {
        const parsed = rec && rec.passportCode
          ? Core.parsePassportCode(rec.passportCode) : null;
        if (!parsed || !parsed.seed) return null;
        return deriveKey(parsed.seed, account.accountId());
      }

      async function pushCurrent() {
        if (!carrying()) return { ok: false, reason: "not-carrying" };
        const rec = localRecord();
        if (!rec || !rec.passportCode) return { ok: false, reason: "no-record" };
        const key = await keyFor(rec);
        if (!key) return { ok: false, reason: "no-key" };
        const dealt = dealRecord(rec, Core, Whole);
        const lines = [];
        for (const { address, value } of dealt) {
          lines.push(await sealLine(key, account.accountId(), address, value, nowIso()));
        }
        const res = await account.push(lines);
        if (!res || !res.ok) return { ok: false, reason: (res && res.reason) || "push-refused" };
        return {
          ok: true,
          dealt: lines.length,
          accepted: (res.accepted || []).length,
          refused: res.refused || [],
        };
      }

      async function pullAndMerge() {
        if (!carrying()) return { ok: false, reason: "not-carrying" };
        const local = localRecord();
        if (!local || !local.passportCode) {
          return { ok: false, reason: "no-local-record" };
        }
        const key = await keyFor(local);
        if (!key) return { ok: false, reason: "no-key" };
        const res = await account.pull();
        if (!res || !res.ok) return { ok: false, reason: (res && res.reason) || "pull-refused" };
        const held = res.lines || [];
        if (!held.length) return { ok: true, pulled: 0, added: 0, unopened: 0 };
        const opened = [];
        let unopened = 0;
        for (const line of held) {
          const plain = await openLine(key, line);
          if (plain) opened.push(plain);
          else unopened++;
        }
        if (!opened.length) {
          return { ok: false, reason: "nothing-opened", pulled: held.length, unopened };
        }
        const rebuilt = recordFromLines(opened, Whole);
        if (!rebuilt.ok) return { ok: false, reason: rebuilt.reason, pulled: held.length, unopened };
        if (rebuilt.rec.passportCode !== local.passportCode) {
          /* A different Spark's lines: refused whole, and
           * nothing on this device changes. */
          return { ok: false, reason: "foreign-record", pulled: held.length, unopened };
        }
        const before = Whole.compose(local, Core);
        const merged = Whole.applyIncoming(storage, Core, rebuilt.rec);
        const after = merged ? Whole.compose(merged, Core) : before;
        return {
          ok: true,
          pulled: held.length,
          unopened,
          added: after === before ? 0 : 1,
          changed: after !== before,
        };
      }

      async function syncNow() {
        const pulled = await pullAndMerge();
        const pushed = await pushCurrent();
        return { ok: pulled.ok && pushed.ok, pulled, pushed };
      }

      /* The stall's road (design §5.1 item 4): a purchase
       * has just been written on this device — fold the
       * shelf into the record and carry the record up, in
       * the same flow. True only when the door accepted. */
      async function pushAfterPurchase() {
        if (!carrying()) return false;
        const pushed = await pushCurrent();
        return Boolean(pushed.ok);
      }

      return { pushCurrent, pullAndMerge, syncNow, pushAfterPurchase, carrying };
    }

    const api = {
      VERSION,
      canonical,
      sha256Hex,
      deriveKey,
      opaqueAddress,
      sealLine,
      openLine,
      dealRecord,
      recordFromLines,
      createCarrier,
    };

    /* --------------- browser wiring --------------------- */

    /* In the browser only: build the carrier over
     * SparkAccount + the record module, and stand the
     * triggers of design §3.3 — on page open (pull), on
     * the standing "Check for my Spark's new things" road
     * (the Link section's read button also pulls), after
     * any record write this page makes (debounced push),
     * and after a stall purchase (spark-stall-checkout.js
     * calls pushAfterPurchase). A failed sync is silent
     * and retrying; it never blocks the page. */
    if (root && root.document && root.SparkAccount && root.SparkWholeRecord &&
        root.SparkCompanion) {
      const Account = root.SparkAccount;
      const Whole = root.SparkWholeRecord;
      const Core = root.SparkCompanion;
      const storage = root.localStorage;
      const client = {
        session: () => Account.session(),
        accountId: () => Account.accountId(),
        carry: () => Account.carry(),
        push: (lines) => Account.push(lines).then((r) => r.data || { ok: false }),
        pull: () => Account.pull().then((r) => r.data || { ok: false }),
      };
      const carrier = createCarrier({ Whole, Core, storage, account: client });
      api.carrier = carrier;
      api.syncNow = carrier.syncNow;
      api.pushAfterPurchase = carrier.pushAfterPurchase;
      api.lastReading = null;

      let pushTimer = null;
      const schedulePush = () => {
        if (!carrier.carrying()) return;
        if (pushTimer) root.clearTimeout(pushTimer);
        pushTimer = root.setTimeout(() => {
          carrier.pushCurrent().catch(() => {});
        }, 800);
      };
      for (const name of ["refreshStored", "applyIncoming"]) {
        const original = Whole[name];
        if (typeof original === "function") {
          Whole[name] = function (...args) {
            const out = original.apply(this, args);
            schedulePush();
            return out;
          };
        }
      }

      const start = () => {
        const read = root.document.getElementById("spark-whole-read");
        if (read) {
          read.addEventListener("click", () => {
            carrier.pullAndMerge().then((reading) => {
              api.lastReading = reading;
            }).catch(() => {});
          });
        }
        if (carrier.carrying()) {
          carrier.pullAndMerge().then((reading) => {
            api.lastReading = reading;
            const note = root.document.getElementById("spark-whole-note");
            if (note && reading && reading.ok && reading.changed) {
              note.textContent =
                "Your account brought new things for your Spark — the list above shows everything it carries now.";
            } else if (note && reading && reading.ok) {
              note.textContent =
                "Your account is carrying your Spark's things, and this device is in step.";
            }
          }).catch(() => {});
        }
      };
      if (root.document.readyState === "loading") {
        root.document.addEventListener("DOMContentLoaded", start);
      } else {
        start();
      }
    }

    return api;
  }
);
