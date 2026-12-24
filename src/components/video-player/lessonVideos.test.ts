import { describe, expect, it } from 'vitest'
import { lessonVideoSections, parseLessonKey, rankByKeywords, searchVideos, youTubeSearchUrl, type Video } from './lessonVideos'

const video = (id: string, more: Partial<Video> = {}): Video => ({ id, title: id, url: `https://www.youtube.com/embed/${id}`, ...more })

describe('parseLessonKey', () => {
  it('reads the course, chapter and slug, also when the course name has hyphens', () => {
    expect(parseLessonKey('linear-algebra-3/row-reduction')).toEqual({ course: 'linear-algebra', chapter: 3, slug: 'row-reduction' })
  })
  it('is null away from a lesson', () => {
    expect([parseLessonKey(null), parseLessonKey('calculus-2')]).toEqual([null, null])
  })
})

describe('rankByKeywords', () => {
  it('puts exact word matches before partial ones and drops the rest', () => {
    const found = rankByKeywords([video('a', { title: 'Delimited text' }), video('b', { tags: ['limit'] }), video('c', { title: 'Cooking' })], ['limit'])
    expect(found.map(v => v.id)).toEqual(['b', 'a'])
  })
  it('finds nothing without keywords', () => expect(rankByKeywords([video('a')], [' '])).toEqual([]))
  it('matches a tag only when every word of it matches, and ignores one-letter words', () => {
    const videos = [
      video('squeeze', { title: 'Squeeze theorem (sandwich theorem) | Limits' }),
      video('green', { title: "Green's theorem example 1" }),
      video('sinx', { title: 'Proof: lim (sin x)/x' }),
      video('exp', { title: 'Exponential functions' }),
    ]
    expect(rankByKeywords(videos, ['squeeze theorem', 'sin(x)/x']).map(v => v.id)).toEqual(['squeeze', 'sinx'])
  })
})

describe('lessonVideoSections', () => {
  const courseVideos = [video('other', { chapter: 5, tags: ['limits'] }), video('here', { chapter: 2 }), video('unrelated', { chapter: 5, title: 'Waves' })]
  const sections = (more = {}) => lessonVideoSections({ lessonKey: 'calculus-2/limit-laws', ownVideos: [], courseVideos, lesson: { tags: ['limits'], videos: [] }, ...more })
    .map(s => [s.title, s.videos.map(v => v.id)])

  it('lists the learner’s own first, then the chapter’s, then those sharing a tag', () => {
    expect(sections({ ownVideos: [video('mine')] })).toEqual([['Your videos', ['mine']], ['From this chapter', ['here']], ['Related', ['other']]])
  })
  it('puts the videos the lesson names before the chapter’s, under their id in the course list', () => {
    const videos = [{ title: 'Other', url: 'https://youtu.be/abcdef1' }, { title: 'New', url: 'https://youtu.be/abcdef2' }]
    const listed = [...courseVideos, video('known', { chapter: 2, url: 'https://www.youtube.com/embed/abcdef1' })]
    expect(sections({ courseVideos: listed, lesson: { tags: [], videos } })).toEqual([
      ['For this lesson', ['known', 'youtube-abcdef2']], ['From this chapter', ['here']]])
  })
  it('puts the course list’s picks for this lesson under "For this lesson", whatever their old number', () => {
    const listed = [...courseVideos, video('picked', { chapter: 2, lessonSlug: '04-limit-laws' }), video('elsewhere', { chapter: 3, lessonSlug: '04-limit-laws' })]
    expect(sections({ courseVideos: listed, lesson: { tags: [], videos: [] } })).toEqual([['For this lesson', ['picked']], ['From this chapter', ['here']]])
  })
  it('leaves out related videos until the lesson has loaded', () => {
    expect(sections({ lesson: null })).toEqual([['From this chapter', ['here']]])
  })
  it('never lists a video twice', () => {
    expect(sections({ courseVideos: [video('here', { chapter: 2, tags: ['limits'] })] })).toEqual([['From this chapter', ['here']]])
  })
  it('is empty away from a lesson', () => expect(sections({ lessonKey: null })).toEqual([]))
})

describe('searching', () => {
  it('looks in titles, sources and tags, ignoring case', () => {
    const videos = [video('a', { title: 'Chain Rule' }), video('b', { source: 'CHAIN-school' }), video('c', { tags: ['chain'] }), video('d')]
    expect(searchVideos(videos, ' chain ').map(v => v.id)).toEqual(['a', 'b', 'c'])
    expect(searchVideos(videos, '  ')).toEqual([])
  })
  it('makes a YouTube search that survives & and +', () => {
    expect(youTubeSearchUrl('C++ & you')).toBe('https://www.youtube.com/results?search_query=C%2B%2B%20%26%20you%20tutorial')
  })
})
