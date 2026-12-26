
(function(){
  const $  = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const YEAR = $('#yr'); if (YEAR) YEAR.textContent = String(new Date().getFullYear());

  // Harden external links opened in new tab
  $$('a[target="_blank"]').forEach(a=>{
    const rel = new Set((a.getAttribute("rel")||"").toLowerCase().split(/\s+/).filter(Boolean));
    rel.add("noopener"); rel.add("noreferrer"); a.setAttribute("rel", Array.from(rel).join(" "));
  });

  // Checklist gate
  const checks = ['#c1','#c2','#c3','#c4'].map(id=>$(id));
  const begin  = $('#begin');
  function updateGate(){ begin.disabled = !checks.every(x=>x && x.checked); }
  checks.forEach(x=>x && x.addEventListener('change', updateGate)); updateGate();
  begin && begin.addEventListener('click', ()=>{
    // Checklist complete: send the visitor to the Ethics tab in Teach —
    // its tab system answers to #tab=ethics (there is no #ethics anchor).
    location.href = 'teach.html#tab=ethics';
  });

  // Covenant seal (local)
  const KEY_PLEDGE = 'codex_ethic_pledge_v1';
  const pledge = $('#pledge'), sealBtn = $('#seal'), sealOut = $('#sealOut');
  if (pledge) { pledge.value = localStorage.getItem(KEY_PLEDGE)||''; }
  if (sealOut) { sealOut.textContent = pledge && pledge.value.trim() ? 'Sealed.' : '—'; }
  sealBtn && sealBtn.addEventListener('click', ()=>{
    const v = (pledge.value||'').trim();
    if (v){ localStorage.setItem(KEY_PLEDGE, v); sealOut.textContent = 'Sealed.'; }
    else  { localStorage.removeItem(KEY_PLEDGE); sealOut.textContent = 'Cleared.'; }
  });

  // Incident log (local)
  const KEY_LOG = 'codex_ethic_incidents_v1';
  const desc = $('#desc'), sev = $('#sev'), add = $('#add'), list = $('#list'), ex = $('#export');
  function read(){ try{return JSON.parse(localStorage.getItem(KEY_LOG)||'[]');}catch{return[]} }
  function write(arr){ localStorage.setItem(KEY_LOG, JSON.stringify(arr)); }
  function render(){
    const all = read();
    if (!all.length){ list.textContent = 'No incidents yet.'; return; }
    list.innerHTML = all.map(e=>`
      <div class="log-item">
        <div><strong>${e.severity.toUpperCase()}</strong> — ${new Date(e.when).toLocaleString()}</div>
        <div>${e.desc.replace(/</g,'&lt;')}</div>
      </div>`).join('');
  }
  add && add.addEventListener('click', ()=>{
    const d = (desc.value||'').trim();
    if (!d){ alert('Add a short description.'); return; }
    const item = { when:new Date().toISOString(), severity: sev.value||'low', desc:d };
    const all = read(); all.unshift(item); write(all); render(); desc.value='';
  });
  ex && ex.addEventListener('click', ()=>{
    const blob = new Blob([JSON.stringify(read(),null,2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'ethics-incident-log.json';
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  });
  render();

  // Emergency keyboard stop hint – broadcast a simple event any embedding page can listen to
  addEventListener('keydown', (e)=>{
    if (e.key === 'Escape'){
      document.dispatchEvent(new CustomEvent('sof:emergency-stop'));
      // Optional visual nudge:
      begin && begin.classList.add('pulse');
      setTimeout(()=>begin && begin.classList.remove('pulse'), 600);
    }
  }, {passive:true});
})();
