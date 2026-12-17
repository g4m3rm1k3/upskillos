// The scratchpad's Konva drawing: shapes with their dimensions, the shape
// being drawn, the snap marker, vertex and scale handles, and the grid.
import { Layer, Line, Rect as KonvaRect, Circle as KonvaCircle, Ellipse as KonvaEllipse, Arc, Text as KonvaText, Group } from 'react-konva'
import {
  sampleSine, dist, fmt, angleBetween, shoelaceArea, perimeterOf, centroidOf,
  findNearestSnap, getHandles, getScaleHandle, SNAP_DIST,
} from './geometry'

// ─── Geometry Konva components ──────────────────────────────────────────────

const TS={fontSize:11,fontFamily:'monospace',listening:false}

function AngleArc({ax,ay,vx,vy,bx,by,color}) {
  const dax=ax-vx,day=ay-vy,dbx=bx-vx,dby=by-vy
  const cross=dax*dby-day*dbx
  const startDeg=Math.atan2(cross>=0?day:dby,cross>=0?dax:dbx)*180/Math.PI
  const sweep=angleBetween(ax,ay,vx,vy,bx,by)
  return <Arc x={vx} y={vy} innerRadius={0} outerRadius={16}
    rotation={startDeg} angle={sweep} stroke={color} strokeWidth={1} fill={color+'22'} listening={false}/>
}

export function ShapeDisplay({shape,selected,darkCanvas,onSelect,onDragEnd,draggable,selectable,showDims}) {
  // Passthrough (imported elements our shape tools can't model — text with
  // custom formatting, curved paths, gradients, etc.) isn't drawn here at
  // all; it's rendered as real SVG in a reference layer underneath the
  // canvas instead (see the PassthroughLayer near the Stage).
  if(shape.type==='passthrough') return null
  const lc=darkCanvas?'#e2e8f0':'#1e293b'
  const sc=selected?'#f97316':shape.color
  // Only attach click/tap handlers when the select tool is active
  const selProps=selectable?{
    onClick:e=>{e.cancelBubble=true;onSelect(shape.id)},
    onTap:  e=>{e.cancelBubble=true;onSelect(shape.id)},
  }:{}
  const dragProps=draggable?{
    draggable:true,
    onDragEnd:e=>{
      const dx=e.target.x(),dy=e.target.y()
      e.target.x(0);e.target.y(0)
      onDragEnd(shape.id,dx,dy)
    },
    onDragStart:e=>{e.cancelBubble=true;onSelect(shape.id)},
  }:{}
  const gp={...selProps,...dragProps}

  if(shape.type==='segment') {
    const [x1,y1,x2,y2]=shape.points
    const len=dist(x1,y1,x2,y2)
    return <Group {...gp}>
      <Line points={shape.points} stroke={sc} strokeWidth={shape.sw} dash={shape.dash} lineCap="round" hitStrokeWidth={12}/>
      <KonvaCircle x={x1} y={y1} radius={4} fill={sc} listening={false}/>
      <KonvaCircle x={x2} y={y2} radius={4} fill={sc} listening={false}/>
      {showDims&&<KonvaText x={(x1+x2)/2+6} y={(y1+y2)/2-10} text={`${fmt(len)} u`} {...TS} fill={lc}/>}
    </Group>
  }

  if(shape.type==='rect') {
    const [x1,y1,x2,y2]=shape.points
    const w=Math.abs(x2-x1),h=Math.abs(y2-y1)
    // bx/by (box origin), not to be confused with shape.rx (corner radius) —
    // native KonvaRect (not a closed Line polygon, like before) so
    // cornerRadius can actually round the corners; imported rects with a
    // real rx="10" used to render sharp-cornered because Line has no
    // corner-radius concept at all.
    const bx=Math.min(x1,x2),by=Math.min(y1,y2)
    return <Group {...gp}>
      <KonvaRect x={bx} y={by} width={w} height={h} cornerRadius={shape.rx||0} stroke={sc} strokeWidth={shape.sw} dash={shape.dash} fill={shape.fill??(sc+'1a')}/>
      {showDims&&<>
        <KonvaText x={bx+w/2-20} y={by+h+5}   text={`${fmt(w)} u`}       {...TS} fill={lc}/>
        <KonvaText x={bx+w+5}    y={by+h/2-6}  text={`${fmt(h)} u`}       {...TS} fill={lc}/>
        <KonvaText x={bx+w/2-34} y={by+h/2-6}  text={`A≈${fmt(w*h)} u²`} {...TS} fill={lc}/>
      </>}
    </Group>
  }

  if(shape.type==='circle') {
    const [cx,cy,rx,ry]=shape.points
    const r=dist(cx,cy,rx,ry)
    return <Group {...gp}>
      <KonvaCircle x={cx} y={cy} radius={r} stroke={sc} strokeWidth={shape.sw} dash={shape.dash} fill={shape.fill??(sc+'1a')}/>
      {showDims&&<>
        <Line points={[cx,cy,rx,ry]} stroke={sc} strokeWidth={1} dash={[4,3]} listening={false}/>
        <KonvaCircle x={cx} y={cy} radius={3} fill={sc} listening={false}/>
        <KonvaText x={(cx+rx)/2+4} y={(cy+ry)/2-12} text={`r=${fmt(r)} u`}             {...TS} fill={lc}/>
        <KonvaText x={cx-32}       y={cy+6}          text={`A≈${fmt(Math.PI*r*r)} u²`} {...TS} fill={lc}/>
      </>}
    </Group>
  }

  if(shape.type==='ellipse') {
    const [x1,y1,x2,y2]=shape.points
    const ecx=(x1+x2)/2,ecy=(y1+y2)/2
    const erx=Math.abs(x2-x1)/2,ery=Math.abs(y2-y1)/2
    return <Group {...gp}>
      <KonvaEllipse x={ecx} y={ecy} radiusX={erx} radiusY={ery} stroke={sc} strokeWidth={shape.sw} dash={shape.dash} fill={shape.fill??(sc+'1a')}/>
      {showDims&&<>
        <KonvaText x={ecx-30} y={ecy-ery-16} text={`rx=${fmt(erx)} ry=${fmt(ery)}`} {...TS} fill={lc}/>
        <KonvaText x={ecx-32} y={ecy+6}      text={`A≈${fmt(Math.PI*erx*ery)} u²`}   {...TS} fill={lc}/>
      </>}
    </Group>
  }

  if(shape.type==='triangle') {
    const [x1,y1,x2,y2,x3,y3]=shape.points
    const pts=shape.points
    const [gcx,gcy]=centroidOf(pts)
    const verts=[[x1,y1],[x2,y2],[x3,y3]]
    const prev=[[x3,y3],[x1,y1],[x2,y2]]
    const next=[[x2,y2],[x3,y3],[x1,y1]]
    const sides=[dist(x1,y1,x2,y2),dist(x2,y2,x3,y3),dist(x3,y3,x1,y1)]
    const angles=[angleBetween(x3,y3,x1,y1,x2,y2),angleBetween(x1,y1,x2,y2,x3,y3),angleBetween(x2,y2,x3,y3,x1,y1)]
    return <Group {...gp}>
      <Line points={pts} closed stroke={sc} strokeWidth={shape.sw} dash={shape.dash} fill={shape.fill??(sc+'1a')}/>
      {showDims&&<>
        {verts.map(([vx,vy],i)=><AngleArc key={i} ax={prev[i][0]} ay={prev[i][1]} vx={vx} vy={vy} bx={next[i][0]} by={next[i][1]} color={sc}/>)}
        {verts.map(([vx,vy],i)=>{const ox=(gcx-vx)*0.3,oy=(gcy-vy)*0.3;return <KonvaText key={i} x={vx+ox-16} y={vy+oy-7} text={`${fmt(angles[i])}°`} {...TS} fill={lc}/>})}
        {verts.map(([vx,vy],i)=>{const [nx,ny]=next[i];const mx=(vx+nx)/2,my2=(vy+ny)/2;const ox=(mx-gcx)*0.2,oy=(my2-gcy)*0.2;return <KonvaText key={i} x={mx+ox-16} y={my2+oy-7} text={`${fmt(sides[i])} u`} {...TS} fill={lc}/>})}
      </>}
    </Group>
  }

  if(shape.type==='polygon') {
    const pts=shape.points
    const [gcx,gcy]=centroidOf(pts)
    return <Group {...gp}>
      <Line points={pts} closed stroke={sc} strokeWidth={shape.sw} dash={shape.dash} fill={shape.fill??(sc+'1a')}/>
      {showDims&&<>
        <KonvaText x={gcx-36} y={gcy-8} text={`P=${fmt(perimeterOf(pts))} u`} {...TS} fill={lc}/>
        <KonvaText x={gcx-36} y={gcy+6} text={`A=${fmt(shoelaceArea(pts))} u²`} {...TS} fill={lc}/>
      </>}
    </Group>
  }

  if(shape.type==='sine') {
    const [x1,y1,x2,y2]=shape.points
    const x=Math.min(x1,x2),y=Math.min(y1,y2)
    const w=Math.abs(x2-x1),h=Math.abs(y2-y1)
    const cycles=shape.cycles??2
    const curve=sampleSine(x,y,w,h,cycles)
    return <Group {...gp}>
      <Line points={curve} stroke={sc} strokeWidth={shape.sw} lineCap="round" hitStrokeWidth={12}/>
      {showDims&&<KonvaText x={x} y={y+h+4} text={`amp=${fmt(h/2)} u · ${cycles} cycle${cycles===1?'':'s'}`} {...TS} fill={lc}/>}
    </Group>
  }

  if(shape.type==='text') {
    const [tx,ty]=shape.points
    // Text is always clickable/draggable, regardless of which geo tool is
    // active — unlike the construction shapes (which only drag in Select
    // mode so they don't fight click-to-place), forcing a tool switch just
    // to edit a label you're looking at is the opposite of "click to edit."
    return <Group
      draggable
      onClick={e=>{e.cancelBubble=true;onSelect(shape.id)}}
      onTap={e=>{e.cancelBubble=true;onSelect(shape.id)}}
      onDragStart={e=>{e.cancelBubble=true;onSelect(shape.id)}}
      onDragEnd={e=>{
        const dx=e.target.x(),dy=e.target.y()
        e.target.x(0);e.target.y(0)
        onDragEnd(shape.id,dx,dy)
      }}
    >
      <KonvaText x={tx} y={ty} rotation={shape.rotation??0} text={shape.text || 'Text'} fontSize={shape.fontSize??18}
        fill={sc} fontFamily={shape.fontFamily||"system-ui, sans-serif"} hitStrokeWidth={8}
        // Konva takes one combined fontStyle string ("bold italic"), not
        // separate weight/style props — these were captured on import
        // (font-weight="700" etc.) but never actually applied here, so
        // bold/italic text from real diagrams rendered as plain text.
        fontStyle={[
          (shape.fontWeight==='700'||shape.fontWeight==='bold')?'bold':'',
          shape.fontStyle==='italic'?'italic':'',
        ].filter(Boolean).join(' ')||'normal'}
        opacity={shape.text ? 1 : 0.4}
      />
    </Group>
  }

  return null
}

export function ShapePreview({inProg,mx,my,color,sw,cycles}) {
  if(!inProg||!inProg.points.length) return null
  const pts=inProg.points
  if(inProg.type==='segment')
    return <Line points={[...pts,mx,my]} stroke={color} strokeWidth={sw} dash={[5,4]} lineCap="round" listening={false}/>
  if(inProg.type==='rect')
    return <Line points={[pts[0],pts[1],mx,pts[1],mx,my,pts[0],my]} closed stroke={color} strokeWidth={sw} dash={[5,4]} fill={color+'18'} listening={false}/>
  if(inProg.type==='circle') {
    const r=dist(pts[0],pts[1],mx,my)
    return <KonvaCircle x={pts[0]} y={pts[1]} radius={r} stroke={color} strokeWidth={sw} dash={[5,4]} fill={color+'18'} listening={false}/>
  }
  if(inProg.type==='ellipse') {
    const ecx=(pts[0]+mx)/2,ecy=(pts[1]+my)/2
    const erx=Math.abs(mx-pts[0])/2,ery=Math.abs(my-pts[1])/2
    return <KonvaEllipse x={ecx} y={ecy} radiusX={erx} radiusY={ery} stroke={color} strokeWidth={sw} dash={[5,4]} fill={color+'18'} listening={false}/>
  }
  if(inProg.type==='triangle') {
    const placed=pts.length/2
    if(placed===1) return <Line points={[...pts,mx,my]} stroke={color} strokeWidth={sw} dash={[5,4]} lineCap="round" listening={false}/>
    return <Group>
      <Line points={pts} stroke={color} strokeWidth={sw} lineCap="round" listening={false}/>
      <Line points={[pts[pts.length-2],pts[pts.length-1],mx,my]} stroke={color} strokeWidth={sw} lineCap="round" listening={false}/>
      <Line points={[mx,my,pts[0],pts[1]]} stroke={color} strokeWidth={sw} dash={[5,4]} listening={false}/>
    </Group>
  }
  if(inProg.type==='polygon') {
    const canClose=pts.length>=6&&dist(pts[0],pts[1],mx,my)<SNAP_DIST
    return <Group>
      <Line points={[...pts,mx,my]} stroke={color} strokeWidth={sw} lineCap="round" listening={false}/>
      {canClose&&<KonvaCircle x={pts[0]} y={pts[1]} radius={10} stroke={color} strokeWidth={2} listening={false}/>}
    </Group>
  }
  if(inProg.type==='sine') {
    const x=Math.min(pts[0],mx),y=Math.min(pts[1],my)
    const w=Math.abs(mx-pts[0]),h=Math.abs(my-pts[1])
    const curve=sampleSine(x,y,w,h,cycles??2)
    return <Line points={curve} stroke={color} strokeWidth={sw} dash={[5,4]} lineCap="round" listening={false}/>
  }
  return null
}

// ─── Snap indicator ─────────────────────────────────────────────────────────

const SNAP_COLORS = {endpoint:'#f97316',midpoint:'#22c55e',center:'#06b6d4',quadrant:'#a855f7',tangent:'#ec4899',grid:'#94a3b8'}
const SNAP_LABELS = {endpoint:'EP',midpoint:'MID',center:'CTR',quadrant:'QD',tangent:'TAN',grid:'GRID'}

export function SnapIndicator({snap, zoom=1}) {
  if(!snap) return null
  const {x,y,type}=snap
  const c=SNAP_COLORS[type]??'#f97316'
  // Screen-space size — without dividing by zoom this becomes a "giant
  // circle" once you zoom in, exactly when snapping matters most.
  const s=7/zoom, sw=1.5/zoom, sw1=1/zoom
  const marker=()=>{
    if(type==='endpoint')
      return <Line points={[x-s,y-s,x+s,y-s,x+s,y+s,x-s,y+s]} closed stroke={c} strokeWidth={sw} listening={false}/>
    if(type==='midpoint')
      return <Line points={[x,y-s,x+s,y+s,x-s,y+s]} closed stroke={c} strokeWidth={sw} listening={false}/>
    if(type==='center')
      return <Group listening={false}>
        <KonvaCircle x={x} y={y} radius={s} stroke={c} strokeWidth={sw}/>
        <Line points={[x-s-3/zoom,y,x+s+3/zoom,y]} stroke={c} strokeWidth={sw1}/>
        <Line points={[x,y-s-3/zoom,x,y+s+3/zoom]} stroke={c} strokeWidth={sw1}/>
      </Group>
    if(type==='quadrant')
      return <KonvaCircle x={x} y={y} radius={s} stroke={c} strokeWidth={sw} listening={false}/>
    if(type==='tangent')
      return <Group listening={false}>
        <KonvaCircle x={x} y={y} radius={s} stroke={c} strokeWidth={sw}/>
        <Line points={[x-s-2/zoom,y-s-2/zoom,x+s+2/zoom,y-s-2/zoom]} stroke={c} strokeWidth={sw1}/>
      </Group>
    return <Line points={[x-s,y,x+s,y,x,y,x,y-s,x,y+s]} stroke={c} strokeWidth={sw1} listening={false}/>
  }
  return <Group listening={false}>
    {marker()}
    <KonvaText x={x+10/zoom} y={y-9/zoom} text={SNAP_LABELS[type]??type} fontSize={9/zoom} fontFamily="monospace" fill={c}/>
  </Group>
}

// ─── Vertex handles ──────────────────────────────────────────────────────────

export function VertexHandles({shape, snapPts, shapes, onUpdate, onSnapChange, darkCanvas, zoom=1}) {
  const handles=getHandles(shape)
  const hFill=darkCanvas?'#0f172a':'#fff'
  // Handle size is screen-space, not world-space — without dividing by zoom,
  // these balloon to huge circles once you zoom in to line things up, which
  // is exactly the situation they're most needed in.
  const r=6/zoom, hit=14/zoom, sw=2/zoom
  return <Group>
    {handles.map((h,i)=>(
      <KonvaCircle key={i} x={h.x} y={h.y} radius={r}
        fill={hFill} stroke="#f97316" strokeWidth={sw}
        draggable hitStrokeWidth={hit}
        onMouseEnter={e=>{e.target.getStage().container().style.cursor='crosshair'}}
        onMouseLeave={e=>{e.target.getStage().container().style.cursor='default'}}
        onDragMove={e=>{
          const pos=e.target.getStage().getRelativePointerPosition()
          const snap=findNearestSnap(pos.x,pos.y,snapPts,shapes)
          onSnapChange(snap)
          // .position(), not .setAbsolutePosition() — snap.x/y are world
          // (diagram) coordinates, and this node's parent Group/Layer has no
          // transform of its own (only the Stage does), so local position
          // already matches world space. setAbsolutePosition expects
          // screen-space and would be wrong at any zoom other than 1.
          if(snap) e.target.position({x:snap.x,y:snap.y})
        }}
        onDragEnd={e=>{
          const {x:nx,y:ny}=e.target.position()
          onSnapChange(null)
          onUpdate(shape.id,h.fn(nx,ny))
        }}
      />
    ))}
  </Group>
}

// A single diamond-shaped handle that scales a triangle/polygon proportionally
// from its centroid — shown in Move mode (alongside whole-shape drag), as the
// counterpart to the per-vertex reshape handles VertexHandles shows in
// Edit-points mode. No snapping (scaling doesn't have a natural "nearest
// point" the way moving a single vertex does).
export function ScaleHandle({shape, onUpdate, darkCanvas, zoom=1}) {
  const h=getScaleHandle(shape)
  if(!h) return null
  const r=6/zoom, hit=14/zoom, sw=2/zoom
  return <KonvaCircle x={h.x} y={h.y} radius={r}
    fill={darkCanvas?'#0f172a':'#fff'} stroke="#22c55e" strokeWidth={sw}
    draggable hitStrokeWidth={hit}
    onMouseEnter={e=>{e.target.getStage().container().style.cursor='nwse-resize'}}
    onMouseLeave={e=>{e.target.getStage().container().style.cursor='default'}}
    onDragMove={e=>{ /* live-resize while dragging, no snap */ }}
    onDragEnd={e=>{
      const {x:nx,y:ny}=e.target.position()
      onUpdate(shape.id,h.fn(nx,ny))
    }}
  />
}

// ─── Grid layer ─────────────────────────────────────────────────────────────

export function GridLayer({width, height, step, darkCanvas}) {
  const s = Math.max(5, Math.round(step))
  // How often to draw a labelled (thicker) line — keep labels ≥ 40 px apart
  const labelEvery = s * Math.ceil(40 / s)

  const gridFaint  = darkCanvas ? 'rgba(148,163,184,0.10)' : 'rgba(148,163,184,0.28)'
  const gridStrong = darkCanvas ? 'rgba(148,163,184,0.22)' : 'rgba(100,116,139,0.40)'
  const axisC      = darkCanvas ? 'rgba(99,102,241,0.55)'  : 'rgba(99,102,241,0.60)'
  const lblC       = darkCanvas ? '#4b5e72'                : '#94a3b8'
  const oriC       = '#6366f1'

  const elems = []

  // Vertical lines
  for (let x = s; x < width; x += s) {
    const major = x % labelEvery === 0
    elems.push(
      <Line key={`v${x}`} points={[x, 0, x, height]}
        stroke={major ? gridStrong : gridFaint}
        strokeWidth={major ? 1 : 0.5} listening={false} />
    )
    if (major)
      elems.push(<KonvaText key={`vl${x}`} x={x + 2} y={3} text={String(x)}
        fontSize={8} fontFamily="monospace" fill={lblC} listening={false} />)
  }

  // Horizontal lines
  for (let y = s; y < height; y += s) {
    const major = y % labelEvery === 0
    elems.push(
      <Line key={`h${y}`} points={[0, y, width, y]}
        stroke={major ? gridStrong : gridFaint}
        strokeWidth={major ? 1 : 0.5} listening={false} />
    )
    if (major)
      elems.push(<KonvaText key={`hl${y}`} x={3} y={y + 2} text={String(y)}
        fontSize={8} fontFamily="monospace" fill={lblC} listening={false} />)
  }

  // Axis lines along top/left edges
  elems.push(<Line key="ax" points={[0, 0, width, 0]} stroke={axisC} strokeWidth={1} listening={false} />)
  elems.push(<Line key="ay" points={[0, 0, 0, height]} stroke={axisC} strokeWidth={1} listening={false} />)

  // Origin marker
  elems.push(<KonvaCircle key="ori" x={0} y={0} radius={5} fill={oriC} listening={false} />)
  elems.push(<KonvaText key="orilbl" x={7} y={4} text="(0,0)"
    fontSize={8} fontFamily="monospace" fill={oriC} listening={false} />)

  return <Layer listening={false}>{elems}</Layer>
}
