import { describe, expect, it } from 'vitest'
import { courseSize, courseSizeText, STUB_LESSONS } from './courseSize.js'
import { getAllCourses } from './courseLoader.js'

describe('courseSize', () => {
  it('counts the lesson files, and calls a course under the threshold still being written', () => {
    for (const course of getAllCourses()) {
      const size = courseSize(course.key)
      expect(size.inProgress, course.key).toBe(size.lessons < STUB_LESSONS)
    }
    expect(courseSizeText({ lessons: 1, chapters: 1, inProgress: true })).toBe('1 lesson · still being written')
    expect(courseSizeText({ lessons: 42, chapters: 6, inProgress: false })).toBe('42 lessons · 6 chapters')
  })
})
