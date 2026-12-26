"use strict";
/*
 * The Sphere takes the touch — the website's half (Dec 25, 2026).
 *
 * The Living Day diagnosis (living-day-sphere-touch-2026-12-25.md
 * §6) found the web's drag path weaker in three places. Two of
 * them — the interaction module's unguarded pointer capture and
 * the narrow-screen arming gate's missing stand-down — live in
 * R1.7 protected files and stand behind Aaron's protected-release
 * word; their narrow cases are written in the surge paper, NOT
 * struck here. What stands outside the fence is the sheet: the
 * 2D canvas face carried no touch-action rule anywhere in the
 * site's sheets, so a drag born on the fallback face belonged
 * to the page's scroll and died by pointercancel.
 *
 * These pins hold the clarity law as carried into the site's
 * Sphere sheet: the container and all three faces named under
 * touch-action: none, standing after the 3D canvas's own rule
 * so the sheet's last word on the stage is the clarity law,
 * and scoped to the stage — no page-level or body rule is
 * touched, so the page's own scroll outside the stage stands.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const sheet = fs.readFileSync(
  path.join(root, "docs/assets/css/living-time-sphere.css"), "utf8");

const CLARITY_RULE =
  /#sphere-container,\s*\.living-time-sphere-svg,\s*\.living-time-sphere-canvas,\s*\.living-time-sphere-3d-canvas\s*\{\s*touch-action:\s*none;\s*\}/;

test("the clarity law names the container and all three faces under touch-action: none", () => {
  assert.match(sheet, CLARITY_RULE,
    "the site's Sphere sheet must carry the clarity law: container + SVG + 2D canvas + 3D canvas, touch-action: none");
});

test("the 2D canvas face is named by the law (it carried no rule anywhere before)", () => {
  const m = sheet.match(CLARITY_RULE);
  assert.ok(m, "clarity rule stands");
  assert.ok(m[0].includes(".living-time-sphere-canvas"),
    "the fallback 2D canvas face is inside the clarity rule");
});

test("the clarity law stands after the 3D canvas's pan-y rule — the sheet's last word on the stage", () => {
  const panY = sheet.indexOf("touch-action: pan-y");
  const clarity = sheet.search(CLARITY_RULE);
  assert.ok(panY >= 0, "the 3D canvas's standing rule stands");
  assert.ok(clarity > panY,
    "the clarity rule follows it in source order, so it governs the sheet cascade for the faces");
});

test("the law is scoped to the stage: no body or html rule carries touch-action in this sheet", () => {
  assert.ok(!/(^|\})\s*(html|body)\s*\{[^}]*touch-action/.test(sheet),
    "page-level scroll outside the stage is untouched by the clarity law");
});
