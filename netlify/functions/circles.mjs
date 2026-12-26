/*
 * The Circle's side of the door (Build A, Stage 2;
 * design: circle-farm-app-design-2026-11-29).
 *
 * Served by Netlify at /.netlify/functions/circles on
 * codexofreality.org only. A SIBLING of the accounts
 * function, not a part of it: the accounts store is
 * per-account by construction, and a Circle is one line
 * space shared by several accounts under a membership
 * roster — so the Circle rides its own function over the
 * same Atlas database and the same door session, and the
 * live Whole Record road is never touched. The law lives
 * in lib/circles-core.mjs; the stores in
 * lib/circles-store-atlas.mjs (production) and
 * lib/circles-store-double.mjs (proofs only, selected by
 * ACCOUNTS_STORE=double, forbidden in production by the
 * deployment checklist — the same switch the accounts
 * function reads).
 *
 *   GET   -> public state: whether the circles side is
 *            configured, the store kind.
 *   POST  -> one JSON envelope, {action, session, ...}:
 *            create        {circleId}              -> founding keeper
 *            invite        {circleId, inviteHash, expiresAt}
 *            join          {inviteHash}            -> roster + circleId
 *            push          {circleId, lines}       -> append-only, sealed
 *            pull          {circleId}              -> the line set + roster
 *            mine          {}                      -> my circle ids
 *            leave         {circleId}
 *            remove-member {circleId, memberId}    -> founding keeper only
 *
 * Everything past the status needs a live door session
 * over a standing account — the accounts door's own
 * session, proven by accounts-core's readSessionChecked under
 * ACCOUNTS_SESSION_SECRET. Fail-closed throughout: an
 * unconfigured store answers "unconfigured" and does
 * nothing. No credential is ever logged, returned, or
 * stored in this repo.
 */

import { readSessionChecked } from "./lib/accounts-core.mjs";
import {
  createCircle,
  joinCircle,
  leaveCircle,
  mintInvite,
  myCircles,
  pullCircleLines,
  pushCircleLines,
  removeMember,
} from "./lib/circles-core.mjs";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/* The handler, built over two stores so the proofs can
 * drive the very envelope production serves, over the
 * double stores (the gate-g pattern: the law's proofs run
 * against the double; the live-Atlas proof rides the
 * standing environment). */
export function createHandler({ accountsStore, circlesStore }) {
  return async function handler(request) {
    if (request.method === "GET") {
      return json(200, {
        ok: true,
        circles: true,
        store: circlesStore.kind,
        note: "A Circle is a small group with one shared day. "
          + "The door carries its record sealed — it cannot read "
          + "a word of what a circle holds.",
      });
    }
    if (request.method !== "POST") return json(405, { ok: false, reason: "method" });

    let body;
    try {
      body = await request.json();
    } catch {
      return json(400, { ok: false, reason: "json-shape" });
    }
    const action = body?.action;
    const nowMs = Date.now();
    const sessionSecret = process.env.ACCOUNTS_SESSION_SECRET || null;

    // Everything past here needs a live session over a
    // standing account — the accounts door's own gate.
    const session = await readSessionChecked(accountsStore, body?.session, sessionSecret, nowMs);
    if (!session) return json(401, { ok: false, reason: "session" });
    const account = await accountsStore.getAccountById(session.accountId);
    if (!account) return json(401, { ok: false, reason: "session" });

    if (action === "create") {
      const result = await createCircle(circlesStore, account,
        { circleId: body.circleId }, nowMs);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "invite") {
      const result = await mintInvite(circlesStore, account, {
        circleId: body.circleId,
        inviteHash: body.inviteHash,
        expiresAt: body.expiresAt,
      }, nowMs);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "join") {
      const result = await joinCircle(circlesStore, account,
        { inviteHash: body.inviteHash }, nowMs);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "push") {
      const result = await pushCircleLines(circlesStore, account,
        body.circleId, body.lines);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "pull") {
      const result = await pullCircleLines(circlesStore, account, body.circleId);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "mine") {
      const result = await myCircles(circlesStore, account);
      return json(200, result);
    }
    if (action === "leave") {
      const result = await leaveCircle(circlesStore, account, body.circleId);
      return json(result.ok ? 200 : 400, result);
    }
    if (action === "remove-member") {
      const result = await removeMember(circlesStore, account,
        body.circleId, body.memberId);
      return json(result.ok ? 200 : 400, result);
    }
    return json(400, { ok: false, reason: "action-unknown" });
  };
}

let handlerPromise = null;

async function getHandler() {
  if (!handlerPromise) {
    handlerPromise = (async () => {
      if (process.env.ACCOUNTS_STORE === "double") {
        const { createDoubleStore } = await import("./lib/accounts-store-double.mjs");
        const { createCirclesDoubleStore } = await import("./lib/circles-store-double.mjs");
        return createHandler({
          accountsStore: createDoubleStore(),
          circlesStore: createCirclesDoubleStore(),
        });
      }
      const { createAtlasStore } = await import("./lib/accounts-store-atlas.mjs");
      const { createCirclesAtlasStore } = await import("./lib/circles-store-atlas.mjs");
      return createHandler({
        accountsStore: await createAtlasStore(),
        circlesStore: await createCirclesAtlasStore(),
      });
    })();
  }
  return handlerPromise;
}

export default async function handler(request) {
  if (request.method === "GET") {
    let storeKind = "unconfigured";
    try {
      storeKind = (await (async () => {
        if (process.env.ACCOUNTS_STORE === "double") {
          const { createCirclesDoubleStore } = await import("./lib/circles-store-double.mjs");
          return createCirclesDoubleStore();
        }
        const { createCirclesAtlasStore } = await import("./lib/circles-store-atlas.mjs");
        return createCirclesAtlasStore();
      })()).kind;
    } catch {
      storeKind = "unconfigured";
    }
    if (storeKind === "unconfigured") {
      return json(200, {
        ok: true,
        circles: false,
        store: "unconfigured",
        note: "The circles side of the door is not configured yet.",
      });
    }
  }
  let built;
  try {
    built = await getHandler();
  } catch {
    return json(503, { ok: false, reason: "door-unconfigured" });
  }
  return built(request);
}
