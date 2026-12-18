// The difference between two versions of a lesson file.

import { DiffEditor } from '@monaco-editor/react'
import { useEffect, useRef } from 'react'
import { useIsDark } from '../../hooks/useIsDark.js'

const OPTIONS = { readOnly: true, minimap: { enabled: false }, fontSize: 12, wordWrap: 'on', scrollBeyondLastLine: false, hideUnchangedRegions: { enabled: true } }

/** The wrapper disposes the two texts while the editor still shows them, which throws. This lets go of them first. */
function disposeTexts(editor) {
  const texts = editor.getModel()
  editor.setModel(null)
  texts?.original.dispose()
  texts?.modified.dispose()
}

export default function ChangedLines({ before, after }) {
  const isDark = useIsDark()
  const editor = useRef(null)
  useEffect(() => () => { if (editor.current) disposeTexts(editor.current) }, [])

  return (
    <DiffEditor
      original={before} modified={after} language="javascript" options={OPTIONS} theme={isDark ? 'vs-dark' : 'light'}
      onMount={mounted => { editor.current = mounted }}
      keepCurrentOriginalModel keepCurrentModifiedModel
    />
  )
}
