import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateRecord, buildExtract } from "../scripts/build-release-state.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const record = JSON.parse(fs.readFileSync(path.join(root, "docs/data/release-state.json"), "utf8"));

test("release-state: the record is complete and self-consistent", () => {
  assert.deepEqual(validateRecord(record), []);
  assert.equal(record.app.version, "v63.48", "the app truth at this record's landing is Living Day v63.48, shipped Dec 29, 2026 and standing on the release road (the Packet Pop-up Cure, carrying the Season Turn and the centre-disc app plate whole, re-struck in the Massive Update's site pass Dec 30, 2026 and read back from the remote release MANIFEST: the record and this pin move together)");
});

test("release-state: the wired pages load the extract and carry record seats", () => {
  for (const page of ["index.html", "install.html", "app.html", "downloads.html", "companions.html", "shop.html", "witness.html"]) {
    const html = fs.readFileSync(path.join(root, "docs", page), "utf8");
    assert.ok(html.includes("assets/js/release-state.js"), `${page} loads the extract`);
    assert.ok(html.includes("data-release="), `${page} carries a record seat`);
  }
});

test("release-state: the extract carries the record whole", () => {
  const built = buildExtract(record);
  assert.ok(built.includes('"v63.48"'));
  assert.ok(built.includes("Accounts are open."));
  const committed = fs.readFileSync(path.join(root, "docs/assets/js/release-state.js"), "utf8");
  assert.equal(committed, built, "extract is regenerated, not hand-edited");
});

test("release-state: no wired page states a superseded app version as current", () => {
  const index = fs.readFileSync(path.join(root, "docs/index.html"), "utf8");
  assert.ok(!index.includes("Living Day v58"), "homepage no longer names v58");
  const witness = fs.readFileSync(path.join(root, "docs/witness.html"), "utf8");
  assert.ok(!witness.includes("the app is <strong>Spark. Living Day v1.0.1</strong>"), "witness standing-now line no longer names v1.0.1 as current");
});
