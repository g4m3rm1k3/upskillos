// Who is in the study chat, decided from the announcements people send.
// No React and no network here: ChatContext.jsx does both, chatPresence.test.ts tests this.

/** How often everyone repeats their announcement. */
export const ANNOUNCE_EVERY_MS = 45_000
/** Someone not heard from for this long has left. Browsers slow the timers of hidden tabs to one a minute. */
export const GONE_AFTER_MS = 150_000
/** Announcements are public, so a flood of invented people must not fill the page. */
const MOST_PEOPLE = 300

export interface Person {
  /** Same shortened public key as the `peerId` on that person's messages. */
  peerId: string
  username: string
  lessonId: string | null
  lessonTitle: string | null
  /** How able their computer is to run Lovelace. */
  score: number
  heardAt: number
}

export type People = Map<string, Person>

export const shortKey = (pubkey: string) => pubkey.slice(0, 16)

const text = (value: unknown, most: number) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, most) : null)

/** Records an announcement. A person with no lesson open is still a person. */
export function heardFrom(people: People, pubkey: string, said: Record<string, unknown>, now: number): People {
  const username = text(said.username, 20)
  if (!username || (!people.has(pubkey) && people.size >= MOST_PEOPLE)) return people
  const lessonId = text(said.lessonId, 200)
  return new Map(people).set(pubkey, {
    peerId: shortKey(pubkey),
    username,
    lessonId,
    lessonTitle: lessonId && (text(said.title, 200) ?? lessonId),
    score: typeof said.score === 'number' && Number.isFinite(said.score) ? said.score : 0,
    heardAt: now,
  })
}

export function stillHere(people: People, now: number): People {
  return new Map([...people].filter(([, person]) => now - person.heardAt < GONE_AFTER_MS))
}

/** The lessons people have open, with the names in each. */
export function openLessons(people: People, mine: { id: string; title: string } | null) {
  const lessons = new Map<string, { title: string; users: string[] }>()
  if (mine) lessons.set(mine.id, { title: mine.title, users: ['You'] })
  for (const { lessonId, lessonTitle, username } of people.values()) {
    if (!lessonId) continue
    const lesson = lessons.get(lessonId) ?? { title: lessonTitle ?? lessonId, users: [] }
    lesson.users.push(username)
    lessons.set(lessonId, lesson)
  }
  return lessons
}

/** Whose computer runs Lovelace: the best score, then the lower key, so every browser picks the same one. */
export function lovelaceHost(people: People, myKey: string, myScore: number): string {
  let host = { key: myKey, score: myScore }
  for (const [key, { score }] of people) {
    if (score > host.score || (score === host.score && key < host.key)) host = { key, score }
  }
  return host.key
}

/** Whether a message says `@name`. Names can contain spaces, and @Ann must not call Anna. */
export function mentions(message: string, name: string): boolean {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return escaped !== '' && new RegExp(`(^|[^\\p{L}\\p{N}_])@${escaped}(?![\\p{L}\\p{N}_])`, 'iu').test(message)
}
