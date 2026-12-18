// Questions a learner answers in their own words and then compares with the lesson's answer.
// They come from several lesson fields, which lessons have written in many shapes over the years.

type Fields = Record<string, unknown>

export interface AnswerPart { label: string; text: string; isCode?: boolean }

export interface SelfCheck {
  id: string
  kind: keyof typeof SELF_CHECK_KINDS
  /** Markdown. Empty when the code or the kind's task says it all. */
  question: string
  code?: string
  choices: string[]
  hint?: string
  /** Empty for an open question, which the lesson gives no answer to. */
  answer: AnswerPart[]
}

export const SELF_CHECK_KINDS = {
  idea: { name: 'The main idea', task: 'Say what this lesson is about in one sentence.' },
  recall: { name: 'From memory', task: 'Answer without looking back.' },
  belief: { name: 'A wrong belief', task: 'This is wrong. What would you tell someone who believes it?' },
  bug: { name: 'Find the mistake', task: 'What went wrong, and how would you fix it?' },
  transfer: { name: 'A new situation', task: 'How does this lesson apply here?' },
} as const

/** A comment that points at the bug gives the answer away. */
const SPOILER = /[ \t]*(#|%|\/\/).*\b(bugs?|wrong|forgot|incorrect|mistake|student)\b.*$/gim

const isText = (value: unknown): value is string => typeof value === 'string' && value.trim() !== ''

function first(item: Fields, ...keys: string[]): string {
  return (keys.map(key => item[key]).find(isText) as string | undefined) ?? ''
}

function parts(...candidates: [label: string, text: string, isCode?: boolean][]): AnswerPart[] {
  return candidates.filter(([, text]) => text).map(([label, text, isCode]) => ({ label, text, ...(isCode && { isCode }) }))
}

type Content = Partial<Omit<SelfCheck, 'id' | 'kind'>>

function belief(item: Fields): Content {
  return {
    question: first(item, 'falseBelief', 'misconception', 'claim', 'myth', 'wrong', 'title'),
    answer: parts(
      ['What is true', first(item, 'correction', 'reality', 'description')],
      ['An example', first(item, 'correctionExample', 'example')],
      ['Compare with', first(item, 'contrastCase')],
      ['Why people believe it', first(item, 'whyStudentsThinkIt', 'whyItHappens', 'why')],
    ),
  }
}

function bug(item: Fields): Content {
  const shown = first(item, 'symptom', 'scenario', 'buggyWork')
  const code = first(item, 'buggyCode')
  const outputs = isText(item.expectedOutput) ? `It prints \`${item.actualOutput}\`. It should print \`${item.expectedOutput}\`.` : ''
  // Without a description of what was seen, `error` is that description.
  const error = first(item, 'error')
  const isErrorShown = !shown && !code
  return {
    question: [shown, isErrorShown && error, outputs, first(item, 'question')].filter(Boolean).join('\n\n'),
    code: code.replace(SPOILER, ''),
    answer: parts(
      ['The mistake', first(item, 'commonError', 'title')],
      ['Why it happens', [first(item, 'whyItHappened', 'cause', 'issue', 'explanation', 'answer'), isErrorShown ? '' : error].filter(Boolean).join('\n\n')],
      ['The fix', first(item, 'repairStrategy', 'fix', 'fixedCode'), Boolean(code)],
      ['Next time', first(item, 'prevention')],
    ),
  }
}

function transfer(item: Fields): Content {
  const { competingTechniques: techniques } = item
  return {
    question: [first(item, 'situation', 'prompt'), isText(techniques) && `**The options:** ${techniques}`].filter(Boolean).join('\n\n'),
    choices: Array.isArray(techniques) ? techniques : [],
    hint: first(item, 'hint'),
    answer: parts(
      ['What decides it', first(item, 'whyThisTechniqueWins')],
      ['The connection', first(item, 'connection')],
      ['The idea to use', first(item, 'targetConcept')],
    ),
  }
}

function recall(item: Fields): Content {
  return { question: first(item, 'question', 'prompt'), answer: parts(['The answer', first(item, 'answer', 'expectedInsight')]) }
}

const READERS = [
  // Most checkpoints are records of reading, not questions.
  ['recall', 'checkpoints', (item: Fields) => (item.question || item.prompt ? recall(item) : {})],
  ['belief', 'misconceptions', belief],
  ['bug', 'debugging', bug],
  ['transfer', 'transferPrompts', transfer],
] as const

export function selfChecks(lesson: Fields): SelfCheck[] {
  const checks: SelfCheck[] = READERS.flatMap(([kind, key, read]) => {
    const items = Array.isArray(lesson[key]) ? (lesson[key] as unknown[]) : []
    return items.map((item, index) => ({
      id: `${kind}-${(item as Fields).id ?? index + 1}`, kind, question: '', choices: [], answer: [],
      ...(typeof item === 'string' ? (kind === 'transfer' ? { question: item } : {}) : read(item as Fields)),
    }))
  })
  const written = checks.filter(check => check.question || check.code)
  if (isText(lesson.coreConcept)) {
    written.unshift({ id: 'idea', kind: 'idea', question: '', choices: [], answer: parts(['The lesson says', lesson.coreConcept]) })
  }
  return written
}

const GOALS = ['targetLevel', 'coreSkill', 'description', 'summary', 'solveIndependently', 'explainVerbally', 'detectIncorrectApplication', 'transferToUnfamiliar', 'checklistItems', 'checkpoints', 'checkCriteria', 'signals', 'keyTakeaways']
const STRUGGLES = ['commonSticking', 'commonStruggles', 'commonStuckPoints']

/** What the learner should be able to do by now, and where people get stuck. */
export function masteryGoals(lesson: Fields): { goals: string[]; struggles: string[] } {
  const mastery = (lesson.mastery ?? {}) as Fields
  // A checkpoint is either a goal in words or a code such as `read-math`.
  const checkpoints = [lesson.checkpoints ?? []].flat().filter(isText).filter(text => text.includes(' '))
  const collect = (keys: string[]) => keys.flatMap(key => mastery[key]).filter(isText)
  return { goals: [...new Set([...collect(GOALS), ...checkpoints])], struggles: collect(STRUGGLES) }
}
