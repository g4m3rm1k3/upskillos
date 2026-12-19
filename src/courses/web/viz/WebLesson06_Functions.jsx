import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

const MACHINES = [
  {id:'double',label:'double(n)',code:'n => n * 2',fn:n=>n*2,inputLabel:'number',inputType:'number',inputMin:0,inputMax:20,inputDef:5,outputLabel:'number'},
  {id:'greet',label:'greet(name)',code:'name => "Hello, " + name + "!"',fn:n=>`Hello, ${n}!`,inputLabel:'string',inputType:'text',inputDef:'World',outputLabel:'string'},
  {id:'isEven',label:'isEven(n)',code:'n => n % 2 === 0',fn:n=>n%2===0,inputLabel:'number',inputType:'number',inputMin:0,inputMax:20,inputDef:4,outputLabel:'boolean'},
  {id:'clamp',label:'clamp(n)',code:'n => Math.max(0, Math.min(100, n))',fn:n=>Math.max(0,Math.min(100,n)),inputLabel:'number',inputType:'number',inputMin:-20,inputMax:120,inputDef:50,outputLabel:'number'},
]

function FunctionMachine({machine,C}){
  const [input,setInput]=useState(machine.inputDef)
  const output=machine.fn(input)
  const outType=typeof output
  const typeColor={number:C.blue,string:C.green,boolean:C.purple}
  return<div style={{display:'grid',gridTemplateColumns:'1fr 60px 1fr',gap:8,alignItems:'center',marginBottom:8}}>
    <div style={{background:C.surface2,borderRadius:8,padding:'8px 10px'}}>
      <div style={{fontSize:10,color:C.hint,marginBottom:3}}>INPUT</div>
      {machine.inputType==='number'
        ?<input type="range" min={machine.inputMin} max={machine.inputMax} step={1} value={input} onChange={e=>setInput(+e.target.value)} style={{width:'100%',marginBottom:4}}/>
        :<input type="text" value={input} onChange={e=>setInput(e.target.value)} style={{width:'100%',fontFamily:'monospace',fontSize:12,padding:'4px 7px',borderRadius:5,border:`0.5px solid ${C.border}`,background:C.bg,color:C.text,marginBottom:4}}/>}
      <div style={{fontFamily:'monospace',fontSize:13,color:C.amber}}>{typeof input==='string'?`"${input}"`:input}</div>
    </div>
    <div style={{background:C.amberBg,border:`0.5px solid ${C.amberBd}`,borderRadius:8,padding:'6px 4px',textAlign:'center'}}>
      <div style={{fontSize:9,color:C.amber,marginBottom:2}}>function</div>
      <div style={{fontFamily:'monospace',fontSize:9,color:C.amber,wordBreak:'break-all'}}>{machine.label.split('(')[0]}</div>
    </div>
    <div style={{background:C.surface2,borderRadius:8,padding:'8px 10px'}}>
      <div style={{fontSize:10,color:C.hint,marginBottom:3}}>OUTPUT</div>
      <div style={{fontFamily:'monospace',fontSize:13,color:typeColor[outType]||C.text,background:(typeColor[outType]||C.muted)+'22',padding:'4px 8px',borderRadius:5}}>
        {outType==='string'?`"${output}"`:String(output)}
      </div>
      <div style={{fontSize:9,color:typeColor[outType]||C.hint,marginTop:2}}>{outType}</div>
    </div>
  </div>
}

function PageFunctions({C}){
  const [selected,setSelected]=useState(0)
  return<>
    <Tag label="Lesson 6 — Functions" color="blue"/>
    <Heading>A function is a machine: input goes in, output comes out</Heading>
    <Para>A function is a named, reusable transformation. You give it inputs (parameters), it does work, and it returns an output. The same function always does the same thing — given the same input, you always get the same output. That predictability is what makes functions useful.</Para>
    <div style={{display:'flex',gap:5,marginBottom:10,flexWrap:'wrap'}}>
      {MACHINES.map((m,i)=><button key={i} onClick={()=>setSelected(i)} style={{fontSize:11,padding:'4px 10px',borderRadius:6,cursor:'pointer',fontFamily:'monospace',border:`0.5px solid ${selected===i?C.blueBd:C.border}`,background:selected===i?C.blueBg:'transparent',color:selected===i?C.blue:C.muted}}>{m.label}</button>)}
    </div>
    <div style={{background:C.surface2,borderRadius:7,padding:'6px 10px',fontFamily:'monospace',fontSize:12,color:C.text,marginBottom:10}}>
      const {MACHINES[selected].label.replace('n)','number)').replace('name)','name)')} = {MACHINES[selected].code}
    </div>
    <FunctionMachine machine={MACHINES[selected]} C={C}/>
    <AhaBox title="Functions are the unit of reuse">
      Without functions, you would copy-paste the same logic everywhere — and when it needs to change, you would update every copy. Functions let you write logic once, name it, and call it from anywhere. Every piece of software ever written is built from functions calling other functions.
    </AhaBox>
    <Callout color="amber" title="Parameters are local variables">
      When you call double(5), the number 5 is assigned to the parameter n inside the function. n only exists while the function is running — it disappears when the function returns. This isolation means functions cannot accidentally break things outside themselves.
    </Callout>
  </>
}

function PageComposition({C}){
  const [x,setX]=useState(7)
  const double=n=>n*2
  const addOne=n=>n+1
  const square=n=>n*n
  const clamp=n=>Math.max(0,Math.min(100,n))
  const steps=[
    {fn:'double',result:double(x)},
    {fn:'addOne',result:addOne(double(x))},
    {fn:'square',result:square(addOne(double(x)))},
    {fn:'clamp(0-100)',result:clamp(square(addOne(double(x))))},
  ]
  return<>
    <Tag label="Lesson 6 — Composition" color="amber"/>
    <Heading>Functions compose — the output of one becomes the input of the next</Heading>
    <Para>The power of functions is that they chain. The output of one function feeds directly into the input of the next. Complex behavior is built from simple functions composed together.</Para>
    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
      <span style={{fontSize:12,color:C.muted,minWidth:60}}>Input x</span>
      <input type="range" min={0} max={20} step={1} value={x} onChange={e=>setX(+e.target.value)} style={{flex:1}}/>
      <span style={{fontFamily:'monospace',fontSize:13,color:C.amber,minWidth:24}}>{x}</span>
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:0,marginBottom:10}}>
      <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',background:C.blueBg,borderRadius:'8px 8px 0 0',border:`0.5px solid ${C.blueBd}`}}>
        <span style={{fontFamily:'monospace',fontSize:13,color:C.blue,minWidth:110}}>start: {x}</span>
        <span style={{fontSize:11,color:C.muted}}>the input</span>
      </div>
      {steps.map((s,i)=>(
        <div key={i} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',background:C.surface2,borderTop:`0.5px solid ${C.border}`,borderLeft:`0.5px solid ${C.border}`,borderRight:`0.5px solid ${C.border}`,borderBottom:i===steps.length-1?`0.5px solid ${C.border}`:'none',borderRadius:i===steps.length-1?'0 0 8px 8px':0}}>
          <span style={{fontSize:11,color:C.hint,minWidth:14}}>→</span>
          <span style={{fontFamily:'monospace',fontSize:12,color:C.amber,minWidth:110}}>{s.fn}()</span>
          <span style={{fontFamily:'monospace',fontSize:13,color:C.green,fontWeight:500}}>{s.result}</span>
        </div>
      ))}
    </div>
    <div style={{background:C.surface2,borderRadius:7,padding:'8px 12px',fontFamily:'monospace',fontSize:12,color:C.text,marginBottom:10}}>
      {`clamp(square(addOne(double(${x})))) = ${clamp(square(addOne(double(x))))}`}
    </div>
    <Callout color="purple" title="This is how all software is built">
      Every app, every framework, every library is functions calling functions. A button click calls handleClick, which calls validateForm, which calls submitToAPI, which calls formatResponse, which calls updateUI. The entire chain is just functions composing. Understanding this is understanding software architecture.
    </Callout>
  </>
}

const PAGES=[PageFunctions,PageComposition]
const PAGE_LABELS=['Function machine','Composition']
export default function WebLesson06_Functions({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
