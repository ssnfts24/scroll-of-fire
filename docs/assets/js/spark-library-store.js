/*
 * spark-library-store.js — the account home's mind store load.
 *
 * The account Spark's ground is the whole packed library
 * (docs/assets/data/spark-library.tmk, struck by
 * scripts/build-tinymark-stores.mjs from the standing office
 * codec). This loader fetches the packed store at runtime,
 * verifies its dictionary stamp through the tiny-mark decode
 * road (docs/assets/js/tinymark.js), and refuses whole on
 * mismatch: a store that does not verify is never believed, and
 * nothing here falls back to a guessed ground.
 *
 * The decoded store stands at window.SparkLibraryStore (a
 * promise) and, once loaded, at window.SparkLibraryGround:
 * expansion to plain words happens at use, through the store's
 * own decoder, never ahead of need.
 */
(function () {
  "use strict";
  if (typeof window === "undefined" || !window.TinyMark) return;
  var url = "assets/data/spark-library.tmk";
  window.SparkLibraryStore = window.TinyMark.fetchStore(url)
    .then(function (store) {
      window.SparkLibraryGround = store;
      return store;
    })
    .catch(function (err) {
      window.SparkLibraryGround = null;
      window.SparkLibraryStoreError = String(err && err.message || err);
      throw err;
    });
})();
