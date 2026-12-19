import { useEffect, useState } from 'react'
import { readsInput } from '../../../engines/cpp/runCpp.js'
import { plainButton, primaryButton } from '../lab/buttons.js'
import CppEditor from '../lab/CppEditor.jsx'
import CppOutput from '../lab/CppOutput.jsx'
import { useCppRun } from '../lab/useCppRun.js'
import { loadProgram } from '../programs.js'

function ProgramLab({ program, isRunnable, language }) {
  const [code, setCode] = useState(program.code)
  const [typed, setTyped] = useState(program.input)
  const { result, isRunning, run, clear } = useCppRun()
  const isChanged = code !== program.code
  const hasInput = isRunnable && readsInput(code)

  const start = () => {
    if (isRunning || !isRunnable) return
    const isAsRecorded = !isChanged && typed === program.input
    run(code, { stdin: hasInput ? typed : '', recorded: isAsRecorded ? program.output : null })
  }
  const startAgain = () => { setCode(program.code); setTyped(program.input); clear() }

  return (
    <div className="overflow-hidden rounded-lg border border-app-line bg-app-panel text-app-text">
      <div className="flex flex-wrap items-center gap-2 border-b border-app-line px-3 py-2">
        <span className="mr-auto font-mono text-sm">{isRunnable ? 'main.cpp' : 'CMakeLists.txt'}</span>
        {isChanged && <button type="button" onClick={startAgain} className={plainButton}>Start again</button>}
        {isRunnable && <button type="button" onClick={start} disabled={isRunning} title="Ctrl+Enter" className={primaryButton}>Run</button>}
      </div>
      <CppEditor label="Program" language={language} code={code} onChange={setCode} onRun={start} />
      {hasInput && (
        <label className="block border-t border-app-line p-3 text-sm">
          What you type when it asks (one answer a line)
          <textarea
            value={typed} onChange={(event) => setTyped(event.target.value)} spellCheck={false}
            rows={Math.max(2, typed.split('\n').length)}
            className="mt-1 block w-full rounded border border-app-line-strong bg-app-bg p-2 font-mono text-app-text"
          />
        </label>
      )}
      <CppOutput result={result} isRunning={isRunning} />
      <p className="border-t border-app-line px-3 py-2 text-xs text-app-muted">
        {isRunnable
          ? 'Change anything and run it. Your code is sent to wandbox.org, which compiles it with g++ 13.2 and sends back what it printed.'
          : 'CMake works on a folder of files, so this one runs on your own machine: save it in a project and type cmake -S . -B build.'}
      </p>
    </div>
  )
}

/** A C++ program to change and run. `program` names a file in the course's programs folder. */
export default function CppLab({ params = {} }) {
  const { program: name = 'hello-world/hello-world', language = 'cpp' } = params
  const [loaded, setLoaded] = useState(null)

  useEffect(() => {
    let isCurrent = true
    loadProgram(name, language).then((program) => { if (isCurrent) setLoaded({ name, program }) })
    return () => { isCurrent = false }
  }, [name, language])

  if (loaded?.name !== name) return <p className="p-3 text-sm text-app-muted">Loading the program…</p>
  return <ProgramLab key={name} program={loaded.program} isRunnable={language === 'cpp'} language={language === 'cpp' ? 'cpp' : 'plaintext'} />
}
