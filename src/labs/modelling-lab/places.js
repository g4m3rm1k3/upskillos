// Shows the learner where the lines of a task belong in their own program, with comments such as
// "# ▼ Step 2 goes here". A step of a task is a sentence, or { add | change | delete, do }, where the
// first names a line of the finished program: 'slope' for `slope = …`, 'rule' for `def rule(…)`,
// 'plt.scatter#2' for the second scatter.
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

/** Where a new line goes: below what comes before it in the finished program, and below all that it uses. */
function placeFor(key, mine, theirs, theirLines, fresh, length) {
  const index = theirs.findIndex(entry => entry.key === key)
  const known = (entry) => !fresh.has(entry.key) && mine.find(own => own.key === entry.key)
  const before = theirs.slice(0, index).reverse().map(known).find(Boolean)
  const after = theirs.slice(index + 1).map(known).find(Boolean)
  const words = new Set(theirLines.slice(theirs[index].at, theirs[index].end).join('\n').match(/\b[a-z_]\w*\b/gi))
  const uses = Math.max(0, ...mine.filter(own => !own.name.startsWith('plt.') && own.name !== 'import' && words.has(own.name) && !fresh.has(own.key)).map(own => own.end))
  const at = before?.end ?? after?.at ?? length
  return after && after.at < at && uses <= after.at ? after.at : Math.max(at, uses)
}

export const clearPlaces = (code) => (code.includes(SIGN)
  ? code.split('\n').filter(line => !line.startsWith(SIGN)).join('\n').replace(/\n{3,}/g, '\n\n').trim()
  : code)

/** The learner's program with a comment at every place this task is about. */
export function markPlaces(code, task) {
  const clean = clearPlaces(code), lines = clean.trim() ? clean.trimEnd().split('\n') : []
  const theirLines = task.program.split('\n'), mine = outline(lines), theirs = outline(theirLines)
  const fresh = new Set(task.steps.filter(step => step.add).map(step => full(step.add)))
  const marks = task.steps.flatMap((step, i) => {
    if (!lineOf(step)) return []
    const key = full(lineOf(step))
    if (step.add) return [{ at: placeFor(key, mine, theirs, theirLines, fresh, lines.length), text: [`${SIGN}Step ${i + 1} goes here`, ''] }]
    const own = mine.find(entry => entry.key === key)
    return own ? [{ at: own.at, text: [`${SIGN}Step ${i + 1}: ${step.change ? 'change' : 'delete'} the next line`] }] : []
  })
  const out = []
  for (let at = 0; at <= lines.length; at++) {
    const here = marks.filter(mark => mark.at === at)
    if (here.length > 0 && out.length > 0 && out.at(-1).trim()) out.push('')
    here.forEach(mark => out.push(...mark.text))
    if (at < lines.length && !(here.length && !out.at(-1).trim() && !lines[at].trim())) out.push(lines[at])
  }
  return out.join('\n')
}

/** The line on which a step is marked now, counted from 1, or 0 when its comment is gone. */
export const placeOf = (code, i) => code.split('\n').findIndex(line => line.startsWith(SIGN) && line.slice(SIGN.length).match(/^Step (\d+)/)?.[1] === String(i + 1)) + 1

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
