import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

function PageDomManipulation({C}){
  const [items,setItems]=useState(['First item','Second item','Third item'])
  const [heading,setHeading]=useState('My List')
  const [highlighted,setHighlighted]=useState(null)
  const [newItem,setNewItem]=useState('')
  const [ops,setOps]=useState([])
  const log=(op)=>setOps(o=>[op,...o].slice(0,6))

  const changeText=()=>{setHeading('Updated Heading!');log("heading.textContent = 'Updated Heading!'")}
  const addClass=()=>{setHighlighted(0);log("items[0].classList.add('highlight')")}
  const append=()=>{if(!newItem.trim())return;setItems(i=>[...i,newItem]);log(`ul.appendChild(li) // "${newItem}"`);setNewItem('')}
  const remove=(idx)=>{setItems(i=>i.filter((_,j)=>j!==idx));log(`items[${idx}].remove()`)}
  const reset=()=>{setItems(['First item','Second item','Third item']);setHeading('My List');setHighlighted(null);setOps([])}

  return<>
    <Tag label="Lesson 8 — DOM manipulation" color="blue"/>
    <Heading>JavaScript changes the DOM — the page updates immediately</Heading>
    <Para>Every button below runs a real DOM operation. The left panel shows the resulting DOM structure. The right panel is the live rendered result. They are always in sync because the rendered page IS the DOM.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>DOM OPERATIONS</div>
        <div style={{display:'flex',flexDirection:'column',gap:6}}>
          <button onClick={changeText} style={{fontSize:12,padding:'7px 10px',borderRadius:7,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>heading.textContent = 'Updated Heading!'</button>
          <button onClick={addClass} style={{fontSize:12,padding:'7px 10px',borderRadius:7,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,cursor:'pointer',textAlign:'left'}}>items[0].classList.add('highlight')</button>
          <div style={{display:'flex',gap:5}}>
            <input value={newItem} onChange={e=>setNewItem(e.target.value)} placeholder="New item text..." style={{flex:1,padding:'6px 8px',borderRadius:6,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:12}}/>
            <button onClick={append} style={{fontSize:12,padding:'6px 10px',borderRadius:6,border:`0.5px solid ${C.greenBd}`,background:C.greenBg,color:C.green,cursor:'pointer'}}>appendChild</button>
          </div>
          <button onClick={reset} style={{fontSize:11,padding:'5px 10px',borderRadius:6,border:`0.5px solid ${C.border}`,background:'transparent',color:C.hint,cursor:'pointer'}}>reset</button>
        </div>
        <div style={{marginTop:8,background:C.surface2,borderRadius:7,padding:'8px',fontFamily:'monospace',fontSize:11,minHeight:80}}>
          <div style={{color:C.hint,marginBottom:3}}>Operation log:</div>
          {ops.map((op,i)=><div key={i} style={{color:C.amber,marginBottom:1}}>{op}</div>)}
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>LIVE RENDER</div>
        <div style={{background:C.surface,border:`0.5px solid ${C.border}`,borderRadius:8,padding:'12px'}}>
          <h4 style={{margin:0,marginBottom:8,fontSize:16,color:C.text,fontWeight:500}}>{heading}</h4>
          <ul style={{margin:0,padding:'0 0 0 16px'}}>
            {items.map((item,i)=>(
              <li key={i} style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:4,color:i===highlighted?C.amber:C.muted,fontSize:13,background:i===highlighted?C.amberBg:'transparent',borderRadius:4,padding:'2px 4px'}}>
                {item}
                <button onClick={()=>remove(i)} style={{fontSize:10,color:C.hint,background:'transparent',border:'none',cursor:'pointer',padding:'0 4px'}}>✕</button>
              </li>
            ))}
          </ul>
          {items.length===0&&<div style={{fontSize:12,color:C.hint,fontStyle:'italic'}}>List is empty</div>}
        </div>
        <div style={{marginTop:8,background:C.surface2,borderRadius:7,padding:'8px',fontFamily:'monospace',fontSize:11}}>
          <div style={{color:C.hint,marginBottom:3}}>Current DOM structure:</div>
          <div style={{color:C.purple}}>{'<h4>'}{heading}{'</h4>'}</div>
          <div style={{color:C.blue}}>{'<ul>'}</div>
          {items.map((item,i)=><div key={i} style={{color:i===highlighted?C.amber:C.teal,paddingLeft:12}}>{'<li>'}{item}{'</li>'}</div>)}
          <div style={{color:C.blue}}>{'</ul>'}</div>
        </div>
      </div>
    </div>
    <AhaBox title="The DOM is the source of truth — not the HTML file">
      The HTML file was used to build the initial DOM. Every change you make via JavaScript happens to the DOM object in memory. If you refresh the page, the DOM is rebuilt from the HTML file and all changes disappear. This is why state management exists — to persist what the user has done.
    </AhaBox>
  </>
}

function PageQueryingDom({C}){
  const methods=[
    {method:'getElementById("nav")',returns:'one element',desc:'Fastest. Matches the single element with id="nav". IDs must be unique.',example:'const nav = document.getElementById("nav")'},
    {method:'querySelector(".card")',returns:'first match',desc:'Returns the first element matching any CSS selector. Very flexible.',example:'const first = document.querySelector(".card")'},
    {method:'querySelectorAll(".card")',returns:'NodeList (all)',desc:'Returns all matching elements as a static list. Iterate with forEach.',example:'const cards = document.querySelectorAll(".card")'},
    {method:'getElementsByClassName("card")',returns:'live HTMLCollection',desc:'Like querySelectorAll but LIVE — updates automatically as DOM changes. Often confusing, prefer querySelectorAll.',example:'const cards = document.getElementsByClassName("card")'},
    {method:'closest(".modal")',returns:'nearest ancestor',desc:'Searches UP the tree from current element. Useful in event handlers to find the containing component.',example:'btn.addEventListener("click", e => {\n  const modal = e.target.closest(".modal")\n})'},
  ]
  const [selected,setSelected]=useState(0)
  const m=methods[selected]
  return<>
    <Tag label="Lesson 8 — Querying" color="amber"/>
    <Heading>Find elements before you can change them</Heading>
    <Para>Before JavaScript can manipulate an element, it needs a reference to that DOM node. These methods give you that reference.</Para>
    <div style={{display:'flex',flexDirection:'column',gap:5,marginBottom:10}}>
      {methods.map((m,i)=><button key={i} onClick={()=>setSelected(i)} style={{fontSize:11,padding:'6px 10px',borderRadius:7,cursor:'pointer',textAlign:'left',fontFamily:'monospace',border:`0.5px solid ${selected===i?C.blueBd:C.border}`,background:selected===i?C.blueBg:C.surface2,color:selected===i?C.blue:C.text}}>{m.method}</button>)}
    </div>
    <div style={{background:C.surface2,borderRadius:10,padding:'12px 14px',marginBottom:10}}>
      <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:6}}>
        <span style={{fontSize:11,padding:'2px 8px',borderRadius:5,background:C.greenBg,color:C.green,fontWeight:500}}>{m.returns}</span>
      </div>
      <p style={{fontSize:12,color:C.muted,lineHeight:1.6,margin:0,marginBottom:8}}>{m.desc}</p>
      <div style={{fontFamily:'monospace',fontSize:12,color:C.teal,background:C.bg,padding:'6px 10px',borderRadius:6,whiteSpace:'pre-wrap'}}>{m.example}</div>
    </div>
    <Callout color="amber" title="querySelector vs getElementById — when to use which">
      Use getElementById when you know the exact ID and want maximum speed. Use querySelector for everything else — it accepts any CSS selector, making it far more flexible. querySelectorAll is the workhorse for collections. Avoid the live collection methods (getElementsByClassName, getElementsByTagName) unless you specifically need live updates.
    </Callout>
  </>
}

const PAGES=[PageDomManipulation,PageQueryingDom]
const PAGE_LABELS=['Live manipulation','Querying elements']
export default function WebLesson08_DOM({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
