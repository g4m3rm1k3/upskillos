// Sliders, dropdowns and animations the script declared with
// slider(name, min, max, step, default), animate(name, min, max, step, default, speed, loop)
// and openmat_dropdown(name, options, default). Changing one reruns the main script.
import { useEffect, useRef } from 'react'
import type { Control } from '@opencalc/openmat'

/** animate(...) adds `speed` and `loop` to a slider; the package's Control type leaves them out. */
type AnyControl = Control | (Omit<Control & { type: 'slider' }, 'type'> & { type: 'animate'; speed?: number; loop?: boolean })

interface Props {
  controls: AnyControl[]
  values: Record<string, number>
  playing: Record<string, boolean>
  onChange: (name: string, value: number) => void
  onPlay: (name: string, playing: boolean) => void
}

function decimals(step: number): number {
  const s = String(step)
  return s.includes('.') ? Math.min(6, s.length - s.indexOf('.') - 1) : 0
}

/** Steps an animate(...) control about 30 times a second while it plays. */
function useAnimation(control: AnyControl, value: number, playing: boolean, onChange: Props['onChange'], onPlay: Props['onPlay']) {
  const latest = useRef({ value, onChange, onPlay })
  latest.current = { value, onChange, onPlay }
  useEffect(() => {
    if (!playing || control.type !== 'animate') return
    const id = setInterval(() => {
      const { value, onChange, onPlay } = latest.current
      let next = value + control.step * (control.speed ?? 1)
      if (next > control.max) {
        if (control.loop === false) { onChange(control.name, control.max); onPlay(control.name, false); return }
        next = control.min
      }
      onChange(control.name, next)
    }, 33)
    return () => clearInterval(id)
  }, [control, playing])
}

function ControlRow({ control, value, playing, onChange, onPlay }: { control: AnyControl; value: number; playing: boolean } & Pick<Props, 'onChange' | 'onPlay'>) {
  useAnimation(control, value, playing, onChange, onPlay)
  if (control.type === 'dropdown') {
    return (
      <label className="flex items-center gap-2">
        <span className="w-24 truncate font-mono">{control.name}</span>
        <select
          value={value}
          onChange={e => onChange(control.name, Number(e.target.value))}
          className="flex-1 rounded border border-slate-300 bg-transparent px-1 py-0.5 dark:border-slate-700"
        >
          {control.options.map((o, k) => <option key={k} value={k}>{o}</option>)}
        </select>
      </label>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`ctl-${control.name}`} className="w-24 truncate font-mono">{control.name}</label>
      {control.type === 'animate' && (
        <button
          type="button"
          onClick={() => onPlay(control.name, !playing)}
          aria-label={`${playing ? 'Pause' : 'Play'} ${control.name}`}
          className="w-6 rounded border border-slate-300 text-[11px] dark:border-slate-700"
        >
          {playing ? '❚❚' : '▶'}
        </button>
      )}
      <input
        id={`ctl-${control.name}`}
        type="range"
        min={control.min}
        max={control.max}
        step={control.step}
        value={value}
        onChange={e => onChange(control.name, Number(e.target.value))}
        className="min-w-0 flex-1 accent-teal-700"
      />
      <span className="w-14 text-right font-mono tabular-nums">{value.toFixed(decimals(control.step))}</span>
    </div>
  )
}

export default function ControlsPanel({ controls, values, playing, onChange, onPlay }: Props) {
  if (!controls.length) return null
  return (
    <div className="space-y-1.5 border-b border-slate-200 p-2 text-xs dark:border-slate-800" aria-label="Controls">
      {controls.map(c => (
        <ControlRow
          key={c.name}
          control={c}
          value={values[c.name] ?? c.value}
          playing={!!playing[c.name]}
          onChange={onChange}
          onPlay={onPlay}
        />
      ))}
    </div>
  )
}
