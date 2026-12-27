import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useIsMobile } from '../hooks/useIsMobile.js'
import { markNewsSeen } from '../data/whatsNewSeen.js'

const TourContext = createContext(null)
export const useTour = () => useContext(TourContext)

export const TOUR_SEEN_KEY = 'oc-tour-seen'

const send = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }))

/** What someone may have come to do. Each choice ends the welcome and goes there. */
export const GOALS = [
  { id: 'learn', emoji: '🛤️', label: 'Learn a subject', hint: 'Paths from zero, step by step', path: '/paths' },
  { id: 'build', emoji: '🧱', label: 'Build something real', hint: 'Projects you write yourself', path: '/lab/project-studio' },
  { id: 'look-up', emoji: '📚', label: 'Look something up', hint: 'Formulas, HTML, symbols and more', event: 'oc-open-explore', detail: { tab: 'reference' } },
  { id: 'tools', emoji: '🧮', label: 'Use a tool', hint: 'Graphers, calculators, notebooks', event: 'oc-open-explore', detail: { tab: 'tool' } },
]

// Every target must exist at the width it is used for: below `lg` (useIsMobile) there is no taskbar,
// and the top bar has no tools, references or clock. tourTargets.test.js checks that each target is
// somewhere in the app. A step whose target is missing shows a centered card (see TourSpotlight).
export function buildSteps(isMobile) {
  const greeting = {
    id: 'greeting',
    title: 'Welcome to UpSkillOS',
    body: 'I’m Delta, your tutor here. Everything is free. What would you like to do first?',
    greeting: true, // renders the goals and the question box instead of Next
  }
  const explore = {
    id: 'explore',
    target: '[data-tour="explore"]',
    title: 'Can’t find it? Start here',
    body: isMobile
      ? 'Explore lists every course, lab, tool, reference and game, with a sentence on what each one does. Its What’s new tab shows what was added lately.'
      : 'Explore lists every app, tool, reference, course, project, lab and game, with a sentence on what each one does. Ctrl+K opens it too.',
  }
  const whatsNew = {
    id: 'whats-new',
    target: '[data-tour="whats-new"]',
    title: 'What was added lately',
    body: 'New lessons, labs and tools show up here by themselves. The number says how many you haven’t seen.',
  }
  const help = {
    id: 'help',
    target: '[data-tour="report-bug"]',
    title: 'Stuck, or something broken?',
    body: 'Help fixes common problems, takes bug reports and ideas, and can start this tour again.',
    isLast: isMobile,
  }
  if (isMobile) return [greeting, explore, help]
  return [
    greeting,
    explore,
    {
      id: 'tools',
      target: '[data-tour="tools"]',
      title: 'Tools that open over your page',
      body: 'Graphers, calculators, a Python notebook and more. Each says what it does. Close it, and you are back where you were.',
    },
    {
      id: 'references',
      target: '[data-tour="references"]',
      title: 'Look something up',
      body: 'Formulas, HTML and page styling, Greek letters, special characters and more, without leaving your lesson.',
    },
    {
      id: 'calendar',
      target: '[data-tour="calendar"]',
      title: 'The clock is your calendar',
      body: 'Click it to plan study sessions and deadlines, with reminders.',
    },
    whatsNew,
    {
      id: 'start-menu',
      target: '[data-tour="start-menu"]',
      title: 'Start, and your favourites',
      body: 'Everything by kind. Right-click anything to keep it under Favourites. The icons beside it open your calendar, health tracker, workouts and more.',
    },
    help,
    {
      id: 'delta',
      target: '[data-tour="stem-tutor"]',
      title: 'And I’m down here',
      body: 'Ask me about the lesson you are on. That’s the tour!',
      isLast: true,
    },
  ]
}

export function TourProvider({ children }) {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const [active, setActive] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)

  const steps = useMemo(() => buildSteps(isMobile), [isMobile])
  const index = Math.min(stepIndex, steps.length - 1) // the window may have become narrow, with fewer steps

  const startTour = useCallback(() => {
    setStepIndex(0)
    setActive(true)
  }, [])

  const endTour = useCallback(() => {
    setActive(false)
    try {
      // Someone's first visit: what is here today is not news to them later.
      const first = !localStorage.getItem(TOUR_SEEN_KEY)
      localStorage.setItem(TOUR_SEEN_KEY, '1')
      if (first) markNewsSeen()
    } catch { /* storage blocked: the welcome shows again next time */ }
  }, [])

  const next = useCallback(() => {
    if (index + 1 >= steps.length) endTour()
    else setStepIndex(index + 1)
  }, [index, steps, endTour])
  const back = useCallback(() => setStepIndex(Math.max(0, index - 1)), [index])

  const chooseGoal = useCallback((goal) => {
    endTour()
    if (goal.path) navigate(goal.path)
    else send(goal.event, goal.detail)
  }, [navigate, endTour])

  const askQuestion = useCallback((query) => {
    endTour()
    send('oc-open-explore', { tab: 'all', query })
  }, [endTour])

  const value = useMemo(() => ({
    active, step: steps[index], stepIndex: index, totalSteps: steps.length, startTour, endTour, next, back, chooseGoal, askQuestion,
  }), [active, steps, index, startTour, endTour, next, back, chooseGoal, askQuestion])

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>
}
