// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { exampleDoc } from './example.js'
import { qualityLabDoc } from './example-quality-lab.js'
import { agentBrief, brdMarkdown, prdMarkdown } from './markdown.js'
import { diagramFor, docDiagrams, htmlDocument, withPictures } from './diagrams.jsx'

const blocks = md => [...md.matchAll(/```mermaid\n([\s\S]*?)\n```/g)].map(m => m[1])

describe('the diagrams in the documents', () => {
  it.each([['Pinecrest', exampleDoc], ['Quality Lab', qualityLabDoc]])('finds the drawing of every Mermaid block in %s', (_name, make) => {
    const d = make()
    const diagrams = docDiagrams(d)
    for (const md of [brdMarkdown(d), prdMarkdown(d), agentBrief(d)]) {
      for (const text of blocks(md)) expect(diagramFor(diagrams, text), text.slice(0, 40)).toBeTruthy()
    }
    expect(new Set(diagrams.map(g => g.key)).size).toBe(diagrams.length)
  })

  it('puts the future processes into the BRD as activity diagrams', () => {
    const brd = brdMarkdown(exampleDoc())
    expect(brd).toMatch(/### Future process: .+\n\n```mermaid\nflowchart TD/)
  })

  it('swaps each block for a picture link, keeping the Mermaid text folded when asked', () => {
    const d = exampleDoc()
    const diagrams = docDiagrams(d)
    const prd = prdMarkdown(d)
    const n = blocks(prd).length
    const word = withPictures(prd, diagrams, g => `${g.key}.png`)
    expect(blocks(word)).toEqual([])
    expect(word.match(/!\[[^\]]*\]\(\d\d-[a-z0-9-]+\.png\)/g)).toHaveLength(n)
    const md = withPictures(prd, diagrams, g => `diagrams/${g.key}.svg`, { source: true })
    expect(blocks(md)).toHaveLength(n)
    expect(md.match(/<details><summary>Mermaid text of this diagram<\/summary>/g)).toHaveLength(n)
  })

  it('writes one HTML file with the diagrams inside it', async () => {
    const d = exampleDoc()
    const prd = prdMarkdown(d)
    const drawn = docDiagrams(d).map(g => ({ ...g, svg: `<svg data-key="${g.key}"></svg>` }))
    const html = await htmlDocument(prd, drawn, 'Pinecrest: PRD')
    expect(html).toMatch(/^<!DOCTYPE html>/)
    expect(html).toContain('<title>Pinecrest: PRD</title>')
    expect(html.match(/<figure class="diagram"><svg data-key=/g)).toHaveLength(blocks(prd).length)
    expect(html).not.toContain('language-mermaid')
    expect(html).toContain('<table>')
  })
})
