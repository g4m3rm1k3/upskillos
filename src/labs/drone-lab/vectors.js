// Vector maths, and the names a learner's program can use.

// ── Math utilities ──────────────────────────────────────────────────
export const vadd = (a,b) => [a[0]+b[0], a[1]+b[1]]

export const vsub = (a,b) => [a[0]-b[0], a[1]-b[1]]
export const vscale = (v,s) => [v[0]*s, v[1]*s]
export const vmag = v => Math.sqrt(v[0]*v[0]+v[1]*v[1])
export const vnorm = v => { const m=vmag(v)||1; return [v[0]/m, v[1]/m] }
export const vdot = (a,b) => a[0]*b[0]+a[1]*b[1]
const vrot = (v,t) => [Math.cos(t)*v[0]-Math.sin(t)*v[1], Math.sin(t)*v[0]+Math.cos(t)*v[1]]
const vproj = (a,b) => { const s=vdot(a,b)/(vdot(b,b)||1); return vscale(b,s) }
export const lerp = (a,b,t) => a+(b-a)*t

// ── Student MATH API ─────────────────────────────────────────────────
export const MATH = {
  dot:(a,b) => { if(!Array.isArray(a)||!Array.isArray(b)) throw new Error('dot() expects arrays'); return vdot(a,b) },
  matMul:(M,v) => { if(!Array.isArray(M)||!Array.isArray(M[0])) throw new Error('matMul() expects 2D array + vector'); return [M[0][0]*v[0]+M[0][1]*v[1], M[1][0]*v[0]+M[1][1]*v[1]] },
  normalize:(v) => { if(!Array.isArray(v)) throw new Error('normalize() expects [x,y]'); return vnorm(v) },
  magnitude:(v) => { if(!Array.isArray(v)) throw new Error('magnitude() expects [x,y]'); return vmag(v) },
  project:(a,b) => { if(!Array.isArray(a)||!Array.isArray(b)) throw new Error('project() expects two arrays'); return vproj(a,b) },
  rotationMatrix:(t) => [[Math.cos(t),-Math.sin(t)],[Math.sin(t),Math.cos(t)]],
  identity:() => [[1,0],[0,1]],
  cross2d:(a,b) => a[0]*b[1]-a[1]*b[0],
  add:(a,b) => vadd(a,b),
  sub:(a,b) => vsub(a,b),
  scale:(v,s) => vscale(v,s),
}
