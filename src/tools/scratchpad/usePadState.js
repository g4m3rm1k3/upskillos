// The scratchpad's drawing state and actions: freehand lines, geometry
// shapes, selection, snapping, undo, the grid, and opening and saving
// diagram files. ScratchPad (index.jsx) draws what this returns.
import { useRef, useEffect, useState, useCallback, useMemo } from 'react'
import { useContributorMode } from '../../hooks/useContributorMode.js'
import { buildSvgDocument, parseSvgToShapes } from './shapesToSvg.js'
import {
  FILL_CAPABLE, DEFAULTS, dist, parseViewBoxStr, applyTranslate, rdpFlat, shapeToForm, formToPoints,
  translatePts, OSNAP_THRESH, SNAP_DIST, getSnapPoints, findNearestSnap,
} from './geometry'
import {
  DEV_FS_API, DEFAULT_DIAGRAMS_DIR, LINES_KEY, SHAPES_KEY, SELECTED_SHAPE_KEY, GRID_KEY, load, save,
} from './padSettings.js'

export function usePadState({ isOpen, onClose, openFile, fitToViewBox }) {
  const { available: canEditProjectFiles } = useContributorMode()
  // ── draw state
  const [lines,    setLines]    = useState(()=>load(LINES_KEY,[]))
  const [tool,     setTool]     = useState('brush')
  const [color,    setColor]    = useState('#6366f1')
  const [sw,       setSw]       = useState(4)

  // ── file load/save — ScratchPad opens/edits/saves real diagram files
  // directly (talking to the dev-fs API), instead of
  // being a separate tool you have to send a sketch to.
  const [currentDir,setCurrentDir]=useState(DEFAULT_DIAGRAMS_DIR)
  const [fileList,setFileList]=useState([])
  const [filesLoaded,setFilesLoaded]=useState(false)
  const [currentFilePath,setCurrentFilePath]=useState(null)
  const [currentViewBox,setCurrentViewBox]=useState('0 0 720 480')
  const [vbEdit,setVbEdit]=useState('0 0 720 480') // editable copy — only commits to currentViewBox on Apply
  const [fileSaveMsg,setFileSaveMsg]=useState('')
  const [newFileName,setNewFileName]=useState('')
  const [showFileList,setShowFileList]=useState(true) // visible by default — hiding the only way to pick a file behind a toggle was the bug
  const [showCodePane,setShowCodePane]=useState(false)
  const pendingCodeRef=useRef(null)

  // ── geo state
  const [mode,       setMode]       = useState('draw')
  const [geoTool,    setGeoTool]    = useState('segment')
  const [shapes,     setShapes]     = useState(()=>load(SHAPES_KEY,[]))
  // Real undo history — a stack of shapes-array snapshots taken right before
  // each discrete edit (add/move/reshape/update/delete), not the old "pop
  // the last array element" behavior, which deleted whatever happened to be
  // last in the array regardless of what was actually just edited.
  const [history,setHistory]=useState([])
  const pushHistory=()=>setHistory(h=>[...h.slice(-49),shapes])
  // Monaco's onMount fires once and closes over whatever pushHistory was at
  // that moment — this ref keeps a current reference for that one call site.
  const pushHistoryRef=useRef(pushHistory)
  useEffect(()=>{ pushHistoryRef.current=pushHistory })
  const [inProg,       setInProg]       = useState(null)
  const [mousePos,     setMousePos]     = useState({x:0,y:0})
  const [selectedId,   setSelectedId]   = useState(null)
  const [snapCandidate,setSnapCandidate]= useState(null)
  const [editingTextId,setEditingTextId]= useState(null) // shape id currently showing the inline edit textarea
  // 'move' drags the selected shape as a whole; 'points' activates its
  // vertex/resize handles instead — these used to both be live at once on
  // any selected multi-point shape, so dragging a triangle near a vertex
  // reshaped it instead of moving it, with no way to choose which you meant.
  const [editMode,setEditMode]=useState('move')

  // ── shape input panel
  const [form, setForm] = useState(DEFAULTS.segment)

  // ── shared
  const [darkCanvas,setDarkCanvas]=useState(()=>document.documentElement.classList.contains('dark'))

  // ── grid
  const savedGrid=load(GRID_KEY,{show:false,step:50,snap:false,osnap:true,allDims:false})
  const [showGrid,    setShowGrid]    = useState(savedGrid.show)
  const [gridStep,    setGridStep]    = useState(savedGrid.step)
  const [snapToGrid,  setSnapToGrid]  = useState(savedGrid.snap)
  const [osnapOn,     setOsnapOn]     = useState(savedGrid.osnap??true)
  const [showAllDims, setShowAllDims] = useState(savedGrid.allDims??false)


  const isDrawing   = useRef(false)
  const stageRef    = useRef(null)
  const passthroughSvgRef=useRef(null)

  useEffect(()=>{save(LINES_KEY,lines)},[lines])
  useEffect(()=>{save(SHAPES_KEY,shapes)},[shapes])
  useEffect(()=>{try{
    if(selectedId==null) localStorage.removeItem(SELECTED_SHAPE_KEY)
    else localStorage.setItem(SELECTED_SHAPE_KEY,String(selectedId))
  }catch{}},[selectedId])
  useEffect(()=>{save(GRID_KEY,{show:showGrid,step:gridStep,snap:snapToGrid,osnap:osnapOn,allDims:showAllDims})},[showGrid,gridStep,snapToGrid,osnapOn,showAllDims])

  useEffect(()=>{
    const handleOpenForGeo=(event)=>{
      const detail=event?.detail||{}
      if(detail.mode==='geo') setMode('geo')
      if(detail.tool) setGeoTool(detail.tool)
    }
    window.addEventListener('oc-open-scratchpad',handleOpenForGeo)
    return()=>window.removeEventListener('oc-open-scratchpad',handleOpenForGeo)
  },[])

  // ── File load/save ──────────────────────────────────────────────────────

  const openFileByPath=useCallback((path)=>{
    setFileSaveMsg('Loading…')
    fetch(`${DEV_FS_API}/read?path=${encodeURIComponent(path)}`)
      .then(async r=>(r.ok ? r.text() : null)) // doesn't exist yet — start a blank canvas at this path instead of erroring
      .then(text=>{
        let vb='0 0 720 480'
        if (text == null) {
          setShapes([])
          setCurrentViewBox(vb)
        } else {
          const {shapes:parsed,viewBox}=parseSvgToShapes(text)
          setShapes(parsed)
          vb=viewBox||vb
          setCurrentViewBox(vb)
        }
        fitToViewBox(vb)
        setCurrentFilePath(path)
        // Freehand brush strokes are a separate, persisted "quick doodle"
        // layer that was never part of the SVG save/load pipeline — leaving
        // old scribbles from an unrelated session rendered on top of a real
        // diagram file is debris, not a feature.
        setLines([])
        setSelectedId(null)
        setHistory([]) // undo shouldn't be able to cross into a different file's content
        setMode('geo')
        setGeoTool('select') // opening a file is for editing what's there, not placing a new shape on top of it
        setFileSaveMsg('')
      })
      .catch(e=>{ setFileSaveMsg('Load error: '+e.message); setTimeout(()=>setFileSaveMsg(''),4000) })
  },[fitToViewBox])

  // Auto-target a course's diagrams folder (and optionally a specific file)
  // when ScratchPad is opened from the Lesson Builder's diagram buttons —
  // dir alone (no file yet) still needs to point file-list/save at the right
  // course folder, not whatever ScratchPad's own default happens to be.
  //
  // openFileByPathRef (not openFileByPath directly) is deliberate: openFileByPath
  // depends on fitToViewBox, which depends on canvasSize — and canvasSize
  // changes on practically any layout shift (e.g. the selected-shape info bar
  // appearing/disappearing resizes the canvas container, which the
  // ResizeObserver picks up). If openFileByPath were a dependency here, EVERY
  // such layout shift would re-run this effect and reload the file from
  // disk again — wiping selectedId/geoTool/history and re-fitting zoom each
  // time. That was the actual cause of "selection won't hold," "tool snaps
  // back to Select," and "zoom doesn't track the cursor": all three state
  // resets live inside openFileByPath, which was silently re-firing on
  // nearly every click. The ref keeps this effect reacting only to genuine
  // new open-requests (isOpen/openFile actually changing).
  const openFileByPathRef=useRef(openFileByPath)
  useEffect(()=>{ openFileByPathRef.current=openFileByPath })
  useEffect(()=>{
    if(!isOpen||!openFile) return
    if(openFile.dir) setCurrentDir(openFile.dir)
    if(openFile.filePath) openFileByPathRef.current(openFile.filePath)
  },[isOpen,openFile])

  // File list for the current course's diagrams folder
  useEffect(()=>{
    if(!isOpen||!canEditProjectFiles){
      setFileList([])
      setFilesLoaded(true)
      return
    }
    setFilesLoaded(false)
    fetch(`${DEV_FS_API}/list?dir=${encodeURIComponent(currentDir)}`)
      .then(r=>r.json())
      .then(data=>setFileList(Array.isArray(data)?data:[]))
      .catch(()=>setFileList([]))
      .finally(()=>setFilesLoaded(true))
  },[currentDir,isOpen,canEditProjectFiles])

  const saveToProject=useCallback(()=>{
    if(!canEditProjectFiles) { setFileSaveMsg('Project saving is available in local contributor mode.'); setTimeout(()=>setFileSaveMsg(''),4000); return }
    if(!currentFilePath) { setFileSaveMsg('Name a file first (use "+ New")'); setTimeout(()=>setFileSaveMsg(''),4000); return }
    setFileSaveMsg('Saving…')
    const xml=buildSvgDocument(shapes,currentViewBox)
    fetch(`${DEV_FS_API}/write`,{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({filePath:currentFilePath,content:xml}),
    })
      .then(r=>r.json())
      .then(data=>{
        setFileSaveMsg(data.ok?'Saved!':'Error: '+(data.error||'?'))
        if(data.ok){
          if(!fileList.some(f=>f.path===currentFilePath)){
            setFileList(prev=>[...prev,{name:currentFilePath.split('/').pop(),path:currentFilePath}])
          }
          // Lets any open LiveSvgPreview thumbnail (e.g. in the Lesson
          // Builder) know to re-fetch this exact file — a one-way "this
          // changed" signal, not a coupling back to whichever UI opened us.
          window.dispatchEvent(new CustomEvent('oc-svg-file-saved',{detail:{path:currentFilePath}}))
        }
      })
      .catch(e=>setFileSaveMsg('Error: '+e.message))
      .finally(()=>setTimeout(()=>setFileSaveMsg(''),3000))
  },[currentFilePath,currentViewBox,shapes,fileList,canEditProjectFiles])

  const createNewFile=useCallback(()=>{
    const name=newFileName.trim().replace(/\.svg$/i,'')+'.svg'
    if(!/^[\w-]+\.svg$/i.test(name)){ setFileSaveMsg('Use letters, numbers, - and _ only'); setTimeout(()=>setFileSaveMsg(''),4000); return }
    setShapes([])
    setCurrentViewBox('0 0 720 480')
    fitToViewBox('0 0 720 480')
    setCurrentFilePath(`${currentDir}/${name}`)
    setLines([])
    setSelectedId(null)
    setHistory([])
    setNewFileName('')
    setMode('geo')
    setGeoTool('select')
  },[newFileName,currentDir,fitToViewBox])

  const downloadSvg=useCallback(()=>{
    const filename=currentFilePath?currentFilePath.split('/').pop():'diagram.svg'
    const blob=new Blob([buildSvgDocument(shapes,currentViewBox)],{type:'image/svg+xml'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=url; a.download=filename; a.click()
    URL.revokeObjectURL(url)
  },[currentFilePath,shapes,currentViewBox])

  // Keep the editable viewBox field in sync when it changes from elsewhere
  // (opening a file, creating a new one) — only typing + Apply pushes the
  // other way, so dragging shapes around doesn't fight your typing mid-edit.
  useEffect(()=>{ setVbEdit(currentViewBox) },[currentViewBox])

  // Visible page-boundary rect — the exportable bounds, drawn so "in bounds"
  // vs "scratch space outside the file" is unmistakable at a glance.
  const vb=useMemo(()=>parseViewBoxStr(currentViewBox),[currentViewBox])

  const applyViewBox=useCallback(()=>{
    const parts=vbEdit.trim().split(/\s+/).map(Number)
    if(parts.length!==4||parts.some(Number.isNaN)){ setFileSaveMsg('viewBox needs 4 numbers: x y width height'); setTimeout(()=>setFileSaveMsg(''),4000); return }
    setCurrentViewBox(vbEdit.trim())
    // Apply used to only update export metadata — the editing canvas never
    // visibly resized, so "apply a bigger size" looked like it did nothing.
    fitToViewBox(vbEdit.trim())
  },[vbEdit,fitToViewBox])

  // Sync form ↔ selected shape
  useEffect(()=>{
    setEditMode('move') // every new selection starts in Move mode
    if(!selectedId) { setForm(DEFAULTS[geoTool]??{}); return }
    const s=shapes.find(s=>s.id===selectedId)
    if(s) setForm(shapeToForm(s))
    else  setSelectedId(null)
  },[selectedId]) // eslint-disable-line

  // When geo tool changes with nothing selected, reset form defaults
  useEffect(()=>{
    if(!selectedId) setForm(DEFAULTS[geoTool]??{})
  },[geoTool]) // eslint-disable-line

  // Keyboard
  useEffect(()=>{
    if(!isOpen) return
    const h=e=>{
      if(['Delete','Backspace'].includes(e.key)&&selectedId&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){
        pushHistory()
        setShapes(prev=>prev.filter(s=>s.id!==selectedId))
        setSelectedId(null)
      }
      if(e.key==='Escape') { setInProg(null); setSelectedId(null) }
    }
    window.addEventListener('keydown',h)
    return()=>window.removeEventListener('keydown',h)
  },[isOpen,selectedId,pushHistory])

  // ── Freehand
  // Relative (not raw) pointer position — accounts for the Stage's current
  // zoom/pan transform so shape coordinates stay correct in world-space
  // regardless of how far you've zoomed in.
  const getPos=e=>e.target.getStage().getRelativePointerPosition()

  const handleDrawDown=useCallback(e=>{
    if(mode!=='draw') return
    isDrawing.current=true
    const pos=getPos(e)
    setLines(prev=>[...prev,{tool,color:tool==='eraser'?null:color,sw,points:[pos.x,pos.y]}])
  },[mode,tool,color,sw])

  const handleDrawMove=useCallback(e=>{
    const pos=getPos(e)
    // OSNAP: compute nearest snap candidate for geo mode hover/preview
    if(mode==='geo'&&!isDrawing.current){
      let snap=null
      // Object snap (endpoints, midpoints, centers, quadrants, tangents)
      if(osnapOn){
        const allPts=getSnapPoints(shapes)
        snap=findNearestSnap(pos.x,pos.y,allPts,shapes)
      }
      // Grid snap as snap candidate (only if no object snap won)
      if(!snap&&showGrid&&snapToGrid&&gridStep>=1){
        const s=gridStep
        const gx=Math.round(pos.x/s)*s, gy=Math.round(pos.y/s)*s
        if(dist(pos.x,pos.y,gx,gy)<OSNAP_THRESH) snap={x:gx,y:gy,type:'grid'}
      }
      setSnapCandidate(snap)
      setMousePos(snap??pos)
    } else {
      setSnapCandidate(null)
      setMousePos(pos)
    }
    if(mode!=='draw'||!isDrawing.current) return
    e.evt.preventDefault()
    setLines(prev=>{
      const upd=[...prev]
      const last={...upd[upd.length-1]}
      last.points=[...last.points,pos.x,pos.y]
      upd[upd.length-1]=last
      return upd
    })
  },[mode,osnapOn,showGrid,snapToGrid,gridStep,shapes])

  const handleDrawUp=useCallback(()=>{
    if(mode!=='draw') return
    isDrawing.current=false
    setLines(prev=>{
      if(!prev.length) return prev
      const upd=[...prev]
      const last={...upd[upd.length-1]}
      last.points=rdpFlat(last.points)
      upd[upd.length-1]=last
      return upd
    })
  },[mode])

  // ── Geo click (point placement)
  const addShape=useCallback(shape=>{
    pushHistory()
    const id=shape.id??(Date.now()+Math.random())
    setShapes(prev=>[...prev,{...shape,id}])
    return id
  },[pushHistory])

  // Snap a raw canvas position to the nearest grid intersection when snap is on
  const snapPt = useCallback((x, y) => {
    if (!snapToGrid || gridStep < 1) return { x, y }
    const s = gridStep
    return { x: Math.round(x / s) * s, y: Math.round(y / s) * s }
  }, [snapToGrid, gridStep])

  const handleGeoClick=useCallback(e=>{
    if(mode!=='geo') return
    if(e.target!==e.target.getStage()) return
    // Clicking empty canvas always clears whatever was selected, regardless
    // of which tool is active — not just Select. By this point the click
    // already missed every shape (the e.target check above), so there's
    // nothing else this could be interfering with.
    setSelectedId(null); setEditingTextId(null)
    if(geoTool==='select') return
    const raw=getPos(e)
    // OSNAP takes priority over grid snap
    const {x,y}=snapCandidate??snapPt(raw.x,raw.y)
    // Text places on a single click and drops straight into inline edit —
    // no multi-click accumulation like the other tools.
    if(geoTool==='text') {
      pushHistory()
      const id=Date.now()+Math.random()
      setShapes(prev=>[...prev,{type:'text',points:[x,y],color,sw,fontSize:18,text:'',id}])
      setSelectedId(id)
      setEditingTextId(id)
      return
    }
    const NEEDS={segment:2,rect:2,circle:2,ellipse:2,triangle:3,sine:2}
    if(!inProg) { setInProg({type:geoTool,points:[x,y],color,sw}); return }
    const newPts=[...inProg.points,x,y]
    const nPts=newPts.length/2
    if(geoTool==='polygon') {
      if(nPts>=3&&dist(newPts[0],newPts[1],x,y)<SNAP_DIST) { addShape({...inProg}); setInProg(null) }
      else setInProg({...inProg,points:newPts})
      return
    }
    if(nPts>=NEEDS[geoTool]) {
      const extra=geoTool==='sine'?{cycles:+form.cycles||2}:{}
      addShape({...inProg,points:newPts,...extra}); setInProg(null)
    }
    else setInProg({...inProg,points:newPts})
  },[mode,geoTool,inProg,color,sw,addShape,snapPt,snapCandidate,form,pushHistory])

  const handleVertexUpdate=useCallback((shapeId,newPts)=>{
    pushHistory()
    setShapes(prev=>prev.map(s=>{
      if(s.id!==shapeId) return s
      const updated={...s,points:newPts}
      if(shapeId===selectedId) setForm(shapeToForm(updated))
      return updated
    }))
  },[selectedId,pushHistory])

  const finishPolygon=()=>{
    if(inProg?.type==='polygon'&&inProg.points.length>=6){ addShape(inProg); setInProg(null) }
  }

  // ── Shape drag
  const handleShapeDragEnd=useCallback((id,dx,dy)=>{
    pushHistory()
    setShapes(prev=>prev.map(s=>{
      if(s.id!==id) return s
      let pts=translatePts(s.points,dx,dy)
      // snap: translate anchor by a snapped delta, keep all other points offset-consistent
      if(snapToGrid && gridStep>=1) {
        const sx=Math.round(pts[0]/gridStep)*gridStep - pts[0]
        const sy=Math.round(pts[1]/gridStep)*gridStep - pts[1]
        pts=pts.map((v,i)=>i%2===0?v+sx:v+sy)
      }
      const updated={...s,points:pts}
      if(id===selectedId) setForm(shapeToForm(updated))
      return updated
    }))
  },[selectedId,snapToGrid,gridStep,pushHistory])

  // ── Shape panel create / update
  const handleCreate=()=>{
    const activeType=selectedId ? shapes.find(s=>s.id===selectedId)?.type??geoTool : geoTool
    const pts=formToPoints(activeType,form)
    if(!pts.length) return
    const extra={
      ...(activeType==='sine'?{cycles:+form.cycles||2}:{}),
      ...(activeType==='text'?{fontSize:+form.fontSize||18,text:'',rotation:+form.rotation||0}:{}),
      ...(activeType==='rect'?{rx:+form.rx||0}:{}),
      ...(FILL_CAPABLE.has(activeType)&&form.fill?{fill:form.fill}:{}),
    }
    const id=addShape({type:activeType,points:pts,color,sw,...extra})
    // Creating text via the form panel should drop straight into edit mode
    // too, same as clicking the canvas with the Text tool — otherwise a
    // blank placeholder appears with no obvious way to type into it.
    if(activeType==='text'){ setSelectedId(id); setEditingTextId(id) }
  }

  const handleUpdate=()=>{
    if(!selectedId) return
    const shape=shapes.find(s=>s.id===selectedId)
    if(!shape) return
    const pts=formToPoints(shape.type,form)
    if(!pts.length) return
    pushHistory()
    const extra={
      ...(shape.type==='sine'?{cycles:+form.cycles||2}:{}),
      ...(shape.type==='text'?{fontSize:+form.fontSize||18,rotation:+form.rotation||0}:{}),
      ...(shape.type==='rect'?{rx:+form.rx||0}:{}),
      ...(FILL_CAPABLE.has(shape.type)?{fill:form.fill||null}:{}),
    }
    // Don't overwrite color here — `color` is the global toolbar swatch, not
    // this shape's own color, and was silently recoloring whatever you hit
    // Update on. Update only ever changes what the form fields show.
    setShapes(prev=>prev.map(s=>s.id===selectedId?{...s,points:pts,...extra}:s))
  }

  // ── Undo / clear
  // Real undo — restores the last shapes-array snapshot taken right before
  // an edit, not the old "chop the last array element" behavior (which
  // deleted whatever happened to be last in the array, regardless of what
  // was actually just edited).
  const undo=()=>{
    if(inProg){setInProg(null);return}
    if(mode!=='geo'){ setLines(prev=>prev.slice(0,-1)); return }
    if(!history.length) return
    const prevShapes=history[history.length-1]
    setHistory(h=>h.slice(0,-1))
    setShapes(prevShapes)
    setSelectedId(null)
  }
  const clear=()=>{ pushHistory(); setLines([]); setShapes([]); setInProg(null); setSelectedId(null) }
  // Clears only old freehand brush strokes (e.g. leftover scribbles from a
  // past doodling session that got persisted to localStorage and were
  // bleeding through on top of a real diagram) without touching the
  // diagram's actual shapes.
  const clearLines=()=>setLines([])
  const handleClose=useCallback(()=>{
    setInProg(null)
    setSelectedId(null)
    onClose?.()
  },[onClose])
  const exportSelectionToOpenMat=useCallback(()=>{
    if(!selectedId) return
    window.dispatchEvent(new CustomEvent('oc-export-scratch-geometry'))
  },[selectedId])

  const pickColor=c=>{ setColor(c); if(mode==='draw') setTool('brush') }
  const brushActive=mode==='draw'&&tool==='brush'
  const canUndo=!!(inProg||(mode==='geo'?history.length:lines.length))
  const canClear=!!(lines.length||shapes.length)
  // Derived
  const isDraggable=mode==='geo'&&geoTool==='select'

  const showFinish=mode==='geo'&&inProg?.type==='polygon'&&inProg.points.length>=6
  const activeFormType=selectedId?shapes.find(s=>s.id===selectedId)?.type??geoTool:geoTool
  const passthroughShapes=shapes.filter(s=>s.type==='passthrough')
  const codeText=useMemo(()=>buildSvgDocument(shapes,currentViewBox),[shapes,currentViewBox])

  // Merge in the old SvgEditor's universal drag-anything technique for
  // passthrough elements — curved paths, <g> groups, gradients, anything the
  // shape model can't parse into a structured shape. It worked directly on
  // the real SVG DOM: click any element, drag it, it accumulates a
  // transform="translate(dx,dy)" via getScreenCTM() for the client-to-SVG-
  // userspace conversion. getScreenCTM() walks the full transform chain
  // including this SVG's own CSS transform (the zoom/pan translate+scale
  // below), so it self-corrects for zoom/pan with no manual math needed —
  // same destination as Konva's getRelativePointerPosition, reached
  // independently, so passthrough and structured-shape coordinates stay in
  // the same world-space frame.
  useEffect(()=>{
    const svg=passthroughSvgRef.current
    if(!svg) return
    const children=Array.from(svg.children)
    // Tag each top-level element with the shape id it corresponds to, by
    // document order (matches the order passthroughShapes were joined in) —
    // lets a drag update the right entry in `shapes`, and keeps Konva's own
    // selectedId in sync with whichever passthrough element you clicked.
    children.forEach((el,i)=>{ if(passthroughShapes[i]) el.dataset.shapeId=String(passthroughShapes[i].id) })
    if(!isDraggable) return // only interactive in Select mode — otherwise it'd intercept placement/drawing clicks
    const cleanups=[]
    children.forEach(el=>{
      const shapeId=el.dataset.shapeId
      el.style.cursor='grab'
      const startDrag=e=>{
        e.stopPropagation()
        const pt=svg.createSVGPoint()
        pt.x=e.clientX; pt.y=e.clientY
        const svgPt=pt.matrixTransform(svg.getScreenCTM().inverse())
        svg.querySelectorAll('[data-sel]').forEach(s=>{s.removeAttribute('data-sel');s.style.filter=''})
        el.setAttribute('data-sel','1')
        el.style.filter='drop-shadow(0 0 6px rgba(249,115,22,0.9))'
        setEditingTextId(null)
        if(shapeId) setSelectedId(shapeId)
        const drag={startX:svgPt.x,startY:svgPt.y,origTransform:el.getAttribute('transform')||'',accDx:0,accDy:0}
        const onMove=e2=>{
          const pt2=svg.createSVGPoint()
          pt2.x=e2.clientX; pt2.y=e2.clientY
          const cur=pt2.matrixTransform(svg.getScreenCTM().inverse())
          drag.accDx=cur.x-drag.startX; drag.accDy=cur.y-drag.startY
          el.setAttribute('transform',drag.origTransform)
          applyTranslate(el,drag.accDx,drag.accDy)
        }
        const onUp=()=>{
          el.removeEventListener('pointermove',onMove)
          if((drag.accDx||drag.accDy)&&shapeId){
            pushHistoryRef.current()
            // Strip the DOM-only tracking bits (data-shape-id, the
            // selection drop-shadow, the grab cursor) from a clone before
            // persisting — the live element keeps them for visual
            // feedback, but they must never leak into the saved SVG file.
            const clone=el.cloneNode(true)
            clone.removeAttribute('data-shape-id')
            clone.removeAttribute('data-sel')
            clone.style.filter=''
            clone.style.cursor=''
            if(clone.getAttribute('style')==='') clone.removeAttribute('style')
            const newRaw=clone.outerHTML
            setShapes(prev=>prev.map(s=>s.id===shapeId?{...s,raw:newRaw}:s))
          }
        }
        el.setPointerCapture?.(e.pointerId)
        el.addEventListener('pointermove',onMove)
        el.addEventListener('pointerup',onUp,{once:true})
      }
      el.addEventListener('pointerdown',startDrag)
      cleanups.push(()=>el.removeEventListener('pointerdown',startDrag))
    })
    return ()=>cleanups.forEach(fn=>fn())
  },[passthroughShapes,isDraggable])

  return {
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
  }
}
