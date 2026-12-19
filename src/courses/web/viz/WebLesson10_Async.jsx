import { useState, useRef } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag, WarnBox } from '../../../components/viz/PagedViz.jsx'

function PromiseViz({C}){
  const [state,setState]=useState('idle')
  const [latency,setLatency]=useState(1500)
  const [shouldFail,setShouldFail]=useState(false)
  const timerRef=useRef(null)

  const run=()=>{
    setState('pending')
    clearTimeout(timerRef.current)
    timerRef.current=setTimeout(()=>setState(shouldFail?'rejected':'fulfilled'),latency)
  }
  const reset=()=>{clearTimeout(timerRef.current);setState('idle')}

  const stateColors={idle:[C.hint,C.surface2],pending:[C.amber,C.amberBg],fulfilled:[C.green,C.greenBg],rejected:[C.red,C.redBg]}
  const [tc,bg]=stateColors[state]

  return<div>
    <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8,flexWrap:'wrap'}}>
      <div style={{fontSize:11,color:C.hint,minWidth:60}}>Latency</div>
      <input type="range" min={500} max={4000} step={500} value={latency} onChange={e=>setLatency(+e.target.value)} style={{flex:1}}/>
      <span style={{fontFamily:'monospace',fontSize:12,color:C.amber,minWidth:48}}>{latency}ms</span>
      <button onClick={()=>setShouldFail(!shouldFail)} style={{fontSize:11,padding:'3px 10px',borderRadius:6,cursor:'pointer',border:`0.5px solid ${shouldFail?C.redBd:C.border}`,background:shouldFail?C.redBg:'transparent',color:shouldFail?C.red:C.muted}}>{shouldFail?'Fail':'Succeed'}</button>
    </div>
    <div style={{background:bg,border:`1px solid ${tc}`,borderRadius:10,padding:'14px',marginBottom:8,transition:'all .3s',minHeight:80,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center'}}>
      <div style={{fontSize:22,fontWeight:500,color:tc,marginBottom:4,fontFamily:'monospace'}}>{state}</div>
      <div style={{fontSize:12,color:tc,opacity:.8}}>
        {state==='idle'&&'Promise not yet created'}
        {state==='pending'&&'Waiting for async operation...'}
        {state==='fulfilled'&&'Success! .then() callback runs'}
        {state==='rejected'&&'Failed. .catch() callback runs'}
      </div>
      {state==='pending'&&<div style={{marginTop:8,display:'flex',gap:4}}>{[0,1,2].map(i=><div key={i} style={{width:6,height:6,borderRadius:'50%',background:C.amber,animation:`pulse .8s ${i*0.2}s infinite`}}/>)}</div>}
    </div>
    <div style={{display:'flex',gap:6}}>
      <button onClick={run} disabled={state==='pending'} style={{fontSize:12,padding:'6px 14px',borderRadius:7,border:'none',background:C.blue,color:'var(--app-on-accent)',cursor:state==='pending'?'default':'pointer',opacity:state==='pending'?.5:1}}>Run</button>
      <button onClick={reset} style={{fontSize:12,padding:'6px 12px',borderRadius:7,border:`0.5px solid ${C.border}`,background:'transparent',color:C.muted,cursor:'pointer'}}>Reset</button>
    </div>
  </div>
}

function PagePromises({C}){
  return<>
    <style>{`@keyframes pulse{0%,100%{opacity:.3}50%{opacity:1}}`}</style>
    <Tag label="Lesson 10 — Promises" color="blue"/>
    <Heading>A Promise is a placeholder for a value that doesn't exist yet</Heading>
    <Para>When you ask for data from a server, you don't get it immediately. A Promise represents the eventual result. It starts pending, then becomes either fulfilled (success) or rejected (error). You cannot go back.</Para>
    <PromiseViz C={C}/>
    <div style={{marginTop:10,background:C.surface2,borderRadius:8,padding:'10px 14px',fontFamily:'monospace',fontSize:12,color:C.text,lineHeight:1.9,marginBottom:10}}>
      {`fetch("/api/data")            // returns a Promise (pending)
  .then(res => res.json())    // runs when fulfilled
  .then(data => {             // chains: data is now usable
    updateUI(data)
  })
  .catch(err => {             // runs if anything fails
    showError(err)
  })`}
    </div>
    <AhaBox title="Promises replaced callbacks — here is why">
      Before Promises, async code used callbacks: doSomething(data, function(result) {'{'} doMore(result, function(final) {'{'} ... {'}}'} {'}'}). Nesting callbacks created "callback hell" — unreadable, undebuggable code. Promises flatten this into a chain: .then().then().catch(). async/await (next page) flattens it further to look like synchronous code.
    </AhaBox>
  </>
}

function PageAsyncAwait({C}){
  const [step,setStep]=useState(0)
  const [running,setRunning]=useState(false)
  const [output,setOutput]=useState([])
  const timerRef=useRef(null)

  const simulate=async()=>{
    setRunning(true);setOutput([]);setStep(0)
    const delay=ms=>new Promise(r=>setTimeout(r,ms))
    const add=(msg,color)=>setOutput(o=>[...o,{msg,color}])
    add('Starting fetch...',C.muted)
    setStep(1);await delay(600)
    add('→ Request sent to server',C.blue)
    setStep(2);await delay(1000)
    add('→ Response received: {user: "Alice"}',C.green)
    setStep(3);await delay(400)
    add('→ Updating UI with data',C.amber)
    setStep(4);await delay(300)
    add('Done.',C.green)
    setRunning(false)
  }

  const steps=[
    {label:'const data = await fetch(url)'},
    {label:'→ Paused here, waiting for network'},
    {label:'→ fetch resolves with Response'},
    {label:'const json = await res.json()'},
    {label:'→ json is ready, code continues'},
  ]

  return<>
    <Tag label="Lesson 10 — async/await" color="amber"/>
    <Heading>async/await makes async code look and read like synchronous code</Heading>
    <Para>await pauses the function until a Promise resolves, then continues. The code reads top-to-bottom like normal — no .then() chains. Under the hood it is still Promises, but the syntax is far cleaner.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div>
        <div style={{background:C.surface2,borderRadius:8,padding:'10px 12px',fontFamily:'monospace',fontSize:12,color:C.text,lineHeight:1.9,marginBottom:8}}>
          {`async function loadUser() {
  const res = await fetch('/api/user')
  const data = await res.json()
  updateUI(data)
}`}
        </div>
        <button onClick={simulate} disabled={running} style={{fontSize:12,padding:'7px 16px',borderRadius:7,border:'none',background:C.blue,color:'var(--app-on-accent)',cursor:running?'default':'pointer',opacity:running?.5:1}}>{running?'Running...':'▶ Simulate'}</button>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:4}}>EXECUTION TRACE</div>
        <div style={{background:C.surface2,borderRadius:8,padding:'8px',minHeight:150,fontFamily:'monospace',fontSize:11}}>
          {output.map((o,i)=><div key={i} style={{color:o.color,marginBottom:2}}>{o.msg}</div>)}
          {!running&&output.length===0&&<div style={{color:C.hint}}>Click Simulate...</div>}
        </div>
      </div>
    </div>
    <Callout color="amber" title="await only pauses the async function, not the whole thread">
      While an async function is awaiting, JavaScript goes back to the event loop and processes other events. Other code can still run. This is why async/await does not block — the function suspends and resumes, but the thread is free.
    </Callout>
    <WarnBox title="Forgetting to await is a common bug">
      {`const data = fetch('/api/user')  // data is a Promise, not the response!
const data = await fetch('/api/user')  // correct`}
      Without await, you get a Promise object instead of the value. The bug is silent — your code runs but data is wrong.
    </WarnBox>
  </>
}

const PAGES=[PagePromises,PageAsyncAwait]
const PAGE_LABELS=['Promises','async/await']
export default function WebLesson10_Async({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
