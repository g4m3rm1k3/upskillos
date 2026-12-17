import { Stage, Layer, Line, Circle as KonvaCircle } from 'react-konva'
import Editor from '@monaco-editor/react'
import {
  X, Trash2, Undo2, Pencil, Eraser, Sun, Moon, Minus, Plus,
  Check, MousePointer2, Triangle, Square, Circle, Hexagon,
  Grid3x3, Magnet, Crosshair, Ruler, PenLine, FolderOpen, Save, Download, FileCode2,
  Maximize2, Minimize2,
} from 'lucide-react'
import { parseSvgToShapes } from './shapesToSvg.js'
import { getSnapPoints, getHandles } from './geometry'
import { MIN_H } from './padSettings.js'
import { ShapeDisplay, ShapePreview, SnapIndicator, VertexHandles, ScaleHandle, GridLayer } from './CanvasShapes.jsx'
import { ResizeHandle, Div, TBtn, IBtn, Swatch, ShapePanel } from './PadControls.jsx'
import { usePadWindow } from './usePadWindow.js'
import { useCanvasView } from './useCanvasView.js'
import { usePadState } from './usePadState.js'

export const meta = {
  label: 'Scratchpad',
  group: 'engine',
  order: 10,
  icon: PenLine,
  colorClass: 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/30',
  eventTool: 'scratchpad',
}

// ─── Constants ─────────────────────────────────────────────────────────────

const PALETTE = [
  '#ef4444','#f97316','#facc15','#22c55e',
  '#06b6d4','#6366f1','#a855f7','#ec4899',
  '#ffffff','#94a3b8','#1e293b',
]

const GEO_TOOLS = [
  { id:'select',   label:'Select',   Icon:MousePointer2 },
  { id:'segment',  label:'Segment',  Icon:()=><span style={{fontSize:13,lineHeight:1}}>╱</span> },
  { id:'rect',     label:'Rect',     Icon:Square },
  { id:'circle',   label:'Circle',   Icon:Circle },
  { id:'ellipse',  label:'Ellipse',  Icon:()=><span style={{fontSize:13,lineHeight:1}}>⬭</span> },
  { id:'triangle', label:'Triangle', Icon:Triangle },
  { id:'polygon',  label:'Polygon',  Icon:Hexagon },
  { id:'sine',     label:'Sine',     Icon:()=><span style={{fontSize:13,lineHeight:1}}>∿</span> },
  { id:'text',     label:'Text',     Icon:()=><span style={{fontSize:13,lineHeight:1,fontWeight:700}}>T</span> },
]

// ─── Main ScratchPad ────────────────────────────────────────────────────────

export default function ScratchPad({isOpen,onClose,onSnap,openFile}) {
  const { panelW, panelH, panelPos, snapSide, maximized, setMaximized, isMobile, handleResize, startPanelDrag, onPanelDragMove, onPanelDragEnd } = usePadWindow({ onSnap })
  const { containerRef, canvasSize, zoom, stagePos, setStagePos, zoomBy, handleWheelZoom, resetZoom, fitToViewBox } = useCanvasView({ isOpen, panelW, panelH, isMobile })
  const {
    lines, tool, setTool, color, sw, setSw,
    fileList, filesLoaded, currentFilePath, setCurrentViewBox, vbEdit, setVbEdit,
    fileSaveMsg, newFileName, setNewFileName, showFileList, setShowFileList, showCodePane,
    setShowCodePane, pendingCodeRef, mode, setMode, geoTool, setGeoTool,
    shapes, setShapes, pushHistory, pushHistoryRef, inProg, setInProg,
    mousePos, selectedId, setSelectedId, snapCandidate, setSnapCandidate, editingTextId,
    setEditingTextId, editMode, setEditMode, form, setForm, darkCanvas,
    setDarkCanvas, showGrid, setShowGrid, gridStep, setGridStep, snapToGrid,
    setSnapToGrid, osnapOn, setOsnapOn, showAllDims, setShowAllDims, stageRef,
    passthroughSvgRef, openFileByPath, saveToProject, createNewFile, downloadSvg, vb,
    applyViewBox, handleDrawDown, handleDrawMove, handleDrawUp, handleGeoClick, handleVertexUpdate,
    finishPolygon, handleShapeDragEnd, handleCreate, handleUpdate, undo, clear,
    clearLines, handleClose, exportSelectionToOpenMat, pickColor, brushActive, canUndo,
    canClear, isDraggable, showFinish, activeFormType, passthroughShapes, codeText,
  } = usePadState({ isOpen, onClose, openFile, fitToViewBox })

  const bg=darkCanvas?'#0f172a':'#f8fafc'
  const tbBg=darkCanvas?'#1e293b':'#f1f5f9'
  const bdr=darkCanvas?'#334155':'#e2e8f0'
  const ic=darkCanvas?'#94a3b8':'#64748b'

  // Shared step input style
  const stepInputStyle={
    width:44,padding:'3px 5px',borderRadius:6,
    border:`1px solid ${bdr}`,
    background:darkCanvas?'#0f172a':'#fff',
    color:darkCanvas?'#e2e8f0':'#1e293b',
    fontSize:11,fontFamily:'monospace',outline:'none',
  }

  // Grid controls — reused in both mobile and desktop toolbars
  const gridControls = <>
    <IBtn onClick={()=>setShowGrid(v=>!v)} color={showGrid?'#6366f1':ic} title="Toggle grid">
      <Grid3x3 size={15}/>
    </IBtn>
    {showGrid&&<>
      <input type="number" value={gridStep} min={5} max={500} step={5}
        title="Grid step (px)"
        onChange={e=>setGridStep(Math.max(5,Math.min(500,+e.target.value||50)))}
        onKeyDown={e=>e.stopPropagation()}
        style={stepInputStyle}
      />
      <IBtn onClick={()=>setSnapToGrid(v=>!v)} color={snapToGrid?'#22c55e':ic} title="Snap to grid">
        <Magnet size={15}/>
      </IBtn>
    </>}
    {mode==='geo'&&<>
      <IBtn onClick={()=>setOsnapOn(v=>!v)} color={osnapOn?'#06b6d4':ic} title="Object snap (EP/MID/CTR/QD/TAN)">
        <Crosshair size={15}/>
      </IBtn>
      <IBtn onClick={()=>setShowAllDims(v=>!v)} color={showAllDims?'#f97316':ic} title="Show all dimensions">
        <Ruler size={15}/>
      </IBtn>
    </>}
  </>

  // Zoom controls — reused in both mobile and desktop toolbars. Scroll-wheel
  // zoom on the canvas already works; these buttons cover trackpads/touch
  // and give a numeric readout so you know how zoomed in you are.
  const zoomControls = <>
    <IBtn onClick={()=>zoomBy(1/1.25)} color={ic} title="Zoom out"><Minus size={13}/></IBtn>
    <button onClick={resetZoom} title="Reset zoom" style={{fontSize:10,fontFamily:'monospace',color:ic,background:'transparent',border:'none',cursor:'pointer',padding:'0 2px',minWidth:34}}>
      {Math.round(zoom*100)}%
    </button>
    <IBtn onClick={()=>zoomBy(1.25)} color={ic} title="Zoom in"><Plus size={13}/></IBtn>
  </>


  if(!isOpen) return null

  const mobileStyle={position:'fixed',bottom:0,left:0,right:0,height:Math.max(MIN_H,Math.min(panelH,window.innerHeight-60)),zIndex:120,display:'flex',flexDirection:'column',borderRadius:'16px 16px 0 0',overflow:'hidden',boxShadow:'0 -8px 40px rgba(0,0,0,0.3)',borderTop:`1px solid ${bdr}`,background:darkCanvas?'#1e293b':'#fff'}
  const _shared={zIndex:120,display:'flex',flexDirection:'column',overflow:'hidden',boxShadow:'0 8px 40px rgba(0,0,0,0.22)',border:`1px solid ${bdr}`,background:darkCanvas?'#1e293b':'#fff'}
  const desktopStyle=maximized
    ?{..._shared,position:'fixed',top:12,left:12,right:12,bottom:12,width:'auto',height:'auto',borderRadius:16}
    :snapSide
    ?{..._shared,position:'fixed',top:56,[snapSide]:0,bottom:0,width:panelW,borderRadius:snapSide==='left'?'0 16px 16px 0':'16px 0 0 16px'}
    :{..._shared,position:'fixed',...(panelPos?{left:panelPos.x,top:panelPos.y}:{bottom:'1rem',right:'1rem'}),width:panelW,height:panelH,borderRadius:16}
  const rowStyle={display:'flex',alignItems:'center',gap:4,padding:'5px 10px',background:tbBg,flexShrink:0,overflowX:'auto',overflowY:'hidden',scrollbarWidth:'none',msOverflowStyle:'none',WebkitOverflowScrolling:'touch',userSelect:'none'}

  return (
    <>
      {isMobile && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 119, background: 'rgba(0,0,0,0.4)' }}
          onClick={handleClose}
        />
      )}
    <div style={isMobile?mobileStyle:desktopStyle}>

      {/* Resize handles — not shown while maximized, since size is fixed to the viewport then */}
      {!isMobile&&!maximized&&<>
        <ResizeHandle direction="top" onResize={handleResize} darkCanvas={darkCanvas}/>
        {(!snapSide||snapSide==='right')&&<ResizeHandle direction="left" onResize={handleResize} darkCanvas={darkCanvas}/>}
        {snapSide==='left'&&<ResizeHandle direction="right" onResize={handleResize} darkCanvas={darkCanvas}/>}
        {!snapSide&&<ResizeHandle direction="corner" onResize={handleResize} darkCanvas={darkCanvas}/>}
      </>}
      {isMobile&&<ResizeHandle direction="top" onResize={handleResize} darkCanvas={darkCanvas}/>}

      {/* ══ MOBILE TOOLBAR ══ */}
      {isMobile ? <>
        {/* Row 1: mode + actions + close */}
        <div style={{...rowStyle,paddingTop:14,borderBottom:`1px solid ${bdr}`,gap:5}}>
          <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:ic,flexShrink:0}}>Scratch</span>
          <Div c={bdr}/>
          <TBtn active={mode==='draw'} onClick={()=>setMode('draw')} dark={darkCanvas}>Draw</TBtn>
          <TBtn active={mode==='geo'}  onClick={()=>setMode('geo')}  dark={darkCanvas}>Geo</TBtn>
          <div style={{flex:1}}/>
          {mode==='draw'&&<>
            <IBtn onClick={()=>setSw(w=>Math.max(1,w-2))} color={ic}><Minus size={13}/></IBtn>
            <div style={{width:Math.max(6,sw)+4,height:Math.max(6,sw)+4,borderRadius:'50%',background:tool==='eraser'?(darkCanvas?'#475569':'#cbd5e1'):color,border:`1.5px solid ${bdr}`,flexShrink:0}}/>
            <IBtn onClick={()=>setSw(w=>Math.min(32,w+2))} color={ic}><Plus size={13}/></IBtn>
            <Div c={bdr}/>
          </>}
          <IBtn onClick={()=>setDarkCanvas(d=>!d)} color={ic}>{darkCanvas?<Sun size={15}/>:<Moon size={15}/>}</IBtn>
          <Div c={bdr}/>
          {gridControls}
          <Div c={bdr}/>
          {zoomControls}
          <Div c={bdr}/>
          <IBtn onClick={undo}  color={ic}      disabled={!canUndo}><Undo2 size={15}/></IBtn>
          <IBtn onClick={clear} color="#ef4444" disabled={!canClear}><Trash2 size={15}/></IBtn>
          {mode==='geo'&&lines.length>0&&<IBtn onClick={clearLines} color="#f97316" title="Clear leftover scribbles (keeps the diagram)"><Eraser size={15}/></IBtn>}
          {mode==='geo'&&selectedId&&<><Div c={bdr}/><TBtn active={false} onClick={exportSelectionToOpenMat} dark={darkCanvas}>Send</TBtn></>}
          <Div c={bdr}/>
          <IBtn onClick={handleClose} color={ic}><X size={16}/></IBtn>
        </div>
        {/* Row 2: tools */}
        <div style={{...rowStyle,borderBottom:`1px solid ${bdr}`}}>
          {mode==='draw'?<>
            <TBtn active={tool==='brush'}  onClick={()=>setTool('brush')}  dark={darkCanvas}><Pencil size={14}/> Brush</TBtn>
            <TBtn active={tool==='eraser'} onClick={()=>setTool('eraser')} dark={darkCanvas}><Eraser size={14}/> Erase</TBtn>
          </>:<>
            {GEO_TOOLS.map(({id,label,Icon})=><TBtn key={id} active={geoTool===id} onClick={()=>{setGeoTool(id);setInProg(null);setSelectedId(null)}} dark={darkCanvas}><Icon size={13}/> {label}</TBtn>)}
            {showFinish&&<TBtn active={false} onClick={finishPolygon} dark={darkCanvas}><Check size={13}/> Finish</TBtn>}
          </>}
        </div>
        {/* Row 3: color grid (4 cols) */}
        <div style={{background:tbBg,borderBottom:`1px solid ${bdr}`,padding:'8px 12px',display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:8,justifyItems:'center',flexShrink:0}}>
          {PALETTE.map(c=><Swatch key={c} c={c} active={brushActive&&color===c} onClick={()=>pickColor(c)}/>)}
        </div>
      </>

      /* ══ DESKTOP TOOLBAR ══ */
      :<div
        onPointerDown={startPanelDrag} onPointerMove={onPanelDragMove} onPointerUp={onPanelDragEnd}
        style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:4,padding:'6px 10px',background:tbBg,flexShrink:0,borderBottom:`1px solid ${bdr}`,cursor:'grab',userSelect:'none',touchAction:'none'}}
      >
        <span style={{fontSize:11,fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:ic,flexShrink:0,marginRight:2}}>Scratch</span>
        <Div c={bdr}/>
        <TBtn active={mode==='draw'} onClick={()=>setMode('draw')} dark={darkCanvas}><Pencil size={13}/> Draw</TBtn>
        <TBtn active={mode==='geo'}  onClick={()=>setMode('geo')}  dark={darkCanvas}><Triangle size={13}/> Geo</TBtn>
        <Div c={bdr}/>
        {mode==='draw'?<>
          <TBtn active={tool==='brush'}  onClick={()=>setTool('brush')}  dark={darkCanvas}><Pencil size={13}/></TBtn>
          <TBtn active={tool==='eraser'} onClick={()=>setTool('eraser')} dark={darkCanvas}><Eraser size={13}/></TBtn>
          <Div c={bdr}/>
          <IBtn onClick={()=>setSw(w=>Math.max(1,w-2))} color={ic}><Minus size={12}/></IBtn>
          <div style={{width:Math.max(6,sw)+6,height:Math.max(6,sw)+6,borderRadius:'50%',background:tool==='eraser'?(darkCanvas?'#475569':'#cbd5e1'):color,border:`1.5px solid ${bdr}`,flexShrink:0}}/>
          <IBtn onClick={()=>setSw(w=>Math.min(32,w+2))} color={ic}><Plus size={12}/></IBtn>
        </>:<>
          {GEO_TOOLS.map(({id,label,Icon})=><TBtn key={id} active={geoTool===id} onClick={()=>{setGeoTool(id);setInProg(null);setSelectedId(null)}} dark={darkCanvas}><Icon size={13}/> <span style={{fontSize:10}}>{label}</span></TBtn>)}
          {showFinish&&<TBtn active={false} onClick={finishPolygon} dark={darkCanvas}><Check size={13}/> <span style={{fontSize:10}}>Finish</span></TBtn>}
        </>}
        <Div c={bdr}/>
        {PALETTE.map(c=><Swatch key={c} c={c} active={brushActive&&color===c} onClick={()=>pickColor(c)}/>)}
        <Div c={bdr}/>
        {gridControls}
        <Div c={bdr}/>
        {zoomControls}
        <Div c={bdr}/>
        <IBtn onClick={()=>setDarkCanvas(d=>!d)} color={ic}>{darkCanvas?<Sun size={15}/>:<Moon size={15}/>}</IBtn>
        <Div c={bdr}/>
        <IBtn onClick={undo}  color={ic}      disabled={!canUndo}><Undo2 size={15}/></IBtn>
        <IBtn onClick={clear} color="#ef4444" disabled={!canClear}><Trash2 size={15}/></IBtn>
        {mode==='geo'&&selectedId&&<><Div c={bdr}/><TBtn active={false} onClick={exportSelectionToOpenMat} dark={darkCanvas}>Send to OpenMAT</TBtn></>}
        <Div c={bdr}/>
        <IBtn onClick={()=>setMaximized(m=>!m)} color={maximized?'#6366f1':ic} title={maximized?'Restore':'Maximize'}>
          {maximized?<Minimize2 size={14}/>:<Maximize2 size={14}/>}
        </IBtn>
        <Div c={bdr}/>
        <IBtn onClick={handleClose} color={ic}><X size={15}/></IBtn>
      </div>}

      {/* ══ FILE BAR — open/save real diagram files, always available ══ */}
      <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 10px',background:tbBg,borderBottom:`1px solid ${bdr}`,flexWrap:'wrap'}}>
        <IBtn onClick={()=>setShowFileList(v=>!v)} color={showFileList?'#6366f1':ic} title="Browse diagram files">
          <FolderOpen size={14}/>
        </IBtn>
        <span style={{fontSize:11,fontFamily:'monospace',color:ic,flexShrink:0,maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
          {currentFilePath ? currentFilePath.split('/').pop() : 'No file open — sketching only'}
        </span>
        <span style={{fontSize:10,color:ic,flexShrink:0}}>viewBox:</span>
        <input
          value={vbEdit}
          onChange={e=>setVbEdit(e.target.value)}
          onKeyDown={e=>{ e.stopPropagation(); if(e.key==='Enter') applyViewBox() }}
          title="x y width height — the SVG canvas's own size, not the panel window"
          style={{fontSize:10,fontFamily:'monospace',borderRadius:6,padding:'2px 5px',border:`1px solid ${bdr}`,background:darkCanvas?'#0f172a':'#fff',color:darkCanvas?'#e2e8f0':'#1e293b',width:90,flexShrink:0}}
        />
        <button onClick={applyViewBox} style={{fontSize:10,padding:'2px 6px',borderRadius:6,border:`1px solid ${bdr}`,background:'transparent',color:ic,cursor:'pointer',flexShrink:0}}>Apply</button>
        <div style={{flex:'1 1 auto',minWidth:0}}/>
        {fileSaveMsg && <span style={{fontSize:10,color:/error/i.test(fileSaveMsg)?'#f87171':'#4ade80',flexShrink:0}}>{fileSaveMsg}</span>}
        <IBtn onClick={saveToProject} color={currentFilePath?'#22c55e':ic} title="Save to project (overwrites the open file)" disabled={!currentFilePath}>
          <Save size={14}/>
        </IBtn>
        <IBtn onClick={downloadSvg} color={ic} title="Download SVG to your machine">
          <Download size={14}/>
        </IBtn>
        <IBtn onClick={()=>setShowCodePane(v=>!v)} color={showCodePane?'#6366f1':ic} title="Toggle SVG source code pane">
          <FileCode2 size={14}/>
        </IBtn>
      </div>
      {showFileList && (
        <div style={{display:'flex',alignItems:'center',gap:6,padding:'5px 10px',background:tbBg,borderBottom:`1px solid ${bdr}`,flexWrap:'wrap'}}>
          <input value={newFileName} onChange={e=>setNewFileName(e.target.value)}
            onKeyDown={e=>{e.stopPropagation(); if(e.key==='Enter') createNewFile()}}
            placeholder="new-diagram.svg"
            style={{fontSize:11,fontFamily:'monospace',borderRadius:6,padding:'3px 6px',border:`1px solid ${bdr}`,background:darkCanvas?'#0f172a':'#fff',color:darkCanvas?'#e2e8f0':'#1e293b',width:130}}
          />
          <button onClick={createNewFile} disabled={!newFileName.trim()} style={{fontSize:11,padding:'3px 8px',borderRadius:6,border:'none',background:'#238636',color:'#fff',cursor:'pointer',opacity:newFileName.trim()?1:0.5}}>+ New</button>
          <div style={{width:1,height:16,background:bdr}}/>
          {!filesLoaded && fileList.length===0 && <span style={{fontSize:11,color:ic,fontStyle:'italic'}}>Loading…</span>}
          {filesLoaded && fileList.length===0 && <span style={{fontSize:11,color:ic,fontStyle:'italic'}}>No diagrams yet in this course</span>}
          {fileList.length>0 && (
            <select
              value={currentFilePath||''}
              onChange={e=>{ if(e.target.value) openFileByPath(e.target.value) }}
              style={{fontSize:11,fontFamily:'monospace',borderRadius:6,padding:'3px 6px',border:`1px solid ${bdr}`,background:darkCanvas?'#0f172a':'#fff',color:darkCanvas?'#e2e8f0':'#1e293b',maxWidth:180}}
            >
              <option value="">Open existing…</option>
              {fileList.map(f=><option key={f.path} value={f.path}>{f.name}</option>)}
            </select>
          )}
        </div>
      )}

      {/* ══ SHAPE INPUT PANEL (geo mode only) ══ */}
      {mode==='geo'&&(
        <ShapePanel
          type={activeFormType}
          form={form}
          setForm={setForm}
          onCreate={handleCreate}
          onUpdate={selectedId?handleUpdate:null}
          selectedId={selectedId}
          onClearSelection={()=>{setSelectedId(null);setEditingTextId(null)}}
          darkCanvas={darkCanvas}
        />
      )}

      {/* ══ CANVAS + optional code pane, side by side ══ */}
      <div style={{display:'flex',flex:1,minHeight:0,overflow:'hidden'}}>
      <div ref={containerRef} style={{position:'relative',flex:1,overflow:'hidden',background:bg,cursor:isDraggable?'grab':mode==='draw'?tool==='eraser'?'cell':'crosshair':'crosshair',touchAction:'none'}}>
        {/* Reference layer — real SVG markup for imported elements the shape
            tools can't fully parse (curved paths, <g> groups, gradients,
            <style> blocks). Transformed to track the Konva canvas's zoom/pan
            so it stays visually aligned. Click-and-drag works on these too
            (in Select mode) via the same getScreenCTM()-based technique the
            old SvgEditor used — they're draggable as a whole even though
            they're not reshapeable/recolorable via the shape panel; deeper
            edits still go through the code pane. */}
        {passthroughShapes.length>0 && (
          <>
            <svg
              ref={passthroughSvgRef}
              width={canvasSize.w} height={canvasSize.h}
              style={{position:'absolute',top:0,left:0,pointerEvents:isDraggable?'auto':'none',transform:`translate(${stagePos.x}px,${stagePos.y}px) scale(${zoom})`,transformOrigin:'0 0'}}
              dangerouslySetInnerHTML={{__html: passthroughShapes.map(s=>s.raw).join('')}}
            />
            <div style={{position:'absolute',bottom:8,left:8,fontSize:10,fontFamily:'system-ui, sans-serif',padding:'3px 8px',borderRadius:6,background:darkCanvas?'rgba(15,23,42,0.85)':'rgba(255,255,255,0.9)',color:darkCanvas?'#94a3b8':'#64748b',pointerEvents:'none',zIndex:4}}>
              {passthroughShapes.length} reference element{passthroughShapes.length===1?'':'s'} — draggable as a whole, not reshapeable (curves/groups/gradients)
            </div>
          </>
        )}
        {canvasSize.w>0&&(
          <Stage ref={stageRef} width={canvasSize.w} height={canvasSize.h}
            scaleX={zoom} scaleY={zoom} x={stagePos.x} y={stagePos.y}
            draggable={isDraggable}
            onDragEnd={e=>{ if(e.target===e.target.getStage()) setStagePos({x:e.target.x(),y:e.target.y()}) }}
            onWheel={handleWheelZoom}
            onMouseDown={handleDrawDown} onMousemove={handleDrawMove} onMouseup={handleDrawUp}
            onTouchStart={handleDrawDown} onTouchMove={handleDrawMove} onTouchEnd={handleDrawUp}
            onClick={handleGeoClick} onTap={handleGeoClick}
          >
            {/* Layer 0: grid */}
            {showGrid&&<GridLayer width={canvasSize.w} height={canvasSize.h} step={gridStep} darkCanvas={darkCanvas}/>}
            {/* Page boundary — the file's actual viewBox, in world coordinates.
                Everything inside this dashed rect is "on the page" and will
                actually show up when the SVG is used; everything outside it
                is scratch space that gets clipped on export. */}
            {vb&&mode==='geo'&&(
              <Layer listening={false}>
                <Line
                  points={[vb.x,vb.y, vb.x+vb.w,vb.y, vb.x+vb.w,vb.y+vb.h, vb.x,vb.y+vb.h]}
                  closed stroke="#f97316" strokeWidth={1.5/zoom} dash={[8/zoom,5/zoom]} fill="transparent"
                />
              </Layer>
            )}
            {/* Layer 1: freehand (eraser uses destination-out on this canvas) */}
            <Layer>
              {lines.map((line,i)=>(
                <Line key={i} points={line.points}
                  stroke={line.tool==='eraser'?bg:line.color}
                  strokeWidth={line.sw} tension={0.4} lineCap="round" lineJoin="round"
                  globalCompositeOperation={line.tool==='eraser'?'destination-out':'source-over'}
                />
              ))}
            </Layer>
            {/* Layer 2: geometry shapes + preview */}
            <Layer>
              {shapes.map(shape=>(
                <ShapeDisplay key={shape.id} shape={shape}
                  selected={shape.id===selectedId}
                  darkCanvas={darkCanvas}
                  draggable={isDraggable && !(shape.id===selectedId && editMode==='points')}
                  selectable={geoTool==='select'}
                  showDims={showAllDims||shape.id===selectedId}
                  onSelect={id=>{
                    // Always selects the clicked shape — it used to toggle
                    // off when re-clicking an already-selected shape, which
                    // fought "hold the selection until something else is
                    // picked." Also always resolves editingTextId against
                    // the NEWLY clicked shape (clearing it for non-text),
                    // instead of leaving a stale text editor open for a
                    // shape that's no longer selected.
                    setSelectedId(id)
                    const s=shapes.find(s=>s.id===id)
                    setEditingTextId(s?.type==='text'?id:null)
                  }}
                  onDragEnd={handleShapeDragEnd}
                />
              ))}
              <ShapePreview inProg={inProg} mx={mousePos.x} my={mousePos.y} color={color} sw={sw} cycles={form.cycles}/>
              {inProg?.points&&Array.from({length:inProg.points.length/2},(_,i)=>(
                <KonvaCircle key={i} x={inProg.points[i*2]} y={inProg.points[i*2+1]} radius={4} fill={color} listening={false}/>
              ))}
            </Layer>
            {/* Layer 3: vertex handles + snap indicator (always on top) */}
            <Layer>
              {isDraggable&&selectedId&&editMode==='points'&&(()=>{
                const sel=shapes.find(s=>s.id===selectedId)
                if(!sel) return null
                const snapPts=getSnapPoints(shapes.filter(s=>s.id!==selectedId))
                return <VertexHandles
                  shape={sel}
                  zoom={zoom}
                  snapPts={snapPts}
                  shapes={shapes.filter(s=>s.id!==selectedId)}
                  onUpdate={handleVertexUpdate}
                  onSnapChange={setSnapCandidate}
                  darkCanvas={darkCanvas}
                />
              })()}
              {isDraggable&&selectedId&&editMode==='move'&&(()=>{
                const sel=shapes.find(s=>s.id===selectedId)
                if(!sel||(sel.type!=='triangle'&&sel.type!=='polygon')) return null
                return <ScaleHandle shape={sel} zoom={zoom} onUpdate={handleVertexUpdate} darkCanvas={darkCanvas}/>
              })()}
              {mode==='geo'&&<SnapIndicator snap={snapCandidate} zoom={zoom}/>}
            </Layer>
          </Stage>
        )}

        {/* Inline text editor — a real <textarea> positioned exactly over the
            Konva text node, so typing happens directly on the canvas (not in
            a popup). Stays open through ShapePanel field interactions (size,
            rotation, color) — it only closes via Escape, selecting a
            different shape, or clicking empty canvas, all of which already
            clear editingTextId explicitly elsewhere. It used to also close
            (and even delete the shape if still empty) on every blur, which
            fired the instant focus left the textarea for ANY reason —
            including clicking another field to keep editing the SAME shape
            — making selection look like it randomly broke. No onBlur here
            anymore; abandoned blank text just stays as the existing faint
            "Text" placeholder, deletable like any other shape. */}
        {editingTextId && (() => {
          const editingShape = shapes.find(s => s.id === editingTextId)
          if (!editingShape) return null
          const [tx, ty] = editingShape.points
          const stopEditing = () => setEditingTextId(null)
          return (
            <textarea
              autoFocus
              value={editingShape.text ?? ''}
              onChange={e => {
                const val = e.target.value
                setShapes(prev => prev.map(s => s.id === editingTextId ? { ...s, text: val } : s))
              }}
              onKeyDown={e => {
                e.stopPropagation()
                if (e.key === 'Escape') stopEditing()
              }}
              rows={1}
              style={{
                position: 'absolute',
                left: tx * zoom + stagePos.x,
                top: ty * zoom + stagePos.y - 2,
                // Content-driven width so this matches the actual single-line
                // Konva text render underneath — it used to only have a
                // minWidth, so the textarea wrapped narrower than the real
                // text and looked like a duplicated/broken second copy.
                width: Math.max(60, (editingShape.text ?? '').length * (editingShape.fontSize ?? 18) * zoom * 0.62) + 16,
                height: (editingShape.fontSize ?? 18) * zoom * 1.4,
                whiteSpace: 'pre',
                overflow: 'hidden',
                resize: 'none',
                fontSize: (editingShape.fontSize ?? 18) * zoom,
                fontFamily: 'system-ui, sans-serif',
                color: editingShape.color,
                background: darkCanvas ? 'rgba(15,23,42,0.9)' : 'rgba(255,255,255,0.9)',
                border: '1px dashed #f97316',
                outline: 'none',
                padding: 0,
                lineHeight: 1.2,
                zIndex: 5,
              }}
            />
          )
        })()}
      </div>

      {/* ══ CODE PANE — live SVG source, edits apply on blur ══ */}
      {showCodePane && (
        <div style={{width:'42%',minWidth:260,borderLeft:`1px solid ${bdr}`,display:'flex',flexDirection:'column'}}>
          <div style={{padding:'4px 10px',fontSize:10,color:ic,background:tbBg,borderBottom:`1px solid ${bdr}`,flexShrink:0}}>
            SVG source — edit and click away to apply
          </div>
          <div style={{flex:1,minHeight:0}}>
            <Editor
              value={codeText}
              language="xml"
              theme="vs-dark"
              options={{fontSize:11,minimap:{enabled:false},wordWrap:'on',scrollBeyondLastLine:false,automaticLayout:true}}
              onChange={v=>{ pendingCodeRef.current=v }}
              onMount={editor=>{
                editor.onDidBlurEditorWidget(()=>{
                  if(pendingCodeRef.current==null) return
                  pushHistoryRef.current()
                  const {shapes:parsed,viewBox}=parseSvgToShapes(pendingCodeRef.current)
                  setShapes(parsed)
                  if(viewBox) setCurrentViewBox(viewBox)
                  pendingCodeRef.current=null
                })
              }}
            />
          </div>
        </div>
      )}
      </div>

      {/* ══ SELECTED SHAPE INFO BAR ══ */}
      {selectedId&&(()=>{
        const selShape=shapes.find(s=>s.id===selectedId)
        const hasHandles=selShape&&getHandles(selShape).length>0
        return (
        <div data-scratchpad-ui style={{padding:'4px 12px',background:tbBg,borderTop:`1px solid ${bdr}`,display:'flex',alignItems:'center',gap:8,flexShrink:0}}>
          <span style={{fontSize:11,color:'#f97316',fontWeight:600}}>
            {selShape?.type}
          </span>
          <span style={{fontSize:11,color:ic,opacity:0.7}}>
            {editMode==='move'?'drag to move whole shape':'drag handles to reshape'} · Delete to remove
          </span>
          {hasHandles&&(
            <div style={{display:'flex',borderRadius:8,overflow:'hidden',border:`1px solid ${bdr}`}}>
              <button onClick={()=>setEditMode('move')} style={{padding:'4px 10px',border:'none',cursor:'pointer',fontSize:11,fontWeight:600,background:editMode==='move'?'#6366f1':'transparent',color:editMode==='move'?'#fff':ic}}>✥ Move</button>
              <button onClick={()=>setEditMode('points')} style={{padding:'4px 10px',border:'none',cursor:'pointer',fontSize:11,fontWeight:600,background:editMode==='points'?'#6366f1':'transparent',color:editMode==='points'?'#fff':ic}}>⌖ Edit points</button>
            </div>
          )}
          <div style={{flex:1}}/>
          <button onClick={exportSelectionToOpenMat} style={{padding:'4px 10px',borderRadius:8,border:'none',background:'#2563eb',color:'#fff',fontSize:11,fontWeight:600,cursor:'pointer'}}>Send to OpenMAT</button>
          <IBtn onClick={()=>{pushHistory();setShapes(prev=>prev.filter(s=>s.id!==selectedId));setSelectedId(null)}} color="#ef4444"><Trash2 size={13}/></IBtn>
        </div>
        )
      })()}
    </div>
    </>
  )
}
