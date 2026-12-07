"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");

const html = fs.readFileSync(
  path.join(ROOT, "docs/moons.html"),
  "utf8"
);

const css = fs.readFileSync(
  path.join(ROOT, "docs/assets/css/moons-interface.css"),
  "utf8"
);

const worker = fs.readFileSync(
  path.join(ROOT, "docs/service-worker.js"),
  "utf8"
);

test("Moons loads its redo sheet after the core sheets", () => {
  /* The Dec 6, 2026 redo replaced moons.css + moons-interface.css on
     this page with the one redo sheet, loaded after the token sheet. */
  const core = html.indexOf("assets/css/codex.css");
  const redo = html.indexOf("assets/css/moons-redo.css");

  assert.ok(core >= 0);
  assert.ok(redo > core);
  assert.ok(!html.includes("assets/css/moons-interface.css"), "the retired interface sheet is not loaded");
});

test("the today band is the page's one today surface", () => {
  assert.match(
    html,
    /<section class="today-band" id="today"/
  );
});

test("no Sphere card stands on the page; the Sphere is doored", () => {
  assert.doesNotMatch(html, /moons-sphere-today-card/);
  assert.doesNotMatch(html, /moons-sphere-today-preview/);
  assert.match(html, /href="living-time-sphere\.html\?marker=today"/);
});

test("ambient stage never steals page pointer input", () => {
  assert.match(
    css,
    /#moons-sphere-today-preview[\s\S]*?pointer-events:\s*none/
  );
});

test("Today command surface becomes one column on phones", () => {
  assert.match(
    css,
    /@media \(max-width:\s*640px\)[\s\S]*?#todayPanel\.today-command-surface\.active[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/
  );
});

test("calendar tabs remain horizontally navigable on small screens", () => {
  assert.match(
    css,
    /\.tabs\[aria-label="Calendar tools"\][\s\S]*?overflow-x:\s*auto/
  );

  assert.match(
    css,
    /scroll-snap-type:\s*x proximity/
  );
});

test("new Moons interface CSS is part of mandatory PWA shell", () => {
  assert.match(
    worker,
    /"\.\/assets\/css\/moons-interface\.css"/
  );
});

test("refinement preserves reduced-motion treatment", () => {
  assert.match(
    css,
    /@media \(prefers-reduced-motion:\s*reduce\)/
  );
});
