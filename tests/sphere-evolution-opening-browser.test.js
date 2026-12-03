/*
 * How It Grew, in a real browser (Part D, Dec 2, 2026).
 *
 * The film is retired, and this test proves the retirement
 * on the real page: a first visit at phone width meets NO
 * opening at all — no overlay, however long the page stands.
 * The staged history appears only when a keeper act opens
 * it (here, the test calls the same openStaged() door the
 * walk's "How It Grew" segment uses), and then it is
 * keeper-paced: the stage does not change on its own, Next
 * steps it, and closing it writes no seen flag.
 */

const test = require("node:test");
const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");

const root = path.resolve(__dirname, "..");
const chromium = [
  process.env.CHROMIUM_PATH,
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
].find((candidate) => candidate && fs.existsSync(candidate));

function createServer() {
  const types = {
    ".css": "text/css",
    ".html": "text/html",
    ".js": "text/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".webmanifest": "application/manifest+json",
    ".webp": "image/webp",
  };
  return http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(`${root}${path.sep}`)) {
      response.writeHead(403).end();
      return;
    }
    fs.stat(file, (statError, stat) => {
      const target = statError || stat.isDirectory() ? path.join(file, "index.html") : file;
      fs.readFile(target, (readError, contents) => {
        if (readError) {
          response.writeHead(404).end();
          return;
        }
        response.writeHead(200, {
          "Content-Type": types[path.extname(target)] || "application/octet-stream",
          "Cache-Control": "no-store",
        });
        response.end(contents);
      });
    });
  });
}

async function waitFor(check, timeout = 30000, label = "browser state") {
  const until = Date.now() + timeout;
  while (Date.now() < until) {
    let ok = false;
    try {
      ok = await check();
    } catch {
      ok = false;
    }
    if (ok) return;
    await delay(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function launch(t) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const { port: sitePort } = server.address();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "sof-evo-opening-"));
  const browser = childProcess.spawn(chromium, [
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=swiftshader",
    "--enable-unsafe-swiftshader",
    "--remote-allow-origins=*",
    "--remote-debugging-port=0",
    `--user-data-dir=${profile}`,
    "about:blank",
  ], { stdio: "ignore" });

  const activePortPath = path.join(profile, "DevToolsActivePort");
  await waitFor(() => fs.existsSync(activePortPath), 60000, "DevTools port");
  const [debugPort] = fs.readFileSync(activePortPath, "utf8").trim().split(/\r?\n/);
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const page = targets.find((target) => target.type === "page");
  assert.ok(page, "Chromium exposes a page target");

  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  });
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
    setTimeout(() => {
      if (pending.has(id)) {
        pending.delete(id);
        reject(new Error(`Chromium command timed out: ${method}`));
      }
    }, 90000).unref();
  });
  const evaluate = async (expression) => {
    const result = await call("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Browser evaluation failed");
    }
    return result.result.value;
  };
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Emulation.setDeviceMetricsOverride", {
    width: 390, height: 844, deviceScaleFactor: 1, mobile: true,
  });
  await call("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 1 });

  t.after(async () => {
    try { socket.close(); } catch { /* already closed */ }
    browser.kill("SIGKILL");
    server.close();
    fs.rmSync(profile, { recursive: true, force: true });
  });
  return { evaluate, call, sitePort };
}


test("How It Grew: no opening on a visit; the staged form stands only when opened, at the keeper's pace", async (t) => {
  if (!chromium || typeof WebSocket !== "function") {
    t.skip("A local Chromium binary and Node WebSocket support are required");
    return;
  }
  const { evaluate, sitePort } = await launch(t);
  const url = `http://127.0.0.1:${sitePort}/docs/living-time-sphere.html`;
  await evaluate(`window.location.href = ${JSON.stringify(url)}`).catch(() => {});
  await delay(6000);

  // No autoplay: nothing stands over the Sphere, and the
  // staged module has not even been loaded by the visit.
  assert.equal(await evaluate(`!!document.querySelector("[data-evolution-opening]")`), false,
    "no opening overlay appears on a first visit");
  assert.equal(await evaluate(`typeof window.SphereEvolutionOpening`), "undefined",
    "the history module is not loaded by a visit");

  // A keeper act loads it lazily and opens the staged form.
  await evaluate(`window.__sofLoadSphereHistory()`);
  await waitFor(async () => evaluate(`typeof window.SphereEvolutionOpening === "object"`), 15000, "staged module load");
  await evaluate(`window.SphereEvolutionOpening.openStaged()`);
  await waitFor(async () => evaluate(
    `document.querySelector("[data-evolution-opening]")?.dataset.stage === "calendars"`), 15000, "calendars stage");

  // Keeper-paced: time passes and the stage does not move.
  await delay(3500);
  assert.equal(await evaluate(
    `document.querySelector("[data-evolution-opening]")?.dataset.stage`), "calendars",
    "the staged form never advances on its own");

  // The keeper steps it.
  await evaluate(`document.querySelector('[data-evo="next"]').click()`);
  await waitFor(async () => evaluate(
    `document.querySelector("[data-evolution-opening]")?.dataset.stage === "first-sphere"`), 10000, "first-sphere stage");

  // Closing writes no seen flag — that flag retired with the film.
  await evaluate(`document.querySelector('[data-evo="skip"]').click()`);
  await waitFor(async () => evaluate(
    `!document.querySelector("[data-evolution-opening]")`), 10000, "staged form closed");
  assert.equal(await evaluate(`localStorage.getItem("sof.sphere.evolutionOpening.v2")`), null,
    "no seen flag is written by the staged form");
});
