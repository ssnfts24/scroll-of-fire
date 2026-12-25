
  const o=document.getElementById('out');
  document.getElementById('hashBtn').onclick=async()=>{
    const msg=document.getElementById('input').value;
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(msg));
    o.textContent=Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('');
  };
  