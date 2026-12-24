import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type PointerEvent as PointerDown, type KeyboardEvent as KeyDown } from 'react'
import { GripHorizontal, Workflow, X } from 'lucide-react'
import { useCodeLensTheme } from './ThemeContext'

// The diagram as its own window, floating over the code just above the
// playback controls. Drag it by its title bar and resize it from the corner;
// where it was is remembered. It stays inside the area it floats over.
const KEY = 'codelens-diagram-window'
interface Box { x: number; y: number; w: number; h: number }

function readBox(): Box | null {
  try {
    const box = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return box && ['x', 'y', 'w', 'h'].every(k => Number.isFinite(box[k])) ? box : null
  } catch { return null }
}

export default function FloatingDiagram({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const { theme: { ui } } = useCodeLensTheme()
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box | null>(readBox)

  // Keep the window inside its area, and start it at the bottom left, over the code.
  const fit = (b: Box | null): Box => {
    const area = ref.current?.parentElement
    const W = area?.clientWidth ?? 1200, H = area?.clientHeight ?? 700
    const w = Math.min(Math.max(b?.w ?? Math.min(500, W * 0.4), 300), W - 8)
    const h = Math.min(Math.max(b?.h ?? Math.min(460, H * 0.52), 220), H - 8)
    const x = Math.min(Math.max(b?.x ?? 14, 4), W - w - 4)
    const y = Math.min(Math.max(b?.y ?? H - h - 12, 4), H - h - 4)
    return { x, y, w, h }
  }
  useLayoutEffect(() => {
    setBox(b => fit(b))
    const area = ref.current?.parentElement
    if (!area) return
    const observer = new ResizeObserver(() => setBox(b => fit(b)))
    observer.observe(area)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (box) try { localStorage.setItem(KEY, JSON.stringify(box)) } catch { /* storage may be unavailable */ }
  }, [box])

  // One handler for both moving (title bar) and resizing (corner).
  const drag = (mode: 'move' | 'size') => (e: PointerDown) => {
    if (e.button !== 0 || !box || (e.target as HTMLElement).closest('button:not([data-grip])')) return
    e.preventDefault()
    const start = { mx: e.clientX, my: e.clientY, ...box }
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.mx, dy = ev.clientY - start.my
      setBox(fit(mode === 'move' ? { ...start, x: start.x + dx, y: start.y + dy } : { ...start, w: start.w + dx, h: start.h + dy }))
    }
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up) }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
  // Arrow keys on the title bar move the window; with Shift they resize it.
  const keys = (e: KeyDown) => {
    const d = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]
    if (!d || !box) return
    e.preventDefault()
    e.stopPropagation()
    setBox(fit(e.shiftKey ? { ...box, w: box.w + d[0], h: box.h + d[1] } : { ...box, x: box.x + d[0], y: box.y + d[1] }))
  }

  return <div ref={ref} role="dialog" aria-label="Flowchart window" style={{
    position: 'absolute', zIndex: 30, display: 'flex', flexDirection: 'column',
    left: box?.x ?? 14, top: box?.y ?? 14, width: box?.w ?? 520, height: box?.h ?? 520,
    visibility: box ? 'visible' : 'hidden',
    background: ui.panelBg, border: `1px solid ${ui.borderStrong}`, borderRadius: 12, overflow: 'hidden',
    boxShadow: '0 18px 48px rgba(0,0,0,.45), 0 0 0 1px rgba(255,255,255,.03)',
  }}>
    <div onPointerDown={drag('move')} style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '5px 6px 5px 10px', cursor: 'grab', userSelect: 'none',
      background: ui.headerBg, borderBottom: `1px solid ${ui.border}`, flexShrink: 0,
    }}>
      <Workflow size={14} color={ui.accentBright} />
      <span style={{ fontSize: 12, fontWeight: 700, color: ui.textBright }}>Flowchart</span>
      <button data-grip type="button" onKeyDown={keys} aria-label="Move the flowchart window. Arrow keys move it, Shift and arrow keys resize it"
        title="Drag to move. Arrow keys move it, Shift + arrows resize it"
        style={{ marginLeft: 'auto', background: 'none', border: 'none', color: ui.textMuted, cursor: 'grab', display: 'flex', padding: 3 }}>
        <GripHorizontal size={15} />
      </button>
      <button type="button" onClick={onClose} aria-label="Close the flowchart window" title="Close (the Flowchart button brings it back)"
        style={{ background: 'none', border: 'none', color: ui.textMuted, cursor: 'pointer', display: 'flex', padding: 3, borderRadius: 5 }}>
        <X size={15} />
      </button>
    </div>
    <div style={{ flex: 1, minHeight: 0 }}>{children}</div>
    <div onPointerDown={drag('size')} aria-hidden title="Drag to resize" style={{
      position: 'absolute', right: 0, bottom: 0, width: 16, height: 16, cursor: 'nwse-resize',
      background: `linear-gradient(135deg, transparent 50%, ${ui.borderStrong} 50%, ${ui.borderStrong} 60%, transparent 60%, transparent 72%, ${ui.borderStrong} 72%, ${ui.borderStrong} 82%, transparent 82%)`,
    }} />
  </div>
}
