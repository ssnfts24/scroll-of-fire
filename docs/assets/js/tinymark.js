/*
 * tinymark.js — the tiny-mark DECODE road in JavaScript, for the
 * browser and for node. The format's definition is the standing
 * office codec (~/workspace/spark-shorthand/tinymarks.py,
 * tinymark_pack.py, tinymark_load.py); this module is its port on
 * the decode side only:
 *
 *   packed bytes (TMPK) -> tiny-mark text -> standing item form
 *   any tiny stream -> plain words (the gloss road)
 *
 * Discipline carried whole from the Python road:
 *   - the packed file carries its own key; the dictionary is
 *     rebuilt from the packed key and its stamp re-derived, and
 *     the file is REFUSED WHOLE on any mismatch (header stamp,
 *     rebuilt stamp, or the store's CRC-32);
 *   - a record that does not declare the dictionary stamp is
 *     refused whole, never decoded on a guess;
 *   - records that ride standing form under the pay rule (the
 *     Briefhand / Brief2 blocks) are carried whole as standing
 *     text, exactly as the packed file carries them; their plain
 *     reading is the standing Briefhand road, not this one.
 *   - guarded composition (the tm-2.1 fold) is read only under a
 *     composed registry the striking road supplies alongside the
 *     store (the search-packed manifest carries it); without one,
 *     this road reads exactly the pre-fold language.
 *
 * Speech law: no line this module speaks carries an em dash.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TinyMark = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var VERSION = "tm-1";
  var FORMAT_VERSION = 1;

  /* ------------------------------------------- the inventory
   * Ported from tinymarks.py, in the source's own order: the
   * canon the packed file's model is built over depends on it. */

  var PARTICLE_GLYPHS = [
    "@", "#", "'", "(", ")", "!", "?", "+", "=", ">", "<",
    "B", "d", "h", "k", "s", "w", "i", "u", "g", "r", "v",
    "x", "o", "j", "b", "t", "q", "e", "y", "z", "p", "A",
    "N", "O", "M", "*", "G", "H", "K", "P"
  ];
  var PARTICLES = {};
  PARTICLE_GLYPHS.forEach(function (g) { PARTICLES[g] = 1; });

  var PARTICLE_CANON = {
    "!": "not", "?": "ask", "+": "and", "=": "is", ">": "leads to",
    "<": "part of", "B": "because", "d": "do", "h": "have",
    "k": "know", "s": "say", "w": "want", "i": "I", "u": "you",
    "g": "ground", "r": "record", "v": "stood", "x": "refused",
    "o": "owed", "j": "new", "b": "before", "t": "time",
    "q": "place", "e": "this", "y": "same", "z": "other",
    "p": "part", "A": "all", "N": "none", "O": "one", "M": "more",
    "*": "spark", "G": "gate", "H": "hearth", "K": "keeper",
    "P": "pattern"
  };

  var DOUBLES = { "!!": "never", "MM": "most" };

  /* The variant bond, in the source's registration order. */
  var VARIANTS = [
    ["has", "h", "s"], ["had", "h", "d"], ["having", "h", "g"],
    ["does", "d", "s"], ["did", "d", "d"], ["doing", "d", "g"],
    ["done", "d", "n"],
    ["knows", "k", "s"], ["knew", "k", "d"], ["knowing", "k", "g"],
    ["known", "k", "n"],
    ["says", "s", "s"], ["said", "s", "d"], ["saying", "s", "g"],
    ["wants", "w", "s"], ["wanted", "w", "d"], ["wanting", "w", "g"],
    ["grounds", "g", "s"],
    ["records", "r", "s"], ["recorded", "r", "d"],
    ["stands", "v", "s"], ["standing", "v", "g"],
    ["refuses", "x", "s"], ["refusing", "x", "g"],
    ["owes", "o", "s"],
    ["times", "t", "s"],
    ["places", "q", "s"],
    ["others", "z", "s"],
    ["parts", "p", "s"],
    ["newer", "j", "r"], ["newest", "j", "t"],
    ["sparks", "*", "s"], ["gates", "G", "s"], ["keepers", "K", "s"],
    ["asks", "?", "s"], ["asked", "?", "d"], ["asking", "?", "g"]
  ];
  var REV_VARIANTS = {};
  VARIANTS.forEach(function (v) { REV_VARIANTS[v[1] + "" + v[2]] = v[0]; });
  var SUFFIXES = { s: 1, d: 1, g: 1, n: 1, r: 1, t: 1 };

  var ATOM_POOL = [];
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (c) {
    if (!PARTICLES[c]) ATOM_POOL.push(c);
  });

  var MOL_SECOND = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  var LABEL_CODES = ["~F", "~T", "~R", "~C", "~S", "~L", "~D", "~X", "~Q"];

  var PUNCT_SET = {};
  ".,;:!?-–—\"“”‘’/\\|~%$&[]{}×÷±°§¶•…_".split("").forEach(function (c) {
    PUNCT_SET[c] = 1;
  });

  var NUM_RE = /^(\d{1,3}(,\d{3})+(\.\d+)?|\d+\.\d+|\d+)$/;

  function canonicalMolCodes() {
    var codes = [];
    var a, b, c, i, j, k;
    var first = "01234", second = MOL_SECOND;
    for (i = 0; i < first.length; i++)
      for (j = 0; j < second.length; j++) codes.push(first[i] + second[j]);
    var first3 = "56789";
    for (i = 0; i < first3.length; i++)
      for (j = 0; j < second.length; j++)
        for (k = 0; k < second.length; k++) codes.push(first3[i] + second[j] + second[k]);
    return codes;
  }

  /* ------------------------------------------------------ md5
   * The dictionary stamp is an MD5 over the canonical JSON of
   * the three maps (tinymarks.py, hashlib.md5). This is the
   * standard MD5, written out so the stamp can be re-derived
   * here and compared, exactly as the Python road re-derives it. */

  var MD5_S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
  ];
  var MD5_K = [];
  for (var mi = 0; mi < 64; mi++) {
    MD5_K.push(Math.floor(Math.abs(Math.sin(mi + 1)) * 4294967296) >>> 0);
  }

  function md5hex(bytes) {
    var msg = bytes.slice();
    var bitLen = msg.length * 8;
    msg.push(0x80);
    while (msg.length % 64 !== 56) msg.push(0);
    var lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296) >>> 0;
    for (var b = 0; b < 4; b++) msg.push((lo >>> (8 * b)) & 0xff);
    for (var b2 = 0; b2 < 4; b2++) msg.push((hi >>> (8 * b2)) & 0xff);
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    function rol(x, n) { return ((x << n) | (x >>> (32 - n))) >>> 0; }
    for (var off = 0; off < msg.length; off += 64) {
      var M = [];
      for (var w = 0; w < 16; w++) {
        M.push((msg[off + 4 * w] | (msg[off + 4 * w + 1] << 8) |
          (msg[off + 4 * w + 2] << 16) | (msg[off + 4 * w + 3] << 24)) >>> 0);
      }
      var A = a0, B = b0, C = c0, D = d0;
      for (var i = 0; i < 64; i++) {
        var F, g;
        if (i < 16) { F = (B & C) | (~B & D); g = i; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
        else { F = C ^ (B | ~D); g = (7 * i) % 16; }
        var tmp = D;
        D = C;
        C = B;
        B = (B + rol((A + F + MD5_K[i] + M[g]) >>> 0, MD5_S[i])) >>> 0;
        A = tmp;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0;
      c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    function hexLE(x) {
      var s = "";
      for (var i = 0; i < 4; i++) s += ("0" + ((x >>> (8 * i)) & 0xff).toString(16)).slice(-2);
      return s;
    }
    return hexLE(a0) + hexLE(b0) + hexLE(c0) + hexLE(d0);
  }

  /* --------------------------------------------- crc-32 (zlib) */

  var CRC_TABLE = [];
  for (var cn = 0; cn < 256; cn++) {
    var cc = cn;
    for (var ck = 0; ck < 8; ck++) cc = (cc & 1) ? (0xedb88320 ^ (cc >>> 1)) : (cc >>> 1);
    CRC_TABLE.push(cc >>> 0);
  }
  function crc32(bytes) {
    var crc = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      crc = (CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)) >>> 0;
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  /* --------------------------------------------------- varints */

  function Reader(data, pos) {
    this.d = data;
    this.i = pos || 0;
  }
  Reader.prototype.varint = function () {
    var n = 0, shift = 0;
    for (;;) {
      var b = this.d[this.i++];
      n += (b & 0x7f) * Math.pow(2, shift);
      if (!(b & 0x80)) return n;
      shift += 7;
    }
  };
  Reader.prototype.bytes = function (n) {
    var out = this.d.subarray(this.i, this.i + n);
    this.i += n;
    return out;
  };
  Reader.prototype.done = function () { return this.i === this.d.length; };

  /* ---------------------------------------------- range coder
   * Ported from tinymark_pack.py. The arithmetic runs in BigInt
   * so every step is the Python road's exact integer step. */

  var TOP = 1n << 32n, HALF = 1n << 31n, QUARTER = 1n << 30n, MASK = TOP - 1n;
  var SCALE_TOTAL = 1 << 22;

  function RangeDecoder(data) {
    this.low = 0n;
    this.high = MASK;
    this.data = data;
    this.bitpos = 0;
    this.value = 0n;
    for (var i = 0; i < 32; i++) this.value = (this.value << 1n) | BigInt(this._nextBit());
  }
  RangeDecoder.prototype._nextBit = function () {
    var byteI = this.bitpos >> 3;
    if (byteI >= this.data.length) { this.bitpos += 1; return 0; }
    var b = (this.data[byteI] >> (7 - (this.bitpos & 7))) & 1;
    this.bitpos += 1;
    return b;
  };
  /* cum: array of BigInt cumulative starts, length nsym + 1. */
  RangeDecoder.prototype.decode = function (cum, total) {
    var rng = this.high - this.low + 1n;
    var c = ((this.value - this.low + 1n) * total - 1n) / rng;
    var lo = 0, hi = cum.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (cum[mid] <= c) lo = mid; else hi = mid - 1;
    }
    var s = lo;
    var cumLo = cum[s], cumHi = cum[s + 1];
    this.high = this.low + (rng * cumHi) / total - 1n;
    this.low = this.low + (rng * cumLo) / total;
    for (;;) {
      if (this.high < HALF) {
        /* nothing */
      } else if (this.low >= HALF) {
        this.low -= HALF; this.high -= HALF; this.value -= HALF;
      } else if (this.low >= QUARTER && this.high < 3n * QUARTER) {
        this.low -= QUARTER; this.high -= QUARTER; this.value -= QUARTER;
      } else break;
      this.low = (this.low << 1n) & MASK;
      this.high = ((this.high << 1n) + 1n) & MASK;
      this.value = ((this.value << 1n) & MASK) | BigInt(this._nextBit());
    }
    return s;
  };

  function scaleCounts(counts, target) {
    target = target || SCALE_TOTAL;
    var total = 0, i;
    for (i = 0; i < counts.length; i++) total += counts[i];
    var scaled = counts.map(function (c) {
      return c === 0 ? 0 : Math.max(1, Math.floor((c * target) / total));
    });
    var sum = 0;
    for (i = 0; i < scaled.length; i++) sum += scaled[i];
    var diff = target - sum;
    var idx = 0;
    for (i = 1; i < counts.length; i++) if (counts[i] > counts[idx]) idx = i;
    scaled[idx] += diff;
    return scaled;
  }

  function cumFromScaled(scaled) {
    var cum = [0n], acc = 0;
    for (var i = 0; i < scaled.length; i++) { acc += scaled[i]; cum.push(BigInt(acc)); }
    return cum;
  }

  /* ---------------------------------- the adaptive byte model */

  function AdaptiveByteModel() {
    this.counts = [];
    for (var i = 0; i < 256; i++) this.counts.push(1);
    this.total = 256;
    this._rebuild();
  }
  AdaptiveByteModel.prototype._rebuild = function () {
    this.cum = [0n];
    var acc = 0n;
    for (var i = 0; i < 256; i++) { acc += BigInt(this.counts[i]); this.cum.push(acc); }
    this.totalB = BigInt(this.total);
  };
  AdaptiveByteModel.prototype._update = function (b) {
    this.counts[b] += 1;
    this.total += 1;
    if (this.total >= (1 << 14)) {
      var sum = 0;
      for (var i = 0; i < 256; i++) {
        this.counts[i] = Math.max(1, this.counts[i] >> 1);
        sum += this.counts[i];
      }
      this.total = sum;
    }
    this._rebuild();
  };
  AdaptiveByteModel.prototype.decode = function (dec) {
    var s = dec.decode(this.cum, this.totalB);
    this._update(s);
    return s;
  };

  function adaptiveDecode(data, plainLen) {
    var dec = new RangeDecoder(data);
    var model = new AdaptiveByteModel();
    var out = new Uint8Array(plainLen);
    for (var i = 0; i < plainLen; i++) out[i] = model.decode(dec);
    return out;
  }

  /* ------------------------------------------------ dictionary */

  function frontDecode(data, n) {
    var r = new Reader(data);
    var words = [], prev = "";
    for (var i = 0; i < n; i++) {
      var k = r.varint();
      var ln = r.varint();
      var suffix = utf8Decode(r.bytes(ln));
      var w = prev.slice(0, k) + suffix;
      words.push(w);
      prev = w;
    }
    return words;
  }

  function utf8Decode(bytes) {
    return new TextDecoder("utf-8").decode(bytes);
  }
  function utf8Encode(s) {
    return new TextEncoder().encode(s);
  }

  /* Python json.dumps with sort_keys over flat string maps:
   * keys sorted, ", " and ": " separators, ASCII escaping. */
  function pyJsonString(s) {
    var out = "\"";
    for (var i = 0; i < s.length; i++) {
      var ch = s[i], code = s.charCodeAt(i);
      if (ch === "\"") out += "\\\"";
      else if (ch === "\\") out += "\\\\";
      else if (code < 0x20 || code > 0x7e) {
        out += "\\u" + ("0000" + code.toString(16)).slice(-4);
      } else out += ch;
    }
    return out + "\"";
  }
  function pyJsonFlatMap(map) {
    var keys = Object.keys(map).sort();
    var parts = keys.map(function (k) {
      return pyJsonString(k) + ": " + pyJsonString(String(map[k]));
    });
    return "{" + parts.join(", ") + "}";
  }
  function dictionaryStamp(atoms, molecules, labels) {
    var canon = "{\"atoms\": " + pyJsonFlatMap(atoms) +
      ", \"labels\": " + pyJsonFlatMap(labels) +
      ", \"molecules\": " + pyJsonFlatMap(molecules) + "}";
    return md5hex(Array.prototype.slice.call(utf8Encode(canon))).slice(0, 8);
  }

  function unpackDictionary(coded, plainLen) {
    var payload = adaptiveDecode(coded, plainLen);
    var r = new Reader(payload);
    var nMol = r.varint();
    var nAtom = r.varint();
    var nLab = r.varint();
    var labIdx = [];
    for (var i = 0; i < nLab; i++) labIdx.push(r.varint());
    var words = frontDecode(payload.subarray(r.i), nMol + nAtom + nLab);
    var molWords = words.slice(0, nMol);
    var atomWords = words.slice(nMol, nMol + nAtom);
    var labelNames = words.slice(nMol + nAtom);
    var atoms = {}, molecules = {}, labels = {};
    atomWords.forEach(function (w, i) { atoms[w] = ATOM_POOL[i]; });
    var codes = canonicalMolCodes();
    molWords.forEach(function (w, i) { molecules[w] = codes[i]; });
    labelNames.forEach(function (name, i) { labels[name] = LABEL_CODES[labIdx[i]]; });
    var stamp = dictionaryStamp(atoms, molecules, labels);
    return { atoms: atoms, molecules: molecules, labels: labels, stamp: stamp };
  }

  /* ------------------------------------------------ the canon */

  function symKey(sym) { return sym.join(""); }

  function buildCanon(dict, xChars) {
    var syms = [];
    PARTICLE_GLYPHS.forEach(function (g) { syms.push(["P", g]); });
    syms.push(["D", "!!"]);
    syms.push(["D", "MM"]);
    var seen = {};
    VARIANTS.forEach(function (v) {
      var key = v[1] + "" + v[2];
      if (!seen[key]) { seen[key] = 1; syms.push(["V", v[1], v[2]]); }
    });
    syms.push(["CASE"]);
    syms.push(["NUM"]);
    "0123456789,.".split("").forEach(function (d) { syms.push(["DIG", d]); });
    syms.push(["NUMEND"]);
    syms.push(["LIT"]);
    syms.push(["LITEND"]);
    for (var b = 0; b < 256; b++) syms.push(["RAW", b]);
    syms.push(["ESC"]);
    var revAtoms = {};
    Object.keys(dict.atoms).forEach(function (w) { revAtoms[dict.atoms[w]] = w; });
    ATOM_POOL.forEach(function (g) { if (revAtoms[g]) syms.push(["A", g]); });
    var revMol = {};
    Object.keys(dict.molecules).forEach(function (w) { revMol[dict.molecules[w]] = w; });
    canonicalMolCodes().forEach(function (c) { if (revMol[c]) syms.push(["M", c]); });
    xChars.slice().sort(function (a, b) {
      return a.codePointAt(0) - b.codePointAt(0);
    }).forEach(function (ch) { syms.push(["X", ch]); });
    syms.push(["FT"]); syms.push(["FS"]); syms.push(["FB"]); syms.push(["FD"]);
    return syms;
  }

  /* ------------------------------------------- stream rebuild */

  function unlexStream(symbols) {
    var out = [];
    var i = 0;
    while (i < symbols.length) {
      var k = symbols[i], t = k[0];
      if (t === "P" || t === "A" || t === "M" || t === "X" || t === "D") {
        out.push(k[1]);
      } else if (t === "V") {
        out.push(k[1] + "-" + k[2]);
      } else if (t === "CASE") out.push("^");
      else if (t === "NUM") out.push("#");
      else if (t === "DIG") out.push(k[1]);
      else if (t === "NUMEND") out.push("#");
      else if (t === "LIT") {
        var buf = [];
        i += 1;
        while (i < symbols.length && symbols[i][0] === "RAW") {
          buf.push(symbols[i][1]);
          i += 1;
        }
        if (i >= symbols.length || symbols[i][0] !== "LITEND") {
          throw new Error("literal run not closed");
        }
        var content = utf8Decode(new Uint8Array(buf));
        out.push("'" + content.replace(/`/g, "``") + "`");
      } else {
        throw new Error("symbol " + JSON.stringify(k) + " does not ride a field stream");
      }
      i += 1;
    }
    return out.join("");
  }

  var FIELD_SYMS = { FT: 1, FS: 1, FB: 1, FD: 1 };

  function rebuildBlock(dict, rid, labelCode, symbols) {
    var fields = [];
    var curKind = null, cur = [];
    var all = symbols.concat([["FT"]]);
    for (var i = 0; i < all.length; i++) {
      var k = all[i];
      if (FIELD_SYMS[k[0]]) {
        if (curKind !== null) fields.push([curKind, cur]);
        curKind = { FT: "T", FS: "S", FB: "B", FD: "D" }[k[0]];
        cur = [];
      } else cur.push(k);
    }
    var lines = ["TM: " + VERSION + " · dict: " + dict.stamp, "@" + rid + " " + labelCode];
    fields.forEach(function (f) {
      var kind = f[0], syms = f[1];
      if (kind === "D") {
        var raw = [];
        syms.forEach(function (s) {
          if (s[0] !== "RAW") throw new Error("non-RAW symbol in a D field");
          raw.push(s[1]);
        });
        var content = utf8Decode(new Uint8Array(raw));
        lines.push("D '" + content.replace(/`/g, "``") + "`");
      } else {
        lines.push(kind + " " + unlexStream(syms));
      }
    });
    return lines.join("\n");
  }

  /* ------------------------------------------------ the unpack
   * Packed bytes -> the exact text store. Verifies the header
   * stamp, the rebuilt dictionary's stamp, and the store's
   * CRC-32 before returning anything. */

  function unpackStore(input) {
    var data = input instanceof Uint8Array ? input : new Uint8Array(input);
    if (data.length < 17 || utf8Decode(data.subarray(0, 4)) !== "TMPK") {
      throw new Error("not a packed tiny-mark store");
    }
    if (data[4] !== FORMAT_VERSION) {
      throw new Error("packed format version not understood");
    }
    var stamp = utf8Decode(data.subarray(5, 13));
    var crcExpected = ((data[13] << 24) | (data[14] << 16) | (data[15] << 8) | data[16]) >>> 0;
    var r = new Reader(data, 17);
    var nX = r.varint();
    var xChars = [];
    for (var i = 0; i < nX; i++) xChars.push(String.fromCodePoint(r.varint()));
    var dictPlainLen = r.varint();
    var dictCodedLen = r.varint();
    var dictCoded = r.bytes(dictCodedLen);
    var dict = unpackDictionary(dictCoded, dictPlainLen);
    if (dict.stamp !== stamp) {
      throw new Error("rebuilt dictionary stamp " + dict.stamp +
        " != header " + stamp + "; refused whole");
    }
    var modelLen = r.varint();
    var modelAt = r.i;
    var canon = buildCanon(dict, xChars);
    var counts = [];
    var mr = new Reader(data, modelAt);
    for (var ci = 0; ci < canon.length; ci++) counts.push(mr.varint());
    if (mr.i !== modelAt + modelLen) throw new Error("model section length mismatch");
    r.i = mr.i;
    var scaled = scaleCounts(counts);
    var cum = cumFromScaled(scaled);
    var total = cum[cum.length - 1];
    var labelCodes = Object.keys(dict.labels).map(function (k) { return dict.labels[k]; }).sort();
    var n = r.varint();
    var blocks = [];
    var nStandingRefs = 0;
    for (var bi = 0; bi < n; bi++) {
      var tag = r.varint();
      if (tag === 2) { blocks.push(null); nStandingRefs += 1; continue; }
      if (tag === 1) {
        var ln = r.varint();
        blocks.push(utf8Decode(r.bytes(ln)));
        continue;
      }
      var idLen = r.varint();
      var rid = utf8Decode(r.bytes(idLen));
      var li = r.varint();
      var labelCode;
      if (li < labelCodes.length) labelCode = labelCodes[li];
      else {
        var lcLen = r.varint();
        labelCode = utf8Decode(r.bytes(lcLen));
      }
      var symCount = r.varint();
      var byteLen = r.varint();
      var payload = r.bytes(byteLen);
      var dec = new RangeDecoder(payload);
      var syms = [];
      for (var si = 0; si < symCount; si++) syms.push(canon[dec.decode(cum, total)]);
      blocks.push(rebuildBlock(dict, rid, labelCode, syms));
    }
    var nStanding = r.varint();
    if (nStanding !== nStandingRefs) throw new Error("standing section count mismatch");
    var lengths = [];
    for (var li2 = 0; li2 < nStanding; li2++) lengths.push(r.varint());
    var codedLen = r.varint();
    var coded = r.bytes(codedLen);
    var plainLen = lengths.reduce(function (a, b) { return a + b; }, 0);
    var plain = adaptiveDecode(coded, plainLen);
    var pos = 0, fill = 0;
    lengths.forEach(function (len) {
      while (blocks[fill] !== null) fill += 1;
      blocks[fill] = utf8Decode(plain.subarray(pos, pos + len));
      pos += len;
      fill += 1;
    });
    if (!r.done()) throw new Error("trailing bytes in packed store");
    var text = blocks.join("\n\n") + "\n";
    if (crc32(utf8Encode(text)) !== crcExpected) {
      throw new Error("store CRC mismatch; refused whole");
    }
    return { stamp: stamp, text: text, dictionary: dict };
  }

  /* -------------------------------------------- the gloss road
   * Tiny-mark stream -> tokens -> the canonical plain rendering,
   * ported from tinymarks.py parse_stream and render. */

  /* Python str.strip() over the rendered text: Python does not
   * count U+FEFF as whitespace, and a corpus body may end in one;
   * the strip set here is Python's, not JavaScript's trim set. */
  var PY_STRIP = /^[\t\n\v\f\r \u001c-\u001f\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+|[\t\n\v\f\r \u001c-\u001f\u0085\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]+$/g;
  function pyStrip(s) { return s.replace(PY_STRIP, ""); }

  function renderTokens(tokens) {
    var out = [];
    var sentenceStart = true;
    var prev = null;
    tokens.forEach(function (tk) {
      var kind = tk[0], t = tk[1];
      if (kind === "lit" && t.length === 1 && !/[A-Za-z0-9]/.test(t)) kind = "punct";
      if (kind === "word" || kind === "lit" || kind === "num") {
        var word = t;
        if (kind === "word" && sentenceStart && word) {
          word = word.charAt(0).toUpperCase() + word.slice(1);
        }
        if (kind === "lit" && sentenceStart && t && /[a-z]/.test(t.charAt(0))) {
          word = word.charAt(0).toUpperCase() + word.slice(1);
        }
        if (out.length && prev !== "open") out.push(" ");
        out.push(word);
        sentenceStart = false;
        prev = "word";
      } else {
        if (t === "(") {
          if (out.length) out.push(" ");
          out.push(t);
          prev = "open";
        } else if (t === ")") {
          out.push(t);
          prev = "word";
        } else if (".,;:!?".indexOf(t) >= 0) {
          out.push(t);
          prev = "punct";
          if (".!?".indexOf(t) >= 0) sentenceStart = true;
        } else {
          out.push(t);
          prev = "punct";
        }
      }
    });
    return pyStrip(out.join(""));
  }

  /* Guarded composition (the office codec's tm-2.1 fold, Dec 18,
   * 2026): a registered derived word may ride as its base's coded
   * fragment + "-" + a suffix letter, pairs registered never
   * improvised (tinymark_composed.py in the office). The registry
   * is not part of the packed dictionary: the road that strikes a
   * store supplies it alongside, the way the search-packed
   * manifest carries it, and a decoder built without it reads
   * exactly the pre-fold language, unchanged. */
  var COMPOSED_SUFFIXES = { s: 1, d: 1, g: 1, n: 1, r: 1, t: 1 };

  function buildRevComposed(composed) {
    var rev = {};
    if (!composed) return rev;
    var triples = Array.isArray(composed)
      ? composed
      : Object.keys(composed).map(function (w) {
          return [w, composed[w][0], composed[w][1]];
        });
    triples.forEach(function (t) {
      if (Array.isArray(t) && t.length === 3 &&
          typeof t[0] === "string" && typeof t[1] === "string" &&
          COMPOSED_SUFFIXES[t[2]]) {
        rev[t[1] + "" + t[2]] = t[0];
      }
    });
    return rev;
  }

  function makeDecoder(dict, options) {
    options = options || {};
    var revComposed = buildRevComposed(options.composed);
    var revAtoms = {}, revMol = {}, revLabels = {};
    Object.keys(dict.atoms).forEach(function (w) { revAtoms[dict.atoms[w]] = w; });
    Object.keys(dict.molecules).forEach(function (w) { revMol[dict.molecules[w]] = w; });
    Object.keys(dict.labels).forEach(function (name) { revLabels[dict.labels[name]] = name; });

    function parseStream(s) {
      var chars = Array.from(s);
      var out = [];
      var i = 0;
      var capNext = false;
      function emitWord(w) {
        if (capNext && w) w = w.charAt(0).toUpperCase() + w.slice(1);
        capNext = false;
        out.push(["word", w]);
      }
      while (i < chars.length) {
        var ch = chars[i];
        if (ch === "^") { capNext = true; i += 1; }
        else if (ch === "#") {
          var j = chars.indexOf("#", i + 1);
          if (j < 0) throw new Error("unclosed number bond at " + i);
          var digits = chars.slice(i + 1, j).join("");
          if (!NUM_RE.test(digits)) throw new Error("bad number " + JSON.stringify(digits) + " at " + i);
          out.push(["num", digits]);
          capNext = false;
          i = j + 1;
        } else if (ch === "'") {
          var jj = i + 1, buf = [];
          for (;;) {
            if (jj >= chars.length) throw new Error("unterminated literal");
            if (chars[jj] === "`") {
              if (jj + 1 < chars.length && chars[jj + 1] === "`") { buf.push("`"); jj += 2; continue; }
              break;
            }
            buf.push(chars[jj]);
            jj += 1;
          }
          out.push(["lit", buf.join("")]);
          capNext = false;
          i = jj + 1;
        } else if (/[0-9]/.test(ch)) {
          var code, need = "01234".indexOf(ch) >= 0 ? 2 : 3;
          code = chars.slice(i, i + need).join("");
          if (code.length < need || !revMol[code]) {
            throw new Error("unknown molecule " + JSON.stringify(code));
          }
          /* guarded composition on a molecule base, a registered
           * pair only (tinymarks.py parse_stream, mirrored bound
           * for bound) */
          if (i + need + 1 < chars.length && chars[i + need] === "-" &&
              COMPOSED_SUFFIXES[chars[i + need + 1]] &&
              revComposed[code + chars[i + need + 1]]) {
            emitWord(revComposed[code + chars[i + need + 1]]);
            i += need + 2;
            continue;
          }
          emitWord(revMol[code]);
          i += need;
        } else if (PARTICLES[ch]) {
          if (ch === "(" || ch === ")") {
            out.push(["punct", ch]);
            capNext = false;
            i += 1;
            continue;
          }
          if (ch === "@") throw new Error("@ rides record furniture, not prose");
          var two = chars.slice(i, i + 2).join("");
          if (DOUBLES[two]) { emitWord(DOUBLES[two]); i += 2; continue; }
          if (i + 2 < chars.length && chars[i + 1] === "-" && SUFFIXES[chars[i + 2]] &&
              REV_VARIANTS[ch + chars[i + 2]]) {
            /* a variant fragment can itself be a composed base,
             * a registered pair only */
            var vfrag = ch + "-" + chars[i + 2];
            if (i + 4 < chars.length && chars[i + 3] === "-" &&
                COMPOSED_SUFFIXES[chars[i + 4]] &&
                revComposed[vfrag + chars[i + 4]]) {
              emitWord(revComposed[vfrag + chars[i + 4]]);
              i += 5;
              continue;
            }
            emitWord(REV_VARIANTS[ch + chars[i + 2]]);
            i += 3;
            continue;
          }
          /* guarded composition on a particle base, a registered
           * pair only */
          if (i + 2 < chars.length && chars[i + 1] === "-" &&
              COMPOSED_SUFFIXES[chars[i + 2]] &&
              revComposed[ch + chars[i + 2]]) {
            emitWord(revComposed[ch + chars[i + 2]]);
            i += 3;
            continue;
          }
          emitWord(PARTICLE_CANON[ch]);
          i += 1;
        } else if (revAtoms[ch]) {
          /* guarded composition on an atom base, a registered
           * pair only */
          if (i + 2 < chars.length && chars[i + 1] === "-" &&
              COMPOSED_SUFFIXES[chars[i + 2]] &&
              revComposed[ch + chars[i + 2]]) {
            emitWord(revComposed[ch + chars[i + 2]]);
            i += 3;
            continue;
          }
          emitWord(revAtoms[ch]);
          i += 1;
        } else if (PUNCT_SET[ch] || ch.codePointAt(0) > 127) {
          out.push(["punct", ch]);
          capNext = false;
          i += 1;
        } else {
          throw new Error("unlawful glyph " + JSON.stringify(ch) + " at " + i);
        }
      }
      return out;
    }

    function decodeText(s) {
      return renderTokens(parseStream(s));
    }

    function decodeRecord(block) {
      var lines = block.split("\n");
      if (lines[0].indexOf("TM: " + VERSION) !== 0) {
        throw new Error("undeclared tiny record refused");
      }
      var m = /dict: ([0-9a-f]+)/.exec(lines[0]);
      if (!m || m[1] !== dict.stamp) {
        throw new Error("stamp mismatch: record " + (m ? m[1] : "none") +
          " != dictionary " + dict.stamp + "; refused whole");
      }
      var head = /^@(\S+) (\S+)$/.exec(lines[1]);
      if (!head) throw new Error("bad tiny record head");
      var rec = { id: head[1], label: revLabels[head[2]] || "", form: "tiny" };
      lines.slice(2).forEach(function (line) {
        if (line.indexOf("T ") === 0) rec.title = decodeText(line.slice(2));
        else if (line.indexOf("S ") === 0) rec.source = decodeText(line.slice(2));
        else if (line.indexOf("B ") === 0) rec.body = decodeText(line.slice(2));
        else if (line.indexOf("D '") === 0) {
          rec.body = line.slice(3, -1).replace(/``/g, "`");
          rec.dataBody = true;
        }
      });
      return rec;
    }

    return {
      stamp: dict.stamp,
      dictionary: dict,
      decodeText: decodeText,
      gloss: decodeText,
      decodeRecord: decodeRecord,
      parseStream: parseStream
    };
  }

  /* ------------------------------------------- store -> items */

  function splitStore(text) {
    var body = text.endsWith("\n") ? text.slice(0, -1) : text;
    return body ? body.split("\n\n") : [];
  }

  function decodeStore(input, options) {
    var unpacked = unpackStore(input);
    var decoder = makeDecoder(unpacked.dictionary, options);
    var items = splitStore(unpacked.text).map(function (block) {
      if (block.indexOf("TM: ") === 0) return decoder.decodeRecord(block);
      var head = /^@(\S+) L:(.*)$/.exec(block.split("\n")[0]);
      return {
        id: head ? head[1] : "?",
        label: head ? head[2] : "",
        form: "standing",
        standingText: block
      };
    });
    return {
      stamp: unpacked.stamp,
      text: unpacked.text,
      dictionary: unpacked.dictionary,
      decoder: decoder,
      items: items
    };
  }

  /* -------------------------------------------- the load road
   * The adapter, in the twin's shape: fetch a packed store,
   * verify its stamp, refuse whole on mismatch, and hand back
   * the decoded store with expansion at use. */

  function loadPacked(input, options) {
    options = options || {};
    var store = decodeStore(input, options);
    if (options.expectedStamp && store.stamp !== options.expectedStamp) {
      throw new Error("store stamp " + store.stamp + " != expected " +
        options.expectedStamp + "; refused whole");
    }
    return store;
  }

  function fetchStore(url, options) {
    options = options || {};
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("store fetch failed: " + res.status);
      return res.arrayBuffer();
    }).then(function (buf) {
      return loadPacked(new Uint8Array(buf), options);
    });
  }

  return {
    VERSION: VERSION,
    unpackStore: unpackStore,
    decodeStore: decodeStore,
    loadPacked: loadPacked,
    fetchStore: fetchStore,
    makeDecoder: makeDecoder,
    dictionaryStamp: dictionaryStamp,
    crc32: crc32,
    md5hex: md5hex
  };
});
