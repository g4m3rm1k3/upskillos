// Draws the drone, its path and the mission on a canvas.
import { SCENE_COLORS } from '../../utils/themeTokens.js'
import { vmag, vsub } from './vectors.js'

// ── Canvas renderer ──────────────────────────────────────────────────
export function drawScene(canvas, lesson, frames, playhead) {
  if(!canvas) return
  const ctx = canvas.getContext('2d')
  const W = canvas.width, H = canvas.height
  const m = lesson.mission
  const accent = SCENE_COLORS[lesson.hue]

  ctx.fillStyle = '#03080f'
  ctx.fillRect(0,0,W,H)
  ctx.strokeStyle = '#0a1525'
  ctx.lineWidth = 1
  for(let x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  for(let y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}

  if(m.pathLine){
    const {from,to}=m.pathLine
    ctx.strokeStyle=accent+'28'; ctx.lineWidth=2; ctx.setLineDash([6,6])
    ctx.beginPath(); ctx.moveTo(from[0],from[1]); ctx.lineTo(to[0],to[1]); ctx.stroke()
    ctx.setLineDash([])
    ctx.font='9px monospace'; ctx.fillStyle=accent+'44'
    ctx.fillText('ideal path',from[0]+4,from[1]-6)
  }
  if(m.speedRing){
    const {c,r}=m.speedRing
    ctx.strokeStyle=accent+'33'; ctx.lineWidth=1; ctx.setLineDash([4,4])
    ctx.beginPath(); ctx.arc(c[0],c[1],r,0,Math.PI*2); ctx.stroke()
    ctx.setLineDash([])
    ctx.font='9px monospace'; ctx.fillStyle=accent+'44'
    ctx.fillText('200-unit ring',c[0]+r+4,c[1])
  }

  ;(m.obs||[]).forEach(ob=>{
    ctx.fillStyle='#0d1820'
    ctx.fillRect(ob.x,ob.y,ob.w,ob.h)
    ctx.strokeStyle='#2a4a5a'; ctx.lineWidth=1
    ctx.strokeRect(ob.x,ob.y,ob.w,ob.h)
    ctx.fillStyle='#ff445512'
    for(let i=-ob.h;i<ob.w+ob.h;i+=14){
      ctx.beginPath()
      ctx.moveTo(ob.x+i,ob.y); ctx.lineTo(ob.x+i+10,ob.y)
      ctx.lineTo(ob.x+i+10+ob.h,ob.y+ob.h); ctx.lineTo(ob.x+i+ob.h,ob.y+ob.h)
      ctx.closePath(); ctx.fill()
    }
  })

  ;(m.wps||[]).forEach((wp,i)=>{
    const reached=frames.length>0&&frames.slice(0,playhead+1).some(f=>vmag(vsub(f.pos,wp))<45)
    ctx.strokeStyle=reached?'#44ff8866':accent; ctx.lineWidth=1.5
    ctx.fillStyle=reached?'#44ff8522':accent+'33'
    ctx.beginPath(); ctx.arc(wp[0],wp[1],22,0,Math.PI*2); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(wp[0],wp[1],8,0,Math.PI*2); ctx.stroke()
    ctx.font='bold 10px monospace'; ctx.fillStyle=reached?'#44ff88':accent
    ctx.textAlign='center'; ctx.textBaseline='middle'
    ctx.fillText(reached?'✓':`WP${i+1}`,wp[0],wp[1])
    ctx.textAlign='left'; ctx.textBaseline='alphabetic'
  })

  if(frames.length>1){
    const trail=frames.slice(0,playhead+1)
    ctx.strokeStyle=accent+'55'; ctx.lineWidth=1.5
    ctx.beginPath()
    trail.forEach((f,i)=>i===0?ctx.moveTo(f.pos[0],f.pos[1]):ctx.lineTo(f.pos[0],f.pos[1]))
    ctx.stroke()
  }

  const frame=frames[Math.min(playhead,frames.length-1)]||{pos:m.startPos,theta:m.startTheta||0}
  const [px,py]=frame.pos
  const th=frame.theta

  if(playhead>3&&playhead<frames.length){
    const pf=frames[Math.max(0,playhead-3)]
    const vel=vsub(frame.pos,pf.pos)
    if(vmag(vel)>0.5){
      ctx.strokeStyle='#cc44ff'; ctx.lineWidth=1.5
      ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(px+vel[0]*4,py+vel[1]*4); ctx.stroke()
      ctx.font='8px monospace'; ctx.fillStyle='#cc44ff'
      ctx.fillText('v',px+vel[0]*4+3,py+vel[1]*4)
    }
  }

  ctx.save()
  ctx.translate(px,py)
  ctx.rotate(th+Math.PI/2)
  ;[[-10,-10],[10,-10],[-10,10],[10,10]].forEach(([rx,ry])=>{
    const g=ctx.createRadialGradient(rx,ry,0,rx,ry,9)
    g.addColorStop(0,accent+'44'); g.addColorStop(1,'transparent')
    ctx.fillStyle=g
    ctx.beginPath(); ctx.arc(rx,ry,9,0,Math.PI*2); ctx.fill()
  })
  ctx.strokeStyle='#1a4050'; ctx.lineWidth=2
  ;[[-10,-10],[10,-10],[-10,10],[10,10]].forEach(([rx,ry])=>{
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(rx,ry); ctx.stroke()
    ctx.strokeStyle='#1a5060'; ctx.lineWidth=1
    ctx.beginPath(); ctx.arc(rx,ry,6,0,Math.PI*2); ctx.stroke()
    ctx.strokeStyle='#1a4050'; ctx.lineWidth=2
  })
  ctx.fillStyle='#152535'; ctx.strokeStyle=accent; ctx.lineWidth=1.5
  ctx.beginPath(); ctx.moveTo(0,-10); ctx.lineTo(8,6); ctx.lineTo(0,2); ctx.lineTo(-8,6)
  ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle='#ffe040'
  ctx.beginPath(); ctx.arc(0,-10,3,0,Math.PI*2); ctx.fill()
  ctx.restore()

  ctx.strokeStyle='#4dd0ff44'; ctx.lineWidth=1
  ctx.beginPath(); ctx.arc(m.startPos[0],m.startPos[1],5,0,Math.PI*2); ctx.stroke()
  ctx.font='9px monospace'; ctx.fillStyle='#4dd0ff44'
  ctx.fillText('START',m.startPos[0]+8,m.startPos[1]+4)
}
