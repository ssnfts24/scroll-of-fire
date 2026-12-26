
  (function(){
    function loadMJ(){
      if (window.MathJax) return;
      window.MathJax = {
        tex:{inlineMath:[['\\(','\\)']],displayMath:[['$$','$$']]},
        svg:{fontCache:'global',linebreaks:{automatic:true,width:'container'}},
        startup:{typeset:false}
      };
      const s=document.createElement('script');
      s.src="assets/vendor/mathjax/es5/tex-svg.js";
      s.defer = true;
      s.onload = () => window.MathJax.typeset && window.MathJax.typeset();
      document.head.appendChild(s);
    }
    addEventListener('DOMContentLoaded', ()=>{
      const tgt = document.querySelector('.eq') || document.body;
      if ('IntersectionObserver' in window){
        const io = new IntersectionObserver((e)=>{
          if (e.some(x=>x.isIntersecting)){ io.disconnect(); loadMJ(); }
        }, {rootMargin:'800px 0px'});
        io.observe(tgt);
      } else loadMJ();
    });
  })();
  