// A lesson's SQL cells, run by a real SQLite database in the page.
// What a cell does is in useSqlNotebook.js and sqlCells.js.
// The cell's fields: docs/contributing/lesson-visualizations-and-notebooks.md.
import Editor from '@monaco-editor/react'
import { useEditorTheme } from '../../hooks/useEditorTheme.js'
import CellProse from './CellProse.jsx'
import ChallengeBadge from './ChallengeBadge.jsx'
import { useSqlNotebook } from './useSqlNotebook.js'

const EDITOR_OPTIONS = {
  fontSize: 13, lineHeight: 20, wordWrap: 'on',
  minimap: { enabled: false }, scrollBeyondLastLine: false, renderLineHighlight: 'none',
  overviewRulerLanes: 0, folding: false, lineDecorationsWidth: 6, lineNumbersMinChars: 3,
  padding: { top: 10, bottom: 10 },
  scrollbar: { alwaysConsumeMouseWheel: false },
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-widest text-app-muted'
const SMALL_BUTTON = 'rounded-md border border-app-line px-3 py-1 text-[11px] text-app-muted hover:border-app-accent hover:text-app-text'
const MAIN_BUTTON = 'rounded-md bg-app-accent px-4 py-1 text-xs font-bold text-app-on-accent'
const NO_CELLS = []

const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`

function ResultTable({ columns, rows }) {
  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-app-line">
        <table className="w-full border-collapse font-mono text-[13px]">
          <thead className="bg-app-sunk">
            <tr>
              {columns.map((column, i) => (
                <th key={i} className="whitespace-nowrap border-b border-app-line px-3.5 py-1.5 text-left text-xs font-semibold text-app-accent">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-app-line last:border-0">
                {row.map((value, j) => (
                  <td key={j} className={`whitespace-pre px-3.5 py-1.5 ${value === null ? 'italic text-app-muted' : 'text-app-text'}`}>
                    {value === null ? 'NULL' : String(value)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-1 text-[11px] text-app-muted">{count(rows.length, 'row')}</p>
    </div>
  )
}

function Output({ cell, output: { results, error } }) {
  return (
    <div aria-live="polite" className="space-y-3 border-t border-app-line px-4 py-3">
      {results.map((result, i) => result.columns
        ? <ResultTable key={i} {...result} />
        : <p key={i} className="text-[13px] text-app-muted">{count(result.changed, 'row')} changed</p>)}
      {!results.length && !error && <p className="text-[13px] text-app-muted">Done. These statements show no rows.</p>}
      {error && (
        <div className="text-[13px]">
          <p className="whitespace-pre-wrap font-mono text-app-error">Error: {error}</p>
          {cell.expectsError && <p className="mt-1 text-app-muted">This cell is meant to stop with an error.</p>}
        </div>
      )}
    </div>
  )
}

function Verdict({ pass, message }) {
  return (
    <p aria-live="polite" className={`border-t-2 bg-app-sunk px-4 py-3 text-[13px] ${pass ? 'border-app-ok font-medium text-app-ok' : 'border-app-error text-app-text'}`}>
      {pass ? '✓ Correct. Your SQL gives the same result as the answer.' : `✗ ${message}`}
    </p>
  )
}

function SqlCell({ cell, notebook }) {
  const editorTheme = useEditorTheme()
  const code = notebook.codeOf(cell)
  const output = notebook.outputOf(cell)
  const verdict = notebook.verdictOf(cell)
  const isSolutionShown = notebook.isSolutionShown(cell)
  const isChallenge = cell.type === 'challenge'

  // Captured before the editor sees it, because there Shift+Enter would start a new line.
  const runOnShiftEnter = (event) => {
    if (event.key !== 'Enter' || !event.shiftKey) return
    event.preventDefault()
    event.stopPropagation()
    notebook.run(cell)
  }

  return (
    <section aria-label={cell.label} className="overflow-hidden rounded-xl border border-app-line bg-app-panel">
      {isChallenge && (
        <div className="border-b border-app-line px-5 py-4">
          <ChallengeBadge isSolved={notebook.isSolved(cell.id)} />
          <CellProse>{cell.task}</CellProse>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-app-line bg-app-sunk px-4 py-1.5">
        <h4 className="text-[13px] font-semibold text-app-text">
          {cell.setup && <span className={`mr-2 ${LABEL}`}>Setup</span>}
          {cell.label}
        </h4>
        <div className="flex flex-wrap gap-1.5">
          {isChallenge && (
            <button type="button" className={SMALL_BUTTON} onClick={() => notebook.toggleSolution(cell)}>
              {isSolutionShown ? 'Hide' : 'Show'} solution
            </button>
          )}
          {cell.setup
            ? <span className="py-1 text-[11px] text-app-muted">Already run</span>
            : <button type="button" className={isChallenge ? SMALL_BUTTON : MAIN_BUTTON} onClick={() => notebook.run(cell)}>▶ Run</button>}
          {isChallenge && <button type="button" className={MAIN_BUTTON} onClick={() => notebook.check(cell)}>Check</button>}
        </div>
      </div>
      <div onKeyDownCapture={cell.setup ? undefined : runOnShiftEnter}>
        <Editor
          height={Math.min(360, Math.max(60, code.split('\n').length * 20 + 24))}
          language="sql"
          value={code}
          onChange={(value) => !isSolutionShown && notebook.edit(cell, value)}
          {...editorTheme}
          options={{ ...EDITOR_OPTIONS, readOnly: isSolutionShown || Boolean(cell.setup) }}
        />
      </div>
      {output && <Output cell={cell} output={output} />}
      {verdict && <Verdict {...verdict} />}
    </section>
  )
}

function Schema({ tables }) {
  return (
    <details open className="rounded-xl border border-app-line bg-app-panel px-4 py-3">
      <summary className={`cursor-pointer ${LABEL}`}>Tables in this database</summary>
      {tables.length === 0 && <p className="mt-2 text-[13px] text-app-muted">None yet.</p>}
      <ul className="mt-2 space-y-1.5 font-mono text-xs">
        {tables.map(({ name, isView, columns }) => (
          <li key={name} className="text-app-muted">
            <strong className="text-app-text">{name}</strong>{isView && ' (view)'}:{' '}
            {columns.map((column) => `${column.name}${column.isKey ? ' (key)' : ''}`).join(', ')}
          </li>
        ))}
      </ul>
    </details>
  )
}

export default function SQLNotebook({ params, initialCells = NO_CELLS }) {
  const cells = params?.initialCells ?? initialCells
  const notebook = useSqlNotebook(cells)
  const { isReady, error } = notebook.status
  const challenges = cells.filter((cell) => cell.type === 'challenge')
  const solved = challenges.filter((cell) => notebook.isSolved(cell.id)).length

  if (error) return <p className="py-4 text-sm text-app-error">The SQL notebook could not start: {error}</p>
  if (!isReady) return <p className="py-6 text-center text-sm text-app-muted">Loading SQLite…</p>

  return (
    <div className="space-y-4 py-1 text-app-text">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-app-muted">
          Change any cell and run it again. Shift+Enter runs the cell you are typing in.
          {challenges.length > 0 && <strong className="ml-2 text-app-text">{solved} of {count(challenges.length, 'challenge')} solved</strong>}
        </p>
        <div className="flex gap-1.5">
          <button type="button" className={SMALL_BUTTON} onClick={notebook.reset}>Reset</button>
          <button type="button" className={SMALL_BUTTON} onClick={notebook.runAll}>Run all examples</button>
        </div>
      </div>
      <Schema tables={notebook.schema} />
      {cells.map((cell) => <SqlCell key={cell.id} cell={cell} notebook={notebook} />)}
      {notebook.isTransactionOpen && (
        <p role="status" className="sticky bottom-3 rounded-lg border border-app-warn bg-app-panel px-4 py-2 text-[13px] text-app-text">
          A transaction is open: nothing after its BEGIN is final yet. Run <code>COMMIT</code> to keep the changes or <code>ROLLBACK</code> to undo them.
        </p>
      )}
    </div>
  )
}
