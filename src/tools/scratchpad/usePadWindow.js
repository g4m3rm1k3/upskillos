// The scratchpad window: its size (remembered), position, dragging, snapping
// to the left or right edge, maximising, and the phone layout.
import { useRef, useEffect, useState, useCallback } from 'react'
import { SIZE_KEY, MIN_W, MIN_H, DEFAULT_W, DEFAULT_H, SNAP_MARGIN, load, save } from './padSettings.js'

export function usePadWindow({ onSnap }) {
  // Default to a large fraction of the actual screen (not a fixed pixel
  // size) so it's properly usable for file editing on any monitor — and
  // take the larger of that and whatever was previously saved, so anyone
  // who used Scratchpad before this session isn't stuck with an old tiny
  // size silently overriding it.
  const bigDefaultW=typeof window!=='undefined'?Math.min(window.innerWidth*0.9,1400):DEFAULT_W
  const bigDefaultH=typeof window!=='undefined'?Math.min(window.innerHeight*0.85,950):DEFAULT_H
  const saved=load(SIZE_KEY,null)
  const [panelW,setPanelW]=useState(Math.max(saved?.w??0,bigDefaultW))
  const [panelH,setPanelH]=useState(Math.max(saved?.h??0,bigDefaultH))
  const [panelPos,setPanelPos]=useState(null)
  const [snapSide,setSnapSide]=useState(null)
  const [maximized,setMaximized]=useState(false)
  const dragState   = useRef({active:false,moved:false,startX:0,startY:0,origX:0,origY:0})
  const [isMobile,  setIsMobile]  =useState(()=>window.innerWidth<640)
  useEffect(()=>{
    const chk=()=>setIsMobile(window.innerWidth<640)
    window.addEventListener('resize',chk)
    return()=>window.removeEventListener('resize',chk)
  },[])

  useEffect(()=>{if(!isMobile)save(SIZE_KEY,{w:panelW,h:panelH})},[panelW,panelH,isMobile])
  const handleResize=useCallback((dir,dx,dy)=>{
    const maxW=snapSide?Math.floor(window.innerWidth*0.45):window.innerWidth-24
    if(dir==='top'||dir==='corner') setPanelH(h=>Math.max(MIN_H,Math.min(h-dy,window.innerHeight-80)))
    if(dir==='left'||dir==='corner') setPanelW(w=>{const n=Math.max(MIN_W,Math.min(w-dx,maxW));if(snapSide) onSnap?.(snapSide,n);return n})
    if(dir==='right') setPanelW(w=>{const n=Math.max(MIN_W,Math.min(w+dx,maxW));if(snapSide) onSnap?.(snapSide,n);return n})
  },[snapSide,onSnap])

  const startPanelDrag=useCallback(e=>{
    if(isMobile||maximized) return
    if(e.target.closest('button,input,select,textarea,a')) return
    e.stopPropagation()
    let origX,origY
    if(snapSide==='left'){origX=0;origY=56}
    else if(snapSide==='right'){origX=window.innerWidth-panelW;origY=56}
    else if(panelPos){origX=panelPos.x;origY=panelPos.y}
    else{origX=window.innerWidth-panelW-16;origY=window.innerHeight-panelH-16}
    dragState.current={active:true,moved:false,startX:e.clientX,startY:e.clientY,origX,origY}
    if(snapSide){setSnapSide(null);onSnap?.(null,0);setPanelPos({x:origX,y:origY})}
    e.currentTarget.setPointerCapture(e.pointerId)
  },[isMobile,maximized,snapSide,panelPos,panelW,panelH,onSnap])

  const onPanelDragMove=useCallback(e=>{
    if(!dragState.current.active) return
    const dx=e.clientX-dragState.current.startX,dy=e.clientY-dragState.current.startY
    if(!dragState.current.moved&&Math.abs(dx)<5&&Math.abs(dy)<5) return
    dragState.current.moved=true
    setPanelPos({x:Math.max(0,Math.min(dragState.current.origX+dx,window.innerWidth-panelW)),y:Math.max(0,Math.min(dragState.current.origY+dy,window.innerHeight-40))})
  },[panelW])

  const onPanelDragEnd=useCallback(e=>{
    if(!dragState.current.active) return
    dragState.current.active=false
    if(!dragState.current.moved) return
    const x=dragState.current.origX+(e.clientX-dragState.current.startX)
    const maxSnapW=Math.floor(window.innerWidth*0.45)
    const snapW=Math.min(panelW,maxSnapW)
    if(x<SNAP_MARGIN){
      if(snapW!==panelW) setPanelW(snapW)
      setSnapSide('left');setPanelPos(null);onSnap?.('left',snapW)
    } else if(window.innerWidth-x-panelW<SNAP_MARGIN){
      if(snapW!==panelW) setPanelW(snapW)
      setSnapSide('right');setPanelPos(null);onSnap?.('right',snapW)
    }
  },[panelW,onSnap])


  return {
    panelW, panelH, panelPos, snapSide, maximized, setMaximized,
    isMobile, handleResize, startPanelDrag, onPanelDragMove, onPanelDragEnd,
  }
}
