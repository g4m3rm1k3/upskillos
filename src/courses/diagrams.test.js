import { globSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

// A browser shows a broken picture for an SVG that is not valid XML. The mistake that gets
// into hand-edited diagrams is writing an attribute twice on one element.
it('names each attribute once on every element of a diagram', () => {
  const wrong = globSync('src/courses/*/diagrams/*.svg').flatMap((file) =>
    [...readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<\w[^>]*>/g)].flatMap(([tag]) => {
      const names = [...tag.matchAll(/\s([\w:-]+)\s*=\s*(?:"[^"]*"|'[^']*')/g)].map(([, name]) => name)
      return new Set(names).size < names.length ? [`${file}: ${tag}`] : []
    }))
  expect(wrong).toEqual([])
})

// Diagrams stand in the page itself, so a <style> in one would restyle every other diagram, and a
// fixed colour would be unreadable in half of the themes.
it('takes its colours from the theme', () => {
  const wrong = globSync('src/courses/*/diagrams/*.svg').filter((file) => {
    const code = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '')
    return /<style|(?:fill|stroke|stop-color)="(?!none|transparent|url\(|var\(--app-|color-mix\(in srgb, var\(--app-)/.test(code)
  })
  expect(wrong).toEqual([])
})
