// The small pieces every form in the builder is made of.

const LOOKS = {
  main: 'bg-app-accent text-app-on-accent border-transparent font-semibold hover:opacity-90',
  plain: 'bg-app-panel text-app-text border-app-line-strong hover:border-app-accent',
}

export function Button({ look = 'plain', className = '', ...props }) {
  return (
    <button
      type="button"
      className={`rounded-lg border px-3 py-1.5 text-sm transition disabled:cursor-not-allowed disabled:opacity-40 ${LOOKS[look]} ${className}`}
      {...props}
    />
  )
}

export function IconButton({ label, children, danger = false, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`rounded px-1.5 py-0.5 text-sm text-app-muted transition disabled:opacity-25 ${danger ? 'hover:text-app-error' : 'hover:text-app-text'}`}
      {...props}
    >
      {children}
    </button>
  )
}

/** Up, down and remove, for an entry of a list. */
export function ItemButtons({ name, index, count, onMove, onRemove }) {
  return (
    <span className="flex shrink-0 items-center">
      <IconButton label={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)}>↑</IconButton>
      <IconButton label={`Move ${name} down`} disabled={index === count - 1} onClick={() => onMove(1)}>↓</IconButton>
      <IconButton label={`Remove ${name}`} danger onClick={onRemove}>✕</IconButton>
    </span>
  )
}

export const INPUT = 'w-full rounded-lg border border-app-line-strong bg-app-bg px-3 py-2 text-sm text-app-text outline-none focus:border-app-accent'

export function Labelled({ label, children }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-app-muted">{label}</span>
      {children}
    </label>
  )
}

/** A text box as tall as its text. */
export function TextArea({ value, onChange, className = '', ...props }) {
  const rows = Math.min(24, Math.max(2, Math.ceil(value.length / 75) + value.split('\n').length - 1))
  return <textarea value={value} onChange={event => onChange(event.target.value)} rows={rows} className={`${INPUT} resize-y ${className}`} {...props} />
}
