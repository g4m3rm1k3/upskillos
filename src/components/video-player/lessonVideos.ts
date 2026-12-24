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
  /** The lesson the video was picked for, as "04-squeeze-theorem": its number is an old one, so only the words count. */
  lessonSlug?: string | null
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

/** Words this short ("x" in "sin(x)/x") match by accident, so they are left out of a phrase. */
const MIN_WORD = 3
/** A word must be at least this long to match part of another ("limit" in "delimited", "limits"). */
const MIN_PARTIAL = 4

/** A keyword's words that are long enough to tell videos apart. */
function phraseWords(keyword: string): string[] {
  return words(keyword).filter(word => word.length >= MIN_WORD)
}

/**
 * A keyword is a phrase, such as a lesson tag: "squeeze theorem" matches a video only when every one
 * of its words does, so "Green's theorem" does not. Each word scores 3 for an exact match and 1 for a
 * partial one; a phrase with a word that matches neither way scores 0.
 */
function matchScore(video: Video, phrases: string[][]): number {
  const videoWords = new Set([
    ...(video.keywords ?? []), ...(video.tags ?? []).flatMap(words), ...words(video.title), ...words(video.source),
  ])
  const partial = (word: string) => word.length >= MIN_PARTIAL
    && [...videoWords].some(other => other.length >= MIN_PARTIAL && (other.includes(word) || word.includes(other)))
  const wordScore = (word: string): number => videoWords.has(word) ? 3 : partial(word) ? 1 : 0
  return phrases.reduce((score, phrase) => {
    const scores = phrase.map(wordScore)
    return scores.includes(0) ? score : score + scores.reduce((a, b) => a + b, 0)
  }, 0)
}

/** The videos that match the keywords, best first. */
export function rankByKeywords(videos: Video[], keywords: string[]): Video[] {
  const seen = new Set<string>()
  const wanted = keywords.map(phraseWords).filter(phrase => {
    const key = phrase.join(' ')
    if (!key || seen.has(key)) return false
    seen.add(key)
    return true
  })
  if (wanted.length === 0) return []
  return videos
    .map(video => ({ video, score: matchScore(video, wanted) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ video }) => video)
}

/** "04-squeeze-theorem" or "00b-geometry-review" -> "squeeze-theorem", the slug in the lesson's route. */
function bareSlug(slug: string): string {
  return slug.replace(/^\d+[a-z]?-/, '')
}

/** The course list's entry for a video the lesson names, so both share one id and one "watched" mark. */
function inCourse({ title, url }: LessonInfo['videos'][number], courseVideos: Video[]): Video {
  const id = youTubeId(url)
  return courseVideos.find(video => youTubeId(video.url) === id) ?? { id: `youtube-${id}`, title, url }
}

/**
 * A lesson's videos, most relevant group first: the learner's own, then the ones its file lists and
 * the ones the course list picked for it (its `lessonSlug`),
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
  const named = (lesson?.videos ?? []).map(listed => inCourse(listed, courseVideos))
  const picked = courseVideos.filter(video => video.chapter === place.chapter && video.lessonSlug
    && bareSlug(video.lessonSlug) === place.slug && !named.includes(video))
  const forLesson = [...named, ...picked]
  const fromChapter = courseVideos.filter(video => video.chapter === place.chapter && !forLesson.includes(video))
  const related = lesson === null ? [] : rankByKeywords(courseVideos, lesson.tags)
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
