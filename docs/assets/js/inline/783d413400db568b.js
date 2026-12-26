
          (function() {
            var sphereScriptsLoaded = false;
            function loadSphereScripts(onReady) {
              if (sphereScriptsLoaded) { onReady(); return; }
              var scripts = [
                "assets/js/sphere/living-time-sphere-state.js",
                "assets/js/sphere/living-time-sphere-version.js",
                "assets/js/alignment/alignment-version.js",
                "assets/js/alignment/alignment-ledger-engine.js",
                "assets/js/alignment/alignment-ledger-data.js",
                "assets/js/sphere/living-time-sphere-model.js",
                "assets/js/sphere/living-time-sphere-calendar-geometry.js?v=20260819-b713",
                "assets/js/sphere/living-time-sphere-layout.js",
                "assets/js/sphere/living-time-sphere-connections.js",
                "assets/js/sphere/living-time-sphere-renderer-svg.js",
                "assets/js/sphere/living-time-sphere-materials.js",
                "assets/js/sphere/living-time-sphere-effects.js",
                "assets/js/sphere/living-time-sphere-camera.js",
                "assets/js/sphere/living-time-sphere-animation.js",
                "assets/js/sphere/living-time-sphere-renderer-3d.js",
                "assets/js/sphere/living-time-sphere-interaction.js",
                "assets/js/sphere/living-time-sphere-accessibility.js",
                "assets/js/sphere/living-time-sphere-live-data.js",
                "assets/js/sphere/living-time-sphere-url-state.js",
                "assets/js/sphere/living-time-sphere-mount.js"
              ];
              var remaining = scripts.length;
              function done() {
                remaining -= 1;
                if (remaining <= 0) {
                  sphereScriptsLoaded = true;
                  onReady();
                }
              }
              scripts.forEach(function(src) {
                if (document.querySelector('script[src*="' + src.split("/").pop() + '"]')) { done(); return; }
                var s = document.createElement("script");
                s.src = src;
                s.async = false;
                s.onload = done;
                s.onerror = done;
                document.body.appendChild(s);
              });
            }

            function updateObservatoryLinks() {
              var year = document.getElementById("equinoxYear")?.value;
              var tz   = document.getElementById("equinoxTimeZone")?.value;
              var bnd  = document.getElementById("equinoxBoundaryMode")?.value;
              var ss   = document.getElementById("equinoxManualSunset")?.value;
              var alA  = document.getElementById("equinoxOpenAlignment");
              var spA  = document.getElementById("equinoxOpenSphere");
              var yearsA = document.getElementById("equinoxCompareYears");
              if (!alA || !spA) return;
              var alBase = alA.getAttribute("href").split("?")[0];
              var spBase = spA.getAttribute("href").split("?")[0];
              var yearsBase = yearsA ? yearsA.getAttribute("href").split("?")[0] : "";
              var q = [];
              if (year) q.push("year=" + encodeURIComponent(year));
              if (tz)   q.push("tz="   + encodeURIComponent(tz));
              if (bnd)  q.push("boundary=" + encodeURIComponent(bnd));
              if (ss)   q.push("sunset=" + encodeURIComponent(ss));
              var qs = q.length ? "?" + q.join("&") : "";
              alA.href = alBase + qs;
              spA.href = spBase + qs;
              if (yearsA) yearsA.href = yearsBase + qs + (qs ? "&" : "?") + "view=years";
              loadSphereScripts(function() {
                var preview = document.getElementById("equinox-sphere-preview");
                if (!preview || !globalThis.LivingTimeSphere) return;
                if (!preview.__livingTimeSphereMount) {
                  preview.dataset.ltsManagedMount = "true";
                  preview.__livingTimeSphereMount = globalThis.LivingTimeSphere.mount({
                    container: preview,
                    compact: true,
                    mode: "passage",
                    renderer: "auto",
                    state: { selectedYear: Number(year) || new Date().getUTCFullYear(), timeZone: tz, boundaryMode: bnd, manualSunset: ss },
                    visibleLayers: {
                      pattern: true,
                      exactDays: true,
                      weekGates: true,
                      passage: true,
                      lunar: true,
                      solar: true,
                      markers: true,
                      spiral: false,
                      recurrence: false,
                      environment: false,
                      connections: true
                    }
                  });
                } else {
                  preview.__livingTimeSphereMount.refresh({
                    selectedYear: Number(year) || new Date().getUTCFullYear(),
                    timeZone: tz,
                    boundaryMode: bnd,
                    manualSunset: ss,
                    mode: "passage"
                  });
                }
              });
            }
            ["equinoxYear","equinoxTimeZone","equinoxBoundaryMode","equinoxManualSunset"].forEach(function(id) {
              var el = document.getElementById(id);
              if (el) el.addEventListener("change", updateObservatoryLinks);
            });
            updateObservatoryLinks();
          })();
        