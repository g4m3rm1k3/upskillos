// Line-by-line comparison of texts: what `git diff` shows, and the three-way merge behind
// `git merge`, `revert`, `cherry-pick`, `rebase` and `stash pop`.

export type DiffLine = { kind: 'same' | 'added' | 'removed'; text: string }

const linesOf = (text: string) => (text === '' ? [] : text.split('\n'))

// Pairs [index in a, index in b] of the longest run of lines that both texts share in order.
function commonLines(a: string[], b: string[]): [number, number][] {
  const longest = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      longest[i][j] = a[i] === b[j] ? longest[i + 1][j + 1] + 1 : Math.max(longest[i + 1][j], longest[i][j + 1])
  const pairs: [number, number][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) pairs.push([i++, j++])
    else if (longest[i + 1][j] >= longest[i][j + 1]) i++
    else j++
  }
  return pairs
}

export function diffLines(before: string, after: string): DiffLine[] {
  const a = linesOf(before), b = linesOf(after), out: DiffLine[] = []
  let i = 0, j = 0
  for (const [nextI, nextJ] of [...commonLines(a, b), [a.length, b.length] as [number, number]]) {
    while (i < nextI) out.push({ kind: 'removed', text: a[i++] })
    while (j < nextJ) out.push({ kind: 'added', text: b[j++] })
    if (i < a.length && j < b.length) { out.push({ kind: 'same', text: a[i] }); i++; j++ }
  }
  return out
}

const sameLines = (a: string[], b: string[]) => a.length === b.length && a.every((line, i) => line === b[i])

// Merges two edits of the same base text. Where only one side changed a passage, that side
// wins. Where both changed it differently, both versions stay, between conflict markers.
export function mergeTexts(base: string, ours: string, theirs: string, labels: { ours: string; theirs: string }) {
  const o = linesOf(base), a = linesOf(ours), b = linesOf(theirs)
  const inOurs = new Map(commonLines(o, a)), inTheirs = new Map(commonLines(o, b))
  const out: string[] = []
  let conflict = false, oAt = 0, aAt = 0, bAt = 0
  for (let next = 0; next <= o.length; next++) {
    const atEnd = next === o.length
    const aNext = atEnd ? a.length : inOurs.get(next), bNext = atEnd ? b.length : inTheirs.get(next)
    if (aNext === undefined || bNext === undefined) continue   // this base line did not survive on both sides
    const was = o.slice(oAt, next), mine = a.slice(aAt, aNext), other = b.slice(bAt, bNext)
    if (sameLines(mine, other) || sameLines(other, was)) out.push(...mine)
    else if (sameLines(mine, was)) out.push(...other)
    else {
      conflict = true
      out.push(`<<<<<<< ${labels.ours}`, ...mine, '=======', ...other, `>>>>>>> ${labels.theirs}`)
    }
    if (!atEnd) out.push(o[next])
    oAt = next + 1; aAt = aNext + 1; bAt = bNext + 1
  }
  return { text: out.join('\n'), conflict }
}
