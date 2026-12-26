import { describe, expect, it } from 'vitest'
import { buildReactPreview, prepareReactSource, transpileJSX } from './reactRuntime'
import { buildJSXTestDocumentFor } from './testRunner'
import { parseLesson } from './parser'

describe('React in lessons', () => {
  it('turns real-file imports and exports into code that runs against the React globals', () => {
    const src = [
      "import React, { useState, useEffect as useFx } from 'react'",
      "import { createRoot } from 'react-dom/client'",
      "import './App.css'",
      "import { thing } from './thing'",
      'export default function App() { return null }',
      'export const x = 1',
      'export function helper() {}',
      'export default App;',
    ].join('\n')
    const out = prepareReactSource(src)
    expect(out).toContain('const { useState, useEffect: useFx } = React;')
    expect(out).toContain('const { createRoot } = ReactDOM;')
    expect(out).not.toMatch(/^\s*import\b/m)
    expect(out).toContain("// (import from './thing' left out)")
    expect(out).toContain('function App() { return null }')
    expect(out).toContain('const x = 1')
    expect(out).not.toMatch(/\bexport\b/)
  })

  it('transpiles JSX to React.createElement, and multi-line imports too', async () => {
    const js = await transpileJSX("import {\n  useState,\n  useRef,\n} from 'react'\nconst el = <p className=\"a\">{1}</p>")
    expect(js).toContain('React.createElement("p"')
    expect(js).toContain('const {\n  useState,\n  useRef\n} = React;')
  })

  it('a graded document transpiles the test lines with the code, and carries the helpers', async () => {
    const doc = await buildJSXTestDocumentFor('function Hi() { return <b>hi</b> }', 'const c = render(<Hi />)\nawait settle()\nassert textOf(c) === "hi"')
    expect(doc).toContain('React.createElement(Hi')
    expect(doc).toContain('function render(element)')
    expect(doc).toContain('function typeInto(input, value)')
    expect(doc).toContain('function rerender(container, element)')
    expect(doc).toContain('function useFakeTimers()')
    expect(doc).toContain('function act(fn)')
    expect(doc).toContain('await settle()')
    expect(doc).toContain('(async function () {')
    expect(doc).toContain('react-dom@18.3.1/umd/react-dom.development.js')
  })

  it('a preview mounts App unless the code renders something itself', async () => {
    expect(await buildReactPreview('function App() { return <p>x</p> }')).toContain('render(React.createElement(App))')
    expect(await buildReactPreview("function App() { return null }\ncreateRoot(document.getElementById('root')).render(<App />)")).not.toContain('render(React.createElement(App));')
    expect(await buildReactPreview('const = ;')).toContain('JSX error:')
  })

  it('a jsx fence is a runnable example, and a challenge after it is graded as jsx', () => {
    const lesson = parseLesson('---\nlevel: 0\ntitle: T\nlang: jsx\n---\n# T\n\n## Step\n\n```jsx\nfunction App() { return <p>hi</p> }\n```\n\n## Challenge: c\n\n```challenge\nfunction A() {}\n```\n\n```test\nassert true\n```\n')
    expect(lesson.steps[0].examples[0].lang).toBe('jsx')
    expect(lesson.steps[1].challenge?.lang).toBe('jsx')
  })
})
