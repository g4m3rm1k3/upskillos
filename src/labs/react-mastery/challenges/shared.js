// Checks that several React challenges use.

export const noKeyWarning = ['Every item in the list has its own key', t =>
  t.ok(!t.warned(/unique "key"|same key/), 'React warned that the items need a key, or that two of them have the same one.')]

/** A line through an element's parent goes through the element too. */
export function isStruck(t, element) {
  for (let node = element; node && node !== t.doc.body; node = node.parentElement) {
    if (t.style(node, 'text-decoration-line').includes('line-through')) return true
  }
  return false
}

/** The number after a label such as "renders:", or null. */
export function numberAfter(t, label) {
  const found = t.text().match(new RegExp(`${label}[^\\d-]*(-?\\d+)`, 'i'))
  return found && Number(found[1])
}

/** The part of the page that `text` shares with a button: its row in a list. */
export function rowOf(t, text) {
  let row = t.withText(text)
  while (row && !row.querySelector('button')) row = row.parentElement
  t.ok(row && row.id !== 'root', `“${text}” has no button beside it.`)
  return row
}

/** Three panels, one open at a time: `parts` is [title, words in its panel] for each. */
export const oneOpenAtATime = parts => [
  ['Clicking a title shows its text', async t => {
    for (const [title, words] of parts) {
      t.ok(!t.text().includes(words), `The text of “${title}” shows before it is clicked.`)
      await t.click(t.withText(title))
      t.ok(t.text().includes(words), `Clicking “${title}” doesn't show its text.`)
    }
  }],
  ['Opening one closes the other', async t => {
    await t.click(t.withText(parts[0][0]))
    await t.click(t.withText(parts[1][0]))
    t.ok(t.text().includes(parts[1][1]), `Clicking “${parts[1][0]}” doesn't show its text.`)
    t.ok(!t.text().includes(parts[0][1]), `“${parts[0][0]}” is still open.`)
  }],
  ['Clicking an open one closes it', async t => {
    await t.click(t.withText(parts[0][0]))
    t.ok(t.text().includes(parts[0][1]), `Clicking “${parts[0][0]}” doesn't show its text.`)
    await t.click(t.withText(parts[0][0]))
    t.ok(!t.text().includes(parts[0][1]), 'It stays open.')
  }],
]
