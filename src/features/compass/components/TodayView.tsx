import { Link } from 'react-router-dom'
import { count, fullDay } from '../dates'
import { findMaterials } from '../goalSources'
import type { useGoals } from '../useGoals'
import { BUTTON, CARD, HEADING } from '../ui'
import FocusTimer from './FocusTimer'
import GoalCard from './GoalCard'

/** Goals that ask for something today first, then the ones with a rest day, then the ones done for today. */
const order = (g: ReturnType<typeof useGoals>['active'][number], today: string) =>
  g.lookBack || g.finished ? 0
    : (g.studyDay && g.didToday < (g.plan.track?.perDay ?? 1)) || g.dueActions.some(a => !a.log.some(l => l.date === today)) ? 1
      : g.didToday > 0 ? 3 : 2

export default function TodayView({ goals, openStep }: { goals: ReturnType<typeof useGoals>; openStep: (planId: string, stepId: string) => void }) {
  const { active, today, totals, compass, facts } = goals
  if (!active.length) return <FirstGoal hadGoals={compass.plans.length > 0} />
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <p className="text-sm text-app-muted">{fullDay(today)}</p>
        <h1 className="text-3xl font-extrabold tracking-tight text-app-text">
          {totals.won ? 'Done for today' : totals.due ? `${totals.due - totals.done} to do today` : 'Nothing planned today'}
        </h1>
        {totals.due > 1 && !totals.won && totals.done > 0 && <p className="text-sm text-app-muted">{totals.done} of {totals.due} done.</p>}
      </header>
      {compass.dueFlashcards.length > 0 && (
        <Link to="/compass?view=cards" className={`${CARD} flex items-center gap-3 px-5 py-3 text-sm font-semibold text-app-text hover:border-app-accent`}>
          {count(compass.dueFlashcards.length, 'card')} to answer <span className="ml-auto text-app-accent">Answer now</span>
        </Link>
      )}
      {[...active].sort((a, b) => order(a, today) - order(b, today)).map(goal => <GoalCard key={goal.plan.id} {...{ goal, today, facts, compass, openStep }} />)}
      <section aria-label="Focus timer" className={`${CARD} p-5`}>
        <h2 className={`${HEADING} mb-2`}>Focus timer</h2>
        <FocusTimer settings={compass.settings} />
        <p className="mt-2 text-xs text-app-muted">It keeps going while you are in a lesson. Monty, the lightning bolt in the taskbar, shows it there.</p>
      </section>
    </div>
  )
}

function FirstGoal({ hadGoals }: { hadGoals: boolean }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight text-app-text">{hadGoals ? 'No active goal' : 'What do you want to be able to do?'}</h1>
        <p className="mt-1 text-app-muted">Say it, choose the lessons that get you there, and pick your days. Each study day Compass brings up the next lesson, and ticks it off when you pass its quiz.</p>
        <Link to="/compass?view=new" className={`${BUTTON.main} mt-4`}>Set a goal</Link>
      </header>
      <section aria-label="Ready-made goals">
        <h2 className={`${HEADING} mb-2`}>Or start from one of these</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {findMaterials('', 6).map(m => (
            <li key={m.id}>
              <Link to={`/compass?view=new&from=${m.kind}:${m.id}`} className={`${CARD} flex h-full gap-3 p-4 hover:border-app-accent`}>
                <span aria-hidden className="text-2xl">{m.icon}</span>
                <span><span className="block font-semibold text-app-text">{m.title}</span><span className="block text-xs text-app-accent">{count(m.count, 'step')}</span><span className="mt-1 block text-sm text-app-muted">{m.about}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
