// @vitest-environment happy-dom
// Signing out removes this device's app data, but never Notebook Lab work that didn't reach the cloud.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, waitFor } from '@testing-library/react'

const store = new Map() // fake Firestore: path -> data
let failNotebookWrites = false
vi.mock('../firebase', () => ({ auth: {}, db: {} }))
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth, cb) => { cb({ uid: 'u1' }); return () => {} },
  GoogleAuthProvider: class {}, GithubAuthProvider: class {},
  signInWithPopup: vi.fn(), signInWithEmailAndPassword: vi.fn(), createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(async () => {}),
}))
vi.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'),
  getDoc: async (ref) => ({ exists: () => store.has(ref), data: () => store.get(ref) }),
  setDoc: async (ref, data) => {
    if (failNotebookWrites && ref.endsWith('/notebooks')) throw new Error('offline')
    store.set(ref, data)
  },
}))

// Cloud sync is off on localhost (IS_LOCAL_ENV, read when the module loads); act as a real site.
window.happyDOM.setURL('https://learn.example.org/')
const { AuthProvider, useAuth } = await import('./AuthContext.jsx')

let api
function Grab() { api = useAuth(); return null }

async function signedIn() {
  await act(async () => { render(<AuthProvider><Grab /></AuthProvider>) })
  await waitFor(() => expect(api.user).toBeTruthy(), { timeout: 20_000 }) // accounts load after the first render
}

beforeEach(() => {
  localStorage.clear()
  store.clear()
  failNotebookWrites = false
  localStorage.setItem('oc-notebook-series', JSON.stringify({ lessons: { 'py-strings': { passed: [3], completed: true, updatedAt: 5 } } }))
  localStorage.setItem('oc-notebook-lab', JSON.stringify({ 'nb-1': { id: 'nb-1', name: 'My work', cells: [], updatedAt: 5 } }))
  localStorage.setItem('oc-progress', JSON.stringify({}))
})
afterEach(cleanup)

describe('sign-out and Notebook Lab work', () => {
  it('runs as a real site, not localhost', () => {
    expect(window.location.hostname).toBe('learn.example.org')
  })

  it('backs notebook work up on sign-in, then removes it from this device on sign-out', async () => {
    await signedIn()
    expect(JSON.parse(store.get('users/u1/appData/notebooks')['oc-notebook-lab'])['nb-1'].name).toBe('My work')
    await act(async () => { await api.signOut() })
    expect(localStorage.getItem('oc-notebook-lab')).toBeNull()
    expect(localStorage.getItem('oc-notebook-series')).toBeNull()
  })

  it('keeps notebook work on this device when the backup fails', async () => {
    failNotebookWrites = true
    await signedIn()
    await act(async () => { await api.signOut() })
    expect(JSON.parse(localStorage.getItem('oc-notebook-lab'))['nb-1'].name).toBe('My work')
    expect(localStorage.getItem('oc-notebook-series')).not.toBeNull()
    // Everything else is still cleared as before.
    expect(localStorage.getItem('oc-progress')).toBeNull()
  })

  it('brings notebook work back on the next sign-in', async () => {
    await signedIn()
    await act(async () => { await api.signOut() })
    cleanup()
    await signedIn()
    expect(JSON.parse(localStorage.getItem('oc-notebook-lab'))['nb-1'].name).toBe('My work')
    expect(JSON.parse(localStorage.getItem('oc-notebook-series')).lessons['py-strings'].completed).toBe(true)
  })
})
