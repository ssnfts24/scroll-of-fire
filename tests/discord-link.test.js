/*
 * The Discord link door (Dec 15, 2026) — the site end
 * of the account link whose bot end has stood complete
 * since Dec 5 (the checkpoint: your_files/account-link-
 * spark-room-checkpoint-2026-12-05.md).
 *
 * What is proven here, end to end over the DOUBLE
 * accounts store (the live-Atlas proof stays owed to
 * the deploy, as every door phase before this one has
 * labelled it):
 *
 *  - THE FLOW, in the bot's own envelope shapes: a
 *    signed-in keeper whose account holds a Spark is
 *    issued a one-time code; the bot's verify call
 *    spends it and receives PRESENCE ONLY — exactly
 *    four fields, name, kind, color, page — derived
 *    live from the standing record by the site's own
 *    birth code; the Whole Record itself never crosses
 *    (no field of it stands in any answer).
 *  - The code's law: eight characters from the
 *    no-look-alike alphabet, ten minutes, one use, and
 *    only its hash is ever stored; a spent, wrong, or
 *    expired code is the one refusal,
 *    "link-code-refused"; a fresh issue replaces the
 *    outstanding code whole.
 *  - The seat law: a Discord seat held by a different
 *    account refuses "seat-linked" and the code is NOT
 *    spent (the same code links a free seat after); a
 *    keeper re-linking moves their own grant to the
 *    new seat, and the old seat's standing falls.
 *  - Standing and status read the grant as it stands
 *    NOW, presence derived at the answer; revoke and
 *    the account's own end both delete the grant and
 *    any outstanding code, and standing learns it.
 *  - An account holding no Spark is refused at issue,
 *    "no-spark-at-the-door".
 *  - The function itself: verify and standing answer
 *    200 with refusals in the body (the bot reads a
 *    non-200 as a silent door, a different fact), and
 *    the session roads refuse a missing session.
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
const Core = require(path.join(root, "docs/assets/js/spark-companion.js"));
const Whole = require(path.join(root, "docs/assets/js/spark-whole-record.js"));

/* The richest standing fixture — the same sealed rich
 * record the account suite pins (tests/account-holds-
 * the-spark.test.js): Selor, born of seed
 * spark1-8-217-1-iuebk69z. */
const SELOR_CODE = "SPK1-8-217-1-IUEBK69Z-SELOR-8I";
const SELOR_SEED = "spark1-8-217-1-iuebk69z";
const SELOR_VOICE = "v1.95.95.34.5.6.7.6";
const RICH_STRING =
  SELOR_CODE +
  "#W:hat=moon-circlet;glow=candle-glow" +
  "#G:the-wayfarers-lantern=purchased,the-seed-pouch=gifted,the-astrolabe-charm=earned,the-north-bead=earned,the-long-ribbon=purchased,episode-hums---the-first-shelf=earned" +
  "#D:carried=the-wayfarers-lantern;trail=the-long-ribbon" +
  "#C:first-card=earned,moon-8-deep-mirror=earned,a-card-the-game-cannot-name=gifted,word-or=earned" +
  "#H:ember-cap,star-crown,river-wrap" +
  "#V:" + SELOR_VOICE +
  "#R:2" +
  "#X:a-future-section=with-stuff";

/* A second Spark, in the account suite's own shape
 * (tests/account-holds-the-spark.test.js): another
 * seed, another passport, a small sealed record of
 * its own, so the seat law is proven between two real
 * presences. */
const B_SEED = "spark1-1-1-0-00000000";
const B_CODE = Core.passportCodeFor({ seed: B_SEED });
const B_RECORD_TEXT = Whole.compose(Whole.withSeal({
  passportCode: B_CODE,
  wardrobe: {}, goods: { "the-seed-pouch": "gifted" }, dress: {},
  cards: {}, honours: [], team: [],
  voice: null, voiceProfile: null, versionMark: "2",
  preserved: [], seal: null, sealState: "legacy",
}, Core), Core);

function secondSparkText() {
  return {
    seed: B_SEED,
    companion: Core.generate(B_SEED),
    passport: B_CODE,
    text: B_RECORD_TEXT,
  };
}

async function server() {
  const accountsCore = await import("../netlify/functions/lib/accounts-core.mjs");
  const { createDoubleStore } = await import(
    "../netlify/functions/lib/accounts-store-double.mjs");
  const recordCore = await import("../netlify/functions/lib/spark-record-core.mjs");
  const linkCore = await import("../netlify/functions/lib/discord-link-core.mjs");
  const engine = recordCore.loadSparkEngine();
  const adapter = {
    validate: (text) => recordCore.validateSparkRecordText(engine, text),
    union: (a, b) => recordCore.unionSparkRecordTexts(engine, a, b),
  };
  return { accountsCore, createDoubleStore, recordCore, linkCore, engine, adapter };
}

const SECRET = "discord-link-test-secret";
const T0 = Date.UTC(2026, 11, 15, 12, 0, 0);

async function keeperWithSpark(ctx, store, email, recordText) {
  const reg = await ctx.accountsCore.registerWithPassword(store, {
    email, password: "a-keeper-password", adultConfirmed: true,
  }, T0, SECRET);
  assert.equal(reg.ok, true, `register ${email}`);
  const saved = await ctx.accountsCore.saveSparkRecord(
    store, reg.account.id, recordText, ctx.adapter, T0);
  assert.equal(saved.ok, true, `spark-save ${email}`);
  return reg.account;
}

function expectedPresence(ctx, recordText) {
  const derived = ctx.linkCore.presenceForRecordText(ctx.engine, recordText);
  assert.equal(derived.ok, true, "presence derives from the fixture");
  return derived.presence;
}

test("the flow: issue, verify, presence only, standing, status", async () => {
  const ctx = await server();
  const store = ctx.createDoubleStore();
  const account = await keeperWithSpark(ctx, store, "link-a@example.org", RICH_STRING);
  const want = expectedPresence(ctx, RICH_STRING);

  /* Presence is exactly the four facts, and they are
   * the fixture's own, read by the birth code's own
   * reading of the fixture's passport: the name the
   * Spark answers to, its kind's name, its palette's
   * body colour, and its page under the card maker's
   * slug rule (the name lowercased, the seed's nonce). */
  assert.deepEqual(Object.keys(want).sort(), ["color", "kind", "name", "page"]);
  const parsed = Core.parsePassportCode(SELOR_CODE);
  const answerName = parsed.name || parsed.companion.name;
  assert.equal(want.name, answerName);
  assert.equal(want.kind, parsed.companion.kindName);
  assert.equal(want.color, parsed.companion.palette.body);
  assert.equal(want.page,
    "https://codexofreality.org/spark/" +
    answerName.toLowerCase().replace(/[^a-z0-9]/g, "") +
    "-" + Core.parseSeed(parsed.seed).nonce);
  assert.equal(Core.parseSeed(parsed.seed).nonce, "iuebk69z");

  const issued = await ctx.linkCore.issueLinkCode(store, account, ctx.engine, T0);
  assert.equal(issued.ok, true);
  assert.match(issued.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  for (const ch of issued.code.replace("-", "")) {
    assert.ok(ctx.linkCore.LINK_CODE_ALPHABET.includes(ch), `alphabet holds ${ch}`);
  }
  assert.equal(issued.expiresAt, T0 + ctx.linkCore.LINK_CODE_TTL_MS);

  /* Only the hash is stored: the raw code stands
   * nowhere in the store's code record. */
  const flat = issued.code.replace("-", "");
  const hash = ctx.accountsCore.sha256Hex(`discord-link:${flat}`);
  const heldCode = await store.getLinkCode(hash);
  assert.ok(heldCode, "the code's hash stands in the store");
  assert.equal(heldCode.accountId, account.id);
  assert.ok(!JSON.stringify(heldCode).includes(flat), "the raw code is never stored");

  const verified = await ctx.linkCore.verifyLinkCode(store, {
    code: issued.code, discordId: "111",
  }, ctx.engine, T0 + 1000);
  assert.equal(verified.ok, true);
  assert.deepEqual(verified.presence, want);
  /* Nothing beyond presence crosses: no record text,
   * no passport, no account id in the answer. */
  const answerText = JSON.stringify(verified);
  assert.ok(!answerText.includes(SELOR_CODE), "the passport never crosses");
  assert.ok(!answerText.includes("#W:"), "the record never crosses");
  assert.ok(!answerText.includes(account.id), "the account id never crosses");

  /* One use: the same code again is the one refusal. */
  const again = await ctx.linkCore.verifyLinkCode(store, {
    code: issued.code, discordId: "222",
  }, ctx.engine, T0 + 2000);
  assert.deepEqual(again, { ok: false, reason: "link-code-refused" });

  const standing = await ctx.linkCore.linkStanding(store,
    { discordId: "111" }, ctx.engine);
  assert.equal(standing.ok, true);
  assert.equal(standing.standing, true);
  assert.deepEqual(standing.presence, want);
  const noSeat = await ctx.linkCore.linkStanding(store,
    { discordId: "999" }, ctx.engine);
  assert.deepEqual(noSeat, { ok: true, standing: false });

  const status = await ctx.linkCore.linkStatus(store, account, ctx.engine);
  assert.equal(status.ok, true);
  assert.equal(status.linked, true);
  assert.deepEqual(status.presence, want);
});

test("the seat law: seat-linked leaves the code unspent; re-linking moves the grant", async () => {
  const ctx = await server();
  const store = ctx.createDoubleStore();
  const second = secondSparkText();
  const a = await keeperWithSpark(ctx, store, "link-a2@example.org", RICH_STRING);
  const b = await keeperWithSpark(ctx, store, "link-b2@example.org", second.text);

  const issuedA = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0);
  const linkedA = await ctx.linkCore.verifyLinkCode(store, {
    code: issuedA.code, discordId: "111",
  }, ctx.engine, T0 + 1000);
  assert.equal(linkedA.ok, true);

  /* B's code at A's seat: refused seat-linked, and
   * the code is NOT spent — it links a free seat. */
  const issuedB = await ctx.linkCore.issueLinkCode(store, b, ctx.engine, T0);
  const refused = await ctx.linkCore.verifyLinkCode(store, {
    code: issuedB.code, discordId: "111",
  }, ctx.engine, T0 + 2000);
  assert.deepEqual(refused, { ok: false, reason: "seat-linked" });
  const linkedB = await ctx.linkCore.verifyLinkCode(store, {
    code: issuedB.code, discordId: "222",
  }, ctx.engine, T0 + 3000);
  assert.equal(linkedB.ok, true, "the refused code still spends at a free seat");
  assert.equal(linkedB.presence.name, second.companion.name);

  /* A re-links at a new seat: the grant moves, the
   * old seat's standing falls, the new seat stands. */
  const issuedA2 = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0 + 4000);
  const moved = await ctx.linkCore.verifyLinkCode(store, {
    code: issuedA2.code, discordId: "333",
  }, ctx.engine, T0 + 5000);
  assert.equal(moved.ok, true);
  const oldSeat = await ctx.linkCore.linkStanding(store,
    { discordId: "111" }, ctx.engine);
  assert.deepEqual(oldSeat, { ok: true, standing: false });
  const newSeat = await ctx.linkCore.linkStanding(store,
    { discordId: "333" }, ctx.engine);
  assert.equal(newSeat.standing, true);
  const grant = await store.getLinkGrantByAccount(a.id);
  assert.equal(grant.discordId, "333", "one account stands at one seat");
});

test("revoke and account end delete the grant and the code", async () => {
  const ctx = await server();
  const store = ctx.createDoubleStore();
  const a = await keeperWithSpark(ctx, store, "link-a3@example.org", RICH_STRING);

  const issued = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0);
  await ctx.linkCore.verifyLinkCode(store, {
    code: issued.code, discordId: "111",
  }, ctx.engine, T0 + 1000);
  const revoked = await ctx.linkCore.revokeLink(store, a);
  assert.deepEqual(revoked, { ok: true });
  const afterRevoke = await ctx.linkCore.linkStanding(store,
    { discordId: "111" }, ctx.engine);
  assert.deepEqual(afterRevoke, { ok: true, standing: false });
  const statusAfter = await ctx.linkCore.linkStatus(store, a, ctx.engine);
  assert.deepEqual(statusAfter, { ok: true, linked: false });

  /* Link again, then end the account: the grant and
   * an outstanding fresh code die with the account. */
  const issued2 = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0 + 2000);
  await ctx.linkCore.verifyLinkCode(store, {
    code: issued2.code, discordId: "111",
  }, ctx.engine, T0 + 3000);
  const issued3 = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0 + 4000);
  const ended = await ctx.accountsCore.endAccount(store, a);
  assert.equal(ended.ok, true);
  const afterEnd = await ctx.linkCore.linkStanding(store,
    { discordId: "111" }, ctx.engine);
  assert.deepEqual(afterEnd, { ok: true, standing: false });
  assert.equal(await store.getLinkGrantByAccount(a.id), null);
  const deadCode = await ctx.linkCore.verifyLinkCode(store, {
    code: issued3.code, discordId: "555",
  }, ctx.engine, T0 + 5000);
  assert.deepEqual(deadCode, { ok: false, reason: "link-code-refused" });
});

test("no Spark at the door, a replaced code, an expired code, a wrong code", async () => {
  const ctx = await server();
  const store = ctx.createDoubleStore();

  const bare = await ctx.accountsCore.registerWithPassword(store, {
    email: "link-bare@example.org", password: "a-keeper-password",
    adultConfirmed: true,
  }, T0, SECRET);
  assert.equal(bare.ok, true);
  const noSpark = await ctx.linkCore.issueLinkCode(
    store, bare.account, ctx.engine, T0);
  assert.deepEqual(noSpark, { ok: false, reason: "no-spark-at-the-door" });

  const a = await keeperWithSpark(ctx, store, "link-a4@example.org", RICH_STRING);
  const first = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0);
  const second = await ctx.linkCore.issueLinkCode(store, a, ctx.engine, T0 + 1000);
  assert.notEqual(first.code, second.code);
  const replaced = await ctx.linkCore.verifyLinkCode(store, {
    code: first.code, discordId: "111",
  }, ctx.engine, T0 + 2000);
  assert.deepEqual(replaced, { ok: false, reason: "link-code-refused" },
    "a fresh issue replaces the outstanding code whole");

  const expired = await ctx.linkCore.verifyLinkCode(store, {
    code: second.code, discordId: "111",
  }, ctx.engine, T0 + 1000 + ctx.linkCore.LINK_CODE_TTL_MS + 1);
  assert.deepEqual(expired, { ok: false, reason: "link-code-refused" });

  const wrong = await ctx.linkCore.verifyLinkCode(store, {
    code: "ZZZZ-ZZZZ", discordId: "111",
  }, ctx.engine, T0);
  assert.deepEqual(wrong, { ok: false, reason: "link-code-refused" });
  const shapeless = await ctx.linkCore.verifyLinkCode(store, {
    code: "not a code", discordId: "111",
  }, ctx.engine, T0);
  assert.deepEqual(shapeless, { ok: false, reason: "link-code-refused" });
});

test("the function: the bot's roads answer 200; the keeper's roads want a session", async () => {
  process.env.ACCOUNTS_STORE = "double";
  process.env.ACCOUNTS_SESSION_SECRET = SECRET;
  const handler = (await import("../netlify/functions/discord-link.mjs")).default;
  const post = (body) => handler(new Request(
    "https://codexofreality.org/.netlify/functions/discord-link", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }));

  const refused = await (await post({
    action: "verify", code: "ABCD-EFGH", discordId: "42",
  })).json();
  assert.deepEqual(refused, { ok: false, reason: "link-code-refused" });

  const standing = await (await post({
    action: "standing", discordId: "42",
  })).json();
  assert.deepEqual(standing, { ok: true, standing: false });

  const noSession = await post({ action: "issue" });
  assert.equal(noSession.status, 401);
  assert.deepEqual(await noSession.json(), { ok: false, reason: "session" });

  const get = await handler(new Request(
    "https://codexofreality.org/.netlify/functions/discord-link"));
  assert.equal(get.status, 200);
  const state = await get.json();
  assert.equal(state.ok, true);
  assert.equal(state.discordLink, true);
  assert.equal(state.store, "double");
});

test("the door's shape stands in the files", () => {
  const fn = read("netlify/functions/discord-link.mjs");
  assert.ok(fn.includes('from "./lib/discord-link-core.mjs"'),
    "the function speaks through the link core");
  assert.ok(fn.includes('from "./lib/accounts-core.mjs"'),
    "the session gate is the accounts core's own");
  const page = read("docs/account.html");
  assert.ok(page.includes('id="acct-home-discord"'),
    "the account page holds the Link your Discord room");
  assert.ok(page.includes("Link your Discord"));
  const client = read("docs/assets/js/spark-account.js");
  for (const name of ["discordLinkIssue", "discordLinkStatus", "discordLinkRevoke"]) {
    assert.ok(client.includes(name), `the client carries ${name}`);
  }
});
