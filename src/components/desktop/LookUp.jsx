// The calculator and the reference library, opened on top of a lesson (see lookUp.js). They sit above
// every window, a maximized one too, and nothing behind them is blocked, unmounted or navigated: you
// read the lesson and the reference side by side.
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { REFERENCE_ITEMS, getReferenceItem } from '../../data/referenceRegistry.js'
import FloatingWindow from './FloatingWindow.jsx'
import { LOOK_UP_EVENT, openLookUp } from './lookUp.js'
import { readWindowPrefs } from './windowPrefs.js'

const Calculator = lazy(() => import('../../tools/calculator/index.jsx'))
// The side away from the lesson: Project Studio's lesson panel sits on the right when the editor is open.
function freeSide() {
  const box = document.querySelector('.project-studio-lesson')?.getBoundingClientRect()
  return box && box.left > window.innerWidth / 2 ? 'left' : 'right'
}
const ABOVE_WINDOWS = 1950 // maximized windows are 1800 and up, the calculator is 2000

function Library() {
  return (
    <div className="h-full overflow-y-auto bg-app-bg text-app-text p-4">
      <h2 className="text-base font-bold text-app-heading mb-1">Reference library</h2>
      <p className="text-sm text-app-muted mb-3">Your lesson stays open behind this window.</p>
      <ul className="grid gap-2 list-none p-0 m-0">
        {REFERENCE_ITEMS.map(item => (
          <li key={item.key}>
            <button onClick={() => openLookUp(item.key)} className="w-full flex items-center gap-3 px-3 py-2 text-left text-sm font-medium rounded-lg border border-app-line-strong bg-app-panel hover:bg-app-sunk focus-visible:outline focus-visible:outline-2 focus-visible:outline-app-accent">
              <span aria-hidden className="w-6 text-center text-lg leading-none">{item.emoji}</span>{item.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function contentFor(item, at) {
  if (!item) return Library
  const { Component } = item
  return function Reference({ onClose }) {
    return (
      <div className="h-full flex flex-col bg-app-bg">
        <button onClick={() => openLookUp('library')} className="flex-shrink-0 text-left px-4 py-1.5 text-xs text-app-accent bg-app-panel border-b border-app-line hover:underline">All references</button>
        <div className="flex-1 min-h-0 overflow-y-auto"><Component at={at} onClose={onClose} onBack={onClose} /></div>
      </div>
    )
  }
}

export default function LookUp() {
  const [calculator, setCalculator] = useState(null) // the side it opened on
  const [page, setPage] = useState(null) // { key, at }
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    const onLookUp = ({ detail }) => {
      if (detail.key === 'calculator') setCalculator(side => side ?? freeSide())
      else setPage({ key: getReferenceItem(detail.key) ? detail.key : 'library', at: detail.at, place: freeSide() })
    }
    window.addEventListener(LOOK_UP_EVENT, onLookUp)
    return () => window.removeEventListener(LOOK_UP_EVENT, onLookUp)
  }, [])

  const win = useMemo(() => {
    if (!page) return null
    const item = getReferenceItem(page.key)
    const prefs = readWindowPrefs('look-up')
    return {
      id: 'look-up', label: item?.label ?? 'Reference library', emoji: item?.emoji ?? '📚', place: page.place, width: 560, height: 720,
      saved: prefs?.w && prefs?.h ? { w: prefs.w, h: prefs.h } : null, Component: contentFor(item, page.at),
    }
  }, [page])
  const close = () => { setPage(null); setMaximized(false) }

  return createPortal(
    <>
      {calculator && <Suspense fallback={null}><Calculator place={calculator} onClose={() => setCalculator(null)} /></Suspense>}
      {win && (
        <div style={{ display: 'contents' }} onKeyDown={e => { if (e.key === 'Escape' && !e.defaultPrevented) { e.stopPropagation(); close() } }}>
          <FloatingWindow win={{ ...win, state: maximized ? 'maximized' : 'normal' }} zIndex={ABOVE_WINDOWS} onClose={close} onMaximize={() => setMaximized(!maximized)} />
        </div>
      )}
    </>,
    document.body,
  )
}

/** The same page at its own address, for a look-up link opened in a new tab. */
export function LookUpPage() {
  const { key } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const home = () => navigate('/')
  if (key === 'calculator') return <Calculator onClose={home} />
  const Content = getReferenceItem(key)?.Component
  return Content ? <Content at={search.get('at')} onClose={home} onBack={home} /> : <Library />
}
