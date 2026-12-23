// The course: six modules, in order. A module with `lessons` is built; the others list what they
// will teach (docs/plans/statistics-lab-plan.md), shown in the sidebar as "next".
import { describeLessons as describeOnly } from './lessons/describe.js'
import { describeTurns } from './lessons/describeTurns.js'

// Each lesson's "Your turn, by hand" exercise lives beside it, keyed by lesson id.
const withTurns = (lessons, turns) => lessons.map(l => (turns[l.id] ? { ...l, yourTurn: turns[l.id] } : l))
const describeLessons = withTurns(describeOnly, describeTurns)

export const MODULES = [
  { name: 'Describing data', short: 'Describe', hue: 'var(--app-chart-teal)', lessons: describeLessons },
  { name: 'Probability and distributions', short: 'Probability', hue: 'var(--app-chart-blue)', planned: ['Probability rules: addition, complements, multiplication, independence', 'Conditional probability and Bayes\' theorem', 'Counting: combinations and permutations', 'Random variables, discrete and continuous', 'The normal distribution and z-scores', 'Student\'s t, chi-square and F, with shaded tail areas'] },
  { name: 'Confidence intervals and tests', short: 'Inference', hue: 'var(--app-chart-purple)', planned: ['The sampling distribution and the central limit theorem', 'Confidence intervals for a mean and a proportion', 'Hypothesis tests: null, alternative, p-values', 'Type I and Type II errors, and power', 'Testing one mean and one proportion'] },
  { name: 'Two populations', short: 'Two groups', hue: 'var(--app-chart-orange)', planned: ['Comparing two means: independent and paired samples', 'Comparing two proportions'] },
  { name: 'Regression', short: 'Regression', hue: 'var(--app-chart-green)', planned: ['Fitting a line by least squares, residuals', 'Assumptions and diagnostics', 'r, R² and interpreting a model', 'Testing a slope', 'Multiple regression and adjusted R²', 'Confidence vs prediction intervals'] },
  { name: 'ANOVA and chi-square', short: 'ANOVA', hue: 'var(--app-chart-red)', planned: ['One-way ANOVA: variance between and within groups', 'Tukey\'s HSD: which groups differ', 'Chi-square tests of independence and homogeneity'] },
]

export const LESSONS = MODULES.flatMap(m => (m.lessons ?? []).map(lesson => ({ ...lesson, hue: m.hue })))
export const moduleOf = lesson => MODULES.find(m => m.name === lesson.module)
