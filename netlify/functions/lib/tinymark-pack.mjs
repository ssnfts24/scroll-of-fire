/* The tiny-mark packed road for the SPATT publish press
 * (v10.25, Aaron's word, Dec 12, 2026: "Use our new language
 * to fix this").
 *
 * The app packs the shop page in the tiny-mark packed form
 * (TMPK, format 1 — the standing packed form whose machinery
 * stands in ~/workspace/spark-shorthand/tinymark_pack.py)
 * before sending; this module is the gate's side of that road,
 * written from the format's own spec:
 *
 *   header   "TMPK" + version + 8-char dictionary stamp +
 *            CRC-32 (big-endian) of the whole plain store text
 *   X chars  count + code points (the publish road carries none)
 *   dictionary section: front-coded word lists under the
 *            adaptive byte skin; the rebuilt dictionary must
 *            re-derive the header stamp or the pack is refused
 *   model    true symbol counts in canon order (the publish
 *            road's are all zero: a page is standing text, it
 *            carries no tiny records)
 *   records  one tag per block; the publish road carries
 *            standing references (tag 2) only — a packed or
 *            raw tiny record in a page pack is refused whole
 *   standing one adaptive-coded byte stream, sliced by the
 *            stored block lengths; the blocks joined by blank
 *            lines plus a final newline are the store text,
 *            and the CRC is checked over exactly that text
 *            before anything is believed.
 *
 * The adaptive byte model is the format's order-0 model
 * (counts start at 1 per byte, rescale by halving at a total
 * of 2^14). Encoder and decoder walk identical updates; the
 * cumulative counts here are kept in a Fenwick tree, which
 * yields the identical integers the plain rebuild yields,
 * faster. The cross-proof stands in the battery: a pack made
 * by the Python road unpacks here byte for byte, and a pack
 * made here unpacks on the Python road byte for byte.
 *
 * The publish envelope is { v: 1, stamp, plainBytes, data }:
 * data is the base64 of the TMPK pack; plainBytes is the
 * page's own UTF-8 byte length. The pack's store text is the
 * page plus one trailing newline when the page does not end
 * with one (the store form ends with a newline by its own
 * law); the gate recovers the page exactly by that count,
 * so the served page stays byte for byte what the app
 * composed. */

export const TINYMARK_STAMP = 'aab97673';
const FORMAT_VERSION = 1;

/* The standing dictionary's coded section, a constant of the
 * language at this stamp (plain 37,110 bytes, coded 22,367;
 * sha256 of the coded bytes
 * 76163c44373500d569f0a00853f4c90be688db8eab1aad4914f9e276d51e4ac7).
 * The gate rebuilds the dictionary from these bytes on every
 * unpack and re-derives the stamp, so a wrong constant fails
 * whole, never silently. */
export const TINYMARK_DICT_PLAIN_LEN = 37110;
export const TINYMARK_DICT_CODED_B64 =
  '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';
/* The canon the model section is counted over, for the
 * standing dictionary with no X chars: 358 symbols from the
 * format's fixed tables plus one per atom word (23) and one
 * per molecule word (5,161) in the dictionary = 5,542. The
 * unpacker derives it from the rebuilt dictionary the same
 * way; this constant is the encoder's share. */
const CANON_FIXED = 358;

/* -------------------------------------------------- varints */

function wVarint(out, n) {
  do {
    let b = n % 128;
    n = Math.floor(n / 128);
    if (n) b |= 0x80;
    out.push(b);
  } while (n);
}

class Reader {
  constructor(data, pos = 0) { this.d = data; this.i = pos; }
  varint() {
    let n = 0, shift = 0;
    for (;;) {
      if (this.i >= this.d.length) throw new Error('pack ends early');
      const b = this.d[this.i++];
      n += (b & 0x7f) * Math.pow(2, shift);
      if (!(b & 0x80)) return n;
      shift += 7;
      if (shift > 63) throw new Error('varint too long');
    }
  }
  bytes(n) {
    if (this.i + n > this.d.length) throw new Error('pack ends early');
    const out = this.d.subarray(this.i, this.i + n);
    this.i += n;
    return out;
  }
  done() { return this.i === this.d.length; }
}

/* ---------------------------------------------------- crc32 */

const CRC_TABLE = (() => {
  const t = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t.push(c >>> 0);
  }
  return t;
})();

export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = (CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)) >>> 0;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/* ------------------------------------------------------ md5 */
/* The dictionary stamp is an MD5 over the canonical JSON of
 * the three maps; written out so the stamp can be re-derived
 * here and compared, exactly as the format's own road does. */

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
];
const MD5_K = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);

export function md5hex(bytes) {
  const msg = Array.from(bytes);
  const bitLen = msg.length * 8;
  msg.push(0x80);
  while (msg.length % 64 !== 56) msg.push(0);
  const lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296) >>> 0;
  for (let b = 0; b < 4; b++) msg.push((lo >>> (8 * b)) & 0xff);
  for (let b = 0; b < 4; b++) msg.push((hi >>> (8 * b)) & 0xff);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const rol = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
  for (let off = 0; off < msg.length; off += 64) {
    const M = [];
    for (let w = 0; w < 16; w++) {
      M.push((msg[off + 4 * w] | (msg[off + 4 * w + 1] << 8) |
        (msg[off + 4 * w + 2] << 16) | (msg[off + 4 * w + 3] << 24)) >>> 0);
    }
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const tmp = D;
      D = C; C = B;
      B = (B + rol((A + F + MD5_K[i] + M[g]) >>> 0, MD5_S[i])) >>> 0;
      A = tmp;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const hexLE = (x) => {
    let s = '';
    for (let i = 0; i < 4; i++) s += ('0' + ((x >>> (8 * i)) & 0xff).toString(16)).slice(-2);
    return s;
  };
  return hexLE(a0) + hexLE(b0) + hexLE(c0) + hexLE(d0);
}

/* ------------------------------------------- the range coder */

const TOP = 1n << 32n, HALF = 1n << 31n, QUARTER = 1n << 30n, MASK = TOP - 1n;

class RangeEncoder {
  constructor() {
    this.low = 0n; this.high = MASK; this.pending = 0;
    this.buf = []; this.acc = 0; this.nbits = 0;
  }
  _bit(b) {
    this.acc = (this.acc << 1) | b;
    this.nbits += 1;
    if (this.nbits === 8) { this.buf.push(this.acc); this.acc = 0; this.nbits = 0; }
  }
  _emit(b) {
    this._bit(b);
    while (this.pending) { this._bit(1 - b); this.pending -= 1; }
  }
  encode(cumLo, cumHi, total) {
    const rng = this.high - this.low + 1n;
    this.high = this.low + (rng * cumHi) / total - 1n;
    this.low = this.low + (rng * cumLo) / total;
    for (;;) {
      if (this.high < HALF) this._emit(0);
      else if (this.low >= HALF) {
        this._emit(1); this.low -= HALF; this.high -= HALF;
      } else if (this.low >= QUARTER && this.high < 3n * QUARTER) {
        this.pending += 1; this.low -= QUARTER; this.high -= QUARTER;
      } else break;
      this.low = (this.low << 1n) & MASK;
      this.high = ((this.high << 1n) + 1n) & MASK;
    }
  }
  finish() {
    this.pending += 1;
    this._emit(this.low < QUARTER ? 0 : 1);
    if (this.nbits) { this.buf.push(this.acc << (8 - this.nbits)); this.acc = 0; this.nbits = 0; }
    return Uint8Array.from(this.buf);
  }
}

class RangeDecoder {
  constructor(data) {
    this.low = 0n; this.high = MASK; this.data = data; this.bitpos = 0;
    this.value = 0n;
    for (let i = 0; i < 32; i++) this.value = (this.value << 1n) | BigInt(this._nextBit());
  }
  _nextBit() {
    const byteI = this.bitpos >> 3;
    if (byteI >= this.data.length) { this.bitpos += 1; return 0; }
    const b = (this.data[byteI] >> (7 - (this.bitpos & 7))) & 1;
    this.bitpos += 1;
    return b;
  }
  /* cumAt(s) gives the cumulative start of symbol s; total is
   * the model's total. Finds the symbol whose span holds the
   * coded value, exactly as the format's bisect does. */
  decode(cumAt, total) {
    const rng = this.high - this.low + 1n;
    const c = ((this.value - this.low + 1n) * total - 1n) / rng;
    let lo = 0, hi = 256;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumAt(mid) <= c) lo = mid; else hi = mid - 1;
    }
    const s = lo;
    const cumLo = cumAt(s), cumHi = cumAt(s + 1);
    this.high = this.low + (rng * cumHi) / total - 1n;
    this.low = this.low + (rng * cumLo) / total;
    for (;;) {
      if (this.high < HALF) { /* nothing */ }
      else if (this.low >= HALF) { this.low -= HALF; this.high -= HALF; this.value -= HALF; }
      else if (this.low >= QUARTER && this.high < 3n * QUARTER) {
        this.low -= QUARTER; this.high -= QUARTER; this.value -= QUARTER;
      } else break;
      this.low = (this.low << 1n) & MASK;
      this.high = ((this.high << 1n) + 1n) & MASK;
      this.value = ((this.value << 1n) & MASK) | BigInt(this._nextBit());
    }
    return s;
  }
}

/* --------------------------------- the adaptive byte model
 * Counts start at 1 for every byte; after each symbol the
 * count grows by one, and at a total of 2^14 every count is
 * halved (never below 1) — encoder and decoder walk these
 * identical updates. The cumulative counts ride a Fenwick
 * tree: prefix sums identical to the plain rebuild. */

class AdaptiveByteModel {
  constructor() {
    this.counts = new Array(257).fill(1); // 1-based by symbol+1
    this.total = 256;
    this._rebuildTree();
  }
  _rebuildTree() {
    this.tree = new Array(257).fill(0);
    for (let i = 1; i <= 256; i++) {
      this.tree[i] += this.counts[i];
      const j = i + (i & -i);
      if (j <= 256) this.tree[j] += this.tree[i];
    }
  }
  _add(sym, delta) {
    for (let i = sym + 1; i <= 256; i += i & -i) this.tree[i] += delta;
  }
  /* cumulative start of symbol s = sum of counts[0..s-1] */
  cumAt(s) {
    let acc = 0;
    for (let i = s; i > 0; i -= i & -i) acc += this.tree[i];
    return acc;
  }
  countOf(b) { return this.counts[b + 1]; }
  update(b) {
    this.counts[b + 1] += 1;
    this._add(b, 1);
    this.total += 1;
    if (this.total >= (1 << 14)) {
      let sum = 0;
      for (let i = 1; i <= 256; i++) {
        this.counts[i] = Math.max(1, this.counts[i] >> 1);
        sum += this.counts[i];
      }
      this.total = sum;
      this._rebuildTree();
    }
  }
  encode(enc, b) {
    const lo = this.cumAt(b);
    enc.encode(BigInt(lo), BigInt(lo + this.countOf(b)), BigInt(this.total));
    this.update(b);
  }
  decode(dec) {
    const s = dec.decode((i) => BigInt(this.cumAt(i)), BigInt(this.total));
    this.update(s);
    return s;
  }
}

export function adaptiveEncode(data) {
  const enc = new RangeEncoder();
  const model = new AdaptiveByteModel();
  for (let i = 0; i < data.length; i++) model.encode(enc, data[i]);
  return enc.finish();
}

export function adaptiveDecode(data, plainLen) {
  const dec = new RangeDecoder(data);
  const model = new AdaptiveByteModel();
  const out = new Uint8Array(plainLen);
  for (let i = 0; i < plainLen; i++) out[i] = model.decode(dec);
  return out;
}

/* ------------------------------------------------ dictionary */

const PARTICLE_GLYPHS = [
  '@', '#', "'", '(', ')', '!', '?', '+', '=', '>', '<',
  'B', 'd', 'h', 'k', 's', 'w', 'i', 'u', 'g', 'r', 'v',
  'x', 'o', 'j', 'b', 't', 'q', 'e', 'y', 'z', 'p', 'A',
  'N', 'O', 'M', '*', 'G', 'H', 'K', 'P'
];
const ATOM_POOL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
  .split('').filter((c) => !PARTICLE_GLYPHS.includes(c));
const LABEL_CODES = ['~F', '~T', '~R', '~C', '~S', '~L', '~D', '~X', '~Q'];
const MOL_SECOND = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function canonicalMolCodes() {
  const codes = [];
  for (const a of '01234') for (const b of MOL_SECOND) codes.push(a + b);
  for (const a of '56789') for (const b of MOL_SECOND) for (const c of MOL_SECOND) codes.push(a + b + c);
  return codes;
}

function frontDecode(data, n) {
  const r = new Reader(data);
  const words = [];
  let prev = '';
  const dec = new TextDecoder('utf-8');
  for (let i = 0; i < n; i++) {
    const k = r.varint();
    const ln = r.varint();
    const suffix = dec.decode(r.bytes(ln));
    const w = prev.slice(0, k) + suffix;
    words.push(w);
    prev = w;
  }
  return words;
}

/* Python json.dumps over flat string maps: keys sorted by
 * code point, ", " and ": " separators, ASCII escaping. */
function pyJsonString(s) {
  let out = '"';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], code = s.charCodeAt(i);
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\b') out += '\\b';
    else if (ch === '\f') out += '\\f';
    else if (code < 0x20 || code > 0x7e) out += '\\u' + ('0000' + code.toString(16)).slice(-4);
    else out += ch;
  }
  return out + '"';
}
function pyJsonFlatMap(map) {
  const keys = Object.keys(map).sort();
  return '{' + keys.map((k) => pyJsonString(k) + ': ' + pyJsonString(String(map[k]))).join(', ') + '}';
}
function dictionaryStamp(atoms, molecules, labels) {
  const canon = '{"atoms": ' + pyJsonFlatMap(atoms) +
    ', "labels": ' + pyJsonFlatMap(labels) +
    ', "molecules": ' + pyJsonFlatMap(molecules) + '}';
  return md5hex(new TextEncoder().encode(canon)).slice(0, 8);
}

function unpackDictionary(coded, plainLen) {
  const payload = adaptiveDecode(coded, plainLen);
  const r = new Reader(payload);
  const nMol = r.varint();
  const nAtom = r.varint();
  const nLab = r.varint();
  const labIdx = [];
  for (let i = 0; i < nLab; i++) labIdx.push(r.varint());
  const words = frontDecode(payload.subarray(r.i), nMol + nAtom + nLab);
  const molWords = words.slice(0, nMol);
  const atomWords = words.slice(nMol, nMol + nAtom);
  const labelNames = words.slice(nMol + nAtom);
  const atoms = {}, molecules = {}, labels = {};
  atomWords.forEach((w, i) => { atoms[w] = ATOM_POOL[i]; });
  const codes = canonicalMolCodes();
  molWords.forEach((w, i) => { molecules[w] = codes[i]; });
  labelNames.forEach((name, i) => { labels[name] = LABEL_CODES[labIdx[i]]; });
  return { atoms, molecules, labels, stamp: dictionaryStamp(atoms, molecules, labels), nMol, nAtom };
}

/* ------------------------------------------------ the unpack
 * Packed bytes -> the exact store text. Verifies the header
 * stamp, the rebuilt dictionary's stamp, and the store's
 * CRC-32 before returning anything; refuses whole on any
 * mismatch. The publish road carries standing blocks only:
 * a packed or raw tiny record is refused, never decoded
 * into a page. */

export function unpackStore(input) {
  const data = input instanceof Uint8Array ? input : new Uint8Array(input);
  const dec = new TextDecoder('utf-8');
  if (data.length < 17 || dec.decode(data.subarray(0, 4)) !== 'TMPK') {
    throw new Error('not a packed tiny-mark store');
  }
  if (data[4] !== FORMAT_VERSION) throw new Error('packed format version not understood');
  const stamp = dec.decode(data.subarray(5, 13));
  const crcExpected = ((data[13] << 24) | (data[14] << 16) | (data[15] << 8) | data[16]) >>> 0;
  const r = new Reader(data, 17);
  const nX = r.varint();
  for (let i = 0; i < nX; i++) r.varint(); // X chars: walked, unused on this road
  const dictPlainLen = r.varint();
  const dictCodedLen = r.varint();
  const dict = unpackDictionary(r.bytes(dictCodedLen), dictPlainLen);
  if (dict.stamp !== stamp) {
    throw new Error('rebuilt dictionary stamp ' + dict.stamp + ' != header ' + stamp + '; refused whole');
  }
  const modelLen = r.varint();
  const modelAt = r.i;
  const canonLen = CANON_FIXED + dict.nAtom + dict.nMol + nX;
  const mr = new Reader(data, modelAt);
  for (let ci = 0; ci < canonLen; ci++) mr.varint();
  if (mr.i !== modelAt + modelLen) throw new Error('model section length mismatch');
  r.i = mr.i;
  const n = r.varint();
  const tags = [];
  for (let bi = 0; bi < n; bi++) {
    const tag = r.varint();
    if (tag !== 2) throw new Error('a page pack carries standing text only; refused whole');
    tags.push(tag);
  }
  const nStanding = r.varint();
  if (nStanding !== n) throw new Error('standing section count mismatch');
  const lengths = [];
  for (let i = 0; i < nStanding; i++) lengths.push(r.varint());
  const codedLen = r.varint();
  const coded = r.bytes(codedLen);
  const plainLen = lengths.reduce((a, b) => a + b, 0);
  const plain = adaptiveDecode(coded, plainLen);
  const blocks = [];
  let pos = 0;
  lengths.forEach((len) => {
    blocks.push(dec.decode(plain.subarray(pos, pos + len)));
    pos += len;
  });
  if (!r.done()) throw new Error('trailing bytes in packed store');
  const text = blocks.join('\n\n') + '\n';
  if (crc32(new TextEncoder().encode(text)) !== crcExpected) {
    throw new Error('store CRC mismatch; refused whole');
  }
  return { stamp, text };
}

/* ------------------------------------------------- the pack
 * Standing text -> TMPK bytes, the encoder's half. The
 * dictionary section rides as the standing constant above;
 * the model section is the canon's zero counts (a page pack
 * carries no tiny records), each a single zero varint,
 * length-prefixed as the format stands. */

export function packStoreText(text) {
  const enc = new TextEncoder();
  const storeBytes = enc.encode(text);
  const body = text.endsWith('\n') ? text.slice(0, -1) : text;
  const blocks = body ? body.split('\n\n') : [];
  const blockBytes = blocks.map((b) => enc.encode(b));
  const standingPlain = new Uint8Array(blockBytes.reduce((a, b) => a + b.length, 0));
  {
    let p = 0;
    blockBytes.forEach((bb) => { standingPlain.set(bb, p); p += bb.length; });
  }
  const standingCoded = adaptiveEncode(standingPlain);
  const dictCoded = Uint8Array.from(Buffer.from(TINYMARK_DICT_CODED_B64, 'base64'));
  const canonLen = CANON_FIXED + 23 + 5161; // the standing dictionary's atom + molecule words
  const out = [];
  const pushBytes = (bs) => { for (let i = 0; i < bs.length; i++) out.push(bs[i]); };
  pushBytes(enc.encode('TMPK'));
  out.push(FORMAT_VERSION);
  pushBytes(enc.encode(TINYMARK_STAMP));
  const crc = crc32(storeBytes);
  out.push((crc >>> 24) & 0xff, (crc >>> 16) & 0xff, (crc >>> 8) & 0xff, crc & 0xff);
  wVarint(out, 0); // no X chars
  wVarint(out, TINYMARK_DICT_PLAIN_LEN);
  wVarint(out, dictCoded.length);
  pushBytes(dictCoded);
  wVarint(out, canonLen); // model length: one zero varint per canon symbol
  for (let i = 0; i < canonLen; i++) out.push(0);
  wVarint(out, blocks.length);
  blocks.forEach(() => wVarint(out, 2));
  wVarint(out, blocks.length);
  blockBytes.forEach((bb) => wVarint(out, bb.length));
  wVarint(out, standingCoded.length);
  pushBytes(standingCoded);
  return Uint8Array.from(out);
}

/* --------------------------------------- the publish envelope */

export function packPublishPage(html) {
  const storeText = html.endsWith('\n') ? html : html + '\n';
  const pack = packStoreText(storeText);
  return {
    v: 1,
    stamp: TINYMARK_STAMP,
    plainBytes: new TextEncoder().encode(html).length,
    data: Buffer.from(pack).toString('base64')
  };
}

const PACK_REFUSAL = 'That page arrived packed in the tiny-mark form, but the pack did not check out, so nothing was published. Nothing was changed. Publish again and the page will be packed fresh.';

/* The gate's door for the packed publish: any fault at all
 * (shape, stamp, dictionary, CRC, length) refuses the whole
 * pack with one plain answer; a sound pack hands back the
 * page exactly as composed, and the standing publish checks
 * run on it unchanged. */
export function unpackPublishPack(packed) {
  try {
    if (!packed || typeof packed !== 'object') throw new Error('no pack');
    if (packed.v !== 1 || packed.stamp !== TINYMARK_STAMP) throw new Error('stamp refused');
    if (!Number.isInteger(packed.plainBytes) || packed.plainBytes < 0) throw new Error('length refused');
    if (typeof packed.data !== 'string' || packed.data.length % 4 !== 0 ||
        !/^[A-Za-z0-9+/]*={0,2}$/.test(packed.data)) throw new Error('pack shape refused');
    const bytes = Uint8Array.from(Buffer.from(packed.data, 'base64'));
    const { stamp, text } = unpackStore(bytes);
    if (stamp !== TINYMARK_STAMP) throw new Error('stamp refused');
    const storeBytes = new TextEncoder().encode(text);
    let html = text;
    if (storeBytes.length === packed.plainBytes + 1) {
      if (!text.endsWith('\n')) throw new Error('length refused');
      html = text.slice(0, -1);
    } else if (storeBytes.length !== packed.plainBytes) {
      throw new Error('length refused');
    }
    if (new TextEncoder().encode(html).length !== packed.plainBytes) throw new Error('length refused');
    return { ok: true, html };
  } catch (e) {
    return { ok: false, words: PACK_REFUSAL };
  }
}
