"use strict";
/*
 * The Sphere as a Discord Activity (Dec 4, 2026 — Aaron's
 * ruling, in his own words: "Go straight to the full Sphere
 * activity"). The wrapper serves the site's own Sphere inside
 * the Discord server "Codex of Reality — The Hearth" as an
 * embedded Activity. It is a shell-and-loading change only:
 * no geometry, rendering, camera, motion, selection, label,
 * or calendar file is touched, and the one protected path it
 * reaches (the Sphere page) is declared in the R1.7 guard
 * test in tests/homepage-sphere.test.js under this build's
 * name. These tests hold the wrapper to its contract:
 * inert on the open web, handshake per the Discord Embedded
 * App SDK's own protocol, no auth for a public read-only
 * instrument, framing headers widened for exactly two pages.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// The Sphere page's inline scripts were extracted to assets/js/inline/
// under the house CSP road (Dec 28, 2026); assertions about what the
// page loads must read the page as the browser assembles it — each
// extracted file's content standing where its script tag stands.
const readPageWithInline = relative => {
  const html = read(relative);
  return html.replace(/<script src="(assets\/js\/inline\/[0-9a-f]+\.js)"><\/script>/g,
    (tag, src) => `<script src="${src}"></script><script>\n${read(`docs/${src}`)}\n</script>`);
};
const spherePage = readPageWithInline("docs/living-time-sphere.html");
const homepage = read("docs/index.html");
const bridge = read("docs/assets/js/sphere-discord-activity.js");
const modeSheet = read("docs/assets/css/sphere-discord-mode.css");
const netlify = read("netlify.toml");

test("the Sphere page carries the Discord gate and the bridge tag", () => {
  assert.match(spherePage, /sof-discord-mode/);
  assert.match(spherePage, /frame_id/);
  assert.match(spherePage, /sphere-discord-activity\.js/);
  // The gate stands before first paint: it lives in the head,
  // ahead of the page's deferred scripts.
  const gateAt = spherePage.indexOf('sessionStorage.getItem("sofDiscordMode")');
  const bridgeTagAt = spherePage.indexOf('<script defer src="assets/js/sphere-discord-activity.js');
  assert.ok(gateAt > -1 && bridgeTagAt > gateAt);
});

test("the gate wakes only on Discord's three launch params", () => {
  const gate = spherePage.slice(
    spherePage.indexOf("sof-discord-mode") - 400,
    spherePage.indexOf("sof-discord-mode") + 400
  );
  for (const param of ["frame_id", "instance_id", "platform"]) {
    assert.match(gate, new RegExp(param));
  }
});

test("the bridge is inert without the launch params or the mode class", () => {
  assert.match(bridge, /looksLikeDiscordLaunch/);
  assert.match(bridge, /sof-discord-mode/);
  // Standing down is a recorded, bounded act, never a hang.
  assert.match(bridge, /sof-discord-standalone/);
  assert.match(bridge, /discordStandalone/);
});

test("the handshake follows the SDK: ready() and nothing beyond", () => {
  assert.match(bridge, /new \w+\.DiscordSDK\(/);
  assert.match(bridge, /\.ready\(\)/);
  // A public read-only instrument takes no auth: no authorize,
  // no authenticate, no scopes, no token endpoint anywhere.
  assert.doesNotMatch(bridge, /commands\.authorize\s*\(/);
  assert.doesNotMatch(bridge, /commands\.authenticate\s*\(/);
  assert.doesNotMatch(bridge, /\/api\/oauth2\/token/);
});

test("the client id comes from the proxy hostname, never baked in", () => {
  assert.match(bridge, /discordsays\.com/);
  // No application id is written into the wrapper: the one id
  // the portal will confirm is read at runtime from
  // {clientId}.discordsays.com (a client_id param is honoured
  // for local harnesses only).
  assert.doesNotMatch(bridge, /\b\d{17,20}\b/);
});

test("the SDK is vendored beside the site scripts, MIT licence kept", () => {
  const sdkPath = path.join(root, "docs/assets/js/vendor/discord-embedded-app-sdk.js");
  assert.ok(fs.existsSync(sdkPath));
  assert.ok(fs.statSync(sdkPath).size > 100000);
  const licence = read("docs/assets/js/vendor/discord-embedded-app-sdk.LICENSE.md");
  assert.match(licence, /MIT/);
  // It loads only inside Discord mode, by dynamic import.
  assert.match(bridge, /import\(sdkUrl\)/);
});

test("the marks seam is named and carries no feed of its own", () => {
  // The Group Sphere stage (Aaron's rulings, Dec 4, 2026,
  // 18:53 PST) bolts on here: the ready event and the handle.
  assert.match(bridge, /sof:sphere-discord-ready/);
  assert.match(bridge, /SphereDiscordActivityReady/);
  // This build fetches nothing: no feed, no marks, no records.
  assert.doesNotMatch(bridge, /fetch\(/);
});

test("the mode sheet hides framing bands and sizes nothing", () => {
  // Every rule is gated on the mode class.
  const rules = modeSheet.split("}").filter((r) => r.includes("{"));
  for (const rule of rules) {
    assert.match(rule, /sof-discord-mode/);
  }
  assert.match(modeSheet, /\.site-header/);
  assert.match(modeSheet, /\.sphere-hero/);
  // The instrument sizes its own canvas (the app-mode sheet's
  // standing note): the mode sheet carries no stage sizing.
  assert.doesNotMatch(modeSheet, /sphere-canvas-wrap\s*\{[^}]*height/);
  assert.doesNotMatch(modeSheet, /canvas\s*\{[^}]*height/);
});

test("the homepage forwards a Discord launch to the Sphere, params intact", () => {
  assert.match(homepage, /living-time-sphere\.html/);
  assert.match(homepage, /location\.replace/);
  assert.match(homepage, /frame_id/);
});

test("framing headers widen for exactly the two Activity pages", () => {
  const blocks = netlify.split("[[headers]]").slice(1);
  const widened = blocks.filter((b) => /frame-ancestors[^"]*discordsays/.test(b));
  const paths = widened.map((b) => (b.match(/for = "([^"]+)"/) || [])[1]).sort();
  // The Sphere page's pretty form stands beside its .html form
  // (Dec 28, 2026): the pretty URL is the road visitors walk, and
  // the CSP cure found the override never governed it — the same
  // two Activity pages, each in the forms the site serves.
  assert.deepEqual(paths, ["/", "/index.html", "/living-time-sphere", "/living-time-sphere.html"]);
  for (const block of widened) {
    assert.match(block, /frame-ancestors 'self' https:\/\/discord\.com https:\/\/\*\.discord\.com https:\/\/\*\.discordsays\.com/);
  }
  // The site-wide block keeps its strict rule.
  const siteWide = blocks.find((b) => /for = "\/\*"/.test(b));
  assert.match(siteWide, /frame-ancestors 'self';/);
  assert.doesNotMatch(siteWide, /discordsays/);
});
