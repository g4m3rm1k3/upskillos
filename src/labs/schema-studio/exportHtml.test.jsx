import { describe, expect, it } from 'vitest'
import { markdownToHtml } from './exportHtml.jsx'

describe('a design document as HTML', () => {
  const md = '# Riverbend\n\n![ERD](images/erd_draft.png)\n\n| Table | Rows |\n|---|---|\n| member | 3 |\n\n![Missing](images/none.png)\n\n```mermaid\nflowchart TD\n  a --> b\n```\n\n```sql\nSELECT 1;\n```\n'

  it('puts each diagram it has inside the page as an SVG figure', async () => {
    const html = await markdownToHtml(md, { title: 'Riverbend <db>', svgs: { 'images/erd_draft.png': '<svg data-x="erd"></svg>' } })
    expect(html).toMatch(/^<!DOCTYPE html>/)
    expect(html).toContain('<title>Riverbend &lt;db&gt;</title>')
    expect(html).toContain('<figure class="diagram"><svg data-x="erd"></svg></figure>')
    expect(html).not.toMatch(/<p><figure/)
    // An image it has no drawing for stays a link; the table is a table.
    expect(html).toContain('<img src="images/none.png" alt="Missing"/>')
    expect(html).toContain('<table>')
  })

  it('draws a Mermaid block it knows, and leaves other code as code', async () => {
    const html = await markdownToHtml(md, { mermaid: text => (text.startsWith('flowchart') ? '<svg data-x="flow"></svg>' : null) })
    expect(html).toContain('<figure class="diagram"><svg data-x="flow"></svg></figure>')
    expect(html).toContain('SELECT 1;')
    expect(html).not.toContain('language-mermaid')
  })
})
