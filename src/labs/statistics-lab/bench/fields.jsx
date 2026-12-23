// The Data Bench's tool forms: one control per field type, the options a tool starts with for a
// table, and the form's text turned into typed numbers. Shared with the Statistics Workbench.
import { DISTRIBUTIONS } from './distributions.js'
import { categoryColumns, groupColumns, levels, numericColumns } from './table.js'

const ALTS = [['two-sided', 'two-sided (≠)'], ['less', 'less than (<)'], ['greater', 'greater than (>)']]
const NUMBER_TYPES = new Set(['number', 'int', 'conf', 'alpha'])

/** The tool's options for this table: saved ones where they still fit, defaults elsewhere. */
export function optionsFor(t, table, saved = {}) {
  const base = t.defaults(table), out = { ...base, ...saved }
  for (const f of t.fields) {
    const v = out[f.key]
    if (['num', 'cat', 'any'].includes(f.type) && v && !table.columns.includes(v)) out[f.key] = base[f.key]
    if (f.type === 'nums') out[f.key] = (Array.isArray(v) ? v : []).filter(c => table.columns.includes(c))
    if (f.type === 'level' && out[f.of] && !levels(table, out[f.of]).includes(v)) out[f.key] = base[f.key] && levels(table, out[f.of]).includes(base[f.key]) ? base[f.key] : levels(table, out[f.of])[0] ?? ''
  }
  if (t.id === 'distribution' && !DISTRIBUTIONS[out.dist]) return base
  return out
}

/** Typed numbers from the form's text: '' in an optional field becomes NaN, meaning "not given". */
export function coerce(t, o) {
  const out = { ...o }
  for (const f of t.fields) if (NUMBER_TYPES.has(f.type)) out[f.key] = out[f.key] === '' || out[f.key] === null || out[f.key] === undefined ? NaN : Number(out[f.key])
  if (t.id === 'distribution') {
    out.params = Object.fromEntries(Object.entries(o.params ?? {}).map(([k, v]) => [k, Number(v)]))
    for (const k of ['a', 'b', 'area']) out[k] = Number(o[k])
  }
  return out
}

export function Field({ f, o, table, set, idPrefix = 'sb-f' }) {
  const v = o[f.key]
  const id = `${idPrefix}-${f.key}`
  const columnsFor = { num: numericColumns(table), cat: categoryColumns(table), any: table.columns }[f.type]
  let control
  if (columnsFor) {
    const preferred = f.type === 'cat' ? [...groupColumns(table), ...columnsFor.filter(c => !groupColumns(table).includes(c))] : columnsFor
    control = <select id={id} value={v ?? ''} onChange={e => set({ [f.key]: e.target.value })}>
      {(f.optional || !v) && <option value="">{f.optional ? '(none)' : 'choose a column'}</option>}
      {preferred.map(c => <option key={c} value={c}>{c}</option>)}
    </select>
  } else if (f.type === 'nums') {
    const cols = numericColumns(table)
    return <fieldset className="sb-field sb-span"><legend>{f.label}</legend><div className="sb-chips">{cols.map(c => <label key={c} className="sb-chip"><input type="checkbox" checked={(v ?? []).includes(c)} onChange={e => set({ [f.key]: e.target.checked ? [...(v ?? []), c] : (v ?? []).filter(x => x !== c) })} />{c}</label>)}{!cols.length && <span className="st-muted">The table has no numeric columns.</span>}</div></fieldset>
  } else if (f.type === 'level') {
    control = <select id={id} value={v ?? ''} onChange={e => set({ [f.key]: e.target.value })}>{(o[f.of] ? levels(table, o[f.of]) : []).map(l => <option key={l} value={l}>{l}</option>)}</select>
  } else if (f.type === 'alt') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: e.target.value })}>{ALTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
  } else if (f.type === 'conf') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: Number(e.target.value) })}>{[0.8, 0.9, 0.95, 0.98, 0.99].map(c => <option key={c} value={c}>{Math.round(c * 100)}%</option>)}</select>
  } else if (f.type === 'alpha') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: Number(e.target.value) })}>{[0.01, 0.05, 0.1].map(c => <option key={c} value={c}>{c}</option>)}</select>
  } else if (f.type === 'select') {
    control = <select id={id} value={v} onChange={e => set({ [f.key]: e.target.value })}>{f.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
  } else if (f.type === 'check') {
    return <label className="sb-field sb-check"><input type="checkbox" checked={Boolean(v)} onChange={e => set({ [f.key]: e.target.checked })} />{f.label}</label>
  } else if (f.type === 'grid') {
    return <div className="sb-field sb-span"><label htmlFor={id}>{f.label}</label><textarea id={id} rows={4} value={v ?? ''} placeholder={f.placeholder} onChange={e => set({ [f.key]: e.target.value })} /></div>
  } else {
    control = <input id={id} type={f.type === 'text' ? 'text' : 'number'} inputMode={f.type === 'text' ? undefined : 'decimal'} step={f.type === 'int' ? 1 : 'any'} min={f.min} max={f.max} value={v ?? ''} placeholder={f.placeholder ?? (f.optional ? 'optional' : '')} onChange={e => set({ [f.key]: e.target.value })} />
  }
  return <div className={`sb-field ${f.type === 'text' ? 'sb-span' : ''}`}><label htmlFor={id}>{f.label}</label>{control}</div>
}

/** The probability-distribution tool's own form. */
export function DistFields({ o, set, idPrefix = 'sb' }) {
  const def = DISTRIBUTIONS[o.dist]
  const pick = dist => set({ dist, params: Object.fromEntries(DISTRIBUTIONS[dist].params.map(p => [p.key, p.value])), ...(DISTRIBUTIONS[dist].discrete ? { a: 4, b: 8 } : dist === 'normal' ? { a: 1.96, b: -1.96 } : { a: 2, b: 1 }) })
  return <>
    <div className="sb-field"><label htmlFor={`${idPrefix}-dist`}>Distribution</label><select id={`${idPrefix}-dist`} value={o.dist} onChange={e => pick(e.target.value)}>{Object.entries(DISTRIBUTIONS).map(([k, d]) => <option key={k} value={k}>{d.label}</option>)}</select></div>
    {def.params.map(p => <div key={p.key} className="sb-field"><label htmlFor={`${idPrefix}-p-${p.key}`}>{p.label}</label><input id={`${idPrefix}-p-${p.key}`} type="number" step={p.step ?? 'any'} min={p.min} max={p.max} value={o.params[p.key] ?? ''} onChange={e => set({ params: { ...o.params, [p.key]: e.target.value } })} /></div>)}
    <div className="sb-field"><label htmlFor={`${idPrefix}-mode`}>I want</label><select id={`${idPrefix}-mode`} value={o.mode} onChange={e => set({ mode: e.target.value })}><option value="prob">a probability (area)</option><option value="value">a value (cutoff) for an area</option></select></div>
    {o.mode === 'prob' ? <>
      <div className="sb-field"><label htmlFor={`${idPrefix}-region`}>Region</label><select id={`${idPrefix}-region`} value={o.region} onChange={e => set({ region: e.target.value })}>
        <option value="below">{def.discrete ? 'at most a: P(X ≤ a)' : 'below a: P(X ≤ a)'}</option><option value="above">{def.discrete ? 'at least a: P(X ≥ a)' : 'above a: P(X ≥ a)'}</option>
        <option value="between">between a and b</option><option value="outside">outside a and b (both tails)</option></select></div>
      <div className="sb-field"><label htmlFor={`${idPrefix}-a`}>a</label><input id={`${idPrefix}-a`} type="number" step="any" value={o.a} onChange={e => set({ a: e.target.value })} /></div>
      {(o.region === 'between' || o.region === 'outside') && <div className="sb-field"><label htmlFor={`${idPrefix}-b`}>b</label><input id={`${idPrefix}-b`} type="number" step="any" value={o.b} onChange={e => set({ b: e.target.value })} /></div>}
    </> : <>
      <div className="sb-field"><label htmlFor={`${idPrefix}-side`}>Area</label><select id={`${idPrefix}-side`} value={o.side} onChange={e => set({ side: e.target.value })}><option value="below">below the value</option><option value="above">above the value</option><option value="middle">in the middle (two cutoffs)</option></select></div>
      <div className="sb-field"><label htmlFor={`${idPrefix}-area`}>Area (probability)</label><input id={`${idPrefix}-area`} type="number" step="any" min="0" max="1" value={o.area} onChange={e => set({ area: e.target.value })} /></div>
    </>}
  </>
}

/** A tool's form: the table-or-summary switch where the tool has one, then its fields. */
export function ToolForm({ t, o, table, set, idPrefix = 'sb' }) {
  const fields = t.fields.filter(f => (!f.source || f.source === (o.source ?? 'data')) && (!f.when || f.when(o)))
  return <>
    {t.sources && <div className="sb-source" role="radiogroup" aria-label="Input">
      {[['data', 'From the table'], ['summary', 'From summary numbers']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={(o.source ?? 'data') === k} onClick={() => set({ source: k })}>{l}</button>)}
    </div>}
    <div className="sb-form">{t.id === 'distribution' ? <DistFields o={o} set={set} idPrefix={idPrefix} /> : fields.map(f => <Field key={f.key} f={f} o={o} table={table} set={set} idPrefix={`${idPrefix}-f`} />)}</div>
  </>
}
