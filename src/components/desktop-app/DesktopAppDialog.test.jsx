// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DesktopAppDialog from './DesktopAppDialog.jsx'
import { RELEASES_PAGE, askForDesktopApp, latestRelease, thisComputer } from './desktopApp.js'

globalThis.IS_REACT_ACT_ENVIRONMENT = true
const EXE = 'https://github.com/g4m3rm1k3/upskillos/releases/download/v9.9.9/UpSkillOS-9.9.9-win-x64.exe'
const answer = { tag_name: 'v9.9.9', assets: [{ name: 'latest.json', size: 10, browser_download_url: 'x' }, { name: 'UpSkillOS-9.9.9-win-x64.exe', size: 256068468, browser_download_url: EXE }] }
const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'

let root, host
beforeEach(async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(windows)
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  await act(async () => root.render(<DesktopAppDialog />))
})
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); vi.restoreAllMocks(); delete window.openCalcDesktop })
const dialog = () => document.querySelector('[role=dialog]')
const link = () => dialog().querySelector('a')

describe('the desktop app popup', () => {
  it('stays closed until something asks, then says what needs the app and links the newest file', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => answer })))
    expect(dialog()).toBeNull()
    await act(async () => askForDesktopApp({ feature: 'Running C++', why: 'It compiles on your computer.' }))
    expect(dialog().textContent).toContain('Running C++ needs the desktop app')
    expect(dialog().textContent).toContain('version 9.9.9 · 256 MB')
    expect(link().href).toBe(EXE)
    await act(async () => [...dialog().querySelectorAll('button')].at(-1).click())
    expect(dialog()).toBeNull()
  })
  it('still leads to the download page when GitHub cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') }))
    await act(async () => askForDesktopApp())
    expect(link().href).toBe(RELEASES_PAGE)
  })
  it('tells a Mac or a phone that the file will not run there', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => answer })))
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)')
    await act(async () => askForDesktopApp())
    expect(dialog().textContent).toContain('only a Windows version')
  })
})

it('reads the release and the computer', async () => {
  expect(await latestRelease(async () => ({ ok: true, json: async () => answer }))).toEqual({ version: '9.9.9', windows: { url: EXE, mb: 256 }, mac: null })
  await expect(latestRelease(async () => ({ ok: false, status: 403 }))).rejects.toThrow('403')
  expect(thisComputer(windows, 0)).toBe('windows')
  expect(thisComputer('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5)).toBe('phone')
  expect(thisComputer('Mozilla/5.0 (X11; Linux x86_64)', 0)).toBe('other')
})
