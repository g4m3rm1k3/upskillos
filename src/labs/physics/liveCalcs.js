// The calculations shown while an experiment runs.

// ─────────────────────────────────────────────────────────────────
//  LIVE THEORY CALCULATOR FUNCTIONS
// ─────────────────────────────────────────────────────────────────
export function registerLiveCalcs() {
  window.PLLIVE = {
    freefall() {
      const h = +document.getElementById("ffL-h")?.value || 1;
      const t = Math.sqrt(2*h/9.81);
      const v = 9.81*t;
      document.getElementById("ffL-hv").textContent = h.toFixed(2)+" m";
      document.getElementById("ffL-t").textContent = t.toFixed(3)+" s";
      document.getElementById("ffL-w").innerHTML =
        `t = √(2×<span class="pl-hl">${h.toFixed(2)}</span>/9.81) = <span class="pl-hl">${t.toFixed(4)}</span> s · v_impact = g·t = <span class="pl-hl">${v.toFixed(3)}</span> m/s`;
    },
    airtrack() {
      const t = +document.getElementById("atL-t")?.value || 30;
      const a = 9.81*Math.sin(t*Math.PI/180);
      document.getElementById("atL-tv").textContent = t+"°";
      document.getElementById("atL-a").textContent = a.toFixed(3)+" m/s²";
      document.getElementById("atL-w").innerHTML =
        `a = 9.81 × sin(<span class="pl-hl">${t}°</span>) = 9.81 × <span class="pl-hl">${Math.sin(t*Math.PI/180).toFixed(4)}</span> = <span class="pl-hl">${a.toFixed(4)}</span> m/s²`;
    },
    hooke() {
      const k = +document.getElementById("hkL-k")?.value || 100;
      const x = +document.getElementById("hkL-x")?.value || 0.1;
      const F = k*x, U = 0.5*k*x*x;
      document.getElementById("hkL-kv").textContent = k+" N/m";
      document.getElementById("hkL-xv").textContent = x.toFixed(2)+" m";
      document.getElementById("hkL-F").textContent = F.toFixed(2)+" N";
      document.getElementById("hkL-w").innerHTML =
        `F = <span class="pl-hl">${k}</span> × <span class="pl-hl">${x.toFixed(2)}</span> = <span class="pl-hl">${F.toFixed(3)}</span> N · U = ½kx² = <span class="pl-hl">${U.toFixed(4)}</span> J`;
    },
    pendulum() {
      const L = +document.getElementById("pLive-L")?.value || 1;
      const g = +document.getElementById("pLive-g")?.value || 9.81;
      const T = 2*Math.PI*Math.sqrt(L/g);
      document.getElementById("pLive-Lv").textContent = L.toFixed(2)+" m";
      document.getElementById("pLive-gv").textContent = g.toFixed(2)+" m/s²";
      document.getElementById("pLive-T").textContent  = T.toFixed(3)+" s";
      document.getElementById("pLive-w").innerHTML =
        `T = 2π √(<span class="pl-hl">${L.toFixed(2)}</span>/<span class="pl-hl">${g.toFixed(2)}</span>) = <span class="pl-hl">${T.toFixed(4)}</span> s · T² = <span class="pl-hl">${(T*T).toFixed(4)}</span>`;
    },
    snell() {
      const t1 = +document.getElementById("sLive-t1")?.value || 30;
      const n2 = +document.getElementById("sLive-n2")?.value || 1.5;
      const s2 = Math.sin(t1*Math.PI/180)/n2;
      const t2 = s2>=1 ? "TIR" : (Math.asin(s2)*180/Math.PI).toFixed(2)+"°";
      document.getElementById("sLive-t1v").textContent = t1+"°";
      document.getElementById("sLive-n2v").textContent = n2.toFixed(2);
      document.getElementById("sLive-t2").textContent  = t2;
      document.getElementById("sLive-w").innerHTML =
        `1.00·sin(<span class="pl-hl">${t1}°</span>) = <span class="pl-hl">${n2}</span>·sin(θ₂) → θ₂ = <span class="pl-hl">${t2}</span>`;
    },
    ohm() {
      const V = +document.getElementById("oLive-V")?.value || 6;
      const R = +document.getElementById("oLive-R")?.value || 100;
      const I = V/R;
      document.getElementById("oLive-Vv").textContent = V.toFixed(1)+" V";
      document.getElementById("oLive-Rv").textContent = R+" Ω";
      document.getElementById("oLive-I").textContent  = (I*1000).toFixed(2)+" mA";
      document.getElementById("oLive-w").innerHTML =
        `I = <span class="pl-hl">${V.toFixed(1)}</span>/<span class="pl-hl">${R}</span> = <span class="pl-hl">${I.toFixed(4)}</span> A · P = <span class="pl-hl">${(V*I).toFixed(4)}</span> W`;
    },
    cooling() {
      const k = +document.getElementById("cLive-k")?.value || 0.015;
      const tau = 1/k;
      document.getElementById("cLive-kv").textContent  = k.toFixed(3)+" s⁻¹";
      document.getElementById("cLive-tau").textContent = tau.toFixed(1)+" s";
      document.getElementById("cLive-w").innerHTML =
        `τ = 1/<span class="pl-hl">${k.toFixed(3)}</span> = <span class="pl-hl">${tau.toFixed(1)}</span> s · 5τ = <span class="pl-hl">${(5*tau).toFixed(0)}</span> s to &lt;1% of ambient`;
    },
  };
}
