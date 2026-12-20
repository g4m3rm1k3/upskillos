// The Normalization tab: pick a table, see its dependency diagram and the 1NF → 2NF → 3NF
// sequence, each step's tables drawn as dependency diagrams, with what moved and why.
// Every diagram downloads as a PNG; a table's whole sequence downloads as one zip.
import { useRef, useState } from 'react'
import { Download, FolderDown, Scissors } from 'lucide-react'
import DepDiagram from './DepDiagram.jsx'
import { analyzeTable, applySplit, dependencyGroups, formClass, normalizationSteps } from './model.js'
import FdEditor from './FdEditor.jsx'
import { KeepFormToggle } from './PropertiesPanel.jsx'
import { downloadBlob, downloadPngZip, safeFileName, svgToPngBlob } from './exportPng.js'


// The file name of each diagram in the sequence, in order.
export function stepSheets(t, allNames) {
  const steps = normalizationSteps(t, allNames)
  // A table already in 3NF is one diagram, labeled 3NF; the 1NF → 2NF → 3NF series is only
  // for a table that is split.
  const done = analyzeTable(t).form === '3NF'
  const sheets = [done
    ? { step: 1, name: `3NF_${t.name}`, table: t, title: `3NF · ${t.name}` }
    : { step: 1, name: `1_1NF_${t.name}`, table: t, title: `1NF · ${t.name}` }]
  if (!done) {
    steps.twoNF.forEach(x => sheets.push({ step: 2, name: `2_2NF_${x.name}`, table: x, title: `2NF · ${x.name}` }))
    steps.threeNF.forEach(x => sheets.push({ step: 3, name: `3_3NF_${x.name}`, table: x, title: `3NF · ${x.name}` }))
  }
  return sheets
}

function Sheet({ sheet, register }) {
  const ref = useRef(null)
  register(sheet.name, ref)
  const a = analyzeTable(sheet.table)
  return (
    <figure className="nv-sheet">
      <figcaption>
        <code>{sheet.table.name}</code>
        <span className={`ss-pill ss-pill-${formClass(a)}`}>{a.label}</span>
        <button type="button" className="ss-btn-sm" onClick={async () => downloadBlob(await svgToPngBlob(ref.current), `${safeFileName(sheet.name)}.png`)}>
          <Download size={13} /> PNG
        </button>
      </figcaption>
      <div className="nv-scroll"><DepDiagram table={sheet.table} svgRef={ref} title={sheet.title} /></div>
    </figure>
  )
}

function moved(from, tables) {
  return tables.filter(x => x.name !== from.name).map(x => `${x.name}(${x.columns.map(c => c.name).join(', ')})`)
}

export default function NormalizeView({ design, commit, selectedTableId, onSelect }) {
  const [localSel, setLocalSel] = useState(null)
  const refs = useRef(new Map())
  const register = (name, ref) => refs.current.set(name, ref)
  const firstToFix = design.tables.find(t => { const x = analyzeTable(t); return x.form !== '3NF' || x.assumed })
  const table = design.tables.find(t => t.id === (localSel ?? selectedTableId)) ?? firstToFix ?? design.tables[0]

  if (!table) return <div className="nv-empty">No tables yet. Add one on the Diagram tab, or load the Example.</div>

  const a = analyzeTable(table)
  const names = design.tables.map(t => t.name)
  const sheets = stepSheets(table, names.filter(n => n !== table.name))
  const steps = normalizationSteps(table, names.filter(n => n !== table.name))
  const groups = dependencyGroups(table)
  const partial = groups.filter(g => g.kind === 'partial')
  const transitive = groups.filter(g => g.kind === 'transitive')
  const byStep = n => sheets.filter(s => s.step === n)

  async function downloadAll() {
    const entries = []
    for (const s of sheets) {
      const el = refs.current.get(s.name)?.current
      if (el) entries.push({ name: `${safeFileName(s.name)}.png`, blob: await svgToPngBlob(el) })
    }
    await downloadPngZip(entries, `${safeFileName(table.name)}_normalization.zip`)
  }

  return (
    <div className="nv">
      <nav className="nv-list" aria-label="Tables">
        {design.tables.map(t => {
          const ta = analyzeTable(t)
          return (
            <button key={t.id} type="button" className={t.id === table.id ? 'is-on' : ''} onClick={() => { setLocalSel(t.id); onSelect?.(t.id, null) }}>
              <span>{t.name}</span><span className={`ss-pill ss-pill-${formClass(ta)}`}>{ta.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="nv-main">
        <header className="nv-head">
          <h2>{table.name}</h2>
          <span className={`ss-pill ss-pill-${formClass(a)}`}>{a.label}</span>
          <button type="button" className="ss-btn-sm" onClick={downloadAll}><FolderDown size={13} /> All steps as PNGs (zip)</button>
          {a.issues.length > 0 && (
            <button type="button" className="ss-btn-sm ss-primary" onClick={() => commit(applySplit(design, table.id))}><Scissors size={13} /> Apply the 3NF split to the design</button>
          )}
        </header>
        <p className="ss-hint">
          The arrows come from each column’s <b>Decided by (FD)</b> on the Diagram tab. Arrows above the boxes come from the whole key;
          arrows below come from part of the key (partial) or from a column that isn’t a key (transitive).
        </p>

        {a.form === 'none' ? (
          <div className="ss-nf ss-nf-bad">{a.message}</div>
        ) : (
          <>
            <FdEditor design={design} table={table} commit={commit} />
            {a.assumed && <div className="ss-nf ss-nf-unknown"><strong>3NF?</strong> {a.message}</div>}
            {(a.form === '1NF' || a.form === '2NF') && (
              <div className={`ss-nf ss-nf-${formClass(a)}`}>
                <KeepFormToggle design={design} table={table} a={a} commit={commit} />
                {a.intended
                  ? <p>{a.message}</p>
                  : <p>Normalizing is the default, not a law. A table that is read far more than it is changed is sometimes left in 2NF so reads skip a join. Tick this only for that reason; the steps below still show the 3NF version.</p>}
              </div>
            )}
            <section className="nv-step">
              <h3><span className="nv-num">1</span> {a.form === '3NF' ? '3NF: the table as it is' : '1NF: the table as it is'}</h3>
              <p>Every cell holds one value and the key <code>{a.key.join(', ')}</code> identifies each row. {a.form === '3NF'
                ? 'Every other column depends on the key, the whole key and nothing but the key, so it is already in 3NF: no split needed.'
                : `It still has ${partial.length ? `${partial.length} partial` : ''}${partial.length && transitive.length ? ' and ' : ''}${transitive.length ? `${transitive.length} transitive` : ''} dependenc${partial.length + transitive.length === 1 ? 'y' : 'ies'}.`}
              </p>
              {byStep(1).map(s => <Sheet key={s.name} sheet={s} register={register} />)}
            </section>

            {a.form !== '3NF' && (
              <>
                <section className="nv-step">
                  <h3><span className="nv-num">2</span> 2NF: remove partial dependencies</h3>
                  {partial.length ? (
                    <p>Each part of the key that decides columns on its own gets a table keyed by it; the columns move with it (and so do columns that depend on them).
                      {' '}{table.name} keeps a foreign key to each. New: {moved(table, steps.twoNF).map(m => <code key={m} className="nv-chip">{m}</code>)}</p>
                  ) : <p>No partial dependencies: the key is one column, or every column needs all of it. Already in 2NF.</p>}
                  {byStep(2).map(s => <Sheet key={s.name} sheet={s} register={register} />)}
                </section>
                <section className="nv-step">
                  <h3><span className="nv-num">3</span> 3NF: remove transitive dependencies</h3>
                  <p>Each non-key column that decides others gets a table keyed by it; the table it came from keeps it as a foreign key.
                    {' '}Result: {steps.threeNF.map(x => <code key={x.id} className="nv-chip">{x.name}({x.columns.map(c => `${c.name}${c.pk ? ' PK' : ''}${c.fk ? ' FK' : ''}`).join(', ')})</code>)}</p>
                  {byStep(3).map(s => <Sheet key={s.name} sheet={s} register={register} />)}
                </section>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
