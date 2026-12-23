// The learner's progress, in one localStorage key:
//   { current: lessonId,
//     done: { [lessonId]: { at, assisted } }      challenge passed (assisted: after opening the solution)
//     drafts: { [lessonId]: code }, demos: { [lessonId]: code }   edited code
//     viewed: { [lessonId]: true }                 solution opened
//     tasks: [taskId]                              break-it tasks solved
//     hand: [lessonId]                             "Your turn, by hand" finished
//     quiz: { [lessonId]: [question index] } }     quick-check questions answered right
export const KEY = 'upskillos.statistics-lab.v1'

export function readProgress() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY))
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch { return {} }
}

export function saveProgress(store) {
  try { localStorage.setItem(KEY, JSON.stringify(store)); return true } catch { return false }
}
