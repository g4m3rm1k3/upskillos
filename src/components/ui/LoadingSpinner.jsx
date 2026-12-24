// A spinner says what it is waiting for: `label` is read by screen readers and, with showLabel,
// shown beside the ring.
export default function LoadingSpinner({ size = 'md', label = 'Loading', showLabel = false }) {
  const s = size === 'lg' ? 'w-10 h-10 border-4' : 'w-5 h-5 border-2'
  return (
    <div role="status" className="inline-flex items-center gap-3">
      <div aria-hidden="true" className={`${s} border-brand-200 dark:border-brand-800 border-t-brand-500 rounded-full animate-spin`} />
      {showLabel ? <span className="text-sm text-app-muted">{label}</span> : <span className="sr-only">{label}</span>}
    </div>
  )
}
