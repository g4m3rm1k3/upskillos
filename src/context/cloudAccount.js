// The signed-in half of the app: accounts (Firebase Auth) and saving to them. AuthContext.jsx loads
// this file after the first paint, so Firebase does not hold up the page.

import {
  createUserWithEmailAndPassword,
  GithubAuthProvider,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth'
import { auth, firebaseConfig, sdkVersion } from '../firebase'
import { clearAllAppData, IS_LOCAL_ENV, pushToFirestore, syncOnSignIn } from './cloudSync.js'
import { NOTEBOOK_SYNC_KEYS } from './notebookSync.ts'

export { syncOnSignIn }

/** Calls back with the signed-in user, or null, now and on every change. Returns a function that stops it. */
export const watchUser = onChange => onAuthStateChanged(auth, onChange)

// The desktop app's pages aren't at a web address, so a popup can't sign in there: the learner's own
// browser does it and hands the credential back (desktop/app/browser-sign-in.cjs).
async function credentialFromBrowser(provider, scopes = []) {
  const { signInWithBrowser } = window.openCalcDesktop
  if (!signInWithBrowser) {
    throw new Error('This version of the app is too old for this kind of sign-in. Download the newest version from upskillos.io, then try again.')
  }
  const result = await signInWithBrowser({ provider, scopes, config: firebaseConfig, sdkVersion })
  if (!result.ok) throw new Error(result.reason)
  return result
}

export async function signInWithGoogle() {
  if (!window.openCalcDesktop) return signInWithPopup(auth, new GoogleAuthProvider())
  const { idToken, accessToken } = await credentialFromBrowser('google')
  return signInWithCredential(auth, GoogleAuthProvider.credential(idToken, accessToken))
}
export const signInWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password)
export const signUpWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password)

// GitHub's access token comes only with the popup's result; Firebase does not restore it later. So ask
// for it right before it is needed (opening a pull request), keep it in memory and never store it.
export async function signInWithGithubForContribution() {
  if (window.openCalcDesktop) {
    const { accessToken } = await credentialFromBrowser('github', ['public_repo'])
    const { user } = await signInWithCredential(auth, GithubAuthProvider.credential(accessToken))
    return { user, token: accessToken }
  }
  const provider = new GithubAuthProvider()
  provider.addScope('public_repo')
  const result = await signInWithPopup(auth, provider)
  return { user: result.user, token: GithubAuthProvider.credentialFromResult(result)?.accessToken ?? null }
}

/** Saves in the background. A failure is left for the next save, at most five minutes later. */
export function saveNow(user) {
  if (user && !IS_LOCAL_ENV) pushToFirestore(user.uid).catch(() => {})
}

const SAVE_EVERY_MS = 5 * 60 * 1000

/** Saves every few minutes and when the page is hidden or closed. Returns a function that stops it. */
export function saveRegularly(user) {
  if (IS_LOCAL_ENV) return () => {}
  const save = () => saveNow(user)
  const onVisibility = () => { if (document.visibilityState === 'hidden') save() }
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('beforeunload', save)
  const interval = setInterval(save, SAVE_EVERY_MS)
  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('beforeunload', save)
    clearInterval(interval)
  }
}

export async function signOut(user) {
  // Notebook Lab work is removed only once it is safely in the cloud; otherwise it stays on this device.
  const notebooksSafe = Boolean(user) && !IS_LOCAL_ENV && (await pushToFirestore(user.uid).catch(() => false)) === true
  await firebaseSignOut(auth)
  clearAllAppData(notebooksSafe ? [] : [...NOTEBOOK_SYNC_KEYS])
}
