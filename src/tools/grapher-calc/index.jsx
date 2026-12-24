// The calculator built in Grapher Lab, as a tool window over any page: the same pages (Calculator,
// Graphs, 3D Graphs, Simulation, Geometry, Matrix, Logic, Networks) and the same Help menu. It runs the reference engine (the lab's finished
// solution) unless "My code" is chosen, which runs the learner's own project from the lab.
// Its pages and history are kept apart from the lab's, under their own storage key.
import { useEffect, useRef, useState } from 'react'
import CalculatorTab from '../../labs/grapher-lab/Calculator.jsx'
import { useResolvedColors } from '../../labs/grapher-lab/widgets.jsx'
import { useThemeColors } from '../../hooks/useThemeColors.js'
import '../../labs/grapher-lab/lab.css'
import './tool.css'

const KEY = 'grapher-calc-tool-v1'
const LAB_KEY = 'grapher-lab-v1'

function readLabFiles() {
  try { return JSON.parse(localStorage.getItem(LAB_KEY) || '{}').files || {} } catch { return {} }
}
function readStore() {
  let calc = {}
  try { calc = JSON.parse(localStorage.getItem(KEY) || '{}') } catch { /* unreadable: start fresh */ }
  return { files: readLabFiles(), calc: { engine: 'reference', help: true, ...calc } }
}

export default function GrapherCalcTool({ onClose }) {
  const colors = useThemeColors()
  const root = useRef(null)
  const pictureColors = useResolvedColors(root, colors.dark)
  const [store, setStore] = useState(readStore)
  const [box, setBox] = useState(() => {
    const width = Math.min(1180, window.innerWidth - 32), height = Math.min(760, window.innerHeight - 90)
    return { x: Math.max(16, (window.innerWidth - width) / 2), y: Math.max(60, (window.innerHeight - height) / 2), width, height }
  })
  const [maximized, setMaximized] = useState(false)
  const drag = useRef(null)

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(store.calc)) } catch { /* storage blocked: lasts until closed */ } }, [store.calc])
  // "My code" should see the latest lab project each time the window is focused.
  useEffect(() => {
    const refresh = () => setStore(s => ({ ...s, files: readLabFiles() }))
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])
  useEffect(() => {
    const key = e => { if (e.key === 'Escape' && e.target === document.body) onClose() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  useEffect(() => {
    const move = e => {
      if (!drag.current) return
      const { mx, my, x, y } = drag.current
      setBox(b => ({ ...b, x: Math.max(0, Math.min(window.innerWidth - 120, x + e.clientX - mx)), y: Math.max(0, Math.min(window.innerHeight - 40, y + e.clientY - my)) }))
    }
    const up = () => { drag.current = null }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
  }, [])
  // The browser's resize handle changes the element's size; keep it so a reopen or drag does not lose it.
  const frame = useRef(null)
  useEffect(() => {
    if (!frame.current || maximized) return
    const watch = new ResizeObserver(([entry]) => {
      const { width, height } = entry.target.getBoundingClientRect()
      setBox(b => Math.abs(b.width - width) > 1 || Math.abs(b.height - height) > 1 ? { ...b, width, height } : b)
    })
    watch.observe(frame.current)
    return () => watch.disconnect()
  }, [maximized])

  const style = maximized ? { left: 0, top: 52, width: '100vw', height: 'calc(100vh - 52px)' } : { left: box.x, top: box.y, width: box.width, height: box.height }
  return <div ref={frame} className={`gr-tool-window ${maximized ? 'gr-tool-max' : ''}`} style={style} role="dialog" aria-label="Grapher Lab Calculator">
    <div className="gr-tool-title" onPointerDown={e => { if (maximized || e.target.closest('button')) return; drag.current = { mx: e.clientX, my: e.clientY, x: box.x, y: box.y } }} onDoubleClick={() => setMaximized(m => !m)}>
      <span className="gr-tool-glyph" aria-hidden="true">ƒ</span>
      <strong>Grapher Lab Calculator</strong>
      <span className="gr-tool-hint">the calculator you build in Grapher Lab · drag to move · double-click to maximise</span>
      <button type="button" onClick={() => setMaximized(m => !m)} aria-label={maximized ? 'Restore window size' : 'Maximise window'}>{maximized ? '❐' : '□'}</button>
      <button type="button" onClick={onClose} aria-label="Close Grapher Lab Calculator">×</button>
    </div>
    <div ref={root} className={`gr-lab gr-tool ${colors.dark ? 'gr-dark' : ''}`}>
      <CalculatorTab store={store} setStore={setStore} colors={pictureColors} request={null} />
    </div>
  </div>
}
