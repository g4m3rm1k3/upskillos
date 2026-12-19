// One table of a build stage: pick columns from a pool (some don't belong), set
// PK / NOT NULL / UNIQUE / FK on each, and read the CREATE TABLE the page writes.
import { FLAGS, createTableSql, effectiveFlags, newColumn } from './tableDesign.js'

const FLAG_HELP = {
  pk: 'PK (primary key): the column that tells rows apart. Never empty, never repeated.',
  nn: 'NOT NULL: every row must have a value here.',
  unique: 'UNIQUE: no two rows may hold the same value.',
  fk: 'FK (foreign key): the value must be the key of an existing row in the table it points to.',
}

export default function GuidedTableBuilder({ design, pool, built, onChange, keys, fkTargets }) {
  const sql = createTableSql(design, built, keys)
  const inTable = name => built.some(c => c.name === name)
  const add = name => onChange([...built, newColumn(name)])
  const remove = name => onChange(built.filter(c => c.name !== name))
  const set = (name, patch) => onChange(built.map(c => (c.name === name ? { ...c, ...patch } : c)))
  const usesFk = fkTargets.length > 0

  return (
    <div className="db-gbuild">
      <div className="db-gcard">
        <h4>Columns you could add to <code>{design.name}</code></h4>
        <div className="db-gchips">
          {pool.map(name => (
            <button key={name} type="button" className={`db-gchip ${inTable(name) ? 'used' : ''}`} disabled={inTable(name)} onClick={() => add(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="db-gcard">
        <h4><code>{design.name}</code> (your draft)</h4>
        {built.length === 0 && <p className="db-muted">Click columns above to add them.</p>}
        {built.map(col => {
          const f = effectiveFlags(col)
          return (
            <div key={col.name} className="db-gcol-row">
              <code className="db-gcol-name">{col.name}</code>
              {FLAGS.map(flag => {
                const impliedByPk = col.pk && flag.key !== 'pk'
                return (
                  <button
                    key={flag.key}
                    type="button"
                    title={impliedByPk ? 'A primary key is already required and unique.' : FLAG_HELP[flag.key]}
                    className={`db-gflag ${f[flag.key] ? 'on' : ''} ${flag.key === 'pk' && f.pk ? 'pk' : ''}`}
                    aria-pressed={f[flag.key]}
                    disabled={impliedByPk}
                    onClick={() => set(col.name, { [flag.key]: !col[flag.key] })}
                  >
                    {flag.label}
                  </button>
                )
              })}
              {usesFk && (
                <label className={`db-gfk ${f.fk ? 'on' : ''}`}>
                  FK →{' '}
                  <select aria-label={`${col.name} references`} value={col.fk || ''} onChange={e => set(col.name, { fk: e.target.value || null })}>
                    <option value="">none</option>
                    {fkTargets.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </label>
              )}
              <button type="button" className="db-gremove" onClick={() => remove(col.name)}>remove</button>
            </div>
          )
        })}
        <ul className="db-gflag-help">
          {FLAGS.map(flag => <li key={flag.key}>{FLAG_HELP[flag.key]}</li>)}
          {usesFk && <li>{FLAG_HELP.fk}</li>}
        </ul>
      </div>

      <div className="db-gcard">
        <h4>The SQL your choices write</h4>
        <pre className="db-gsql">{sql}</pre>
      </div>
    </div>
  )
}
