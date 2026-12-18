// The scratchpad's window and toolbar controls: resize handles, buttons,
// colour swatches and the panel for typing a shape's numbers.
import { useRef } from 'react'
import { SHAPE_FIELDS, FILL_CAPABLE } from './geometry'

// ─── Resize handle ──────────────────────────────────────────────────────────

export function ResizeHandle({direction,onResize}) {
  const drag=useRef(false),start=useRef({})
  const onPD=e=>{e.stopPropagation();e.preventDefault();drag.current=true;start.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}
  const onPM=e=>{if(!drag.current)return;const dx=e.clientX-start.current.x,dy=e.clientY-start.current.y;start.current={x:e.clientX,y:e.clientY};onResize(direction,dx,dy)}
  const onPU=()=>{drag.current=false}
  const base={position:'absolute',zIndex:10,background:'transparent'}
  const styles={top:{...base,top:0,left:8,right:8,height:8,cursor:'ns-resize'},left:{...base,left:0,top:8,bottom:8,width:8,cursor:'ew-resize'},right:{...base,right:0,top:8,bottom:8,width:8,cursor:'ew-resize'},corner:{...base,top:0,left:0,width:16,height:16,cursor:'nwse-resize'}}
  return (
    <div style={styles[direction]} onPointerDown={onPD} onPointerMove={onPM} onPointerUp={onPU}>
      {direction==='top'&&<div style={{position:'absolute',top:2,left:'50%',transform:'translateX(-50%)',width:36,height:3,borderRadius:2,background:'var(--app-line-strong)'}}/>}
    </div>
  )
}

// ─── UI micro-components ────────────────────────────────────────────────────

export const Div=({c})=><div style={{width:1,height:18,background:c,flexShrink:0,margin:'0 3px'}}/>

export function TBtn({children,active,onClick,title}) {
  return <button onClick={onClick} title={title} style={{display:'flex',alignItems:'center',gap:4,padding:'5px 7px',borderRadius:8,border:'none',cursor:'pointer',flexShrink:0,background:active?'var(--app-accent-soft)':'transparent',color:active?'var(--app-accent)':'var(--app-muted)',fontSize:11,fontFamily:'system-ui,sans-serif',whiteSpace:'nowrap'}}>{children}</button>
}
export function IBtn({children,onClick,color,title,disabled}) {
  return <button onClick={onClick} title={title} disabled={disabled} style={{display:'flex',alignItems:'center',padding:'5px',borderRadius:8,border:'none',cursor:disabled?'default':'pointer',flexShrink:0,background:'transparent',color,opacity:disabled?0.3:1}}>{children}</button>
}
export function Swatch({c,active,onClick}) {
  return <button onClick={onClick} title={c} style={{width:18,height:18,borderRadius:'50%',flexShrink:0,background:c,cursor:'pointer',border:active?'2px solid var(--app-accent)':'1.5px solid rgba(0,0,0,0.18)',outline:active?'2px solid var(--app-accent)':'none',outlineOffset:1}}/>
}

// ─── Shape input panel ──────────────────────────────────────────────────────

export function ShapePanel({type, form, setForm, onCreate, onUpdate, selectedId, onClearSelection}) {
  const fields = SHAPE_FIELDS[type] || []
  const tbBg   = 'var(--app-sunk)'
  const bdr    = 'var(--app-line)'
  const ic     = 'var(--app-muted)'
  const inputStyle = {
    width:62, padding:'4px 6px', borderRadius:7, border:`1px solid ${bdr}`,
    background:'var(--app-panel)', color:'var(--app-text)',
    fontSize:12, fontFamily:'monospace', outline:'none',
  }
  const btnStyle=(accent)=>({
    padding:'5px 12px', borderRadius:8, border:'none', cursor:'pointer',
    background:accent, color:'var(--app-on-accent)', fontSize:11, fontWeight:600, flexShrink:0,
  })

  return (
    <div data-scratchpad-ui style={{background:tbBg,borderBottom:`1px solid ${bdr}`,padding:'7px 12px',display:'flex',flexWrap:'wrap',gap:8,alignItems:'flex-end',flexShrink:0}}>
      {fields.map(([key,label])=>(
        <label key={key} style={{display:'flex',flexDirection:'column',gap:3}}>
          <span style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.07em',color:ic,fontFamily:'system-ui'}}>{label}</span>
          <input
            type="number"
            value={form[key]??''}
            onChange={e=>setForm(prev=>({...prev,[key]:e.target.value}))}
            style={inputStyle}
          />
        </label>
      ))}
      {FILL_CAPABLE.has(type)&&(
        <label style={{display:'flex',flexDirection:'column',gap:3}}>
          <span style={{fontSize:9,textTransform:'uppercase',letterSpacing:'0.07em',color:ic,fontFamily:'system-ui'}}>Fill</span>
          <div style={{display:'flex',gap:3,alignItems:'center'}}>
            <input
              type="color"
              value={form.fill||'#ffffff'}
              onChange={e=>setForm(prev=>({...prev,fill:e.target.value}))}
              title="Set an explicit fill — overrides the auto stroke-tint"
              style={{width:28,height:24,padding:0,border:`1px solid ${bdr}`,borderRadius:6,cursor:'pointer',background:'none'}}
            />
            {form.fill&&(
              <button
                type="button"
                onClick={()=>setForm(prev=>({...prev,fill:''}))}
                title="Clear — back to auto stroke-tint"
                style={{fontSize:10,color:ic,background:'none',border:'none',cursor:'pointer',padding:'0 2px'}}
              >✕</button>
            )}
          </div>
        </label>
      )}
      <div style={{display:'flex',gap:6,alignItems:'flex-end',paddingBottom:1}}>
        <button style={btnStyle('var(--app-accent)')} onClick={onCreate}>+ Create</button>
        {selectedId&&<button style={btnStyle('var(--app-ok)')} onClick={onUpdate}>✓ Update</button>}
        {selectedId&&<button style={btnStyle('var(--app-muted)')} onClick={onClearSelection}>✕ Clear selection</button>}
      </div>
    </div>
  )
}
