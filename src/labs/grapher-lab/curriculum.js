// The Grapher Lab curriculum: every step in order. A step's position decides what the learner's
// project already contains, so steps are never reordered once published (ids are progress keys).
import { numbers } from './steps/numbers.js'
import { parser } from './steps/parser.js'
import { names } from './steps/names.js'
import { plane } from './steps/plane.js'
import { functions } from './steps/functions.js'
import { slopes } from './steps/slopes.js'
import { areas } from './steps/areas.js'
import { exact } from './steps/exact.js'
import { curves } from './steps/curves.js'
import { space } from './steps/space.js'
import { surfaces } from './steps/surfaces.js'
import { commandSteps } from './steps/commands.js'

export const STEPS = [...numbers, ...parser, ...names, ...plane, ...functions, ...slopes, ...areas, ...exact, ...curves, ...space, ...surfaces, ...commandSteps]
export const MODULES = [...new Set(STEPS.map(step => step.module))]
export const PARTS = [['The calculator\'s brain', MODULES.slice(0, 5)], ['Calculus on the screen', MODULES.slice(5, 9)], ['3D', MODULES.slice(9, 11)], ['The finished calculator', MODULES.slice(11)]]
