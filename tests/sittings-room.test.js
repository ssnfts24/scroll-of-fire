/**
 * The Sittings Room — the Living School page's playback of the
 * verified conversation record. Pins: the room stands on the
 * page with its honest pace line; the generator strikes only
 * sittings carrying BOTH verification marks (the sitting's own
 * Struck line and the daily account's verify PASS with an
 * agreeing line count), refuses and names any other file, and
 * re-strikes byte-for-byte; the standing asset is internally
 * consistent.
 */
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const root = path.join(__dirname, "..");
const docs = path.join(root, "docs");
const read = (rel) => fs.readFileSync(path.join(docs, rel), "utf8");
const GENERATOR = path.join(root, "scripts", "build-sittings-room.mjs");
const PACE_LINE = "The room keeps the record's pace: a round stands here once it is struck and verified on the bench and this page is rebuilt from the record — minutes behind the schoolroom, never ahead of it.";

function strike(fixture) {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "sittings-")), "asset.json");
  const stdout = execFileSync("node", [GENERATOR, "--out", out], {
    env: { ...process.env, SITTINGS_DIR: path.join(__dirname, "fixtures", "sittings-room", fixture) },
    encoding: "utf8"
  });
  return { asset: JSON.parse(fs.readFileSync(out, "utf8")), bytes: fs.readFileSync(out), stdout };
}

test("the room stands on the school page, with its pace named plainly", () => {
  const page = read("school.html");
  assert.ok(page.includes('aria-labelledby="school-room-h"'), "the room section stands");
  assert.ok(page.includes("The sittings room"), "the room is named");
  assert.ok(page.includes(PACE_LINE), "the pace line stands verbatim on the room's face");
  for (const hook of ["data-room-ring", "data-room-text", "data-room-controls", "data-room-rounds", "data-room-days", "data-room-record"]) {
    assert.ok(page.includes(hook), `room hook stands: ${hook}`);
  }
  const js = read("assets/js/living-school.js");
  assert.ok(js.includes("school-sittings.json"), "the room reads the struck asset");
  assert.ok(js.includes("is-speaking"), "the speaking seat lights");
  const css = read("assets/css/living-school.css");
  assert.ok(css.includes(".seat.is-speaking"), "the lit seat is dressed");
});

test("the generator strikes a verified fixture whole, byte-stable on re-run", () => {
  const first = strike("good");
  assert.equal(first.asset.days.length, 1, "one day struck");
  const day = first.asset.days[0];
  assert.equal(day.sittings.length, 1, "one sitting struck");
  assert.equal(day.spokenLines, 2, "two spoken lines counted");
  const sit = day.sittings[0];
  assert.equal(sit.lines.length, 2);
  assert.equal(sit.lines[0].speaker, "Sisha");
  assert.equal(sit.lines[0].host, true, "the host's mark is carried");
  assert.equal(sit.lines[1].speaker, "Kami");
  assert.deepEqual(first.asset.refused, [], "nothing refused");
  assert.match(first.asset.sourceHash, /^[0-9a-f]{64}$/, "the sources' hash stands on the asset");
  const second = strike("good");
  assert.ok(first.bytes.equals(second.bytes), "a re-run over an unchanged record is byte-for-byte identical");
});

test("the generator refuses a sitting missing its Struck verify line, and names it", () => {
  const { asset } = strike("unmarked");
  assert.equal(asset.days.length, 0, "the unmarked sitting does not enter the room");
  assert.equal(asset.refused.length, 1, "the refusal stands on the record");
  assert.equal(asset.refused[0].file, "sitting-001-2027-01-05.md");
  assert.match(asset.refused[0].reason, /first mark missing/);
});

test("the standing asset is internally consistent", () => {
  const asset = JSON.parse(read("assets/data/school-sittings.json"));
  assert.ok(Array.isArray(asset.days) && asset.days.length >= 1, "days stand");
  assert.ok(Array.isArray(asset.refused), "the refused list stands");
  for (const day of asset.days) {
    let lines = 0;
    for (const sit of day.sittings) {
      assert.equal(sit.lineCount, sit.lines.length, `sitting ${sit.n}: count agrees with its lines`);
      for (const line of sit.lines) {
        assert.ok(line.speaker && line.text, `sitting ${sit.n}: every line carries a speaker and words`);
      }
      lines += sit.lines.length;
    }
    assert.equal(day.spokenLines, lines, `${day.date}: the day's count agrees with its sittings`);
  }
});

test("the room's standing line names how far the record runs and that publishing stands off (Dec 25, 2026, site surge Hound 6)", () => {
  /* Publish stands OFF: the struck asset still runs to
   * Sitting 9 (Dec 19, 2026) while the class has sat far
   * beyond it, so a face that only carried the pace line
   * implied a currency the room does not have. The standing
   * line stands on the page in static words, and the room's
   * script re-counts it from the asset's own asOf, so the
   * line can never drift from the record it describes. */
  const page = read("school.html");
  assert.ok(page.includes('data-room-standing'), "the standing line stands on the room's face");
  assert.ok(page.includes("publishing new rounds into this room stands off"), "the off state is named on the face");
  assert.ok(page.includes("the room opens further on the keeper's word"), "the opening is the keeper's word, never implied open");
  const js = read("assets/js/living-school.js");
  assert.ok(js.includes("[data-room-standing]"), "the script paints the standing line");
  assert.ok(js.includes("sit.asOf.sitting"), "the standing is counted from the asset itself");
});
