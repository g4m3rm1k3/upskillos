// Shows the learner where the lines of a task belong in their own program. A program always has the same
// two halves: what is worked out, and below it what is drawn. So a task has at most one place to write
// in each half (and in each graph), and everything a new line needs is already above it. Nothing is
// guessed from how the learner happened to order their lines.
// A step of a task is a sentence, or { add | change | delete, do }, where the first names a line of the
// finished program: 'slope' for `slope = …`, 'rule' for `def rule(…)`, 'plt.scatter#2' for the second scatter.
const SIGN = '# ▼ '

/** What a line at the left edge makes or draws, or null when it has no name to find it by. */
export function keyOf(line) {
  if (/^(import|from)\b/.test(line)) return 'import'
  return line.match(/^def (\w+)/)?.[1] ?? line.match(/^(\w+)\s*=(?!=)/)?.[1] ?? line.match(/^(plt\.\w+)\s*\(/)?.[1] ?? null
}

/** The named lines of a program: { key, at, end }, with `end` after the lines that belong to it: a loop belongs to the list above it. */
function outline(lines) {
  const seen = {}, found = []
  lines.forEach((line, at) => {
    const name = keyOf(line)
    if (!name) return
    seen[name] = (seen[name] ?? 0) + 1
    let end = at + 1
    for (let i = end; i < lines.length && !keyOf(lines[i]); i++) if (lines[i].trim()) end = i + 1
    found.push({ name, key: `${name}#${seen[name]}`, at, end })
  })
  return found
}
const full = (key) => (key.includes('#') ? key : `${key}#1`)
const lineOf = (step) => step.add ?? step.change ?? step.delete

/** The program cut into statements, each with the lines moved in below it and the comments above it. */
function statements(lines) {
  const found = []
  let open = 0, comment = null
  lines.forEach((line, at) => {
    const starts = open === 0 && /^[^\s#)\]}]/.test(line) && !/^(else|elif|except|finally)\b/.test(line)
    if (starts) { found.push({ at: comment ?? at, draws: line.startsWith('plt.') }); comment = null }
    else if (open === 0 && /^#/.test(line)) comment ??= at
    const plain = line.replace(/(["'])(?:\\.|(?!\1).)*\1/g, '').replace(/#.*/, '')
    open = Math.max(0, open + (plain.match(/[([{]/g)?.length ?? 0) - (plain.match(/[)\]}]/g)?.length ?? 0))
  })
  return found.map((entry, i) => ({ ...entry, at: i ? entry.at : 0, end: found[i + 1]?.at ?? lines.length }))
}

/** The program in two halves, what works something out and what draws, with plt.show() at the very end. Null if it's like that already. */
export function tidy(code) {
  const lines = code.split('\n'), all = statements(lines), first = all.findIndex(entry => entry.draws)
  const shows = (entry) => /^plt\.show\b/m.test(lines.slice(entry.at, entry.end).join('\n')), shown = all.findIndex(shows)
  if (first < 0 || (all.slice(first).every(entry => entry.draws) && (shown < 0 || shown === all.length - 1))) return null
  const text = (wanted) => all.filter(wanted).map(({ at, end }) => lines.slice(at, end).join('\n')).join('\n').trim()
  return { work: text(entry => !entry.draws), draw: [text(entry => entry.draws && !shows(entry)), shown < 0 ? '' : 'plt.show()'].filter(Boolean).join('\n') }
}

/** Where to write: `at` is a line of the program, and `half` keeps drawing apart from working out. */
function placeFor(key, lines, theirs) {
  if (key.startsWith('import#')) return { at: 0, half: 0 }
  const drawing = statements(lines).find(entry => entry.draws)?.at ?? lines.length
  if (!key.startsWith('plt.')) return { at: drawing, half: 0 }
  // At the end of the graph it belongs to, or at the end of all of them.
  const before = theirs.slice(0, theirs.findIndex(entry => entry.key === key) + 1).filter(entry => entry.name === 'plt.figure').length
  const mine = outline(lines), next = mine.filter(entry => entry.name === 'plt.figure')[before]
  return { at: next?.at ?? mine.find(entry => entry.name === 'plt.show')?.at ?? lines.length, half: 1 }
}

/** "Step 2", "Steps 1 to 3", "Steps 1 and 3" */
const nameSteps = (all) => (all.length === 1 ? `Step ${all[0]}`
  : all.length > 2 && all.at(-1) - all[0] === all.length - 1 ? `Steps ${all[0]} to ${all.at(-1)}`
    : `Steps ${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)

export const clearPlaces = (code) => (code.includes(SIGN)
  ? code.split('\n').filter(line => !line.startsWith(SIGN)).join('\n').replace(/\n{3,}/g, '\n\n').trim()
  : code)

/** The learner's program with a comment at every place this task is about. */
export function markPlaces(code, task) {
  const clean = clearPlaces(code), moved = tidy(clean)
  const text = moved ? `${moved.work}\n\n${moved.draw}` : clean, lines = text.trim() ? text.trimEnd().split('\n') : []
  const mine = outline(lines), theirs = outline(task.program.split('\n')), marks = []
  if (moved) marks.push({ at: statements(lines).find(entry => entry.draws).at, half: 0.5, text: `${SIGN}Your drawing lines are down here now, below the numbers they need` })
  task.steps.forEach((step, i) => {
    if (!lineOf(step)) return
    const key = full(lineOf(step))
    if (step.add) {
      const place = placeFor(key, lines, theirs), same = marks.find(mark => mark.steps && mark.at === place.at && mark.half === place.half)
      if (same) same.steps.push(i + 1); else marks.push({ ...place, steps: [i + 1] })
      return
    }
    const own = mine.find(entry => entry.key === key)
    if (own) marks.push({ at: own.at, half: 2, text: `${SIGN}Step ${i + 1}: ${step.change ? 'change' : 'delete'} the next line` })
  })
  marks.sort((a, b) => a.at - b.at || a.half - b.half)
  const out = []
  for (let at = 0; at <= lines.length; at++) {
    for (const mark of marks.filter(entry => entry.at === at)) {
      if (out.length > 0 && out.at(-1).trim()) out.push('')
      out.push(...(mark.steps ? [`${SIGN}${nameSteps(mark.steps)}: write below this line`, '', ''] : [mark.text]))
    }
    if (at < lines.length) out.push(lines[at])
  }
  return out.join('\n')
}

/** The line on which a step is marked now, counted from 1, or 0 when its comment is gone. */
export const placeOf = (code, i) => code.split('\n').findIndex(line => {
  const said = line.startsWith(SIGN) && line.slice(SIGN.length).match(/^Steps? ([^:]*)/)?.[1]
  if (!said) return false
  const numbers = said.match(/\d+/g)?.map(Number) ?? []
  return said.includes(' to ') ? numbers[0] <= i + 1 && i + 1 <= numbers[1] : numbers.includes(i + 1)
}) + 1

const codeIn = (text) => [...text.matchAll(/~~~python\n([\s\S]*?)~~~/g)].map(([, code]) => code).join('\n')
/** The names that only the example uses, and that turned up in the learner's program. */
export function fromExample(code, task) {
  const names = (text) => new Set(outline(text.split('\n')).map(entry => entry.name).filter(name => !/^(plt\.|import)/.test(name)))
  const answer = names(task.program), written = names(code)
  return [...names(codeIn(task.teach))].filter(name => !answer.has(name) && written.has(name))
}

/** Why Python doesn't know a name, as far as the program shows it. `line` is where Python stopped, `task.earlier` the teaching of the tasks before. */
export function explainName(name, line, code, task) {
  const made = outline(code.split('\n')).find(entry => entry.name === name)
  if (made && made.at + 1 > line) return `Python reads from top to bottom. Line ${line} needs \`${name}\`, but it's only made on line ${made.at + 1}. Move the line that makes it above line ${line}.`
  if (task && new RegExp(`\\b${name}\\b`).test(codeIn(`${task.earlier ?? ''}\n${task.teach}`)) && !new RegExp(`\\b${name}\\b`).test(task.program)) return `\`${name}\` belongs to an example, which is only there to read. In your own program, use the names from the numbered steps.`
  if (name === 'plt') return 'The first line of your program should be `import matplotlib.pyplot as plt`. That\'s where `plt` comes from.'
  return `Nothing in your program is called \`${name}\`. Is it spelled the same everywhere, or did the line that makes it get deleted?`
}
