// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest'
import { lessonId, newestFeed, updateFirstSeen, weekOf } from '../../scripts/lib/first-seen.mjs'
import { NEWS, isRecent, markNewsSeen, newsIsDue, unseenNews } from './whatsNewSeen.js'

describe('the record of when things were added', () => {
  it('dates what is new, keeps older dates and drops what is gone', () => {
    expect(updateFirstSeen({ 'lab:a': '2026-10-01', 'lab:gone': '2026-10-01' }, ['tool:b', 'lab:a'], '2026-12-27'))
      .toEqual({ 'lab:a': '2026-10-01', 'tool:b': '2026-12-27' })
  })

  it('starts a week on Monday', () => {
    expect(weekOf('2026-12-27')).toBe('2026-12-21')
    expect(weekOf('2026-12-21')).toBe('2026-12-21')
  })

  it('counts lessons per week, and leaves out a new course’s own lessons and everything older than the record', () => {
    const feed = newestFeed({
      'course:old': '2026-06-01', 'course:fresh': '2026-12-22',
      [lessonId('course:old', '1')]: '2026-06-01',
      [lessonId('course:old', '2')]: '2026-12-21', [lessonId('course:old', '3')]: '2026-12-23',
      [lessonId('course:fresh', '1')]: '2026-12-23',
    })
    expect(feed.items).toEqual([{ id: 'course:fresh', date: '2026-12-22' }])
    expect(feed.lessons).toEqual([{ id: 'course:old', date: '2026-12-23', lessons: 2 }])
  })
})

describe('what is new to this person', () => {
  const newest = new Date(`${NEWS[0].date}T12:00:00`).getTime()
  beforeEach(() => localStorage.clear())

  it('shows the last three weeks, until it was seen', () => {
    const unseen = unseenNews(newest)
    expect(unseen.length).toBeGreaterThan(0)
    expect(unseen.every(n => isRecent(n.date, 21, newest))).toBe(true)
    markNewsSeen()
    expect(unseenNews(newest)).toEqual([])
  })

  it('opens by itself at most once a week', () => {
    expect(newsIsDue(newest)).toBe(true)
    localStorage.setItem('oc-whatsnew-shown-on', String(newest - 86_400_000))
    expect(newsIsDue(newest)).toBe(false)
    localStorage.setItem('oc-whatsnew-shown-on', String(newest - 8 * 86_400_000))
    expect(newsIsDue(newest)).toBe(true)
  })
})
