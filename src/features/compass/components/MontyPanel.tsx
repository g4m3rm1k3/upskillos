// Monty: today's goals, a note, the timer and questions, over whatever the learner is doing.
import { useState } from 'react'
import { Send, X, Zap } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useProgress } from '../../../hooks/useProgress'
import { findStep } from '../../../paths/learningPaths.ts'
import { buildAgentContext } from '../buildAgentContext'
import { computeXp, xpToLevel } from '../montyStatus'
import { useMontyContext } from '../MontyContext'
import { useCompassAI, type AgentAction } from '../useCompassAI'
import { useGoals } from '../useGoals'
import { formatLearningTime, useLearningTime } from '../useLearningTime'
import { BUTTON, FIELD } from '../ui'
import FocusTimer from './FocusTimer'
import { NoteBox } from './NoteEditor'
import TodayStrip from './TodayStrip.jsx'

const TABS = ['Today', 'Note', 'Ask'] as const
interface ChatMessage { role: 'user' | 'assistant'; content: string; actions?: AgentAction[] }

export default function MontyPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Today')
  const { progress } = useProgress() as unknown as { progress: Parameters<typeof computeXp>[0] }
  const { level, xpInLevel } = xpToLevel(computeXp(progress))
  const learningMs = useLearningTime()
  const { active, compass } = useGoals()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(false)
  const go = (path: string) => { onClose(); navigate(path) }

  return (
    <section role="dialog" aria-label="Monty" onKeyDown={event => { if (event.key === 'Escape') onClose() }}
      className="fixed inset-0 z-[1700] flex flex-col overflow-hidden border-app-line bg-app-panel text-app-text shadow-2xl sm:inset-auto sm:bottom-[72px] sm:right-4 sm:h-[600px] sm:max-h-[80vh] sm:w-96 sm:rounded-2xl sm:border">
      <header className="flex items-center gap-2 border-b border-app-line px-4 py-3">
        <Zap size={18} aria-hidden className="text-app-accent" fill="currentColor" />
        <div className="flex-1">
          <h2 className="font-bold leading-tight">Monty</h2>
          <p className="text-xs text-app-muted">Level {level} · {xpInLevel}/100 XP · {formatLearningTime(learningMs)} in the app</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Monty" className={BUTTON.quiet}><X size={16} aria-hidden /></button>
      </header>
      <div role="group" aria-label="Show" className="flex gap-1 border-b border-app-line px-3 py-2">
        {TABS.map(t => <button key={t} type="button" aria-pressed={tab === t} onClick={() => { setTab(t); setSaved(false) }} className={`${BUTTON.quiet} flex-1 ${tab === t ? 'bg-app-accent-soft text-app-accent' : ''}`}>{t}</button>)}
      </div>
      {tab === 'Today' && (
        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {active.length > 0 ? <TodayStrip onLeave={onClose} /> : (
            <div>
              <p className="text-sm text-app-muted">No goal yet. Say what you want to be able to do, and Compass brings up the next lesson each study day.</p>
              <button type="button" onClick={() => go('/compass?view=new')} className={`${BUTTON.main} mt-3`}>Set a goal</button>
            </div>
          )}
          <div className="border-t border-app-line pt-4"><FocusTimer settings={compass.settings} /></div>
        </div>
      )}
      {tab === 'Note' && (
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <NoteBox categories={compass.noteCategories} onAdd={note => { compass.addNote(note); setSaved(true) }} />
          <p role="status" className="text-sm text-app-muted">{saved && '✓ Saved in your notes. '}<button type="button" onClick={() => go('/compass?view=notes')} className={BUTTON.quiet}>See all notes</button></p>
        </div>
      )}
      <Ask hidden={tab !== 'Ask'} go={go} />
    </section>
  )
}

const QUESTIONS = ['How am I doing this week?', 'What should I work on next?', 'I missed a few days. What now?']

/** Stays mounted while hidden, so a conversation survives a look at another tab. */
function Ask({ hidden, go }: { hidden: boolean; go: (path: string) => void }) {
  const { ask, isThinking, isDownloading, downloadProgress } = useCompassAI()
  const { calendar } = useMontyContext()
  const { goals, today, compass } = useGoals()
  const { progress } = useProgress() as unknown as { progress: Parameters<typeof buildAgentContext>[0]['progress'] }
  const location = useLocation()
  const [input, setInput] = useState('')
  const [chat, setChat] = useState<ChatMessage[]>([])
  const [settled, setSettled] = useState<string[]>([])

  const send = async (text: string) => {
    const question = text.trim()
    if (!question || isThinking) return
    setInput('')
    setChat(now => [...now, { role: 'user', content: question }])
    try {
      const { text: content, actions } = await ask(question, buildAgentContext({
        page: location.pathname, goals, today, notes: compass.notes, dueCards: compass.dueFlashcards.length, cards: compass.flashcards.length,
        events: calendar.events, progress, stepTitle: id => findStep(id)?.title ?? id,
      }))
      setChat(now => [...now, { role: 'assistant', content, actions }])
    } catch {
      setChat(now => [...now, { role: 'assistant', content: 'I couldn’t start. My answers come from a model that runs on your own computer, and it needs a browser with WebGPU, such as a recent Chrome or Edge. Your goals and timer work without it.' }])
    }
  }

  const actionLabel = (a: AgentAction) => {
    if (a.type === 'add_calendar_event') return a.title && a.start && !Number.isNaN(Date.parse(a.start)) ? `Add “${a.title}” to the calendar, ${new Date(a.start).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : null
    if (a.type === 'create_plan') return a.title ? `Set the goal “${a.title}”` : null
    const action = compass.plans.find(p => p.id === a.planId)?.actions.find(x => x.id === a.actionId)
    return action ? `Mark “${action.label}” done today` : null
  }
  const run = (a: AgentAction) => {
    if (a.type === 'create_plan') go(`/compass?view=new&title=${encodeURIComponent(a.title!)}`)
    else if (a.type === 'log_action_done') compass.logAction(a.planId!, a.actionId!, 'done')
    else calendar.addEvent({
      title: a.title!, description: a.description, start: a.start!, allDay: false, type: 'goal', notifications: [15],
      end: new Date(new Date(a.start!).getTime() + (a.durationMinutes ?? 30) * 60_000).toISOString(),
    })
  }

  return (
    <div className={hidden ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
      <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-4 text-sm">
        {!chat.length && (
          <>
            <p className="text-app-muted">Ask about your goals. The answers come from a small model that runs on this computer: the first question downloads it, which takes a while, and it can be wrong.</p>
            <div className="flex flex-col items-start gap-2">{QUESTIONS.map(q => <button key={q} type="button" onClick={() => send(q)} className={BUTTON.plain}>{q}</button>)}</div>
          </>
        )}
        {chat.map((message, i) => (
          <div key={i} className="space-y-2">
            <p className={`whitespace-pre-wrap rounded-xl px-3 py-2 ${message.role === 'user' ? 'ml-8 bg-app-accent text-app-on-accent' : 'mr-4 border border-app-line bg-app-bg'}`}>{message.content || 'Here is what I suggest:'}</p>
            {message.actions?.map((a, j) => {
              const label = actionLabel(a), key = `${i}-${j}`
              if (!label) return null
              return settled.includes(key) ? <p key={key} className="text-xs text-app-ok">✓ {label}</p>
                : <button key={key} type="button" onClick={() => { run(a); setSettled(now => [...now, key]) }} className={`${BUTTON.plain} text-left`}>{label}</button>
            })}
          </div>
        ))}
        {isDownloading && <p className="text-app-muted">{downloadProgress || 'Loading the model…'}</p>}
        {isThinking && !isDownloading && <p className="text-app-muted">Thinking…</p>}
      </div>
      <form className="flex gap-2 border-t border-app-line p-3" onSubmit={event => { event.preventDefault(); send(input) }}>
        <input value={input} onChange={event => setInput(event.target.value)} aria-label="Ask Monty" placeholder="Ask about your goals" className={FIELD} />
        <button type="submit" disabled={isThinking || !input.trim()} aria-label="Send" className={BUTTON.main}><Send size={15} aria-hidden /></button>
      </form>
    </div>
  )
}
