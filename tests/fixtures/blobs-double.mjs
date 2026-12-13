"use strict";
/*
 * The platform Blobs double for wrapper tests (Dec 12,
 * 2026): stands in for @netlify/blobs where the bench has
 * no platform package, so a function's REAL entry can be
 * imported and driven whole. Every store name asked for
 * is recorded as it is asked — a wrapper composing the
 * wrong store name is caught by name, not by inference.
 * One in-memory keeping backs every store handed out;
 * the test seeds and reads it through __testState.
 */

const backing = new Map();
const storeNames = [];

const rawStore = {
  async get(key) {
    const v = backing.get(key);
    return v === undefined ? null : JSON.parse(v);
  },
  async set(key, value) { backing.set(key, String(value)); },
  async setJSON(key, value) { backing.set(key, JSON.stringify(value)); },
};

export function getStore(opts) {
  storeNames.push(opts && opts.name);
  return rawStore;
}

export const __testState = { backing, storeNames };
