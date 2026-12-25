// The course as one list of lessons, and the reference project at any point in it.
// The learner keeps one growing file, codes.js. The reference after lesson k is every piece and every
// turn solution of lessons 0..k, in order: exactly what a learner who typed everything would have.
import { stage0 } from './steps/stage0.js'
import { stage1 } from './steps/stage1.js'
import { stage2 } from './steps/stage2.js'
import { stage3 } from './steps/stage3.js'
import { stage4 } from './steps/stage4.js'
import { stage5 } from './steps/stage5.js'
import { stage6 } from './steps/stage6.js'
import { stage6b } from './steps/stage6b.js'
import { stage6c } from './steps/stage6c.js'
import { stage7 } from './steps/stage7.js'
import { stage8 } from './steps/stage8.js'
import { stage9 } from './steps/stage9.js'
import { stage10 } from './steps/stage10.js'
import { stage11 } from './steps/stage11.js'
import { stage12 } from './steps/stage12.js'
import { stage13 } from './steps/stage13.js'
import { stage14 } from './steps/stage14.js'
import { stage15 } from './steps/stage15.js'
import { stage16 } from './steps/stage16.js'
import { deeperGeometry, deeperLanguages, deeperLogic, deeperNetworks, deeperOS, deeperProcessor, deeperSpeed } from './steps/deeper.js'

export const FILE = 'codes.js'

export const STAGES = [
  { id: 'stage-0', title: 'Stage 0 · Codes', question: 'How can a meaning travel as a signal?', steps: stage0 },
  { id: 'stage-1', title: 'Stage 1 · Logic', question: 'How can matter make a decision?', steps: [...stage1, ...deeperLogic] },
  { id: 'stage-2', title: 'Stage 2 · Memory', question: 'How can a machine remember?', steps: stage2 },
  { id: 'stage-2b', title: 'Stage 2 · Processor', question: 'How can a machine follow instructions?', steps: [...stage3, ...deeperProcessor] },
  { id: 'stage-3', title: 'Stage 3 · Assembly', question: 'How can text become machine action?', steps: stage4 },
  { id: 'stage-3b', title: 'Stage 3 · A bigger machine', question: 'How can code use lists and call itself back?', steps: stage5 },
  { id: 'stage-4', title: 'Stage 4 · Languages', question: 'How can a language express ideas the hardware lacks?', steps: [...stage6, ...deeperLanguages] },
  { id: 'stage-4b', title: 'Stage 4 · A real language', question: 'How does a small language grow into one real programs are written in?', steps: stage6b },
  { id: 'stage-4c', title: 'Stage 4 · A screen and a keyboard', question: 'How does a machine show things and listen, with no new instructions?', steps: stage6c },
  { id: 'stage-5', title: 'Stage 5 · Speed', question: 'Why are some solutions vastly faster than others?', steps: [...stage7, ...deeperSpeed] },
  { id: 'stage-6', title: 'Stage 6 · Operating systems', question: 'How can many programs share one machine safely?', steps: [...stage8, ...deeperOS] },
  { id: 'stage-7', title: 'Stage 7 · Storage', question: 'How can data survive crashes and be found fast?', steps: stage9 },
  { id: 'stage-8', title: 'Stage 8 · Networks', question: 'How do machines talk when messages can be lost?', steps: [...stage10, ...deeperNetworks] },
  { id: 'stage-9', title: 'Stage 9 · Large systems', question: 'How do many machines act as one service, when some are always failing?', steps: stage11 },
  { id: 'stage-10', title: 'Stage 10 · Geometry and physics', question: 'How does a computer compute with space and motion?', steps: [...stage12, ...deeperGeometry] },
  { id: 'stage-11', title: 'Stage 11 · Parallel computing', question: 'How can many processors work at once without corrupting shared data?', steps: stage13 },
  { id: 'stage-12', title: 'Stage 12 · Learning', question: 'How can a program get better from examples instead of being written step by step?', steps: stage14 },
  { id: 'stage-13', title: 'Stage 13 · Products', question: 'How does a program become something people use, without breaking?', steps: stage15 },
  { id: 'stage-14', title: 'Stage 14 · Invention', question: 'What can nobody do yet, and how would you know you had done it?', steps: stage16 },
]

export const STEPS = STAGES.flatMap(stage => stage.steps)

/** The code one lesson adds, in the order it is typed: its pieces, then its turn's solution. */
export const codeOf = step => [...step.pieces.map(piece => piece.code), step.turn.solution]

const join = parts => parts.map(part => part.trim()).join('\n\n') + '\n'

/** The reference codes.js before lesson `index` starts. */
export const referenceBefore = index => index <= 0 ? '' : join(STEPS.slice(0, index).flatMap(codeOf))

/** The reference codes.js once lesson `index` is finished. */
export const referenceAfter = index => join(STEPS.slice(0, index + 1).flatMap(codeOf))

/** The function names defined by top-level `function name(` lines in some code. */
export const functionNames = code => [...code.matchAll(/^function\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1])
