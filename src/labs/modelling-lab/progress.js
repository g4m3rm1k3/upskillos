// What the learner has shown they can do, kept in this browser.
//   practice: kinds done alone beside the lesson   set: kinds done in the problem set
//   review: { box, due } for every card and kind that has been asked again (see review.js)
//   program: the learner's Python, one file for the whole lesson   coded: its tasks that passed
//   placed: the task whose places are marked in the program, as places.js marks them now (MARKS in Program.jsx)
//   typed: the steps whose "Now you do it" has been typed through
//   test: kinds answered right in the test, with the lesson put away
export const STORE_KEY = 'upskillos.modelling-lab.v1'
const object = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {})

const reviewed = (value) => Object.fromEntries(Object.entries(object(value)).filter(([, entry]) => Number.isFinite(entry?.box) && Number.isFinite(entry?.due)))
export function readProgress(lesson) {
  try {
    const saved = object(object(JSON.parse(localStorage.getItem(STORE_KEY)))[lesson])
    return { at: typeof saved.at === 'string' ? saved.at : null, practice: object(saved.practice), set: object(saved.set), review: reviewed(saved.review), typed: object(saved.typed), program: typeof saved.program === 'string' ? saved.program : '', coded: object(saved.coded), placed: typeof saved.placed === 'string' ? saved.placed : null, test: object(saved.test), missed: Array.isArray(saved.missed) ? saved.missed : [] }
  } catch { return { at: null, practice: {}, set: {}, review: {}, typed: {}, program: '', coded: {}, placed: null, test: {}, missed: [] } }
}

export function saveProgress(lesson, progress) {
  try {
    const all = object(JSON.parse(localStorage.getItem(STORE_KEY)))
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...all, [lesson]: progress }))
  } catch { /* private window or full storage: the lesson still works, it just isn't remembered */ }
}

/** The lesson that was open last. */
export function readOpen() {
  try { return object(JSON.parse(localStorage.getItem(STORE_KEY))).lesson } catch { return undefined }
}
export function saveOpen(id) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify({ ...object(JSON.parse(localStorage.getItem(STORE_KEY))), lesson: id })) } catch { /* as below */ }
}

export const kindsOf = (lesson) => lesson.steps.flatMap(step => step.problems)
/** A step is done when its problems are, and the tasks of its program. */
export const stepDone = (step, progress) => allDone(step.problems, progress.practice) && allDone((step.code ?? []).map(task => task.id), progress.coded)
export const allDone = (kinds, record) => kinds.every(kind => record[kind])
