import { useState } from 'react'
import { AhaBox, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

const LAYERS=[
  {id:'ui',label:'UI Layer',desc:'Components, views, pages',color:'blue',resp:'Rendering, user interaction, displaying data',noKnow:'Business rules, where data comes from, API details'},
  {id:'logic',label:'Logic Layer',desc:'State management, business rules',color:'purple',resp:'Validating data, transforming it, deciding what to fetch',noKnow:'How things are rendered, HTTP details, SQL'},
  {id:'data',label:'Data Layer',desc:'API calls, local storage, cache',color:'teal',resp:'Fetching, caching, transforming raw API responses',noKnow:'How data is displayed, business rules, UI state'},
]

const DATA_FLOW=[
  {from:'User clicks "Save"',to:'UI Layer',color:'blue'},
  {from:'UI calls saveUser(data)',to:'Logic Layer',color:'purple'},
  {from:'Logic validates + calls api.put("/users/1")',to:'Data Layer',color:'teal'},
  {from:'API returns updated user',to:'Logic Layer (success)',color:'purple'},
  {from:'Logic updates state',to:'UI Layer re-renders',color:'blue'},
]

function PageArchitecture({C}){
  const [selected,setSelected]=useState(null)
  const [activeFlow,setActiveFlow]=useState(-1)
  const colorMap={blue:[C.blueBg,C.blue,C.blueBd],purple:[C.purpleBg,C.purple,C.purpleBd],teal:[C.tealBg,C.teal,C.tealBd]}

  const animate=()=>{
    setActiveFlow(0)
    DATA_FLOW.forEach((_,i)=>setTimeout(()=>setActiveFlow(i),i*600))
    setTimeout(()=>setActiveFlow(-1),DATA_FLOW.length*600+400)
  }

  const sel=selected?LAYERS.find(l=>l.id===selected):null

  return<>
    <Tag label="Lesson 18 — Architecture" color="teal"/>
    <Heading>Organising large systems: separation of concerns</Heading>
    <Para>As apps grow, mixing UI, business logic, and data access in the same file creates code that is impossible to test, debug, or change. Architecture means splitting responsibilities so each layer only knows what it needs to.</Para>
    <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:10}}>
      {LAYERS.map((layer,i)=>{
        const [bg,tc,bd]=colorMap[layer.color]
        const isSel=selected===layer.id
        return<div key={layer.id} onClick={()=>setSelected(isSel?null:layer.id)} style={{background:isSel?bg:C.surface2,border:`0.5px solid ${isSel?bd:C.border}`,borderRadius:10,padding:'10px 14px',cursor:'pointer',transition:'all .15s'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div>
              <span style={{fontSize:13,fontWeight:500,color:isSel?tc:C.text}}>{layer.label}</span>
              <span style={{fontSize:11,color:C.muted,marginLeft:8}}>{layer.desc}</span>
            </div>
            <span style={{fontSize:10,color:C.hint}}>tap for details</span>
          </div>
          {isSel&&<div style={{marginTop:8,display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
            <div style={{background:C.greenBg,borderRadius:6,padding:'6px 10px'}}>
              <div style={{fontSize:10,color:C.green,fontWeight:500,marginBottom:3}}>Responsible for</div>
              <div style={{fontSize:11,color:C.green}}>{layer.resp}</div>
            </div>
            <div style={{background:C.redBg,borderRadius:6,padding:'6px 10px'}}>
              <div style={{fontSize:10,color:C.red,fontWeight:500,marginBottom:3}}>Should NOT know about</div>
              <div style={{fontSize:11,color:C.red}}>{layer.noKnow}</div>
            </div>
          </div>}
        </div>
      })}
    </div>
    <div style={{marginBottom:10}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6}}>
        <div style={{fontSize:11,color:C.hint}}>Data flow through layers — click to animate</div>
        <button onClick={animate} style={{fontSize:11,padding:'3px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.muted,cursor:'pointer'}}>▶ Animate</button>
      </div>
      {DATA_FLOW.map((step,i)=>{
        const [bg,tc]=colorMap[step.color]
        const isActive=activeFlow===i
        return<div key={i} style={{display:'flex',gap:8,alignItems:'center',padding:'5px 8px',borderRadius:6,marginBottom:3,background:isActive?bg:C.surface2,border:`0.5px solid ${isActive?tc:C.border}`,transition:'all .2s'}}>
          <span style={{fontSize:10,fontWeight:500,color:isActive?tc:C.hint,minWidth:14}}>{i+1}</span>
          <span style={{fontSize:11,color:isActive?tc:C.muted,flex:1}}>{step.from}</span>
          <span style={{fontSize:10,color:isActive?tc:C.hint}}>→ {step.to}</span>
        </div>
      })}
    </div>
    <AhaBox title="Separation of concerns = survivable change">
      When your API endpoint changes, only the data layer needs updating — the UI and logic are untouched. When your design system changes, only the UI layer changes. When business rules change, only the logic layer changes. Each layer is independently testable, replaceable, and comprehensible. This is what "maintainable code" actually means.
    </AhaBox>
  </>
}

const PAGES=[PageArchitecture]
const PAGE_LABELS=['App layers']
export default function WebLesson18_Architecture({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
