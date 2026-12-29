
     document.addEventListener("DOMContentLoaded", () => {
       const container = document.getElementById("sphere-container");
       if (!container) return;

       if (globalThis.LivingTimeSphere?.mount) {
         const mounted = globalThis.LivingTimeSphere.mount({
           container,
           fullPage: true,
           mode: "today",
           renderer: "auto"
         });
         if (!mounted && globalThis.LivingTimeSphereUi) {
           globalThis.LivingTimeSphereUi.init();
         }
       } else if (globalThis.LivingTimeSphereUi) {
         globalThis.LivingTimeSphereUi.init();
       } else {
         container.innerHTML = '<p class="sphere-load-error">The Living Time Sphere could not initialize. Reload the page or use the text view.</p>';
       }
     }, { once: true });
   