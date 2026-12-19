import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// A visualization is often made by copying another one. These parts are shared, so they are imported, not copied.
const visualizations = readdirSync('src/courses', { recursive: true })
  .map(file => file.replaceAll('\\', '/'))
  .filter(file => /\/viz\/.*\.jsx$/.test(file))
  .map(file => [file, readFileSync(`src/courses/${file}`, 'utf8')])

const filesWith = pattern => visualizations.filter(([, code]) => pattern.test(code)).map(([file]) => file)

describe('the code of the visualizations', () => {
  it('draws formulas with src/components/math/M.jsx, not with a KaTeX downloaded from a CDN', () => {
    expect(filesWith(/cdn[^'"]*katex|window\.katex/)).toEqual([])
  })

  it('shows deeper explanations and proofs with WhyPanel and SteppedProof from src/components/viz', () => {
    expect(filesWith(/(function|const) (WhyPanel|ProofStep)\b/)).toEqual([])
  })

  it('takes its pages, headings and boxes from src/components/viz/PagedViz.jsx', () => {
    expect(filesWith(/PAGES\.length|(function|const) (AhaBox|WarnBox|Heading|Para)\b/)).toEqual([])
  })

  it('reads light or dark with src/utils/useIsDark.js', () => {
    expect(filesWith(/function use(Is)?Dark\b|const use(Is)?Dark =/)).toEqual([])
  })

  // Only the frames of notebook cells have these names; on the page they give no colour at all.
  it('takes its colours from the --app- names, not from --color- names', () => {
    expect(filesWith(/var\(--(color|font)-/).filter(file => !file.endsWith('ScienceNotebook.jsx'))).toEqual([])
  })

  // In a JSX attribute a backslash needs no escape: t="\\alpha" is a line break and the word "alpha".
  it('writes one backslash in a formula that is a JSX attribute', () => {
    expect(filesWith(/\s(t|tex|math)="[^"]*\\\\[a-zA-Z][^"]*"/)).toEqual([])
  })
})
