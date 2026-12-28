// What the learner's function made: a picture drawn dot by dot, or a file to look at and download.
import { useEffect, useMemo, useState } from 'react'
import Pixels from './figures/Pixels.jsx'
import { toHex } from './bits.js'
import { readView } from './views.js'

function FileResult({ bytes }) {
  const [url, setUrl] = useState('')
  const [bad, setBad] = useState(false)
  useEffect(() => {
    const made = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }))
    setUrl(made); setBad(false)
    return () => URL.revokeObjectURL(made)
  }, [bytes])
  return <div className="bb-made">
    {url && (bad ? <p className="bb-no">The browser can't read this as a picture yet. Check the order of the parts and the length of each one.</p>
      : <img src={url} alt="The picture in your file, opened by the browser" onError={() => setBad(true)} />)}
    <div><p><strong>Your file: {bytes.length.toLocaleString('en')} bytes.</strong> It begins</p><p><code>{[...bytes.slice(0, 16)].map(toHex).join(' ')}{bytes.length > 16 ? ' …' : ''}</code></p>
      {url && !bad && <a className="bb-download" href={url} download="my-picture.png">Download my-picture.png</a>}</div>
  </div>
}

export default function PictureResult({ view }) {
  const seen = useMemo(() => readView(view), [view])
  if (seen.kind === 'problem') return <p className="bb-no">{seen.text}</p>
  if (seen.kind === 'file') return <FileResult bytes={seen.bytes} />
  return <div className="bb-made"><Pixels rows={seen.rows} label="The picture your function made" /><p>{seen.width} dots wide, {seen.height} high.</p></div>
}
