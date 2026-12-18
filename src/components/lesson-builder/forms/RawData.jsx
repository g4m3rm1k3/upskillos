// Edits data that has no form of its own, as JSON. An edit counts once it is valid.

import { useState } from 'react'
import { Labelled, TextArea } from './controls.jsx'

export default function RawData({ label, value, onChange }) {
  const [typed, setTyped] = useState(null)
  const [error, setError] = useState(null)

  const change = text => {
    setTyped(text)
    try {
      onChange(JSON.parse(text))
      setError(null)
    } catch (problem) {
      setError(problem.message)
    }
  }
  const finish = () => {
    if (!error) setTyped(null)
  }

  return (
    <Labelled label={label}>
      <TextArea value={typed ?? JSON.stringify(value, null, 2) ?? ''} onChange={change} onBlur={finish} spellCheck={false} className="font-mono text-xs" />
      {error && <span className="text-xs text-app-error">Not saved yet: {error}</span>}
    </Labelled>
  )
}
