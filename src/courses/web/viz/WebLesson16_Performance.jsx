import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

function PageRenderPipeline({C}){
  const [changes,setChanges]=useState([])
  const add=(type,cost,desc)=>setChanges(c=>[{type,cost,desc,id:Date.now()+Math.random()},...c].slice(0,8))

  const ops=[
    {label:'Change color (no layout)',fn:()=>add('paint','~0.1ms','color change → repaint only — fast, no layout recalc'),color:C.green},
    {label:'Change opacity (GPU)',fn:()=>add('composite','~0.01ms','opacity → GPU composited — fastest possible change'),color:C.teal},
    {label:'Change width (layout)',fn:()=>add('layout','~5-20ms','width change → full layout recalc → repaint → composite'),color:C.red},
    {label:'Read offsetHeight',fn:()=>add('forced','~10ms','reading layout property forces synchronous reflow — avoid in loops'),color:C.amber},
    {label:'Animate with transform',fn:()=>add('composite','~0.01ms','transform is GPU composited — use instead of top/left'),color:C.teal},
  ]

  const costColors={composite:C.teal,paint:C.green,layout:C.red,forced:C.amber}

  return<>
    <Tag label="Lesson 16 — Performance" color="red"/>
    <Heading>Not all DOM changes cost the same — some trigger full layout recalc</Heading>
    <Para>The browser renders in a pipeline: Layout → Paint → Composite. Changing a property that affects layout (width, height, margin) forces the browser to restart from the beginning. Changing only paint properties (color, background) skips layout. Composite-only changes (transform, opacity) skip both.</Para>
    <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:10}}>
      {ops.map((op,i)=><button key={i} onClick={op.fn} style={{fontSize:11,padding:'5px 12px',borderRadius:7,cursor:'pointer',border:`0.5px solid ${op.color}22`,background:op.color+'11',color:op.color}}>{op.label}</button>)}
    </div>
    <div style={{marginBottom:10}}>
      <div style={{display:'flex',gap:4,marginBottom:4}}>
        {['Layout','Paint','Composite'].map((stage,i)=>(
          <div key={stage} style={{flex:1,padding:'6px 4px',textAlign:'center',borderRadius:6,background:i===0?C.redBg:i===1?C.greenBg:C.tealBg,border:`0.5px solid ${i===0?C.redBd:i===1?C.greenBd:C.tealBd}`}}>
            <div style={{fontSize:10,fontWeight:500,color:i===0?C.red:i===1?C.green:C.teal}}>Stage {i+1}</div>
            <div style={{fontSize:11,color:i===0?C.red:i===1?C.green:C.teal}}>{stage}</div>
          </div>
        ))}
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:4}}>
        {changes.map(ch=><div key={ch.id} style={{display:'flex',gap:8,background:C.surface2,borderRadius:6,padding:'6px 10px',alignItems:'center'}}>
          <span style={{fontSize:10,padding:'1px 6px',borderRadius:4,background:costColors[ch.type]+'22',color:costColors[ch.type],minWidth:60,textAlign:'center',fontWeight:500}}>{ch.cost}</span>
          <span style={{fontSize:11,color:C.muted,flex:1}}>{ch.desc}</span>
        </div>)}
        {changes.length===0&&<div style={{fontSize:11,color:C.hint,padding:'8px 0'}}>Click an operation above...</div>}
      </div>
    </div>
    <AhaBox title="The GPU compositing trick">
      The browser can hand off certain operations to the GPU: transform (translate, scale, rotate) and opacity. GPU changes happen outside the main thread — they never block JavaScript or cause layout recalc. Animating transform: translateX() is up to 60× faster than animating left: for the same visual result. Always prefer transform and opacity for animations.
    </AhaBox>
    <Callout color="amber" title="Reading layout properties forces a synchronous reflow">
      Reading offsetHeight, clientWidth, getBoundingClientRect() inside a loop that also writes layout properties (width, height) forces the browser to recalculate layout synchronously for each read. This is called "layout thrashing" and is one of the most common performance killers. Batch all reads before all writes.
    </Callout>
  </>
}

const PAGES=[PageRenderPipeline]
const PAGE_LABELS=['Render pipeline']
export default function WebLesson16_Performance({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
