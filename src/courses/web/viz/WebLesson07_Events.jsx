import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag, WarnBox } from '../../../components/viz/PagedViz.jsx'

function PageEventPipeline({C}){
  const [log,setLog]=useState([])
  const [stage,setStage]=useState(null)
  const addLog=(msg,color)=>setLog(l=>[{msg,color,id:Date.now()+Math.random()},...l].slice(0,8))

  const handleClick=e=>{
    setStage('event'); setTimeout(()=>setStage('handler'),300); setTimeout(()=>setStage('dom'),700); setTimeout(()=>setStage(null),1400)
    addLog(`click at (${e.clientX}, ${e.clientY})`,C.amber)
    addLog(`→ handler runs`,C.blue)
    addLog(`→ DOM updated`,C.green)
  }
  const handleInput=e=>addLog(`input: "${e.target.value}"`,C.purple)
  const handleKey=e=>addLog(`keydown: "${e.key}"`,C.teal)

  const stages=[
    {id:'event',label:'Event fires',desc:'User does something (click, keypress, scroll). Browser creates an event object with details.'},
    {id:'handler',label:'Handler runs',desc:'The function attached via addEventListener is called with the event object as its argument.'},
    {id:'dom',label:'DOM updates',desc:'The handler changes state and/or updates the DOM. The browser re-renders.'},
  ]

  return<>
    <Tag label="Lesson 7 — Events" color="blue"/>
    <Heading>Programs react to events — not run top to bottom</Heading>
    <Para>After a page loads, JavaScript does nothing until something happens. Events are the signals that trigger your code. Every interaction — every click, keypress, form submission — fires an event that your handlers respond to.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>INTERACT WITH THESE</div>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>
          <button onClick={handleClick} style={{padding:'12px',borderRadius:8,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',fontSize:13,fontWeight:500}}>Click me</button>
          <input onInput={handleInput} onKeyDown={handleKey} placeholder="Type something..." style={{padding:'8px 12px',borderRadius:8,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:12}}/>
        </div>
        <div style={{marginTop:10}}>
          <div style={{fontSize:10,color:C.hint,marginBottom:4}}>EVENT PIPELINE</div>
          {stages.map(s=>(
            <div key={s.id} style={{display:'flex',gap:8,alignItems:'flex-start',padding:'6px 8px',borderRadius:6,marginBottom:4,background:stage===s.id?C.amberBg:C.surface2,border:`0.5px solid ${stage===s.id?C.amberBd:C.border}`,transition:'all .2s'}}>
              <div style={{width:8,height:8,borderRadius:'50%',marginTop:4,background:stage===s.id?C.amber:C.hint,flexShrink:0,transition:'background .2s'}}/>
              <div>
                <div style={{fontSize:12,fontWeight:500,color:stage===s.id?C.amber:C.text}}>{s.label}</div>
                <div style={{fontSize:11,color:C.muted,lineHeight:1.4}}>{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:4}}>EVENT LOG</div>
        <div style={{background:C.surface2,borderRadius:8,padding:'8px',minHeight:200,fontFamily:'monospace',fontSize:11}}>
          {log.length===0&&<div style={{color:C.hint,padding:'4px 0'}}>No events yet...</div>}
          {log.map(entry=>(
            <div key={entry.id} style={{color:entry.color,marginBottom:3,lineHeight:1.4}}>{entry.msg}</div>
          ))}
        </div>
      </div>
    </div>
    <AhaBox title="The paradigm shift: from sequential to reactive">
      Traditional code runs line by line, top to bottom. Event-driven code waits. It says: "when the user clicks this, run that function." The code does not know or care when events happen — it just describes what to do when they do. This reactive pattern is the foundation of all interactive software.
    </AhaBox>
  </>
}

function PageBubbling({C}){
  const [log,setLog]=useState([])
  const [stopProp,setStopProp]=useState(false)
  const add=(who)=>setLog(l=>[who,...l].slice(0,10))

  const outerClick=e=>{if(!stopProp)add('outer div')}
  const middleClick=e=>{add('middle div');if(stopProp)e.stopPropagation()}
  const innerClick=e=>{add('inner button');if(stopProp)e.stopPropagation()}

  return<>
    <Tag label="Lesson 7 — Bubbling" color="amber"/>
    <Heading>Events bubble up the tree — every ancestor gets notified</Heading>
    <Para>When you click an element, the event fires on that element, then its parent, then its grandparent, all the way to the document root. This is called bubbling. Click the inner button and watch which handlers fire.</Para>
    <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:10}}>
      <button onClick={()=>setStopProp(!stopProp)} style={{fontSize:12,padding:'5px 12px',borderRadius:7,cursor:'pointer',border:`0.5px solid ${stopProp?C.redBd:C.border}`,background:stopProp?C.redBg:'transparent',color:stopProp?C.red:C.muted}}>{stopProp?'stopPropagation: ON':'stopPropagation: OFF'}</button>
      <button onClick={()=>setLog([])} style={{fontSize:11,padding:'4px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:'transparent',color:C.hint,cursor:'pointer'}}>clear</button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div style={{padding:8,background:C.amberBg,border:`1px dashed ${C.amberBd}`,borderRadius:8,cursor:'pointer'}} onClick={outerClick}>
        <div style={{fontSize:10,color:C.amber,marginBottom:6}}>outer div (has listener)</div>
        <div style={{padding:8,background:C.blueBg,border:`1px dashed ${C.blueBd}`,borderRadius:6,cursor:'pointer'}} onClick={middleClick}>
          <div style={{fontSize:10,color:C.blue,marginBottom:6}}>middle div (has listener)</div>
          <button onClick={innerClick} style={{padding:'8px 14px',borderRadius:6,border:`1px solid ${C.green}`,background:C.greenBg,color:C.green,cursor:'pointer',fontSize:12,fontWeight:500}}>inner button (click me)</button>
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:4}}>FIRED IN ORDER:</div>
        <div style={{background:C.surface2,borderRadius:8,padding:'8px',minHeight:140,fontFamily:'monospace',fontSize:12}}>
          {log.length===0&&<div style={{color:C.hint,fontSize:11}}>Click the button...</div>}
          {log.map((who,i)=><div key={i} style={{color:who.includes('button')?C.green:who.includes('middle')?C.blue:C.amber,marginBottom:2}}>{i+1}. {who}</div>)}
        </div>
        {stopProp&&<div style={{marginTop:6,fontSize:11,color:C.red,background:C.redBg,padding:'5px 8px',borderRadius:5}}>stopPropagation() called — bubbling stopped at middle div</div>}
      </div>
    </div>
    <Callout color="blue" title="Event delegation: listen once, handle everything">
      Because events bubble, you can put ONE listener on a parent and handle events from all children. A list with 1000 items does not need 1000 listeners — one listener on the {'<ul>'} catches clicks on any {'<li>'}. Check event.target to see which child was actually clicked.
    </Callout>
    <WarnBox title="stopPropagation — use sparingly">
      Stopping propagation breaks event delegation and can cause hard-to-debug behaviour when parent code never fires. Use it only when you genuinely need to prevent a parent handler from responding to a child's event — not as a general "prevent default" tool.
    </WarnBox>
  </>
}

const PAGES=[PageEventPipeline,PageBubbling]
const PAGE_LABELS=['Event pipeline','Bubbling']
export default function WebLesson07_Events({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
