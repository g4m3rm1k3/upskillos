// The course: eight modules, in order. A module with `lessons` is built; one without them is shown in
// the sidebar as "next" (docs/plans/statistics-lab-plan.md).
import { describeLessons as describeOnly } from './lessons/describe.js'
import { describeTurns } from './lessons/describeTurns.js'
import { describeWhys } from './lessons/describeWhys.js'
import { probabilityLessons as probabilityOnly } from './lessons/probability.js'
import { probabilityTurns } from './lessons/probabilityTurns.js'
import { probabilityWhys } from './lessons/probabilityWhys.js'
import { inferenceLessons as inferenceOnly } from './lessons/inference.js'
import { inferenceTurns } from './lessons/inferenceTurns.js'
import { inferenceWhys } from './lessons/inferenceWhys.js'
import { twoGroupsLessons as twoGroupsOnly } from './lessons/twogroups.js'
import { twoGroupsTurns } from './lessons/twogroupsTurns.js'
import { twoGroupsWhys } from './lessons/twogroupsWhys.js'
import { regressionLessons as regressionOnly } from './lessons/regression.js'
import { regressionTurns } from './lessons/regressionTurns.js'
import { regressionWhys } from './lessons/regressionWhys.js'
import { anovaLessons as anovaOnly } from './lessons/anova.js'
import { anovaTurns } from './lessons/anovaTurns.js'
import { anovaWhys } from './lessons/anovaWhys.js'
import { twoWayLesson, twoWayTurn, twoWayWhy } from './lessons/twoWay.js'
import { logisticLesson, logisticTurn, logisticWhy } from './lessons/logistic.js'
import { LEARNING, learningTurns, learningWhys } from './lessons/learning/index.js'
import { assumptionsLessons as assumptionsOnly } from './lessons/assumptions.js'
import { assumptionsTurns } from './lessons/assumptionsTurns.js'
import { assumptionsWhys } from './lessons/assumptionsWhys.js'

// Each lesson's "Your turn, by hand" exercise lives beside it, keyed by lesson id.
// Lessons whose maths is worked out step by step (Why.jsx).
const WHYS = { ...describeWhys, ...probabilityWhys, ...inferenceWhys, ...twoGroupsWhys, ...regressionWhys, ...anovaWhys, ...assumptionsWhys, 'stat-two-way': twoWayWhy, 'stat-logistic': logisticWhy, ...learningWhys }
const withTurns = (lessons, turns) => lessons.map(l => ({ ...l, ...(turns[l.id] && { yourTurn: turns[l.id] }), ...(WHYS[l.id] && { whyItWorks: WHYS[l.id] }) }))
const describeLessons = withTurns(describeOnly, describeTurns)
const probabilityLessons = withTurns(probabilityOnly, probabilityTurns)
const inferenceLessons = withTurns(inferenceOnly, inferenceTurns)
const twoGroupsLessons = withTurns(twoGroupsOnly, twoGroupsTurns)
const regressionLessons = withTurns([...regressionOnly, logisticLesson], { ...regressionTurns, 'stat-logistic': logisticTurn })
const anovaLessons = withTurns([...anovaOnly, twoWayLesson], { ...anovaTurns, 'stat-two-way': twoWayTurn })
const assumptionsLessons = withTurns(assumptionsOnly, assumptionsTurns)
const learningLessons = withTurns(LEARNING, learningTurns)

export const MODULES = [
  { name: 'Describing data', short: 'Describe', hue: 'var(--app-chart-teal)', lessons: describeLessons },
  { name: 'Probability and distributions', short: 'Probability', hue: 'var(--app-chart-blue)', lessons: probabilityLessons },
  { name: 'Confidence intervals and tests', short: 'Inference', hue: 'var(--app-chart-purple)', lessons: inferenceLessons },
  { name: 'Two populations', short: 'Two groups', hue: 'var(--app-chart-orange)', lessons: twoGroupsLessons },
  { name: 'Regression', short: 'Regression', hue: 'var(--app-chart-green)', lessons: regressionLessons },
  { name: 'ANOVA and chi-square', short: 'ANOVA', hue: 'var(--app-chart-red)', lessons: anovaLessons },
  { name: 'Checking assumptions', short: 'Assumptions', hue: 'color-mix(in srgb, var(--app-chart-purple) 55%, var(--app-chart-red))', lessons: assumptionsLessons },
  { name: 'Machine learning', short: 'Learning', hue: 'color-mix(in srgb, var(--app-chart-blue) 50%, var(--app-chart-green))', lessons: learningLessons },
]

export const LESSONS = MODULES.flatMap(m => (m.lessons ?? []).map(lesson => ({ ...lesson, hue: m.hue })))
export const moduleOf = lesson => MODULES.find(m => m.name === lesson.module)
