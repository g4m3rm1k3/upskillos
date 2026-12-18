// A lesson's HTML, CSS and JavaScript cells, each with an editor, a live preview and a console.
// What a cell does is in useNotebookCell.js; the page it runs in is in cellDocument.js.
// The cell's fields: docs/contributing/lesson-visualizations-and-notebooks.md.
import { useState } from 'react'
import Editor from '@monaco-editor/react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useEditorTheme } from '../../hooks/useEditorTheme.js'
import { useIsDark } from '../../hooks/useIsDark.js'
import { solutionOf } from './cellCode.js'
import PrismInlineCode from './PrismInlineCode'
import { useNotebookCell } from './useNotebookCell.js'

const PARTS = {
  html: { label: 'HTML', language: 'html' },
  css: { label: 'CSS', language: 'css' },
  js: { label: 'JavaScript', language: 'javascript' },
}

const EDITOR_OPTIONS = {
  fontSize: 13, lineHeight: 20, tabSize: 2, wordWrap: 'on',
  minimap: { enabled: false }, scrollBeyondLastLine: false, renderLineHighlight: 'none',
  overviewRulerLanes: 0, folding: false, lineDecorationsWidth: 6, lineNumbersMinChars: 3,
  padding: { top: 10, bottom: 10 },
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-widest text-app-muted'
const SMALL_BUTTON = 'rounded-md border border-app-line px-3 py-1 text-[11px] text-app-muted hover:border-app-accent hover:text-app-text'

const markdown = (Tag, className) => function MarkdownElement({ node: _node, ...props }) {
  return <Tag className={className} {...props} />
}
const MARKDOWN = {
  h1: markdown('h1', 'mb-4 text-2xl font-semibold text-app-accent'),
  h2: markdown('h2', 'mb-3 text-xl font-semibold text-app-accent'),
  h3: markdown('h3', 'mb-2 text-lg font-semibold text-app-accent'),
  h4: markdown('h4', 'mb-2 mt-5 text-base font-semibold text-app-accent'),
  p: markdown('p', 'mb-4 last:mb-0'),
  ul: markdown('ul', 'mb-4 list-disc pl-6'),
  ol: markdown('ol', 'mb-4 list-decimal pl-6'),
  li: markdown('li', 'mb-1'),
  strong: markdown('strong', 'font-bold'),
  blockquote: markdown('blockquote', 'my-3 border-l-[3px] border-app-accent pl-3.5 text-app-muted'),
  // A fenced code block scrolls sideways, so a long line is never cut off.
  pre: markdown('pre', 'mb-3 mt-2 overflow-x-auto rounded-lg border border-app-line bg-app-sunk px-3.5 py-2.5 leading-relaxed'),
  table: markdown('table', 'my-3 w-full border-collapse text-[13px]'),
  th: markdown('th', 'border-b-2 border-app-accent px-3 py-1.5 text-left font-semibold text-app-accent'),
  td: markdown('td', 'border-b border-app-line px-3 py-1.5'),
  code: ({ children }) => <PrismInlineCode>{children}</PrismInlineCode>,
}

function Prose({ children }) {
  return (
    <div className="text-sm leading-7 text-app-text">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN}>{children}</ReactMarkdown>
    </div>
  )
}

const LOG_LEVELS = {
  log: { mark: '>', colour: 'text-app-text' },
  error: { mark: '✗', colour: 'text-app-error' },
  warn: { mark: '⚠', colour: 'text-app-warn' },
}

function ConsolePanel({ logs }) {
  return (
    <div className="h-[120px] overflow-y-auto border-t border-app-line bg-app-sunk px-3.5 py-2">
      <p className={`mb-1.5 ${LABEL}`}>Console</p>
      <div className="font-mono text-xs leading-relaxed">
        {logs.length === 0 && <p className="text-app-muted">What the code prints shows here.</p>}
        {logs.map(({ level, msg }, i) => (
          <div key={i} className={`flex gap-2 ${LOG_LEVELS[level]?.colour ?? 'text-app-text'}`}>
            <span className="flex-shrink-0 text-app-muted">{LOG_LEVELS[level]?.mark}</span>
            <span className="whitespace-pre-wrap break-all">{msg}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/** What the page must do, with a mark for each part that it does. */
function CheckList({ checks, passed }) {
  return (
    <ul className="space-y-1 border-t border-app-line px-4 py-3 text-sm text-app-text">
      {checks.map(({ label }, i) => (
        <li key={label} className="flex gap-2">
          <span className={`w-4 flex-shrink-0 font-bold ${!passed ? 'text-app-muted' : passed[i] ? 'text-app-ok' : 'text-app-error'}`}>
            {!passed ? '○' : passed[i] ? '✓' : '✗'}
          </span>
          <Prose>{label}</Prose>
        </li>
      ))}
    </ul>
  )
}

function ChallengeResult({ cell, result }) {
  if (!result) return <p className="border-t border-app-line px-4 py-3 text-[13px] text-app-muted">Write your solution, then Run it to check it.</p>
  const { pass, message } = result
  const text = pass ? cell.successMessage ?? '✓ Challenge complete!' : cell.failMessage ?? '✗ Not quite. Change it and run it again.'
  return (
    <div className={`border-t-2 bg-app-sunk px-4 py-3 text-[13px] font-medium ${pass ? 'border-app-ok text-app-ok' : 'border-app-error text-app-error'}`}>
      {text}
      {message && <p className="mt-1.5 whitespace-pre-wrap font-normal text-app-text">{message}</p>}
    </div>
  )
}

/** The answer to the question a cell asks. It opens once the learner has run the cell. */
function Explanation({ hasRun, children }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="border-t border-app-line px-5 py-3">
      {isOpen ? <Prose>{children}</Prose> : (
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-app-muted">
          <button type="button" disabled={!hasRun} onClick={() => setIsOpen(true)} className={`${SMALL_BUTTON} disabled:cursor-not-allowed`}>
            Show the explanation
          </button>
          {!hasRun && 'Decide on your answer first, then run the cell.'}
        </div>
      )}
    </div>
  )
}

function NotebookCell({ cell, cellIndex }) {
  const dark = useIsDark()
  const editorTheme = useEditorTheme()
  const notebook = useNotebookCell(cell, cellIndex, dark)
  const { shown, result, hasRun, isSolutionShown, isPreviewOpen, isConsoleOpen } = notebook

  // A cell about HTML or CSS has no JavaScript tab, and opens on the part to work on.
  const isPageOnly = cell.startCode === undefined && Boolean(cell.html || cell.css)
  const parts = Object.keys(PARTS).filter((part) => part === 'js' ? !isPageOnly : cell[part])
  const [openPart, setOpenPart] = useState(isPageOnly && cell.css ? 'css' : parts[0])
  const isChallenge = cell.type === 'challenge'
  const hasSolution = Object.keys(solutionOf(cell)).length > 0
  const code = shown[openPart]

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-app-line bg-app-panel">
      {cell.instruction && (
        <div className="border-b border-app-line px-5 py-4">
          {isChallenge && (
            <p className="mb-2.5 inline-block rounded-full border border-app-warn px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-app-warn">
              Challenge
            </p>
          )}
          <Prose>{cell.instruction}</Prose>
        </div>
      )}

      <div className={`border-b border-app-line ${isPreviewOpen ? '' : 'hidden'}`}>
        <p className={`px-3.5 pb-1 pt-2 ${LABEL}`}>Preview</p>
        <iframe
          ref={notebook.frame}
          sandbox="allow-scripts"
          title={`Preview of cell ${cellIndex + 1}`}
          className="block w-full border-0"
          style={{ height: cell.outputHeight || 160 }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-y-1 border-b border-app-line bg-app-sunk px-2.5">
        <div className="flex">
          {parts.map((part) => (
            <button
              key={part}
              type="button"
              aria-pressed={openPart === part}
              onClick={() => setOpenPart(part)}
              className={`border-b-2 px-4 py-2 text-xs font-semibold ${openPart === part ? 'border-app-accent text-app-accent' : 'border-transparent text-app-muted'}`}
            >
              {PARTS[part].label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5 py-1.5">
          <button type="button" className={SMALL_BUTTON} onClick={notebook.togglePreview}>{isPreviewOpen ? 'Hide' : 'Show'} preview</button>
          {!isPageOnly && (
            <button type="button" className={SMALL_BUTTON} onClick={notebook.toggleConsole}>{isConsoleOpen ? 'Hide' : 'Show'} console</button>
          )}
          {hasSolution && (
            <button type="button" className={SMALL_BUTTON} onClick={notebook.toggleSolution}>{isSolutionShown ? 'Hide' : 'Show'} solution</button>
          )}
          <button type="button" className={SMALL_BUTTON} onClick={notebook.reset}>Reset</button>
          <button type="button" onClick={notebook.run} className="rounded-md bg-app-accent px-4 py-1 text-xs font-bold text-app-on-accent">▶ Run</button>
        </div>
      </div>

      <Editor
        key={openPart}
        height={Math.min(360, Math.max(120, code.split('\n').length * 20 + 28))}
        language={PARTS[openPart].language}
        value={code}
        onChange={(value) => notebook.edit(openPart, value)}
        {...editorTheme}
        options={{ ...EDITOR_OPTIONS, readOnly: isSolutionShown }}
      />

      {isConsoleOpen && <ConsolePanel logs={notebook.logs} />}
      {cell.checks && <CheckList checks={cell.checks} passed={result?.checks} />}
      {isChallenge && <ChallengeResult cell={cell} result={result} />}
      {cell.explanation && <Explanation hasRun={hasRun}>{cell.explanation}</Explanation>}
    </div>
  )
}

export default function JSNotebook({ lesson: lessonProp, params = {} }) {
  const lesson = lessonProp ?? params.lesson
  if (!lesson) return null
  const { title, subtitle, cells = [] } = lesson

  return (
    <div className="py-1 text-app-text">
      {title && (
        <header className="mb-5 border-b border-app-line pb-3.5">
          <h3 className="text-xl font-semibold">{title}</h3>
          {subtitle && <p className="mt-1.5 text-sm leading-relaxed text-app-muted">{subtitle}</p>}
        </header>
      )}
      {cells.map((cell, i) => cell.type === 'markdown' ? (
        <div key={`${title}-${i}`} className="mb-5 rounded-xl border border-app-line bg-app-panel px-5 py-5">
          <Prose>{cell.instruction ?? ''}</Prose>
        </div>
      ) : <NotebookCell key={`${title}-${i}`} cell={cell} cellIndex={i} />)}
    </div>
  )
}
