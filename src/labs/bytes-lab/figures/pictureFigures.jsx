// The figures of the Pictures part: dots as bits, a line of dots cut into rows, a colour mixer, rules
// that draw, edits, and a PNG file with every byte explained.
import { useEffect, useMemo, useState } from 'react'
import { toBits, toHex } from '../bits.js'
import { drawRule, EDITS, greyOf, hexOf, layOut, MOON, pngFields, RULES, SHAPES } from '../pictures.js'
import { Chips, NumberBox } from './bitFigures.jsx'
import Pixels from './Pixels.jsx'

export function DotGrid({ start = 'a face' }) {
  const [rows, setRows] = useState(SHAPES[start])
  const flip = (y, x) => setRows(rows.map((row, i) => i === y ? row ^ (128 >> x) : row))
  return <>
    <div className="bb-row"><Chips label="Start from" options={Object.keys(SHAPES)} value={Object.keys(SHAPES).find(name => SHAPES[name].join() === rows.join())} onChange={name => setRows(SHAPES[name])} /></div>
    <div className="bb-dots" role="group" aria-label="Eight rows of eight dots">{rows.map((row, y) => <div key={y}>
      {[...toBits(row, 8)].map((bit, x) => <button key={x} type="button" aria-pressed={bit === '1'} aria-label={`Row ${y}, column ${x}`} className={bit === '1' ? 'on' : ''} onClick={() => flip(y, x)} />)}
      <code>{toBits(row, 8)}</code><strong>{row}</strong></div>)}</div>
    <p className="bb-say" role="status">The whole picture is eight bytes: <strong>{rows.join(', ')}</strong></p>
  </>
}

const LINE = SHAPES['a letter A'].flatMap(row => [...toBits(row, 8)].map(Number))
export function Unroll({ width: first = 7 }) {
  const [width, setWidth] = useState(first)
  const [at, setAt] = useState(19)
  const rows = layOut(LINE, width), row = Math.floor(at / width), column = at % width
  return <>
    <div className="bb-line" aria-hidden="true">{LINE.map((bit, i) => <i key={i} className={`${bit ? 'on' : ''} ${i === at ? 'at' : ''} ${i % width === 0 ? 'first' : ''}`} />)}</div>
    <div className="bb-row"><label className="bb-field"><span>Dots in a row</span><input type="range" min="4" max="16" value={width} onChange={e => setWidth(Number(e.target.value))} /></label><strong>{width}</strong>
      <NumberBox label="Follow dot number" value={at} high={63} onChange={setAt} /></div>
    <div className="bb-rows">{rows.map((cells, y) => <div key={y}>{cells.map((bit, x) => <i key={x} className={`${bit ? 'on' : ''} ${y === row && x === column ? 'at' : ''}`} />)}</div>)}</div>
    <p className="bb-say" role="status">Dot {at}: <strong className="bb-left">{row}</strong> full {row === 1 ? 'row' : 'rows'} of {width} before it, and <strong className="bb-right">{column}</strong> left over. So it is in row {row}, column {column}. {row} × {width} + {column} = {at}.{width === 8 ? ' And with 8 in a row the picture comes out right.' : ''}</p>
  </>
}

const LIGHTS = ['red', 'green', 'blue']
export function Mixer({ colour: first = [255, 136, 0] }) {
  const [rgb, setRgb] = useState(first)
  const set = (i, value) => setRgb(rgb.map((v, k) => k === i ? value : v))
  const grey = greyOf(rgb)
  const tries = { orange: [255, 136, 0], yellow: [255, 255, 0], white: [255, 255, 255], black: [0, 0, 0], grey: [128, 128, 128], 'sky blue': [135, 206, 235] }
  return <>
    <div className="bb-row"><Chips label="Try" options={Object.keys(tries)} value={Object.keys(tries).find(k => tries[k].join() === rgb.join())} onChange={k => setRgb(tries[k])} /></div>
    <div className="bb-mixer">
      <div className="bb-lights">{LIGHTS.map((name, i) => <label key={name}><span>{name}</span><input type="range" min="0" max="255" value={rgb[i]} onChange={e => set(i, Number(e.target.value))} /><strong>{rgb[i]}</strong><code>{toBits(rgb[i], 8)}</code><b>{toHex(rgb[i])}</b></label>)}</div>
      <div className="bb-swatches">
        <figure><span className="bb-lamps" aria-hidden="true">{rgb.map((v, i) => <i key={i} style={{ background: `rgb(${rgb.map((_, k) => k === i ? v : 0).join()})` }} />)}</span><figcaption>the three lights</figcaption></figure>
        <figure><span style={{ background: `rgb(${rgb.join()})` }} /><figcaption>from a distance</figcaption></figure>
        <figure><span style={{ background: `rgb(${grey},${grey},${grey})` }} /><figcaption>as grey: {grey}</figcaption></figure>
      </div>
    </div>
    <p className="bb-say" role="status">The dot is three bytes: {rgb.join(', ')}. Written in hex: <strong>{hexOf(rgb)}</strong></p>
  </>
}

export function Rule({ rule: first = 'left to right' }) {
  const [rule, setRule] = useState(first)
  const [[x, y], setAt] = useState([13, 6])
  const rows = useMemo(() => drawRule(rule), [rule]), n = rows.length
  return <>
    <div className="bb-row"><Chips label="Rule" options={Object.keys(RULES)} value={rule} onChange={setRule} /></div>
    <div className="bb-side"><Pixels rows={rows} picked={[x, y]} onPick={(a, b) => setAt([a, b])} label={`A picture of ${n} by ${n} dots drawn by the rule: ${rule}`} />
      <div><div className="bb-row"><NumberBox label="Column x" value={x} high={n - 1} onChange={v => setAt([v, y])} /><NumberBox label="Row y" value={y} high={n - 1} onChange={v => setAt([x, v])} /></div>
        <p role="status">{RULES[rule].how(x, y, n)}</p><p>This dot is <strong>{rows[y][x]}</strong>.</p></div></div>
  </>
}

export function Edit({ edit: first = 'brighter by 60' }) {
  const [name, setName] = useState(first)
  const [[x, y], setAt] = useState([7, 7])
  const edit = EDITS[name], n = MOON.length
  const after = useMemo(() => edit.run(MOON), [edit])
  const source = edit.from ? edit.from(x, y, n) : [x, y], before = MOON[source[1]][source[0]]
  return <>
    <div className="bb-row"><Chips label="Edit" options={Object.keys(EDITS)} value={name} onChange={setName} /></div>
    <div className="bb-pair"><figure><Pixels rows={MOON} size={228} picked={source} label="The picture before" /><figcaption>before</figcaption></figure>
      <figure><Pixels rows={after} size={228} picked={[x, y]} onPick={(a, b) => setAt([a, b])} label={`The picture ${name}`} /><figcaption>after: click a dot</figcaption></figure></div>
    <div className="bb-row"><NumberBox label="Column" value={x} high={n - 1} onChange={v => setAt([v, y])} /><NumberBox label="Row" value={y} high={n - 1} onChange={v => setAt([x, v])} /></div>
    <p className="bb-say" role="status">{edit.how ? `This dot was ${before}. ${edit.how(before)}` : `No number is changed. The ${before} at row ${y}, column ${x} came from row ${source[1]}, column ${source[0]}.`}</p>
  </>
}

const COLOURS = [[220, 60, 50], [250, 200, 60], [60, 160, 90], [60, 120, 220], [150, 90, 200], [240, 240, 240]]
export function PngFile() {
  const [width, setWidth] = useState(3)
  const [height, setHeight] = useState(2)
  const [at, setAt] = useState(4)
  const fields = useMemo(() => pngFields(Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => COLOURS[(y * width + x) % COLOURS.length]))), [width, height])
  const [url, setUrl] = useState('')
  useEffect(() => {
    const made = URL.createObjectURL(new Blob([Uint8Array.from(fields.flatMap(f => f.bytes))], { type: 'image/png' }))
    setUrl(made)
    return () => URL.revokeObjectURL(made)
  }, [fields])
  const parts = [...new Set(fields.map(f => f.part))], picked = fields[at]
  return <>
    <div className="bb-row"><NumberBox label="Dots in a row" value={width} low={1} high={6} onChange={setWidth} /><NumberBox label="Rows" value={height} low={1} high={4} onChange={setHeight} />
      {url && <img className="bb-tiny" src={url} alt={`The file opened by your browser: ${width} by ${height} dots`} style={{ width: width * 22, height: height * 22 }} />}<span className="bb-quiet">{fields.reduce((sum, f) => sum + f.bytes.length, 0)} bytes, opened by your browser</span></div>
    <div className="bb-file">{parts.map(part => <section key={part}><h4>{part}</h4><div>{fields.map((f, i) => f.part === part && <button key={i} type="button" aria-pressed={i === at} onClick={() => setAt(i)}><small>{f.name}</small><code>{f.bytes.slice(0, 28).join(' ')}{f.bytes.length > 28 ? ' …' : ''}</code></button>)}</div></section>)}</div>
    <p className="bb-say" role="status"><strong>{picked.part}, {picked.name}.</strong> {picked.says}</p>
  </>
}
