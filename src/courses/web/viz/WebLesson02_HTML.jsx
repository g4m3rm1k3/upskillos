import { useState } from 'react'
import { AhaBox, Heading, PagedViz, Para, Tag, WarnBox } from '../../../components/viz/PagedViz.jsx'

const SEMANTIC = [
  {bad:'<div id="nav">',good:'<nav>',why:'Tells browsers and screen readers "this is navigation". Keyboard users can jump directly to it.'},
  {bad:'<div class="header">',good:'<header>',why:'Marks the page header. Screen readers announce it. Search engines weight it differently.'},
  {bad:'<div class="main">',good:'<main>',why:'The primary content. There should be only one <main>. Screen readers can skip to it.'},
  {bad:'<div class="article">',good:'<article>',why:'Self-contained content that could be syndicated independently (a blog post, a news story).'},
  {bad:'<span onclick="...">',good:'<button>',why:'Buttons get keyboard focus, Enter/Space activation, and ARIA role="button" for free.'},
  {bad:'<div onclick="...">',good:'<a href="...">',why:'Links are keyboard navigable, right-clickable, openable in new tabs. Divs are none of these.'},
]

function PageSemantic({C}){
  const [idx,setIdx]=useState(0)
  const item=SEMANTIC[idx]
  return<>
    <Tag label="Lesson 2 — Semantic HTML" color="blue"/>
    <Heading>HTML defines meaning, not appearance</Heading>
    <Para>Two pages can look identical but have completely different HTML. The one with semantic tags tells the browser, search engines, and assistive technology <strong style={{fontWeight:500}}>what each piece of content is</strong> — not just how it looks.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
      <div style={{background:C.redBg,border:`0.5px solid ${C.redBd}`,borderRadius:8,padding:'10px 12px'}}>
        <div style={{fontSize:10,color:C.red,fontWeight:500,marginBottom:6}}>NON-SEMANTIC (invisible to machines)</div>
        {SEMANTIC.map((s,i)=><div key={i} onClick={()=>setIdx(i)} style={{fontFamily:'monospace',fontSize:12,color:idx===i?C.red:C.hint,padding:'2px 6px',borderRadius:4,cursor:'pointer',background:idx===i?C.redBg:'transparent',marginBottom:2}}>{s.bad}</div>)}
      </div>
      <div style={{background:C.greenBg,border:`0.5px solid ${C.greenBd}`,borderRadius:8,padding:'10px 12px'}}>
        <div style={{fontSize:10,color:C.green,fontWeight:500,marginBottom:6}}>SEMANTIC (meaningful)</div>
        {SEMANTIC.map((s,i)=><div key={i} onClick={()=>setIdx(i)} style={{fontFamily:'monospace',fontSize:12,color:idx===i?C.green:C.hint,padding:'2px 6px',borderRadius:4,cursor:'pointer',background:idx===i?C.greenBg:'transparent',marginBottom:2}}>{s.good}</div>)}
      </div>
    </div>
    <div style={{background:C.surface2,borderRadius:10,padding:'12px 14px',marginBottom:10}}>
      <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:6}}>
        <code style={{fontFamily:'monospace',fontSize:13,color:C.red}}>{item.bad}</code>
        <span style={{color:C.hint}}>→</span>
        <code style={{fontFamily:'monospace',fontSize:13,color:C.green}}>{item.good}</code>
      </div>
      <p style={{fontSize:12,color:C.muted,lineHeight:1.6,margin:0}}>{item.why}</p>
    </div>
    <div style={{marginBottom:10}}>
      <div style={{fontSize:11,color:C.hint,marginBottom:6}}>What a screen reader announces:</div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
        <div style={{background:C.redBg,borderRadius:8,padding:'10px 12px',fontFamily:'monospace',fontSize:11,color:C.red}}>
          {'"div" — no role announced'}<br/>
          {'"click on me" — how do I activate?'}<br/>
          {'"div" — just a generic container'}
        </div>
        <div style={{background:C.greenBg,borderRadius:8,padding:'10px 12px',fontFamily:'monospace',fontSize:11,color:C.green}}>
          {'"navigation" — landmark region'}<br/>
          {'"Subscribe, button" — press Enter'}<br/>
          {'"main content" — skip here'}
        </div>
      </div>
    </div>
    <AhaBox title="HTML is an API for browsers, not a visual format">
      CSS controls how things look. HTML controls what things are. A blind user's screen reader, Google's crawler, and a browser's reader mode all parse the HTML — none of them see the visual result. Semantic HTML is the contract between your content and any system that processes it.
    </AhaBox>
  </>
}

const NESTING_TREE = {
  valid: [
    {tag:'article',children:[
      {tag:'h2',text:'Blog Post Title'},
      {tag:'p',text:'First paragraph...'},
      {tag:'ul',children:[
        {tag:'li',text:'Item one'},
        {tag:'li',text:'Item two'},
      ]},
    ]},
  ],
  broken: [
    {tag:'p',children:[
      {tag:'p',text:'Paragraph inside paragraph'},
    ]},
    {tag:'ul',children:[
      {tag:'div',text:'div inside ul (not li!)'},
    ]},
  ]
}

function RenderTree({nodes,depth=0,C}){
  const colorMap={article:[C.tealBg,C.teal],h2:[C.purpleBg,C.purple],p:[C.blueBg,C.blue],ul:[C.amberBg,C.amber],li:[C.greenBg,C.green],div:[C.redBg,C.red]}
  return<div style={{paddingLeft:depth>0?16:0}}>{nodes.map((n,i)=>{
    const [bg,tc]=colorMap[n.tag]||[C.surface2,C.muted]
    return<div key={i} style={{marginBottom:4}}>
      <div style={{display:'flex',alignItems:'center',gap:5}}>
        <span style={{fontFamily:'monospace',fontSize:11,color:tc,background:bg,padding:'2px 7px',borderRadius:4}}>{'<'+n.tag+'>'}</span>
        {n.text&&<span style={{fontSize:11,color:C.muted}}>{n.text}</span>}
      </div>
      {n.children&&<RenderTree nodes={n.children} depth={depth+1} C={C}/>}
    </div>
  })}</div>
}

function PageNesting({C}){
  const [mode,setMode]=useState('valid')
  return<>
    <Tag label="Lesson 2 — Nesting rules" color="amber"/>
    <Heading>Not everything can go inside everything — nesting has rules</Heading>
    <Para>HTML elements have content models. Some can only contain certain types of children. Breaking these rules causes the browser to silently fix the tree in unpredictable ways.</Para>
    <div style={{display:'flex',gap:6,marginBottom:10}}>
      {['valid','broken'].map(m=><button key={m} onClick={()=>setMode(m)} style={{fontSize:12,padding:'5px 14px',borderRadius:7,cursor:'pointer',border:`0.5px solid ${mode===m?(m==='valid'?C.greenBd:C.redBd):C.border}`,background:mode===m?(m==='valid'?C.greenBg:C.redBg):'transparent',color:mode===m?(m==='valid'?C.green:C.red):C.muted}}>{m==='valid'?'Valid nesting':'Broken nesting'}</button>)}
    </div>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
      <div style={{background:C.surface2,borderRadius:8,padding:'10px 12px'}}>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>TREE STRUCTURE</div>
        <RenderTree nodes={NESTING_TREE[mode]} C={C}/>
      </div>
      <div style={{background:C.surface,border:`0.5px solid ${C.border}`,borderRadius:8,padding:'10px 12px'}}>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>BROWSER RENDERS</div>
        {mode==='valid'?
          <div>
            <h4 style={{margin:0,marginBottom:6,fontSize:14,color:C.text}}>Blog Post Title</h4>
            <p style={{margin:0,marginBottom:6,fontSize:12,color:C.muted}}>First paragraph...</p>
            <ul style={{margin:0,paddingLeft:16,fontSize:12,color:C.muted}}><li>Item one</li><li>Item two</li></ul>
          </div>:
          <div>
            <p style={{fontSize:12,color:C.red,margin:0,marginBottom:4}}>⚠ Browser auto-fixes tree</p>
            <p style={{fontSize:11,color:C.muted,margin:0,marginBottom:4}}>{'<p> inside <p>'} → browser closes first p early</p>
            <p style={{fontSize:11,color:C.muted,margin:0}}>{'<div> inside <ul>'} → unpredictable rendering</p>
          </div>
        }
      </div>
    </div>
    <div style={{display:'flex',flexDirection:'column',gap:6,marginBottom:10}}>
      {[
        {rule:'<ul> and <ol> can only contain <li>',ok:true},
        {rule:'<p> cannot contain block elements (<div>,<h1>,<ul>...)',ok:false},
        {rule:'<li> can contain anything — text, images, nested lists',ok:true},
        {rule:'<button> cannot contain another <button>',ok:false},
        {rule:'<a> cannot contain another <a>',ok:false},
        {rule:'<table> must have <tr> → <td>/<th> structure',ok:false},
      ].map((r,i)=><div key={i} style={{display:'flex',gap:8,alignItems:'center',background:C.surface2,borderRadius:6,padding:'6px 10px'}}>
        <span style={{fontSize:12,color:r.ok?C.green:C.red,minWidth:14}}>{r.ok?'✓':'✗'}</span>
        <span style={{fontFamily:'monospace',fontSize:11,color:C.text}}>{r.rule}</span>
      </div>)}
    </div>
    <WarnBox title="Why broken nesting causes mysterious bugs">
      The browser's auto-correction algorithm is not standardized. Different browsers fix broken HTML differently. A {'<p>'} inside a {'<p>'} might become two sibling {'<p>'} elements in Chrome but something else in Safari. Always validate your nesting — your mental model of the tree must match what the browser actually builds.
    </WarnBox>
  </>
}

const PAGES=[PageSemantic,PageNesting]
const PAGE_LABELS=['Semantic meaning','Nesting rules']
export default function WebLesson02_HTML({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
