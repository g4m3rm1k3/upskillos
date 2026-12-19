import { useState, useRef } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

const USERS_DB = [
  {id:1,name:'Alice Chen',posts:12,role:'admin'},
  {id:2,name:'Bob Martin',posts:7,role:'user'},
  {id:3,name:'Carol White',posts:34,role:'moderator'},
]

function DataWidget({C}){
  const [status,setStatus]=useState('idle') // idle | loading | success | error
  const [data,setData]=useState(null)
  const [latency,setLatency]=useState(1000)
  const [failRate,setFailRate]=useState(0)
  const timerRef=useRef(null)

  const load=()=>{
    setStatus('loading');setData(null)
    clearTimeout(timerRef.current)
    timerRef.current=setTimeout(()=>{
      if(Math.random()<failRate){setStatus('error')}
      else{setStatus('success');setData(USERS_DB)}
    },latency)
  }

  return<div>
    <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8,flexWrap:'wrap'}}>
      <div style={{fontSize:11,color:C.hint,minWidth:60}}>Latency</div>
      <input type="range" min={200} max={3000} step={200} value={latency} onChange={e=>setLatency(+e.target.value)} style={{flex:1}}/>
      <span style={{fontFamily:'monospace',fontSize:11,color:C.amber,minWidth:48}}>{latency}ms</span>
    </div>
    <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:10,flexWrap:'wrap'}}>
      <div style={{fontSize:11,color:C.hint,minWidth:60}}>Fail rate</div>
      <input type="range" min={0} max={1} step={0.1} value={failRate} onChange={e=>setFailRate(+e.target.value)} style={{flex:1}}/>
      <span style={{fontFamily:'monospace',fontSize:11,color:C.red,minWidth:32}}>{Math.round(failRate*100)}%</span>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
      <div style={{background:C.surface2,borderRadius:8,padding:'10px 12px'}}>
        <div style={{fontSize:10,color:C.hint,marginBottom:4}}>STATE</div>
        <div style={{display:'flex',flexDirection:'column',gap:4}}>
          {[{k:'status',v:`"${status}"`},{k:'data',v:data?`[${data.length} users]`:'null'},{k:'loading',v:String(status==='loading')}].map(({k,v})=>(
            <div key={k} style={{display:'flex',gap:6,fontFamily:'monospace',fontSize:11}}>
              <span style={{color:C.hint,minWidth:60}}>{k}:</span>
              <span style={{color:status==='error'&&k==='status'?C.red:status==='success'&&k==='status'?C.green:status==='loading'&&k==='status'?C.amber:C.text}}>{v}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{background:C.surface2,borderRadius:8,padding:'10px 12px',display:'flex',flexDirection:'column',justifyContent:'center',alignItems:'center',minHeight:90}}>
        {status==='idle'&&<>
          <div style={{fontSize:12,color:C.hint,marginBottom:6}}>No data loaded</div>
          <button onClick={load} style={{fontSize:12,padding:'6px 14px',borderRadius:7,border:'none',background:C.blue,color:'var(--app-on-accent)',cursor:'pointer'}}>Load users</button>
        </>}
        {status==='loading'&&<>
          <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
          <div style={{width:20,height:20,borderRadius:'50%',border:`2px solid ${C.amber}`,borderTopColor:'transparent',animation:'spin 1s linear infinite',marginBottom:6}}/>
          <div style={{fontSize:11,color:C.amber}}>Loading...</div>
        </>}
        {status==='error'&&<>
          <div style={{fontSize:20,marginBottom:4}}>⚠</div>
          <div style={{fontSize:11,color:C.red,marginBottom:6}}>Failed to load data</div>
          <button onClick={load} style={{fontSize:11,padding:'4px 12px',borderRadius:6,border:`0.5px solid ${C.redBd}`,background:C.redBg,color:C.red,cursor:'pointer'}}>Retry</button>
        </>}
        {status==='success'&&data&&<>
          <div style={{width:'100%'}}>
            {data.map(u=><div key={u.id} style={{display:'flex',justifyContent:'space-between',fontSize:11,marginBottom:3}}>
              <span style={{color:C.text}}>{u.name}</span>
              <span style={{color:C.hint}}>{u.role}</span>
            </div>)}
          </div>
          <button onClick={load} style={{marginTop:6,fontSize:10,padding:'3px 8px',borderRadius:5,border:`0.5px solid ${C.border}`,background:'transparent',color:C.hint,cursor:'pointer'}}>Reload</button>
        </>}
      </div>
    </div>
    <Callout color="blue" title="These three states are non-negotiable in real apps">
      Every data fetch has exactly three outcomes: loading (show a spinner), error (show a retry), success (show data). Skipping any one creates bad UX. Users need feedback that something is happening. They need a way to recover from errors. They need to know when it's done.
    </Callout>
  </div>
}

function PageStateAsync({C}){
  return<>
    <Tag label="Lesson 15 — State + Async" color="teal"/>
    <Heading>Real apps = state + async + UI — all three together</Heading>
    <Para>The previous lessons built the pieces. This is where they combine. A data fetch changes state (status, data). That state drives the UI (spinner, error, content). Adjust the latency and failure rate to see how the state machine responds.</Para>
    <DataWidget C={C}/>
    <AhaBox title="The async state machine pattern">
      Every async operation in a real app follows this state machine: idle → loading → (success | error). Idle is before the user has triggered anything. Loading is while the request is in flight. Success and error are the two outcomes. Model this as explicit state — never infer loading from the absence of data.
    </AhaBox>
    <div style={{background:C.surface2,borderRadius:8,padding:'10px 14px',fontFamily:'monospace',fontSize:12,color:C.text,lineHeight:1.9}}>
      {`// The pattern every senior dev uses
const [status, setStatus] = useState('idle')
const [data,   setData]   = useState(null)
const [error,  setError]  = useState(null)

async function load() {
  setStatus('loading')
  try {
    const result = await fetchData()
    setData(result)
    setStatus('success')
  } catch (e) {
    setError(e.message)
    setStatus('error')
  }
}`}
    </div>
  </>
}

const PAGES=[PageStateAsync]
const PAGE_LABELS=['State + Async combined']
export default function WebLesson15_StateAsync({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
