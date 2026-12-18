import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

export const meta = {
  title: 'Auth Context',
  description: 'Who is signed in, and the sign-in and sign-out actions. The work is done by cloudAccount.js (accounts) and cloudSync.js (copying progress to the account), which load after the first paint.',
  concept: 'Auth + Cloud Sync',
  conceptDetail: 'The SYNC_KEYS list in cloudSync.js controls exactly which localStorage keys get backed up. Add a key there and it automatically survives browser clears and works on every device.',
}

const loadAccount = () => import('./cloudAccount.js')
// The module is kept once loaded: a sign-in popup is blocked unless it opens directly from the click.
const account = name => (...args) => loadAccount().then(module => module[name](...args))
const ACTIONS = {
  signInWithGoogle: account('signInWithGoogle'),
  signInWithEmail: account('signInWithEmail'),
  signUpWithEmail: account('signUpWithEmail'),
  signInWithGithubForContribution: account('signInWithGithubForContribution'),
}

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined while finding out, null when signed out
  const [syncing, setSyncing] = useState(false)
  const userRef = useRef(null)

  useEffect(() => {
    let stopWatching = null
    let unmounted = false
    loadAccount().then(({ watchUser, syncOnSignIn }) => {
      if (unmounted) return
      stopWatching = watchUser(async signedIn => {
        userRef.current = signedIn
        if (signedIn) {
          setSyncing(true)
          try { await syncOnSignIn(signedIn.uid) }
          catch (e) { console.warn('[Auth] sync error:', e) }
          finally { setSyncing(false) }
        }
        setUser(signedIn)
      })
    }).catch(e => {
      // Offline, or blocked by the network: the app works signed out.
      console.warn('[Auth] could not load accounts:', e)
      if (!unmounted) setUser(null)
    })
    return () => { unmounted = true; stopWatching?.() }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let stopSaving = null
    let ended = false
    loadAccount().then(({ saveRegularly }) => { if (!ended) stopSaving = saveRegularly(user) })
    return () => { ended = true; stopSaving?.() }
  }, [user])

  /** Saves to the account at once: call it after a quiz, a passed challenge or a finished lesson. */
  const pushNow = useCallback(() => { if (userRef.current) account('saveNow')(userRef.current) }, [])
  const signOut = useCallback(() => account('signOut')(userRef.current), [])

  const value = useMemo(() => ({
    ...ACTIONS,
    user,
    syncing,
    signOut,
    pushNow,
  }), [user, syncing, signOut, pushNow])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
