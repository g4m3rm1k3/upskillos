// The missions: the maths each teaches and its goals. The programs are in programs1to5.js and programs6to10.js.
import { chartColor } from '../../../utils/themeTokens.js'
import { PROGRAMS_1_TO_5 } from './programs1to5.js'
import { PROGRAMS_6_TO_10 } from './programs6to10.js'
import { vadd, vdot, vmag, vnorm, vscale, vsub } from '../vectors.js'

// ── LESSONS ──────────────────────────────────────────────────────────
const PROGRAMS = { ...PROGRAMS_1_TO_5, ...PROGRAMS_6_TO_10 }

export const LESSONS = [
  {
    id:1,
    programs:PROGRAMS[1],
    unit:'Unit 1 — Vectors',
    title:'Displacement Vectors',
    subtitle:'Moving a drone from point A to B using vector arithmetic',
    hue:'blue',
    book:[
      {h:'Vector Definition',tex:'v ∈ ℝ²  →  v = [vₓ, v_y]\nAn ordered pair of real numbers.',note:'Vectors encode both magnitude and direction. Scalars have only magnitude.'},
      {h:'Displacement',tex:'d = p₂ − p₁\n  = [p₂ₓ−p₁ₓ,  p₂_y−p₁_y]',note:'The displacement vector points from A to B. Its length equals the distance.'},
      {h:'Magnitude (Euclidean norm)',tex:'‖v‖ = √(vₓ² + v_y²)',note:'Use this to check how far the drone will travel before sending the command.'},
    ],
    codeRef:[
      {l:'vector in JS',c:'const v = [3, -2];   // [x, y]'},
      {l:'displacement',c:'const d = [target[0]-start[0], target[1]-start[1]];'},
      {l:'magnitude',c:'const mag = math.magnitude(v);\n// = Math.sqrt(v[0]**2 + v[1]**2)'},
      {l:'drone API',c:'drone.move(dx, dy);   // relative displacement\ndrone.moveTo(x, y);  // absolute position'},
    ],
    realWorld:'When a DJI drone flies to GPS coordinate B from A, the flight controller computes the displacement vector, normalizes it for direction, scales by airspeed, and integrates position every 10 ms.',
    mission:{
      startPos:[100,240], startTheta:-Math.PI/2,
      goals:[{type:'sequence',label:'Visit all 3 waypoints in order',wps:[[300,140],[500,240],[300,340]],tol:35,hint:'Subtract where the drone is from where it should be, x and y separately. If only the first waypoint is reached, the position is not being updated.'}],
      wps:[[300,140],[500,240],[300,340]],obs:[],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      return {type:'vector',lines:[
        {label:'position',value:`[${f.pos[0].toFixed(1)}, ${f.pos[1].toFixed(1)}]`,color:chartColor('blue')},
        {label:'frame',value:`${Math.min(ph,frames.length-1)} / ${frames.length-1}`,color:'var(--app-muted)'},
      ]}
    },
  },

  {
    id:2,
    programs:PROGRAMS[2],
    unit:'Unit 1 — Vectors',
    title:'Unit Vectors & Scaling',
    subtitle:'Direction without magnitude — normalizing for constant-speed flight',
    hue:'blue',
    book:[
      {h:'Unit Vector',tex:'û = v / ‖v‖\nû = [vₓ/‖v‖,  v_y/‖v‖]',note:'A unit vector has magnitude exactly 1. It encodes direction only.'},
      {h:'Scaling',tex:'w = s · v,   s ∈ ℝ\nw = [s·vₓ,  s·v_y]',note:'Scaling stretches a vector. Direction unchanged when s > 0.'},
      {h:'Constant-speed flight',tex:'velocity = speed · û_direction',note:'Normalize direction, then scale by airspeed for constant-speed flight.'},
    ],
    codeRef:[
      {l:'normalize',c:'const u = math.normalize(v);\n// = [v[0]/mag, v[1]/mag]'},
      {l:'scale',c:'const w = [s * v[0], s * v[1]];'},
      {l:'fly 200px toward target',c:'const dir = math.normalize(displacement);\nconst step = [dir[0]*200, dir[1]*200];\ndrone.move(step[0], step[1]);'},
    ],
    realWorld:'ArduPilot normalizes the target vector then multiplies by max_airspeed (e.g. 15 m/s) to get the velocity command. Without normalization, longer distances would command faster speeds — the drone would overshoot.',
    mission:{
      startPos:[100,240], startTheta:-Math.PI/2,
      goals:[{type:'reach',label:'Land within 40px of the 200-unit mark',pos:[329,316],tol:50,hint:'Dividing a vector by its length leaves only its direction. Then multiply both parts by SPEED.'}],
      wps:[[329,316]],obs:[],speedRing:{c:[100,240],r:200},
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const startP=[100,240]
      const dist=vmag(vsub(f.pos,startP))
      return {type:'vector',lines:[
        {label:'dist travelled',value:`${dist.toFixed(1)} px`,color:chartColor('blue')},
        {label:'target dist',value:'200 px',color:'var(--app-muted)'},
        {label:'error',value:`${Math.abs(dist-200).toFixed(1)} px`,color:Math.abs(dist-200)<50?'#44ff88':'#ff6644'},
      ]}
    },
  },

  {
    id:3,
    programs:PROGRAMS[3],
    unit:'Unit 2 — Dot Product',
    title:'Dot Product & Alignment',
    subtitle:'Measuring alignment — approach angle verification for landing',
    hue:'green',
    book:[
      {h:'Dot Product',tex:'a · b = aₓbₓ + a_yb_y\na · b = ‖a‖‖b‖ cos θ',note:'The dot product is a scalar measuring how much two vectors point in the same direction.'},
      {h:'Angle between vectors',tex:'cos θ = (a · b) / (‖a‖ ‖b‖)\nθ = arccos(a·b / ‖a‖‖b‖)',note:'If a,b are unit vectors: a·b = cos θ directly. Range: [−1, 1].'},
      {h:'Interpretation',tex:'a·b > 0  →  θ < 90°  same direction\na·b = 0  →  θ = 90°  perpendicular\na·b < 0  →  θ > 90°  opposing',note:'Alignment check: dot(normalize(a), normalize(b)) > 0.95 means < 18° off-axis.'},
    ],
    codeRef:[
      {l:'dot product',c:'const d = math.dot(a, b);\n// = a[0]*b[0] + a[1]*b[1]'},
      {l:'angle between vectors',c:'const cosT = math.dot(math.normalize(a), math.normalize(b));\nconst theta = Math.acos(cosT);'},
      {l:'alignment check',c:'const aligned = math.dot(\n  math.normalize(heading),\n  math.normalize(toTarget)\n) > 0.95;'},
    ],
    realWorld:"Drone landing systems check dot product between current velocity vector and landing pad approach vector. If misaligned, the drone circles and re-approaches. This prevents dangerous cross-wind landings.",
    mission:{
      startPos:[100,300], startTheta:-Math.PI/2,
      goals:[
        {type:'reach',label:'Land on Pad A',pos:[320,160],tol:35,hint:'The dot product of two vectors of length 1 is 1 when they point the same way. Take it of unitToA and the required heading.'},
        {type:'reach',label:'Land on Pad B',pos:[500,340],tol:35,hint:'The same check for Pad B, with unitToB and its own required heading.'},
      ],
      wps:[[320,160],[500,340]],
      obs:[{x:200,y:200,w:16,h:160},{x:410,y:110,w:16,h:140}],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const padA=[320,160], padB=[500,340]
      const dA=vmag(vsub(f.pos,padA)), dB=vmag(vsub(f.pos,padB))
      return {type:'vector',lines:[
        {label:'dist to Pad A',value:`${dA.toFixed(0)} px`,color:dA<35?'#44ff88':'#4dd0ff'},
        {label:'dist to Pad B',value:`${dB.toFixed(0)} px`,color:dB<35?'#44ff88':'#4dd0ff'},
      ]}
    },
  },

  {
    id:4,
    programs:PROGRAMS[4],
    unit:'Unit 2 — Dot Product',
    title:'Cross Product & Turn Direction',
    subtitle:'2D cross product — which way to rotate?',
    hue:'green',
    book:[
      {h:'2D Cross Product',tex:'a × b = aₓb_y − a_yb_x\nResult is a scalar (z-component only)',note:'In 2D the cross product gives a signed scalar. Positive = CCW turn, negative = CW turn.'},
      {h:'Signed angle from cross product',tex:'sign(a × b) = sign(sin θ)\nIf a × b > 0: b is CCW from a\nIf a × b < 0: b is CW from a',note:'Combined with dot product, cross product fully determines the angle (magnitude + sign).'},
      {h:'atan2 for full angle',tex:'θ = atan2(a × b,  a · b)\n  = angle from a to b',note:'atan2 gives the correct signed angle in (−π, π] without ambiguity.'},
    ],
    codeRef:[
      {l:'2D cross product',c:'const cross = math.cross2d(a, b);\n// = a[0]*b[1] - a[1]*b[0]'},
      {l:'turn direction check',c:'const turnDir = math.cross2d(heading, toTarget);\n// > 0 → turn CCW (left)\n// < 0 → turn CW  (right)'},
      {l:'signed angle',c:'const angle = Math.atan2(\n  math.cross2d(a, b),\n  math.dot(a, b)\n);'},
    ],
    realWorld:'Autopilots use atan2(cross, dot) to compute the shortest rotation to align with a new bearing — critical for efficient multi-waypoint missions without overshooting turns.',
    mission:{
      startPos:[330,380], startTheta:-Math.PI/2,
      goals:[{type:'sequence',label:'Visit all 4 targets using rotate + forward',wps:[[200,200],[480,140],[540,360],[160,360]],tol:40,hint:'atan2(cross, dot) gives the angle from the first vector to the second, with its sign. The order is heading first, then the direction to the target.'}],
      wps:[[200,200],[480,140],[540,360],[160,360]],obs:[],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const degH=(f.theta*180/Math.PI).toFixed(1)
      return {type:'vector',lines:[
        {label:'heading (rad)',value:f.theta.toFixed(3),color:chartColor('green')},
        {label:'heading (deg)',value:`${degH}°`,color:chartColor('green')},
        {label:'position',value:`[${f.pos[0].toFixed(0)}, ${f.pos[1].toFixed(0)}]`,color:'var(--app-muted)'},
      ]}
    },
  },

  {
    id:5,
    programs:PROGRAMS[5],
    unit:'Unit 3 — Matrices',
    title:'Rotation Matrices',
    subtitle:'Rotating a vector using a 2×2 matrix',
    hue:'purple',
    book:[
      {h:'2×2 Rotation Matrix',tex:'R(θ) = ⎡ cos θ  −sin θ ⎤\n        ⎣ sin θ   cos θ ⎦',note:'R(θ) rotates any vector counterclockwise by θ. Orthogonal: Rᵀ = R⁻¹.'},
      {h:'Matrix × vector',tex:"v' = R(θ) · v\nv'ₓ = cos(θ)·vₓ − sin(θ)·v_y\nv'_y = sin(θ)·vₓ + cos(θ)·v_y",note:'Each output component is a dot product of a matrix row with the input vector.'},
      {h:'Composing rotations',tex:'R(α+β) = R(α) · R(β)',note:'Rotating by α then β = rotating by α+β. Matrix multiply composes transforms.'},
    ],
    codeRef:[
      {l:'build R(θ)',c:'const R = [\n  [Math.cos(theta), -Math.sin(theta)],\n  [Math.sin(theta),  Math.cos(theta)]\n];'},
      {l:'apply R(θ)·v',c:'const vPrime = math.matMul(R, v);\n// = [R[0][0]*v[0]+R[0][1]*v[1],\n//    R[1][0]*v[0]+R[1][1]*v[1]]'},
      {l:'drone rotation',c:'drone.rotate(Math.PI/2);   // 90° CCW\ndrone.rotateDeg(45);       // 45° CCW'},
    ],
    realWorld:'Every drone with a non-north heading must rotate its body-frame velocity into world-frame using R(θ) before sending to GPS. The flight controller applies this at 400 Hz to convert [forward, right] → [north, east].',
    mission:{
      startPos:[140,240], startTheta:-Math.PI/2,
      goals:[{type:'sequence',label:'Visit all 4 waypoints via rotate + forward',wps:[[340,120],[540,240],[340,360],[140,240]],tol:45,hint:'Turn by the target angle minus the current one. The matrix is in the Theory tab; multiply it by heading to get the new heading.'}],
      wps:[[340,120],[540,240],[340,360],[140,240]],obs:[],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const c=Math.cos(f.theta), s=Math.sin(f.theta)
      return {type:'matrix',label:'R(θ) — body frame',rows:[
        [`cos(${(f.theta).toFixed(2)})=${c.toFixed(3)}`,`-sin=${(-s).toFixed(3)}`],
        [`sin=${s.toFixed(3)}`,`cos=${c.toFixed(3)}`],
      ],note:`θ = ${(f.theta*180/Math.PI).toFixed(1)}°`}
    },
  },

  {
    id:6,
    programs:PROGRAMS[6],
    unit:'Unit 3 — Matrices',
    title:'Composing Transforms',
    subtitle:'Chaining rotations and translations with 3×3 homogeneous matrices',
    hue:'purple',
    book:[
      {h:'Homogeneous 2D Transform',tex:'T = ⎡ R₂ₓ₂  t₂ₓ₁ ⎤\n    ⎣ 0  0   1   ⎦\nT ∈ ℝ³ˣ³',note:'Packing rotation and translation into one matrix allows composition with a single multiply.'},
      {h:'Applying T to a point',tex:"p' = T · [x, y, 1]ᵀ",note:'Append 1 to the point (homogeneous coord), multiply, read first two rows.'},
      {h:'Composing transforms',tex:'T_total = T₁ · T₂\nApply T₂ first, then T₁.',note:'Order matters! T₁T₂ ≠ T₂T₁ in general.'},
    ],
    codeRef:[
      {l:'build T(θ, tx, ty)',c:"function makeT(theta, tx, ty) {\n  const c=Math.cos(theta), s=Math.sin(theta);\n  return [[c,-s,tx],[s,c,ty],[0,0,1]];\n}"},
      {l:'apply T to point',c:'function applyT(T, p) {\n  return [\n    T[0][0]*p[0]+T[0][1]*p[1]+T[0][2],\n    T[1][0]*p[0]+T[1][1]*p[1]+T[1][2],\n  ];\n}'},
      {l:'compose T₁ · T₂',c:'function mulT(A, B) {\n  const C=[[0,0,0],[0,0,0],[0,0,1]];\n  for(let i=0;i<3;i++) for(let j=0;j<3;j++)\n    C[i][j]=A[i].reduce((s,v,k)=>s+v*B[k][j],0);\n  return C;\n}'},
    ],
    realWorld:'GPS-denied indoor drones chain a sequence of transforms (rotate, translate, rotate, translate...) to track position in a global frame — critical for warehouse drones flying in tight aisles.',
    mission:{
      startPos:[100,300], startTheta:0,
      goals:[{type:'sequence',label:'Reach the end of each leg, in order',wps:[[280,300],[280,140],[460,140]],tol:20,hint:'pose · turn · forward, in that order. With the order swapped, the turn swings the drone about the corner of the map instead of about itself.'}],
      wps:[[280,300],[280,140],[460,140]],obs:[],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const c=Math.cos(f.theta), s=Math.sin(f.theta)
      return {type:'matrix',label:'Current Transform T',rows:[
        [`${c.toFixed(3)}`,`${(-s).toFixed(3)}`,`${f.pos[0].toFixed(1)}`],
        [`${s.toFixed(3)}`,`${c.toFixed(3)}`,`${f.pos[1].toFixed(1)}`],
        ['0','0','1'],
      ],note:`Homogeneous 3×3 — encodes rotation + position`}
    },
  },

  {
    id:7,
    programs:PROGRAMS[7],
    unit:'Unit 4 — Projections',
    title:'Orthogonal Projection',
    subtitle:'Decomposing vectors — forward progress vs cross-track drift',
    hue:'orange',
    book:[
      {h:'Projection of a onto b',tex:'proj_b(a) = (a·b / b·b) · b\nscalar comp: comp_b(a) = a·b / ‖b‖',note:'The projection of a onto b is the component of a that lies along b.'},
      {h:'Orthogonal decomposition',tex:'a = proj_b(a) + (a − proj_b(a))\n    ↑ parallel     ↑ perpendicular',note:'Any vector splits into one along b, and one perpendicular to b (they add back to a).'},
      {h:'Drift correction',tex:'drift = error − proj_path(error)',note:'The perpendicular component of your error IS the off-path drift. Subtract it to correct.'},
    ],
    codeRef:[
      {l:'project a onto b',c:'const p = math.project(a, b);\n// = (dot(a,b)/dot(b,b)) * b'},
      {l:'perpendicular component',c:'const parallel = math.project(a, b);\nconst perp = [a[0]-parallel[0], a[1]-parallel[1]];'},
      {l:'drift correction',c:'// parallel = along path (fine)\n// perp = drift (correct this)\nconst corrected = [pos[0]-perp[0], pos[1]-perp[1]];'},
    ],
    realWorld:'GPS drift makes drones wander off straight-line paths. Real flight controllers project the position error onto the intended path vector each cycle, extract the perpendicular (cross-track error), and apply a proportional correction.',
    mission:{
      startPos:[80,380], startTheta:-0.5,
      goals:[{type:'reach',label:'Reach destination [580,120]',pos:[580,120],tol:55,hint:'Project the error onto the path to get the part along it. What is left after taking that away is the drift.'}],
      wps:[[580,120]],obs:[],pathLine:{from:[80,380],to:[580,120]},
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const ps=[80,380],pe=[580,120]
      const pv=[pe[0]-ps[0],pe[1]-ps[1]]
      const err=vsub(f.pos,vadd(ps,vscale(vnorm(pv),vdot(vsub(f.pos,ps),vnorm(pv)))))
      const crossTrack=vmag(err)
      return {type:'vector',lines:[
        {label:'cross-track error',value:`${crossTrack.toFixed(1)} px`,color:crossTrack<20?'#44ff88':'#ffe040'},
        {label:'position',value:`[${f.pos[0].toFixed(0)}, ${f.pos[1].toFixed(0)}]`,color:'var(--app-muted)'},
      ]}
    },
  },

  {
    id:8,
    programs:PROGRAMS[8],
    unit:'Unit 4 — Projections',
    title:'Bézier Path Planning',
    subtitle:'Smooth curves via parametric interpolation',
    hue:'orange',
    book:[
      {h:'Quadratic Bézier',tex:'B(t) = (1−t)²P₀ + 2(1−t)tP₁ + t²P₂\nt ∈ [0, 1]',note:'P₀ = start, P₁ = control point, P₂ = end. The curve is pulled toward P₁ without touching it.'},
      {h:'Cubic Bézier',tex:'B(t) = (1-t)³P₀+3(1-t)²tP₁+3(1-t)t²P₂+t³P₃',note:'Two control points give smooth, differentiable paths — used in DJI waypoint missions.'},
      {h:'Parametric arc length',tex:'s ≈ Σ ‖B(tᵢ) − B(tᵢ₋₁)‖\n(numerical integration)',note:'True arc length requires integration. Sample the curve densely and sum segment lengths.'},
    ],
    codeRef:[
      {l:'quadratic Bézier',c:'function bezier2(P0, P1, P2, t) {\n  const u=1-t;\n  return [\n    u*u*P0[0]+2*u*t*P1[0]+t*t*P2[0],\n    u*u*P0[1]+2*u*t*P1[1]+t*t*P2[1],\n  ];\n}'},
      {l:'sample curve',c:'for(let t=0; t<=1; t+=0.05) {\n  const pt = bezier2(P0, P1, P2, t);\n  drone.moveTo(pt[0], pt[1]);\n}'},
    ],
    realWorld:'DJI SDK\'s "curved turns" feature uses cubic Bézier splines between waypoints, letting operators trade off path smoothness vs. positional accuracy through control point offsets.',
    mission:{
      startPos:[100,400], startTheta:-Math.PI/2,
      goals:[
        {type:'reach',label:'Reach target [560,120]',pos:[560,120],tol:20,hint:'At t = 1 the formula gives exactly P2. Check all three terms: u² with P0, 2ut with P1, t² with P2.'},
        {type:'avoid',label:'Touch neither wall',hint:'Move P1 and fly again. The curve bends toward it: a P1 further left makes the drone climb sooner.'},
      ],
      wps:[[560,120]],
      obs:[{x:240,y:140,w:220,h:18},{x:240,y:300,w:220,h:18}],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const progress=frames.length>1?Math.min(ph,frames.length-1)/(frames.length-1):0
      const f=frames[Math.min(ph,frames.length-1)]
      return {type:'vector',lines:[
        {label:'t (progress)',value:`${progress.toFixed(3)}`,color:chartColor('orange')},
        {label:'position',value:`[${f.pos[0].toFixed(0)}, ${f.pos[1].toFixed(0)}]`,color:'var(--app-muted)'},
      ]}
    },
  },

  {
    id:9,
    programs:PROGRAMS[9],
    unit:'Unit 5 — Control',
    title:'PID Hover Control',
    subtitle:'Proportional–Integral–Derivative altitude control loop',
    hue:'orange',
    book:[
      {h:'PID Controller',tex:'u(t) = Kp·e + Ki·∫e dt + Kd·(de/dt)\ne = setpoint − measured',note:'PID is the most common feedback controller in robotics. Kp reacts to current error, Ki corrects steady-state offset, Kd damps oscillation.'},
      {h:'Discrete PID',tex:'u[n] = Kp·e[n] + Ki·eᵢ + Kd·(e[n]−e[n-1])',note:'eᵢ += e[n] each step (running sum). de ≈ e[n]−e[n-1]. Avoid integral windup.'},
      {h:'Tuning rules of thumb',tex:'Start: Kd=0, Ki=0, increase Kp until oscillation\nThen: Kd≈0.1Kp, Ki≈0.02Kp',note:'Over-tuned Kp causes oscillation. Under-tuned Ki causes drift. Too-high Kd causes noise amplification.'},
    ],
    codeRef:[
      {l:'discrete PID',c:'let eI=0, ePrev=0;\nfunction pidStep(setpoint, measured) {\n  const e = setpoint - measured;\n  eI += e;\n  const u = Kp*e + Ki*eI + Kd*(e-ePrev);\n  ePrev = e;\n  return u;\n}'},
    ],
    realWorld:'Every quadrotor uses 4 PID loops simultaneously: altitude (Z), yaw, roll, and pitch. The cascade architecture runs inner loops at 1000 Hz (attitude) and outer at 50 Hz (position) — mismatched gains cause the famous "toilet bowl" spin.',
    mission:{
      startPos:[300,380], startTheta:-Math.PI/2,
      goals:[{type:'hold',label:'Finish at Y = 200 and hold it (within 10px for the last 10 frames)',pos:[300,200],tol:10,hint:'Add three terms: Kp times the error, Ki times the sum of errors, Kd times the change in error. If the drone flies away from the target, the error has the wrong sign.'}],
      wps:[[300,200]],obs:[],pathLine:{from:[300,380],to:[300,200]},
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const e=200-f.pos[1]
      return {type:'vector',lines:[
        {label:'Y position',value:`${f.pos[1].toFixed(1)}`,color:chartColor('orange')},
        {label:'error (e)',value:`${e.toFixed(1)} px`,color:Math.abs(e)<30?'#44ff88':'#ff8844'},
        {label:'setpoint',value:'200',color:'var(--app-muted)'},
      ]}
    },
  },

  {
    id:10,
    programs:PROGRAMS[10],
    unit:'Unit 5 — Control',
    title:'Capstone: Autonomous Delivery',
    subtitle:'Combine all skills: plan, navigate, correct, and land',
    hue:'red',
    book:[
      {h:'Full navigation pipeline',tex:'1. Plan: Bézier path to avoid obstacles\n2. Navigate: rotation matrix heading\n3. Correct: project drift, apply PID\n4. Land: dot product approach check',note:'Real autopilots run these layers simultaneously. The outer loop sets targets; inner loops correct in real time.'},
      {h:'State machine',tex:'STATES: takeoff → cruise → correct → land\nTransitions driven by goal proximity',note:'Most drone firmware is a state machine. Each state has entry/exit conditions and allowed commands.'},
      {h:'Mission success criteria',tex:'✓ Visit checkpoint A (pass through)\n✓ Avoid obstacles\n✓ Land on pad B with approach check',note:'Real missions often have spatial + temporal + alignment constraints simultaneously.'},
    ],
    codeRef:[
      {l:'full pipeline sketch',c:'// 1. Compute path\nconst dir = math.normalize(vsub(target, pos));\n// 2. Correct drift\nconst par = math.project(error, pathVec);\nconst drift = vsub(error, par);\n// 3. Approach check\nconst aligned = math.dot(dir, reqHeading) > 0.9;\n// 4. Rotate + move\ndrone.rotate(angle); drone.move(...);'},
    ],
    realWorld:'A DJI Matrice 300 autonomous package delivery mission runs exactly this pipeline: path plan (RRT*), body-frame nav with rotation matrices, cross-track PID correction, and dot-product landing alignment verification.',
    mission:{
      startPos:[80,400], startTheta:-Math.PI/2,
      goals:[
        {type:'reach',label:'Reach Checkpoint A [300,160]',pos:[300,160],tol:40,hint:'Go to [300,360] first, then up to the checkpoint.'},
        {type:'reach',label:'Land on Pad B [520,360]',pos:[520,360],tol:40,hint:'The last command should end on the pad.'},
        {type:'avoid',label:'Do not fly into the wall',hint:'The wall ends at Y = 280. Come down to the height of the pad on the left side of it before going right.'},
      ],
      wps:[[300,160],[520,360]],
      obs:[{x:380,y:80,w:18,h:200}],
    },
    mathViz:(frames,ph)=>{
      if(!frames||frames.length===0) return null
      const f=frames[Math.min(ph,frames.length-1)]
      const ca=[300,160],lpb=[520,360]
      const dA=vmag(vsub(f.pos,ca)), dB=vmag(vsub(f.pos,lpb))
      return {type:'vector',lines:[
        {label:'dist to Checkpoint A',value:`${dA.toFixed(0)} px`,color:dA<40?'#44ff88':'#ff4488'},
        {label:'dist to Landing B',value:`${dB.toFixed(0)} px`,color:dB<40?'#44ff88':'#ff4488'},
      ]}
    },
  },
]
