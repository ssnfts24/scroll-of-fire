/**
 * The Whole Record's packed travelling twin — the passport,
 * Mites-packed (Aaron's standing word, Dec 23, 2026, 12:08
 * PST; the Everything-Packs law, Dec 23, 12:12–12:15: every
 * payload that travels is struck in the newest Mites
 * discipline by default). Paper: passport-mites-packed-
 * 2026-12-24.
 *
 * The packed form travels BESIDE the plain, never instead
 * of it. The plain text stays the canonical record — the
 * thing that seats, stores, seals, and unions. The packed
 * form is a travelling envelope only: a door that meets it
 * opens it to the plain record, byte for byte, and from
 * there the record's own law (spark-whole-record.js)
 * governs whole. A door that cannot open it refuses it
 * whole; nothing packed is ever half-read.
 *
 * The envelope, in the hybrid discipline (the champions'
 * squeeze inside the house's envelope, refusal-on-drift):
 *
 *   bytes 0–3    the magic "PKR1"
 *   byte  4      the form: 0 = stored plain, 1 = deflate
 *   bytes 5–8    the plain length, big-endian
 *   bytes 9–40   SHA-256 of the plain record's UTF-8 bytes
 *   bytes 41–    the payload
 *
 * Form 1 is raw Deflate at level 9 over a preset dictionary
 * struck from the record's own grammar (the marks, the
 * origin words, the channel names — grammar only, no
 * keeper's data stands in it, on any surface). Form 0
 * stands when the squeeze would not win. The whole
 * envelope rides as one paste-safe line: the head "SPK2-"
 * and the envelope in base64url, no padding, no whitespace.
 *
 * Refusal-on-drift is the envelope's law: the length and
 * the SHA-256 are both verified before a single byte of
 * the plain record is handed on. Any drift — a flipped
 * character, a truncation, a foreign envelope — opens to
 * nothing (null).
 *
 * The fences ride whole, exactly as the plain form's do:
 * a packed record is a passport. It is never logged, never
 * written to a paper or a corpus, never shorthand for
 * secrets, money, or legal matter. The tests that prove
 * this module run on synthetic records only.
 *
 * This is the JavaScript port of the kit's reference form
 * (core/PackedRecord.java, struck once for the One Door
 * kit); both ports are pinned to the same test vectors.
 * The squeeze runs on Node's zlib (the door's road — the
 * Netlify functions and the test suite). In a browser with
 * no zlib at hand, pack/open fail closed with a named
 * error and the plain form travels as it always has.
 */
(function (root) {
  "use strict";

  var HEAD = "SPK2-";
  var MAGIC = "PKR1";
  var FORM_STORED = 0;
  var FORM_DEFLATE = 1;
  var HEADER = 41;

  /* The squeeze's dictionary: the record grammar's own
   * standing words, identical in every port, pinned by
   * the test vectors. */
  var DICTIONARY =
    "SPK1-spark1-#W:#G:#D:#C:#H:#E:#T:#V:#R:2#S:" +
    "earned,gifted,purchased,first-card," +
    "hat=;wrap=;trail=;glow=;" +
    "carried=;worn=;face=;theme=;sound=;";

  var REFUSAL_PACKED =
    "That packed record does not open whole — it is " +
    "damaged, and a damaged record is refused whole. " +
    "Nothing was seated.";

  function nodeParts() {
    var req = null;
    if (typeof module === "object" && module && module.require) {
      req = module.require.bind(module);
    } else if (typeof require === "function") {
      req = require;
    }
    if (!req) return null;
    try {
      return { zlib: req("node:zlib"), crypto: req("node:crypto") };
    } catch (e) {
      return null;
    }
  }

  function sha256(parts, bytes) {
    return parts.crypto.createHash("sha256").update(bytes).digest();
  }

  function isPacked(text) {
    return typeof text === "string" && text.trim().indexOf(HEAD) === 0;
  }

  /** The packed travelling form of a plain record, or
   *  null when the record is empty. */
  function packRecord(plainRecord) {
    if (typeof plainRecord !== "string" || plainRecord.length === 0) {
      return null;
    }
    var parts = nodeParts();
    if (!parts) throw new Error("packed-unavailable");
    var plain = Buffer.from(plainRecord, "utf8");
    var dict = Buffer.from(DICTIONARY, "utf8");
    var squeezed = parts.zlib.deflateRawSync(plain, {
      level: 9,
      dictionary: dict,
    });
    var form = FORM_DEFLATE;
    var payload = squeezed;
    if (squeezed.length >= plain.length) {
      form = FORM_STORED;
      payload = plain;
    }
    var env = Buffer.alloc(HEADER + payload.length);
    env.write(MAGIC, 0, "latin1");
    env[4] = form;
    env.writeUInt32BE(plain.length, 5);
    sha256(parts, plain).copy(env, 9);
    payload.copy(env, HEADER);
    return HEAD + env.toString("base64url");
  }

  /** The plain record a packed form carries, byte for
   *  byte — or null when the envelope drifts in any
   *  particular. A text that is not packed is returned as
   *  it stands, so a door may open any travelling form
   *  through this one road. */
  function openRecord(text) {
    if (typeof text !== "string") return null;
    var t = text.trim();
    if (!isPacked(t)) return text;
    var parts = nodeParts();
    if (!parts) throw new Error("packed-unavailable");
    var env;
    try {
      env = Buffer.from(t.slice(HEAD.length), "base64url");
    } catch (e) {
      return null;
    }
    if (env.length < HEADER) return null;
    if (env.toString("latin1", 0, 4) !== MAGIC) return null;
    var form = env[4];
    var len = env.readUInt32BE(5);
    if (len > 1024 * 1024) return null;
    var payload = env.subarray(HEADER);
    var plain;
    if (form === FORM_STORED) {
      plain = payload;
    } else if (form === FORM_DEFLATE) {
      try {
        plain = parts.zlib.inflateRawSync(payload, {
          dictionary: Buffer.from(DICTIONARY, "utf8"),
        });
      } catch (e) {
        return null;
      }
    } else {
      return null;
    }
    if (plain.length !== len) return null;
    if (!sha256(parts, plain).equals(env.subarray(9, 41))) return null;
    return plain.toString("utf8");
  }

  var api = {
    HEAD: HEAD,
    DICTIONARY: DICTIONARY,
    REFUSAL_PACKED: REFUSAL_PACKED,
    isPacked: isPacked,
    packRecord: packRecord,
    openRecord: openRecord,
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.SparkPackedRecord = api;
})(typeof self !== "undefined" ? self : globalThis);
