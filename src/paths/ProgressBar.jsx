export default function ProgressBar({ done, total }) {
  return (
    <span className="block space-y-1">
      <span className="block h-1.5 overflow-hidden rounded-full bg-app-sunk">
        <span className="block h-full rounded-full bg-app-accent" style={{ width: `${(done / total) * 100}%` }} />
      </span>
      <span className="block text-xs text-app-muted">{done === total ? `✓ All ${total} steps done` : `${done} of ${total} steps done`}</span>
    </span>
  )
}
