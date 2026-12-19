// A small code editor with a Source Control panel, as in VS Code, on a practice repository.
import FileEditor from './editor/FileEditor.jsx'
import FileTree from './editor/FileTree.jsx'
import SourceControl from './editor/SourceControl.jsx'
import { useWorkspace } from './editor/useWorkspace.js'

/**
 * params:
 *   initialFiles, instanceId, practice   which repository: see useGitRepository.js
 *   showStaging    true: the learner stages files; false: a commit takes every change
 *   showBranching  show making, changing and merging branches
 *   label          the project's name
 */
export default function GitWorkspace({ params = {} }) {
  const { label = 'my-project', showBranching = false } = params
  const workspace = useWorkspace(params)
  const saveOnCtrlS = (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key !== 's') return
    event.preventDefault()
    workspace.save(workspace.activeFile)
  }
  return (
    <div onKeyDown={saveOnCtrlS} style={{ fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace" }}
      className="flex h-full max-h-[680px] min-h-[520px] overflow-hidden rounded-lg border border-app-line bg-app-panel text-sm">
      <FileTree workspace={workspace} label={label} showBranching={showBranching} />
      <FileEditor workspace={workspace} />
      <SourceControl workspace={workspace} showBranching={showBranching} />
    </div>
  )
}
