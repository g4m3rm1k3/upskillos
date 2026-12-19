// The commit that was clicked in the graph view: its message, date, files and parents.

/** The files that differ between a commit and its parent, in alphabetical order. */
function filesChangedBy(git, hash) {
  const before = git.tree(git.getCommit(hash).parent)
  const after = git.tree(hash)
  return [...new Set([...before.keys(), ...after.keys()])].filter(path => before.get(path) !== after.get(path)).sort()
}

export default function CommitDetails({ git, hash }) {
  const commit = hash && git.getCommit(hash)
  if (!commit) {
    return <Panel><p className="pt-40 text-center text-[11px] text-app-muted">Click a commit to inspect it</p></Panel>
  }
  const files = filesChangedBy(git, hash)
  return (
    <Panel>
      <Fact name="Commit"><Hash of={hash} /></Fact>
      <Fact name="Message">{commit.message}</Fact>
      <Fact name="Date">{new Date(commit.timestamp).toLocaleString()}</Fact>
      <Fact name="Files changed">
        {files.length
          ? files.map(file => <div key={file} className="truncate font-mono text-[11px]">{file}</div>)
          : <span className="italic text-app-muted">no files</span>}
      </Fact>
      {commit.parent && <Fact name="Parent"><Hash of={commit.parent} /></Fact>}
      {commit.mergeParent && <Fact name="Merge parent"><Hash of={commit.mergeParent} /></Fact>}
    </Panel>
  )
}

const Panel = ({ children }) => (
  <div className="w-[200px] flex-shrink-0 space-y-3 overflow-y-auto border-l border-app-line bg-app-sunk p-3">{children}</div>
)

const Hash = ({ of }) => <span className="font-mono text-app-accent">{of.slice(0, 10)}</span>

const Fact = ({ name, children }) => (
  <div className="text-xs leading-relaxed text-app-text">
    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-app-muted">{name}</div>
    {children}
  </div>
)
