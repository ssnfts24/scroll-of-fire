/*
 * The Circle's door road — DOUBLE-PROVEN (Build A,
 * Stages 2 + 4).
 *
 * Every proof runs against the DOUBLE stores
 * (accounts-store-double + circles-store-double) through
 * the circles function's own handler envelope — the same
 * pattern the Gate G proofs set: the law is proven
 * against the double; the live-Atlas proof rides the
 * accounts door's standing environment (the same
 * database, its own collections) and is reported as owed
 * until a keeper's real circle travels it.
 *
 * What is proven: two simulated members — two accounts,
 * two devices' worth of local state — write to one circle
 * through the road and both read back the identical
 * merged record, byte for byte; a non-member account
 * reads nothing and writes nothing; a tampered line is
 * refused by name; an unsealed line is refused outright;
 * the invite road joins a second member by code, the
 * code's hash being the whole of what the door ever sees
 * of it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

import {
  requestMagicLink,
  verifyMagicLink,
} from "../netlify/functions/lib/accounts-core.mjs";
import { createDoubleStore } from "../netlify/functions/lib/accounts-store-double.mjs";
import { createCirclesDoubleStore } from "../netlify/functions/lib/circles-store-double.mjs";
import { pushCircleLines } from "../netlify/functions/lib/circles-core.mjs";
import { createHandler } from "../netlify/functions/circles.mjs";

const require = createRequire(import.meta.url);
const Circle = require("../docs/assets/js/circle-record.js");
const Door = require("../docs/assets/js/circle-door.js");

const SECRET = "test-session-secret-not-a-credential";
process.env.ACCOUNTS_SESSION_SECRET = SECRET;

const NOW = Date.now();

async function signedIn(accountsStore, email) {
  const req = await requestMagicLink(accountsStore,
    { email, adultConfirmed: true }, NOW);
  assert.equal(req.ok, true);
  const ver = await verifyMagicLink(accountsStore,
    { token: req.token }, NOW + 1000, SECRET);
  assert.equal(ver.ok, true);
  return ver; // { session, account }
}

function makeRoad(handler) {
  return (session) => async (body) => {
    const res = await handler(new Request("https://example.test/circles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, session }),
    }));
    return { status: res.status, data: await res.json() };
  };
}

const fixedBytes = (seedByte) => (n) => {
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = (seedByte + i * 7) & 0xff;
  return out;
};

test("two members, two devices: one circle, one identical record", async () => {
  const accountsStore = createDoubleStore();
  const circlesStore = createCirclesDoubleStore();
  const handler = createHandler({ accountsStore, circlesStore });

  const aaron = await signedIn(accountsStore, "aaron@example.org");
  const irene = await signedIn(accountsStore, "irene@example.org");
  const stranger = await signedIn(accountsStore, "stranger@example.org");
  const roadAaron = makeRoad(handler)(aaron.session);
  const roadIrene = makeRoad(handler)(irene.session);
  const roadStranger = makeRoad(handler)(stranger.session);

  /* ---- Aaron founds the circle on his device ---- */
  const circleId = "cir-0123456789abcdef0123";
  const secret = Door.newCircleSecret(fixedBytes(3));
  let n = 0;
  const rng = () => ("u" + (++n).toString(16).padStart(3, "0"));
  let aaronRec = Circle.foundCircle({
    id: circleId, name: "The Farm Circle",
    keeperId: aaron.account.id, keeperName: "Aaron",
    at: "2026-11-29T21:50:00.000Z", rng,
  });
  aaronRec = Circle.withSeal(aaronRec);
  const carrierAaron = Door.createCarrier({
    circleId, secret, call: roadAaron,
  });
  assert.equal((await carrierAaron.create()).ok, true);
  assert.equal((await carrierAaron.pushRecord(aaronRec)).ok, true);

  /* ---- a non-member reads nothing and writes nothing ---- */
  const strangerPull = await roadStranger({ action: "pull", circleId });
  assert.equal(strangerPull.status, 400);
  assert.equal(strangerPull.data.reason, "not-a-member");
  assert.equal(strangerPull.data.lines, undefined, "not even a count leaks");
  const carrierStranger = Door.createCarrier({
    circleId, secret, call: roadStranger,
  });
  const strangerPush = await carrierStranger.pushRecord(aaronRec);
  assert.equal(strangerPush.ok, false);
  assert.equal(strangerPush.reason, "not-a-member");

  /* ---- the invite road: Aaron mints, Irene joins by code ---- */
  const code = Door.makeInviteCode({
    circleId, name: "The Farm Circle", secret,
    byName: "Aaron", expiresAt: NOW + 7 * 24 * 60 * 60 * 1000,
  });
  assert.equal((await carrierAaron.mintInvite(code)).ok, true);
  const joined = await Door.joinByCode(code, roadIrene);
  assert.equal(joined.ok, true);
  assert.equal(joined.circleId, circleId);
  assert.equal(joined.secret, secret,
    "the secret travels inside the code — the door saw only its hash");
  const spent = await Door.joinByCode(code, roadStranger);
  assert.equal(spent.ok, false);
  assert.equal(spent.reason, "invite-used", "an invite is spent once");

  /* ---- Irene's device reads back the identical record ---- */
  const carrierIrene = Door.createCarrier({
    circleId, secret: joined.secret, call: roadIrene,
  });
  const pulled = await carrierIrene.pullRecord();
  assert.equal(pulled.ok, true);
  assert.deepEqual(pulled.unopened, []);
  assert.equal(Circle.compose(Circle.withSeal(pulled.record)),
    Circle.compose(aaronRec),
    "what Irene's device rebuilds is byte-identical to what Aaron's holds");

  /* ---- Irene writes; Aaron reads the merged whole ---- */
  let ireneRec = pulled.record;
  const note = Circle.makeEntry("A",
    { subject: "Pearl the goat", text: "Bred on Pattern Day 220.", data: { bredPd: 220 } },
    irene.account.id, "2026-11-29T22:03:00.000Z", rng);
  ireneRec = Circle.addEntry(ireneRec, "A", note);
  assert.equal((await carrierIrene.pushRecord(ireneRec)).ok, true);

  const aaronPulled = await carrierAaron.pullRecord();
  assert.equal(aaronPulled.ok, true);
  const aaronMerged = Circle.mergedWith(aaronRec, aaronPulled.record);
  const ireneMerged = Circle.mergedWith(ireneRec,
    (await carrierIrene.pullRecord()).record);
  assert.equal(Circle.compose(aaronMerged), Circle.compose(ireneMerged),
    "both devices fold the road's lines into the identical merged record");
  assert.equal(Circle.deriveState(aaronMerged).places.A.length, 1);
  assert.equal(Circle.deriveState(aaronMerged).name, "The Farm Circle");

  /* ---- mine: each keeper sees their own circles only ---- */
  const mineAaron = await Door.myCircles(roadAaron);
  assert.deepEqual(mineAaron.circles.map((c) => c.id), [circleId]);
  const mineStranger = await Door.myCircles(roadStranger);
  assert.deepEqual(mineStranger.circles, []);
});

test("a tampered line is refused by name; an unsealed line is refused outright", async () => {
  const accountsStore = createDoubleStore();
  const circlesStore = createCirclesDoubleStore();
  const aaron = await signedIn(accountsStore, "aaron@example.org");
  const account = aaron.account;
  const circleId = "cir-0123456789abcdef0123";
  const secret = Door.newCircleSecret(fixedBytes(9));
  const handler = createHandler({ accountsStore, circlesStore });
  const road = makeRoad(handler)(aaron.session);
  const carrier = Door.createCarrier({ circleId, secret, call: road });
  await carrier.create();

  let n = 0;
  const rng = () => ("t" + (++n).toString(16).padStart(3, "0"));
  let rec = Circle.foundCircle({
    id: circleId, name: "The Farm Circle",
    keeperId: account.id, keeperName: "Aaron",
    at: "2026-11-29T21:50:00.000Z", rng,
  });
  rec = Circle.withSeal(rec);
  const key = await Door.deriveKey(secret, circleId);
  const lines = await Door.dealRecord(rec, key);

  /* Flip a letter inside one envelope: the content
   * address no longer checks out over it. */
  const tampered = lines.map((l) => ({ ...l, value: { ...l.value } }));
  tampered[0].value.ct = (tampered[0].value.ct.startsWith("A") ? "B" : "A") +
    tampered[0].value.ct.slice(1);
  const result = await pushCircleLines(circlesStore, account, circleId, tampered);
  assert.equal(result.accepted.length, lines.length - 1);
  assert.deepEqual(result.refused,
    [{ lineId: tampered[0].lineId, reason: "line-id-mismatch" }]);

  /* A line the door could read is refused by shape:
   * circle lines are sealed, always. */
  const unsealed = [{
    lineId: "0".repeat(64), address: "s1:abc",
    value: { text: "plain words the door must never hold" },
  }];
  const refused = await pushCircleLines(circlesStore, account, circleId, unsealed);
  assert.deepEqual(refused.refused,
    [{ lineId: "0".repeat(64), reason: "line-shape" }]);
  const held = await circlesStore.getLines(circleId);
  assert.equal(held.length, lines.length - 1,
    "only the true lines stand at the door");
});

test("the handler gates on the door's own session", async () => {
  const accountsStore = createDoubleStore();
  const circlesStore = createCirclesDoubleStore();
  const handler = createHandler({ accountsStore, circlesStore });
  const noSession = await handler(new Request("https://example.test/circles", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "mine" }),
  }));
  assert.equal(noSession.status, 401);
  const status = await handler(new Request("https://example.test/circles"));
  const body = await status.json();
  assert.equal(body.ok, true);
  assert.equal(body.store, "double");
});
