// Draws the 2D scene on a canvas.
import { chartColor, SCENE_COLORS } from "../../utils/themeTokens.js";

// ================================================================
//  DRAW ENGINE
// ================================================================
const JOINT_HUES = ["orange","purple","red","green"];

export const jointColor = i => chartColor(JOINT_HUES[i % JOINT_HUES.length]);

export const drawBackground = (ctx, W, H) => {
  const g = ctx.createRadialGradient(W*0.45, H*0.4, 0, W*0.45, H*0.4, Math.max(W,H)*0.7);
  g.addColorStop(0, "#0e1c30");
  g.addColorStop(1, "#050a12");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(30,60,100,0.22)";
  ctx.lineWidth = 0.5;
  for (let x=0; x<W; x+=30) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for (let y=0; y<H; y+=30) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
};

export const drawAxes = (ctx, W, H, ox, oy) => {
  ctx.strokeStyle = "rgba(60,120,200,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0,oy); ctx.lineTo(W,oy); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ox,0); ctx.lineTo(ox,H); ctx.stroke();
  ctx.fillStyle = "rgba(80,140,220,0.5)";
  ctx.font = "11px monospace";
  ctx.fillText("X", W-16, oy-6);
  ctx.fillText("Y", ox+5, 14);
  ctx.fillStyle = "rgba(60,100,160,0.4)";
  ctx.font = "9px monospace";
  ctx.textAlign = "center";
  for (let i=-5;i<=5;i++) {
    if(i===0) continue;
    ctx.fillText(i*50, ox+i*50*0.78, oy+12);
    ctx.textAlign = "right";
    ctx.fillText(i*50, ox-4, oy-i*50*0.78+3);
    ctx.textAlign = "center";
  }
  ctx.textAlign = "left";
};

export const drawBase = (ctx, ox, oy) => {
  ctx.fillStyle = "#0d1828"; ctx.strokeStyle = "#1e3555"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.rect(ox-52, oy+20, 104, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#121f35"; ctx.strokeStyle = "#2a4060"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(ox-26, oy, 52, 22, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#080e18"; ctx.strokeStyle = "#3a5a80"; ctx.lineWidth = 1;
  [-18,18].forEach(bx=>{
    ctx.beginPath(); ctx.arc(ox+bx, oy+14, 4, 0, Math.PI*2); ctx.fill(); ctx.stroke();
  });
};

export const drawSceneObjects = (ctx, W, H, ox, oy, sc, scene, mission, won) => {
  const tx = ox+mission.targetX*sc, ty = oy-mission.targetY*sc;
  const col = won?"#10b981":SCENE_COLORS[mission.hue];

  if (scene==="parts") {
    ctx.save(); ctx.translate(tx+2, ty+4);
    ctx.fillStyle=col+"18"; ctx.strokeStyle=col+"66"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.rect(-28,8,56,34); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-32,3,64,8); ctx.fill(); ctx.stroke();
    ctx.fillStyle=col+"aa"; ctx.strokeStyle=col+"dd"; ctx.lineWidth=1;
    [[-13,20],[6,16],[-2,30],[15,26]].forEach(([px,py])=>{
      ctx.beginPath(); ctx.arc(px,py,6,0,Math.PI*2); ctx.fill(); ctx.stroke();
    });
    ctx.fillStyle=col+"77"; ctx.font="9px monospace";
    ctx.textAlign="center"; ctx.fillText("PARTS BIN",0,50); ctx.textAlign="left";
    ctx.restore();
  }

  if (scene==="bolt") {
    ctx.save(); ctx.translate(tx,ty);
    ctx.fillStyle="#101c2e"; ctx.strokeStyle="#2a4060"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.rect(-40,14,80,16); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="#1a2e48"; ctx.lineWidth=1;
    for(let i=-34;i<40;i+=11){ ctx.beginPath(); ctx.moveTo(i,14); ctx.lineTo(i-8,30); ctx.stroke(); }
    ctx.shadowColor=col; ctx.shadowBlur=8;
    ctx.strokeStyle=col+"dd"; ctx.lineWidth=9; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(0,14); ctx.lineTo(0,-8); ctx.stroke();
    ctx.shadowBlur=0; ctx.strokeStyle=col+"44"; ctx.lineWidth=1; ctx.lineCap="butt";
    for(let i=0;i<5;i++){ ctx.beginPath(); ctx.moveTo(-6,i*5); ctx.lineTo(6,i*5); ctx.stroke(); }
    ctx.shadowColor=col; ctx.shadowBlur=10;
    const r=14; ctx.fillStyle="#0e1828"; ctx.strokeStyle=col+"ee"; ctx.lineWidth=2;
    ctx.beginPath();
    for(let i=0;i<6;i++){const a=(i*Math.PI)/3+Math.PI/6; i===0?ctx.moveTo(r*Math.cos(a),r*Math.sin(a)-12):ctx.lineTo(r*Math.cos(a),r*Math.sin(a)-12);}
    ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.shadowBlur=0;
    ctx.strokeStyle=col+"99"; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(-6,-12); ctx.lineTo(6,-12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(0,-17); ctx.stroke();
    ctx.fillStyle=col+"88"; ctx.font="9px monospace";
    ctx.textAlign="center"; ctx.fillText("BOLT  (needs −90°)",0,40); ctx.textAlign="left";
    ctx.restore();
  }

  if (scene==="bottle") {
    ctx.save(); ctx.translate(tx,ty);
    ctx.fillStyle=col+"10"; ctx.strokeStyle=col+"66"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.roundRect(-15,18,30,54,5); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-15,18); ctx.bezierCurveTo(-15,6,-8,2,-6,-2);
    ctx.lineTo(6,-2); ctx.bezierCurveTo(8,2,15,6,15,18);
    ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-6,-22,12,22); ctx.fill(); ctx.stroke();
    ctx.shadowColor=col; ctx.shadowBlur=won?14:6;
    ctx.fillStyle=won?"rgba(16,185,129,0.4)":col+"2e";
    ctx.strokeStyle=col+"cc"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-9,-32,18,13,4); ctx.fill(); ctx.stroke();
    ctx.shadowBlur=0;
    ctx.fillStyle=col+"cc"; ctx.font="bold 7px monospace";
    ctx.textAlign="center"; ctx.fillText("CAP",0,-22);
    ctx.fillStyle=col+"66"; ctx.font="9px monospace";
    ctx.fillText("BOTTLE",0,82); ctx.textAlign="left";
    ctx.restore();
  }

  if (scene==="assembly") {
    const cvx=ox+120*sc, cvy=oy+24;
    ctx.save(); ctx.translate(cvx,cvy);
    ctx.strokeStyle="#2a405566"; ctx.fillStyle="#111d2e44"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.rect(-55,-10,110,18); ctx.fill(); ctx.stroke();
    ctx.strokeStyle="#1a2c4433"; ctx.lineWidth=1;
    for(let i=-48;i<55;i+=14){ ctx.beginPath(); ctx.moveTo(i,-10); ctx.lineTo(i+9,8); ctx.stroke(); }
    ctx.fillStyle="#1e3050"; ctx.strokeStyle="#2e4870";
    [-46,46].forEach(rx=>{ ctx.beginPath(); ctx.arc(rx,0,10,0,Math.PI*2); ctx.fill(); ctx.stroke(); });
    ctx.shadowColor=col; ctx.shadowBlur=8;
    ctx.strokeStyle=col+"88"; ctx.fillStyle=col+"22"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.arc(0,-14,11,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle=col+"77"; ctx.lineWidth=4; ctx.lineCap="round";
    for(let i=0;i<6;i++){const a=(i*Math.PI)/3; ctx.beginPath(); ctx.moveTo(11*Math.cos(a),-14+11*Math.sin(a)); ctx.lineTo(18*Math.cos(a),-14+18*Math.sin(a)); ctx.stroke();}
    ctx.shadowBlur=0; ctx.lineCap="butt";
    ctx.fillStyle="#2a4060"; ctx.font="8px monospace";
    ctx.textAlign="center"; ctx.fillText("CONVEYOR",0,22); ctx.textAlign="left";
    ctx.restore();
    ctx.save(); ctx.translate(tx,ty);
    const ang=mission.targetAngle?(mission.targetAngle*Math.PI)/180:0;
    ctx.rotate(-ang);
    ctx.shadowColor=col; ctx.shadowBlur=6;
    ctx.strokeStyle=col+"88"; ctx.fillStyle=col+"12"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.rect(-24,-15,48,30); ctx.fill(); ctx.stroke();
    ctx.strokeStyle=col+"44"; ctx.beginPath(); ctx.rect(-10,-17,20,6); ctx.fill(); ctx.stroke();
    ctx.shadowBlur=0; ctx.restore();
    ctx.fillStyle=col+"88"; ctx.font="9px monospace";
    ctx.textAlign="center"; ctx.fillText("HOUSING (45°)",tx,ty-26); ctx.textAlign="left";
  }

  // Obstacle circles — drawn on top of scene objects
  if (mission.obstacles) {
    mission.obstacles.forEach(obs => {
      const bx = ox+obs.cx*sc, by = oy-obs.cy*sc, br = obs.r*sc;
      // Hazard stripes fill
      ctx.save();
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI*2); ctx.clip();
      const stripeCount = 8;
      for (let k=0; k<stripeCount; k++) {
        const angle = (k/stripeCount)*Math.PI*2;
        ctx.fillStyle = k%2===0 ? "rgba(244,63,94,0.18)" : "rgba(0,0,0,0.10)";
        ctx.beginPath();
        ctx.moveTo(bx,by);
        ctx.arc(bx, by, br, angle, angle + Math.PI*2/stripeCount);
        ctx.fill();
      }
      ctx.restore();
      // Outer ring
      ctx.shadowColor="#f43f5e"; ctx.shadowBlur=10;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI*2);
      ctx.strokeStyle="#f43f5eaa"; ctx.lineWidth=2;
      ctx.setLineDash([4,3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.shadowBlur=0;
      // Label
      ctx.fillStyle="#f43f5ecc"; ctx.font="bold 9px monospace";
      ctx.textAlign="center";
      ctx.fillText(obs.label||"OBS", bx, by+3);
      ctx.textAlign="left";
    });
  }
};

export const drawTarget = (ctx, ox, oy, sc, mission, won) => {
  const tx=ox+mission.targetX*sc, ty=oy-mission.targetY*sc, tol=mission.tolerance*sc;
  const col=won?"#10b981":SCENE_COLORS[mission.hue];
  if (won) { ctx.shadowColor="#10b981"; ctx.shadowBlur=20; }
  ctx.beginPath(); ctx.arc(tx,ty,tol,0,Math.PI*2);
  ctx.fillStyle=won?"rgba(16,185,129,0.12)":SCENE_COLORS[mission.hue]+"12"; ctx.fill();
  ctx.strokeStyle=col; ctx.lineWidth=won?2:1.5;
  ctx.setLineDash([5,3]); ctx.stroke(); ctx.setLineDash([]);
  ctx.shadowBlur=0;
  if (mission.targetAngle!==null) {
    const ang=(mission.targetAngle*Math.PI)/180;
    ctx.strokeStyle=col; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(tx-Math.cos(ang)*7, ty+Math.sin(ang)*7);
    ctx.lineTo(tx+Math.cos(ang)*(tol+20), ty-Math.sin(ang)*(tol+20));
    ctx.stroke();
    ctx.fillStyle=col; ctx.font="10px monospace";
    ctx.fillText(`${mission.targetAngle}°`, tx+tol+5, ty-4);
  }
  ctx.fillStyle=col+"cc"; ctx.font="bold 10px monospace";
  ctx.fillText("TARGET", tx-tol*0.5, ty+tol+14);
};

export const drawArm = (ctx, joints, sc, ox, oy, won, highlightJoint) => {
  joints.forEach((j,i)=>{
    if (i===joints.length-1) return;
    const next=joints[i+1];
    const x1=ox+j.x*sc, y1=oy-j.y*sc, x2=ox+next.x*sc, y2=oy-next.y*sc;
    const col=SCENE_COLORS[JOINT_HUES[i%JOINT_HUES.length]];
    const dimmed = highlightJoint!==null && i>=highlightJoint;
    const alpha = dimmed ? 0.25 : 1;

    ctx.globalAlpha=0.4*alpha;
    ctx.strokeStyle="rgba(0,0,0,0.8)"; ctx.lineWidth=18; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(x1+3,y1+4); ctx.lineTo(x2+3,y2+4); ctx.stroke();
    ctx.globalAlpha=alpha;

    ctx.strokeStyle=col; ctx.lineWidth=13;
    ctx.shadowColor=col; ctx.shadowBlur=dimmed?0:6;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
    ctx.shadowBlur=0;

    ctx.strokeStyle="rgba(255,255,255,0.14)"; ctx.lineWidth=4;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();

    ctx.fillStyle=`rgba(255,255,255,${0.55*alpha})`; ctx.font="10px monospace";
    ctx.fillText(`L${i+1}`, (x1+x2)/2+6, (y1+y2)/2-6);

    ctx.shadowColor=col; ctx.shadowBlur=dimmed?0:14;
    ctx.beginPath(); ctx.arc(x1,y1,10,0,Math.PI*2);
    ctx.fillStyle="#07101e"; ctx.fill();
    ctx.strokeStyle=col; ctx.lineWidth=2; ctx.stroke();
    ctx.shadowBlur=0;
    ctx.fillStyle=col; ctx.font="bold 9px monospace";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(`J${i+1}`,x1,y1);
    ctx.textAlign="left"; ctx.textBaseline="alphabetic";

    const M=j.M, alen=22;
    ctx.globalAlpha=0.6*alpha;
    ctx.shadowColor="#22c55e"; ctx.shadowBlur=4;
    ctx.strokeStyle="#22c55e"; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1+M[0][0]*alen,y1-M[1][0]*alen); ctx.stroke();
    ctx.shadowColor="#ef4444";
    ctx.strokeStyle="#ef4444";
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1+M[0][1]*alen,y1-M[1][1]*alen); ctx.stroke();
    ctx.shadowBlur=0; ctx.globalAlpha=1;
  });

  const tip=joints[joints.length-1];
  const ex=ox+tip.x*sc, ey=oy-tip.y*sc;
  const tipCol=won?"#10b981":"#e2f0ff";
  ctx.shadowColor=tipCol; ctx.shadowBlur=won?20:10;
  ctx.beginPath(); ctx.arc(ex,ey,12,0,Math.PI*2);
  ctx.fillStyle="#07101e"; ctx.fill();
  ctx.strokeStyle=tipCol; ctx.lineWidth=2.5; ctx.stroke();
  ctx.shadowBlur=0;
  const M=tip.M;
  [1,-1].forEach(s=>{
    const px=ex+M[0][1]*s*9, py=ey-M[1][1]*s*9;
    ctx.strokeStyle=won?"#10b981cc":"#8ca0c0";
    ctx.lineWidth=3.5; ctx.lineCap="round";
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+M[0][0]*18,py-M[1][0]*18); ctx.stroke();
    ctx.lineCap="butt";
  });
};

export const drawHUD = (ctx, W, H, tip, tipAngle, mission, won) => {
  ctx.fillStyle="rgba(5,12,24,0.88)";
  ctx.beginPath(); ctx.roundRect(10,10,172,78,7); ctx.fill();
  ctx.strokeStyle="#1a3050"; ctx.lineWidth=1; ctx.stroke();
  ctx.fillStyle="#4a7098"; ctx.font="9px monospace"; ctx.letterSpacing="1px";
  ctx.fillText("END EFFECTOR", 18,26);
  ctx.fillStyle="#c8dff5"; ctx.font="bold 11px monospace";
  ctx.fillText(`x = ${tip.x.toFixed(1)} mm`, 18,42);
  ctx.fillText(`y = ${tip.y.toFixed(1)} mm`, 18,57);
  ctx.fillText(`ψ = ${tipAngle.toFixed(1)}°`, 18,72);

  const dx=tip.x-mission.targetX, dy=tip.y-mission.targetY;
  const dist=Math.sqrt(dx*dx+dy*dy);
  const dcol=dist<mission.tolerance?"#10b981":dist<70?"#f59e0b":"#f43f5e";
  ctx.fillStyle="rgba(5,12,24,0.88)";
  ctx.beginPath(); ctx.roundRect(W-106,10,96,38,7); ctx.fill();
  ctx.strokeStyle="#1a3050"; ctx.lineWidth=1; ctx.stroke();
  ctx.fillStyle="#4a7098"; ctx.font="9px monospace"; ctx.fillText("DIST",W-98,26);
  ctx.fillStyle=dcol; ctx.font="bold 13px monospace"; ctx.fillText(`${dist.toFixed(1)}mm`,W-98,41);

  ctx.fillStyle="#22c55e88"; ctx.font="10px monospace"; ctx.fillText("— local X",W-90,H-24);
  ctx.fillStyle="#ef444488"; ctx.fillText("— local Y",W-90,H-10);

  if (won) {
    ctx.fillStyle="rgba(16,185,129,0.07)"; ctx.fillRect(0,0,W,H);
    ctx.shadowColor="#10b981"; ctx.shadowBlur=20;
    ctx.fillStyle="#10b981"; ctx.font="bold 15px monospace";
    ctx.textAlign="center"; ctx.fillText("✓  TARGET REACHED",W/2,H/2);
    ctx.shadowBlur=0; ctx.textAlign="left";
  }
};
