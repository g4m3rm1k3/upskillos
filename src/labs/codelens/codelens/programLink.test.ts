import { createHash } from 'node:crypto'
import { deflateSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { LINK_DICTIONARIES_V1 } from './linkDictionaries'
import {
  CHAT_MESSAGE_LIMIT, FILE_ACCEPT, MAX_CODE_BYTES, MAX_LINK_LENGTH,
  languageOf, languageOfFile, packProgram, programLink, readProgramLink, unpackProgram,
} from './programLink'

// Text that doesn't compress: a seeded pseudo-random run of printable characters.
const noiseOf = (length: number) => {
  let seed = 12345
  return Array.from({ length }, () => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0
    return String.fromCharCode(33 + ((seed >>> 16) % 90))
  }).join('')
}
const query = (link: string) => link.slice(link.indexOf('?'))
const linkFor = (code: string, lang: Parameters<typeof packProgram>[0]['lang']) => {
  const made = programLink('https://example.org/app/', { code, lang })
  if ('error' in made) throw new Error(made.error)
  return made
}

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

describe('a packed link (what Copy link makes)', () => {
  const awkward = 'var s = "café ✓ 😀 #1 & 50% ?x=y+z";\r\nConsole.WriteLine($"{s}");\n\t// tabs, CRLF and a last line with no newline'

  it('carries any program there and back exactly: accents, emoji, #, &, %, +, CRLF and tabs', () => {
    const { link } = linkFor(awkward, 'cs')
    expect(readProgramLink(query(link))).toEqual({ code: awkward, lang: 'cs' })
  })

  it('round-trips in every language, with that language\'s own dictionary', () => {
    for (const lang of Object.keys(LINK_DICTIONARIES_V1) as (keyof typeof LINK_DICTIONARIES_V1)[]) {
      const code = `// ${lang}\n${LINK_DICTIONARIES_V1[lang].slice(-80)}\nend`
      expect(readProgramLink(query(linkFor(code, lang).link))).toEqual({ code, lang })
    }
  })

  it('uses only characters no URL or chat app escapes after the language', () => {
    const { link } = linkFor(awkward, 'cs')
    expect(link).toMatch(/^https:\/\/example\.org\/app\/#\/codelens\?lang=cs&z=[A-Za-z0-9_-]+$/)
  })

  it('replaces whatever route the page was on', () => {
    const made = programLink('https://example.org/#/lab/other?x=1', { code: 'print(1)', lang: 'py' })
    expect('link' in made && made.link.startsWith('https://example.org/#/codelens?lang=py&z=')).toBe(true)
  })

  it('is well under half the length of the same program as plain text', () => {
    const code = Array.from({ length: 30 }, (_, i) => `Console.WriteLine($"step {i}: {Math.Sqrt(${i})}");`).join('\n')
    const plain = new URLSearchParams({ lang: 'cs', code }).toString().length
    expect(packProgram({ code, lang: 'cs' }).length).toBeLessThan(plain * 0.45)
  })

  it('says when the link is longer than a chat message holds, and not when it is short', () => {
    expect(linkFor('print(1)', 'py').note).toBeNull()
    const made = linkFor(noiseOf(3000), 'py')
    expect(made.link.length).toBeGreaterThan(CHAT_MESSAGE_LIMIT)
    expect(made.note).toMatch(/more than a chat message holds/)
  })

  it('is refused for a program too long to share as a link', () => {
    const made = programLink('https://example.org/', { code: noiseOf(40_000), lang: 'js' })
    expect('error' in made && made.error).toMatch(/too long for a link/)
  })
})

describe('the packed format stays readable forever', () => {
  // Links already shared hold only what differs from these dictionaries. If one of these fails, a
  // dictionary or the format was changed: put it back, and make a new format (z2) instead.
  it('decodes links made with the first format, byte for byte', () => {
    expect(readProgramLink('?lang=cs&z=A3kmA2gE0AOgYAgApX4NIwMdBUNTHQUDrFaAlAMluKBRCdECDfQIHVjwR8JZUUDFAA')).toEqual({
      lang: 'cs', code: 'var hole = new Point(20, 15, 0);\nConsole.WriteLine(hole);\n\nrecord Point(double X, double Y, double Z);\n',
    })
    expect(readProgramLink('?lang=py&z=A4VCSX5JYo5GRbEmRAYaBMWluSAxLi6I3yGKoo11FEx0FExjNTUVFJQVDI10gKkk7fBKhUdzJnMBAA')).toEqual({
      lang: 'py', code: 'def total(xs):\n    return sum(xs)\n\nprint(total([3, 4, 5]))  # 12, café ✓\n',
    })
  })

  it('keeps every dictionary exactly as it was', () => {
    const fingerprints = Object.fromEntries(Object.entries(LINK_DICTIONARIES_V1).map(([lang, text]) => [lang, createHash('sha256').update(text).digest('hex').slice(0, 16)]))
    expect(fingerprints).toEqual({
      js: '5918cac174b64576', ts: '4bb77fb20a276ea4', py: '9c75507837c41cf8', cs: '7c6891d16efe342c',
      cpp: '7dd00a2c17a972e8', c: '93317b139b1fa600', go: '0c821532d26ccec1',
    })
  })
})

describe('a link that cannot be read', () => {
  it('says a damaged or cut-short link is damaged, instead of filling the editor with garbage', () => {
    const { link } = linkFor('for (let i = 0; i < 10; i++) console.log(i)\n'.repeat(5), 'js')
    for (const bad of [query(link).slice(0, -12), '?lang=js&z=not*base64', '?lang=js&z=AAAAAAAAAAAA'])
      expect(readProgramLink(bad)).toEqual({ error: expect.stringMatching(/damaged or cut short/) })
  })

  it('says so when it was read with the wrong language (its dictionary)', () => {
    const { link } = linkFor('Console.WriteLine("this was C#, read as Python");\n', 'cs')
    const asPython = readProgramLink(query(link).replace('lang=cs', 'lang=py'))
    expect(asPython).not.toEqual({ code: 'Console.WriteLine("this was C#, read as Python");\n', lang: 'py' })
  })

  it('stops a link that unpacks to too much (a "zip bomb") without unpacking it all', () => {
    const bomb = deflateSync(new Uint8Array(50_000_000).fill(32), { level: 9, dictionary: new TextEncoder().encode(LINK_DICTIONARIES_V1.js) })
    const packed = Buffer.from(bomb).toString('base64url')
    expect(packed.length).toBeLessThan(MAX_LINK_LENGTH * 3)
    const started = Date.now()
    expect(unpackProgram(packed.slice(0, MAX_LINK_LENGTH), 'js')).toHaveProperty('error')
    // Small enough to fit a link, big enough to unpack past the limit.
    const small = Buffer.from(deflateSync(new Uint8Array(MAX_CODE_BYTES * 4).fill(32), { level: 9, dictionary: new TextEncoder().encode(LINK_DICTIONARIES_V1.js) })).toString('base64url')
    expect(unpackProgram(small, 'js')).toEqual({ error: expect.stringMatching(/larger than CodeLens opens from a link/) })
    expect(Date.now() - started).toBeLessThan(2000)
  })

  it('needs its language: a packed program was packed with that language\'s dictionary', () => {
    expect(readProgramLink('?z=A3kmA2gE0AOgYAgApX4N')).toEqual({ error: expect.stringMatching(/which language/) })
  })
})

describe('a plain link (written by hand)', () => {
  it('is still read', () => {
    expect(readProgramLink('?lang=python&code=print(1%2B1)')).toEqual({ code: 'print(1+1)', lang: 'py' })
  })

  it('reads as nothing when there is no code', () => {
    expect(readProgramLink('')).toBeNull()
    expect(readProgramLink('?lang=cs')).toBeNull()
  })

  it('falls back to JavaScript for a missing or unknown language', () => {
    expect(readProgramLink('?code=1%2B1')).toEqual({ code: '1+1', lang: 'js' })
    expect(readProgramLink('?lang=cobol&code=x')).toEqual({ code: 'x', lang: 'js' })
  })

  it('keeps no more than the limit', () => {
    const read = readProgramLink(`?code=${'y'.repeat(MAX_CODE_BYTES + 50)}`)
    expect(read && 'code' in read && read.code.length).toBe(MAX_CODE_BYTES)
  })
})
