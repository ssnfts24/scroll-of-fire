/*
 * spark-library-store.js — the account home's mind store,
 * fetched on first use, never at load.
 *
 * The account Spark's ground is the whole packed library
 * (docs/assets/data/spark-library.tmk, struck by
 * scripts/build-tinymark-stores.mjs from the standing office
 * codec). The loader verifies the store through the
 * tiny-mark decode road (docs/assets/js/tinymark.js) and
 * refuses whole on mismatch: a store that does not verify
 * is never believed, and nothing here falls back to a
 * guessed ground.
 *
 * UNTIL Dec 24, 2026 this module fetched the store the
 * moment account.html loaded — 479,576 bytes on every
 * visit, whether or not anything on the page ever asked
 * for the ground (the Living Site strike's audit named the
 * cure: "the library store on account.html fetched on
 * first use, not at load"). The One Massive Update's
 * website strike lands it: the fetch now stands behind
 * SparkLibraryStore.load(), struck once, on the first ask.
 * A consumer asks, the store loads, and from then on the
 * standing shape holds exactly as before — the decoded
 * store at window.SparkLibraryGround once loaded, a refusal
 * recorded at window.SparkLibraryStoreError and never
 * believed. Nothing on the page pays for the library until
 * something on the page reaches for it.
 */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  var url = "assets/data/spark-library.tmk";
  var loading = null;
  function load() {
    if (loading) return loading;
    if (!window.TinyMark) {
      /* The decode road itself is absent: the same refusal
       * the eager load met, named at the ask instead of at
       * the page's opening. */
      window.SparkLibraryGround = null;
      window.SparkLibraryStoreError = "the tiny-mark decode road does not stand on this page";
      loading = Promise.reject(new Error(window.SparkLibraryStoreError));
      return loading;
    }
    loading = window.TinyMark.fetchStore(url)
      .then(function (store) {
        window.SparkLibraryGround = store;
        return store;
      })
      .catch(function (err) {
        window.SparkLibraryGround = null;
        window.SparkLibraryStoreError = String(err && err.message || err);
        throw err;
      });
    return loading;
  }
  window.SparkLibraryStore = { load: load };
})();
