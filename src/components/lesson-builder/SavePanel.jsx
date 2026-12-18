// What saving will change, and the ways to save: into a local copy of the project, or as a
// pull request on GitHub.

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useContributorMode } from '../../hooks/useContributorMode.js'
import { checkLessonLatex } from '../math/checkLessonLatex.js'
import { Button, INPUT, Labelled } from './forms/controls.jsx'
import { proposeLesson, repositoryPath, writeToProject } from './lessonFile.js'
import { editedLesson, lessonSource } from './saving/saveLesson'

const ChangedLines = lazy(() => import('./ChangedLines.jsx'))
const TOKEN_KEY = 'oc-gh-token'
const TOKEN_PAGE = 'https://github.com/settings/tokens/new?scopes=public_repo&description=UpSkillOS+lesson'

/** The file the lesson will become, or why it can't be written. */
function useResult(state) {
  return useMemo(() => {
    const before = state.original?.parsed.source ?? ''
    try {
      const source = lessonSource(state)
      return { before, source, changed: source !== before, texErrors: checkLessonLatex(editedLesson(state), state.lessonSlug) }
    } catch (error) {
      return { before, source: before, changed: false, texErrors: [], error: error.message }
    }
  }, [state])
}

function GitHubForm({ busy, onPropose }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? '')
  const [agreed, setAgreed] = useState(false)
  const propose = () => {
    sessionStorage.setItem(TOKEN_KEY, token.trim())
    onPropose(token.trim())
  }
  return (
    <div className="space-y-3 rounded-lg border border-app-line p-4">
      <h3 className="font-semibold text-app-text">Send it to the project</h3>
      <p className="text-sm text-app-muted">
        This opens a pull request on GitHub, where a maintainer reviews it. It needs a GitHub token:{' '}
        <a href={TOKEN_PAGE} target="_blank" rel="noreferrer" className="text-app-accent underline">make one</a>, then paste it here.
        It stays in this browser tab.
      </p>
      <Labelled label="GitHub token">
        <input type="password" autoComplete="off" value={token} onChange={event => setToken(event.target.value)} className={`${INPUT} font-mono`} />
      </Labelled>
      <label className="flex gap-2 text-sm text-app-text">
        <input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} />
        I agree to license this lesson under GPL-3.0-or-later, this project’s license.
      </label>
      <Button look="main" disabled={busy || !agreed || !token.trim()} onClick={propose}>Open a pull request</Button>
    </div>
  )
}

function TexErrors({ errors }) {
  if (errors.length === 0) return null
  return (
    <div role="alert" className="text-sm text-app-error">
      <p>Some LaTeX in this lesson can’t be read:</p>
      <ul className="list-disc pl-5">
        {errors.slice(0, 5).map(({ path, message }) => <li key={path + message}><code>{path}</code>: {message}</li>)}
      </ul>
      {errors.length > 5 && <p>And {errors.length - 5} more.</p>}
    </div>
  )
}

export default function SavePanel({ state, onSaved, onClose }) {
  const { before, source, changed, texErrors, error } = useResult(state)
  const { available: canWrite } = useContributorMode()
  const [status, setStatus] = useState({ kind: 'idle' })
  const path = repositoryPath(state)
  const busy = status.kind === 'busy'
  const dialog = useRef(null)

  useEffect(() => { dialog.current.showModal() }, [])

  const run = async (action, done) => {
    setStatus({ kind: 'busy' })
    try {
      setStatus({ kind: 'done', ...done(await action()) })
    } catch (problem) {
      setStatus({ kind: 'failed', message: problem.message })
    }
  }
  const write = () => run(() => writeToProject(path, source), () => {
    onSaved?.()
    return { message: `Saved to ${path}` }
  })
  const propose = token => run(
    () => proposeLesson({ path, source, originalSource: before, title: state.meta.title || state.lessonSlug, token }),
    link => ({ message: 'Pull request opened:', link }),
  )
  const copy = () => run(() => navigator.clipboard.writeText(source), () => ({ message: 'Copied the whole file.' }))

  return (
    <dialog
      ref={dialog}
      aria-label="Save lesson"
      onClose={onClose}
      onClick={event => { if (event.target === dialog.current) onClose() }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-4xl bg-app-panel backdrop:bg-black/50"
    >
      <div className="flex h-full flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-app-line p-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-app-text">{changed ? 'What will change' : 'Nothing has changed'}</h2>
            <code className="break-all text-xs text-app-muted">{path}</code>
          </div>
          <Button onClick={onClose}>Close</Button>
        </header>

        <div className="min-h-48 flex-1">
          {changed && (
            <Suspense fallback={<p className="p-4 text-sm text-app-muted">Loading…</p>}>
              <ChangedLines before={before} after={source} />
            </Suspense>
          )}
        </div>

        <footer className="max-h-[60%] space-y-4 overflow-y-auto border-t border-app-line p-4">
          {error && <p role="alert" className="text-sm text-app-error">{error}</p>}
          <TexErrors errors={texErrors} />
          {changed && (
            <div className="flex flex-wrap gap-2">
              {canWrite && <Button look="main" disabled={busy} onClick={write}>Save to this project</Button>}
              <Button disabled={busy} onClick={copy}>Copy the file</Button>
            </div>
          )}
          {changed && <GitHubForm busy={busy} onPropose={propose} />}
          <p aria-live="polite" className={`text-sm ${status.kind === 'failed' ? 'text-app-error' : 'text-app-ok'}`}>
            {busy ? 'Working…' : status.message}{' '}
            {status.link && <a href={status.link} target="_blank" rel="noreferrer" className="underline">{status.link}</a>}
          </p>
        </footer>
      </div>
    </dialog>
  )
}
