import { useEffect, useState } from 'react'
import { loader } from '@monaco-editor/react'
import { useEditorTheme } from '../../../hooks/useEditorTheme.js'

const LANGUAGE = { html: 'html', css: 'css', js: 'javascript' }

/** What a piece of code is written in, when nobody says. */
export const fileFor = code => (/^\s*</.test(code) ? 'html' : /^\s*[.#:*[@\w][^\n(]*\{|^\s*[\w-]+:\s[^\n]*;/.test(code) && !/=>|\b(const|let|for|if|function|async)\b/.test(code) ? 'css' : 'js')

/** Code in the same colors as the editor. Until the editor has loaded, or if it can't, it is plain text. */
export default function Colored({ code, file = fileFor(code) }) {
  const { theme, beforeMount } = useEditorTheme()
  const [html, setHtml] = useState(null)
  useEffect(() => {
    let current = true
    // A CSS line on its own is only understood inside a rule, so give it one and take it off again.
    const bare = file === 'css' && !code.includes('{')
    const loading = loader.init()
    loading.then(async monaco => {
      beforeMount(monaco)
      monaco.editor.setTheme(theme)
      const lines = (await monaco.editor.colorize(bare ? `a {\n${code}\n}` : code, LANGUAGE[file], { tabSize: 2 })).split('<br/>')
      const own = bare ? lines.slice(1, 1 + code.split('\n').length) : lines.slice(0, code.split('\n').length)
      if (current) setHtml({ code, text: own.join('\n').replace(/&#160;|\u00a0/g, ' ') })
    }).catch(() => { /* plain text is fine */ })
    return () => { current = false }
  }, [code, file, theme, beforeMount])
  // colorize escapes the code itself; the only tags in it are its own spans.
  return html?.code === code ? <span dangerouslySetInnerHTML={{ __html: html.text }} /> : <span>{code}</span>
}
