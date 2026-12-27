const PARTS = { text: 'It is a real table: a caption, a row of headings, and at least four rows with three or more cells.', run: t => {
  if (!t.one('table caption').textContent.trim()) return 'The caption is empty.'
  if (t.all('thead th').length < 3) return 'There should be three or more th cells in a thead.'
  const rows = t.all('tbody tr')
  if (rows.length < 4) return `Found ${rows.length} rows in the tbody.`
  return rows.every(row => row.cells.length === t.all('thead th').length) || 'Some rows do not have as many cells as there are headings.'
} }
const FILTERS = { text: 'Every choice in the dropdown shows the right rows, and the first choice shows them all.', run: async t => {
  const select = t.one('select')
  const rows = t.all('tbody tr')
  if (select.options.length < 3) return 'The dropdown needs a choice for all, and at least two others.'
  for (const option of [...select.options].slice(1)) {
    await t.enter(select, option.value)
    const wanted = rows.filter(row => [...row.cells].some(cell => cell.textContent.trim() === option.textContent.trim()))
    if (!wanted.length) return `No row has a cell that says "${option.textContent.trim()}".`
    if (rows.some(row => t.shown(row) !== wanted.includes(row))) return `"${option.textContent.trim()}" does not show the right rows.`
  }
  await t.enter(select, select.options[0].value)
  return rows.every(t.shown) || `"${select.options[0].textContent.trim()}" does not bring all the rows back.`
} }
const NUMBERS = { text: 'The numbers in the last column are on the right, and so is their heading.', run: t => {
  const cells = t.all('tr > :last-child')
  if (!cells.some(cell => /\d/.test(cell.textContent))) return 'There are no numbers in the last column.'
  return cells.every(cell => ['right', 'end'].includes(t.css(cell).textAlign)) || 'Some cells in the last column are not on the right.'
} }
const NARROW = { text: 'On a phone the table scrolls inside its own box, and the page does not move sideways.', at: [320], run: t => {
  if (t.scrollsSideways()) return 'The whole page scrolls sideways.'
  const table = t.one('table')
  if (table.getBoundingClientRect().width < 380) return 'The table is squeezed. Give it a smallest width of 400px or more.'
  let box = table.parentElement
  while (box && !/auto|scroll/.test(t.css(box).overflowX)) box = box.parentElement
  return Boolean(box) || 'There is no box around the table that scrolls.'
} }

const ROWS = [['Red kayak', 'Out', 2], ['Two-person tent', 'In', 5], ['Rope, 20 m', 'In', 11], ['Camping stove', 'Out', 3]]

export default [
  {
    id: 'gear', page: 'table', level: 'Guided', title: 'Gear to borrow',
    brief: 'The table is there, and it is hard to read. Make it clear, then make the dropdown work.',
    starter: {
      html: `<label>\n  Show\n  <select>\n    <option>All</option>\n    <option>In</option>\n    <option>Out</option>\n  </select>\n</label>\n<table>\n  <caption>Gear to borrow</caption>\n  <thead>\n    <tr><th>Thing</th><th>Where</th><th>How many</th></tr>\n  </thead>\n  <tbody>\n${ROWS.map(row => `    <tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>`,
      css: 'body {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  background: #fef9c3;\n}',
    },
    tasks: [
      { css: ['table', 'width: 100%;'], do: 'Let the table fill the page.', hint: 'It is about the width, and "all of it" is a percentage.', read: 'table/look' },
      { css: ['table', 'background: white;'], do: 'Put white behind it.', hint: 'You know this one.', read: 'table/look' },
      { css: ['th, td', 'padding: 10px;'], do: 'Add 10px inside every cell: the headings and the data, in one rule.', hint: 'Two selectors with a comma between them. One is for headings, one is for data.', read: 'table/look' },
      { css: ['th, td', 'text-align: left;'], do: 'Line up the words in all of them on the left.', hint: 'The property is about how text is aligned.', read: 'table/look' },
      { css: ['th, td', 'border-bottom: 1px solid #ca8a04;'], do: 'Draw a line of 1px in #ca8a04 under every cell.', hint: 'A border on one side only. It needs a size, a kind and a color.', read: 'table/look' },
      { css: ['table', 'border-collapse: collapse;'], do: 'Close the small gaps in the lines.', hint: 'The borders should collapse into one.', read: 'table/look' },
      { css: ['th:last-child, td:last-child', 'text-align: right;'], do: 'Move the last cell of every row to the right, headings too.', hint: 'There is a pseudo-class for the last child. Use it on both kinds of cell.', read: 'table/numbers' },
      { file: 'js', add: "const filter = document.querySelector('select')", do: 'Find the dropdown and call it filter.', hint: 'The tag of a dropdown is not dropdown.', read: 'table/filter' },
      { file: 'js', add: "filter.addEventListener('change', () => {", do: 'Listen for someone choosing something else.', hint: 'Not a click this time. The event is called what the value does.', read: 'table/filter' },
      { file: 'js', add: "for (const row of document.querySelectorAll('tbody tr')) {", do: 'Inside, go through every row in the body of the table, and call each one row.', hint: 'A space in a selector means "inside". You want rows inside the body.', read: 'table/filter' },
      { file: 'js', add: 'const where = row.cells[1].textContent', do: 'Inside the loop, take the words of the second cell and call them where.', hint: 'A row has a list called cells. Counting starts at 0.', read: 'table/filter' },
      { file: 'js', add: "row.hidden = filter.value !== 'All' && where !== filter.value", do: 'Hide the row when two things are true: they did not choose All, and where is different from what they chose.', hint: '"Is different from" is !==, and "and" is &&. What they chose is the value of the filter.', read: 'table/filter' },
    ],
    help: [['Lines and space', 'table', 'look'], ['Numbers', 'table', 'numbers'], ['Filter', 'table', 'filter']],
  },
  {
    id: 'train-times', page: 'table', level: 'Brief', title: 'Trains today',
    brief: 'Make a table of trains: where to, on time or late, and the platform number. People want to see only the late ones, or only the ones on time.',
    tests: [PARTS, NUMBERS, FILTERS, NARROW],
    help: [['Rows and headings', 'table', 'rows'], ['Numbers', 'table', 'numbers'], ['Dropdown', 'table', 'dropdown'], ['Filter', 'table', 'filter'], ['Phone', 'table', 'narrow']],
  },
  {
    id: 'bird-count', page: 'table', level: 'Match it', title: 'Bird count',
    brief: 'Start from nothing and match the goal. Try every choice, and look at it on Phone. Colors: page #f1f5f9, headings #0f172a with white words, lines #cbd5e1.',
    target: {
      html: `<label>\n  Show\n  <select>\n    <option>All</option>\n    <option>Lake</option>\n    <option>Woods</option>\n  </select>\n</label>\n<div class="scroll" tabindex="0" role="region" aria-label="Bird count">\n<table>\n  <caption>Bird count, spring</caption>\n  <thead>\n    <tr><th>Bird</th><th>Place</th><th>Seen</th></tr>\n  </thead>\n  <tbody>\n${[['Grebe', 'Lake', 14], ['Nuthatch', 'Woods', 6], ['Heron', 'Lake', 3], ['Tawny owl', 'Woods', 1], ['Mallard', 'Lake', 120]].map(row => `    <tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('\n')}\n  </tbody>\n</table>\n</div>\n<p role="status">Showing 5</p>`,
      css: 'body { margin: 0; padding: 24px; font-family: system-ui, sans-serif; color: #0f172a; background: #f1f5f9; }\nselect { padding: 8px; font: inherit; }\n.scroll { margin-top: 16px; overflow-x: auto; }\ntable { width: 100%; min-width: 440px; border-collapse: collapse; background: white; }\ncaption { padding-bottom: 10px; text-align: left; font-weight: 700; }\nth, td { padding: 12px; text-align: left; border-bottom: 1px solid #cbd5e1; }\nthead { background: #0f172a; color: white; }\nth:last-child, td:last-child { text-align: right; font-variant-numeric: tabular-nums; }',
      js: "const filter = document.querySelector('select')\nconst message = document.querySelector('[role=\"status\"]')\nfilter.addEventListener('change', () => {\n  let count = 0\n  for (const row of document.querySelectorAll('tbody tr')) {\n    row.hidden = filter.value !== 'All' && row.cells[1].textContent !== filter.value\n    if (!row.hidden) count++\n  }\n  message.textContent = 'Showing ' + count\n})",
    },
    tests: [
      { text: 'It has the same rows and colors, and no gaps between the cells.', run: t => {
        if (t.all('tbody tr').map(row => row.cells[0]?.textContent.trim().toLowerCase()).join() !== 'grebe,nuthatch,heron,tawny owl,mallard') return 'The birds are different, or in another order.'
        if (t.apart(t.pageColor(), [241, 245, 249]) > 8) return 'The page is a different color.'
        const head = [t.one('thead'), t.one('thead tr'), t.one('thead th')].map(item => t.css(item).backgroundColor).find(color => !/, 0\)$/.test(color)) ?? 'white'
        if (t.apart(t.rgb(head), [15, 23, 42]) > 15) return 'The headings have a different color behind them.'
        return t.css(t.one('table')).borderCollapse === 'collapse' || 'There are gaps between the cells.'
      } },
      PARTS, NUMBERS, FILTERS,
      { text: 'Below the table it says how many rows are showing.', run: async t => {
        for (const option of t.one('select').options) {
          await t.enter(t.one('select'), option.value)
          const count = t.all('tbody tr').filter(t.shown).length
          if (!new RegExp(`\\b${count}\\b`).test(t.one('[role="status"]').innerText)) return `"${option.textContent.trim()}" shows ${count} rows, and the message says "${t.one('[role="status"]').innerText.trim()}".`
        }
        return true
      } },
      NARROW,
    ],
    help: [['Look', 'table', 'look'], ['Headings', 'table', 'head'], ['Filter', 'table', 'filter'], ['Count', 'table', 'count'], ['Phone', 'table', 'narrow']],
  },
]
