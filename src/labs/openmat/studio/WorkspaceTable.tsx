// MATLAB-style workspace: one row per variable with its size, class and value.
import type { WorkspaceRow } from './project'

export default function WorkspaceTable({ entries }: { entries: WorkspaceRow[] }) {
  if (entries.length === 0) {
    return <p className="p-3 text-xs text-slate-500 dark:text-slate-400">No variables yet. Run the script (F5) or type a command.</p>
  }
  return (
    <table className="w-full border-collapse text-left font-mono text-xs" aria-label="Workspace">
      <thead className="sticky top-0 bg-slate-100 text-[11px] font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
        <tr>
          <th className="px-2 py-1">Name</th>
          <th className="px-2 py-1">Size</th>
          <th className="px-2 py-1">Class</th>
          <th className="px-2 py-1">Value</th>
        </tr>
      </thead>
      <tbody>
        {entries.map(e => (
          <tr key={e.name} className="border-t border-slate-200 text-slate-800 dark:border-slate-800 dark:text-slate-200">
            <td className="px-2 py-1 font-semibold">{e.name}</td>
            <td className="px-2 py-1 whitespace-nowrap">{e.size.join('×')}</td>
            <td className="px-2 py-1">{e.className}</td>
            <td className="max-w-[16rem] truncate px-2 py-1" title={e.preview}>{e.preview}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
