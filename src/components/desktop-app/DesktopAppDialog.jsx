import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, X } from 'lucide-react'
import { useDialog } from '../ui/useDialog.js'
import { ASK_EVENT, RELEASES_PAGE, isNewer, latestRelease, lessonsDate, onDesktopApp, runningVersion, thisComputer } from './desktopApp.js'

const STEPS = {
  windows: [
    'Download the file. It is the whole app; there is nothing to install.',
    'Open it from your Downloads folder.',
    'Windows may say “Windows protected your PC”, because the app is not signed by a company. Choose More info, then Run anyway.',
  ],
  mac: [
    'Download the file and open it.',
    'Drag UpSkillOS into Applications.',
    'If the Mac refuses to open it, because the app is not signed, allow it in System Settings, under Privacy & Security.',
  ],
}

function DialogBody({ request, onClose }) {
  const dialog = useDialog({ onClose, label: 'Get the UpSkillOS desktop app' })
  const [release, setRelease] = useState(null)   // null while asking, 'failed', or the release
  const computer = thisComputer()
  const inApp = onDesktopApp()
  const [running, setRunning] = useState(null)   // the app's own version, when this is the packaged app
  const [lessons, setLessons] = useState(null)
  useEffect(() => {
    let alive = true
    lessonsDate().then(d => alive && setLessons(d)).catch(() => {})
    runningVersion().then(v => alive && setRunning(v)).catch(() => {})
    latestRelease().then(r => alive && setRelease(r)).catch(() => alive && setRelease('failed'))
    return () => { alive = false }
  }, [])

  const known = release && release !== 'failed'
  const system = computer === 'mac' && known && release.mac ? 'mac' : 'windows'
  const file = known ? release[system] : null
  const elsewhere = computer !== 'windows' && !(computer === 'mac' && (!known || release.mac))

  const current = !!running && known && !isNewer(release.version, running)
  const title = inApp
    ? request.feature && !current ? `${request.feature} needs a newer version of the app`
      : current ? 'You have the newest version' : known ? `Version ${release.version} of the app` : 'App updates'
    : request.feature ? `${request.feature} needs the desktop app` : 'Get the UpSkillOS desktop app'
  // Inside the app, the computer's own browser downloads the file: it shows the progress and keeps going if the app closes.
  const outside = inApp && window.openCalcDesktop.openExternal
    ? e => { e.preventDefault(); window.openCalcDesktop.openExternal(file?.url ?? RELEASES_PAGE) } : undefined

  return createPortal(
    <div className="fixed inset-0 z-[12000] flex items-center justify-center p-4 bg-black/60" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <div {...dialog} className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto rounded-2xl border border-app-line bg-app-panel text-app-text shadow-2xl outline-none">
        <div className="flex items-start gap-3 px-6 pt-5">
          <h2 className="flex-1 text-xl font-bold leading-snug">
            {title}
          </h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 -mr-1.5 rounded-lg text-app-muted hover:bg-app-sunk"><X size={18} /></button>
        </div>
        <div className="px-6 pt-2 pb-6 space-y-4 text-sm leading-relaxed">
          <p>{request.why ?? (inApp ? 'Close this version, then open the new file. It uses the same saved work and progress on this computer.' : 'The same lessons and labs, plus the parts a web page isn’t allowed to do: run Python, C++ and C# on your own computer, open real windows, and build projects in real folders.')}</p>
          {running && <p className="text-app-muted">You are using version {running}{lessons ? `, with the lessons and labs of ${lessons}. Newer ones arrive by themselves the next time you start the app` : ''}.</p>}
          {request.needs && <p className="text-app-muted">{request.needs}</p>}
          <a data-autofocus onClick={outside} href={file?.url ?? RELEASES_PAGE} target={file ? undefined : '_blank'} rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl text-base font-semibold bg-app-accent text-app-on-accent hover:brightness-110">
            <Download size={18} /> {file ? `Download for ${system === 'mac' ? 'Mac' : 'Windows'}` : 'Open the download page'}
          </a>
          <p className="text-center text-xs text-app-muted" role="status">
            {file ? `Free · version ${release.version} · ${file.mb} MB` : release === null ? 'Finding the newest version…' : 'Free. Choose the file ending in .exe for Windows.'}
          </p>
          {elsewhere && <p className="rounded-lg border border-app-line bg-app-sunk px-3 py-2">
            {computer === 'phone' ? 'The app is for computers. Open upskillos.io on a Windows computer to use it.' : 'There is only a Windows version right now, so it won’t run on this computer.'}
          </p>}
          {!elsewhere && <ol className="list-decimal pl-5 space-y-1">{STEPS[system].map(s => <li key={s}>{s}</li>)}</ol>}
          {(request.here || !inApp) && <p className="text-app-muted">{request.here ?? 'Sign in to the same account in the app, and progress saved to your account comes with you.'}</p>}
          <button onClick={onClose} className="w-full px-4 py-2 rounded-xl border border-app-line-strong hover:bg-app-sunk">Keep going here</button>
        </div>
      </div>
    </div>, document.body)
}

/** Drawn once, in App.jsx. Shows the popup whenever askForDesktopApp() is called. */
export default function DesktopAppDialog() {
  const [request, setRequest] = useState(null)
  useEffect(() => {
    const show = e => setRequest(e.detail ?? {})
    window.addEventListener(ASK_EVENT, show)
    return () => window.removeEventListener(ASK_EVENT, show)
  }, [])
  return request ? <DialogBody request={request} onClose={() => setRequest(null)} /> : null
}
