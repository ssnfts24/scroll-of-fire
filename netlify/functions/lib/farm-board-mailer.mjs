"use strict";
/*
 * The Farm Board's letter road (Dec 14, 2026).
 *
 * Plain SMTP, spoken by hand over a socket, because the
 * board's one letter (a sign-in link) should not need a
 * service, an account with a provider, or a fee: it needs
 * a mailbox the house already holds. The connection is
 * read from environment NAMES only, set by Aaron in this
 * host's settings (his one paste for this surface):
 *   FARM_MAIL_HOST  the mail server, e.g. smtp.gmail.com
 *   FARM_MAIL_USER  the mailbox that sends (also the From,
 *                   unless FARM_MAIL_FROM names another)
 *   FARM_MAIL_PASS  that mailbox's app password
 *   FARM_MAIL_PORT  optional; 465 (the default) speaks
 *                   TLS from the first byte, 587 speaks
 *                   plainly and steps up with STARTTLS
 *   FARM_MAIL_FROM  optional From address
 * No value is ever logged, returned, or stored in this
 * repo. With any of the three standing names absent the
 * factory returns null and the board's letter road stands
 * unconfigured: fail-closed, like every seat at this door.
 *
 * The conversation itself is small and strict: greet,
 * EHLO, step up to TLS where the port asks for it, AUTH
 * LOGIN, one letter, quit. Any answer off the expected
 * code ends the talk and the send reports failure; the
 * core strikes the link it had minted, so a letter that
 * did not go out never leaves a standing link behind.
 *
 * The socket road is injectable (deps.connect) so the
 * bench can prove the whole conversation against a stub
 * server on this machine, and createCaptureMailer stands
 * as the capture transport the core's proofs run against:
 * it keeps every letter it is handed and sends nothing.
 *
 * Repair note (Dec 14, 2026, the resumption hand): the
 * first hand's send() wrapped the connection's step in a
 * local step that wrote the command itself and then called
 * conn.step with the same command, which writes it again:
 * every command would have gone down the wire twice, and
 * the doubled replies would have thrown every later step
 * off its expected code. The wrapper is gone; send() now
 * speaks through the connection's own step, which is the
 * one writer. The same pass dropped a stray no-op data
 * listener in conversation(). The conversation's contract
 * for deps.connect: it resolves to { step(command|null,
 * expect) -> code, startTls(), end() }.
 */

import net from "node:net";
import tls from "node:tls";

const STEP_TIMEOUT_MS = 15000;

function b64(text) {
  return Buffer.from(String(text), "utf8").toString("base64");
}

/* A line-buffered conversation over a duplex stream. */
function conversation(socket) {
  let buffer = "";
  const waiters = [];
  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    let at;
    while ((at = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, at).replace(/\r$/, "");
      buffer = buffer.slice(at + 1);
      if (waiters.length) waiters.shift()(line);
      else pending.push(line);
    }
  });
  const pending = [];
  function nextLine() {
    if (pending.length) return Promise.resolve(pending.shift());
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("smtp step timed out")), STEP_TIMEOUT_MS);
      waiters.push((line) => { clearTimeout(timer); resolve(line); });
      socket.once("error", (err) => { clearTimeout(timer); reject(err); });
    });
  }
  async function reply() {
    /* Multi-line replies run "250-..." until "250 ...". */
    let line = await nextLine();
    const code = line.slice(0, 3);
    while (line.length > 3 && line[3] === "-") line = await nextLine();
    return { code, line };
  }
  async function step(command, expect) {
    if (command !== null) socket.write(command + "\r\n");
    const { code } = await reply();
    if (!expect.includes(code)) throw new Error("smtp step refused: " + code);
    return code;
  }
  return { step, reply, socket };
}

async function defaultConnect({ host, port, secure }) {
  const raw = secure
    ? tls.connect({ host, port, servername: host })
    : net.connect({ host, port });
  await new Promise((resolve, reject) => {
    raw.once(secure ? "secureConnect" : "connect", resolve);
    raw.once("error", reject);
  });
  let talk = conversation(raw);
  return {
    write: (text) => raw.write(text),
    step: talk.step,
    async startTls() {
      const upgraded = tls.connect({ socket: raw, servername: host });
      await new Promise((resolve, reject) => {
        upgraded.once("secureConnect", resolve);
        upgraded.once("error", reject);
      });
      talk = conversation(upgraded);
      this.write = (text) => upgraded.write(text);
      this.step = talk.step;
      this._socket = upgraded;
    },
    end() {
      try { (this._socket || raw).end(); } catch { /* already gone */ }
      try { (this._socket || raw).destroy(); } catch { /* already gone */ }
    },
    _socket: raw,
  };
}

function buildLetter({ from, to, subject, text }) {
  const date = new Date().toUTCString();
  const body = String(text).replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
  return [
    "From: " + from,
    "To: " + to,
    "Subject: " + subject,
    "Date: " + date,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "",
    body,
    ".",
    "",
  ].join("\r\n");
}

/**
 * The SMTP transport. env names are read here and nowhere
 * else; deps.connect may replace the socket road (bench
 * proofs). Returns null when the road is not configured.
 */
export function createFarmMailer(env, deps = {}) {
  const host = env && env.FARM_MAIL_HOST;
  const user = env && env.FARM_MAIL_USER;
  const pass = env && env.FARM_MAIL_PASS;
  if (!host || !user || !pass) return null;
  const port = Number(env.FARM_MAIL_PORT) || 465;
  const from = (env && env.FARM_MAIL_FROM) || user;
  const secure = port === 465;
  const connect = deps.connect || defaultConnect;

  return {
    kind: "smtp",
    from,

    async send(message) {
      let conn = null;
      try {
        conn = await connect({ host, port, secure });
        if (!conn || typeof conn.step !== "function") throw new Error("smtp road incomplete");
        /* The connection's step is the one writer: it sends
         * the command (when one is given) and reads the reply
         * down to its code. It is reached through the object
         * every time, never captured: startTls swaps in the
         * stepped-up conversation, and the steps after it
         * must speak through the new one. DATA's letter
         * itself rides conn.write. */
        const step = (command, expect) => conn.step(command, expect);
        await step(null, ["220"]);
        await step("EHLO codexofreality.org", ["250"]);
        if (!secure) {
          await step("STARTTLS", ["220"]);
          await conn.startTls();
          await step("EHLO codexofreality.org", ["250"]);
        }
        await step("AUTH LOGIN", ["334"]);
        await step(b64(user), ["334"]);
        await step(b64(pass), ["235"]);
        await step("MAIL FROM:<" + from + ">", ["250"]);
        await step("RCPT TO:<" + message.to + ">", ["250", "251"]);
        await step("DATA", ["354"]);
        if (typeof conn.write !== "function") throw new Error("smtp road incomplete");
        conn.write(buildLetter({ from, to: message.to, subject: message.subject, text: message.text }));
        await step(null, ["250"]);
        try { await step("QUIT", ["221"]); } catch { /* the letter is already gone */ }
        return { ok: true };
      } catch (err) {
        return { ok: false, reason: "smtp", detail: String(err && err.message || err) };
      } finally {
        if (conn && typeof conn.end === "function") conn.end();
      }
    },
  };
}

/**
 * The capture transport: keeps every letter it is handed,
 * sends nothing. The core's shape for a configured mailer
 * is { configured: true, send }; this returns exactly
 * that, with the kept letters on .sent for the proofs.
 */
export function createCaptureMailer() {
  const sent = [];
  return {
    kind: "capture",
    from: "farm-board@capture.local",
    configured: true,
    sent,
    async send(message) {
      sent.push({ to: message.to, subject: message.subject, text: message.text });
      return { ok: true };
    },
  };
}

/** The unconfigured mailer, in the core's shape. */
export function unconfiguredMailer() {
  return {
    kind: "unconfigured",
    configured: false,
    async send() { return { ok: false, reason: "mailer-unconfigured" }; },
  };
}

/** Wrap a transport from createFarmMailer in the core's
 * shape; null (unconfigured) maps to unconfiguredMailer. */
export function mailerForCore(transport) {
  if (!transport) return unconfiguredMailer();
  return {
    kind: transport.kind,
    from: transport.from,
    configured: true,
    send: (message) => transport.send(message),
  };
}
