import { useGlobalTheme } from '../context/ThemeContext.jsx'
import { setupOpenCalcMonaco } from '../utils/monacoThemes.js'

/** The props that make a Monaco editor follow the learner's theme: `<Editor {...editorTheme} />`. */
export function useEditorTheme() {
  const { themeStyles, isDarkGlobal } = useGlobalTheme()
  return {
    theme: themeStyles?.monaco ?? (isDarkGlobal ? 'open-calc-dark' : 'open-calc-light'),
    beforeMount: setupOpenCalcMonaco,
  }
}
