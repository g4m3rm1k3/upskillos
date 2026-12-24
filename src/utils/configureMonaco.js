// @monaco-editor/react otherwise loads Monaco from jsDelivr at runtime.
// Bundle the already-installed editor and workers so every editor continues
// to work when a CDN is slow, blocked, or offline.
import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === 'json') return new jsonWorker()
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker()
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker()
    if (label === 'typescript' || label === 'javascript') return new tsWorker()
    return new editorWorker()
  },
}

loader.config({ monaco })

// Monaco 0.55 types through the browser's EditContext API by default. That path shows no focus
// ring and leaves the editor out of the accessibility tree, so keyboard and screen-reader users
// can't find it. Every editor here defaults to the hidden <textarea> input instead, which screen
// readers support; an editor can still pass editContext: true itself.
for (const name of ['create', 'createDiffEditor']) {
  const original = monaco.editor[name]
  monaco.editor[name] = (element, options, override) => original(element, { editContext: false, ...options }, override)
}
