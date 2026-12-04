// MATLAB compatibility ratchet.
// Every probe in matlabProbes.ts runs on its own. Probes in KNOWN_GAPS must
// still fail (so a fix forces its removal from the list); every other probe
// must pass. Findings and the plan: docs/unify/openmat-findings.md.
// RECORD_PROBES=1 prints each probe's status and first error line.
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { executeScript } from '../index.js'
import { PROBES } from './matlabProbes.js'

const here = dirname(fileURLToPath(import.meta.url))
const project = join(here, 'fixtures', 'bracket-project')

export const KNOWN_GAPS = new Set<string>([
])

function runProbe(source: string, check: (r: any) => void): string | null {
  try {
    check(executeScript(source))
    return null
  } catch (e: any) {
    return String(e?.message ?? e).split('\n').filter(l => !/^(Line \d+|Source:|Normalized:)/.test(l))[0] ?? 'error'
  }
}

describe('MATLAB probes', () => {
  if (process.env.RECORD_PROBES) {
    it('records', () => {
      for (const p of PROBES) {
        const err = runProbe(p.source, p.check)
        console.log(`${err ? 'FAIL' : 'pass'}\t${p.id}\t${err ?? ''}`.slice(0, 220))
      }
    })
    return
  }
  for (const p of PROBES) {
    if (KNOWN_GAPS.has(p.id)) {
      it(`gap still open: ${p.id} (${p.feature})`, () => {
        expect(runProbe(p.source, p.check), 'this gap is fixed: remove it from KNOWN_GAPS').not.toBeNull()
      })
    } else {
      it(`${p.id} (${p.feature})`, () => {
        expect(runProbe(p.source, p.check)).toBeNull()
      })
    }
  }
})

describe('bracket project (multi-file)', () => {
  const read = (rel: string) => readFileSync(join(project, rel), 'utf8')
  const main = read('main_analysis.m')
  const files: Record<string, string> = { 'data/load_cases.csv': read('data/load_cases.csv') }
  for (const f of readdirSync(join(project, 'lib'))) files[`lib/${f}`] = read(join('lib', f))

  it('runs the main script with its function files and data, and gets the hand-computed answers', () => {
    const r = executeScript(main, { files, fileName: 'main_analysis.m' }) as any
    const v = (name: string) => r.workspace.find((w: any) => w.name === name)?.value
    expect(r.output).toContain('Material: Al6061, E = 68.9 GPa, Sy = 276 MPa')
    // safety factors: Sy / (M c / I) with I = b h^3 / 12
    const sf = (v('results') as number[][]).map(row => row[3])
    expect(sf[0]).toBeCloseTo(8.832, 3)
    expect(sf[1]).toBeCloseTo(3.533, 3)
    expect(sf[2]).toBeCloseTo(1.472, 3)
    expect(v('status')).toBe('MARGINAL')
    expect(r.output).toContain('Design status: MARGINAL')
    expect(r.output).toMatch(/static\s+40\.0\s+2\.362\s+8\.83/)
    expect(r.output).toContain('Natural frequency: 18.9 Hz')
    expect(r.figureJson).toBeTruthy()
    expect(Object.keys(r.files).sort()).toEqual(['results.csv', 'results.mat'])
    expect(r.files['results.csv'].split('\n')[0]).toMatch(/^1,40,2\.36/)
  })

  it('says which function is missing when a function file is not in the project', () => {
    expect(() => executeScript(main, { files: { 'data/load_cases.csv': files['data/load_cases.csv'] } }))
      .toThrow(/'material_props' is not defined/)
  })

  it('reports an error inside a function file with that file and line', () => {
    const broken = { ...files, 'lib/beam_deflection.m': files['lib/beam_deflection.m'].replace('beam.L^3', 'beam.Length^3') }
    try {
      executeScript(main, { files: broken, fileName: 'main_analysis.m' })
      throw new Error('should have failed')
    } catch (e: any) {
      expect(e.message).toMatch(/Line 5 of lib\/beam_deflection\.m/)
      expect(e.message).toMatch(/no field 'Length'/)
      // what was printed before the error is kept
      expect(e.output).toContain('Material: Al6061')
    }
  })
})
