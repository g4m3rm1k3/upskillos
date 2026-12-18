import { buildNetlist } from "./AnalogEngine.js";

export const CELL = 24;
const PIN_IN = "IN", PIN_OUT = "OUT", PIN_PWR = "PWR", PIN_GND = "GND";

function chip(name, order) {
  const ids = order.split(" ");
  const w = ids.length / 2;
  return {
    w, h: 4,
    pins: ids.map((id,i) => ({ id, x: i<w ? i : ids.length-1-i, y: i<w ? 3 : 0 })),
    render(ctx,x,y,width,height,C) {
      ctx.fillStyle = C.icBody;
      ctx.fillRect(x,y+12,width,height-24);
      ctx.fillStyle = C.icText;
      ctx.font = "bold 13px monospace";
      ctx.fillText(name,x+width/2,y+height/2,width-14);
      ctx.beginPath(); ctx.arc(x+9,y+height-24,3,0,Math.PI*2); ctx.fill();
      ctx.font = "9px monospace";
      this.pins.forEach(p => ctx.fillText(p.id,x+(p.x+.5)*CELL,y+(p.y ? 70 : 26)));
    }
  };
}

function modulePart(ids, label) {
  return {
    w: ids.length, h: 2,
    pins: ids.map((id,x) => ({id,x,y:1})),
    render(ctx,x,y,w,h,C,state,inputs) {
      ctx.fillStyle = "#134e4a";
      ctx.fillRect(x+1,y+2,w-2,h-9);
      ctx.fillStyle = "#99f6e4";
      ctx.font = "bold 11px monospace";
      ctx.fillText(label(state,inputs),x+w/2,y+16);
    }
  };
}

const quad = "1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC";
export const COMP_DEFS = {
  "74HC27": chip("74HC27 · NOR","1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC"),
  "74HC393": chip("74HC393 · Dual counter","CK1 R1 1Q0 1Q1 1Q2 1Q3 GND 2Q3 2Q2 2Q1 2Q0 R2 CK2 VCC"),
  CD4026: chip("CD4026 · Decade","CLK INH DE DEO CO f g GND d a e b c UC RST VDD"),
  RELAY: modulePart(["K+","K−","NC1","C1","NO1","NC2","C2","NO2"], s=>s.active?"9 V relay · NO closed":"9 V relay · NC closed"),
  DPDT: modulePart(["A1","C1","B1","A2","C2","B2"],s=>s.on?"DPDT · B":"DPDT · A"),
  REED: modulePart(["1","2"],s=>s.on?"Near":"Far"),
  FUSE: modulePart(["1","2"],s=>s.blown?"Open":"3 A"),
  SPEAKER: modulePart(["+","−"],s=>s.active?"8 Ω  )))":"8 Ω"),
  PIEZO: modulePart(["+","−"],s=>s.active?"Piezo )))":"Piezo"),
  OHMMETER: modulePart(["Ω","COM","NC","NC2"],s=>s.reading || "Ω"),
  AMMETER: modulePart(["+","−","NC"],s=>((s.current||0)*1000).toFixed(1)+" mA"),
  CLOCK: modulePart(["OUT","GND"], s => s.value+" Hz"),
  PROBE: modulePart(["+","−"], (_,v) => (v["+"]-v["−"]).toFixed(2)+"V"),
  SPDT: modulePart(["A","COM","B"], s => s.on ? "COM → B" : "A ← COM"),
  NMOS: modulePart(["G","D","S"], () => "N-MOS"),
  "74HC00": chip("74HC00 · NAND",quad),
  "74HC08": chip("74HC08 · AND",quad),
  "74HC32": chip("74HC32 · OR",quad),
  "74HC86": chip("74HC86 · XOR",quad),
  "74HC04": chip("74HC04 · NOT","1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC"),
  "74HC02": chip("74HC02 · NOR","1Y 1A 1B 2Y 2A 2B GND 3A 3B 3Y 4A 4B 4Y VCC"),
  "74HC74": chip("74HC74 · Dual D","/R1 D1 CK1 /S1 Q1 /Q1 GND /Q2 Q2 /S2 CK2 D2 /R2 VCC"),
  "74HC161": chip("74HC161 · Counter","/CLR CLK A B C D ENP GND /LD ENT QD QC QB QA RCO VCC"),
  "74HC157": chip("74HC157 · MUX","SEL 1A 1B 1Y 2A 2B 2Y GND 3Y 3B 3A 4Y 4B 4A /EN VCC"),
  POWER_SUPPLY: {
    w: 2, h: 2,
    pins: [
      { id: "+", x: 0, y: 0, type: PIN_PWR },
      { id: "gnd", x: 1, y: 1, type: PIN_GND }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = C.icBody; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = C.railRed; ctx.fillRect(x, y, w/2, h);
      ctx.fillStyle = C.railBlue; ctx.fillRect(x+w/2, y, w/2, h);
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("+", x+w/4, y+h/2); ctx.fillText("-", x+w*0.75, y+h/2);
    }
  },
  RESISTOR: {
    w: 4, h: 1,
    pins: [
      { id: "p1", x: 0, y: 0, type: PIN_IN },
      { id: "p2", x: 3, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state) => {
      // Draw leads
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
      // Draw body
      const bw = 2.5 * CELL, bh = 14;
      ctx.fillStyle = "#eab308"; // Tan body
      ctx.fillRect(x + w/2 - bw/2, y + CELL/2 - bh/2, bw, bh);
      // Color bands
      const colors = ["#111","#8b4513","#ef4444","#f97316","#eab308","#22c55e","#2563eb","#9333ea","#888","#fff"];
      const [digits,exponent] = (state.value || 220).toExponential(1).split("e");
      const bands = [colors[digits[0]],colors[digits[2]],colors[Number(exponent)-1] || "#d4af37"];
      for (let i=0; i<3; i++) {
        ctx.fillStyle = bands[i];
        ctx.fillRect(x + w/2 - bw/2 + 8 + i*8, y + CELL/2 - bh/2, 4, bh);
      }
      ctx.fillStyle = "#d4af37"; // Gold tolerance
      ctx.fillRect(x + w/2 + bw/2 - 12, y + CELL/2 - bh/2, 4, bh);
    }
  },
  CAPACITOR: {
    w: 2, h: 1,
    pins: [
      { id: "p1", x: 0, y: 0, type: PIN_IN },
      { id: "p2", x: 1, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state) => {
      // Draw leads
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
      // Electrolytic body
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(x+w/2, y+CELL/2, 10, 0, Math.PI*2); ctx.fill();
      // Negative stripe
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x+w/2+4, y+CELL/2-6, 4, 12);
    }
  },
  LED: {
    w: 2, h: 2,
    pins: [
      { id: "anode", x: 0, y: 1, type: PIN_IN },
      { id: "cathode", x: 1, y: 1, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state, inputs, simState) => {
      let isOn = false;
      if (state.voltageDiff && state.voltageDiff > 2.001) isOn = true;

      ctx.fillStyle = isOn ? state.color || C.ledOn : C.ledOff;
      ctx.beginPath(); ctx.arc(x+w/2, y+h/2, w/2 - 4, 0, Math.PI*2); ctx.fill();
      if (isOn) { ctx.shadowColor = state.color || C.ledOn; ctx.shadowBlur = 15; ctx.fill(); ctx.shadowBlur = 0; }
    }
  },
  DIODE: {
    w: 2, h: 1,
    pins: [
      { id: "anode", x: 0, y: 0, type: PIN_IN },
      { id: "cathode", x: 1, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
      ctx.fillStyle = "#ef4444"; // glass body
      ctx.fillRect(x + CELL/2 + 4, y + CELL/2 - 5, w - CELL - 8, 10);
      ctx.fillStyle = "#1e293b"; // cathode stripe
      ctx.fillRect(x + w - CELL/2 - 8, y + CELL/2 - 5, 4, 10);
    }
  },
  POTENTIOMETER: {
    w: 3, h: 1,
    pins: [
      { id: "p1", x: 0, y: 0, type: PIN_IN }, { id: "pw", x: 1, y: 0, type: PIN_IN }, { id: "p2", x: 2, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state) => {
      ctx.fillStyle = "#3b82f6"; ctx.fillRect(x, y-CELL/2, w, h+CELL);
      ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(x+w/2, y+h/2, CELL/1.5, 0, Math.PI*2); ctx.fill();
      const val = state.value ?? 0.5;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+w/2, y+h/2);
      ctx.lineTo(x+w/2 + Math.cos(val*Math.PI)*10, y+h/2 - Math.sin(val*Math.PI)*10); ctx.stroke();
    }
  },
  PHOTORESISTOR: {
    w: 2, h: 1,
    pins: [
      { id: "p1", x: 0, y: 0, type: PIN_IN }, { id: "p2", x: 1, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
      ctx.fillStyle = "#eab308";
      ctx.beginPath(); ctx.arc(x+w/2, y+CELL/2, 8, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#a16207";
      ctx.beginPath(); ctx.moveTo(x+w/2-4, y+CELL/2); ctx.lineTo(x+w/2+4, y+CELL/2); ctx.stroke();
    }
  },
  NPN_TRANSISTOR: {
    w: 3, h: 1,
    pins: [
      { id: "e", x: 0, y: 0, type: PIN_IN }, { id: "b", x: 1, y: 0, type: PIN_IN }, { id: "c", x: 2, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.arc(x+w/2, y+CELL/2, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(x+w/2-10, y+CELL/2, 20, 4);
      ctx.fillStyle = "#94a3b8"; ctx.font = "8px sans-serif"; ctx.textAlign="center";
      ctx.fillText("NPN", x+w/2, y+CELL/2-2);
    }
  },
  PNP_TRANSISTOR: {
    w: 3, h: 1,
    pins: [
      { id: "e", x: 0, y: 0, type: PIN_IN }, { id: "b", x: 1, y: 0, type: PIN_IN }, { id: "c", x: 2, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = "#1e293b";
      ctx.beginPath(); ctx.arc(x+w/2, y+CELL/2, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(x+w/2-10, y+CELL/2, 20, 4);
      ctx.fillStyle = "#94a3b8"; ctx.font = "8px sans-serif"; ctx.textAlign="center";
      ctx.fillText("PNP", x+w/2, y+CELL/2-2);
    }
  },
  DIP_SWITCH: {
    w: 4, h: 4,
    pins: [
      { id: "1t", x: 0, y: 0, type: PIN_IN }, { id: "2t", x: 1, y: 0, type: PIN_IN }, { id: "3t", x: 2, y: 0, type: PIN_IN }, { id: "4t", x: 3, y: 0, type: PIN_IN },
      { id: "4b", x: 3, y: 3, type: PIN_IN }, { id: "3b", x: 2, y: 3, type: PIN_IN }, { id: "2b", x: 1, y: 3, type: PIN_IN }, { id: "1b", x: 0, y: 3, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state) => {
      ctx.fillStyle = "#ef4444"; ctx.fillRect(x, y+CELL/2, w, h-CELL);
      const sw = state.switches || [false,false,false,false];
      for (let i=0; i<4; i++) {
        ctx.fillStyle = "#1e293b"; ctx.fillRect(x+i*CELL+4, y+CELL, 16, 24);
        ctx.fillStyle = "#f8fafc";
        if (sw[i]) ctx.fillRect(x+i*CELL+4, y+CELL, 16, 12);
        else ctx.fillRect(x+i*CELL+4, y+CELL+12, 16, 12);
      }
    }
  },
  SWITCH: {
    w: 2, h: 3,
    pins: [
      { id: "l1", x: 0, y: 0, type: PIN_IN },
      { id: "r1", x: 1, y: 0, type: PIN_IN },
      { id: "l2", x: 0, y: 2, type: PIN_IN },
      { id: "r2", x: 1, y: 2, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state) => {
      ctx.fillStyle = state.on ? "#64748b" : "#94a3b8";
      ctx.fillRect(x+2, y+2, w-4, h-4);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.arc(x+w/2, y+h/2, Math.min(w,h)/4, 0, Math.PI*2); ctx.fill();
    }
  },
  "555_TIMER": {
    w: 4, h: 4,
    pins: [
      { id: "1_gnd", x: 0, y: 3, type: PIN_GND }, { id: "2_trig", x: 1, y: 3, type: PIN_IN }, { id: "3_out", x: 2, y: 3, type: PIN_OUT }, { id: "4_rst", x: 3, y: 3, type: PIN_IN },
      { id: "8_vcc", x: 0, y: 0, type: PIN_PWR }, { id: "7_disch", x: 1, y: 0, type: PIN_IN }, { id: "6_thres", x: 2, y: 0, type: PIN_IN }, { id: "5_ctrl", x: 3, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = C.icBody; ctx.fillRect(x - CELL/4, y + CELL/2, w + CELL/2, h - CELL);
      ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(x - CELL/4, y + h/2, CELL/4, -Math.PI/2, Math.PI/2); ctx.fill();
      ctx.fillStyle = C.icText; ctx.font = "bold 12px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("555", x + w/2, y + h/2);
      ctx.fillStyle = C.icPins;
      for (let i=0; i<4; i++) {
        ctx.fillRect(x + i*CELL - 2, y + CELL/2 - 6, 4, 6);
        ctx.fillRect(x + i*CELL - 2, y + h - CELL/2, 4, 6);
      }
    }
  },
  INDUCTOR: {
    w: 3, h: 1,
    pins: [
      { id: "p1", x: 0, y: 0, type: PIN_IN }, { id: "p2", x: 2, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+CELL, y+CELL/2);
      ctx.arc(x+CELL*1.5, y+CELL/2, CELL/3, Math.PI, 0);
      ctx.arc(x+CELL*2.0, y+CELL/2, CELL/3, Math.PI, 0);
      ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
    }
  },
  ZENER_DIODE: {
    w: 2, h: 1,
    pins: [
      { id: "anode", x: 0, y: 0, type: PIN_IN }, { id: "cathode", x: 1, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.strokeStyle = C.icPins; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x+CELL/2, y+CELL/2); ctx.lineTo(x+w-CELL/2, y+CELL/2); ctx.stroke();
      ctx.fillStyle = "#f97316"; // orange glass body
      ctx.fillRect(x + CELL/2 + 4, y + CELL/2 - 5, w - CELL - 8, 10);
      ctx.fillStyle = "#1e293b"; // cathode stripe
      ctx.fillRect(x + w - CELL/2 - 8, y + CELL/2 - 5, 3, 10);
      // Zener wings
      ctx.fillRect(x + w - CELL/2 - 8, y + CELL/2 - 5, 6, 2);
      ctx.fillRect(x + w - CELL/2 - 10, y + CELL/2 + 3, 5, 2);
    }
  },
  VOLTAGE_REGULATOR: {
    w: 3, h: 1,
    pins: [
      { id: "in", x: 0, y: 0, type: PIN_IN }, { id: "gnd", x: 1, y: 0, type: PIN_GND }, { id: "out", x: 2, y: 0, type: PIN_OUT }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = "#1e293b"; // TO-220 body
      ctx.fillRect(x+CELL/2, y, w-CELL, h+CELL);
      ctx.fillStyle = "#cbd5e1"; // Tab
      ctx.fillRect(x+CELL/2, y-CELL/2, w-CELL, Math.max(CELL/2, 4));
      ctx.fillStyle = "#94a3b8"; ctx.font = "9px sans-serif"; ctx.textAlign="center";
      ctx.fillText("7805", x+w/2, y+CELL);
    }
  },
  OP_AMP: {
    w: 4, h: 4,
    pins: [
      { id: "1out", x: 0, y: 3, type: PIN_OUT }, { id: "1inN", x: 1, y: 3, type: PIN_IN }, { id: "1inP", x: 2, y: 3, type: PIN_IN }, { id: "gnd", x: 3, y: 3, type: PIN_GND },
      { id: "vcc", x: 0, y: 0, type: PIN_PWR }, { id: "2out", x: 1, y: 0, type: PIN_OUT }, { id: "2inN", x: 2, y: 0, type: PIN_IN }, { id: "2inP", x: 3, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C) => {
      ctx.fillStyle = C.icBody; ctx.fillRect(x - CELL/4, y + CELL/2, w + CELL/2, h - CELL);
      ctx.fillStyle = C.bg; ctx.beginPath(); ctx.arc(x - CELL/4, y + h/2, CELL/4, -Math.PI/2, Math.PI/2); ctx.fill();
      ctx.fillStyle = C.icText; ctx.font = "bold 12px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("LM358", x + w/2, y + h/2);
      ctx.fillStyle = C.icPins;
      for (let i=0; i<4; i++) {
        ctx.fillRect(x + i*CELL - 2, y + CELL/2 - 6, 4, 6);
        ctx.fillRect(x + i*CELL - 2, y + h - CELL/2, 4, 6);
      }
    }
  },
  RGB_LED: {
    w: 4, h: 2,
    pins: [
      { id: "r", x: 0, y: 1, type: PIN_IN }, { id: "gnd", x: 1, y: 1, type: PIN_GND }, { id: "g", x: 2, y: 1, type: PIN_IN }, { id: "b", x: 3, y: 1, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state, inputs) => {
      const gnd = inputs.gnd || 0;
      const vr = (inputs.r || 0) - gnd;
      const vg = (inputs.g || 0) - gnd;
      const vb = (inputs.b || 0) - gnd;

      const rr = Math.min(255, Math.max(0, (vr - 2.0) * 100));
      const gg = Math.min(255, Math.max(0, (vg - 2.0) * 100));
      const bb = Math.min(255, Math.max(0, (vb - 2.0) * 100));

      const isOn = rr > 10 || gg > 10 || bb > 10;

      ctx.fillStyle = isOn ? `rgb(${rr},${gg},${bb})` : "#f8fafc";
      ctx.beginPath(); ctx.arc(x+w/2, y+h/2, CELL, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth=2; ctx.stroke();
      if (isOn) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0; }
    }
  },
  BUZZER: {
    w: 3, h: 3,
    pins: [
      { id: "p", x: 0, y: 2, type: PIN_IN }, { id: "n", x: 2, y: 2, type: PIN_GND }
    ],
    render: (ctx, x, y, w, h, C, state, inputs) => {
      const v = (inputs.p || 0) - (inputs.n || 0);
      const isBuzzing = Math.abs(v) > 1.0;
      const offset = isBuzzing ? (Math.random() * 2 - 1) : 0;
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(x+w/2 + offset, y+h/2 + offset, CELL*1.2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.arc(x+w/2 + offset, y+h/2 + offset, CELL*0.5, 0, Math.PI*2); ctx.fill();
      if (isBuzzing) {
        ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x+w/2, y+h/2, CELL*1.5 + Math.random()*5, 0, Math.PI*2); ctx.stroke();
      }
    }
  },
  DC_MOTOR: {
    w: 3, h: 4,
    pins: [
      { id: "p", x: 0, y: 3, type: PIN_IN }, { id: "n", x: 2, y: 3, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state, inputs) => {
      const v = (inputs.p || 0) - (inputs.n || 0);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(x+CELL/2, y, w-CELL, h-CELL);
      ctx.fillStyle = "#cbd5e1";
      ctx.beginPath(); ctx.arc(x+w/2, y+h/2 - CELL/2, CELL, 0, Math.PI*2); ctx.fill();

      ctx.save();
      ctx.translate(x+w/2, y+h/2 - CELL/2);
      ctx.rotate(state.angle || 0);
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(-CELL/4, -CELL*0.8, CELL/2, CELL*1.6);
      ctx.restore();
    }
  },
  "74HC47": chip("74HC47 · BCD","B C LT BI RBI D A GND e d c b a g f VCC"),
  SEVEN_SEG: {
    w: 5, h: 4,
    pins: [
      { id: "e", x: 0, y: 3, type: PIN_IN }, { id: "d", x: 1, y: 3, type: PIN_IN }, { id: "com1", x: 2, y: 3, type: PIN_GND }, { id: "c", x: 3, y: 3, type: PIN_IN }, { id: "dp", x: 4, y: 3, type: PIN_IN },
      { id: "g", x: 0, y: 0, type: PIN_IN }, { id: "f", x: 1, y: 0, type: PIN_IN }, { id: "com2", x: 2, y: 0, type: PIN_GND }, { id: "a", x: 3, y: 0, type: PIN_IN }, { id: "b", x: 4, y: 0, type: PIN_IN }
    ],
    render: (ctx, x, y, w, h, C, state, inputs, simState) => {
      ctx.fillStyle = "#1e293b"; ctx.fillRect(x, y + CELL/2, w, h - CELL);

      const v_com = inputs.com1;
      const checkOn = (v) => (state.commonCathode ? v-v_com : v_com-v) > 2.01;
      const segs = {
        a: checkOn(inputs.a), b: checkOn(inputs.b), c: checkOn(inputs.c),
        d: checkOn(inputs.d), e: checkOn(inputs.e), f: checkOn(inputs.f),
        g: checkOn(inputs.g), dp: checkOn(inputs.dp)
      };

      const drawSeg = (sx, sy, sw, sh, on) => {
        ctx.fillStyle = on ? C.ledOn : C.ledOff;
        ctx.fillRect(x + sx, y + CELL/2 + sy, sw, sh);
      };
      const cx = w/2, cy = (h-CELL)/2, l = CELL*1.5, t = 4;
      drawSeg(cx - l/2, cy - l - t/2, l, t, segs.a);
      drawSeg(cx - l/2, cy - t/2, l, t, segs.g);
      drawSeg(cx - l/2, cy + l - t/2, l, t, segs.d);
      drawSeg(cx - l/2 - t/2, cy - l, t, l, segs.f);
      drawSeg(cx + l/2 - t/2, cy - l, t, l, segs.b);
      drawSeg(cx - l/2 - t/2, cy, t, l, segs.e);
      drawSeg(cx + l/2 - t/2, cy, t, l, segs.c);

      drawSeg(cx+l/2+7,cy+l-4,4,4,segs.dp);
      ctx.fillStyle = C.icPins;
      for (let i=0; i<5; i++) {
        ctx.fillRect(x + i*CELL - 2, y + CELL/2 - 6, 4, 6);
        ctx.fillRect(x + i*CELL - 2, y + h - CELL/2, 4, 6);
      }
    }
  }
};

// ── Drawers UI Data ───────────────────────────────────────────────────────────
export const DRAWERS = [
  {
    title: "Power & Inputs",
    items: [
      { type: "POWER_SUPPLY", label: "DC supply · 5 V", state: { value: 5 } },
      { type: "POWER_SUPPLY", label: "9 V battery / DC adapter", state: { value: 9 } },
      { type: "POWER_SUPPLY", label: "1.5 V AA battery", state: { value: 1.5 } },
      { type: "POWER_SUPPLY", label: "3 V · two AA cells", state: { value: 3 } },
      { type: "OHMMETER", label: "Multimeter · Ω / continuity" },
      { type: "AMMETER", label: "Milliammeter · series" },
      { type: "FUSE", label: "3 A fuse" },
      { type: "CLOCK", label: "Square wave clock", state: { value: 1 } },
      { type: "SPDT", label: "SPDT slide switch" },
      { type: "PROBE", label: "Voltmeter probe" },
      { type: "SWITCH", label: "Momentary tactile button", state: { momentary:true } },
      { type: "DPDT", label: "DPDT toggle switch" },
      { type: "REED", label: "Magnetic reed switch" },
      { type: "RELAY", label: "9 V DPDT relay" },
      { type: "SWITCH", label: "Latching pushbutton" },
      { type: "DIP_SWITCH", label: "4-Pos DIP Switch", state: { switches: [false,false,false,false] } },
      ...[1,10,20,25,100,500].map(k=>({ type:"POTENTIOMETER", label:k+" kΩ potentiometer", state:{value:.5,ohms:k*1000} }))
    ]
  },
  {
    title: "Resistors",
    items: [
      ...[47,100,150,220,330,470,680,1000,2200,4700,10000,47000,100000,220000,330000,470000,1000000]
        .map(value=>({ type:"RESISTOR", label:(value>=1e6?"1 M":value>=1000?value/1000+" k":value+" ")+"Ω resistor", state:{value} })),
      { type: "PHOTORESISTOR", label: "Photoresistor (LDR)", state: { light: 0.5 } },
      { type: "INDUCTOR", label: "1 mH Inductor", state: { value: 0.001 } }
    ]
  },
  {
    title: "Capacitors",
    items: [
      ...[10,22,47,100,330,1000].map(n=>({type:"CAPACITOR",label:n+" nF ceramic",state:{value:n/1e9}})),
      ...[3.3,10,15,22,33,68,100,220,1000].map(u=>({type:"CAPACITOR",label:u+" µF electrolytic",state:{value:u/1e6}}))
    ]
  },
  {
    title: "Semiconductors",
    items: [
      { type: "LED", label: "Red LED" },
      { type: "LED", label: "Green LED", state: {color:"#16df60"} },
      { type: "LED", label: "Yellow LED", state: {color:"#facc15"} },
      { type: "DIODE", label: "1N4007 rectifier diode" },
      { type: "DIODE", label: "Germanium diode", state: {drop:.3} },
      { type: "NPN_TRANSISTOR", label: "2N2222 (NPN)" },
      { type: "SEVEN_SEG", label: "7-segment · common cathode", state: {commonCathode:true} },
      { type: "RGB_LED", label: "RGB LED" },
      { type: "DIODE", label: "1N4148 Diode" },
      { type: "ZENER_DIODE", label: "5.1V Zener Diode" },
      { type: "NMOS", label: "N-channel MOSFET" },
      { type: "NPN_TRANSISTOR", label: "2N3904 (NPN)" },
      { type: "PNP_TRANSISTOR", label: "2N3906 (PNP)" },
      { type: "VOLTAGE_REGULATOR", label: "7805 5V Regulator" },
      { type: "SEVEN_SEG", label: "7-segment · common anode" }
    ]
  },
  {
    title: "Logic ICs",
    items: [
      { type: "74HC27", label: "74HC27 · Triple 3-input NOR" },
      { type: "74HC393", label: "74HC393 · Dual binary counter" },
      { type: "CD4026", label: "CD4026 · Decade display counter" },
      { type: "555_TIMER", label: "555 Timer IC" },
      { type: "OP_AMP", label: "LM358 Op-Amp" },
      { type: "74HC02", label: "74HC02 · Quad NOR" },
      { type: "74HC74", label: "74HC74 · Dual D flip-flop" },
      { type: "74HC161", label: "74HC161 · 4-bit counter" },
      { type: "74HC157", label: "74HC157 · Quad 2:1 MUX" },
      { type: "74HC00", label: "74HC00 (Quad NAND)" },
      { type: "74HC04", label: "74HC04 (Hex NOT)" },
      { type: "74HC08", label: "74HC08 (Quad AND)" },
      { type: "74HC32", label: "74HC32 (Quad OR)" },
      { type: "74HC47", label: "74HC47 (BCD to 7-Seg)" },
      { type: "74HC86", label: "74HC86 (Quad XOR)" }
    ]
  },
  {
    title: "Actuators & Outputs",
    items: [
      { type: "SPEAKER", label: "8 Ω speaker" },
      { type: "PIEZO", label: "Piezoelectric disc" },
      { type: "BUZZER", label: "Piezo Buzzer" },
      { type: "DC_MOTOR", label: "DC Motor" }
    ]
  }
];

// ── Prebuilt Circuits ─────────────────────────────────────────────────────────
export const COMP_LABELS = {
  LED: 'LED', RESISTOR: 'Resistor', CAPACITOR: 'Capacitor', INDUCTOR: 'Inductor',
  DIODE: 'Diode', ZENER_DIODE: 'Zener Diode', RGB_LED: 'RGB LED',
  POWER_SUPPLY: 'Power Supply', SWITCH: 'Pushbutton', DIP_SWITCH: '4-Pos DIP Switch',
  NPN_TRANSISTOR: 'NPN Transistor', PNP_TRANSISTOR: 'PNP Transistor',
  POTENTIOMETER: 'Potentiometer', PHOTORESISTOR: 'Photoresistor',
  '555_TIMER': '555 Timer', OP_AMP: 'LM358 Op-Amp',
  '74HC00': 'NAND Gate (74HC00)', '74HC08': 'AND Gate (74HC08)',
  '74HC32': 'OR Gate (74HC32)', '74HC86': 'XOR Gate (74HC86)',
  '74HC04': 'NOT Gate (74HC04)', '74HC47': 'BCD→7-Seg Driver (74HC47)',
  SEVEN_SEG: '7-Segment Display',
};

export const PREBUILT = {
  "blank": { nodes: [], wires: [] },
  "led_basic": {
    nodes: [
      { id: "n1", type: "POWER_SUPPLY", x: 1, y: 0, state: { value: 5 } },
      { id: "n2", type: "RESISTOR", x: 5, y: 5, state: { value: 220, bands: ["#ef4444", "#ef4444", "#8b4513"] } },
      { id: "n3", type: "LED", x: 10, y: 4, state: {} }
    ],
    wires: [
      { id: "w1", h1: "rail_t1_5", h2: "strip_t_1_5", color: "#ef4444" },
      { id: "w2", h1: "strip_t_1_8", h2: "strip_t_1_10", color: "#10b981" },
      { id: "w3", h1: "strip_t_1_11", h2: "rail_t2_11", color: "#3b82f6" }
    ]
  },
  "half_adder": {
    nodes: [
      { id: "n_pwr", type: "POWER_SUPPLY", x: 1, y: 0, state: { value: 5 } },
      { id: "n_sw", type: "DIP_SWITCH", x: 5, y: 6, state: { switches: [false, false, false, false] } },
      { id: "pull_a", type: "RESISTOR", x: 2, y: 13, state: { value: 10000 } },
      { id: "pull_b", type: "RESISTOR", x: 6, y: 13, state: { value: 10000 } },
      { id: "n_xor", type: "74HC86", x: 14, y: 6, state: {} },
      { id: "n_and", type: "74HC08", x: 24, y: 6, state: {} },
      { id: "n_ledS", type: "LED", x: 33, y: 10, state: {} },
      { id: "n_ledC", type: "LED", x: 40, y: 10, state: {} },
      { id: "n_rS", type: "RESISTOR", x: 34, y: 12, state: { value: 220, bands: ["#ef4444", "#ef4444", "#8b4513"] } },
      { id: "n_rC", type: "RESISTOR", x: 41, y: 12, state: { value: 220, bands: ["#ef4444", "#ef4444", "#8b4513"] } }
    ],
    wires: [
      { id: "w_pwr2", h1: "rail_t1_4", h2: "rail_b1_4", color: "#ef4444" },
      { id: "w_pwr3", h1: "rail_t2_4", h2: "rail_b2_4", color: "#3b82f6" },
      { id: "pull_a_gnd", h1: "strip_b_3_2", h2: "rail_b2_2", color: "#3b82f6" },
      { id: "pull_b_gnd", h1: "strip_b_3_9", h2: "rail_b2_9", color: "#3b82f6" },
      { id: "w_sw_vcc1", h1: "rail_t1_5", h2: "strip_t_2_5", color: "#ef4444" },
      { id: "w_sw_vcc2", h1: "rail_t1_6", h2: "strip_t_2_6", color: "#ef4444" },
      { id: "w_xor_vcc", h1: "rail_t1_14", h2: "strip_t_2_14", color: "#ef4444" },
      { id: "w_xor_gnd", h1: "strip_b_1_20", h2: "rail_b2_20", color: "#3b82f6" },
      { id: "w_and_vcc", h1: "rail_t1_24", h2: "strip_t_2_24", color: "#ef4444" },
      { id: "w_and_gnd", h1: "strip_b_1_30", h2: "rail_b2_30", color: "#3b82f6" },
      { id: "w_a_xor", h1: "strip_b_1_5", h2: "strip_b_1_14", color: "#eab308" },
      { id: "w_a_and", h1: "strip_b_2_5", h2: "strip_b_1_24", color: "#eab308" },
      { id: "w_b_xor", h1: "strip_b_2_6", h2: "strip_b_2_15", color: "#f97316" },
      { id: "w_b_and", h1: "strip_b_3_6", h2: "strip_b_2_25", color: "#f97316" },
      { id: "w_sum_led", h1: "strip_b_3_16", h2: "strip_b_3_33", color: "#10b981" },
      { id: "w_carry_led", h1: "strip_b_3_26", h2: "strip_b_3_40", color: "#8b5cf6" },
      { id: "w_rs_gnd", h1: "strip_b_3_37", h2: "rail_b2_37", color: "#3b82f6" },
      { id: "w_rc_gnd", h1: "strip_b_3_44", h2: "rail_b2_44", color: "#3b82f6" }
    ]
  },
  "555_astable": {
    nodes: [
      { id: "n1", type: "POWER_SUPPLY", x: 1, y: 0, state: { value: 5 } },
      { id: "n_555", type: "555_TIMER", x: 10, y: 6, state: {} },
      { id: "n_r1", type: "RESISTOR", x: 8, y: 4, state: { value: 1000, bands: ["#8b4513", "#000000", "#ef4444"] } },
      { id: "n_r2", type: "RESISTOR", x: 11, y: 3, state: { value: 10000, bands: ["#8b4513", "#000000", "#f97316"] } },
      { id: "n_c", type: "CAPACITOR", x: 14, y: 11, state: { value: 0.0001 } },
      { id: "n_led", type: "LED", x: 16, y: 10, state: {} },
      { id: "n_r_led", type: "RESISTOR", x: 17, y: 12, state: { value: 220, bands: ["#ef4444", "#ef4444", "#8b4513"] } }
    ],
    wires: [
      { id: "w_pwr2", h1: "rail_t1_4", h2: "rail_b1_4", color: "#ef4444" },
      { id: "w_pwr3", h1: "rail_t2_4", h2: "rail_b2_4", color: "#3b82f6" },
      { id: "w_555_gnd", h1: "strip_b_0_10", h2: "rail_b2_10", color: "#3b82f6" },
      { id: "w_555_rst", h1: "strip_b_0_13", h2: "rail_b1_13", color: "#ef4444" },
      { id: "w_555_vcc", h1: "strip_t_2_10", h2: "rail_t1_10", color: "#ef4444" },
      { id: "w_r1_vcc", h1: "strip_t_1_8", h2: "rail_t1_8", color: "#ef4444" },
      { id: "w_r2_thres", h1: "strip_t_0_14", h2: "strip_t_0_12", color: "#eab308" },
      { id: "w_thres_trig", h1: "strip_t_3_12", h2: "strip_b_0_11", color: "#eab308" },
      { id: "w_cap_trig", h1: "strip_b_2_14", h2: "strip_b_0_11", color: "#eab308" },
      { id: "w_c_gnd", h1: "strip_b_2_15", h2: "rail_b2_15", color: "#3b82f6" },
      { id: "w_555_out", h1: "strip_b_0_12", h2: "strip_b_2_16", color: "#a855f7" },
      { id: "w_rc_gnd", h1: "strip_b_3_20", h2: "rail_b2_20", color: "#3b82f6" }
    ]
  },
  "adder_7seg": {
    nodes: [
      { id: "n_pwr", type: "POWER_SUPPLY", x: 1, y: 0, state: { value: 5 } },
      { id: "n_sw", type: "DIP_SWITCH", x: 4, y: 6, state: { switches: [false, false, false, false] } },
      { id: "n_rA", type: "RESISTOR", x: 1, y: 11, state: { value: 10000, bands: ["#8b4513", "#000000", "#f97316"] } },
      { id: "n_rB", type: "RESISTOR", x: 5, y: 11, state: { value: 10000, bands: ["#8b4513", "#000000", "#f97316"] } },
      { id: "n_xor", type: "74HC86", x: 12, y: 6, state: {} },
      { id: "n_and", type: "74HC08", x: 21, y: 6, state: {} },
      { id: "n_47", type: "74HC47", x: 30, y: 6, state: {} },
      { id: "n_seg", type: "SEVEN_SEG", x: 42, y: 7, state: {} }
    ],
    wires: [
      // Power Rails
      { id: "w_pwr2", h1: "rail_t1_4", h2: "rail_b1_4", color: "#ef4444" },
      { id: "w_pwr3", h1: "rail_t2_4", h2: "rail_b2_4", color: "#3b82f6" },

      { id: "pullA", h1: "strip_b_4_1", h2: "rail_b2_1", color: "#3b82f6" },
      { id: "pullB", h1: "strip_b_4_8", h2: "rail_b2_8", color: "#3b82f6" },
      // Switches
      { id: "w_sw_vcc1", h1: "rail_t1_4", h2: "strip_t_2_4", color: "#ef4444" },
      { id: "w_sw_vcc2", h1: "rail_t1_5", h2: "strip_t_2_5", color: "#ef4444" },

      // IC Power
      { id: "w_xor_vcc", h1: "rail_t1_12", h2: "strip_t_2_12", color: "#ef4444" },
      { id: "w_xor_gnd", h1: "strip_b_1_18", h2: "rail_b2_18", color: "#3b82f6" },
      { id: "w_and_vcc", h1: "rail_t1_21", h2: "strip_t_2_21", color: "#ef4444" },
      { id: "w_and_gnd", h1: "strip_b_1_27", h2: "rail_b2_27", color: "#3b82f6" },
      { id: "w_47_vcc", h1: "rail_t1_30", h2: "strip_t_2_30", color: "#ef4444" },
      { id: "w_47_gnd", h1: "strip_b_1_37", h2: "rail_b2_37", color: "#3b82f6" },

      // Adder Logic (A=4, B=5)
      { id: "w_a_xor", h1: "strip_b_0_4", h2: "strip_b_2_12", color: "#eab308" },
      { id: "w_a_and", h1: "strip_b_2_12", h2: "strip_b_2_21", color: "#eab308" },
      { id: "w_b_xor", h1: "strip_b_0_5", h2: "strip_b_3_13", color: "#f97316" },
      { id: "w_b_and", h1: "strip_b_3_13", h2: "strip_b_3_22", color: "#f97316" },

      // 74HC47 Inputs
      { id: "w_47_a", h1: "strip_b_0_14", h2: "strip_b_4_36", color: "#10b981" }, // Sum -> A
      { id: "w_47_b", h1: "strip_b_0_23", h2: "strip_b_4_30", color: "#8b5cf6" }, // Carry -> B
      { id: "w_47_c", h1: "strip_b_0_31", h2: "rail_b2_31", color: "#3b82f6" }, // C -> GND
      { id: "w_47_d", h1: "strip_b_0_35", h2: "rail_b2_35", color: "#3b82f6" }, // D -> GND
      { id: "w_47_lt", h1: "rail_t1_32", h2: "strip_b_1_32", color: "#ef4444" }, // LT -> 5V
      { id: "w_47_bi", h1: "rail_t1_33", h2: "strip_b_1_33", color: "#ef4444" }, // BI -> 5V
      { id: "w_47_rbi", h1: "rail_t1_34", h2: "strip_b_1_34", color: "#ef4444" }, // RBI -> 5V

      // 7-Seg Power (Common Anode -> 5V)
      { id: "w_seg_com1", h1: "rail_t1_44", h2: "strip_t_4_44", color: "#ef4444" },
      { id: "w_seg_com2", h1: "rail_b1_44", h2: "strip_b_1_44", color: "#ef4444" },

      // 74HC47 Outputs to 7-Seg
      { id: "w_seg_e", h1: "strip_t_2_37", h2: "strip_b_2_42", color: "#94a3b8" },
      { id: "w_seg_d", h1: "strip_t_2_36", h2: "strip_b_3_43", color: "#94a3b8" },
      { id: "w_seg_c", h1: "strip_t_2_35", h2: "strip_b_2_45", color: "#94a3b8" },
      { id: "w_seg_b", h1: "strip_t_2_34", h2: "strip_t_3_46", color: "#94a3b8" },
      { id: "w_seg_a", h1: "strip_t_2_33", h2: "strip_t_3_45", color: "#94a3b8" },
      { id: "w_seg_g", h1: "strip_t_2_32", h2: "strip_t_3_42", color: "#94a3b8" },
      { id: "w_seg_f", h1: "strip_t_2_31", h2: "strip_t_3_43", color: "#94a3b8" }
    ]
  }
};

// ── Breadboard Layout ─────────────────────────────────────────────────────────
export function getHoles(cols) {
  const holes = [];
  for (let c=0; c<cols; c++) {
    holes.push({ id: `rail_t1_${c}`, x: c, y: 0, netId: "rail_top_1" });
    holes.push({ id: `rail_t2_${c}`, x: c, y: 1, netId: "rail_top_2" });
  }
  for (let r=0; r<5; r++) {
    for (let c=0; c<cols; c++) {
      holes.push({ id: `strip_t_${r}_${c}`, x: c, y: 3 + r, netId: `strip_t_${c}` });
    }
  }
  for (let r=0; r<5; r++) {
    for (let c=0; c<cols; c++) {
      holes.push({ id: `strip_b_${r}_${c}`, x: c, y: 9 + r, netId: `strip_b_${c}` });
    }
  }
  for (let c=0; c<cols; c++) {
    holes.push({ id: `rail_b1_${c}`, x: c, y: 15, netId: "rail_bot_1" });
    holes.push({ id: `rail_b2_${c}`, x: c, y: 16, netId: "rail_bot_2" });
  }
  return holes;
}

// ── Main Component ────────────────────────────────────────────────────────────
export function connectBoard(nodes,wires,holes) {
  const netlist = buildNetlist(nodes,wires,holes);
  for (const n of nodes) {
    n.pinNets = COMP_DEFS[n.type].pins.map(pin => {
      const hole = holes.find(h => h.x === n.x+pin.x && h.y === n.y+pin.y);
      return netlist.holeToNetIdx[hole?.id];
    });
  }
  return netlist;
}

export function snap(st,n,x,y) {
  const def = COMP_DEFS[n.type];
  const rows = [3,4,5,6,7,9,10,11,12,13];
  const valid = n.type === "POWER_SUPPLY" ? [0,15] :
    def.pins.some(p=>p.y===0) && def.pins.some(p=>p.y===3) ? [6,7] :
    rows.map(r=>r-def.pins[0].y).filter(r=>def.pins.every(p=>rows.includes(r+p.y)));
  const nextY = valid.reduce((a,b)=>Math.abs(y-a)<=Math.abs(y-b) ? a : b);
  const nextX = Math.max(0,Math.min(st.boardSize-def.w,x));
  if (st.nodes.some(other => other !== n &&
    other.x < nextX+def.w && other.x+COMP_DEFS[other.type].w > nextX &&
    other.y < nextY+def.h && other.y+COMP_DEFS[other.type].h > nextY)) return false;
  n.x = nextX;
  n.y = nextY;
  st.netlist = null;
  return true;
}
