// The middle of the graph view: every commit as a dot in the lane of its branch, with its message beside it.
import { tint } from '../../../../utils/themeTokens.js'
import { graphEdges } from '../../graphLayout.js'

const ROW = 60
const LANE = 20
const PADDING = 16
const DOT = 6

export default function HistoryGraph({ git, commits, layout, colorOf, selected, onSelect }) {
  const { laneOf, labelsOn, maxLane } = layout
  const width = (maxLane + 1) * LANE + PADDING * 2
  const height = commits.length * ROW
  const laneX = lane => PADDING + lane * LANE + LANE / 2
  const x = hash => laneX(laneOf.get(hash))
  const y = row => row * ROW + ROW / 2
  const color = hash => colorOf(laneOf.get(hash))

  const curve = ({ from, to, fromRow, toRow }) => {
    const middle = (y(fromRow) + y(toRow)) / 2
    return `M ${x(from)} ${y(fromRow) + DOT + 1} C ${x(from)} ${middle}, ${x(to)} ${middle}, ${x(to)} ${y(toRow) - DOT - 1}`
  }

  return (
    <div className="grid" style={{ gridTemplateColumns: `${width}px 1fr`, minWidth: width + 280 }}>
      <svg width={width} height={height} className="block">
        {Array.from({ length: maxLane + 1 }, (_, lane) => (
          <line key={lane} x1={laneX(lane)} x2={laneX(lane)} y1={0} y2={height} stroke={colorOf(lane)} opacity={0.08} />
        ))}
        {graphEdges(commits).map(edge => (
          <path key={edge.key} d={curve(edge)} fill="none" strokeWidth={2} stroke={color(edge.isMerge ? edge.to : edge.from)}
            strokeDasharray={edge.isMerge ? '4,3' : undefined} opacity={edge.isMerge ? 0.5 : 0.7} />
        ))}
        {commits.map(({ hash }, row) => {
          const isHere = hash === git.tip
          const isSelected = hash === selected
          const ring = isHere ? 'var(--app-accent)' : 'var(--app-muted)'
          return (
            <g key={hash} className="cursor-pointer" onClick={() => onSelect(hash)}>
              {(isHere || isSelected) && <circle cx={x(hash)} cy={y(row)} r={DOT + 3} fill="none" stroke={ring} strokeWidth={1.5} opacity={0.6} />}
              <circle cx={x(hash)} cy={y(row)} r={DOT} fill={isHere ? 'var(--app-accent)' : color(hash)}
                stroke={isSelected ? 'var(--app-text)' : 'var(--app-panel)'} strokeWidth={isSelected ? 2 : 1.5} />
            </g>
          )
        })}
      </svg>
      <div className="min-w-0">
        {commits.map(commit => (
          <CommitRow key={commit.hash} commit={commit} labels={labelsOn.get(commit.hash) ?? []} color={color(commit.hash)}
            isHere={commit.hash === git.tip} isSelected={commit.hash === selected} onSelect={() => onSelect(commit.hash)} />
        ))}
      </div>
    </div>
  )
}

function CommitRow({ commit, labels, color, isHere, isSelected, onSelect }) {
  const { hash, message, timestamp } = commit
  return (
    <button onClick={onSelect} style={{ height: ROW }}
      className={`flex w-full flex-col justify-center gap-0.5 border-b border-app-line px-2 text-left ${isSelected ? 'bg-app-accent-soft' : 'hover:bg-app-sunk'}`}>
      <span className="flex flex-wrap gap-1">
        {labels.map(name => <Label key={name} color={color}>{name}</Label>)}
        {isHere && <Label color="var(--app-accent)">HEAD</Label>}
      </span>
      <span className={`max-w-full truncate text-xs text-app-text ${isHere ? 'font-semibold' : ''}`}>{message}</span>
      <span className="text-[10px] text-app-muted"><span className="mr-2 font-mono">{hash.slice(0, 7)}</span>{new Date(timestamp).toLocaleString()}</span>
    </button>
  )
}

const Label = ({ color, children }) => (
  <span className="rounded-full border px-1.5 text-[9px] font-semibold text-app-text" style={{ background: tint(color, 14), borderColor: color }}>{children}</span>
)
