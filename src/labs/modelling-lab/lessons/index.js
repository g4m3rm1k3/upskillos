// In order. The test on a lesson is taken inside the next one, so the first lesson has none.
// A lesson: { id, title, question, before, steps, done, file, kinds, glossary, help, derive }
//   file      what the learner's program is called
//   kinds     its problems   glossary, help   its words, and the words that help with each problem
//   derive    "Now you do it", by step
import { firstcooling } from './firstcooling.js'
import { flow } from './flow.js'
import { heat } from './heat.js'
import { materials } from './materials.js'
import { smallsteps } from './smallsteps.js'
import { temperature } from './temperature.js'

export const LESSONS = [temperature, heat, materials, flow, firstcooling, smallsteps]

/** A glossary entry of any lesson. */
export const termOf = (id) => LESSONS.flatMap(lesson => lesson.glossary).find(entry => entry.id === id)
