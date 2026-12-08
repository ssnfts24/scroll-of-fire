"use strict";
/*
 * An in-memory double of the hosted-shop store, with the same
 * shape the Blobs-backed function store carries (Dec 6, 2026).
 * Tests and the SPATT app's local proof server run the real
 * gate handler against this double; nothing here ships to a
 * buyer's or seller's phone, and no real key ever stands in it.
 */

export function createSpattDouble() {
  const texts = new Map();
  const jsons = new Map();
  return {
    async getText(key) { return texts.has(key) ? texts.get(key) : null; },
    async setText(key, value) { texts.set(key, String(value)); },
    async getJSON(key) { return jsons.has(key) ? JSON.parse(JSON.stringify(jsons.get(key))) : null; },
    async setJSON(key, value) { jsons.set(key, JSON.parse(JSON.stringify(value))); },
    _texts: texts,
    _jsons: jsons,
  };
}
