// Which lines were just added, so the editor can turn them green. Lines are compared without their
// indentation: code that was only moved inside a loop is not new.

/** The numbers (from 1) of the lines in `after` that are not in `before`. Blank lines don't count. */
export function newLines(before, after) {
  const old = before.split('\n').map(line => line.trim())
  const now = after.split('\n').map(line => line.trim())
  let top = 0
  while (top < old.length && top < now.length && old[top] === now[top]) top++
  let end = 0
  while (end < old.length - top && end < now.length - top && old.at(-1 - end) === now.at(-1 - end)) end++
  const a = old.slice(top, old.length - end)
  const b = now.slice(top, now.length - end)

  // The longest run of lines both have, in order; what is left over in `b` is new.
  const same = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) {
    same[i][j] = a[i] === b[j] ? same[i + 1][j + 1] + 1 : Math.max(same[i + 1][j], same[i][j + 1])
  }
  const added = []
  for (let i = 0, j = 0; j < b.length;) {
    if (i < a.length && a[i] === b[j]) { i++; j++ }
    else if (i < a.length && same[i + 1][j] >= same[i][j + 1]) i++
    else { if (b[j]) added.push(top + j + 1); j++ }
  }
  return added
}

/**
 * The files to compare with after the reader types. Typing on or next to the green lines carries on with
 * them, so a rule typed over several lines turns green as a whole; typing somewhere else starts again.
 */
export function baseAfterTyping(mark, files, next, file) {
  if (!mark?.typed) return files
  const touched = newLines(files[file], next)
  const green = newLines(mark.base[file], files[file])
  return !touched.length || touched.some(line => green.some(other => Math.abs(other - line) <= 1)) ? mark.base : files
}
