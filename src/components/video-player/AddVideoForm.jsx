import { useState } from 'react'
import { toEmbedUrl } from './youTube'

const FIELD = 'w-full rounded border border-app-line-strong bg-app-panel px-2 py-1.5 text-xs text-app-text'

export default function AddVideoForm({ onAdd }) {
  const [title, setTitle] = useState('')
  const [address, setAddress] = useState('')
  const [problem, setProblem] = useState(null)

  const submit = event => {
    event.preventDefault()
    const url = toEmbedUrl(address)
    if (!url) {
      setProblem('That is not a video address. Copy it from the browser while the video is open; it starts with https://.')
      return
    }
    onAdd({ id: `custom-${Date.now()}`, title: title.trim() || 'My video', url, source: 'Added by you', isCustom: true })
  }

  return (
    <form onSubmit={submit} className="mb-3 space-y-2 rounded-lg border border-app-line p-2">
      <label className="block text-xs">Video address
        <input className={FIELD} value={address} onChange={e => { setAddress(e.target.value); setProblem(null) }} placeholder="https://www.youtube.com/watch?v=…" required />
      </label>
      <label className="block text-xs">Title
        <input className={FIELD} value={title} onChange={e => setTitle(e.target.value)} />
      </label>
      {problem && <p role="alert" className="text-xs text-app-error">{problem}</p>}
      <button type="submit" className="w-full rounded bg-app-accent py-1.5 text-xs font-semibold text-app-on-accent">Add to this lesson</button>
    </form>
  )
}
