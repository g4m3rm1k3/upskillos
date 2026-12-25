---
series: contributor-series
level: 0
title: What Markdown Is
lang: javascript
---

# What Markdown Is

Every lesson in the lesson engine — the text you're reading right now — is a plain text file. No Word document, no CMS, no special editor required. Contributors write lessons in their text editor of choice, commit the file to git, and the lesson engine turns it into an interactive lesson automatically.

The format that makes this possible is Markdown: a set of simple conventions where `##` becomes a heading, `**text**` becomes bold, and a triple-backtick block becomes a runnable code cell. Learning Markdown is the first step to contributing a lesson, because that's what you'll be writing.

By the end of this lesson you will understand what Markdown is and why it's used for lesson content, recognize the most common Markdown elements (headings, bold, italic, lists, code blocks), and be able to write a simple Markdown document that renders correctly.

## Plain text with meaning

```text
Markdown source:
  # This becomes a big heading
  ## This becomes a smaller heading
  This is a normal paragraph.
  **This text is bold.** _This is italic._

What it renders to:
  ┌─────────────────────────────┐
  │  This becomes a big heading  │  ← <h1>
  │  ─────────────────────────   │
  │  This becomes a smaller      │  ← <h2>
  │  heading                     │
  │                              │
  │  This is a normal paragraph. │  ← <p>
  │  This text is bold. This     │
  │  is italic.                  │
  └─────────────────────────────┘
```

**CS lens:** Markdown is a **markup language** — it adds meaning (semantics) to plain text using lightweight symbols. HTML is also a markup language, but more verbose: `<h1>Big heading</h1>` vs `# Big heading`. Markdown was designed by John Gruber in 2004 to be readable as plain text while also being convertible to HTML. Most documentation, README files, and educational platforms (including this one) use Markdown.

## The syntax you'll use most

```text
Headings:
  # H1 — lesson title
  ## H2 — section heading
  ### H3 — sub-section heading

Text:
  **bold text**
  _italic text_
  `inline code` — monospace, used for code snippets inline in text

Lists:
  - First item
  - Second item
  - Third item

Code blocks (triple backticks + language name):
  ```javascript
  const x = 5
  console.log(x)
  ```

  ```css
  .box { background: red; }
  ```

Line breaks:
  Leave a blank line between paragraphs.
  Lines without a blank line between them are the same paragraph.
```

```check
Which line makes a level-2 heading?
- [ ] `##Introduction` :: Most Markdown renderers need a space after the `#` signs; without it the line stays plain text.
- [x] `## Introduction` :: Two `#`, a space, then the text.
- [ ] `<h2>Introduction` :: That is an unclosed HTML tag, not Markdown.
```

```check
You write `**bold**` inside a code block. What does the reader see?
- [x] The asterisks, exactly as typed :: Nothing inside a code block is formatted: that is what makes it safe for code.
- [ ] **bold** in bold :: Formatting only applies outside code blocks and inline code.
- [ ] Nothing: the line is hidden :: Code blocks show every character.
```

## Code blocks are the core of every lesson

```text
A lesson is mostly a sequence of code blocks — examples the learner can see and run.
The language name after the triple backtick matters:

  ```python        → Python code (runs in Pyodide)
  ```javascript    → JavaScript code (runs in the browser)
  ```css           → CSS (renders as live preview with paired html block)
  ```html          → HTML (paired with css block for live preview)
  ```text          → Plain text (shows as output/explanation, not runnable)
  ```output        → What the example above prints, checked by running it
  ```bash          → Shell commands (shown but not run)

A few more names, written the same way after the backticks, are for challenges:
  challenge        → the learner's starting code
  test             → Test assertions (the challenge test runner reads these)
  solution         → a correct answer, never shown; some graders compare with it
  hint             → hints shown one at a time, separated by --- lines
  check            → a quick multiple-choice question

The triple backtick must be closed with another triple backtick.
The most common mistake: forgetting to close a code block.
```

**SE lens:** Markdown is the de facto standard for technical writing. GitHub README files, Notion documents, Obsidian notes, Slack messages, and millions of documentation sites all use Markdown. Learning it once makes you effective in all of those contexts. It's also version-control-friendly — plain text diffs cleanly in git, unlike Word documents or PDFs.

**Common mistakes:**
- Forgetting the blank line before and after a code block — without it, the code block may not render correctly in some parsers.
- Putting the language name on the wrong line — the backticks and language name must be on the same line: ` ```javascript `, not ` ``` ` then `javascript` on the next line.

**Debug tip:** VS Code shows a Markdown preview when you open a `.md` file — press `Cmd+Shift+V` (Mac) or `Ctrl+Shift+V` (Windows) to open the preview pane. This lets you see how your Markdown renders without running the dev server.

**Next:** Git basics — how to save your work and collaborate with others.

## Challenge: markdown_syntax

This lesson step, held as an array of lines, has **four mistakes**. Fix them so it renders as intended:

1. the heading doesn't render as a heading;
2. `map` should appear as inline code;
3. the code block's language is on the wrong line;
4. the code block is never closed (close it straight after `console.log(doubled)`).

Keep every other line as it is. `FENCE` holds three backticks. It is written as `'`'.repeat(3)` because three backticks typed at the start of a line would end this page's own code block.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
A heading needs a space after the `#` signs.
---
Inline code is the word between single backticks: `'Use `map` to …'`.
---
The opening fence is one line: `FENCE + 'javascript'`. The closing fence is a line holding just `FENCE`.
```

```challenge javascript
const FENCE = '`'.repeat(3)

const lines = [
  '##Lists',
  '',
  'Use map to turn every item into something new.',
  '',
  FENCE,
  'javascript',
  'const doubled = [1, 2, 3].map(n => n * 2)',
  'console.log(doubled)',
  '',
  'The block above runs when the learner presses Run.',
]
```

```test
const render = ls => { const out = []; let code = null; for (const l of ls) { if (l.startsWith(FENCE)) { if (code) { out.push('<pre ' + code.lang + '>' + code.body.join('\n') + '</pre>'); code = null } else code = { lang: l.slice(3) || '(no language)', body: [] } } else if (code) code.body.push(l); else if (/^#{1,6} /.test(l)) { const n = l.match(/^#+/)[0].length; out.push('<h' + n + '>' + l.slice(n + 1) + '</h' + n + '>') } else if (l.trim()) out.push('<p>' + l.replace(/`([^`]+)`/g, '<code>$1</code>') + '</p>') } if (code) out.push('<pre ' + code.lang + ' NEVER CLOSED>' + code.body.join('\n') + '</pre>'); return out }
const page = render(lines)
assert page[0] === '<h2>Lists</h2>'
assert page[1] === '<p>Use <code>map</code> to turn every item into something new.</p>'
assert page[2] === '<pre javascript>const doubled = [1, 2, 3].map(n => n * 2)\nconsole.log(doubled)</pre>'
assert page[3] === '<p>The block above runs when the learner presses Run.</p>'
assert page.length === 4
```

```solution
const FENCE = '`'.repeat(3)

const lines = [
  '## Lists',
  '',
  'Use `map` to turn every item into something new.',
  '',
  FENCE + 'javascript',
  'const doubled = [1, 2, 3].map(n => n * 2)',
  'console.log(doubled)',
  FENCE,
  '',
  'The block above runs when the learner presses Run.',
]
```

## Challenge: write_a_step

Write a lesson step about `filter`, as an array of lines:

1. a level-2 heading `Filtering arrays` (the first line);
2. a sentence that mentions `filter` as inline code;
3. a `javascript` example that sets a variable `result` to the numbers above 2 from `[1, 2, 3, 4]`, using `filter`;
4. after the example, an `output` block whose only line is what `console.log(result)` prints in this engine: `[ 3, 4 ]`.

The tests **run your example**, so it must work. `FENCE` holds three backticks. It is written as `'`'.repeat(3)` because three backticks typed at the start of a line would end this page's own code block.

**▶ Run Tests** calls your code with the inputs in the tests below and with others you can't see.

```hint
Each line of the step is one string in the array; blank lines are `''`.
---
The example is three lines: `FENCE + 'javascript'`, the code, `FENCE`.
---
`const result = [1, 2, 3, 4].filter(n => n > 2)`, then `FENCE + 'output'`, `'[ 3, 4 ]'`, `FENCE`.
```

```challenge javascript
const FENCE = '`'.repeat(3)

const lines = [
  // your lines here
]
```

```test
const render = ls => { const out = []; let code = null; for (const l of ls) { if (l.startsWith(FENCE)) { if (code) { out.push('<pre ' + code.lang + '>' + code.body.join('\n') + '</pre>'); code = null } else code = { lang: l.slice(3) || '(no language)', body: [] } } else if (code) code.body.push(l); else if (/^#{1,6} /.test(l)) { const n = l.match(/^#+/)[0].length; out.push('<h' + n + '>' + l.slice(n + 1) + '</h' + n + '>') } else if (l.trim()) out.push('<p>' + l.replace(/`([^`]+)`/g, '<code>$1</code>') + '</p>') } if (code) out.push('<pre ' + code.lang + ' NEVER CLOSED>' + code.body.join('\n') + '</pre>'); return out }
const page = render(lines), example = page.find(part => part.startsWith('<pre javascript>')) ?? ''
assert page[0] === '<h2>Filtering arrays</h2>'
assert page.some(part => /^<p>.*<code>filter<\/code>/.test(part))
const code = example.slice('<pre javascript>'.length, -'</pre>'.length), filter = Array.prototype.filter
let filterCalls = 0; Array.prototype.filter = function (...args) { filterCalls++; return filter.apply(this, args) }
let result; try { result = new Function(code + '\nreturn result')() } catch (e) { result = 'error: ' + e.message } finally { Array.prototype.filter = filter }
assert JSON.stringify(result) === '[3,4]' && filterCalls > 0
const outputAt = page.findIndex(part => part === '<pre output>[ 3, 4 ]</pre>'), exampleAt = page.findIndex(part => part === example)
assert exampleAt > 0 && outputAt > exampleAt
```

```solution
const FENCE = '`'.repeat(3)

const lines = [
  '## Filtering arrays',
  '',
  '`filter` keeps the items for which a test returns true.',
  '',
  FENCE + 'javascript',
  'const result = [1, 2, 3, 4].filter(n => n > 2)',
  'console.log(result)',
  FENCE,
  '',
  FENCE + 'output',
  '[ 3, 4 ]',
  FENCE,
]
```
