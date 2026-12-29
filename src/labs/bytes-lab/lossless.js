// The rules behind the part on making data smaller and losing nothing: runs, counting files, surprise,
// Huffman's codes, pointing back, and guessing the next value. No React here.

export function runs(items) {
  const out = []
  for (const item of items) { const last = out.at(-1); if (last && last.item === item && last.count < 255) last.count++; else out.push({ item, count: 1 }) }
  return out
}

/** All files of exactly n bits, and all shorter ones, the empty file too. */
export const filesOf = n => n === 0 ? [''] : filesOf(n - 1).flatMap(f => [`${f}0`, `${f}1`])
export const shorterThan = n => Array.from({ length: n }, (_, k) => filesOf(k)).flat()

export function countOf(items) {
  const counts = new Map()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return [...counts].map(([item, count]) => ({ item, count })).sort((a, b) => b.count - a.count)
}
export const surprise = (count, total) => Math.log2(total / count)
/** Average surprise, in bits for each item. */
export const entropy = items => { const total = items.length; return countOf(items).reduce((sum, { count }) => sum + count / total * surprise(count, total), 0) }
/** The same, when the item before is known: each item counts among those that follow the same one. */
export function entropyAfter(items) {
  const after = new Map()
  items.forEach((item, i) => { const before = i ? items[i - 1] : ''; after.set(before, [...(after.get(before) ?? []), item]) })
  return [...after.values()].reduce((sum, list) => sum + list.length * entropy(list), 0) / items.length
}

/** Join the two rarest groups until one is left. Each join puts a 0 before the codes of one and a 1 before the other. */
export function huffman(items) {
  let groups = countOf(items).map(({ item, count }, i) => ({ count, order: i, members: [item] }))
  const codes = new Map(groups.map(g => [g.members[0], ''])), joins = [], state = () => groups.map(g => ({ count: g.count, members: [...g.members] }))
  joins.push({ groups: state(), codes: new Map(codes), says: 'Every character is a group of its own, with its count.' })
  if (groups.length === 1) codes.set(groups[0].members[0], '0')
  let order = groups.length
  while (groups.length > 1) {
    groups.sort((a, b) => a.count - b.count || b.order - a.order)
    const [a, b, ...rest] = groups
    for (const m of a.members) codes.set(m, '0' + codes.get(m))
    for (const m of b.members) codes.set(m, '1' + codes.get(m))
    groups = [...rest, { count: a.count + b.count, order: order++, members: [...a.members, ...b.members] }]
    groups.sort((x, y) => y.count - x.count || x.order - y.order)
    joins.push({ groups: state(), codes: new Map(codes), says: `The two rarest are joined: ${a.count} + ${b.count} = ${a.count + b.count}. Every code in the first gets a 0 in front, and every code in the second a 1.`, joined: [...a.members, ...b.members] })
  }
  return { codes, joins, bits: items.reduce((sum, item) => sum + codes.get(item).length, 0) }
}

/** Items { back, length, next }: go back, copy that many, then add next. */
export function pointBack(text, window = 255) {
  const out = []
  let at = 0
  while (at < text.length) {
    let length = 0, back = 0
    for (let start = Math.max(0, at - window); start < at; start++) {
      let n = 0
      while (n < 255 && at + n < text.length - 1 && text[start + n] === text[at + n]) n++
      if (n > length) { length = n; back = at - start }
    }
    out.push({ at, back, length, next: text[at + length] })
    at += length + 1
  }
  return out
}
export const followBack = items => items.reduce((out, { back, length, next }) => { for (let i = 0; i < length; i++) out += out[out.length - back]; return out + next }, '')

/** Guesses for a dot from the ones already known. */
export const GUESSES = {
  'no guess': () => 0,
  'like the left one': (p, x, y) => x ? p[y][x - 1] : 0,
  'like the one above': (p, x, y) => y ? p[y - 1][x] : 0,
  'halfway between': (p, x, y) => Math.floor(((x ? p[y][x - 1] : 0) + (y ? p[y - 1][x] : 0)) / 2),
}
export const errorsOf = (picture, guess) => picture.map((row, y) => row.map((v, x) => (v - GUESSES[guess](picture, x, y) + 256) % 256))

/** A picture that isn't drawn by a simple rule: soft hills of light with a little grain. */
export const SKY = Array.from({ length: 48 }, (_, y) => Array.from({ length: 48 }, (_, x) => {
  const grain = ((x * 7919 + y * 104729 + x * y * 31) % 5) - 2
  return Math.max(0, Math.min(255, Math.round(120 + 70 * Math.sin(x / 11) + 45 * Math.cos(y / 8 + x / 25) + grain)))
}))

export async function deflated(bytes) {
  const stream = new Blob([Uint8Array.from(bytes)]).stream().pipeThrough(new CompressionStream('deflate-raw'))
  return [...new Uint8Array(await new Response(stream).arrayBuffer())]
}
