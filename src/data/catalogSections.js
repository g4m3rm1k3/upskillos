import { TOPICS, TOPIC_ORDER } from './topicGroups.js'

// Cross-listed entries appear once in a combined view. Prefer the first
// subject in navigation order, keeping every placement in the topic tabs.
const subjects = TOPIC_ORDER.filter(id => id !== 'spotlight' && id !== 'all')
const primary = new Map()
for (const id of subjects) {
  for (const sub of Object.values(TOPICS[id].subtopics)) {
    for (const { kind, key } of sub.items) {
      const identity = kind + ':' + key
      if (!primary.has(identity)) primary.set(identity, id)
    }
  }
}

export const typeLabels = { path: 'Learning paths', course: 'Courses', lab: 'Labs & tools', game: 'Games' }

export function catalogSections(entries) {
  const groups = new Map()
  for (const entry of entries) {
    const id = subjects.includes(entry.topic) ? entry.topic : primary.get(entry.kind + ':' + entry.key) ?? 'general'
    if (!groups.has(id)) groups.set(id, { path: [], course: [], lab: [], game: [] })
    groups.get(id)[entry.kind].push(entry)
  }
  return subjects.filter(id => groups.has(id)).map(id => ({ id, topic: TOPICS[id], types: groups.get(id) }))
}
