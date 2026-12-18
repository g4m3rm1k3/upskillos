import { describe, expect, it } from 'vitest'
import { GLOSSARY_ORDER, glossary, glossaryEntries, splitObjectIds } from './glossary'
import { describedKind, describedValue, isDescribedValue } from './describedValue'

describe('glossary', () => {
  it('lists every word once, each with a short meaning', () => {
    expect(new Set(GLOSSARY_ORDER).size).toBe(GLOSSARY_ORDER.length)
    for (const lang of ['py', 'js', 'c']) {
      for (const entry of glossaryEntries(lang)) {
        expect(entry.short.length).toBeGreaterThan(10)
        expect(entry.term).toBeTruthy()
      }
    }
  })

  it('speaks Python to Python: None, the module, objects on the heap', () => {
    expect(glossary('returns', 'py').short).toContain('None')
    expect(glossary('returns', 'js').short).toContain('undefined')
    expect(glossary('global', 'py').short).toContain('module')
    expect(glossary('heap', 'py').more).toContain('every value is an object')
    expect(glossary('value-kind', 'py').short).toContain('True or False')
  })

  it('gives the big ideas an example in Python', () => {
    for (const id of ['call-stack', 'frame', 'heap', 'scope-chain', 'closure'] as const) {
      expect(glossary(id, 'py').example).toBeTruthy()
    }
  })

  it('finds object numbers in text, so each can be explained', () => {
    expect(splitObjectIds('AppController #1 and LoginView #14')).toEqual([
      { text: 'AppController ', id: false }, { text: '#1', id: true },
      { text: ' and LoginView ', id: false }, { text: '#14', id: true },
    ])
    expect(splitObjectIds('no numbers')).toEqual([{ text: 'no numbers', id: false }])
    expect(splitObjectIds('')).toEqual([{ text: '', id: false }])
  })
})

describe('described values', () => {
  it('reads the tracer\'s bracketed descriptions the way a person says them', () => {
    expect(describedValue('[Function: sign_in]')).toBe('function sign_in')
    expect(describedValue('[Class: AppController]')).toBe('class AppController')
    expect(describedValue('[Module: db]')).toBe('module db')
    expect(describedValue('[Object: Tk widget]')).toBe('Tk widget')
    expect(describedValue("[Object: StringVar('a]b')]")).toBe("StringVar('a]b')")
    expect(describedValue('plain text')).toBe('plain text')
  })

  it('tells them apart from text, for the type badge', () => {
    expect(isDescribedValue('[Class: X]')).toBe(true)
    expect(isDescribedValue('[1, 2]')).toBe(false)
    expect(isDescribedValue(3)).toBe(false)
    expect(describedKind('[Function: f]')).toBe('func')
    expect(describedKind('[Object: cursor]')).toBe('object')
    expect(describedKind('hello')).toBeNull()
  })
})
