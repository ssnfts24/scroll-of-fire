/**
 * The Circle's dealer — the surface side of the circle
 * road (Build A, Stage 2; design:
 * circle-farm-app-design-2026-11-29).
 *
 * The Whole Record dealer (spark-whole-record-account.js)
 * carried one keeper's record between their own surfaces
 * under a key born of their Spark's seed. This dealer is
 * its sibling for a SHARED record: a circle's lines travel
 * between its members' surfaces under a key born of the
 * CIRCLE'S OWN SECRET, in the same sealed manner —
 *
 *   key   = HKDF-SHA256(ikm = the circle secret's bytes,
 *           salt = the circle id, info =
 *           "sof-circle-lines-v1") -> AES-256-GCM
 *           (the dealer's derivation, with the circle id
 *           standing where the account id stood);
 *   line  = { lineId, address: "s1:" + sha256(addr)[0:24],
 *           value: { sealed: "v1", n, ct },
 *           section: "circle", stamp } — the plaintext
 *           { addr, value } sealed whole, the nonce derived
 *           from the circle id + the canonical plaintext
 *           and carried in the envelope, so identical
 *           entries seal identically on every member's
 *           surface and the door's content address dedupes
 *           them (the dealer's exact discipline, including
 *           the correction its design paper needed: the
 *           envelope carries the nonce);
 *   addr  = "circle:<section>:<entryId>" — one line per
 *           entry of the record, as the dealer deals one
 *           line per carried thing.
 *
 * The circle secret is generated on the founding surface
 * (32 random bytes, base64url) and travels to a new member
 * INSIDE THE INVITE CODE — the code is the circle's Link.
 * The door is told only the code's hash (circles-core's
 * mintInvite), so the secret never touches the server,
 * exactly as the Spark's seed never does. What the server
 * can see stands written in circles-core.mjs.
 *
 * Receiving: lines that do not open under this circle's
 * key, or whose entry does not match their address, are
 * NAMED (their lineIds returned in `unopened`) and never
 * merged — the dealer's law. A record whose seal reads
 * damaged is the caller's to refuse whole (circle-record's
 * sealState); this dealer moves lines, it does not judge
 * the record.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.CircleDoor = api;
})(
  typeof globalThis !== "undefined" ? globalThis : this,
  function (root) {
    "use strict";

    const VERSION = "circle-door/1.0.0";
    const DOOR = "/.netlify/functions/circles";
    const HKDF_INFO = "sof-circle-lines-v1";
    const NONCE_TAG = "sof-circle-nonce-v1";

    const Circle = root.CircleRecord ||
      (typeof require === "function" ? require("./circle-record.js") : null);
    const canonical = Circle.canonical;
    const sha256Hex = Circle.sha256Hex;

    /* -------------------- byte roads ---------------------- */

    const textEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;

    function utf8(text) {
      if (textEncoder) return textEncoder.encode(text);
      const s = String(text);
      const bytes = [];
      for (let i = 0; i < s.length; i++) {
        let cp = s.charCodeAt(i);
        if (cp < 0x80) bytes.push(cp);
        else if (cp < 0x800) bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
        else if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < s.length &&
            s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) {
          cp = 0x10000 + ((cp - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00);
          bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f),
            0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
        } else bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      }
      return new Uint8Array(bytes);
    }

    function utf8Decode(bytes) {
      if (typeof TextDecoder !== "undefined") return new TextDecoder().decode(bytes);
      let out = "";
      for (let i = 0; i < bytes.length;) {
        const b = bytes[i];
        if (b < 0x80) { out += String.fromCharCode(b); i += 1; }
        else if (b >= 0xc0 && b < 0xe0) {
          out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f)); i += 2;
        } else if (b >= 0xe0 && b < 0xf0) {
          out += String.fromCharCode(((b & 0x0f) << 12) |
            ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f)); i += 3;
        } else {
          const cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) |
            ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
          const c = cp - 0x10000;
          out += String.fromCharCode(0xd800 + (c >> 10), 0xdc00 + (c & 0x3ff)); i += 4;
        }
      }
      return out;
    }

    function bytesToHex(bytes) {
      return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    }

    function hexToBytes(hex) {
      const out = new Uint8Array(hex.length / 2);
      for (let i = 0; i < out.length; i++) {
        out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      }
      return out;
    }

    function base64Of(bytes) {
      let binary = "";
      for (const b of bytes) binary += String.fromCharCode(b);
      return typeof btoa !== "undefined"
        ? btoa(binary)
        : Buffer.from(bytes).toString("base64");
    }

    function bytesFromBase64(b64) {
      if (typeof atob !== "undefined") {
        const binary = atob(String(b64).replace(/\s+/g, ""));
        const out = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
        return out;
      }
      return new Uint8Array(Buffer.from(String(b64), "base64"));
    }

    function base64urlOf(bytes) {
      return base64Of(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    }

    function bytesFromBase64url(text) {
      let b64 = String(text).replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      return bytesFromBase64(b64);
    }

    function subtle() {
      const c = root.crypto || (typeof globalThis !== "undefined" ? globalThis.crypto : null);
      if (!c || !c.subtle) throw new Error("webcrypto-unavailable");
      return c.subtle;
    }

    /* ------------------- the circle secret ----------------- */

    /* 32 random bytes, base64url — the circle's seed. The
     * byte source is injectable so proofs can be fixed;
     * surfaces use the platform's crypto. */
    function newCircleSecret(randomBytes) {
      let bytes;
      if (typeof randomBytes === "function") bytes = randomBytes(32);
      else {
        bytes = new Uint8Array(32);
        (root.crypto || globalThis.crypto).getRandomValues(bytes);
      }
      return base64urlOf(bytes);
    }

    function secretBytes(secret) {
      try {
        const bytes = bytesFromBase64url(secret);
        return bytes.length >= 16 ? bytes : null;
      } catch { return null; }
    }

    function isCircleSecret(secret) {
      return typeof secret === "string" && secretBytes(secret) !== null;
    }

    /* ------------------------- the key --------------------- */

    async function deriveKey(secret, circleId) {
      const ikm = secretBytes(secret);
      if (!ikm) throw new Error("circle-secret-shape");
      const base = await subtle().importKey("raw", ikm, "HKDF", false, ["deriveKey"]);
      return subtle().deriveKey(
        {
          name: "HKDF", hash: "SHA-256",
          salt: utf8(circleId), info: utf8(HKDF_INFO),
        },
        base,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
    }

    /* ------------------------- sealing --------------------- */

    function addressIdFor(address) {
      return "s1:" + sha256Hex(address).slice(0, 24);
    }

    function lineIdFor(address, value) {
      return sha256Hex(address + "\n" + canonical(value));
    }

    function nonceFor(circleId, plaintext) {
      return hexToBytes(
        sha256Hex(NONCE_TAG + circleId + canonical(plaintext))).slice(0, 12);
    }

    async function sealLine(key, circleId, plaintext, stamp) {
      const nonce = nonceFor(circleId, plaintext);
      const sealed = await subtle().encrypt(
        { name: "AES-GCM", iv: nonce },
        key,
        utf8(canonical(plaintext))
      );
      const envelope = {
        sealed: "v1",
        n: base64Of(nonce),
        ct: base64Of(new Uint8Array(sealed)),
      };
      const addrId = addressIdFor(plaintext.addr);
      return {
        lineId: lineIdFor(addrId, envelope),
        address: addrId,
        value: envelope,
        section: "circle",
        stamp: stamp || { at: new Date().toISOString(), surface: "website" },
      };
    }

    async function openLine(key, line) {
      try {
        if (!line || !line.value || line.value.sealed !== "v1") return null;
        const opened = await subtle().decrypt(
          { name: "AES-GCM", iv: bytesFromBase64(line.value.n) },
          key,
          bytesFromBase64(line.value.ct)
        );
        const plaintext = JSON.parse(utf8Decode(new Uint8Array(opened)));
        if (!plaintext || typeof plaintext.addr !== "string") return null;
        if (addressIdFor(plaintext.addr) !== line.address) return null;
        if (lineIdFor(line.address, line.value) !== line.lineId) return null;
        return plaintext;
      } catch {
        return null;
      }
    }

    /* --------------------- dealing the record -------------- */

    function entryAddress(section, entry) {
      return "circle:" + section + ":" + entry.id;
    }

    /* One line per entry, in the record's canonical
     * section order — the dealer's shape, a circle wide. */
    async function dealRecord(rec, key, stamp) {
      const lines = [];
      for (const section of Circle.ENTRY_SECTIONS) {
        for (const entry of rec.sections[section] || []) {
          lines.push(await sealLine(key, rec.id,
            { addr: entryAddress(section, entry), value: entry }, stamp));
        }
      }
      return lines;
    }

    /* Rebuild a record from lines under this circle's key.
     * Lines that do not open, or whose entry does not
     * match their address, are named in `unopened` and
     * never merged. The record id must be the circle's
     * own: an address for another circle is unopened here. */
    async function recordFromLines(lines, key, circleId) {
      let rec = Circle.emptyRecord(circleId);
      const unopened = [];
      for (const line of Array.isArray(lines) ? lines : []) {
        const plaintext = await openLine(key, line);
        if (!plaintext) { unopened.push(line && line.lineId); continue; }
        const parts = plaintext.addr.split(":");
        if (parts.length !== 3 || parts[0] !== "circle" ||
            !Circle.ENTRY_SECTIONS.includes(parts[1])) {
          unopened.push(line.lineId);
          continue;
        }
        const entry = plaintext.value;
        if (!entry || entry.id !== parts[2]) {
          unopened.push(line.lineId);
          continue;
        }
        const next = Circle.addEntry(rec, parts[1], entry);
        if (!next) { unopened.push(line.lineId); continue; }
        rec = next;
      }
      return { record: rec, unopened };
    }

    /* ------------------------- invites --------------------- */

    /* The invite code — the circle's Link. It carries the
     * circle's name and secret to the invitee's hand; the
     * door is told only its hash. Shape:
     * "CIN1-" + base64url(canonical({v, circle, name,
     * secret, by, exp})). */
    function makeInviteCode({ circleId, name, secret, byName, expiresAt }) {
      const payload = {
        v: 1,
        circle: circleId,
        name: typeof name === "string" ? name : "",
        secret,
        by: typeof byName === "string" ? byName : "",
        exp: Number.isFinite(expiresAt) ? expiresAt : 0,
      };
      return "CIN1-" + base64urlOf(utf8(canonical(payload)));
    }

    function parseInviteCode(code) {
      if (typeof code !== "string" || !code.startsWith("CIN1-")) return null;
      let payload = null;
      try {
        payload = JSON.parse(utf8Decode(bytesFromBase64url(code.slice(5))));
      } catch { return null; }
      if (!payload || payload.v !== 1) return null;
      if (!Circle.isCircleId(payload.circle)) return null;
      if (!isCircleSecret(payload.secret)) return null;
      if (typeof payload.name !== "string" || typeof payload.by !== "string") return null;
      if (!Number.isFinite(payload.exp)) return null;
      return payload;
    }

    function inviteHashFor(code) {
      return sha256Hex(String(code));
    }

    /* ------------------------- the carrier ----------------- */

    /* One call road to the door: the page's carrier posts
     * to the circles function under the keeper's account
     * session (SparkAccount's — one sign-in, both doors);
     * proofs inject their own. */
    function defaultCall(body) {
      const session = root.SparkAccount && typeof root.SparkAccount.session === "function"
        ? root.SparkAccount.session() : null;
      return fetch(DOOR, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, session }),
      }).then((res) => res.json().then((data) => ({ status: res.status, data })));
    }

    function createCarrier({ circleId, secret, call, surface } = {}) {
      if (!Circle.isCircleId(circleId)) throw new Error("circle-id-shape");
      if (!isCircleSecret(secret)) throw new Error("circle-secret-shape");
      const road = typeof call === "function" ? call : defaultCall;
      let keyPromise = null;
      const key = () => {
        if (!keyPromise) keyPromise = deriveKey(secret, circleId);
        return keyPromise;
      };
      const stamp = () => ({ at: new Date().toISOString(), surface: surface || "website" });

      return {
        circleId,
        /* Found the circle at the door (this account
         * becomes its founding keeper there). */
        async create() {
          const r = await road({ action: "create", circleId });
          return r.data;
        },
        /* Ask the door to hold an invite code's hash. */
        async mintInvite(code) {
          const payload = parseInviteCode(code);
          if (!payload || payload.circle !== circleId) {
            return { ok: false, reason: "invite-shape" };
          }
          const r = await road({
            action: "invite", circleId,
            inviteHash: inviteHashFor(code), expiresAt: payload.exp,
          });
          return r.data;
        },
        /* Deal the record's lines and push what the door
         * does not already hold the answer for — the door
         * dedupes by content address regardless. */
        async pushRecord(rec) {
          if (!rec || rec.id !== circleId) return { ok: false, reason: "record-id" };
          const lines = await dealRecord(rec, await key(), stamp());
          const r = await road({ action: "push", circleId, lines });
          return r.data;
        },
        /* Pull the circle's lines and rebuild the record
         * from what opens under this circle's key. */
        async pullRecord() {
          const r = await road({ action: "pull", circleId });
          if (!r.data || !r.data.ok) return { ok: false, reason: (r.data && r.data.reason) || "pull" };
          const { record, unopened } = await recordFromLines(r.data.lines, await key(), circleId);
          return {
            ok: true, record, unopened, roster: r.data.roster,
            /* The door's held line ids, so a surface can say
             * honestly which of its own entries have not yet
             * travelled (paper §11.5: unsent shown as unsent). */
            lineIds: (r.data.lines || []).map((l) => l && l.lineId),
          };
        },
      };
    }

    /* Joining is not a carrier act — the joiner does not
     * hold a carrier for a circle they are not in yet.
     * This is the road's other half: read the code, ask
     * the door to roster this account, then the caller
     * builds the carrier from the code's secret. */
    async function joinByCode(code, call) {
      const payload = parseInviteCode(code);
      if (!payload) return { ok: false, reason: "invite-shape" };
      if (payload.exp && payload.exp <= Date.now()) {
        return { ok: false, reason: "invite-expired" };
      }
      const road = typeof call === "function" ? call : defaultCall;
      const r = await road({ action: "join", inviteHash: inviteHashFor(code) });
      if (!r.data || !r.data.ok) {
        return { ok: false, reason: (r.data && r.data.reason) || "join" };
      }
      return {
        ok: true,
        circleId: payload.circle,
        name: payload.name,
        secret: payload.secret,
        byName: payload.by,
        alreadyMember: Boolean(r.data.alreadyMember),
      };
    }

    async function myCircles(call) {
      const road = typeof call === "function" ? call : defaultCall;
      const r = await road({ action: "mine" });
      return r.data;
    }

    const api = {
      VERSION,
      DOOR,
      canonical,
      sha256Hex,
      bytesToHex,
      hexToBytes,
      base64Of,
      bytesFromBase64,
      base64urlOf,
      bytesFromBase64url,
      newCircleSecret,
      isCircleSecret,
      deriveKey,
      addressIdFor,
      lineIdFor,
      sealLine,
      openLine,
      entryAddress,
      dealRecord,
      recordFromLines,
      makeInviteCode,
      parseInviteCode,
      inviteHashFor,
      createCarrier,
      joinByCode,
      myCircles,
    };
    return api;
  }
);
