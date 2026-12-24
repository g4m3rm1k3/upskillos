// Used only by LabShell — lazy-loads lab components on demand.
// Display metadata (for LabsPage / LabsPanel) comes from labRegistryLoader.js.
import { lazy } from 'react'
import { LABS } from './labRegistryLoader.js'

const LOADERS = import.meta.glob('./**/index.{jsx,tsx}')

// The entry comes back at once, with a lazy component: the window opens on the click, showing its
// loading state, and the lab's code (often megabytes) downloads inside it. Waiting for the download
// before opening left a first click with nothing to see for seconds. One lazy component per lab, so a
// lab reopened later is the same component and loads only once.
const LAZY = new Map()

export async function getLabEntry(key) {
  const loader = LOADERS[`./${key}/index.tsx`] ?? LOADERS[`./${key}/index.jsx`]
  if (!loader) return null
  if (!LAZY.has(key)) LAZY.set(key, lazy(() => loader()))
  const meta = LABS.find((l) => l.key === key)
  return {
    key,
    ...meta,
    path: meta?.path ?? `/lab/${key}`,
    component: LAZY.get(key),
  }
}
