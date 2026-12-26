
  (function(){
    "use strict";

    /* ---------------- Manifest ----------------
       Keep this list in-sync with /docs + root files.
       Each entry: {title, path, section, blurb, tags[], links?}
    ------------------------------------------------ */
    const PAGES = [
      // Core
      {title:"Home — Codex of Reality", path:"index.html", section:"core",
       blurb:"Landing scroll. Canon 0–17 orientation and latest surface.",
       tags:["start","home","canon","index"]},
      {title:"Theory — Codex of Reality", path:"theory.html", section:"core",
       blurb:"Canon 0–17 with plain-language summaries; comparators clearly flagged.",
       tags:["theory","canon"]},
      {title:"Ethics — Living Law", path:"ethics.html", section:"core",
       blurb:"Covenantal guardrails. All engines gate through this.",
       tags:["ethics","law","covenant"]},
      {title:"Manifest — Visual Exercise", path:"teach.html", section:"practice",
       blurb:"Compose intention (𝓘), select carrier, observer loop, breath, compute Ξ, seal.",
       tags:["practice","manifest","breath"]},
      {title:"Genesis Oracle", path:"genesis-oracle.html", section:"practice",
       blurb:"Remnant Birth Seal: Moon • Day • Week • Tone with sums and skin.",
       tags:["oracle","seal","birth"]},
      {title:"13 Moons — Living Clock", path:"moons.html", section:"practice",
       blurb:"TZ-aware 13×28 ring, week dots, lunar sim, numerology, Kin, .ics export.",
       tags:["calendar","moon","time"]},
      {title:"Guide — Reader’s Guide", path:"guide.html", section:"reference",
       blurb:"How to read the Scroll; keys, cadence, and safety.",
       tags:["guide","how-to"]},
      {title:"Start — New to the Scroll", path:"start.html", section:"reference",
       blurb:"Orientation for new readers; a gentle first journey.",
       tags:["start","intro","how-to"]},
      {title:"Teach — Praxis Cards", path:"teach.html", section:"practice",
       blurb:"Trainer prompts and rename cards for teaching.",
       tags:["teaching","cards"]},
      {title:"Ledger — Proof of Witness", path:"ledger.html", section:"core",
       blurb:"Hashes, provenance, and witness logs. Bind practice to public proof.",
       tags:["ledger","hash","proof"]},
      {title:"Glossary", path:"glossary.html", section:"reference",
       blurb:"Language keys for the Scroll.",
       tags:["glossary","terms","language"]},
      {title:"Glyphs", path:"glyphs.html", section:"reference",
       blurb:"Symbol atlas for the Remnant aesthetic.",
       tags:["glyphs","symbols"]},
      {title:"Circle", path:"circle.html", section:"practice",
       blurb:"Small-group cadence and circle liturgy.",
       tags:["group","liturgy"]},
      {title:"Invoke", path:"invoke.html", section:"practice",
       blurb:"Prayers and pattern invocations, ethics-gated.",
       tags:["prayer","invocation"]},
      {title:"Downloads", path:"downloads.html", section:"meta",
       blurb:"Offline PDFs, packs, and shareables.",
       tags:["downloads","assets"]},
      {title:"Hub — Systems", path:"hub.html", section:"systems",
       blurb:"Entry point to engines and maps (T-7, Frequencies, Mind-Renewal, Witness, Recoder, Archive).",
       tags:["hub","systems"]},
      {title:"Micro", path:"micro.html", section:"meta",
       blurb:"Micro demos and small utilities.",
       tags:["micro","demos"]},

      // Systems (docs/systems)
      {title:"T-7 Resonant Engine", path:"systems/t-7.html", section:"systems",
       blurb:"Five carriers 432/528/369/144/963 with gain/phase/pan, Ξ, τ, scopes, presets, URL state.",
       tags:["engine","sound","resonance","t7"],
       links:[{label:"Manifest", href:"teach.html"}]},
      {title:"Frequency Governance", path:"systems/frequencies.html", section:"systems",
       blurb:"ν cards with tone roles, color channels, and audio previews.",
       tags:["frequencies","tones","map"]},
      {title:"Mind-Renewal Protocol", path:"systems/mind-renewal.html", section:"systems",
       blurb:"7-day checklist with scripture prompts, breath cadence, export.",
       tags:["renewal","checklist"]},
      {title:"Witness (Remnant Network)", path:"systems/witness.html", section:"systems",
       blurb:"Record testimony → SHA-256 → export proof lines to your ledger.",
       tags:["witness","hash","proof"]},
      {title:"Linguistic Recoder", path:"systems/recoder.html", section:"systems",
       blurb:"Old term → covenant rename with rationale; export PNG cards.",
       tags:["language","rename"]},
      {title:"Interactive Archive (this page)", path:"systems/archive.html", section:"systems",
       blurb:"You are here. Filter + open all Scrolls.", tags:["archive","index"]},

      // Meta files (kept visible but grouped)
      {title:"robots.txt", path:"robots.txt", section:"meta",
       blurb:"Robots policy.", tags:["robots"]},
      {title:"sitemap.xml", path:"sitemap.xml", section:"meta",
       blurb:"Sitemap for crawlers.", tags:["sitemap"]}
    ];

    /* --------- DOM refs --------- */
    const resEl = document.getElementById('results');
    const emptyEl = document.getElementById('empty');
    const qEl = document.getElementById('q');
    const chips = [...document.querySelectorAll('.chip[data-sec]')];

    /* --------- State --------- */
    let section = 'all';
    let query = '';

    /* --------- Render --------- */
    function render(){
      const q = query.trim().toLowerCase();
      const out = PAGES.filter(p=>{
        const secOK = section==='all' || p.section===section;
        if(!secOK) return false;
        if(!q) return true;
        const hay = [
          p.title,
          p.path,
          p.blurb||'',
          ...(p.tags||[])
        ].join(' ').toLowerCase();
        return hay.includes(q);
      });

      resEl.innerHTML = '';
      if(out.length===0){ emptyEl.hidden=false; return; }
      emptyEl.hidden=true;

      out.forEach(p=>{
        const card = document.createElement('article');
        card.className='card';
        card.innerHTML = `
          <div class="row">
            <span class="tag">${labelForSection(p.section)}</span>
            <span class="spacer"></span>
            ${p.tags?.slice(0,3).map(t=>`<span class="tag">${escapeHTML(t)}</span>`).join('')||''}
          </div>
          <h3>${escapeHTML(p.title)}</h3>
          <p class="meta">${escapeHTML(p.blurb||'')}</p>
          <div class="row">
            <a class="btn" href="${p.path}">Open</a>
            <a class="btn" href="${p.path}" target="_blank" rel="noopener">New Tab</a>
            <button class="btn copy" data-url="${p.path}" type="button">Copy Link</button>
            <span class="spacer"></span>
            <span class="meta mono" style="opacity:.8">${p.path}</span>
          </div>
          ${p.links? `<div class="links">${p.links.map(l=>`<a href="${l.href}"><span class="dot" aria-hidden="true"></span>${escapeHTML(l.label)}</a>`).join('')}</div>`:''}
        `;
        resEl.appendChild(card);
      });

      // attach copy handlers
      resEl.querySelectorAll('.btn.copy').forEach(btn=>{
        btn.addEventListener('click', ()=>{
          const href = new URL(btn.dataset.url, document.baseURI||location.origin).toString();
          navigator.clipboard?.writeText(href).then(()=>toast('Link copied'),()=>toast('Copy failed'));
        }, {passive:true});
      });

      // update count in title
      document.title = `Interactive Archive — ${out.length} item${out.length!==1?'s':''} · Scroll of Fire`;
    }

    function labelForSection(s){
      switch(s){
        case 'core': return 'Core';
        case 'practice': return 'Practice';
        case 'systems': return 'Systems';
        case 'reference': return 'Reference';
        case 'meta': return 'Meta';
        default: return 'Scroll';
      }
    }

    function escapeHTML(s){ return String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }

    /* --------- Events --------- */
    qEl.addEventListener('input', e=>{
      query = e.target.value || '';
      syncHash();
      render();
    }, {passive:true});

    chips.forEach(c=>{
      c.addEventListener('click', ()=>{
        chips.forEach(x=>x.classList.remove('is-on'));
        chips.forEach(x=>x.setAttribute('aria-pressed','false'));
        c.classList.add('is-on'); c.setAttribute('aria-pressed','true');
        section = c.dataset.sec || 'all';
        syncHash(); render();
      }, {passive:true});
    });

    // keyboard: '/' focus, arrows navigate result cards, enter opens first
    document.addEventListener('keydown', (e)=>{
      if (e.key === '/' && document.activeElement !== qEl){
        qEl.focus(); qEl.select(); e.preventDefault();
      }
      if ((e.key === 'Enter') && document.activeElement === qEl){
        const first = resEl.querySelector('.card a.btn'); if(first){ first.click(); e.preventDefault(); }
      }
    });

    /* --------- Toast --------- */
    function toast(msg){
      const t=document.createElement('div');
      t.textContent=msg; t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#0e131c;color:#e6f9ff;padding:8px 12px;border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.35);z-index:9999;opacity:0;transition:opacity .2s';
      document.body.appendChild(t); requestAnimationFrame(()=>t.style.opacity=1);
      setTimeout(()=>{ t.style.opacity=0; setTimeout(()=>t.remove(),250); }, 1400);
    }

    /* --------- URL hash state (q + section) --------- */
    function syncHash(){
      const params=new URLSearchParams();
      if(query) params.set('q', query);
      if(section && section!=='all') params.set('sec', section);
      const h=params.toString(); location.hash = h ? '#'+h : '';
    }
    function readHash(){
      const h = location.hash.replace(/^#/,'');
      const sp = new URLSearchParams(h);
      const sec = sp.get('sec');
      const q   = sp.get('q');
      if(sec && chips.some(c=>c.dataset.sec===sec)){
        section = sec;
        chips.forEach(x=>{
          const on = x.dataset.sec===sec || (sec==='all' && x.dataset.sec==='all');
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on?'true':'false');
        });
      }
      if(q){
        query = q; qEl.value = q;
      }
    }
    window.addEventListener('hashchange', ()=>{ readHash(); render(); }, {passive:true});

    // init
    readHash(); render();

    // focus search on load if URL had q
    if((new URLSearchParams(location.hash.slice(1))).get('q')) qEl.focus();
  })();
  