import { useState } from 'react'
import { AhaBox, Callout, Heading, PagedViz, Para, Tag } from '../../../components/viz/PagedViz.jsx'

const CARD_DATA = [
  {name:'Alice Chen',role:'Frontend Engineer',avatar:'AC',online:true,tags:['React','TypeScript']},
  {name:'Bob Martin',role:'Backend Engineer',avatar:'BM',online:false,tags:['Node','PostgreSQL']},
  {name:'Carol White',role:'Designer',avatar:'CW',online:true,tags:['Figma','CSS']},
  {name:'Dave Kim',role:'DevOps',avatar:'DK',online:true,tags:['Docker','AWS']},
]

function UserCard({name,role,avatar,online,tags,C}){
  return<div style={{background:C.surface,border:`0.5px solid ${C.border}`,borderRadius:10,padding:'12px 14px',display:'flex',flexDirection:'column',gap:6}}>
    <div style={{display:'flex',alignItems:'center',gap:10}}>
      <div style={{width:36,height:36,borderRadius:'50%',background:C.blueBg,border:`0.5px solid ${C.blueBd}`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:500,color:C.blue,flexShrink:0}}>{avatar}</div>
      <div style={{flex:1}}>
        <div style={{fontSize:13,fontWeight:500,color:C.text}}>{name}</div>
        <div style={{fontSize:11,color:C.muted}}>{role}</div>
      </div>
      <div style={{width:8,height:8,borderRadius:'50%',background:online?C.green:C.hint}}/>
    </div>
    <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
      {tags.map(t=><span key={t} style={{fontSize:10,padding:'1px 7px',borderRadius:8,background:C.surface2,color:C.muted,border:`0.5px solid ${C.border}`}}>{t}</span>)}
    </div>
  </div>
}

function PageComponents({C}){
  const [highlighted,setHighlighted]=useState(null)
  const [editIdx,setEditIdx]=useState(null)
  const [cards,setCards]=useState(CARD_DATA)
  const toggleOnline=i=>setCards(c=>c.map((card,j)=>j===i?{...card,online:!card.online}:card))

  return<>
    <Tag label="Lesson 12 — Components" color="blue"/>
    <Heading>A component is a reusable piece of UI — one definition, many instances</Heading>
    <Para>The UserCard below is one component defined once. It's used four times with different data (props). Change the data, the UI changes. The structure, behaviour, and styling are all encapsulated in one place.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:10}}>
      {cards.map((card,i)=>(
        <div key={i} onMouseEnter={()=>setHighlighted(i)} onMouseLeave={()=>setHighlighted(null)} style={{outline:highlighted===i?`2px solid ${C.amber}`:'2px solid transparent',borderRadius:12,transition:'outline .15s',cursor:'pointer'}} onClick={()=>toggleOnline(i)}>
          <UserCard {...card} C={C}/>
        </div>
      ))}
    </div>
    <div style={{background:C.surface2,borderRadius:8,padding:'10px 14px',marginBottom:10,fontFamily:'monospace',fontSize:12,color:C.text,lineHeight:1.9}}>
      {`// One component definition
function UserCard({ name, role, avatar, online, tags }) {
  return <div>...</div>  // same structure every time
}

// Four usages — each with different props
<UserCard name="Alice" role="Frontend" online={true} />
<UserCard name="Bob"   role="Backend"  online={false} />
<UserCard name="Carol" role="Designer" online={true} />`}
    </div>
    <Callout color="amber" title="Click any card to toggle online status">
      Each card manages its own data independently. Toggling one does not affect others. This is encapsulation — each component instance has its own state, isolated from siblings.
    </Callout>
    <AhaBox title="Components are the unit of reuse in modern UI">
      Without components, you copy-paste HTML for every card — 100 users means 100 copies of the same markup. When the design changes you update 100 places. With components, you update one definition and all 100 instances update. This is why React, Vue, and Svelte are built around the component model.
    </AhaBox>
  </>
}

function PageProps({C}){
  const [name,setName]=useState('Alice')
  const [role,setRole]=useState('Frontend Engineer')
  const [online,setOnline]=useState(true)
  const [tags,setTags]=useState('React,TypeScript')
  const tagArr=tags.split(',').map(t=>t.trim()).filter(Boolean)

  return<>
    <Tag label="Lesson 12 — Props" color="amber"/>
    <Heading>Props are the inputs to a component — data flows down</Heading>
    <Para>Props (properties) are how you pass data into a component. They are read-only — a component receives props but does not modify them. Edit the props below and watch the card update.</Para>
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginBottom:10}}>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        {[{label:'name',val:name,set:setName},{label:'role',val:role,set:setRole},{label:'tags (comma separated)',val:tags,set:setTags}].map(f=>(
          <div key={f.label}>
            <div style={{fontSize:11,color:C.hint,marginBottom:3,fontFamily:'monospace'}}>{f.label}</div>
            <input value={f.val} onChange={e=>f.set(e.target.value)} style={{width:'100%',padding:'6px 10px',borderRadius:7,border:`0.5px solid ${C.border}`,background:C.surface2,color:C.text,fontSize:12,fontFamily:'monospace'}}/>
          </div>
        ))}
        <div>
          <div style={{fontSize:11,color:C.hint,marginBottom:3,fontFamily:'monospace'}}>online</div>
          <button onClick={()=>setOnline(!online)} style={{fontSize:12,padding:'5px 14px',borderRadius:7,cursor:'pointer',border:`0.5px solid ${online?C.greenBd:C.border}`,background:online?C.greenBg:'transparent',color:online?C.green:C.muted}}>{online?'true':'false'}</button>
        </div>
      </div>
      <div>
        <div style={{fontSize:10,color:C.hint,marginBottom:6}}>LIVE COMPONENT OUTPUT</div>
        <UserCard name={name||'(empty)'} role={role||'(empty)'} avatar={(name||'?')[0].toUpperCase()+(name||'?')[1]?.toUpperCase()||'?'} online={online} tags={tagArr} C={C}/>
        <div style={{marginTop:8,background:C.surface2,borderRadius:7,padding:'8px 10px',fontFamily:'monospace',fontSize:11,color:C.text,lineHeight:1.8}}>
          {`<UserCard\n  name="${name}"\n  role="${role}"\n  online={${online}}\n  tags={[${tagArr.map(t=>`"${t}"`).join(',')}]}\n/>`}
        </div>
      </div>
    </div>
    <Callout color="blue" title="Data flows one way: parent → child via props">
      A parent passes data down to children as props. Children cannot directly change their parent's state. If a child needs to signal something upward (like a button click), the parent passes a callback function as a prop, and the child calls it. This one-way flow makes data tracing predictable.
    </Callout>
  </>
}

const PAGES=[PageComponents,PageProps]
const PAGE_LABELS=['Reuse','Props']
export default function WebLesson12_Components({ params }) {
  return <PagedViz pages={PAGES} labels={PAGE_LABELS} step={params?.currentStep} />
}
