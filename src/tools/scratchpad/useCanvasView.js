// The scratchpad canvas's size, zoom and pan, and fitting a diagram's
// viewBox into view.
import { useRef, useEffect, useState, useCallback } from 'react'
import { parseViewBoxStr } from './geometry'

export function useCanvasView({ isOpen, panelW, panelH, isMobile }) {
  const containerRef= useRef(null)
  const [canvasSize,setCanvasSize]=useState({w:0,h:0})
  // ── Canvas zoom/pan — for lining shapes up precisely without zooming the
  // whole page. Pan is just the Stage's own draggable position (Konva native),
  // only enabled in geo/select mode so it doesn't fight shape placement/drag.
  const [zoom,setZoom]=useState(1)
  const [stagePos,setStagePos]=useState({x:0,y:0})
  const ZOOM_MIN=0.2,ZOOM_MAX=5
  const zoomBy=useCallback((factor,centerX,centerY)=>{
    setZoom(prevZoom=>{
      const nextZoom=Math.min(ZOOM_MAX,Math.max(ZOOM_MIN,prevZoom*factor))
      if(centerX!=null){
        setStagePos(prevPos=>{
          const worldX=(centerX-prevPos.x)/prevZoom, worldY=(centerY-prevPos.y)/prevZoom
          return {x:centerX-worldX*nextZoom, y:centerY-worldY*nextZoom}
        })
      }
      return nextZoom
    })
  },[])
  const handleWheelZoom=useCallback(e=>{
    e.evt.preventDefault()
    const stage=e.target.getStage()
    const pointer=stage.getPointerPosition()
    zoomBy(e.evt.deltaY<0?1.1:1/1.1, pointer.x, pointer.y)
  },[zoomBy])
  const resetZoom=useCallback(()=>{ setZoom(1); setStagePos({x:0,y:0}) },[])
  // The editing canvas used to have zero relationship to the file's actual
  // viewBox — Stage pixel size came from the panel's available space, with
  // no scaling/fit to the loaded shapes' coordinate space. That's why
  // "Apply" on viewBox visibly did nothing, and new content placed in the
  // (much bigger, unrelated-sized) canvas often landed outside the file's
  // real exportable bounds. This resets zoom/pan to fit-and-center the
  // given viewBox in the available canvas — called on file open/create and
  // whenever viewBox is explicitly applied, not continuously (so it doesn't
  // fight manual zoom/pan afterward).
  const fitToViewBox=useCallback((vbStr)=>{
    const vb=parseViewBoxStr(vbStr)
    if(!vb||vb.w<=0||vb.h<=0||canvasSize.w<=0||canvasSize.h<=0) return
    const scale=Math.min(ZOOM_MAX,Math.max(ZOOM_MIN,Math.min(canvasSize.w/vb.w,canvasSize.h/vb.h)*0.9))
    setZoom(scale)
    setStagePos({
      x: -vb.x*scale + (canvasSize.w-vb.w*scale)/2,
      y: -vb.y*scale + (canvasSize.h-vb.h*scale)/2,
    })
  },[canvasSize])

  useEffect(()=>{
    if(!isOpen) return
    const measure=()=>{if(containerRef.current)setCanvasSize({w:containerRef.current.offsetWidth,h:containerRef.current.offsetHeight})}
    measure()
    const ro=new ResizeObserver(measure)
    if(containerRef.current) ro.observe(containerRef.current)
    return()=>ro.disconnect()
  },[isOpen,panelW,panelH,isMobile])


  return {
    containerRef, canvasSize, zoom, stagePos, setStagePos, zoomBy,
    handleWheelZoom, resetZoom, fitToViewBox,
  }
}
