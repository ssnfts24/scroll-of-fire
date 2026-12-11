"use strict";
/*
 * The Pictured Inventory (Dec 11, 2026, Aaron's word on
 * the account screenshots: "these should all have images
 * so someone can visually see everything they have in
 * their accounts").
 *
 * These pins hold the one manifest — every id a Whole
 * Record can carry (#C cards, #G goods, #H honours,
 * #W wardrobe) maps to exactly one image, and that image
 * stands on disk — and the account home's picture road:
 * the painted registry faces for cards, the drawn tiles
 * for everything else, the First Card first.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const docs = path.join(__dirname, "..", "docs");
const manifest = JSON.parse(fs.readFileSync(
  path.join(docs, "assets", "data", "pictured-inventory.json"), "utf8"));
const Home = require("../docs/assets/js/spark-account-home.js");
const Whole = require("../docs/assets/js/spark-whole-record.js");
const Cards = require("../docs/assets/js/codex-cards.js");

const byId = new Map(manifest.items.map((row) => [row.id, row]));

test("the manifest pictures every card the registry knows, plus the First Card", () => {
  for (const card of Cards.REGISTRY) {
    const row = byId.get(card.id);
    assert.ok(row, `no manifest row for card ${card.id}`);
    assert.equal(row.kind, "card");
    assert.ok(row.image, `no image for card ${card.id}`);
  }
  assert.ok(byId.has("first-card"), "the First Card is pictured");
});

test("the manifest pictures every good, honour and wardrobe piece the Whole Record knows", () => {
  for (const [id] of Whole.GOODS) {
    const row = byId.get(id);
    assert.ok(row, `no manifest row for good ${id}`);
    assert.equal(row.kind, "good");
  }
  for (const id of Whole.HONOURS) {
    const row = byId.get(id);
    assert.ok(row, `no manifest row for honour ${id}`);
    assert.equal(row.kind, "honour");
  }
  for (const id of Object.keys(Home.WARDROBE_NAMES)) {
    assert.ok(byId.has(id), `no manifest row for wardrobe piece ${id}`);
  }
});

test("every manifest image stands on disk", () => {
  for (const row of manifest.items) {
    assert.ok(fs.existsSync(path.join(docs, row.image)),
      `${row.id} → ${row.image} is missing`);
  }
});

test("every manifest row carries a meaning line", () => {
  for (const row of manifest.items) {
    assert.ok(manifest.meaning[row.id], `no meaning line for ${row.id}`);
  }
});

test("the account home's picture road resolves the fixture set", () => {
  assert.equal(Home.pictureForId("first-card"), "assets/img/inventory/first-card.svg");
  assert.equal(Home.pictureForId("kind-light"), "assets/img/cards/kind-light.jpg");
  assert.equal(Home.pictureForId("land-gate"), "assets/img/cards/land-gate.jpg");
  assert.equal(Home.pictureForId("moon-01"), "assets/img/cards/moon-01.jpg");
  assert.equal(Home.pictureForId("kind-fire"), "assets/img/cards/kind-fire.jpg");
  assert.equal(Home.pictureForId("the-seed-pouch"), "assets/img/inventory/the-seed-pouch.svg");
  assert.equal(Home.pictureForId("the-cloak-clasp-of-the-road"),
    "assets/img/inventory/the-cloak-clasp-of-the-road.svg");
  assert.equal(Home.pictureForId("ember-motes"), "assets/img/inventory/ember-motes.svg");
  assert.equal(Home.pictureForId("ember-cap"), "assets/img/inventory/ember-cap.svg");
});

test("the account home paints a picture into goods, cards, honours and worn pieces", () => {
  const src = fs.readFileSync(
    path.join(docs, "assets", "js", "spark-account-home.js"), "utf8");
  assert.ok(src.includes("acct-home-good-img"), "goods tiles are pictured");
  assert.ok(src.includes("acct-home-card-img"), "card plates are pictured");
  assert.ok(src.includes("acct-home-honour-img"), "honours are pictured");
  assert.ok(src.includes("acct-home-worn-img"), "worn pieces are pictured");
  assert.ok(src.includes("pictured-inventory.json"), "the manifest is the picture source");
});
