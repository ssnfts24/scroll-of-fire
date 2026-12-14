"use strict";
/*
 * The Farm Board's page hand (Dec 14, 2026).
 *
 * Plain and small, like the room it serves. It talks to
 * one function (/.netlify/functions/farm-board) and holds
 * exactly one thing between visits: this phone's device
 * token, in localStorage under "farm-board-device" — the
 * token itself, whose hash alone stands on the server.
 * A sign-in link in the address (?key=...) is redeemed
 * once, on arrival, and the address is cleaned at once,
 * so the link never lingers in the bar or the history.
 *
 * Everything the server answers is shown in its own
 * words; the board's sentences stand in the status line
 * at the top. All household text is put on the page with
 * textContent, never as markup.
 *
 * The Pattern line under the civil date is read from the
 * site's standing calendar machinery (PatternCalendar,
 * loaded ahead of this script) at the sunset standard —
 * the count is never forked here. If that machinery is
 * somehow absent, the line simply stays quiet.
 */

(() => {
  const API = "/.netlify/functions/farm-board";
  const TOKEN_KEY = "farm-board-device";

  const $ = (id) => document.getElementById(id);
  const wordsEl = $("farm-words");
  const doorEl = $("farm-door");
  const insideEl = $("farm-inside");

  let board = null; /* the last whole board the server sent */
  let editingId = null;

  function say(words) {
    wordsEl.textContent = words || "";
  }

  function deviceToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
  }
  function keepToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch { /* a phone that keeps nothing just signs in again */ }
  }

  async function call(action, body) {
    const payload = Object.assign({}, body || {}, { action });
    const token = deviceToken();
    if (token) payload.deviceToken = token;
    let res;
    try {
      res = await fetch(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      return { status: 0, json: { ok: false, words: "The board could not be reached. Check the connection and try again." } };
    }
    const json = await res.json().catch(() => ({ ok: false, words: "The board answered in a way that did not read. Nothing was changed." }));
    return { status: res.status, json };
  }

  /* --- the date lines ------------------------------------ */

  function dateLines() {
    const now = new Date();
    $("farm-date").textContent = now.toLocaleDateString(undefined, {
      weekday: "long", month: "long", day: "numeric", year: "numeric",
    });
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const s = window.PatternCalendar.fromCivilDate({ date: now, timeZone: tz });
      let line;
      if (s.isDayOutOfTime) line = "The Day Out of Time · Pattern Year " + s.patternYear;
      else if (s.isDeepTimeDay) line = "The Deep Time Day · Pattern Year " + s.patternYear;
      else line = "Pattern Day " + s.dayOfPatternYear + " · " + s.moonName + ", Day " + s.day;
      $("farm-pattern").textContent = line;
    } catch { /* the line stays quiet; the board still stands */ }
  }

  /* --- small building pieces ------------------------------ */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function smallButton(label, onTap) {
    const b = el("button", "farm-button farm-button-quiet farm-button-small", label);
    b.type = "button";
    b.addEventListener("click", onTap);
    return b;
  }

  /* A taking-off button that asks once, in place. */
  function removeButton(label, onRemove) {
    const b = smallButton(label, () => {
      if (b.dataset.armed === "1") { onRemove(); return; }
      b.dataset.armed = "1";
      b.textContent = "Tap again to take it off";
      setTimeout(() => { b.dataset.armed = ""; b.textContent = label; }, 4000);
    });
    return b;
  }

  function dayName(dayKey) {
    const [y, m, d] = dayKey.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const name = dt.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
    if (dt.getTime() === today.getTime()) return "Today · " + name;
    const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
    if (dt.getTime() === tomorrow.getTime()) return "Tomorrow · " + name;
    return name;
  }

  function todayKey() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
  }

  /* --- rendering ------------------------------------------ */

  function renderMonth(events) {
    const wrap = $("farm-month");
    wrap.textContent = "";
    const now = new Date();
    const year = now.getFullYear(), month = now.getMonth();
    wrap.appendChild(el("p", "farm-month-name",
      now.toLocaleDateString(undefined, { month: "long", year: "numeric" })));
    const grid = el("div", "farm-month-grid");
    for (const dow of ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]) {
      grid.appendChild(el("span", "farm-dow", dow));
    }
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const withThings = new Set(events.map((e) => e.day));
    const pad = (n) => String(n).padStart(2, "0");
    for (let i = 0; i < first.getDay(); i++) grid.appendChild(el("span", "", ""));
    for (let d = 1; d <= daysInMonth; d++) {
      const key = year + "-" + pad(month + 1) + "-" + pad(d);
      const cell = el("button", "farm-day-cell", String(d));
      cell.type = "button";
      if (key === todayKey()) cell.classList.add("is-today");
      if (key < todayKey()) cell.classList.add("is-past");
      if (withThings.has(key)) cell.appendChild(el("span", "farm-dot", ""));
      cell.addEventListener("click", () => {
        $("farm-event-day").value = key;
        $("farm-event-what").focus();
      });
      grid.appendChild(cell);
    }
    wrap.appendChild(grid);
  }

  function renderEvents(events) {
    const host = $("farm-events");
    host.textContent = "";
    const upcoming = events.filter((e) => !e.done);
    const done = events.filter((e) => e.done);
    const shown = upcoming.concat(done);
    if (!shown.length) {
      host.appendChild(el("p", "farm-empty", "Nothing on the calendar yet. Add the first thing below."));
      return;
    }
    let currentDay = null, group = null;
    for (const event of shown) {
      if (event.day !== currentDay) {
        currentDay = event.day;
        group = el("div", "farm-day-group");
        group.appendChild(el("p", "farm-day-name", dayName(event.day)));
        host.appendChild(group);
      }
      const row = el("div", "farm-row" + (event.done ? " is-done" : ""));
      const main = event.what + (event.time ? " · " + event.time : "");
      row.appendChild(el("p", "farm-row-main", main));
      if (event.who) row.appendChild(el("p", "farm-row-meta", event.who));
      const actions = el("p", "");
      actions.appendChild(smallButton(event.done ? "Not done yet" : "Done", async () => {
        const out = await call("done-event", { id: event.id, done: !event.done });
        afterWrite(out);
      }));
      actions.appendChild(smallButton("Change", () => beginEdit(event)));
      actions.appendChild(removeButton("Take off", async () => {
        const out = await call("remove-event", { id: event.id });
        afterWrite(out);
      }));
      row.appendChild(actions);
      group.appendChild(row);
    }
  }

  function renderNotes(notes) {
    const host = $("farm-note-list");
    host.textContent = "";
    if (!notes.length) {
      host.appendChild(el("p", "farm-empty", "No notes pinned. The board is clear."));
      return;
    }
    for (const note of notes) {
      const row = el("div", "farm-row");
      row.appendChild(el("p", "farm-row-main", note.text));
      const actions = el("p", "");
      actions.appendChild(removeButton("Take down", async () => {
        const out = await call("remove-note", { id: note.id });
        afterWrite(out);
      }));
      row.appendChild(actions);
      host.appendChild(row);
    }
  }

  function renderItems(items) {
    const host = $("farm-item-list");
    host.textContent = "";
    if (!items.length) {
      host.appendChild(el("p", "farm-empty", "The list is empty. Nothing needed right now."));
      return;
    }
    for (const item of items) {
      const row = el("div", "farm-row" + (item.got ? " is-done" : ""));
      row.appendChild(el("p", "farm-row-main", item.text));
      const actions = el("p", "");
      actions.appendChild(smallButton(item.got ? "Not got yet" : "Got it", async () => {
        const out = await call("tick-item", { id: item.id, got: !item.got });
        afterWrite(out);
      }));
      actions.appendChild(removeButton("Take off", async () => {
        const out = await call("remove-item", { id: item.id });
        afterWrite(out);
      }));
      row.appendChild(actions);
      host.appendChild(row);
    }
  }

  function renderMembers(data) {
    const host = $("farm-member-list");
    host.textContent = "";
    for (const member of data.members) {
      const row = el("div", "farm-row");
      row.appendChild(el("p", "farm-row-main",
        member + (member === data.email ? " · this is you" : "")));
      if (data.founder && member !== data.email) {
        const actions = el("p", "");
        actions.appendChild(removeButton("Take off the list", async () => {
          const out = await call("remove-member", { email: member });
          if (out.json && out.json.words) say(out.json.words);
          if (out.json && out.json.ok) refresh();
        }));
        row.appendChild(actions);
      }
      host.appendChild(row);
    }
    $("farm-member-form").hidden = !data.founder;
  }

  function render(data) {
    board = data;
    renderMonth(data.events);
    renderEvents(data.events);
    renderNotes(data.notes);
    renderItems(data.items);
    renderMembers(data);
  }

  function showDoor(words) {
    insideEl.hidden = true;
    doorEl.hidden = false;
    if (words) say(words);
  }

  function showInside(data, words) {
    doorEl.hidden = true;
    insideEl.hidden = false;
    render(data);
    if (words) say(words);
  }

  function afterWrite(out) {
    if (out.json && out.json.words) say(out.json.words);
    if (out.status === 401) { keepToken(""); showDoor(out.json && out.json.words); return; }
    if (out.json && out.json.ok && Array.isArray(out.json.events)) render(out.json);
  }

  async function refresh() {
    const out = await call("board", {});
    if (out.status === 401) { keepToken(""); showDoor(out.json && out.json.words); return; }
    if (out.json && out.json.ok) showInside(out.json);
    else say(out.json && out.json.words);
  }

  /* --- the event form: add and change share it ------------ */

  function beginEdit(event) {
    editingId = event.id;
    $("farm-event-form-title").textContent = "Change a thing";
    $("farm-event-what").value = event.what;
    $("farm-event-day").value = event.day;
    $("farm-event-time").value = event.time || "";
    $("farm-event-who").value = event.who || "";
    $("farm-event-submit").textContent = "Save the change";
    $("farm-event-cancel").hidden = false;
    $("farm-event-what").focus();
  }

  function endEdit() {
    editingId = null;
    $("farm-event-form").reset();
    $("farm-event-day").value = todayKey();
    $("farm-event-form-title").textContent = "Add a thing";
    $("farm-event-submit").textContent = "Put it on the calendar";
    $("farm-event-cancel").hidden = true;
  }

  /* --- wiring ---------------------------------------------- */

  function wire() {
    $("farm-door-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const email = $("farm-email").value.trim();
      const door = $("farm-door-trap").value;
      say("Sending…");
      const out = await call("request-link", { email, door });
      say(out.json && out.json.words);
    });

    $("farm-event-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const body = {
        what: $("farm-event-what").value,
        day: $("farm-event-day").value,
        time: $("farm-event-time").value,
        who: $("farm-event-who").value,
      };
      const out = editingId
        ? await call("edit-event", Object.assign({ id: editingId }, body))
        : await call("add-event", body);
      if (out.json && out.json.ok) endEdit();
      afterWrite(out);
    });
    $("farm-event-cancel").addEventListener("click", endEdit);

    $("farm-note-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = await call("add-note", { text: $("farm-note-text").value });
      if (out.json && out.json.ok) $("farm-note-form").reset();
      afterWrite(out);
    });

    $("farm-item-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = await call("add-item", { text: $("farm-item-text").value });
      if (out.json && out.json.ok) $("farm-item-form").reset();
      afterWrite(out);
    });

    $("farm-resend-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = await call("resend-link", { email: $("farm-resend-email").value.trim() });
      say(out.json && out.json.words);
      if (out.json && out.json.ok) $("farm-resend-form").reset();
    });

    $("farm-member-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = await call("add-member", { email: $("farm-member-email").value.trim() });
      say(out.json && out.json.words);
      if (out.json && out.json.ok) { $("farm-member-form").reset(); refresh(); }
    });

    $("farm-sign-out").addEventListener("click", async () => {
      const out = await call("sign-out", {});
      keepToken("");
      showDoor(out.json && out.json.words);
    });
  }

  /* --- arrival ---------------------------------------------- */

  async function arrive() {
    dateLines();
    wire();
    $("farm-event-day").value = todayKey();

    const params = new URLSearchParams(location.search);
    const key = params.get("key");
    if (key) {
      /* Clean the address first: the link never lingers. */
      history.replaceState(null, "", location.pathname);
      say("Opening the board…");
      const out = await call("redeem", { token: key });
      if (out.json && out.json.ok && out.json.deviceToken) {
        keepToken(out.json.deviceToken);
        say(out.json.words);
        refresh();
        return;
      }
      showDoor(out.json && out.json.words);
      return;
    }

    if (deviceToken()) {
      refresh();
      return;
    }
    showDoor("");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arrive);
  } else {
    arrive();
  }
})();
