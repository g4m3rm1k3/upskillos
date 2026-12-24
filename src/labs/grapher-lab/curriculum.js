// The Grapher Lab curriculum: every step in order. A step's position decides what the learner's
// project already contains, so steps are never reordered once published (ids are progress keys).
import { numbers } from './steps/numbers.js'
import { parser } from './steps/parser.js'
import { names } from './steps/names.js'
import { plane } from './steps/plane.js'
import { functions } from './steps/functions.js'
import { slopes } from './steps/slopes.js'
import { limits } from './steps/limits.js'
import { shape } from './steps/shape.js'
import { implicit } from './steps/implicit.js'
import { integrals } from './steps/integrals.js'
import { applications } from './steps/applications.js'
import { curveCalculus } from './steps/curve-calculus.js'
import { sequences } from './steps/sequences.js'
import { taylor } from './steps/taylor.js'
import { vectorsLA } from './steps/vectors-la.js'
import { transformations } from './steps/transformations.js'
import { systems } from './steps/systems.js'
import { determinants } from './steps/determinants.js'
import { areas } from './steps/areas.js'
import { exact } from './steps/exact.js'
import { curves } from './steps/curves.js'
import { space } from './steps/space.js'
import { surfaces } from './steps/surfaces.js'
import { commandSteps } from './steps/commands.js'

export const STEPS = [...numbers, ...parser, ...names, ...plane, ...functions, ...slopes, ...limits, ...shape, ...areas, ...exact, ...curves, ...implicit, ...integrals, ...applications, ...curveCalculus, ...sequences, ...taylor, ...vectorsLA, ...transformations, ...systems, ...determinants, ...space, ...surfaces, ...commandSteps]
export const MODULES = [...new Set(STEPS.map(step => step.module))]
