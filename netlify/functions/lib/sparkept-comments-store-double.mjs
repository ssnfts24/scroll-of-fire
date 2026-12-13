"use strict";
/*
 * An in-memory double of the Sparkept comments store, with
 * the same shape the Blobs-backed function store carries
 * (Dec 12, 2026), in the manner of the wait list's double.
 * Tests run the real comments handler against this double;
 * nothing here ships to a visitor's phone, and no real name
 * or words ever stand in it.
 */

export function createCommentsDouble() {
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
