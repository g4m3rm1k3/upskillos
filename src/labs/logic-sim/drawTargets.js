import { CELL, COMP_DEFS } from "./Breadboard.js"

export function drawTargets(ctx,st,holes,tx,ty) {
  ctx.save()
  const {part,wire} = st.guide || {}
  if (part) {
    const def = COMP_DEFS[part.type]
    ctx.fillStyle="rgba(2,132,199,.18)"
    ctx.strokeStyle="#0369a1"
    ctx.lineWidth=3
    ctx.setLineDash([6,3])
    ctx.fillRect(tx(part.x),ty(part.y),def.w*CELL,def.h*CELL)
    ctx.strokeRect(tx(part.x),ty(part.y),def.w*CELL,def.h*CELL)
    ctx.setLineDash([])
    for (const p of def.pins) {
      ctx.beginPath();ctx.arc(tx(part.x+p.x+.5),ty(part.y+p.y+.5),8,0,Math.PI*2);ctx.stroke()
    }
  }
  if (wire) {
    const [a,b] = [wire.h1,wire.h2].map(id=>holes.find(h=>h.id===id))
    if (a && b) {
      ctx.strokeStyle="#0369a1"
      ctx.lineWidth=3
      ctx.setLineDash([4,4])
      ctx.beginPath();ctx.moveTo(tx(a.x+.5),ty(a.y+.5));ctx.lineTo(tx(b.x+.5),ty(b.y+.5));ctx.stroke()
      ctx.setLineDash([])
      for (const h of [a,b]) {
        ctx.beginPath();ctx.arc(tx(h.x+.5),ty(h.y+.5),10,0,Math.PI*2);ctx.stroke()
      }
    }
  }
  ctx.restore()
}
