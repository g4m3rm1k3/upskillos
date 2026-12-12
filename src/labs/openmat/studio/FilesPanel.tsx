// Project files: open, add, delete, choose the main script, import a folder,
// and download the files the script wrote.
import { useRef } from 'react'
import { readPickedFiles } from './files'

interface Props {
  paths: string[]
  active: string
  main: string
  written: Record<string, string>
  onOpen: (path: string) => void
  onNew: () => void
  onDelete: (path: string) => void
  onSetMain: (path: string) => void
  onImport: (files: Record<string, string>, replace: boolean) => void
}

function download(path: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = path.split('/').pop() || path
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const btn = 'rounded border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'

export default function FilesPanel({ paths, active, main, written, onOpen, onNew, onDelete, onSetMain, onImport }: Props) {
  const folderRef = useRef<HTMLInputElement>(null)
  const filesRef = useRef<HTMLInputElement>(null)
  const pick = (replace: boolean) => async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.length) onImport(await readPickedFiles(e.target.files), replace)
    e.target.value = ''
  }
  const sorted = [...paths].sort((a, b) => (a === main ? -1 : b === main ? 1 : a.localeCompare(b)))

  return (
    <div className="flex h-full min-h-0 flex-col text-xs">
      <div className="flex flex-wrap gap-1 border-b border-slate-200 p-2 dark:border-slate-800">
        <button type="button" className={btn} onClick={onNew}>New script</button>
        <button type="button" className={btn} onClick={() => folderRef.current?.click()}>Open folder…</button>
        <button type="button" className={btn} onClick={() => filesRef.current?.click()}>Add files…</button>
        <input ref={folderRef} type="file" multiple hidden aria-label="Open a project folder" onChange={pick(true)} {...{ webkitdirectory: '' }} />
        <input ref={filesRef} type="file" multiple hidden aria-label="Add files to the project" onChange={pick(false)} />
      </div>
      <ul className="min-h-0 flex-1 overflow-auto p-1" aria-label="Project files">
        {sorted.map(p => (
          <li key={p} className={`group flex items-center gap-1 rounded px-1 ${p === active ? 'bg-indigo-100 dark:bg-indigo-950' : ''}`}>
            <button type="button" onClick={() => onOpen(p)} className="min-w-0 flex-1 truncate py-1 text-left font-mono text-slate-800 dark:text-slate-200" title={p}>
              {p}
            </button>
            {p === main ? (
              <span className="rounded bg-teal-600 px-1 text-[10px] font-semibold text-white" title="F5 runs this script">main</span>
            ) : (
              <>
                {p.endsWith('.m') && (
                  <button type="button" onClick={() => onSetMain(p)} className="hidden text-[10px] text-slate-500 hover:underline group-hover:inline" aria-label={`Make ${p} the main script`}>set main</button>
                )}
                <button type="button" onClick={() => onDelete(p)} className="hidden text-[10px] text-red-600 hover:underline group-hover:inline" aria-label={`Delete ${p}`}>delete</button>
              </>
            )}
          </li>
        ))}
      </ul>
      {Object.keys(written).length > 0 && (
        <div className="border-t border-slate-200 p-2 dark:border-slate-800">
          <div className="mb-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">Files the script wrote</div>
          <ul aria-label="Files the script wrote">
            {Object.entries(written).map(([p, text]) => (
              <li key={p}>
                <button type="button" onClick={() => download(p, text)} className="font-mono text-indigo-700 hover:underline dark:text-indigo-300">⬇ {p}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
