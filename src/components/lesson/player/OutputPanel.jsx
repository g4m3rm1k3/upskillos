import { CheckCircle, LayoutTemplate, Loader2, Terminal, XCircle } from 'lucide-react'
import { installPage } from './pageDocument.js'
import { useDragSize } from './useDragSize.js'

const isProblem = line => line.startsWith('[error]') || line.startsWith('[warn]')

function Verdict({ check: { checking, passed } }) {
  if (checking) return <span role="status" className="ml-auto flex items-center gap-1 text-xs font-bold text-app-muted"><Loader2 size={12} className="animate-spin" /> Trying your page…</span>
  return passed
    ? <span role="status" className="ml-auto flex items-center gap-1 text-xs font-bold text-app-ok"><CheckCircle size={12} /> Correct</span>
    : <span role="status" className="ml-auto flex items-center gap-1 text-xs font-bold text-app-error"><XCircle size={12} /> Try again</span>
}

/** What each check of a page tried, with what went wrong when it failed. */
function CheckResults({ results }) {
  return (
    <ul className="mb-3 space-y-1.5 border-b border-app-line pb-3 font-sans text-sm" aria-label="Checks">
      {results.map(({ label, passed, message }) => (
        <li key={label} className="flex gap-2">
          {passed
            ? <CheckCircle size={15} className="mt-0.5 shrink-0 text-app-ok" aria-label="Passed" />
            : <XCircle size={15} className="mt-0.5 shrink-0 text-app-error" aria-label="Not yet" />}
          <span>{label}{message && <span className="block text-app-error">{message}</span>}</span>
        </li>
      ))}
    </ul>
  )
}

function Preview({ page, onLog }) {
  const [height, handle] = useDragSize('y', '55%', 100)
  return (
    <>
      <div className="flex shrink-0 flex-col" style={{ height }}>
        <div className="flex items-center gap-2 border-b border-app-line bg-app-sunk px-4 py-2 text-xs text-app-muted">
          <LayoutTemplate size={14} /> Preview
        </div>
        {page
          // The learner's page, on its own white background. Same origin, because a lesson saves to localStorage.
          ? <iframe
            key={page.id}
            ref={frame => { if (frame) frame.installPage = win => installPage(win, (level, line) => onLog(page.id, level, line)) }}
            title="Preview" srcDoc={page.html} sandbox="allow-scripts allow-same-origin" className="w-full flex-1 border-none bg-white"
          />
          : <p className="m-auto text-sm text-app-muted">Run the code to see the page.</p>}
      </div>
      <div {...handle} role="separator" aria-orientation="horizontal" className="h-1.5 shrink-0 cursor-row-resize touch-none bg-app-line hover:bg-app-accent" />
    </>
  )
}

/** What the last run printed, the page it made, and how a challenge went. */
export default function OutputPanel({ output, check, expected, hasPreview, onLog }) {
  return (
    <section aria-label="Output" className="flex min-h-0 min-w-0 flex-1 flex-col bg-app-panel">
      {hasPreview && <Preview page={output.page} onLog={onLog} />}
      <div className="flex items-center gap-2 border-b border-app-line bg-app-sunk px-4 py-2 text-xs text-app-muted">
        <Terminal size={14} /> Output
        {check && <Verdict check={check} />}
      </div>
      <div className="flex-1 overflow-y-auto whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-app-text">
        {check?.results?.length > 0 && <CheckResults results={check.results} />}
        {output.page && !output.logs.length && !check && <p className="font-sans text-app-muted">The page is running above. Anything it prints with console.log shows here.</p>}
        {output.logs.map((line, i) => <div key={i} className={isProblem(line) ? 'text-app-error' : undefined}>{line}</div>)}
        {output.error && <div className="text-app-error">Error: {output.error}</div>}
        {check?.passed === false && check.detail && (
          <div className="mt-4 border-t border-app-line pt-3">
            <h3 className="mb-1 font-sans font-semibold text-app-muted">Test results</h3>
            {check.detail.split('\n').map((line, i) => (
              <div key={i} className={line.endsWith('✗') ? 'text-app-error' : 'text-app-ok'}>{line}</div>
            ))}
          </div>
        )}
        {check?.passed === false && !check.detail && expected && (
          <div className="mt-4 border-t border-app-line pt-3">
            <h3 className="mb-1 font-sans font-semibold text-app-muted">Expected output</h3>
            {expected}
          </div>
        )}
      </div>
    </section>
  )
}
