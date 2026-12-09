"use strict";

const test =
  require("node:test");

const assert =
  require("node:assert/strict");

const fs =
  require("node:fs");

const path =
  require("node:path");

const root =
  path.resolve(
    __dirname,
    ".."
  );

function read(rel) {
  return fs.readFileSync(
    path.join(
      root,
      rel
    ),
    "utf8"
  );
}

const HTML =
  read(
    "docs/index.html"
  );

const CSS =
  read(
    "docs/assets/css/home-living-interface.css"
  );

const JS =
  read(
    "docs/assets/js/home-living-interface.js"
  );

const HOME_SPHERE =
  read(
    "docs/assets/js/home-observatory-instrument.js"
  );

const SW =
  read(
    "docs/service-worker.js"
  );

test(
  "the front door carries no miniature instrument — the canonical Sphere stands in its room (M10)",
  () => {
    assert.ok(!HTML.includes("data-home-live-root"), "no home instrument root on the slim door");
    const sphere = read("docs/living-time-sphere.html");
    assert.match(sphere, /assets\/js\/sphere\/living-time-sphere-model\.js/, "the canonical instrument stands on the Sphere page");
    assert.match(HTML, /<a class="front-road" href="\.\/living-time-sphere\.html\?view=today&amp;marker=today&amp;source=home">/, "the See Today road leads to it");
  }
);

test(
  "the door's temporal surface is the one live day line (M10)",
  () => {
    assert.match(HTML, /data-ambient-coordinate/, "the day line reads live from the calendar");
    assert.ok(!HTML.includes("home-temporal-console"), "no temporal console on the door");
  }
);

test(
  "no projection dock on the door — one temporal authority, in its room (M10)",
  () => {
    assert.ok(!HTML.includes("home-projection-dock"), "no projection dock on the slim door");
    assert.match(HTML, /data-ambient-pattern/, "the day line is the door's only temporal telling");
  }
);

test(
  "homepage continuity reads existing CodexMemory rather than creating storage",
  () => {
    assert.match(
      JS,
      /CodexMemory/
    );

    assert.match(
      JS,
      /getSevenDaySummary/
    );

    assert.match(
      JS,
      /getChangesSinceLastVisit/
    );

    assert.doesNotMatch(
      JS,
      /localStorage\.setItem/
    );

    assert.doesNotMatch(
      JS,
      /indexedDB\.open/
    );
  }
);

test(
  "homepage preserves instrument runtime and progressive renderer",
  () => {
    assert.match(
      HOME_SPHERE,
      /runtimeProfile:\s*"instrument"/
    );

    assert.match(
      HOME_SPHERE,
      /renderer:\s*"auto"/
    );

    assert.match(
      HOME_SPHERE,
      /IntersectionObserver/
    );

    assert.match(
      HOME_SPHERE,
      /\.suspend\?\.\(\)/
    );
  }
);

test(
  "physical touch devices receive deliberate homepage composition",
  () => {
    assert.match(
      CSS,
      /@media \(pointer: coarse\), \(hover: none\)/
    );

    assert.match(
      CSS,
      /\.home-temporal-console/
    );

    assert.match(
      CSS,
      /\.home-projection-dock/
    );
  }
);

test(
  "the home instrument's assets no longer load at the door (M10)",
  () => {
    assert.ok(!HTML.includes("home-observatory-instrument.js"), "the observatory engine does not load on the slim door");
    assert.ok(!HTML.includes("home-living-interface.css"), "the observatory sheet does not load on the slim door");
  }
);

test(
  "Living Home assets are cached by service worker",
  () => {
    assert.match(
      SW,
      /home-living-interface\.css/
    );

    assert.match(
      SW,
      /home-living-interface\.js/
    );
  }
);

test(
  "homepage interface retains reduced motion support",
  () => {
    assert.match(
      CSS,
      /prefers-reduced-motion:\s*reduce/
    );
  }
);
