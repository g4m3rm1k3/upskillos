// Which videos go with a lesson, and how one is found. No React here.
import { youTubeId } from './youTube'

export type Video = {
  id: string
  title: string
  url: string
  source?: string
  tags?: string[]
  keywords?: string[]
  chapter?: number | null
  isMusic?: boolean
}
/** What a lesson file says about its videos: its own list, and the tags that find related ones. */
export type LessonInfo = { tags: string[]; videos: { title: string; url: string }[] }
export type VideoSection = { title: string; videos: Video[] }

const RELATED_LIMIT = 20
const SEARCH_LIMIT = 50

/** "calculus-2/limit-laws" -> its course, chapter number and slug. */
export function parseLessonKey(key: string | null | undefined) {
  const match = /^(.+)-(\d+)\/(.+)$/.exec(key ?? '')
  return match ? { course: match[1], chapter: Number(match[2]), slug: match[3] } : null
}

function words(text: unknown): string[] {
  return String(text ?? '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
}

/** An exact word match counts 3 and a partial one 1; no match at all scores 0. */
function matchScore(video: Video, keywords: string[]): number {
  const videoWords = new Set([
    ...(video.keywords ?? []), ...(video.tags ?? []), ...words(video.title), ...words(video.source),
  ])
  const partial = (keyword: string) => [...videoWords].some(word => word.includes(keyword) || keyword.includes(word))
  return keywords.reduce((score, keyword) => score + (videoWords.has(keyword) ? 3 : partial(keyword) ? 1 : 0), 0)
}

/** The videos that match the keywords, best first. */
export function rankByKeywords(videos: Video[], keywords: string[]): Video[] {
  const wanted = [...new Set(keywords.flatMap(words))]
  if (wanted.length === 0) return []
  return videos
    .map(video => ({ video, score: matchScore(video, wanted) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ video }) => video)
}

/** The course list's entry for a video the lesson names, so both share one id and one "watched" mark. */
function inCourse({ title, url }: LessonInfo['videos'][number], courseVideos: Video[]): Video {
  const id = youTubeId(url)
  return courseVideos.find(video => youTubeId(video.url) === id) ?? { id: `youtube-${id}`, title, url }
}

/**
 * A lesson's videos, most relevant group first: the learner's own, then the ones its file lists,
 * then the rest of its chapter's, then those from the same course that share its tags. Other courses are left out: they
 * matched on chance words and outranked the lesson's own.
 *
 * `lesson` is null until the lesson file has loaded. There are no related videos before that, because
 * matching on the course name alone would give every lesson the same ones.
 */
export function lessonVideoSections({ lessonKey, ownVideos, courseVideos, lesson }: {
  lessonKey: string | null
  ownVideos: Video[]
  courseVideos: Video[]
  lesson: LessonInfo | null
}): VideoSection[] {
  const place = parseLessonKey(lessonKey)
  if (!place) return []
  const forLesson = (lesson?.videos ?? []).map(listed => inCourse(listed, courseVideos))
  const fromChapter = courseVideos.filter(video => video.chapter === place.chapter && !forLesson.includes(video))
  const related = lesson === null ? [] : rankByKeywords(courseVideos, [...lesson.tags, place.course])
    .slice(0, RELATED_LIMIT)
    .filter(video => !fromChapter.includes(video) && !forLesson.includes(video))
  return [
    { title: 'Your videos', videos: ownVideos },
    { title: 'For this lesson', videos: forLesson },
    { title: 'From this chapter', videos: fromChapter },
    { title: 'Related', videos: related },
  ].filter(section => section.videos.length > 0)
}

export function searchVideos(videos: Video[], query: string): Video[] {
  const wanted = query.trim().toLowerCase()
  if (!wanted) return []
  const matches = (text?: string) => Boolean(text?.toLowerCase().includes(wanted))
  return videos
    .filter(video => matches(video.title) || matches(video.source) || video.tags?.some(matches))
    .slice(0, SEARCH_LIMIT)
}

export function youTubeSearchUrl(...terms: string[]): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent([...terms, 'tutorial'].join(' '))}`
}
