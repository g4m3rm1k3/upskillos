// The scratchpad's shape model: the form fields per shape type, shape <-> form
// conversion, measurements, line simplification, object snap and the drag
// handles. No React and no drawing; index.jsx draws with these.
// A shape stores its geometry as a flat point list [x0, y0, x1, y1, ...].

export type Points = number[]
export type Shape = {
  id?: number | string
  type: string
  points: Points
  rx?: number
  cycles?: number
  fontSize?: number
  fill?: string
  [key: string]: unknown
}
export type FormValues = Record<string, number | string | undefined>
export type SnapPoint = { x: number; y: number; type: string; sid?: number | string }
export type Handle = { x: number; y: number; fn: (nx: number, ny: number) => Points }

// Fields shown in the shape panel per type
export const SHAPE_FIELDS: Record<string, [string, string][]> = {
  segment:  [['x1','X1'],['y1','Y1'],['x2','X2'],['y2','Y2']],
  rect:     [['x','X'],['y','Y'],['w','W'],['h','H'],['rx','Corner R']],
  circle:   [['cx','CX'],['cy','CY'],['r','R']],
  ellipse:  [['cx','CX'],['cy','CY'],['rx','RX'],['ry','RY']],
  triangle: [['x1','X1'],['y1','Y1'],['x2','X2'],['y2','Y2'],['x3','X3'],['y3','Y3']],
  polygon:  [['sides','N'],['cx','CX'],['cy','CY'],['r','R']],
  sine:     [['x','X'],['y','Y'],['w','W'],['h','Height'],['cycles','Cycles']],
  text:     [['x','X'],['y','Y'],['fontSize','Size'],['rotation','Rotate °']],
}

// Shape types that render a fill at all — text/segment/sine are stroke-only,
// so they don't get the optional fill-color field in ShapePanel.
export const FILL_CAPABLE = new Set(['rect','circle','ellipse','triangle','polygon'])

export const DEFAULTS: Record<string, FormValues> = {
  segment:  { x1:80,  y1:160, x2:280, y2:160 },
  rect:     { x:80,   y:80,   w:200,  h:140,  rx:0 },
  circle:   { cx:180, cy:180, r:80           },
  ellipse:  { cx:180, cy:180, rx:100, ry:50  },
  triangle: { x1:180, y1:60,  x2:80,  y2:260, x3:280, y3:260 },
  polygon:  { sides:6, cx:180, cy:180, r:100  },
  sine:     { x:80,   y:140,  w:240,  h:80,    cycles:2 },
  text:     { x:140,  y:140,  fontSize:18, rotation:0 },
}

// Sample a sine curve into a flat [x0,y0,x1,y1,...] point array — used for
// both rendering (ShapeDisplay) and live preview (ShapePreview). Baseline
// runs along the vertical center of the bounding box; amplitude = h/2.
export function sampleSine(x: number, y: number, w: number, h: number, cycles: number, steps = 48): Points {
  const baseline = y + h / 2
  const amp = h / 2
  const pts: Points = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    pts.push(x + t * w, baseline - amp * Math.sin(2 * Math.PI * cycles * t))
  }
  return pts
}

// ─── Math ───────────────────────────────────────────────────────────────────

export const dist = (x1: number, y1: number, x2: number, y2: number) => Math.sqrt((x2-x1)**2+(y2-y1)**2)
// Parses an SVG viewBox string ("x y w h") into {x,y,w,h}, or null if malformed.
export function parseViewBoxStr(s: string | null | undefined) {
  const p=(s||'').trim().split(/\s+/).map(Number)
  if(p.length!==4||p.some(Number.isNaN)) return null
  return {x:p[0],y:p[1],w:p[2],h:p[3]}
}
export const fmt = (n: number | string) => (+n).toFixed(1)

// Ported from the old SvgEditor.jsx (retired this session): updates/adds a
// translate() on an element's transform attribute, preserving any other
// transform functions already on it. This is what lets passthrough SVG
// elements — curved paths, <g> groups, anything the shape model can't fully
// parse — still be moved as a whole, without needing to understand their
// internal structure at all.
export function applyTranslate(el: Element, dx: number, dy: number) {
  const existing = el.getAttribute('transform') || ''
  const m = existing.match(/translate\(\s*([^,)]+)(?:,\s*([^)]+))?\)/)
  let baseDx = 0, baseDy = 0
  if (m) { baseDx = parseFloat(m[1]) || 0; baseDy = parseFloat(m[2] ?? '0') || 0 }
  const other = existing.replace(/translate\([^)]*\)/g, '').trim()
  const newTranslate = `translate(${(baseDx + dx).toFixed(1)},${(baseDy + dy).toFixed(1)})`
  el.setAttribute('transform', other ? `${newTranslate} ${other}` : newTranslate)
}

export function angleBetween(ax: number, ay: number, vx: number, vy: number, bx: number, by: number) {
  const dax=ax-vx,day=ay-vy,dbx=bx-vx,dby=by-vy
  const dot=dax*dbx+day*dby
  const mag=Math.sqrt(dax**2+day**2)*Math.sqrt(dbx**2+dby**2)
  return mag<1e-10 ? 0 : Math.acos(Math.max(-1,Math.min(1,dot/mag)))*180/Math.PI
}
export function shoelaceArea(pts: Points) {
  const n=pts.length/2; let a=0
  for(let i=0;i<n;i++){const j=(i+1)%n;a+=pts[i*2]*pts[j*2+1]-pts[j*2]*pts[i*2+1]}
  return Math.abs(a)/2
}
export function perimeterOf(pts: Points, closed = true) {
  const n=pts.length/2; let p=0
  for(let i=0;i<n-1;i++) p+=dist(pts[i*2],pts[i*2+1],pts[(i+1)*2],pts[(i+1)*2+1])
  if(closed&&n>1) p+=dist(pts[(n-1)*2],pts[(n-1)*2+1],pts[0],pts[1])
  return p
}
export function centroidOf(pts: Points): [number, number] {
  const n=pts.length/2; let cx=0,cy=0
  for(let i=0;i<n;i++){cx+=pts[i*2];cy+=pts[i*2+1]}
  return [cx/n,cy/n]
}

// Ramer-Douglas-Peucker — reduces saved point count without visual change
export function rdpFlat(flat: Points, eps = 2.5): Points {
  const n=flat.length/2; if(n<=2) return flat
  const pts=Array.from({length:n},(_,i)=>[flat[i*2],flat[i*2+1]])
  return rdp(pts,eps).flat()
}
function rdp(pts: number[][], eps: number): number[][] {
  if(pts.length<=2) return pts
  const [s,e]=[pts[0],pts[pts.length-1]]
  let md=0,mi=0
  for(let i=1;i<pts.length-1;i++){const d=ptSeg(pts[i],s,e);if(d>md){md=d;mi=i}}
  if(md>eps) return [...rdp(pts.slice(0,mi+1),eps).slice(0,-1),...rdp(pts.slice(mi),eps)]
  return [s,e]
}
function ptSeg([x0, y0]: number[], [x1, y1]: number[], [x2, y2]: number[]) {
  const num=Math.abs((y2-y1)*x0-(x2-x1)*y0+x2*y1-y2*x1)
  const den=Math.sqrt((y2-y1)**2+(x2-x1)**2)
  return den<1e-10?dist(x0,y0,x1,y1):num/den
}

// ─── Form ↔ shape point conversions ────────────────────────────────────────

export function shapeToForm(shape: Shape): FormValues {
  const p=shape.points
  // fill is tracked outside SHAPE_FIELDS's numeric-input loop (it's a color
  // picker, rendered separately in ShapePanel) but still needs to land in
  // `form` so selecting a shape shows its captured fill, if any.
  const fillField=FILL_CAPABLE.has(shape.type)?{fill:shape.fill??''}:{}
  const base=((): FormValues=>{
    switch(shape.type) {
      case 'segment':  return {x1:+fmt(p[0]),y1:+fmt(p[1]),x2:+fmt(p[2]),y2:+fmt(p[3])}
      case 'rect': {
        const w=Math.abs(p[2]-p[0]),h=Math.abs(p[3]-p[1])
        return {x:+fmt(Math.min(p[0],p[2])),y:+fmt(Math.min(p[1],p[3])),w:+fmt(w),h:+fmt(h),rx:shape.rx??0}
      }
      case 'sine': {
        const w=Math.abs(p[2]-p[0]),h=Math.abs(p[3]-p[1])
        return {x:+fmt(Math.min(p[0],p[2])),y:+fmt(Math.min(p[1],p[3])),w:+fmt(w),h:+fmt(h),cycles:shape.cycles??2}
      }
      case 'circle': {
        const r=dist(p[0],p[1],p[2],p[3])
        return {cx:+fmt(p[0]),cy:+fmt(p[1]),r:+fmt(r)}
      }
      case 'ellipse': {
        const rx=Math.abs(p[2]-p[0])/2,ry=Math.abs(p[3]-p[1])/2
        return {cx:+fmt((p[0]+p[2])/2),cy:+fmt((p[1]+p[3])/2),rx:+fmt(rx),ry:+fmt(ry)}
      }
      case 'text': return {x:+fmt(p[0]),y:+fmt(p[1]),fontSize:shape.fontSize??18}
      case 'triangle': return {x1:+fmt(p[0]),y1:+fmt(p[1]),x2:+fmt(p[2]),y2:+fmt(p[3]),x3:+fmt(p[4]),y3:+fmt(p[5])}
      case 'polygon': {
        const [gcx,gcy]=centroidOf(p)
        const r=dist(gcx,gcy,p[0],p[1])
        return {sides:p.length/2,cx:+fmt(gcx),cy:+fmt(gcy),r:+fmt(r)}
      }
      default: return {}
    }
  })()
  return {...base,...fillField}
}

export function formToPoints(type: string, f: FormValues): Points {
  const n=(k: string)=>+(f[k]??0)
  switch(type) {
    case 'segment':  return [n('x1'),n('y1'),n('x2'),n('y2')]
    case 'rect':     return [n('x'),n('y'),n('x')+n('w'),n('y')+n('h')]
    case 'sine':     return [n('x'),n('y'),n('x')+n('w'),n('y')+n('h')]
    case 'circle':   return [n('cx'),n('cy'),n('cx')+n('r'),n('cy')]
    case 'ellipse':  return [n('cx')-n('rx'),n('cy')-n('ry'),n('cx')+n('rx'),n('cy')+n('ry')]
    case 'text':     return [n('x'),n('y')]
    case 'triangle': return [n('x1'),n('y1'),n('x2'),n('y2'),n('x3'),n('y3')]
    case 'polygon': {
      const sides=Math.max(3,Math.round(n('sides')))
      const pts: Points=[]
      for(let i=0;i<sides;i++){
        const a=(i/sides)*Math.PI*2-Math.PI/2
        pts.push(n('cx')+n('r')*Math.cos(a), n('cy')+n('r')*Math.sin(a))
      }
      return pts
    }
    default: return []
  }
}

// Translate all points by dx,dy
export function translatePts(pts: Points, dx: number, dy: number): Points {
  return pts.map((v,i)=>i%2===0?v+dx:v+dy)
}

// ─── OSNAP — object snap ────────────────────────────────────────────────────

export const OSNAP_THRESH = 18
// How close a click must be to a polygon's first point to close it.
export const SNAP_DIST = 14

/** Precompute all discrete snap points for a shape set */
export function getSnapPoints(shapes: Shape[]): SnapPoint[] {
  const pts: SnapPoint[] = []
  for (const s of shapes) {
    const p = s.points
    if (s.type === 'segment') {
      pts.push({x:p[0],y:p[1],type:'endpoint',sid:s.id})
      pts.push({x:p[2],y:p[3],type:'endpoint',sid:s.id})
      pts.push({x:(p[0]+p[2])/2,y:(p[1]+p[3])/2,type:'midpoint',sid:s.id})
    } else if (s.type === 'rect') {
      const rx=Math.min(p[0],p[2]),ry=Math.min(p[1],p[3])
      const rw=Math.abs(p[2]-p[0]),rh=Math.abs(p[3]-p[1])
      pts.push({x:rx,     y:ry,      type:'endpoint',sid:s.id})
      pts.push({x:rx+rw,  y:ry,      type:'endpoint',sid:s.id})
      pts.push({x:rx+rw,  y:ry+rh,   type:'endpoint',sid:s.id})
      pts.push({x:rx,     y:ry+rh,   type:'endpoint',sid:s.id})
      pts.push({x:rx+rw/2,y:ry,      type:'midpoint',sid:s.id})
      pts.push({x:rx+rw,  y:ry+rh/2, type:'midpoint',sid:s.id})
      pts.push({x:rx+rw/2,y:ry+rh,   type:'midpoint',sid:s.id})
      pts.push({x:rx,     y:ry+rh/2, type:'midpoint',sid:s.id})
      pts.push({x:rx+rw/2,y:ry+rh/2, type:'center',  sid:s.id})
    } else if (s.type === 'circle') {
      const [cx,cy,rx,ry]=p, r=dist(cx,cy,rx,ry)
      pts.push({x:cx,   y:cy,   type:'center',   sid:s.id})
      pts.push({x:cx+r, y:cy,   type:'quadrant', sid:s.id})
      pts.push({x:cx-r, y:cy,   type:'quadrant', sid:s.id})
      pts.push({x:cx,   y:cy+r, type:'quadrant', sid:s.id})
      pts.push({x:cx,   y:cy-r, type:'quadrant', sid:s.id})
    } else if (s.type === 'ellipse') {
      const ecx=(p[0]+p[2])/2,ecy=(p[1]+p[3])/2
      const erx=Math.abs(p[2]-p[0])/2,ery=Math.abs(p[3]-p[1])/2
      pts.push({x:ecx,    y:ecy,    type:'center',   sid:s.id})
      pts.push({x:ecx+erx,y:ecy,    type:'quadrant', sid:s.id})
      pts.push({x:ecx-erx,y:ecy,    type:'quadrant', sid:s.id})
      pts.push({x:ecx,    y:ecy+ery,type:'quadrant', sid:s.id})
      pts.push({x:ecx,    y:ecy-ery,type:'quadrant', sid:s.id})
    } else if (s.type==='triangle'||s.type==='polygon') {
      const n=p.length/2
      for(let i=0;i<n;i++){
        pts.push({x:p[i*2],y:p[i*2+1],type:'endpoint',sid:s.id})
        const j=(i+1)%n
        pts.push({x:(p[i*2]+p[j*2])/2,y:(p[i*2+1]+p[j*2+1])/2,type:'midpoint',sid:s.id})
      }
      const [gcx,gcy]=centroidOf(p)
      pts.push({x:gcx,y:gcy,type:'center',sid:s.id})
    } else if (s.type === 'sine') {
      const rx=Math.min(p[0],p[2]),ry=Math.min(p[1],p[3])
      const rw=Math.abs(p[2]-p[0]),rh=Math.abs(p[3]-p[1])
      pts.push({x:rx,        y:ry+rh/2, type:'endpoint',sid:s.id})
      pts.push({x:rx+rw,     y:ry+rh/2, type:'endpoint',sid:s.id})
      pts.push({x:rx+rw/2,   y:ry+rh/2, type:'center',  sid:s.id})
    } else if (s.type === 'text') {
      pts.push({x:p[0],y:p[1],type:'endpoint',sid:s.id})
    }
  }
  return pts
}

/** Find nearest snap — checks precomputed points + nearest-on-circle circumference */
export function findNearestSnap(mx: number, my: number, snapPts: SnapPoint[], shapes: Shape[], thresh=OSNAP_THRESH) {
  let best: SnapPoint | null=null, bd=thresh
  for(const pt of snapPts){
    const d=dist(pt.x,pt.y,mx,my)
    if(d<bd){bd=d;best=pt}
  }
  // nearest on circle circumference (tangent snap)
  for(const s of shapes){
    if(s.type!=='circle') continue
    const [cx,cy,rx,ry]=s.points, r=dist(cx,cy,rx,ry)
    const dEdge=Math.abs(dist(mx,my,cx,cy)-r)
    if(dEdge<bd){
      const a=Math.atan2(my-cy,mx-cx)
      bd=dEdge
      best={x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),type:'tangent',sid:s.id}
    }
  }
  return best
}

/** Draggable handles for a selected shape's vertices */
export function getHandles(shape: Shape): Handle[] {
  const p=shape.points
  switch(shape.type){
    case 'segment':
      return [
        {x:p[0],y:p[1],fn:(nx,ny)=>{const n=[...p];n[0]=nx;n[1]=ny;return n}},
        {x:p[2],y:p[3],fn:(nx,ny)=>{const n=[...p];n[2]=nx;n[3]=ny;return n}},
      ]
    case 'rect':{
      const rx=Math.min(p[0],p[2]),ry=Math.min(p[1],p[3])
      const rw=Math.abs(p[2]-p[0]),rh=Math.abs(p[3]-p[1])
      return [
        {x:rx,    y:ry,    fn:(nx,ny)=>[nx,ny,rx+rw,ry+rh]},
        {x:rx+rw, y:ry,    fn:(nx,ny)=>[rx,ny,nx,ry+rh]},
        {x:rx+rw, y:ry+rh, fn:(nx,ny)=>[rx,ry,nx,ny]},
        {x:rx,    y:ry+rh, fn:(nx,ny)=>[nx,ry,rx+rw,ny]},
      ]}
    case 'circle':{
      const [cx,cy,rx,ry]=p, r=dist(cx,cy,rx,ry), dx=rx-cx, dy=ry-cy
      return [
        {x:cx,  y:cy,   fn:(nx,ny)=>[nx,ny,nx+dx,ny+dy]},
        {x:cx+r,y:cy,   fn:(nx,ny)=>{const nr=dist(cx,cy,nx,ny);return [cx,cy,cx+nr,cy]}},
        {x:cx-r,y:cy,   fn:(nx,ny)=>{const nr=dist(cx,cy,nx,ny);return [cx,cy,cx+nr,cy]}},
        {x:cx,  y:cy+r, fn:(nx,ny)=>{const nr=dist(cx,cy,nx,ny);return [cx,cy,cx+nr,cy]}},
        {x:cx,  y:cy-r, fn:(nx,ny)=>{const nr=dist(cx,cy,nx,ny);return [cx,cy,cx+nr,cy]}},
      ]}
    case 'triangle':
    case 'polygon':{
      const n=p.length/2
      return Array.from({length:n},(_,i)=>({
        x:p[i*2],y:p[i*2+1],
        fn:(nx,ny)=>{const q=[...p];q[i*2]=nx;q[i*2+1]=ny;return q}
      }))}
    case 'ellipse':{
      // Bounding-box handles, same shape as rect's — rx/ry are re-derived
      // from the box at render time, so dragging a corner resizes freely.
      const rx=Math.min(p[0],p[2]),ry=Math.min(p[1],p[3])
      const rw=Math.abs(p[2]-p[0]),rh=Math.abs(p[3]-p[1])
      return [
        {x:rx,    y:ry,    fn:(nx,ny)=>[nx,ny,rx+rw,ry+rh]},
        {x:rx+rw, y:ry,    fn:(nx,ny)=>[rx,ny,nx,ry+rh]},
        {x:rx+rw, y:ry+rh, fn:(nx,ny)=>[rx,ry,nx,ny]},
        {x:rx,    y:ry+rh, fn:(nx,ny)=>[nx,ry,rx+rw,ny]},
      ]}
    case 'sine':{
      // Same 4-corner bounding-box handles as rect — the curve is re-derived
      // from the box + cycles at render time, so resizing "just works".
      const rx=Math.min(p[0],p[2]),ry=Math.min(p[1],p[3])
      const rw=Math.abs(p[2]-p[0]),rh=Math.abs(p[3]-p[1])
      return [
        {x:rx,    y:ry,    fn:(nx,ny)=>[nx,ny,rx+rw,ry+rh]},
        {x:rx+rw, y:ry,    fn:(nx,ny)=>[rx,ny,nx,ry+rh]},
        {x:rx+rw, y:ry+rh, fn:(nx,ny)=>[rx,ry,nx,ny]},
        {x:rx,    y:ry+rh, fn:(nx,ny)=>[nx,ry,rx+rw,ny]},
      ]}
    default: return []
  }
}

// A single proportional-scale handle for triangle/polygon, anchored just
// outside the vertex farthest from the centroid — distinct from the
// per-vertex reshape handles above (those move ONE point; this scales ALL
// of them together from the shape's center, the "resize the whole thing"
// counterpart rect/ellipse/sine already get for free via their bounding-box
// corner handles).
export function getScaleHandle(shape: Shape): Handle | null {
  if(shape.type!=='triangle'&&shape.type!=='polygon') return null
  const p=shape.points
  const [gcx,gcy]=centroidOf(p)
  let maxD=0,fx=p[0],fy=p[1]
  for(let i=0;i<p.length;i+=2){
    const d=dist(gcx,gcy,p[i],p[i+1])
    if(d>maxD){maxD=d;fx=p[i];fy=p[i+1]}
  }
  if(maxD<1e-6) return null
  const ux=(fx-gcx)/maxD,uy=(fy-gcy)/maxD
  const anchorD=maxD*1.2
  return {
    x:gcx+ux*anchorD, y:gcy+uy*anchorD,
    fn:(nx,ny)=>{
      const newD=dist(gcx,gcy,nx,ny)/1.2
      const factor=Math.max(0.05,newD/maxD)
      const q: Points=[]
      for(let i=0;i<p.length;i+=2) q.push(gcx+(p[i]-gcx)*factor, gcy+(p[i+1]-gcy)*factor)
      return q
    },
  }
}
