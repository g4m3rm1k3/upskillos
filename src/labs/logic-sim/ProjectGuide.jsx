import { useEffect, useState } from "react"
import { projects, describe, pinNames, nextBuild, passes } from "./projects.js"
import { address } from "./instrument.js"
import { partNotes } from "./partNotes.js"

const storageKey = "logic-sim:completed:v1"
function completed() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey))
    return Array.isArray(saved) ? saved : []
  } catch { return [] }
}

const primary = "bg-sky-700 hover:bg-sky-600 text-white font-semibold rounded-lg py-2 px-3"
const secondary = "text-sky-700 dark:text-sky-300 hover:underline font-medium"

export function ProjectMenu({dialog,start}) {
  const done = completed()
  return <dialog ref={dialog} className="m-auto rounded-2xl p-5 w-[42rem] max-w-[94vw] max-h-[85vh] text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 backdrop:bg-black/60">
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-bold">Electronics lessons</h2>
      <button className={secondary} onClick={()=>dialog.current.close()}>Close</button>
    </div>
    <p className="my-3 text-sm">Work through the projects in order or pick one to practice. Build starts with an empty board. Explore loads the wiring for you. Both replace the current circuit.</p>
    {projects.map((p,i)=><div key={p.id} className="border-t border-slate-400/30 flex gap-3 items-center py-3 text-sm">
      <div className="flex-1">
        <strong>{i+1}. {p.title}</strong> {done.includes(p.id) && <span className="text-emerald-600 dark:text-emerald-400">✓ Completed</span>}
        <div className="text-xs mt-1 text-slate-500 dark:text-slate-400">{p.board.nodes.map(describe).join(" · ")}</div>
      </div>
      <button className={secondary} onClick={()=>{dialog.current.close();start(p,true)}}>Explore</button>
      <button className={primary} onClick={()=>{dialog.current.close();start(p,false)}}>Build</button>
    </div>)}
  </dialog>
}

export function ProjectGuide({project,st,paused,restart,exit,openMenu,pick,assist}) {
  const [task,setTask] = useState(0)
  const [feedback,setFeedback] = useState("")
  const [hints,setHints] = useState(true)
  const [,refresh] = useState(0)
  const step = nextBuild(project,st)
  const {part,wire} = step || {}
  const finished = task===project.tasks.length
  const count = project.board.nodes.length+project.board.wires.length
  useEffect(()=>{
    let previous=st.netlist
    const timer=setInterval(()=>{
      if (previous!==st.netlist) { previous=st.netlist; refresh(n=>n+1) }
    },200)
    return ()=>{clearInterval(timer);st.guide=null}
  },[st])
  useEffect(()=>{ st.guide = hints ? step : null },[hints,step,st])
  useEffect(()=>{setFeedback("")},[step?.index])
  function check() {
    if (paused) return setFeedback("Resume the simulation and check again.")
    if (!passes(project,task,st)) return setFeedback(st.simState.warning || "The reading doesn’t match yet. Check the settings and wiring, let the signal settle, then retry.")
    if (task+1===project.tasks.length) {
      try { localStorage.setItem(storageKey,JSON.stringify([...new Set([...completed(),project.id])])) }
      catch { setFeedback("Completed for this session. Storage unavailable.") }
    } else setFeedback("")
    setTask(task+1)
  }
  return <div className="p-4 text-sm space-y-3 overflow-y-auto flex-1">
    <div className="flex justify-between text-xs"><button className={secondary} onClick={openMenu}>All lessons</button>
      <button className={secondary} onClick={exit}>End lesson</button></div>
    <h2 className="text-lg font-bold leading-tight">{project.title}</h2>
    <p>{project.idea}</p>
    <progress className="w-full accent-sky-500 h-2" max={count+project.tasks.length} value={step?.index ?? count+task}/>
    <div className="p-3 space-y-2 bg-sky-50 dark:bg-sky-950 rounded-lg" aria-live="polite">
      {step ? <>
        <strong>Build · {step.index+1} of {count}</strong>
        {part ? <>
          <p>{describe(part)} · {pinNames(part).join(", ")}</p>
          <p>Pick up the part, then tap inside the outline. Drag its body to reposition.</p>
          <button className={primary} onClick={()=>pick(part)}>Pick up part</button>
          <details key={part.id}><summary className="cursor-pointer font-semibold">What does it do?</summary>
            <p className="mt-1">{partNotes[part.type]}</p>
          </details>
        </> : <>
          <p>Drag a wire from <b>{address(wire.h1)}</b> to <b>{address(wire.h2)}</b>.</p>
          <p>Each group of five holes in one column is joined. The gap separates E from F.</p>
        </>}
        <div><button className={secondary} onClick={()=>assist(step)}>Do this step for me</button></div>
      </> : finished ? <>
        <strong>✓ Lesson complete</strong><p>{project.takeaway}</p>
        <button className={primary} onClick={openMenu}>Choose next lesson</button>
      </> : <>
        <strong>Experiment · {task+1} of {project.tasks.length}</strong>
        <p>{project.tasks[task][0]}</p>
        <button className={primary} onClick={check}>Check result</button>
      </>}
      {feedback && <p>{feedback}</p>}
    </div>
    <label className="flex items-center gap-2"><input type="checkbox" checked={hints} onChange={e=>setHints(e.target.checked)}/>Highlight next step</label>
    <details>
      <summary className="font-semibold cursor-pointer">Parts &amp; wiring list</summary>
      <ul className="text-xs space-y-1 my-2">
        {project.board.nodes.map(n=><li key={n.id}>{describe(n)} · {pinNames(n).join(", ")}</li>)}
        {project.board.wires.map(w=><li key={w.id}>{address(w.h1)} → {address(w.h2)}</li>)}
      </ul>
    </details>
    <details><summary className="font-semibold cursor-pointer">At your workbench</summary>
      <p className="mt-2">{project.bench}</p>
      <p className="mt-2">Build with power disconnected. Check the rail breaks and your part’s pinout before applying power. Board letters may run in the opposite direction.</p>
    </details>
    <button className={secondary} onClick={restart}>Restart from empty board</button>
  </div>
}
