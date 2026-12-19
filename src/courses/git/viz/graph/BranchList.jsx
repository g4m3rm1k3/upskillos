// The branches on the left of the graph view. A click on one switches to it.

export default function BranchList({ git, colorOf, onSwitch }) {
  const names = Object.keys(git.branches)
  return (
    <div className="flex w-40 flex-shrink-0 flex-col overflow-y-auto border-r border-app-line bg-app-sunk">
      <div className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-app-muted">Local branches</div>
      {names.map((name) => {
        const isHead = name === git.head
        const color = colorOf(name)
        return (
          <button key={name} onClick={() => onSwitch(name)} style={{ borderLeftColor: isHead ? color : 'transparent' }}
            className={`flex w-full items-center gap-2 border-l-[3px] px-3 py-1.5 text-left text-xs hover:bg-app-accent-soft ${isHead ? 'bg-app-accent-soft text-app-accent' : 'text-app-text'}`}>
            <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: color }} />
            <span className="truncate">{name}</span>
            {isHead && <span className="ml-auto text-[9px]">HEAD</span>}
          </button>
        )
      })}
      {!names.length && <div className="px-3 py-2 text-xs italic text-app-muted">no branches yet</div>}
    </div>
  )
}
