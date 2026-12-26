
    const KEY = "scroll_of_fire_witness_ledger_v3";
    const $ = id => document.getElementById(id);

    function read() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; }
      catch { return []; }
    }

    function write(data) {
      localStorage.setItem(KEY, JSON.stringify(data, null, 2));
    }

    async function sha256(text) {
      const bytes = new TextEncoder().encode(text);
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
    }

    async function addEntry() {
      const note = $("note").value.trim();
      const tags = $("tags").value.trim();
      if (!note) return alert("Add a witness note first.");

      const entry = {
        date: new Date().toISOString(),
        note,
        tags,
        hash: await sha256(JSON.stringify({ note, tags }))
      };

      const data = [entry, ...read()];
      write(data);
      $("note").value = "";
      $("tags").value = "";
      render();

      /* Phase 2 — record witness in CodexMemory */
      if (window.CodexMemory && typeof window.CodexMemory.recordWitness === "function") {
        try {
          const cs = window.CodexState || {};
          const label = note.slice(0, 80) + (note.length > 80 ? "…" : "");
          window.CodexMemory.recordWitness({
            date:       entry.date,
            label:      label,
            moonNumber: typeof cs.moonNumber === "number" ? cs.moonNumber : null,
            moonName:   cs.moonName || "",
            moonDay:    typeof cs.moonDay === "number" ? cs.moonDay : null,
            pagePath:   window.location.href
          });
        } catch (_) {}
      }
    }

    function render() {
      const data = read();
      $("entries").innerHTML = data.length ? data.map(e => `
        <article class="card" style="margin-top:.75rem">
          <p style="margin:0 0 .35rem"><strong>${new Date(e.date).toLocaleString()}</strong></p>
          <p style="margin:0 0 .35rem;color:var(--muted)">${escapeHtml(e.note)}</p>
          <p style="margin:0 0 .5rem;font-size:.85rem;color:var(--muted)">${escapeHtml(e.tags || "untagged")}</p>
          <code style="display:block;font-size:.74rem;word-break:break-all;color:var(--cyan,#7af3ff);opacity:.8">${e.hash}</code>
        </article>
      `).join("") : "<p style='color:var(--muted)'>No entries yet.</p>";
    }

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, m => ({
        "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
      }[m]));
    }

    $("add").addEventListener("click", addEntry);

    // Prefill from URL params — ?note=...&tags=... (from other pages)
    (function prefillFromURL() {
      const params = new URLSearchParams(window.location.search);
      const note = params.get("note") || params.get("prefill");
      const tags = params.get("tags");
      if (note) $("note").value = decodeURIComponent(note);
      if (tags) $("tags").value = decodeURIComponent(tags);
      if (note || tags) {
        $("note").focus();
        // Clean URL to avoid double-fills on refresh
        try {
          history.replaceState(null, "", window.location.pathname);
        } catch (_) {}
      }
    })();

    $("export").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(read(), null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "scroll-of-fire-ledger.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    $("import").addEventListener("click", () => $("importFile").click());

    $("importFile").addEventListener("change", async e => {
      const file = e.target.files[0];
      if (!file) return;
      const incoming = JSON.parse(await file.text());
      if (!Array.isArray(incoming)) return alert("Invalid ledger JSON.");
      write([...incoming, ...read()]);
      render();
    });

    render();
  