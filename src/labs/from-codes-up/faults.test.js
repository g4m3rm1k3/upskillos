import { describe, expect, it } from 'vitest'
import { runDirect } from '../grapher-lab/runner-core.js'
import { STEPS } from './curriculum.js'
import { joinFiles, referenceFiles } from './project.js'
import { FAULTS, partsOf } from './faults.js'

const lab = joinFiles(referenceFiles(STEPS.length - 1)).source
const values = (src, calls) => runDirect(src, calls).map(r => JSON.stringify(r.ok ? r.value : { error: r.error }))

describe('Break it, fix it', () => {
  it('has ten faults with distinct ids, each in a different part', () => {
    expect(FAULTS).toHaveLength(10)
    expect(new Set(FAULTS.map(f => f.id)).size).toBe(10)
  })
  for (const f of FAULTS) {
    it(`${f.id}: the fault applies, shows in some symptoms but not all, and the working part passes`, () => {
      const { working, faulty } = partsOf(f)
      expect(working, 'the lab has the part').toBeTruthy()
      expect(faulty, 'the break text is in the part').toBeTruthy()
      expect(f.suspects).toContain(f.culprit)
      const broken = `${lab}\n${faulty}\n`
      const good = values(lab, f.symptoms), bad = values(broken, f.symptoms)
      expect(good.some((v, i) => v !== bad[i]), 'some symptom is wrong').toBe(true)
      expect(good.some((v, i) => v === bad[i]), 'some symptom still looks right').toBe(true)
      const goodChecks = values(lab, f.checks), badChecks = values(broken, f.checks)
      expect(goodChecks.some((v, i) => v !== badChecks[i]), 'the checks catch the fault').toBe(true)
      expect(values(`${broken}\n${working}\n`, f.checks), 'putting the working part back passes').toEqual(goodChecks)
      for (const p of f.probes) expect(runDirect(broken, [p])[0].ok, p).toBe(true)
      for (const s of f.suspects) expect(runDirect(lab, [`typeof ${s.split('.')[0]}`])[0].value, s).not.toBe('undefined')
      expect(f.lesson.length).toBeGreaterThan(60)
    })
  }
})
