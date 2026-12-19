// The history in the editor's right column. A click on a commit goes there.
import { chartColor } from '../../../../utils/themeTokens.js'
import { graphEdges, layoutGraph } from '../../graphLayout.js'

const LANE_COLORS = ['blue', 'orange', 'red', 'green', 'purple'].map(chartColor)
const ROW = 44
const LANE = 14

export default function CommitGraph({ git, commits, flashHash, onVisit }) {
  const { laneOf, labelsOn, maxLane } = layoutGraph(git, commits, Object.entries(git.branches))
  const x = hash => laneOf.get(hash) * LANE + LANE / 2
  const y = row => row * ROW + ROW / 2
  const color = hash => LANE_COLORS[laneOf.get(hash) % LANE_COLORS.length]
  const dotColor = (hash) => {
    if (hash === git.tip) return 'var(--app-accent)'
    return hash === flashHash ? 'var(--app-ok)' : color(hash)
  }
  return (
    <div className="flex pb-2">
      <svg width={(maxLane + 1) * LANE + 4} height={commits.length * ROW} className="ml-2 flex-shrink-0">
        {graphEdges(commits).map(({ key, from, to, fromRow, toRow, isMerge }) => (
          <line key={key} x1={x(from)} y1={y(fromRow) + 5} x2={x(to)} y2={y(toRow) - 5}
            stroke={color(isMerge ? to : from)} strokeWidth={1.5} strokeDasharray={isMerge ? '3,2' : undefined} />
        ))}
        {commits.map(({ hash }, row) => (
          <circle key={hash} cx={x(hash)} cy={y(row)} r={hash === git.tip ? 6 : 5} fill={dotColor(hash)} stroke="var(--app-panel)" />
        ))}
      </svg>
      <div className="min-w-0 flex-1">
        {commits.map(({ hash, message }) => (
          <button key={hash} onClick={() => onVisit(hash)} style={{ height: ROW }}
            className="flex w-full flex-col justify-center rounded pr-3 text-left hover:bg-app-accent-soft">
            <span className="flex flex-wrap items-center gap-1">
              {(labelsOn.get(hash) ?? []).map(name => (
                <Label key={name} color={name === git.head ? 'border-app-accent text-app-accent' : 'border-app-line text-app-muted'}>{name}</Label>
              ))}
              {hash === git.tip && git.isDetached && <Label color="border-app-warn text-app-warn">HEAD</Label>}
              <span className="font-mono text-[9px] text-app-muted">{hash.slice(0, 7)}</span>
            </span>
            <span className={`max-w-full truncate text-[11px] leading-tight ${hash === git.tip ? 'text-app-text' : 'text-app-muted'}`} title={message}>{message}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

const Label = ({ color, children }) => <span className={`rounded border bg-app-sunk px-1 text-[8px] font-bold ${color}`}>{children}</span>
