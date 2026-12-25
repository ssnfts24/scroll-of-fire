
    (() => {
      "use strict";

      const $ = s => document.querySelector(s);
      const $$ = s => Array.from(document.querySelectorAll(s));

      $("#yr").textContent = new Date().getFullYear();

      const DICTIONARY = window.RECODER_DICTIONARY || [];

      const EXPANSION_AREAS = [
        ["Everyday Life","Food, chores, home, bills, parenting, marriage, fatigue, routine, discipline."],
        ["Spiritual Terms","Temple, altar, priest, prophet, covenant, remnant, fire, oil, bread, water, sacrifice."],
        ["System Words","Empire, policy, economy, institution, contract, ownership, labor, debt, court, authority."],
        ["Digital World","AI, algorithm, avatar, game, simulation, code, portal, signal, network, archive, feed."],
        ["Inner World","Fear, shame, pride, anger, memory, trauma, clarity, focus, imagination, intuition."],
        ["Creation Language","Light, sound, frequency, breath, field, pattern, form, matter, motion, witness."],
        ["Conflict / Warfare","Attack, defense, weapon, shield, strategy, enemy, ally, battle, victory, surrender."],
        ["Legal / Covenant","Claim, notice, right, duty, trust, title, estate, witness, evidence, judgment."],
        ["Body / Health","Pain, illness, rest, breath, blood, nerve, digestion, sleep, strength, recovery."],
        ["Economics","Inflation, savings, scarcity, abundance, capital, currency, market, labor, provision."],
        ["Media","News, headline, celebrity, content, attention, platform, viral, narrative, propaganda."],
        ["Mathematics","Number, geometry, ratio, infinity, fractal, symmetry, probability, dimension."]
      ];

      function entry(category, oldTerm, newName, definition, use, opposite, related, codex, expand, level = 3, status = "partial") {
        return {
          category,
          old: oldTerm,
          newName,
          definition,
          use,
          opposite,
          related: String(related || "").split(",").map(x => x.trim()).filter(Boolean),
          codex,
          expand,
          level,
          status
        };
      }

      const categoryOrder = [...new Set(DICTIONARY.map(t => t.category))];

      const state = {
        query: "",
        category: "all",
        sort: "category",
        visible: DICTIONARY.slice(),
        selected: DICTIONARY[0]
      };

      function normalize(str) {
        return String(str || "").toLowerCase();
      }

      function escapeRegExp(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      }

      function jsonSafe(str) {
        return String(str || "")
          .replace(/\\/g, "\\\\")
          .replace(/"/g, '\\"')
          .replace(/\n/g, " ");
      }

      function termBlob(t) {
        return [
          t.category, t.old, t.newName, t.definition, t.use, t.opposite,
          ...(t.related || []), t.codex, t.expand, t.status, t.level
        ].join(" ");
      }

      function renderFilters() {
        const select = $("#categoryFilter");
        select.innerHTML = `<option value="all">All categories</option>` + categoryOrder
          .map(cat => `<option value="${cat}">${cat}</option>`)
          .join("");

        $("#categoryBar").innerHTML = [`all`, ...categoryOrder].map(cat => `
          <button class="btn ${cat === state.category ? "active" : ""}" data-cat="${cat}" type="button">
            ${cat === "all" ? "All" : cat}
          </button>
        `).join("");

        $$("#categoryBar .btn").forEach(btn => {
          btn.addEventListener("click", () => {
            state.category = btn.dataset.cat;
            $("#categoryFilter").value = state.category;
            renderDictionary();
          });
        });
      }

      function filteredTerms() {
        const q = normalize(state.query).trim();

        let list = DICTIONARY.filter(t => {
          const categoryOk = state.category === "all" || t.category === state.category;
          const queryOk = !q || normalize(termBlob(t)).includes(q);
          return categoryOk && queryOk;
        });

        list.sort((a,b) => {
          if (state.sort === "old") return a.old.localeCompare(b.old);
          if (state.sort === "new") return a.newName.localeCompare(b.newName);
          if (state.sort === "level") return b.level - a.level;
          if (state.sort === "status") return a.status.localeCompare(b.status);

          const ca = categoryOrder.indexOf(a.category);
          const cb = categoryOrder.indexOf(b.category);
          if (ca !== cb) return ca - cb;
          return a.old.localeCompare(b.old);
        });

        return list;
      }

      function statusLabel(status) {
        const text = status === "expanded" ? "expanded" : status === "partial" ? "partial" : "needs work";
        return `<span class="status ${status}">${text}</span>`;
      }

      function renderTable(list) {
        $("#termBody").innerHTML = list.map((t, i) => `
          <tr data-term="${t.old}">
            <td><span class="category">${t.category}</span></td>
            <td><span class="term">${t.old}</span></td>
            <td><span class="newName">${t.newName}</span></td>
            <td>${t.definition}</td>
            <td>${t.opposite || "—"}</td>
            <td>${(t.related || []).map(r => `<span class="tag">${r}</span>`).join(" ") || "—"}</td>
            <td><span class="level">${t.level}/10</span></td>
            <td>${statusLabel(t.status)}</td>
          </tr>
        `).join("");

        $$("#termBody tr").forEach(row => {
          row.addEventListener("click", () => {
            const term = DICTIONARY.find(t => t.old === row.dataset.term);
            if (term) {
              state.selected = term;
              $("#termSelect").value = term.old;
              renderExplorer(term);
              activateTab("explorer");
            }
          });
        });
      }

      function renderStats(list) {
        $("#totalCount").textContent = DICTIONARY.length;
        $("#visibleCount").textContent = list.length;
        $("#categoryCount").textContent = categoryOrder.length;
        $("#expandedCount").textContent = DICTIONARY.filter(t => t.status === "expanded").length;
        $("#needsCount").textContent = DICTIONARY.filter(t => t.status === "needs").length;
      }

      function renderCategoryButtons() {
        $$("#categoryBar .btn").forEach(btn => {
          btn.classList.toggle("active", btn.dataset.cat === state.category);
        });
      }

      function renderDictionary() {
        state.query = $("#search").value;
        state.category = $("#categoryFilter").value;
        state.sort = $("#sortMode").value;
        state.visible = filteredTerms();
        renderTable(state.visible);
        renderStats(state.visible);
        renderCategoryButtons();
      }

      function renderTermSelect() {
        $("#termSelect").innerHTML = DICTIONARY
          .slice()
          .sort((a,b) => a.old.localeCompare(b.old))
          .map(t => `<option value="${t.old}">${t.old} → ${t.newName}</option>`)
          .join("");
      }

      function renderExplorer(t = state.selected) {
        if (!t) return;
        $("#exOld").textContent = t.old;
        $("#exCategory").textContent = t.category;
        $("#exNew").textContent = t.newName;
        $("#exDefinition").textContent = t.definition;
        $("#exUse").textContent = t.use;
        $("#exOpposite").textContent = t.opposite || "—";
        $("#exRelated").innerHTML = (t.related || []).map(r => `<button class="btn tagBtn" data-related="${r}" type="button">${r}</button>`).join(" ") || "—";
        $("#exCodex").textContent = t.codex || "—";
        $("#exExpand").textContent = t.expand || "—";

        $$(".tagBtn").forEach(btn => {
          btn.addEventListener("click", () => {
            $("#search").value = btn.dataset.related;
            activateTab("dictionary");
            renderDictionary();
          });
        });
      }

      function recodeText() {
        let text = $("#inputText").value;
        let count = 0;
        const replacements = [];

        if (!text.trim()) {
          $("#outputText").textContent = "Your recoded text will appear here.";
          $("#replacementList").innerHTML = `<div class="replacementItem">No replacements yet.</div>`;
          return;
        }

        const sorted = DICTIONARY.slice().sort((a,b) => b.old.length - a.old.length);

        sorted.forEach(t => {
          const re = new RegExp(`\\b${escapeRegExp(t.old)}\\b`, "gi");
          let hit = false;

          text = text.replace(re, () => {
            count++;
            hit = true;
            return t.newName;
          });

          if (hit) replacements.push(t);
        });

        $("#outputText").textContent = text;
        $("#replacementList").innerHTML = replacements.length
          ? replacements.map(t => `
            <div class="replacementItem">
              <strong>${t.old}</strong> → <span class="newName">${t.newName}</span><br>
              <span class="fine">${t.definition}</span>
            </div>
          `).join("")
          : `<div class="replacementItem">No known dictionary terms found.</div>`;
      }

      function renderMap() {
        const groups = categoryOrder.map(cat => {
          const terms = DICTIONARY.filter(t => t.category === cat).slice(0, 10);
          return `
            <div class="mapNode">
              <strong>${cat}</strong>
              <p class="fine">${terms.map(t => t.old).join(" • ")}</p>
            </div>
          `;
        });
        $("#mapList").innerHTML = groups.join("");
      }

      function renderTracker() {
        const expanded = DICTIONARY.filter(t => t.status === "expanded").length;
        const partial = DICTIONARY.filter(t => t.status === "partial").length;
        const needs = DICTIONARY.filter(t => t.status === "needs").length;
        const avg = DICTIONARY.reduce((sum,t) => sum + Number(t.level || 0), 0) / DICTIONARY.length;

        $("#trkTotal").textContent = DICTIONARY.length;
        $("#trkExpanded").textContent = expanded;
        $("#trkPartial").textContent = partial;
        $("#trkNeeds").textContent = needs;
        $("#trkAvg").textContent = avg.toFixed(1);

        const needsList = DICTIONARY
          .slice()
          .sort((a,b) => a.level - b.level)
          .slice(0, 18);

        $("#needsGrid").innerHTML = needsList.map(t => `
          <div class="termCard">
            <span class="category">${t.category}</span>
            <h3>${t.old}</h3>
            <p class="newName">${t.newName}</p>
            <p class="fine">${t.expand || "Needs deeper expansion."}</p>
            <span class="level">${t.level}/10</span> ${statusLabel(t.status)}
          </div>
        `).join("");

        $("#expansionAreas").innerHTML = EXPANSION_AREAS.map(([title, body]) => `
          <div class="expandCard">
            <h3>${title}</h3>
            <p class="fine">${body}</p>
          </div>
        `).join("");
      }

      function buildObjectLine() {
        const t = {
          category: $("#newCategory").value.trim() || "Expansion",
          old: $("#newOldTerm").value.trim() || "Old Term",
          newName: $("#newName").value.trim() || "New Name",
          definition: $("#newDefinition").value.trim() || "Definition goes here.",
          use: $("#newUse").value.trim() || "Use sentence goes here.",
          opposite: $("#newOpposite").value.trim() || "Opposite goes here.",
          related: $("#newRelated").value.split(",").map(x => x.trim()).filter(Boolean),
          codex: $("#newCodex").value.trim() || "Codex note goes here.",
          expand: $("#newExpand").value.trim() || "Expansion notes go here.",
          level: Number($("#newLevel").value || 3),
          status: $("#newStatus").value || "partial"
        };

        const line =
`entry("${jsonSafe(t.category)}","${jsonSafe(t.old)}","${jsonSafe(t.newName)}","${jsonSafe(t.definition)}","${jsonSafe(t.use)}","${jsonSafe(t.opposite)}","${jsonSafe(t.related.join(", "))}","${jsonSafe(t.codex)}","${jsonSafe(t.expand)}",${t.level},"${jsonSafe(t.status)}"),`;

        $("#objectLine").textContent = line;
        return { t, line };
      }

      function addTermLive() {
        const { t } = buildObjectLine();
        DICTIONARY.push(t);

        if (!categoryOrder.includes(t.category)) categoryOrder.push(t.category);

        renderFilters();
        renderTermSelect();
        renderDictionary();
        renderMap();
        renderTracker();

        $("#newOldTerm").value = "";
        $("#newName").value = "";

        $("#addTermBtn").textContent = "Added";
        setTimeout(() => $("#addTermBtn").textContent = "Add Term Live", 900);
      }

      function copyText(text, button, reset) {
        navigator.clipboard.writeText(text).then(() => {
          button.textContent = "Copied";
          setTimeout(() => button.textContent = reset, 1000);
        }).catch(() => {
          button.textContent = "Copy Failed";
          setTimeout(() => button.textContent = reset, 1000);
        });
      }

      function activateTab(id) {
        $$(".tabPanel").forEach(p => p.classList.toggle("active", p.id === id));
        $$(".tabs .btn").forEach(b => b.classList.toggle("active", b.dataset.tab === id));
      }

      $$(".tabs .btn").forEach(btn => {
        btn.addEventListener("click", () => activateTab(btn.dataset.tab));
      });

      $("#search").addEventListener("input", renderDictionary);
      $("#categoryFilter").addEventListener("change", renderDictionary);
      $("#sortMode").addEventListener("change", renderDictionary);

      $("#recodeBtn").addEventListener("click", recodeText);
      $("#inputText").addEventListener("input", recodeText);
      $("#copyBtn").addEventListener("click", () => copyText($("#outputText").textContent, $("#copyBtn"), "Copy Recoded"));
      $("#clearBtn").addEventListener("click", () => {
        $("#inputText").value = "";
        $("#outputText").textContent = "Your recoded text will appear here.";
        $("#replacementList").innerHTML = `<div class="replacementItem">No replacements yet.</div>`;
      });

      $("#loadTermBtn").addEventListener("click", () => {
        const t = DICTIONARY.find(x => x.old === $("#termSelect").value);
        if (t) {
          state.selected = t;
          renderExplorer(t);
        }
      });

      $("#copyTermBtn").addEventListener("click", () => {
        const t = state.selected;
        const notes =
`${t.old} → ${t.newName}

Category: ${t.category}

Definition:
${t.definition}

Use:
${t.use}

Opposite:
${t.opposite}

Related:
${(t.related || []).join(", ")}

Codex Note:
${t.codex}

Expansion Notes:
${t.expand}`;

        copyText(notes, $("#copyTermBtn"), "Copy Term Notes");
      });

      ["newCategory","newOldTerm","newName","newDefinition","newUse","newOpposite","newRelated","newCodex","newExpand","newLevel","newStatus"].forEach(id => {
        $("#" + id).addEventListener("input", buildObjectLine);
        $("#" + id).addEventListener("change", buildObjectLine);
      });

      $("#addTermBtn").addEventListener("click", addTermLive);
      $("#copyObjectBtn").addEventListener("click", () => copyText(buildObjectLine().line, $("#copyObjectBtn"), "Copy Object"));

      $("#copyAllBtn").addEventListener("click", () => {
        const full = DICTIONARY.map(t =>
          `entry("${jsonSafe(t.category)}","${jsonSafe(t.old)}","${jsonSafe(t.newName)}","${jsonSafe(t.definition)}","${jsonSafe(t.use)}","${jsonSafe(t.opposite)}","${jsonSafe((t.related || []).join(", "))}","${jsonSafe(t.codex)}","${jsonSafe(t.expand)}",${Number(t.level || 3)},"${jsonSafe(t.status || "partial")}"),`
        ).join("\n");

        copyText(full, $("#copyAllBtn"), "Copy Full Dictionary");
      });

      renderFilters();
      renderTermSelect();
      renderDictionary();
      renderExplorer(DICTIONARY[0]);
      renderMap();
      renderTracker();
      buildObjectLine();
    })();
  