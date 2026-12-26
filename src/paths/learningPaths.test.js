import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mergeNewest } from '../context/progressMigration.ts'
import { findStep, getPath, PATHS } from './learningPaths.ts'
import { pathProgress, placeInPath, seriesStatus, stepStatus } from './pathProgress.ts'

describe.each(PATHS.map(path => [path.id, path]))('the path %s', (_, path) => {
  const steps = path.stages.flatMap(stage => stage.steps)

  it('names only lessons, labs, series and projects that exist, each once', () => {
    const projects = steps.filter(step => step.startsWith('project:')).map(step => step.slice('project:'.length))
    expect(projects.filter(key => !existsSync(`src/labs/project-studio/tracks/${key}`))).toEqual([])
    expect(steps.filter(step => !findStep(step))).toEqual([])
    expect(new Set(steps).size).toBe(steps.length)
  })

  it('says where it starts, what it leads to, and why each stage is there', () => {
    const texts = [path.title, path.icon, path.startsFrom, path.goal, ...path.stages.flatMap(stage => [stage.title, stage.why])]
    expect(texts.filter(text => !text?.trim())).toEqual([])
    expect(path.stages[0].optional).toBeFalsy()
  })
})

describe('progress along a path', () => {
  const path = { stages: [{ steps: ['c::1', 'c::2', 'lab:x'] }, { steps: ['c::3'], optional: true }] }
  const statusFrom = statuses => id => statuses[id] ?? 'not-started'

  it('counts complete lessons and steps the learner knows, and leaves out optional ones', () => {
    const lessons = statusFrom({ 'c::1': 'complete', 'c::3': 'complete' })
    expect(pathProgress(path, {}, lessons)).toEqual({ done: 1, total: 3, next: 'c::2' })
    const marks = { 'c::2': { known: true, at: 1 }, 'lab:x': { known: true, at: 1 } }
    expect(pathProgress(path, marks, lessons)).toEqual({ done: 3, total: 3, next: null })
  })

  it('does not count a lesson that is only started, or a mark that was taken back', () => {
    expect(stepStatus('c::1', {}, statusFrom({ 'c::1': 'in-progress' }))).toBe('started')
    expect(stepStatus('c::1', { 'c::1': { known: false, at: 2 } }, statusFrom({}))).toBe('new')
  })

  it('counts a Lesson Engine series only when every level is done', () => {
    expect(seriesStatus('go', [0, 1], ['go:0', 'golf:1'])).toBe('in-progress')
    expect(seriesStatus('go', [0, 1], ['go:1', 'go:0'])).toBe('complete')
    expect(seriesStatus('go', [0, 1], [])).toBe('not-started')
  })

  it('finds a step’s place and what follows it', () => {
    expect(placeInPath(path, 'lab:x')).toEqual({ position: 3, count: 3, following: 'c::3' })
    expect(placeInPath(path, 'c::3')).toEqual({ position: null, count: 3, following: null })
    expect(placeInPath(path, 'other')).toBeNull()
  })

  it('keeps the newer mark when two devices differ', () => {
    const merged = mergeNewest({ a: { known: false, at: 5 }, b: { known: true, at: 1 } }, { a: { known: true, at: 3 }, b: { known: false, at: 2 }, c: { known: true, at: 1 } })
    expect(merged).toEqual({ a: { known: false, at: 5 }, b: { known: false, at: 2 }, c: { known: true, at: 1 } })
  })
})

it('has no path for an unknown address', () => {
  expect(getPath('nope')).toBeUndefined()
})
