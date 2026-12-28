import { useState, useRef, useEffect, useCallback } from 'react'
import Editor from '@monaco-editor/react'
import { useEditorTheme } from '../../hooks/useEditorTheme.js'
import { useLabDraft, useLabSolved } from '../../hooks/useLabProgress.js'
import { useLocalStorage } from '../../hooks/useLocalStorage.js'
import { chartColor, tint } from '../../utils/themeTokens.js'
import { drawScene } from './drawScene.js'
import { buildFlight, runMatlabDrone, runPythonDrone, simulate, validate } from './flight.js'
import { LESSONS } from './lessons/missions.js'

// ── Main Component ───────────────────────────────────────────────────
export default function DroneLab({ onBack }) {
  const editorTheme = useEditorTheme()
  // Where the learner was: the mission and the language, kept after the lab closes.
  const [place, setPlace] = useLocalStorage('lab-place:drone-lab', { mission: 0, lang: 'js' })
  const lessonIdx = LESSONS[place.mission] ? place.mission : 0
  const lang = place.lang
  const lesson = LESSONS[lessonIdx]
  const program = lesson.programs[lang]
  const [draft, setDraft, resetDraft] = useLabDraft('drone-lab', `${lesson.id}:${lang}`, program.starter)
  const { isSolved, markSolved, count } = useLabSolved('drone-lab')
  const [rightTab, setRightTab] = useState('editor')
  const [frames, setFrames] = useState([])
  const [playhead, setPlayhead] = useState(0)
  const [results, setResults] = useState([])
  const [syntaxErr, setSyntaxErr] = useState(null)
  const [runtimeErr, setRuntimeErr] = useState(null)
  const [isRunning, setIsRunning] = useState(false)
  const [showSolution, setShowSolution] = useState(false)
  const [consoleLines, setConsoleLines] = useState([])

  const canvasRef = useRef(null)
  const rafRef = useRef(null)

  // The answer is shown in place of the learner's code, which stays saved.
  const code = showSolution ? program.solution : draft

  // Redraw canvas whenever frames/playhead/lesson change
  useEffect(()=>{
    drawScene(canvasRef.current, lesson, frames, playhead)
  },[lesson,frames,playhead])

  // A new mission or language starts with nothing flown
  useEffect(()=>{
    setShowSolution(false)
    setResults([]); setSyntaxErr(null); setRuntimeErr(null); setFrames([]); setPlayhead(0)
    cancelAnimationFrame(rafRef.current)
    setIsRunning(false); setConsoleLines([])
  },[lessonIdx, lang])

  const switchLesson = useCallback((idx)=>{
    cancelAnimationFrame(rafRef.current)
    setPlace(now => ({ ...now, mission: idx }))
  },[setPlace])

  function animateFrames(frs) {
    let ph = 0
    cancelAnimationFrame(rafRef.current)
    setIsRunning(true)
    const tick = () => {
      ph++
      setPlayhead(ph)
      if(ph < frs.length-1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setIsRunning(false)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  async function runCode() {
    cancelAnimationFrame(rafRef.current)
    setSyntaxErr(null); setRuntimeErr(null); setResults([]); setFrames([]); setPlayhead(0)
    setIsRunning(false)

    let steps = []
    let syntaxError = null
    let output = []

    if(lang === 'js') {
      const r = buildFlight(code)
      steps = r.steps; syntaxError = r.syntaxError
    } else if(lang === 'python') {
      const r = await runPythonDrone(code)
      steps = r.steps; syntaxError = r.error; output = r.output
    } else {
      const r = runMatlabDrone(code)
      steps = r.steps; syntaxError = r.error; output = r.output
    }

    if(output.length) setConsoleLines(output)

    if(syntaxError) {
      setSyntaxErr(syntaxError); return
    }
    if(steps.length===0) {
      setRuntimeErr('No drone commands generated. Check for null values and make sure drone.move() or drone.moveTo() is called.')
      return
    }

    const frs = simulate(steps, lesson.mission.startPos, lesson.mission.startTheta||0)
    const res = validate(frs, lesson.mission)
    const allPass = res.every(r=>r.pass)

    // Running the answer shows how it flies, but only the learner's own program earns the ✓.
    if(allPass && !showSolution) markSolved(String(lesson.id))

    setResults(res)
    setFrames(frs)
    animateFrames(frs)
  }

  const mathVizData = lesson.mathViz ? lesson.mathViz(frames, playhead) : null
  const allPass = results.length>0 && results.every(r=>r.pass)

  const accent = chartColor(lesson.hue)
  const langColor = chartColor({js:'orange', python:'blue', matlab:'purple'}[lang])

  return (
    <div className="h-full bg-app-bg backdrop-blur-xl text-app-text font-mono flex flex-col overflow-hidden relative shadow-2xl rounded-2xl border border-app-line">

      {/* ── Header ── */}
      <div className="bg-app-panel border-b border-app-line px-6 py-4 flex items-center gap-4 shrink-0 shadow-sm z-10 backdrop-blur-md transition-colors duration-500">
        <button onClick={onBack} className="bg-transparent border-none text-app-muted hover:text-app-text cursor-pointer text-[11px] tracking-widest font-sans font-bold px-0 transition-colors uppercase">
          ✕ Close
        </button>
        <div className="w-px h-6 bg-app-line"/>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[22px] shrink-0 shadow-inner" style={{ background: tint(accent, 13) }}>
          🚁
        </div>
        <div>
          <div className="text-[16px] font-black tracking-wide text-app-text font-sans">{lesson.unit}</div>
          <div className="text-[10px] text-app-muted tracking-[0.15em] uppercase font-bold mt-0.5">
            Vectors · Dot Product · Matrices · Control
          </div>
        </div>
        <div className="ml-auto flex gap-1.5 flex-wrap items-center">
          <span className="mr-2 text-[11px] font-sans text-app-muted">{count} of {LESSONS.length} done</span>
          {LESSONS.map((l,i)=>(
            <button key={l.id} onClick={()=>switchLesson(i)}
              title={`M${l.id}: ${l.title}${isSolved(String(l.id)) ? ' (done)' : ''}`}
              className={`rounded-md px-2.5 py-1 text-[10px] font-bold font-sans tracking-wide cursor-pointer transition-all ${
                i === lessonIdx 
                  ? 'shadow-sm' 
                  : 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft hover:text-app-text border'
              }`}
              style={i === lessonIdx ? { background: accent, color: 'var(--app-on-accent)', border: `1px solid ${accent}` } : {}}
            >
              {isSolved(String(l.id)) && '✓ '}M{l.id}
            </button>
          ))}
        </div>
      </div>

      {/* ── Mission banner ── */}
      <div className="bg-app-sunk border-b px-6 py-3 flex items-center gap-4 shrink-0 transition-colors duration-500 z-10" style={{ borderBottomColor: tint(accent, 27) }}>
        <span className="text-[10px] font-black tracking-widest px-2.5 py-1 rounded shadow-sm" style={{ background: accent, color: 'var(--app-on-accent)' }}>
          MISSION {lesson.id}
        </span>
        <span className="text-[14px] font-bold text-app-text font-sans">{lesson.title}</span>
        <span className="text-[12px] text-app-muted font-medium font-sans">— {lesson.subtitle}</span>
        {allPass&&(
          <span className="text-[11px] font-bold text-app-ok bg-app-sunk border border-app-ok rounded-lg px-3 py-1 ml-auto shadow-sm tracking-wide flex items-center gap-1.5">
            <span>✓</span> {showSolution ? 'This is how the answer flies' : 'Mission Complete!'}
          </span>
        )}
      </div>

      {/* ── Main body: canvas + editor ── */}
      <div className="flex flex-1 min-h-0 overflow-hidden bg-app-panel">

        {/* Canvas panel */}
        <div className="flex-[0_0_55%] flex flex-col border-r border-app-line bg-app-panel">
          <div className="flex items-center justify-between px-4 py-2 bg-app-sunk border-b border-app-line shrink-0 backdrop-blur-md">
            <div className="text-[9px] tracking-[0.2em] font-black text-app-muted uppercase">Flight Simulation</div>
            <div className="text-[10px] font-bold text-app-muted tracking-wide font-mono">
              {frames.length>0?`FRAME ${Math.min(playhead,frames.length-1)}/${frames.length-1}`:'AWAITING FLIGHT PROGRAM'}
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center bg-app-bg overflow-hidden shadow-inner relative">
             <div className="absolute inset-0 pointer-events-none opacity-[0.03] dark:opacity-[0.03]"
                style={{ backgroundImage: 'repeating-linear-gradient(45deg,currentColor,currentColor 1px,transparent 1px,transparent 10px)' }} />
            <canvas ref={canvasRef} width={640} height={420} className="block max-w-full max-h-full rounded-lg shadow-sm border border-app-line relative z-10"/>
          </div>
          <div className="px-4 py-2 border-t border-app-line bg-app-sunk flex gap-4 text-[9px] text-app-muted shrink-0 font-bold tracking-widest uppercase">
            <span style={{color:accent}}>● trail</span>
            <span className="text-app-accent">◎ waypoints</span>
            <span className="text-app-chart-purple">→ velocity</span>
            <span className="text-app-warn">— ideal path</span>
          </div>

          {/* Math viz */}
          {mathVizData && (
            <div className="px-5 py-4 border-t border-app-line bg-app-panel shrink-0 shadow-inner">
              <div className="text-[9px] tracking-widest font-black uppercase mb-2" style={{color:accent}}>
                {mathVizData.label||'LIVE MATH'}
              </div>
              {mathVizData.type==='vector'&&mathVizData.lines.map((ln,i)=>(
                <div key={i} className="flex gap-3 mb-1 text-[12px] font-mono font-medium">
                  <span className="text-app-muted min-w-[140px] uppercase tracking-wide text-[10px] mt-0.5">{ln.label}</span>
                  <span style={{color:ln.color}} className="font-bold">{ln.value}</span>
                </div>
              ))}
              {mathVizData.type==='matrix'&&(
                <>
                  <div className="text-[10px] text-app-muted mb-2 font-medium tracking-wide">{mathVizData.note}</div>
                  <div className="font-mono text-[12px] text-app-text leading-relaxed font-bold">
                    {mathVizData.rows.map((row,i)=>(
                      <div key={i} className="flex">
                        <span className="text-app-muted mr-2">⎢</span>
                        {row.map((cell,j)=>(
                          <span key={j} className="min-w-[90px] text-right pr-4" style={{color:accent}}>{cell}</span>
                        ))}
                        <span className="text-app-muted">⎥</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right panel */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-app-panel">

          {/* Tab bar */}
          <div className="flex items-center bg-app-sunk border-b border-app-line shrink-0 px-2">
            {[['editor','FLIGHT PROGRAM'],['theory','THEORY'],['console','CONSOLE']].map(([tab,label])=>(
              <button key={tab} onClick={()=>setRightTab(tab)} className={`
                border-none px-4 py-3 text-[10px] font-black uppercase tracking-[0.15em] cursor-pointer transition-all bg-transparent
                ${rightTab===tab ? 'text-app-text border-b-2' : 'text-app-muted hover:text-app-text border-b-2 border-transparent'}
              `} style={rightTab === tab ? { borderBottomColor: accent } : {}}>
                {label}
              </button>
            ))}
            <div className="flex-1"/>
            {/* Language selector */}
            <div className="flex gap-1.5 pr-3">
              {['js','python','matlab'].map(l=>(
                <button key={l} onClick={()=>setPlace(now=>({ ...now, lang: l }))} className={`
                  px-2.5 py-1 text-[10px] font-bold rounded cursor-pointer transition-all border
                  ${lang===l ? 'shadow-sm' : 'bg-transparent border-app-line text-app-muted hover:bg-app-accent-soft'}
                `} style={lang === l ? { background: tint(langColor, 13), borderColor: tint(langColor, 53), color: langColor } : {}}>
                  {l==='js'?'JS':l==='python'?'Python':'MATLAB'}
                </button>
              ))}
            </div>
          </div>

          {/* Editor tab */}
          {rightTab==='editor'&&(
            <div className="flex-1 flex flex-col min-h-0 bg-app-bg">
              <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-2.5 bg-app-sunk border-b border-app-line shrink-0">
                <div className="text-[10px] font-bold tracking-wide text-app-muted flex-1 basis-56 font-mono">
                  {lang==='js'?'drone.move(dx,dy) · drone.moveTo(x,y) · math.dot/normalize/matMul/project'
                   :lang==='python'?'drone.move(dx,dy) · drone.moveTo(x,y) · math.dot/normalize/mat_mul/project'
                   :'drone_move(dx,dy) · drone_move_to(x,y) · dot/norm/atan2'}
                </div>
                <button onClick={()=>{
                  setShowSolution(false)
                  resetDraft()
                  setResults([]); setSyntaxErr(null); setRuntimeErr(null)
                }} className="bg-app-panel border border-app-line text-app-muted hover:bg-app-accent-soft px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide cursor-pointer rounded-lg transition-colors shadow-sm">
                  ↺ Reset
                </button>
                <button onClick={()=>{
                  setShowSolution(!showSolution)
                  setResults([]); setSyntaxErr(null); setRuntimeErr(null)
                }} className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide cursor-pointer rounded-lg transition-colors shadow-sm border ${
                  showSolution 
                    ? 'bg-app-sunk border-app-ok text-app-ok'
                    : 'bg-app-panel border-app-line text-app-muted hover:bg-app-accent-soft'
                }`}>
                  {showSolution ? 'Back to my code' : 'Solution'}
                </button>
                <button onClick={runCode} disabled={isRunning} className={`
                  px-6 py-1.5 text-[11px] font-black uppercase tracking-widest cursor-pointer rounded-lg transition-all shadow-md
                  ${isRunning ? 'opacity-70 cursor-wait' : 'hover:scale-[1.02] active:scale-[0.98]'}
                `} style={{
                  background: allPass ? 'var(--app-ok)' : isRunning ? 'transparent' : accent,
                  color: isRunning ? accent : 'var(--app-on-accent)',
                  border: `2px solid ${allPass ? 'var(--app-ok)' : accent}`
                }}>
                  {isRunning?'▶ FLYING…':allPass?'✓ COMPLETE':'▶ RUN'}
                </button>
              </div>

              <div className={`flex-1 min-h-0 ${showSolution ? 'opacity-75' : 'opacity-100'} transition-opacity`}>
                <Editor
                  height="100%"
                  language={lang==='python'?'python':lang==='matlab'?'openmat':'javascript'}
                  value={code}
                  onChange={v=>{ if(!showSolution) setDraft(v??'') }}
                  {...editorTheme}
                  options={{
                    fontSize:13,lineHeight:22,
                    fontFamily:'"Fira Code","JetBrains Mono","SF Mono",monospace',
                    minimap:{enabled:false},scrollBeyondLastLine:false,
                    padding:{top:16,bottom:16},tabSize:2,wordWrap:'on',
                    renderWhitespace:'none',overviewRulerLanes:0,
                    readOnly:showSolution,
                  }}
                />
              </div>

              {/* Results panel */}
              {(syntaxErr||runtimeErr||results.length>0)&&(
                <div className="border-t border-app-line bg-app-bg p-4 overflow-y-auto max-h-[220px] shrink-0 shadow-inner">
                  {syntaxErr&&(
                    <div className="mb-3">
                      <div className="text-[10px] text-app-error font-black tracking-widest uppercase mb-1.5">Syntax Error</div>
                      <div className="font-mono text-[12px] text-app-error px-3 py-2 bg-app-sunk border border-app-error rounded-lg shadow-sm">{syntaxErr}</div>
                    </div>
                  )}
                  {runtimeErr&&(
                    <div className="mb-3">
                      <div className="text-[10px] text-app-warn font-black tracking-widest uppercase mb-1.5">What went wrong</div>
                      <div className="font-mono text-[12px] text-app-warn px-3 py-2 bg-app-sunk border border-app-warn rounded-lg leading-relaxed shadow-sm">{runtimeErr}</div>
                    </div>
                  )}
                  {results.length>0&&(
                    <>
                      <div className="text-[10px] text-app-muted font-black tracking-widest uppercase mb-3 mt-2">Mission Objectives</div>
                      {results.map((r,i)=>(
                        <div key={i} className="flex items-start gap-3 mb-2 bg-app-panel p-2.5 rounded-lg border border-app-line shadow-sm">
                          <span className={`text-[14px] shrink-0 font-bold ${r.pass?'text-app-ok':'text-app-error'}`}>{r.pass?'✓':'✗'}</span>
                          <div>
                            <div className={`text-[12px] font-mono font-bold ${r.pass?'text-app-ok':'text-app-error'}`}>{r.label}</div>
                            {!r.pass&&r.hint&&<div className="text-[11px] text-app-muted mt-1 leading-relaxed font-medium">Hint: {r.hint}</div>}
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Theory tab */}
          {rightTab==='theory'&&(
            <div className="flex-1 overflow-y-auto p-8 scroll-smooth bg-app-panel">
              <div className="text-[24px] font-black mb-1 font-sans" style={{color:accent}}>{lesson.title}</div>
              <div className="text-[13px] text-app-muted mb-8 font-medium font-sans">— {lesson.subtitle}</div>
              {lesson.book.map((b,i)=>(
                <div key={i} className="mb-8">
                  <div className="text-[11px] font-black tracking-widest uppercase mb-3 flex items-center gap-2" style={{color:accent}}>
                    <span className="opacity-50">▸</span> {b.h}
                  </div>
                  <pre className="m-0 p-4 bg-app-bg border border-app-line rounded-xl text-[13px] text-app-text leading-relaxed whitespace-pre overflow-x-auto mb-3 shadow-inner font-medium"
                    style={{ borderLeft: `3px solid ${accent}` }}>
                    {b.tex}
                  </pre>
                  {b.note&&<div className="text-[13px] text-app-muted leading-relaxed px-2 font-medium bg-app-bg p-2 rounded">{b.note}</div>}
                </div>
              ))}
              
              <div className="mt-10 p-5 bg-app-bg rounded-xl border border-app-line shadow-sm relative overflow-hidden" style={{ borderTop: `3px solid ${accent}` }}>
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg,currentColor,currentColor 1px,transparent 1px,transparent 8px)' }} />
                <div className="text-[10px] font-black tracking-widest uppercase mb-3 relative z-10" style={{color:accent}}>⬡ Real Drone Application</div>
                <div className="text-[13px] text-app-text leading-relaxed font-medium relative z-10">{lesson.realWorld}</div>
              </div>
              
              {lesson.codeRef&&(
                <div className="mt-10 border-t border-app-line pt-8">
                  <div className="text-[10px] tracking-widest font-black text-app-ok mb-5 uppercase">Code Reference</div>
                  {lesson.codeRef.map((c,i)=>(
                    <div key={i} className="mb-4">
                      <div className="text-[11px] text-app-ok mb-2 font-bold flex items-center gap-2">
                        <span className="opacity-50">▸</span> {c.l}
                      </div>
                      <pre className="m-0 p-3 bg-app-bg border border-app-line rounded-lg text-[12px] text-app-text leading-relaxed whitespace-pre overflow-x-auto shadow-inner font-medium">
                        {c.c}
                      </pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Console tab */}
          {rightTab==='console'&&(
            <div className="flex-1 flex flex-col min-h-0 bg-app-bg">
              <div className="flex items-center justify-between px-4 py-2 bg-app-sunk border-b border-app-line shrink-0">
                <span className="text-[10px] text-app-muted font-black tracking-widest uppercase">Output / Console</span>
                <button onClick={()=>setConsoleLines([])} className="bg-app-panel border border-app-line text-app-muted hover:bg-app-accent-soft px-3 py-1 text-[10px] font-bold uppercase tracking-wide cursor-pointer rounded-lg transition-colors shadow-sm">
                  Clear
                </button>
              </div>
              <pre className="flex-1 m-0 p-5 bg-app-panel text-app-text text-[12px] leading-relaxed overflow-y-auto whitespace-pre-wrap min-h-0 font-medium">
                {consoleLines.length===0
                  ? <span className="text-app-muted italic">{'// Output from print() / console.log() will appear here after ▶ RUN'}</span>
                  : consoleLines.join('\n')}
              </pre>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
