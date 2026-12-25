// Placement test: finds where an experienced learner should start a course, so they don't have to
// work through every level they already know before the next one unlocks.
//
// The questions are the course's own challenges (each level's last one, which usually combines the
// level's ideas), graded by the same tests as in the lesson, so it works in every language with no
// extra content. The test is a binary search over the levels that have a challenge: pass one and it
// moves further on, miss or skip one and it moves back. A 37-level course takes at most 6 questions.
// It assumes the levels build on each other (passing level 20's challenge means 0-19 are known),
// which is how the courses are written; every level stays open afterwards, so a learner who finds a
// gap can go back.
import type { LessonStep, ParsedLesson } from './types'

export interface PlacementItem {
  index: number      // position of the level in the course's level list
  level: number
  title: string
  step: LessonStep
}

export interface PlacementAnswer { item: number; passed: boolean }

export interface PlacementState {
  count: number              // how many items there are
  lo: number                 // items[0..lo) are known (passed, or before a passed one)
  hi: number                 // items[hi..] are not known (missed, or after a missed one)
  answers: PlacementAnswer[]
}

/** Each level's last gradable challenge, in course order. Levels with none (reading-only, or a
 *  project graded by its own desktop test) are skipped: they become part of the starting point. */
export function placementItems(
  levels: { level: number; title: string; file: string }[],
  load: (file: string) => ParsedLesson | null,
): PlacementItem[] {
  const items: PlacementItem[] = []
  levels.forEach((l, index) => {
    const lesson = load(l.file)
    if (!lesson) return
    const step = [...lesson.steps].reverse().find(s => s.challenge && s.tests && !s.project)
    if (step) items.push({ index, level: l.level, title: l.title, step })
  })
  return items
}

export const startPlacement = (count: number): PlacementState => ({ count, lo: 0, hi: count, answers: [] })

/** The item to ask next, or null when the starting point is decided. */
export function nextItem(s: PlacementState): number | null {
  return s.lo < s.hi ? Math.floor((s.lo + s.hi) / 2) : null
}

export function answer(s: PlacementState, passed: boolean): PlacementState {
  const item = nextItem(s)
  if (item === null) return s
  return {
    ...s,
    lo: passed ? item + 1 : s.lo,
    hi: passed ? s.hi : item,
    answers: [...s.answers, { item, passed }],
  }
}

/** Most questions the test can ask for `count` items. */
export const maxQuestions = (count: number) => (count > 0 ? Math.ceil(Math.log2(count + 1)) : 0)

/** Index (into the course's level list) of the level to start at: just after the last item known.
 *  Equal to the number of levels when the learner passed everything. */
export function startingIndex(s: PlacementState, items: PlacementItem[], levelCount: number): number {
  if (s.lo === 0) return 0
  if (s.lo >= items.length) return levelCount
  return items[s.lo - 1].index + 1
}
