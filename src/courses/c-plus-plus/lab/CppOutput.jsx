import { CPP_FLAGS } from '../../../engines/cpp/flags.js'

const COMMAND = `g++ main.cpp ${CPP_FLAGS.join(' ')} -o main && ./main`

/** What the terminal would show: the command, the compiler's messages, and what the program printed. */
export default function CppOutput({ result, isRunning }) {
  if (isRunning) return <p role="status" className="p-3 text-sm text-app-muted">Compiling and running…</p>
  if (!result) return null
  const { isCompiled, messages, printed, errors, ending, note } = result
  return (
    <div aria-label="Output" role="region" className="space-y-2 border-t border-app-line bg-app-sunk p-3 font-mono text-[13px] leading-relaxed text-app-text">
      {note ? <p className="font-sans text-sm text-app-warn">{note}</p> : <p className="text-app-muted">$ {COMMAND}</p>}
      {messages && <pre className={`overflow-x-auto whitespace-pre ${isCompiled ? 'text-app-warn' : 'text-app-error'}`}>{messages}</pre>}
      {isCompiled === false && <p className="font-sans text-sm">It did not compile, so nothing ran. Start with the first error: the number after the file name is the line.</p>}
      {printed && <pre className="overflow-x-auto whitespace-pre">{printed}</pre>}
      {errors && <pre className="overflow-x-auto whitespace-pre text-app-error">{errors}</pre>}
      {ending && <p className="font-sans text-sm text-app-error">{ending}</p>}
      {isCompiled && !printed && !errors && !ending && <p className="font-sans text-sm text-app-muted">It ran, and printed nothing.</p>}
    </div>
  )
}
