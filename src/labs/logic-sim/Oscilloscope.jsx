import { useEffect, useState } from "react"
import { address, colors, measure, SAMPLE_RATE, traces } from "./instrument.js"

export default function Oscilloscope({scope,close}) {
  const [,render] = useState(0)
  const [seconds,setSeconds] = useState(.5)
  const [volts,setVolts] = useState(2)
  useEffect(()=>{
    const timer = setInterval(()=>render(n=>n+1),80)
    return ()=>clearInterval(timer)
  },[])
  const count = seconds*10*SAMPLE_RATE
  const view = scope.samples.slice(-count)
  const control = "rounded bg-slate-800 px-2 py-1 hover:bg-slate-700"
  return <section aria-label="Oscilloscope" className="bg-slate-950 text-slate-100 px-3 py-2 text-xs overflow-auto shrink-0 max-h-[43%]">
    <div className="flex items-center flex-wrap gap-1.5 mb-1">
      {traces.map((name,i)=><button key={name} style={{color:colors[i]}}
        className={control+(scope.picking===i?" ring-1 ring-white":"")}
        onClick={()=>{scope.picking=scope.picking===i ? null : i}}>
        {name} · {address(scope.pins[i]) || (i===2?"0 V":"Pick hole")}
      </button>)}
      <select aria-label="Time per division" className={control} value={seconds} onChange={e=>setSeconds(Number(e.target.value))}>
        {[.1,.2,.5,1].map(s=><option key={s} value={s}>{s} s/div</option>)}
      </select>
      <select aria-label="Volts per division" className={control} value={volts} onChange={e=>setVolts(Number(e.target.value))}>
        {[.5,1,2,5].map(v=><option key={v} value={v}>{v} V/div</option>)}
      </select>
      <button className={control} onClick={()=>{scope.hold=!scope.hold}}>{scope.hold?"Run":"Hold"}</button>
      <button className={control} onClick={()=>{scope.samples=[]}}>Clear</button>
      <button className={control} onClick={()=>Object.assign(scope,{pins:[null,null,null],samples:[],picking:null})}>Detach</button>
      <button className={control+" ml-auto"} onClick={close}>Close scope</button>
    </div>
    <div className="flex gap-3 items-center">
      <svg viewBox="0 0 600 144" preserveAspectRatio="none" className="min-w-0 flex-1 h-32" role="img" aria-label="Voltage against time, zero at center">
        {Array.from({length:11},(_,i)=><path key={i} d={"M"+60*i+" 0v144"} stroke="#233249"/>)}
        {Array.from({length:9},(_,i)=><path key={i} d={"M0 "+18*i+"h600"} stroke={i===4?"#8493aa":"#233249"}/>)}
        {[0,1].map(i=>scope.pins[i] && <polyline key={i} fill="none" stroke={colors[i]} strokeWidth="2" vectorEffect="non-scaling-stroke"
          points={view.map((pair,j)=>[600*(count-view.length+j)/(count-1),72-18*pair[i]/volts].join(",")).join(" ")}/>)}
      </svg>
      <div className="w-40 space-y-1 tabular-nums">
        <div className="text-slate-400">60 samples/s · 0 V center</div>
        {scope.picking!==null ? <p>Tap a hole for {traces[scope.picking]}. Esc cancels.</p> :
          !scope.pins[0] && !scope.pins[1] ? <p>Choose A or B, then tap a hole. Both traces share REF.</p> :
          [0,1].map(i=>{
            const data = measure(view,i)
            return data && <div key={i} style={{color:colors[i]}}>
              {traces[i]} · {data.last.toFixed(2)} V · {data.hz ? data.hz.toFixed(2)+" Hz" : "—"}<br/>
              {(data.max-data.min).toFixed(2)} V peak to peak
              {Math.max(data.max,-data.min)>4*volts && " · off scale"}
            </div>
          })}
      </div>
    </div>
  </section>
}
