/*
 * App-surface truth — the staleness class fix (selling-point
 * audit, Nov 24, 2026, cross-cutting item: "any surface that
 * names a version, a permission, or a capability gets a line
 * in the landing checklist for the release that changes it").
 *
 * The homepage's app section once kept selling v0.3.0 — "no
 * account and no internet" — two full releases after Gate G
 * changed both facts. It was the third incident of the class
 * (the app bundle's stale Sphere was the second). This test
 * is the checklist, made mechanical: the surfaces that name
 * the app's version and seal must agree with the file they
 * actually serve, and the dead claims must stay dead.
 *
 * When a future release replaces the APK, this test fails
 * until the surfaces are updated to the new file's truth —
 * which is the point.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";

const APK = "3_Living_Technology/Living-Phone-App.apk";
const apkBytes = readFileSync(new URL(`../${APK}`, import.meta.url));
const apkSha = createHash("sha256").update(apkBytes).digest("hex");
const apkMb = (statSync(new URL(`../${APK}`, import.meta.url)).size / 1048576)
  .toFixed(2);

const index = readFileSync(new URL("../docs/index.html", import.meta.url), "utf8");
/* Front-page redesign (Dec 8, 2026), M12: the long app section
 * left the homepage for the App page, its own room — the three
 * tests below read the section where it now stands. */
const appPage = readFileSync(new URL("../docs/app.html", import.meta.url), "utf8");
const downloads = readFileSync(
  new URL("../docs/downloads.html", import.meta.url), "utf8");

test("the served APK's seal is the seal the Downloads page prints", () => {
  assert.ok(downloads.includes(apkSha),
    "downloads.html must print the served APK's true SHA-256");
  const row = downloads.match(/Living-Phone-App\.apk[\s\S]{0,400}/);
  assert.ok(row, "downloads.html carries the Living Day row");
  assert.ok(row[0].includes(`${apkMb} MB`),
    "the row's size must be the served file's true size");
});

test("the App page names the same build the file is", () => {
  const section = appPage.match(
    /id="living-phone-app"[\s\S]{0,4000}/);
  assert.ok(section, "the homepage carries the app section");
  assert.ok(section[0].includes("version 1.0.1"),
    "the section names the standing build's version");
  assert.ok(section[0].includes(`${apkMb} MB`),
    "the section's size is the served file's true size");
});

test("the dead claims stay dead", () => {
  const section = appPage.match(
    /id="living-phone-app"[\s\S]{0,4000}/)[0];
  for (const stale of [
    "0.3.0", "coming soon", "Coming soon",
    "no account and no internet", "photos by day",
  ]) {
    assert.ok(!section.includes(stale),
      `the app section must not say "${stale}" — Gate G changed it`);
  }
});

/* Added Dec 1, 2026 (Everything, One Door round): the section
 * above still names the archived build's version and size — as
 * an archived record, which is what the two tests above now
 * hold. What must stay dead is the old build standing as the
 * current app with a public download: the standing app is the
 * rebuilt Living Day, in the maker's hands, small circle first,
 * and its release gate — not this page — decides when a
 * download stands here. */
test("the App page offers no archived build as the current app", () => {
  const section = appPage.match(
    /id="living-phone-app"[\s\S]{0,4000}/)[0];
  assert.ok(!section.includes("Living-Phone-App.apk?raw=1"),
    "no public download of the archived build stands on the front door");
  assert.ok(!section.includes("the current build is here"),
    "the archived build is not presented as the current build");
  assert.ok(section.includes("In the maker's hands today"),
    "the section states the app's true state");
  assert.ok(section.includes("not offered as a download"),
    "the archived build's state is stated plainly");
});

/*
 * The capability-claim guard, extended (full-page audit,
 * Nov 24, 2026, cross-cutting resolution 2: "the staleness
 * class, killed as a class"). The audit found the same fault
 * four times — a page promising what the system no longer
 * (or does not yet) do. Each dead claim below was live once
 * and was removed by hand; this test refuses to let any of
 * them back in. Dated log entries are history and are NOT
 * policed — the guard binds present-tense promises only.
 */
const garden = readFileSync(
  new URL("../docs/garden.html", import.meta.url), "utf8");
const account = readFileSync(
  new URL("../docs/account.html", import.meta.url), "utf8");

test("the garden does not promise the removed Shroom Search passes", () => {
  assert.ok(!garden.includes("see your passes below"),
    "Aaron removed the passes on Nov 20 — the garden must not point at them");
});

test("no surface calls the app wholly offline or account-free", () => {
  assert.ok(!index.includes("works wholly offline"),
    "the app carries INTERNET since Gate G — the homepage must not overstate");
  assert.ok(!downloads.includes("wholly offline, no account"),
    "downloads must not call the app wholly offline or account-free");
});

test("the account page keeps its promise honest", () => {
  /* The pin's first form held the page to "not yet open"
   * until the store was configured. The store IS
   * configured now (the door answers store:"atlas" in
   * production), and the Account-Carried Travel build
   * (§5.1) replaced the copy with the live shape — so the
   * pin then held the page to that truth, with the one
   * remaining limit stated on its face: the sending
   * account for sign-in links was Aaron's final switch,
   * not yet set.
   * RE-PINNED Nov 30, 2026: the switch was set — the
   * mailer is live and proven (a link answered
   * delivery:"sent" Nov 29, 2026; the domain's DNS
   * verified) — and Aaron directed the password road the
   * same night. The pin now holds the page to the new
   * truth: links are being sent, the password road
   * stands, and the stale claim stays off the page. */
  assert.ok(account.includes("Accounts are open"),
    "with the store configured, the account page says so on its face");
  assert.ok(!account.includes("Accounts are not yet open"),
    "the closed-door wording stays off the page now that the door stands open");
  assert.ok(account.includes("this server cannot read them"),
    "the §3.1 disclosure — what the server holds, in plain words — stands on the page");
  assert.ok(account.includes("Links are being sent,"),
    "sign-in links are sent now — the page says so on its face");
  assert.ok(!account.includes("not being sent yet"),
    "the stale claim — links waiting on the sending account — stays off the page");
  assert.ok(account.includes("Create my account") && account.includes("Sign in"),
    "the familiar road stands on the page: create an account, or sign in");
  assert.ok(account.includes("not your Spark's passport"),
    "the page says plainly what the password is not");
});

test("the theory doorway merges hold: stubs redirect and the folds stand whole", () => {
  const readDoc = (rel) =>
    readFileSync(new URL(`../docs/${rel}`, import.meta.url), "utf8");
  const stubs = [
    ["theory/ethics.html", "ethics.html"],
    ["theory/glossary.html", "glossary.html"],
    ["theory/witness.html", "witness.html"],
    ["theory/frequency-governance.html", "systems/frequencies.html"]
  ];
  for (const [stub, target] of stubs) {
    const html = readDoc(stub);
    assert.match(html, /http-equiv="refresh"/, `${stub} must stay a redirect stub`);
    assert.ok(html.includes(target), `${stub} must point at ${target}`);
    assert.ok(!html.includes("data-living-nav"), `${stub} carries no living nav`);
  }
  assert.ok(readDoc("ethics.html").includes("Ethical Law is a gate, not a decorative score."),
    "the Ethical Law theory must stand on the Ethics page");
  assert.ok(readDoc("glossary.html").includes('id="symbol-index"'),
    "the Symbol Index must stand in the Glossary");
  assert.ok(readDoc("witness.html").includes("The Witness Protocol"),
    "the discipline of witness must stand on the Witness page");
  assert.ok(readDoc("systems/frequencies.html").includes("The Harmonic Gate decides what enters."),
    "Frequency Governance must stand in the Sound Observatory");
});

test("the home roads hold: Start Here stands as its own page again, witness-world still redirects", () => {
  /* Front-page redesign (Dec 8, 2026), M1: the Nov 24 fold-in's
   * form is reversed on Aaron's review — Start Here is a room off
   * the one door again, carrying the first-visit flow whole; the
   * front door carries only its one-line invitation (the Story
   * road). The witness-world fold stands untouched. */
  const readDoc = (rel) =>
    readFileSync(new URL(`../docs/${rel}`, import.meta.url), "utf8");
  const start = readDoc("start.html");
  assert.ok(!/http-equiv="refresh"/.test(start), "start.html stands as a real page again");
  assert.ok(start.includes('id="first-visit"'), "the first-visit flow stands on Start Here");
  assert.ok(start.includes("The 60-Second Entry"), "the 60-Second Entry stands in the flow");
  assert.ok(start.includes('data-story-chapter="the-signpost-meadow"'),
    "the Signpost Meadow's slot stands in the flow");
  const world = readDoc("witness-world.html");
  assert.match(world, /http-equiv="refresh"/, "witness-world.html stays a redirect stub");
  assert.ok(world.includes("witness.html#witness-world"), "witness-world.html points at the hall");
  const index = readDoc("index.html");
  assert.ok(!index.includes('id="first-visit"'), "the flow no longer stands on the front door");
  assert.match(index, /<a class="front-road" href=".\/start.html">/, "the Story road invites in");
  const witness = readDoc("witness.html");
  assert.ok(witness.includes('id="ww-canvas"'), "the hall's canvas stands on the Witness page");
  assert.ok(witness.includes("The Long Line"), "the hall's rooms stand on the Witness page");
});

test("the Remnant fold holds: the founding paper stands whole in the white paper", () => {
  const readDoc = (rel) =>
    readFileSync(new URL(`../docs/${rel}`, import.meta.url), "utf8");
  const stub = readDoc("scroll-of-fire-codex-of-reality-remnant-whitepaper.html");
  assert.match(stub, /http-equiv="refresh"/, "the Remnant paper's page must stay a redirect stub");
  assert.ok(stub.includes("codex-white-paper.html#part-ii-remnant-whitepaper"),
    "the stub must point at Part II");
  const paper = readDoc("codex-white-paper.html");
  assert.ok(paper.includes('id="part-ii-remnant-whitepaper"'), "Part II must stand in the white paper");
  assert.ok(paper.includes('id="executive-summary"'), "the founding paper's chapters must stand whole");
  assert.ok(paper.includes("The Codex is not finished because reality is not finished"),
    "the founding paper's final declaration must stand in the fold");
});
