// What the learner's function made: a picture drawn dot by dot, a sound to play, or a file to look at and download.
import { useEffect, useMemo, useState } from 'react'
import Pixels from './figures/Pixels.jsx'
import { Wave } from './figures/soundFigures.jsx'
import { toHex } from './bits.js'
import { wavFile } from './sound.js'
import { readView } from './views.js'

const KINDS = {
  png: { type: 'image/png', name: 'my-picture.png', thing: 'picture' },
  wav: { type: 'audio/wav', name: 'my-sound.wav', thing: 'sound' },
  zip: { type: 'application/zip', name: 'my-file.zip' },
}

function useUrl(bytes, type) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const made = URL.createObjectURL(new Blob([bytes], { type }))
    setUrl(made)
    return () => URL.revokeObjectURL(made)
  }, [bytes, type])
  return url
}

function FileResult({ bytes, makes }) {
  const kind = KINDS[makes]
  const url = useUrl(bytes, kind?.type ?? 'application/octet-stream')
  const [bad, setBad] = useState(false)
  useEffect(() => setBad(false), [bytes])
  return <div className="bb-made">
    {url && kind && (bad ? <p className="bb-no">The browser can't read this as a {kind.thing} yet. Check the order of the parts and the length of each one.</p>
      : makes === 'png' ? <img src={url} alt="The picture in your file, opened by the browser" onError={() => setBad(true)} />
        : makes === 'wav' && <audio controls src={url} aria-label="The sound in your file" onError={() => setBad(true)} />)}
    <div><p><strong>Your file: {bytes.length.toLocaleString('en')} bytes.</strong> It begins</p><p><code>{[...bytes.slice(0, 16)].map(toHex).join(' ')}{bytes.length > 16 ? ' …' : ''}</code></p>
      {url && kind && !bad && <a className="bb-download" href={url} download={kind.name}>Download {kind.name}</a>}</div>
  </div>
}

function SoundResult({ heights, rate, loud }) {
  const file = useMemo(() => wavFile(heights, rate), [heights, rate])
  const url = useUrl(file, 'audio/wav')
  const shown = Math.min(heights.length, 160)
  return <div className="bb-sound">
    <Wave label={`The first ${shown} samples of your sound`} dots={shown <= 64 ? heights.slice(0, shown).map((height, i) => ({ x: i / shown, height })) : []}
      curves={shown > 1 ? [{ f: x => heights[Math.min(shown - 1, Math.round(x * (shown - 1)))], tone: 'heard' }] : []} />
    <p className="bb-quiet">The first {shown} of {heights.length.toLocaleString('en')} samples, {(heights.length / rate).toLocaleString('en', { maximumFractionDigits: 2 })} s of sound.{loud ? ` ${loud.toLocaleString('en')} heights are beyond 1 or −1 and are cut flat.` : ''}</p>
    {url && <audio controls src={url} aria-label="Your sound" ref={el => { if (el) el.volume = 0.4 }} />}
  </div>
}

export default function MadeResult({ view, makes }) {
  const seen = useMemo(() => readView(view), [view])
  if (seen.kind === 'problem') return <p className="bb-no">{seen.text}</p>
  if (seen.kind === 'sound') return <SoundResult {...seen} />
  if (seen.kind === 'file') return <FileResult bytes={seen.bytes} makes={makes} />
  return <div className="bb-made"><Pixels rows={seen.rows} label="The picture your function made" /><p>{seen.width} dots wide, {seen.height} high.</p></div>
}
