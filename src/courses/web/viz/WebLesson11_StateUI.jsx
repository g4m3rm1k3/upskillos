import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

function PageStateUI({C}){
  const [state,setState]=useState({count:0,filter:'all',darkMode:false,user:null,loading:false})
  const [flash,setFlash]=useState(null)
  const update=(key,val)=>{setState(s=>({...s,[key]:val}));setFlash(key);setTimeout(()=>setFlash(null),600)}

  const items=[{id:1,text:'Buy milk',done:true},{id:2,text:'Write code',done:false},{id:3,text:'Exercise',done:false}]
  const filtered=state.filter==='all'?items:state.filter==='done'?items.filter(i=>i.done):items.filter(i=>!i.done)

  return<>
    <Tag label="Lesson 11 — State drives UI" color="blue"/>
    <Heading>UI is a function of state — change state, UI updates automatically</Heading>
    <Para>The core idea: your UI should always reflect the current state. You never manually update individual elements — you update state, and the UI re-renders to match. This is the model behind every modern framework.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>STATE OBJECT (change these)</div>
        <div style={{background:C.surface2,borderRadius:8,padding:'10px 12px',marginBottom:8}}>
          {Object.entries(state).map(([k,v])=>(
            <div key={k} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:6,padding:'4px 8px',borderRadius:5,background:flash===k?C.amberBg:'transparent',border:`0.5px solid ${flash===k?C.amberBd:'transparent'}`,transition:'all .15s'}}>
              <span style={{fontFamily:'monospace',fontSize:11,color:C.muted}}>{k}:</span>
              <span style={{fontFamily:'monospace',fontSize:11,color:C.amber,maxWidth:120,textAlign:'right',overflow:'hidden',textOverflow:'ellipsis'}}>{JSON.stringify(v)}</span>
            </div>
          ))}
        </div>
        <div style={{display:'flex',flexDirection:'column',gap:5}}>
          <button onClick={()=>update('count',state.count+1)} style={{fontSize:11,padding:'5px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>count + 1</button>
          <div style={{display:'flex',gap:4}}>
            {['all','done','active'].map(f=><button key={f} onClick={()=>update('filter',f)} style={{flex:1,fontSize:11,padding:'4px',borderRadius:5,border:`0.5px solid ${state.filter===f?C.blueBd:C.border}`,background:state.filter===f?C.blueBg:'transparent',color:state.filter===f?C.blue:C.hint,cursor:'pointer'}}>{f}</button>)}
          </div>
          <button onClick={()=>update('darkMode',!state.darkMode)} style={{fontSize:11,padding:'5px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>toggle darkMode</button>
          <button onClick={()=>update('user',state.user?null:{name:'Alice',role:'admin'})} style={{fontSize:11,padding:'5px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>toggle user (logged in/out)</button>
          <button onClick={()=>{update('loading',true);setTimeout(()=>update('loading',false),1500)}} style={{fontSize:11,padding:'5px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>simulate loading</button>
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>RENDERED UI (reflects state)</div>
        <div style={{background:state.darkMode?'#1e293b':'#ffffff',border:`0.5px solid ${C.border}`,borderRadius:8,padding:'12px',minHeight:200,transition:'background .3s'}}>
          {state.loading?<div style={{display:'flex',alignItems:'center',gap:8,color:C.amber,fontSize:12}}><div style={{width:14,height:14,borderRadius:'50%',border:`2px solid ${C.amber}`,borderTopColor:'transparent',animation:'spin 1s linear infinite'}}/> Loading...</div>:<>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
              <span style={{fontFamily:'monospace',fontSize:14,fontWeight:500,color:state.darkMode?'#e2e8f0':'#1e293b'}}>count: {state.count}</span>
              {state.user&&<span style={{fontSize:11,padding:'2px 8px',borderRadius:10,background:C.greenBg,color:C.green}}>{state.user.name} ({state.user.role})</span>}
              {!state.user&&<span style={{fontSize:11,color:C.hint}}>Not logged in</span>}
            </div>
            <div style={{display:'flex',gap:4,marginBottom:8}}>
              {['all','done','active'].map(f=><span key={f} style={{fontSize:10,padding:'2px 8px',borderRadius:10,background:state.filter===f?(state.darkMode?C.blueBg:C.blueBg):'transparent',color:state.filter===f?C.blue:(state.darkMode?'#94a3b8':'#64748b'),border:`0.5px solid ${state.filter===f?C.blue:'transparent'}`}}>{f}</span>)}
            </div>
            {filtered.map(item=><div key={item.id} style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:item.done?(state.darkMode?'#475569':'#94a3b8'):(state.darkMode?'#e2e8f0':'#1e293b'),textDecoration:item.done?'line-through':'none',marginBottom:4}}>
              <div style={{width:12,height:12,borderRadius:3,background:item.done?C.green:C.hint,flexShrink:0}}/>
              {item.text}
            </div>)}
            {filtered.length===0&&<div style={{fontSize:11,color:C.hint,fontStyle:'italic'}}>No {state.filter} items</div>}
          </>}
        </div>
      </div>
    </div>
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    <AhaBox title="UI = f(state) is the most important idea in modern web development">
      Every change you make to the state object immediately re-renders the UI to match. You never say "find that element and change its text" — you say "the state is now X" and the UI figures itself out. This makes large UIs predictable: if the UI looks wrong, the state is wrong. Debug the state, not the DOM.
    </AhaBox>
    <Callout color="amber" title="This is exactly what React, Vue, and Svelte implement">
      These frameworks formalise the UI = f(state) pattern. They track when state changes, compute the new UI, and update only the parts of the DOM that changed. You write the state and what the UI should look like given that state — the framework handles the rest.
    </Callout>
  </>
}

const PAGES=[PageStateUI]
const PAGE_LABELS=['State drives UI']
export default function WebLesson11_StateUI({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
