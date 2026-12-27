import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { tabClass } from './ui.jsx'

// Runs inside the preview: reports which part was clicked, outlines the chosen one, and passes on what
// JavaScript prints and the errors that stop it.
function partPicker(selectors) {
  let shown = null
  const tell = (kind, text) => parent.postMessage({ stylePageNote: { kind, text: String(text).slice(0, 500) } }, '*')
  addEventListener('error', event => tell('error', event.message.replace(/^Uncaught /, '')))
  addEventListener('unhandledrejection', event => tell('error', event.reason?.message ?? event.reason))
  const print = console.log
  console.log = (...args) => {
    print(...args)
    tell('log', args.map(arg => arg instanceof Element ? arg.outerHTML : typeof arg === 'object' ? JSON.stringify(arg) : String(arg)).join(' '))
  }
  // Last in line: a form nobody stopped would load a new page and leave the preview empty.
  addEventListener('submit', event => {
    if (event.defaultPrevented || event.target.method === 'dialog') return
    event.preventDefault()
    tell('log', 'The form was sent, and the page would reload now.')
  })
  addEventListener('click', event => {
    const selector = selectors.find(s => event.target.closest?.(s)) ?? 'body'
    parent.postMessage({ stylePagePart: selector }, '*')
  })
  addEventListener('message', event => {
    if (event.source !== parent) return
    shown?.removeAttribute('data-picked')
    shown = event.data.pick ? document.querySelector(event.data.pick) : null
    shown?.setAttribute('data-picked', '')
  })
}

export function previewHtml(files, selectors) {
  const js = files.js.replace(/<\/script/gi, '<\\/script')
  const css = files.css.replace(/<\/style/gi, '<\\/style')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>[data-picked]{outline:3px dashed #db2777;outline-offset:-3px}</style><style>${css}</style></head><body>${files.html}<script>(${partPicker})(${JSON.stringify(selectors)})</script><script>${js}</script></body></html>`
}

// The preview pane is often narrower than a screen. A wider page is drawn at its real width and shrunk to fit.
const SIZES = { Fit: null, Phone: 360, Desktop: 1000 }

/** The page the code makes. No same-origin access: the reader's code can't reach the app or its saved data. */
export function Preview({ page, files, part, onPick, title = 'Your page' }) {
  const frame = useRef(null)
  const box = useRef(null)
  const [size, setSize] = useState('Fit')
  const [room, setRoom] = useState(null)
  const [html, setHtml] = useState('')
  const [notes, setNotes] = useState([])
  useEffect(() => {
    const timer = setTimeout(() => {
      setNotes([])
      setHtml(previewHtml(files, page.parts.map(p => p.selector)))
    }, 250)
    return () => clearTimeout(timer)
  }, [files, page])

  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => setRoom({ width: entry.contentRect.width, height: entry.contentRect.height }))
    watch.observe(box.current)
    return () => watch.disconnect()
  }, [])
  const width = SIZES[size]
  const scale = width && room ? Math.min(1, room.width / width) : 1

  const showPart = () => frame.current?.contentWindow?.postMessage({ pick: part?.selector ?? null }, '*')
  useEffect(showPart, [part])
  useEffect(() => {
    const onMessage = event => {
      if (event.source !== frame.current?.contentWindow) return
      if (event.data?.stylePagePart) onPick(event.data.stylePagePart)
      if (event.data?.stylePageNote) setNotes(all => [...all.slice(-19), event.data.stylePageNote])
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onPick])

  return (
    <>
      <div role="group" aria-label="Screen size" className="flex shrink-0 items-center gap-1 border-b border-app-line bg-app-sunk px-3 py-1.5">
        {Object.keys(SIZES).map(name => <button key={name} type="button" aria-pressed={size === name} onClick={() => setSize(name)} className={tabClass(size === name)}>{name}</button>)}
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-hidden bg-app-sunk">
        <iframe ref={frame} title={title} sandbox="allow-scripts allow-forms" srcDoc={html} onLoad={showPart} className="absolute top-0 border-0 bg-white"
          style={width && room ? { width, height: room.height / scale, maxWidth: 'none', transformOrigin: 'top left', transform: `scale(${scale})`, left: Math.max(0, (room.width - width * scale) / 2) } : { left: 0, width: '100%', height: '100%' }} />
      </div>
      {notes.length > 0 && (
        <div role="log" aria-label="Messages from JavaScript" className="max-h-28 shrink-0 overflow-y-auto border-t border-app-line px-4 py-2 font-mono text-[13px]">
          {notes.map((note, i) => <p key={i} className={`m-0 ${note.kind === 'error' ? 'text-app-error' : ''}`}>{note.kind === 'error' ? `JavaScript stopped: ${note.text}` : note.text}</p>)}
        </div>
      )}
    </>
  )
}
