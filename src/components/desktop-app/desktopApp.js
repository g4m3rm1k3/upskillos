// The Windows app: what it is, where to get it, and how any part of the web app asks for it.
//
//   askForDesktopApp({ feature: 'Running C++', why: '…', needs: '…', here: '…' })
//
// opens the popup that DesktopAppDialog.jsx draws once for the whole app. Use it on every control
// that can only work in the desktop app, instead of a disabled button with no way forward. A lab that
// needs the app as a whole puts the same object in its meta.js as `desktopApp`; DesktopProvider asks
// when the lab is opened.
export const RELEASES_PAGE = 'https://github.com/g4m3rm1k3/upskillos/releases/latest'
const LATEST = 'https://api.github.com/repos/g4m3rm1k3/upskillos/releases/latest'
export const ASK_EVENT = 'oc-need-desktop-app'

export const onDesktopApp = () => typeof window !== 'undefined' && !!window.openCalcDesktop

/** @param {{ feature?: string, why?: string, needs?: string, here?: string }} [request] */
export function askForDesktopApp(request = {}) {
  window.dispatchEvent(new CustomEvent(ASK_EVENT, { detail: request }))
}

/** 'windows', 'mac', 'phone' or 'other'. */
export function thisComputer(ua = navigator.userAgent, touchPoints = navigator.maxTouchPoints ?? 0) {
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(ua)) return 'phone'
  if (/Windows/i.test(ua)) return 'windows'
  // An iPad says it is a Mac; a Mac has no touch screen.
  if (/Macintosh/i.test(ua)) return touchPoints > 1 ? 'phone' : 'mac'
  return 'other'
}

/** The newest release: `{ version, windows, mac }`, each file `{ url, mb }` or null. Throws when it can't be read. */
export async function latestRelease(fetchImpl = fetch) {
  const response = await fetchImpl(LATEST, { headers: { Accept: 'application/vnd.github+json' } })
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`)
  const release = await response.json()
  const file = ending => {
    const asset = (release.assets ?? []).find(a => a.name.endsWith(ending))
    return asset ? { url: asset.browser_download_url, mb: Math.round(asset.size / 1e6) } : null
  }
  return { version: String(release.tag_name ?? '').replace(/^v/, ''), windows: file('.exe'), mac: file('.dmg') }
}
