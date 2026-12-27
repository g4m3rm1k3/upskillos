import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { askForDesktopApp, newerVersion } from './desktopApp.js'

const EVERY = 6 * 60 * 60 * 1000

/** In the desktop app's top bar: nothing, until a newer version is published. */
export default function NewVersionButton() {
  const [release, setRelease] = useState(null)
  useEffect(() => {
    let alive = true
    const look = () => newerVersion().then(r => alive && r && setRelease(r))
    look()
    const timer = setInterval(look, EVERY)
    return () => { alive = false; clearInterval(timer) }
  }, [])
  if (!release) return null
  return (
    <button onClick={() => askForDesktopApp({ update: true })}
      className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-sm font-semibold bg-app-accent text-app-on-accent hover:brightness-110">
      <Download size={14} aria-hidden="true" /> New version {release.version}
    </button>
  )
}
