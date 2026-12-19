import { useState } from 'react'
import { AhaBox, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

// Same todo app — raw JS vs React-style abstraction
const RAW_CODE = `// Raw JS — you manage every DOM operation
let items = ['Buy milk', 'Write tests']
const list = document.getElementById('list')

function addItem(text) {
  items.push(text)
  // Manually create and insert DOM node
  const li = document.createElement('li')
  li.textContent = text
  li.addEventListener('click', () => removeItem(li, text))
  list.appendChild(li)
  updateCount()
}

function removeItem(li, text) {
  items = items.filter(i => i !== text)
  list.removeChild(li)
  updateCount()
}

function updateCount() {
  document.getElementById('count').textContent =
    items.length + ' items'
}
// 25 lines of DOM management for a basic feature`

const REACT_CODE = `// React — describe the UI, framework handles DOM
function TodoApp() {
  const [items, setItems] = useState(['Buy milk', 'Write tests'])

  const add  = text => setItems([...items, text])
  const remove = text => setItems(items.filter(i => i !== text))

  return (
    <div>
      <p>{items.length} items</p>
      <ul>
        {items.map(item => (
          <li key={item} onClick={() => remove(item)}>{item}</li>
        ))}
      </ul>
    </div>
  )
}
// 15 lines — no DOM management at all`

function PageAbstraction({C}){
  const [mode,setMode]=useState('raw')
  const [items,setItems]=useState(['Buy milk','Write tests'])
  const [input,setInput]=useState('')
  const add=()=>{if(input.trim()){setItems(i=>[...i,input]);setInput('')}}
  const remove=t=>setItems(i=>i.filter(x=>x!==t))

  return<>
    <Tag label="Lesson 17 — Abstraction" color="purple"/>
    <Heading>Frameworks solve repeated problems so you can focus on your problem</Heading>
    <Para>A framework is an abstraction layer that handles the plumbing — DOM updates, event binding, state synchronisation — so your code only describes what your app does, not how to wire up every DOM operation. Same todo list, two approaches.</Para>
    <div style={{display:'flex',gap:6,marginBottom:10}}>
      {['raw','react'].map(m=><button key={m} onClick={()=>setMode(m)} style={{fontSize:12,padding:'5px 14px',borderRadius:7,cursor:'pointer',border:`0.5px solid ${mode===m?C.blueBd:C.border}`,background:mode===m?C.blueBg:'transparent',color:mode===m?C.blue:C.muted}}>{m==='raw'?'Raw JavaScript':'React-style abstraction'}</button>)}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div style={{background:C.surface2,borderRadius:8,padding:'8px 10px',fontFamily:'monospace',fontSize:11,color:C.text,lineHeight:1.75,whiteSpace:'pre-wrap',overflow:'auto',maxHeight:280}}>
        {mode==='raw'?RAW_CODE:REACT_CODE}
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>LIVE RESULT (same either way)</div>
        <div style={{background:C.surface,border:`0.5px solid ${C.border}`,borderRadius:8,padding:'12px'}}>
          <div style={{fontSize:13,color:C.muted,marginBottom:8}}>{items.length} item{items.length!==1?'s':''}</div>
          <div style={{display:'flex',gap:5,marginBottom:8}}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} placeholder="Add item..." style={{flex:1,padding:'5px 8px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:12}}/>
            <button onClick={add} style={{fontSize:12,padding:'5px 10px',borderRadius:6,border:'none',background:C.blue,color:'var(--app-on-accent)',cursor:'pointer'}}>Add</button>
          </div>
          {items.map(item=><div key={item} onClick={()=>remove(item)} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'5px 8px',borderRadius:5,marginBottom:3,cursor:'pointer',background:C.surface2,fontSize:12,color:C.text}}>
            {item}<span style={{fontSize:10,color:C.hint}}>click to remove</span>
          </div>)}
        </div>
        <div style={{marginTop:8,background:mode==='raw'?C.redBg:C.greenBg,borderRadius:7,padding:'8px 10px',fontSize:11,color:mode==='raw'?C.red:C.green}}>
          {mode==='raw'?'Every feature requires manual DOM: create, append, remove, update. Each bug = a missing DOM operation.':'State change → automatic re-render. Add features by describing them, not by wiring up DOM.'}
        </div>
      </div>
    </div>
    <AhaBox title="The abstraction bargain">
      You give up: direct control of every DOM operation, zero overhead. You get: automatic DOM synchronisation, component reuse, massive ecosystem of libraries. For apps with more than a few interactive elements, the abstraction always wins — the complexity of manual DOM management grows faster than the app itself.
    </AhaBox>
  </>
}

const PAGES=[PageAbstraction]
const PAGE_LABELS=['Raw vs Framework']
export default function WebLesson17_Abstraction({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
