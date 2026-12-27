// What is new to this person: the entries of the generated feed they haven't been shown yet.
import feed from './whatsNewFeed.json'
import { WHATS_NEW } from './whatsNew.js'

const SEEN_KEY = 'oc-whatsnew-seen'
const SHOWN_KEY = 'oc-whatsnew-shown-on'
export const SEEN_EVENT = 'oc-whatsnew-seen'
const DAY = 86_400_000

/** Everything to tell, newest first: { id, date, … } with `lessons` for new lessons and `note` for a written note. */
export const NEWS = [
  ...WHATS_NEW.map(note => ({ id: `note:${note.id}`, date: note.date, note })),
  ...feed.items.map(i => ({ ...i, key: i.id })),
  ...feed.lessons.map(l => ({ ...l, key: l.id, id: `lessons:${l.id}:${l.date}:${l.lessons}` })),
].sort((a, b) => b.date.localeCompare(a.date))

const daysAgo = (date, now) => (now - new Date(`${date}T00:00:00`).getTime()) / DAY
export const isRecent = (date, days = 21, now = Date.now()) => daysAgo(date, now) <= days

function read(key) { try { return localStorage.getItem(key) } catch { return null } }
function write(key, value) { try { localStorage.setItem(key, value) } catch { /* storage blocked: it is shown again next time */ } }

/** The news not seen yet. Without a record (the first time this runs) it is what was added in the last three weeks. */
export function unseenNews(now = Date.now()) {
  let seen = null
  try { seen = JSON.parse(read(SEEN_KEY)) } catch { /* damaged: as if there were none */ }
  return NEWS.filter(n => (Array.isArray(seen) ? !seen.includes(n.id) : true) && isRecent(n.date, 21, now))
}

export function markNewsSeen() {
  write(SEEN_KEY, JSON.stringify(NEWS.map(n => n.id)))
  write(SHOWN_KEY, String(Date.now()))
  window.dispatchEvent(new Event(SEEN_EVENT))
}

/** Whether to open What's new unasked: something is unseen, and a week has passed since the last time. */
export const newsIsDue = (now = Date.now()) => unseenNews(now).length > 0 && now - Number(read(SHOWN_KEY) ?? 0) > 7 * DAY
