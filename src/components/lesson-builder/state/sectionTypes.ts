/**
 * Every kind of section the builder can edit, in the order a lesson page shows them.
 *
 * This is the only list of them: the palette, the canvas and the lesson map all read it.
 */

export type SectionType =
  | 'intuition' | 'semantics' | 'math' | 'rigor' | 'walkthroughs'
  | 'examples' | 'challenges' | 'python' | 'spiral' | 'assessment' | 'quiz'
  | 'misconceptions' | 'transferPrompts' | 'debugging' | 'mastery'

export interface SectionInfo {
  type: SectionType
  label: string
  icon: string
  description: string
}

export const SECTION_TYPES: SectionInfo[] = [
  { type: 'intuition', label: 'Intuition', icon: '🧠', description: 'The core idea in plain words, with pictures and visualizations' },
  { type: 'semantics', label: 'Semantics', icon: '🔣', description: 'What each symbol means, and rules of thumb' },
  { type: 'math', label: 'Math', icon: '📐', description: 'The formal statement, with equations' },
  { type: 'rigor', label: 'Rigor', icon: '∴', description: 'The proof or derivation' },
  { type: 'walkthroughs', label: 'Walkthroughs', icon: '🚶', description: 'Guided problems, one step at a time' },
  { type: 'examples', label: 'Examples', icon: '✏️', description: 'Worked examples with solutions' },
  { type: 'challenges', label: 'Challenges', icon: '🎯', description: 'Practice problems with a hint and an answer' },
  { type: 'python', label: 'Python', icon: '🐍', description: 'A Python notebook the learner can run' },
  { type: 'spiral', label: 'Spiral', icon: '🌀', description: 'What to go back to, and where this leads' },
  { type: 'assessment', label: 'Assessment', icon: '📋', description: 'Questions to check understanding' },
  { type: 'quiz', label: 'Quiz', icon: '🧪', description: 'A quiz at the end of the lesson' },
  { type: 'misconceptions', label: 'Misconceptions', icon: '⚠️', description: 'Common wrong beliefs, and what is true instead' },
  { type: 'transferPrompts', label: 'Transfer Prompts', icon: '🚀', description: 'Unfamiliar situations to apply the idea to' },
  { type: 'debugging', label: 'Debugging', icon: '🐛', description: 'Common errors, their causes and their fixes' },
  { type: 'mastery', label: 'Mastery', icon: '🎓', description: 'What the learner should be able to do by the end' },
]

const BY_TYPE = new Map(SECTION_TYPES.map(info => [info.type as string, info]))

export function sectionInfo(type: string): SectionInfo {
  const info = BY_TYPE.get(type)
  if (!info) throw new Error(`The builder has no section type "${type}"`)
  return info
}

/** Sections whose content is a plain list, stored in the lesson under the section's own name. */
export const LIST_SECTIONS: SectionType[] = [
  'walkthroughs', 'examples', 'challenges', 'quiz', 'misconceptions', 'transferPrompts', 'debugging',
]

/** The places a lesson may keep its Python notebook. New lessons use the first. */
export const PYTHON_KEYS = ['python', 'PythonNotebook', 'notebooks', 'pythonLab'] as const
export type PythonKey = (typeof PYTHON_KEYS)[number]
