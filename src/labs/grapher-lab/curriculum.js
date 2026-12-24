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
import { leastSquaresSteps } from './steps/least-squares.js'
import { eigen } from './steps/eigen.js'
import { areas } from './steps/areas.js'
import { exact } from './steps/exact.js'
import { curves } from './steps/curves.js'
import { space } from './steps/space.js'
import { surfaces } from './steps/surfaces.js'
import { partials } from './steps/partials.js'
import { optimization } from './steps/optimization.js'
import { multipleIntegrals } from './steps/multiple-integrals.js'
import { vectorFields } from './steps/vector-fields.js'
import { numericalOde } from './steps/numerical-ode.js'
import { exactOde } from './steps/exact-ode.js'
import { systemsOde } from './steps/systems-ode.js'
import { capstone } from './steps/capstone.js'
import { moreCommands } from './steps/more-commands.js'
import { workshop } from './steps/workshop.js'
import { extras } from './steps/extras.js'
import { logic } from './steps/logic.js'
import { sets } from './steps/sets.js'
import { integers } from './steps/integers.js'
import { recursion } from './steps/recursion.js'
import { counting } from './steps/counting.js'
import { probability } from './steps/probability.js'
import { recurrences } from './steps/recurrences.js'
import { graphs } from './steps/graphs.js'
import { commandSteps } from './steps/commands.js'
import { numericalPhysics, exactOdePhysics, systemsOdePhysics, capstonePhysics } from './steps/physics-orbits.js'
import { spacePhysics, partialsPhysics, optimizationPhysics, multiplePhysics, fieldsPhysics } from './steps/physics-space.js'
import { vectorsPhysics, transformationsPhysics, systemsPhysics, determinantsPhysics, leastSquaresPhysics, eigenPhysics } from './steps/physics-forces.js'
import { integralsPhysics, applicationsPhysics, curveCalculusPhysics, sequencesPhysics, taylorPhysics } from './steps/physics-energy.js'
import { shapePhysics, areasPhysics, exactPhysics, curvesPhysics, implicitPhysics } from './steps/physics-throw.js'
import { planePhysics, functionsPhysics, slopesPhysics, limitsPhysics } from './steps/physics-motion.js'
import { PICTURES } from './pictures.js'

// Phase P: physics steps sit inside a module, just before its closing (explain-it-back) step.
const weave = (steps, physics) => [...steps.slice(0, -1), ...physics, steps.at(-1)]
// When the physics needs the closing step's own function, it goes after it, and the module's
// explain-it-back question moves to the new last step.
const weaveAfter = (steps, physics) => {
  const { explainBack, ...closing } = steps.at(-1)
  return [...steps.slice(0, -1), closing, ...physics.slice(0, -1), { ...physics.at(-1), explainBack }]
}

export const STEPS = [...numbers, ...parser, ...names, ...weave(plane, planePhysics), ...weave(functions, functionsPhysics), ...weave(slopes, slopesPhysics), ...weave(limits, limitsPhysics), ...weave(shape, shapePhysics), ...weave(areas, areasPhysics), ...weaveAfter(exact, exactPhysics), ...weave(curves, curvesPhysics), ...weave(implicit, implicitPhysics), ...weave(integrals, integralsPhysics), ...weave(applications, applicationsPhysics), ...weave(curveCalculus, curveCalculusPhysics), ...weave(sequences, sequencesPhysics), ...weave(taylor, taylorPhysics), ...weave(vectorsLA, vectorsPhysics), ...weave(transformations, transformationsPhysics), ...weave(systems, systemsPhysics), ...weave(determinants, determinantsPhysics), ...weave(leastSquaresSteps, leastSquaresPhysics), ...weave(eigen, eigenPhysics), ...weave(space, spacePhysics), ...surfaces, ...weave(partials, partialsPhysics), ...weave(optimization, optimizationPhysics), ...weave(multipleIntegrals, multiplePhysics), ...weave(vectorFields, fieldsPhysics), ...weave(numericalOde, numericalPhysics), ...weave(exactOde, exactOdePhysics), ...weave(systemsOde, systemsOdePhysics), ...weave(capstone, capstonePhysics), ...commandSteps, ...moreCommands, ...workshop, ...extras, ...logic, ...sets, ...integers, ...recursion, ...counting, ...probability, ...recurrences, ...graphs]
// A step whose file gives it no picture takes one from pictures.js.
for (const step of STEPS) if (!step.picture && PICTURES[step.id]) step.picture = PICTURES[step.id]
export const MODULES = [...new Set(STEPS.map(step => step.module))]
