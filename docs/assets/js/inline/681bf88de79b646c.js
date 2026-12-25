
  (function(){
    // --- Simple state store ---
    const S = {
      version: 'soflab-1.1',
      nodeType: '',
      runTitle: '',
      runGoal: '',
      sigma: { intentWords:'', timeBudget:18, energyBudget:7, legalNotices:'', glyph:'', numbers:[], carrier:'432', media:[] },
      nabla: { ethics:[], risks:'', deadline:'', budget:'', metrics:'', tasks:[] },
      rho: { notes:'', cowitnesses:[], witnessFiles:[], ab:{A:'432',B:'369',notesA:'',notesB:''} },
      delta: { stops:[], boundaryNotes:'', evidenceFiles:[], witnessText:'' },
      seals: { level:'I', sha256:'', ts:'' }
    };

    // Helpers
    const $ = s => document.querySelector(s);
    const $$ = s => Array.from(document.querySelectorAll(s));
    const byId = id => document.getElementById(id);

    function save(){
      localStorage.setItem('invocation-lab', JSON.stringify(S));
      toast('Saved.');
    }
    function load(){
      const raw = localStorage.getItem('invocation-lab');
      if(!raw){ toast('No saved draft.'); return; }
      try{ Object.assign(S, JSON.parse(raw)); hydrate(); toast('Loaded.'); }catch(e){ toast('Load failed.'); }
    }
    function reset(){ localStorage.removeItem('invocation-lab'); location.reload(); }
    function toast(msg){ const el=document.createElement('div'); el.textContent=msg; Object.assign(el.style,{position:'fixed',right:'12px',bottom:'12px',background:'#0d1016',border:'1px solid var(--line)',padding:'8px 10px',borderRadius:'10px',zIndex:2000,boxShadow:'0 10px 28px rgba(0,0,0,.35)'}); document.body.appendChild(el); setTimeout(()=>el.remove(),1400); }

    function setCarrierSkin(val){
      document.body.classList.remove('carrier-432','carrier-528','carrier-369','carrier-144','carrier-963');
      document.body.classList.add('carrier-'+val);
      // Animate aura stripe
      const aura = byId('carrierAura');
      if(aura){ aura.style.boxShadow = '0 0 18px var(--accent), inset 0 0 12px rgba(255,255,255,.08)'; setTimeout(()=>{ aura.style.boxShadow='0 0 18px var(--accent)'; },400); }
    }

    // Step router
    const steps = ['node','sigma','nabla','rho','delta','seal'];
    let stepIndex = 0;

    function goto(i){
      stepIndex = Math.max(0, Math.min(steps.length-1, i));
      steps.forEach((key,idx)=>{ byId('step-'+key).hidden = idx!==stepIndex; });
      $$('.chip').forEach((c,idx)=> c.classList.toggle('is-active', idx===stepIndex));
      byId('btnPrev').disabled = stepIndex===0;
      byId('btnNext').textContent = stepIndex===steps.length-1 ? 'Finish' : 'Next →';
      updateProgress();
      renderSummary();
    }

    function updateProgress(){
      const pct = Math.round((stepIndex)/(steps.length-1)*100);
      byId('progressBar').style.width = pct+'%';
      byId('xiLabel').textContent = 'Ξ '+pct+'%';
      // spark trail point
      pushSpark(pct/100);
    }

    // --- Bind Node step ---
    $$('input[name="nodeType"]').forEach(r=>{
      r.addEventListener('change',()=>{ S.nodeType=r.value; saveDraftSoft(); });
    });
    byId('runTitle').addEventListener('input', e=>{ S.runTitle=e.target.value; saveDraftSoft(); validateNext(); });
    byId('runGoal').addEventListener('input', e=>{ S.runGoal=e.target.value; saveDraftSoft(); });

    // Σ
    byId('intentWords').addEventListener('input', e=>{ S.sigma.intentWords=e.target.value; saveDraftSoft(); });
    byId('timeBudget').addEventListener('input', e=>{ S.sigma.timeBudget=Number(e.target.value||0); saveDraftSoft(); });
    byId('energyBudget').addEventListener('input', e=>{ S.sigma.energyBudget=Number(e.target.value||0); saveDraftSoft(); });
    byId('legalNotices').addEventListener('input', e=>{ S.sigma.legalNotices=e.target.value; saveDraftSoft(); });
    byId('glyph').addEventListener('change', e=>{ S.sigma.glyph=e.target.value; drawGlyph(e.target.value); saveDraftSoft(); });
    $$('input[name="numbers"]').forEach(cb=> cb.addEventListener('change',()=>{
      S.sigma.numbers = $$('input[name="numbers"]:checked').map(c=>c.value); saveDraftSoft();
    }));
    $$('input[name="carrier"]').forEach(cb=> cb.addEventListener('change',()=>{
      const v = $$('input[name="carrier"]:checked')[0]?.value || '432';
      S.sigma.carrier = v; setCarrierSkin(v); saveDraftSoft();
    }));

    // File capture helpers
    function listFiles(inputEl, outEl, targetArr){
      const files = Array.from(inputEl.files||[]);
      targetArr.length = 0;
      files.forEach(f=> targetArr.push({name:f.name, size:f.size, type:f.type}));
      outEl.innerHTML = files.map(f=> `${f.name} <span class="ghost mini">(${Math.round(f.size/1024)} KB)</span>`).join('<br>');
      saveDraftSoft();
    }
    byId('media').addEventListener('change', ()=> listFiles(byId('media'), byId('mediaList'), S.sigma.media));

    // Cadence timers + sparkline
    let cadenceTimer = null, cadencePhase = 0; // 0:3,1:6,2:9
    byId('startCadence').addEventListener('click', ()=>{
      clearInterval(cadenceTimer); cadencePhase=0;
      const phases = [3,6,9];
      const labels = ['Speak (3)','Sustain (6)','Release (9)'];
      const el = byId('cadenceStatus');
      let t = phases[0];
      el.textContent = labels[0]+' • '+t+'s';
      cadenceTimer = setInterval(()=>{
        t--; el.textContent = labels[cadencePhase]+' • '+t+'s';
        // push spark value (normalized energy pulse)
        pushSpark((cadencePhase===0? .8 : cadencePhase===1? .6 : .3));
        if(t<=0){
          cadencePhase = (cadencePhase+1)%3; t = phases[cadencePhase];
          el.textContent = labels[cadencePhase]+' • '+t+'s';
        }
      },1000);
    });

    // ∇φ — ethics
    $$('input[name="ethics"]').forEach(cb=> cb.addEventListener('change',()=>{
      S.nabla.ethics = $$('input[name="ethics"]:checked').map(c=>c.value); saveDraftSoft();
    }));
    byId('risks').addEventListener('input', e=>{ S.nabla.risks=e.target.value; saveDraftSoft(); });
    byId('deadline').addEventListener('change', e=>{ S.nabla.deadline=e.target.value; saveDraftSoft(); });
    byId('budget').addEventListener('input', e=>{ S.nabla.budget=e.target.value; saveDraftSoft(); });
    byId('metrics').addEventListener('input', e=>{ S.nabla.metrics=e.target.value; saveDraftSoft(); });

    byId('addTask').addEventListener('click', ()=>{
      const v = byId('taskInput').value.trim(); if(!v) return; S.nabla.tasks.push({t:v, done:false}); byId('taskInput').value=''; renderTasks(); saveDraftSoft();
    });
    function renderTasks(){
      const ul = byId('taskList');
      ul.innerHTML = '';
      S.nabla.tasks.forEach((task,i)=>{
        const li = document.createElement('li');
        li.innerHTML = `<label><input type="checkbox" ${task.done?'checked':''}> ${escapeHtml(task.t)}</label> <button class="cta ghost mini" data-rm="${i}" type="button">×</button>`;
        ul.appendChild(li);
      });
      ul.querySelectorAll('input[type="checkbox"]').forEach((box,i)=> box.addEventListener('change',()=>{ S.nabla.tasks[i].done=box.checked; saveDraftSoft(); }));
      ul.querySelectorAll('button[data-rm]').forEach(btn=> btn.addEventListener('click',()=>{ const idx=Number(btn.dataset.rm); S.nabla.tasks.splice(idx,1); renderTasks(); saveDraftSoft(); }));
    }

    // ℛ
    byId('rhoNotes').addEventListener('input', e=>{ S.rho.notes=e.target.value; saveDraftSoft(); });
    byId('cowitnesses').addEventListener('input', e=>{ S.rho.cowitnesses = e.target.value.split(',').map(s=>s.trim()).filter(Boolean); saveDraftSoft(); });
    byId('witnessClips').addEventListener('change', ()=> listFiles(byId('witnessClips'), byId('witnessList'), S.rho.witnessFiles));

    $$('input[name="abCarrierA"]').forEach(r=> r.addEventListener('change',()=>{ S.rho.ab.A = $$('input[name="abCarrierA"]:checked')[0]?.value || '432'; saveDraftSoft(); }));
    $$('input[name="abCarrierB"]').forEach(r=> r.addEventListener('change',()=>{ S.rho.ab.B = $$('input[name="abCarrierB"]:checked')[0]?.value || '369'; saveDraftSoft(); }));
    byId('abNotesA').addEventListener('input', e=>{ S.rho.ab.notesA=e.target.value; saveDraftSoft(); });
    byId('abNotesB').addEventListener('input', e=>{ S.rho.ab.notesB=e.target.value; saveDraftSoft(); });

    let rhoTimer=null, rhoPhase=0, rhoT=0;
    byId('rhoStart').addEventListener('click', ()=>{
      clearInterval(rhoTimer); rhoPhase=0; const phases=[3,6,9]; const labels=['Speak','Sustain','Release'];
      const s=byId('rhoStatus'); byId('rhoStop').disabled=false;
      rhoT=phases[0]; s.textContent = `${labels[0]} • ${rhoT}s`;
      rhoTimer=setInterval(()=>{rhoT--; s.textContent = `${labels[rhoPhase]} • ${rhoT}s`; pushSpark((rhoPhase===0? .8 : rhoPhase===1? .6 : .3)); if(rhoT<=0){rhoPhase=(rhoPhase+1)%3; rhoT=phases[rhoPhase]; s.textContent = `${labels[rhoPhase]} • ${rhoT}s`; }},1000);
    });
    byId('rhoStop').addEventListener('click', ()=>{ clearInterval(rhoTimer); byId('rhoStatus').textContent=''; byId('rhoStop').disabled=true; });

    // ΔΣ
    $$('input[name="stop"]').forEach(cb=> cb.addEventListener('change',()=>{ S.delta.stops = $$('input[name="stop"]:checked').map(c=>c.value); saveDraftSoft(); }));
    byId('boundaryNotes').addEventListener('input', e=>{ S.delta.boundaryNotes=e.target.value; saveDraftSoft(); });
    byId('evidence').addEventListener('change', ()=> listFiles(byId('evidence'), byId('evidenceList'), S.delta.evidenceFiles));
    byId('witnessText').addEventListener('input', e=>{ S.delta.witnessText=e.target.value; saveDraftSoft(); });

    // Seal & Export
    byId('btnSeal').addEventListener('click', async ()=>{
      const seal = await computeSeal();
      S.seals.sha256 = seal;
      S.seals.ts = new Date().toISOString();
      byId('sealOut').textContent = `SHA-256: ${seal} @ ${S.seals.ts}`;
      byId('btnCopySeal').disabled=false;
      byId('btnDownloadJson').disabled=false;
      renderSummary(); saveDraftSoft();
    });
    byId('btnCopySeal').addEventListener('click', async ()=>{
      const t = byId('sealOut').textContent; if(!t) return; await navigator.clipboard.writeText(t); toast('Seal copied.');
    });
    byId('btnDownloadJson').addEventListener('click', ()=>{
      const blob = new Blob([JSON.stringify(S,null,2)], {type:'application/json'});
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = (S.runTitle?.trim().replace(/\s+/g,'_') || 'invocation') + '.json'; a.click(); URL.revokeObjectURL(a.href);
    });
    byId('btnPrint').addEventListener('click', ()=> window.print());

    // Compute SHA-256 using SubtleCrypto over a stable JSON string
    async function computeSeal(){
      const clean = JSON.stringify({
        version:S.version,nodeType:S.nodeType,runTitle:S.runTitle,runGoal:S.runGoal,
        sigma:S.sigma,nabla:S.nabla,rho:S.rho,delta:S.delta
      });
      const enc = new TextEncoder().encode(clean);
      const buf = await crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
    }

    // Summary renderer (printable)
    function renderSummary(){
      const el = byId('summary');
      const list = (arr)=> arr && arr.length? arr.join(', '):'—';
      const tasks = (S.nabla.tasks||[]).map(t=>`<li>${t.done?'✅':'⬜️'} ${escapeHtml(t.t)}</li>`).join('');
      el.innerHTML = `
        <div class="grid-2">
          <div>
            <p><strong>Node:</strong> ${escapeHtml(S.nodeType||'')}</p>
            <p><strong>Title:</strong> ${escapeHtml(S.runTitle||'')}</p>
            <p><strong>Outcome:</strong> ${escapeHtml(S.runGoal||'')}</p>
            <p><strong>Carrier:</strong> ${escapeHtml(S.sigma.carrier||'')}</p>
            <p><strong>Numbers:</strong> ${list(S.sigma.numbers)}</p>
          </div>
          <div>
            <p><strong>Ethics:</strong> ${list(S.nabla.ethics)}</p>
            <p><strong>Deadline:</strong> ${escapeHtml(S.nabla.deadline||'')}</p>
            <p><strong>Budget:</strong> ${escapeHtml(S.nabla.budget||'')}</p>
            <p><strong>Metrics:</strong> ${escapeHtml(S.nabla.metrics||'')}</p>
            <p><strong>Stops:</strong> ${list(S.delta.stops)}</p>
          </div>
        </div>
        <h4>Tasks</h4>
        <ul>${tasks || '<li>—</li>'}</ul>
        <h4>Witness</h4>
        <p>${escapeHtml(S.delta.witnessText||'')}</p>
        <p class="mini">Seal: ${escapeHtml(S.seals.sha256||'')} ${S.seals.ts? ' @ '+S.seals.ts:''}</p>
      `;
    }

    function escapeHtml(s){ return (s||'').replace(/[&<>"']/g, m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m])); }

    // Nav buttons + keyboard
    byId('btnPrev').addEventListener('click', ()=> goto(stepIndex-1));
    byId('btnNext').addEventListener('click', ()=>{
      if(stepIndex < steps.length-1){ goto(stepIndex+1); }
      else { toast('Run complete. Export your seal.'); }
    });
    $$('.chip').forEach((c,i)=> c.addEventListener('click', ()=> goto(i)));
    window.addEventListener('keydown', (e)=>{
      if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)) return;
      if(e.key==='ArrowRight') byId('btnNext').click();
      if(e.key==='ArrowLeft') byId('btnPrev').click();
    }, {passive:true});

    // Save/load/reset
    byId('btnSave').addEventListener('click', save);
    byId('btnLoad').addEventListener('click', load);
    byId('btnReset').addEventListener('click', reset);

    function saveDraftSoft(){ try{ localStorage.setItem('invocation-lab', JSON.stringify(S)); updateProgress(); }catch(e){} }

    // Hydrate UI from state (after load)
    function hydrate(){
      if(S.nodeType){ const r = document.querySelector(`input[name="nodeType"][value="${S.nodeType}"]`); r && (r.checked=true); }
      byId('runTitle').value = S.runTitle||'';
      byId('runGoal').value = S.runGoal||'';

      byId('intentWords').value = S.sigma.intentWords||'';
      byId('timeBudget').value = S.sigma.timeBudget||18;
      byId('energyBudget').value = S.sigma.energyBudget||7;
      byId('legalNotices').value = S.sigma.legalNotices||'';
      byId('glyph').value = S.sigma.glyph||''; drawGlyph(S.sigma.glyph||'');
      $$('input[name="numbers"]').forEach(cb=> cb.checked = (S.sigma.numbers||[]).includes(cb.value));
      $$('input[name="carrier"]').forEach(cb=> cb.checked = (cb.value===S.sigma.carrier));
      setCarrierSkin(S.sigma.carrier||'432');
      byId('mediaList').innerHTML = (S.sigma.media||[]).map(f=> `${f.name} <span class="ghost mini">(${Math.round((f.size||0)/1024)} KB)</span>`).join('<br>');

      $$('input[name="ethics"]').forEach(cb=> cb.checked = (S.nabla.ethics||[]).includes(cb.value));
      byId('risks').value = S.nabla.risks||'';
      byId('deadline').value = S.nabla.deadline||'';
      byId('budget').value = S.nabla.budget||'';
      byId('metrics').value = S.nabla.metrics||'';
      renderTasks();

      byId('rhoNotes').value = S.rho.notes||'';
      byId('cowitnesses').value = (S.rho.cowitnesses||[]).join(', ');
      byId('witnessList').innerHTML = (S.rho.witnessFiles||[]).map(f=> `${f.name} <span class=\"ghost mini\">(${Math.round((f.size||0)/1024)} KB)</span>`).join('<br>');
      $$('input[name="abCarrierA"]').forEach(r=> r.checked = (r.value===S.rho.ab.A));
      $$('input[name="abCarrierB"]').forEach(r=> r.checked = (r.value===S.rho.ab.B));
      byId('abNotesA').value = S.rho.ab.notesA||'';
      byId('abNotesB').value = S.rho.ab.notesB||'';

      $$('input[name="stop"]').forEach(cb=> cb.checked = (S.delta.stops||[]).includes(cb.value));
      byId('boundaryNotes').value = S.delta.boundaryNotes||'';
      byId('evidenceList').innerHTML = (S.delta.evidenceFiles||[]).map(f=> `${f.name}`).join('<br>');
      byId('witnessText').value = S.delta.witnessText||'';

      byId('sealOut').textContent = S.seals.sha256? `SHA-256: ${S.seals.sha256} @ ${S.seals.ts||''}` : '';
      byId('btnCopySeal').disabled = !S.seals.sha256;
      byId('btnDownloadJson').disabled = !S.seals.sha256;
      renderSummary();
      validateNext();
    }

    // Carrier skin cycler (utility) — wire it only where the button stands,
    // so a page without it still finishes its boot and wires everything else.
    const cycleCarrierBtn = byId('cycleCarrier');
    if (cycleCarrierBtn) cycleCarrierBtn.addEventListener('click', ()=>{
      const all=['432','528','369','144','963'];
      const i = all.indexOf(S.sigma.carrier||'432');
      const next = all[(i+1)%all.length];
      S.sigma.carrier = next; setCarrierSkin(next);
      $$('input[name="carrier"]').forEach(cb=> cb.checked = (cb.value===next));
    });

    // Glyph renderer
    function drawGlyph(kind){
      const p = byId('glyphPath'); if(!p) return;
      if(kind==='sigil') p.setAttribute('d','M60 18 L92 82 L28 82 Z M60 82 L60 36');
      else if(kind==='ahhava') p.setAttribute('d','M20 60 C20 28, 100 28, 100 60 C100 92, 20 92, 20 60 M60 30 L60 90');
      else if(kind==='witness') p.setAttribute('d','M20 60 L60 20 L100 60 L60 100 Z M45 60 A15 15 0 1 0 75 60 A15 15 0 1 0 45 60');
      else p.setAttribute('d','M60 18 L92 82 L28 82 Z');
    }

    // Sparkline buffer
    const spark = byId('spark');
    const sctx = spark.getContext('2d');
    const SP = []; // values 0..1
    function pushSpark(v){
      if(!sctx) return;
      SP.unshift(Math.max(0,Math.min(1,v)));
      if(SP.length>120) SP.pop();
      drawSpark();
    }
    function drawSpark(){
      const W=spark.width, H=spark.height; sctx.clearRect(0,0,W,H);
      // grid
      sctx.strokeStyle='rgba(122,243,255,.15)'; sctx.lineWidth=1;
      [0.25,0.5,0.75].forEach(f=>{ sctx.beginPath(); sctx.moveTo(0,H*f); sctx.lineTo(W,H*f); sctx.stroke(); });
      if(!SP.length) return;
      const n=SP.length, xs=W/(n-1);
      sctx.beginPath();
      for(let i=0;i<n;i++){
        const x=W-i*xs, y=H*(1-(SP[i]*0.9+0.05));
        if(i===0) sctx.moveTo(x,y); else sctx.lineTo(x,y);
      }
      sctx.strokeStyle='rgba(243,201,122,.9)'; sctx.lineWidth=2; sctx.stroke();
    }

    // Next gating
    function validateNext(){
      const ok = (S.runTitle||'').trim().length>2;
      byId('btnNext').disabled = !ok && stepIndex===0;
    }

    // Boot
    hydrate();
    goto(0);
  })();
  