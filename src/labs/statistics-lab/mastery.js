// What "mastered" means for a lesson: six kinds of work, each of them done by the learner. The page,
// the sidebar and the progress box all count with this.
import { DRILLS } from './lessons/drills/index.js'

const share = (have, of) => (of ? Math.min(1, have / of) : 1)

/** [{ key, label, tab, have, of }] for one lesson. */
export function workOf(lesson, store = {}) {
  const drills = DRILLS[lesson.id] ?? []
  return [
    { key: 'quiz', label: 'Quick check', tab: 'learn', have: store.quiz?.[lesson.id]?.length ?? 0, of: lesson.quiz?.length ?? 0 },
    { key: 'hand', label: 'By hand', tab: 'maths', have: Number(!!store.hand?.includes(lesson.id)), of: lesson.yourTurn ? 1 : 0 },
    { key: 'maths', label: 'Work out why', tab: 'maths', have: Number(!!store.maths?.includes(lesson.id)), of: lesson.whyItWorks ? 1 : 0 },
    { key: 'tasks', label: 'Break it', tab: 'play', have: lesson.tasks.filter(t => store.tasks?.includes(t.id)).length, of: lesson.tasks.length },
    { key: 'drills', label: 'Code drills', tab: 'practice', have: drills.filter((_, i) => store.drills?.includes(drillId(lesson.id, i))).length, of: drills.length },
    { key: 'done', label: 'Challenge', tab: 'practice', have: Number(!!store.done?.[lesson.id]), of: 1 },
  ].filter(w => w.of)
}
export const drillId = (lessonId, i) => `${lessonId}:${i}`
/** 0 to 1: the six kinds of work count the same. */
export const masteryOf = (lesson, store) => { const w = workOf(lesson, store); return w.reduce((a, x) => a + share(x.have, x.of), 0) / w.length }
export const isMastered = (lesson, store) => workOf(lesson, store).every(w => w.have >= w.of)
