"use strict";

/*
 * Living Search: the packed shard road.
 *
 * The search index also stands in tiny-mark packed form (TMPK,
 * struck by scripts/build-search-index-packed.mjs from the same
 * sealed plain index that stays canonical). One packed shard holds
 * its documents as standing-shape tiny records: a prose record
 * (title, headings, body in the tiny streams) paired with a data
 * record (the addressing fields carried whole in a data block), or
 * one standing block carrying the document's plain JSON, under the
 * codec's per-record pay rule and its search-token gate.
 *
 * This module turns packed bytes back into the plain document
 * shape living-search-core.js consumes. It verifies through the
 * tiny-mark decode road (docs/assets/js/tinymark.js): the packed
 * header stamp, the rebuilt dictionary's stamp, the expected stamp
 * when one is given, and the store CRC all stand checked before a
 * single document is believed, and every document is then checked
 * for shape, area, and count. Any failure at any point refuses the
 * whole shard: decodePackedShard throws, tryDecodePackedShard
 * returns null, and loadShardDocs falls back to the plain shard.
 * A packed shard can narrow nothing and break nothing.
 *
 * Speech law: no line this module speaks carries an em dash.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./tinymark.js"), null);
  } else {
    root.LivingSearchPacked = factory(null, root);
  }
})(typeof self !== "undefined" ? self : this, function (TinyMark, root) {
  var DATA_SUFFIX = "~data";

  /* In the browser the tiny-mark road may load after this module;
   * it is found on the global at use time, never captured early. */
  function tinyMark() {
    return TinyMark || (root && root.TinyMark) || null;
  }

  function fail(message) {
    throw new Error("living-search-packed: " + message);
  }

  /* Packed bytes -> the shard's documents, in index order.
   * options: { stamp, area, count }: every one that is given is
   * enforced; a mismatch refuses the whole shard. */
  function decodePackedShard(input, options) {
    options = options || {};
    var tm = tinyMark();
    if (!tm || typeof tm.loadPacked !== "function") {
      fail("the tiny-mark decode road is not loaded");
    }
    var bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
    var store = tm.loadPacked(bytes, { expectedStamp: options.stamp || undefined });
    var docs = [];
    var pending = null;
    store.items.forEach(function (item) {
      if (item.form === "tiny") {
        if (item.id.slice(-DATA_SUFFIX.length) === DATA_SUFFIX) {
          if (!pending) fail("data record with no prose record before it: " + item.id);
          if (item.id !== pending.i + DATA_SUFFIX) {
            fail("data record " + item.id + " does not pair with " + pending.i);
          }
          if (!item.dataBody) fail("data record carries no data block: " + item.id);
          var data;
          try {
            data = JSON.parse(item.body);
          } catch (err) {
            fail("data block is not JSON for " + pending.i);
          }
          if (!data || typeof data !== "object" || Array.isArray(data)) {
            fail("data block is not a field object for " + pending.i);
          }
          var doc = { i: pending.i, t: pending.t, h: pending.h, b: pending.b };
          Object.keys(data).forEach(function (key) {
            if (key in doc) fail("data block repeats prose field " + key + " for " + pending.i);
            doc[key] = data[key];
          });
          docs.push(doc);
          pending = null;
        } else {
          if (pending) fail("prose record with no data record after it: " + pending.i);
          pending = { i: item.id, t: item.title, h: item.source, b: item.body };
        }
      } else {
        if (pending) fail("standing block interrupts the pair for " + pending.i);
        var plain;
        try {
          plain = JSON.parse(item.standingText);
        } catch (err) {
          fail("standing block is not the plain document JSON");
        }
        docs.push(plain);
      }
    });
    if (pending) fail("the shard ends inside the pair for " + pending.i);
    docs.forEach(function (doc, n) {
      if (!doc || typeof doc !== "object") fail("document " + n + " is not an object");
      if (typeof doc.i !== "string" || typeof doc.t !== "string" ||
          typeof doc.u !== "string" || typeof doc.a !== "string") {
        fail("document " + n + " lacks its standing fields");
      }
      if (typeof doc.h !== "string" || typeof doc.b !== "string") {
        fail("document " + n + " lacks its prose fields");
      }
      if (options.area && doc.a !== options.area) {
        fail("document " + doc.i + " names area " + doc.a + ", not " + options.area);
      }
      if (doc.k !== undefined && !Array.isArray(doc.k)) {
        fail("document " + doc.i + " carries a malformed key list");
      }
    });
    if (options.count != null && docs.length !== options.count) {
      fail("the shard holds " + docs.length + " documents, not " + options.count);
    }
    return docs;
  }

  /* The same road, refusing quietly: null on any refusal. */
  function tryDecodePackedShard(input, options) {
    try {
      return decodePackedShard(input, options);
    } catch (err) {
      return null;
    }
  }

  /* ---------------- the load road (browser and tests) -------- */

  function ownDir() {
    var scripts = (root && root.document && root.document.scripts) || [];
    for (var i = 0; i < scripts.length; i++) {
      var m = /^(.*\/)living-search-packed\.js(?:\?|$)/.exec(scripts[i].src || "");
      if (m) return m[1];
    }
    return "assets/js/";
  }

  var tinyMarkPromise = null;
  function ensureTinyMark() {
    if (tinyMark()) return Promise.resolve();
    if (!root || !root.document) return Promise.reject(new Error("no document for the decode road"));
    if (!tinyMarkPromise) {
      tinyMarkPromise = new Promise(function (resolve, reject) {
        var el = root.document.createElement("script");
        el.src = ownDir() + "tinymark.js";
        el.onload = function () { resolve(); };
        el.onerror = function () { reject(new Error("the tiny-mark decode road did not load")); };
        root.document.head.appendChild(el);
      });
    }
    return tinyMarkPromise;
  }

  function fetchWith(options) {
    return options.fetchImpl || (root && root.fetch) || (typeof fetch !== "undefined" ? fetch : null);
  }

  function fetchJsonRoad(url, options) {
    var f = fetchWith(options);
    if (!f) return Promise.reject(new Error("no fetch for the packed road"));
    return f(url).then(function (res) {
      if (!res.ok) throw new Error("packed fetch failed: " + res.status);
      return res.json();
    });
  }

  function fetchBytes(url, options) {
    var f = fetchWith(options);
    if (!f) return Promise.reject(new Error("no fetch for the packed road"));
    return f(url).then(function (res) {
      if (!res.ok) throw new Error("packed fetch failed: " + res.status);
      return res.arrayBuffer();
    }).then(function (buf) { return new Uint8Array(buf); });
  }

  var manifestByRoot = {};
  function loadManifest(packedRoot, options) {
    if (!manifestByRoot[packedRoot]) {
      manifestByRoot[packedRoot] = fetchJsonRoad(packedRoot + "manifest.json", options)
        .catch(function () { return null; });
    }
    return manifestByRoot[packedRoot];
  }

  function tryPackedShard(options) {
    return ensureTinyMark().then(function () {
      return loadManifest(options.packedRoot, options);
    }).then(function (manifest) {
      var entry = manifest && manifest.shards && manifest.shards[options.area];
      if (!entry) return null;
      return fetchBytes(options.packedRoot + entry.file, options).then(function (bytes) {
        return tryDecodePackedShard(bytes, {
          stamp: manifest.stamp, area: options.area, count: entry.count
        });
      });
    }).catch(function () { return null; });
  }

  /* One shard's documents: packed where the packed manifest lists
   * the area and the shard verifies, the caller's plain road on
   * any refusal. options: { packedRoot, area, plain, fetchImpl }:
   * plain is a function returning a promise of the plain documents,
   * and it is the only road taken when anything packed refuses. */
  function loadShardDocs(options) {
    return tryPackedShard(options).then(function (docs) {
      return docs || options.plain();
    });
  }

  return {
    DATA_SUFFIX: DATA_SUFFIX,
    decodePackedShard: decodePackedShard,
    tryDecodePackedShard: tryDecodePackedShard,
    loadShardDocs: loadShardDocs
  };
});
