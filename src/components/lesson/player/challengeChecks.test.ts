// Every console challenge in the narrated series, run the way the player runs it. A check that passes the
// untouched starting code gives a ✓ for pressing Run, and a check that refuses the right answer can never be
// passed: 29 challenges did one or the other until 2026-12-25. Challenges whose output is a page (React,
// HTML) are checked in a browser instead: node scripts/run_page_challenges.mjs.
import { describe, expect, it } from 'vitest'
import { series as css } from '../../../labs/css-mastery/series.js'
import { series as patterns } from '../../../labs/dsa-patterns/DSAPatternsPage.jsx'
import { series as react } from '../../../labs/react-mastery/series.js'
import { series as sicp } from '../../../labs/sicp-js/SICPPage.jsx'
import { checkChallenge, runJavaScript, type Segment } from './playerLogic.ts'

type Entry = { id: string, lesson: { language?: string, segments: Segment[] } }

const consoleChallenges = Object.entries({ css, patterns, react, sicp } as Record<string, Entry[]>).flatMap(([name, series]) =>
  series.filter(({ lesson }) => !lesson.language || lesson.language === 'javascript')
    .flatMap(({ id, lesson }) => lesson.segments
      .filter(step => step.type === 'challenge' && (step.validate || step.tests))
      .map(step => ({ where: `${name} ${id} ${step.id}`, step }))))

const passes = (step: Segment, code: string) => checkChallenge(step, { main: code }, runJavaScript(code)).passed

describe('narrated series challenges', () => {
  it('finds the challenges', () => {
    expect(consoleChallenges.length).toBeGreaterThan(150)
  })

  it('refuses the untouched starting code of every challenge', () => {
    const free = consoleChallenges.filter(({ step }) => passes(step, step.startCode ?? '')).map(({ where }) => where)
    expect(free).toEqual([])
  }, 60000)

  it('accepts the recorded answer of every challenge that has one', () => {
    const withAnswer = consoleChallenges.filter(({ step }) => step.solution)
    expect(withAnswer.length).toBeGreaterThan(25)
    const refused = withAnswer.filter(({ step }) => !passes(step, step.solution!)).map(({ where }) => where)
    expect(refused).toEqual([])
  }, 60000)

  it('has an answer and a reason for every challenge of DSA Patterns and SICP', () => {
    const bare = consoleChallenges
      .filter(({ where, step }) => /^(patterns|sicp) /.test(where) && !(step.solution && step.why))
      .map(({ where }) => where)
    expect(bare).toEqual([])
  })

  it('has checks, a hint, an answer and a reason for every challenge whose output is a page', () => {
    const pages = Object.entries({ css, react } as Record<string, Entry[]>).flatMap(([name, series]) => series
      .flatMap(({ id, lesson }) => lesson.segments
        .filter(step => step.type === 'challenge' && !step.validate && !step.tests)
        .map(step => ({ where: `${name} ${id} ${step.id}`, step }))))
    expect(pages.length).toBeGreaterThan(100)
    const bare = pages.filter(({ step }) => !(step.checks?.length && step.hint && step.solvedFiles && step.why)).map(({ where }) => where)
    expect(bare).toEqual([])
  })
})
