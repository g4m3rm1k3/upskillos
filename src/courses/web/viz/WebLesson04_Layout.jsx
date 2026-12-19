import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

function PageBoxModel({C}){
  const [m,setM]=useState(16),[p,setP]=useState(16),[b,setB]=useState(2),[showBox,setShowBox]=useState(true)
  const inner=120,W=inner+p*2+b*2,outer=W+m*2
  return<>
    <Tag label="Lesson 4 — Box model" color="blue"/>
    <Heading>Every element is a box inside a box inside a box</Heading>
    <Para>The box model is CSS's fundamental layout unit. Every element occupies a rectangular area made of four layers. Drag the sliders to see each layer.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:10}}>
      <div>
        {[{label:'margin',val:m,set:setM,color:C.amber,max:40},{label:'padding',val:p,set:setP,color:C.teal,max:40},{label:'border',val:b,set:setB,color:C.purple,max:12}].map(s=>(
          <div key={s.label} style={{marginBottom:8}}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:3}}>
              <span style={{fontSize:12,color:s.color,fontWeight:500}}>{s.label}</span>
              <span style={{fontFamily:'monospace',fontSize:12,color:s.color}}>{s.val}px</span>
            </div>
            <input type="range" min={0} max={s.max} step={2} value={s.val} onChange={e=>s.set(+e.target.value)} style={{width:'100%'}}/>
          </div>
        ))}
        <div style={{marginTop:8,background:C.surface2,borderRadius:6,padding:'8px 10px',fontFamily:'monospace',fontSize:11,color:C.text,lineHeight:2}}>
          Total width: {outer}px<br/>
          Content: {inner}px<br/>
          + padding×2: +{p*2}px<br/>
          + border×2: +{b*2}px<br/>
          + margin×2: +{m*2}px
        </div>
      </div>
      <div style={{display:'flex',alignItems:'center',justifyContent:'center'}}>
        <div style={{position:'relative',display:'inline-block'}}>
          {showBox&&<div style={{position:'absolute',inset:0,background:C.amberBg,border:`1px dashed ${C.amber}`,borderRadius:4}}/>}
          <div style={{position:'relative',margin:m,border:`${b}px solid ${C.purple}`,padding:p,background:C.tealBg,width:inner,boxSizing:'content-box'}}>
            <div style={{background:C.blueBg,border:`0.5px solid ${C.blue}`,height:40,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:C.blue,borderRadius:4}}>content</div>
            {showBox&&<>
              <div style={{position:'absolute',top:-b-p,left:-b-p,right:-b-p,bottom:-b-p,border:`1px dashed ${C.teal}`,pointerEvents:'none',borderRadius:2}}/>
            </>}
          </div>
        </div>
      </div>
    </div>
    <div style={{display:'flex',gap:8,marginBottom:10,flexWrap:'wrap'}}>
      {[{label:'margin (orange)',desc:'Space OUTSIDE the border. Pushes other elements away. Transparent — shows parent background. Can collapse between siblings.'},
        {label:'border',desc:'The visible edge. Adds to the total size by default (box-sizing: content-box).'},
        {label:'padding (teal)',desc:'Space INSIDE the border. Between content and the edge. Takes background color of the element.'},
        {label:'content (blue)',desc:'Where text and child elements actually live. Width/height properties set this zone.'},
      ].map((x,i)=><div key={i} style={{background:C.surface2,borderRadius:7,padding:'7px 10px',fontSize:11,color:C.muted,flex:'1 1 180px'}}><strong style={{fontWeight:500,color:C.text,display:'block',marginBottom:2}}>{x.label}</strong>{x.desc}</div>)}
    </div>
    <Callout color="amber" title="box-sizing: border-box is almost always what you want">
      By default, width/height sets the content area — padding and border add on top. With box-sizing: border-box, width includes padding and border. So a 200px element stays 200px regardless of padding. Almost every CSS reset includes {'* { box-sizing: border-box }'} for this reason.
    </Callout>
  </>
}

function PageFlex({C}){
  const [justify,setJustify]=useState('flex-start')
  const [align,setAlign]=useState('stretch')
  const [dir,setDir]=useState('row')
  const [wrap,setWrap]=useState('nowrap')
  const [gap,setGap]=useState(8)
  const items=[{h:40},{h:60},{h:50},{h:44},{h:55}]
  const justifyOpts=['flex-start','center','flex-end','space-between','space-around','space-evenly']
  const alignOpts=['stretch','flex-start','center','flex-end','baseline']
  return<>
    <Tag label="Lesson 4 — Flexbox" color="amber"/>
    <Heading>Flexbox: the browser solves layout constraints for you</Heading>
    <Para>Flexbox is a constraint system. You declare rules — "put these items in a row, centre them, with space between" — and the browser solves the geometry. You don't calculate positions. Change the controls and watch the layout recalculate.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {[{label:'flex-direction',val:dir,set:setDir,opts:['row','row-reverse','column','column-reverse']},
          {label:'justify-content',val:justify,set:setJustify,opts:justifyOpts},
          {label:'align-items',val:align,set:setAlign,opts:alignOpts},
          {label:'flex-wrap',val:wrap,set:setWrap,opts:['nowrap','wrap']},
        ].map(ctrl=>(
          <div key={ctrl.label}>
            <div style={{fontSize:11,color:C.hint,marginBottom:3,fontFamily:'monospace'}}>{ctrl.label}</div>
            <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
              {ctrl.opts.map(o=><button key={o} onClick={()=>ctrl.set(o)} style={{fontSize:10,padding:'3px 7px',borderRadius:5,cursor:'pointer',border:`0.5px solid ${ctrl.val===o?C.blueBd:C.border}`,background:ctrl.val===o?C.blueBg:'transparent',color:ctrl.val===o?C.blue:C.hint}}>{o}</button>)}
            </div>
          </div>
        ))}
        <div>
          <div style={{fontSize:11,color:C.hint,marginBottom:3,fontFamily:'monospace'}}>gap: {gap}px</div>
          <input type="range" min={0} max={24} step={4} value={gap} onChange={e=>setGap(+e.target.value)} style={{width:'100%'}}/>
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>LIVE RESULT</div>
        <div style={{background:C.surface2,border:`1px dashed ${C.border}`,borderRadius:8,padding:8,minHeight:140,display:'flex',flexDirection:dir,justifyContent:justify,alignItems:align,flexWrap:wrap,gap}}>
          {items.map((item,i)=>(
            <div key={i} style={{background:C.blue,borderRadius:5,width:dir.includes('column')?'auto':40,height:item.h,minWidth:dir.includes('column')?40:undefined,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#fff',fontWeight:500}}>{i+1}</div>
          ))}
        </div>
        <div style={{marginTop:8,background:C.surface2,borderRadius:6,padding:'6px 10px',fontFamily:'monospace',fontSize:11,color:C.text,lineHeight:1.7}}>
          {`.container {\n  display: flex;\n  flex-direction: ${dir};\n  justify-content: ${justify};\n  align-items: ${align};\n  flex-wrap: ${wrap};\n  gap: ${gap}px;\n}`}
        </div>
      </div>
    </div>
    <AhaBox title="justify-content vs align-items — the axis trick">
      justify-content controls the main axis (the direction flex is going). align-items controls the cross axis (perpendicular). In a row: justify is left-right, align is up-down. In a column: justify is up-down, align is left-right. The axes flip when direction flips.
    </AhaBox>
  </>
}

function PageGrid({C}){
  const [cols,setCols]=useState('1fr 1fr 1fr')
  const [rows,setRows]=useState('auto auto')
  const [gapV,setGapV]=useState(8),[gapH,setGapH]=useState(8)
  const presets=[
    {label:'3 equal cols','cols':'1fr 1fr 1fr','rows':'auto'},
    {label:'Sidebar layout','cols':'200px 1fr','rows':'auto'},
    {label:'Holy grail','cols':'160px 1fr 160px','rows':'60px 1fr 40px'},
    {label:'Card grid','cols':'repeat(3, 1fr)','rows':'auto auto'},
  ]
  const itemCount=6
  return<>
    <Tag label="Lesson 4 — Grid" color="purple"/>
    <Heading>Grid: two-dimensional layout control</Heading>
    <Para>CSS Grid controls rows AND columns simultaneously. Use it when you need precise two-dimensional placement — dashboards, page layouts, card grids.</Para>
    <div style={{display:'flex',gap:5,marginBottom:10,flexWrap:'wrap'}}>
      {presets.map(p=><button key={p.label} onClick={()=>{setCols(p.cols);setRows(p.rows)}} style={{fontSize:11,padding:'4px 10px',borderRadius:6,cursor:'pointer',border:`0.5px solid ${C.border}`,background:C.surface2,color:C.muted}}>{p.label}</button>)}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {[{label:'grid-template-columns',val:cols,set:setCols},{label:'grid-template-rows',val:rows,set:setRows}].map(ctrl=>(
          <div key={ctrl.label}>
            <div style={{fontSize:11,color:C.hint,marginBottom:3,fontFamily:'monospace'}}>{ctrl.label}</div>
            <input value={ctrl.val} onChange={e=>ctrl.set(e.target.value)} style={{width:'100%',fontFamily:'monospace',fontSize:11,padding:'5px 8px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text}}/>
          </div>
        ))}
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
          {[{label:'column-gap',val:gapH,set:setGapH},{label:'row-gap',val:gapV,set:setGapV}].map(ctrl=>(
            <div key={ctrl.label}>
              <div style={{fontSize:10,color:C.hint,marginBottom:2,fontFamily:'monospace'}}>{ctrl.label}: {ctrl.val}px</div>
              <input type="range" min={0} max={24} step={4} value={ctrl.val} onChange={e=>ctrl.set(+e.target.value)} style={{width:'100%'}}/>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>LIVE RESULT</div>
        <div style={{background:C.surface2,border:`1px dashed ${C.border}`,borderRadius:8,padding:8,display:'grid',gridTemplateColumns:cols,gridTemplateRows:rows,columnGap:gapH,rowGap:gapV,minHeight:120}}>
          {Array.from({length:itemCount},(_,i)=>(
            <div key={i} style={{background:C.purple,borderRadius:5,height:36,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,color:'#fff',fontWeight:500}}>{i+1}</div>
          ))}
        </div>
      </div>
    </div>
    <Callout color="amber" title="1fr means 'one fraction of available space'">
      fr is a grid-only unit. 1fr 1fr 1fr splits the space into three equal columns. 200px 1fr gives a fixed sidebar and a flexible main area that takes all remaining space. You cannot use fr in flexbox — it only exists in grid.
    </Callout>
    <Callout color="blue" title="When to use Flex vs Grid">
      Flex is one-dimensional: items in a row or column. Grid is two-dimensional: rows and columns simultaneously. Use Flex for navigation bars, button groups, centering one item. Use Grid for page layout, card grids, anything that needs rows AND columns to align.
    </Callout>
  </>
}

const PAGES=[PageBoxModel,PageFlex,PageGrid]
const PAGE_LABELS=['Box model','Flexbox','Grid']
export default function WebLesson04_Layout({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
