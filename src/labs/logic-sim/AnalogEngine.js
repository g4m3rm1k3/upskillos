// AnalogEngine.js
// A custom iterative nodal relaxation solver for breadboard simulations.

export function buildNetlist(nodes, wires, bbHoles) {
  const parent = {};
  function find(i) {
    if (parent[i] === undefined) parent[i] = i;
    if (parent[i] === i) return i;
    return parent[i] = find(parent[i]);
  }
  function union(i, j) { parent[find(i)] = find(j); }

  // 1. Base nets from holes
  bbHoles.forEach(h => { find(h.netId); });

  // 2. Wires short holes (0 Ohms)
  wires.forEach(w => {
    const h1 = bbHoles.find(h => h.id === w.h1);
    const h2 = bbHoles.find(h => h.id === w.h2);
    if (h1 && h2) union(h1.netId, h2.netId);
  });

  // Mechanical contacts are ideal shorts, including the permanent pairs.
  for (const n of nodes) {
    const join = (x,y,u,v) => {
      const a = bbHoles.find(h => h.x === n.x+x && h.y === n.y+y);
      const b = bbHoles.find(h => h.x === n.x+u && h.y === n.y+v);
      if (a && b) union(a.netId,b.netId);
    };
    if (n.type === "SWITCH") {
      join(0,0,0,2); join(1,0,1,2);
      if (n.state?.on) join(0,0,1,0);
    }
    if (n.type === "REED" && n.state.on) join(0,1,1,1);
    if (n.type === "DPDT") {
      for (const i of [0,3]) join(i+1,1,i+(n.state.on?2:0),1);
    }
    if (n.type === "SPDT") join(1,0,n.state?.on ? 2 : 0,0);
    if (n.type === "DIP_SWITCH") n.state?.switches?.forEach((on,i) => {
      if (on) join(i,0,i,3);
    });
    if (n.type === "SEVEN_SEG") join(2,0,2,3);
  }

  // Assign sequential Net IDs (0 to N-1)
  const uniqueNets = new Set();
  bbHoles.forEach(h => { uniqueNets.add(find(h.netId)); });
  const netList = Array.from(uniqueNets);
  const netToIdx = {};
  netList.forEach((n, i) => netToIdx[n] = i);

  const holeToNetIdx = {};
  bbHoles.forEach(h => { holeToNetIdx[h.id] = netToIdx[find(h.netId)]; });

  return { netList, netToIdx, holeToNetIdx, numNets: netList.length };
}

const gates = {
  '74HC00': (a,b) => !(a && b),
  '74HC08': (a,b) => a && b,
  '74HC32': (a,b) => a || b,
  '74HC86': (a,b) => a !== b,
};

export function solveAnalog(netlist, nodes, simState, dt = 1/60) {
  const { numNets, holeToNetIdx } = netlist;

  if (!simState.voltages || simState.voltages.length !== numNets) {
    simState.voltages = new Float32Array(numNets); // Initialize to 0V
  }

  const V = new Float32Array(simState.voltages);
  const isFixed = new Uint8Array(numNets);
  const fixedV = new Float32Array(numNets);

  // Matrix representations for relaxation
  // G[i] = map of { netIdx: conductance }
  const G_matrix = Array.from({length: numNets}, () => ({}));
  const I_inject = new Float32Array(numNets);

  function addConductance(n1, n2, g) {
    if (n1 === undefined || n2 === undefined || n1===n2) return;
    G_matrix[n1][n2] = (G_matrix[n1][n2] || 0) + g;
    G_matrix[n2][n1] = (G_matrix[n2][n1] || 0) + g;
  }

  simState.warning = "";
  function fix(net, voltage) {
    if (net === undefined) return;
    if (isFixed[net] && fixedV[net] !== voltage) {
      simState.warning = "Short circuit — separate conflicting supply pins.";
      return;
    }
    isFixed[net] = 1;
    V[net] = fixedV[net] = voltage;
  }
  for (const n of nodes) {
    if (!n.pinNets) continue;
    if (n.type === "POWER_SUPPLY") {
      fix(n.pinNets[0], n.state?.value ?? 5);
      fix(n.pinNets[1], 0);
    }
    if (n.type === "CLOCK") {
      n.state.phase = ((n.state.phase ?? 0) + dt * n.state.value) % 1;
      fix(n.pinNets[0], n.state.phase < .5 ? 5 : 0);
      fix(n.pinNets[1], 0);
    }
  }
  // Small test current for one ohmmeter on an unpowered bench.
  const meters=nodes.filter(n=>n.type==="OHMMETER")
  const measuring=meters.length===1 && !isFixed.some(Boolean)
  for (const meter of meters) {
    if (measuring) {
      fix(meter.pinNets[1],0)
      I_inject[meter.pinNets[0]]+=1e-6
    } else meter.state.reading=meters.length>1?"One meter":"Remove power"
  }
  if (simState.warning) {
    simState.voltages = V.fill(0);
    return simState;
  }

  nodes.forEach(n => {
    if (!n.pinNets) return;
    const pins = n.pinNets;
    const high = i => V[pins[i]] > 2.5;
    const drivePin = (i, bit, power, ground) => {
      if (V[pins[power]] - V[pins[ground]] >= 2)
        addConductance(pins[i], pins[bit ? power : ground], 1/50);
    };
    if (n.type === "RELAY") {
      addConductance(pins[0],pins[1],1/400);
      n.state.active = Math.abs(V[pins[0]]-V[pins[1]])>=6.75;
      for (const i of [3,6]) addConductance(pins[i],pins[i+(n.state.active?1:-1)],1);
    }
    if (n.type === "SPEAKER" || n.type === "PIEZO") {
      const voltage = V[pins[0]]-V[pins[1]];
      if (Math.abs(voltage-(n.state.previous||0))>.05) n.state.pulse=.12;
      n.state.previous = voltage;
      n.state.active = (n.state.pulse||0)>0;
      if (n.state.active) n.state.pulse -= dt;
      addConductance(pins[0],pins[1],n.type==="SPEAKER"?1/8:1e-6);
    }
    if (n.type === "AMMETER" || (n.type==="FUSE" && !n.state.blown))
      addConductance(pins[0],pins[1],n.type==="FUSE"?20:1);
    if (n.type === "DC_MOTOR" || n.type === "BUZZER")
      addConductance(pins[0], pins[1], 1 / (n.type === "DC_MOTOR" ? 50 : 500));
    if (n.type === "NMOS" && V[pins[0]] - V[pins[2]] > 2)
      addConductance(pins[1], pins[2], 1);
    if (n.type === "RGB_LED") {
      for (const i of [0,2,3]) diode(pins[i], pins[1], 2, 50);
    }
    if (n.type === "SEVEN_SEG") {
      for (const i of [0,1,3,4,5,6,8,9]) n.state.commonCathode ? diode(pins[i],pins[2],2,330) : diode(pins[2],pins[i],2,330);
    }

    if (n.type === "RESISTOR") {
      const r = n.state?.value || 1000;
      addConductance(n.pinNets[0], n.pinNets[1], 1.0 / r);
    }

    if (n.type === "CAPACITOR") {
      const c = n.state?.value || 0.00001; // 10uF
      const g_eq = c / dt;
      addConductance(n.pinNets[0], n.pinNets[1], g_eq);

      const v_old = (simState.voltages[n.pinNets[0]] || 0) - (simState.voltages[n.pinNets[1]] || 0);
      const i_eq = g_eq * v_old;

      if (n.pinNets[0] !== undefined) I_inject[n.pinNets[0]] += i_eq;
      if (n.pinNets[1] !== undefined) I_inject[n.pinNets[1]] -= i_eq;
    }

    // Backward Euler with 1 ohm winding resistance.
    if (n.type === "INDUCTOR") {
      const k = n.state.value / dt;
      const current = (n.state.current || 0) * k / (1+k);
      addConductance(pins[0], pins[1], 1/(1+k));
      I_inject[pins[0]] -= current;
      I_inject[pins[1]] += current;
    }
    function diode(a,b,threshold,r) {
      const active = V[a] - V[b] > threshold;
      // Leakage must exceed the numeric ground shunt. Otherwise an open
      // cathode alternates between ground and the forward voltage each tick.
      addConductance(a,b,active ? 1/r : 1e-7);
      if (active) {
        I_inject[a] += threshold/r;
        I_inject[b] -= threshold/r;
      }
    }
    if (n.type === "LED") diode(pins[0],pins[1],2,50);
    if (n.type === "DIODE" || n.type === "ZENER_DIODE") {
      diode(pins[0],pins[1],n.state?.drop ?? .7,10);
      if (n.type === "ZENER_DIODE") diode(pins[1],pins[0],5.1,10);
    }

    if (n.type === "POTENTIOMETER") {
      const p1 = n.pinNets[0], pw = n.pinNets[1], p2 = n.pinNets[2];
      const val = n.state?.value ?? 0.5;
      const totalR = n.state.ohms ?? 10000;
      const r1 = Math.max(1, totalR * val);
      const r2 = Math.max(1, totalR * (1 - val));
      if (p1 !== undefined && pw !== undefined) addConductance(p1, pw, 1.0 / r1);
      if (pw !== undefined && p2 !== undefined) addConductance(pw, p2, 1.0 / r2);
    }

    if (n.type === "PHOTORESISTOR") {
      const light = n.state?.light ?? 0.5; // 0=dark(1M), 1=bright(1k)
      const r = 1000000 - light * 999000;
      addConductance(n.pinNets[0], n.pinNets[1], 1.0 / r);
    }

    if (n.type === "NPN_TRANSISTOR") {
      const nE = n.pinNets[0], nB = n.pinNets[1], nC = n.pinNets[2];
      if (nE !== undefined && nB !== undefined && nC !== undefined) {
        // Simple saturated switch model
        if (V[nB] - V[nE] > 0.6) {
          addConductance(nC, nE, 1.0 / 10.0); // 10 ohms when on
          // Base-Emitter diode
          addConductance(nB, nE, 1.0 / 50.0);
          const i_f = 0.6 / 50.0;
          I_inject[nB] += i_f;
          I_inject[nE] -= i_f;
        } else {
          addConductance(nC, nE, 1e-9);
          addConductance(nB, nE, 1e-9);
        }
      }
    }

    if (n.type === "PNP_TRANSISTOR") {
      const nE = n.pinNets[0], nB = n.pinNets[1], nC = n.pinNets[2];
      if (nE !== undefined && nB !== undefined && nC !== undefined) {
        if (V[nE] - V[nB] > 0.6) {
          addConductance(nE, nC, 1.0 / 10.0);
          addConductance(nE, nB, 1.0 / 50.0);
          const i_f = 0.6 / 50.0;
          I_inject[nE] += i_f;
          I_inject[nB] -= i_f;
        } else {
          addConductance(nE, nC, 1e-9);
          addConductance(nE, nB, 1e-9);
        }
      }
    }

    // DIP indices run counterclockwise from the lower left.
    const gate = gates[n.type];
    if (gate) {
      for (const [a,b,y] of [[0,1,2],[3,4,5],[8,9,7],[11,12,10]])
        drivePin(y,gate(high(a),high(b)),13,6);
    }
    if (n.type === "74HC27") {
      for (const [a,b,c,y] of [[0,1,12,11],[2,3,4,5],[8,9,10,7]])
        drivePin(y,!(high(a)||high(b)||high(c)),13,6);
    }
    if (n.type === "74HC393" && V[pins[13]]-V[pins[6]]>=2) {
      for (const [clk,rst,outputs] of [[0,1,[2,3,4,5]],[12,11,[10,9,8,7]]]) {
        const counter = n.state[clk] ??= {count:0};
        if (high(rst)) counter.count=0;
        else if (counter.wasHigh && !high(clk)) counter.count=(counter.count+1)%16;
        counter.wasHigh=high(clk);
        outputs.forEach((out,i)=>drivePin(out,counter.count & (1<<i),13,6));
      }
    }
    if (n.type === "CD4026" && V[pins[15]]-V[pins[7]]>=2) {
      const s=n.state;
      s.count ??= 0;
      if (high(14)) s.count=0;
      else if (!high(1) && high(0) && !s.clock) s.count=(s.count+1)%10;
      s.clock=high(0);
      const mask=[63,6,91,79,102,109,125,7,127,111][s.count];
      [9,11,12,8,10,5,6].forEach((out,i)=>drivePin(out,high(2) && (mask & (1<<i)),15,7));
      drivePin(13,mask&4,15,7);
      drivePin(4,s.count<5,15,7);
      drivePin(3,high(2),15,7);
    }
    if (n.type === "74HC02") {
      for (const [a,b,y] of [[1,2,0],[4,5,3],[7,8,9],[10,11,12]])
        drivePin(y,!(high(a)||high(b)),13,6);
    }
    if (n.type === "74HC04") {
      for (const [a,y] of [[0,1],[2,3],[4,5],[8,7],[10,9],[12,11]])
        drivePin(y,!high(a),13,6);
    }
    if (n.type === "74HC74") {
      for (const [clr,d,clk,pre,q,inv] of [[0,1,2,3,4,5],[12,11,10,9,8,7]]) {
        if (!high(clr)) n.state[q] = false;
        else if (!high(pre)) n.state[q] = true;
        else if (high(clk) && !n.state[clk]) n.state[q] = high(d);
        n.state[clk] = high(clk);
        drivePin(q,n.state[q],13,6);
        drivePin(inv,!n.state[q],13,6);
      }
    }
    if (n.type === "74HC161") {
      const s = n.state;
      s.count ??= 0;
      if (!high(0)) s.count = 0;
      else if (high(1) && !s.clock) {
        if (!high(8)) s.count = [2,3,4,5].reduce((v,i)=>v+(high(i) ? 1<<(i-2) : 0),0);
        else if (high(6) && high(9)) s.count = (s.count+1)%16;
      }
      s.clock = high(1);
      [13,12,11,10].forEach((pin,i)=>drivePin(pin,s.count & (1<<i),15,7));
      drivePin(14,high(9) && s.count === 15,15,7);
    }
    if (n.type === "74HC157") {
      for (const [a,b,y] of [[1,2,3],[4,5,6],[10,9,8],[13,12,11]])
        drivePin(y,!high(14) && high(high(0) ? b : a),15,7);
    }

    if (n.type === "74HC47") {
      const pB=0, pC=1, pD=5, pA=6, pGnd=7, pE_out=8, pD_out=9, pC_out=10, pB_out=11, pA_out=12, pG_out=13, pF_out=14, pVcc=15;
      const getIn = (idx) => n.pinNets[idx] !== undefined && V[n.pinNets[idx]] > 2.5;
      const val = (getIn(pA)?1:0) + (getIn(pB)?2:0) + (getIn(pC)?4:0) + (getIn(pD)?8:0);

      let a=1,b=1,c=1,d=1,e=1,f=1,g=1;
      switch(val) {
        case 0: a=0; b=0; c=0; d=0; e=0; f=0; g=1; break;
        case 1: a=1; b=0; c=0; d=1; e=1; f=1; g=1; break;
        case 2: a=0; b=0; c=1; d=0; e=0; f=1; g=0; break;
        case 3: a=0; b=0; c=0; d=0; e=1; f=1; g=0; break;
        case 4: a=1; b=0; c=0; d=1; e=1; f=0; g=0; break;
        case 5: a=0; b=1; c=0; d=0; e=1; f=0; g=0; break;
        case 6: a=0; b=1; c=0; d=0; e=0; f=0; g=0; break;
        case 7: a=0; b=0; c=0; d=1; e=1; f=1; g=1; break;
        case 8: a=0; b=0; c=0; d=0; e=0; f=0; g=0; break;
        case 9: a=0; b=0; c=0; d=0; e=1; f=0; g=0; break;
      }

      if (V[pins[pVcc]] - V[pins[pGnd]] < 2) return;
      if (!high(3) || (!high(4) && val === 0 && high(2))) a=b=c=d=e=f=g=1;
      else if (!high(2)) a=b=c=d=e=f=g=0;
      [pA_out,pB_out,pC_out,pD_out,pE_out,pF_out,pG_out].forEach((pin,i) =>
        drivePin(pin,[a,b,c,d,e,f,g][i],pVcc,pGnd));
    }

    if (n.type === "VOLTAGE_REGULATOR") {
      const nIn = n.pinNets[0], nGnd = n.pinNets[1], nOut = n.pinNets[2];
      if (nIn !== undefined && nGnd !== undefined && nOut !== undefined) {
        const v_in = V[nIn];
        const v_gnd = V[nGnd];
        if (v_in > v_gnd + 6.0) {
          const target_out = v_gnd + 5.0;
          addConductance(nOut, nGnd, 1.0 / 0.1);
          const i_inj = target_out / 0.1;
          I_inject[nOut] += i_inj;
          I_inject[nGnd] -= i_inj;
          addConductance(nIn, nGnd, 1.0 / 1000);
        } else {
          addConductance(nIn, nOut, 1.0 / 1000);
        }
      }
    }

    if (n.type === "OP_AMP") {
      for (const [out,neg,pos] of [[0,1,2],[5,6,7]]) {
        const swing = Math.max(0,V[pins[4]] - V[pins[3]] - 1.5);
        const target = Math.max(0,Math.min(swing,100000*(V[pins[pos]]-V[pins[neg]])));
        addConductance(pins[out],pins[3],1/50);
        I_inject[pins[out]] += target/50;
        I_inject[pins[3]] -= target/50;
      }
    }

    if (n.type === "555_TIMER") {
      // Pinout (index order): 0=GND, 1=TRIG, 2=OUT, 3=RST, 4=VCC, 5=DISCH, 6=THRES, 7=CTRL
      // Simplified Behavioral Model
      const gnd = n.pinNets[0], trig = n.pinNets[1], out = n.pinNets[2], vcc = n.pinNets[4];
      const disch = n.pinNets[5], thres = n.pinNets[6];

      const v_cc = vcc !== undefined ? V[vcc] : 5.0;
      const v_trig = trig !== undefined ? V[trig] : 5.0;
      const v_thres = thres !== undefined ? V[thres] : 0.0;

      if (!n.state) n.state = { flipFlop: false };

      if (!high(3) || v_cc < 2) n.state.flipFlop = false;
      else if (v_trig < v_cc / 3) {
        n.state.flipFlop = true; // Set
      } else if (v_thres > 2 * v_cc / 3) {
        n.state.flipFlop = false; // Reset
      }

      // Output driver (simplified: 50 ohm resistor to VCC or GND)
      if (out !== undefined) {
        if (n.state.flipFlop) {
          addConductance(out, vcc, 1/50);
        } else {
          addConductance(out, gnd, 1/50);
        }
      }

      // Discharge pin (Open collector to GND)
      if (disch !== undefined) {
        if (!n.state.flipFlop) {
          // Discharging: connect DISCH to GND
          addConductance(disch, gnd, 1/10); // 10 ohms
        } else {
          // Charging: open circuit
          addConductance(disch, gnd, 1e-9);
        }
      }

      // Internal resistor divider (3x 5k resistors between VCC and GND)
      if (vcc !== undefined && gnd !== undefined) {
        addConductance(vcc, gnd, 1/15000);
      }
    }
  });

  // Fallback to ground for completely floating nets to prevent NaN
  for (let i = 0; i < numNets; i++) {
    if (Object.keys(G_matrix[i]).length === 0 && !isFixed[i]) {
       G_matrix[i][i] = 1e-9;
    }
  }

  // Relaxation Loop (Gauss-Seidel)
  for (let iter = 0; iter < 100; iter++) {
    let maxError = 0;
    for (let i = 0; i < numNets; i++) {
      if (isFixed[i]) continue;

      let sum_G = measuring ? 1e-12 : 1e-9; // base conductance to ground to avoid divide by zero
      let sum_I = I_inject[i];

      for (const neighbor in G_matrix[i]) {
        const g = G_matrix[i][neighbor];
        sum_G += g;
        sum_I += V[neighbor] * g;
      }

      const v_new = Math.min(measuring ? 12 : Infinity, sum_I / sum_G);
      maxError = Math.max(maxError, Math.abs(V[i] - v_new));
      V[i] = v_new;
    }
    if (maxError < (measuring ? 1e-9 : 0.001)) break;
  }

  for (const n of nodes) {
    if (n.type === "AMMETER") n.state.current=V[n.pinNets[0]]-V[n.pinNets[1]];
    if (n.type === "FUSE" && Math.abs(V[n.pinNets[0]]-V[n.pinNets[1]])>.15)
      n.state.blown=true;
    if (n.type === "INDUCTOR" && n.pinNets) {
      const k = n.state.value / dt;
      n.state.current = ((n.state.current || 0)*k + V[n.pinNets[0]] - V[n.pinNets[1]])/(1+k);
    }
  }
  if (measuring) {
    const meter=meters[0]
    const ohms=V[meter.pinNets[0]]*1e6
    meter.state.reading=ohms>1e7?"OL":ohms>=1000?(ohms/1000).toFixed(2)+" kΩ":
      (ohms<10?"✓ ":"")+ohms.toFixed(1)+" Ω"
  }
  simState.voltages = V;
  return simState;
}
