import { globSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// Tailwind ignores a colour class whose shade doesn't exist, such as `text-slate-` or
// `bg-blue-900/300`, so the text or background quietly has no colour at all.
const HUES = 'slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose'
const COLOUR_CLASS = new RegExp(`(?<![\\w-])(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:${HUES})-([\\w/]*)(?=[\\s"'\`])`, 'g')
const SHADE = /^(?:50|[1-9]00|950)(?:\/(?:\d{1,2}|100))?$/

it('names only colour shades that Tailwind has', () => {
  const wrong = globSync('src/**/*.{jsx,tsx}').flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(COLOUR_CLASS)]
      .filter(([, shade]) => !SHADE.test(shade))
      .map(([name]) => `${file}: ${name}`))
  expect(wrong).toEqual([])
})
