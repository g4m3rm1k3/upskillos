import { useState, useEffect, useRef } from 'react'
import { useCncTheme } from "./theme/useCncTheme.js";

const NODES = [
  {
    id: 'cad',
    label: 'CAD',
    sub: 'Geometry',
    hue: 'purple',
    arrow: '.STEP',
  },
  {
    id: 'cam',
    label: 'CAM',
    sub: 'Toolpaths',
    hue: 'green',
    arrow: 'Post',
  },
  {
    id: 'gcode',
    label: 'G-code',
    sub: 'Instructions',
    hue: 'amber',
    arrow: '.nc file',
  },
  {
    id: 'ctrl',
    label: 'Controller',
    sub: 'Reads & executes',
    hue: 'blue',
    arrow: 'Signals',
  },
  {
    id: 'mach',
    label: 'Machine',
    sub: 'Motion',
    hue: 'red',
    arrow: null,
  },
]

const DETAILS = {
  cad: {
    title: 'CAD — Computer-Aided Design',
    sections: [
      { heading: 'What it does', body: 'Creates the geometry the rest of the chain depends on. Common formats: .STEP (universal), .IGES (legacy), .F3D (Fusion 360), .SLDPRT (SolidWorks). CAD defines what to make — it contains zero machining information.' },
      { heading: 'What does NOT live here', body: 'Toolpaths, feeds, speeds, stock material, fixturing. Those decisions belong to CAM. A CAD file sent directly to a machine means nothing.' },
      { heading: 'Failure mode', body: 'Model has gaps, non-manifold geometry, or wrong coordinate origin. CAM either refuses to process it or generates incorrect toolpaths silently — the worst outcome.', warn: true },
    ],
  },
  cam: {
    title: 'CAM — Computer-Aided Manufacturing',
    sections: [
      { heading: 'What it does', body: 'Imports CAD geometry and adds machining intent: which tool, what strategy (adaptive, contour, pocket), feeds, speeds, stepdown, entry moves. Generates an internal generic toolpath, then runs it through the post-processor.' },
      { heading: 'Post-processor', body: 'The translator inside CAM. Converts the generic internal toolpath into the G-code dialect of a specific controller — Fanuc, Siemens, Haas, etc. One toolpath, many possible outputs.' },
      { heading: 'Failure mode', body: 'Wrong post-processor selected. Fanuc code sent to a Siemens machine. Or: feed rates that ignore actual material hardness. Or: missing rest-machining passes leaving unmachined stock that breaks the tool.', warn: true },
    ],
  },
  gcode: {
    title: 'G-code — The instruction file',
    sections: [
      { heading: 'What it is', body: 'A plain text file — open it in any text editor. Each line is a "block." The controller reads blocks top to bottom, one at a time, like a script. No branching in basic G-code (only in Macro B).' },
      { heading: 'Modal codes', body: 'Once you command G01, it stays active until you command something else. A line with only X5.0 still cuts at the last commanded feedrate with the last commanded motion mode. This is powerful and dangerous.' },
      { heading: 'Failure mode', body: 'Assuming a modal code was cancelled when it wasn\'t. A G83 drilling cycle left active will attempt to drill at the next G00 position. A G41 cutter comp left active will apply offset to unintended moves.', warn: true },
    ],
  },
  ctrl: {
    title: 'Controller — The CNC brain',
    sections: [
      { heading: 'What it does', body: 'Reads G-code blocks, interpolates motion paths at 1,000–4,000 cycles/sec, sends velocity commands to servo drives, reads encoder feedback, corrects following error in real time. It is not a general-purpose computer — it is a hard-real-time system.' },
      { heading: 'Major families', body: 'Fanuc (0i, 30i/31i/32i) — most common worldwide. Haas — Fanuc-compatible, dominant in US job shops. Siemens 840D — European automotive. Okuma OSP — turning-heavy shops. Mitsubishi M800 — common in Asia.' },
      { heading: 'Failure mode', body: 'Loading a program written for one dialect onto a different controller. Some G-codes overlap but mean different things across dialects. Fanuc G83 vs Siemens CYCLE83 — same concept, completely different syntax.', warn: true },
    ],
  },
  mach: {
    title: 'Machine — Where metal meets code',
    sections: [
      { heading: 'What it does', body: 'Converts servo signals into physical motion through motors, ballscrews, and linear guides. Repeatability on a modern VMC: ±0.002mm. That is thinner than a human hair.' },
      { heading: 'What the program does not know', body: 'Actual tool length (managed via G43 offsets), actual work position (managed via G54–G59 work offsets), tool wear, thermal expansion of the machine structure, and cutting vibration. All must be set correctly by the operator.' },
      { heading: 'Failure mode', body: 'Work offset not set, or set to wrong value. Machine cuts air — or cuts into the fixture at full rapid speed (30–50 m/min on a VMC). A spindle crash at speed costs $20,000–$80,000 in spindle replacement alone.', warn: true },
    ],
  },
}

export default function CNCChainDiagram({ params = {} }) {
  const [active, setActive] = useState(null)
  const containerRef = useRef(null)
  const [narrow, setNarrow] = useState(false)

  useEffect(() => {
    if (!containerRef.current) return
    const ro = new ResizeObserver(entries => {
      setNarrow(entries[0].contentRect.width < 480)
    })
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [])

  const _C = useCncTheme();
  const C = {
    bg: _C.vpBg,
    surface: _C.p1,
    border: _C.bd,
    text: _C.txt,
    muted: _C.txt2,
    hint: _C.txt3,
    warn: _C.red,
    warnBg: _C.redBg,
    arrowColor: _C.bd2,
  };

  const detail = active ? DETAILS[active] : null

  return (
    <div ref={containerRef} style={{ background: C.bg, borderRadius: 12, padding: '16px 20px', border: `1px solid ${C.border}`, fontFamily: 'system-ui, sans-serif' }}>
      {/* Chain row */}
      <div style={{
        display: 'flex',
        flexDirection: narrow ? 'column' : 'row',
        alignItems: narrow ? 'stretch' : 'center',
        gap: narrow ? 6 : 0,
        marginBottom: 16,
      }}>
        {NODES.map((node, i) => {
          const color = _C[node.hue]
          const isActive = active === node.id
          return (
            <div key={node.id} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', alignItems: 'center', flex: node.arrow ? 'none' : 1, minWidth: 0 }}>
              {/* Node box */}
              <div
                onClick={() => setActive(isActive ? null : node.id)}
                style={{
                  background: _C[node.hue + 'Bg'],
                  border: `${isActive ? 2 : 1}px solid ${color}`,
                  borderRadius: 8,
                  padding: '10px 14px',
                  cursor: 'pointer',
                  minWidth: narrow ? '100%' : 84,
                  textAlign: 'center',
                  transition: 'box-shadow .15s',
                  boxShadow: isActive ? `0 0 0 3px ${color}40` : 'none',
                  flex: narrow ? 1 : 'none',
                  boxSizing: 'border-box',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: C.text, lineHeight: 1.2 }}>{node.label}</div>
                <div style={{ fontSize: 11, color, marginTop: 2 }}>{node.sub}</div>
              </div>
              {/* Arrow */}
              {node.arrow && (
                <div style={{
                  display: 'flex',
                  flexDirection: narrow ? 'row' : 'column',
                  alignItems: 'center',
                  padding: narrow ? '2px 8px' : '0 4px',
                  gap: 2,
                  minWidth: narrow ? 'auto' : 52,
                }}>
                  <div style={{ fontSize: 10, color, fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {node.arrow}
                  </div>
                  <div style={{ fontSize: narrow ? 14 : 16, color: C.arrowColor, lineHeight: 1 }}>
                    {narrow ? '↓' : '→'}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <p style={{ fontSize: 12, color: C.hint, margin: '0 0 12px', textAlign: 'center' }}>
        Click any stage to understand what it does — and where it can fail.
      </p>

      {/* Detail panel */}
      {detail && (
        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, padding: '14px 16px' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: C.text, marginBottom: 12 }}>{detail.title}</div>
          {detail.sections.map((s, i) => (
            <div key={i} style={{ marginBottom: i < detail.sections.length - 1 ? 12 : 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: s.warn ? C.warn : C.muted, marginBottom: 3, textTransform: 'uppercase', letterSpacing: '.06em' }}>
                {s.warn ? '⚠ ' : ''}{s.heading}
              </div>
              <div style={{
                fontSize: 13, color: s.warn ? C.warn : C.muted, lineHeight: 1.6,
                background: s.warn ? C.warnBg : 'transparent',
                borderRadius: s.warn ? 6 : 0,
                padding: s.warn ? '6px 10px' : 0,
                border: s.warn ? `1px solid ${C.warn}30` : 'none',
              }}>
                {s.body}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
