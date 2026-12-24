/*
 * packed-data.js: the packed road for the site's data layer.
 *
 * The site's large generated data files (docs/assets/data/*.json)
 * also stand in packed tiny-mark form (docs/assets/data-packed/
 * <name>.tmk, struck by scripts/build-packed-data.mjs from the
 * plain files, which stay canonical). This loader is the client
 * half of that road, in the living-search-packed.js shape:
 *
 *   CodexPackedData.fetch(plainUrl) -> Promise<Response>
 *     tries the packed form first: fetch the .tmk, unpack it
 *     through the standing decode road (docs/assets/js/
 *     tinymark.js, loaded on demand), rebuild the exact JSON
 *     value, and hand back a real Response carrying it. ANY
 *     refusal along the way (no packed form for this file, a
 *     stamp or CRC mismatch, a decode error) falls back to a
 *     plain fetch of the canonical JSON, so a visitor with the
 *     packed road blocked still gets the site whole.
 *   CodexPackedData.load(plainUrl) -> Promise<value>
 *
 * Reconstruction is byte-exact by construction: a string field
 * rides a tiny-mark prose stream only when it already stands in
 * the codec's canonical form (so the stream returns it
 * unchanged); every other value rides a data block whole. The
 * generator proves the round trip item by item before a packed
 * file is written, and the packed store itself refuses whole on
 * a stamp or CRC mismatch at unpack.
 *
 * Only the surfaces the generator struck are attempted; any
 * other data URL goes straight to the plain road.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CodexPackedData = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* The surfaces scripts/build-packed-data.mjs strikes. A name
   * absent here is never attempted packed. */
  var SURFACES = {
    "one-word-words": 1,
    "codex-updates": 1,
    "spark-goods": 1,
    "documentation-hub": 1,
    "link-graph": 1,
    "farm-garden-teaching": 1,
    "codex-story": 1
  };

  function surfaceOf(url) {
    var m = /\/assets\/data\/([a-z0-9-]+)\.json(?:[?#].*)?$/.exec(url) ||
            /^assets\/data\/([a-z0-9-]+)\.json(?:[?#].*)?$/.exec(url);
    return m && SURFACES[m[1]] ? m[1] : null;
  }

  function packedUrl(url, name) {
    return url.replace(/\/assets\/data\/[a-z0-9-]+\.json/, "/assets/data-packed/" + name + ".tmk")
              .replace(/^assets\/data\/[a-z0-9-]+\.json/, "assets/data-packed/" + name + ".tmk");
  }

  /* ------------------------------------------- reconstruction
   * Pure: decoded store items (tinymark.js decodeStore output)
   * -> the exact JSON value the plain file carries. Exported
   * for the generator's --check and the test battery. */
  function reconstruct(items, name) {
    var skeleton = null, listKey = null, isRootList = false, isDict = false, isRootRecord = false;
    var byIndex = {}, order = [];
    items.forEach(function (it) {
      if (it.form === "standing") {
        var idxS = order.length;
        byIndex[idxS] = JSON.parse(it.standingText);
        order.push(idxS);
        return;
      }
      var id = it.id || "";
      if (id === name + "~root") {
        skeleton = JSON.parse(it.body);
        listKey = skeleton.__list__ || null;
        isRootList = !!skeleton.__root_list__;
        isDict = !!skeleton.__dict__;
        isRootRecord = !!skeleton.__root_record__;
        delete skeleton.__list__; delete skeleton.__root_list__; delete skeleton.__dict__; delete skeleton.__root_record__;
        return;
      }
      var m = new RegExp("^" + name.replace(/[-]/g, "\\-") + "-(\\d+)(?:~(.+))?$").exec(id);
      if (!m) throw new Error("packed-data: unrecognised record id " + id);
      var idx = Number(m[1]);
      if (m[2] !== undefined) {
        /* a prose field record for item idx */
        if (!byIndex[idx]) byIndex[idx] = { __prose__: {} };
        if (!byIndex[idx].__prose__) byIndex[idx].__prose__ = {};
        byIndex[idx].__prose__[m[2]] = it.body;
      } else {
        if (!it.dataBody) throw new Error("packed-data: item record without data body: " + id);
        var rest = JSON.parse(it.body);
        if (byIndex[idx] && byIndex[idx].__prose__) rest.__prose__ = byIndex[idx].__prose__;
        byIndex[idx] = rest;
        order.push(idx);
      }
    });
    if (!skeleton && !isRootList) throw new Error("packed-data: no root record for " + name);
    order.sort(function (a, b) { return a - b; });
    var list = order.map(function (idx) {
      var item = byIndex[idx];
      var prose = item && item.__prose__;
      if (prose) {
        delete item.__prose__;
        (item.__p__ || []).forEach(function (path) {
          var parts = path.split(".");
          var node = item;
          for (var i = 0; i < parts.length - 1; i++) node = node[parts[i]];
          if (prose[path] === undefined) throw new Error("packed-data: missing prose field " + path);
          node[parts[parts.length - 1]] = prose[path];
        });
        delete item.__p__;
      }
      return item;
    });
    if (isRootList) return list;
    if (isRootRecord) return list[0];
    if (isDict) {
      var pages = {};
      list.forEach(function (item) {
        var key = item.__key__;
        delete item.__key__;
        pages[key] = item;
      });
      skeleton[listKey] = pages;
      return skeleton;
    }
    skeleton[listKey] = list;
    return skeleton;
  }

  /* --------------------------------------------- tinymark load
   * The decode road loads on demand, as living-search-packed.js
   * loads it: a script tag beside this file. */
  var tinymarkPromise = null;
  function loadTinymark() {
    if (typeof window === "undefined") return Promise.reject(new Error("no window"));
    if (window.TinyMark) return Promise.resolve(window.TinyMark);
    if (tinymarkPromise) return tinymarkPromise;
    tinymarkPromise = new Promise(function (resolve, reject) {
      var here = document.currentScript && document.currentScript.src;
      if (!here) {
        var tags = document.getElementsByTagName("script");
        for (var i = 0; i < tags.length; i++) {
          if (/packed-data\.js/.test(tags[i].src || "")) { here = tags[i].src; break; }
        }
      }
      if (!here) { reject(new Error("packed-data: cannot locate own script")); return; }
      var el = document.createElement("script");
      el.src = here.replace(/packed-data\.js(?:[?#].*)?$/, "tinymark.js");
      el.onload = function () {
        if (window.TinyMark) resolve(window.TinyMark);
        else reject(new Error("packed-data: tinymark road did not stand"));
      };
      el.onerror = function () { reject(new Error("packed-data: tinymark road failed to load")); };
      document.head.appendChild(el);
    });
    return tinymarkPromise;
  }

  function nativeFetch(url, opts) {
    return fetch(url, opts);
  }

  function packedFetch(url, opts) {
    var name = typeof url === "string" ? surfaceOf(url) : null;
    if (!name || typeof window === "undefined") return nativeFetch(url, opts);
    var purl = packedUrl(url, name);
    return loadTinymark()
      .then(function () {
        return fetch(purl, { credentials: "same-origin" });
      })
      .then(function (res) {
        if (!res.ok) throw new Error("packed-data: no packed form (" + res.status + ")");
        return res.arrayBuffer();
      })
      .then(function (buf) {
        var store = window.TinyMark.decodeStore(buf);
        var value = reconstruct(store.items, name);
        return new Response(JSON.stringify(value), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      })
      .catch(function () { return nativeFetch(url, opts); });
  }

  function load(url, opts) {
    return packedFetch(url, opts).then(function (res) {
      if (!res.ok) throw new Error("packed-data: HTTP " + res.status + " for " + url);
      return res.json();
    });
  }

  return {
    SURFACES: SURFACES,
    reconstruct: reconstruct,
    fetch: packedFetch,
    load: load
  };
});
