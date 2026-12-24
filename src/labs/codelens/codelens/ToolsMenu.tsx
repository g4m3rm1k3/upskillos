import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LayoutGrid, type LucideIcon } from 'lucide-react'
import { useCodeLensTheme } from './ThemeContext'

export interface Tool { icon: LucideIcon; label: string; hint: string; onClick: () => void; active?: boolean }

// The tools that used to line the header, in one menu: each with what it does,
// so the header keeps only the language, the Library and Run.
export default function ToolsMenu({ tools, children }: { tools: Tool[]; children?: ReactNode }) {
  const { theme: { ui } } = useCodeLensTheme()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('button, select')?.focus()
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return
        setOpen(false)
        toggle.current?.focus()
      } else if (!box.current?.contains(e.target as Node) && !toggle.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close) }
  }, [open])
  return <div style={{ position: 'relative' }}>
    <button ref={toggle} type="button" onClick={() => setOpen(v => !v)} aria-expanded={open} aria-haspopup="dialog"
      title="Structure, tokens, the watch window, files, links, theme"
      style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '5px 11px', borderRadius: 6, cursor: 'pointer',
        fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
        background: open ? ui.accentBgSolid : ui.border, color: open ? ui.accentBright : ui.textSoft,
        border: `1px solid ${open ? ui.accentSolid : ui.borderStrong}`,
      }}>
      <LayoutGrid size={13} /> Tools
    </button>
    {open && <div ref={box} role="dialog" aria-label="CodeLens tools" style={{
      position: 'absolute', top: 'calc(100% + 6px)', right: 0, zIndex: 200, width: 400,
      background: ui.panelBg, border: `1px solid ${ui.borderStrong}`, borderRadius: 12, padding: 8,
      boxShadow: '0 18px 48px rgba(0,0,0,.45)',
    }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
        {tools.map(({ icon: Icon, label, hint, onClick, active }) => (
          <button key={label} type="button" aria-pressed={active || undefined} onClick={() => { setOpen(false); onClick() }}
            style={{
              display: 'grid', gridTemplateColumns: '18px 1fr', columnGap: 8, alignItems: 'start', textAlign: 'left',
              padding: '8px 9px', borderRadius: 8, cursor: 'pointer',
              background: active ? ui.accentBgSolid : 'transparent', border: `1px solid ${active ? ui.accentSolid : 'transparent'}`,
            }}
            onMouseEnter={e => { if (!active) e.currentTarget.style.background = ui.border }}
            onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}>
            <Icon size={15} color={active ? ui.accentBright : ui.accent} style={{ marginTop: 1 }} />
            <span style={{ fontSize: 12, fontWeight: 700, color: active ? ui.accentBright : ui.textBright }}>{label}</span>
            <span style={{ gridColumn: 2, fontSize: 11, color: ui.textMuted, lineHeight: 1.35 }}>{hint}</span>
          </button>
        ))}
      </div>
      {children && <div style={{ borderTop: `1px solid ${ui.border}`, marginTop: 6, paddingTop: 8 }}>{children}</div>}
    </div>}
  </div>
}
