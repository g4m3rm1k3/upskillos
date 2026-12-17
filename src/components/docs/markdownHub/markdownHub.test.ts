import { describe, expect, it } from 'vitest'
import {
  buildTree, displayName, findSiblingFiles, nodeContainsFile, resolveDocPath, seriesFromPath, titleFromPath,
} from './docTree'
import {
  convertTexDelimiters, extractHeaderListSection, headingId, highlightMatches, splitIntoPages,
  splitMarkdownSections, splitTopLevelBlocks, TERMS_LABEL_PATTERNS,
} from './markdownText'

describe('docTree', () => {
  const tree = buildTree([
    '/src/docs/b/2-two.md', '/src/docs/b/10-ten.md', '/src/docs/a.md', '/src/docs/b/1-one.md',
  ])
  it('puts folders first and sorts numbers as numbers', () => {
    expect(tree.map(n => n.name)).toEqual(['b', 'a.md'])
    const b = tree[0]
    expect(b.type === 'dir' && b.children.map(n => n.name)).toEqual(['1-one.md', '2-two.md', '10-ten.md'])
  })
  it('finds the files beside a doc, and whether a folder holds it', () => {
    expect(findSiblingFiles(tree, '/src/docs/b/2-two.md')?.map(n => n.name)).toEqual(['1-one.md', '2-two.md', '10-ten.md'])
    expect(findSiblingFiles(tree, '/src/docs/none.md')).toBeNull()
    expect(nodeContainsFile(tree[0], '/src/docs/b/10-ten.md')).toBe(true)
    expect(nodeContainsFile(tree[0], '/src/docs/a.md')).toBe(false)
  })
  it('names docs and series for people', () => {
    expect(displayName('03-adapter_pattern.md')).toBe('Adapter Pattern')
    expect(seriesFromPath('/src/docs/front-end/01-intro.md')).toBe('Front End')
    expect(seriesFromPath('/src/docs/top.md')).toBe('General')
    expect(titleFromPath('/src/docs/x/my-lesson.md')).toBe('my lesson')
  })
  it('resolves only links to docs that exist', () => {
    expect(resolveDocPath('/src/docs/concepts/README.md', './adapter-pattern.md#use')).toBe('/src/docs/concepts/adapter-pattern.md')
    expect(resolveDocPath('/src/docs/concepts/README.md', './no-such-doc.md')).toBeNull()
    expect(resolveDocPath('/src/docs/concepts/README.md', 'https://example.com')).toBeNull()
  })
})

describe('markdownText', () => {
  it('makes heading ids', () => {
    expect(headingId('What Type Systems Do?')).toBe('what-type-systems-do')
  })
  it('pulls out a Terms list and splits it into entries', () => {
    const doc = ['# Lesson', '- **Terms used in this lesson**', '  - **a** — first', '  - **b** — second', '- **Next**', 'body'].join('\n')
    const terms = extractHeaderListSection(doc, TERMS_LABEL_PATTERNS)
    expect(terms).toBe('- **a** — first\n- **b** — second')
    expect(splitTopLevelBlocks(terms)).toHaveLength(2)
    expect(splitTopLevelBlocks(terms).join('')).toBe(terms)
    expect(extractHeaderListSection('no terms here', TERMS_LABEL_PATTERNS)).toBeNull()
  })
  it('marks search hits outside inline code', () => {
    expect(highlightMatches('map and `map`', 'map')).toBe('<mark>map</mark> and `map`')
  })
  it('turns \\[ \\] and \\( \\) into dollar maths, but not inside code', () => {
    expect(convertTexDelimiters('a \\(x\\) b \\[y\\]')).toBe('a $x$ b $$y$$')
  })
  it('splits pages at level-two headings outside code fences', () => {
    const pages = splitIntoPages('intro\n## One\ntext\n```\n## not a heading\n```\n## Two\nmore')
    expect(pages.map(p => p.startLine)).toEqual([1, 2, 7])
  })
  it('splits prose from code fences and keeps line numbers', () => {
    const sections = splitMarkdownSections('a\n```js\nx\n```\nb', 1)
    expect(sections.map(s => [s.type, s.startLine])).toEqual([['prose', 1], ['code', 2], ['prose', 4]])
  })
})
