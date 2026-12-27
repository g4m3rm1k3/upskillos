const { promises: fs, createWriteStream } = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { exec, spawn } = require('node:child_process')
const { promisify } = require('node:util')

// Plain CommonJS on purpose. Electron's main-process 'electron' binding is
// not a real CJS file on disk, and Node's ESM loader crashes trying to
// statically pre-parse its exports for a static `import ... from 'electron'`
// (and a dynamic `require('electron')` via createRequire() from an ESM file
// resolves to the npm package's path-string stub instead of the real API,
// giving `app === undefined`). Plain CJS `require('electron')` is the one
// path Electron reliably intercepts with the real API — this is why this
// file and preload.cjs are .cjs, not .mjs.
const { app, BrowserWindow, dialog, ipcMain, shell, protocol, net } = require('electron')
const pythonRuntime = require('./runtimes/python.cjs')
const cppRuntime = require('./runtimes/cpp.cjs')
const lispRuntime = require('./runtimes/lisp.cjs')
const javaRuntime = require('./runtimes/java.cjs')
const dotnetRuntime = require('./runtimes/dotnet.cjs')
const codelensRuntime = require('./runtimes/codelens.cjs')
const codelensPythonRuntime = require('./runtimes/codelens-python.cjs')
const notebookKernel = require('./runtimes/notebook-kernel.cjs')
const aarcadePython = require('./runtimes/aarcade-python.cjs')
const neovimRuntime = require('./runtimes/neovim.cjs')
const wslRuntime = require('./runtimes/wsl.cjs')
const projectFs = require('./project-fs.cjs')
const { createSiteContent } = require('./site-content.cjs')
const terminal = require('./terminal.cjs')
const projectChecks = require('./project-checks.cjs')
const drafts = require('./drafts.cjs')
const privateLessons = require('./private-lessons.cjs')
const { evalInPage } = require('./page-eval.cjs')
const { signInWithBrowser } = require('./browser-sign-in.cjs')

// Keyed dispatch table for the generic runtime IPC handlers below — adding
// a new language means adding one more entry here, not more branches.
// 'python' keeps its own dedicated runPythonScript/desktop:run-python-script
// path (unchanged, already shipped) since PySide6 needs a long-lived
// detached GUI process rather than a run-to-completion one; it's included
// here too so desktop:runtime-status/desktop:install-runtime work uniformly
// across all five.
const RUNTIMES = { python: pythonRuntime, cpp: cppRuntime, lisp: lispRuntime, java: javaRuntime, dotnet: dotnetRuntime, codelens: codelensRuntime, 'codelens-python': codelensPythonRuntime, neovim: neovimRuntime }

const execAsync = promisify(exec)

let backendProc = null

const isDev = !app.isPackaged
const updateManifestUrl = process.env.OPEN_CALC_UPDATE_MANIFEST_URL ?? ''

// Register custom scheme before app is ready — required by Electron
protocol.registerSchemesAsPrivileged([
  { scheme: 'opencalc', privileges: { secure: true, standard: true, supportFetchAPI: true, corsEnabled: true } },
])

// Give the V8 heap room to breathe without letting it consume all RAM.
// WebLLM and Pyodide are both memory-heavy; 4 GB is a safe ceiling on
// most modern machines while still leaving headroom for the OS.
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=4096')

// Some integrated GPUs fail on certain D3D/Vulkan paths. Letting Electron
// pick the best available renderer avoids hard GPU crashes on low-end PCs.
app.commandLine.appendSwitch('ignore-gpu-blocklist')
app.commandLine.appendSwitch('enable-gpu-rasterization')

// WebGPU 16-bit float shaders ('shader-f16') need Dawn's DXC shader compiler on Windows. Without
// this switch Electron 35 reported no shader-f16 on an NVIDIA GPU, and the AI tutor's q4f16 models
// failed with "Invalid ShaderModule ... entryPoint: reshape7_kernel". Verified with a probe: the
// adapter offers shader-f16 and an f16 shader compiles once this is set. (webLLMSingleton.js also
// falls back to q4f32 models on any GPU that still lacks f16.)
if (process.platform === 'win32') app.commandLine.appendSwitch('enable-dawn-features', 'use_dxc')

let mainWindow = null

// The site's files: the copy inside the exe, or a newer one fetched from upskillos.io.
let siteContent = null
const SITE = process.env.OPEN_CALC_SITE ?? 'https://upskillos.io/'

app.whenReady().then(async () => {
  // Serve the built dist/ through a custom scheme so file:// security
  // restrictions never apply, regardless of where the portable exe extracts.
  protocol.handle('opencalc', (request) => {
    const url = new URL(request.url)
    let name
    try { name = decodeURIComponent(url.pathname.replace(/^\//, '')) } catch { return new Response('', { status: 400 }) }
    const file = siteContent.resolve(name)
    return file ? net.fetch(pathToFileURL(file).href) : new Response('', { status: 404 })
  })
  siteContent = createSiteContent({
    bundledDir: resolveDistDir(),
    storeDir: path.join(app.getPath('userData'), 'site'),
    site: SITE,
    appVersion: app.getVersion(),
    fetch: (url, options) => net.fetch(url, options),
  })
  if (!isDev) {
    siteContent.start()
    // Not at once: opening the first page comes first. Then a few times a day while it stays open.
    setTimeout(() => siteContent.update(), 15_000)
    setInterval(() => siteContent.update(), 4 * 60 * 60 * 1000)
  }

  // Auto-start backend so /api/dev-fs is available in packaged builds.
  // In dev mode the Vite plugin handles these routes — skip spawning.
  if (!isDev) spawnBackend()

  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  backendProc?.kill()
  for (const mod of Object.values(RUNTIMES)) mod.killAllScripts?.()
  projectFs.killAllProjectRuns()
  terminal.killAll()
  notebookKernel.stop()
  aarcadePython.stop()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

ipcMain.handle('desktop:get-runtime-info', async () => ({
  isDesktop: true,
  isPackaged: app.isPackaged,
  content: siteContent?.info() ?? null,
  version: app.getVersion(),
  updateManifestUrl,
}))

ipcMain.handle('desktop:check-for-updates', async () => {
  if (!updateManifestUrl) return { ok: false, reason: 'No update manifest URL configured' }
  try {
    const response = await fetch(updateManifestUrl)
    if (!response.ok) return { ok: false, reason: `Manifest request failed: ${response.status}` }
    const manifest = await response.json()
    const currentVersion = app.getVersion()
    return { ok: true, currentVersion, manifest, updateAvailable: isVersionNewer(manifest.version, currentVersion) }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
})

ipcMain.handle('desktop:download-portable-update', async (_event, assetUrl) => {
  if (!assetUrl) return { ok: false, reason: 'Missing asset URL' }
  try {
    const response = await fetch(assetUrl)
    if (!response.ok) return { ok: false, reason: `Download failed: ${response.status}` }
    const buffer = Buffer.from(await response.arrayBuffer())
    const downloadsDir = path.join(os.homedir(), 'Downloads')
    await fs.mkdir(downloadsDir, { recursive: true })
    const filename = path.basename(new URL(assetUrl).pathname)
    const outputPath = path.join(downloadsDir, filename)
    await fs.writeFile(outputPath, buffer)
    await shell.showItemInFolder(outputPath)
    return { ok: true, outputPath }
  } catch (e) {
    return { ok: false, reason: String(e) }
  }
})

ipcMain.handle('desktop:open-external', async (_event, url) => {
  if (!url) return { ok: false }
  await shell.openExternal(url)
  return { ok: true }
})

ipcMain.handle('desktop:sign-in-with-browser', async (_event, request) => {
  const result = await signInWithBrowser(request, url => shell.openExternal(url))
  if (result.ok) mainWindow?.focus()
  return result
})

// ── Contributor mode ────────────────────────────────────────────────────────

const GITHUB_ZIP_URL = 'https://codeload.github.com/g4m3rm1k3/upskillos/zip/refs/heads/main'
const EXTRACTED_FOLDER = 'upskillos-main'

function contribConfigPath() {
  return path.join(app.getPath('userData'), 'contrib-config.json')
}

async function loadContribConfig() {
  try {
    return JSON.parse(await fs.readFile(contribConfigPath(), 'utf8'))
  } catch {
    return {}
  }
}

async function saveContribConfig(data) {
  await fs.writeFile(contribConfigPath(), JSON.stringify(data, null, 2), 'utf8')
}

ipcMain.handle('desktop:contributor-status', async () => {
  const cfg = await loadContribConfig()
  const repoPath = cfg.repoPath ?? null
  let cloned = false
  if (repoPath) {
    try { await fs.access(path.join(repoPath, 'src')); cloned = true } catch {}
  }
  return { cloned, repoPath }
})

ipcMain.handle('desktop:clone-repo', async () => {
  const userData = app.getPath('userData')
  const zipPath  = path.join(userData, 'repo-download.zip')
  const extractDir = path.join(userData, 'repo-extract')
  const repoDir  = path.join(userData, 'repo')
  const emit = (payload) => mainWindow?.webContents.send('desktop:clone-progress', payload)

  try {
    emit({ phase: 'downloading', percent: 0 })
    const response = await fetch(GITHUB_ZIP_URL)
    if (!response.ok) throw new Error(`Download failed: ${response.status}`)

    const contentLength = parseInt(response.headers.get('content-length') || '0', 10)
    const chunks = []
    let received = 0
    const reader = response.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      chunks.push(Buffer.from(value))
      received += value.length
      if (contentLength > 0) {
        emit({ phase: 'downloading', percent: Math.round((received / contentLength) * 80) })
      }
    }

    await fs.writeFile(zipPath, Buffer.concat(chunks))
    emit({ phase: 'extracting', percent: 85 })

    await fs.rm(extractDir, { recursive: true, force: true })
    await fs.mkdir(extractDir, { recursive: true })

    if (process.platform === 'win32') {
      await execAsync(`powershell -Command "Expand-Archive -Path '${zipPath}' -DestinationPath '${extractDir}' -Force"`)
    } else {
      await execAsync(`unzip -o "${zipPath}" -d "${extractDir}"`)
    }

    emit({ phase: 'extracting', percent: 95 })
    await fs.rm(repoDir, { recursive: true, force: true })
    await fs.rename(path.join(extractDir, EXTRACTED_FOLDER), repoDir)
    await fs.rm(extractDir, { recursive: true, force: true })
    await fs.rm(zipPath, { force: true })

    const cfg = await loadContribConfig()
    await saveContribConfig({ ...cfg, repoPath: repoDir, clonedAt: new Date().toISOString() })

    if (!isDev) restartBackend()

    emit({ phase: 'done', percent: 100 })
    return { ok: true, repoPath: repoDir }
  } catch (e) {
    emit({ phase: 'error', error: String(e) })
    return { ok: false, reason: String(e) }
  }
})

ipcMain.handle('desktop:set-github-token', async (_event, token) => {
  const cfg = await loadContribConfig()
  await saveContribConfig({ ...cfg, githubToken: token })
  return { ok: true }
})

ipcMain.handle('desktop:get-github-token', async () => {
  const cfg = await loadContribConfig()
  return { token: cfg.githubToken ?? '' }
})

// ── End contributor mode ────────────────────────────────────────────────────

// ── Desktop-only language runtimes (Python + PySide6) ───────────────────────
// See runtimes/python.cjs for the full rationale — this is a private,
// sandboxed interpreter under userData, autonomously downloaded and
// installed on request, needed because PySide6 draws a real native OS
// window that neither a browser tab nor Pyodide's WASM sandbox can do.

ipcMain.handle('desktop:runtime-status', async (_event, runtime) => {
  const mod = RUNTIMES[runtime]
  if (!mod) return { ok: false, reason: `Unknown runtime: ${runtime}` }
  return { ok: true, status: { ...await mod.getStatus(app), projectSupported: typeof mod.projectCommand === 'function' } }
})

ipcMain.handle('desktop:install-runtime', async (_event, runtime) => {
  const mod = RUNTIMES[runtime]
  if (!mod) return { ok: false, reason: `Unknown runtime: ${runtime}` }
  const emit = (payload) => mainWindow?.webContents.send('desktop:runtime-progress', { runtime, ...payload })
  return mod.install(app, emit)
})

// The notebooks' Python kernel on the learner's own Python (runtimes/notebook-kernel.cjs):
// one process that keeps its variables between cells. Output streams as kernel:output.
const kernelEmit = (payload) => mainWindow?.webContents.send('kernel:output', payload)
ipcMain.handle('kernel:status', () => notebookKernel.status(app))
ipcMain.handle('kernel:run', (_event, code) => notebookKernel.run(app, code, kernelEmit))
ipcMain.handle('kernel:restart', () => notebookKernel.restart(app, kernelEmit))
ipcMain.handle('kernel:choose-folder', () => notebookKernel.chooseFolder(app, dialog, mainWindow, kernelEmit))
ipcMain.handle('kernel:choose-python', () => notebookKernel.choosePython(app, dialog, mainWindow, kernelEmit))
ipcMain.handle('kernel:use-system-python', () => notebookKernel.useSystemPython(app, kernelEmit))
ipcMain.handle('kernel:setup-environment', () => notebookKernel.setupEnvironment(app, kernelEmit))

// A-Arcade Python: the learner's real Python program, paused between commands
// (runtimes/aarcade-python.cjs). Setup progress streams as aarcade:output.
const aarcadeEmit = (payload) => mainWindow?.webContents.send('aarcade:output', payload)
ipcMain.handle('aarcade:status', () => aarcadePython.status(app))
ipcMain.handle('aarcade:setup', () => aarcadePython.setup(app, aarcadeEmit))
ipcMain.handle('aarcade:send', (_event, command) => aarcadePython.send(app, command))
ipcMain.handle('aarcade:restart', () => aarcadePython.restart())

ipcMain.handle('desktop:run-python-script', async (_event, code) => {
  const emit = (payload) => mainWindow?.webContents.send('desktop:script-output', payload)
  return pythonRuntime.runScript(app, code, emit)
})

// Generic run path for the compile-and-run-to-completion languages
// (C/C++, Common Lisp, Java, .NET) — python keeps its own dedicated
// runPythonScript handler above since PySide6 needs a detached, long-lived
// GUI process rather than a run-to-completion one.
ipcMain.handle('desktop:run-code', async (_event, runtime, code) => {
  const mod = RUNTIMES[runtime]
  if (!mod || !mod.runCode) return { ok: false, reason: `No runnable runtime: ${runtime}` }
  const emit = (payload) => mainWindow?.webContents.send('desktop:script-output', payload)
  return mod.runCode(app, code, emit)
})

// Builds and runs a multi-file lesson project (see dotnet.cjs runProject):
// spec.mode 'test' runs the lesson's tests, 'launch' opens the real app window.
ipcMain.handle('desktop:run-project', async (_event, runtime, spec) => {
  const mod = RUNTIMES[runtime]
  if (!mod || !mod.runProject) return { ok: false, reason: `No project support for runtime: ${runtime}` }
  const emit = (payload) => mainWindow?.webContents.send('desktop:script-output', payload)
  return mod.runProject(app, spec, emit)
})

// Stops one run by id (used for run timeouts, e.g. an infinite loop in a
// lesson challenge). Run ids are unique across runtimes.
ipcMain.handle('desktop:stop-run', async (_event, runId) => {
  if (projectFs.killProjectRun(runId)) return { ok: true }
  for (const mod of Object.values(RUNTIMES)) {
    if (mod.killRun?.(runId)) return { ok: true }
  }
  return { ok: false }
})

// ── End desktop-only language runtimes ──────────────────────────────────────

// ── Project filesystem (the Project Studio lab) ─────────────────────────────
// Real files in a folder the user explicitly picked. See project-fs.cjs for
// why this doesn't go through the backend's /api/dev-fs.

ipcMain.handle('project:pick', async (_event, scope) => projectFs.pickFolder(app, mainWindow, scope))
ipcMain.handle('project:get', async (_event, scope) => projectFs.getProject(app, scope))
ipcMain.handle('project:tree', async (_event, scope) => projectFs.tree(app, scope))
ipcMain.handle('project:read', async (_event, relPath, scope) => projectFs.readFile(app, relPath, scope))
ipcMain.handle('project:write', async (_event, relPath, content, scope) => projectFs.writeFile(app, relPath, content, scope))
ipcMain.handle('project:create', async (_event, relPath, scope) => projectFs.createFile(app, relPath, scope))
ipcMain.handle('project:mkdir', async (_event, relPath, scope) => projectFs.mkdir(app, relPath, scope))
ipcMain.handle('project:delete', async (_event, relPath, scope) => projectFs.remove(app, relPath, scope))
ipcMain.handle('project:delete-forever', async (_event, relPath, scope) => projectFs.removeForever(app, relPath, scope))
ipcMain.handle('project:reveal', async (_event, relPath, scope) => projectFs.reveal(app, relPath, scope))
ipcMain.handle('project:rename', async (_event, fromRel, toRel, scope) => projectFs.rename(app, fromRel, toRel, scope))

ipcMain.handle('project:run', async (_event, runtime, relPath, scope) => {
  const emit = (payload) => mainWindow?.webContents.send('desktop:script-output', payload)
  return projectFs.runProjectFile(app, RUNTIMES, runtime, relPath, emit, scope)
})

// Folders the app installed tools into, added to the PATH of terminals and step checks so the
// commands a lesson tells the learner to type find them (see terminal.cjs shellEnv).
async function learnerToolPaths() {
  return [
    await cppRuntime.toolchainBinDir(app).catch(() => null),
    await neovimRuntime.binDir(app).catch(() => null),
  ].filter(Boolean)
}

// A lesson step's checks (project-checks.cjs). Commands run with the same fresh PATH a new
// terminal gets, so a tool the learner just installed is found.
ipcMain.handle('project:check', async (_event, checks, scope) => {
  const { root } = await projectFs.getProject(app, scope)
  return projectChecks.runChecks(root, checks, { env: await terminal.shellEnv({ extraPath: await learnerToolPaths() }), evalInPage })
})

// Draft lessons from Documents\UpSkillOS Drafts (drafts.cjs).
ipcMain.handle('drafts:list', async () => drafts.list(app))
ipcMain.handle('drafts:open', async () => drafts.open(app))

// Private lessons: folders on this computer, each a course in Project Studio (private-lessons.cjs).
ipcMain.handle('private-lessons:list', async () => privateLessons.list(app))
ipcMain.handle('private-lessons:add', async () => privateLessons.add(app, dialog, mainWindow))
ipcMain.handle('private-lessons:remove', async (_event, id) => privateLessons.remove(app, id))
ipcMain.handle('private-lessons:open', async (_event, id) => privateLessons.open(app, id))

// A real terminal in the project folder (terminal.cjs).
const terminalOwners = new Set()
const nvimSessions = new Map() // terminal id of a Neovim editor pane -> { exe, address, root }
ipcMain.handle('terminal:start', async (event, opts) => {
  const { root } = await projectFs.getProject(app, opts?.projectKey)
  if (opts?.projectKey && !root) return { ok: false, reason: 'No project folder is open for this track' }
  const sender = event.sender
  const owner = sender.id
  // A reload or navigation to another page doesn't run the page's cleanup code, so close
  // that window's terminals here instead of leaving shells running unseen.
  if (!terminalOwners.has(owner)) {
    terminalOwners.add(owner)
    sender.on('did-start-navigation', (e, _url, isInPlace, isMainFrame) => {
      const sameDocument = e?.isSameDocument ?? isInPlace
      const mainFrame = e?.isMainFrame ?? isMainFrame
      if (mainFrame && !sameDocument) terminal.killOwner(owner)
    })
    sender.once('destroyed', () => { terminal.killOwner(owner); terminalOwners.delete(owner) })
  }
  const send = (channel, payload) => {
    if (channel === 'terminal:exit') nvimSessions.delete(payload.id)
    if (!sender.isDestroyed()) sender.send(channel, payload)
  }
  // opts.editor === 'nvim': the Neovim editor pane, opening opts.file (runtimes/neovim.cjs).
  // opts.shell === 'wsl:<distro>': a Linux shell in that WSL distro, started in the project
  // folder (runtimes/wsl.cjs); otherwise the platform's own shell (terminal.cjs).
  let command = null
  let session = null
  let shellLabel = null
  if (typeof opts?.shell === 'string' && opts.shell.startsWith('wsl:') && !opts?.editor) {
    const distro = opts.shell.slice(4)
    const wsl = await wslRuntime.getStatus()
    if (!wsl.distros.some((d) => d.name === distro && d.version === 2)) {
      return { ok: false, reason: `There is no WSL 2 distro named ${distro} on this computer. Choose PowerShell, or install it: ${wslRuntime.INSTALL_URL}` }
    }
    command = { file: 'wsl.exe', args: ['-d', distro, '--cd', root] }
    shellLabel = `${distro} (WSL)`
  }
  if (opts?.editor === 'nvim') {
    let file = null
    try { if (opts.file) file = projectFs.resolveInRoot(root, opts.file) } catch {}
    session = await neovimRuntime.sessionCommand(app, file)
    if (!session) return { ok: false, reason: 'Neovim is not installed' }
    command = { file: session.file, args: session.args }
  }
  const result = await terminal.start({ cwd: root, cols: opts?.cols, rows: opts?.rows, owner, extraPath: await learnerToolPaths(), command }, send)
  if (result.ok && session) nvimSessions.set(result.id, { exe: session.exe, address: session.address, root })
  if (result.ok && shellLabel) result.shell = shellLabel
  return result
})
// The shells the Terminal tab can open: on Windows, PowerShell and each WSL 2 distro. Empty
// elsewhere, where the login shell is the only choice. `wsl` is the WSL status, so the tab can
// say when WSL isn't installed.
ipcMain.handle('terminal:shells', async () => {
  if (process.platform !== 'win32') return { shells: [], wsl: null }
  const wsl = await wslRuntime.getStatus()
  const linux = wsl.distros.filter((d) => d.version === 2).map((d) => ({ id: `wsl:${d.name}`, label: `${d.name} (WSL)` }))
  return { shells: [{ id: 'powershell', label: 'PowerShell' }, ...linux], wsl }
})
ipcMain.on('terminal:write', (_event, id, data) => terminal.write(id, data))
ipcMain.on('terminal:resize', (_event, id, cols, rows) => terminal.resize(id, cols, rows))
ipcMain.on('terminal:kill', (_event, id) => { nvimSessions.delete(id); terminal.kill(id) })

// Driving a Neovim editor pane from outside: open a file, write all buffers, reload changed files.
ipcMain.handle('editor:nvim', async (_event, id, action, relPath) => {
  const session = nvimSessions.get(id)
  if (!session) return { ok: false, reason: 'That Neovim session has ended' }
  let expr
  if (action === 'open') {
    try { expr = neovimRuntime.EXPRS.open(projectFs.resolveInRoot(session.root, relPath)) }
    catch (e) { return { ok: false, reason: e.message } }
  } else if (action === 'writeAll' || action === 'checktime') {
    expr = neovimRuntime.EXPRS[action]()
  } else {
    return { ok: false, reason: `Unknown editor action: ${action}` }
  }
  return neovimRuntime.remoteExpr(session.exe, session.address, expr)
})

// ── End project filesystem ──────────────────────────────────────────────────

async function spawnBackend() {
  const backendScript = app.isPackaged
    ? path.join(process.resourcesPath, 'backend', 'server.mjs')
    : path.join(__dirname, '..', '..', 'backend', 'server.mjs')

  try {
    await fs.access(backendScript)
  } catch {
    return // backend not bundled — skip (dev-fs won't be available in packaged build)
  }

  const cfg = await loadContribConfig()
  // process.execPath is this app's own executable (UpSkillOS.exe once packaged), not Node:
  // ELECTRON_RUN_AS_NODE makes it run server.mjs as plain Node. Without it the "backend"
  // was a second copy of the whole app, which started its own backend, and so on.
  const env = { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
  if (cfg.repoPath) env.OPEN_CALC_RUNTIME_ROOT = cfg.repoPath
  if (cfg.githubToken) env.GITHUB_TOKEN = cfg.githubToken

  backendProc = spawn(process.execPath, [backendScript], {
    env,
    stdio: 'ignore',
    detached: false,
  })

  backendProc.on('error', () => {}) // silently absorb spawn errors
}

function restartBackend() {
  backendProc?.kill()
  backendProc = null
  spawnBackend()
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1100,
    minHeight: 720,
    show: false,
    backgroundColor: '#07111e',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      // Allow WebAssembly (needed by Pyodide) and WebGL (Three.js / D3)
      webSecurity: true,
    },
  })

  mainWindow.once('ready-to-show', () => mainWindow?.show())

  // If the renderer process crashes (OOM, GPU fault, etc.) show a recovery
  // dialog rather than silently leaving the user with a blank window.
  mainWindow.webContents.on('render-process-gone', (_event, details) => {
    if (details.reason === 'clean-exit') return
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'error',
      title: 'OpenCalc stopped responding',
      message: 'The app ran into a problem and needs to restart.',
      detail: `Reason: ${details.reason}\n\nTip: if this keeps happening, try closing other apps to free up memory — the AI Tutor and Python sandbox are memory-intensive features.`,
      buttons: ['Restart', 'Quit'],
      defaultId: 0,
    })
    if (choice === 0) {
      app.relaunch()
    }
    app.quit()
  })

  // Catch a frozen (but not yet crashed) renderer and offer to restart.
  mainWindow.on('unresponsive', () => {
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      title: 'OpenCalc is not responding',
      message: 'The app is not responding. This can happen when loading large AI models or running heavy Python computations.',
      buttons: ['Wait', 'Restart'],
      defaultId: 0,
    })
    if (choice === 1) {
      app.relaunch()
      app.quit()
    }
  })

  if (isDev) {
    const devPort = process.env.VITE_PORT ?? 5173
    mainWindow.loadURL(`http://localhost:${devPort}`)
  } else {
    mainWindow.loadURL('opencalc://app/index.html')
    watchFirstPage(mainWindow)
  }
}

// Newly fetched pages must draw the app's header within a minute; otherwise go back to the copy that worked.
async function watchFirstPage(window) {
  for (let i = 0; i < 60; i++) {
    await new Promise((r) => setTimeout(r, 1000))
    if (window.isDestroyed()) return
    const drawn = await Promise.race([
      window.webContents.executeJavaScript(`!!document.querySelector('#root header')`).catch(() => false),
      new Promise((r) => setTimeout(() => r(false), 1000)),
    ])
    if (drawn) { siteContent.confirm(); return }
  }
  if (!window.isDestroyed() && siteContent.revert()) window.loadURL('opencalc://app/index.html')
}

function resolveDistDir() {
  if (isDev) return path.resolve(__dirname, '..', '..', 'dist')
  return path.join(process.resourcesPath, 'dist')
}

function isVersionNewer(candidate, current) {
  const a = String(candidate || '').split('.').map(Number)
  const b = String(current || '').split('.').map(Number)
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] || 0) > (b[i] || 0)) return true
    if ((a[i] || 0) < (b[i] || 0)) return false
  }
  return false
}
