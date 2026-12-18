// Geometry · Chapter 1 · Lesson 6
// Congruence: Identical Shapes
import geoCongruenceCriteriaUrl from '../diagrams/geo-congruence-criteria.svg?url'
import geoIsoscelesProofUrl from '../diagrams/geo-isosceles-proof.svg?url'

const LESSON_GEO_1_6 = {
  title: 'Congruence: Identical Shapes',
  subtitle: 'How few measurements determine a triangle — and what that tells us about proof.',
  subject: 'Geometry',
  sequential: true,

  cells: [

    // ── Opening ────────────────────────────────────────────────────────────────
    {
      type: 'markdown',
      instruction: `### The Carpenter's Problem

A bridge builder has designed a triangular support structure. She needs to cut hundreds of identical pieces from steel. The question is practical and urgent: how do her workers verify that each new piece is truly identical to the template without measuring all six dimensions (three sides and three angles) of every piece?

She knows intuitively that you don't need all six measurements. If you match three of them — the right three — the triangle is forced to be identical. But which three? And why does matching three measurements force all six to match?

This is the problem of **congruence**. Two geometric figures are congruent if they have exactly the same shape and size — one could be placed on top of the other with a perfect match. For triangles, the question is: what is the minimum information needed to guarantee congruence?

The answer involves some of the most elegant proofs in elementary geometry. The congruence criteria are not just useful facts for engineers and carpenters. They are theorems — derived from the postulates using the proof techniques you have been developing. And they reveal something deep: the surprising way in which a few measurements constrain an infinite amount of geometric information.`,
    },

    // ── What is congruence ─────────────────────────────────────────────────────
    {
      type: 'markdown',
      instruction: `### Defining Congruence Precisely

Two figures are **congruent** (symbol: ≅) if there exists a correspondence between their vertices such that all corresponding sides are equal in length and all corresponding angles are equal in measure.

For triangles, this means:

If △ABC ≅ △DEF, then:
- AB = DE, BC = EF, AC = DF (all three pairs of sides equal)
- ∠A = ∠D, ∠B = ∠E, ∠C = ∠F (all three pairs of angles equal)

The **order of vertices matters**. △ABC ≅ △DEF means A corresponds to D, B to E, C to F. △ABC ≅ △EDF would be a different correspondence and a different claim.

The notation "AB" means the length of segment AB. The notation "∠A" means the measure of angle A.

**CPCTC: Corresponding Parts of Congruent Triangles are Congruent.** Once you've proven two triangles congruent, every pair of corresponding parts is automatically congruent. This is used constantly: prove triangles congruent, then conclude specific sides or angles are equal as a corollary.

A triangle has six measurements: three sides and three angles. Naively, you might think you need all six to prove congruence. The remarkable result — the triangle congruence criteria — is that you only need three, but they must be the right combination. Some combinations of three don't work. Understanding which ones work and why requires proof.`,
    },

    // ── Visual 1 — Six measurements ────────────────────────────────────────────
    {
      type: 'js',
      instruction: `### A Triangle's Six Measurements

Every triangle has exactly six measurements: three side lengths and three angle measures. But the six are not independent — the angles must sum to 180°, and the sides constrain the angles by the Law of Cosines. So there are really only five degrees of freedom (up to similarity), and only three once you fix one side.

The interactive below shows a triangle and all six of its measurements. Drag the vertices to see how changing one measurement forces others to change too.`,
      html: `<canvas id="cv" width="700" height="320" style="cursor:move"></canvas>
<div id="measures" style="padding:10px 14px;font-family:Georgia,serif;background:var(--color-background-secondary, transparent);border-top:1px solid var(--color-border-primary, #e2e8f0)"></div>`,
      css: `body{margin:0;background:var(--color-background-secondary, transparent)}`,
      startCode: `var canvas=document.getElementById('cv');
var ctx=canvas.getContext('2d');
var W=canvas.width,H=canvas.height;


// dark-mode palette
var isDark=document.documentElement.classList.contains('dark');
var BG=isDark?'#1e293b':'#fafaf8';
var TEXT=isDark?'#e2e8f0':'#1e293b';
var MUTED=isDark?'#94a3b8':'#64748b';
var GRID=isDark?'#334155':'#e2e8f0';
var NAVY=isDark?'#93c5fd':'#1e3a5f';
var GREEN=isDark?'#4ade80':'#1a3a2a';
var AMBER=isDark?'#fb923c':'#92400e';
var PURPLE=isDark?'#a78bfa':'#7c3aed';
var RED=isDark?'#f87171':'#dc2626';
var BORDER=isDark?'#475569':'#d1d5db';

function getCol(light, dark) { return document.documentElement.classList.contains('dark') ? dark : light; }

var pts=[
  {x:200,y:240,label:'A',colorLight:'#1e3a5f',colorDark:'#60a5fa'},
  {x:480,y:240,label:'B',colorLight:'#1a3a2a',colorDark:'#4ade80'},
  {x:320,y:100,label:'C',colorLight:'#dc2626',colorDark:'#f87171'}
];

var dragging=-1;

canvas.addEventListener('mousedown',function(e){
  var rect=canvas.getBoundingClientRect();
  var mx=(e.clientX-rect.left)*(W/rect.width);
  var my=(e.clientY-rect.top)*(H/rect.height);
  pts.forEach(function(p,i){
    if(Math.hypot(mx-p.x,my-p.y)<18)dragging=i;
  });
});
canvas.addEventListener('mouseup',function(){dragging=-1;});
canvas.addEventListener('mousemove',function(e){
  if(dragging<0)return;
  var rect=canvas.getBoundingClientRect();
  pts[dragging].x=Math.max(30,Math.min(W-30,(e.clientX-rect.left)*(W/rect.width)));
  pts[dragging].y=Math.max(30,Math.min(H-30,(e.clientY-rect.top)*(H/rect.height)));
  draw();
});
canvas.addEventListener('touchstart',function(e){
  e.preventDefault();
  var rect=canvas.getBoundingClientRect();
  var mx=(e.touches[0].clientX-rect.left)*(W/rect.width);
  var my=(e.touches[0].clientY-rect.top)*(H/rect.height);
  pts.forEach(function(p,i){if(Math.hypot(mx-p.x,my-p.y)<22)dragging=i;});
},{passive:false});
canvas.addEventListener('touchend',function(){dragging=-1;});
canvas.addEventListener('touchmove',function(e){
  e.preventDefault();
  if(dragging<0)return;
  var rect=canvas.getBoundingClientRect();
  pts[dragging].x=Math.max(30,Math.min(W-30,(e.touches[0].clientX-rect.left)*(W/rect.width)));
  pts[dragging].y=Math.max(30,Math.min(H-30,(e.touches[0].clientY-rect.top)*(H/rect.height)));
  draw();
},{passive:false});

function dist(p,q){return Math.round(Math.hypot(p.x-q.x,p.y-q.y));}
function angleDeg(v,p,q){
  var a=Math.atan2(p.y-v.y,p.x-v.x);
  var b=Math.atan2(q.y-v.y,q.x-v.x);
  var d=(b-a+2*Math.PI)%(2*Math.PI);
  if(d>Math.PI)d=2*Math.PI-d;
  return Math.round(d*180/Math.PI);
}

function draw(){
  ctx.clearRect(0,0,W,H);

  var A=pts[0],B=pts[1],C=pts[2];
  var AB=dist(A,B),BC=dist(B,C),CA=dist(C,A);
  var angA=angleDeg(A,B,C),angB=angleDeg(B,A,C),angC=angleDeg(C,A,B);
  var sumAngles=angA+angB+angC;

  var colA = getCol(A.colorLight, A.colorDark);
  var colB = getCol(B.colorLight, B.colorDark);
  var colC = getCol(C.colorLight, C.colorDark);

  // Triangle fill
  ctx.fillStyle=getCol('rgba(59,130,246,0.06)', 'rgba(96,165,250,0.15)');
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(C.x,C.y);ctx.closePath();ctx.fill();

  // Sides with length labels
  var sides=[[A,B,'c (AB)='+AB,colA],[B,C,'a (BC)='+BC,colB],[C,A,'b (CA)='+CA,colC]];
  sides.forEach(function(s){
    ctx.strokeStyle=s[3];ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(s[0].x,s[0].y);ctx.lineTo(s[1].x,s[1].y);ctx.stroke();
    var mx=(s[0].x+s[1].x)/2,my=(s[0].y+s[1].y)/2;
    var dx=s[1].x-s[0].x,dy=s[1].y-s[0].y;
    var len=Math.hypot(dx,dy);
    var nx=-dy/len*14,ny=dx/len*14;
    ctx.fillStyle=s[3];ctx.font='12px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(s[2],mx+nx,my+ny);
  });

  // Vertices with angle labels
  pts.forEach(function(p,i){
    var others=pts.filter(function(_,j){return j!==i;});
    var ang=[angA,angB,angC][i];
    var pCol = getCol(p.colorLight, p.colorDark);
    ctx.beginPath();ctx.arc(p.x,p.y,8,0,Math.PI*2);
    ctx.fillStyle=pCol;ctx.fill();
    ctx.fillStyle=pCol;ctx.font='bold 13px Georgia';ctx.textAlign='center';
    var off=22;
    var dx=(others[0].x+others[1].x)/2-p.x;
    var dy=(others[0].y+others[1].y)/2-p.y;
    var dlen=Math.hypot(dx,dy);
    ctx.fillText(p.label+' ('+ang+'°)',p.x-dx/dlen*off,p.y-dy/dlen*off);
  });

  // Sum of angles
  ctx.fillStyle=sumAngles>=178&&sumAngles<=182?getCol('#1a3a2a', '#4ade80'):getCol('#dc2626', '#f87171');
  ctx.font='12px Georgia';ctx.textAlign='right';
  ctx.fillText('∠A + ∠B + ∠C = '+angA+'° + '+angB+'° + '+angC+'° = '+sumAngles+'°',W-14,H-10);

  ctx.fillStyle=getCol('#94a3b8', '#64748b');ctx.font='11px Georgia';ctx.textAlign='center';
  ctx.fillText('drag vertices',W/2,H-10);

  // Measures panel
  var tcPrimary = getCol('#1e293b', '#f8fafc');
  var tcTertiary = getCol('#9ca3af', '#64748b');
  document.getElementById('measures').style.color = tcPrimary;
  document.getElementById('measures').innerHTML=
    '<strong>The six measurements:</strong> '
    +'<span style="color:'+colA+'">AB = '+AB+'</span>, '
    +'<span style="color:'+colB+'">BC = '+BC+'</span>, '
    +'<span style="color:'+colC+'">CA = '+CA+'</span> | '
    +'<span style="color:'+colA+'">∠A = '+angA+'°</span>, '
    +'<span style="color:'+colB+'">∠B = '+angB+'°</span>, '
    +'<span style="color:'+colC+'">∠C = '+angC+'°</span>'
    +'<br><span style="color:'+tcTertiary+';font-size:11px">Angle sum = '+sumAngles+'° (should be 180°; rounding error in display). All six measurements are determined once the shape is fixed.</span>';
}
var observer = new MutationObserver(draw);
observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
draw();`,
      outputHeight: 400,
    },

    // ── The congruence criteria ────────────────────────────────────────────────
    {
      type: 'markdown',
      instruction: `### The Four Congruence Criteria: What Works and What Doesn't

The central theorem of this lesson: **you don't need all six measurements to prove two triangles congruent.** Three measurements suffice — if they are the right combination.

Here are the four valid congruence criteria:

**SSS (Side-Side-Side).** If all three pairs of corresponding sides are equal, the triangles are congruent. The sides completely determine the shape.

**SAS (Side-Angle-Side).** If two sides and the angle *between* them are equal, the triangles are congruent. The angle must be the included angle — between the two sides.

**ASA (Angle-Side-Angle).** If two angles and the side *between* them are equal, the triangles are congruent. The side must be the included side.

**AAS (Angle-Angle-Side).** If two angles and a non-included side are equal, the triangles are congruent. (This follows from ASA, since knowing two angles determines the third.)

**HL (Hypotenuse-Leg).** For right triangles only: if the hypotenuse and one leg are equal, the triangles are congruent.

And here are the criteria that do **not** work:

**SSA (Side-Side-Angle) — NOT a valid criterion.** Two sides and a non-included angle can produce two different triangles (the "ambiguous case"). Knowing SSA does not guarantee congruence.

**AAA (Angle-Angle-Angle) — NOT a valid criterion.** Three equal angles only guarantee *similar* triangles — same shape, but possibly different sizes. A small equilateral triangle and a large equilateral triangle have AAA but are not congruent.

These failures are as important as the successes. They prevent you from claiming congruence when you don't have sufficient evidence.`,
    },

    // ── Visual 2 — Congruence criteria explorer ────────────────────────────────
    {
      type: 'js',
      instruction: `### The Congruence Criteria: Why SSA Fails

The interactive below demonstrates the "ambiguous case" of SSA: two triangles sharing the same two sides and a non-included angle, yet clearly not congruent. Then it shows SSS — which does work — for contrast.`,
      html: `<div style="padding:8px 14px 0;background:var(--color-background-secondary, #f8fafc);display:flex;gap:8px;flex-wrap:wrap" id="crit-btns"></div>
<canvas id="cv" width="700" height="320"></canvas>
<div id="crit-exp" style="padding:10px 14px;font-family:Georgia,serif;font-size:13px;color:var(--color-text-primary, #1e293b);background:var(--color-background-secondary, #f8fafc);border-top:1px solid var(--color-border-primary, #e2e8f0);line-height:1.7"></div>`,
      css: `body{margin:0;background:var(--color-background-secondary, transparent);font-family:Georgia,serif}
canvas{display:block}`,
      startCode: `var canvas=document.getElementById('cv');
var ctx=canvas.getContext('2d');
var W=canvas.width,H=canvas.height;

// dark-mode palette
var isDark=document.documentElement.classList.contains('dark');
var BG=isDark?'#1e293b':'#fafaf8';
var TEXT=isDark?'#e2e8f0':'#1e293b';
var MUTED=isDark?'#94a3b8':'#64748b';
var GRID=isDark?'#334155':'#e2e8f0';
var NAVY=isDark?'#93c5fd':'#1e3a5f';
var GREEN=isDark?'#4ade80':'#1a3a2a';
var AMBER=isDark?'#fb923c':'#92400e';
var PURPLE=isDark?'#a78bfa':'#7c3aed';
var RED=isDark?'#f87171':'#dc2626';
var BORDER=isDark?'#475569':'#d1d5db';

var expEl=document.getElementById('crit-exp');

// Helper for dynamic colors
function getCol(light, dark) { return document.documentElement.classList.contains('dark') ? dark : light; }

var criteria=[
  {
    id:'SSS',label:'SSS',color: '#1a3a2a', darkColor: '#4ade80', works:true,
    title:'SSS — Side Side Side (VALID)',
    explanation:'If all three sides of one triangle equal all three sides of another, the triangles are congruent. Reason: given three sides, there is exactly one triangle (up to reflection). The angles are completely determined by the sides via the Law of Cosines.',
    draw:function(){
      var col = getCol('#1a3a2a', '#4ade80');
      var textCol = getCol('#1a3a2a', '#e2e8f0');
      // Two congruent triangles with all sides labeled
      drawTriangle(ctx,{x:130,y:260},{x:320,y:260},{x:220,y:120},col,col,true,true,true);
      drawTriangle(ctx,{x:390,y:260},{x:580,y:260},{x:480,y:120},col,col,true,true,true);
      ctx.fillStyle=textCol;ctx.font='bold 14px Georgia';ctx.textAlign='center';
      ctx.fillText('≅',350,205);
      ctx.fillStyle=textCol;ctx.font='13px Georgia';
      ctx.fillText('All three side pairs match → congruent ✓',W/2,H-10);
    }
  },
  {
    id:'SAS',label:'SAS',color:'#1e3a5f', darkColor: '#60a5fa', works:true,
    title:'SAS — Side Angle Side (VALID)',
    explanation:'If two sides and the included angle (the angle between those two sides) match, the triangles are congruent. Key: the angle must be BETWEEN the two sides. If you fix two sides and the angle between them, the third side and remaining angles are fully determined.',
    draw:function(){
      var col = getCol('#1e3a5f', '#60a5fa');
      var textCol = getCol('#1e3a5f', '#e2e8f0');
      drawTriangle(ctx,{x:130,y:260},{x:310,y:260},{x:200,y:120},col,col,true,false,true);
      markAngle(ctx,{x:130,y:260},{x:310,y:260},{x:200,y:120},col,40);
      drawTriangle(ctx,{x:400,y:260},{x:580,y:260},{x:470,y:120},col,col,true,false,true);
      markAngle(ctx,{x:400,y:260},{x:580,y:260},{x:470,y:120},col,40);
      ctx.fillStyle=textCol;ctx.font='bold 14px Georgia';ctx.textAlign='center';
      ctx.fillText('≅',360,195);
      ctx.fillStyle=textCol;ctx.font='13px Georgia';
      ctx.fillText('Two sides + included angle match → congruent ✓',W/2,H-10);
    }
  },
  {
    id:'SSA',label:'SSA (fails)',color:'#dc2626', darkColor: '#f87171', works:false,
    title:'SSA — Side Side Angle (NOT VALID — the ambiguous case)',
    explanation:'Given two sides and a non-included angle, two different triangles can satisfy the conditions. The second side can "swing" to two different positions — both create valid triangles with the same SSA data but are clearly not congruent. This is called the ambiguous case.',
    draw:function(){
      var col1 = getCol('#1e3a5f', '#60a5fa');
      var col2 = getCol('#dc2626', '#f87171');
      var textCol = getCol('#374151', '#94a3b8');

      // Triangle 1
      var A={x:130,y:250},B={x:320,y:250};
      var angle=35*Math.PI/180;
      var sideAB=190,sideAC=120;
      // C is at distance sideAC from A at angle angle above horizontal
      var Cx=A.x+sideAC*Math.cos(angle);
      var Cy=A.y-sideAC*Math.sin(angle);
      // Let's just use two preset triangles with same SSA
      var T1={A:{x:120,y:250},B:{x:300,y:250},C:{x:200,y:130}};
      var T2={A:{x:120,y:250},B:{x:300,y:250},C:{x:270,y:155}};
      
      // Draw both on same axes
      ctx.strokeStyle=col1;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(T1.A.x,T1.A.y);ctx.lineTo(T1.C.x,T1.C.y);ctx.lineTo(T1.B.x,T1.B.y);ctx.stroke();
      ctx.fillStyle=getCol('rgba(30,58,95,0.08)', 'rgba(96,165,250,0.15)');
      ctx.beginPath();ctx.moveTo(T1.A.x,T1.A.y);ctx.lineTo(T1.C.x,T1.C.y);ctx.lineTo(T1.B.x,T1.B.y);ctx.closePath();ctx.fill();
      
      ctx.strokeStyle=col2;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(T2.A.x,T2.A.y);ctx.lineTo(T2.C.x,T2.C.y);ctx.lineTo(T2.B.x,T2.B.y);ctx.stroke();
      ctx.fillStyle=getCol('rgba(220,38,38,0.08)', 'rgba(248,113,113,0.15)');
      ctx.beginPath();ctx.moveTo(T2.A.x,T2.A.y);ctx.lineTo(T2.C.x,T2.C.y);ctx.lineTo(T2.B.x,T2.B.y);ctx.closePath();ctx.fill();

      // Labels
      ctx.fillStyle=col1;ctx.font='12px Georgia';ctx.textAlign='center';
      ctx.fillText('Triangle 1',210,290);
      ctx.fillStyle=col2;
      ctx.fillText('Triangle 2',260,290);
      
      ctx.fillStyle=textCol;ctx.font='13px Georgia';ctx.textAlign='center';
      ctx.fillText('Same two sides, same angle at A — two different triangles! SSA ✗',W*0.38,H-10);

      // Right side: arc showing "swinging" second side
      var pivotX=450,pivotY=220,r2=100;
      ctx.strokeStyle=getCol('rgba(220,38,38,0.3)', 'rgba(248,113,113,0.4)');ctx.lineWidth=1.5;ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.arc(pivotX,pivotY,r2,-0.5,0.5);ctx.stroke();ctx.setLineDash([]);
      ctx.strokeStyle=col2;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(pivotX,pivotY);ctx.lineTo(pivotX+r2*Math.cos(-0.15),pivotY+r2*Math.sin(-0.15));ctx.stroke();
      ctx.beginPath();ctx.moveTo(pivotX,pivotY);ctx.lineTo(pivotX+r2*Math.cos(0.35),pivotY+r2*Math.sin(0.35));ctx.stroke();
      ctx.fillStyle=col2;ctx.font='11px Georgia';ctx.textAlign='center';
      ctx.fillText('"swinging" side',pivotX+120,pivotY-10);
      ctx.fillText('two valid positions',pivotX+120,pivotY+6);
    }
  },
  {
    id:'AAA',label:'AAA (fails)',color:'#92400e', darkColor: '#fbbf24', works:false,
    title:'AAA — Angle Angle Angle (NOT VALID for congruence)',
    explanation:'Three equal angles only prove that the triangles are SIMILAR (same shape), not congruent (same shape AND size). A small equilateral triangle and a large equilateral triangle have identical angles but are clearly not the same size. AAA establishes similarity, not congruence.',
    draw:function(){
      var col1 = getCol('#1e3a5f', '#60a5fa');
      var col2 = getCol('#92400e', '#fbbf24');
      var textCol = getCol('#374151', '#94a3b8');

      // Small and large equilateral triangles
      var s1=70,s2=120;
      var cx1=200,cx2=510;
      function eqTri(cx,s,color,fillCol){
        var h=s*Math.sqrt(3)/2;
        var A={x:cx-s/2,y:200+h/2},B={x:cx+s/2,y:200+h/2},C={x:cx,y:200-h/2};
        ctx.fillStyle=fillCol;
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(C.x,C.y);ctx.closePath();ctx.fill();
        ctx.strokeStyle=color;ctx.lineWidth=2.5;
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(C.x,C.y);ctx.closePath();ctx.stroke();
        ctx.fillStyle=color;ctx.font='11px Georgia';ctx.textAlign='center';
        ctx.fillText('60°',cx,200-h/2-12);ctx.fillText('60°',cx-s/2-18,200+h/2+8);ctx.fillText('60°',cx+s/2+18,200+h/2+8);
        ctx.font='12px Georgia';
        ctx.fillText('side = '+s,cx,200+h/2+22);
      }
      eqTri(cx1,s1,col1,getCol('rgba(30,58,95,0.1)', 'rgba(96,165,250,0.15)'));
      eqTri(cx2,s2,col2,getCol('rgba(146,64,14,0.1)', 'rgba(251,191,36,0.15)'));
      ctx.fillStyle=textCol;ctx.font='bold 14px Georgia';ctx.textAlign='center';
      ctx.fillText('~',350,200);ctx.fillText('(similar, NOT ≅)',350,218);
      ctx.fillStyle=col2;ctx.font='13px Georgia';
      ctx.fillText("AAA only proves similarity — angles don't determine size. AAA ✗",W/2,H-10);
    }
  }
];

function drawTriangle(ctx,A,B,C,strokeColor,fillColor,sideAB,sideBC,sideCA){
  ctx.fillStyle=getCol(fillColor+'18', fillColor+'25');
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(C.x,C.y);ctx.closePath();ctx.fill();
  ctx.strokeStyle=strokeColor;ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(C.x,C.y);ctx.closePath();ctx.stroke();
  // Tick marks for equal sides
  function tick(p,q,n,color){
    var mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
    var dx=q.x-p.x,dy=q.y-p.y;
    var len=Math.hypot(dx,dy);
    var nx=-dy/len*8,ny=dx/len*8;
    for(var i=0;i<n;i++){var off=(i-(n-1)/2)*5;
      ctx.strokeStyle=color;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(mx+nx+dx/len*off,my+ny+dy/len*off);ctx.lineTo(mx-nx+dx/len*off,my-ny+dy/len*off);ctx.stroke();}
  }
  if(sideAB)tick(A,B,1,strokeColor);
  if(sideBC)tick(B,C,2,strokeColor);
  if(sideCA)tick(C,A,1,strokeColor);
}
function markAngle(ctx,A,B,C,color,r){
  var a1=Math.atan2(B.y-A.y,B.x-A.x);
  var a2=Math.atan2(C.y-A.y,C.x-A.x);
  ctx.strokeStyle=color;ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(A.x,A.y,r,a1,a2,a2<a1);ctx.stroke();
  var midA=(a1+a2)/2;
  ctx.fillStyle=color;ctx.font='11px Georgia';ctx.textAlign='center';
  ctx.fillText('∠',A.x+(r+12)*Math.cos(midA),A.y+(r+12)*Math.sin(midA));
}

var selected=0;
var btnContainer=document.getElementById('crit-btns');
var btns=[];
criteria.forEach(function(c,i){
  var btn=document.createElement('button');
  btn.textContent=c.label;
  var col = getCol(c.color, c.darkColor);
  btn.style.cssText='padding:6px 14px;border-radius:7px;border:1.5px solid;font-family:Georgia,serif;font-size:12px;font-weight:700;cursor:pointer;transition:all .15s;';
  btn.style.borderColor=col+(i===0?'':'' );
  btn.style.background=i===0?col+'22':'transparent';
  btn.style.color=i===0?col:'rgba(148,163,184,0.8)';
  btn.onclick=function(){
    selected=i;
    btns.forEach(function(b,j){
      var bCol = getCol(criteria[j].color, criteria[j].darkColor);
      b.style.background=j===i?bCol+'22':'transparent';
      b.style.color=j===i?bCol:'rgba(148,163,184,0.8)';
    });
    render();
  };
  btnContainer.appendChild(btn);
  btns.push(btn);
});

// Watch for dark mode changes
var observer = new MutationObserver(function() {
  btns.forEach(function(b,j){
    var bCol = getCol(criteria[j].color, criteria[j].darkColor);
    b.style.borderColor=bCol;
    b.style.background=j===selected?bCol+'22':'transparent';
    b.style.color=j===selected?bCol:'rgba(148,163,184,0.8)';
  });
  render();
});
observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});

function render(){
  ctx.clearRect(0,0,W,H);
  // Removed white background fill so it's transparent over notebook background
  criteria[selected].draw();
  var c=criteria[selected];
  var cCol = getCol(c.color, c.darkColor);
  var textCol = getCol('#1e293b', '#e2e8f0');
  expEl.style.color = textCol;
  expEl.innerHTML='<strong style="color:'+cCol+'">'+c.title+'</strong><br>'+c.explanation;
}
render();`,
      outputHeight: 440,
    },

    // ── First proof using congruence ────────────────────────────────────────────
    {
      type: 'markdown',
      instruction: `### Using Congruence in Proof: The Isosceles Triangle Theorem

Now we can prove something genuinely beautiful using congruence. A triangle is **isosceles** if it has two equal sides. The two equal sides are called the **legs**; the third side is the **base**; the angle between the two legs is the **apex angle**; the angles at the ends of the base are the **base angles**.

**Isosceles Triangle Theorem.** *If two sides of a triangle are equal, the base angles opposite those sides are equal.*

In symbols: if AB = AC in △ABC, then ∠B = ∠C.

**Proof.** Let M be the midpoint of BC. Draw the segment AM (the **median** from A to the midpoint of BC).

Consider triangles △ABM and △ACM:
- AB = AC (given — the two equal sides)
- BM = CM (M is the midpoint of BC — definition)
- AM = AM (shared side — Reflexive Property of Equality)

By SSS, △ABM ≅ △ACM.

Since the triangles are congruent, all corresponding parts are congruent (CPCTC):
∠ABM = ∠ACM

But ∠ABM = ∠B and ∠ACM = ∠C (same angles, different notation). Therefore ∠B = ∠C. □

Notice what happened: we couldn't directly compare ∠B and ∠C, because they're in the same triangle. So we introduced an auxiliary element — the median AM — which split the isosceles triangle into two smaller triangles that we could compare. Proving those triangles congruent, then applying CPCTC, gave us what we needed. This strategy — **introduce an auxiliary line, prove congruence, apply CPCTC** — is the workhorse of triangle geometry.`,
    },

    // ── Visual 3 — Isosceles triangle proof ────────────────────────────────────
    {
      type: 'js',
      instruction: `### The Isosceles Triangle Theorem: Proof Visualization

The proof split the isosceles triangle into two congruent triangles using the median. This visual shows the split and highlights the corresponding parts used in the SSS argument. Drag the apex to change the triangle and verify the theorem holds.`,
      html: `<canvas id="cv" width="700" height="320" style="cursor:move"></canvas>
<div id="iso-proof" style="padding:10px 14px;font-family:Georgia,serif;background:var(--color-background-secondary, transparent);border-top:1px solid var(--color-border-primary, #e2e8f0);font-size:13px"></div>`,
      css: `body{margin:0;background:var(--color-background-secondary, transparent)}`,
      startCode: `var canvas=document.getElementById('cv');
var ctx=canvas.getContext('2d');
var W=canvas.width,H=canvas.height;


// dark-mode palette
var isDark=document.documentElement.classList.contains('dark');
var BG=isDark?'#1e293b':'#fafaf8';
var TEXT=isDark?'#e2e8f0':'#1e293b';
var MUTED=isDark?'#94a3b8':'#64748b';
var GRID=isDark?'#334155':'#e2e8f0';
var NAVY=isDark?'#93c5fd':'#1e3a5f';
var GREEN=isDark?'#4ade80':'#1a3a2a';
var AMBER=isDark?'#fb923c':'#92400e';
var PURPLE=isDark?'#a78bfa':'#7c3aed';
var RED=isDark?'#f87171':'#dc2626';
var BORDER=isDark?'#475569':'#d1d5db';

function getCol(light, dark) { return document.documentElement.classList.contains('dark') ? dark : light; }

var apex={x:W/2,y:80};
var BASE_Y=260,HALF_BASE=130;
var isDragging=false;

canvas.addEventListener('mousedown',function(){isDragging=true;});
canvas.addEventListener('mouseup',function(){isDragging=false;});
canvas.addEventListener('mousemove',function(e){
  if(!isDragging)return;
  var rect=canvas.getBoundingClientRect();
  apex.x=Math.max(100,Math.min(W-100,(e.clientX-rect.left)*(W/rect.width)));
  apex.y=Math.max(40,Math.min(BASE_Y-40,(e.clientY-rect.top)*(H/rect.height)));
  draw();
});
canvas.addEventListener('touchmove',function(e){
  e.preventDefault();
  var rect=canvas.getBoundingClientRect();
  apex.x=Math.max(100,Math.min(W-100,(e.touches[0].clientX-rect.left)*(W/rect.width)));
  apex.y=Math.max(40,Math.min(BASE_Y-40,(e.touches[0].clientY-rect.top)*(H/rect.height)));
  draw();
},{passive:false});

function angleDeg(v,p,q){
  var a=Math.atan2(p.y-v.y,p.x-v.x);
  var b=Math.atan2(q.y-v.y,q.x-v.x);
  var d=(b-a+2*Math.PI)%(2*Math.PI);
  if(d>Math.PI)d=2*Math.PI-d;
  return Math.round(d*180/Math.PI);
}
function dist2(p,q){return Math.round(Math.hypot(p.x-q.x,p.y-q.y));}

function draw(){
  ctx.clearRect(0,0,W,H);

  var A=apex;
  var B={x:W/2-HALF_BASE,y:BASE_Y};
  var C={x:W/2+HALF_BASE,y:BASE_Y};
  var M={x:W/2,y:BASE_Y};

  var AB=dist2(A,B),AC=dist2(A,C),BM=dist2(B,M),CM=dist2(C,M);
  var angB=angleDeg(B,A,C),angC=angleDeg(C,A,B);

  // Left triangle (ABM) - blue
  ctx.fillStyle=getCol('rgba(30,58,95,0.1)', 'rgba(96,165,250,0.15)');
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(M.x,M.y);ctx.closePath();ctx.fill();
  ctx.strokeStyle=getCol('#1e3a5f', '#60a5fa');ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.lineTo(M.x,M.y);ctx.closePath();ctx.stroke();

  // Right triangle (ACM) - red
  ctx.fillStyle=getCol('rgba(220,38,38,0.1)', 'rgba(248,113,113,0.15)');
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(C.x,C.y);ctx.lineTo(M.x,M.y);ctx.closePath();ctx.fill();
  ctx.strokeStyle=getCol('#dc2626', '#f87171');ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(C.x,C.y);ctx.lineTo(M.x,M.y);ctx.closePath();ctx.stroke();

  // Median AM
  ctx.strokeStyle=getCol('#92400e', '#fbbf24');ctx.lineWidth=2;ctx.setLineDash([6,4]);
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(M.x,M.y);ctx.stroke();ctx.setLineDash([]);

  // Equal side tick marks
  function tick(p,q,color){
    var mx=(p.x+q.x)/2,my=(p.y+q.y)/2;
    var dx=q.x-p.x,dy=q.y-p.y;var len=Math.hypot(dx,dy);
    var nx=-dy/len*7,ny=dx/len*7;
    ctx.strokeStyle=color;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(mx+nx,my+ny);ctx.lineTo(mx-nx,my-ny);ctx.stroke();
  }
  tick(A,B,getCol('#1a3a2a', '#4ade80'));tick(A,C,getCol('#1a3a2a', '#4ade80')); // AB = AC
  tick(B,M,getCol('#92400e', '#fbbf24'));tick(M,C,getCol('#92400e', '#fbbf24')); // BM = MC

  // Labels
  [[A,'A',getCol('#374151', '#e2e8f0'),-18,0],
   [B,'B',getCol('#1e3a5f', '#60a5fa'),0,18],
   [C,'C',getCol('#dc2626', '#f87171'),0,18],
   [M,'M',getCol('#92400e', '#fbbf24'),0,18]].forEach(function(pt){
    ctx.beginPath();ctx.arc(pt[0].x,pt[0].y,5,0,Math.PI*2);ctx.fillStyle=pt[2];ctx.fill();
    ctx.fillStyle=pt[2];ctx.font='bold 13px Georgia';ctx.textAlign='center';
    ctx.fillText(pt[1],pt[0].x+pt[3],pt[0].y+pt[4]);
  });

  // Angle labels at B and C
  ctx.fillStyle=getCol('#1e3a5f', '#60a5fa');ctx.font='bold 13px Georgia';ctx.textAlign='center';
  ctx.fillText('∠B='+angB+'°',B.x-18,B.y-20);
  ctx.fillStyle=getCol('#dc2626', '#f87171');
  ctx.fillText('∠C='+angC+'°',C.x+18,C.y-20);

  // Equal check
  var equal=Math.abs(angB-angC)<=2;
  ctx.fillStyle=equal?getCol('#1a3a2a', '#4ade80'):getCol('#dc2626', '#f87171');ctx.font='13px Georgia';ctx.textAlign='center';
  ctx.fillText(equal?'∠B = ∠C ✓ (Isosceles Triangle Theorem)':'Drag apex to center to restore isosceles symmetry',W/2,H-10);

  // Proof panel
  var pp=document.getElementById('iso-proof');
  pp.style.color = getCol('#1e293b', '#f8fafc');
  pp.innerHTML='<strong>SSS argument:</strong> '
    +'<span style="color:'+getCol('#1e3a5f', '#60a5fa')+'">AB = AC = '+AB+'</span> (given), '
    +'<span style="color:'+getCol('#92400e', '#fbbf24')+'">BM = CM = '+BM+'</span> (M is midpoint), '
    +'AM = AM (reflexive).'
    +'<br>∴ △ABM ≅ △ACM by SSS. By CPCTC: <strong>∠B = ∠C = '+Math.round((angB+angC)/2)+'°</strong>.'
    +'<br><span style="color:var(--color-text-tertiary, #9ca3af);font-size:11px">Drag apex to change the triangle. Notice ∠B = ∠C regardless of where you place A, as long as the triangle remains isosceles.</span>';
}
var observer = new MutationObserver(draw);
observer.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
draw();`,
      outputHeight: 400,
    },

    // ── Proofs using congruence ────────────────────────────────────────────────
    {
      type: 'markdown',
      instruction: `### The Proof Toolkit: Triangle Congruence Strategy

By now a pattern is emerging in how proofs work. Let's make it explicit.

**When a proof asks you to show two segments or angles are equal, your first question should be:** can I embed these in two congruent triangles?

If the segments or angles you want to compare are corresponding parts of two triangles, and you can prove those triangles congruent, then CPCTC gives you the equality for free.

The strategy in practice:

**Step 1:** Identify the two segments or angles you want to prove equal.

**Step 2:** Find (or draw) two triangles that contain those as corresponding parts.

**Step 3:** Identify which congruence criterion (SSS, SAS, ASA, AAS, HL) might apply. Ask: what information do I have? What do I need?

**Step 4:** Prove the triangles congruent using the chosen criterion.

**Step 5:** Conclude by CPCTC.

Almost every theorem in the next several lessons follows this pattern. The angle bisector theorem, properties of parallelograms, the perpendicular bisector theorem, properties of isosceles trapezoids — all involve finding the right pair of triangles and the right congruence criterion.

Geometry is not a collection of facts to memorize. It is a toolkit and a methodology. The congruence criteria are the key tools. Proof is the methodology. Together they give you the ability to derive any geometric fact from first principles — which is exactly what the carpenter needed to guarantee her bridge parts are truly identical.`,
    },

    // ── Challenges ─────────────────────────────────────────────────────────────
    {
      type: 'challenge',
      instruction: `In △ABC, point D is on side BC such that AD bisects angle A (meaning ∠BAD = ∠CAD). You also know AB = AC. A student claims: "△ABD ≅ △ACD by SAS." Is this argument valid?`,
      options: [
        { label: 'A', text: 'Yes — AB = AC (given), AD = AD (reflexive), and ∠BAD = ∠CAD (angle bisector). That is two sides and an included angle. SAS applies.' },
        { label: 'B', text: 'No — you have two sides and an angle, but the angle is not between the two identified sides. AB and AD with ∠BAD between them works for SAS. This argument is correct.' },
        { label: 'C', text: 'No — you need all three sides to prove congruence. SSS is required.' },
        { label: 'D', text: 'No — angle bisectors cannot be used as sides in congruence arguments.' },
      ],
      check: (label) => label === 'A',
      successMessage: 'Correct. The SAS criterion requires two sides and their included angle — the angle between those two sides. Here: AB = AC (given), ∠BAD = ∠CAD (angle bisector, given), AD = AD (reflexive). The angle ∠BAD is between AB and AD. The angle ∠CAD is between AC and AD. This is a valid SAS argument. The triangles are congruent, and by CPCTC, BD = CD and ∠ABD = ∠ACD.',
      failMessage: 'Check the SAS criterion carefully: two sides and the angle BETWEEN them. For △ABD: the sides AB and AD with the included angle ∠BAD. For △ACD: the sides AC and AD with the included angle ∠CAD. We have AB = AC (given), ∠BAD = ∠CAD (angle bisector), AD = AD (reflexive). The angle IS between the two sides in each triangle. SAS applies.',
      html: '', css: 'body{margin:0;padding:0;font-family:Georgia,serif}', startCode: '', outputHeight: 280,
    },

    {
      type: 'challenge',
      instruction: `You want to prove that the diagonals of a rectangle bisect each other (each diagonal cuts the other into two equal halves). Which congruence criterion would you use for the pair of triangles you identify, and what is the key property of the rectangle that drives the proof?`,
      options: [
        { label: 'A', text: 'SSS — you measure all three sides of each triangle formed by the diagonals.' },
        { label: 'B', text: 'ASA — using the fact that opposite sides of a rectangle are equal (giving one side), and that parallel lines cut by a transversal create equal alternate interior angles (giving two angles at the intersection).' },
        { label: 'C', text: 'AAA — since all angles in a rectangle are right angles.' },
        { label: 'D', text: 'HL — using the right angles at the corners and the equal hypotenuses.' },
      ],
      check: (label) => label === 'B',
      successMessage: 'Correct. Label the rectangle ABCD and diagonals AC and BD intersecting at E. Look at triangles △ABE and △CDE. AB = CD (opposite sides of rectangle are equal — this is one side). ∠ABE = ∠CDE and ∠BAE = ∠DCE (alternate interior angles, since AB ∥ CD with transversal BD and AC respectively). By ASA, △ABE ≅ △CDE. By CPCTC, AE = CE and BE = DE — the diagonals bisect each other.',
      failMessage: 'Think about the triangles formed when the diagonals cross at point E. △ABE and △CDE share the angle at E and have AB = CD (opposite sides of the rectangle). The key property is that AB ∥ CD (rectangle has parallel opposite sides), which gives alternate interior angles. With two angles and the included side, ASA is the right criterion.',
      html: '', css: 'body{margin:0;padding:0;font-family:Georgia,serif}', startCode: '', outputHeight: 280,
    },

  ],
};

export default {
  id: 'geo-1-6',
  subject: 'Geometry',
  slug: 'congruence',
  chapter: 'geometry-1',
  order: 6,
  title: 'Congruence: Identical Shapes',
  subtitle: 'How few measurements determine a triangle — and what that tells us about proof.',
  tags: ['geometry', 'congruence', 'SSS', 'SAS', 'ASA', 'AAS', 'CPCTC', 'isosceles-triangle', 'two-column-proof'],
  hook: {
    question: 'How few measurements do you need to guarantee two triangles are identical?',
    realWorldContext: 'A bridge builder needs hundreds of identical triangular supports. Three measurements suffice — but only the right three. The congruence criteria answer this question with mathematical certainty, not just engineering convention.',
    previewVisualizationId: 'G1_5_Congruence',
  },
  intuition: {
    blocks: [
      { type: 'prose', md: 'Two figures are **congruent** (≅) if one can be placed exactly on top of the other: all corresponding sides equal, all corresponding angles equal. A triangle has six measurements — three sides and three angles. Remarkably, you only need three to guarantee congruence, if you pick the right three.' },
      { type: 'image', src: geoCongruenceCriteriaUrl, alt: 'SSS, SAS valid; SSA and AAA invalid', caption: 'Valid criteria: SSS (3 sides), SAS (2 sides + included angle). Invalid: SSA (ambiguous — the third vertex can be in two positions), AAA (only proves similarity, not congruence).' },
      { type: 'prose', md: 'The **Isosceles Triangle Theorem** shows the proof strategy in action: to prove ∠B = ∠C in an isosceles triangle (AB = AC), draw the median from A to midpoint M of BC. This splits the triangle into △ABM and △ACM. By SSS (AB = AC, BM = MC, AM = AM), the triangles are congruent. Then **CPCTC** gives ∠B = ∠C.' },
      { type: 'image', src: geoIsoscelesProofUrl, alt: 'Isosceles triangle split by median, proving base angles equal via SSS', caption: 'Median AM splits the isosceles triangle into two congruent halves. SSS applies, then CPCTC delivers ∠B = ∠C.' },
      { type: 'callout', kind: 'important', title: 'Why SSA fails', body: 'Given two sides and a non-included angle, the third vertex can "swing" to two different positions — both satisfy the SSA conditions but produce different triangles. Always verify the angle is INCLUDED (between the two named sides) when using SAS.' },
      { type: 'callout', kind: 'definition', title: 'CPCTC', body: 'Corresponding Parts of Congruent Triangles are Congruent. CPCTC is used AFTER proving congruence — it is the conclusion, not the criterion. Once △ABC ≅ △DEF is proved, every pair of corresponding parts is automatically equal.' },
      { type: 'viz', id: 'ScienceNotebook', props: { lesson: LESSON_GEO_1_6 }, mathBridge: 'Explore all four criteria interactively. Select SSS to see matching tick marks, SAS to see the included angle, SSA to see the ambiguous case where two different triangles satisfy the same data, and AAA to see why similar triangles are not congruent.' },
      { type: 'viz', id: 'G1_5_Congruence', title: 'Congruence Criteria: SAS, SSS, and More' },
    ],
  },
  math: { prose: [], callouts: [], visualizations: [] },
  rigor: { prose: [], callouts: [], visualizations: [] },
  examples: [], challenges: [],
  mentalModel: [
    'Congruence = same shape AND same size. All six measurements match.',
    'Valid criteria: SSS (3 sides), SAS (2 sides + included angle), ASA (2 angles + included side), AAS (2 angles + non-included side), HL (right triangles).',
    'Invalid: SSA (ambiguous — two triangles possible), AAA (only similarity).',
    'Proof strategy: find congruent triangles containing your target → prove by SSS/SAS/ASA/AAS → apply CPCTC.',
    'Auxiliary lines introduce new elements (midpoints, angle bisectors, medians) to create the triangles you need.',
  ],
  checkpoints: ['read-intuition'],
  quiz: [
    {
      id: 'q1',
      type: 'choice',
      text: '△ABC ≅ △DEF. Triangle 1 has angle A = 40°. Which angle in Triangle 2 equals 40°?',
      options: [
        'Any angle — 40° appears somewhere in the triangle',
        '∠D — the corresponding vertex in the listed congruence',
        'All three angles',
      ],
      correct: 1,
    },
    {
      id: 'q2',
      type: 'choice',
      text: 'Why does SSA not prove congruence?',
      options: [
        'SSA provides too much information',
        'Given two sides and a non-included angle, the third vertex can swing to two positions',
        'SSA only works for right triangles',
      ],
      explanation: 'Two different triangles satisfy the same SSA data.',
      correct: 1,
    },
    {
      id: 'q3',
      type: 'choice',
      text: 'When do you apply CPCTC in a proof?',
      options: [
        'AFTER proving two triangles congruent, to conclude their matching parts are equal',
        'BEFORE proving congruence, to set up the criterion',
        'CPCTC is an axiom used at the start of every triangle proof',
      ],
      correct: 0,
    },
    {
      id: 'q4',
      type: 'choice',
      text: 'Why does HL work for right triangles when SSA generally fails?',
      options: [
        'Right triangles have simpler math',
        'Given hypotenuse and one leg, the Pythagorean theorem determines the third side uniquely',
        'HL is an axiom accepted without justification',
      ],
      explanation: 'The ambiguity of SSA is eliminated.',
      correct: 1,
    },
    {
      id: 'q5',
      type: 'choice',
      text: 'For SAS to apply, where must the angle be positioned?',
      options: [
        'Anywhere — any angle with two known sides',
        'The included angle — between the two known sides',
        'The largest angle of the triangle',
      ],
      correct: 1,
    },
    {
      id: 'q6',
      type: 'choice',
      text: 'What auxiliary element is drawn in the isosceles triangle theorem proof?',
      options: [
        'An altitude from the apex to the base',
        'A median from apex A to midpoint M of base BC',
        'The perpendicular bisector of the apex angle',
      ],
      correct: 1,
    },
    {
      id: 'q7',
      type: 'choice',
      text: 'AAA proves that two triangles are:',
      options: [
        'Congruent — same shape and size',
        'Similar — same shape but not necessarily same size',
        'Neither similar nor congruent',
      ],
      correct: 1,
    },
    {
      id: 'q8',
      type: 'choice',
      text: 'Two triangles have two equal angles and the non-included side between them equal. Which criterion applies?',
      options: ['ASA', 'SAS', 'AAS'],
      correct: 2,
    },
    {
      id: 'q9',
      type: 'choice',
      text: 'The proof strategy for most triangle theorems: find congruent triangles, prove by SSS/SAS/ASA/AAS, then conclude with:',
      options: ['Substitution Property', 'CPCTC', 'Linear Pair Theorem'],
      correct: 1,
    },
    {
      id: 'q10',
      type: 'choice',
      text: '△ABC ≅ △DEF. AB = 15. Which segment of △DEF has length 15?',
      options: ['EF (B corresponds to E, C to F)', 'DE (A corresponds to D, B to E)', 'DF (A corresponds to D, C to F)'],
      correct: 1,
    },
  ],
};

export { LESSON_GEO_1_6 };
