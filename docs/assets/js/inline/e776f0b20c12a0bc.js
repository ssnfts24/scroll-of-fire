
/* Lab logic */
(function(){
  const $ = (s,r=document)=>r.querySelector(s);
  const pick = (a)=>a[Math.floor(Math.random()*a.length)];
  const pool = [432,528,369];
  let A=null,B=null,best=null;

  const labA=$("#labA"), labB=$("#labB"), blind=$("#blindNow");
  const btnRand=$("#btnRand"), btnReveal=$("#btnReveal"), btnToLedger=$("#btnToLedger");
  const xiA=$("#xiA"), xiB=$("#xiB"), witA=$("#witA"), witB=$("#witB");
  const chooseA=$("#btnChooseA"), chooseB=$("#btnChooseB");

  btnRand.addEventListener('click', ()=>{
    const first=pick(pool), second=pick(pool.filter(x=>x!==first));
    A=first; B=second;
    blind.textContent="Use “Sample A” first: "+A+" Hz";
    labA.textContent="Hidden"; labB.textContent="Hidden";
    btnReveal.disabled=false; btnToLedger.disabled=true; best=null;
  });

  btnReveal.addEventListener('click', ()=>{
    if(A==null||B==null) return;
    labA.textContent=A+" Hz"; labB.textContent=B+" Hz"; blind.textContent="—";
  });

  chooseA.addEventListener('click', ()=>{ best='A'; btnToLedger.disabled=false; });
  chooseB.addEventListener('click', ()=>{ best='B'; btnToLedger.disabled=false; });

  btnToLedger.addEventListener('click', ()=>{
    if(!best) return;
    const freq = best==='A'?A:B;
    const xi = parseFloat((best==='A'?xiA.value:xiB.value)||"");
    const wit = (best==='A'?witA.value:witB.value)||"";
    try{
      const payload = {
        intent:"A/B selection",
        carrier:String(freq),
        quality: isFinite(xi)?(xi>=0.7?"High":xi>=0.5?"Medium":"Low"):"",
        tags:"#ab,#carrier",
        witness:`${best} (${freq} Hz): ${wit}`,
        xi: isFinite(xi)?xi:null,
        t: Date.now()
      };
      localStorage.setItem("codex_ledger_inbox", JSON.stringify(payload));
      alert("Sent to Ledger. Open the Witness Ledger tab to add.");
    }catch(_){ alert("Save failed — copy your note: "+wit); }
  });
})();
