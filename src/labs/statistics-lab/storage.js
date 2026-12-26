// The learner's progress, in one localStorage key. It is in SYNC_KEYS (src/context/cloudSync.js), so it
// follows a signed-in learner; mergeStatisticsLab (src/context/progressMigration.ts) joins two devices.
//   { current: lessonId,
//     done: { [lessonId]: { at, assisted } }      challenge passed (assisted: after opening the solution)
//     drafts: { [lessonId]: code }, demos: { [lessonId]: code }   edited code
//     viewed: { [lessonId]: true }                 solution opened
//     tasks: [taskId]                              break-it tasks solved
//     hand: [lessonId]                             "Your turn, by hand" finished
//     maths: [lessonId]                            "Work out why" finished
//     drills: ['lessonId:index']                   coding drills solved (their code is in drafts, by the same id)
//     mixed: [module name]                         mixed challenges passed
//     best: { corr, charts, tests }                 best score in each game
//     quiz: { [lessonId]: [question index] } }     quick-check questions answered right
import { mergeStatisticsLab } from '../../context/progressMigration.ts'

export const KEY = 'oc-statistics-lab'
const OLD_KEY = 'upskillos.statistics-lab.v1'   // before 2026-12-26, when it stayed on one device

function read(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch { return null }
}

export function readProgress() {
  const old = read(OLD_KEY)
  if (!old) return read(KEY) ?? {}
  const joined = mergeStatisticsLab(old, read(KEY))
  if (saveProgress(joined)) localStorage.removeItem(OLD_KEY)
  return joined
}

export function saveProgress(store) {
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true } catch { return false }
}
