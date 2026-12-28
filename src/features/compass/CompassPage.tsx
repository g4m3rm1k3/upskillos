// Compass: a goal made of real lessons, the next one each study day, and an honest finish date.
// What is shown is in the address (?view=goal&id=…), so Back, a reload and a link all work.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpen, CalendarDays, Compass as CompassIcon, Layers, NotebookPen, Plus, Sun } from 'lucide-react'
import GoalForm from './components/GoalForm'
import GoalPage from './components/GoalPage'
import { goalLink } from './components/GoalCard'
import NoteEditor from './components/NoteEditor'
import FlashcardReview from './components/FlashcardReview'
import TodayView from './components/TodayView'
import TutorialCard from './components/TutorialCard'
import { getMaterial } from './goalSources'
import type { GoalView } from './goalPlan'
import type { SourceKind, TrackSource } from './types'
import { useGoals, useOpenGoalStep } from './useGoals'
import { BUTTON } from './ui'
import atomicHabits from './tutorials/atomic-habits.js'
import deepWork from './tutorials/deep-work.js'
import gtd from './tutorials/gtd.js'
import systemsThinking from './tutorials/systems-thinking.js'
import pomodoro from './tutorials/pomodoro.js'
import spacedRepetition from './tutorials/spaced-repetition.js'

export const meta = {
  title: 'Compass',
  description: 'Turns a goal into real lessons on real days: the next lesson each study day, ticked off when its quiz is passed, and a finish date worked out from what is left.',
  concept: 'Feature Module',
  conceptDetail: 'The rules (goalPlan.ts) are plain functions with no React in them, so they are tested on their own. useCompass saves, useGoals joins the goals with the learner’s progress, and the components only draw.',
  jumpTo: '/compass',
}

const TUTORIALS = [spacedRepetition, deepWork, pomodoro, atomicHabits, gtd, systemsThinking]

/** "path:machine-learning" from a link, if there is such a thing to learn from. */
function readSource(text: string | null): TrackSource | undefined {
  const [, kind, id] = text?.match(/^(path|course|step):(.+)$/) ?? []
  const source = kind ? { kind: kind as SourceKind, id } : undefined
  return source && getMaterial(source) ? source : undefined
}

function NavLink({ to, on, children }: { to: string; on: boolean; children: React.ReactNode }) {
  return (
    <Link to={to} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${on ? 'bg-app-accent-soft text-app-accent' : 'text-app-text hover:bg-app-sunk'}`}>
      {children}
    </Link>
  )
}

function GoalLinks({ title, goals, id }: { title: string; goals: GoalView[]; id: string | null }) {
  if (!goals.length) return null
  return (
    <div className="contents md:block">
      <p className="hidden px-3 pb-1 pt-4 text-xs font-semibold text-app-muted md:block">{title}</p>
      {goals.map(g => <NavLink key={g.plan.id} to={goalLink(g.plan.id)} on={id === g.plan.id}><span className="max-w-40 truncate md:max-w-none">{g.plan.title}</span>{g.total > 0 && <span className="ml-auto text-xs tabular-nums text-app-muted">{Math.round((g.done / g.total) * 100)}%</span>}</NavLink>)}
    </div>
  )
}

export default function CompassPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const goals = useGoals()
  const openStep = useOpenGoalStep()
  const [fromNote, setFromNote] = useState<string | null>(null)
  const { compass } = goals
  const view = params.get('view') ?? 'today'
  const id = params.get('id')
  const goal = goals.goals.find(g => g.plan.id === id)
  const source = readSource(params.get('from'))

  useEffect(() => { document.querySelector('[data-compass-main]')?.scrollIntoView({ block: 'start' }) }, [view, id])

  return (
    <div className="min-h-screen bg-app-bg text-app-text md:grid md:grid-cols-[15rem_1fr]">
      <nav aria-label="Compass" className="flex gap-1 overflow-x-auto border-b border-app-line bg-app-panel p-3 md:block md:space-y-1 md:border-b-0 md:border-r">
        <p className="hidden items-center gap-2 px-3 pb-3 pt-1 text-lg font-extrabold text-app-heading md:flex"><CompassIcon size={20} aria-hidden /> Compass</p>
        <NavLink to="/compass" on={view === 'today'}><Sun size={16} aria-hidden /> Today</NavLink>
        <GoalLinks title="Goals" goals={goals.active} id={id} />
        <GoalLinks title="Paused" goals={goals.goals.filter(g => g.plan.status === 'paused')} id={id} />
        <GoalLinks title="Finished" goals={goals.goals.filter(g => g.plan.status === 'completed')} id={id} />
        <Link to="/compass?view=new" className={`${BUTTON.plain} shrink-0 md:my-3 md:w-full`}><Plus size={15} aria-hidden /> New goal</Link>
        <NavLink to="/compass?view=notes" on={view === 'notes'}><NotebookPen size={16} aria-hidden /> Notes</NavLink>
        <NavLink to="/compass?view=cards" on={view === 'cards'}><Layers size={16} aria-hidden /> Cards{compass.dueFlashcards.length > 0 && <span className="ml-auto text-xs text-app-muted">{compass.dueFlashcards.length}</span>}</NavLink>
        <NavLink to="/compass?view=methods" on={view === 'methods'}><BookOpen size={16} aria-hidden /> How to study</NavLink>
        <NavLink to="/calendar" on={false}><CalendarDays size={16} aria-hidden /> Calendar</NavLink>
      </nav>

      <main data-compass-main className="min-w-0 scroll-mt-24 p-4 pb-28 md:p-8 md:pb-28">
        {view === 'new' ? (
          <GoalForm key={`new ${params.get('from')} ${params.get('title')}`} startTitle={params.get('title') ?? (source ? getMaterial(source)!.title : '')} startSource={source} onCancel={() => { setFromNote(null); navigate('/compass') }}
            onSave={draft => {
              compass.addGoal(draft)
              if (fromNote) compass.updateNote(fromNote, { status: 'clarified' })
              setFromNote(null)
              navigate('/compass')
            }} />
        ) : view === 'edit' && goal ? (
          <GoalForm key={goal.plan.id} plan={goal.plan} onCancel={() => navigate(goalLink(goal.plan.id))} onSave={draft => { compass.editGoal(goal.plan.id, draft); navigate(goalLink(goal.plan.id)) }} />
        ) : view === 'goal' && goal ? (
          <GoalPage key={goal.plan.id} goal={goal} {...{ today: goals.today, facts: goals.facts, compass, openStep }} onDeleted={() => navigate('/compass')} />
        ) : view === 'goal' || view === 'edit' ? (
          <p>That goal isn’t here any more. <Link to="/compass" className="text-app-accent underline">See today</Link></p>
        ) : view === 'notes' ? (
          <NoteEditor compass={compass} onMakeGoal={note => { setFromNote(note.id); navigate(`/compass?view=new&title=${encodeURIComponent(note.content.split('\n')[0].slice(0, 120))}`) }} />
        ) : view === 'cards' ? (
          <FlashcardReview dueCards={compass.dueFlashcards} cards={compass.flashcards} onReview={compass.reviewFlashcard} onAdd={compass.addFlashcards} onDelete={compass.deleteFlashcard} />
        ) : view === 'methods' ? (
          <div className="mx-auto max-w-2xl space-y-3">
            <h1 className="text-2xl font-extrabold tracking-tight">How to study</h1>
            <p className="text-app-muted">Six short reads on the ideas Compass uses.</p>
            {TUTORIALS.map(t => <TutorialCard key={t.title} data={t} />)}
          </div>
        ) : <TodayView goals={goals} openStep={openStep} />}
      </main>
    </div>
  )
}
