export default {
  id: 'cnc-lookahead-smoothing',
  slug: 'lookahead-and-smoothing',
  chapter: 'cnc-1',
  order: 27,
  title: 'Lookahead and Path Smoothing',
  subtitle: 'G61, G64, Following Error, and the Block Processing Bottleneck',
  tags: [
    'G61', 'G64', 'G09', 'G61.1', 'lookahead', 'smoothing', 'corner blending',
    'exact stop', 'following error', 'servo lag', 'block cycle time',
    'S-curve', 'HSM', 'high-speed machining', 'AICC', 'NURBS',
  ],

  semantics: {
    core: [
      {
        symbol: 'G61',
        meaning: 'Exact Stop mode (modal). At the end of every block the machine slows down and waits until each axis is inside a small in-position window. Only then does the next block start. No path blending. Guarantees the tool reaches the exact programmed coordinate. Slow on multi-segment paths.',
      },
      {
        symbol: 'G61.1',
        meaning: 'Not the same on every controller, so look it up. On Mazak and Mitsubishi controls it switches on a high-accuracy mode, which keeps the corners sharp without a full stop. On LinuxCNC it is the exact stop mode. The standard Fanuc list has G61 and no G61.1.',
      },
      {
        symbol: 'G09',
        meaning: 'Exact Stop Check (non-modal, one-shot). Does what G61 does, for the block it is written in and no other. The next block returns to the previous modal mode (G61 or G64). Write G09 on the same line as a critical move: `G09 G01 X50.`',
      },
      {
        symbol: 'G64',
        meaning: 'Continuous Path mode (modal). The controller blends adjacent blocks, maintaining feedrate through corners wherever acceleration limits allow. May deviate slightly from the exact programmed path at transitions. Default on most controls. Required for HSM.',
      },
      {
        symbol: 'G64 P_',
        meaning: 'Continuous Path with tolerance band (Fanuc 0i, 30i). The P value (mm) sets the maximum permissible path deviation during blending. Larger P = smoother motion = more deviation from programmed path. `G64 P0.005` is common for precision finish work.',
      },
      {
        symbol: 'Lookahead buffer',
        meaning: 'The number of upcoming program blocks the controller pre-reads before executing the current block. Allows the controller to pre-compute deceleration ramps before reaching corners. Older Fanuc controls: 4–16 blocks. Modern 30i/31i: 200–2000+ blocks.',
      },
      {
        symbol: 'Following error (servo lag)',
        meaning: 'The instantaneous distance between the commanded position (where the controller says the axis should be) and the actual encoder position (where it really is). At any non-zero feedrate, following error is always nonzero. It is proportional to velocity: E = v / Kv.',
      },
      {
        symbol: 'Kv (position loop gain)',
        meaning: 'The servo amplifier\'s position loop gain coefficient. Unit: 1/s. It says how fast the axis moves, in mm/s, for each mm it is behind. Higher Kv = less following error at the same feedrate, but more risk of instability. Typical values: 30–100 1/s.',
      },
      {
        symbol: 'Block cycle time (BCT)',
        meaning: 'The time the controller needs to process one G-code block: parse it, run interpolation, update the servo trajectory. On Fanuc Series 0: ~16 ms. Series 16/18: ~4 ms. 30i/31i: ~0.5–1 ms. If the tool reaches the end of a block before the next block is processed, the machine jerks or stalls — the "block processing bottleneck".',
      },
      {
        symbol: 'S-curve acceleration',
        meaning: 'An acceleration profile where the jerk (rate of change of acceleration) is limited, creating a smooth S-shape instead of an abrupt trapezoidal ramp. Reduces mechanical shock on axes and reduces surface finish marks caused by vibration. Standard on high-end controls (Fanuc 30i, Siemens 840D).',
      },
      {
        symbol: 'NURBS interpolation (G5.1, G6.1)',
        meaning: 'Non-Uniform Rational B-Spline interpolation. The CNC controller interpolates directly along a smooth spline curve defined by control points and knot vectors, rather than from thousands of tiny G01 segments. Produces the smoothest possible path with the fewest program blocks.',
      },
    ],
    rulesOfThumb: [
      'G64 is correct for almost all contouring, profiling, and pocketing. G61 is for probing, boring, and any operation where the tool must physically reach a coordinate before proceeding.',
      'G09 (non-modal exact stop check) is the precision tool. Use it on individual critical corners within a G64 program without slowing the whole path.',
      'The block processing bottleneck is the hidden enemy of high-speed machining. If your CAM segments are 0.05mm and the controller takes 4ms per block, you cannot run faster than F0.05/0.004 = 750 mm/min — regardless of what F value you program.',
      'Following error is always proportional to feedrate. Doubling the feed doubles the servo lag. On a sharp corner at high feed, the lag means the tool starts turning before it fully reaches the corner — creating corner rounding.',
    ]
  },

  hook: {
    question: 'You program F3000 and the machine moves at F800. You check the feedrate display on the controller — it reads 3000. Where did the speed go?',
    realWorldContext:
      'This is one of the most confusing experiences in CNC. The program says F3000, the controller display says F3000, but the machine sounds like it\'s constantly braking. ' +
      'The cause is almost always one of two things: the G-code mode is G61 (exact stop, so the machine brakes to zero at every segment endpoint), ' +
      'or the block cycle time bottleneck is limiting the achievable speed — the controller cannot process the short CAM segments fast enough to sustain the commanded feedrate. ' +
      'Understanding what happens inside the controller between "read the block" and "move the axis" is the foundation of high-speed machining. ' +
      'Peter Smid calls this the most underappreciated topic in CNC programming. It separates programmers who know G-codes from programmers who understand the machine.',
    previewVisualizationId: 'ScienceNotebook',
  },

  intuition: {
    visualizations: [
      {
        id: 'ScienceNotebook',
        props: {
          lesson: {
            title: 'G61 vs G64 — Velocity Profile & Path Comparison',
            cells: [
              {
                type: 'js',
                title: 'G61 vs G64 — Velocity Profile Along a Multi-Corner Path',
                html: `<canvas id="c" width="680" height="320" style="display:block;max-width:100%;border-radius:8px;background:#0f172a"></canvas>
<div style="display:flex;gap:10px;justify-content:center;margin-top:10px;flex-wrap:wrap">
  <button id="btnG61" style="padding:7px 16px;border-radius:5px;border:none;background:#f87171;color:#0f172a;font:bold 12px monospace;cursor:pointer">G61 — Exact Stop</button>
  <button id="btnG64" style="padding:7px 16px;border-radius:5px;border:none;background:#38bdf8;color:#0f172a;font:bold 12px monospace;cursor:pointer">G64 — Continuous</button>
  <button id="btnG641" style="padding:7px 16px;border-radius:5px;border:none;background:#a78bfa;color:#0f172a;font:bold 12px monospace;cursor:pointer">G61.1 — High accuracy</button>
</div>`,
                css: `body{margin:0;background:#0f172a;padding:12px;font-family:monospace;display:flex;flex-direction:column;align-items:center}`,
                startCode: `
const c = document.getElementById('c');
const W = c.width, H = c.height;
const ctx = c.getContext('2d');

// 7 waypoints — mix of sharp and shallow corners
const wp = [
  {x:40,y:110},{x:130,y:110},{x:170,y:75},
  {x:230,y:130},{x:290,y:75},{x:370,y:110},{x:460,y:110}
];
const chartTop=180, chartH=100, chartL=40, chartR=W-20;

function sharpness(a,b,c){
  const d1x=b.x-a.x,d1y=b.y-a.y,d2x=c.x-b.x,d2y=c.y-b.y;
  const l1=Math.hypot(d1x,d1y),l2=Math.hypot(d2x,d2y);
  if(l1<1e-4||l2<1e-4)return 0;
  const dot=(d1x*d2x+d1y*d2y)/(l1*l2);
  return 1-Math.max(-1,Math.min(1,dot));
}

const sh=[0];
for(let i=1;i<wp.length-1;i++) sh.push(sharpness(wp[i-1],wp[i],wp[i+1]));
sh.push(0);

const segL=[];let totL=0;
for(let i=1;i<wp.length;i++){const l=Math.hypot(wp[i].x-wp[i-1].x,wp[i].y-wp[i-1].y);segL.push(l);totL+=l;}
const cum=[0];for(const l of segL)cum.push(cum[cum.length-1]+l);
const nx=d=>(d/totL)*(chartR-chartL)+chartL;

let mode='G64', animId, frame=0;

const MODES={
  G61: {color:'#f87171',label:'G61 EXACT STOP',sub:'Decelerates to 0 at every corner',vel:i=>0},
  'G61.1':{color:'#a78bfa',label:'G61.1 HIGH ACCURACY (Mazak, Mitsubishi)',sub:'Slows at corners to hold them, without a full stop',vel:i=>Math.max(0,0.08*(1-sh[i]))},
  G64: {color:'#38bdf8',label:'G64 CONTINUOUS',sub:'Blends through corners — feedrate stays high',vel:i=>Math.max(0.22,1-sh[i]*0.62)},
};

function velAt(i){
  if(i===0||i===wp.length-1)return 0;
  return MODES[mode].vel(i);
}

function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0f172a';ctx.fillRect(0,0,W,H);
  const t=(frame%240)/240;
  const m=MODES[mode];

  // --- PATH HALF ---
  // dim unexecuted path
  ctx.strokeStyle='#1e293b';ctx.lineWidth=1.5;ctx.beginPath();
  wp.forEach((p,i)=>i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y));ctx.stroke();

  // tool position
  const td=t*totL;
  let seg=0,da=0;
  for(let i=0;i<segL.length;i++){if(da+segL[i]>=td||i===segL.length-1){seg=i;break;}da+=segL[i];}
  const st=segL[seg]>0?(td-da)/segL[seg]:0;
  const tp={x:wp[seg].x+(wp[seg+1].x-wp[seg].x)*st,y:wp[seg].y+(wp[seg+1].y-wp[seg].y)*st};

  // executed path (bright)
  ctx.strokeStyle=m.color;ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<=seg+1&&i<wp.length;i++){
    const p=i<=seg?wp[i]:(i===seg+1?tp:null);if(!p)break;
    i===0?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y);
  }
  ctx.stroke();

  // corner markers
  wp.slice(1,-1).forEach((p,i)=>{
    ctx.fillStyle=sh[i+1]>0.5?'#fbbf24':'#334155';
    ctx.beginPath();ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();
  });

  // tool dot
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(tp.x,tp.y,6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=m.color;ctx.beginPath();ctx.arc(tp.x,tp.y,4,0,Math.PI*2);ctx.fill();

  // corner angle labels for sharp corners
  ctx.fillStyle='#fbbf24';ctx.font='8px monospace';ctx.textAlign='center';
  wp.slice(1,-1).forEach((p,i)=>{
    if(sh[i+1]>0.3){const deg=Math.round(Math.acos(1-sh[i+1])*180/Math.PI);ctx.fillText(deg+'°',p.x,p.y-10);}
  });

  // --- VELOCITY CHART ---
  ctx.fillStyle='#0a1628';ctx.fillRect(chartL,chartTop,chartR-chartL,chartH);
  // grid
  ctx.strokeStyle='#1e293b';ctx.lineWidth=0.5;
  [0.25,0.5,0.75].forEach(f=>{
    ctx.beginPath();ctx.moveTo(chartL,chartTop+chartH*(1-f));ctx.lineTo(chartR,chartTop+chartH*(1-f));ctx.stroke();
  });
  // labels
  ctx.fillStyle='#334155';ctx.font='8px monospace';ctx.textAlign='right';
  ctx.fillText('F',chartL-2,chartTop+4);
  ctx.fillText('0',chartL-2,chartTop+chartH);
  ctx.fillStyle='#475569';
  ctx.fillText('100%',chartL-2,chartTop+4);
  ctx.fillText('50%',chartL-2,chartTop+chartH/2+4);

  // velocity curve
  const vels=wp.map((_,i)=>velAt(i));
  ctx.strokeStyle=m.color;ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<wp.length;i++){
    const px=nx(cum[i]);const vy=chartTop+chartH-vels[i]*chartH;
    i===0?ctx.moveTo(px,vy):ctx.lineTo(px,vy);
  }
  ctx.stroke();
  // corner dots on chart
  for(let i=1;i<wp.length-1;i++){
    ctx.fillStyle=sh[i]>0.5?'#fbbf24':'#64748b';
    ctx.beginPath();ctx.arc(nx(cum[i]),chartTop+chartH-vels[i]*chartH,3,0,Math.PI*2);ctx.fill();
  }
  // tool position cursor on chart
  const cx2=nx(td);
  ctx.strokeStyle=m.color+'80';ctx.lineWidth=1;ctx.setLineDash([3,3]);
  ctx.beginPath();ctx.moveTo(cx2,chartTop);ctx.lineTo(cx2,chartTop+chartH);ctx.stroke();
  ctx.setLineDash([]);

  // avg feed area fill
  const avg=vels.reduce((a,b)=>a+b,0)/vels.length;
  ctx.fillStyle=m.color+'18';
  ctx.beginPath();
  for(let i=0;i<wp.length;i++){const px=nx(cum[i]);const vy=chartTop+chartH-vels[i]*chartH;i===0?ctx.moveTo(px,vy):ctx.lineTo(px,vy);}
  ctx.lineTo(chartR,chartTop+chartH);ctx.lineTo(chartL,chartTop+chartH);ctx.closePath();ctx.fill();

  // labels
  ctx.fillStyle=m.color;ctx.font='bold 13px monospace';ctx.textAlign='left';
  ctx.fillText(m.label,chartL,chartTop-8);
  ctx.fillStyle='#94a3b8';ctx.font='9px monospace';
  ctx.fillText(m.sub,chartL,chartTop-20);
  ctx.textAlign='right';
  ctx.fillText('Avg feed: '+Math.round(avg*100)+'% of F max',chartR,chartTop-8);

  frame++;
  animId=requestAnimationFrame(draw);
}

document.getElementById('btnG61').onclick=()=>{mode='G61';frame=0;};
document.getElementById('btnG64').onclick=()=>{mode='G64';frame=0;};
document.getElementById('btnG641').onclick=()=>{mode='G61.1';frame=0;};
draw();
                `,
              },
              {
                type: 'js',
                title: 'Block Cycle Time Bottleneck — Why Short Segments Kill Feedrate',
                html: `<canvas id="c2" width="680" height="300" style="display:block;max-width:100%;border-radius:8px;background:#0f172a"></canvas>
<div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap">
  <label style="color:#94a3b8;font:11px monospace;display:flex;align-items:center;gap:6px">
    Seg length (mm): <input id="segLen" type="range" min="0.05" max="2" step="0.05" value="0.2" style="width:100px">
    <span id="segLenVal" style="color:#38bdf8;min-width:36px">0.20</span>
  </label>
  <label style="color:#94a3b8;font:11px monospace;display:flex;align-items:center;gap:6px">
    Controller BCT (ms): <input id="bct" type="range" min="0.5" max="16" step="0.5" value="4" style="width:100px">
    <span id="bctVal" style="color:#fbbf24;min-width:36px">4.0</span>
  </label>
  <label style="color:#94a3b8;font:11px monospace;display:flex;align-items:center;gap:6px">
    Programmed F: <input id="feed" type="range" min="500" max="5000" step="100" value="2000" style="width:100px">
    <span id="feedVal" style="color:#4ade80;min-width:48px">2000</span>
  </label>
</div>`,
                css: `body{margin:0;background:#0f172a;padding:12px;font-family:monospace;display:flex;flex-direction:column;align-items:center}`,
                startCode: `
const c=document.getElementById('c2');
const W=c.width,H=c.height;
const ctx=c.getContext('2d');

const slSeg=document.getElementById('segLen');
const slBCT=document.getElementById('bct');
const slFeed=document.getElementById('feed');
const vSeg=document.getElementById('segLenVal');
const vBCT=document.getElementById('bctVal');
const vFeed=document.getElementById('feedVal');

[slSeg,slBCT,slFeed].forEach(s=>s.oninput=draw);

function draw(){
  const segMm=parseFloat(slSeg.value);
  const bctMs=parseFloat(slBCT.value);
  const progF=parseFloat(slFeed.value);
  vSeg.textContent=segMm.toFixed(2);
  vBCT.textContent=bctMs.toFixed(1);
  vFeed.textContent=progF.toFixed(0);

  // Max feedrate before BCT bottleneck
  // BCT limits: tool must not exceed one segment per BCT interval
  const fMaxBCT = (segMm / bctMs) * 60000; // mm/min
  const fActual = Math.min(progF, fMaxBCT);
  const limited = fActual < progF * 0.98;

  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0f172a';ctx.fillRect(0,0,W,H);

  const barW=W-80,barX=60,barY1=60,barY2=130,barH=36;

  // --- BAR 1: Programmed Feed ---
  ctx.fillStyle='#1e293b';ctx.fillRect(barX,barY1,barW,barH);
  ctx.fillStyle='#4ade80';
  ctx.fillRect(barX,barY1,barW,barH);
  ctx.fillStyle='#0f172a';ctx.font='bold 13px monospace';ctx.textAlign='center';
  ctx.fillText('Programmed: F'+progF,barX+barW/2,barY1+barH/2+5);
  ctx.fillStyle='#94a3b8';ctx.font='9px monospace';ctx.textAlign='left';
  ctx.fillText('Programmed feedrate',barX,barY1-8);

  // --- BAR 2: Actual Achievable Feed ---
  ctx.fillStyle='#1e293b';ctx.fillRect(barX,barY2,barW,barH);
  const ratio=Math.min(1,fActual/progF);
  ctx.fillStyle=limited?'#f87171':'#38bdf8';
  ctx.fillRect(barX,barY2,barW*ratio,barH);
  ctx.fillStyle='#f1f5f9';ctx.font='bold 13px monospace';ctx.textAlign='center';
  ctx.fillText('Actual: F'+Math.round(fActual)+(limited?' ← CAPPED':' ✓'),barX+barW/2,barY2+barH/2+5);
  ctx.fillStyle='#94a3b8';ctx.font='9px monospace';ctx.textAlign='left';
  ctx.fillText('Achievable with these settings',barX,barY2-8);

  // --- Calculation display ---
  const bY=200;
  ctx.fillStyle='#1e293b';ctx.fillRect(20,bY,W-40,85);
  ctx.strokeStyle='#334155';ctx.lineWidth=1;ctx.strokeRect(20,bY,W-40,85);

  ctx.fillStyle='#94a3b8';ctx.font='9px monospace';ctx.textAlign='left';
  const lh=16;
  ctx.fillText('Segment length:  '+segMm+' mm',30,bY+lh);
  ctx.fillText('Block cycle time: '+bctMs+' ms  ('+bctMs/1000+' s)',30,bY+lh*2);
  ctx.fillStyle='#fbbf24';
  ctx.fillText('F_max = ('+segMm+' mm / '+bctMs+' ms) × 60,000 = '+Math.round(fMaxBCT)+' mm/min',30,bY+lh*3);
  if(limited){
    ctx.fillStyle='#f87171';
    ctx.fillText('⚠  BOTTLENECK: programmed F'+progF+' > F_max '+Math.round(fMaxBCT)+' — machine runs at F'+Math.round(fActual),30,bY+lh*4);
    ctx.fillText('   Fix: increase segment length, upgrade controller, or reduce feed.',30,bY+lh*5);
  }else{
    ctx.fillStyle='#4ade80';
    ctx.fillText('✓  No bottleneck: controller processes blocks fast enough for this feed.',30,bY+lh*4);
  }

  // --- Controller comparison table ---
  const controllers=[
    {name:'Fanuc 0M / 3M',bct:16,color:'#f87171'},
    {name:'Fanuc 16i / 18i',bct:4,color:'#fbbf24'},
    {name:'Fanuc 30i / 31i',bct:1,color:'#38bdf8'},
    {name:'Siemens 840D SL',bct:0.5,color:'#4ade80'},
  ];
  const tY=H-10;
  ctx.fillStyle='#475569';ctx.font='8px monospace';ctx.textAlign='left';
  ctx.fillText('Controller BCT reference:',20,tY-controllers.length*13-5);
  controllers.forEach((ct,i)=>{
    const fLim=(segMm/ct.bct)*60000;
    ctx.fillStyle=ct.color;
    ctx.fillText(ct.name+': '+ct.bct+'ms BCT → F_max '+Math.round(fLim)+' mm/min @ '+segMm+'mm segments',20,tY-i*13);
  });
}
draw();
                `,
              },
              {
                type: 'js',
                title: 'Following Error — The Servo Lag That Rounds Every Corner',
                html: `<canvas id="c3" width="680" height="280" style="display:block;max-width:100%;border-radius:8px;background:#0f172a"></canvas>
<div style="display:flex;gap:8px;justify-content:center;margin-top:10px;flex-wrap:wrap">
  <label style="color:#94a3b8;font:11px monospace;display:flex;align-items:center;gap:6px">
    Feedrate F (mm/min): <input id="fv" type="range" min="100" max="5000" step="100" value="1000" style="width:110px">
    <span id="fvVal" style="color:#38bdf8;min-width:42px">1000</span>
  </label>
  <label style="color:#94a3b8;font:11px monospace;display:flex;align-items:center;gap:6px">
    Kv (1/s): <input id="kv" type="range" min="10" max="100" step="2" value="30" style="width:110px">
    <span id="kvVal" style="color:#fbbf24;min-width:24px">30</span>
  </label>
</div>`,
                css: `body{margin:0;background:#0f172a;padding:12px;font-family:monospace;display:flex;flex-direction:column;align-items:center}`,
                startCode: `
const c=document.getElementById('c3');
const W=c.width,H=c.height;
const ctx=c.getContext('2d');
const sfv=document.getElementById('fv'),skv=document.getElementById('kv');
const vfv=document.getElementById('fvVal'),vkv=document.getElementById('kvVal');
[sfv,skv].forEach(s=>s.oninput=draw);

function draw(){
  const F=parseFloat(sfv.value);   // mm/min
  const Kv=parseFloat(skv.value);  // 1/s: mm/s of speed for each mm of error
  vfv.textContent=F; vkv.textContent=Kv;

  // Following error = (F/60 mm/s) / Kv
  const E = F / (60 * Kv); // mm

  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#0f172a';ctx.fillRect(0,0,W,H);

  const cx=W*0.35, cy=H*0.42, scale=2.2;

  // Programmed path: an L-shaped corner
  const corner={x:cx,y:cy};
  const start={x:cx-80*scale,y:cy};
  const end={x:cx,y:cy-60*scale};

  ctx.strokeStyle='#334155';ctx.lineWidth=1;ctx.setLineDash([4,4]);
  ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(corner.x,corner.y);ctx.lineTo(end.x,end.y);ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle='#334155';ctx.font='9px monospace';ctx.textAlign='center';
  ctx.fillText('Programmed path',cx+60,cy-30);

  // Actual path (with following error rounding the corner)
  const eScale=Math.min(E*scale*10,60); // visual rounding radius
  const rounded=[
    {x:start.x,y:start.y},
    {x:corner.x-eScale*1.2,y:corner.y},
    {x:corner.x-eScale*0.3,y:corner.y-eScale*0.3},
    {x:corner.x,y:corner.y-eScale*1.2},
    {x:end.x,y:end.y},
  ];
  ctx.strokeStyle='#38bdf8';ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(rounded[0].x,rounded[0].y);
  ctx.lineTo(rounded[1].x,rounded[1].y);
  ctx.bezierCurveTo(corner.x,corner.y,corner.x,corner.y,rounded[3].x,rounded[3].y);
  ctx.lineTo(rounded[4].x,rounded[4].y);
  ctx.stroke();
  ctx.fillStyle='#38bdf8';ctx.font='9px monospace';ctx.textAlign='left';
  ctx.fillText('Actual path (servo lag)',cx+4,cy-eScale*1.2-8);

  // Corner error annotation
  ctx.strokeStyle='#fbbf24';ctx.lineWidth=1;ctx.setLineDash([2,2]);
  ctx.beginPath();ctx.moveTo(corner.x,corner.y);ctx.lineTo(corner.x-eScale*0.3,corner.y-eScale*0.3);ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle='#fbbf24';ctx.textAlign='right';
  ctx.fillText('Lag E = '+E.toFixed(3)+' mm (the corner is rounded by a part of it)',corner.x-2,corner.y+20);

  // Formulas and readout
  const fy=H*0.72,lh=18;
  ctx.fillStyle='#1e293b';ctx.fillRect(20,fy,W-40,H*0.28-10);
  ctx.strokeStyle='#334155';ctx.lineWidth=1;ctx.strokeRect(20,fy,W-40,H*0.28-10);
  ctx.fillStyle='#94a3b8';ctx.font='9px monospace';ctx.textAlign='left';
  ctx.fillText('Following Error formula:  E = F / (60 × Kv)',30,fy+lh);
  ctx.fillStyle='#fbbf24';
  ctx.fillText('E = '+F+' mm/min  /  (60 × '+Kv+') = '+E.toFixed(4)+' mm',30,fy+lh*2);
  ctx.fillStyle='#94a3b8';
  ctx.fillText('At this feed, the servo lags '+E.toFixed(3)+'mm behind the commanded position.',30,fy+lh*3);
  if(E>0.1){ctx.fillStyle='#f87171';ctx.fillText('⚠  Sharp corners will be rounded. Lower the feed there, or use G09 or feed-forward.',30,fy+lh*4);}
  else{ctx.fillStyle='#4ade80';ctx.fillText('✓  Small lag: the corner stays close to the programmed one.',30,fy+lh*4);}
}
draw();
                `,
              },
            ],
          },
        },
        title: 'G61/G64, Block Cycle Time, and Following Error',
        caption: 'Three interactive animations: (1) velocity profiles for G61, G64 and the high-accuracy G61.1 of some controls, on the same multi-corner path; (2) the block cycle time bottleneck — how short CAM segments and slow controllers cap achievable feedrate; (3) following error (servo lag) — how feedrate and Kv combine to round every corner.',
      },
      {
        id: 'CNCLab',
        props: {
          initialCode:
            '(G61 vs G64 — Mode Switch Demo)\n' +
            '(G61: exact stop at every corner)\n' +
            '(G64: continuous blend through corners)\n' +
            '(G09: one-shot exact stop on a single block)\n' +
            '\n' +
            'G21 G90 G17 G40 G49 G80\n' +
            'T1 M06\n' +
            'G43 H1\n' +
            'S1500 M03\n' +
            'G54\n' +
            '\n' +
            '(--- CONTOURING: G64 ---)\n' +
            'G64\n' +
            'G00 X0 Y0 Z5.\n' +
            'G01 Z-2. F120\n' +
            'G01 X60. F1500\n' +
            'G01 X60. Y40.\n' +
            'G01 X0 Y40.\n' +
            'G01 X0 Y0\n' +
            '\n' +
            '(One-shot exact stop on critical corner:)\n' +
            'G64\n' +
            'G01 X30. Y0\n' +
            'G09 G01 X30. Y20.   (G09 = exact stop THIS block only)\n' +
            'G01 X60. Y20.\n' +
            'G00 Z50.\n' +
            'M30',
        },
        title: 'G61 / G64 / G09 Lab',
        caption: 'Try switching between G61 and G64 at the top of the square contour. Also note G09 on one block — the exact stop check applies only to that move, then G64 resumes. The backplot path looks identical; the speed difference is invisible in a simulator but dramatic on a real machine.',
      },
    ],
    callouts: [
      {
        type: 'sequencing',
        title: 'Lesson 26 of 31 — Lookahead & Smoothing',
        body: 'You have programmed motion. This lesson explains what happens inside the controller between blocks: how fast it can process commands, how it blends corners, and why every corner rounds slightly at high feed. This is the physics behind surface finish.',
      },
      {
        type: 'definition',
        title: 'G64 — Continuous path mode (default)',
        body: 'The controller pre-reads upcoming blocks (lookahead buffer) and builds a continuous velocity profile. Shallow corners are barely slowed; sharp corners slow proportionally; reversals still stop. The tool never stops between moves unless a reversal forces it. Use G64 for all contouring and profiling.',
      },
      {
        type: 'definition',
        title: 'G61 — Exact stop mode',
        body: 'The machine decelerates to zero and waits within the in-position tolerance at every block endpoint before executing the next block. Slower but geometrically exact. Required for probing (probe must be stationary at trigger), boring retract (prevent bore wall scratch), and tapping.',
      },
      {
        type: 'definition',
        title: 'G09 — One-shot exact stop check (non-modal)',
        body: 'Applies exact stop to a single block only, then the program returns to whatever modal mode (G61 or G64) was active. Use G09 to guarantee a single critical position (pocket corner, datum probe point, thread start) without slowing the entire toolpath.',
      },
      {
        type: 'insight',
        title: 'Block cycle time caps feedrate on dense CAM toolpaths',
        body: 'F_max = (segment_length × 60,000) / BCT_ms. At 0.2mm CAM segments and 4ms block cycle time: F_max = 3000 mm/min regardless of what you program. If your machine runs slower than the programmed feed on dense toolpaths, this is the cause — not acceleration limits.',
      },
      {
        type: 'insight',
        title: 'Following error rounds every corner at high speed',
        body: 'Following error E = F / (60 × Kv). At F=3000 mm/min and Kv=30 1/s: E = 3000 / 1800 = 1.67 mm. The axis runs 1.67 mm behind the commanded position. On a straight line nobody sees it: the tool is late, but on the line. At a 90° corner, the tool begins turning before fully reaching the corner — creating a visible radius even in G64. Higher Kv reduces this but risks servo oscillation.',
      },
    ],
    prose: [
      '**The Controller\'s Job Between Blocks**: Think of the CNC controller as reading a book — it reads blocks one at a time. After reading a block, it must parse the G-codes, evaluate any macro expressions, compute the interpolation trajectory for every axis, and queue the motion for the servo drives. This takes time — the **block cycle time (BCT)**. On a Fanuc Series 0 from the 1990s, BCT was about 16 milliseconds. A modern Fanuc 30i can process a block in 0.5 milliseconds. That 32× difference is why older machines struggle with HSM toolpaths that newer ones handle easily.',

      '**The Block Processing Bottleneck (Peter Smid\'s "Hidden Wall")**: Here is the math most textbooks skip. At F2000 mm/min, the tool travels 33.3 mm/s. If each CAM segment is 0.2mm long, the tool covers one segment in 0.2/33.3 = 6ms. But if the controller needs 8ms to process each block, the tool reaches the end of the segment before the next motion command is ready. The machine stalls — or the controller hardware-limits the feedrate to what it can sustain. This is why the BCT bottleneck formula matters:\n```\nF_max = (segment_length × 60,000) / BCT_ms   [mm/min]\n```\nAt 0.2mm segments and 4ms BCT: F_max = (0.2 × 60,000) / 4 = 3000 mm/min. Program F5000 and the machine physically cannot comply — it runs at 3000 regardless of what the display shows.',

      '**G64 — Continuous Path Mode**: In G64, the lookahead buffer allows the controller to pre-read upcoming blocks and build a continuous velocity profile. Adjacent moves are "blended" — at a shallow corner, the machine barely slows. At a sharp corner, it slows proportionally. At a reversal (180°), it still must stop. The key insight is that G64 never violates servo acceleration limits; it uses the lookahead to *schedule* decelerations in advance rather than reacting to them.',

      '**G61 — Exact Stop Mode**: In G61, the machine decelerates to zero and waits within the "in-position" window (a tight position tolerance, typically 0.001–0.005mm) at the endpoint of every block. Only when the axis is confirmed to be within tolerance does the next block begin executing. This is the correct mode for: probing (probe must be stationary at trigger), boring retract (tool must be centered before retracting to avoid scratching the bore wall), tapping (spindle-to-feed synchronization must be verified at depth), and any fixture probing or measurement cycle.',

      '**G61.1 — Ask the Manual**: This code means different things on different controllers. On Mazak and Mitsubishi it is a high-accuracy mode: the control looks ahead, slows down at each corner as much as the corner needs, and uses feed-forward to remove the lag, so the corner stays sharp without a full stop. On LinuxCNC it is the exact stop mode. A standard Fanuc does not have it, and reaches the same goal with AI contour control (G05.1 Q1). That is why a program with G61.1 in it cannot simply be moved to another machine.',

      '**G09 — The Precision Scalpel**: G09 is non-modal (one-shot). It applies exact stop check behavior to a single block, then the program reverts to whatever modal mode (G61 or G64) was active before. Write `G09 G01 X50. Y30.` to hit that specific point exactly within a otherwise-continuous G64 program. This is the cleanest way to guarantee a critical position — a pocket corner, a datum probe point, a thread start — without slowing the entire toolpath.',

      '**Following Error: Why Every Corner Rounds at High Speed**: The servo drive uses a **position loop** to compare commanded position to actual encoder position. The difference — called **following error** or **position error** — is the input to the position controller. At steady-state, following error is always nonzero at any nonzero feedrate:\n```\nE = F / (60 × Kv)\n```\nWhere F is feedrate in mm/min, the 60 turns it into mm/s, and Kv is the position loop gain in 1/s. At F = 3000 mm/min and Kv = 30, following error = 3000/1800 = 1.67 mm. The axis runs 1.67 mm behind the commanded position. On a straight line that does no harm: the tool is late, but on the line. At a 90° corner, this lag means the tool begins turning the corner before it has fully reached the corner point — creating a visible radius even in G64. Higher Kv = less error, but too high and the servo oscillates (instability). This is a machine parameter set by the builder\'s service engineer.',

      '**S-Curve Acceleration: Why Surface Finish Changes at High Feed**: Most shop-floor machines use trapezoidal velocity profiles: the feedrate ramps up linearly to the commanded value, holds, then ramps down linearly. The discontinuity in acceleration at the start and end of each ramp transmits an impulse to the machine structure. At high feedrates, this impulse excites resonant frequencies and causes micro-vibrations that show up as periodic surface marks. **S-curve acceleration** limits the rate of change of acceleration (jerk) so the velocity profile is smooth — no abrupt corners. This is standard on Fanuc 30i and Siemens 840D. On older machines with trapezoidal ramps, slightly reducing feed on finish passes (even if within BCT limits) often improves surface finish.',

      '**NURBS Interpolation (G5.1 / G6.1)**: The ultimate solution to the short-segment problem. Instead of approximating a curve with thousands of tiny G01 segments, the CAM system describes the surface mathematically as a NURBS (Non-Uniform Rational B-Spline). The CNC program contains only the control points, weights, and knot vectors — typically a few dozen numbers per curve. The controller\'s internal interpolator computes the actual motion directly on the smooth curve, producing zero segmentation error, dramatically fewer program blocks, and genuinely smooth velocity profiles at the highest feedrates. `G5.1 Q1` activates AI nano contour control with NURBS on Fanuc 30i. Available only on high-end controllers with the NURBS option.',

      '**HSM Recipe — What to Set for True High-Speed Machining**: Real HSM programs combine: G64 (continuous mode), a BCT-appropriate segment length from the CAM post, the correct G64 P_ tolerance for the pass type, AICC or nano smoothing if available, and the right feedrate for the actual Kv of the machine. Missing any one of these — especially running G61 on CAM-generated surface paths, or ignoring the BCT bottleneck — collapses actual cutting speed to a fraction of commanded feed.',
    ],
  },

  math: {
    prose: [
      '**Block cycle time bottleneck — maximum feedrate:**',
      '$F_{\\text{max}} = \\dfrac{L_{\\text{seg}} \\times 60{,}000}{\\text{BCT}_{\\text{ms}}}$ [mm/min]',
      'Where $L_{\\text{seg}}$ is the CAM segment length in mm and BCT is the controller block cycle time in milliseconds.',
      'Example: $L_{\\text{seg}} = 0.1$ mm, BCT = 4 ms (Fanuc 16i): $F_{\\text{max}} = 0.1 \\times 60{,}000 / 4 = 1500$ mm/min.',
      '',
      '**Following error (servo position error):**',
      '$E = \\dfrac{F}{60 \\times K_v}$ [mm]',
      'Where $F$ is feedrate in mm/min and $K_v$ is the position loop gain in 1/s. Dividing by 60 turns mm/min into mm/s.',
      'At F = 3000 mm/min, Kv = 30 1/s: $E = 3000 / 1800 = 1.67$ mm.',
      'Doubling feedrate doubles following error, and the rounding of a sharp corner with it.',
      '',
      '**Corner blend-through speed in G64** (a simple model: the real speed comes from the acceleration and the corner tolerance set in the control):',
      '$v_{\\text{corner}} = v_{\\text{max}} \\cdot \\cos\\!\\left(\\dfrac{\\Delta\\theta}{2}\\right)$',
      'At $\\Delta\\theta = 0°$ (collinear): $v_{\\text{corner}} = v_{\\text{max}}$ — no deceleration.',
      'At $\\Delta\\theta = 90°$: $v_{\\text{corner}} \\approx 0.707\\, v_{\\text{max}}$.',
      'At $\\Delta\\theta = 180°$ (reversal): $v_{\\text{corner}} = 0$ — must stop.',
      '',
      '**Deceleration distance before a corner:**',
      '$d_{\\text{dec}} = \\dfrac{v^2 - v_{\\text{corner}}^2}{2 \\, a_{\\text{max}}}$ [mm]',
      'This is the distance the controller needs to schedule the deceleration ramp. If the lookahead buffer does not extend far enough ahead to cover $d_{\\text{dec}}$, the machine cannot reach the corner at the correct speed and must brake abruptly.',
    ],
  },

  rigor: {
    prose: [
      '**What the in-position check costs**: The in-position window is a machine parameter (Fanuc parameter 1826), usually a few thousandths of a millimeter. At the end of a G61 or G09 block the control waits until the lag of every axis is smaller than that. The lag dies away at a speed set by Kv, so each check costs some tens of milliseconds. At one corner nobody notices. In a surface program with 100,000 blocks, 20 ms for each adds more than half an hour.',

      '**Fanuc lookahead depth by series**: Fanuc 0: ~4–8 blocks. Fanuc 16/18/21: ~16 blocks. Fanuc 30i/31i with AICC II: 200–2000 blocks depending on the option. Each generation roughly doubles the sustainable feedrate on a given CAM toolpath. This is why upgrading a controller (not just the machine) is a productivity investment.',

      '**Siemens 840D: SOFT, COMPCAD, and TOP_SURFACE**: Siemens uses G64 equivalent (DYNFINISH, DYNPOS, DYNNORM modes) plus geometric tolerance via G64 with SOFT. COMPCAD is the equivalent of Fanuc AICC — it smooths CAM-generated paths on the controller before execution. TOP_SURFACE applies spline fitting to short-segment paths in real time. These are invoked in the part program or via machine parameter — comparable in capability to Fanuc AICC II.',

      '**Surface finish consequences of mode choice**: G61 on a contoured surface leaves "dwell marks" — tiny flat spots at every programmed corner where the tool paused while stationary. These are visible (and measurable) on reflective surfaces like aluminum. G64 eliminates dwell marks but, if the P tolerance is too large, leaves path deviation visible as facets. The optimal setting is: G64 with a P value ≤ the maximum chordal error from the CAM tolerance — matching the controller tolerance to the CAM tolerance so the controller doesn\'t introduce additional deviation beyond what was already in the toolpath.',

      '**Feed forward: reducing following error without changing Kv**: Many controllers support a velocity feed-forward parameter. Instead of waiting for position error to accumulate and then correcting, the controller adds a fraction of the *commanded velocity* directly to the servo output — pre-compensating for the lag before it occurs. With 100% feed-forward, following error drops to near zero even at high feedrates. Feed-forward is a parameter (not a G-code) and must be tuned carefully — too much causes overshoot.',
    ],
  },

  examples: [
    {
      id: 'ex-la-bct',
      title: 'Finding the BCT Bottleneck on a Specific Machine',
      problem: 'A Fanuc 16i (BCT ≈ 4 ms) runs a 3D surface program with 0.05mm CAM segments at programmed F3000. What is the actual achievable feedrate?',
      steps: [
        { expression: 'F_max = (0.05 mm × 60,000) / 4 ms', annotation: 'Apply the BCT bottleneck formula.' },
        { expression: 'F_max = 3000 / 4 = 750 mm/min', annotation: 'The controller can only process one 0.05mm block every 4ms, capping speed at 750 mm/min.' },
        { expression: 'Programmed F3000 → actual F750', annotation: 'The machine runs at 25% of the programmed feedrate. The display may still show F3000.' },
        { expression: 'Fix option 1: increase CAM segment to 0.2mm → F_max = 3000 mm/min', annotation: 'Larger segments allow higher sustainable feedrate.' },
        { expression: 'Fix option 2: upgrade to Fanuc 30i (BCT ≈ 1ms) → F_max = 3000 mm/min at 0.05mm', annotation: 'Faster controller eliminates the bottleneck without changing the CAM output.' },
      ],
      conclusion: 'The BCT bottleneck is why identical programs run 4× faster on newer controllers. Always compute F_max before assuming the machine can run a given CAM feedrate.',
    },
    {
      id: 'ex-la-following-error',
      title: 'Following Error on a Precision Corner',
      problem: 'A die mold machine has Kv = 50 1/s and no feed-forward. A finish pass runs at F1500 mm/min. How far does the axis lag, and what can you do at the sharp corners?',
      steps: [
        { expression: 'E = F / (60 × Kv)', annotation: 'Following error formula.' },
        { expression: 'E = 1500 / (60 × 50) = 0.5 mm', annotation: 'Half a millimeter of lag. The corner is rounded by a part of that: still far too much for a mold.' },
        { expression: 'G09 in the corner block brings the error down to the in-position window (≈ 0.005 mm)', annotation: 'The machine waits there until the axis has caught up, and only then starts the next move.' },
        { expression: 'Penalty: ~10–20ms per corner × 500 corners = ~5–10 seconds extra cycle time', annotation: 'Acceptable cost for a precision die or form tool.' },
        { expression: 'Alternative: feed-forward compensation reduces E without speed penalty', annotation: 'Machine parameter change, requires servo tuning by a Fanuc field engineer.' },
      ],
      conclusion: 'At Kv = 50 and F1500 the axis runs 0.5 mm behind. In the program, G09 at the sharp corners fixes it. In the machine, feed-forward does, without the waiting.',
    },
    {
      id: 'ex-la-g09',
      title: 'Using G09 for One Critical Datum Point',
      problem: 'A pocket has 7 blend radius corners (G64 is fine) and 1 sharp datum corner that must be hit exactly for fixturing. Write the code.',
      steps: [
        { expression: 'G64  (continuous mode for the whole pocket)', annotation: 'G64 modal — speeds through the 6 blend corners.' },
        { expression: 'G01 X0 Y0 F800   (approach to datum corner)', annotation: 'Normal blended move.' },
        { expression: 'G09 G01 X50. Y0  (exact stop check on THIS block)', annotation: 'G09 applies only here. Machine waits within in-position tolerance before continuing.' },
        { expression: 'G01 X50. Y50.    (G64 resumes — G09 was one-shot)', annotation: 'Next block blends normally. G64 is still modal.' },
      ],
      conclusion: 'G09 is the precision scalpel: exact position on one critical point without penalizing the rest of the path. No mode-switch overhead.',
    },
  ],

  quiz: [
    {
      id: 'cnc-lookahead-smoothing-quiz-1',
      type: 'choice',
      text: 'What does G61 make the machine do at the end of each block?',
      options: [
        'Slow down and wait until the axes are in position',
        'Keep its speed',
        'Stop the spindle',
        'Skip the next block if it is short',
      ],
      answer: 'Slow down and wait until the axes are in position',
      hints: ['The name is "exact stop".'],
      explanation: 'That gives exact corners and costs time in every block. G64 lets it run through and rounds the corners a little.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-lookahead-smoothing-quiz-2',
      type: 'choice',
      text: 'Your program runs in G64, and one corner has to be sharp. What is the simplest way?',
      options: [
        'Write G09 in the block after it',
        'Use G61 for the whole program',
        'Raise the feed',
        'Write G09 in the block that ends at this corner',
      ],
      answer: 'Write G09 in the block that ends at this corner',
      hints: ['Which block ends at the corner?'],
      explanation: 'G09 is an exact stop for the block it is written in. The next block is back in G64, so you lose time at one corner only.',
      reviewSection: 'intuition',
    },
    {
      id: 'cnc-lookahead-smoothing-quiz-3',
      type: 'choice',
      text: 'A control needs 4 ms for each block. The blocks are 0.1 mm long. What is the highest feed it can hold?',
      options: [
        '400 mm/min',
        '2500 mm/min',
        '1500 mm/min',
        '15,000 mm/min',
      ],
      answer: '1500 mm/min',
      hints: ['How many blocks can it read in a minute?'],
      explanation: 'In 4 ms it can do 0.1 mm. In a minute there are 60,000 / 4 = 15,000 such steps, and 15,000 × 0.1 = 1500 mm. Program F5000 and it still runs at 1500 or stutters.',
      reviewSection: 'math',
    },
    {
      id: 'cnc-lookahead-smoothing-quiz-4',
      type: 'choice',
      text: 'The feed is doubled. What happens to the distance by which the axes run behind?',
      options: [
        'It stays the same',
        'It doubles too',
        'It is halved',
        'It becomes zero',
      ],
      answer: 'It doubles too',
      hints: ['E = v / Kv.'],
      explanation: 'The servo moves because there is a gap between where it is and where it should be. More speed needs a bigger gap: E = v / Kv. At a sharp corner that gap shows as rounding.',
      reviewSection: 'math',
    },
    {
      id: 'cnc-lookahead-smoothing-quiz-5',
      type: 'choice',
      text: 'A curved surface shows small marks at regular distances. The program runs in G61. What is the likely cause?',
      options: [
        'The tool stops at the end of each short block and rubs there',
        'The tool has too many flutes',
        'The program has too few blocks',
        'The coolant is too cold',
      ],
      answer: 'The tool stops at the end of each short block and rubs there',
      hints: ['What does the tool do at the end of each block in G61?'],
      explanation: 'In each stop the tool turns on the spot and leaves a mark. A curved surface made of short lines has thousands of them. G64 runs through.',
      reviewSection: 'rigor',
    },
  ],

  mentalModel: [
    'G64 = continuous/blend. G61 = exact stop in every block. G09 = exact stop in this block only.',
    'BCT bottleneck: F_max = (segment_length × 60,000) / BCT_ms. Short segments + slow controller = capped feedrate.',
    'Following error: E = F / (60 × Kv), with Kv in 1/s. More speed = more servo lag = more corner rounding.',
    'The sharper the corner, the slower the machine goes through it in G64. At 180° it must stop.',
    'Dwell marks = G61 on contoured surfaces. Fix: use G64 with appropriate P tolerance.',
    'G09 on one line = exact stop on that move only. G64 continues after. The precision scalpel.',
    'NURBS (G5.1): smooth curve interpolation — eliminates the short-segment problem at the source.',
    'HSM recipe: G64 + correct BCT-limited segment length + AICC/lookahead option + correct Kv.',
  ],
}
