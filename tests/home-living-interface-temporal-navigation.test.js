"use strict";

const test =
  require("node:test");

const assert =
  require("node:assert/strict");

const fs =
  require("node:fs");

function read(path) {
  return fs.readFileSync(
    path,
    "utf8"
  );
}

const HTML =
  read(
    "docs/index.html"
  );

const HOME =
  read(
    "docs/assets/js/home-observatory-instrument.js"
  );

const UI =
  read(
    "docs/assets/js/home-living-interface.js"
  );

const CSS =
  read(
    "docs/assets/css/home-living-interface.css"
  );

test(
  "the door carries no scrubber — time travel stands in the Sphere room (M10)",
  () => {
    assert.ok(!HTML.includes("home-pattern-day-scrubber"), "no scrubber on the slim door");
    assert.match(HTML, /<a class="front-road" href="\.\/living-time-sphere\.html\?view=today&amp;marker=today&amp;source=home">/, "the road to the instrument stands");
  }
);

test(
  "homepage Sphere controller exposes temporal navigation without owning calendar math",
  () => {
    assert.match(
      HOME,
      /selectPatternDay/
    );

    assert.match(
      HOME,
      /shiftPatternDay/
    );

    assert.match(
      HOME,
      /returnToday/
    );

    assert.match(
      HOME,
      /activeMount\.refresh/
    );

    assert.doesNotMatch(
      HOME,
      /new Date\([^)]*\)\.setDate/
    );
  }
);

test(
  "Pattern day navigation wraps inside canonical 364-day counted field",
  () => {
    assert.match(
      HOME,
      /%\s*364/
    );

    assert.match(
      HOME,
      /Math\.min\(\s*364/
    );
  }
);

test(
  "the door's one temporal link is the Sphere road itself (M10)",
  () => {
    assert.ok(!HTML.includes("data-home-projection"), "no projection links on the door");
  }
);

test(
  "page depth reads renderer diagnostics rather than calculating camera geometry",
  () => {
    assert.match(
      HOME,
      /getRendererDiagnostics/
    );

    assert.match(
      UI,
      /semanticBand/
    );

    assert.match(
      UI,
      /data-home-semantic-depth/
    );

    assert.doesNotMatch(
      UI,
      /camera\.position/
    );

    assert.doesNotMatch(
      UI,
      /Math\.hypot\([^)]*camera/
    );
  }
);

test(
  "no context surface on the door — the day line only (M10)",
  () => {
    assert.ok(!HTML.includes("home-context-surface"), "no context surface on the slim door");
    assert.match(HTML, /data-ambient-telling/, "the day's telling stands in the day band");
  }
);

test(
  "physical touch devices stack temporal navigation and context",
  () => {
    assert.match(
      CSS,
      /@media \(pointer: coarse\), \(hover: none\)[\s\S]*\.home-time-navigation/
    );

    assert.match(
      CSS,
      /@media \(pointer: coarse\), \(hover: none\)[\s\S]*\.home-context-surface/
    );
  }
);

test(
  "semantic page depth is display-only and supports reduced motion",
  () => {
    assert.match(
      CSS,
      /data-home-semantic-depth="detail"/
    );

    assert.match(
      CSS,
      /prefers-reduced-motion:\s*reduce/
    );
  }
);

test(
  "explorer opens at today instead of the mount default Pattern Day 1",
  () => {
    assert.match(
      UI,
      /openExplorerAtToday/
    );

    assert.match(
      UI,
      /api\(\)\s*\?\.\s*returnToday/
    );

    assert.match(
      UI,
      /explorerTouched/,
      "auto-today must never override a visitor-chosen coordinate"
    );
  }
);

test(
  "homepage embed stacks the 3D canvas over the SVG baseline and retires the baseline in 3D",
  () => {
    assert.match(
      CSS,
      /\.home-living-sphere__preview > svg,\s*\.home-page \.home-living-sphere__preview > canvas \{\s*position: absolute;/
    );

    assert.match(
      CSS,
      /\.home-living-sphere__preview\[data-active-renderer="3d"\] > svg \{\s*display: none;/
    );
  }
);

test(
  "no renderer pill on the door (M10)",
  () => {
    assert.ok(!HTML.includes("home-sphere-today-preview"), "no miniature stage on the door");
  }
);

test(
  "phone widths show one sphere card at a time, docked off the center",
  () => {
    assert.match(
      CSS,
      /@media \(max-width: 760px\) \{[\s\S]*?\.sphere-semantic-label\[data-semantic-id="live-today"\] \{\s*display: none !important;/
    );

    assert.match(
      CSS,
      /\.sphere-semantic-label \{\s*left: 50% !important;/
    );
  }
);

test(
  "homepage projection refresh must not retain stale Pattern selection",
  () => {
    const HOME = read(
      "docs/assets/js/home-observatory-instrument.js"
    );

    /*
     * Temporal authority invariant:
     *
     * canonical cursor
     *      ↓
     * homepage selection
     *      ↓
     * activeMount.refresh(...)
     *      ↓
     * rendered projection
     *
     * The mount is a projection. It must never become a second
     * authority or retain an earlier selected Pattern coordinate.
     */

    assert.match(
      HOME,
      /emitTemporalSelection/,
      "homepage navigation must publish through canonical temporal selection"
    );

    assert.match(
      HOME,
      /activeMount\.refresh/,
      "homepage must refresh the existing Sphere projection"
    );

    const emitIndex = HOME.indexOf("emitTemporalSelection");
    const refreshIndex = HOME.indexOf("activeMount.refresh");

    assert.ok(
      emitIndex >= 0,
      "canonical temporal selection publication must exist"
    );

    assert.ok(
      refreshIndex >= 0,
      "Sphere projection refresh must exist"
    );

    /*
     * Regression coordinate:
     *
     * An old rendered coordinate such as Pattern Day 124 must not
     * remain authoritative after canonical selection moves to 294.
     *
     * We intentionally protect the architecture here instead of
     * introducing another local selected-day state machine.
     */

    assert.doesNotMatch(
      HOME,
      /selectedDayOfYear\s*=\s*124/,
      "homepage must not hard-code or retain Pattern Day 124"
    );

    assert.doesNotMatch(
      HOME,
      /selectedPatternPosition\s*=\s*124/,
      "homepage must not create a stale Pattern-position authority"
    );

    assert.match(
      HOME,
      /selectedDay|dayOfPatternYear|selectedPatternPosition/,
      "projection refresh must remain selection-aware"
    );
  }
);
