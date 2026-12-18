// What can be edited in each part of a lesson, and how it is asked for. Form.jsx draws these.
//
// To let people edit another field, add a line here. The kinds of field are listed in Form.jsx.

const text = (key, label, placeholder) => ({ key, label, kind: 'text', placeholder })
const code = (key, label, placeholder) => ({ key, label, kind: 'code', placeholder })
const prose = (key, label, placeholder) => ({ key, label, kind: 'prose', placeholder })
const latex = (key, label, placeholder) => ({ key, label, kind: 'latex', placeholder })
const lines = (key, label, placeholder) => ({ key, label, kind: 'lines', placeholder })
const choose = (key, label, options) => ({ key, label, kind: 'select', options })

/** `item` is what one entry is called. `title` gives the line shown when the entry is closed. */
const list = (key, label, item, title, fields, blank = {}) => ({ key, label, kind: 'list', item, title, fields, blank })

export const CALLOUT_TYPES = [
  'insight', 'definition', 'theorem', 'tip', 'warning', 'intuition', 'prior-knowledge', 'real-world', 'geometric',
  'mnemonic', 'procedure', 'proof', 'example', 'misconception', 'history', 'strategy', 'sequencing', 'application',
]

const question = [
  prose('text', 'Question'),
  choose('type', 'Answered by', [['choice', 'choosing'], ['input', 'typing']]),
  { key: 'answer', label: 'Choices, with the right one marked', kind: 'choices', when: q => (q.type ?? 'choice') !== 'input' },
  { ...text('answer', 'Right answer', '5'), when: q => q.type === 'input' },
]
const newQuestion = { type: 'choice', text: '', options: ['', '', '', ''], answer: '' }

const exampleSteps = list('steps', 'Steps', 'step', step => step.strategyTitle || step.expression, [
  text('strategyTitle', 'What this step does', 'Set up the formula'),
  latex('expression', 'Math', '\\sqrt{x^2 + y^2}'),
  prose('annotation', 'Why'),
  lines('hints', 'Hints'),
], { expression: '', annotation: '' })

const lessonLinks = (key, label) => list(key, label, 'lesson', link => link.label, [
  code('lessonId', 'Lesson id', 'la1-003'),
  text('label', 'Title'),
  prose('note', 'What to look for there'),
], { lessonId: '', label: '', note: '' })

export const CALLOUTS = list('callouts', 'Callouts', 'callout', callout => callout.title || callout.type, [
  choose('type', 'Kind', CALLOUT_TYPES),
  text('title', 'Title'),
  prose('body', 'Text'),
], { type: 'insight', title: '', body: '' })

export const EQUATIONS = list('equations', 'Equations', 'equation', equation => equation.label || equation.tex, [
  text('label', 'Label', 'Definition 1.2'),
  latex('tex', 'Equation'),
], { label: '', tex: '' })

export const PYTHON_CELLS = list('cells', 'Cells', 'cell', cell => cell.cellTitle || cell.code, [
  text('cellTitle', 'Title'),
  prose('prose', 'Text above the code'),
  prose('instructions', 'What the learner should do'),
  { key: 'code', label: 'Code', kind: 'program', language: 'python' },
], { cellTitle: '', prose: '', code: '' })

export const IDENTITY = [
  text('title', 'Title'),
  text('subtitle', 'Subtitle'),
  { key: 'tags', label: 'Tags', kind: 'tags', placeholder: 'vectors, magnitude' },
  text('coreConcept', 'The idea in one sentence'),
  { key: 'timeToComplete', label: 'Minutes to complete', kind: 'number' },
  { key: 'prerequisites', label: 'Lessons to do first (ids)', kind: 'tags', placeholder: 'la1-001' },
  text('aliases', 'Other words people search for'),
]

export const HOOK = [
  prose('question', 'Opening question', 'What if three numbers could describe any direction in space?'),
  prose('realWorldContext', 'Why it matters'),
  code('previewVisualizationId', 'Visualization to open with (its id)'),
]

export const SECTION_FORMS = {
  examples: [list('items', 'Examples', 'example', example => example.title, [
    text('title', 'Title'),
    prose('problem', 'Problem'),
    exampleSteps,
    prose('answer', 'Answer'),
    prose('conclusion', 'What it shows'),
  ], { title: '', problem: '', steps: [], answer: '' })],

  challenges: [list('items', 'Challenges', 'challenge', challenge => challenge.problem, [
    choose('difficulty', 'Difficulty', ['easy', 'medium', 'hard']),
    prose('problem', 'Problem'),
    prose('hint', 'Hint'),
    list('walkthrough', 'Solution steps', 'step', step => step.expression, [
      latex('expression', 'Math'),
      prose('annotation', 'Why'),
    ], { expression: '', annotation: '' }),
    prose('answer', 'Answer'),
  ], { difficulty: 'medium', problem: '', hint: '', answer: '' })],

  walkthroughs: [list('items', 'Walkthroughs', 'walkthrough', walkthrough => walkthrough.title, [
    text('title', 'Title'),
    prose('problem', 'Problem'),
    list('steps', 'Steps', 'step', step => step.label, [
      text('label', 'What this step does'),
      latex('math', 'Math'),
      prose('explanation', 'Explanation'),
      prose('gotcha', 'Common mistake here'),
      prose('strategy', 'Strategy'),
    ], { label: '', math: '', explanation: '' }),
  ], { title: '', problem: '', steps: [] })],

  quiz: [list('items', 'Questions', 'question', q => q.text ?? q.question, [
    ...question,
    lines('hints', 'Hints, from gentle to strong'),
    text('reviewSection', 'Section to go back to after a wrong answer', 'Intuition'),
  ], { ...newQuestion, hints: [] })],

  assessment: [list('items', 'Questions', 'question', q => q.text, [
    ...question,
    prose('hint', 'Hint'),
  ], { ...newQuestion, hint: '' })],

  semantics: [
    list('core', 'Symbols', 'symbol', entry => entry.symbol, [latex('symbol', 'Symbol'), prose('meaning', 'Meaning')], { symbol: '', meaning: '' }),
    lines('rulesOfThumb', 'Rules of thumb'),
  ],

  spiral: [lessonLinks('recoveryPoints', 'Lessons to go back to'), lessonLinks('futureLinks', 'Lessons this leads to')],

  misconceptions: [list('items', 'Misconceptions', 'misconception', entry => entry.falseBelief, [
    prose('falseBelief', 'The wrong belief'),
    prose('whyStudentsThinkIt', 'Why it seems true'),
    prose('correctionExample', 'An example that shows it is wrong'),
    prose('contrastCase', 'A case where that reasoning does work'),
  ], { falseBelief: '', whyStudentsThinkIt: '', correctionExample: '', contrastCase: '' })],

  transferPrompts: [list('items', 'Situations', 'situation', entry => entry.situation, [
    prose('situation', 'Situation'),
    lines('competingTechniques', 'Techniques to choose between'),
    prose('whyThisTechniqueWins', 'Which one to use, and why'),
  ], { situation: '', competingTechniques: [], whyThisTechniqueWins: '' })],

  debugging: [list('items', 'Errors', 'error', entry => entry.commonError, [
    prose('commonError', 'The error'),
    prose('symptom', 'How it shows'),
    prose('whyItHappened', 'Why it happens'),
    prose('repairStrategy', 'How to fix it'),
  ], { commonError: '', symptom: '', whyItHappened: '', repairStrategy: '' })],

  mastery: [
    prose('solveIndependently', 'Solve without help'),
    prose('explainVerbally', 'Explain in words'),
    prose('detectIncorrectApplication', 'Spot when it is used wrongly'),
    prose('transferToUnfamiliar', 'Use it somewhere new'),
    { key: 'targetLevel', label: 'Target level (1 to 4)', kind: 'number' },
  ],

  python: [PYTHON_CELLS],
}
