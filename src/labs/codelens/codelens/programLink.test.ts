import { describe, expect, it } from 'vitest'
import { FILE_ACCEPT, MAX_LINK_CODE, languageOf, languageOfFile, programLink, readProgramLink } from './programLink'

describe('languageOf', () => {
  it('knows each language by its id and the names people write', () => {
    expect(languageOf('cs')).toBe('cs')
    expect(languageOf('CSharp')).toBe('cs')
    expect(languageOf('c#')).toBe('cs')
    expect(languageOf('python')).toBe('py')
    expect(languageOf('c++')).toBe('cpp')
    expect(languageOf(' TypeScript ')).toBe('ts')
  })

  it('says null for a language it does not know, or none', () => {
    expect(languageOf('cobol')).toBeNull()
    expect(languageOf('')).toBeNull()
    expect(languageOf(null)).toBeNull()
  })
})

describe('languageOfFile', () => {
  it('reads the language from the extension, whatever its case', () => {
    expect(languageOfFile('offsets.cs')).toBe('cs')
    expect(languageOfFile('main.PY')).toBe('py')
    expect(languageOfFile('lib/util.mjs')).toBe('js')
    expect(languageOfFile('vec.hpp')).toBe('cpp')
    expect(languageOfFile('my.file.name.ts')).toBe('ts')
  })

  it('says null for files it cannot trace', () => {
    expect(languageOfFile('notes.txt')).toBeNull()
    expect(languageOfFile('Makefile')).toBeNull()
  })

  it('offers every extension it reads in the picker', () => {
    for (const ext of ['.cs', '.py', '.ts', '.js', '.cpp', '.c', '.go']) expect(FILE_ACCEPT.split(',')).toContain(ext)
  })
})

describe('a program link', () => {
  const code = 'var hole = new Point(20, 15, 0);\nConsole.WriteLine($"{hole} & more");\n'

  it('carries the program there and back unchanged: newlines, quotes, braces, & and #', () => {
    const made = programLink('https://example.org/app/', { code: code + '// #1 50% ?x=y', lang: 'cs' })
    if (!('link' in made)) throw new Error(made.error)
    expect(made.link.startsWith('https://example.org/app/#/codelens?')).toBe(true)
    const query = made.link.slice(made.link.indexOf('?'))
    expect(readProgramLink(query)).toEqual({ code: code + '// #1 50% ?x=y', lang: 'cs' })
  })

  it('replaces whatever route the page was on', () => {
    const made = programLink('https://example.org/#/lab/other?x=1', { code: 'print(1)', lang: 'py' })
    expect('link' in made && made.link).toBe('https://example.org/#/codelens?lang=py&code=print%281%29')
  })

  it('is refused for a program too long to share as a link', () => {
    const made = programLink('https://example.org/', { code: 'x'.repeat(MAX_LINK_CODE + 1), lang: 'js' })
    expect('error' in made && made.error).toMatch(/too long for a link/)
  })

  it('reads as nothing when there is no code', () => {
    expect(readProgramLink('')).toBeNull()
    expect(readProgramLink('?lang=cs')).toBeNull()
  })

  it('falls back to JavaScript for a missing or unknown language', () => {
    expect(readProgramLink('?code=1%2B1')).toEqual({ code: '1+1', lang: 'js' })
    expect(readProgramLink('?lang=cobol&code=x')).toEqual({ code: 'x', lang: 'js' })
  })

  it('keeps no more than the link limit, even from a hand-made link', () => {
    const read = readProgramLink(`?code=${'y'.repeat(MAX_LINK_CODE + 50)}`)
    expect(read?.code.length).toBe(MAX_LINK_CODE)
  })
})
