"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "docs/moons.html"), "utf8");
const css = fs.readFileSync(
  path.join(root, "docs/assets/css/moons-interface.css"),
  "utf8"
);

test("each Moon carries its own 28-day map of dots (the map's form after the redo)", () => {
  /* The old page carried one selectable 28-Day Moon Map for the
     current Moon. The Dec 6, 2026 redo gives every Moon its own
     map, standing in its section: twenty-eight dots in four rows
     of seven, today's dot lit when the Moon is the visitor's. */
  const grids = html.match(/class="moon-days"/g) || [];
  assert.equal(grids.length, 13, "one 28-day map per Moon");
  const dots = html.match(/class="moon-dot"/g) || [];
  assert.equal(dots.length, 13 * 28, "twenty-eight dots in each");
  assert.match(html, /Twenty-eight days: four weeks of seven/);
  const redoCss = fs.readFileSync(path.join(root, "docs/assets/css/moons-redo.css"), "utf8");
  assert.match(redoCss, /\.moon-days\s*\{[^}]*grid-template-columns:\s*repeat\(7,\s*1fr\)/);
});

test("no legacy Moon Days representation stands on the page", () => {
  assert.ok(!html.includes("legacy-moon-days"), "the retired weekrow markup is gone");
  assert.ok(!html.includes("weekrow"), "no weekrow stands on the teaching page");
});

test("28-day map is a seven-column Moon calendar", () => {
  assert.match(
    css,
    /\.moon-map-grid\.today-summary-grid\s*\{[\s\S]*grid-template-columns:\s*repeat\(7/
  );
});

test("phone Sphere details no longer absolutely cover the instrument", () => {
  const phone = css.slice(css.indexOf("@media (max-width: 699px)"));
  assert.match(
    phone,
    /#moons-sphere-today-card \.sphere-today-data\s*\{[\s\S]*position:\s*relative/
  );
  assert.match(
    phone,
    /#moons-sphere-today-preview\s*\{[\s\S]*position:\s*relative\s*!important/
  );
});

test("compact web uses a deliberate two-column command surface", () => {
  assert.match(
    css,
    /@media \(min-width: 700px\) and \(max-width: 1179px\)[\s\S]*grid-template-columns:\s*repeat\(2/
  );
});

test("wide web keeps a deliberate twelve-column composition", () => {
  assert.match(
    css,
    /@media \(min-width: 1180px\)[\s\S]*grid-template-columns:\s*repeat\(12/
  );
});

test("Moon map preserves reduced-motion behavior", () => {
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.moon-map-grid/
  );
});
