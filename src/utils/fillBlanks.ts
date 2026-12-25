// Fill-in-the-blank code: put each solution where its blank is. A blank alone on its line takes that
// line's indentation, and every line of its solution is re-indented to match, whatever indentation the
// solution was written with. Without this, Python answers came out indented twice on their first line
// and not at all on the rest, so a revealed answer failed before it ran. A blank inside a line is
// replaced as it is. Blanks are filled in order, each at its first remaining occurrence.

function dedent(text: string): string[] {
  const lines = text.split('\n')
  const indents = lines.filter(l => l.trim()).map(l => l.match(/^[ \t]*/)![0].length)
  const cut = indents.length ? Math.min(...indents) : 0
  return lines.map(l => l.slice(cut))
}

export function fillBlanks(starter: string, blanks: string[], solutions: string[]): string {
  let code = starter
  blanks.forEach((blank, i) => {
    const at = code.indexOf(blank)
    if (at < 0) return
    const solution = solutions[i] ?? ''
    const lineStart = code.lastIndexOf('\n', at - 1) + 1
    const lineEnd = code.indexOf('\n', at) < 0 ? code.length : code.indexOf('\n', at)
    const before = code.slice(lineStart, at)
    const after = code.slice(at + blank.length, lineEnd)
    if (before.trim() === '' && after.trim() === '') {
      const filled = dedent(solution).map(l => (l ? before + l : l)).join('\n')
      code = code.slice(0, lineStart) + filled + code.slice(lineEnd)
    } else {
      code = code.slice(0, at) + solution + code.slice(at + blank.length)
    }
  })
  return code
}
