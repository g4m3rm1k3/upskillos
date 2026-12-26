const OWN_LINE = /^(\s|[-•✓✗—→%$#*]|\d+[.)]|[A-Z][\w /]{0,30}:\s)|\S {2,}\S|→/

/**
 * Lesson text written with its lines cut at about 50 characters, joined back into sentences so that it
 * fits whatever width it is shown at. Anything laid out on purpose keeps its lines: indented code and
 * diagrams, lists, columns, and lines that start with a label such as "Best case:".
 */
export function reflow(text) {
  return text.split('\n').reduce((lines, line) => {
    const before = lines.at(-1)
    const joins = before && line && before.length >= 30 && !/:$/.test(before) && !OWN_LINE.test(line) && !OWN_LINE.test(before.slice(before.lastIndexOf('\n') + 1).replace(/^([-•✓✗]|\d+[.)]|[A-Z][\w /]{0,30}:) /, ''))
    if (joins) lines[lines.length - 1] = `${before} ${line}`
    else lines.push(line)
    return lines
  }, []).join('\n')
}
