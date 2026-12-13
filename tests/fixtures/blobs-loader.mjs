"use strict";
/*
 * The resolution hook for the Blobs double: any import of
 * "@netlify/blobs" in this test process resolves to the
 * double standing beside this file, so the function's
 * real entry runs unchanged against it. Registered by
 * the test before the function is imported; the hook
 * lives only in that test's own process.
 */

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "@netlify/blobs") {
    return {
      url: new URL("./blobs-double.mjs", import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
