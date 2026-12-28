// The learner's real goals and progress as plain text: the only facts Monty's model is given, so it has
// something true to answer from. Never ask it anything without this.
import type { CalendarEvent } from '../calendar/types'
import { daysText, nearDay } from './dates'
import { weekStart, type GoalView } from './goalPlan'
import { cadenceText } from './components/ActionRow'
import { localDay } from '../../utils/localDate'
import type { Note } from './types'

export interface AgentFacts {
  page: string
  goals: GoalView[]
  today: string
  notes: Note[]
  cards: number
  dueCards: number
  events: CalendarEvent[]
  progress: Record<string, { quiz?: { correct: number; total: number; attemptedAt?: number } }>
  stepTitle: (stepId: string) => string
}

function goalLines({ plan, total, done, left, next, studyDay, didToday, finish, dueActions, lookBack }: GoalView, facts: AgentFacts): string[] {
  const { today } = facts
  const lines = [`GOAL "${plan.title}" (${plan.status}, planId ${plan.id})`]
  if (plan.why) lines.push(`  Why: ${plan.why}`)
  if (plan.track && total) {
    lines.push(`  Lessons: ${done} of ${total} done, ${left} left. Schedule: ${plan.track.perDay} a day, ${daysText(plan.track.days)}.`)
    if (next) lines.push(`  Next lesson: ${facts.stepTitle(next)}. Today is ${studyDay ? 'a study day' : 'not a study day'}; done today: ${didToday}.`)
    if (finish) lines.push(`  Finishes ${nearDay(finish, today)} at this pace.`)
  }
  if (lookBack) lines.push(`  Since ${lookBack.from}: kept ${lookBack.kept} of ${lookBack.planned} planned days, finished ${lookBack.finished} lessons.`)
  for (const a of plan.actions) {
    const entry = a.log.find(l => l.date === today)
    const state = a.cadence === 'once' && a.status === 'done' ? 'finished' : entry ? `${entry.outcome} today${entry.blocker ? ` (${entry.blocker})` : ''}` : dueActions.includes(a) ? 'due today, not done' : 'not due today'
    lines.push(`  Step "${a.label}" (${cadenceText(a)}, actionId ${a.id}): ${state}`)
  }
  return lines
}

export function buildAgentContext(facts: AgentFacts): string {
  const { today } = facts
  const events = facts.events.filter(e => e.start.slice(0, 10) >= today).sort((a, b) => a.start.localeCompare(b.start)).slice(0, 10)
  const quizzes = Object.entries(facts.progress)
    .filter(([, p]) => p.quiz?.total && p.quiz.attemptedAt && localDay(new Date(p.quiz.attemptedAt)) >= weekStart(today))
    .map(([id, p]) => `  ${facts.stepTitle(id)}: ${p.quiz!.correct} of ${p.quiz!.total} right`)
  const notes = facts.notes.filter(n => n.status === 'inbox').slice(0, 5).map(n => `  "${n.content.slice(0, 100)}"`)
  return [
    `TODAY: ${new Date(`${today}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} (${today})`,
    `PAGE: ${facts.page}`,
    ...(facts.goals.length ? facts.goals.filter(g => g.plan.status !== 'completed').flatMap(g => goalLines(g, facts)) : ['GOALS: none']),
    'CALENDAR, next events:', ...(events.length ? events.map(e => `  ${e.start.slice(0, 16).replace('T', ' ')} ${e.title}`) : ['  none']),
    'QUIZZES THIS WEEK:', ...(quizzes.length ? quizzes.slice(0, 10) : ['  none']),
    `FLASHCARDS: ${facts.cards}, ${facts.dueCards} to answer today`,
    ...(notes.length ? ['NEW NOTES:', ...notes] : []),
  ].join('\n')
}
