// Where the arm's joints and tip are, the angles that reach a point, and collisions. In 2D and in 3D.

// ================================================================
//  MATH ENGINE
// ================================================================
export const mul4 = (A, B) => {
  const C = [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]];
  for (let i=0;i<4;i++) for (let j=0;j<4;j++) for (let k=0;k<4;k++) C[i][j]+=A[i][k]*B[k][j];
  return C;
};

export const eye4 = () => [[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]];
export const Rz   = t  => [[Math.cos(t),-Math.sin(t),0,0],[Math.sin(t),Math.cos(t),0,0],[0,0,1,0],[0,0,0,1]];
export const Txy  = (dx,dy) => [[1,0,0,dx],[0,1,0,dy],[0,0,1,0],[0,0,0,1]];
const applyM = (M,x,y) => ({ x:M[0][0]*x+M[0][1]*y+M[0][3], y:M[1][0]*x+M[1][1]*y+M[1][3] });

export const fk = (angles, lengths) => {
  let M = eye4();
  const joints = [{ x:0, y:0, M:eye4() }];
  for (let i=0;i<angles.length;i++) {
    const th = (angles[i]*Math.PI)/180;
    M = mul4(M, Rz(th));
    const tip = applyM(M, lengths[i], 0);
    M = mul4(M, Txy(lengths[i], 0));
    joints.push({ x:tip.x, y:tip.y, M:M.map(r=>[...r]) });
  }
  return joints;
};

// ================================================================
//  2D INVERSE KINEMATICS + OBSTACLE DETECTION
// ================================================================

// Analytic 2D IK — returns joint angles (degrees) or null if unreachable.
// Supports 1, 2, and 3-link arms.  For 3-link, targetAngleDeg must be provided.
function ik2d(wx, wy, lengths, targetAngleDeg = null) {
  const n = lengths.length;
  if (n === 1) {
    return [Math.atan2(wy, wx) * 180/Math.PI];
  }
  if (n >= 2) {
    const [L1, L2] = lengths;
    const wrist_x = n === 3 && targetAngleDeg !== null
      ? wx - lengths[2]*Math.cos(targetAngleDeg*Math.PI/180)
      : wx;
    const wrist_y = n === 3 && targetAngleDeg !== null
      ? wy - lengths[2]*Math.sin(targetAngleDeg*Math.PI/180)
      : wy;
    const D = (wrist_x*wrist_x + wrist_y*wrist_y - L1*L1 - L2*L2) / (2*L1*L2);
    if (D < -1 || D > 1) return null; // unreachable
    // Elbow-up solution (positive theta2)
    const t2 = Math.atan2(Math.sqrt(1 - D*D), D);
    const t1 = Math.atan2(wrist_y, wrist_x) - Math.atan2(L2*Math.sin(t2), L1 + L2*Math.cos(t2));
    const sol = [t1*180/Math.PI, t2*180/Math.PI];
    if (n === 3 && targetAngleDeg !== null) {
      const t3 = targetAngleDeg - sol[0] - sol[1];
      sol.push(t3);
    }
    return sol;
  }
  return null;
}

// Minimum distance from point (px,py) to line segment (x1,y1)-(x2,y2)
function distPointSegment(px, py, x1, y1, x2, y2) {
  const dx = x2-x1, dy = y2-y1;
  const len2 = dx*dx + dy*dy;
  if (len2 === 0) return Math.sqrt((px-x1)**2 + (py-y1)**2);
  const t = Math.max(0, Math.min(1, ((px-x1)*dx + (py-y1)*dy) / len2));
  return Math.sqrt((px-(x1+t*dx))**2 + (py-(y1+t*dy))**2);
}

// Check each arm link against each circular obstacle.
// Returns array of collision message strings (empty = no collision).
export function checkCollisions(joints, obstacles) {
  if (!obstacles || obstacles.length === 0) return [];
  const msgs = [];
  joints.forEach((j, i) => {
    if (i === joints.length-1) return;
    const next = joints[i+1];
    obstacles.forEach(obs => {
      const dist = distPointSegment(obs.cx, obs.cy, j.x, j.y, next.x, next.y);
      if (dist < obs.r) msgs.push(`✗ Link ${i+1} collides with "${obs.label||"obstacle"}"`);
    });
  });
  return msgs;
}

// ================================================================
//  3D MATH ENGINE  (Teach Pendant — 6-DOF UR5-style arm)
// ================================================================
const Rx3 = t => { const c=Math.cos(t),s=Math.sin(t); return [[1,0,0,0],[0,c,-s,0],[0,s,c,0],[0,0,0,1]]; };

const Ry3 = t => { const c=Math.cos(t),s=Math.sin(t); return [[c,0,s,0],[0,1,0,0],[-s,0,c,0],[0,0,0,1]]; };
const T3  = (dx,dy,dz) => [[1,0,0,dx],[0,1,0,dy],[0,0,1,dz],[0,0,0,1]];
export const getPos3  = M => [M[0][3], M[1][3], M[2][3]];
export const getColX  = M => [M[0][0], M[1][0], M[2][0]];
export const getColZ  = M => [M[0][2], M[1][2], M[2][2]];

// 6-DOF arm config — all dimensions mm
// axes: rotation axis per joint; d: pre-Z-translate; a: post-X-translate
export const A3D = {
  axes:   ["z","y","y","z","y","z"],
  d:      [100, 0,  0,  0,  0,  0 ],
  a:      [0, 180, 150, 60, 80,  50],
  limits: [[-180,180],[-120,120],[-120,120],[-180,180],[-120,120],[-360,360]],
  labels: ["J1 Base Rz","J2 Shoulder Ry","J3 Elbow Ry","J4 Wrist Roll Rz","J5 Wrist Ry","J6 Tool Rz"],
};

export function fk3d(anglesDeg) {
  const frames = [eye4()];
  let T = eye4();
  const N = Math.min(anglesDeg.length, A3D.axes.length);
  for (let i=0;i<N;i++) {
    const t = (anglesDeg[i]*Math.PI)/180;
    if (A3D.d[i]) T = mul4(T, T3(0,0,A3D.d[i]));
    if (A3D.axes[i]==="z") T = mul4(T, Rz(t));
    else if (A3D.axes[i]==="y") T = mul4(T, Ry3(t));
    else T = mul4(T, Rx3(t));
    if (A3D.a[i]) T = mul4(T, T3(A3D.a[i],0,0));
    frames.push(T.map(r=>[...r]));
  }
  return frames; // length N+1  [base, after J1, ..., end-effector]
}

function distPointSegment3d(px,py,pz, x1,y1,z1, x2,y2,z2) {
  const dx=x2-x1, dy=y2-y1, dz=z2-z1;
  const len2 = dx*dx+dy*dy+dz*dz;
  if (len2===0) return Math.sqrt((px-x1)**2+(py-y1)**2+(pz-z1)**2);
  const t = Math.max(0, Math.min(1, ((px-x1)*dx+(py-y1)*dy+(pz-z1)*dz)/len2));
  return Math.sqrt((px-(x1+t*dx))**2+(py-(y1+t*dy))**2+(pz-(z1+t*dz))**2);
}

export function checkCollisions3d(frames, obstacles3d) {
  if (!obstacles3d || obstacles3d.length===0) return [];
  const msgs = [];
  for (let i=0; i<frames.length-1; i++) {
    const M1=frames[i], M2=frames[i+1];
    for (const obs of obstacles3d) {
      const dist = distPointSegment3d(
        obs.cx, obs.cy, obs.cz,
        M1[0][3],M1[1][3],M1[2][3],
        M2[0][3],M2[1][3],M2[2][3]
      );
      if (dist < obs.r) msgs.push(`✗ Link ${i+1} collides with "${obs.label||"obstacle"}"`);
    }
  }
  return msgs;
}

/** Whether the arm, held at these angles, is on the mission's target and clear of its obstacles. */
export function reachesTarget(mission, angles) {
  if (mission.type === "3d") {
    const frames = fk3d(angles.length === 6 ? angles : [0,0,0,0,0,0]);
    const [x, y, z] = getPos3(frames[frames.length-1]);
    const [tx, ty, tz] = mission.target3d;
    return Math.hypot(x-tx, y-ty, z-tz) < mission.target3dTol && checkCollisions3d(frames, mission.obstacles3d).length === 0;
  }
  const joints = fk(angles, mission.lengths), tip = joints[joints.length-1];
  if (Math.hypot(tip.x-mission.targetX, tip.y-mission.targetY) >= mission.tolerance) return false;
  if (checkCollisions(joints, mission.obstacles).length > 0) return false;
  if (mission.targetAngle === null || !mission.angleTolerance) return true;
  let off = Math.abs((Math.atan2(tip.M[1][0], tip.M[0][0])*180)/Math.PI - mission.targetAngle);
  while (off > 180) off = Math.abs(off-360);
  return off < mission.angleTolerance;
}
