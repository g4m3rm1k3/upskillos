// What Compass saves, under the localStorage key 'oc-compass' (synced to the account; two devices'
// copies are joined by mergeCompass.ts). A goal is saved as a "plan", the name it has had since the
// first version, so goals made before 2026-12-28 still open: they have `actions` and no `track`.

export type ActionCadence = 'once' | 'daily' | 'weekdays' | 'weekly' | 'days'
export type ActionStatus = 'pending' | 'active' | 'done'
export type ActionOutcome = 'done' | 'blocked' | 'skipped'

export interface PlanActionLogEntry {
  date: string // YYYY-MM-DD where the learner is
  outcome: ActionOutcome
  blocker?: string
  note?: string
}

/** A step the learner wrote: something to do outside the app's lessons, once or again and again. */
export interface PlanAction {
  id: string
  label: string
  cadence: ActionCadence
  /** For the cadence 'days': the weekdays, 0 = Sunday. */
  days?: number[]
  time?: string // HH:MM
  log: PlanActionLogEntry[]
  status: ActionStatus
  // Only on steps from older plans, which came with this advice written in.
  durationMinutes?: number
  calendarEventIds?: string[]
  instructions?: string
  why?: string
  fallback?: string
  requiresNote?: string
  narrows?: boolean
}

export type SourceKind = 'path' | 'course' | 'step'
/** Where a goal's lessons come from: a learning path, a course, or one lab, series or project. */
export interface TrackSource { kind: SourceKind; id: string }

/** The lessons and labs a goal is made of, in order, and when the learner means to do them. */
export interface Track {
  sources: TrackSource[]
  /** Step ids, as in src/paths/learningPaths.ts: "calculus::ch2-000", "lab:odds-lab". */
  steps: string[]
  /** How many sittings the learner expects a lab, series or project to take. A lesson is one. */
  sittings?: Record<string, number>
  days: number[] // weekdays, 0 = Sunday
  perDay: number // lessons or sittings on each of those days
  time?: string // HH:MM: puts the sessions on the calendar and sends a reminder
  finishBy?: string // YYYY-MM-DD, only if the learner has a real deadline
}

/** "I worked on this today" for something that isn't finished yet. */
export interface Session { date: string; stepId: string }

export type ReviewChoice = 'keep' | 'lighter' | 'more' | 'pause'
export interface Review { date: string; planned: number; kept: number; finished: number; choice: ReviewChoice; note?: string }

export interface Plan {
  id: string
  title: string
  createdAt: string
  /** When it last changed: the newer copy wins when two devices sync. */
  updatedAt?: string
  status: 'active' | 'paused' | 'completed'
  why?: string
  /** What the learner will do on a day when a full lesson is too much. */
  hardDay?: string
  reward?: string
  focus?: string
  track?: Track
  sessions?: Session[]
  reviews?: Review[]
  /** The day the current schedule began. Days before it are never counted as missed. Older goals have none until they are next used. */
  countFrom?: string
  completedOn?: string
  actions: PlanAction[]
}

export type NoteStatus = 'inbox' | 'clarified' | 'archived'

export interface Note {
  id: string
  content: string // markdown
  category?: string
  status: NoteStatus
  linkedNoteIds: string[]
  createdAt: string
  updatedAt: string
}

export interface CompassSettings {
  pomodoroWork: number // minutes
  pomodoroBreak: number
  pomodoroLongBreak: number
}

export interface Flashcard {
  id: string
  front: string
  back: string
  noteId?: string
  step: number // index into spacedRepetition.ts's STEP_DAYS
  dueDate: string // ISO
  reviewCount: number
  createdAt: string
}

export interface CompassStore {
  plans: Plan[]
  notes: Note[]
  flashcards: Flashcard[]
  settings: CompassSettings
  /** Ids of deleted plans, notes and cards, so another device's copy doesn't bring them back. */
  deleted?: Record<string, string>
}

export const DEFAULT_SETTINGS: CompassSettings = { pomodoroWork: 25, pomodoroBreak: 5, pomodoroLongBreak: 15 }

export const EMPTY_STORE: CompassStore = { plans: [], notes: [], flashcards: [], settings: DEFAULT_SETTINGS, deleted: {} }
