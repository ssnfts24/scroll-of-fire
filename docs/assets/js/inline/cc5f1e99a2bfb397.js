
/* Year + external hardening */
(function(){
  const y=document.getElementById('yr'); if(y) y.textContent=String(new Date().getFullYear());
  document.querySelectorAll('a[target="_blank"]').forEach(a=>{
    const rel = new Set((a.getAttribute("rel")||"").toLowerCase().split(/\s+/).filter(Boolean));
    rel.add("noopener"); rel.add("noreferrer"); a.setAttribute("rel", Array.from(rel).join(" "));
  });
})();
