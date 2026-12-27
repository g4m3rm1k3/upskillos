import { lazy } from 'react'

// Reference/lookup surfaces — the "look up the formula you saw 3 lessons ago"
// pages. These open full-screen as an overlay on top of whatever the user is
// already doing (a lesson, a lab, home) instead of navigating there, so
// closing one returns you to exactly where you were. Not added to the
// taskbar/window system on purpose — this is a lookup, not a destination.
//
// `selfChrome: true` means the component already renders its own full-height
// header + close button (it was built for this from the start, like
// GameRules) — ReferenceOverlay skips wrapping those in a generic header.
export const REFERENCE_ITEMS = [
  {
    key: 'style-a-page',
    label: 'Style a Page',
    desc: 'HTML and CSS for real page parts (hero, form, menu, table), each with a live preview.',
    emoji: '🎨',
    color: 'sky',
    Component: lazy(() => import('../pages/StyleAPagePage.jsx')),
  },
  {
    key: 'reference',
    label: 'Formula Atlas',
    desc: 'Maths and science formulas by subject, all searchable.',
    emoji: '📐',
    color: 'slate',
    Component: lazy(() => import('../pages/ReferencePage.jsx')),
  },
  {
    key: 'linear-algebra',
    label: 'Linear Algebra Reference',
    desc: 'The rules for vectors, matrices, determinants and eigenvalues in one place.',
    emoji: '∑',
    color: 'cyan',
    Component: lazy(() => import('../pages/LinearAlgebraReferencePage.jsx')),
  },
  {
    key: 'la-explorer',
    label: 'LA Concept Explorer',
    desc: 'Linear algebra ideas, and what each one depends on.',
    emoji: '🔍',
    color: 'violet',
    selfChrome: true,
    Component: lazy(() => import('../pages/LAConceptExplorerPage.jsx')),
  },
  {
    key: 'greek-letters',
    label: 'Greek Letters in Maths',
    desc: 'What each Greek letter is called, how to say it and what it usually means.',
    emoji: 'λ',
    color: 'amber',
    Component: lazy(() => import('../pages/GreekLettersReferencePage.jsx')),
  },
  {
    key: 'special-characters',
    label: 'Special Characters',
    desc: 'Find a symbol by name and copy it, with its HTML code and keyboard keys.',
    emoji: '⌘',
    color: 'teal',
    Component: lazy(() => import('../pages/SpecialCharactersPage.jsx')),
  },
  {
    key: 'bytes',
    label: 'Bytes and Text',
    desc: 'What a byte holds, the ASCII table, how UTF-8 works, and line endings.',
    emoji: '🔢',
    color: 'blue',
    Component: lazy(() => import('../pages/BytesReferencePage.jsx')),
  },
  {
    key: 'latex-notes',
    label: 'LaTeX Field Notes',
    desc: 'How to write formulas in LaTeX, by example.',
    emoji: '✎',
    color: 'indigo',
    selfChrome: true,
    Component: lazy(() => import('../pages/LatexFieldNotesPage.jsx')),
  },
  {
    key: 'regex-reference',
    label: 'Regex Reference',
    desc: 'Regular expression symbols, and what each one matches.',
    emoji: '🔤',
    color: 'red',
    Component: lazy(() => import('../pages/RegexReferencePage.jsx')),
  },
  {
    key: 'regex-explorer',
    label: 'Regex Concept Explorer',
    desc: 'Regular expression ideas, and what each one depends on.',
    emoji: '🧬',
    color: 'red',
    selfChrome: true,
    Component: lazy(() => import('../pages/RegexConceptExplorerPage.jsx')),
  },
  {
    key: 'eng-math',
    label: 'Engineering Mathematics',
    desc: 'The maths engineers use, explained with moving pictures.',
    emoji: '∫',
    color: 'indigo',
    Component: lazy(() => import('../pages/EngMathPage.jsx')),
  },
  {
    key: 'universal-calc',
    label: 'Universal Calc',
    desc: 'Type a function and see its derivative or integral worked out, rule by rule.',
    emoji: '🧮',
    color: 'emerald',
    Component: lazy(() => import('../labs/universal-calc/UniversalCalcPage.jsx')),
  },
  {
    key: 'game-rules',
    label: 'Game Reference',
    desc: 'The rules of card and dice games, with pictures of the hands.',
    emoji: '♠️',
    color: 'rose',
    selfChrome: true,
    Component: lazy(() => import('../games/GameRules.jsx')),
  },
]

export function getReferenceItem(key) {
  return REFERENCE_ITEMS.find((i) => i.key === key) ?? null
}
