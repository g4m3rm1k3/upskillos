import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import styles from './VisualJsPanel.module.css'

interface Props {
  code: string
  /** First and last line (0-based) of the selected block in `code`, or null. */
  highlighted: [number, number] | null
  /** What the selected block is called, for the window's title. */
  blockLabel?: string
  onClose: () => void
}

type Pos = { x: number; y: number }
const POS_KEY = 'htmllab.jsWindow.pos'

function readPos(): Pos | null {
  try {
    const p = JSON.parse(localStorage.getItem(POS_KEY) || 'null')
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? p : null
  } catch { return null }
}

/**
 * The JavaScript the blocks write, in a small window that floats over the
 * whole lab (blocks or preview). It is drawn into the lab's root element, so
 * it keeps the lab's colours, and is placed inside it: `pos` is relative to
 * that root. Drag it by its title bar; resize it from its corner. With a
 * block picked it shows just that block's code; "Whole file" shows
 * everything with the block's lines marked.
 */
export function JsCodeWindow({ code, highlighted, blockLabel, onClose }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const winRef = useRef<HTMLElement>(null)
  const bodyRef = useRef<HTMLPreElement>(null)
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [pos, setPos] = useState<Pos | null>(readPos)
  const [wholeFile, setWholeFile] = useState(false)
  const drag = useRef<{ dx: number; dy: number; id: number } | null>(null)
  // True while the learner drags the resize corner: then it grows downward.
  const resizing = useRef(false)

  const lines = (code || '// No blocks in this file yet.').split('\n')
  const justBlock = !!highlighted && !wholeFile
  const shown = justBlock
    ? lines.slice(highlighted![0], highlighted![1] + 1).map((text, i) => ({ text, n: highlighted![0] + i }))
    : lines.map((text, i) => ({ text, n: i }))

  // Find the lab's root to draw into.
  useEffect(() => {
    setHost(anchorRef.current?.closest<HTMLElement>('[data-html-lab-root]') ?? null)
  }, [])

  const clamp = (p: Pos): Pos => {
    const win = winRef.current
    if (!win || !host) return p
    const maxX = Math.max(0, host.clientWidth - win.offsetWidth)
    const maxY = Math.max(0, host.clientHeight - win.offsetHeight)
    return { x: Math.min(Math.max(0, p.x), maxX), y: Math.min(Math.max(0, p.y), maxY) }
  }

  // First open: bottom right of the Visual JS panel, below its first blocks.
  useEffect(() => {
    const win = winRef.current
    const panel = anchorRef.current?.parentElement
    if (!win || !host || !panel) return
    const h = host.getBoundingClientRect(), r = panel.getBoundingClientRect()
    setPos(p => clamp(p ?? {
      x: r.right - h.left - win.offsetWidth - 16,
      y: r.bottom - h.top - win.offsetHeight - 16,
    }))
    // The window fits its code, so it grows and shrinks: keep it inside.
    // It keeps its bottom edge where it was, so it stays clear of the
    // blocks above it as it changes height.
    let lastH = win.offsetHeight
    const onResize = () => setPos(p => {
      const h = win.offsetHeight, grew = resizing.current ? 0 : h - lastH
      lastH = h
      if (!p) return p
      const c = clamp({ x: p.x, y: p.y - grew })
      return c.x === p.x && c.y === p.y ? p : c
    })
    const ro = new ResizeObserver(onResize)
    ro.observe(win); ro.observe(host)
    return () => ro.disconnect()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host])

  // In the whole file, bring the picked block's lines into view.
  useEffect(() => {
    if (justBlock || !highlighted) return
    const row = bodyRef.current?.querySelector<HTMLElement>(`[data-line="${highlighted[0]}"]`)
    row?.scrollIntoView({ block: 'nearest' })
  }, [highlighted, justBlock])

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    const win = winRef.current
    if (!win) return
    drag.current = { dx: e.clientX - win.offsetLeft, dy: e.clientY - win.offsetTop, id: e.pointerId }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  const moveDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    setPos(clamp({ x: e.clientX - d.dx, y: e.clientY - d.dy }))
  }
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return
    drag.current = null
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId)
    setPos(p => { if (p) try { localStorage.setItem(POS_KEY, JSON.stringify(p)) } catch { /* private mode */ } return p })
  }

  const win = (
    <section
      ref={winRef}
      className={styles.codeWindow}
      style={pos ? { left: pos.x, top: pos.y } : { left: 0, top: 0, visibility: 'hidden' }}
      aria-label="The JavaScript these blocks write"
      onKeyDown={e => { if (e.key === 'Escape') onClose() }}
      onPointerDown={e => {
        // The resize corner belongs to the window itself, not to its children.
        if (e.target !== e.currentTarget) return
        resizing.current = true
        window.addEventListener('pointerup', () => { resizing.current = false }, { once: true })
      }}
    >
      <div
        className={styles.codeWindowBar}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={() => { drag.current = null }}
        title="Drag to move"
      >
        <span className={styles.codeWindowTitle}>
          <span aria-hidden="true">{'{ }'}</span>{' '}
          {justBlock ? <>JavaScript for <em>{blockLabel || 'this block'}</em></> : 'JavaScript'}
        </span>
        {highlighted && (
          <button type="button" className={styles.codeWindowBtn} onClick={() => setWholeFile(w => !w)}>
            {wholeFile ? 'Just this block' : 'Whole file'}
          </button>
        )}
        <button type="button" className={styles.codeWindowBtn} onClick={onClose} aria-label="Close the JavaScript window" title="Close (Esc)">✕</button>
      </div>
      <pre ref={bodyRef} className={styles.codeLines} tabIndex={0}>
        {shown.map(({ text, n }) => (
          <span
            key={n}
            data-line={n}
            className={!justBlock && highlighted && n >= highlighted[0] && n <= highlighted[1] ? styles.codeLineOn : styles.codeLine}
          >
            <span className={styles.lineNo} aria-hidden="true">{n + 1}</span>{text || ' '}
          </span>
        ))}
      </pre>
      {!highlighted && <p className={styles.codeWindowHint}>Pick a block to see just the code it writes.</p>}
    </section>
  )

  return (
    <>
      <span ref={anchorRef} hidden />
      {host && createPortal(win, host)}
    </>
  )
}
