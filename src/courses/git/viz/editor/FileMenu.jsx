// The menu that a right click on a file opens. It is drawn outside the panel, so that the panel's edge can't cut it off.
import { useEffect } from 'react'
import { createPortal } from 'react-dom'

export default function FileMenu({ x, y, isDeleted, onRename, onDelete, onRestore, onClose }) {
  useEffect(() => {
    window.addEventListener('mousedown', onClose)
    return () => window.removeEventListener('mousedown', onClose)
  }, [onClose])

  const items = isDeleted
    ? [{ icon: '↵', name: 'Restore file', color: 'text-app-accent', run: onRestore }]
    : [
        { icon: '✏', name: 'Rename', color: 'text-app-text', run: onRename },
        { icon: '🗑', name: 'Delete', color: 'text-app-error', run: onDelete },
      ]
  return createPortal(
    <div role="menu" style={{ top: y, left: x }} onMouseDown={event => event.stopPropagation()}
      className="fixed z-[9999] min-w-[150px] overflow-hidden rounded border border-app-line bg-app-sunk py-1 shadow-xl">
      {items.map(({ icon, name, color, run }) => (
        <button key={name} role="menuitem" onClick={() => { run(); onClose() }}
          className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-app-accent-soft ${color}`}>
          <span>{icon}</span> {name}
        </button>
      ))}
    </div>,
    document.body,
  )
}
