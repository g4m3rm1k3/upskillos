// A lesson is a Markdown file. Between the paragraphs, fenced blocks hold what the learner does:
//   ```figure   name, props (JSON), caption
//   ```ask      id, question, then either `answer` (a number) or `right` and `wrong` lines
//               (`wrong: the option => why it isn't`), then hint and why
//   ```drill    id of a drill in drills.js
//   ```task     id of a coding task in tasks.js
// Each value is one line. Any other fence (```python, ```text) stays part of the Markdown.
const BLOCK = /^```(figure|ask|drill|task)\n([\s\S]*?)^```$/gm

function pairs(body) {
  return body.trim().split('\n').map(line => {
    const at = line.indexOf(':')
    if (at < 0) throw new Error(`Expected "key: value", got "${line}"`)
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()]
  })
}

function block(type, body) {
  if (type === 'drill' || type === 'task') return { type, id: body.trim() }
  const out = { type }
  for (const [key, value] of pairs(body)) {
    if (key === 'right') (out.options ??= []).push({ text: value, right: true })
    else if (key === 'wrong') {
      const [text, why] = value.split(' => ')
      ;(out.options ??= []).push({ text, why })
    } else out[key] = key === 'props' ? JSON.parse(value) : key === 'answer' ? Number(value) : value
  }
  return out
}

export function parseLesson(source) {
  const [, head, body] = source.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const lesson = Object.fromEntries(pairs(head))
  const blocks = []
  let at = 0
  for (const match of body.matchAll(BLOCK)) {
    const text = body.slice(at, match.index).trim()
    if (text) blocks.push({ type: 'text', text })
    blocks.push(block(match[1], match[2]))
    at = match.index + match[0].length
  }
  const rest = body.slice(at).trim()
  if (rest) blocks.push({ type: 'text', text: rest })
  return { ...lesson, minutes: Number(lesson.minutes), blocks }
}

/** What the learner has to get right in a lesson, as the ids progress is saved under. */
export const workOf = lesson => lesson.blocks.filter(b => ['ask', 'drill', 'task'].includes(b.type)).map(b => `${lesson.id}:${b.id}`)
